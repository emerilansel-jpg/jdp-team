var Tool = (function(){

  var source = 'amazon';

  var rootSel = '#nav-search';
  var observer = null;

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
      if (event.origin !== 'https://keywordseverywhere.com' || payload.cmd !== 'xt.resize' || !payload.data || payload.data.source !== 'free_amazon_search_volume') return;
      if (payload.data.height > 0) $('#xt-info iframe').height(payload.data.isEmpty ? 0 : payload.data.height);
      fitHeaderSoon();
    }, false);
    window.addEventListener('resize', fitHeaderSoon, false);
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
    return $('#nav-flyout-searchAjax')[0];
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
    if (!document.location.pathname.match(/(\/s(\/|$)|gp\/search)/)) return;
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
    return $.trim($('input[name="field-keywords"]').val());
  };


  var getTLD = function(){
    let tld = document.location.host.replace('www.', '').replace('amazon.', '').replace('smile.', '');
    return tld;
  };


  var renderFreeSearchVolume = function(){
    var $node = $('#xt-info');
    if (!$node.length) {
      $node = $('<div/>', {
          class: 'xt-amazon-query'
        })
        .attr('id', 'xt-info');
      $node.insertAfter( $(rootSel) );
      $('#nav-search').addClass('xt-amazon-h');
    }
    alignQueryWidget($node);
    $node.html(Common.renderIframeHTML({
      query: '',
      settingEnabled: true,
      iframeSrcParam: 'free_amazon_search_volume'
    }));
    fitHeaderSoon();
  };


  // HEADERS WE HAVE NOT SEEN (Amazon Business: a light bar of a fixed height; the reviewer's report of 2026-11-18, not
  // reproducible here). Nothing is matched by selector: the line's own surroundings are MEASURED. On the consumer
  // header neither check finds anything to do (the bar is dark and style.css makes its room).
  // 1. The colour behind the line: the first ancestor with a painted background. Light = the dark text set.
  var headerIsLight = function(node){
    for (var el = node; el && el.nodeType === 1 && el !== document.documentElement; el = el.parentElement) {
      if (el.id === 'xt-info') continue;
      var m = (getComputedStyle(el).backgroundColor || '').match(/[\d.]+/g);
      if (!m || m.length < 3) continue;
      if (m.length > 3 && parseFloat(m[3]) < 0.5) continue;   // transparent: look further up
      return (0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]) > 150;
    }
    return false;
  };
  // 2. Room: every ancestor up to the header whose box ends above the line's lower edge is given the missing height
  // (min-height wins over a fixed height), so the line no longer lies over the menu row under the bar.
  var fitHeader = function(){
    var node = document.getElementById('xt-info');
    if (!node || !node.isConnected) return;
    node.classList.toggle('xt-amazon-light', headerIsLight(node.parentElement));
    var rect = node.getBoundingClientRect();
    if (rect.height < 4) return;
    var top = document.getElementById('navbar') || document.querySelector('header');
    for (var el = node.parentElement; el && el !== document.body && el.nodeType === 1; el = el.parentElement) {
      var r = el.getBoundingClientRect();
      var missing = node.getBoundingClientRect().bottom - r.bottom;
      if (missing > 1 && missing < 80) {
        el.style.setProperty('min-height', Math.ceil(r.height + missing) + 'px', 'important');
      }
      if (el === top) break;
    }
  };
  var fitTimer = null;
  var fitHeaderSoon = function(){
    fitHeader();
    clearTimeout(fitTimer);
    fitTimer = setTimeout(fitHeader, 600);   // once more when the header and the line have settled
  };


  var alignQueryWidget = function($node){
    var $searchBox = $('#nav-search-bar-form');
    if (!$searchBox.length) $searchBox = $('input[name="field-keywords"]');
    if (!$searchBox.length || !$node.length) return;
    var offset = $searchBox.offset().left - $node.offset().left;
    var marginLeft = parseFloat($node.css('margin-left')) || 0;
    $node.css({
      'margin-left': marginLeft + offset,
      width: $searchBox.outerWidth()
    });
  };


  var processQueryResponse = function( json ){
    var data;
    var settings = Starter.getSettings();
    if (json.data) data = json.data[0];
    var showFreeWidget = !Common.hasVolumes() && !data;
    if (json.error && !showFreeWidget) {
      return;
    }
    var $node = $('#xt-info');
    if (!$node.length) {
      $node = $('<div/>', {
          class: 'xt-amazon-query'
        })
        .attr('id', 'xt-info');
      $node
        .insertAfter( $(rootSel) );
        // .css('margin-left', $(rootSel).position().left);
      $('#nav-search').addClass('xt-amazon-h');
    }
    alignQueryWidget($node);
    if (showFreeWidget) {
      var html = Common.renderIframeHTML({
        query: getQuery(),
        settingEnabled: true,
        iframeSrcParam: 'free_amazon_search_volume'
      });
      $node.html(html);
      fitHeaderSoon();
      return;
    }
    if (!data) {
      Common.processEmptyData(json, $node);
      fitHeaderSoon();
      return;
    }
    else {
      if(data.vol != '-') {
        Common.addKeywords(data.keyword);
        var html = Common.getResultLineHTML(data, {darkMode: !headerIsLight($node[0].parentElement)});   // the trend bars' colour
        html = Common.appendStar(html, data);
        html = Common.appendKeg(html, json, data);
        var settings = Starter.getSettings();
        if (settings.showAutocompleteButton) {
          html = Common.appendLTKBtn(html, {
            query: getQuery(),
            service: 'amazon',
            title: 'Find Amazon keywords for',
            tld: getTLD()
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
        fitHeaderSoon();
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
      if (node.nodeType !== 1) continue;
      // var $node = $(node);
      if (node.id === 'suggestions-template') {
        processSuggestions(node);
      }
      // a suggestion inserted by itself, not inside a wrapper, counts too (reviewer round 1, R42)
      else if (node.matches('.s-suggestion') || node.querySelector('.s-suggestion')) {
        processSuggestion(node);
      }
    }
  };


  var processSuggestions = function(node){
    var $node = $(node);
    var suggestionsList = {};
    $node.find('.s-suggestion').map(function(i, item){
      var keyword = Common.cleanKeyword(item.dataset.keyword);
      suggestionsList[keyword] = item;
    });
    if (suggestionsTimer) clearTimeout(suggestionsTimer);
    suggestionsTimer = setTimeout(function(){
      processSuggestionsList(suggestionsList);
      suggestionsTimer = null;
    }, 1000);
  };


  var processSuggestion = function(node){
    var $node = $(node);
    if (!suggestionsTimer) suggestionsList = {};
    $node.find('.s-suggestion').addBack('.s-suggestion').map(function(i, item){   // the node itself too (R42)
      if ($(item).closest('.discover-tr')[0]) return;
      var keyword = item.dataset.keyword;
      if (!keyword) keyword = $.trim(item.textContent);
      suggestionsList[keyword] = item;
    });
    if (suggestionsTimer) clearTimeout(suggestionsTimer);
    suggestionsTimer = setTimeout(function(){
      processSuggestionsList();
      suggestionsTimer = null;
    }, 1000);
  };


  var processSuggestionsList = function(list){
    if (!list) list = suggestionsList;
    for (var key in list) {
      var node = list[key];
      if (!$(node).is(':visible')) delete list[key];
    }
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
      $node.append( $span );
    }
    var $parent = $('#nav-flyout-searchAjax');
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
