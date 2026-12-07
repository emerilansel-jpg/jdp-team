/**
 * Records the redirect chain of requests the extension itself makes (the bulk
 * URL checker page), because fetch() follows redirects silently. Only the
 * webRequest permission the extension already has is needed.
 */
var BulkRedirect = (function () {

  var chains = {};   // requestId -> {first: url, tabId, hops: []}
  var results = {};  // tabId + '|' + first url -> {hops, finalUrl, status, error}
  var owners = {};   // tabId -> true while that Bulk URL Checker page runs
  var FILTER = { urls: ['<all_urls>'], types: ['xmlhttprequest'] };

  var isOwnRequest = function (details) {
    var origin = chrome.runtime.getURL('').replace(/\/$/, '');
    if (details.initiator && details.initiator.indexOf(origin) === 0) return true;
    if (details.originUrl && details.originUrl.indexOf(origin) === 0) return true;
    if (details.documentUrl && details.documentUrl.indexOf(origin) === 0) return true;
    return false;
  };

  var onBeforeRequest = function (details) {
    if (!isOwnRequest(details)) return;
    if (!chains[details.requestId]) chains[details.requestId] = { first: details.url, tabId: details.tabId, hops: [] };
  };

  // the X-Robots-Tag fields of every answer of the chain as soon as its headers arrive: the page's fetch resolves on
  // the headers too, so a verdict never waits for a body (a slow PDF download) and a cancelled body still has them
  var onHeadersReceived = function (details) {
    var chain = chains[details.requestId];
    if (!chain) return;
    chain.last = { url: details.url, status: details.statusCode, xRobots: xRobotsFields(details) };
  };

  var onBeforeRedirect = function (details) {
    var chain = chains[details.requestId];
    if (!chain) return;
    chain.hops.push({ url: details.url, status: details.statusCode, redirectUrl: details.redirectUrl });
  };

  // the X-Robots-Tag header fields of the final answer, one entry per field: the page's Fetch API would join them
  // with ", " and lose the crawler-scope boundary between a "bingbot: noindex" field and a "nofollow" field
  var xRobotsFields = function (details) {
    var out = [];
    (details.responseHeaders || []).forEach(function (h) {
      if (/^x-robots-tag$/i.test(h.name || '')) out.push(String(h.value || ''));
    });
    return out;
  };

  var onCompleted = function (details) {
    var chain = chains[details.requestId];
    if (!chain) return;
    results[resultKey(chain.tabId, chain.first)] = { hops: chain.hops, finalUrl: details.url, status: details.statusCode, xRobots: xRobotsFields(details), time: Date.now() };
    delete chains[details.requestId];
  };

  // a transport error keeps what the headers already established (a body cancelled at the page's read cap or cut
  // by the server still carries its X-Robots-Tag fields and status); the error is recorded beside them
  var onErrorOccurred = function (details) {
    var chain = chains[details.requestId];
    if (!chain) return;
    var last = chain.last || {};
    results[resultKey(chain.tabId, chain.first)] = { hops: chain.hops, finalUrl: last.url || details.url, status: last.status || 0, xRobots: last.xRobots || [], error: details.error, time: Date.now() };
    delete chains[details.requestId];
  };

  // a request's result belongs to the tab that made it (two Bulk URL Checker pages checking the same URL at once)
  var resultKey = function (tabId, url) { return String(tabId === undefined ? -1 : tabId) + '|' + url; };

  var get = function (url, tabId) {
    var k = resultKey(tabId, url);
    var res = results[k] || null;
    if (res) delete results[k];
    else {
      // not complete yet (the body is still downloading): the hops so far and the headers of the latest answer
      for (var id in chains) {
        var c = chains[id];
        if (c.first === url && String(c.tabId) === String(tabId === undefined ? -1 : tabId) && c.last) {
          res = { hops: c.hops.slice(), finalUrl: c.last.url, status: c.last.status, xRobots: c.last.xRobots, pending: true };
          break;
        }
      }
    }
    // Forget anything older than ten minutes.
    var now = Date.now();
    for (var key in results) {
      if (now - results[key].time > 10 * 60 * 1000) delete results[key];
    }
    return res;
  };

  // The five webRequest listeners exist only while a Bulk URL Checker page runs ('bulk.begin' before its fetches,
  // 'bulk.end' when it is done or closes); outside a run nothing of every tab's XHR traffic reaches the worker.
  // Every running page is an owner: the listeners go when the last owner ends, and an ending page takes only its
  // own chains and results with it (two pages checking at once keep each other's).
  var listening = false;

  var begin = function (tabId) {
    owners[String(tabId)] = true;
    if (listening || !chrome.webRequest) return;
    listening = true;
    chrome.webRequest.onBeforeRequest.addListener(onBeforeRequest, FILTER);
    chrome.webRequest.onHeadersReceived.addListener(onHeadersReceived, FILTER, ['responseHeaders']);
    chrome.webRequest.onBeforeRedirect.addListener(onBeforeRedirect, FILTER);
    chrome.webRequest.onCompleted.addListener(onCompleted, FILTER, ['responseHeaders']);
    chrome.webRequest.onErrorOccurred.addListener(onErrorOccurred, FILTER);
  };

  var forget = function (tabId) {
    var key;
    for (key in chains) {
      if (String(chains[key].tabId) === String(tabId)) delete chains[key];
    }
    for (key in results) {
      if (key.indexOf(String(tabId) + '|') === 0) delete results[key];
    }
  };

  var end = function (tabId) {
    delete owners[String(tabId)];
    forget(tabId);
    if (!listening || Object.keys(owners).length) return;
    listening = false;
    chrome.webRequest.onBeforeRequest.removeListener(onBeforeRequest);
    chrome.webRequest.onHeadersReceived.removeListener(onHeadersReceived);
    chrome.webRequest.onBeforeRedirect.removeListener(onBeforeRedirect);
    chrome.webRequest.onCompleted.removeListener(onCompleted);
    chrome.webRequest.onErrorOccurred.removeListener(onErrorOccurred);
    chains = {};
    results = {};
  };

  var init = function () {
    chrome.runtime.onMessage.addListener(function (request, sender, sendResponse) {
      if (!request || typeof request.cmd !== 'string' || request.cmd.indexOf('bulk.') !== 0) return false;
      if (!sender || !sender.url || sender.url.indexOf(chrome.runtime.getURL('')) !== 0) return false;   // the extension's own page only
      var tabId = sender.tab ? sender.tab.id : -1;
      if (request.cmd === 'bulk.begin') { begin(tabId); sendResponse({ listening: listening }); }
      else if (request.cmd === 'bulk.end') { end(tabId); sendResponse({ listening: listening }); }
      else if (request.cmd === 'bulk.getRedirects') sendResponse(get((request.data || {}).url, tabId));
      return false;
    });
    // a page closed without its pagehide message (the worker was asleep) ends with its tab
    chrome.tabs.onRemoved.addListener(function (tabId) { if (owners[String(tabId)]) end(tabId); });
  };

  init();

  return {
    get: get
  };

})();
