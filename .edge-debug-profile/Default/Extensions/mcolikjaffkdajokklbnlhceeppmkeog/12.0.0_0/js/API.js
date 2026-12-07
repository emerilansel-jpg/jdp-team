/**
 * The extension's API client (12.0.0): every call goes to ext.keywordseverywhere.com/v1 with this install's device
 * token (Auth.call), the answers keep the shapes the content scripts and the website bridge read since 11.x
 * (docs/extension-auth.md section 3.5 in the KeywordsEverywhere repository). No API key travels anywhere.
 */
var API = (function(){

  var _country = 'global';
  var _currency = 'usd';
  var _dataSource = 'cli';

  var getConfigTS = 0;
  var getConfigCachedResponse = {};
  var persistentCacheTTL = 24 * 3600 * 1000;
  var persistentCachePruneInterval = 60 * 60 * 1000;
  var PERSISTENT_CACHE_MAX = 150;   // tech-stack answers kept (about a day of searching; each holds up to 100 profiles)
  var persistentCacheLastPrunedAt = 0;
  var poweredByBackoffUntil = 0;

  var version = chrome.runtime.getManifest().version;


  // `check` is the exact request the entry was stored for: the key is a 32-bit hash, and two domain lists with the
  // same hash must not read each other's answer (2026-11-10 review, M3)
  var getPersistentCache = function(key, check, cb){
    chrome.storage.local.get(key, function(result){
      var item = (result || {})[key];
      if (item && item.timestamp && Date.now() - item.timestamp < persistentCacheTTL && item.check === check) return cb(item.response);
      if (item && key.indexOf('poweredByDomains:') === 0) chrome.storage.local.remove(key);
      cb(false);
    });
  };

  var prunePersistentCache = function(){
    var now = Date.now();
    if (now - persistentCacheLastPrunedAt < persistentCachePruneInterval) return;
    persistentCacheLastPrunedAt = now;
    chrome.storage.local.get(null, function(items){
      var expiredKeys = [];
      var live = [];
      Object.keys(items || {}).forEach(function(key){
        var item = items[key];
        if (key.indexOf('poweredByDomains:') !== 0) return;
        if (!item || !item.timestamp || now - item.timestamp >= persistentCacheTTL) expiredKeys.push(key);
        else live.push({key: key, at: item.timestamp});
      });
      // at most PERSISTENT_CACHE_MAX answers stay (the newest): the store is shared with the settings and the sign-in
      if (live.length > PERSISTENT_CACHE_MAX) {
        live.sort(function(a, b){ return b.at - a.at; });
        live.slice(PERSISTENT_CACHE_MAX).forEach(function(x){ expiredKeys.push(x.key); });
      }
      if (expiredKeys.length) chrome.storage.local.remove(expiredKeys);
    });
  };

  var setPersistentCache = function(key, check, response){
    var value = {};
    value[key] = {timestamp: Date.now(), check: check, response: response};
    chrome.storage.local.set(value, function(){ void chrome.runtime.lastError; });   // a full store: the answer is simply not cached
    prunePersistentCache();
  };

  var getPersistentCacheKey = function(prefix, data){
    var value = JSON.stringify(data);
    var hash = 0;
    for (var i = 0; i < value.length; i++) {
      hash = ((hash << 5) - hash + value.charCodeAt(i)) | 0;
    }
    return prefix + ':' + hash;
  };


  /** the settings the calls depend on (country, currency, data source); the key of 11.x is ignored */
  var init = function( apiKey, country, currency, dataSource ){
    // 12.0.0: the ext host takes JSON bodies, where a null setting stays null and fails its string validation
    // (11.56 sent form fields, where null became ''): the three settings are always strings here
    if (typeof country !== 'undefined') _country = country === null ? '' : String(country);
    if (typeof currency !== 'undefined') _currency = currency === null ? '' : String(currency);
    if (typeof dataSource !== 'undefined') _dataSource = dataSource === null ? '' : String(dataSource);
  };


  /** the rows limit of the backlinks and domain lists: from the entitlements (API.js backlinksByPlan until 11.56) */
  var rows = function(){
    var limits = Auth.limits();
    return limits.backlinks_rows || 0;
  };


  /** an error of the host in the shape the callers of 11.x handle: {error: true, data: <message>} plus the code */
  var errorAnswer = function(err){
    return {error: true, data: err.message, code: err.code, status: err.status, signed_out: err.status === 401};
  };


  var isOnline = function(cbProcessResponse){
    Auth.call('status', {auth: false})
      .then(function(json){
        chrome.storage.local.get('appStorage', function(data){
          if (data.appStorage) {
            data.appStorage.tsNoReplySince = 0;
            chrome.storage.local.set({appStorage: data.appStorage}, function(){});
          }
        });
        if (json && json.online === true) {
          cbProcessResponse({error: false, data: true});
        }
        else {
          cbProcessResponse({error: false, data: false, message: 'Keywords Everywhere is currently undergoing maintenance.'});
        }
      })
      .catch(function(){
        var now = Date.now();
        var diff;
        chrome.storage.local.get('appStorage', function(data){
          if (!data.appStorage) data.appStorage = {};
          if (data.appStorage.tsNoReplySince) {
            diff = now - data.appStorage.tsNoReplySince;
          }
          else {
            data.appStorage.tsNoReplySince = now;
          }
          var message = 'Something has gone wrong.';
          if (diff > 24*3600*1000) message += ' Please re-install the extension.';
          cbProcessResponse({error: true, data: false, message: message});
          chrome.storage.local.set({appStorage: data.appStorage}, function(){});
        });
      });
  };


  /** the parameters the website bridge hands to the site's pages: no key any more (the tools use the site session) */
  var getParams = function(){
    return {
      country: _country,
      currency: _currency,
      dataSource: _dataSource,
      version: version
    };
  };


  /** the plan as getPlan.php answered it, from the entitlements (see Auth.planAnswer) */
  var getPlan = function(cbProcessResponse, force){
    Auth.planAnswer(force).then(function(answer){
      cbProcessResponse(answer);
    });
  };


  var getCredits = function(cbProcessResponse){
    Auth.me().then(function(data){
      cbProcessResponse({error: '', data: (data.usage && typeof data.usage.credits !== 'undefined') ? data.usage.credits : null});
    }, function(err){
      cbProcessResponse({ext_error: 'Please sign in to Keywords Everywhere', error: true, data: err.message, signed_out: err.status === 401});
    });
  };


  var getKeywordData = function( params, cbProcessResponse ){
    var keywords = params.keywords;
    var src = params.src;
    var useGlobal = params.global;
    var country = useGlobal ? '' : _country;
    if (typeof params.country !== 'undefined') country = params.country.toLowerCase();
    var data = {
      country: country,
      currency: _currency,
      dataSource: _dataSource,
      source: src,
      kw: keywords
    };
    if (params.from) data.from = params.from;
    if (params.seed) data.seed = params.seed;
    // the answer carries the account's own state (the favourite stars), so the cache key carries the sign-in
    // generation: after a sign-out or an account switch nothing of the earlier session is read, and a call that was
    // still out stores its answer under the old generation only (reviewer round 1, R06)
    var key = Auth.generation() + '|' + JSON.stringify(data);
    var cachedResponse = Cache.get(key);
    if (cachedResponse) {
      cbProcessResponse(cachedResponse);
      return;
    }
    Auth.call('keywords', {body: data})
      .then(function(json){
        if (json.data) {
          formatResponse(json);
        }
        cbProcessResponse(json);
        Cache.set(key, json);
      })
      .catch(function(err){
        if (err.status === 401) {
          // no `data` here, as in 11.x: the content scripts read data[0] as the first row (a message string showed up as
          // "undefined/mo"; 2026-11-10 review, M13)
          cbProcessResponse({error_code: 'NO_API_KEY', ext_error: 'Please sign in to Keywords Everywhere', signed_out: true, message: err.message});
          return;
        }
        cbProcessResponse(errorAnswer(err));
      });
  };


  var getTagsData = function( params, cbProcessResponse ){
    var data = {
      country: params.global ? '' : _country,
      currency: _currency,
      dataSource: _dataSource,
      source: params.src,
      tag: params.keywords
    };
    Auth.call('tags', {body: data})
      .then(function(json){
        if (json.data) {
          formatResponse(json);
        }
        cbProcessResponse(json);
      })
      .catch(function(err){
        cbProcessResponse(errorAnswer(err));
      });
  };


  var getPASFData = function( params, cbProcessResponse ){
    var data = {
      country: params.global ? '' : _country,
      currency: _currency,
      dataSource: _dataSource,
      source: params.src,
      keyword: params.keyword
    };
    Auth.call('pasf', {body: data})
      .then(function(json){
        if (json.data) {
          formatResponse(json);
        }
        cbProcessResponse(json);
      })
      .catch(function(err){
        cbProcessResponse(errorAnswer(err));
      });
  };


  var getCountries = function(cbProcessResponse){
    Auth.call('countries', {auth: false}).then(function(json){
      cbProcessResponse(json);
    }, function(){
      cbProcessResponse({});
    });
  };


  var getCurrencies = function(cbProcessResponse){
    Auth.call('currencies', {auth: false}).then(function(json){
      cbProcessResponse(json);
    }, function(){
      cbProcessResponse({});
    });
  };


  var formatResponse = function(json){
    for (var key in json.data) {
      var item = json.data[key];
      var cpc = item.cpc;
      var vol = parseFloat(item.vol);
      item.cpc = typeof cpc !== 'undefined' ? cpc : '-';
      item.vol = typeof vol !== 'undefined' && !isNaN(vol) ? Number( vol ).toLocaleString() : '-';
    }
  };


  /** star: the keywords go to the store and to this browser's current list (docs/extension-auth.md 11) */
  var addKeywords = function(keywords, cbProcessResponse){
    var body = {kw: keywords};
    var listId = Auth.currentListId();
    if (listId) body.list_id = listId;
    Auth.call('favorites', {body: body})
      .then(function(json){
        cbProcessResponse({error: false, data: json});
      })
      .catch(function(err){
        cbProcessResponse(errorAnswer(err));
      });
  };


  var deleteKeywords = function(keywords, cbProcessResponse){
    Auth.call('favorites', {method: 'DELETE', body: {kw: keywords}})
      .then(function(response){
        cbProcessResponse({error: false, data: response});
      })
      .catch(function(err){
        cbProcessResponse(errorAnswer(err));
      });
  };


  var getFavoriteKeywords = function(cbProcessResponse){
    Auth.call('favorites/table', {query: {country: _country, currency: _currency}})
      .then(function(response){
        cbProcessResponse({error: false, data: response});
      })
      .catch(function(err){
        cbProcessResponse(errorAnswer(err));
      });
  };


  var CONFIG_TTL = 8 * 3600 * 1000;

  var configWaiters = null;   // the callers of a config request in flight: they share its answer (reviewer round 1, R10)

  var getConfig = function(cbProcessResponse){
    if (Date.now() - getConfigTS < CONFIG_TTL) {
      cbProcessResponse(getConfigCachedResponse);
      return;
    }
    // twenty tabs restored at once used to send twenty requests: the first asks, the others wait for its answer; a
    // failure is handed to all of them and not kept, so the next caller asks again
    if (configWaiters) { configWaiters.push(cbProcessResponse); return; }
    configWaiters = [cbProcessResponse];
    cbProcessResponse = function(answer){
      var waiters = configWaiters || [];
      configWaiters = null;
      waiters.forEach(function(cb){ try { cb(answer); } catch (e) {} });
    };
    // the eight hours also hold across worker restarts: the answer is kept in the store with its time (the service
    // worker stops after half a minute of rest, and every start used to ask the host again; 2026-11-10 review, L11)
    chrome.storage.local.get(['configCache'], function(items){
      void chrome.runtime.lastError;
      var kept = items && items.configCache;
      if (kept && kept.data && kept.version === version && Date.now() - kept.at < CONFIG_TTL && Date.now() >= kept.at) {
        getConfigCachedResponse = {error: false, data: kept.data};
        getConfigTS = kept.at;
        cbProcessResponse(getConfigCachedResponse);
        return;
      }
      Auth.call('config', {auth: false})
        .then(function(response){
          getConfigCachedResponse = {error: false, data: response};
          getConfigTS = Date.now();
          chrome.storage.local.set({configCache: {at: getConfigTS, version: version, data: response}}, function(){ void chrome.runtime.lastError; });
          cbProcessResponse(getConfigCachedResponse);
        })
        .catch(function(err){
          cbProcessResponse(errorAnswer(err));
        });
    });
  };


  var getBulkConfig = function(cbProcessResponse){
    Auth.call('bulk-config', {auth: false})
      .then(function(response){
        cbProcessResponse({error: false, data: response});
      })
      .catch(function(err){
        cbProcessResponse(errorAnswer(err));
      });
  };


  var trend = function(query){
    Auth.call('trend', {body: {country: _country, query: [query]}}).then(function(){}, function(){});
  };


  var postTrendKeywords = function(params, cbProcessResponse){
    Auth.call('trend', {body: {country: _country, query: params.list}})
      .then(function(json){
        cbProcessResponse({error: false, data: json});
      })
      .catch(function(err){
        cbProcessResponse(errorAnswer(err));
      });
  };


  /**
   * Without a device (a free user who never signed in, 2026-10-31) the free features keep calling the public hosts
   * exactly as 11.56 did, with an empty key: the data host for the SEO metrics, the Link Metrics host, the links host.
   * Those hosts decide what a keyless caller gets (their caps and limits apply). With a device the extension host
   * answers for the account.
   */
  var LEGACY_METRICS = {
    'domains': 'https://data.keywordseverywhere.com/service/get-domain-metrics',
    'urls': 'https://data.keywordseverywhere.com/service/get-url-metrics',
    'url-keywords': 'https://data.keywordseverywhere.com/service/get-url-keywords',
    'domain-keywords': 'https://data.keywordseverywhere.com/service/get-domain-keywords',
    'pages': 'https://data.keywordseverywhere.com/service/get-domain-pages',
    'competitors': 'https://data.keywordseverywhere.com/service/get-competitor-keywords',
    'competitor-urls': 'https://data.keywordseverywhere.com/service/get-competitor-url-keywords',
    'matching': 'https://data.keywordseverywhere.com/service/get-matching-domains',
    'matching-urls': 'https://data.keywordseverywhere.com/service/get-matching-urls'
  };
  var LEGACY_BACKLINKS = {
    'page': 'https://links.keywordseverywhere.com/service/get-page-backlinks',
    'unique-page': 'https://links.keywordseverywhere.com/service/get-unique-page-backlinks',
    'domain': 'https://links.keywordseverywhere.com/service/get-domain-backlinks',
    'unique-domain': 'https://links.keywordseverywhere.com/service/get-unique-domain-backlinks'
  };
  var LEGACY_NUM = 5000;   // the rows a keyless call asks for (11.56's default before a plan was known; the host caps it)

  var legacy = function(url, body, accept){
    var controller = new AbortController();
    var timer = setTimeout(function(){ controller.abort(); }, 30000);
    return fetch(url, {
      method: 'POST',
      headers: {'Accept': 'application/x.seometrics.' + (accept || 'v4') + '+json', 'Content-Type': 'application/json'},
      body: JSON.stringify(Object.assign({}, body, {api_key: '', version: version})),
      signal: controller.signal
    }).then(function(response){
      if (!response.ok) { clearTimeout(timer); throw new Error('HTTP ' + response.status); }
      // the thirty seconds cover the body as well as the headers (reviewer round 1, R09)
      return response.json().then(function(json){ clearTimeout(timer); return json; }, function(e){ clearTimeout(timer); throw e; });
    }, function(e){
      clearTimeout(timer);
      throw e;
    });
  };

  /** the SEO metrics calls (the data host's /service/get-* until 11.56): same bodies, same answers */
  var metrics = function(what, body, cbProcessResponse){
    if (!Auth.hasDevice()) {
      legacy(LEGACY_METRICS[what], Object.assign({}, body, {num: body.num || LEGACY_NUM}))
        .then(function(json){ cbProcessResponse({error: false, data: json}); })
        .catch(function(err){ cbProcessResponse({error: true, data: err.message}); });
      return;
    }
    Auth.call('metrics/' + what, {body: body})
      .then(function(json){
        cbProcessResponse({error: false, data: json});
      })
      .catch(function(err){
        cbProcessResponse({error: true, data: err.message, code: err.code, signed_out: err.status === 401});
      });
  };


  var getDomainMetrics = function(params, cbProcessResponse){
    metrics('domains', {domains: params.domains, country: params.country || 'us', version: version, num: rows()}, cbProcessResponse);
  };


  var getDomainLinkMetrics = function(params, cbProcessResponse){
    var answer = function(json){
      var res = {error: false, data: json};
      if (json && json.error) res = {error: true, data: json.message};
      cbProcessResponse(res);
    };
    if (!Auth.hasDevice()) {
      legacy('https://linkmetrics.keywordseverywhere.com/service/get-domain-link-metrics', {domains: params.domains, country: params.country || 'us', num: LEGACY_NUM})
        .then(answer)
        .catch(function(err){ cbProcessResponse({error: true, data: err.message}); });
      return;
    }
    Auth.call('link-metrics', {body: {domains: params.domains, country: params.country || 'us'}})
      .then(answer)
      .catch(function(err){
        cbProcessResponse({error: true, data: err.message, code: err.code, signed_out: err.status === 401});
      });
  };


  // the SERP website profiles: POST /v1/tech-stack on our host, which proxies pbapi.keywordseverywhere.com (the PoweredBy
  // server) and caches per domain (2026-11-05: this box is the only caller of pbapi, so abuse and the free/paid switch sit
  // with every other call). Signed in or out: the token goes along when there is one. The answer keeps pbapi's shape.
  var getPoweredByDomains = function(params, cbProcessResponse){
    var domains = Array.from(new Set((params.domains || []).filter(Boolean))).slice(0, 100);
    if (!domains.length) return cbProcessResponse({error: false, data: {map: {}, domains: {}}});
    if (Date.now() < poweredByBackoffUntil) return cbProcessResponse({error: true, quiet: true, rateLimited: true});
    var cacheCheck = domains.slice().sort().join(',');
    var cacheKey = getPersistentCacheKey('poweredByDomains', {domains: domains.slice().sort()});
    getPersistentCache(cacheKey, cacheCheck, function(cached){
      if (cached) return cbProcessResponse({error: false, data: cached});
      Auth.call('tech-stack', {body: {domains: domains}, auth: 'optional', timeout: 25000}).then(function(json){
        if (!json || typeof json !== 'object') return cbProcessResponse({error: true, quiet: true});
        setPersistentCache(cacheKey, cacheCheck, json);
        cbProcessResponse({error: false, data: json});
      }).catch(function(err){
        if (err.status === 429 || err.status === 503) poweredByBackoffUntil = Date.now() + 5 * 60 * 1000;
        cbProcessResponse({error: true, quiet: err.status !== 401, rateLimited: err.status === 429, status: err.status, signed_out: err.status === 401});
      });
    });
  };


  var getURLMetrics = function(params, cbProcessResponse){
    metrics('urls', {urls: params.urls, country: params.country || 'us', version: version, num: params.num ? params.num : rows()}, cbProcessResponse);
  };


  var getURLKeywords = function(params, cbProcessResponse){
    metrics('url-keywords', {url: params.url, country: params.country || 'us', version: version, num: params.num ? params.num : rows()}, cbProcessResponse);
  };


  var getDomainKeywords = function(params, cbProcessResponse){
    metrics('domain-keywords', {domain: params.domain, country: params.country || 'us', version: version, num: params.num ? params.num : rows()}, cbProcessResponse);
  };


  var getDomainPages = function(params, cbProcessResponse){
    metrics('pages', {domain: params.domain, country: params.country || 'us', version: version, num: rows()}, cbProcessResponse);
  };


  var getCompetitorKeywords = function(params, cbProcessResponse){
    metrics('competitors', {my_domain: params.myUrl, competitors: params.competitors, country: params.country || 'us', version: version, num: rows()}, cbProcessResponse);
  };


  var getCompetitorUrlKeywords = function(params, cbProcessResponse){
    metrics('competitor-urls', {my_url: params.myUrl, competitors: params.competitors, country: params.country || 'us', version: version, num: rows()}, cbProcessResponse);
  };


  var getMatchingDomains = function(params, cbProcessResponse){
    metrics('matching', {match_string: params.matchString, version: version, num: rows()}, cbProcessResponse);
  };


  var getMatchingUrls = function(params, cbProcessResponse){
    metrics('matching-urls', {match_string: params.matchString, version: version}, cbProcessResponse);
  };


  /** the backlinks calls (the links host until 11.56): the answer is handed over as it comes, errors in the old shape */
  var backlinks = function(what, body, cbProcessResponse){
    if (!Auth.hasDevice()) {
      legacy(LEGACY_BACKLINKS[what], Object.assign({}, body, {num: body.num || LEGACY_NUM}), 'v3')
        .then(function(json){ cbProcessResponse(json); })
        .catch(function(err){ cbProcessResponse({error: true, data: err.message}); });
      return;
    }
    Auth.call('backlinks/' + what, {body: body, timeout: 30000})
      .then(function(json){
        cbProcessResponse(json);
      })
      .catch(function(err){
        cbProcessResponse({error: true, data: err.message, code: err.code, signed_out: err.status === 401});
      });
  };


  var getPageBacklinks = function(data, cbProcessResponse){
    backlinks('page', {page: data.page, num: rows()}, cbProcessResponse);
  };


  var getUniquePageBacklinks = function(data, cbProcessResponse){
    backlinks('unique-page', {page: data.page, num: rows()}, cbProcessResponse);
  };


  var getDomainBacklinks = function(data, cbProcessResponse){
    backlinks('domain', {domain: data.domain, num: rows()}, cbProcessResponse);
  };


  var getUniqueDomainBacklinks = function(data, cbProcessResponse){
    backlinks('unique-domain', {domain: data.domain, num: rows()}, cbProcessResponse);
  };


  /** the prompt templates (public, cached by the host) */
  var templates = function(name, query){
    return Auth.call('templates/' + name, {auth: false, query: query || {}});
  };

  async function openAIFetchCategories(source) {
    return templates('categories', source ? {source: source} : {});
  }

  async function openAIFetchTemplates(subcat, source) {
    var q = {subcat: subcat};
    if (source) q.source = source;
    return templates('templates', q);
  }

  async function openAIFetchTemplate(id, source) {
    var q = {id: id};
    if (source) q.source = source;
    return templates('template', q);
  }

  async function openAIFetchLanguages() {
    return templates('languages');
  }

  async function openAIFetchCountries() {
    return templates('countries');
  }

  async function openAIFetchVoiceTones() {
    return templates('voice-tones');
  }

  async function openAIFetchWritingStyles() {
    return templates('writing-styles');
  }

  async function openAIfetchPersuasions() {
    return templates('persuasions');
  }

  async function openAIFetchSEOReports(source) {
    return templates('seo-reports', source ? {source: source} : {});
  }

  async function openAIFetchSEOReport(id, source) {
    var q = {id: id};
    if (source) q.source = source;
    return templates('seo-report', q);
  }

  async function openAIFetchKEPrompt(id, source) {
    var q = {id: id};
    if (source) q.source = source;
    return templates('ke-prompt', q);
  }


  /**
   * Every call waits for the stored sign-in (Auth.load) before it runs: the paths that decide "signed in or not" and
   * read the plan's limits do so synchronously, and must not see the empty state of a worker that has just started
   * (measured fine in Chrome, but the order is not promised by the platform; 2026-11-10 review, L12)
   */
  var afterLoad = function(fn){
    return function(){
      var args = arguments;
      Auth.load().then(function(){ fn.apply(null, args); }, function(){ fn.apply(null, args); });
    };
  };


  return {
    init: init,
    isOnline: afterLoad(isOnline),
    getPlan: afterLoad(getPlan),
    getCredits: afterLoad(getCredits),
    getParams: getParams,
    getKeywordData: afterLoad(getKeywordData),
    getTagsData: afterLoad(getTagsData),
    getPASFData: afterLoad(getPASFData),
    getCountries: afterLoad(getCountries),
    getCurrencies: afterLoad(getCurrencies),
    addKeywords: afterLoad(addKeywords),
    deleteKeywords: afterLoad(deleteKeywords),
    getFavoriteKeywords: afterLoad(getFavoriteKeywords),
    getConfig: afterLoad(getConfig),
    getBulkConfig: afterLoad(getBulkConfig),
    trend: afterLoad(trend),
    postTrendKeywords: afterLoad(postTrendKeywords),
    getDomainMetrics: afterLoad(getDomainMetrics),
    getDomainLinkMetrics: afterLoad(getDomainLinkMetrics),
    getPoweredByDomains: afterLoad(getPoweredByDomains),
    getURLMetrics: afterLoad(getURLMetrics),
    getURLKeywords: afterLoad(getURLKeywords),
    getDomainKeywords: afterLoad(getDomainKeywords),
    getDomainPages: afterLoad(getDomainPages),
    getCompetitorKeywords: afterLoad(getCompetitorKeywords),
    getCompetitorUrlKeywords: afterLoad(getCompetitorUrlKeywords),
    getMatchingDomains: afterLoad(getMatchingDomains),
    getMatchingUrls: afterLoad(getMatchingUrls),
    getPageBacklinks: afterLoad(getPageBacklinks),
    getUniquePageBacklinks: afterLoad(getUniquePageBacklinks),
    getDomainBacklinks: afterLoad(getDomainBacklinks),
    getUniqueDomainBacklinks: afterLoad(getUniqueDomainBacklinks),
    openAIFetchCategories: openAIFetchCategories,
    openAIFetchTemplates: openAIFetchTemplates,
    openAIFetchTemplate: openAIFetchTemplate,
    openAIFetchLanguages: openAIFetchLanguages,
    openAIFetchCountries: openAIFetchCountries,
    openAIFetchVoiceTones: openAIFetchVoiceTones,
    openAIFetchWritingStyles: openAIFetchWritingStyles,
    openAIfetchPersuasions: openAIfetchPersuasions,
    openAIFetchSEOReports: openAIFetchSEOReports,
    openAIFetchSEOReport: openAIFetchSEOReport,
    openAIFetchKEPrompt: openAIFetchKEPrompt
  };

})();
