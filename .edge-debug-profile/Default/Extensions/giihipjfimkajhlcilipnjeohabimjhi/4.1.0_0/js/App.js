var App = (function () {

  var defaultSettings = {
    enabled: true,
    cookieConsent: false,
    highlightLinksIETarget: 'external',
    highlightLinksFNFTarget: 'all',
    brokenLinksIETarget: 'external',
    brokenLinksFNFTarget: 'all',
    headingsSorted: "bytype",
    cacheForOneMonth: true,
    dontCheckNoFollow: false,
    brokenLinksCheckingInterval: 750,
    linksBlacklist: '',
    location1Country: 'us',
    location2Country: 'us',
    location1Lng: 'en',
    location2Lng: 'en',
    locationHighlightList: '',
    googleShowPrerender: true,
    googleShowExportWidget: true,
    googleSERPUtil: true,
    googleSERPUtilDefaultAction: 'download',
    googleSERPUtilDefaultTarget: 'organic',
    googleSERPUtilShowTable: true,
    googleSerpAutoSnapshot: false,
    syncSettings: false,
    titleLengthLimit: 0,
    descriptionLengthLimit: 0
  };
  var settings = {};

  var i18n = chrome.i18n.getMessage.bind(chrome);

  // One source for Manifest V3 (Chrome, Edge: service worker, action, scripting) and Manifest V2 (the Firefox build:
  // background scripts, browserAction, tabs.executeScript). 4.0.0, 2026-11-01.
  var action = chrome.action || chrome.browserAction;
  var execFile = function (tabId, file, cb) {
    if (chrome.scripting) chrome.scripting.executeScript({ target: { tabId: tabId }, files: [file] }, cb);
    else chrome.tabs.executeScript(tabId, { file: file }, cb);
  };
  var insertCSSFile = function (tabId, file) {
    if (chrome.scripting) chrome.scripting.insertCSS({ target: { tabId: tabId }, files: [file] });
    else chrome.tabs.insertCSS(tabId, { file: file });
  };
  // func + args for Manifest V3, the same function as a code string for Manifest V2
  var execFunc = function (tabId, func, args, code) {
    if (chrome.scripting) chrome.scripting.executeScript({ target: { tabId: tabId }, func: func, args: args });
    else chrome.tabs.executeScript(tabId, { code: code }, function () { void chrome.runtime.lastError; });
  };

  // Manifest V3: the worker is started by an event and suspended after ~30 s of idling. Everything below registers its
  // listeners synchronously at start-up (otherwise a suspended worker is not woken for the event), and every handler
  // waits for `ready` (the settings read from storage) before it answers, so the message that started the worker is
  // answered with the real settings, not with the empty object. State that must outlive the worker is in
  // chrome.storage.session (Redirect, Robots, the PAA tree data). 4.0.0, 2026-11-03.
  var readyResolve;
  var ready = new Promise(function (resolve) { readyResolve = resolve; });
  var waitReady = function () { return ready; };
  var isEnabled = function () { return settings.enabled !== false; };
  var session = chrome.storage.session || null;   // Chrome 102+, Firefox 115+; the Firefox background page is persistent anyway
  var memorySession = {};
  var sessionGet = function (key, cb) {
    if (!session) { cb(memorySession[key]); return; }
    session.get([key], function (data) { cb(chrome.runtime.lastError ? undefined : (data || {})[key]); });
  };
  var sessionSet = function (key, value) {
    if (!session) { memorySession[key] = value; return; }
    var obj = {}; obj[key] = value;
    session.set(obj, function () { void chrome.runtime.lastError; });
  };

  var init = function () {
    onInstall();
    initMessaging();
    initBrowserAction();
    initTabRemoved();
    IDB.init();
    Redirect.init({ onTabReady: processTabRedirects, ready: waitReady, isEnabled: isEnabled });
    Robots.init({ ready: waitReady, isEnabled: isEnabled });
    initSettings(function () {
      setIcon(settings.enabled);
      // the first start has no vars (selectors, thresholds) yet: the handlers wait for them (the remote copy, or
      // the bundled one when the network fails, within FETCH_TIMEOUT); later starts answer at once and refresh behind
      if (settings.vars) {
        readyResolve();
        refreshVars();
      }
      else {
        refreshVars().then(readyResolve, readyResolve);
      }
      IDB.sweep();
    });
  };


  var initBrowserAction = function () {
    action.onClicked.addListener(function (tab) {
      var url = tab.url;
      if (url.match(/^http/)) {
        injectWidget(tab);
      }
      else if (url === 'chrome://newtab/') {
        chrome.tabs.update(tab.id, {
          url: '/html/welcome.html'
        });
      }
      else {
        chrome.tabs.create({
          url: '/html/welcome.html'
        });
      }
    });
    // Keyboard shortcut from the manifest "commands" key (no permission needed).
    if (chrome.commands && chrome.commands.onCommand) {
      chrome.commands.onCommand.addListener(function (command) {
        if (command !== 'toggle-sidebar') return;
        chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
          var tab = tabs && tabs[0];
          if (tab && tab.url && tab.url.match(/^http/)) injectWidget(tab);
        });
      });
    }
  };


  // A closed tab takes its per-tab storage keys (HTML vs DOM, Analyze Structured Data hand-off) and its simulator
  // header rule with it.
  var initTabRemoved = function () {
    chrome.tabs.onRemoved.addListener(function (tabId) {
      chrome.storage.local.remove(['SEOM_' + tabId, 'SEOM_DOC_TYPE_' + tabId, 'SEOM_UA_' + tabId, 'tabURL_' + tabId], function () { void chrome.runtime.lastError; });
      if (chrome.declarativeNetRequest && chrome.declarativeNetRequest.updateSessionRules) {
        try {
          chrome.declarativeNetRequest.updateSessionRules({ removeRuleIds: [tabId] }, function () { void chrome.runtime.lastError; });
        } catch (e) { }
      }
    });
  };


  var initSettings = function (cbContinue) {
    chrome.storage.local.get('settings', function (data) {
      if (data.settings) settings = data.settings;
      for (var key in defaultSettings) {
        if (typeof settings[key] === 'undefined') {
          settings[key] = defaultSettings[key];
        }
      }
      adoptSyncedSettings(!data.settings, function () {
        if (cbContinue) cbContinue();
      });
    });
  };


  // Settings without the large remote "vars" block, small enough for storage.sync.
  var settingsForSync = function () {
    var copy = {};
    for (var key in settings) {
      if (key !== 'vars' && key !== 'varsFetchedAt') copy[key] = settings[key];
    }
    return copy;
  };


  // On a fresh install, or whenever sync is on, take the synced settings.
  var syncWasOn = null;   // the sync copy is removed only when sync is switched off, not on every save
  var adoptSyncedSettings = function (freshInstall, cbContinue) {
    if (!chrome.storage.sync) { cbContinue(); return; }
    chrome.storage.sync.get(['settings'], function (data) {
      if (chrome.runtime.lastError || !data) { cbContinue(); return; }
      var synced = data.settings;
      if (synced && synced.syncSettings && (freshInstall || settings.syncSettings)) {
        for (var key in synced) {
          if (key !== 'vars' && key !== 'varsFetchedAt') settings[key] = synced[key];
        }
        chrome.storage.local.set({ settings: settings });
      }
      syncWasOn = !!settings.syncSettings;
      cbContinue();
    });
  };


  var saveSettings = function () {
    chrome.storage.local.set({ settings: settings });
    if (!chrome.storage.sync) return;
    if (settings.syncSettings) {
      chrome.storage.sync.set({ settings: settingsForSync() }, function () { if (chrome.runtime.lastError) { } });
    }
    else if (syncWasOn) {
      chrome.storage.sync.remove(['settings'], function () { if (chrome.runtime.lastError) { } });
    }
    syncWasOn = !!settings.syncSettings;
  };


  // User overrides for the advisory title and description lengths from vars.php.
  var withThresholdOverrides = function (source) {
    var title = parseInt(source.titleLengthLimit, 10);
    var description = parseInt(source.descriptionLengthLimit, 10);
    if (!(title > 0) && !(description > 0)) return source;
    if (!source.vars || !source.vars.metrics) return source;
    var copy = Object.assign({}, source);
    copy.vars = Object.assign({}, source.vars);
    copy.vars.metrics = Object.assign({}, source.vars.metrics);
    if (title > 0 && copy.vars.metrics.title) copy.vars.metrics.title = Object.assign({}, copy.vars.metrics.title, { recommended: title, text: i18n('CustomLimitText', [String(title)]) });
    if (description > 0 && copy.vars.metrics['meta-description']) copy.vars.metrics['meta-description'] = Object.assign({}, copy.vars.metrics['meta-description'], { recommended: description, text: i18n('CustomLimitText', [String(description)]) });
    return copy;
  };


  // vars.php (selectors, thresholds) once a day. A worker never lives long enough for a 24 h timer: the age of the
  // stored copy is checked at every start instead.
  var VARS_MAX_AGE = 24 * 3600 * 1000;
  var refreshVars = function () {
    var age = Date.now() - (settings.varsFetchedAt || 0);
    if (settings.vars && age >= 0 && age < VARS_MAX_AGE) return Promise.resolve(settings.vars);
    return getVars().catch(function () { });
  };


  var getVars = function () {
    return new Promise(function (resolve, reject) {
      var url = 'https://keywordseverywhere.com/seominion/service/vars.php?locale=' + chrome.i18n.getMessage('@@ui_locale');
      if (DEV_MODE) {
        url = chrome.runtime.getURL('html/mock/vars.json');
      }
      getJSON(url, { cache: 'no-cache' }, function (json) {
        if (!json || typeof json !== 'object' || json.error) {
          if (settings.vars) { resolve(settings.vars); return; }
          // first start without a network: the built-in copy until the next worker start
          getJSON(chrome.runtime.getURL('html/mock/vars.json'), {}, function (response) {
            if (response && typeof response === 'object' && !response.error) {
              settings.vars = response;
              resolve(response);
            }
            else reject(new Error('vars unavailable'));
          });
          return;
        }
        settings.vars = json;
        settings.varsFetchedAt = Date.now();
        saveSettings();
        resolve(json);
      });
    });
  };


  var getJSON = function (url, options, cbProcessResponse) {
    options = Object.assign({}, options || {});
    if (typeof AbortController !== 'undefined' && !options.signal) {
      var controller = new AbortController();
      setTimeout(function () { controller.abort(); }, FETCH_TIMEOUT);
      options.signal = controller.signal;
    }
    fetch(url, options).then(function (response) {
      if (!response.ok) throw response;
      return response.json();
    }).then(function (json) {
      cbProcessResponse(json);
    }).catch(function (response) {
      cbProcessResponse({
        error: true,
        data: response && response.statusText,
        code: response && response.status
      });
    });
  };

  var onInstall = function(){
    chrome.runtime.onInstalled.addListener((details) => {
      if (details.reason === "install") {
        // the setup page branches on the version: 4.0.0 and later need no key and no plan (owner 2026-11-02)
        chrome.tabs.create({ url: "https://keywordseverywhere.com/seominion/pricing?install=1&ver=" + encodeURIComponent(chrome.runtime.getManifest().version) });
      }
    });
  };

  var initMessaging = function () {
    chrome.runtime.onMessage.addListener(function (request, sender, sendResponse) {
      if (!request || typeof request.cmd !== 'string') return false;
      // commands other listeners of this worker own: inject(), BulkRedirect.js, RankStore.js (one responder per command)
      if (request.cmd.indexOf('injector_') === 0 || request.cmd.indexOf('bulk.') === 0 || request.cmd.indexOf('rank.') === 0) return false;
      // the worker may have been started by this very message: answer once the settings are loaded
      ready.then(function () {
        var owned = false;
        try {
          owned = handleMessage(request, sender, sendResponse) === true;
        } catch (e) {
          console.log(e);
        }
        if (!owned) sendResponse();
      });
      return true;
    });
  };


  // SM400-023 (round 8): the batch PAA run's ONE coordinator. A tab never writes the stored run; it sends an
  // OPERATION (start, progress, takeover, stop) and the worker applies it to the LATEST stored state and writes the
  // result, one operation after another in a serialized queue, so a read and its write can never interleave with
  // another tab's. The pure step is applyBatchOp (logic-tested): it rejects an operation on another run, on an
  // inactive run, a progress step of a tab that is not the owner or for a step that was already applied, and it
  // never replaces the state with a snapshot (a takeover changes the owner only, a stop the flag only).
  // SM400-028 (round 10): a progress step carries its own id (stepId) and the state remembers the id of the last
  // step applied; the same step sent again (its answer was lost after the write, the tab retries) is answered ok
  // with the current state and changes nothing, so a retry can never append the rows twice or under the next index.
  var BATCH_KEY = 'batchPAA';
  var applyBatchOp = function (state, op, tabId) {
    var reject = function (reason) { return { ok: false, reason: reason, state: state }; };
    if (!op || typeof op.op !== 'string') return reject('bad');
    if (op.op === 'start') {
      if (!op.batch || !op.batch.runId || !op.batch.keywords || !op.batch.keywords.length) return reject('bad');
      if (typeof tabId !== 'number') return reject('tab');
      return { ok: true, state: Object.assign({}, op.batch, { owner: tabId, active: true, index: 0, results: [] }) };
    }
    if (!state || !op.runId || state.runId !== op.runId) return reject('run');
    if (op.op === 'stop') {
      if (!state.active) return { ok: true, state: state };
      return { ok: true, state: Object.assign({}, state, { active: false }) };
    }
    // SM400-029: the repeat is acknowledged on a run that is active or COMPLETE (its last step applied); on a run that
    // was ended with keywords left the repeat is rejected like any other step, so a stop is a stop in the answer too
    if (op.op === 'progress' && typeof op.stepId === 'string' && op.stepId && state.lastStepId === op.stepId) {
      if (!state.active && state.index < state.keywords.length) return reject('inactive');
      return state.owner === tabId ? { ok: true, state: state } : reject('owner');
    }
    if (!state.active) return reject('inactive');
    if (op.op === 'takeover') {
      if (typeof tabId !== 'number') return reject('tab');
      if (state.owner === tabId) return { ok: true, state: state };
      return { ok: true, state: Object.assign({}, state, { owner: tabId }) };
    }
    if (state.owner !== tabId) return reject('owner');
    if (op.op === 'progress') {
      if (op.index !== state.index) return reject('step');
      var results = (state.results || []).concat(Array.isArray(op.rows) ? op.rows : []);
      var index = state.index + 1;
      var stepId = (typeof op.stepId === 'string' && op.stepId) ? op.stepId : null;
      return { ok: true, state: Object.assign({}, state, { results: results, index: index, active: index < state.keywords.length, lastStepId: stepId }) };
    }
    return reject('bad');
  };
  // SM400-028: a failed storage read or write answers { ok: false, reason: 'storage', error } and the stored run is
  // untouched: a failed read is not "no run" (no state is reported), a failed write never acknowledges the state it
  // could not commit (the answer carries the committed state, if the read gave one). The queue goes on after a
  // failure: the next operation reads storage again.
  var batchQueue = Promise.resolve();
  var storageError = function (err) { return String((err && err.message) || err || 'storage'); };
  var batchOp = function (op, tabId) {
    var step = function () {
      return new Promise(function (resolve) {
        try {
          chrome.storage.local.get([BATCH_KEY, 'rankRun'], function (data) {
            var readError = chrome.runtime.lastError;
            if (readError) { resolve({ ok: false, reason: 'storage', error: storageError(readError) }); return; }
            var state = (data && data[BATCH_KEY]) || null;
            // SM410-009: no batch starts while "Check all keywords" runs (the page asks first, this is the decision)
            if (op && op.op === 'start' && data && data.rankRun && data.rankRun.active) { resolve({ ok: false, reason: 'rank', batch: state }); return; }
            var res = applyBatchOp(state, op, tabId);
            if (!res.ok || res.state === state) { resolve({ ok: res.ok, reason: res.reason || '', batch: state }); return; }
            var obj = {};
            obj[BATCH_KEY] = res.state;
            try {
              chrome.storage.local.set(obj, function () {
                var writeError = chrome.runtime.lastError;
                if (writeError) { resolve({ ok: false, reason: 'storage', error: storageError(writeError), batch: state }); return; }
                resolve({ ok: true, batch: res.state });
              });
            } catch (e) { resolve({ ok: false, reason: 'storage', error: storageError(e), batch: state }); }
          });
        } catch (e) { resolve({ ok: false, reason: 'storage', error: storageError(e) }); }
      });
    };
    // a start goes through the Rank Tracker's run queue as well, so its admission and the admission of a
    // "Check all keywords" run are one sequence (SM410-009)
    var gated = (op && op.op === 'start' && typeof RankTracker !== 'undefined' && RankTracker && typeof RankTracker.exclusive === 'function')
      ? function () { return RankTracker.exclusive(step); } : step;
    var run = batchQueue.then(gated, gated);
    batchQueue = run.then(function () { }, function () { });
    return run;
  };


  // returns true when the command answers by itself (later)
  var handleMessage = function (request, sender, sendResponse) {
    var cmd = request.cmd;
    var data = request.data;
    var tab = sender.tab || {};
    var tabId = tab.id;
    if (cmd === 'settings.get') {
      sendResponse(withThresholdOverrides(settings));
    }
    else if (cmd === 'tab.getId') {
      // the content script's own tab id (SM400-023: the batch PAA run is owned by one tab)
      sendResponse({ id: tabId || null });
    }
    else if (cmd === 'batch.op') {
      // the owner of a batch PAA run is the SENDER's tab, never a value the tab claims
      batchOp(data, typeof tabId === 'number' ? tabId : null).then(sendResponse, function (e) { sendResponse({ ok: false, reason: 'storage', error: storageError(e) }); });
      return true;
    }
    else if (cmd === 'settings.set') {
      if (!data || typeof data.key !== 'string' || data.key === 'vars') return false;
      settings[data.key] = data.value;
      saveSettings();
      processNewSetting(data.key, data.value, tabId);
    }
    else if (cmd === 'redirect.getInfo') {
      Redirect.getRedirectsByTabId(tabId).then(sendResponse);
      return true;
    }
    else if (cmd === 'robots.getInfo') {
      if (!tab.url) return false;
      Robots.getDataByURL(tab.url, function (info) {
        sendResponse(info);
      });
      return true;
    }
    else if (cmd === 'badge.set') {
      if (tabId) setBadge(tabId, data.type, true);
    }
    else if (cmd === 'badge.clearType') {
      if (tabId) clearBadgeType(tabId, data.type);
    }
    else if (cmd === 'check_link') {
      checkLink(data.url, data.fromCache, function (response) {
        sendResponse(response);
      });
      return true;
    }
    else if (cmd === 'fetchHTML') {
      fetchHTML(data.url, function (res) {
        sendResponse(res);
      });
      return true;
    }
    else if (cmd === 'inject.rdf') {
      // the RDFa and N3 parsers (400 KB) only when Analyze Structured Data asks for the page's data
      if (!tabId) return false;
      injectFiles(tabId, ['/lib/RDFa.js', '/lib/n3-browser.js'], function () { sendResponse({ done: true }); });
      return true;
    }
    else if (cmd === 'new_tab') {
      chrome.tabs.create({
        url: data
      });
    }
    else if (cmd === 'open_paa_tree') {
      sessionSet('paaData', data.questions);
      chrome.tabs.create({
        url: chrome.runtime.getURL('components/seominion-tree/horizontal.html')
      });
    }
    else if (cmd === 'get_paa_data') {
      sessionGet('paaData', function (questions) { sendResponse(questions || ''); });
      return true;
    }
    else if (cmd === 'new_window') {
      chrome.windows.create({
        url: data.url,
        width: 400,
        height: 600
      });
    }
    else if (cmd === 'tab.getCurrent') {
      sendResponse(sender.tab);
    }
    else if (cmd === 'open_html_diff') {
      openToolPage(sender.tab, data, 'html/htmlvsdom.html');
    }
    else if (cmd === 'open_structured_data') {
      openToolPage(sender.tab, data, 'html/analyze-structured-data.html');
    }
    return false;
  };


  var processNewSetting = function (key, value, tabId) {
    if (key === 'cacheForOneMonth' && value === false) {
      IDB.clearAll();
    }
    if (key === 'enabled') {
      setIcon(value);
      setBadge(tabId, '', '');
      Redirect.toggle(value);
      Robots.toggle(value);
    }
  };


  var injectWidget = function (tab) {
    inject(
      tab.id,
      'Sidebar',
      function () {
        // in order, each file after the previous one has run (the RDFa and N3 parsers come later, on demand)
        injectFiles(tab.id, ["/lib/jquery.min.js", "/js/Prefix.js", "/js/prefix-init.js", "/js/TaskManager.js", "/js/Helpers.js",
          "/js/RobotsDirectives.js", "/js/Widget.js", "/js/Page.js", "/js/SERP.js", "/js/SidebarController.js"], function () {
          insertCSSFile(tab.id, "/css/cs-main.css");
          execFile(tab.id, "/js/cs-sidebar.js");
        });
      },
      function () {
        chrome.tabs.sendMessage(tab.id, { cmd: 'run' });
      });
  };


  var injectFiles = function (tabId, files, cbDone) {
    var next = function (i) {
      if (i >= files.length) { if (cbDone) cbDone(); return; }
      execFile(tabId, files[i], function () {
        void chrome.runtime.lastError;
        next(i + 1);
      });
    };
    next(0);
  };


  var inject = function (tabId, injectorVar, fnInject, fnRun) {
    var injectorCmd = 'injector_' + injectorVar;
    var listener = function (request, sender, sendResponse) {
      if (request.cmd === injectorCmd) {
        if (request.data) fnRun();
        else {
          fnInject();
          var f = function (injectorVar) {
            window[injectorVar] = true;
          };
          execFunc(tabId, f, [injectorVar], "window[" + JSON.stringify(injectorVar) + "] = true;");
        }
        chrome.runtime.onMessage.removeListener(listener);
      }
    };
    chrome.runtime.onMessage.addListener(listener);
    var fn = function (injectorCmd, injectorVar) {
      chrome.runtime.sendMessage({
        cmd: injectorCmd,
        data: typeof window[injectorVar] !== "undefined"
      });
    };
    execFunc(tabId, fn, [injectorCmd, injectorVar],
      "chrome.runtime.sendMessage({cmd: " + JSON.stringify(injectorCmd) + ", data: typeof window[" + JSON.stringify(injectorVar) + "] !== 'undefined'});");
  };


  var setIcon = function (state) {
    var icon = '/img/logo_off.png';
    if (state) icon = '/img/logo_on.png';
    action.setIcon({
      path: icon
    });
  };


  var setBadge = function (tabId, type, hasErrors) {
    if (!settings.enabled) {
      action.setBadgeText({
        tabId: tabId,
        text: ''
      });
      action.setTitle({
        tabId: tabId,
        title: ''
      });
      return;
    }
    action.getBadgeText({ tabId: tabId }, function (badgeText) {
      if (hasErrors && badgeText === 'redir') return;
      if (!type && badgeText === '404') return;
      var color = hasErrors ? '#78200b' : '#0b20ff';
      var text = '';
      var title = '';
      if (type === 'redirect') {
        text = 'redir';
        title = i18n('badgeHasRedirects');
      }
      else if (type === 'title') {
        text = 'title';
        title = i18n('badgeMissingTitle');
      }
      else if (type === 'description') {
        text = 'desc';
        title = i18n('badgeMissingDescription');
      }
      else if (type === '404') {
        text = '404';
        title = '404';
      }
      action.setBadgeText({
        tabId: tabId,
        text: text
      });
      var fullTitle = chrome.runtime.getManifest().name;
      if (title) fullTitle += ': ' + title;
      action.setTitle({
        tabId: tabId,
        title: fullTitle
      });
      action.setBadgeBackgroundColor({
        tabId: tabId,
        color: color
      });
    });
  };


  var clearBadgeType = function (tabId, type) {
    action.getBadgeText({ tabId: tabId }, function (badgeText) {
      if (badgeText === type) {
        action.setBadgeText({
          tabId: tabId,
          text: ''
        });
        action.setTitle({
          tabId: tabId,
          title: ''
        });
      }
    });
  };


  var processTabRedirects = function (tabId, data) {
    try {
      var count = data.path.length - 1;
      var vars = settings.vars.metrics.redirects;
      if (vars && vars.recommended && count > vars.recommended) {
        setBadge(tabId, 'redirect', 'error');
      }
      else if (count >= 1) {
        setBadge(tabId, 'redirect');
      }
      else if (count === 0 && data.path[0] && data.path[0].statusCode === 404) {
        setBadge(tabId, '404', 'error');
      }
    } catch (e) { }
  };



  var checkLink = function (url, fromCache, cbProcessResponse) {
    if (!settings.cacheForOneMonth) {
      // nothing is cached: the probe is a miss and the page queues the request through its interval
      if (fromCache) cbProcessResponse(false);
      else fetchURL(url, cbProcessResponse);
      return;
    }
    else {
      IDB.get(url, function (cached) {
        if (cached) {
          // console.log('from cache', url, cached);
          cbProcessResponse(cached);
          return;
        }
        else if (Cache.get(url)) {
          cbProcessResponse(Cache.get(url));
          return;
        }
        else if (fromCache) {
          cbProcessResponse(false);
          return;
        }
        fetchURL(url, cbProcessResponse);
      });
    }
  };


  var fetchURL = function (url, cbProcessResponse) {
    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = setTimeout(function () { if (controller) controller.abort(); }, FETCH_TIMEOUT);
    fetch(url,
      {
        credentials: 'omit',
        signal: controller ? controller.signal : undefined
      })
      .then(function (response) {
        clearTimeout(timer);
        var res = {
          error: false,
          redirected: response.redirected,
        };
        if (response.ok) {
          cbProcessResponse(res);
          if (settings.cacheForOneMonth) IDB.add(url, res);
        }
        else {
          var response = { error: true, code: response.status };
          Cache.set(url, response);
          cbProcessResponse(response);
        }
      })
      .catch(function (e) {
        clearTimeout(timer);
        console.log(e);
        cbProcessResponse({ error: true, code: 0, timeout: !!(e && e.name === 'AbortError') });
      });
  };


  // A page for the competitor table, the SERP heading tags, the hreflang checker and the SERP preview: 20 s at most,
  // 5 MB at most (the body is read in chunks and the connection closed at the limit; the answer says "truncated"),
  // never more than one answer. FETCH_TIMEOUT also bounds the link checks and the vars.php fetch.
  var FETCH_TIMEOUT = 20000;
  var FETCH_MAX_BYTES = 5 * 1024 * 1024;

  // the body up to maxBytes as text, cancelling the stream beyond it
  var readBody = function (response, maxBytes) {
    if (!response.body || !response.body.getReader) {
      return response.text().then(function (text) {
        return { text: text.length > maxBytes ? text.slice(0, maxBytes) : text, truncated: text.length > maxBytes };
      });
    }
    var reader = response.body.getReader();
    var decoder = new TextDecoder();
    var text = '';
    var bytes = 0;
    var step = function () {
      return reader.read().then(function (r) {
        if (r.done) return { text: text + decoder.decode(), truncated: false };
        bytes += r.value.byteLength;
        text += decoder.decode(r.value, { stream: true });
        if (bytes >= maxBytes) {
          reader.cancel().catch(function () { });
          return { text: text.length > maxBytes ? text.slice(0, maxBytes) : text, truncated: true };
        }
        return step();
      });
    };
    return step();
  };
  var fetchHTML = function (url, cbProcessResponse) {
    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = setTimeout(function () { if (controller) controller.abort(); }, FETCH_TIMEOUT);
    var done = false;
    var answer = function (res) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      cbProcessResponse(res);
    };
    if (!/^https?:\/\//i.test(String(url || ''))) { answer({ error: true, code: 0 }); return; }
    fetch(url, { method: 'GET', signal: controller ? controller.signal : undefined })
      .then(function (response) {
        if (response.ok) {
          return readBody(response, FETCH_MAX_BYTES).then(function (body) {
            answer({ error: false, data: body.text, truncated: body.truncated, limitMB: FETCH_MAX_BYTES / (1024 * 1024) });
          });
        }
        else if (response.redirected && response.status === 503) {
          answer({ error: true, code: response.status, redirected: true, url: response.url });
        }
        else {
          answer({ error: true, code: response.status });
        }
      })
      .catch(function (e) {
        answer({ error: true, code: 0, timeout: !!(e && e.name === 'AbortError') });
      });
  };


  // HTML vs DOM and Analyze Structured Data open next to the page they analyse; the page's blob URL and headers wait
  // for them in storage.local under the page's tab id (removed when that tab closes).
  var openToolPage = function (tab, res, page) {
    if (!tab || !tab.id) return;
    var tabID = tab.id;
    var values = {};
    values['SEOM_' + tabID] = res.payload;
    values['SEOM_DOC_TYPE_' + tabID] = res.doctype;
    values['SEOM_UA_' + tabID] = res.userAgent;
    values['tabURL_' + tabID] = tab.url;
    chrome.storage.local.set(values, function () {
      void chrome.runtime.lastError;
      var url = chrome.runtime.getURL(page + '?tabID=' + tabID);
      if (page.indexOf('analyze-structured-data') !== -1) url += '&tabURL=' + encodeURIComponent(tab.url || '');
      chrome.tabs.create({ url: url, index: tab.index + 1 });
    });
  };

  // 4.0.0 (2026-11-01): SEO Minion is free; the Keywords Everywhere key check, the plan gate and the free trial are gone.

  return {
    init: init,
    batchOp: batchOp,          // the harness submits overlapping operations through the real queue
    applyBatchOp: applyBatchOp
  };

})();
