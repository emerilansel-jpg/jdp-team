var Starter = (function(){

  var settings = {};


  /**
   * The manifest limits some bundles with include_globs, and a glob matches any address that contains the pattern
   * ("www.google.evil.tld", "evil.tld/?x=://www.google.com/"): the script checks the real hostname itself, or a
   * look-alike page could spend the visitor's credits (2026-11-10 review, H11). Yahoo: the search host only, never mail,
   * finance or news (H13).
   */
  var HOST_RULES = {
    gsearc: {host: /^www\.google\.(?:com|cat|[a-z]{2}|com?\.[a-z]{2})$/},
    gtrend: {host: /^(?:www|trends)\.google\.(?:com|cat|[a-z]{2}|com?\.[a-z]{2})$/},
    pntrst: {host: /^(?:(?:www|[a-z]{2})\.)?pinterest\.(?:com|[a-z]{2}|com?\.[a-z]{2})$/},
    yahsea: {host: /^(?:[a-z]{2}\.)?search\.yahoo\.com$/, path: /^\/(?:search\b.*)?$/}
  };

  var hostAllowed = function(){
    var source = (typeof Tool !== 'undefined' && Tool && Tool.getSource) ? Tool.getSource() : '';
    var rule = HOST_RULES[source];
    if (!rule) return true;
    if (!rule.host.test(document.location.hostname)) return false;
    return !rule.path || rule.path.test(document.location.pathname);
  };


  var init = function(){
    if (!hostAllowed()) return;
    initSettings();
    initMouseEvents();
    if (typeof UIHelper !== 'undefined') UIHelper.checkAnniversary();
  };


  var initSettings = function( cbContinue, manual ){
    chrome.storage.local.get(['settings'], async function( data ){
      if (data.settings) {
        settings = data.settings;
        delete settings.apiKey;   // no content script needs the old key (this copy is handed to widgets and pages)
        if (settings.enabled === false && !manual) return;
        if (settings.country) {
          Common.setCountry( settings.country.toUpperCase() );
        }
      }
      // var active = await isOnline();
      var active = true;
      if (active) {
        var config = await getConfig();
        if (!config) return;
        var plan = await getPlan();
        if (!cbContinue) {
          checkURL( settings.sourceList, plan, config );
        }
        else cbContinue();
      }
    });
  };


  var isOnline = function(){
    return new Promise(function(resolve){
      chrome.runtime.sendMessage({
        cmd: 'api.isOnline'
      }, function(response){
        if (response.error) {
          resolve(false);
          return;
        }
        resolve(response.data);
      });
    });
  };


  var getConfig = function(){
    return new Promise(function(resolve, reject){
      chrome.runtime.sendMessage({cmd: 'api.getConfig'}, function(json){
        if (json.error) {
          resolve(null);
          return;
        }
        Common.setConfig(json.data);
        resolve(json.data);
      });
    });
  };


  var getPlan = function(){
    return new Promise(function(resolve, reject){
      chrome.runtime.sendMessage({cmd: 'api.getPlan'}, function(json){
        if (!json) { Common.setPlan({}, false); Common.setFeatures({}); resolve(null); return; }
        Common.setFeatures(json.features || {});   // 12.0.0: the gates read the flags, in every state
        Common.setDevice(json.device_id || 0, json.config_rev || 1, json.status || 'free');   // 12.0.0: the widget's key-less URL
        if (json.error || json.ext_error) {
          if (json.data === 'Invalid API Key') {
            Common.setPlan({}, false);   // signed out
          }
          else if (json.data === 'subscription not found') {
            Common.setPlan({}, true);    // signed in, no plan
            Common.setCredits(json.credits);   // a number, or none (phase 1b): the server decides
          }
          resolve(null);
          return;
        }
        Common.setPlan(json.data, true);
        Common.setCredits(json.data.credits);
        resolve(json.data);
      });
    });
  };


  var getCredits = function(){
    return new Promise(function(resolve){
      chrome.runtime.sendMessage({
        cmd: 'api.getCredits'
      }, function(json){
        if (json.error) resolve(false);
        else {
          Common.setCredits(json.data);
          var hasCredits = json.data > 0;
          resolve(hasCredits);
        }
      });
    });
  };


  var getSettings = function(){
    return settings;
  };


  var initMouseEvents = function(){
    // once per page: the context-menu lookup calls this again on a page that already has the handlers, and every
    // extra set sent one more "new_tab" per click (reviewer round 1, R17)
    if (!document.body || document.body.hasAttribute('data-xt-mouse')) return;
    document.body.setAttribute('data-xt-mouse', '1');
    $('body').on('mousedown', '.xt-keg', function(e){
      e.preventDefault();
      e.stopImmediatePropagation();
      var url = this.href;
      if (!url) url = 'https://app.keywordkeg.com/?api=google&autostart=1&query=' + encodeURIComponent(this.dataset.keyword);
      chrome.runtime.sendMessage({
        cmd: 'new_tab',
        data: url
      });
    });
    $('body').on('contextmenu', '.xt-star, .xt-keg', function(e){
      e.preventDefault();
      return false;
    });
    $('body').on('click', '.xt-star, .xt-keg', function(e){
      e.preventDefault();
      e.stopImmediatePropagation();
    });
    $('body').on('click', '.xt-ltkbtn-str', function(e){
      e.preventDefault();
      chrome.runtime.sendMessage({
        cmd: 'new_tab',
        data: this.href
      });
    });
    $('body').on('mouseup', '.xt-star, .xt-keg', function(e){
      e.preventDefault();
      e.stopImmediatePropagation();
    });
    $('body').on('mousedown', '.xt-star', function(e){
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!this.dataset.keyword) return;
      var self = this;
      var state = this.dataset.state;
      this.classList.add('xt-rotate');
      var cmd = (state === 'on')? 'api.deleteKeywords' : 'api.addKeywords';
      var newState = (state === 'on')? 'off' : 'on';
      chrome.runtime.sendMessage({
        cmd: cmd,
        data: [self.dataset.keyword]
      }, function(json){
        self.classList.remove('xt-rotate');
        if (!json.error) self.dataset.state = newState;
      });
    });
  };


  var checkURL = function( sources, plan, config ){
    if (!sources) return;
    if (!plan) plan = {};
    var source = Tool.getSource();
    // 12.0.0: the host's name on <html> keys the per-site style tokens (style.css "THE OTHER SITES"); every host but
    // Google and YouTube (their own blocks) gets the shared skin
    try {
      document.documentElement.setAttribute('data-xt-host', source);
      if (source !== 'gsearc' && source !== 'youtub' && source !== 'keywordseverywhere') document.documentElement.setAttribute('data-xt-skin', 'sites');
    } catch (e) {}
    var sourceSec;
    if (typeof ToolSec !== 'undefined') {
      sourceSec = ToolSec.getSource();
    }
    if (source === 'keywordseverywhere') {
      Tool.init();
      return;
    }
    var hasCredits = Common.hasVolumes();
    // if (hasCredits) {
      if (sourceSec) ToolSec.init();
    // }
    if (sources[source]) {
      if (source === 'gsearc' && !isGSearchURL()) return;
      if (source === 'analyt' && window.self === window.parent.self) {
        // return;
      }
      if (hasCredits) {
        Tool.init();
        addSettingsButton();
      }
      else {
        var freeSources = 'bingco youtub gtrend instgr ebayco etsyco amazon gplsto pntrst openai gemini claude deepsk xtwttr gwmtoo reddit ycmbnt';
        // config.areSubsEnabled = true;
        if (config.areSubsEnabled) freeSources = 'instgr openai gemini claude deepsk pntrst youtub bingco duckgo yahsea xtwttr gwmtoo reddit ycmbnt amazon ebayco etsyco';   // yahsea: Yahoo runs the Bing set since 12.0.0, as DuckDuckGo does
        if ((source === 'gsearc' && isGSearchURL()) || freeSources.indexOf(source) !== -1) {
          Tool.init();
          if (source === 'openai' || source === 'gemini' || source === 'claude' || source === 'deepsk') addSettingsButton();
        }
      }
    }
  };


  var addSettingsButton = function(){
    if ($('.xt-icon[data-type=settings]')[0]) return;
    // UIHelper.showIcon('settings');
    var source = Tool.getSource();
    if (source === 'gsearc') {
      if (document.location.href.indexOf('tbm=') !== -1) return;
    }
    if (source === 'pntrst') {
      if (document.location.host.indexOf('trends') !== -1) return;
    }
    if (settings.showAddAllButton) {
      if ('amazon ebayco youtub instgr openai gemini claude deepsk xtwttr reddit ycmbnt'.indexOf(source) === -1) {
        UIHelper.showIcon('addKeywords');
      }
    }
    if (settings.showExportButton) {
      if ('amazon ebayco youtub instgr openai gemini claude deepsk xtwttr reddit ycmbnt'.indexOf(source) === -1) {
        UIHelper.showIcon('exportCSV');
      }
    }
    if (settings.showChatGPTactions) {
      if (source === 'openai' || source === 'gemini' || source === 'claude' || source === 'deepsk') {
        UIHelper.showIcon('custom');
      }
    }
  };


  var isGSearchURL = function(){
    var url = document.location.href;
    if (url.indexOf('sorry/index') !== -1) return false;
    if (url.match(/google\.[\w.]+\/?$/)) return true;
    if (url.match(/google\.[\w.]+\/[\w=?&]+$/)) return true;
    if (url.match(/google\.[\w.]+\/(\?|search|#q=|webhp|\?ion|#[\w&=-]+&q=)/)) return true;
    else if (url.match(/google\.[\w.]+\/?$/)) return true;
    else return false;
    return true;
  };


  return {
    init: init,
    initSettings: initSettings,
    getSettings: getSettings,
    isGSearchURL: isGSearchURL,
    initMouseEvents: initMouseEvents,
    addSettingsButton: addSettingsButton
  };

})();
