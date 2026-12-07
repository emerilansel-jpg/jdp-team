var Tool = (function(){

  var source = 'gplsto';

  // the English label first, then the same box by structure (the label is translated on other interface languages; review M45)
  var inputSel = 'input[aria-autocomplete="list"][aria-label="Search Google Play"], header input[aria-autocomplete="list"], input[aria-autocomplete="list"][role="combobox"]';
  var inputTimer = null;
  var processPageTimer = null;
  var queryInfoPollTimer = null;
  var queryInfoPollMs = 500;
  var lastQueryRender = null;
  var queryRequest = null;   // the lookup in flight: {query}
  var queryFailure = null;   // the last failed lookup: {query, until}; no retry before `until`
  var suggestionsPollTimer = null;
  var suggestionsPollMs = 400;
  var suggestionsList = {};
  var cachedSuggestions = {};
  var lastSuggestionCacheKey = '';
  var pendingSuggestionKey = '';
  var isApplyingMetrics = false;


  var init = function(){
    $('body').addClass('xt-gplsto');
    setTimeout(function(){
      scheduleProcessPage(600);
      initURLChangeListener(scheduleProcessPage);
      initSearchInputListener();
      initSuggestions();
      initQueryInfoPoll();
    }, 500);
    var waitTimer = setInterval(function(){
      if ($(inputSel).length) {
        clearInterval(waitTimer);
        scheduleProcessPage(600);
      }
    }, 500);
  };


  var initURLChangeListener = function(cbProcessPage){
    var url = document.location.href;
    setInterval(function(){
      if (url !== document.location.href) {
        url = document.location.href;
        cbProcessPage();
      }
    }, 1000);
  };


  var initSearchInputListener = function(){
    $(document).on('input', inputSel, function(){
      if (inputTimer) clearTimeout(inputTimer);
      inputTimer = setTimeout(function(){
        scheduleProcessPage(700);
      }, 0);
      lastSuggestionCacheKey = '';
    });
  };


  var scheduleProcessPage = function(delay){
    if (processPageTimer) clearTimeout(processPageTimer);
    processPageTimer = setTimeout(function(){
      processPageTimer = null;
      processPage();
    }, typeof delay === 'number' ? delay : 400);
  };


  var cacheQueryRender = function(query, html, highlight){
    lastQueryRender = {
      query: Common.cleanKeyword(query),
      html: html,
      highlight: highlight || null
    };
  };


  var applyQueryInfoHtml = function(html, highlight){
    var $node = ensureInfoNode();
    if (!$node.length) return $();
    $node.show().html(html);
    if (highlight) {
      $node.addClass('xt-highlight').css(highlight);
    } else {
      $node.removeClass('xt-highlight').css({ background: '', color: '' });
    }
    return $node;
  };


  var isQueryInfoPlaced = function(){
    var $node = $('#xt-info');
    if (!$node.length || !$node[0].isConnected) return false;
    var $combo = getSearchCombobox();
    if ($combo.length && $combo[0].isConnected) return $node.parent().is($combo);
    var row = getFlowRow();
    if (row) return $node[0].nextElementSibling === row;
    return false;
  };


  var queryInfoNeedsRender = function(){
    var query = Common.cleanKeyword(getQuery());
    if (!query) return false;
    if (!isQueryInfoPlaced()) return true;
    var $node = $('#xt-info');
    if (!$node.is(':visible')) return true;
    if (!$.trim($node.html())) return true;
    if (lastQueryRender && lastQueryRender.query === query && lastQueryRender.html !== $node.html()) {
      return true;
    }
    return false;
  };


  var restoreQueryInfo = function(){
    var query = Common.cleanKeyword(getQuery());
    if (!query) {
      hideQueryInfo();
      return;
    }
    if (lastQueryRender && lastQueryRender.query === query) {
      applyQueryInfoHtml(lastQueryRender.html, lastQueryRender.highlight);
      return;
    }
    scheduleProcessPage(0);
  };


  var scheduleQueryInfoRestore = function(){
    [350, 800, 1500].forEach(function(ms){
      setTimeout(function(){
        if (queryInfoNeedsRender()) restoreQueryInfo();
      }, ms);
    });
  };


  var pollQueryInfo = function(){
    if (!document.location.pathname.match(/^\/store\//)) return;
    var query = Common.cleanKeyword(getQuery());
    if (!query) {
      if ($('#xt-info').length) hideQueryInfo();
      return;
    }
    if (queryInfoNeedsRender()) restoreQueryInfo();
  };


  var initQueryInfoPoll = function(){
    if (queryInfoPollTimer) return;
    queryInfoPollTimer = setInterval(pollQueryInfo, queryInfoPollMs);
  };


  var getSearchInput = function(){
    return $(inputSel).first();
  };


  var getSuggestionKeyword = function(node){
    var $node = $(node);
    var text = $node.attr('data-display-text');
    if (!text) {
      // the text without our own figure block
      var $copy = $node.clone();
      $copy.find('.xt-suggestions-search').remove();
      text = $.trim($copy.find('a[href*="/store/search"]').first().text()) || $.trim($copy.text());
    }
    return Common.cleanKeyword(text);
  };


  var getSuggestionTextHost = function($node){
    var $link = $node.find('a[href*="/store/search"]').first();
    if (!$link.length) return $node;
    var display = $.trim($node.attr('data-display-text') || '');
    if (display) {
      var $host = null;
      $link.find('div').each(function(){
        if ($.trim($(this).text()) === display) $host = $(this);
      });
      if ($host && $host.length) return $host;
    }
    var $bold = $link.find('div').has('b').last();
    if ($bold.length) return $bold;
    return $link.find('div').filter(function(){
      return $.trim($(this).text()).length > 0 && !$(this).find('i.google-material-icons').length;
    }).last();
  };


  var collectSuggestionsFromRoot = function($root){
    var list = {};
    var $scope = $root.is('[role="listbox"]') ? $root : $root.find('[role="listbox"]');
    if (!$scope.length) $scope = $root;
    $scope.find('[role="option"]').each(function(){
      var keyword = getSuggestionKeyword(this);
      if (keyword) list[keyword] = this;
    });
    return list;
  };


  var getLiveSuggestionsMap = function(){
    var $list = getSuggestionsListbox();
    if ($list.length) return collectSuggestionsFromRoot($list);
    return suggestionsList;
  };


  var allOptionsHaveMetrics = function(){
    var $list = getSuggestionsListbox();
    if (!$list.length) return false;
    var $options = $list.find('[role="option"]');
    if (!$options.length) return false;
    var complete = true;
    $options.each(function(){
      if (!$(this).find('.xt-suggestions-search').length) complete = false;
    });
    return complete;
  };


  var getSuggestionsListbox = function(){
    var $combo = getSearchCombobox();
    if (!$combo.length) return $();
    var listId = $combo.attr('aria-controls') || $combo.attr('aria-owns');
    if (listId) {
      var escId = (typeof CSS !== 'undefined' && CSS.escape) ? CSS.escape(listId) : listId;
      var $byId = document.getElementById(listId) ? $('#' + escId) : $();
      if ($byId.length && $byId.attr('role') === 'listbox') return $byId;
    }
    var $inCombo = $combo.find('[role="listbox"]').first();
    if ($inCombo.length) return $inCombo;
    return getSearchWiz().find('[role="listbox"]').first();
  };


  var isDropdownOpen = function(){
    var $combo = getSearchCombobox();
    return $combo.length && $combo.attr('aria-expanded') === 'true';
  };


  var getOptionsMissingMetrics = function($list){
    var missing = [];
    $list.find('[role="option"]').each(function(){
      // an option counts as done once an answer was applied to its list, with or without a figure for it (an option that
      // never got one made the list re-apply every 400 ms; 2026-11-10 review, M56)
      // "done" names the suggestion it was done for: Play reuses the option elements when a letter is typed, so a bare
      // mark stayed on the element and the new suggestion never got figures (owner 2026-11-11)
      if (this.getAttribute('data-xt-done') === getSuggestionKeyword(this)) return;
      missing.push(this);
    });
    return missing;
  };


  var pollSuggestions = function(){
    if (isApplyingMetrics) return;
    var settings = Starter.getSettings();
    if (!settings.showMetricsForSuggestions) return;
    if (!isDropdownOpen()) return;
    var $list = getSuggestionsListbox();
    if (!$list.length || !$list[0].isConnected) return;
    var list = collectSuggestionsFromRoot($list);
    if (!Object.keys(list).length) return;
    suggestionsList = list;
    if (!getOptionsMissingMetrics($list).length) return;
    processSuggestionsList(list);
  };


  var initSuggestions = function(){
    var settings = Starter.getSettings();
    if (!settings.showMetricsForSuggestions) return;
    if (suggestionsPollTimer) return;
    suggestionsPollTimer = setInterval(pollSuggestions, suggestionsPollMs);
    pollSuggestions();
  };


  var processSuggestionsList = function(list){
    if (!list) list = suggestionsList;
    for (var key in list) {
      if (!$(list[key]).is(':visible')) delete list[key];
    }
    var cacheKey = Object.keys(list).sort().join('|');
    if (!cacheKey) return;
    if (cacheKey === lastSuggestionCacheKey && allOptionsHaveMetrics()) {
      return;
    }
    if (cachedSuggestions[cacheKey]) {
      processSuggestionsListResponse(cachedSuggestions[cacheKey]);
      lastSuggestionCacheKey = cacheKey;
      return;
    }
    if (pendingSuggestionKey === cacheKey) return;
    pendingSuggestionKey = cacheKey;
    Common.processKeywords({
      keywords: Object.keys(list),
      tableNode: {},
      src: source
    }, function(json){
      pendingSuggestionKey = '';
      processSuggestionsListResponse(json);
      cachedSuggestions[cacheKey] = json;
      lastSuggestionCacheKey = cacheKey;
    });
  };


  var findKeywordNode = function(keywords, keyword){
    if (keywords[keyword]) return keywords[keyword];
    var lower = keyword.toLowerCase();
    for (var k in keywords) {
      if (k.toLowerCase() === lower) return keywords[k];
    }
    return null;
  };


  var processSuggestionsListResponse = function(json){
    if (!json || !json.data) return;
    isApplyingMetrics = true;
    var keywords = getLiveSuggestionsMap();
    var added = 0;
    for (var kw in keywords) {
      var option = keywords[kw];
      if (!option || !option.setAttribute) continue;
      // a reused element still carries the block of the suggestion it showed before
      if (option.getAttribute('data-xt-done') !== kw) $(option).find('.xt-suggestions-search').remove();
      option.setAttribute('data-xt-done', kw);
    }
    var data = json.data;
    for (var key in data) {
      if (!Object.prototype.hasOwnProperty.call(data, key)) continue;
      var item = data[key];
      if (!item || !item.keyword) continue;
      var node = findKeywordNode(keywords, item.keyword);
      if (!node || !node.isConnected) continue;
      var $node = $(node);
      if ($node.find('.xt-suggestions-search').length) continue;
      var $span = $('<span/>').addClass('xt-suggestions-search xt-sg');   // 12.0.0: the column block (style.css "THE OTHER SITES")
      if (item.vol != '-' && item.vol != '0') {
        var html = Common.getResultBlockHTML(item);
        var color = Common.highlight(item);
        if (color) {
          $span.addClass('xt-highlight');
          $span.css({ background: color });
        }
        $span.html(html);
      }
      else $span.addClass('xt-sg-empty');
      var $host = getSuggestionTextHost($node);
      $host.addClass('xt-gplsto-suggestion-text').append($span);
      $node.addClass('xt-gplsto-suggestion');
      added++;
    }
    var $parent = getSuggestionsListbox();
    // the Copy / Export row is rebuilt only when this answer changed the list (it was recreated under the cursor)
    if ($parent.length && (added || !$parent.find('#xt-suggestions-export').length)) {
      var filename = 'googleplay-' + getQuery().replace(/\s+/g, '_') + '.csv';
      Common.addCopyExportButtons($parent[0], data, filename);
      $('#xt-suggestions-export').appendTo($parent);   // 12.0.0: a row under the list (it overlapped the first row's figures; owner 2026-11-08)
      $('#xt-suggestions-export a[data-type="copy"]').prepend(Common.getIcon('copy'));     // with icons (owner 2026-11-08)
      $('#xt-suggestions-export a[data-type="export"]').prepend(Common.getIcon('export'));
    }
    isApplyingMetrics = false;
  };


  var getSearchWiz = function(){
    var $input = getSearchInput();
    if (!$input.length) return $();
    return $input.closest('c-wiz').first();
  };


  var getSearchCombobox = function(){
    var $input = getSearchInput();
    if (!$input.length) return $();
    var $box = $input.closest('[role="combobox"]');
    return $box.length ? $box.first() : $();
  };


  var getQuery = function(){
    var qs = new URLSearchParams(document.location.search);
    var fromUrl = qs.get('q');
    if (fromUrl) return $.trim(fromUrl);   // URLSearchParams has decoded it already (a second decode threw on "%"; review M53)
    return $.trim($(inputSel).first().val());
  };


  var scrapePlaySessionFromPage = function(){
    var html = document.documentElement.innerHTML;
    var at = '';
    var bl = '';
    var fSid = '';
    var mAt = html.match(/"SNlM0e"\s*:\s*"([^"]+)"/);
    if (mAt) at = mAt[1];
    var mBl = html.match(/"cfb2h"\s*:\s*"([^"]+)"/);
    if (mBl) bl = mBl[1];
    if (!bl) {
      var mBoq = html.match(/boq_playuiserver[^"'\\s&]+/);
      if (mBoq) bl = mBoq[0];
    }
    var mSid = html.match(/"FdrFJe"\s*:\s*(-?\d+)/);
    if (mSid) fSid = mSid[1];
    return { at: at, bl: bl, fSid: fSid };
  };


  var getPlayContext = function(){
    var path = document.location.pathname || '/store/games';
    var qs = new URLSearchParams(document.location.search);
    var catalog = qs.get('c') || 'apps';
    if (path.indexOf('/store/games') === 0) catalog = 'games';
    var hl = (document.documentElement.lang || 'en').split('-')[0];
    var session = scrapePlaySessionFromPage();
    return {
      sourcePath: path,
      hl: hl,
      catalog: catalog,
      at: session.at,
      bl: session.bl,
      fSid: session.fSid
    };
  };


  // 12.0.0 (owner's test 2026-11-08): Play's search box sits in a fixed 64 px nav, so a line after it floated over the page's
  // banners (unreadable, the chip unreachable); the line goes into the page flow above the first chips row under the header
  // (Apps & games / Movies & TV / Books, or the device filters of a search), the old place only when no such row exists.
  // The row, not the search box, anchors it: Play collapses the box after a click away and re-renders the column, and the
  // line used to need the box to come back.
  var getFlowRow = function(){
    var list = Array.from(document.querySelectorAll('div[role="list"]')).find(function(l){ return !l.closest('nav') && l.querySelector('[role="listitem"]'); });
    var row = list && list.parentElement && list.parentElement.parentElement ? list.parentElement : null;
    return row && row.parentElement ? row : null;
  };


  var ensureInfoNode = function(){
    var $node = $('#xt-info');
    if (!$node.length) {
      $node = $('<div/>', {
        class: 'xt-gplsto-query'
      }).attr('id', 'xt-info');
    }
    // owner 2026-11-08, round 12: the figures next to the query inside the search box (the combobox, absolutely placed at its
    // right end, before the clear button), so they read with the query and in the open dropdown; the chips row is the
    // fallback when the page has no search box
    var $combo = getSearchCombobox();
    if ($combo.length) {
      if (!$node.parent().is($combo)) $node.appendTo($combo);
      $node.removeClass('xt-gplsto-query-flow').addClass('xt-gplsto-query-box').css({marginLeft: '', marginRight: '', marginInlineStart: '', marginInlineEnd: ''});
      return $node;
    }
    var row = getFlowRow();
    if (row) {
      if ($node[0].nextElementSibling !== row) row.parentElement.insertBefore($node[0], row);
      $node.removeClass('xt-gplsto-query-box').addClass('xt-gplsto-query-flow').css({marginLeft: '', marginRight: '', marginInlineStart: '', marginInlineEnd: ''});
      return $node;
    }
    return $node[0].isConnected ? $node : $();
  };


  var hideQueryInfo = function(){
    var $node = $('#xt-info');
    if (!$node.length) return;
    $node.empty().removeClass('xt-highlight').css({ background: '', color: '' }).hide();
    lastQueryRender = null;
  };


  var showLTKOnly = function(query){
    var settings = Starter.getSettings();
    if (!settings.showAutocompleteButton) {
      hideQueryInfo();
      return;
    }
    query = Common.cleanKeyword(query || getQuery());
    if (!query) {
      hideQueryInfo();
      return;
    }
    var $node = ensureInfoNode();
    if (!$node.length) return;
    var ctx = getPlayContext();
    var html = Common.appendLTKBtn('', {
      query: query,
      title: 'Find Google Play keywords for',
      service: 'googleplay',
      sourcePath: ctx.sourcePath,
      hl: ctx.hl,
      catalog: ctx.catalog,
      at: ctx.at,
      bl: ctx.bl,
      fSid: ctx.fSid
    });
    applyQueryInfoHtml(html, null);
    cacheQueryRender(query, html, null);
    scheduleQueryInfoRestore();
  };


  var processPage = function(){
    if (!document.location.pathname.match(/^\/store\//)) return;
    var query = Common.cleanKeyword(getQuery());
    if (!query) {
      hideQueryInfo();
      return;
    }
    if (lastQueryRender && lastQueryRender.query === query && lastQueryRender.html) {
      applyQueryInfoHtml(lastQueryRender.html, lastQueryRender.highlight);
      scheduleQueryInfoRestore();
    }
    // one lookup at a time, and a failed one is left alone for a minute: the 500 ms poll and the three restore timers
    // used to re-send it without limit while the server was failing (2026-11-10 review, H15)
    if (queryRequest && queryRequest.query === query) return;
    if (queryFailure && queryFailure.query === query && Date.now() < queryFailure.until) return;
    queryRequest = {query: query};
    chrome.runtime.sendMessage({
      cmd: 'api.getKeywordData',
      data: {
        keywords: [query],
        src: source
      }
    }, function(json){
      queryRequest = null;
      if (!json || json.error) {
        queryFailure = {query: query, until: Date.now() + 60000};
        return;
      }
      queryFailure = null;
      processQueryResponse(json);
      scheduleQueryInfoRestore();
    });
  };


  var processQueryResponse = function(json){
    var data;
    var settings = Starter.getSettings();
    if (!json || json.error) return;
    if (Array.isArray(json.data)) data = json.data[0];   // a signed-out answer carries a message string here
    var $node = ensureInfoNode();
    if (!$node.length) return;
    var ctx = getPlayContext();
    if (!data) {
      if (json && (json.error_code === 'NOCREDITS' || json.error_code === 'NO_API_KEY')) {
        if (settings.showAutocompleteButton) {
          var html = Common.appendLTKBtn('', {
            query: getQuery(),
            title: 'Find Google Play keywords for',
            service: 'googleplay',
            sourcePath: ctx.sourcePath,
            hl: ctx.hl,
            catalog: ctx.catalog,
            at: ctx.at,
            bl: ctx.bl,
            fSid: ctx.fSid
          });
          applyQueryInfoHtml(html, null);
          cacheQueryRender(getQuery(), html, null);
        }
      }
      else if (json) {
        Common.processEmptyData(json, $node);
        cacheQueryRender(getQuery(), $node.html(), null);
      }
      else showLTKOnly(getQuery());
      return;
    }
    if (data.vol != '-') {
      Common.addKeywords(data.keyword);
      var html = Common.getResultLineHTML(data);
      html = Common.appendStar(html, data);
      html = Common.appendKeg(html, json, data);
      if (settings.showAutocompleteButton) {
        html = Common.appendLTKBtn(html, {
          query: getQuery(),
          title: 'Find Google Play keywords for',
          service: 'googleplay',
          sourcePath: ctx.sourcePath,
          hl: ctx.hl,
          catalog: ctx.catalog,
          at: ctx.at,
          bl: ctx.bl,
          fSid: ctx.fSid
        });
      }
      var highlight = null;
      var color = Common.highlight(data);
      if (color) {
        highlight = {
          background: color,
          color: getContrastYIQ(color.replace('#', ''))
        };
      }
      applyQueryInfoHtml(html, highlight);
      cacheQueryRender(getQuery(), html, highlight);
    }
    else {
      showLTKOnly(getQuery());
    }
  };


  var getContrastYIQ = function(hexcolor){
    var r = parseInt(hexcolor.substr(0, 2), 16);
    var g = parseInt(hexcolor.substr(2, 2), 16);
    var b = parseInt(hexcolor.substr(4, 2), 16);
    var yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
    return (yiq >= 128) ? 'black' : 'white';
  };


  var getSource = function(){
    return source;
  };


  return {
    init: init,
    getSource: getSource
  };

})();
