/**
 * Sign-in and the device of this install (extension 12.0.0, docs/extension-auth.md in the KeywordsEverywhere
 * repository). The extension holds a device token (Bearer header on ext.keywordseverywhere.com) and a device secret
 * (signs the URLs of the server-rendered frames); both arrive once, from the mailed six-digit code or from the silent
 * exchange of the API key an older version stored. Runs in the background context (service worker in Chrome and
 * Edge, the background page in Firefox); pages and content scripts talk to it through chrome.runtime messages.
 *
 * Storage (chrome.storage.local): device {id, token, secret, signed_in_at, email}, me {at, data} (the /v1/me
 * answer, ten minutes), auth_install (Firefox: the per-install id sent as X-KE-Install), auth_signout {code, message,
 * at} (why the last token stopped working, shown once), auth_migrate_at (the last key-exchange attempt), auth_key
 * {legacyUntil, rejectedAt, rejectedMessage, off} (the state of the old API key; its own storage key because the
 * background rebuilds `settings` from a fixed list at every start and dropped these fields, 2026-11-10 review H2).
 * settings.apiKey stays where 11.56 keeps it for 60 days after the exchange (auth_key.legacyUntil), read only by the
 * silent exchange: a store rollback finds its key. An explicit sign-out and a remote sign-out (the account page,
 * support) delete the key and switch the exchange off (auth_key.off): the key must not sign the browser in again (K1).
 */
var Auth = (function(){

  var EXT_URL = 'https://ext.keywordseverywhere.com/v1/';
  var SITE_URL = 'https://keywordseverywhere.com';
  var ME_TTL = 10 * 60 * 1000;
  var LEGACY_KEY_MS = 60 * 24 * 3600 * 1000;
  var MIGRATE_RETRY_MS = 24 * 3600 * 1000;
  var version = chrome.runtime.getManifest().version;

  var _device = null;
  var _me = null;
  var _install = '';
  var _signOut = null;
  var _loaded = null;
  var _backoff = {};
  var _keyState = {};      // auth_key: {legacyUntil, rejectedAt, rejectedMessage, off}
  var _migrating = null;   // the key exchange in flight (one at a time: the start, the update event and the popup all ask)
  // The sign-in generation (reviewer round 1, R01): it moves at every transition (a sign-in the user starts, a stored
  // sign-in, a sign-out, a dropped device). Whatever was started under an older generation (the silent key exchange,
  // a /v1/me call, a list call) must not write its answer into the memory or the store of the newer one.
  var _gen = 0;
  // The order of what the USER started (a sign-in through the website, a sign-out): each takes the next number, and a
  // sign-in is used only if it is still the newest when its answer arrives. A sign-in that merely STARTED supersedes
  // nothing that is already in memory (reviewer round 3, R3-03: an earlier sign-in was revoked because a later one had
  // begun, and was then restored when the later one failed).
  var _seq = 0;
  // The last account state that is COMPLETE: what the store held at load, a sign-in that was stored and reported as
  // done, or "signed out" after a device was dropped. A sign-in that cannot be stored falls back to this and writes
  // it back to the store. It is deliberately not "whatever was last written": a sign-in whose write landed late and
  // which was then discarded and revoked is in the store for a moment, but it is never a state to return to
  // (reviewer round 4, R4-01; round 3, R3-03).
  var _good = {device: null, me: null};
  var _meFlight = null;    // the /v1/me call in flight {gen, p}: twenty tabs asking at once share one request (R10)


  var browser = function(){
    var ua = navigator.userAgent || '';
    if (ua.indexOf('Edg') !== -1) return 'edge';
    if (ua.indexOf('Firefox') !== -1) return 'firefox';
    return 'chrome';
  };


  var deviceName = function(){
    var ua = navigator.userAgent || '';
    var os = 'this computer';
    if (/Windows/.test(ua)) os = 'Windows';
    else if (/Mac OS X|Macintosh/.test(ua)) os = 'macOS';
    else if (/CrOS/.test(ua)) os = 'ChromeOS';
    else if (/Android/.test(ua)) os = 'Android';
    else if (/Linux/.test(ua)) os = 'Linux';
    var b = browser();
    return (b === 'edge' ? 'Edge' : b === 'firefox' ? 'Firefox' : 'Chrome') + ' on ' + os;
  };


  var storageGet = function(keys){
    return new Promise(function(resolve){
      chrome.storage.local.get(keys, function(items){ void chrome.runtime.lastError; resolve(items || {}); });
    });
  };


  /**
   * A write that fails (the 10 MB store is full) is retried once after the tech-stack cache is emptied: the sign-in
   * state shares the store with that cache and must not be the one that loses (2026-11-10 review, M3). Resolves true
   * when the write went through.
   */
  var storageSet = function(items, wanted){
    // wanted (optional): asked again before the delayed second attempt. A write that is not wanted any more (the
    // account state moved on while the cache was being emptied) is not issued (reviewer round 2, R2-02)
    return new Promise(function(resolve){
      chrome.storage.local.set(items, function(){
        if (!chrome.runtime.lastError) return resolve(true);
        chrome.storage.local.get(null, function(all){
          void chrome.runtime.lastError;
          var cacheKeys = Object.keys(all || {}).filter(function(k){ return k.indexOf('poweredByDomains:') === 0; });   // the cache only, never an account key
          chrome.storage.local.remove(cacheKeys, function(){
            void chrome.runtime.lastError;
            if (wanted && !wanted()) return resolve(false);
            chrome.storage.local.set(items, function(){ resolve(!chrome.runtime.lastError); });
          });
        });
      });
    });
  };


  /**
   * The account state in the store (device, me) is written through ONE chain, and each link writes what the memory
   * holds when its turn comes, not what its caller held when it asked. A slow or retried write of an older sign-in
   * can therefore never land after the removal of a later sign-out, and the store always ends as the memory is
   * (reviewer round 2, R2-02: a retried write put device A back after the sign-out had removed it).
   * Resolves true when the store holds the current state.
   */
  var _accountChain = Promise.resolve(true);
  var syncAccount = function(){
    _accountChain = _accountChain.then(function(){
      var dev = _device, m = _me;
      if (!dev) return storageRemove(['device', 'me']).then(function(){ return true; });
      var items = {device: dev};
      if (m) items.me = m;
      return storageSet(items, function(){ return _device === dev; });
    }, function(){ return false; });
    return _accountChain;
  };
  /**
   * the state of the old API key (auth_key), through the same chain and by the same rule: the link writes what the
   * memory holds at its turn, and a retry is dropped when the state moved on. A delayed "legacyUntil" or "rejectedAt"
   * can therefore not land after a later "off" (reviewer round 3, R3-02).
   */
  var syncKey = function(){
    _accountChain = _accountChain.then(function(){
      var ks = _keyState;
      return storageSet({auth_key: ks}, function(){ return _keyState === ks; });
    }, function(){ return false; });
    return _accountChain;
  };
  /** the cached /v1/me answer alone, through the same chain; nothing is written for a browser that is signed out */
  var syncMe = function(){
    _accountChain = _accountChain.then(function(){
      var dev = _device, m = _me;
      if (!dev || !m) return true;
      return storageSet({me: m}, function(){ return _device === dev && _me === m; }).then(function(stored){
        if (stored && _good.device === dev) _good.me = m;
        return stored;
      });
    }, function(){ return false; });
    return _accountChain;
  };


  var storageRemove = function(keys){
    return new Promise(function(resolve){
      chrome.storage.local.remove(keys, function(){ void chrome.runtime.lastError; resolve(); });
    });
  };


  var load = function(){
    if (_loaded) return _loaded;
    _loaded = storageGet(['device', 'me', 'auth_install', 'auth_signout', 'auth_key']).then(function(items){
      _device = items.device && items.device.token ? items.device : null;
      _me = items.me && items.me.data ? items.me : null;
      _install = items.auth_install || '';
      _signOut = items.auth_signout || null;
      _keyState = items.auth_key && typeof items.auth_key === 'object' ? items.auth_key : {};
      _good = {device: _device, me: _me};
      if (!_install && browser() === 'firefox') {
        _install = (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2);
        return storageSet({auth_install: _install});
      }
    });
    return _loaded;
  };


  var headers = function(withAuth, json){
    var h = {
      'Accept': 'application/json',
      'X-KE-Version': version,
      'X-KE-Browser': browser()
    };
    if (_install) h['X-KE-Install'] = _install;
    if (json) h['Content-Type'] = 'application/json';
    if (withAuth && _device) h['Authorization'] = 'Bearer ' + _device.token;
    return h;
  };


  var failure = function(status, code, message){
    var e = new Error(message || 'Something went wrong. Please try again in a minute.');
    e.status = status;
    e.code = code || 'error';
    return e;
  };


  /**
   * one call to the extension host: path under /v1/, options {method, body (object, sent as JSON), query (object),
   * auth (default true), timeout}. Resolves with the parsed answer; rejects with an Error carrying code and status.
   * A 401 on an authenticated call drops the device (this browser is signed out) and remembers the reason.
   */
  var call = function(path, opts){
    opts = opts || {};
    var withAuth = opts.auth !== false;
    var optional = opts.auth === 'optional';   // send the token when there is one, call without it otherwise (tech-stack)
    return load().then(function(){
      if (withAuth && !optional && !_device) throw failure(401, 'signed_out', 'Please sign in to Keywords Everywhere to use this feature.');
      var key = path.split('?')[0];
      if (_backoff[key] && Date.now() < _backoff[key]) throw failure(429, 'rate_limited', 'Too many requests. Please wait a little and try again.');
      var url = new URL(EXT_URL + path);
      if (opts.query) {
        Object.keys(opts.query).forEach(function(k){
          if (opts.query[k] !== undefined && opts.query[k] !== null) url.searchParams.set(k, opts.query[k]);
        });
      }
      var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      var timer = controller ? setTimeout(function(){ controller.abort(); }, opts.timeout || 30000) : null;
      var tokenSent = opts.token || (withAuth && _device ? _device.token : null);   // the token this call carries, if any
      var head = headers(withAuth, !!opts.body);
      if (opts.token) head['Authorization'] = 'Bearer ' + opts.token;   // a device this browser does not hold (any more): its revocation
      return fetch(url.toString(), {
        method: opts.method || (opts.body ? 'POST' : 'GET'),
        headers: head,
        body: opts.body ? JSON.stringify(opts.body) : undefined,
        signal: controller ? controller.signal : undefined
      }).then(function(response){
        // the deadline covers the body too: a host that sends its headers and then stalls is aborted like one that
        // never answers (reviewer round 1, R09)
        return response.text().then(function(text){
          if (timer) clearTimeout(timer);
          var json = null;
          try { json = text ? JSON.parse(text) : null; } catch (e) { json = null; }
          if (response.ok) return json;
          var err = json && json.error ? json.error : {code: 'http_' + response.status, message: 'Keywords Everywhere did not answer as expected (HTTP ' + response.status + ').'};
          if (response.status === 429) {
            var retry = parseInt(response.headers.get('Retry-After'), 10);
            _backoff[key] = Date.now() + (isNaN(retry) ? 60 : Math.min(retry, 3600)) * 1000;
          }
          if (response.status === 401 && withAuth && key.indexOf('sign-in/') !== 0) {
            // only the token this browser holds NOW is dropped: a late 401 for an older token (a call in flight during
            // a fresh sign-in) or for a call sent without a token (auth: 'optional') leaves the device alone
            if (!tokenSent || !_device || _device.token !== tokenSent) throw failure(401, err.code, err.message);
            return dropDevice(err.code, err.message).then(function(){ throw failure(401, err.code, err.message); });
          }
          throw failure(response.status, err.code, err.message);
        }, function(e){
          if (timer) clearTimeout(timer);
          throw failure(0, 'network', 'Keywords Everywhere could not be reached. Please check your connection and try again.');
        });
      }, function(e){
        if (timer) clearTimeout(timer);
        throw failure(0, 'network', 'Keywords Everywhere could not be reached. Please check your connection and try again.');
      });
    });
  };


  var dropDevice = function(code, message){
    _gen++;
    _device = null;
    _me = null;
    _good = {device: null, me: null};   // signed out is the state to return to from here on
    _signOut = {code: code || 'signed_out', message: message || '', at: Date.now()};
    return syncAccount().then(function(){ return storageSet({auth_signout: _signOut}); }).then(function(){
      // signed out from the account page, by support, or the account went away: the old key goes too, or the silent
      // exchange would sign this browser straight back in (2026-11-10 review, K1)
      if (code === 'device_signed_out') return forgetKey();
    });
  };


  /** the old API key leaves this browser and the silent exchange is switched off for good */
  var forgetKey = function(){
    _keyState = {off: true, at: Date.now()};
    return syncKey().then(function(){ return storageGet(['settings']); }).then(function(items){
      var settings = items.settings;
      if (settings && typeof settings.apiKey !== 'undefined' && settings.apiKey !== '') {
        settings.apiKey = '';
        return storageSet({settings: settings});
      }
    });
  };


  /** the answer of a sign-in call: the device and the /v1/me data are stored */
  var signedIn = function(json, email){
    var before = {device: _device, me: _me, signOut: _signOut};
    var gen = ++_gen;
    _device = {id: json.device.id, token: json.device.token, secret: json.device.secret, signed_in_at: Date.now(), email: (json.account && json.account.email) || email || ''};
    var data = Object.assign({}, json);
    delete data.device;
    _me = {at: Date.now(), data: data};
    _signOut = null;
    return syncAccount().then(function(stored){
      if (gen !== _gen) {
        // a sign-out or another sign-in happened while this one was being stored: theirs is the state, in memory and
        // (through the chain) in the store; this device is not used
        revoke(json.device.token);
        throw failure(409, 'superseded', 'Another sign-in or sign-out happened in the meantime.');
      }
      if (!stored) {
        // the store refused the device twice: the sign-in is not reported as done and the device just made is revoked
        // (a restart would have lost it anyway; reviewer round 1, R07). The browser returns to the last complete
        // state, and that state is written back: the store may hold a discarded sign-in whose write landed late (R4-01)
        _device = _good.device; _me = _good.me; _signOut = _device ? null : before.signOut; _gen++;
        revoke(json.device.token);
        return syncAccount().then(function(){
          throw failure(0, 'storage', 'This browser could not save the sign-in. Please free some disk space or restart the browser, then sign in again.');
        });
      }
      _good = {device: _device, me: _me};   // stored and current: this sign-in is done
      return storageRemove(['auth_signout']);
    }).then(function(){ return state(); });
  };


  /** best effort: a device the server made that this browser will not use (a superseded or unsaved sign-in) is signed out */
  var revoke = function(token){
    if (!token) return Promise.resolve();
    return call('sign-out', {auth: false, token: token, method: 'POST', body: {}, timeout: 15000}).then(function(){}, function(){});
  };


  /**
   * one sign-in call. explicit = the user asked for it (the website's hand-over): it starts a new generation, so an
   * older call still in flight loses. The silent key exchange is not explicit: it only counts when nothing else
   * happened while it was in flight (reviewer round 1, R01: a late exchange signed account A in after B had signed
   * in and out, and wrote over the "exchange off" flag).
   */
  var signInCall = function(path, body, explicit, own){
    // explicit: the newest thing the user started wins (_seq). silent (the key exchange): it also needs that nothing
    // at all happened since ITS start, which its caller captured before its own preparations (own = {gen, seq}, R2-01)
    var seq = explicit ? ++_seq : (own ? own.seq : _seq);
    var gen = own ? own.gen : _gen;
    var current = function(){ return seq === _seq && (explicit || gen === _gen); };
    if (!current()) return Promise.reject(failure(409, 'superseded', 'Another sign-in or sign-out happened in the meantime.'));
    return call(path, {auth: false, body: body}).then(function(json){
      if (!current()) {
        revoke(json && json.device ? json.device.token : null);
        throw failure(409, 'superseded', 'Another sign-in or sign-out happened in the meantime.');
      }
      return signedIn(json, '');
    });
  };


  var deviceInfo = function(){
    return {browser: browser(), name: deviceName()};
  };


  /**
   * the website's sign-in handed over (docs/extension-auth.md 12.4): the popup's Sign in button opens
   * /account/sign-in?for=extension, the site verifies the code behind its captcha and lands on /account/extension,
   * whose one-time token the content script js/cs-handoff.js passes here
   */
  var handoff = function(token){
    return signInCall('sign-in/handoff', {token: token, device: deviceInfo()}, true);
  };


  var exchangeKey = function(apiKey, own){
    return signInCall('sign-in/key', {api_key: apiKey, device: deviceInfo()}, false, own);
  };


  /**
   * the silent migration of an install that holds an API key and no device (first run after the update to 12.0.0, or
   * a browser that skipped the update event): one attempt a day; the key stays in settings for 60 days afterwards
   */
  var migrate = function(force){
    if (_migrating) return _migrating;   // one exchange at a time (2026-11-10 review, H1: two devices per install)
    _migrating = migrateOnce(force).then(function(st){ _migrating = null; return st; }, function(){ _migrating = null; return state(); });
    return _migrating;
  };


  var migrateOnce = function(force){
    return load().then(function(){
      // The generation is taken before the first step and checked after every wait: the reads and the write below
      // take time, and a sign-in or a sign-out in that time used to become the generation the exchange then accepted
      // as its own, so the old key's account replaced the newer sign-in or undid the sign-out (reviewer round 2,
      // R2-01). `mine()` = nothing happened since the start, nobody is signed in, the exchange is still allowed.
      var gen = _gen, seq = _seq;
      var mine = function(){ return gen === _gen && seq === _seq && !_device && !_keyState.off && !_keyState.rejectedAt; };
      if (!mine()) return state();   // signed in, signed out on purpose, or the key was refused: never again
      return storageGet(['settings', 'auth_migrate_at']).then(function(items){
        if (!mine()) return state();
        var settings = items.settings || {};
        var key = (settings.apiKey || '').trim();
        if (!key) return state();
        if (!force && items.auth_migrate_at && Date.now() - items.auth_migrate_at < MIGRATE_RETRY_MS) return state();
        return storageSet({auth_migrate_at: Date.now()}).then(function(){
          if (!mine()) return state();
          return exchangeKey(key, {gen: gen, seq: seq}).then(function(st){
            // the sign-in is stored. The key's 60 days are dated only if this browser is still signed in with it and
            // nobody switched the exchange off meanwhile (a sign-out right after must keep its "off")
            if (!_device || _keyState.off || _keyState.legacyUntil) return state();
            _keyState = {legacyUntil: Date.now() + LEGACY_KEY_MS};
            return syncKey().then(function(){ return state(); });
          }, function(err){
            if (err.code === 'superseded') return state();   // a sign-in or sign-out overtook the exchange: nothing is written
            if ((err.status === 401 || err.status === 410) && gen === _gen && !_keyState.off) {
              // the key is not valid any more, or the exchange is closed: the popup shows the sign-in; the key is not retried
              _keyState = {rejectedAt: Date.now(), rejectedMessage: err.message || ''};
              return syncKey().then(function(){ return state(); });
            }
            return state();   // network or server trouble: tried again tomorrow
          });
        });
      });
    });
  };


  /**
   * 60 days after the exchange the old key leaves the storage. A signed-in browser that still holds a key without a
   * date (signed in through the website before the exchange ran) gets its 60 days from now; a key that reappears after
   * the exchange was switched off (an older copy of the settings written back) is removed at once.
   */
  var pruneLegacyKey = function(){
    return load().then(function(){ return storageGet(['settings']); }).then(function(items){
      var settings = items.settings;
      if (!settings || !settings.apiKey) return;
      if (_keyState.off) return forgetKey();
      if (!_device) return;
      if (!_keyState.legacyUntil) {
        _keyState = Object.assign({}, _keyState, {legacyUntil: Date.now() + LEGACY_KEY_MS});
        return syncKey();
      }
      if (Date.now() > _keyState.legacyUntil) {
        settings.apiKey = '';
        return storageSet({settings: settings});
      }
    });
  };


  /** the user's own sign-out: the device is revoked, and the old key leaves with it (it would sign the browser back in) */
  var signOut = function(){
    return load().then(function(){
      // this browser is signed out FIRST, then the server is told with the token that was held: the answer of the
      // sign-out call changes nothing here any more, so one that arrives after a new sign-in cannot delete the new
      // device (reviewer round 1, R01)
      var token = _device ? _device.token : null;
      _seq++;   // the user's newest action: a sign-in still on its way is not used when it arrives
      return dropDevice('signed_out', '').then(function(){ return forgetKey(); }).then(function(){
        var gen = _gen;
        return revoke(token).then(function(){
          if (gen !== _gen) return;   // somebody signed in meanwhile: their state stands
          _signOut = null;
          return storageRemove(['auth_signout']);
        });
      });
    }).then(function(){ return state(); });
  };


  /** the /v1/me answer, cached ten minutes; force = after a purchase link was opened or the popup asks for fresh numbers */
  var me = function(force){
    return load().then(function(){
      if (!_device) throw failure(401, 'signed_out', 'Please sign in to Keywords Everywhere to use this feature.');
      if (!force && _me && Date.now() - _me.at < ME_TTL) return _me.data;
      var gen = _gen;
      if (_meFlight && _meFlight.gen === gen) return _meFlight.p;   // one request for everybody who asks meanwhile (R10)
      var p = call('me').then(function(data){
        if (gen !== _gen) return me(force);   // the account changed while the call was out: its answer is not this account's (R01)
        _me = {at: Date.now(), data: data};
        return syncMe().then(function(){ return data; });
      }, function(err){
        if (gen !== _gen) return me(force);
        if (err.status !== 401 && _me) return _me.data;   // the network or the server is unwell: the last answer stands
        throw err;
      });
      _meFlight = {gen: gen, p: p};
      var clear = function(){ if (_meFlight && _meFlight.p === p) _meFlight = null; };   // a failure is not kept: the next caller tries again
      p.then(clear, clear);
      return p;
    });
  };


  /** what the pages render from: signed in or not, the device, the cached entitlements, why the last token stopped */
  var state = function(){
    return load().then(function(){
      return {
        signedIn: !!_device,
        device: _device ? {id: _device.id, email: _device.email, signed_in_at: _device.signed_in_at} : null,
        me: _me ? _me.data : null,
        signedOut: _signOut,
        keyRejected: _keyState.rejectedAt ? {at: _keyState.rejectedAt, message: _keyState.rejectedMessage || ''} : null,
        browser: browser(),
        version: version
      };
    });
  };


  var clearSignedOutNotice = function(){
    _signOut = null;
    return storageRemove(['auth_signout']);
  };


  /**
   * the old getPlan answer the content scripts and the website bridge expect, from the entitlements: signed out reads
   * as "Invalid API Key" (free widgets), a free account as "subscription not found", an active one as the plan
   */
  var planAnswer = function(force){
    return me(force).then(function(data){
      var account = data.account || {};
      var extra = {device_id: _device ? _device.id : 0, config_rev: data.config_rev || 1, status: account.status || 'free', features: (data.entitlements || {}).features || {}, limits: (data.entitlements || {}).limits || {}};
      if (account.status !== 'active') {
        return Object.assign({error: true, data: 'subscription not found', credits: (data.usage || {}).credits}, extra);   // absent when the answer carries no balance
      }
      return Object.assign({error: '', data: Object.assign({
        plan: account.plan || '',
        expiry_date: account.expires_at || '',
        credits: (data.usage || {}).credits,
        email: account.email || '',
        user_id: account.id,
        plan_label: account.plan_label || ''
      }, extra)}, extra);
    }, function(err){
      // the old "Invalid API Key" answer keeps the content scripts on their free path; signed_out says whether the
      // browser really is signed out (a network failure with nothing cached is not; 2026-11-10 review, L31)
      return {error: true, data: 'Invalid API Key', signed_out: err.status === 401, code: err.code, message: err.message};
    });
  };


  /** true once a device is stored (the free features call the public hosts without one, API.js legacy()) */
  var hasDevice = function(){ return !!_device; };


  var limits = function(){
    return (_me && _me.data && _me.data.entitlements && _me.data.entitlements.limits) || {};
  };


  var currentListId = function(){
    return (_me && _me.data && _me.data.current_list_id) || null;
  };


  // ---- frames and links ----------------------------------------------------------------------------------------

  var base64url = function(bytes){
    var s = '';
    for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  };


  var hmac = function(secret, message){
    var enc = new TextEncoder();
    return crypto.subtle.importKey('raw', enc.encode(secret), {name: 'HMAC', hash: 'SHA-256'}, false, ['sign']).then(function(key){
      return crypto.subtle.sign('HMAC', key, enc.encode(message));
    }).then(function(sig){ return base64url(new Uint8Array(sig)); });
  };


  /**
   * a server-rendered frame page signed for this device: https://keywordseverywhere.com<path>?d=&w=&s=&<query>
   * (the popup's and settings' frames, the /ke/3 pages); null when signed out
   */
  var frameUrl = function(path, query){
    return load().then(function(){
      if (!_device) return null;
      var w = Math.floor(Date.now() / 1000 / 600);
      return hmac(_device.secret, _device.id + '|' + w + '|' + path).then(function(s){
        var url = new URL(SITE_URL + path);
        url.searchParams.set('d', _device.id);
        url.searchParams.set('w', w);
        url.searchParams.set('s', s);
        url.searchParams.set('version', version);
        if (query) {
          Object.keys(query).forEach(function(k){
            if (query[k] !== undefined && query[k] !== null) url.searchParams.set(k, query[k]);
          });
        }
        return url.toString();
      });
    });
  };


  /** a sign-in link to a site path (signed with the device secret; lands signed in on the site session); the plain URL when signed out */
  var link = function(to){
    return load().then(function(){
      if (!to || to.charAt(0) !== '/') to = '/account';
      if (!_device) return SITE_URL + to;
      var w = Math.floor(Date.now() / 1000 / 600);
      return hmac(_device.secret, _device.id + '|' + w + '|/account/device-link|' + to).then(function(s){
        return SITE_URL + '/account/device-link?d=' + _device.id + '&w=' + w + '&s=' + s + '&to=' + encodeURIComponent(to);
      });
    });
  };


  /** the widget's key-less URL parameters (docs/extension-auth.md 3.6) */
  var widgetParams = function(){
    var data = _me && _me.data ? _me.data : null;
    return {
      d: _device ? _device.id : 0,
      rev: data && data.config_rev ? data.config_rev : 1,
      promo: data && data.account && data.account.status === 'active' ? 0 : 1
    };
  };


  // ---- favourite lists ------------------------------------------------------------------------------------------

  var lists = function(){
    var gen = _gen;
    return call('favorites/lists').then(function(json){
      if (gen === _gen && _me && _me.data) { _me.data.current_list_id = json.current_list_id; syncMe(); }
      return json;
    });
  };

  var createList = function(name){ return call('favorites/lists', {body: {name: name}}); };
  var renameList = function(id, name){ return call('favorites/lists/' + id, {method: 'PUT', body: {name: name}}); };
  var deleteList = function(id){ return call('favorites/lists/' + id, {method: 'DELETE', body: {}}); };
  var setCurrentList = function(id){
    var gen = _gen;
    return call('devices/current-list', {method: 'PUT', body: {list_id: id || null}}).then(function(json){
      if (gen === _gen && _me && _me.data) { _me.data.current_list_id = json.current_list_id; syncMe(); }
      return json;
    });
  };


  return {
    load: load,
    call: call,
    state: state,
    me: me,
    planAnswer: planAnswer,
    limits: limits,
    hasDevice: hasDevice,
    generation: function(){ return _gen; },
    handoff: handoff,
    exchangeKey: exchangeKey,
    migrate: migrate,
    pruneLegacyKey: pruneLegacyKey,
    signOut: signOut,
    clearSignedOutNotice: clearSignedOutNotice,
    frameUrl: frameUrl,
    link: link,
    widgetParams: widgetParams,
    currentListId: currentListId,
    lists: lists,
    createList: createList,
    renameList: renameList,
    deleteList: deleteList,
    setCurrentList: setCurrentList,
    browser: browser,
    deviceName: deviceName
  };

})();
