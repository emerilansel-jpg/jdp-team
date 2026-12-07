var Tool = (function(){

  var source = 'openai';

  var rootSel = '.header__search';
  var observer;
  var suggestionsTimer;
  var suggestionsList = {};
  var cachedSuggestions = {};
  var darkMode = false;
  var limit3_5 = 24500;
  var fanOutWidget = null;
  var fanOutQueries = [];
  var isMonitoring = false;
  var isCheckingQueries = false; // Prevent concurrent executions
  var fanOutObserver = null;        // the one observer of the chat area
  var fanOutTimer = null;
  var fanOutCheckedKey = '';        // conversation id + number of answers at the last download
  var fanOutBackoffUntil = 0;       // no conversation downloads before this time (set by a refused download)
  var profileButtonSelector = '[data-testid="accounts-profile-button"], [data-testid="accounts-button"], [data-testid="profile-button"], button[aria-label="Open profile menu"]';
  var mainProfileButtonSelector = 'main [data-testid="accounts-profile-button"], main [data-testid="accounts-button"], main [data-testid="profile-button"], main button[aria-label="Open profile menu"]';
  var loginButtonSelector = '[data-testid="login-button"], [data-testid*="login"], .wm-sidebar-loginButton, .wm-app-loginButton, a[href*="/auth/login"], [aria-label="Log in"]';
  var chatHistoryNavSel = 'nav[aria-label="Chat history"]';


  var isProfileButtonTestId = function(testId){
    return testId === 'accounts-profile-button' || testId === 'accounts-button' || testId === 'profile-button';
  };


  var isLoginButton = function(node){
    return node && node.matches && node.matches(loginButtonSelector);
  };


  var isInHeader = function(node){
    return !!(node && node.closest && node.closest('header, [data-app-shell-main-titlebar], #page-header'));
  };


  // the page changes many times a second while an answer streams: the menu-button check then runs once per 400 ms,
  // not once per added node (2026-11-10 review, M61)
  var addWidgetButtonTimer = null;
  var scheduleAddWidgetButton = function(){
    if (addWidgetButtonTimer) return;
    addWidgetButtonTimer = setTimeout(function(){
      addWidgetButtonTimer = null;
      addWidgetButton();
    }, 400);
  };


  var findLoginButton = function(){
    var candidates = document.querySelectorAll(loginButtonSelector);
    for (var i = 0; i < candidates.length; i++) {
      if (isVisibleElement(candidates[i])) return candidates[i];
    }
    candidates = document.querySelectorAll('a, button');
    for (var j = 0; j < candidates.length; j++) {
      // the text first (cheap), the visibility test (a forced layout) only for a match
      if (candidates[j].textContent.trim().toLowerCase() === 'log in' && isVisibleElement(candidates[j])) return candidates[j];
    }
    return null;
  };


  var findUtilityMenuButton = function(){
    var selectors = [
      'a[href*="help.openai.com"], button[aria-label*="Help"]',
      'a[href*="/settings"], button[aria-label*="Settings"]'
    ];
    for (var s = 0; s < selectors.length; s++) {
      var candidates = document.querySelectorAll(selectors[s]);
      for (var i = 0; i < candidates.length; i++) {
        if (isVisibleElement(candidates[i]) && !isInHeader(candidates[i])) return candidates[i];
      }
    }
    var candidates = document.querySelectorAll('a, button');
    for (var j = 0; j < candidates.length; j++) {
      var label = candidates[j].textContent.trim();
      if (isVisibleElement(candidates[j]) && !isInHeader(candidates[j]) && /^(Help|Help & FAQ)$/i.test(label)) return candidates[j];
    }
    for (var k = 0; k < candidates.length; k++) {
      if (isVisibleElement(candidates[k]) && !isInHeader(candidates[k]) && candidates[k].textContent.trim() === 'Settings') return candidates[k];
    }
    return null;
  };


  var getChatHistoryNav = function(){
    var nav = document.querySelector(chatHistoryNavSel);
    if (nav) return nav;
    var navs = document.querySelectorAll('nav');
    for (var i = 0; i < navs.length; i++) {
      if (navs[i].getAttribute('aria-label') === 'Chat history') return navs[i];
      var cls = navs[i].className || '';
      if (typeof cls === 'string' && cls.indexOf('scrollport') !== -1) return navs[i];
    }
    return navs.length >= 2 ? navs[1] : null;
  };


  var getSidebarRoot = function(){
    var nav = getChatHistoryNav();
    if (!nav) return null;
    return nav.closest('[class*="sidebar"]') || nav.parentElement || nav;
  };


  var isNewAppShell = function(){
    return !!document.querySelector('[data-app-shell-main-titlebar]');
  };


  var isChatWindow = function(){
    var path = document.location.pathname.replace(/\/$/, '') || '/';
    var isConversationRoute = /^\/c\/[^/]+$/.test(path) || /^\/g\/[^/]+\/c\/[^/]+$/.test(path);
    var isBlankChatRoute = path === '/';
    if (!isConversationRoute && !isBlankChatRoute) return false;

    var chatMarkers = document.querySelectorAll('[data-message-author-role], textarea, [contenteditable="true"][role="textbox"]');
    for (var i = 0; i < chatMarkers.length; i++) {
      if (isVisibleElement(chatMarkers[i])) return true;
    }
    return false;
  };


  // ChatGPT Business has a narrow app rail plus a separate, wider conversation sidebar.
  var findBusinessSidebarControlsRoot = function(){
    if (!isNewAppShell()) return null;
    var appRail = document.querySelector('nav[aria-label="App navigation"]');
    if (!appRail || !isVisibleElement(appRail)) return null;

    var navs = document.querySelectorAll('nav');
    var wideNav = null;
    for (var i = 0; i < navs.length; i++) {
      if (navs[i] === appRail || !isVisibleElement(navs[i])) continue;
      if (!wideNav || navs[i].getBoundingClientRect().width > wideNav.getBoundingClientRect().width) {
        wideNav = navs[i];
      }
    }
    if (!wideNav || wideNav.getBoundingClientRect().width <= appRail.getBoundingClientRect().width) return null;

    var header = wideNav.firstElementChild;
    if (!header) return null;
    var children = header.children;
    for (var j = 0; j < children.length; j++) {
      if (children[j].classList.contains('group/nav-list')) return children[j];
    }
    return header;
  };


  var findBusinessHeaderActionsRoot = function(){
    if (!findBusinessSidebarControlsRoot()) return null;
    var titlebar = document.querySelector('[data-app-shell-main-titlebar]');
    if (!titlebar || !isVisibleElement(titlebar) || titlebar.getBoundingClientRect().top >= 100) return null;

    var best = null;
    var bestRight = -1;
    var children = titlebar.children;
    for (var i = 0; i < children.length; i++) {
      var child = children[i];
      if (!isVisibleElement(child) || !child.querySelector('button, [role="button"]')) continue;
      var right = child.getBoundingClientRect().right;
      if (right > bestRight) {
        best = child;
        bestRight = right;
      }
    }
    return best;
  };


  var isPlusAppShell = function(){
    if (!isNewAppShell() || document.querySelector('#page-header') || findBusinessSidebarControlsRoot()) return false;
    if (!document.documentElement.classList.contains('chatgpt-theme')) return false;
    var profileBtn = findSidebarProfileButton();
    return !!(profileBtn && profileBtn.parentElement && /Plus\b/i.test(profileBtn.parentElement.textContent));
  };


  // The app shell reserves this vertical action area directly above the profile toolbar.
  var findNewSidebarControlsRoot = function(){
    if (!isNewAppShell()) return null;
    var profileBtn = findSidebarProfileButton();
    var footer = profileBtn && profileBtn.closest('[class*="bottom-0"]');
    if (!footer) return null;
    var children = footer.children;
    for (var i = 0; i < children.length; i++) {
      if (children[i].classList.contains('z-20')) return children[i];
    }
    return null;
  };


  var isInSidebarColumn = function(el){
    if (!el) return false;
    if (isNewAppShell()) {
      var controlsRoot = findBusinessSidebarControlsRoot() || findNewSidebarControlsRoot();
      if (controlsRoot && controlsRoot.contains(el)) return true;
    }
    var nav = getChatHistoryNav();
    if (nav && nav.contains(el)) return true;
    var root = getSidebarRoot();
    return !!(root && root.contains(el));
  };


  var findSidebarProfileButton = function(){
    var root = getSidebarRoot();
    var candidates = root ? root.querySelectorAll(profileButtonSelector) : [];
    var best = null;
    var bestTop = -1;
    for (var i = 0; i < candidates.length; i++) {
      var btn = candidates[i];
      if (!isVisibleElement(btn)) continue;
      var top = btn.getBoundingClientRect().top;
      if (!best || top > bestTop) {
        best = btn;
        bestTop = top;
      }
    }
    if (best) return best;

    candidates = document.querySelectorAll(profileButtonSelector);
    for (var j = 0; j < candidates.length; j++) {
      var fallbackBtn = candidates[j];
      if (!isVisibleElement(fallbackBtn)) continue;
      var fallbackTop = fallbackBtn.getBoundingClientRect().top;
      if (!best || fallbackTop > bestTop) {
        best = fallbackBtn;
        bestTop = fallbackTop;
      }
    }
    return best;
  };


  // The new app shell puts the profile button inside a larger menu-trigger row.
  // Use that row as the insertion anchor so KE controls do not become menu children.
  var findSidebarProfileAnchor = function(){
    var profileBtn = findSidebarProfileButton();
    if (!profileBtn) return null;
    return isNewAppShell() && profileBtn.parentElement ? profileBtn.parentElement : profileBtn;
  };


  /** Bottom-of-sidebar anchor when profile button is not matched (UI varies by account). */
  var findSidebarFooterAnchor = function(){
    var root = getSidebarRoot();
    if (!root) return null;
    var selectors = [
      '[class*="sidebar-footer"]',
      '[class*="sidebar"] [class*="sticky"]',
      '[class*="sidebar"] footer'
    ];
    for (var s = 0; s < selectors.length; s++) {
      var nodes = root.querySelectorAll(selectors[s]);
      for (var i = nodes.length - 1; i >= 0; i--) {
        if (isVisibleElement(nodes[i])) return nodes[i];
      }
    }
    return null;
  };


  var init = function(){
    chrome.runtime.sendMessage({cmd: 'api.getConfig'}, function(json){
      if (!json.error && json.data && json.data.openai) {
        limit3_5 = json.data.openai.limit3_5;
      }
      setTimeout(function(){
        checkPendingRequests();
      }, 1000);
    });
    addWidgetButton();
    setInterval(function(){
      addWidgetButton();
    }, 3000);
    initMutationObserver(document.body);
    initWindowMessaging();
    initFanOutQueriesMonitoring();
    var settings = Starter.getSettings();
    if (settings.showChatGPTactions) {
      addPersuasions();
    }
    // processPage();
    initURLChangeListener(function(url){
      clearFanOutQueries();
      addWidgetButton();
    });
    
    // Add window resize listener for widget overlap detection - only for initial state
    window.addEventListener('resize', function() {
      if (fanOutWidget && !fanOutWidget.dataset.userControlled) {
        setTimeout(() => {
          if (checkWidgetOverlap()) {
            toggleWidgetCollapse();
          }
        }, 100);
      }
    });
    
    // Periodically check for widget overlap (every 5 seconds) - only for initial state
    setInterval(function() {
      if (fanOutWidget && !fanOutWidget.classList.contains('xt-widget-collapsed') && !fanOutWidget.dataset.userControlled) {
        if (checkWidgetOverlap()) {
          fanOutWidget.classList.add('xt-widget-collapsed');
        }
      }
    }, 5000);
  };


  var checkPendingRequests = function(){
    let limit = limit3_5;
    chrome.runtime.sendMessage({
      cmd: 'yt.transcript.summarize.get'
    }, async function(data){
      if (!data) return;
      let points = data.text.length > 2000 ? 10 : 5;
      let prompt = `Summarize the transcript of a YouTube video in ${points} bullet points. The video is by ${data.channelName} and is titled ${data.title}. The entire transcript is given below.\n` + data.text;
      // let version = await waitVersion();
      await waitInput();
      // if (version === '4') limit = 256000;
      prompt = prompt.substr(0, limit);
      if (!getChatPromptInput()) return;   // no message box (a login page): the slot stays for this tab
      chooseTemplate({
        prompt: prompt
      });
      Common.scrollToAnswerOnce('[data-message-author-role="assistant"]');   // one scroll to the start of the answer
      chrome.runtime.sendMessage({cmd: 'prompt_pending.done'}, function(){});   // typed: the hand-off slot is released
    });
    chrome.runtime.sendMessage({
      cmd: 'prompt_pending.get'
    }, async function(prompt){
      if (!prompt) return;
      prompt = prompt.substr(0, limit);
      await waitInput();   // 12.0.0 (owner's test 2026-11-08): the composer is rarely there 1 s after load; the prompt was taken and dropped
      if (!getChatPromptInput()) return;   // no message box (a login page): the slot stays for this tab
      chooseTemplate({
        prompt: prompt
      });
      Common.scrollToAnswerOnce('[data-message-author-role="assistant"]');   // one scroll to the start of the answer
      chrome.runtime.sendMessage({cmd: 'prompt_pending.done'}, function(){});   // typed: the hand-off slot is released
    });
  };


  var initMutationObserver = function( target ){
    if (observer) observer.disconnect();
    observer = new MutationObserver(function(mutations) {
      mutations.forEach(function(mutation) {
        if (mutation.type === 'childList') {
          if (!mutation.addedNodes.length) return;
          for (var i = 0, len = mutation.addedNodes.length; i < len; i++) {
            var node = mutation.addedNodes[i];
            if (node.nodeType === Node.ELEMENT_NODE) {
              if (node.matches && node.matches(chatHistoryNavSel)) {
                scheduleAddWidgetButton();
              }
              if (node.querySelector && node.querySelector(chatHistoryNavSel)) {
                scheduleAddWidgetButton();
              }
            }
            if (node.nodeType === Node.ELEMENT_NODE && node.classList.contains('h-full')) {
              scheduleAddWidgetButton();
            }
            if (node.nodeType === Node.ELEMENT_NODE) {
              if (node.dataset && isProfileButtonTestId(node.dataset.testid)) {
                scheduleAddWidgetButton();
              }
              if (isLoginButton(node)) {
                scheduleAddWidgetButton();
              }
              if (node.querySelector && node.querySelector(profileButtonSelector)) {
                scheduleAddWidgetButton();
              }
              if (node.querySelector && node.querySelector(loginButtonSelector)) {
                scheduleAddWidgetButton();
              }
            }
          }
        }
      });
    });
    var config = { subtree: true, childList: true};
    observer.observe(target, config);
  };

  var isVisibleElement = function(el){
    if (!el || !el.isConnected) return false;
    var style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') return false;
    var rect = el.getBoundingClientRect();
    return rect.width > 0 || rect.height > 0;
  };


  var getSidebarPlacement = function(){
    var chatNav = getChatHistoryNav();
    if (isNewAppShell()) {
      var controlsRoot = findBusinessSidebarControlsRoot() || findNewSidebarControlsRoot();
      if (controlsRoot) {
        return { target: $(controlsRoot), method: 'append' };
      }
    }
    var profileBtn = findSidebarProfileButton();
    if (!chatNav || !isVisibleElement(chatNav)) {
      return null;
    }
    if (profileBtn && isVisibleElement(profileBtn)) {
      return { target: $(profileBtn), method: 'before' };
    }

    var $legacyAside = $(chatNav).children('aside').first();
    if ($legacyAside.length && isVisibleElement($legacyAside[0])) {
      return { target: $legacyAside, method: 'append' };
    }

    var footerAnchor = findSidebarFooterAnchor();
    if (footerAnchor && isVisibleElement(footerAnchor)) {
      return { target: $(footerAnchor), method: 'before' };
    }

    return { target: $(chatNav), method: 'append' };
  };


  var normalizeNewSidebarTemplatesButton = function($btn){
    if (!isNewAppShell() || !$btn || !$btn.length) return;
    // This link is normally inline; in the app-shell action area that creates an empty line box.
    $btn.css({display: 'block', margin: '0', padding: '0'});
  };


  var styleBusinessSidebarTemplatesButton = function($btn){
    if (!$btn || !$btn.length || !findBusinessSidebarControlsRoot()) return;
    // Use ChatGPT's existing sidebar hover token instead of a custom extension color.
    $btn.addClass('xt-openai-business-sidebar-btn rounded-lg transition-colors hover:bg-primary-ghost-hover');
  };


  var stylePlusSidebarTemplatesButton = function($btn){
    if (!$btn || !$btn.length || !isPlusAppShell()) return;
    $btn.addClass('xt-openai-plus-sidebar-btn rounded-lg transition-colors');
  };


  var ensureSidebarTemplatesButton = function(){
    var $btn = $('.xt-openai-templates-btn').first();
    if ($btn.length && (!isVisibleElement($btn[0]) || !isInSidebarColumn($btn[0]))) {
      $btn.remove();
      $btn = $();
    }
    normalizeNewSidebarTemplatesButton($btn);
    styleBusinessSidebarTemplatesButton($btn);
    stylePlusSidebarTemplatesButton($btn);

    var placement = getSidebarPlacement();
    if (!placement || !placement.target || !placement.target.length) {
      return;
    }

    if ($btn.length) {
      var anchor = placement.target[0];
      if (placement.method === 'before' && anchor) {
        if ($btn[0] !== anchor.previousElementSibling) {
          $btn.insertBefore(placement.target);
        }
      } else if (placement.method === 'append' && anchor) {
        if ($btn[0].parentElement !== anchor || $btn[0] !== anchor.lastElementChild) {
          $btn.appendTo(placement.target);
        }
      }
      return;
    }

    var $newBtn;
    if (placement.method === 'append') {
      $newBtn = $(menuItemTemplate(darkMode)).appendTo(placement.target);
    } else {
      $newBtn = $(menuItemTemplate(darkMode)).insertBefore(placement.target);
    }
    normalizeNewSidebarTemplatesButton($newBtn);
    styleBusinessSidebarTemplatesButton($newBtn);
    stylePlusSidebarTemplatesButton($newBtn);
    $newBtn.click(function(e) {
      toggleWidget();
    });
    addSidebarIframe($newBtn, placement.target);
  };


  var initWindowMessaging = function(){
    window.addEventListener("message", function(event){
      var payload = event.data;
      if (!payload || typeof payload !== 'object') return;
      var cmd = payload.cmd;
      var data = payload.data;
      if (!cmd) return;
      if (cmd === 'xt.resize') {
        if (event.origin !== 'https://keywordseverywhere.com' || !data) return;   // our own frames only
        var height = data.height;
        var source = data.source;
        var selector = '#xt-openai-widget';
        if (source === 'chatgpt_sidebar') selector = '#xt-chatgpt-sidebar-iframe';
        if (!selector) return;
        if (height <= 0) return;
        $(selector + ' iframe').height(height + 10);
      }
      else if (cmd === 'xt-openai-choose-template') {
        // only the templates widget (our extension frame) may put a prompt into the chat: any other frame of the page
        // (an artifact, a canvas, an embed) is ignored (2026-11-10 review, H10)
        if (!OpenaiWidgetController.isFromWidget(event) || !data || typeof data.prompt !== 'string') return;
        chooseTemplate(data);
      }
      else if (cmd === 'xt-openai-get-settings') {
        if (!OpenaiWidgetController.isFromWidget(event)) return;
        OpenaiWidgetController.postSettings();
      }
    }, false);
  };


  var getChatPromptInput = function(){
    // 12.0.0 (owner's test 2026-11-08): the composer is looked for anywhere on the page, not only under <main> (ChatGPT's
    // current layout keeps the composer form outside it), the visible one wins
    var selectors = [
      '#prompt-textarea[contenteditable="true"]',
      '#prompt-textarea',
      '[contenteditable="true"][role="textbox"]',
      '[contenteditable="true"][data-placeholder]',
      'form textarea',
      'textarea'
    ];
    for (var i = 0; i < selectors.length; i++) {
      var inputs = document.querySelectorAll(selectors[i]);
      for (var j = 0; j < inputs.length; j++) {
        if (isVisibleElement(inputs[j])) return inputs[j];
      }
    }
    return null;
  };


  var dispatchChatInputEvent = function(input, prompt){
    try {
      input.dispatchEvent(new InputEvent('input', {bubbles: true, inputType: 'insertText', data: prompt}));
    }
    catch (e) {
      input.dispatchEvent(new Event('input', {bubbles: true}));
    }
  };


  var setChatPrompt = function(input, prompt){
    if (input.tagName === 'TEXTAREA') {
      var descriptor = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value');
      descriptor.set.call(input, prompt.replace(/\n/g, '\r\n'));
      dispatchChatInputEvent(input, prompt);
      return;
    }

    input.focus();
    var selection = window.getSelection();
    var range = document.createRange();
    range.selectNodeContents(input);
    selection.removeAllRanges();
    selection.addRange(range);
    if (!document.execCommand('insertText', false, prompt)) input.textContent = prompt;
    dispatchChatInputEvent(input, prompt);
  };


  var getChatSendButton = function(){
    var selectors = [
      '[data-testid="send-button"]',
      'button[aria-label="Send prompt"]',
      'button[aria-label="Send message"]'
    ];
    // the last resort, a submit button, only inside the form that holds the message box: any other form on the page
    // (a sign-up dialog, a rename field) must not be submitted (2026-11-10 review)
    var composer = getChatPromptInput();
    var composerForm = composer && composer.closest ? composer.closest('form') : null;
    if (composerForm) {
      var submits = composerForm.querySelectorAll('button[type="submit"]');
      for (var k = 0; k < submits.length; k++) {
        if (isVisibleElement(submits[k]) && !submits[k].disabled && submits[k].getAttribute('aria-disabled') !== 'true') selectors.push('__composer_submit__');
      }
    }
    for (var i = 0; i < selectors.length; i++) {
      var buttons = selectors[i] === '__composer_submit__' ? composerForm.querySelectorAll('button[type="submit"]') : document.querySelectorAll(selectors[i]);
      for (var j = 0; j < buttons.length; j++) {
        if (isVisibleElement(buttons[j]) && !buttons[j].disabled && buttons[j].getAttribute('aria-disabled') !== 'true') return buttons[j];
      }
    }
    return null;
  };


  var sendChatPrompt = function(){
    var attempts = 20;
    var clickSendButton = function(){
      var button = getChatSendButton();
      if (button) {
        button.click();
        // no scrolling here: the hand-off branches call Common.scrollToAnswerOnce (one scroll to the start of the answer;
        // the r105 version, repeated scrolls to the end, fought the user's own scrolling and was removed 2026-11-09)
        return true;
      }
      return false;
    };
    if (clickSendButton()) return;
    var timer = setInterval(function(){
      if (clickSendButton() || --attempts <= 0) clearInterval(timer);
    }, 100);
  };


  var chooseTemplate = function(data){
    var input = getChatPromptInput();
    if (!input) return;
    setChatPrompt(input, data.prompt);
    sendChatPrompt();
  };


  var waitSidebarReady = function(){
    return new Promise(resolve => {
      let attempt = 10;
      let timer = setInterval(() => {
        if (attempt-- <= 0) {
          clearInterval(timer);
          resolve();
        }
        let sidebar = document.querySelector('nav > .flex-col');
        if (sidebar) {
          resolve(sidebar);
          clearInterval(timer);
        }
      }, 500);
    });
  };


  var waitInput = function(){
    if (getChatPromptInput()) {
      return Promise.resolve();
    }
    return new Promise(resolve => {
      let attempt = 20;
      let timer = setInterval(() => {
        if (attempt-- <= 0) {
          clearInterval(timer);
          resolve();
        }
        if (getChatPromptInput()) {
          clearInterval(timer);
          resolve();
        }
      }, 500);
    });
  };


  var waitVersion = function(){
    return new Promise(resolve => {
      let attempt = 20;
      let timer = setInterval(() => {
        if (attempt-- <= 0) {
          clearInterval(timer);
          resolve();
        }
        let version3_5 = $('div[type=button]').text().match(/ChatGPT 3\.5/);
        let version4 = $('div[type=button]').text().match(/ChatGPT 4/);
        if (version3_5 || version4) {
          if (version3_5) resolve('3.5');
          else if (version4) resolve('4');
          clearInterval(timer);
        }
      }, 500);
    });
  };


  var menuItemTemplate = function(darkmode, sec){
    var className = 'xt-openai-templates-btn';
    if (sec) className = 'xt-openai-templates-btn-sec';
    if (!darkmode) LOGO_SVG = LOGO_SVG.replace(/#fff/g, '#000');
    if (sec) {
      var secondaryLogo = LOGO_SVG.replace('<svg ', '<svg width="16" height="16" style="display:block;flex:0 0 auto;width:16px!important;height:16px!important" ');
      return `<a target="_blank" class="${className} wm-button wm-button--medium wm-button--ghost wm-button--radius-full wm-sidebar-navigationLink" data-icon-position="start" data-icon-shape="non-circular" data-radius="full" data-size="medium" data-variant="ghost" data-w-component="link-button" aria-label="Templates" style="--button-icon-size:1.25rem"><span class="wm-button__content"><span aria-hidden="true" class="wm-button__icon wm-sidebar-navigationIcon">${secondaryLogo}</span><span class="wm-button__label wm-sidebar-navigationLabel">Templates</span></span></a>`;
    }
    return `
      <a tabindex="0" data-fill="" data-sidebar-item="true" class="${className} group __menu-item hoverable ms-2 me-1.5 gap-2! pe-1.5 data-fill:max-w-full [&>div:first-child]:gap-2!"><div class="flex min-w-0 items-center gap-2"><div class="flex items-center justify-center icon-lg icon ${ darkmode ? 'text-white' : ''}">${LOGO_SVG}</div><div class="min-w-0"><div class="flex min-w-0 grow items-center gap-2.5"><div class="truncate">Templates</div></div></div></div></a>
    `;
  };


  var cloneMenuButton = function($reference){
    var secondaryLogo = LOGO_SVG.replace('<svg ', '<svg width="16" height="16" style="display:block;flex:0 0 auto;width:16px!important;height:16px!important" ');
    var $button = $reference.clone(false, false);
    $button.removeAttr('id href target rel data-testid aria-describedby aria-controls aria-haspopup data-state');
    $button.attr({'aria-label': 'Templates', 'data-ke-template-button': 'true'}).addClass('xt-openai-templates-btn-sec');
    if ($button.is('button')) $button.attr('type', 'button');
    var $label = $button.find('*').filter(function(){
      return !this.children.length && /^(Settings|Help|Help & FAQ)$/i.test(this.textContent.trim());
    }).first();
    var $icon = $button.find('svg').first();
    if ($label.length) {
      $label.text('Templates');
      if ($icon.length) $icon.replaceWith(secondaryLogo);
      else $label.before(secondaryLogo);
    } else {
      $button.empty().append(`<span class="xt-openai-templates-btn-sec-content">${secondaryLogo}<span>Templates</span></span>`);
    }
    $button.find('svg').slice(1).remove();
    return $button;
  };


  var findHeaderMenuButton = function(){
    if (!isNewAppShell()) return null;
    var buttons = document.querySelectorAll('button[aria-label]');
    for (var i = 0; i < buttons.length; i++) {
      var button = buttons[i];
      if (!/temporary chat/i.test(button.getAttribute('aria-label'))) continue;
      var header = button.closest('header');
      if (isVisibleElement(button) &&
          button.getBoundingClientRect().top < 100 &&
          header &&
          header.getBoundingClientRect().top < 100) return button;
    }
    return null;
  };


  var findPlusHeaderMenuButton = function(){
    if (!isPlusAppShell()) return null;
    var buttons = document.querySelectorAll('button[aria-label="More"]');
    for (var i = 0; i < buttons.length; i++) {
      var button = buttons[i];
      var header = button.closest('header');
      var rect = button.getBoundingClientRect();
      // The header is stable across layouts; page and sidebar controls have no header ancestor.
      if (isVisibleElement(button) &&
          rect.top < 100 &&
          header &&
          header.getBoundingClientRect().top < 100) return button;
    }
    return null;
  };


  var cloneHeaderMenuButton = function($reference, isPlusHeaderButton){
    var $button = cloneMenuButton($reference);
    $button.removeClass('aspect-square !px-0').addClass('px-2 xt-openai-header-templates-btn');
    if (isPlusHeaderButton) $button.addClass('xt-openai-plus-header-btn');
    return $button;
  };


  var bindBusinessHeaderTemplatesButton = function($btn){
    $btn.off('click.keBusinessHeaderTemplates').on('click.keBusinessHeaderTemplates', function(e) {
      e.preventDefault();
      e.stopImmediatePropagation();
      toggleWidget();
    });
  };


  var normalizeBusinessHeaderTemplatesButton = function($btn){
    $btn.removeClass('wm-sidebar-navigationLink').removeAttr('target');
    $btn.attr({role: 'button', tabindex: '0'});
  };


  var addWidgetButton = function() {
    darkMode = isDarkMode();
    var inChatWindow = isChatWindow();
    let sidebarPlacement = getSidebarPlacement();
    let $logoMenu = $( $('main [aria-haspopup="menu"]')[0] );
    let loginButton = findLoginButton();
    let utilityButton = findUtilityMenuButton();
    let headerMenuButton = inChatWindow ? findHeaderMenuButton() : null;
    let plusHeaderMenuButton = inChatWindow ? findPlusHeaderMenuButton() : null;
    let businessHeaderActionsRoot = inChatWindow ? findBusinessHeaderActionsRoot() : null;
    let $loginBtn = $(loginButton);
    let $utilityBtn = $(utilityButton);
    let $headerMenuBtn = $(headerMenuButton);
    let $plusHeaderMenuBtn = $(plusHeaderMenuButton);
    let $businessHeaderActionsRoot = $(businessHeaderActionsRoot);
    let $businessHeaderBtn = $('[data-app-shell-main-titlebar] .xt-openai-business-header-btn').addClass('xt-openai-header-templates-btn');
    let $profileBtn = $( $(mainProfileButtonSelector)[0] );
    let $btn;
    let $secBtn;
    if (!inChatWindow) {
      $('.xt-openai-header-templates-btn').remove();
      $('.xt-openai-templates-btn-sec').filter(function(){ return isInHeader(this); }).remove();
    }
    ensureSidebarTemplatesButton();
    normalizeBusinessHeaderTemplatesButton($businessHeaderBtn);
    bindBusinessHeaderTemplatesButton($businessHeaderBtn);
    if ($('.xt-openai-templates-btn')[0] && sidebarPlacement && sidebarPlacement.target && sidebarPlacement.target[0]) {
      addSidebarIframe($('.xt-openai-templates-btn').first(), sidebarPlacement.target);
    }
    if (!$('.xt-openai-templates-btn-sec')[0]) {
      // if ($logoMenu[0]) $secBtn = $(menuItemTemplate(darkMode)).insertAfter($logoMenu);
      var $utilityNav = $(document.querySelector('.wm-sidebar-utilityNavigation'));
      if ($headerMenuBtn[0]) {
        $secBtn = cloneHeaderMenuButton($headerMenuBtn).insertAfter($headerMenuBtn);
      } else if ($plusHeaderMenuBtn[0]) {
        $secBtn = cloneHeaderMenuButton($plusHeaderMenuBtn, true).insertBefore($plusHeaderMenuBtn);
      } else if ($businessHeaderActionsRoot[0]) {
        $secBtn = $(menuItemTemplate(darkMode, true)).addClass('xt-openai-business-header-btn xt-openai-header-templates-btn').appendTo($businessHeaderActionsRoot);
        normalizeBusinessHeaderTemplatesButton($secBtn);
        bindBusinessHeaderTemplatesButton($secBtn);
      } else if ($utilityBtn[0] && isInSidebarColumn($utilityBtn[0])) {
        $secBtn = cloneMenuButton($utilityBtn).insertAfter($utilityBtn);
      } else if ($loginBtn.is('.wm-sidebar-loginButton') && $utilityNav[0]) {
        $secBtn = $(menuItemTemplate(darkMode, true)).prependTo($utilityNav);
      } else if ($loginBtn[0] && isInSidebarColumn($loginBtn[0])) $secBtn = $(menuItemTemplate(darkMode, true)).insertBefore($loginBtn);
      else if ($profileBtn[0] && isInSidebarColumn($profileBtn[0])) $secBtn = $(menuItemTemplate(darkMode, true)).insertBefore($profileBtn);
      // the signed-out shell (2026-11, owner's markup): the header carries a "Log in" / "Sign up for free" group and the
      // sidebar is an icon rail; the button goes first in that group as a pill in the sign-up button's own classes
      var authActions = document.querySelector('header[data-slot="header"] [data-header-auth-actions]');
      if (!$secBtn && authActions && !authActions.querySelector('.xt-openai-templates-btn-sec')) {
        var signupBtn = authActions.querySelector('[data-mobile-auth-entry-action="signup"]');
        var authLogo = LOGO_SVG.replace(/#fff|#000/g, darkMode ? '#fff' : '#000').replace('<svg ', '<svg width="16" height="16" style="display:inline-block;vertical-align:-3px;margin-right:6px;width:16px!important;height:16px!important" ');
        var $authBtn = $('<button type="button" aria-label="Templates"></button>');
        $authBtn.attr('class', (signupBtn ? signupBtn.className + ' ' : '') + 'xt-openai-templates-btn-sec xt-openai-auth-header-btn');
        $authBtn.html(authLogo + 'Templates');
        $secBtn = $authBtn.prependTo(authActions);
      }
      var pageHeader = document.querySelector('header#page-header');
      if (inChatWindow && pageHeader && !pageHeader.querySelector('.xt-openai-templates-btn-sec')) {
        // Find the rightmost .flex.items-center (actions container)
        var actionsContainers = pageHeader.querySelectorAll(':scope > .flex.items-center');
        var actionsContainer = actionsContainers[actionsContainers.length - 1];
        if (actionsContainer) {
          $secBtn = $(menuItemTemplate(darkMode, true)).addClass('xt-openai-header-templates-btn').appendTo(actionsContainer);
        }
      }
      if ($secBtn) {
        $secBtn.click(function(e) {
          e.preventDefault();
          e.stopImmediatePropagation();
          toggleWidget();
          return false;
        });
      }
    }
    $('nav > a').map((i, node) => {
      if (node.textContent.match(/(Light|Dark) mode/)) {
        $(node).click(function(e){
          OpenaiWidgetController.post('darkmode', !isDarkMode());
        });
      }
    });
  };


  var addSidebarIframe = function($btn, $modeButton){
    var $root = $('#xt-chatgpt-sidebar-iframe');
    if ($root[0]) {
      updateSidebarIframeTheme();
      if (isNewAppShell() && $btn && $btn[0] && $modeButton && $modeButton[0] === $btn[0].parentNode) {
        if ($root[0].parentElement !== $modeButton[0] || $root[0].nextElementSibling !== $btn[0]) {
          $modeButton[0].insertBefore($root[0], $btn[0]);
        }
        return;
      }
      if ($btn && $btn[0] && $modeButton && $modeButton[0] && $modeButton[0].parentNode === $btn[0].parentNode) {
        if ($root[0].parentElement !== $modeButton[0].parentNode || $root[0].nextElementSibling !== $btn[0]) {
          $modeButton[0].parentNode.insertBefore($root[0], $btn[0]);
        }
      }
      return;
    }
    var html = Common.renderIframeHTML({
      query: '',
      settingEnabled: true,
      darkMode: darkMode,
      iframeSrcParam: 'chatgpt_sidebar'
    });
    $root = $('<div>', {id: 'xt-chatgpt-sidebar-iframe'}).html(html);
    if (isNewAppShell() && $btn && $btn[0] && $modeButton && $modeButton[0] === $btn[0].parentNode) {
      $modeButton[0].insertBefore($root[0], $btn[0]);
      return;
    }
    if ($btn && $btn[0] && $modeButton && $modeButton[0] && $modeButton[0].parentNode === $btn[0].parentNode) {
      $modeButton[0].parentNode.insertBefore($root[0], $btn[0]);
      return;
    }
    if ($btn && $btn[0]) {
      $root.insertAfter($btn);
      return;
    }
    var profileAnchor = findSidebarProfileAnchor();
    if (profileAnchor && profileAnchor.parentNode) {
      profileAnchor.parentNode.insertBefore($root[0], profileAnchor);
      return;
    }
    var chatNav = getChatHistoryNav();
    var firstAside = chatNav ? chatNav.querySelector(':scope > aside, aside') : null;
    if (firstAside && firstAside.parentNode && isVisibleElement(firstAside)) {
      firstAside.parentNode.insertBefore($root[0], firstAside);
      return;
    }
    if ($modeButton && $modeButton[0]) {
      $root.appendTo($modeButton);
    }
  };


  var addPersuasions = function(){
    chrome.runtime.sendMessage({
      cmd: 'api.openAIfetchPersuasions',
      data: ''
    }, function(response){
      if (typeof response !== 'object') return;
      let $div = $('<div>');
      let isEmpty = Object.keys(response).length === 0;
      if (isEmpty) {
        $('.xt-buttons-container').remove();
        return;
      }
      for (const key in response) {
        const value = response[key];
        $div.append(`<a data-prompt="${value}">${key}</a>`);
      }
      $div.append('<a data-templates="true">View Templates</a>')
      $div.append('<a data-fan="true">Fan-out Queries</a>')
      $('.xt-icon').append($div).find('a').click(function(){
        const prompt = this.dataset.prompt;
        if (prompt) chooseTemplate({prompt: prompt});
        else if (this.dataset.templates) {
          toggleWidget();
        }
        else if (this.dataset.fan) {
          showFanOutQueriesWidgetManually();
        }
      });
    });
  };


  var isDarkMode = function() {
    var rootStyle = window.getComputedStyle(document.documentElement);
    var bodyStyle = window.getComputedStyle(document.body);
    return document.documentElement.classList.contains('dark') || rootStyle.colorScheme === 'dark' || bodyStyle.colorScheme === 'dark';
  };


  var updateSidebarIframeTheme = function(){
    var iframe = document.querySelector('#xt-chatgpt-sidebar-iframe iframe');
    if (!iframe || !iframe.src) return;
    var url = new URL(iframe.src);
    var expected = darkMode ? 'true' : null;
    if (url.searchParams.get('darkmode') === expected) return;
    if (expected) url.searchParams.set('darkmode', expected);
    else url.searchParams.delete('darkmode');
    iframe.src = url.toString();
  };


  var toggleWidget = function(){
    OpenaiWidgetController.toggle({
      darkMode: darkMode,
      source: source
    });
  };


  var initURLChangeListener = function( cbProcessPage ){
    var url = document.location.href;
    var timer = setInterval(function(){
      if (!chrome.runtime || !chrome.runtime.id) { clearInterval(timer); return; }   // the extension was updated: this copy retires
      if ( url !== document.location.href ) {
        url = document.location.href;
        cbProcessPage( url );
      }
    }, 1000);
  };


  var getSource = function(){
    return source;
  };


  function initFanOutQueriesMonitoring() {
    var settings = Starter.getSettings();
    if (!settings.sourceList.gptfan) return;
    if (isMonitoring) return;
    isMonitoring = true;

    // ONE observer for the tab (2026-11-10 review, M58: every chat switch added another one), and it only starts a
    // timer: 1.5 s after the page went quiet the conversation is checked (the per-mutation ancestor walks are gone)
    if (fanOutObserver) fanOutObserver.disconnect();
    if (fanOutTimer) clearTimeout(fanOutTimer);
    fanOutObserver = new MutationObserver(() => {
      if (fanOutTimer) clearTimeout(fanOutTimer);
      fanOutTimer = setTimeout(() => {
        checkForFanOutQueriesInConversation();
      }, 1500);
    });

    // Start observing the main chat area
    const mainElement = document.querySelector('main') || document.body;
    fanOutObserver.observe(mainElement, {
      childList: true,
      characterData: true,
      subtree: true
    });

    // Initial check for existing queries
    setTimeout(() => {
      checkForFanOutQueriesInConversation();
    }, 1000);
  }

  async function checkForFanOutQueriesInConversation(force) {
      // Prevent concurrent executions
      if (isCheckingQueries) return;

      isCheckingQueries = true;
      try {
          // Get conversation ID from URL
          const cid = location.pathname.match(/\/c\/([^\/]+)/)?.[1];
          if (!cid) return;
          // The conversation is downloaded again only when it has a new answer (typing in the box and other page changes
          // used to trigger the session and conversation calls every time; 2026-11-10 review, M59), and not at all for
          // five minutes after the site refused one
          const key = cid + ':' + document.querySelectorAll('[data-message-author-role="assistant"]').length;
          if (!force && (key === fanOutCheckedKey || Date.now() < fanOutBackoffUntil)) return;
          fanOutCheckedKey = key;

          // Get session token
          const sessionResponse = await fetch("/api/auth/session");
          if (!sessionResponse.ok) { fanOutBackoffUntil = Date.now() + 5 * 60 * 1000; return; }

          const session = await sessionResponse.json();
          if (!session.accessToken) return;
          // Fetch conversation data
          const response = await fetch(`/backend-api/conversation/${cid}`, {
              headers: {
                  "Authorization": `Bearer ${session.accessToken}`,
                  "Content-Type": "application/json"
              }
          });

          if (!response.ok) { fanOutBackoffUntil = Date.now() + 5 * 60 * 1000; return; }

          const data = await response.json();
          // the user moved to another chat while this one was downloading: its queries are not shown there (review M69)
          if (location.pathname.match(/\/c\/([^\/]+)/)?.[1] !== cid) return;

          // Extract queries using the bookmarklet's logic
          const queries = [];
          const extractQueries = (obj) => {
              if (typeof obj !== "object" || !obj) return;
              // Check for search_queries arrays
              if (Array.isArray(obj.search_queries)) {
                  obj.search_queries.forEach(sq => {
                      if (sq.q) {
                          queries.push({ q: sq.q });
                      }
                  });
              }
              // Check for metadata.search_queries
              if (obj.metadata && Array.isArray(obj.metadata.search_queries)) {
                  obj.metadata.search_queries.forEach(sq => {
                      if (sq.q) {
                          queries.push({ q: sq.q });
                      }
                  });
              }
              // Recursively check other properties
              for (const key in obj) {
                  if (key !== "search_queries" && key !== "metadata") {
                      extractQueries(obj[key]);
                  }
              }
          };

          extractQueries(data);

          // Update queries if new ones found
          if (queries.length > 0) {
              let hasNewQueries = false;
              queries.forEach(newQuery => {
                  if (!fanOutQueries.some(existing => existing.q === newQuery.q)) {
                      fanOutQueries.push(newQuery);
                      hasNewQueries = true;
                  }
              });

              if (hasNewQueries) {
                  showFanOutQueriesWidget();
              }
          } else {
          }
      } catch (error) {
      } finally {
          isCheckingQueries = false;
      }
  }


  var refreshFanOutQueriesWidget = function() {
    if (!fanOutWidget || fanOutQueries.length === 0) return;
    
    // Update the content
    const content = fanOutWidget.querySelector('.xt-widget-content');
    if (content) {
      content.innerHTML = '';
      fanOutQueries.forEach((query, index) => {
        const queryDiv = document.createElement('div');
        queryDiv.className = 'xt-query-item';
        
        const queryText = document.createElement('div');
        queryText.className = 'xt-query-text';
        queryText.textContent = query.q;
        
        queryDiv.appendChild(queryText);
        content.appendChild(queryDiv);
      });
    }
  };

  var showFanOutQueriesWidget = function() {
    if (fanOutQueries.length === 0) return;
    
    if (fanOutWidget) {
      fanOutWidget.remove();
    }
    
    createFanOutQueriesWidget();
  };

  var createFanOutQueriesWidget = function(manual) {
    fanOutWidget = document.createElement('div');
    fanOutWidget.id = 'xt-fan-out-queries-widget';
    fanOutWidget.className = 'xt-widget-table';
    if (isDarkMode()) fanOutWidget.classList.add('xt-dark');

    const content = document.createElement('div');
    content.id = 'xt-widget-content';
    document.body.appendChild(fanOutWidget);
    
    
    // Wait for the widget to be fully rendered before checking overlap
    setTimeout(() => {
      const shouldCollapse = checkWidgetOverlap();
      
      if (shouldCollapse) {
        toggleWidgetCollapse();
        // Mark as automatically collapsed (not user controlled)
        fanOutWidget.dataset.userControlled = 'false';
      } else {
      }
    }, 1000); // Give enough time for Common.renderWidgetTable to complete
    
    const rows = [];
    const keywords = {};

    fanOutQueries.forEach((query, index) => {
      keywords[query.q] = true;
    });

    var settings = Starter.getSettings();
    var hasCredits = Common.hasVolumes();
    if ( (!settings.sourceList.gptfow && !manual) || !Common.getIsValidAPIKey() || !hasCredits) {
      for (var keyword in keywords) {
        rows.push({keyword: keyword});
      }
      renderWidgetTable(rows, null);
      return;
    }
    Common.processKeywords({
      keywords: Object.keys(keywords),
      tableNode: null,
      src: source,
      from: 'fanout',
      noCheckCredits: true
    }, function(json){
      if (json.error_code === 'NOCREDITS' || json.error_code === 'INVALIDAPI') {
        for (var keyword in keywords) {
          rows.push({keyword: keyword});
        }
        renderWidgetTable(rows, null, 'nocredits');
      }
      else {
        processFanOutQueriesResponse(json, keywords, rows);
      }
    });
  };


  var processFanOutQueriesResponse = function(json, keywords, rows){
    if (typeof json.data !== 'object') return;
    for (var key in json.data) {
      var item = json.data[key];
      rows.push(item);
    }
    rows.sort(function(a,b){
      var aVol = parseInt(String(a.vol).replace(/[,.\s]/g, ''), 10) || 0;   // a row without a volume ("-") sorts as 0, not NaN
      var bVol = parseInt(String(b.vol).replace(/[,.\s]/g, ''), 10) || 0;
      return bVol - aVol;
    });
    renderWidgetTable(rows, json);
  };


  var renderWidgetTable = function(rows, json, nocredits){
    var source = 'gptfow';
    var title = `Fan-out Queries (${rows.length})`;
    var rootSelector = 'xt-fan-out-queries-widget';
    var iframeSrcParam = 'chatgptfanout';
    var excludeCols = ['cpc', 'comp', 'trend'];
    var settings = Starter.getSettings();
    
    // Generate filename with date-time
    var now = new Date();
    var year = now.getFullYear();
    var month = String(now.getMonth() + 1).padStart(2, '0');
    var day = String(now.getDate()).padStart(2, '0');
    var hours = String(now.getHours()).padStart(2, '0');
    var minutes = String(now.getMinutes()).padStart(2, '0');
    var seconds = String(now.getSeconds()).padStart(2, '0');
    var dateTime = `${year}-${month}-${day}-${hours}${minutes}${seconds}`;
    var filename = `chatgpt-fanout-queries-${dateTime}`;
    
    var params = {
      settingEnabled: settings.sourceList[source],
      source: source,
      darkMode: darkMode,
      title: title,
      json: json,
      columnName: 'Keyword',
      excludeCols: excludeCols,
      rootSelector: rootSelector,
      addTo: 'xt-fan-out-queries-widget',
      addMethod: 'appendTo',
      iframeSrcParam: iframeSrcParam,
      filename: filename,
      keywordsPerPage: 10,
      dragInit: function($root){
        makeDraggable(fanOutWidget, fanOutWidget.querySelector('h3'));
        
        // Always add expand/collapse button after the title
        const titleElement = fanOutWidget.querySelector('h3');
        if (titleElement) {
          // Create the button
          const expandButton = document.createElement('button');
          expandButton.className = 'xt-expand-button xt-ke-btn';
          
          // Set icon based on widget state
          if (fanOutWidget.classList.contains('xt-widget-collapsed')) {
            expandButton.textContent = 'Expand';
            expandButton.innerHTML = EXPAND_SVG_HTML + 'Expand';
          } else {
            expandButton.textContent = 'Collapse';
            expandButton.innerHTML = COLLAPSE_SVG_HTML + 'Collapse';
          }
          
          // Add click handler
          expandButton.addEventListener('click', function(e) {
            e.stopPropagation();
            e.preventDefault();
            toggleWidgetCollapse(true);
          });
          
          // Insert button inside the title element, after the text
          titleElement.appendChild(expandButton);
        }
      },
      onClosed: function(){},
      loadAll: function(){
        var $this = $(this);
        var $parent = $this.closest('.xt-widget-table');
        if (nocredits || !Common.getIsValidAPIKey()) {
          chrome.runtime.sendMessage({
            cmd: 'new_tab',
            data: 'https://keywordseverywhere.com/ctl/subscriptions'
          });
          return;
        }
        $this.remove();
        $parent.remove();
        createFanOutQueriesWidget('manual');
      }
    };
    Common.renderWidgetTable(rows, params);
  };


  var makeDraggable = function(element, handle) {
    let isDragging = false;
    let currentX;
    let currentY;
    let initialX;
    let initialY;
    let xOffset = 0;
    let yOffset = 0;
    
    // Set title to indicate dragging functionality only
    if (handle) {
      handle.style.cursor = 'move';
      handle.title = 'Drag to move widget';
    }
    
    handle.addEventListener('mousedown', dragStart);
    // the two document listeners exist only while a drag is under way (they used to stay for every widget ever rendered)
    handle.addEventListener('mousedown', function(){
      document.addEventListener('mousemove', drag);
      document.addEventListener('mouseup', dragEnd);
    });
    
    function dragStart(e) {
      // Only allow left mouse button (button 0) for dragging
      if (e.button !== 0) return;
      
      initialX = e.clientX - xOffset;
      initialY = e.clientY - yOffset;
      
      if (e.target === handle) {
        isDragging = true;
      }
    }
    
    function drag(e) {
      if (isDragging) {
        e.preventDefault();
        currentX = e.clientX - initialX;
        currentY = e.clientY - initialY;
        
        xOffset = currentX;
        yOffset = currentY;
        
        setTranslate(currentX, currentY, element);
      }
    }
    
    function setTranslate(xPos, yPos, el) {
      el.style.transform = `translate3d(${xPos}px, ${yPos}px, 0)`;
    }
    
    function dragEnd() {
      initialX = currentX;
      initialY = currentY;
      isDragging = false;
      document.removeEventListener('mousemove', drag);
      document.removeEventListener('mouseup', dragEnd);
    }
  };

  var checkWidgetOverlap = function() {
    if (!fanOutWidget) return false;
    
    const widget = fanOutWidget;
    const widgetRect = widget.getBoundingClientRect();
    const screenWidth = window.innerWidth;
    
    // Check if widget extends beyond screen boundaries
    if (widgetRect.right > screenWidth) {
      return true;
    }
    
    // Find the main content area and assistant message column
    const mainContent = document.querySelector('main');
    if (!mainContent) {
      return false;
    }
    
    const mainRect = mainContent.getBoundingClientRect();
    
    // Find the rightmost edge of the text column (assistant messages)
    let textColumnRightEdge = 0;
    const assistantMessages = document.querySelectorAll('[data-message-author-role="assistant"]');
    
    if (assistantMessages.length > 0) {
      // Find the rightmost edge of all assistant messages
      assistantMessages.forEach(message => {
        const messageRect = message.getBoundingClientRect();
        if (messageRect.right > textColumnRightEdge) {
          textColumnRightEdge = messageRect.right;
        }
      });
    } else {
      // Fallback to main content right edge if no assistant messages found
      textColumnRightEdge = mainRect.right;
    }
    
    
    // Calculate available space on the right
    const availableSpaceRight = screenWidth - textColumnRightEdge;
    const widgetWidth = widgetRect.width;
    
    
    // Check if widget fits in available space on the right
    if (widgetWidth > availableSpaceRight) {
      return true;
    }
    
    // Check if widget overlaps with the text column
    if (widgetRect.left < textColumnRightEdge) {
      return true;
    }
    
    // Check if there's enough buffer space (at least 20px)
    const bufferSpace = 20;
    if (availableSpaceRight < (widgetWidth + bufferSpace)) {
      return true;
    }
    
    return false;
  };

  var toggleWidgetCollapse = function() {
    if (!fanOutWidget) return;
    
    const isCollapsed = fanOutWidget.classList.contains('xt-widget-collapsed');
    const expandButton = fanOutWidget.querySelector('.xt-expand-button');
    
    if (isCollapsed) {
      // Expand widget
      fanOutWidget.classList.remove('xt-widget-collapsed');
      fanOutWidget.dataset.userControlled = 'true';
      if (expandButton) {
        // Update only the text content, not the entire button content
        const textNode = expandButton.childNodes[1]; // Text node comes after the SVG icon
        if (textNode && textNode.nodeType === Node.TEXT_NODE) {
          textNode.textContent = 'Collapse';
        }
        // Update icon to up arrow for collapse
        const svgIcon = expandButton.querySelector('svg');
        if (svgIcon) {
          expandButton.innerHTML = COLLAPSE_SVG_HTML + 'Collapse';
        }
      }
    } else {
      // Collapse widget
      fanOutWidget.classList.add('xt-widget-collapsed');
      fanOutWidget.dataset.userControlled = 'true';
      if (expandButton) {
        // Update only the text content, not the entire button content
        const textNode = expandButton.childNodes[1]; // Text node comes after the SVG icon
        if (textNode && textNode.nodeType === Node.TEXT_NODE) {
          textNode.textContent = 'Expand';
        }
        // Update icon to down arrow for expand
        const svgIcon = expandButton.querySelector('svg');
        if (svgIcon) {
          expandButton.innerHTML = EXPAND_SVG_HTML + 'Expand';
        }
      }
    }
  };

  var clearFanOutQueries = function() {
    fanOutQueries = [];
    if (fanOutWidget) {
      fanOutWidget.remove();
      fanOutWidget = null;
    }
    
    // Reset monitoring state and re-initialize after a delay (the observer is replaced, not added to)
    fanOutCheckedKey = '';
    isMonitoring = false;
    setTimeout(() => {
      initFanOutQueriesMonitoring();
    }, 500);
  };

  var showFanOutQueriesWidgetManually = async function() {
    // Use the direct conversation fetching approach and wait for it to complete
    await checkForFanOutQueriesInConversation(true);
    
    // Now check if queries were found after the async operation completes
    if (fanOutQueries.length === 0) {
        alert("No fan-out queries found in this conversation.");
        return;
    }
    
    showFanOutQueriesWidget();
  };


  let LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 262.77 262.77"><g id="Layer_2" data-name="Layer 2"><g id="Layer_1-2" data-name="Layer 1"><g><circle cx="131.38" cy="131.38" r="126.38" style="fill: none;stroke: #fff;stroke-miterlimit: 10;stroke-width: 10px"/><path d="M109.38,106.42c7.54-9,14-17.2,20.94-25,7.63-8.58,15.73-16.73,23.48-25.2,4.32-4.72,9.2-5.71,14.78-2.85,5.07,2.59,10,5.43,14.34,7.81-12.71,12-24.57,23.42-36.64,34.59-4.92,4.56-5.87,9.38-3.45,15.63,11.36,29.37,23.23,58.47,41.41,84.49.95,1.35,2,2.62,3.47,4.5C180.2,206.74,172,210.94,162.14,211c-1.48,0-3.48-2-4.39-3.54-5-8.63-10.36-17.12-14.36-26.2-6.75-15.37-12.57-31.15-18.78-46.77-1-2.6-2-5.22-3.51-9.14-5.47,8.17-12.51,14.31-12.51,23.93,0,16.81.38,33.63.91,50.44.11,3.63-.92,5.56-4.32,6.67-6.73,2.18-13.44,3.46-20.58,2.12-2.79-.52-3.69-1.83-3.77-4.22-.12-3.32-.23-6.65-.16-10q.93-41.44,1.94-82.89c.08-3.33.33-6.65.56-10,.84-11.8-.41-23.09-6-33.86-3.1-5.92-2.59-6.68,3.77-8.25a151.63,151.63,0,0,1,22.45-4c6.93-.64,7.1-.1,7,6.71-.23,12.48-.62,25-.93,37.44C109.34,101.33,109.38,103.16,109.38,106.42Z" style="fill: #fff"/></g></g></g></svg>`;

  // SVG constants for expand/collapse buttons
  const EXPAND_SVG_HTML = `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6z"/></svg>`;
  const COLLAPSE_SVG_HTML = `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M7.41 15.41 12 10.83l4.59 4.58L18 14l-6-6-6 6z"/></svg>`;

  return {
    init: init,
    getSource: getSource
  };

})();
