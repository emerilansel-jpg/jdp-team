var Tool = (function(){

  var source = 'reddit';
  var COMMENTS_TEXT_LIMIT = 30000;

  var rootSel = 'reddit-search-large';
  var observerTarget = 'reddit-search-large';
  var observer = null;

  var processSuggestionsTimer = null;
  var pageLoadingTimer = null;
  var isPageLoading = false;


  var init = function(){
    initWindowMessaging();
    initPage();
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
        var selector = source === 'free_reddit_search_volume' ? '#xt-info' : '.xt-widget-iframe';
        if (!selector) return;
        if (height <= 0) return;
        $(selector + ' iframe').height(height);
      }
    }, false);
  };


  var initPage = function(){
    checkTarget();
    setTimeout(function(){
      checkPost();
    }, 1000);
    var timer = setInterval(function(){
      var found = checkTarget();
      if (found) clearInterval(timer);
    }, 500);
    initURLChangeListener(function(url){
      isPageLoading = true;
      waitForPageLoad(function(){
        processPage();
        checkTarget();
        checkPost();
        isPageLoading = false;
      });
    });
    processPage();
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


  var waitForPageLoad = function(callback){
    if (pageLoadingTimer) clearTimeout(pageLoadingTimer);
    
    var checkLoading = function(){
      var navIndicator = document.querySelector('navigation-indicator');
      if (navIndicator && navIndicator.shadowRoot) {
        var loadingBar = navIndicator.shadowRoot.querySelector('.bar.bg-global-orangered.transition-transform.animating-in');
        if (loadingBar) {
          // Still loading, check again in 100ms
          pageLoadingTimer = setTimeout(checkLoading, 100);
          return;
        }
      }
      // Loading complete, wait a bit more for content to settle
      pageLoadingTimer = setTimeout(callback, 500);
    };
    
    checkLoading();
  };


  var isCommentsLoading = function(){
    var loadingElement = document.querySelector('shreddit-loading');
    return loadingElement !== null;
  };


  var isDarkMode = function(){
    var html = document.documentElement;
    if (!html) return false;
    if (html.classList.contains('theme-dark')) return true;
    if (html.getAttribute('theme') === 'dark') return true;
    if (document.body && document.body.classList.contains('theme-dark')) return true;
    return false;
  };


  var processPage = function(){
    var query = getQuery();
    query = Common.cleanKeyword(query);
    if (!query) {
      $('#xt-info').remove();   // no search on this page: the last search's line goes
      return;
    }
    chrome.runtime.sendMessage({
      cmd: 'api.getKeywordData',
      data: {
        keywords: [query],
        src: source
      }
    }, function( json ){
      processQueryResponse( json );
    });
  };


  var getQuery = function(){
    return $.trim($('input[name="q"]').val());
  };


  var renderFreeSearchVolume = function(){
    var $node = $('#xt-info');
    if (!$node.length) {
      $node = $('<div/>', {class: 'xt-reddit-query'}).attr('id', 'xt-info');
      $node.insertAfter($(rootSel));
    }
    $node.html(Common.renderIframeHTML({
      query: '',
      settingEnabled: true,
      darkMode: isDarkMode(),
      iframeSrcParam: 'free_reddit_search_volume'
    }));
  };


  var checkPost = function(){
    if (document.location.href.indexOf('/comments/') !== -1) {
      renderSummarizeWidget();
    }
  };


  var processQueryResponse = function( json ){
    var data;
    var settings = Starter.getSettings();
    if (json.error && Common.hasVolumes()) {
      return;
    }
    if (json.data) data = json.data[0];
    var $node = $('#xt-info');
    if (!$node.length) {
      $node = $('<div/>', {
          class: 'xt-reddit-query'
        })
        .attr('id', 'xt-info');
      $node
        .insertAfter( $(rootSel) );
    }
    if (!data) {
      if (!Common.hasVolumes()) {
        $node.html(Common.renderIframeHTML({
          query: getQuery(),
          settingEnabled: true,
          darkMode: isDarkMode(),
          iframeSrcParam: 'free_reddit_search_volume'
        }));
        // if (settings.showAutocompleteButton) {
        //   var html = Common.appendLTKBtn('', {
        //     query: getQuery(),
        //     title: 'Find Reddit keywords for',
        //     service: source
        //   });
        //   $node.html(html);
        // }
      }
      else Common.processEmptyData(json, $node);
      return;
    }
    else {
      if(data.vol != '-') {
        Common.addKeywords(data.keyword);
        var html = Common.getResultLineHTML(data, {darkMode: true});
        html = Common.appendStar(html, data);
        html = Common.appendKeg(html, json, data);
        var settings = Starter.getSettings();
        // if (settings.showAutocompleteButton) {
        //   html = Common.appendLTKBtn(html, {
        //     query: getQuery(),
        //     service: 'amazon',
        //     title: 'Find Amazon keywords for',
        //     tld: getTLD()
        //   });
        // }
        $node.html(html);
        var color = Common.highlight(data);
        if (color) {
          $node.addClass('xt-highlight');
          var fontColor = Common.getContrastYIQ(color);   // this bundle had no such function (a ReferenceError; review M84)
          $node.css({
            background: color,
            color: fontColor
          });
        }
      }
      else {
        $node.html('');
      }
    }
  };


  var checkTarget = function(){
    var $target = $( observerTarget );
    if (!$target.length) return;
    if (!$target[0].shadowRoot) return;
    attachSuggestionStyle( $target[0].shadowRoot );
    initMutationObserver( $target[0].shadowRoot );
    return true;
  };


  var initMutationObserver = function( target ){
    if (observer) observer.disconnect();
    observer = new MutationObserver(function(mutations) {
      mutations.forEach(function(mutation) {
        if (mutation.type === 'childList') {
          processChildList(mutation.addedNodes);
        }
      });
      // the open dropdown grows the search element and pushes the query line under the panel, over the page (owner
      // 2026-11-09): the line hides while suggestions are shown
      var open = !!(target.querySelector && target.querySelector('[data-testid="search-sdui-query-autocomplete"]'));
      $('#xt-info').toggleClass('xt-hidden', open);
    });

    var config = { subtree: true, childList: true, characterData: true };
    observer.observe(target, config);
  };


  // the suggestion rows live in the search box's shadow root, where the page stylesheet does not reach (attachCssLink
  // was never called, and the whole sheet is not web-accessible): the column block's rules go in as a style element,
  // theme-proof through currentColor (owner 2026-11-09)
  var SUGGESTION_CSS = [
    '.xt-reddit-line.xt-sg { display: inline-grid; grid-template-columns: 72px 44px 34px 44px; grid-auto-columns: max-content; grid-auto-flow: column; align-items: center; justify-items: end; gap: 0 8px; margin: 0 0 0 auto; padding: 0 0 0 12px; align-self: center; flex: none; font: 400 12px/20px "Reddit Sans", -apple-system, "Segoe UI", Roboto, sans-serif; color: inherit; opacity: .85; white-space: nowrap; }',
    '.xt-reddit-line.xt-sg.xt-sg-empty { display: none; }',
    '.xt-reddit-line.xt-sg .xt-sg-v { font-weight: 700; opacity: 1; }',
    '.xt-reddit-line.xt-sg .xt-sg-v small { font-size: 11px; font-weight: 400; opacity: .8; }',
    '.xt-reddit-line.xt-sg .xt-sg-t { display: inline-flex; align-items: center; height: 14px; }',
    '.xt-reddit-line.xt-sg .xt-trend-img { display: block; height: 12px; width: auto; }',
    '.xt-reddit-line.xt-sg.xt-highlight { padding-right: 8px; border-radius: 10px; }'
  ].join('\n');
  function attachSuggestionStyle(sr) {
    if (sr.querySelector('style[data-xt="suggestions"]')) return;
    var style = document.createElement('style');
    style.setAttribute('data-xt', 'suggestions');
    style.textContent = SUGGESTION_CSS;
    sr.prepend(style);
  }

  function attachCssLink(sr) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = chrome.runtime.getURL('css/style.css');
    sr.prepend(link);
  }


  var processChildList = function(children){
    // the "metrics for suggestions" setting, as on the other sites; the observer itself stays for the query line
    // (reviewer round 1, R43)
    if (!Starter.getSettings().showMetricsForSuggestions) return;
    var sel = '[data-testid="search-sdui-query-autocomplete"]';
    for (var i = 0, len = children.length; i < len; i++) {
      var node = children[i];
      if (node.nodeType !== Node.ELEMENT_NODE) continue;
      // a row inserted by itself, not inside a wrapper, counts too (reviewer round 1, R42)
      var item = node.matches(sel) ? node : node.querySelector(sel);
      if (item) {
        if (processSuggestionsTimer) clearTimeout(processSuggestionsTimer);
        processSuggestionsTimer = setTimeout(function(){
          processSuggestions();
        }, 150);   // one lookup per dropdown render (without a delay two batches sent the same lookup twice)
        // keywordsList.push({
        //   keyword: item.dataset.label,
        //   node: item
        // });
      }
    }
  };


  var processSuggestions = function(){
    if (!Starter.getSettings().showMetricsForSuggestions) return;   // switched off while the lookup waited (R43)
    var keywordsList = [];
    var shadowRoot = $(observerTarget)[0].shadowRoot;
    var list = $(shadowRoot).find('[data-testid="search-sdui-query-autocomplete"]');
    for (var i = 0, len = list.length; i < len; i++) {
      var keyword = Common.cleanKeyword( list[i].dataset.label );
      keywordsList.push({
        keyword: keyword,
        node: list[i]
      });
    }
    processKeywords( keywordsList, null );
  };


  var processKeywords = function( keywordsList, table ){
    var keywords = {};
    for (var i = 0, len = keywordsList.length; i < len; i++) {
      keywords[ keywordsList[i].keyword ] = '';
    }
    Common.processKeywords({
        keywords: Object.keys( keywords ),
        tableNode: table,
        src: source
      },
      function(json){
        processJSON( json, keywordsList );
      }
    );
    Starter.addSettingsButton();   // the page's click handlers are bound once at start (they were bound again with every dropdown)
  };


  var processJSON = function( json, keywordsList ){
    var data = json.data;
    var dataByKeyword = {};
    for (var key in data) {
      var item = data[key];
      dataByKeyword[ item.keyword ] = item;
    }
    for (var i = 0, len = keywordsList.length; i < len; i++) {
      var keyword = keywordsList[i].keyword;
      var item = dataByKeyword[keyword];
      if ( item ) {
        var title = Common.getResultBlockHTML(item);   // 12.0.0: the column block, no brackets (mockup site-reddit.html)
        var color = Common.highlight(item);
        if (!$.trim(title)) continue;   // no figures (a free account, a keyword without data): no empty 230 px block (review M85)
        var $res = $('<span>')
          .addClass('xt-reddit-line xt-sg')
          .html(title);
        if (color) {
          $res.addClass('xt-highlight');
          $res.css('background', color);
        }
        Common.addKeywords(keyword, item);
        var $node = $( keywordsList[i].node );
        if (!$node.find('.xt-reddit-line')[0]) {
          var $titleHTML = $('<div/>');
          $('<div/>').html(title).appendTo($titleHTML);
          // the link is a flex row (justify-between): the block goes last in it, at the right edge; inside the first
          // child (icon + text, shrink-to-content) it sat right after the keyword (owner's markup 2026-11-09)
          var $link = $node.find('a[role=menuitem]').first();
          if (!$link[0]) $link = $node.find('a').first();
          $link.append( $res );
        }
      }
    }
  };


  const renderSummarizeWidget = function(data){
    let html = '';
    let settings = Starter.getSettings();
    let darkMode = isDarkMode();
    var buttons =`
      <div class="xt-reddit-buttons-grid">
        <a class="xt-reddit-summarize-run-btn xt-ke-btn" data-url="https://chatgpt.com">${SVGIcons.chatgpt} ChatGPT</a>
        <a class="xt-reddit-summarize-run-btn xt-ke-btn" data-url="https://claude.ai/chats">${SVGIcons.claude} Claude</a>
        <a class="xt-reddit-summarize-run-btn xt-ke-btn" data-url="https://gemini.google.com">${SVGIcons.gemini} Gemini</a>
        <a class="xt-reddit-summarize-run-btn xt-ke-btn" data-url="https://chat.deepseek.com">${SVGIcons.deepseek} Deepseek</a>
      </div>
      `;
    html += `<div class="xt-ke-row">
      <div>
        <h3><img src="${chrome.runtime.getURL('/img/icon24.png')}" width="24" height="24"> Summarize Thread</h3>
      </div>
      <div id="xt-reddit-summarize-buttons">
      ${buttons}
      </div>
    `;
    html += Common.renderIframeHTML({
      query: '', //data.query,
      settingEnabled: true,
      darkMode: darkMode,
      iframeSrcParam: 'reddit'
    });
    let params = {
      parentSelector: '#right-sidebar-contents',
      addMethod: 'prependTo',
      rootId:'xt-reddit-root',
      html: html,
      service: 'reddit',
      onAdded: function($root){
        $root.addClass('xt-reddit-root');
        var sidebarAside = document.querySelector('#right-sidebar-contents faceplate-partial aside');
        if (sidebarAside && sidebarAside.className) {
          $root.addClass(sidebarAside.className);
        } else {
          $root.addClass('bg-neutral-background-weak');
        }
      },
      onReady: function($root){
        matchSidebarCard($root[0]);
        setTimeout(function(){ matchSidebarCard($root[0]); }, 1500);   // the community's card (and its theme colours) can arrive after ours
      }
    };
    let $root = Common.renderGenericWidget(params);
    $root.find('.xt-ke-btn').click(function(e){
      e.preventDefault();
      runSummarize(this.dataset.url);
    });
  };


  /**
   * the card takes the look of the community's own sidebar card (owner 2026-11-11): each subreddit themes its sidebar
   * (background, text colour, corners), so the values are read from the page's card and set on ours
   */
  const matchSidebarCard = function(root){
    if (!root || !root.isConnected) return;
    var side = document.querySelector('#right-sidebar-contents');
    if (!side) return;
    var visible = function(c){ return c && c !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(c); };
    var ref = null, bg = '';
    var list = side.querySelectorAll('aside, [class*="rounded"], shreddit-subreddit-header, div');
    for (var i = 0; i < list.length && i < 400; i++) {
      var el = list[i];
      if (root.contains(el) || el.contains(root) || el.offsetHeight < 60) continue;
      var st = getComputedStyle(el);
      if (visible(st.backgroundColor)) { ref = el; bg = st.backgroundColor; break; }
    }
    if (!ref) return;
    var cs = getComputedStyle(ref);
    root.style.setProperty('background-color', bg, 'important');
    root.style.setProperty('color', cs.color, 'important');
    root.style.setProperty('--ke-text', cs.color);
    root.style.setProperty('--ke-bg', bg);
    if (parseFloat(cs.borderTopLeftRadius) > 0) root.style.setProperty('border-radius', cs.borderTopLeftRadius, 'important');
    if (parseFloat(cs.borderTopWidth) > 0) root.style.setProperty('border', cs.borderTopWidth + ' ' + cs.borderTopStyle + ' ' + cs.borderTopColor, 'important');
    else root.style.setProperty('border', '0', 'important');
    root.classList.add('xt-reddit-matched');
  };


  const runSummarize = async function(url){
    // Check if page is still loading
    if (isPageLoading) {
      alert('Page is still loading. Please wait for the page to finish loading before running AI analysis.');
      return;
    }
    
    // Check if comments are still loading
    if (isCommentsLoading()) {
      alert('Comments are still loading. Please wait for comments to finish loading before running AI analysis.');
      return;
    }
    
    const template = await getSummarizePromptTemplate();
    const data = prepareSummarizeTemplateData();
    if (!template || !template.prompt) { Common.notify('Keywords Everywhere could not load the prompt template. Please try again in a minute.'); return; }
    const prompt = generatePrompt(template.prompt, data);
    chrome.runtime.sendMessage({
      cmd: 'prompt_pending.set',
      data: {
        url: url,
        prompt: prompt
      }
    }, function(){});
  };


  const getSummarizePromptTemplate = function(id){
    return new Promise(function(resolve){
      chrome.runtime.sendMessage({
        cmd: 'api.openAIFetchKEPrompt',
        data: {id: 'redditsummarizethread'}
      }, function(response){
        if (response && response.prompt) resolve(response);
        else {
          resolve(response);
        }
      });
    })
  };


  const prepareSummarizeTemplateData = function(){
    var $postNode = $('shreddit-post');
    var $commentTree = $('#comment-tree');
    var $comments = $('shreddit-comment');

    var title = $postNode.attr('post-title') || '';
    var textBody = $('shreddit-post-text-body').text().replace(/\s+/g, ' ').trim();;
    title = title.substr(0, 80);

    var comments = [];
    var currentLength = 0;
    
    $comments.map(function(i, item){
      var $item = $(item);
      var depth = parseInt( $item.attr('depth') ) || 0;
      var depthStr = ">".repeat(depth + 1);
      var url = $item.attr('permalink');
      var author = $item.attr('author');
      // the comment's OWN body: .find() also returned the bodies of every reply nested inside it, so replies were
      // repeated under the parent's name (2026-11-10 review, M86)
      var $body = $item.children('[slot=comment]');
      if (!$body[0]) $body = $item.find('[slot=comment]').first();
      var text = $body.text().replace(/\s+/g, ' ').trim();
      var commentLine = `${depthStr} [${url}] ${author}: ${text}`;
      
      // Check if adding this comment would exceed the limit
      if (currentLength + commentLine.length + 1 <= COMMENTS_TEXT_LIMIT) { // +1 for newline
        comments.push(commentLine);
        currentLength += commentLine.length + 1;
      }
    });
    var commentsText = comments.join('\n');

    return {
      reddit_thread_title: title,
      reddit_thread_comments: commentsText
    };
  };


  const generatePrompt = function(template, data){
    return Common.fillTemplate(template, data);
  };


  var getSource = function(){
    return source;
  };


  return {
    init: init,
    getSource: getSource
  };


})();
