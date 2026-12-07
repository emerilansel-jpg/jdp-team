/**
 * The Rank Tracker (4.1.0; it replaces the 4.0.0 "SERP snapshots"): the user's domains, the tracked keywords and
 * the checks (the first Google results page of a keyword at one moment). Runs in the background; the Rank Tracker
 * page (html/ranktracker.html) and the Google content script talk to it with rank.* messages.
 *
 *  - Checks live in the extension's IndexedDB (the 4.0.0 database, so its snapshots stay): store `snapshots` holds
 *    the full results, store `lite` (version 2) the hosts by position only, which is all the table and the charts
 *    need. Domains, keywords, the account and the run state live in chrome.storage.local.
 *  - Limits: MAX_KEYWORDS tracked keywords (the account's allowance when signed in); 100 checks per keyword in the
 *    browser, 400 when signed in (the account keeps every check, one per day). The first check of a keyword is never
 *    pruned, so "first position" stays true.
 *  - Signed in with a Keywords Everywhere account (rank.signin, the website's hand-off), everything is mirrored to
 *    ext.keywordseverywhere.com (/v1/rank...): sync() pushes what is new here and pulls what other browsers saved.
 *  - "Check all keywords": the run state names one tab; that tab's content script records the check of the keyword
 *    it shows, waits the pause and moves the tab to the next keyword (rank.run.*). One search at a time, never
 *    alongside a batch People Also Ask run.
 */
var RankTracker = (function () {

  var DB_NAME = 'db-serp-snapshots';
  var STORE = 'snapshots';
  var LITE = 'lite';
  var MAX_KEYWORDS = 100;
  var MAX_DOMAINS = 10;
  var PER_KEY_LOCAL = 100;
  var PER_KEY_ACCOUNT = 400;
  var API = 'https://ext.keywordseverywhere.com/v1/';
  var KEY = 'rank';
  var RUN = 'rankRun';
  var GOOGLE = 'rankGoogle';   // {signedIn, at}: what the last Google results page said (signed out, Google hides the result addresses: no check is possible)
  var dbPromise = null;

  /* ---------- small helpers ---------- */

  var hostOf = function (url) {
    try { return new URL(url).hostname.toLowerCase().replace(/^www\./, ''); } catch (e) { return ''; }
  };

  var cleanDomain = function (raw) {
    var d = String(raw || '').trim().toLowerCase().replace(/^[a-z][a-z0-9+.-]*:\/\//, '').replace(/[\/?#:].*$/, '').replace(/^www\./, '');
    return d.length <= 100 && /^([a-z0-9\u0080-￿]([a-z0-9\u0080-￿-]*[a-z0-9\u0080-￿])?\.)+[a-z0-9\u0080-￿-]{2,}$/.test(d) ? d : '';
  };

  var cleanKeyword = function (raw) {
    raw = raw || {};
    var host = String(raw.host || '').trim().toLowerCase();
    var query = String(raw.query || '').replace(/\s+/g, ' ').trim();
    var gl = String(raw.gl || '').trim().toLowerCase();
    var hl = String(raw.hl || '').trim().toLowerCase();
    if (!query || query.length > 200 || !/^[a-z0-9.-]{4,64}$/.test(host) || !/^[a-z-]{0,8}$/.test(gl) || !/^[a-z-]{0,12}$/.test(hl)) return null;
    return { key: [host, query.toLowerCase(), gl, hl].join('|'), query: query, host: host, gl: gl, hl: hl };
  };

  // the form a domain is compared in: what the browser makes of it as a host (bücher.de = xn--bcher-kva.de, the
  // form the result addresses come in; SM410-012). The stored domain stays as the user typed it.
  var canonDomain = function (d) {
    try { return new URL('http://' + d).hostname.toLowerCase().replace(/^www\./, '') || d; } catch (e) { return d; }
  };

  // SM410-016: the results of a check, whoever hands them over (the Google page, a backup file, the account), are
  // reduced to what a check is: up to 30 rows of a whole position from 1 to 100, an http(s) address and a title
  var cleanResults = function (list) {
    return (Array.isArray(list) ? list : []).filter(function (r) { return r && typeof r === 'object' && /^https?:\/\//i.test(String(r.url || '')); }).slice(0, 30)
      .map(function (r, i) {
        var pos = parseInt(r.position, 10);
        return { position: pos >= 1 && pos <= 100 ? pos : i + 1, url: String(r.url).slice(0, 500), title: String(r.title || '').slice(0, 200) };
      });
  };
  var cleanFeatures = function (raw) {
    var out = {};
    if (!raw || typeof raw !== 'object') return out;
    Object.keys(raw).slice(0, 40).forEach(function (k) {
      var v = raw[k];
      if (!/^[a-z0-9_]{1,40}$/i.test(k)) return;
      if (typeof v === 'boolean') out[k] = v;
      else if (typeof v === 'number' && isFinite(v)) out[k] = Math.max(0, Math.min(1000, Math.floor(v)));
    });
    return out;
  };
  // a check's time: whole milliseconds between 2015 and a day from now, else 0
  var cleanTime = function (t) {
    t = typeof t === 'number' && isFinite(t) ? Math.floor(t) : 0;
    return t >= 1420070400000 && t <= Date.now() + 86400000 ? t : 0;
  };

  var liteOf = function (record) {
    return { id: record.id, key: record.key, t: record.timestamp, h: (record.results || []).map(function (r) { return [parseInt(r.position, 10) || 0, hostOf(r.url)]; }) };
  };

  // SM410-002: a failed read is an error, never "nothing stored": the caller's change is refused and the stored
  // state stays as it was (a read that failed used to look like a new installation and was written back as one)
  var storageGet = function (key) {
    return new Promise(function (resolve, reject) {
      try {
        chrome.storage.local.get(key, function (res) {
          if (chrome.runtime.lastError) { reject(new Error(chrome.runtime.lastError.message || 'storage')); return; }
          resolve((res || {})[key]);
        });
      } catch (e) { reject(e); }
    });
  };
  var storageSet = function (key, value) {
    return new Promise(function (resolve, reject) {
      var o = {}; o[key] = value;
      chrome.storage.local.set(o, function () { if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message)); else resolve(value); });
    });
  };

  /* ---------- the database ---------- */

  var open = function () {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve, reject) {
      var request = indexedDB.open(DB_NAME, 2);
      request.onupgradeneeded = function (event) {
        var db = event.target.result;
        var tx = event.target.transaction;
        var store;
        if (!db.objectStoreNames.contains(STORE)) {
          store = db.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
          store.createIndex('key', 'key', { unique: false });
          store.createIndex('timestamp', 'timestamp', { unique: false });
        } else store = tx.objectStore(STORE);
        if (!db.objectStoreNames.contains(LITE)) {
          var lite = db.createObjectStore(LITE, { keyPath: 'id' });
          lite.createIndex('key', 'key', { unique: false });
          // the 4.0.0 snapshots get their light rows in the same upgrade transaction
          store.openCursor().onsuccess = function (e) {
            var cursor = e.target.result;
            if (!cursor) return;
            lite.put(liteOf(cursor.value));
            cursor.continue();
          };
        }
      };
      request.onsuccess = function (event) { resolve(event.target.result); };
      request.onerror = function (event) { dbPromise = null; reject(event.target.error); };
    });
    return dbPromise;
  };

  // fn gets the stores and returns a holder {value}; the promise resolves with the value when the transaction is done
  var tx = function (mode, fn) {
    return open().then(function (db) {
      return new Promise(function (resolve, reject) {
        var t = db.transaction([STORE, LITE], mode);
        var out = fn(t.objectStore(STORE), t.objectStore(LITE)) || {};
        t.oncomplete = function () { resolve(out.value); };
        t.onerror = function () { reject(t.error); };
        t.onabort = function () { reject(t.error || new Error('aborted')); };
      });
    });
  };

  var liteOfKey = function (key) {
    return tx('readonly', function (store, lite) {
      var out = { value: [] };
      lite.index('key').getAll(IDBKeyRange.only(key)).onsuccess = function (e) { out.value = (e.target.result || []).sort(function (a, b) { return a.t - b.t; }); };
      return out;
    });
  };

  var liteAll = function () {
    return tx('readonly', function (store, lite) {
      var out = { value: [] };
      lite.getAll().onsuccess = function (e) { out.value = e.target.result || []; };
      return out;
    });
  };

  var getCheck = function (id) {
    return tx('readonly', function (store) {
      var out = { value: null };
      store.get(id).onsuccess = function (e) { out.value = e.target.result || null; };
      return out;
    });
  };

  var removeChecks = function (ids) {
    if (!ids.length) return Promise.resolve();
    return tx('readwrite', function (store, lite) { ids.forEach(function (id) { store.delete(id); lite.delete(id); }); });
  };

  // removes the checks of ONE keyword: those under its key that carry its number; resolves with their ids
  var sweep = function (key, inst) {
    return tx('readwrite', function (store, lite) {
      var out = { value: [] };
      store.index('key').openCursor(IDBKeyRange.only(key)).onsuccess = function (e) {
        var cursor = e.target.result;
        if (!cursor) return;
        if ((cursor.value.inst || 0) === inst) { out.value.push(cursor.value.id); lite.delete(cursor.value.id); cursor.delete(); }
        cursor.continue();
      };
      return out;
    });
  };

  var addCheck = function (record) {
    return tx('readwrite', function (store, lite) {
      var out = { value: null };
      store.add(record).onsuccess = function (e) {
        record.id = e.target.result;
        out.value = record.id;
        lite.put(liteOf(record));
      };
      return out;
    });
  };

  // Several checks in ONE transaction, each asked about at the moment the transaction really runs (ok(record)): a
  // transaction can wait behind another one, and what was true when it was asked for (the account signed in, the
  // keyword tracked) may no longer be (SM410-004/006, round 2). Resolves with the ids of the checks that went in.
  var addChecks = function (records, ok) {
    return tx('readwrite', function (store, lite) {
      var out = { value: [] };
      store.count().onsuccess = function () {
        records.forEach(function (record) {
          if (!ok(record)) return;
          store.add(record).onsuccess = function (e) {
            record.id = e.target.result;
            out.value.push(record.id);
            lite.put(liteOf(record));
          };
        });
      };
      return out;
    });
  };

  /* ---------- state ---------- */

  // What the stored state cannot tell a piece of work that is already on its way (they live in memory: a restart of
  // the background ends that work too). `session` moves at every sign-in, sign-out and forced sign-out; keyGen[key]
  // moves whenever the keyword of that key is added or removed, so "the same key" is told from "the same keyword".
  // SM410-019 (round 3): keyGen moves only when the change of state that asked for it has been WRITTEN. bump() inside
  // an update only notes the key; update() publishes the notes after its write succeeded. A change that could not be
  // written (the keyword is still tracked, or still not tracked) leaves every mark as it was.
  var session = 0;
  var keyGen = {};
  var noted = null;
  var bump = function (key) { if (noted) noted.push(key); };

  var stateQueue = Promise.resolve();
  var defaults = function () { return { domains: [], keywords: {}, auto: true, account: null, cursor: 0, pending: [], removed: [], limit: MAX_KEYWORDS, lastExport: 0, domainsDirty: false, domainsRev: 0, domainsMerge: false, delGen: 0, seq: 0, sweeps: [], migrated: false, rekeyed: false }; };

  var read = function () {
    return storageGet(KEY).then(function (s) {
      var d = defaults();
      s = s && typeof s === 'object' ? s : {};
      Object.keys(d).forEach(function (k) { if (s[k] === undefined) s[k] = d[k]; });
      return s;
    });
  };

  // every change of the state goes through one queue: read the stored state, change it, write it
  var update = function (fn) {
    var run = stateQueue.then(function () {
      return read().then(function (s) {
        var marks = noted = [], result;
        try { result = fn(s); } finally { noted = null; }
        return storageSet(KEY, s).then(function () {
          marks.forEach(function (key) { keyGen[key] = (keyGen[key] || 0) + 1; });
          return result === undefined ? s : result;
        });
      });
    });
    stateQueue = run.then(function () { }, function () { });
    return run;
  };

  // SM410-018 (round 3): every keyword that is added gets a number of its own (`inst`), and every check carries the
  // number of the keyword it was stored for. A keyword deleted and added again under the same key is another
  // keyword: what is cleaned up after a delete are the checks of the deleted one, never those of its successor.
  // (Keywords and checks from before this have no number: 0.)
  var newKeyword = function (s, kw, synced, added) {
    s.seq = (s.seq || 0) + 1;
    s.keywords[kw.key] = { query: kw.query, host: kw.host, gl: kw.gl, hl: kw.hl, added: added || Date.now(), synced: !!synced, inst: s.seq };
    bump(kw.key);
  };

  // the state as it stands at this point of the queue, together with the marks above, nothing written
  var peek = function (fn) {
    var run = stateQueue.then(function () { return read().then(fn); });
    stateQueue = run.then(function () { }, function () { });
    return run;
  };

  // SM410-020 (round 4): the cleanup after a delete is an OBLIGATION kept in the stored state. The delete writes
  // {key, inst} into `sweeps` together with the removal of the keyword; the entry leaves only after the sweep of that
  // keyword's checks has committed in both stores. A sweep that fails (the database refused the transaction) stays
  // owed and is tried again whenever the state is read for a page, a keyword is removed, and at every sync,
  // also after a restart of the background. One run at a time; a failed entry does not hold up the others.
  var sweeping = Promise.resolve();
  var runSweeps = function () {
    var run = sweeping.then(function () {
      return read().then(function (s) {
        var failed = null;
        return s.sweeps.slice().reduce(function (p, o) {
          return p.then(function () {
            return sweep(o.key, o.inst || 0).then(function (ids) {
              return update(function (st) {
                st.sweeps = st.sweeps.filter(function (x) { return !(x.key === o.key && (x.inst || 0) === (o.inst || 0)); });
                st.pending = st.pending.filter(function (id) { return ids.indexOf(id) === -1; });
              });
            }).then(null, function (e) { failed = failed || e || new Error('cleanup failed'); });
          });
        }, Promise.resolve()).then(function () { if (failed) throw failed; return true; });
      });
    });
    sweeping = run.then(function () { }, function () { });
    return run;
  };
  var owe = function (s, key, inst) {
    if (!s.sweeps.some(function (x) { return x.key === key && (x.inst || 0) === inst; })) s.sweeps.push({ key: key, inst: inst });
  };

  var limitOf = function (s) { return s.account ? (parseInt(s.limit, 10) || MAX_KEYWORDS) : MAX_KEYWORDS; };

  // 4.0.0 kept snapshots of any query: the newest of them become the tracked keywords, once
  // SM410-005: a 4.0.0 key is host|query|gl|hl with the query as typed (lower case only): the query may hold "|"
  // itself, so the host is the first part and gl, hl the last two
  var parseOldKey = function (key) {
    var p = String(key).split('|');
    if (p.length < 4) return null;
    return cleanKeyword({ host: p[0], query: p.slice(1, p.length - 2).join('|'), gl: p[p.length - 2], hl: p[p.length - 1] });
  };

  // ... and its checks are moved to the key of today (spaces folded, gl and hl in lower case), in both stores and
  // in one transaction, so the history of such a keyword stays attached to it
  var rekey = function () {
    return read().then(function (s) {
      if (s.rekeyed) return null;
      return liteAll().then(function (rows) {
        var map = {}, any = false;
        rows.forEach(function (r) {
          if (map[r.key] !== undefined) return;
          var kw = parseOldKey(r.key);
          map[r.key] = kw && kw.key !== r.key ? kw.key : '';
          if (map[r.key]) any = true;
        });
        if (!any) return null;
        return tx('readwrite', function (store, lite) {
          store.openCursor().onsuccess = function (e) {
            var cursor = e.target.result;
            if (!cursor) return;
            var v = cursor.value;
            if (map[v.key]) { v.key = map[v.key]; cursor.update(v); lite.put(liteOf(v)); }
            cursor.continue();
          };
        });
      }).then(function () { return update(function (st) { st.rekeyed = true; }); });
    }).then(null, function (e) { console.log(e); return null; });   // a failed move is tried again at the next start; the tracker opens either way
  };

  var migrate = function () {
    return rekey().then(read).then(function (s) {
      if (s.migrated) return s;
      return liteAll().then(function (rows) {
        var last = {};
        rows.forEach(function (r) { if (!last[r.key] || last[r.key] < r.t) last[r.key] = r.t; });
        var keys = Object.keys(last).sort(function (a, b) { return last[b] - last[a]; }).slice(0, MAX_KEYWORDS);
        return storageGet('settings').then(function (settings) {
          return update(function (st) {
            if (st.migrated) return;
            keys.forEach(function (key) {
              var kw = parseOldKey(key);
              if (kw && !st.keywords[kw.key]) st.keywords[kw.key] = { query: kw.query, host: kw.host, gl: kw.gl, hl: kw.hl, added: last[key], synced: false };
            });
            if (settings && typeof settings.googleSerpAutoSnapshot === 'boolean') st.auto = settings.googleSerpAutoSnapshot || keys.length === 0;
            st.migrated = true;
          });
        });
      });
    });
  };

  var publicState = function () {
    var state = migrate().then(read).then(function (s) {
      return s.sweeps.length ? runSweeps().then(read, function () { return s; }) : s;   // a cleanup still owed is tried again
    });
    return Promise.all([state, storageGet(RUN), storageGet(GOOGLE)]).then(function (res) {
      var s = res[0];
      return {
        domains: s.domains, auto: !!s.auto, limit: limitOf(s), maxDomains: MAX_DOMAINS, lastExport: s.lastExport || 0,
        account: s.account ? { email: s.account.email || '', lastSync: s.account.lastSync || 0, error: s.account.error || '', refused: s.account.refused || 0 } : null,
        keywords: Object.keys(s.keywords).map(function (key) { var k = s.keywords[key]; return { key: key, query: k.query, host: k.host, gl: k.gl, hl: k.hl, added: k.added || 0 }; }),
        run: res[1] || null,
        googleSignedOut: !!(res[2] && res[2].signedIn === false)
      };
    });
  };

  /* ---------- keywords, domains, checks ---------- */

  var setDomains = function (list) {
    var clean = [];
    (Array.isArray(list) ? list : []).forEach(function (d) { d = cleanDomain(d); if (d && clean.indexOf(d) === -1) clean.push(d); });
    clean = clean.slice(0, MAX_DOMAINS);
    return update(function (s) { s.domains = clean; s.domainsDirty = true; s.domainsRev = (s.domainsRev || 0) + 1; }).then(function () { syncSoon(); return clean; });
  };

  var addKeyword = function (raw) {
    var kw = cleanKeyword(raw);
    if (!kw) return Promise.resolve({ ok: false, reason: 'invalid' });
    return update(function (s) {
      if (s.keywords[kw.key]) return { ok: true, key: kw.key, known: true };
      if (Object.keys(s.keywords).length >= limitOf(s)) return { ok: false, reason: 'limit', limit: limitOf(s) };
      newKeyword(s, kw, false);
      // Deleted before and wanted again: its key STAYS in `removed` until the account has confirmed the delete. The
      // account must first forget the old keyword with its history; until then this one is neither taken as saved
      // nor sent up (doSync), and its checks wait in the queue. Dropping the key here left the old history in the
      // account, from where it came back (round 2).
      return { ok: true, key: kw.key };
    }).then(function (res) { if (res.ok && !res.known) syncSoon(); return res; });
  };

  // tells the account which keywords were deleted here; a failed call leaves them waiting for the next sync
  var flushRemoved = function () {
    return read().then(function (s) {
      var keys = s.removed.slice(0, 500);
      if (!keys.length || !s.account) return null;
      var tok = s.account.token;
      return api('DELETE', 'rank/keywords', { keys: keys }, tok).then(function () {
        return update(function (st) { if (st.account && st.account.token === tok) st.removed = st.removed.filter(function (k) { return keys.indexOf(k) === -1; }); });
      }, function () { return null; });
    });
  };

  var removeKeyword = function (key) {
    return update(function (s) {
      var had = s.keywords[key];
      delete s.keywords[key];
      // the account must forget it too: the key waits in `removed` until the account has confirmed the delete, and a
      // sync never takes it back from the account meanwhile (owner's test 2026-11-14: a sync that asked the account
      // before the delete had arrived brought deleted keywords back, and the limit message stayed)
      // SM410-006: a keyword not yet marked as saved waits there as well (its first upload may be on its way and
      // would create it in the account after all), and delGen tells a sync whose answer was asked for before this
      // delete that its list is older than the delete
      if (had && s.account && s.removed.indexOf(key) === -1) s.removed.push(key);
      // its checks are owed a cleanup from this write on (SM410-020): those of the keyword that was deleted, not
      // those of a keyword added again under its key meanwhile (SM410-018)
      if (had) { s.delGen = (s.delGen || 0) + 1; bump(key); owe(s, key, had.inst || 0); }
      return had || null;
    }).then(function () {
      // also when the keyword was already gone: a cleanup that failed before is finished by asking again
      return runSweeps().then(function () {
        return serial(flushRemoved).then(function () { return true; }, function () { return true; });
      });
    });
  };

  // the checks of a keyword beyond the browser's allowance go, oldest first, but never the first one
  var prune = function (key, max, ok) {
    return tx('readwrite', function (store, lite) {
      lite.index('key').getAll(IDBKeyRange.only(key)).onsuccess = function (e) {
        var rows = (e.target.result || []).sort(function (a, b) { return a.t - b.t; });
        if (rows.length <= max || (ok && !ok())) return;
        rows.slice(1, rows.length - max + 1).forEach(function (r) { store.delete(r.id); lite.delete(r.id); });
      };
    });
  };

  /**
   * a check from the Google page. data: {query, host, gl, hl, results, features, track}; track = the user asked for
   * it (the keyword is added when it is new), otherwise only a tracked keyword is recorded.
   */
  var saveCheck = function (data) {
    var kw = cleanKeyword(data);
    var results = cleanResults(data.results);
    if (!kw) return Promise.resolve({ ok: false, reason: 'invalid' });
    if (!results.length) return Promise.resolve({ ok: false, reason: 'empty' });
    return read().then(function (s) {
      if (s.keywords[kw.key]) return { ok: true };
      return data.track ? addKeyword(kw) : { ok: false, reason: 'untracked' };
    }).then(function (res) {
      if (!res.ok) return res;
      var record = { key: kw.key, query: kw.query, host: kw.host, results: results, features: cleanFeatures(data.features), timestamp: Math.floor(Date.now() / 1000) * 1000 };
      // the check goes in only while the keyword it was taken for is still the tracked one (a delete in between
      // would leave a check without a keyword, which a later keyword of the same key would show as its own)
      return peek(function (s) { return s.keywords[kw.key] ? { gen: keyGen[kw.key] || 0, inst: s.keywords[kw.key].inst || 0 } : null; }).then(function (at) {
        if (!at) return [];
        record.inst = at.inst;
        return addChecks([record], function () { return (keyGen[kw.key] || 0) === at.gen; });
      }).then(function (ids) {
        var id = ids[0];
        if (!id) return { ok: false, reason: 'untracked' };
        return update(function (s) { s.pending.push(id); return s.account ? PER_KEY_ACCOUNT : PER_KEY_LOCAL; }).then(function (max) {
          return prune(kw.key, max);
        }).then(function () { syncSoon(); return { ok: true, id: id, timestamp: record.timestamp, key: kw.key }; });
      });
    });
  };

  var deleteCheck = function (id) {
    return getCheck(id).then(function (record) {
      if (!record) return false;
      return removeChecks([id]).then(function () {
        return update(function (s) {
          var wasPending = s.pending.indexOf(id) !== -1;
          s.pending = s.pending.filter(function (p) { return p !== id; });
          return { signedIn: !!s.account, wasPending: wasPending };
        });
      }).then(function (st) {
        if (st.signedIn && !st.wasPending) api('DELETE', 'rank/checks', { key: record.key, at: record.timestamp }).catch(function () { });
        return true;
      });
    });
  };

  var listChecks = function (key) {
    return tx('readonly', function (store) {
      var out = { value: [] };
      store.index('key').getAll(IDBKeyRange.only(key)).onsuccess = function (e) {
        out.value = (e.target.result || []).map(function (v) { return { id: v.id, timestamp: v.timestamp, count: (v.results || []).length }; }).sort(function (a, b) { return b.timestamp - a.timestamp; });
      };
      return out;
    });
  };

  /* ---------- backup file ---------- */

  var exportAll = function () {
    return Promise.all([read(), tx('readonly', function (store) {
      var out = { value: [] };
      store.getAll().onsuccess = function (e) { out.value = e.target.result || []; };
      return out;
    })]).then(function (res) {
      var s = res[0];
      return update(function (st) { st.lastExport = Date.now(); }).then(function () {
        return {
          app: 'seominion-rank-tracker', version: 1, exported: new Date().toISOString(), domains: s.domains,
          keywords: Object.keys(s.keywords).map(function (key) { var k = s.keywords[key]; return { query: k.query, host: k.host, gl: k.gl, hl: k.hl }; }),
          // SM410-022 (round 6): only the checks of the keyword as it is tracked now; a deleted keyword's rows that
          // still wait for their cleanup stay out of the file (no number = 0)
          checks: res[1].filter(function (r) { return s.keywords[r.key] && (r.inst || 0) === (s.keywords[r.key].inst || 0); }).map(function (r) { return { key: r.key, timestamp: r.timestamp, results: r.results, features: r.features || {} }; })
        };
      });
    });
  };

  // a backup file is merged into what is here: new domains and keywords up to the limits, checks that are not here yet
  var importAll = function (data) {
    if (!data || data.app !== 'seominion-rank-tracker' || !Array.isArray(data.keywords) || !Array.isArray(data.checks)) return Promise.resolve({ ok: false, reason: 'format' });
    return read().then(function (s0) {
      if (s0.account) return { ok: false, reason: 'signed-in' };
      var refused = 0;
      return update(function (s) {
        (Array.isArray(data.domains) ? data.domains : []).forEach(function (d) { d = cleanDomain(d); if (d && s.domains.indexOf(d) === -1 && s.domains.length < MAX_DOMAINS) s.domains.push(d); });
        data.keywords.slice(0, 5000).forEach(function (raw) {
          var kw = cleanKeyword(raw);
          if (!kw || s.keywords[kw.key]) return;
          if (Object.keys(s.keywords).length >= limitOf(s)) { refused++; return; }
          newKeyword(s, kw, false);
        });
        return Object.assign({}, s.keywords);
      }).then(function (keywords) {
        return liteAll().then(function (rows) {
          var have = {};
          rows.forEach(function (r) { have[r.key + '@' + Math.floor(r.t / 1000)] = true; });
          // SM410-016: every check of the file is rebuilt from validated parts; one that is not a check is left out
          var fresh = [];
          data.checks.forEach(function (c) {
            if (fresh.length >= 20000 || !c || typeof c !== 'object' || typeof c.key !== 'string' || !keywords[c.key]) return;
            var results = cleanResults(c.results), at = cleanTime(c.timestamp);
            if (!results.length || !at) return;
            var id = c.key + '@' + Math.floor(at / 1000);
            if (have[id]) return;
            have[id] = true;
            fresh.push({ key: c.key, results: results, features: cleanFeatures(c.features), timestamp: at });
          });
          var ids = [];
          return fresh.reduce(function (p, c) {
            return p.then(function () {
              var k = keywords[c.key];
              return addCheck({ key: c.key, query: k.query, host: k.host, results: c.results, features: c.features, timestamp: c.timestamp, inst: k.inst || 0 }).then(function (id) { ids.push(id); });
            });
          }, Promise.resolve()).then(function () {
            return update(function (s) { s.pending = s.pending.concat(ids); });
          }).then(function () {
            return Promise.all(Object.keys(keywords).map(function (key) { return prune(key, PER_KEY_LOCAL); }));
          }).then(function () { return { ok: true, checks: ids.length, refused: refused }; });
        });
      });
    });
  };

  /* ---------- the account ---------- */

  var browserName = function () {
    var ua = navigator.userAgent;
    return /Firefox\//.test(ua) ? 'firefox' : (/Edg\//.test(ua) ? 'edge' : 'chrome');
  };

  // SM410-011: no call to the account waits longer than this, headers and body together
  var API_TIMEOUT = 20000;

  var api = function (method, path, body, token) {
    return (token ? Promise.resolve(token) : read().then(function (s) { return s.account ? s.account.token : ''; })).then(function (t) {
      var headers = { 'Accept': 'application/json', 'X-KE-Version': 'sm-' + chrome.runtime.getManifest().version, 'X-KE-Browser': browserName() };
      if (t && t !== '-') headers.Authorization = 'Bearer ' + t;
      if (body !== undefined) headers['Content-Type'] = 'application/json';
      var ctl = new AbortController();
      var timer = setTimeout(function () { ctl.abort(); }, API_TIMEOUT);
      return fetch(API + path, { method: method, headers: headers, body: body === undefined ? undefined : JSON.stringify(body), credentials: 'omit', cache: 'no-store', signal: ctl.signal }).then(function (r) {
        return r.json().then(null, function () { return null; }).then(function (json) {
          var isObject = !!json && typeof json === 'object';
          // an answer that cannot be read is an error, never an empty answer (an empty keyword list would read as
          // "the account holds nothing")
          if (r.ok) { if (!isObject) throw new Error('unreadable answer'); return json; }
          var err = new Error((isObject && json.error && json.error.message) || ('HTTP ' + r.status));
          err.status = r.status;
          err.code = (isObject && json.error && json.error.code) || '';
          throw err;
        });
      }).then(function (v) { clearTimeout(timer); return v; }, function (e) {
        clearTimeout(timer);
        if (ctl.signal.aborted) { e = new Error('no answer in ' + Math.round(API_TIMEOUT / 1000) + ' s'); e.code = 'timeout'; }
        throw e;
      });
    });
  };

  // SM410-004: a sync belongs to the account it started for (its device token). Every change it makes to the state
  // goes through updateFor, which refuses when that account is no longer the signed-in one (sign-out, another
  // sign-in): an answer that arrives late changes nothing.
  var staleError = function () { var e = new Error('stale'); e.stale = true; return e; };
  var updateFor = function (tok, fn) {
    return update(function (s) { if (!s.account || s.account.token !== tok) throw staleError(); return fn(s); });
  };
  var liveFor = function (tok) {
    return read().then(function (s) { if (!s.account || s.account.token !== tok) throw staleError(); return s; });
  };

  // the calls that change the account run one after another: a sync, and the delete call of a keyword removed
  // between two syncs (a delete that overtook the upload of the same keyword would leave the two sides apart)
  var net = Promise.resolve();
  var serial = function (fn) {
    var p = net.then(fn, fn);
    net = p.then(function () { }, function () { });
    return p;
  };

  // the website's one-time hand-off token becomes this browser's device
  var signIn = function (token) {
    var names = { chrome: 'Chrome', edge: 'Edge', firefox: 'Firefox' };
    return api('POST', 'sign-in/handoff', { token: String(token || ''), app: 'seominion', device: { browser: browserName(), name: 'SEO Minion on ' + names[browserName()] } }, '-').then(function (res) {
      if (!res.device || !res.device.token) throw new Error('no device');
      var email = (res.account && res.account.email) || '';
      return update(function (s) {
        session++;
        s.account = { token: res.device.token, email: String(email), lastSync: 0, error: '', refused: 0 };
        s.cursor = 0;
        s.removed = [];
        // SM410-007: the first sync joins the account's domains and this browser's (the account's first)
        s.domainsMerge = true;
        s.domainsDirty = false;
        Object.keys(s.keywords).forEach(function (k) { s.keywords[k].synced = false; });
      });
    }).then(function () {
      // everything already in this browser goes up at the first sync
      return liteAll().then(function (rows) { return update(function (s) { s.pending = rows.map(function (r) { return r.id; }); }); });
    }).then(function () {
      syncing = null;   // a sync still under way belongs to the account before: this one gets its own
      return sync();
    }).then(function () { return { ok: true }; }, function (e) { return { ok: false, error: e.message }; });
  };

  // SM410-011: this browser is signed out at once; the account is told after, and a call that hangs holds nothing up
  var signOut = function () {
    session++;   // from this moment no work of the account that is leaving puts anything into this browser
    return read().then(function (s) {
      var tok = s.account ? s.account.token : '';
      return update(function (st) { st.account = null; st.cursor = 0; st.limit = MAX_KEYWORDS; st.removed = []; st.domainsDirty = false; st.domainsMerge = false; }).then(function () {
        syncing = null;
        if (tok) api('POST', 'sign-out', {}, tok).catch(function () { });
        return true;
      });
    });
  };

  var syncing = null;
  var syncTimer = null;
  var syncSoon = function () {
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(function () { syncTimer = null; sync(); }, 1500);
  };

  var doSync = function () {
    var tok = '';
    var sess = session;
    var again = false;   // something changed here while a call was on its way: another sync follows
    return read().then(function (s0) {
      if (!s0.account) return { ok: false, reason: 'signed-out' };
      tok = s0.account.token;
      return flushRemoved().then(function () { return liveFor(tok); }).then(function (s1) {
        var gen = s1.delGen || 0;
        return api('GET', 'rank', undefined, tok).then(function (server) {
          if (!Array.isArray(server.keywords)) throw new Error('unreadable answer');
          return [server, gen];
        });
      }).then(function (got) {
        var server = got[0], gen = got[1];
        var serverKeys = {};
        server.keywords.forEach(function (k) { if (k && typeof k.key === 'string') serverKeys[k.key] = k; });
        var serverDomains = [];
        (Array.isArray(server.domains) ? server.domains : []).forEach(function (d) { d = cleanDomain(d); if (d && serverDomains.indexOf(d) === -1 && serverDomains.length < MAX_DOMAINS) serverDomains.push(d); });
        return updateFor(tok, function (s) {
          s.limit = (server.limits && server.limits.keywords) || MAX_KEYWORDS;
          // SM410-006: a keyword deleted here after the list was asked for is not taken back from that list: one
          // still waiting in `removed`, and (delGen moved) one whose delete the account has confirmed meanwhile
          var waiting = {};
          s.removed.forEach(function (k) { waiting[k] = true; });
          var older = (s.delGen || 0) !== gen;
          if (older) again = true;
          // keywords: the account's list is the truth for what was saved there before; what is new here goes up
          Object.keys(s.keywords).forEach(function (key) { if (s.keywords[key].synced && !serverKeys[key]) { owe(s, key, s.keywords[key].inst || 0); delete s.keywords[key]; bump(key); } });
          Object.keys(serverKeys).forEach(function (key) {
            var k = serverKeys[key];
            // a key that waits in `removed` is the OLD keyword in the account: a keyword added again under it is
            // not that one, and is not taken as saved before the account has forgotten the old one
            if (waiting[key]) { if (s.keywords[key]) again = true; return; }
            if (s.keywords[key]) { s.keywords[key].synced = true; return; }
            if (older) return;
            var kw = cleanKeyword(k);
            if (kw) newKeyword(s, { key: key, query: kw.query, host: kw.host, gl: kw.gl, hl: kw.hl }, true);
          });
          // SM410-007/008: the domains. First sync after a sign-in: both lists joined. After that the account's list
          // is taken as it is (an empty one too) unless a change made here still waits to go up; a change goes up
          // with its number, an empty list included.
          if (s.domainsMerge) {
            var merged = serverDomains.slice();
            s.domains.forEach(function (d) { if (merged.indexOf(d) === -1 && merged.length < MAX_DOMAINS) merged.push(d); });
            s.domainsDirty = merged.length !== serverDomains.length;
            s.domains = merged;
            s.domainsMerge = false;
          } else if (!s.domainsDirty) s.domains = serverDomains;
          var fresh = Object.keys(s.keywords).filter(function (key) { return !s.keywords[key].synced && !waiting[key]; });
          return { fresh: fresh, list: fresh.map(function (key) { var k = s.keywords[key]; return { query: k.query, host: k.host, gl: k.gl, hl: k.hl }; }),
            domains: s.domainsDirty ? { list: s.domains.slice(), rev: s.domainsRev || 0 } : null };
        }).then(function (todo) {
          // the checks of keywords deleted in another browser go here too: those of the keyword that was dropped
          // from the state above (its number), so a keyword added again under the same key keeps what it saved since
          // (owed in the state by the write above; one that fails now is tried again later and does not fail the sync)
          return runSweeps().then(null, function () { }).then(function () {
            if (!todo.domains) return null;
            return api('PUT', 'rank/domains', { domains: todo.domains.list }, tok).then(function () {
              // SM410-008: only the list that went up is confirmed; one changed meanwhile goes up with the next sync
              return updateFor(tok, function (s) { if ((s.domainsRev || 0) === todo.domains.rev) s.domainsDirty = false; else again = true; });
            });
          }).then(function () {
            if (!todo.fresh.length) return updateFor(tok, function (s) { s.account.refused = 0; });
            return api('POST', 'rank/keywords', { keywords: todo.list }, tok).then(function (res) {
              var refused = {}, count = 0;
              (Array.isArray(res.refused) ? res.refused : []).forEach(function (k) { refused[k] = true; });
              // SM410-001: only the keywords that went up in this call are confirmed, never one added meanwhile.
              // SM410-006: one deleted here while the call was on its way exists in the account now: it waits in
              // `removed` for the next delete call.
              return updateFor(tok, function (s) {
                todo.fresh.forEach(function (key) {
                  if (refused[key]) { if (s.keywords[key]) count++; return; }
                  var waits = s.removed.indexOf(key) !== -1;
                  if (s.keywords[key] && !waits) s.keywords[key].synced = true;
                  else if (s.keywords[key]) again = true;   // deleted and added again meanwhile: the account's copy goes first
                  else { if (!waits) s.removed.push(key); again = true; }
                });
                s.account.refused = count;
              });
            }, function (e) {
              if (e.code !== 'rank_keyword_limit') throw e;
              return updateFor(tok, function (s) { s.account.refused = todo.fresh.length; });
            });
          });
        });
      }).then(function () { return pushPending(tok, 0); }).then(function () { return pull(tok, sess); }).then(function () {
        return updateFor(tok, function (s) { s.account.lastSync = Date.now(); s.account.error = ''; });
      }).then(function () { if (again) syncSoon(); return { ok: true }; });
    }).catch(function (e) {
      // SM410-004: the failure of a sync touches only the account it ran for
      if (e && e.stale) return { ok: false, reason: 'stale' };
      if (e && e.status === 401) return update(function (s) { if (s.account && s.account.token === tok) { session++; s.account = null; s.cursor = 0; } }).then(function () { return { ok: false, reason: 'signed-out' }; });
      return update(function (s) { if (s.account && s.account.token === tok) s.account.error = String((e && e.message) || e); }).then(function () { return { ok: false, reason: 'error' }; });
    });
  };

  var sync = function () {
    if (syncing) return syncing;
    var p = serial(doSync).then(function (r) { return r; }, function () { return { ok: false }; });
    syncing = p;
    p.then(function () { if (syncing === p) syncing = null; });
    return p;
  };

  // The checks saved here and not yet in the account, 50 a call. SM410-003: a check leaves the queue when the account
  // has it, or when it or its keyword no longer exists here; the check of a keyword the account has not taken (yet)
  // stays in the queue and goes up once the keyword is accepted. `skip` = how many such checks stay in front.
  var pushPending = function (tok, skip) {
    return liveFor(tok).then(function (s) {
      var ids = s.pending.slice(skip, skip + 50);
      if (!ids.length) return null;
      return Promise.all(ids.map(getCheck)).then(function (records) {
        var checks = [], done = [], kept = 0;
        records.forEach(function (r, i) {
          var k = r && s.keywords[r.key];
          // SM410-021 (round 5): a check goes up only for the keyword it was saved for. One that carries the number
          // of a deleted keyword (its cleanup may still be owed) leaves the queue and never reaches the account,
          // also when the same keyword was added again; the owed sweep removes its row. No number = 0.
          if (!r || !k || (r.inst || 0) !== (k.inst || 0)) done.push(ids[i]);
          else if (!k.synced) kept++;
          else { checks.push({ key: r.key, at: r.timestamp, results: r.results, features: r.features || {} }); done.push(ids[i]); }
        });
        return (checks.length ? api('POST', 'rank/checks', { checks: checks }, tok) : Promise.resolve()).then(function () {
          return done.length ? updateFor(tok, function (st) { st.pending = st.pending.filter(function (id) { return done.indexOf(id) === -1; }); }) : null;
        }).then(function () { return pushPending(tok, skip + kept); });
      });
    });
  };

  // What the account holds beyond this browser's cursor; a check already here (same keyword, same second) is skipped.
  // Round 2 (SM410-004, SM410-006): the answer is put into the database under two conditions that are asked INSIDE
  // the database transaction, when it really runs: the account that asked is still the signed-in one (`session`), and
  // the keyword of each check is still the keyword it was when the page was asked for (keyGen: not deleted since, not
  // deleted and added again) and was not waiting in `removed` then. A sign-out or a delete that happens while the
  // answer or the database is on its way therefore wins; the same holds for the pruning that follows.
  var pull = function (tok, sess) {
    return peek(function (s) {
      if (!s.account || s.account.token !== tok || session !== sess) throw staleError();
      var gens = {}, waiting = {};
      Object.keys(s.keywords).forEach(function (key) { gens[key] = keyGen[key] || 0; });
      s.removed.forEach(function (k) { waiting[k] = true; });
      return { cursor: parseInt(s.cursor, 10) || 0, keywords: s.keywords, gens: gens, waiting: waiting };
    }).then(function (snap) {
      return api('GET', 'rank/checks?after=' + snap.cursor + '&limit=200', undefined, tok).then(function (page) {
        var checks = Array.isArray(page.checks) ? page.checks : [];
        if (!checks.length) return null;
        var last = parseInt(checks[checks.length - 1] && checks[checks.length - 1].id, 10);
        if (!(last > snap.cursor)) return null;   // a page that does not move the cursor would be asked for again and again
        var current = function (key) { return session === sess && (keyGen[key] || 0) === snap.gens[key]; };
        return liteAll().then(function (rows) {
          var have = {};
          rows.forEach(function (r) { have[r.key + '@' + Math.floor(r.t / 1000)] = true; });
          var records = [];
          checks.forEach(function (c) {
            var k = c && typeof c.key === 'string' && !snap.waiting[c.key] ? snap.keywords[c.key] : null;
            var results = k ? cleanResults(c.results) : [], at = k ? cleanTime(c.at) : 0;
            if (!k || !results.length || !at || have[c.key + '@' + Math.floor(at / 1000)]) return;
            have[c.key + '@' + Math.floor(at / 1000)] = true;
            records.push({ key: c.key, query: k.query, host: k.host, results: results, features: cleanFeatures(c.features), timestamp: at, inst: k.inst || 0 });
          });
          return addChecks(records, function (r) { return current(r.key); });
        }).then(function () {
          var touched = {};
          checks.forEach(function (c) { if (c && typeof c.key === 'string' && snap.keywords[c.key]) touched[c.key] = true; });
          return Promise.all(Object.keys(touched).map(function (key) { return prune(key, PER_KEY_ACCOUNT, function () { return current(key); }); }));
        }).then(function () {
          return updateFor(tok, function (st) { if (session !== sess) throw staleError(); st.cursor = last; });
        }).then(function () { return page.next ? pull(tok, sess) : null; });
      });
    });
  };

  /* ---------- "Check all keywords" ---------- */

  var searchUrl = function (k) {
    var u = 'https://' + k.host + '/search?q=' + encodeURIComponent(k.query);
    if (k.gl) u += '&gl=' + encodeURIComponent(k.gl);
    if (k.hl) u += '&hl=' + encodeURIComponent(k.hl);
    return u;
  };

  // SM410-009: one queue for everything that starts or changes an automated run. "Check all keywords" is admitted
  // inside it, and the batch People Also Ask start comes through it too (App.js batchOp), so "is a run active?" and
  // "this run is active now" can never interleave: of two starts, one is accepted.
  var runQueue = Promise.resolve();
  var exclusive = function (fn) {
    var p = runQueue.then(fn, fn);
    runQueue = p.then(function () { }, function () { });
    return p;
  };
  var runUpdate = function (fn) {
    return exclusive(function () {
      return storageGet(RUN).then(function (r) {
        var next = fn(r || null);
        return next === undefined ? r : storageSet(RUN, next);
      });
    });
  };

  // data: {delay (seconds), keys (optional: one keyword = "Check now")}
  var runStart = function (data) {
    return exclusive(function () {
      return Promise.all([read(), storageGet('batchPAA'), storageGet(RUN)]).then(function (res) {
        var s = res[0];
        if (res[1] && res[1].active) return { ok: false, reason: 'paa' };
        if (res[2] && res[2].active) return { ok: false, reason: 'running' };
        var keys = (Array.isArray(data.keys) && data.keys.length ? data.keys : Object.keys(s.keywords)).filter(function (key) { return s.keywords[key]; });
        if (!keys.length) return { ok: false, reason: 'empty' };
        var delay = Math.max(15, Math.min(300, parseInt(data.delay, 10) || 30));
        var first = s.keywords[keys[0]];
        return new Promise(function (resolve) {
          chrome.tabs.create({ url: searchUrl(first), active: true }, function (tab) {
            if (chrome.runtime.lastError || !tab) { resolve({ ok: false, reason: 'tab' }); return; }
            var run = { runId: Date.now().toString(36) + Math.random().toString(36).slice(2, 8), active: true, tabId: tab.id, keys: keys, index: 0, delay: delay, startedAt: Date.now(), stepAt: Date.now(), phase: 'collect', collectMs: [], saved: 0, ended: '' };
            storageSet(RUN, run).then(function () { resolve({ ok: true, run: run }); }, function () {
              try { chrome.tabs.remove(tab.id, function () { void chrome.runtime.lastError; }); } catch (e) { }   // nothing was started: its tab goes
              resolve({ ok: false, reason: 'storage' });
            });
          });
        });
      });
    });
  };

  // the run's tab reports the keyword it showed: op 'checked' (index done, wait now), 'next' (the wait is over, the tab moves on)
  var runStep = function (data, tabId) {
    return read().then(function (s) {
      // SM410-010: a keyword deleted since the run began is passed over; with none left the run is done
      var passDeleted = function (r) {
        while (r.index < r.keys.length && !s.keywords[r.keys[r.index]]) r.index++;
        if (r.index < r.keys.length) return false;
        r.active = false; r.phase = 'done'; r.ended = 'done';
        return true;
      };
      return runUpdate(function (r) {
        if (!r || !r.active || r.runId !== data.runId || r.tabId !== tabId) return undefined;
        if (data.op === 'checked' && r.phase === 'collect' && data.index === r.index) {
          r.collectMs = r.collectMs.concat([Math.max(500, Date.now() - r.stepAt)]).slice(-10);
          if (data.saved) r.saved++;
          r.index++;
          r.stepAt = Date.now();
          if (!passDeleted(r)) r.phase = 'wait';
        } else if (data.op === 'next' && r.phase === 'wait') {
          r.stepAt = Date.now();
          if (!passDeleted(r)) r.phase = 'collect';
        } else return undefined;
        return r;
      }).then(function (r) {
        var k = r && r.active ? s.keywords[r.keys[r.index]] : null;
        return { run: r || null, url: k ? searchUrl(k) : '' };
      });
    });
  };

  // reason 'signedout': the run's tab found Google signed out (the Rank Tracker page says so)
  var runStop = function (data) {
    return runUpdate(function (r) {
      if (!r || !r.active) return undefined;
      r.active = false; r.ended = data && data.reason === 'signedout' ? 'signedout' : 'stopped';
      return r;
    }).then(function (r) { return { run: r || null }; });
  };

  /* ---------- messages ---------- */

  var handlers = {
    'rank.state': function () { return publicState(); },
    'rank.lite': function () { return liteAll(); },
    'rank.domains.set': function (d) { return setDomains(d.domains); },
    'rank.keyword.add': function (d) { return addKeyword(d); },
    'rank.keyword.remove': function (d) { return removeKeyword(String(d.key || '')); },
    'rank.auto.set': function (d) { return update(function (s) { s.auto = !!d.value; }).then(function () { return true; }); },
    'rank.check.save': function (d) { return saveCheck(d); },
    'rank.check.list': function (d) { return listChecks(String(d.key || '')); },
    'rank.check.get': function (d) { return getCheck(d.id); },
    'rank.check.delete': function (d) { return deleteCheck(d.id); },
    'rank.export': function () { return exportAll(); },
    'rank.import': function (d) { return importAll(d.data); },
    'rank.signin': function (d) { return signIn(d.token); },
    'rank.signout': function () { return signOut(); },
    'rank.sync': function () { return sync(); },
    'rank.run.start': function (d) { return runStart(d); },
    'rank.run.step': function (d, tabId) { return runStep(d, tabId); },
    'rank.run.stop': function (d) { return runStop(d); },
    'rank.google': function (d) { return storageSet(GOOGLE, { signedIn: !!d.signedIn, at: Date.now() }).then(function () { return true; }); }
  };

  chrome.runtime.onMessage.addListener(function (request, sender, sendResponse) {
    var handler = request && handlers[request.cmd];
    if (!handler) return;
    // only the extension's own pages may sign in or out, import or read the backup; the Google pages record and read checks
    var fromPage = !sender.tab || (sender.url || '').indexOf(chrome.runtime.getURL('')) === 0;
    var open = { 'rank.state': 1, 'rank.check.save': 1, 'rank.check.list': 1, 'rank.check.get': 1, 'rank.check.delete': 1, 'rank.keyword.add': 1, 'rank.keyword.remove': 1, 'rank.auto.set': 1, 'rank.run.step': 1, 'rank.run.stop': 1, 'rank.signin': 1, 'rank.google': 1 };
    if (!fromPage && !open[request.cmd]) return;
    Promise.resolve().then(function () { return handler(request.data || {}, sender.tab ? sender.tab.id : null, sender); }).then(sendResponse, function (e) {
      console.log(e);
      sendResponse(null);
    });
    return true;
  });

  // a run whose tab is closed has ended
  chrome.tabs.onRemoved.addListener(function (tabId) {
    runUpdate(function (r) {
      if (!r || !r.active || r.tabId !== tabId) return undefined;
      r.active = false; r.ended = 'tab-closed';
      return r;
    });
  });

  return { state: publicState, sync: sync, cleanDomain: cleanDomain, cleanKeyword: cleanKeyword, hostOf: hostOf, canonDomain: canonDomain, exclusive: exclusive };

})();
