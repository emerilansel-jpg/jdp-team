var Tool = (function(){

  // 12.0.0 (2026-11-10): Bing runs the shared search-engine feature set (cs-serp-engine.js) through this adapter, like
  // DuckDuckGo and Yahoo. The engine was written for Bing, so every value here is what the Bing script used itself; the
  // suggestion dropdown is the engine's default handling.
  var source = 'bingco';

  function decodeBingUrl(href) {
    const uMatch = href.match(/[?&]u=([^&]+)/);
    if (!uMatch) return href;

    try {
      let b64 = decodeURIComponent(uMatch[1]);
      // Trim everything before aHR0 (base64 for "https")
      const index = b64.indexOf('aHR0');
      if (index > -1) b64 = b64.slice(index);
      return atob(b64);
    } catch (e) {
      return href;
    }
  }


  // the result's real address: Bing's own metadata first (Chrome and Edge both carry it), then the obfuscated redirect
  // (https://www.bing.com/ck/a?...&u=a1<base64>). The decoded text is page data: it must parse as an http(s) URL
  // (2026-11-10 review, M34: it went raw into href and title)
  var resolveUrl = function(href, $item){
    var $scData = $item.find('[data-sc-metadata]');
    if ($scData[0]) {
      try {
        var json = JSON.parse($scData[0].dataset.scMetadata);
        if (json && json.url) href = json.url;
      } catch (e) {}
    }
    if (/^https:\/\/www\.bing\.com\/ck\/a\?/.test(href)) href = decodeBingUrl(href);
    try {
      var url = new URL(href, document.location.href);
      return (url.protocol === 'https:' || url.protocol === 'http:') ? url.href : '';
    } catch (e) {
      return '';
    }
  };


  const getSERPItemData = function($node){
    let res = {};
    try {
      res.url = $($node.find('h2 a')[0]).attr('href');
      res.title = $.trim($node.find('h2 a')[0].textContent);
      let $descriptionNode = $node.find(`.b_algoSlug`);
      if ($descriptionNode[0]) {
        res.description = $descriptionNode.text();
        res.description = res.description.replace(/^Web\s*/, '');
        let words = [];
        $descriptionNode.find('strong').map(function(i, em){
          words = words.concat(em.textContent.toLowerCase().split(/\s+/));
          let uniq = {};
        });
        let uniqWords = {};
        words.map(function(word){
          uniqWords[word] = true;
        });
        res.descriptionBold = Object.keys(uniqWords);
      }
      else {
        res.descriptionBold = [];
        res.description = '';
      }
      let $when = $node.find('.news_dt');
      if ($when[0]) {
        let text = $when[0].textContent.replace(/ -\s+$/, '');
        let date = new Date(text);
        let isValid = !isNaN(date.getTime()) || text.match(/ago/);
        if (isValid) {
          res.when = text;
        }
      }
    } catch (e) {
    }
    return res;
  };

  var ENGINE = {
    source: source,
    name: 'Bing',
    autocompleteName: 'Bing',
    autocompleteService: 'bing',
    searchFormSelector: '.b_searchboxForm',
    resultSelector: '.b_algo',
    getQuery: function(){ return $('#sb_form_q').val(); },
    isDark: function(){ return document.body.classList.contains('b_dark'); },
    isHomePage: function(){ return document.location.pathname === '/'; },
    resultItems: function(){ return $('li.b_algo'); },
    resultLinks: function(){ return $('#b_results .b_algo h2 a'); },
    resultOf: function(node){ return $(node).closest('.b_algo'); },
    resolveUrl: resolveUrl,
    itemData: getSERPItemData,
    hasDeeplinks: function($item){ return !!$item.find('.b_deeplinks_block_container')[0]; },
    relatedLinksSelector: '.b_rs .b_rich li a, .b_rs .b_vList li a',
    columns: function(){ return {results: document.getElementById('b_results'), content: document.getElementById('b_content'), context: document.getElementById('b_context')}; },
    sidebarContainer: function(){ return '#b_context'; },
    searchUrl: function(keywordEnc){ return document.location.origin + '/search?q=' + keywordEnc; },
    freeVolumeSource: 'free_bing_search_volume',
    promoSource: 'freeuser_bing'
  };

  var engine = SerpEngine(ENGINE);

  return {
    init: engine.init,
    getSource: engine.getSource
  };

})();
