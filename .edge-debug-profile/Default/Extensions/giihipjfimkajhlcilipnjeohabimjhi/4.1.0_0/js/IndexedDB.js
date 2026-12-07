var IDB = (function(){

  var DB_NAME = 'db-links';
  var DB_STORE_NAME = 'links';
  var CACHETIME = 30*24*3600*1000;

  var db;
  var failed = false;      // IndexedDB refused (private window, quota): the cache is simply off
  var pending = [];        // calls made before the database opened (the worker answers messages at once)


  var init = function(){
    var request;
    try {
      request = indexedDB.open(DB_NAME, 3);
    } catch (e) {
      failed = true;
      flush();
      return;
    }
    request.onerror = function(event) {
      console.log('onerror', event);
      failed = true;
      flush();
    };
    request.onsuccess = function(event) {
      db = event.target.result;
      db.onerror = function(event) {
        // Generic error handler for all errors targeted at this database's requests!
        console.error("Database error: " + event.target.errorCode, event);
      };
      flush();
    };
    request.onupgradeneeded = function(event) {
      var db = event.target.result;
      var objectStore = db.createObjectStore(DB_STORE_NAME, {keyPath: "url"});
    };
  };


  var flush = function () {
    var fns = pending;
    pending = [];
    fns.forEach(function (fn) { try { fn(); } catch (e) { console.log(e); } });
  };


  var whenOpen = function (fn) {
    if (db || failed) fn();
    else pending.push(fn);
  };


  var getObjectStore = function(storeName, mode) {
    var tx = db.transaction(storeName, mode);
    return tx.objectStore(storeName);
  }


  var get = function(key, cbProcessResult){
    whenOpen(function () {
      if (!db) { cbProcessResult(undefined); return; }
      var req;
      try {
        req = getObjectStore(DB_STORE_NAME, 'readonly').get(key);
      } catch (e) {
        cbProcessResult(undefined);
        return;
      }
      req.onsuccess = function(e){
        var res = e.target.result;
        if (!res) cbProcessResult(undefined);
        else if (Date.now() - res.timestamp < CACHETIME) cbProcessResult(res.data);
        else cbProcessResult(undefined);   // expired: the next add() replaces the row
      };
      req.onerror = function () { cbProcessResult(undefined); };
    });
  };


  // expired rows out; runs at a worker start when the last sweep is older than half the cache time (a Manifest V3
  // worker never lives long enough for a timer)
  var checkAll = function(){
    whenOpen(function () {
      if (!db) return;
      try {
        var store = getObjectStore(DB_STORE_NAME, 'readwrite');
        var req = store.openCursor();
        req.onsuccess = function(e){
          var cursor = e.target.result;
          if (cursor) {
            var item = cursor.value;
            if (Date.now() - item.timestamp > CACHETIME) {
              cursor.delete();
            }
            cursor.continue();
          }
        };
      } catch (e) { console.log(e); }
    });
  };


  var sweep = function () {
    chrome.storage.local.get(['idbSweptAt'], function (data) {
      var last = (!chrome.runtime.lastError && data && data.idbSweptAt) || 0;
      if (Date.now() - last < CACHETIME / 2) return;
      checkAll();
      chrome.storage.local.set({ idbSweptAt: Date.now() }, function () { void chrome.runtime.lastError; });
    });
  };


  var clearAll = function(cbContinue){
    whenOpen(function () {
      if (!db) { if (cbContinue) cbContinue(); return; }
      try {
        var req = getObjectStore(DB_STORE_NAME, 'readwrite').clear();
        req.onsuccess = function(){
          if (cbContinue) cbContinue();
        };
      } catch (e) { if (cbContinue) cbContinue(); }
    });
  };


  var add = function(url, data){
    whenOpen(function () {
      if (!db) return;
      var obj = {url: url, data: data, timestamp: Date.now()};
      try {
        var req = getObjectStore(DB_STORE_NAME, 'readwrite').put(obj);   // put: an expired row is replaced, add() would refuse it
        req.onerror = function() {
          console.error("add error", this.error);
        };
      } catch (e) { console.log(e); }
    });
  };


  return {
    init: init,
    get: get,
    checkAll: checkAll,
    sweep: sweep,
    clearAll: clearAll,
    add: add
  };

})();
