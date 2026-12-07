var Robots = (function(){

  // The X-Robots-Tag header of every page load, kept 15 minutes. Manifest V3 (2026-11-03): the listener is registered
  // at worker start (App.init calls init() synchronously) and the results live in chrome.storage.session, so neither
  // the worker's suspension nor its restart loses them; the handler waits for the settings (params.ready).
  var MAX_AGE = 15 * 60 * 1000;
  var isEnabled = function () { return true; };
  var waitSettings = function () { return Promise.resolve(); };
  var session = chrome.storage.session || null;
  var memory = {};
  var lastPrune = 0;


  var init = function(params){
    params = params || {};
    if (params.isEnabled) isEnabled = params.isEnabled;
    if (params.ready) waitSettings = params.ready;
    var REQUEST_FILTER = {'urls': ['<all_urls>'], 'types': ['main_frame']};
    var EXTRA_INFO = ['responseHeaders'];
    chrome.webRequest.onHeadersReceived.addListener(onHeadersReceived, REQUEST_FILTER, EXTRA_INFO);
  };


  // the "enabled" setting: the listener stays registered, the handler records nothing while it is off
  var toggle = function(state){
  };


  var key = function (url) { return 'robots:' + url; };

  var store = function (url, value) {
    if (!session) { memory[key(url)] = value; return; }
    var obj = {};
    obj[key(url)] = value;
    session.set(obj, function () { void chrome.runtime.lastError; });
    if (Date.now() - lastPrune > MAX_AGE) prune();
  };

  var load = function (url, cb) {
    var k = key(url);
    var pick = function (value) {
      if (value && Date.now() - (value.t || 0) < MAX_AGE) cb(value.headers);
      else cb(undefined);
    };
    if (!session) { pick(memory[k]); return; }
    session.get([k], function (data) { pick(chrome.runtime.lastError ? undefined : (data || {})[k]); });
  };

  var prune = function () {
    lastPrune = Date.now();
    session.get(null, function (data) {
      if (chrome.runtime.lastError || !data) return;
      var old = Object.keys(data).filter(function (k) {
        return k.indexOf('robots:') === 0 && Date.now() - ((data[k] || {}).t || 0) >= MAX_AGE;
      });
      if (old.length) session.remove(old, function () { void chrome.runtime.lastError; });
    });
  };


  var onHeadersReceived = function(details){
    waitSettings().then(function () {
      if (!isEnabled()) return;
      var res = {
        status: details.statusCode
      };
      var url = details.url;
      // every X-Robots-Tag header field split into its crawler scopes by the shared parser (RobotsDirectives.js);
      // values scoped to another crawler are ignored for Googlebot
      var fields = [];
      (details.responseHeaders || []).forEach(function (header) {
        if (/^x-robots-tag$/i.test(header.name || '')) fields.push(String(header.value || ''));
      });
      var values = RobotsDirectives.splitHeaders(fields);
      var directives = RobotsDirectives.merge(values, 'googlebot');
      res.noindex = directives.noindex;
      res.nofollow = directives.nofollow;
      res.xRobots = values.join('; ');
      store(url, {headers: res, t: Date.now()});
    });
  };


  // SM400-026: the read is bounded. One deadline covers the headers and the body (an AbortController cuts the
  // request), the body is read in chunks up to Google's own robots.txt limit (500 KiB: what Google reads is what we
  // audit; the rest is ignored by Google too, the result says `truncated`), and the callback fires exactly once:
  // a stalled server answers "could not fetch" after the deadline instead of holding the whole robots result.
  var ROBOTS_TIMEOUT = 15000;
  var ROBOTS_MAX_BYTES = 500 * 1024;

  var readBounded = function (response, maxBytes) {
    if (!response.body || typeof response.body.getReader !== 'function' || typeof TextDecoder === 'undefined') {
      return response.text().then(function (text) { return {text: text.length > maxBytes ? text.slice(0, maxBytes) : text, truncated: text.length > maxBytes}; });
    }
    var reader = response.body.getReader();
    var decoder = new TextDecoder('utf-8');
    var chunks = [];
    var size = 0;
    var step = function () {
      return reader.read().then(function (r) {
        if (r.done) return {text: chunks.join('') + decoder.decode(), truncated: false};
        var chunk = r.value;
        if (size + chunk.byteLength > maxBytes) {
          chunks.push(decoder.decode(chunk.subarray(0, maxBytes - size), {stream: true}));
          try { reader.cancel(); } catch (e) { }
          return {text: chunks.join('') + decoder.decode(), truncated: true};
        }
        size += chunk.byteLength;
        chunks.push(decoder.decode(chunk, {stream: true}));
        return step();
      });
    };
    return step();
  };

  var checkRobotsTxt = function(url, cbProcessResult){
    var robotsTxtUrl;
    try {
      robotsTxtUrl = new URL(url).origin + '/robots.txt';
    } catch (e) {
      cbProcessResult({error: true, url: ''});
      return;
    }
    var settled = false;
    var timer = null;
    var controller = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var settle = function (data) {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      timer = null;
      cbProcessResult(data);
    };
    timer = setTimeout(function () {
      if (controller) { try { controller.abort(); } catch (e) { } }
      settle({error: true, timeout: true, url: robotsTxtUrl});
    }, ROBOTS_TIMEOUT);
    var options = {credentials: 'omit', cache: 'no-cache'};   // revalidated through the browser's cache, no cache-busting query
    if (controller) options.signal = controller.signal;
    fetch(robotsTxtUrl, options).then(function(response){
      if (response.status === 404 || response.status === 410) {
        // No robots.txt: everything may be crawled.
        return null;
      }
      if (!response.ok) throw new Error(response.statusText);
      return readBounded(response, ROBOTS_MAX_BYTES);
    }).then(function(body){
      var data = (body === null) ? {exists: false, allowed: true, allowedGooglebot: true} : processRobotsTxtFile(body.text, url);
      if (body && body.truncated) data.truncated = true;
      data.url = robotsTxtUrl;
      settle(data);
    })
    .catch(function(error){
      // Unreachable, a server error, or cut at the deadline: the verdict is unknown, not "allowed".
      settle({error: true, url: robotsTxtUrl});
    });
  };


  var processRobotsTxtFile = function(text, url){
    var robots = new RobotsParser(url, text);
    var lines = text.split(/\r\n|\r|\n/);
    var res = {exists: true};
    // isAllowed() returns undefined when the URL does not belong to this robots.txt; treat that as allowed.
    res.allowed = robots.isAllowed(url, '*') !== false;
    res.allowedGooglebot = robots.isAllowed(url, 'googlebot') !== false;
    var line = robots.getMatchingLineNumber(url, 'googlebot');
    if (line > 0) {
      res.line = line;
      res.rule = (lines[line - 1] || '').replace(/#.*$/, '').trim();
    }
    return res;
  };


  // the captured response headers and the robots.txt read are independent: both are started at once and the
  // answer carries whatever each produced (the headers never wait for the robots.txt read, which is bounded anyway)
  var getDataByURL = function(url, cbProcessResult){
    var out = {};
    var pending = 2;
    var done = function () { if (--pending === 0) cbProcessResult(out); };
    load(url, function (headers) {
      if (headers) out.headers = headers;
      done();
    });
    checkRobotsTxt(url, function(res){
      out.robotstxt = res;
      done();
    });
  };


  return {
    init: init,
    toggle: toggle,
    getDataByURL: getDataByURL
  };

})();
