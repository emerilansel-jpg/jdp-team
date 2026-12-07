var Tool = (function(){

  // 12.0.0 (owner 2026-11-08): DuckDuckGo runs the shared search-engine feature set (cs-serp-engine.js, the Bing set) through this
  // adapter; the suggestion dropdown keeps the host's own handling below. Built from the owner's saved page of 2026-11-08
  // (duckduckgo.com blocks the box), so selectors come from that markup.
  var source = 'duckgo';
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
      if (observer || ++tries > 20) return clearInterval(timer);   // ten seconds, then the page has no search box to watch
      var node = $('.search__autocomplete, form[role=search], #listbox--searchbox_homepage')[0];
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
      if ($node.hasClass('acp')) {
        processSuggestion(node);
      }
      else if ($node.attr('role') === 'option') {
        processSuggestion(node);
      }
    }
  };


  var processSuggestion = function(node){
    var $node = $(node);
    var keyword = $.trim(node.textContent);
    if (!keyword) return;
    if (!suggestionsTimer) suggestionsList = {};
    suggestionsList[keyword] = node;
    if (suggestionsTimer) clearTimeout(suggestionsTimer);
    suggestionsTimer = setTimeout(function(){
      processSuggestionsList();
    }, 100);
  };



  var processSuggestionsList = function(){
    var list = $.extend({}, suggestionsList);
    var key = Object.keys(list).join('');
    suggestionsTimer = null;   // before the cache test: the next dropdown starts a new list (review M40)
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
    var filename = document.location.host.replace('www.', '') + '-' + getQuery() + '.csv';
    Common.addCopyExportButtons($('.search__autocomplete, #listbox--searchbox_homepage'), data, filename);
  };



  var getQuery = function(){
    return $('#search_form_input').val() || $('#searchbox_input').val() || urlParam('q');
  };

  var ENGINE = {
    source: source,
    name: 'DuckDuckGo',
    autocompleteName: 'DuckDuckGo',
    autocompleteService: 'duckduckgo',   // the host's own suggestion service (AutocompleteAPI.js, 2026-11-08)
    searchFormSelector: '#search_form, form[role=search]',
    resultSelector: 'article[data-testid="result"]',
    getQuery: getQuery,
    isDark: function(){ return document.documentElement.classList.contains('dark-bg') || document.body.classList.contains('dark-bg'); },
    resultItems: function(){ return $('ol.react-results--main > li[data-layout="organic"] > article[data-testid="result"]'); },
    resultLinks: function(){ return $('ol.react-results--main > li[data-layout="organic"] > article[data-testid="result"] a[data-testid="result-title-a"]'); },
    resultOf: function(node){ return $(node).closest('article[data-testid="result"]'); },
    itemData: function($item){
      var a = $item.find('a[data-testid="result-title-a"]')[0];
      var $d = $item.find('[data-result="snippet"]').first();
      return {url: a ? a.href : '', title: a ? $.trim(a.textContent) : '', description: $.trim($d.text()), descriptionBold: boldWords($d), when: ''};
    },
    hasDeeplinks: function($item){ return $item.find('a').length > 5; },   // sitelinks under a branded result
    relatedLinksSelector: '.related-searches__item-text',
    columns: function(){ return {results: document.querySelector('ol.react-results--main'), content: document.getElementById('react-layout') || document.querySelector('.content-wrap'), context: document.querySelector('section.js-react-sidebar')}; },
    sidebarContainer: function(){ return document.querySelector('section.js-react-sidebar') || document.getElementById('react-layout'); },   // no column, no widgets (never the body)
    searchUrl: function(keywordEnc){ return 'https://duckduckgo.com/?q=' + keywordEnc; },
    freeVolumeSource: 'free_duckgo_search_volume',
    promoSource: 'freeuser_duckgo',
    initSuggestions: initSuggestions
  };

  var engine = SerpEngine(ENGINE);

  return {
    init: engine.init,
    getSource: engine.getSource
  };

})();
