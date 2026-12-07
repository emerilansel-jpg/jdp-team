var Tool = (function(){

  var source = 'ebayco';

  var rootSel = '#gh-f';

  var observer;
  var suggestionsTimer;
  var suggestionsList = {};
  var cachedSuggestions = {};


  var init = function(){
    initWindowMessaging();
    $('body').addClass('xt-' + source);
    setTimeout( function(){
      processPage();
      initSuggestions();
    }, 500 );
    initURLChangeListener(function(url){
      setTimeout( function(){
        processPage();
      }, 500 );
    });
  };


  var initWindowMessaging = function(){
    window.addEventListener('message', function(event){
      var payload = event.data || {};
      if (event.origin !== 'https://keywordseverywhere.com' || payload.cmd !== 'xt.resize' || !payload.data || payload.data.source !== 'free_ebay_search_volume') return;
      if (payload.data.height > 0) $('#xt-info iframe').height(payload.data.isEmpty ? 0 : payload.data.height);
    }, false);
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
    return $('#ebay-autocomplete, .ui-autocomplete')[0];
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
    if (!document.location.pathname.match(/\/sch\//)) return;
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
    var query = $.trim( $('#gh-ac').val() );
    return query;
  };


  var renderFreeSearchVolume = function(){
    var $node = $('#xt-info');
    if (!$node.length) {
      $node = $('<div/>', {class: 'xt-ebay-query'}).attr('id', 'xt-info');
      insertQueryWidget($node);
    }
    $node.html(Common.renderIframeHTML({
      query: '',
      settingEnabled: true,
      iframeSrcParam: 'free_ebay_search_volume'
    }));
  };


  var insertQueryWidget = function($node){
    var $relatedSearchesRoot = $('.srp-main-above-river--top').first();
    if ($relatedSearchesRoot.length) $node.insertBefore($relatedSearchesRoot);
    else $node.insertAfter($(rootSel));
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
    var $node = $('#xt-info');
    var settings = Starter.getSettings();
    if (!$node.length) {
      $node = $('<div/>', {
          class: 'xt-ebay-query'
        })
        .attr('id', 'xt-info');
      insertQueryWidget($node);
    }
    if (!data) {
      if (!Common.hasVolumes()) {
        var html = Common.renderIframeHTML({
          query: getQuery(),
          settingEnabled: true,
          iframeSrcParam: 'free_ebay_search_volume'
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
            title: 'Find Ebay keywords for',
            service: 'ebay'
          });
        }
        $node.html(html);
        var color = Common.highlight(data);
        if (color) {
          $node.addClass('xt-highlight');
          $node.css({background: color});
        }
      }
      else {
        $node.html('');
      }
    }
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
      if (!node || node.nodeType !== 1) continue;   // text nodes have no id or dataset (review M88)
      var $node = $(node);
      if ($node.attr('role') === 'presentation') {
        processSuggestion(node);
      }
      else if (node.id.startsWith('ebay-ac-suggestion') || node.dataset.type === 'AC_SUGGESTION') {
        processSuggestion(node);
      }
      else {
        var list = $node.find('ul[role=listbox]')[0];
        if (list) {
          $(list).find('li div[role=option]').map(function(i, node){
            processSuggestion(node);
          });
        }
      }
    }
  };


  var processSuggestion = function(node){
    var $node = $(node);
    var option = $node.find('.ghAC_sugg')[0];
    if (!option) option = $node.find('.ebay-autocomplete-suggestion')[0];   // an element or nothing (an empty jQuery object counted as found)
    if (!option) return;
    if (!suggestionsTimer) suggestionsList = {};
    var $option = $(option);
    var keyword = $(option).text().trim();
    if ($option.find('i')[0]) keyword = keyword.replace(/\s+–\s+.*$/, '');
    if (!keyword) return;   // a row without text is not a suggestion
    suggestionsList[keyword] = option;
    if (suggestionsTimer) clearTimeout(suggestionsTimer);
    suggestionsTimer = setTimeout(function(){
      processSuggestionsList();
    }, 100);
  };


  var processSuggestionsList = function(){
    var list = $.extend({}, suggestionsList);
    var key = Object.keys(list).join('');
    suggestionsTimer = null;   // before the cache test: the next dropdown starts a new list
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
      $node.addClass('xt-ebay-row').append( $span );   // on the row, at its right edge (it sat inside the text element: owner 2026-11-08)
    }
    var $parent = $('[role="listbox"]');
    var filename = document.location.host.replace('www.', '') + '-' + getQuery() + '.csv';
    Common.addCopyExportButtons($parent, data, filename);
  };


  var getSource = function(){
    return source;
  };


  return {
    init: init,
    getSource: getSource
  };

})();
