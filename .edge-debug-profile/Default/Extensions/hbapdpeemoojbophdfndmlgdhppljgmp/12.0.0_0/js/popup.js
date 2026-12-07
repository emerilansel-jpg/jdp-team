(function(){

  var settings = {};
  var authState = null;


  var init = function(){
    chrome.storage.local.get(['settings'], function( data ){
      if (data.settings) {
        initUI(data.settings);
      }
    });
  };


  var initUI = function(appSettings){
    settings = appSettings;
    chrome.runtime.sendMessage({cmd: 'api.getConfig'}, function(json){
      if (!json || json.error) return;
      if (json.data && !json.data.showUrlMetrics) return;
      $('.feature-organic-domain, .feature-organic-url').removeClass('hidden');
    });

    populateCountries(settings);
    chrome.tabs.query({currentWindow: true, active: true}, function(tabs){   // the "This page" heading names the site in the tab
      var url = tabs && tabs[0] && tabs[0].url || '';
      if (/^https?:/.test(url)) { try { $('#page-domain').text(new URL(url).hostname.replace(/^www\./, '')); } catch (e) {} }
    });
    $('#toggle-extension')[0].dataset.state = settings.enabled ? 'on' : 'off';
    document.body.dataset.state = settings.enabled ? 'on' : 'off';
    setToggleLabel();

    $('.toggle-button').click(function(){
      this.dataset.state = this.dataset.state === 'on' ? 'off' : 'on';
    });

    $('#toggle-extension').click(function(){
      chrome.runtime.sendMessage({
        cmd: 'app.setState',
        data: {
          state: this.dataset.state === 'on'
        }
      });
      document.body.dataset.state = this.dataset.state;
      setToggleLabel();
    });

    $('select#country').change(function(e){
      var country = $.trim(this.value);
      settings.country = country;
      // one field of the STORED settings changes: writing this popup's copy back would undo what the background
      // changed since the popup opened (2026-11-10 review, M2)
      chrome.storage.local.get(['settings'], function(data){
        var stored = data.settings || settings;
        stored.country = country;
        chrome.storage.local.set({settings: stored}, function(){
          chrome.runtime.sendMessage({cmd: 'settings.update'});
        });
      });
    });

    $('[data-page]').click(function(e){
      e.preventDefault();
      if (document.body.dataset.state === 'off') {
        showDisabledWarning();
        return;
      }
      var page = this.dataset.page;
      chrome.tabs.create({
        url: '/html/page.html?page=' + page
      });
    });

    $('.analyze').click(function(e){
      e.preventDefault();
      if (document.body.dataset.state === 'off') {
        showDisabledWarning();
        return;
      }
      chrome.tabs.query({currentWindow: true, active: true}, function(tabs){
        var url = tabs[0].url;
        if (!url.match(/^http/)) {
          alert('Please open a website to analyze before using this feature.');
          return;
        }
        openAnalysis(url);
      });
    });

    $('.analyze-dom').click(function(e){
      e.preventDefault();
      if (document.body.dataset.state === 'off') {
        showDisabledWarning();
        return;
      }
      chrome.tabs.query({currentWindow: true, active: true}, function(tabs){
        var tab = tabs[0];
        var url = tabs[0].url;
        if (!/^https?:/.test(url || '')) {
          alert('Please open a website to analyze before using this feature.');
          return;
        }
        // The rendered page is read first and handed to the background together with the address; the analysis tab
        // opens only after the background has it (reviewer round 1, R14: it opened after a fixed 50 ms and could fall
        // back to the raw HTML). Firefox has no chrome.scripting in its manifest version: tabs.executeScript there (R13).
        var captured = function(results, firefox){
          var dom = '';
          if (!chrome.runtime.lastError && results && results[0]) dom = firefox ? results[0] : results[0].result;
          if (typeof dom !== 'string' || !dom) {
            alert('Keywords Everywhere could not read this page. Please reload the page and try again.');
            return;
          }
          openAnalysis(url, dom);
        };
        if (chrome.scripting && chrome.scripting.executeScript) {
          chrome.scripting.executeScript({
            target: {tabId: tab.id},
            func: function(){ return document.documentElement.outerHTML; }
          }, function(results){ captured(results, false); });
        }
        else {
          chrome.tabs.executeScript(tab.id, {code: 'document.documentElement.outerHTML'}, function(results){ captured(results, true); });
        }
      });
    });

    // links to the website's tools: a device-signed link lands signed in on the site session (12.0.0, docs/extension-auth.md 4.2)
    $('.feature-direct-bulk-keywords').click(function(e){
      e.preventDefault();
      if (document.body.dataset.state === 'off') {
        showDisabledWarning();
        return;
      }
      openSite(toolPath('search-volume-checker', {
        country: settings.country || '',
        dataSource: settings.dataSource || 'cli'
      }));
    });

    $('.feature-bulk-traffic-direct').click(function(e){
      e.preventDefault();
      if (document.body.dataset.state === 'off') {
        showDisabledWarning();
        return;
      }
      chrome.tabs.query({currentWindow: true, active: true}, function(tabs){   // the tab's site goes along (the tool's deep link: domain=)
        var pageUrl = tabs && tabs[0] && tabs[0].url || '';
        var domain = /^https?:/.test(pageUrl) ? new URL(pageUrl).hostname : null;
        openSite(domain ? toolPath('website-traffic-checker', {domain: domain}) : '/tools/website-traffic-checker/');
      });
    });

    $('.feature-organic-domain, .feature-organic-url').click(function(e){
      e.preventDefault();
      if (document.body.dataset.state === 'off') {
        showDisabledWarning();
        return;
      }
      var isDomain = $(this).hasClass('feature-organic-domain');
      chrome.tabs.query({currentWindow: true, active: true}, function(tabs){
        var pageUrl = tabs[0].url;
        if (!pageUrl.match(/^http/)) {
          alert('Please open a website to analyze before using this feature.');
          return;
        }
        var params = {country: settings.country || ''};
        if (isDomain) {
          params.domain = new URL(pageUrl).hostname;
        } else {
          params.url = pageUrl;
        }
        openSite(toolPath('organic-ranking-checker', params));
      });
    });

    $('.feature-gap-direct').click(function(e){
      e.preventDefault();
      if (document.body.dataset.state === 'off') {
        showDisabledWarning();
        return;
      }
      openSite(toolPath('keyword-gap-analysis', {
        country: settings.country || ''
      }));
    });

    $('.feature-toppages-direct').click(function(e){
      e.preventDefault();
      if (document.body.dataset.state === 'off') {
        showDisabledWarning();
        return;
      }
      chrome.tabs.query({currentWindow: true, active: true}, function(tabs){
        var pageUrl = tabs[0].url;
        if (!pageUrl.match(/^http/)) {
          alert('Please open a website to analyze before using this feature.');
          return;
        }
        openSite(toolPath('top-pages-finder', {
          domain: new URL(pageUrl).hostname
        }));
      });
    });

    // the two site tools added with the 12.0.0 popup (owner 2026-10-31): the current domain pre-fills them (deep link ?domain=)
    $('.feature-backlinks-direct, .feature-authority-direct').click(function(e){
      e.preventDefault();
      if (document.body.dataset.state === 'off') {
        showDisabledWarning();
        return;
      }
      var tool = $(this).hasClass('feature-backlinks-direct') ? 'backlinks-checker' : 'domain-authority-checker';
      chrome.tabs.query({currentWindow: true, active: true}, function(tabs){
        var pageUrl = tabs[0].url;
        var params = {};
        if (pageUrl && pageUrl.match(/^http/)) params.domain = new URL(pageUrl).hostname;
        openSite(toolPath(tool, params));
      });
    });


    // the account block's links and the Usage / Invoices links: device links to the website (12.0.0). Delegated: the
    // plan link gets its data-to only when the account is rendered (2026-11-10 review, H5: it was a dead link)
    $(document).on('click', '[data-to]', function(e){
      e.preventDefault();
      if (this.dataset.to) openSite(this.dataset.to);
    });

    initAccount();
  };


  /** a site path with query parameters, for a device-signed link */
  /**
   * registers the page with the background (dom: the rendered page for "Analyze Page DOM Content", absent for the plain
   * analysis) and opens the analysis tab once the background has answered
   */
  var openAnalysis = function(url, dom){
    var id = btoa(url);   // the address for the analysis page to show
    // the job: this analysis and no other (reviewer round 2, R2-05: jobs were keyed by the address, so the plain and
    // the DOM analysis of one page, or two captures of it, read each other's source)
    var job = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2);
    var data = {job: job, url: url};
    if (typeof dom === 'string') data.dom = dom;
    chrome.runtime.sendMessage({cmd: 'urlToAnalyze', data: data}, function(){
      void chrome.runtime.lastError;
      chrome.tabs.create({
        url: '/html/page.html?page=analyze&id=' + encodeURIComponent(id) + '&job=' + encodeURIComponent(job)
      });
    });
  };


  var toolPath = function(toolPath, extraParams){
    var path = '/tools/' + toolPath + '/?t=' + Date.now();
    if (extraParams) {
      for (var key in extraParams) {
        if (extraParams[key] === undefined || extraParams[key] === null) continue;
        path += '&' + key + '=' + encodeURIComponent(extraParams[key]);
      }
    }
    return path;
  };


  var openSite = function(path){
    chrome.runtime.sendMessage({cmd: 'auth.openLink', data: {to: path}}, function(){});
  };


  /** "2027-10-10" -> "10 Oct 2027" (the API's dates are ISO) */
  var prettyDate = function(iso){
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso));
    if (!m) return iso;
    var months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    return parseInt(m[3], 10) + ' ' + months[parseInt(m[2], 10) - 1] + ' ' + m[1];
  };


  var setToggleLabel = function(){
    $('#toggle-label').text(document.body.dataset.state === 'on' ? 'Extension on' : 'Extension off');
  };


  var showDisabledWarning = function(){
    $('#disabledWarning').removeClass('hidden');
    setTimeout(function(){
      $('#disabledWarning').addClass('hidden');
    }, 2000);
  };


  // ---- the account block ---------------------------------------------------------------------------------------

  var showState = function(name){
    $('.account-state').addClass('hidden');
    $('.account-state[data-state="' + name + '"]').removeClass('hidden');
  };


  var notice = function(sel, text, kind){
    var $n = $(sel);
    if (!text) {
      $n.addClass('hidden').text('');
      return;
    }
    $n.removeClass('hidden err ok').addClass(kind || '').text(text);
  };


  var initAccount = function(){
    showState('loading');
    chrome.runtime.sendMessage({cmd: 'auth.state'}, function(st){
      authState = st || {signedIn: false};
      if (authState.signedIn) {
        renderSignedIn();
        return;
      }
      // an install with an API key and no device yet: one more try at the silent exchange before asking for an e-mail
      // (the background refuses by itself after a sign-out or a rejected key: Auth.migrate)
      if (settings.apiKey && !authState.keyRejected) {
        chrome.runtime.sendMessage({cmd: 'auth.migrate'}, function(res){
          authState = res && res.data ? res.data : authState;
          if (authState.signedIn) renderSignedIn();
          else renderSignedOut();
        });
        return;
      }
      renderSignedOut();
    });

    // the website does the sign-in (captcha there) and hands the device back through /account/extension (12.4)
    $('#btn-signin').click(function(e){
      e.preventDefault();
      openSite('/account/sign-in?for=extension');
      window.close();
    });

    $('#btn-signout').click(function(e){
      e.preventDefault();
      chrome.runtime.sendMessage({cmd: 'auth.signOut'}, function(res){
        authState = res && res.data ? res.data : {signedIn: false};
        settings.apiKey = '';   // the sign-out removed the old key from the stored settings
        chrome.runtime.sendMessage({cmd: 'settings.update'});
        renderSignedOut();
      });
    });

    // the notices frame reports its height (kepopup.php?mode=notices posts it); nothing to show = no space taken
    window.addEventListener('message', function(ev){
      if (ev.origin !== 'https://keywordseverywhere.com' || !ev.data || ev.data.ke !== 'popup-height') return;
      var h = Math.min(200, parseInt(ev.data.h, 10) || 0);
      $('#iframe-root iframe').css('height', (h < 12 ? 0 : h) + 'px');   // an empty frame takes no space
    });
  };


  var renderSignedOut = function(){
    showState('signed-out');
    var so = authState && authState.signedOut;
    if (so && so.message) {
      notice('#signin-notice', so.message, 'err');
      chrome.runtime.sendMessage({cmd: 'auth.clearNotice'});
    }
    else if (authState && authState.keyRejected && authState.keyRejected.message) {
      notice('#signin-notice', authState.keyRejected.message, 'err');
    }
  };


  /** the Credits row exists only while the answer carries a balance (today's plans); without one the row is not shown (phase 1b) */
  var showCredits = function(usage){
    var has = typeof usage.credits === 'number';
    $('.credits-row').toggle(has);
    $('#acct-credits').text(has ? usage.credits.toLocaleString() : '');
  };


  var renderSignedIn = function(){
    showState('signed-in');
    var me = authState.me || {};
    var account = me.account || {};
    var usage = me.usage || {};
    $('#acct-email').text(account.email || (authState.device && authState.device.email) || '');
    showCredits(usage);
    var plan = account.plan || '';
    $('#acct-plan-img').attr('src', 'https://keywordseverywhere.com/img/plans/' + (plan || 'legacy') + '.png').toggle(account.status === 'active' && !!plan);
    if (account.status === 'active' && plan) {
      $('#acct-plan').text(account.plan_label || plan);
      $('#acct-plan-link').text('View plan details').attr('data-to', '/ctl/subscriptions/plan-info');
      $('#acct-until').text(account.expires_at ? prettyDate(account.expires_at) : '');
      $('#acct-until-stat').toggleClass('hidden', !account.expires_at);   // the third figure exists only with a date
    }
    else {
      $('#acct-plan').text(account.status === 'expired' ? 'Expired' : 'None');
      $('#acct-plan-link').text(account.status === 'expired' ? 'Renew' : 'Purchase a plan').attr('data-to', '/ctl/subscriptions');
      $('#acct-until-stat').addClass('hidden');
    }
    // the numbers come fresh once per popup open (the ten-minute cache stays for the content scripts)
    chrome.runtime.sendMessage({cmd: 'auth.me', data: {force: true}}, function(res){
      if (res && !res.error && res.data) {
        authState.me = res.data;
        showCredits(res.data.usage || {});
      }
      else if (res && res.error && res.code && res.code !== 'network' && res.code !== 'rate_limited') {
        authState = {signedIn: false, signedOut: {message: res.data}};
        renderSignedOut();
      }
    });
    injectFrame();
  };


  /** the server-side notices under the account lines: the update nag and expiring credits (the old popup frame, notices only) */
  var injectFrame = function(){
    if ($('#iframe-root iframe').length) return;
    // the frame follows the popup's theme (the browser setting): kepopup.php?mode=notices&theme=dark|light
    var theme = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    chrome.runtime.sendMessage({cmd: 'auth.frameUrl', data: {path: '/ke/kepopup.php', query: {mode: 'notices', theme: theme, t: Date.now()}}}, function(res){
      var url = res && res.data;
      if (!url) return;
      $('<iframe/>').attr('src', url).attr('title', 'Notices').appendTo($('#iframe-root'));
    });
  };


  var populateCountries = function(settings){
    chrome.runtime.sendMessage({cmd: 'api.getCountries'}, function(json){
      if (!json || !Object.keys(json).length) {
        return;
      }
      for (var key in json) {
        var $option = $('<option/>')
          .attr('value', key)
          .text(json[key]);
        if (settings.country === key) $option.attr('selected', 'true');
        $option.appendTo($('#country'));
      }
    });
  };


  return {
    init: init
  };

})().init();
