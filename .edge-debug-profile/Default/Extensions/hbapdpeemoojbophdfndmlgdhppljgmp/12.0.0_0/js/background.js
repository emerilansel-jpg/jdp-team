var App = (function(){

  var appEnabled = true;

  var keywordsPendingList = null;

  // The stored settings (enabled, country, currency) are read asynchronously at the start; a message that arrives
  // first waits for them instead of running with the defaults (reviewer round 1, R08: a lookup went out for a
  // switched-off extension, with global/usd instead of the saved country and currency).
  // If the store has not answered after five seconds the wait ends, but the settings are still UNKNOWN, not loaded:
  // a data request is then refused with an answer the caller can retry, and nothing goes out with default settings.
  // Commands that do not depend on the settings run. When the settings do arrive, everything is normal again
  // (reviewer round 2, R2-08).
  var settingsLoaded = false;
  var settingsWaitOver = false;
  var settingsWaitEnd;
  var settingsReady = new Promise(function(resolve){ settingsWaitEnd = function(){ settingsWaitOver = true; resolve(); }; });
  var settingsLoadedDone = function(){ settingsLoaded = true; settingsWaitEnd(); };
  setTimeout(function(){ if (!settingsLoaded) settingsWaitEnd(); }, 5000);
  var needsSettings = function(cmd){
    // every data call (country, currency, the on/off switch); the config, the account state and the pages' own
    // settings commands do not
    return cmd.indexOf('api.') === 0 && cmd !== 'api.getConfig' && cmd !== 'api.isOnline' && cmd !== 'api.getPlan' && cmd !== 'api.getCredits';
  };
  /**
   * a message that waited for the settings: it always gets exactly one answer. Handlers that return without one (a
   * data call while the extension is switched off, a command with nothing to say) used to answer by letting the
   * channel close; a channel held open for the wait never closed (reviewer round 2, R2-09).
   */
  var handleMessage = null;   // the command dispatcher, set by initMessaging
  var answerQueued = function(request, sender, sendResponse){
    var answered = false;
    var once = function(value){ if (answered) return; answered = true; sendResponse(value); };
    if (!settingsLoaded && needsSettings(request.cmd)) {
      once({error: true, code: 'settings_unavailable', retry: true, data: 'Keywords Everywhere is still starting. Please try again in a moment.'});
      return;
    }
    var kept = false;
    try {
      kept = handleMessage(request, sender, once) === true;
    } catch (e) {
      // a handler that throws is reported, to the console and to the caller: never an empty answer that reads as done
      try { console.error('Keywords Everywhere: the command ' + request.cmd + ' failed', e); } catch (e2) {}
      once({error: true, code: 'internal_error', data: 'Keywords Everywhere could not handle this request. Please try again.'});
      return;
    }
    if (kept || answered) return;
    if (!appEnabled && request.cmd.indexOf('api.') === 0) once({error: true, code: 'disabled', data: 'Keywords Everywhere is switched off.'});
    else once();
  };


  var init = function(){
    Auth.load().then(function(){ Auth.migrate(); Auth.pruneLegacyKey(); });   // a browser that skipped the update event still migrates; the old key leaves after 60 days
    initMessaging();
    initSettings();
    initContextMenu();
    AutocompleteAPI.init({
      fnGetSettings: () => {
        return new Promise((resolve, reject) => {
          chrome.storage.local.get(['settings'], function(data){
            resolve(data.settings);
          });
        });
      }
    });

    if (typeof chrome.runtime.onInstalled !== 'undefined') {
      chrome.runtime.onInstalled.addListener(function (object) {
        if (object.reason == 'install') {
          onInstallHandler();
        }
        else if (object.reason == 'update') {
          onUpdateHandler();
        }
      });
    }
  };


  var onInstallHandler = function(){
    chrome.tabs.create({url: "https://keywordseverywhere.com/start.html?mode=install&version=" + chrome.runtime.getManifest().version}, function (tab) {});   // 12.0.0: the install page branches on the version (docs/extension-auth.md 10.3)
    //store install date
    if (typeof chrome.storage.sync !== 'undefined') {
      chrome.storage.sync.get('installDate', function(items) {
        if(!items.installDate) {
          var currentDate = new Date().getTime();
          chrome.storage.sync.set({'installDate': currentDate } , function() {});
        }
      });
    }
  };


  var onUpdateHandler = function(){
    Auth.migrate(true);   // 12.0.0: the stored API key becomes a device, silently (docs/extension-auth.md 5.4)
    //store install date
    chrome.storage.sync.get('installDate', function(items) {
      if(!items.installDate) {
        var currentDate = new Date().getTime();
        chrome.storage.sync.set({'installDate': currentDate } , function() {});
      }
    });
  };


  // ---- who may ask for what (2026-11-10 review, M7) -------------------------------------------------------------
  // The account commands belong to the extension's own pages (popup, settings, the frame page, the templates widget);
  // the hand-off token comes from the website's hand-off page; a content script on any other site gets none of them.
  var EXT_ORIGIN = chrome.runtime.getURL('').replace(/\/$/, '');
  var PAGE_ONLY = {'auth.state': 1, 'auth.signOut': 1, 'auth.migrate': 1, 'auth.me': 1, 'auth.frameUrl': 1, 'auth.link': 1, 'auth.openLink': 1,
    'auth.clearNotice': 1, 'lists.get': 1, 'lists.create': 1, 'lists.rename': 1, 'lists.delete': 1, 'lists.setCurrent': 1, 'settings.reset': 1};

  var senderUrl = function(sender){
    return (sender && (sender.url || sender.origin)) || '';
  };

  var fromExtensionPage = function(sender){
    var url = senderUrl(sender);
    return url === EXT_ORIGIN || url.indexOf(EXT_ORIGIN + '/') === 0;
  };

  var fromOurSite = function(sender){
    return /^https:\/\/keywordseverywhere\.com\//.test(senderUrl(sender));
  };

  /** a tab may be opened on a web address or on one of our own pages, nothing else (no file:, no browser pages) */
  var safeTabUrl = function(url){
    return typeof url === 'string' && (/^https?:\/\//i.test(url) || url.indexOf(EXT_ORIGIN + '/') === 0);
  };

  /**
   * ajax.getPageHTML fetches a page with the user's cookies: our own pages (the templates widget) and the website's
   * tool pages (Analyze Page: the address the user chose) may name any web address; a content script elsewhere only
   * the one address it needs
   */
  var mayFetchPage = function(sender, url){
    if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) return false;
    if (fromExtensionPage(sender) || fromOurSite(sender)) return true;
    return url === 'https://trends.pinterest.com/latest_available_date/';
  };


  // ---- the report tabs' data (2026-11-10 review, M4) -------------------------------------------------------------
  // A content script hands the data of its page over (the YouTube breakdown, the Instagram / X figures, the difficulty
  // breakdown, the AI Overview analysis) and the report tab asks for it. It used to live in this worker's memory only:
  // a reload of the report after the worker had restarted found nothing, and two reports shared one slot. Now each
  // page's data is kept per tab, in memory and in the session storage where the browser has one; the report gets the
  // data of the tab it was opened from (src_tab in its address, or its opener), else the latest of its kind.
  var reportMemory = {};
  var reportSession = (chrome.storage && chrome.storage.session) ? chrome.storage.session : null;

  // ---- the page analysis jobs (reviewer round 1, R11, R14; round 2, R2-05) ---------------------------------------
  // The popup and the context menu register one JOB per analysis: its own id, the address, the mode ('dom' = the
  // rendered page the popup captured, 'fetch' = the address is downloaded) and, for 'dom', the snapshot. The analysis
  // tab carries the job id and asks for exactly that job, so two analyses (of two pages, or the plain and the DOM
  // analysis of one page) never read each other's source. Jobs are kept in memory and in the session store (a reload
  // after the worker stopped finds them); the newest ANALYSIS_DOMS_MAX snapshots are kept, within ANALYSIS_DOM_CHARS.
  // A 'dom' job whose snapshot was dropped says so: the address is never downloaded in its place.
  var ANALYSIS_JOBS_MAX = 20;
  var ANALYSIS_DOMS_MAX = 4;
  var ANALYSIS_DOM_CHARS = 6000000;   // the session store holds 10 MB for everything
  var analysisJobs = {};   // job id -> {url, mode, at, lost, dom (memory copy)}
  var analysisChain = Promise.resolve();   // the store work of the registrations, one after another

  var analysisJobId = function(){
    return (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2);
  };

  /** which jobs to forget and which snapshots to drop: [{id, at, mode, size}] newest first decides */
  var analysisPlan = function(list){
    list = list.slice().sort(function(x, y){ return y.at - x.at; });
    var plan = {forget: [], drop: []};
    var doms = 0, chars = 0;
    list.forEach(function(j, i){
      if (i >= ANALYSIS_JOBS_MAX) { plan.forget.push(j.id); return; }
      if (j.mode !== 'dom' || !j.size) return;
      doms++;
      chars += j.size;
      // the newest snapshot always stays, whatever its size: it is the analysis that was just asked for
      if (doms > 1 && (doms > ANALYSIS_DOMS_MAX || chars > ANALYSIS_DOM_CHARS)) { plan.drop.push(j.id); chars -= j.size; doms--; }
    });
    return plan;
  };

  var analysisPruneMemory = function(){
    var plan = analysisPlan(Object.keys(analysisJobs).map(function(id){
      var j = analysisJobs[id];
      return {id: id, at: j.at, mode: j.mode, size: typeof j.dom === 'string' ? j.dom.length : 0};
    }));
    plan.forget.forEach(function(id){ delete analysisJobs[id]; });
    plan.drop.forEach(function(id){
      delete analysisJobs[id].dom;
      if (!reportSession) analysisJobs[id].lost = true;   // no second copy anywhere: it is gone
    });
  };

  /**
   * The bounds of the store, applied to what the store holds now: at most ANALYSIS_JOBS_MAX records, the newest
   * ANALYSIS_DOMS_MAX snapshots within ANALYSIS_DOM_CHARS, and no snapshot without a job record (an orphan is
   * removed: nothing can read it). stop (optional) is asked before every further step; a caller that has given up
   * (its time ran out) makes the pass end without touching the store again (reviewer round 5, R5-01).
   * cb(changed): changed is true when the pass had sent a removal or a write before it answered.
   */
  var analysisPruneStore = function(cb, stop){
    reportSession.get(null, function(items){
      if (chrome.runtime.lastError || !items) return cb(false);   // the store cannot be read now: the next registration prunes
      if (stop && stop()) return cb(false);
      var list = [];
      var remove = [];
      var put = {};
      Object.keys(items).forEach(function(key){
        if (key.indexOf('analyzedom:') === 0) {
          var owner = items['analyze:' + key.slice(11)];
          if (!owner || typeof owner !== 'object') remove.push(key);   // an orphan
          return;
        }
        if (key.indexOf('analyze:') !== 0 || !items[key] || typeof items[key] !== 'object') return;
        var id = key.slice(8);
        var dom = items['analyzedom:' + id];
        list.push({id: id, at: items[key].at || 0, mode: items[key].mode, size: typeof dom === 'string' ? dom.length : 0});
      });
      var plan = analysisPlan(list);
      plan.forget.forEach(function(id){ remove.push('analyze:' + id, 'analyzedom:' + id); });
      plan.drop.forEach(function(id){
        remove.push('analyzedom:' + id);
        put['analyze:' + id] = Object.assign({}, items['analyze:' + id], {lost: true});
        if (analysisJobs[id]) { delete analysisJobs[id].dom; analysisJobs[id].lost = true; }
      });
      if (!remove.length) return cb(false);
      // from here on the pass changes the store: cb(true) tells the caller that the answer it gets follows a change
      reportSession.remove(remove, function(){
        void chrome.runtime.lastError;
        if ((stop && stop()) || !Object.keys(put).length) return cb(true);
        reportSession.set(put, function(){ void chrome.runtime.lastError; cb(true); });
      });
    });
  };

  /**
   * a pass over the bounds, in the queue like a registration (with its own time limit). It follows a registration
   * whose time ran out and whose late store answer still arrived: whatever that registration had already sent to the
   * store is brought back within the bounds, in order, without removing anything newer (R5-01).
   */
  var analysisReconcileQueued = false;
  var analysisReconcile = function(){
    if (!reportSession || analysisReconcileQueued) return;
    analysisReconcileQueued = true;
    analysisChain = analysisChain.then(function(){
      return new Promise(function(done){
        analysisReconcileQueued = false;
        var over = false;
        var end = function(){ if (over) return; over = true; clearTimeout(limit); done(); };
        var limit = setTimeout(end, 8000);
        analysisPruneStore(function(changed){
          // The pass's own time can run out while a removal or a write it had sent is still on its way. When that
          // answer arrives, the store has changed after the pass ended (a record marked "lost" can come back after
          // newer registrations had dropped it): one more pass is queued, as after a late registration answer
          // (reviewer round 6, R6-01). A late answer to a READ changes nothing and queues nothing, so a store that
          // answers late every time is not asked again and again.
          if (over) {
            void chrome.runtime.lastError;
            if (changed) analysisReconcile();
            return;
          }
          end();
        }, function(){ return over; });
      });
    });
  };

  /** cb(durable): true when the job and its snapshot are in the session store, false when they live in memory only */
  var analysisSet = function(job, url, dom, cb){
    cb = cb || function(){};
    if (typeof job !== 'string' || !job || typeof url !== 'string') return cb(false);
    var hasDom = typeof dom === 'string' && dom !== '';
    var rec = {url: url, mode: hasDom ? 'dom' : 'fetch', at: Date.now()};
    analysisJobs[job] = Object.assign({}, rec, hasDom ? {dom: dom} : {});
    analysisPruneMemory();
    if (!reportSession) return cb(false);
    // One registration's store work at a time (reviewer round 4, R4-02): the writes, the pruning and the make-room
    // step of two registrations used to interleave, and an older one that resumed late removed the snapshot of a
    // newer one that had already been acknowledged as durable.
    analysisChain = analysisChain.then(function(){
      return new Promise(function(done){
        var ended = false;
        var finish = function(durable){
          if (ended) return;
          ended = true;
          clearTimeout(guard);
          try { cb(durable); } catch (e) {}
          done();
        };
        // A store that never answers must not hold the next registrations (the popup waits for this answer): after
        // eight seconds this registration is over, answered as memory-only. Over means over (reviewer round 5,
        // R5-01): every continuation below goes through step(), which does nothing more once the time has run out,
        // and the helpers are told to stop too. A store answer that still arrives then only asks for a pass over
        // the bounds in the queue, because a write this registration had already sent may have landed.
        var guard = setTimeout(function(){ finish(false); }, 8000);
        var stopped = function(){ return ended; };
        var step = function(fn){
          return function(){
            if (ended) { void chrome.runtime.lastError; analysisReconcile(); return; }
            return fn.apply(null, arguments);
          };
        };
        var items = {};
        items['analyze:' + job] = rec;
        if (hasDom) items['analyzedom:' + job] = dom;
        reportSession.set(items, step(function(){
          if (chrome.runtime.lastError) {
            // The snapshot does not fit the session store. The job record alone is written, and the bounds are applied on
            // this path too (reviewer round 3, R3-07: the twenty-record limit only held when the snapshot write worked).
            // Then the older stored snapshots make room and the newest is tried once more; if it still does not fit, it
            // lives in memory only and the answer says so (durable false).
            var only = {};
            only['analyze:' + job] = rec;
            reportSession.set(only, step(function(){
              var recorded = !chrome.runtime.lastError;
              analysisPruneStore(step(function(){
                if (!hasDom || !recorded) return finish(false);
                analysisDropOlderDoms(job, rec.at, step(function(){
                  // one more attempt in any case: room was made, or the refusal was a passing one
                  var again = {};
                  again['analyzedom:' + job] = dom;
                  reportSession.set(again, step(function(){
                    var durable = !chrome.runtime.lastError;
                    analysisPruneStore(step(function(){ finish(durable); }), stopped);   // the bounds again, after the extra write
                  }));
                }), stopped);
              }), stopped);
            }));
            return;
          }
          analysisPruneStore(step(function(){ finish(true); }), stopped);
        }));
      });
    });
  };

  /**
   * the stored snapshots of the jobs registered BEFORE `keep` are removed (their records say "lost"); cb(true) when
   * there were any. A snapshot of a job that is as new or newer is never touched, whatever the order in which the
   * registrations finish (R4-02).
   */
  var analysisDropOlderDoms = function(keep, keepAt, cb, stop){
    reportSession.get(null, function(items){
      if (chrome.runtime.lastError || !items) return cb(false);
      if (stop && stop()) return cb(false);
      var remove = [];
      var put = {};
      Object.keys(items).forEach(function(key){
        if (key.indexOf('analyzedom:') !== 0) return;
        var id = key.slice(11);
        if (id === keep) return;
        var other = items['analyze:' + id];
        if (other && typeof other === 'object' && !(other.at < keepAt)) return;   // not older: it stays
        remove.push(key);
        if (items['analyze:' + id] && typeof items['analyze:' + id] === 'object') put['analyze:' + id] = Object.assign({}, items['analyze:' + id], {lost: true});
      });
      if (!remove.length) return cb(false);
      reportSession.remove(remove, function(){
        void chrome.runtime.lastError;
        if ((stop && stop()) || !Object.keys(put).length) return cb(true);
        reportSession.set(put, function(){ void chrome.runtime.lastError; cb(true); });
      });
    });
  };

  /**
   * cb(url, dom, lost): the job a caller names ({job: id}), or the address a caller names itself ({url}). lost = a
   * 'dom' job whose snapshot is not available any more.
   */
  var analysisGet = function(data, cb){
    if (!data || typeof data !== 'object') return cb(undefined);
    if (typeof data.job !== 'string' || !data.job) return cb(typeof data.url === 'string' ? data.url : undefined);
    var id = data.job;
    var answer = function(j){
      if (!j) return cb(undefined);
      if (j.mode !== 'dom') return cb(j.url);
      if (typeof j.dom === 'string' && j.dom !== '') return cb(j.url, j.dom, false);
      cb(j.url, undefined, true);
    };
    var j = analysisJobs[id];
    if (!reportSession || (j && (j.mode !== 'dom' || typeof j.dom === 'string' || j.lost))) return answer(j);
    reportSession.get(['analyze:' + id, 'analyzedom:' + id], function(items){
      void chrome.runtime.lastError;
      items = items || {};
      var rec = items['analyze:' + id];
      if (!rec || typeof rec.url !== 'string') return answer(j);   // not in the store: what memory holds (a snapshot that did not fit) or nothing
      var dom = items['analyzedom:' + id];
      j = analysisJobs[id] = Object.assign({}, rec, typeof dom === 'string' ? {dom: dom} : {});
      if (j.mode === 'dom' && typeof j.dom !== 'string') j.lost = true;
      analysisPruneMemory();
      answer(analysisJobs[id]);
    });
  };


  var reportSet = function(type, sender, data){
    var tabId = sender && sender.tab && typeof sender.tab.id === 'number' ? sender.tab.id : 0;
    reportMemory[type + ':' + tabId] = data;
    reportMemory[type + ':last'] = tabId;
    if (!reportSession) return;
    try {
      var items = {};
      items['report:' + type + ':' + tabId] = data;
      items['report:' + type + ':last'] = tabId;
      reportSession.set(items, function(){ void chrome.runtime.lastError; });   // too large for the session store: memory only
    } catch (e) {}
  };

  // ---- YouTube: a video's figures are remembered for the browser session (2026-11-10 review, M47) -----------------
  // The listing figures cost three requests to YouTube per video (its page, its comments, its channel page). They were
  // remembered in this worker's memory only, which ends after half a minute of rest: going back to a results page
  // fetched every video again. Now they are kept per video id (the address carries tracking parts that change) in
  // the session storage, at most YT_VIDEO_MAX videos, for a day at most.
  var YT_VIDEO_MAX = 300;
  var YT_VIDEO_LIFE = 24 * 3600 * 1000;
  var ytVideoMemory = {};
  var ytVideoChain = Promise.resolve();
  var ytVideoIdOk = function(id){ return typeof id === 'string' && /^[\w-]{6,20}$/.test(id); };
  var ytVideoFresh = function(entry){
    return (entry && typeof entry.t === 'number' && Date.now() - entry.t <= YT_VIDEO_LIFE && entry.r) ? entry.r : false;
  };

  var ytVideoGet = function(id, sendResponse){
    if (!ytVideoIdOk(id)) { sendResponse(false); return false; }
    if (ytVideoMemory[id] || !reportSession) { sendResponse(ytVideoFresh(ytVideoMemory[id])); return false; }
    var key = 'ytv:' + id;
    try {
      reportSession.get(key, function(items){
        void chrome.runtime.lastError;
        var entry = items && items[key];
        if (entry) ytVideoMemory[id] = entry;
        sendResponse(ytVideoFresh(entry));
      });
    } catch (e) { sendResponse(false); return false; }
    return true;
  };

  var ytVideoSet = function(id, res){
    if (!ytVideoIdOk(id) || !res || typeof res !== 'object') return;
    var entry = {t: Date.now(), r: res};
    if (Object.keys(ytVideoMemory).length >= YT_VIDEO_MAX * 2) ytVideoMemory = {};
    ytVideoMemory[id] = entry;
    if (!reportSession) return;
    // one write at a time: the list of remembered ids is read, changed and written back
    ytVideoChain = ytVideoChain.then(function(){
      return new Promise(function(resolve){
        try {
          reportSession.get('ytv_index', function(items){
            void chrome.runtime.lastError;
            var index = (items && Array.isArray(items.ytv_index)) ? items.ytv_index.filter(function(x){ return x !== id; }) : [];
            index.push(id);
            var dropped = index.length > YT_VIDEO_MAX ? index.splice(0, index.length - YT_VIDEO_MAX) : [];
            var put = {ytv_index: index};
            put['ytv:' + id] = entry;
            reportSession.set(put, function(){
              void chrome.runtime.lastError;   // the session store is full: this worker's memory only
              if (!dropped.length) return resolve();
              dropped.forEach(function(x){ delete ytVideoMemory[x]; });
              reportSession.remove(dropped.map(function(x){ return 'ytv:' + x; }), function(){ void chrome.runtime.lastError; resolve(); });
            });
          });
        } catch (e) { resolve(); }
      });
    });
  };

  var reportGet = function(type, sender, sendResponse){
    var m = /[?&]src_tab=(\d+)/.exec(senderUrl(sender));
    var tabId = m ? parseInt(m[1], 10) : ((sender && sender.tab && sender.tab.openerTabId) || null);
    // The tab named in the address is looked up in memory AND in the session store before anything else, and when it
    // was named and has no report, nothing is shown: after a worker restart the memory held only the newest report,
    // and a reloaded report tab showed another tab's data (reviewer round 1, R12). Only a report opened without a
    // source tab in its address falls back to the latest of its kind.
    var explicit = !!m;
    var memOwn = tabId !== null ? reportMemory[type + ':' + tabId] : undefined;
    var memLast = typeof reportMemory[type + ':last'] !== 'undefined' ? reportMemory[type + ':' + reportMemory[type + ':last']] : undefined;
    if (typeof memOwn !== 'undefined') { sendResponse(memOwn); return false; }
    if (!reportSession) {
      sendResponse(!explicit && typeof memLast !== 'undefined' ? memLast : {});
      return false;
    }
    reportSession.get(null, function(items){
      void chrome.runtime.lastError;
      items = items || {};
      var own = tabId !== null ? items['report:' + type + ':' + tabId] : undefined;
      if (typeof own !== 'undefined') { sendResponse(own); return; }
      if (explicit) { sendResponse({}); return; }
      var last = typeof memLast !== 'undefined' ? memLast : items['report:' + type + ':' + items['report:' + type + ':last']];
      sendResponse(typeof last !== 'undefined' ? last : {});
    });
    return true;
  };

  if (chrome.tabs && chrome.tabs.onRemoved) {
    chrome.tabs.onRemoved.addListener(function(tabId){   // a closed tab's report data goes
      var keys = [];
      Object.keys(reportMemory).forEach(function(key){
        if (key.split(':')[1] === String(tabId)) { delete reportMemory[key]; keys.push('report:' + key); }
      });
      if (reportSession) {
        try { reportSession.remove(['yt', 'ig', 'twitter', 'diff', 'aio'].map(function(t){ return 'report:' + t + ':' + tabId; }), function(){ void chrome.runtime.lastError; }); } catch (e) {}
      }
    });
  }


  // ---- the prompt hand-off to a chat site (2026-11-10 review, M5) --------------------------------------------------
  // A page script hands over a prompt (or a YouTube transcript) and the chat site is opened in a new tab; the chat
  // script of THAT tab asks for it. One slot, bound to the tab that was opened, good for three minutes, kept until the
  // chat script reports that it typed the text (prompt_pending.done): another chat tab cannot take it, a stale prompt is
  // never sent later, a login detour inside the tab still finds it, and a worker restart does not lose it.
  var HANDOFF_MS = 3 * 60 * 1000;
  var handoff = null;   // {kind: 'prompt' | 'transcript', payload, tabId, at}

  var handoffSave = function(){
    if (!reportSession) return;
    try {
      if (handoff) reportSession.set({handoff: handoff}, function(){ void chrome.runtime.lastError; });
      else reportSession.remove('handoff', function(){ void chrome.runtime.lastError; });
    } catch (e) {}
  };

  var handoffSet = function(kind, payload, url){
    var mine = handoff = {kind: kind, payload: payload, tabId: null, at: Date.now()};
    handoffSave();
    chrome.tabs.create({url: url}, function(tab){
      void chrome.runtime.lastError;
      if (tab && handoff === mine) { mine.tabId = tab.id; handoffSave(); }
    });
  };

  var handoffFor = function(kind, sender, slot){
    if (!slot || slot.kind !== kind || Date.now() - slot.at > HANDOFF_MS) return null;
    var tabId = sender && sender.tab ? sender.tab.id : null;
    if (slot.tabId !== null && slot.tabId !== tabId) return null;
    return slot.payload;
  };

  var handoffGet = function(kind, sender, sendResponse){
    if (handoff || !reportSession) {
      sendResponse(handoffFor(kind, sender, handoff));
      return false;
    }
    reportSession.get('handoff', function(items){   // the worker restarted since the hand-over
      if (!handoff && items && items.handoff) handoff = items.handoff;
      sendResponse(handoffFor(kind, sender, handoff));
    });
    return true;
  };

  var handoffDone = function(sender){
    var tabId = sender && sender.tab ? sender.tab.id : null;
    if (handoff && (handoff.tabId === null || handoff.tabId === tabId)) { handoff = null; handoffSave(); }
    else if (!handoff && reportSession) { try { reportSession.remove('handoff', function(){ void chrome.runtime.lastError; }); } catch (e) {} }
  };


  var initMessaging = function(){
    chrome.runtime.onMessage.addListener(
      function(request, sender, sendResponse) {
        if (!request || typeof request.cmd !== 'string') return;
        if (!settingsLoaded) {
          if (settingsWaitOver) answerQueued(request, sender, sendResponse);   // answers within this turn or keeps the channel itself
          else settingsReady.then(function(){ answerQueued(request, sender, sendResponse); });
          return true;
        }
        return handleMessage(request, sender, sendResponse);
      });
    // assigned to the App-level variable: the queue wrapper (answerQueued) lives outside this function and calls it
    // (reviewer round 3, R3-01: it was a local of initMessaging, the call threw and an empty catch hid it)
    handleMessage = function(request, sender, sendResponse) {
        var cmd = request.cmd;
        var data = request.data;
        if (PAGE_ONLY[cmd] && !fromExtensionPage(sender)) {
          sendResponse({error: true, data: 'Not available here.', code: 'forbidden'});
          return;
        }
        if (cmd === 'api.isOnline') {
          API.isOnline(function(response){
            sendResponse(response);
          });
          return true;
        }
        else if (cmd === 'api.getPlan') {
          API.getPlan(function( json ){
            sendResponse(json);
          }, !!(data && data.force));
          return true;
        }
        else if (cmd === 'api.getCredits') {
          API.getCredits(function( json ){
            sendResponse(json);
          });
          return true;
        }
        else if (cmd === 'api.getKeywordData') {
          if (!appEnabled) return;
          API.getKeywordData( data, function( json ){
            sendResponse(json);
          });
          return true;
        }
        else if (cmd === 'api.getTagsData') {
          if (!appEnabled) return;
          API.getTagsData( data, function( json ){
            sendResponse(json);
          });
          return true;
        }
        else if (cmd === 'api.getPASFData') {
          if (!appEnabled) return;
          API.getPASFData( data, function( json ){
            sendResponse(json);
          });
          return true;
        }
        else if (cmd === 'api.getCountries') {
          API.getCountries(function(json){
            sendResponse(json);
          });
          return true;
        }
        else if (cmd === 'api.getCurrencies') {
          API.getCurrencies(function(json){
            sendResponse(json);
          });
          return true;
        }
        else if (cmd === 'auth.state') {
          Auth.state().then(function(st){ sendResponse(st); });
          return true;
        }
        else if (cmd === 'auth.handoff') {   // js/cs-handoff.js on /account/extension: the website's sign-in becomes this browser's device
          if (!/^https:\/\/keywordseverywhere\.com\/account\/extension(?:[?#]|$)/.test(senderUrl(sender)) || !data || typeof data.token !== 'string') {
            sendResponse({error: true, data: 'Not available here.', code: 'forbidden'});
            return;
          }
          Auth.handoff(data.token).then(function(st){ initSettings(); sendResponse({error: false, data: st}); }, function(err){ sendResponse({error: true, data: err.message, code: err.code}); });
          return true;
        }
        else if (cmd === 'auth.signOut') {
          Auth.signOut().then(function(st){ sendResponse({error: false, data: st}); });
          return true;
        }
        else if (cmd === 'auth.migrate') {
          Auth.migrate(true).then(function(st){ sendResponse({error: false, data: st}); });
          return true;
        }
        else if (cmd === 'auth.me') {
          Auth.me(!!(data && data.force)).then(function(me){ sendResponse({error: false, data: me}); }, function(err){ sendResponse({error: true, data: err.message, code: err.code}); });
          return true;
        }
        else if (cmd === 'auth.frameUrl') {
          Auth.frameUrl(data.path, data.query).then(function(url){ sendResponse({error: false, data: url}); }, function(err){ sendResponse({error: true, data: err.message}); });
          return true;
        }
        else if (cmd === 'auth.link') {
          Auth.link(data.to).then(function(url){ sendResponse({error: false, data: url}); });
          return true;
        }
        else if (cmd === 'auth.openLink') {
          Auth.link(data.to).then(function(url){ chrome.tabs.create({url: url}); sendResponse({error: false}); });
          return true;
        }
        else if (cmd === 'auth.widgetParams') {
          sendResponse(Auth.widgetParams());
        }
        else if (cmd === 'auth.clearNotice') {
          Auth.clearSignedOutNotice().then(function(){ sendResponse({}); });
          return true;
        }
        else if (cmd === 'lists.get') {
          Auth.lists().then(function(json){ sendResponse({error: false, data: json}); }, function(err){ sendResponse({error: true, data: err.message, code: err.code}); });
          return true;
        }
        else if (cmd === 'lists.create') {
          Auth.createList(data.name).then(function(json){ sendResponse({error: false, data: json}); }, function(err){ sendResponse({error: true, data: err.message, code: err.code}); });
          return true;
        }
        else if (cmd === 'lists.rename') {
          Auth.renameList(data.id, data.name).then(function(json){ sendResponse({error: false, data: json}); }, function(err){ sendResponse({error: true, data: err.message, code: err.code}); });
          return true;
        }
        else if (cmd === 'lists.delete') {
          Auth.deleteList(data.id).then(function(json){ sendResponse({error: false, data: json}); }, function(err){ sendResponse({error: true, data: err.message, code: err.code}); });
          return true;
        }
        else if (cmd === 'lists.setCurrent') {
          Auth.setCurrentList(data.id).then(function(json){ sendResponse({error: false, data: json}); }, function(err){ sendResponse({error: true, data: err.message, code: err.code}); });
          return true;
        }
        else if (cmd === 'api.addKeywords') {
          API.addKeywords(data, function(json){
            sendResponse(json);
          });
          return true;
        }
        else if (cmd === 'api.deleteKeywords') {
          API.deleteKeywords(data, function(json){
            sendResponse(json);
          });
          return true;
        }
        else if (cmd === 'api.getFavoriteKeywords') {
          API.getFavoriteKeywords(function(json){
            sendResponse(json);
          });
          return true;
        }
        else if (cmd === 'api.getConfig') {
          API.getConfig(function(json){
            sendResponse(json);
          });
          return true;
        }
        else if (cmd === 'api.getDomainMetrics') {
          API.getDomainMetrics(data, function(json){
            sendResponse(json);
          });
          return true;
        }
        else if (cmd === 'api.getDomainLinkMetrics') {
          API.getDomainLinkMetrics(data, function(json){
            sendResponse(json);
          });
          return true;
        }
        else if (cmd === 'api.getPoweredByDomains') {
          API.getPoweredByDomains(data, function(json){
            sendResponse(json);
          });
          return true;
        }
        else if (cmd === 'api.getURLMetrics') {
          API.getURLMetrics(data, function(json){
            sendResponse(json);
          });
          return true;
        }
        else if (cmd === 'api.getURLKeywords') {
          API.getURLKeywords(data, function(json){
            sendResponse(json);
          });
          return true;
        }
        else if (cmd === 'api.getDomainKeywords') {
          API.getDomainKeywords(data, function(json){
            sendResponse(json);
          });
          return true;
        }
        else if (cmd === 'api.getDomainPages') {
          API.getDomainPages(data, function(json){
            sendResponse(json);
          });
          return true;
        }
        else if (cmd === 'api.getCompetitorKeywords') {
          API.getCompetitorKeywords(data, function(json){
            sendResponse(json);
          });
          return true;
        }
        else if (cmd === 'api.getCompetitorUrlKeywords') {
          API.getCompetitorUrlKeywords(data, function(json){
            sendResponse(json);
          });
          return true;
        }
        else if (cmd === 'api.getMatchingDomains') {
          API.getMatchingDomains(data, function(json){
            sendResponse(json);
          });
          return true;
        }
        else if (cmd === 'api.getMatchingUrls') {
          API.getMatchingUrls(data, function(json){
            sendResponse(json);
          });
          return true;
        }
        else if (cmd === 'api.getPageBacklinks') {
          API.getPageBacklinks(data, function(json){
            sendResponse(json);
          });
          return true;
        }
        else if (cmd === 'api.getUniquePageBacklinks') {
          API.getUniquePageBacklinks(data, function(json){
            sendResponse(json);
          });
          return true;
        }
        else if (cmd === 'api.getDomainBacklinks') {
          API.getDomainBacklinks(data, function(json){
            sendResponse(json);
          });
          return true;
        }
        else if (cmd === 'api.getUniqueDomainBacklinks') {
          API.getUniqueDomainBacklinks(data, function(json){
            sendResponse(json);
          });
          return true;
        }
        else if (cmd === 'api.getBulkConfig') {
          API.getBulkConfig(function(json){
            sendResponse(json);
          });
          return true;
        }
        else if (cmd === 'api.getParams') {
          sendResponse( API.getParams() );
        }
        else if (cmd === 'api.trend') {
          API.trend(data.query);
        }
        else if (cmd === 'api.postTrendKeywords') {
          API.postTrendKeywords(data, function(json){
            sendResponse(json);
          });
          return true;
        }
        else if (cmd === 'api.openAIFetchSEOReports') {
          const source = data.source || '';
          API.openAIFetchSEOReports(source).then(function(json){
            sendResponse(json);
          }, function(err){ sendResponse({error: true, data: (err && err.message) || 'The request failed.'}); });
          return true;
        }
        else if (cmd === 'api.openAIFetchSEOReport') {
          const source = data.source || '';
          API.openAIFetchSEOReport(data.id, source).then(function(json){
            sendResponse(json);
          }, function(err){ sendResponse({error: true, data: (err && err.message) || 'The request failed.'}); });
          return true;
        }
        else if (cmd === 'api.openAIfetchPersuasions') {
          API.openAIfetchPersuasions().then(function(json){
            sendResponse(json);
          }, function(err){ sendResponse({error: true, data: (err && err.message) || 'The request failed.'}); });
          return true;
        }
        else if (cmd === 'api.openAIFetchKEPrompt') {
          const source = data.source || '';
          API.openAIFetchKEPrompt(data.id, source).then(function(json){
            sendResponse(json);
          }, function(err){ sendResponse({error: true, data: (err && err.message) || 'The request failed.'}); });
          return true;
        }
        else if (cmd === 'setKeywordsPendingList') {
          keywordsPendingList = data;
        }
        else if (cmd === 'getKeywordsPendingList') {
          sendResponse(keywordsPendingList);
          keywordsPendingList = null;
        }
        else if (cmd === 'googleTrendsAPI.multiline') {
          GoogleTrendsAPI.multiline(data).then((response) => {
            sendResponse(response);
          }, function(err){ sendResponse({error: true, data: (err && err.message) || 'The request failed.'}); });
          return true;
        }
        else if (cmd === 'googleTrendsAPI.relatedsearches') {
          GoogleTrendsAPI.relatedsearches(data).then((response) => {
            sendResponse(response);
          }, function(err){ sendResponse({error: true, data: (err && err.message) || 'The request failed.'}); });
          return true;
        }
        else if (cmd === 'pinterestTrendsAPI.exactMatch') {
          PinterestTrendsAPI.exactMatch(data).then((response) => {
            sendResponse(response);
          }, function(err){ sendResponse({error: true, data: (err && err.message) || 'The request failed.'}); });
          return true;
        }
        else if (cmd === 'pinterestTrendsAPI.relatedTerms') {
          PinterestTrendsAPI.relatedTerms(data).then((response) => {
            sendResponse(response);
          }, function(err){ sendResponse({error: true, data: (err && err.message) || 'The request failed.'}); });
          return true;
        }
        else if (cmd === 'autocomplete') {
          AutocompleteAPI.get(data).then(response => {
            sendResponse(response || {error: true, data: 'No suggestions.'});
          }, function(err){ sendResponse({error: true, data: (err && err.message) || 'The request failed.'}); });
          return true;
        }
        else if (cmd === 'new_tab') {
          if (safeTabUrl(data)) {
            // one of our own report pages: its address names the tab it was opened from (see reportGet)
            if (data.indexOf(EXT_ORIGIN + '/html/') === 0 && sender && sender.tab && typeof sender.tab.id === 'number') {
              data += (data.indexOf('?') === -1 ? '?' : '&') + 'src_tab=' + sender.tab.id;
            }
            chrome.tabs.create({url: data});
          }
        }
        else if (cmd === 'new_inactive_tab') {
          if (safeTabUrl(data)) chrome.tabs.create({url: data, active: false});
        }
        else if (cmd === 'settings.reset') {
          // the stored key stands (the page's copy can be older); the answer comes when the reset is written and the
          // background has re-read it (2026-11-10 review, M11: the page reloaded before the write)
          chrome.storage.local.get(['settings'], function(obj){
            resetSettings((obj.settings && obj.settings.apiKey) || '', function(){
              initSettings();
              sendResponse({});
            });
          });
          return true;
        }
        else if (cmd === 'settings.get') {
          chrome.storage.local.get(['settings'], function(data){
            var copy = Object.assign({}, data.settings || {});
            delete copy.apiKey;   // the old key stays in the background's hands (it is kept only for a store rollback)
            sendResponse(copy);
          });
          return true;
        }
        else if (cmd === 'setting.set') {
          chrome.storage.local.get(['settings'], function(obj){
            let settings = obj.settings;
            if (!settings || !data || typeof data.key !== 'string') return;
            settings[data.key] = data.value;
            chrome.storage.local.set({settings: settings});
          });
        }
        else if (cmd === 'settings.update') {
          initSettings();
        }
        else if (cmd === 'cache.get') {
          sendResponse(Cache.get(data.key));
        }
        else if (cmd === 'cache.set') {
          Cache.set(data.key, data.res);
        }
        else if (cmd === 'yt.video.get') {
          return ytVideoGet(data && data.id, sendResponse);
        }
        else if (cmd === 'yt.video.set') {
          ytVideoSet(data && data.id, data && data.res);
        }
        else if (cmd === 'yt.setVideoCache') {
          reportSet('yt', sender, data);
          sendResponse({});
        }
        else if (cmd === 'yt.getVideoCache') {
          return reportGet('yt', sender, sendResponse);
        }
        else if (cmd === 'yt.transcript.summarize') {
          if (data && safeTabUrl(data.url)) handoffSet('transcript', data, data.url);
          sendResponse();
        }
        else if (cmd === 'yt.transcript.summarize.get') {
          return handoffGet('transcript', sender, sendResponse);
        }
        else if (cmd === 'prompt_pending.set') {
          if (data && safeTabUrl(data.url) && typeof data.prompt === 'string') handoffSet('prompt', data.prompt, data.url);
          sendResponse();
        }
        else if (cmd === 'prompt_pending.get') {
          return handoffGet('prompt', sender, sendResponse);
        }
        else if (cmd === 'prompt_pending.done') {
          handoffDone(sender);
          sendResponse({});
        }
        else if (cmd === 'ig.setData') {
          reportSet('ig', sender, data);
          sendResponse({});
        }
        else if (cmd === 'ig.getData') {
          return reportGet('ig', sender, sendResponse);
        }
        else if (cmd === 'twitter.setData') {
          reportSet('twitter', sender, data);
          sendResponse({});
        }
        else if (cmd === 'twitter.getData') {
          return reportGet('twitter', sender, sendResponse);
        }
        else if (cmd === 'google.setDifficultyData') {
          reportSet('diff', sender, data);
          sendResponse({});
        }
        else if (cmd === 'google.getDifficultyData') {
          return reportGet('diff', sender, sendResponse);
        }
        else if (cmd === 'google.setAIOData') {
          reportSet('aio', sender, data);
          sendResponse({});
        }
        else if (cmd === 'google.getAIOData') {
          return reportGet('aio', sender, sendResponse);
        }
        else if (cmd === 'app.setState') {
          setIcon(data.state);
          appEnabled = data.state;
          chrome.storage.local.get(['settings'], function(obj){
            if (!obj.settings) return;
            obj.settings.enabled = data.state;
            chrome.storage.local.set(obj);
          });
        }
        else if (cmd === 'urlToAnalyze') {
          // data.dom: the rendered page the popup captured ("Analyze Page DOM Content"); absent for the plain analysis
          // the popup opens the analysis tab after this answer, not after a fixed delay (R14); durable = also in the
          // session store (false: memory only, lost with the worker)
          analysisSet(data && data.job, data && data.url, data && data.dom, function(durable){ sendResponse({error: false, durable: durable}); });
          return true;
        }
        else if (cmd === 'ajax.getPageHTML') {
          analysisGet(data, function(url, dom, lost){
          if (!url) sendResponse({error: true, data: 'No URL'});
          else if (!mayFetchPage(sender, url)) sendResponse({error: true, data: 'This address cannot be fetched.'});
          else if (lost) sendResponse({error: true, code: 'snapshot_gone', data: 'The captured page is no longer available. Please open the page again and run "Analyze Page DOM Content" once more.'});   // never the downloaded page in its place (R2-05)
          else {
            if (typeof dom === 'string' && dom !== '') {
              sendResponse({error: false, data: dom});
              return;
            }
            fetch(url, {
              mode: 'cors',
              credentials: 'include'
            })
              .then(function(response){
                if (response.ok) {
                  return response.text();
                }
                throw new Error('something went wrong');
              })
              .then(function(response){
                sendResponse({error: false, data: response});
              })
              .catch(function(error){
                sendResponse({error: true, data: error.message});
              });
          }
          });
          return true;
        }
      };
  };


  var setIcon = function(state){
    var path = 'img/icon32.png';
    if (!state) path = 'img/gray19.png';
    chrome.action.setIcon({
      path: chrome.runtime.getURL(path)
    });
  };


  var resetSettings = function(apiKey, cbContinue){
    var list = {};
    appEnabled = true;
    for (var src in SourceList) {
      list[src] = true;
    }
    chrome.storage.local.set({
      settings: {
        enabled: true,
        apiKey: apiKey || '',
        country: '',
        currency: '',
        dataSource: 'cli',
        metricsList: {
          vol: true,
          cpc: true,
          comp: true,
          trend: true
        },
        sourceList: list,
        googlePos: 'default',
        showAddAllButton: true,
        showExportButton: true,
        showAutocompleteButton: true,
        showDifficultyMetrics: true,
        showMetricsForSuggestions: true,
        showChartsForGoogleTrends: true,
        showGoogleTraffic: true,
        showGoogleMetrics: true,
        showGoogleTrendChart: true,
        showYoutubeAdvancedMetrics: true,
        showChatGPTactions: true,
        showPinterestPinMetrics: true,
        googleTrendChartDefaultTime: 'All Time',
        widgetKeywordsPerPage: 'All',
        widgetBacklinksPerPage: 10,
        highlightVolume: false,
        highlightCPC: false,
        highlightComp: false,
        highlightVolumeValue: 1000,
        highlightVolumeCond: 'gt',
        highlightCPCValue: 1.5,
        highlightCPCCond: 'gt',
        highlightCompValue: 0.5,
        highlightCompCond: 'gt',
        highlightVolumeValueSec: '',
        highlightVolumeCondSec: '',
        highlightCPCValueSec: '',
        highlightCPCCondSec: '',
        highlightCompValueSec: '',
        highlightCompCondSec: '',
        highlightColor: '#99ff66',
        defaultPopupAction: 'popup'
      }
    }, function(){
      if (cbContinue) cbContinue();
    });
  };


  var initSettings = function(){
    chrome.storage.local.get(['settings'], function( data ){
      var list = {};
      // Default - all pages is on
      if (!data.settings) {
        resetSettings();
      }
      else { // default is on for newly added sources
        for (var src in SourceList) {
          if (data.settings.sourceList && typeof data.settings.sourceList[src] === 'undefined') {
            list[src] = true;
            if (src === 'gpasea' || src === 'gprsea' || src === 'ltkwid') {
              if (!list.gprsea) list[src] = false;
            }
            if (src === 'youtag') {
              if (!list.gprsea) list.youtag = false;
            }
          }
          else if (data.settings.sourceList) {
            list[src] = data.settings.sourceList[src];
          }
        }
        var metricsList = data.settings.metricsList;
        if (!metricsList) {
          metricsList = {
            vol: true,
            cpc: true,
            comp: true,
            trend: true
          };
        }
        else if (typeof metricsList.trend === 'undefined') {
          metricsList.trend = true;
        }
        var res = {
          settings: {
            enabled: data.settings.enabled,
            apiKey: data.settings.apiKey,
            country: data.settings.country,
            currency: data.settings.currency,
            dataSource: data.settings.dataSource,
            metricsList: metricsList,
            sourceList: list,
            showAddAllButton: data.settings.showAddAllButton,
            showExportButton: data.settings.showExportButton,
            showAutocompleteButton: data.settings.showAutocompleteButton,
            showDifficultyMetrics: data.settings.showDifficultyMetrics,
            showMetricsForSuggestions: data.settings.showMetricsForSuggestions,
            showChartsForGoogleTrends: data.settings.showChartsForGoogleTrends,
            showGoogleTraffic: data.settings.showGoogleTraffic,
            showGoogleMetrics: data.settings.showGoogleMetrics,
            showGoogleTrendChart: data.settings.showGoogleTrendChart,
            showYoutubeAdvancedMetrics: data.settings.showYoutubeAdvancedMetrics,
            showChatGPTactions: data.settings.showChatGPTactions,
            showPinterestPinMetrics: data.settings.showPinterestPinMetrics,
            googleTrendChartDefaultTime: data.settings.googleTrendChartDefaultTime,
            widgetKeywordsPerPage: data.settings.widgetKeywordsPerPage,
            widgetBacklinksPerPage: data.settings.widgetBacklinksPerPage,
            defaultPopupAction: data.settings.defaultPopupAction,
            googlePos: data.settings.googlePos
          }
        };
        for (var key in data.settings) {
          if (key.indexOf('highlight') === 0) res.settings[key] = data.settings[key];
        }
        if (typeof res.settings.dataSource === 'undefined') res.settings.dataSource = 'cli';
        if (typeof res.settings.showExportButton === 'undefined') res.settings.showExportButton = true;
        if (typeof res.settings.showAutocompleteButton === 'undefined') res.settings.showAutocompleteButton = true;
        if (typeof res.settings.showDifficultyMetrics === 'undefined') res.settings.showDifficultyMetrics = true;
        if (typeof res.settings.showMetricsForSuggestions === 'undefined') res.settings.showMetricsForSuggestions = true;
        if (typeof res.settings.showChartsForGoogleTrends === 'undefined') res.settings.showChartsForGoogleTrends = true;
        if (typeof res.settings.showGoogleTraffic === 'undefined') res.settings.showGoogleTraffic = true;
        if (typeof res.settings.showGoogleMetrics === 'undefined') res.settings.showGoogleMetrics = true;
        if (typeof res.settings.showGoogleTrendChart === 'undefined') res.settings.showGoogleTrendChart = true;
        if (typeof res.settings.showYoutubeAdvancedMetrics === 'undefined') res.settings.showYoutubeAdvancedMetrics = true;
        if (typeof res.settings.showChatGPTactions === 'undefined') res.settings.showChatGPTactions = true;
        if (typeof res.settings.showPinterestPinMetrics === 'undefined') res.settings.showPinterestPinMetrics = true;
        if (typeof res.settings.googleTrendChartDefaultTime === 'undefined') res.settings.googleTrendChartDefaultTime = 'All Time';
        if (typeof res.settings.enabled === 'undefined') res.settings.enabled = true;
        if (typeof res.settings.highlightCPCValue === 'undefined') res.settings.highlightCPCValue = 1.5;
        if (typeof res.settings.highlightVolumeValue === 'undefined') res.settings.highlightVolumeValue = 1000;
        if (typeof res.settings.highlightCompValue === 'undefined') res.settings.highlightCompValue = 0.5;
        if (typeof res.settings.highlightCPCValueSec === 'undefined') res.settings.highlightCPCValueSec = '';
        if (typeof res.settings.highlightVolumeValueSec === 'undefined') res.settings.highlightVolumeValueSec = '';
        if (typeof res.settings.highlightCompValueSec === 'undefined') res.settings.highlightCompValueSec = '';
        if (typeof res.settings.highlightColor === 'undefined') res.settings.highlightColor = '#99ff66';
        'CPC Volume Comp'.split(' ').map(function(key){
          var s = 'highlight' + key + 'Cond';
          if (!res.settings[s]) res.settings[s] = 'gt';
          s = 'highlight' + key + 'CondSec';
          if (!res.settings[s]) res.settings[s] = 'lt';
        });
        appEnabled = data.settings.enabled;
        API.init(null, res.settings.country, res.settings.currency, res.settings.dataSource);   // 12.0.0: the device token signs the calls (Auth), no key
        chrome.storage.local.set(res);
        setIcon(res.settings.enabled);
      }
      if (!settingsLoaded) settingsLoadedDone();
    });
  };


  var initContextMenu = function(){
    chrome.contextMenus.removeAll();
    chrome.contextMenus.create({
        "title": "Get Keyword Data for '%s'",
        "contexts": ["selection"],
        "id": "ctxtGetKeywordData" + Date.now(),
        // "onclick": processKeyword
      });
    chrome.contextMenus.create({
        "title": "Analyze this page",
        "contexts": ["page", "frame"],
        "id": "ctxtAnalyze" + Date.now(),
        // "onclick": function(info, tab){
        //   var id = btoa(tab.url);
        //   urlsToAnalyze[id] = tab.url;
        //   chrome.tabs.create({
        //     url: 'https://keywordseverywhere.com/ke/2/analyze.php?id=' + encodeURIComponent(id)
        //   });
        // }
      });

    chrome.contextMenus.onClicked.addListener(function(onClickData, tab){
      if (onClickData.menuItemId.indexOf("ctxtGetKeywordData") !== -1) {
        if (onClickData.selectionText) processKeyword(onClickData, tab);
      }
      else if (onClickData.menuItemId.indexOf("ctxtAnalyze") !== -1) {
        var id = btoa(tab.url);
        var job = analysisJobId();
        analysisSet(job, tab.url, undefined, function(){
          chrome.tabs.create({
            url: chrome.runtime.getURL('/html/page.html?page=analyze&id=' + encodeURIComponent(id) + '&job=' + encodeURIComponent(job))
          });
        });
      }
    });
  };


  var processKeyword = function( info, tab ){
    var injectFn = function(item, text){
      Starter.initSettings(function(){
        Popover.show(JSON.stringify(item), text);   // the popover writes it as text
        Starter.initMouseEvents();
      }, 'manual');
    };
    API.getKeywordData({
      keywords: [info.selectionText],
      src: 'select'
    }, function(json){
      var item;
      if (typeof json.data !== 'object') item = {};
      else {
        item = json.data[Object.keys(json.data)[0]];
        if (!item) item = {};
      }
      chrome.scripting.insertCSS({
        target: {tabId: tab.id},
        files: ['/css/popover.css']
      });
      chrome.scripting.insertCSS({
        target: {tabId: tab.id},
        files: ['/css/style.css']
      });
      // Only what the page does not have yet is injected: a second copy of jQuery, Starter or Common replaced the
      // running one, which emptied the keywords collected for "Add All", dropped jQuery plugins and doubled the click
      // handlers (reviewer round 1, R17).
      chrome.scripting.executeScript({
        target: {tabId: tab.id},
        func: function(){
          return {
            jq: typeof jQuery !== 'undefined',
            starter: typeof Starter !== 'undefined',
            common: typeof Common !== 'undefined',
            ui: typeof UIHelper !== 'undefined',
            popover: typeof Popover !== 'undefined'
          };
        }
      }, function(res){
        void chrome.runtime.lastError;
        var has = (res && res[0] && res[0].result) || {};
        var files = [];
        if (!has.jq) files.push('/lib/jquery-3.7.1.min.js');
        if (!has.starter) files.push('/js/cs-starter.js');
        if (!has.common) files.push('/js/cs-common.js');
        if (!has.ui) files.push('/js/cs-ui-helper.js');
        if (!has.popover) files.push('/js/cs-popover.js');
        var run = function(){
          chrome.scripting.executeScript({
            target: {tabId: tab.id},
            func: injectFn,
            args: [item, info.selectionText]
          }, function(){ void chrome.runtime.lastError; });
        };
        if (!files.length) return run();
        chrome.scripting.executeScript({target: {tabId: tab.id}, files: files}, function(){   // in the order listed
          void chrome.runtime.lastError;
          run();
        });
      });
    });
  };


  return {
    init: init
  };

})();

App.init();
