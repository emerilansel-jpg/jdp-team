var Tool = (function(){

  var source = 'etsyco';

  var rootSel = '.gnav-search-inner, #gnav-search .wt-menu, #gnav-search .wt-input-btn-group';
  var observer = null;

  var suggestionsTimer = null;
  var cachedSuggestions = {};


  var init = function(){
    initRuntimeMessaging();
    initWindowMessaging();
    injectAjaxBridge();
    setTimeout( function(){
      processPage();
      initSuggestions();
      initURLChangeListener(processPage);
    }, 500 );
  };


  var initWindowMessaging = function(){
    window.addEventListener('message', function(event){
      var payload = event.data || {};
      if (event.origin !== 'https://keywordseverywhere.com' || payload.cmd !== 'xt.resize' || !payload.data || payload.data.source !== 'free_etsy_search_volume') return;
      if (payload.data.height > 0) $('#xt-info iframe').height(payload.data.isEmpty ? 0 : payload.data.height);
    }, false);
  };


  var initRuntimeMessaging = function(){
    chrome.runtime.onMessage.addListener(function(request, sender, sendResponse){
      if (!request || request.cmd !== 'etsy.fetchAutocomplete') return;
      fetchAutocompleteFromPage(request.data || {}).then(function(response){
        sendResponse(response);
      });
      return true;
    });
  };

  var injectAjaxBridge = function(){
    // Firefox (Manifest V2 has no world: MAIN): the page-world script is injected by a script tag; Chrome loads it from the manifest
    if (chrome.runtime.getManifest().manifest_version !== 2) return;
    if (window.__KE_ETSY_AJAX_BRIDGE__) return;
    window.__KE_ETSY_AJAX_BRIDGE__ = true;
    let head = document.head || document.documentElement;
    let script = document.createElement('script');
    script.src = chrome.runtime.getURL('js/cs-etsy-ajax.js');
    script.async = false;
    head.append(script);
  };


  var initSuggestions = function(){
    var timer = setInterval(function(){
      if (!observer) {
        var node = findSuggestionsRoot();
        if (node) {
          clearInterval(timer);
          initMutationObserver(node);
          if (observer) watchSuggestionsRoot(node);   // R44
        }
      }
    }, 500);
  };


  // The site may replace the autocomplete root: the observer then sat on a detached element and the new root got no
  // figures (reviewer round 1, R44). A second, light observer watches the direct children of the root's ancestors
  // (a removal of the root or of any wrapper above it shows there, nothing else does) and looks for the root again
  // only when the one in use has left the page. No polling.
  var suggestionsRoot = null;
  var rootWatcher = null;
  var findSuggestionsRoot = function(){
    return $('#search-suggestions, [data-id="search-suggestions"]')[0];
  };
  var watchSuggestionsRoot = function(node){
    suggestionsRoot = node;
    if (rootWatcher) rootWatcher.disconnect();
    var watcher = rootWatcher = new MutationObserver(function(){
      if (watcher !== rootWatcher) return;
      if (suggestionsRoot && suggestionsRoot.isConnected) return;
      var fresh = findSuggestionsRoot();
      if (fresh) {
        initMutationObserver(fresh);   // disconnects the old observer
        watchSuggestionsRoot(fresh);
      }
      else if (suggestionsRoot) {
        // gone and its successor not there yet: the page is watched as a whole until it comes, then narrowly again
        suggestionsRoot = null;
        if (observer) observer.disconnect();
        watcher.disconnect();
        watcher.observe(document.body, {childList: true, subtree: true});
      }
    });
    for (var el = node.parentNode; el && el.nodeType === 1; el = el.parentNode) {
      watcher.observe(el, {childList: true});
    }
  };


  var processPage = function(){
    var query = getQuery();
    query = Common.cleanKeyword(query);
    if (!query) {
      return;
    }
    if (!document.location.pathname.match(/\/search/)) return;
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
    var query = $('input#search-query, [data-id="search-query"]').val();
    return $.trim(query);
  };


  var renderFreeSearchVolume = function(){
    var $node = $('#xt-info');
    if (!$node.length) {
      $node = $('<div/>', {class: 'xt-etsy-query'}).attr('id', 'xt-info');
      if (!$(rootSel)[0]) return;   // the header is not there: no line, no throw
      $node.insertAfter($(rootSel)).css('margin-left', ($(rootSel).position() || {left: 0}).left);
    }
    $node.html(Common.renderIframeHTML({
      query: '',
      settingEnabled: true,
      iframeSrcParam: 'free_etsy_search_volume'
    }));
  };


  var processKeywords = function( keywords, table ){
    Common.processKeywords({
        keywords: Object.keys( keywords ),
        tableNode: table,
        src: source
      },
      function(json){
        processRelatedSearchResponse( json, keywords );
      }
    );
  };


  var processQueryResponse = function( json ){
    var data;
    if (json.data) data = json.data[0];
    var settings = Starter.getSettings();
    var $node = $('#xt-info');
    if (!$node.length) {
      $node = $('<div/>', {
          class: 'xt-etsy-query'
        })
        .attr('id', 'xt-info');
      if (!$(rootSel)[0]) return;   // the header is not there: no line, no throw
      $node
        .insertAfter( $(rootSel) )
        .css('margin-left', ($(rootSel).position() || {left: 0}).left);
    }
    if (!data) {
      if (!Common.hasVolumes()) {
        var html = Common.renderIframeHTML({
          query: getQuery(),
          settingEnabled: true,
          iframeSrcParam: 'free_etsy_search_volume'
        });
        $node.html(html);
      }
      else Common.processEmptyData(json, $node);
      return;
    }
    else {
      if(data.vol != '-') {
        Common.addKeywords(data.keyword);
        var html = Common.getResultLineHTML(data);
        html = Common.appendStar(html, data);
        html = Common.appendKeg(html, json, data);
        if (settings.showAutocompleteButton) {
          html = Common.appendLTKBtn(html, {
            query: getQuery(),
            title: 'Find Etsy keywords for',
            service: 'etsy'
          });
        }
        $node.html(html);
        var color = Common.highlight(data);
        if (color) {
          $node.addClass('xt-highlight');
          var fontColor = getContrastYIQ(color.replace('#', ''));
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


  var getContrastYIQ = function(hexcolor){
    var r = parseInt(hexcolor.substr(0,2),16);
    var g = parseInt(hexcolor.substr(2,2),16);
    var b = parseInt(hexcolor.substr(4,2),16);
    var yiq = ((r*299)+(g*587)+(b*114))/1000;
    return (yiq >= 128) ? 'black' : 'white';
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


  var initMutationObserver = function( target ){
    var settings = Starter.getSettings();
    if (!settings.showMetricsForSuggestions) return;
    if (!target) return;
    if (observer) observer.disconnect();
    observer = new MutationObserver(function(mutations) {
      mutations.forEach(function(mutation) {
        if (mutation.type === 'childList') {
          if (!mutation.addedNodes.length) return;
          processChildList(mutation.addedNodes);
        }
      });
    });

    var config = { subtree: true, childList: true, characterData: true };
    observer.observe(target, config);
  };


  var processChildList = function(children){
    for (var i = 0, len = children.length; i < len; i++) {
      var node = children[i];
      var $node = $(node);
      if ($node.find('.as-rich')[0]) {
        processSuggestion(node);
      }
    }
  };


  var processSuggestion = function(node){
    var $node = $(node);
    var suggestionsList = {};
    $node.find('.as-rich .as-suggestion').map(function(i, item){
      var keyword = Common.cleanKeyword( $.trim(item.textContent) );
      suggestionsList[keyword] = item;
    });
    if (suggestionsTimer) clearTimeout(suggestionsTimer);
    suggestionsTimer = setTimeout(function(){
      processSuggestionsList(suggestionsList);
    }, 1000);
  };


  var processSuggestionsList = function(list){
    var key = Object.keys(list).join('');
    if (cachedSuggestions[key]) {
      processSuggestionsListResponse(cachedSuggestions[key], list);
      return;
    }
    Common.processKeywords({
        keywords: Object.keys( list ),
        tableNode: {},
        src: source
      },
      function(json){
        processSuggestionsListResponse( json, list );
        cachedSuggestions[key] = json;
      }
    );
  };


  var processSuggestionsListResponse = function(json, keywords){
    var data = json.data;
    for (var key in data) {
      var item = data[key];
      var node = keywords[ item.keyword ];
      var $node = $(node);
      $node.find('.xt-suggestions-search').remove();
      // the block is put beside the suggestion, in its parent: the one this suggestion got before is removed there
      // (a reused row collected one block per answer; reviewer round 1, R41). Only its own block: the parent may hold
      // other suggestions
      if (node && node.__xtSgBlock) $(node.__xtSgBlock).remove();
      var $span = $('<span/>').addClass('xt-suggestions-search xt-sg');   // 12.0.0: the column block (style.css "THE OTHER SITES")
      if (item.vol != '-' && item.vol != '0') {
        var html = Common.getResultBlockHTML(item);
        var color = Common.highlight(item);
        if (color) {
          $span.addClass('xt-highlight');
          $span.css({background: color});
        }
        // html = Common.appendStar(html, item);
        // html = Common.appendKeg(html, json, item);
        $span.html(html);
      }
      else $span.addClass('xt-sg-empty');
      $node.parent().addClass('xt-etsy-parent').append( $span );
      if (node) node.__xtSgBlock = $span[0];
      var filename = document.location.host.replace('www.', '') + '-' + getQuery() + '.csv';
      Common.addCopyExportButtons($('[data-id="search-suggestions"]'), data, filename);
    }
    alignSuggestionBlocks();
  };


  /**
   * the figure blocks at the right edge of the dropdown, in one column (owner 2026-11-11: they sat right after each
   * suggestion's text). Etsy's rows are as wide as their text, so a "margin-left: auto" has nothing to push against:
   * the distance to the dropdown's right edge is measured and set as the block's left margin.
   */
  var alignSuggestionBlocks = function(){
    var root = $('[data-id="search-suggestions"]')[0] || findSuggestionsRoot();
    if (!root || !root.getBoundingClientRect) return;
    var blocks = root.querySelectorAll('.xt-suggestions-search.xt-sg:not(.xt-sg-empty)');
    var i;
    for (i = 0; i < blocks.length; i++) blocks[i].style.removeProperty('margin-left');
    var edge = root.getBoundingClientRect().right - 18;   // the dropdown's own side padding
    for (i = 0; i < blocks.length; i++) {
      var gap = edge - blocks[i].getBoundingClientRect().right;
      if (gap > 1) blocks[i].style.setProperty('margin-left', Math.floor(gap) + 'px', 'important');
    }
  };


  var getSource = function(){
    return source;
  };


  var fetchAutocompleteFromPage = function(params){
    return new Promise(function(resolve){
      var requestId = 'xt_etsy_' + Date.now() + '_' + Math.random().toString(36).slice(2);
      var done = false;
      var finish = function(answer){
        if (done) return;
        done = true;
        clearTimeout(timer);
        window.removeEventListener('xt-etsy-autocomplete-response', handler);
        resolve(answer);
      };
      var handler = function(event){
        var detail = event.detail;
        if (typeof detail === 'string') { try { detail = JSON.parse(detail); } catch (e) { detail = null; } }
        if (!detail || detail.requestId !== requestId) return;
        finish(detail.response || {error: true, data: 'Empty Etsy response'});
      };
      // no answer in five seconds (the page script is missing or blocked): the background then asks Etsy itself
      var timer = setTimeout(function(){ finish({error: true, data: 'The Etsy page did not answer'}); }, 5000);
      window.addEventListener('xt-etsy-autocomplete-response', handler);
      // as a JSON string: Firefox does not let page code read an object a content script made (2026-11-10 review, H24)
      window.dispatchEvent(new CustomEvent('xt-etsy-autocomplete-request', {
        detail: JSON.stringify({
          requestId: requestId,
          query: params.query || '',
          previousQuery: params.previousQuery || getQuery() || '',
          pathname: params.pathname || document.location.pathname || '/search'
        })
      }));
    });
  };


  return {
    init: init,
    getSource: getSource
  };

})();
