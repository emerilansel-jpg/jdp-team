var Redirect = (function(){

  // The redirect chain of every tab. Manifest V3 (2026-11-03): the listeners are registered when the worker starts
  // (App.init calls init() synchronously), so a suspended worker is woken for a navigation; the per-tab records live in
  // chrome.storage.session and survive the worker's suspension; every handler waits for the settings (params.ready)
  // and for the stored records before it touches them. The Firefox build (persistent page) runs the same code.
  var _tabs = {};
  var cbOnTabReady;
  var isEnabled = function () { return true; };
  var loaded = Promise.resolve();
  var waitSettings = function () { return Promise.resolve(); };
  var session = chrome.storage.session || null;
  var KEY = 'redirects';
  var lastGC = 0;


  var init = function (params) {
    if (!params) params = {};
    cbOnTabReady = params.onTabReady;
    if (params.isEnabled) isEnabled = params.isEnabled;
    if (params.ready) waitSettings = params.ready;
    if (session) {
      loaded = new Promise(function (resolve) {
        session.get([KEY], function (data) {
          if (!chrome.runtime.lastError && data && data[KEY] && typeof data[KEY] === 'object') _tabs = data[KEY];
          resolve();
        });
      });
    }
    var REQUEST_FILTER = {'urls': ['<all_urls>'], 'types': ['main_frame']};
    var EXTRA_INFO = ['responseHeaders'];
    chrome.webRequest.onBeforeRedirect.addListener(requestRedirect, REQUEST_FILTER, EXTRA_INFO);
    chrome.webRequest.onCompleted.addListener(requestCompleted, REQUEST_FILTER, EXTRA_INFO);
    chrome.webNavigation.onCommitted.addListener(navigationCommited);
    chrome.runtime.onMessage.addListener(recordClientDetails);
    chrome.tabs.onRemoved.addListener(tabRemoved);
  };


  // the "enabled" setting: the listeners stay registered, the handlers do nothing while it is off
  var toggle = function (state) {
    if (!state) {
      _tabs = {};
      persist();
    }
  };


  var whenReady = function (fn) {
    Promise.all([waitSettings(), loaded]).then(function () {
      if (!isEnabled()) return;
      try { fn(); } catch (e) { console.log(e); }
    });
  };


  var persist = function () {
    if (!session) return;
    var obj = {};
    obj[KEY] = _tabs;
    session.set(obj, function () { void chrome.runtime.lastError; });
  };


  var requestRedirect = function (details) {
    whenReady(function () {
      recordPathItem(details.tabId, {
        redirectType: details.statusCode,
        statusCode: details.statusCode,
        url: details.url,
        redirectUrl: details.redirectUrl,
        headers: details.responseHeaders,
        statusLine: details.statusLine,
        type: 'server_redirect',
      });
    });
  };


  var requestCompleted = function (details) {
    whenReady(function () {
      setServerRequestByUrl(details.tabId, details);
      onServerClientPathSync(details.tabId, details.url);
    });
  };


  var navigationCommited = function (details) {
    whenReady(function () {
      if (details.transitionType != 'auto_subframe'){
        setClientRequestByUrl(details.tabId, details);
        onServerClientPathSync(details.tabId, details.url);
      }
    });
  };


  var recordClientDetails = function (request, sender) {
    if (!request || (request.cmd !== 'page.click' && request.cmd !== 'meta.data')) return;
    if (!sender || !sender.tab || !sender.tab.id) return;   // messages from the extension's own pages carry no tab
    whenReady(function () {
      var tabId = sender.tab.id;
      var tab = getTab(tabId);
      if (request.cmd === 'page.click'){
        tab.userClicked = true;
      }
      else {
        tab.meta[sender.tab.url] = request.data;
      }
      setTab(tabId, tab);
    });
  };


  var onServerClientPathSync = function (tabId, url) {
    var currentClientRequestDetails = getClientRequestByUrl(tabId, url);
    var currentServerRequestDetails = getServerRequestByUrl(tabId, url);
    if (currentClientRequestDetails && currentServerRequestDetails){
      var pathItem = {
        type: 'normal',
        redirectType: 'none',
        statusCode: currentServerRequestDetails.statusCode,
        url: currentServerRequestDetails.url,
        // ip: (currentServerRequestDetails.ip) ? currentServerRequestDetails.ip : '(not available)',
        headers: currentServerRequestDetails.responseHeaders,
        statusLine: currentServerRequestDetails.statusLine
      };
      var tab = getTab(tabId);
      if (currentClientRequestDetails.transitionQualifiers.indexOf('forward_back') !== -1){
        tab.userClicked = true;
      }
      if (currentClientRequestDetails.transitionQualifiers.indexOf('client_redirect') !== -1 && tab.userClicked !== true){
        tab = setClientRedirectData(tab, currentClientRequestDetails);
      }
      else if (tab.prev !== null){
        var indexToRemove = tab.path.map(function (el){
          return el.url;
        }).indexOf(tab.prev.url);
        tab.path.splice(0, (indexToRemove + 1));
      }

      tab.userClicked = false;
      tab.sync = {
        client: {},
        server: {}
      };

      recordPathItem(tabId, pathItem);
      tab.prev = currentClientRequestDetails;
      setTab(tabId, tab);
    }
  };


  var setClientRedirectData = function (tab, currentClientRequestDetails){
    if (tab.prev){
      var indexToModify = tab.path.map(function (el, idx){
        return el.url;
      }).lastIndexOf(tab.prev.url);

      var pathItemToModify = tab.path[indexToModify];

      pathItemToModify.type = 'client_redirect';
      pathItemToModify.redirectType = 'javascript';
      pathItemToModify.redirectUrl = currentClientRequestDetails.url;

      if (tab.path[(indexToModify + 1)]){
        pathItemToModify.redirectUrl = tab.path[(indexToModify + 1)].url;
      }

      if (typeof(tab.meta[tab.prev.url]) !== 'undefined'){
        var metaInformation = tab.meta[tab.prev.url];

        pathItemToModify.redirectType = 'meta'
        pathItemToModify.redirectUrl = metaInformation.url;
        pathItemToModify.meta_timer = metaInformation.timer;
      }

      tab.path[indexToModify] = pathItemToModify;
    }

    return tab;
  };


  var getClientRequestByUrl = function (tabId, url){
    var tab = getTab(tabId);

    return tab.sync.client[url] || null;
  };


  var getServerRequestByUrl = function (tabId, url){
    var tab = getTab(tabId);

    return tab.sync.server[url] || null;
  };


  var setClientRequestByUrl = function (tabId, request){
    var tab = getTab(tabId);
    tab.sync.client[request.url] = request;
    setTab(tabId, tab);
  };


  var setServerRequestByUrl = function (tabId, request){
    var tab = getTab(tabId);

    tab.sync.server[request.url] = request;

    setTab(tabId, tab);
  };


  var recordPathItem = function (tabId, pathItem){
    /*
     pathItem = {
     tabId: 0,
     type: 'normal', 'server_redirect', 'client_redirect'
     redirectType: 3XX, javascript, meta, none
     url:
     ip: if (!details.ip) details.ip = '(not available)';
     headers: []
     statusLine: HTTP/1.1 302 Found
     statusCode: HTTP/1.1 302 Found
     }
     */

    if (tabId > 0){
      var tab = getTab(tabId);

      tab.tsAction = new Date().getTime();

      pathItem.redirectUrl = pathItem.redirectUrl || null;
      pathItem.meta_timer = pathItem.meta_timer || null;

      tab.path.push(pathItem);

      if (tab.path.length > 20){
        var step = tab.path.shift();
      }

      var highestPriorityPathItem = {};
      var highestPriorityStatus = 0;

      setTab(tabId, tab);
      if (cbOnTabReady) cbOnTabReady(tabId, tab);

      if (Date.now() - lastGC > 60000) garbageCollect();

      return;
    }
  };


  var tabRemoved = function (tabId, removeInfo){
    whenReady(function () {
      if (typeof(_tabs[tabId]) != 'undefined'){
        delete _tabs[tabId];
        persist();
      }
      garbageCollect();
    });
  };


  var garbageCollect = function (){
    lastGC = Date.now();
    chrome.windows.getAll({populate: true}, function (windows){
      if (chrome.runtime.lastError || !windows) return;
      var visibleTabs = [];

      for (var i = 0; i < windows.length; i++){
        var windowscan = windows[i];

        for (var ii = 0; ii < windowscan.tabs.length; ii++){
          var tab = windowscan.tabs[ii];
          visibleTabs.push(tab.id.toString());
        }
      }

      var stamp = new Date().getTime();
      var changed = false;

      for (var tabId in _tabs){
        var age = (stamp - _tabs[tabId].tsAction);

        if (visibleTabs.indexOf(tabId) == -1 && age > 30000) {
          delete _tabs[tabId];
          changed = true;
        }
      }
      if (changed) persist();
    });
  };


  var getTab = function (tabId){
    if (typeof(_tabs[tabId]) != 'undefined'){
      return _tabs[tabId];
    }
    return {
      path: [],
      meta: {},
      sync: {
        client: {},
        server: {}
      },
      prev: null
    };
  };


  var setTab = function (tabId, tab){
    _tabs[tabId] = tab;
    persist();
  };


  var getRedirectsByTabId = function (tabId) {
    return Promise.all([waitSettings(), loaded]).then(function () {
      return getTab(tabId);
    });
  };


  return {
    init: init,
    toggle: toggle,
    getRedirectsByTabId: getRedirectsByTabId
  };

})();
