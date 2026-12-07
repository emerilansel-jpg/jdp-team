var Tool = (function(){

  // 12.0.0 (owner 2026-11-08): Yahoo runs the shared search-engine feature set (cs-serp-engine.js, the Bing set) through this
  // adapter; the suggestion dropdown keeps the host's own handling below. Built from the owner's saved page of 2026-11-08
  // (search.yahoo.com blocks the box), so selectors come from that markup.
  var source = 'yahsea';
  var observer;
  var suggestionsTimer;
  var suggestionsList = {};
  var cachedSuggestions = {};

  var boldWords = function($desc){
    var words = {};
    $desc.find('b, strong').each(function(){ this.textContent.toLowerCase().split(/\s+/).forEach(function(w){ if (w) words[w] = true; }); });
    return Object.keys(words);
  };

  var urlParam = function(name){
    try { return new URL(document.location.href).searchParams.get(name) || ''; } catch (e) { return ''; }
  };

  var initSuggestions = function(){
    var tries = 0;
    var timer = setInterval(function(){
      if (observer || ++tries > 20) return clearInterval(timer);   // ten seconds, then the page has no search box
      var node = $('.sa, .header-search-assist, form[role=search]')[0];
      if (node) {
        clearInterval(timer);
        initMutationObserver(node);
      }
    }, 500);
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
      var $node = $(node);
      if ($node.hasClass('sa-tray')) {
        processSuggestion(node);
      }
      else if (node.nodeType === 1 && $node.find('[role="listbox"]').length) {
        processSuggestion(node);
      }
    }
  };


  var processSuggestion = function(node){
    var $node = $(node);
    var suggestionsList = {};
    $node.find('li[role=option]').map(function(i, item){
      var keyword = $.trim(item.getAttribute('data'));
      var $item = $(item);
      if ($item.find('.xt-suggestions-search')[0]) return;
      if (!keyword) {
        keyword = $(item).find('.sa-item-title').text();
      }
      if (!keyword) {
        keyword = $.trim(item.textContent);
      }
      suggestionsList[keyword.toLowerCase()] = item;
    });
    if (!Object.keys(suggestionsList).length) return;
    processSuggestionsList(suggestionsList);
  };



  var processSuggestionsList = function(list){
    Common.processKeywords({
        keywords: Object.keys( list ),
        tableNode: {},
        src: source
      },
      function(json){
        processSuggestionsListResponse( json, list );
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
      $($node.find('>span')[0]).append( $span );
    }
    var $parent = $('[role="listbox"]');
    var filename = document.location.host.replace('www.', '') + '-' + getQuery() + '.csv';
    Common.addCopyExportButtons($parent, data, filename);
  };



  var getQuery = function(){
    return $('#yschsp').val() || $('form input[name="p"]').first().val() || urlParam('p');
  };

  var ENGINE = {
    source: source,
    name: 'Yahoo',
    autocompleteName: 'Yahoo',
    autocompleteService: 'yahoo',   // the host's own suggestion service (AutocompleteAPI.js, 2026-11-08)
    searchFormSelector: 'form#search_p, form#sf, form[role=search]',
    resultSelector: '#web .algo',
    getQuery: getQuery,
    isDark: function(){ return false; },
    resultItems: function(){ return $('#web ol > li > .algo'); },
    resultLinks: function(){ return $('#web ol > li > .algo .compTitle > a'); },
    resultOf: function(node){ return $(node).closest('#web .algo'); },
    itemData: function($item){
      var a = $item.find('.compTitle > a')[0];
      var $d = $item.find('.compText').first();
      return {url: a ? a.href : '', title: $.trim($item.find('h3.title').first().text() || (a ? a.textContent : '')), description: $.trim($d.text()), descriptionBold: boldWords($d), when: ''};
    },
    hasDeeplinks: function($item){ return !!$item.find('.compList')[0]; },
    relatedLinksSelector: '',   // Yahoo's results page carries no related-searches block (the saved page of 2026-11-08)
    columns: function(){ return {results: document.getElementById('left'), content: document.getElementById('cols'), context: document.getElementById('right')}; },
    sidebarContainer: function(){ return document.getElementById('right') || document.getElementById('cols'); },   // no column, no widgets (never the body)
    placeQueryLine: function($node){ $node.prependTo('#left'); },   // Yahoo's header has no room under the box: the line tops the results column
    searchUrl: function(keywordEnc){ return 'https://search.yahoo.com/search?p=' + keywordEnc; },
    freeVolumeSource: 'free_yahsea_search_volume',
    promoSource: 'freeuser_yahsea',
    initSuggestions: initSuggestions
  };

  var engine = SerpEngine(ENGINE);

  return {
    init: engine.init,
    getSource: engine.getSource
  };

})();
