var Tool = (function(){

  const RANKING_DIFFICULTY_ITEMS = 20;
  const TAG_OCCURRENCES = 3;
  const BRANDED_FACTOR = 1.5;


  var source = 'youtub';

  var rootSel = '#masthead > #container, #yt-masthead-content #masthead-search';
  var observer;
  var videosObserver;
  var suggestionsTimer;
  var suggestionsList = {};
  var cachedSuggestions = {};
  var onConfigReceived = null;
  var videoTitle = '';
  var widgetRows = [];
  var tm;
  var pageRunTimer = null;
  var videoCache = {order: [], cache: {}};
  var shortsCache = {order: [], cache: {}};
  var processVideosTimer = null;
  var avgTimer = null;
  var showAdvancedClicked = false;
  var advancedMetricsLoading = false;
  var checkWidgetPositionTimer = null;
  var $widgetsRoot;
  var $widgetsVideoPageRoot;
  var processedVideosCount = 0;
  var searchActionWidgetsTimer = null;

  var lastActiveQuery = '';
  var metricsPromise;

  var $popover;
  var popoverTimeout;

  var rankTemplateData = {};


  var init = function(){
    var settings = Starter.getSettings();
    showAdvancedClicked = settings.showYoutubeAdvancedMetrics;
    setTimeout( function(){
      isDarkMode();
      processPage();
      initVideosMutationObserver($('#page-manager')[0]);
    }, 1000 );
    initPopover();
    initSuggestions();
    initWindowMessaging();
    initTranscriptListener();
    initURLChangeListener(function(url){
      if (searchActionWidgetsTimer) {
        clearTimeout(searchActionWidgetsTimer);
        searchActionWidgetsTimer = null;
      }
      $('.xt-widget-table').remove();
      // the previous video's transcript, title and pending request end with the page: "Summarize" on the next video
      // used to send the previous one (2026-11-10 review, H18); leftover transcript copies go too
      currentTranscriptText = '';
      transcriptTitle = '';
      transcriptChannelName = '';
      transcriptRequestPending = false;
      transcriptVideoId = '';
      transcriptButtonClickCallback = null;
      document.documentElement.removeAttribute('data-xt-transcript-wanted');
      $('template[data-type="transcript"]').remove();
      cancelAdvancedRun();   // the old page's fetch queue (M42) and its late answers (reviewer round 1, R33)
      advancedMetricsLoading = false;
      rankTemplateData = {};
      showVideosSpinner();
      widgetRows = [];
      showAdvancedClicked = settings.showYoutubeAdvancedMetrics;
      processedVideosCount = 0;
      $('#xt-yt-widgets-root > div').text('');
      // resetVideoCache();
      $('.xt-yt-item-advanced-metrics').remove();
      if (videosObserver) {
        clearTimeout(processVideosTimer);
        videosObserver.disconnect();
      }
      if (pageRunTimer) clearTimeout(pageRunTimer);
      pageRunTimer = setTimeout(checkAndProcessPage, 1500);
    });
  };


  var isVideoPage = function(){
    return document.location.href.indexOf('youtube.com/watch?') !== -1;
  };


  var resetVideoCache = function(){
    processedVideosCount = 0;
    videoCache = {order: [], cache: {}};
    shortsCache = {order: [], cache: {}};
  };


  var checkAndProcessPage = function(){
    var $progress = $('yt-page-navigation-progress');
    if ($progress.is(':visible')) {
      setTimeout(function(){
        checkAndProcessPage();
      }, 200);
    }
    else {
      processPage();
      initVideosMutationObserver($('#page-manager')[0]);
    }
  };


  var renderSearchActionWidgets = function(attempt){
    if (isVideoPage()) return;
    var settings = Starter.getSettings();
    var query = Common.cleanKeyword(getSearchQuery());
    var hasRankContainer = !!$('#xt-yt-widgets-rank-container')[0];
    var hasLtkContainer = !!$('#xt-yt-widgets-ltk-container')[0];
    var shouldRenderLtk = !!settings.showAutocompleteButton;

    if (query && hasRankContainer && (!shouldRenderLtk || hasLtkContainer)) {
      renderRankWidget({});
      if (shouldRenderLtk) {
        addFindLongTailKeywordsBtn();
      }
      return;
    }

    attempt = attempt || 0;
    if (attempt >= 10) return;
    if (searchActionWidgetsTimer) clearTimeout(searchActionWidgetsTimer);
    searchActionWidgetsTimer = setTimeout(function(){
      renderSearchActionWidgets(attempt + 1);
    }, 500);
  };


  var initSuggestions = function(){
    var timer = setInterval(function(){
      if (!observer) {
        if ($('.gssb_c, .sbdd_a, yt-searchbox')[0]) {
          clearInterval(timer);
          initMutationObserver( $('.gssb_c, .sbdd_a, yt-searchbox')[0] );
        }
      }
    }, 500);
  };


  var getSearchQuery = function(){
    var $input = $('#search-input input#search');
    if (!$input[0]) $input = $('input[name=search_query]');
    if (!$input[0]) $input = $('#masthead-search-term');
    if (!$input[0]) return '';
    var query = $input.val();
    return query;
  };


  var isBrandedQuery = function(){
    let branded = false;
    $('ytd-shelf-renderer #title').map(function(i, node){
      if (node.textContent.indexOf('Latest') !== -1) branded = true;
    });
    return branded;
  };


  var isDarkMode = function() {
    var res = document.documentElement.getAttribute('dark') !== null;
    if (res) document.documentElement.setAttribute('dark', true);
    return res;
  };


  var initPopover = function(){
    $popover = $('<div/>', {id: 'xt-popover', class: 'xt-yt-popover'})
      .appendTo( $('body') );
    var hideTimer;

    $('body').on('mouseenter', '.xt-yt-vi-advanced-metrics',
      function(e){
        if (this.dataset.xtPk !== Common.popoverKey()) return;   // only elements this script made (review M33)
        var html = decodeURIComponent(this.dataset.popover);
        var rect = e.target.getBoundingClientRect();
        $popover[0].dataset.type = '';
        $popover.html(html);
        var top = document.documentElement.scrollTop + rect.top + rect.height - 5;
        showPopover($popover, top, e.pageX - 50);
      });
    $('body').on('mouseenter', '.xt-yt-item-advanced-metrics',
      function(e){
        if (this.dataset.xtPk !== Common.popoverKey()) return;
        var html = decodeURIComponent(this.dataset.popover);
        var rect = e.target.getBoundingClientRect();
        $popover[0].dataset.type = 'yt-video';   // the Website Profile tokens (style.css)
        $popover.html(html);
        var top = document.documentElement.scrollTop + rect.top + rect.height - 5;
        showPopover($popover, top, e.pageX - 50);
      });
    $('body').on('mouseleave', '.xt-yt-item-advanced-metrics',
      function(e){
        clearTimeout(popoverTimeout);
        if ($(e.relatedTarget).closest('#xt-popover')[0] || e.relatedTarget === $popover[0]) return;
        hideTimer = setTimeout(function(){
          $popover.hide();
        }, 500);
      });
    $('body').on('mouseenter', '#xt-popover', function(e){   // the popover itself (its class is xt-yt-popover: the old selector never matched, so it hid under the cursor)
      if (hideTimer) clearTimeout(hideTimer);
      hideTimer = null;
    });

    $popover.mouseleave(function(e){
      $popover.hide();
    });
  };


  var showPopover = function($popover, top, left){
    if (popoverTimeout) clearTimeout(popoverTimeout);
    popoverTimeout = setTimeout(function(){
      $popover
        .show()
        .css('top', top)
        .css('left', left);
    }, 100);
  };


  var processPage = function(){
    $('[id="xt-yt-widgets-root"]').remove();   // every root (an id selector takes only the first; duplicates stacked up on the 2026 watch page)
    $widgetsVideoPageRoot = null;
    $widgetsRoot = null;
    var settings = Starter.getSettings();
    var plan = Common.getPlan();
    var config = Common.getConfig();
    var showFreeFeatures = config.yFeaturesFree;
    var hasCredits = Common.hasVolumes();

    injectWidgetsRoot();
    injectVideoPageWidgetsRoot();
    var promoParam = Common.subscriptionPromoCondition();
    if (promoParam) {
      injectFreeuserWidgetsRoot();
      renderPromoIframe(promoParam);
      if (document.location.pathname.indexOf('/watch') === -1 && !showFreeFeatures) return;
    }

    if (document.location.pathname.indexOf('/watch') === 0) {
      getConfig('', function(configs, html){
        processYTConfig(configs, html, promoParam && !showFreeFeatures);
      }); // for video page
      return;
    }

    var query = getSearchQuery();
    if (!query) return;
    runVideosProcessing();
    query = Common.cleanKeyword(query);
    if (!query) return;
    if (hasCredits) {
      metricsPromise = new Promise((resolve) => {
        chrome.runtime.sendMessage({
          cmd: 'api.getKeywordData',
          data: {
            keywords: [query],
            src: source
          }
        }, function( json ){
          json = json || {};
          try { processQueryResponse( json ); } catch (e) {}   // the promise settles whatever the line does (Search Insights waits for it)
          resolve(json);
        });
      });
    }
    else {
      var $node = addSearchQueryLine();
      var html = Common.renderIframeHTML({
        query: query,
        settingEnabled: true,
        darkMode: isDarkMode(),
        iframeSrcParam: 'free_youtube_search_volume'
      });
      $node.html(html);
    }
    getLTKQueries();
    renderSearchActionWidgets();
    if (settings.showGoogleTrendChart && !isVideoPage()) {
      initTrendsChart({
        showVolume: hasCredits,
        query: query,
        metrics: metricsPromise,
        timeRange: settings.googleTrendChartDefaultTime
      });
    }
    if (settings.sourceList.trenkw && !isVideoPage()) {
      getTrendingKeywords();
    }
    if (settings.sourceList.gpasea) {
      getPeopleAlsoSearch();
    }
  };


  var injectWidgetsRoot = function(){
    if ($widgetsRoot && $widgetsRoot.is(':visible')) return;
    var $parent = $('ytd-secondary-search-container-renderer');
    $widgetsRoot = $('<div>', {id: 'xt-yt-widgets-root'});
    $widgetsRoot.prependTo($parent);
    $widgetsRoot.html([
      '<div id="xt-yt-freeuser-container"></div>',
      '<div id="xt-yt-widgets-ltk-container"></div>',
      '<div id="xt-yt-widgets-rank-container"></div>',
      '<div id="xt-yt-widgets-avg-container"></div>',
      '<div id="xt-yt-widgets-chart-container"></div>',
      '<div id="xt-yt-widgets-tags-container"></div>',
      '<div id="xt-yt-widgets-also-container"></div>',
      '<div id="xt-yt-widgets-trending-container"></div>',
      '<div id="xt-yt-widgets-top-container"></div>',
      '<div id="xt-yt-widgets-ltkwid-container"></div>'
    ].join('\n'));
    checkWidgetPosition($widgetsRoot, $parent);
  };


  var injectVideoPageWidgetsRoot = function(){
    if (!isVideoPage()) return;
    if ($widgetsVideoPageRoot) return;
    // 2026 watch layout (owner 2026-11-07): the right column holds only the comment/description panels and the related
    // videos sit under the player in the primary column (#below #related). Then the widgets go into the primary column
    // too, between the video's metadata and the related row, laid out as a row of cards (style.css .xt-yt-primary).
    // The classic layout (related in the right column) keeps the widgets at the top of #panels / #related.
    var $primaryRelated = $('#below #related');
    if ($primaryRelated.length > 1) $primaryRelated = $primaryRelated.filter(':visible').first();   // the page can hold more than one; a jQuery insert before several targets CLONES the node (r75: a new root every second)
    $primaryRelated = $primaryRelated.first();
    var $parent = $primaryRelated[0] ? $primaryRelated.parent() : $('#panels');
    if (!$parent[0]) $parent = $('#related');
    $('[id="xt-yt-widgets-root"].xt-yt-primary').remove();   // never two
    $widgetsVideoPageRoot = $('<div>', {id: 'xt-yt-widgets-root'});
    if ($primaryRelated[0]) {
      $widgetsVideoPageRoot.addClass('xt-yt-primary');
      $primaryRelated[0].parentNode.insertBefore($widgetsVideoPageRoot[0], $primaryRelated[0]);
      videoPageAnchor = $primaryRelated;
    }
    else {
      $widgetsVideoPageRoot.prependTo($parent);
    }
    $widgetsVideoPageRoot.html([
      '<div id="xt-yt-freeuser-container"></div>',
      '<div id="xt-yt-transcript-widget"></div>',
      '<div id="xt-yt-optimize-widget"></div>',
      '<div id="xt-yt-widgets-avg-container"></div>',
      '<div id="xt-yt-widgets-tags-container"></div>'
    ].join('\n'));
    checkWidgetPosition($widgetsVideoPageRoot, $parent);
  };


  var checkWidgetsOrderTimer = null;
  
  var checkWidgetsOrder = function(){
    // Clear existing timer if any
    if (checkWidgetsOrderTimer) {
      clearTimeout(checkWidgetsOrderTimer);
    }
    
    // Set new timer for 3 seconds
    checkWidgetsOrderTimer = setTimeout(function() {
      const order = [
        '#xt-yt-freeuser-container',
        '#xt-yt-transcript-widget',
        '#xt-yt-optimize-widget',
        "#xt-yt-widgets-ltk-container",
        "#xt-yt-widgets-rank-container",
        "#xt-yt-widgets-avg-container",
        "#xt-yt-widgets-chart-container",
        "#xt-yt-widgets-tags-container",
        "#xt-yt-widgets-also-container",
        "#xt-yt-widgets-trending-container",
        "#xt-yt-widgets-top-container",
        "#xt-yt-widgets-ltkwid-container",
        ];
      const $parent = $('#xt-yt-widgets-root');
      if (!$parent.length) return;
      
      // Get current order of widgets in the parent
      const currentOrder = [];
      $parent.children().each(function() {
        const id = this.id;
        if (id) {
          currentOrder.push('#' + id);
        }
      });
      
      // Check if order needs to be corrected
      let needsReorder = false;
      const existingWidgets = [];
      
      // Collect all existing widgets in the desired order
      order.forEach(selector => {
        const $widget = $(selector);
        if ($widget.length) {
          existingWidgets.push($widget);
        }
      });
      
      // Check if the current order matches the desired order
      const currentWidgets = $parent.children().toArray();
      for (let i = 0; i < existingWidgets.length; i++) {
        if (currentWidgets[i] !== existingWidgets[i][0]) {
          needsReorder = true;
          break;
        }
      }
      
      // Only reorder if necessary
      if (needsReorder) {
        // Append widgets in the correct order
        existingWidgets.forEach($widget => {
          $parent.append($widget);
        });
      }
      
      // Clear timer after execution
      checkWidgetsOrderTimer = null;
    }, 3000);
  };


  var injectFreeuserWidgetsRoot = function(){
    if ($widgetsVideoPageRoot) return;
    var $parent = $('ytd-secondary-search-container-renderer');
    if ($parent[0]) {
      $parent.removeAttr('hidden');
    }
    if (!$parent[0]) {
      $parent = $('#related');
    }
    $widgetsVideoPageRoot = $('<div>', {id: 'xt-yt-widgets-root'});
    $widgetsVideoPageRoot.prependTo($parent);
    $widgetsVideoPageRoot.html([
      '<div id="xt-yt-freeuser-container" class="xt-ke-card"></div>',
    ].join('\n'));
    checkWidgetPosition($widgetsVideoPageRoot, $parent);
  };


  var getConfig = function(url, cbOnDataReceived){
    if (!url) url = location.href;
    var ytplayerConfig;
    var ytInitialData;
    $.get(url).then(function(response){
      var dom = (new DOMParser()).parseFromString(response, "text/html");
      var scripts = $('#player-wrap script, #player script', dom);
      for (var i = 0, len = scripts.length; i < len; i++) {
        var script = scripts[i];
        var text = script.textContent;
        if (!text.match(/ytplayer.config =/)) continue;
        var matches = text.match(/ytplayer\.config = (.*?});/);
        if (matches) {
          try { ytplayerConfig = JSON.parse(matches[1]); } catch (e) {}
        }
      }
      var scripts = $('body > script', dom);
      for (var i = 0, len = scripts.length; i < len; i++) {
        var script = scripts[i];
        var text = $.trim(script.textContent);
        // the objects are cut at their matching brace (Common.jsonObjectAt), and a script that does not parse is
        // skipped: the callback below always runs (2026-11-10 review, M50: "};" inside a string cut the data short,
        // the parse threw and the watch page got no widgets at all)
        try {
          var pattern = 'window["ytInitialData"] = ';
          var at = text.indexOf(pattern) === 0 ? pattern.length : text.indexOf('var ytInitialData =');
          if (at !== -1 && (text.indexOf(pattern) === 0 || text.indexOf('var ytInitialData =') !== -1)) {
            var jsonStr = Common.jsonObjectAt(text, at);
            if (jsonStr) ytInitialData = JSON.parse(jsonStr);
          }
          if (!ytplayerConfig) {
            var atPlayer = text.indexOf('var ytInitialPlayerResponse =');
            if (atPlayer !== -1) {
              var playerStr = Common.jsonObjectAt(text, atPlayer);
              if (playerStr) ytplayerConfig = {args: {player_response: playerStr}};
            }
          }
        } catch (e) {}
      }
      cbOnDataReceived({ytplayerConfig: ytplayerConfig, ytInitialData: ytInitialData}, response);
    });
  };


  var getRenderParams = function(params){
    var target = isVideoPage() ? 'video' : 'serp';
    var title = 'Tags';
    if (target === 'serp') title = 'Most Used Tags';
    if (params.type === 'also') title = 'People Also Search';
    var settings = Starter.getSettings();
    var iframeSrcParam = 'tags';
    var rootSelector = 'xt-yt-keywords';
    var addTo = ['#xt-yt-widgets-tags-container', '#related'];
    // the 2026 watch layout (r78): the grid hides its empty cells, so the container is not ':visible' before the
    // table lands in it; renderWidgetTable's fallback then put the table into #related (owner 2026-11-07)
    if ($('#xt-yt-widgets-root.xt-yt-primary > #xt-yt-widgets-tags-container')[0]) addTo = '#xt-yt-widgets-tags-container';
    if (params.type === 'also') {
      addTo = '#xt-yt-widgets-also-container';
      rootSelector = 'xt-yt-also';
      iframeSrcParam = 'also';
    }
    var excludeCols = [];
    if (target === 'serp') excludeCols = ['cpc', 'comp'];
    var res = {
      settingEnabled: settings.sourceList.youtag,
      query: getSearchQuery(),
      type: 'tags',
      title: title,
      columnName: 'Tag',
      rootSelector: rootSelector,
      addTo: addTo,
      addMethod: 'prependTo',
      excludeCols: excludeCols,
      iframeSrcParam: iframeSrcParam,
      filename: 'yt-' + videoTitle.replace(/\s+/g, '_'),
      darkMode: isDarkMode(),
      fnGenerateLink: function(keywordEnc){
        return document.location.origin + '/results?search_query=' + keywordEnc;
      },
      onAdded: function($root){
        checkWidgetsOrder();
      },
      onClosed: function(){
      },
      loadAll: function(){}
    };
    for (var key in params) {
      res[key] = params[key];
    }
    return res;
  };


  var processYTConfig = function(configs, html, freeuser){
    if (!configs.ytplayerConfig) return;
    try {
      var ytplayerConfig = configs.ytplayerConfig;
      var ytInitialData = configs.ytInitialData;
      var response = JSON.parse(ytplayerConfig.args.player_response);
      // processCaptions(response);
      videoTitle = response.videoDetails.title || '';
      var videoId = response.videoDetails.videoId;
      if (getVideoIdFromURL() !== videoId) return;
      var keywords = response.videoDetails.keywords;
      if (!keywords) keywords = [];
      injectVideoPageWidgetsRoot();

      // if (freeuser) return;
      var settings = Starter.getSettings();
      getVideoInsights(html).then(function(res){
        renderVideoInsights(res);
        renderOptimizeWidget(res);
      });
      if (!settings.sourceList.youtag) {
        var rows = [];
        for (var keyword of keywords) {
          rows.push({keyword: keyword});
        }
        if (rows.length) {
          Common.renderWidgetTable(rows, getRenderParams({
            json: null,
            loadAll: function(){
              processTags(keywords);
            }
          }));
        }
        return;
      }
      if (keywords.length) processTags(keywords);
    } catch (e) {
    }
  };


  var processCaptions = async function(json){
    const title = json.videoDetails.title || '';
    const author = json.videoDetails.author || '';
    
    // Render widget immediately without text
    renderTranscriptWidget({
      text: '',
      title: title,
      channelName: author
    });
  };


  function extractTranscript(json) {
      let segments = json?.actions?.[0]?.updateEngagementPanelAction?.content?.transcriptRenderer?.content?.transcriptSearchPanelRenderer?.body?.transcriptSegmentListRenderer?.initialSegments;

      if (!segments) {
        segments = json?.onResponseReceivedEndpoints?.[0]?.reloadContinuationItemsCommand?.continuationItems?.[0]?.transcriptRenderer?.content?.transcriptSearchPanelRenderer?.body?.transcriptSegmentListRenderer?.initialSegments;
      }

      if (!segments) {
        segments = json?.content?.engagementPanelSectionListRenderer?.content?.sectionListRenderer?.contents?.[0]?.itemSectionRenderer?.contents;
      }

      if (!segments || !Array.isArray(segments) || !segments.length) {
        return '';
      }

      let fullTranscript = '';

      for (const segment of segments) {
          const renderer = segment.transcriptSegmentRenderer;
          if (renderer?.snippet?.runs) {
              for (const run of renderer.snippet.runs) {
                  fullTranscript += run.text + ' ';
              }
          }
          else {
              const modernRenderer =
                segment?.macroMarkersPanelItemViewModel?.item?.timelineItemViewModel?.contentItems?.[0]?.transcriptSegmentViewModel;
              if (modernRenderer?.simpleText) {
                  fullTranscript += modernRenderer.simpleText + ' ';
              }
          }
      }

      return fullTranscript.trim();
  }

  function extractTranscriptFromSegments(segments) {
    if (!Array.isArray(segments) || !segments.length) return '';
    let fullTranscript = '';
    for (const segment of segments) {
      const renderer = segment.transcriptSegmentRenderer;
      if (renderer?.snippet?.runs) {
        for (const run of renderer.snippet.runs) {
          fullTranscript += run.text + ' ';
        }
      }
      else {
        const modernRenderer =
          segment?.macroMarkersPanelItemViewModel?.item?.timelineItemViewModel?.contentItems?.[0]?.transcriptSegmentViewModel;
        if (modernRenderer?.simpleText) {
          fullTranscript += modernRenderer.simpleText + ' ';
        }
      }
    }
    return fullTranscript.trim();
  }

  function getTranscriptTextFromIntercept(detail) {
    if (!detail) return '';
    if (Array.isArray(detail.transcript)) {
      return extractTranscriptFromSegments(detail.transcript);
    }
    if (detail.data) {
      return extractTranscript(detail.data);
    }
    return '';
  }

  function handleTranscriptTextReady(transcriptText, source) {
    if (!transcriptText) {
      return false;
    }
    currentTranscriptText = transcriptText.replace(/&#39;/g, "'");
    renderTranscriptWidget({
      text: currentTranscriptText,
      title: transcriptTitle,
      channelName: transcriptChannelName
    });
    transcriptRequestPending = false;
    document.documentElement.removeAttribute('data-xt-transcript-wanted');
    if (transcriptButtonClickCallback) {
      transcriptButtonClickCallback();
      transcriptButtonClickCallback = null;
    }
    return true;
  }


  async function getTranscript(langOption) {
    const rawTranscript = await getRawTranscript(langOption.link);
    const transcript = rawTranscript.map((item) => { return item.text; }).join(' ');
    return transcript;
  }


  async function getRawTranscript(link) {
    const transcriptPageResponse = await fetch(link);
    const transcriptPageXml = await transcriptPageResponse.text();
    const xml = (new DOMParser()).parseFromString(transcriptPageXml, 'text/xml');
    const textNodes = xml.querySelectorAll('text');
    return Array.from(textNodes).map(i => {
      return {
        start: i.getAttribute("start"),
        duration: i.getAttribute("dur"),
        text: i.textContent
      };
    });
  }


  var renderTranscriptWidget = function(params){
    var settings = Starter.getSettings();
    var apiKey = '';   // 12.0.0: no key leaves the extension
    var settingEnabled = settings.sourceList.youtag;
    var query = getSearchQuery();
    var pur = Common.hasVolumes() ? 0 : 1;
    var version = chrome.runtime.getManifest().version;
    
    // Store title and channelName for later use
    if (params.title) transcriptTitle = params.title;
    if (params.channelName) transcriptChannelName = params.channelName;
    if (params.text) currentTranscriptText = params.text;
    
    var buttons = `
      <button class="xt-transcript-summarize-btn xt-ke-btn" data-url="https://chatgpt.com">${SVGIcons.chatgpt} ChatGPT</button>
      <button class="xt-transcript-summarize-btn xt-ke-btn" data-url="https://claude.ai/chats">${SVGIcons.claude} Claude</button>
      <button class="xt-transcript-summarize-btn xt-ke-btn" data-url="https://gemini.google.com">${SVGIcons.gemini} Gemini</button>
      <button class="xt-transcript-summarize-btn xt-ke-btn" data-url="https://chat.deepseek.com">${SVGIcons.deepseek} Deepseek</button>
    `;
    
    var iframeSrc = 'https://keywordseverywhere.com/ke/widget.php?source=yvsummarize&enabled=' + settingEnabled + '&pur=' + pur + '&darkmode=' + isDarkMode() + '&query=' + encodeURIComponent(Common.escapeHtml(query)) + '&country=' + settings.country + '&version=' + version + Common.widgetAuthParams();
    let html = [
      '<div class="xt-close">✖</div>',
      `<h3><img src="${chrome.runtime.getURL('img/icon64.png')}"> Summarize This Video</h3>`,
      `<div class="xt-transcript-summarize-buttons">
        ${buttons}
      </div>`,
      '<div class="xt-widget-iframe"><iframe src="' + iframeSrc + '" scrolling="no"></div>'
    ].join('\n');
    var selector = 'xt-yt-transcript-widget';
    var $root = $('#' + selector);
    var existingIframe = $root.find('iframe')[0];
    var existingSrc = existingIframe ? existingIframe.getAttribute('src') : '';
    if (existingIframe && existingSrc === iframeSrc && $root.data('xt-rendered')) {
      return;
    }
    $root.html(html);
    $root.data('xt-rendered', true);
    $root.addClass('xt-ke-card');
    checkWidgetsOrder();
    $root.find('.xt-close').click(function(){
      $root.hide();
    });
    $root.find('.xt-transcript-summarize-btn').click(function(e){
      var buttonUrl = this.dataset.url;
      
      // Ensure we have title and channel name (get from page if not set)
      if (!transcriptTitle) transcriptTitle = getVideoTitleFromPage();
      if (!transcriptChannelName) transcriptChannelName = getChannelNameFromPage();
      
      $('[visibility="ENGAGEMENT_PANEL_VISIBILITY_EXPANDED"]').css('order', 1);
      // If transcript is not available, trigger button click to get it
      if (!currentTranscriptText) {
        // Set up callback to send message once transcript is received
        transcriptButtonClickCallback = function() {
          chrome.runtime.sendMessage({
            cmd: 'yt.transcript.summarize',
            data: {
              url: buttonUrl,
              text: currentTranscriptText,
              title: transcriptTitle,
              videoUrl: document.location.href,
              channelName: transcriptChannelName
            }
          }, function(){});   // Firefox: an answer-less sendMessage would log an unhandled rejection
        };
        
        // Trigger the transcript button click
        getTranscriptByButtonClick(transcriptTitle, transcriptChannelName);
      } else {
        // Transcript already available, send message immediately
        chrome.runtime.sendMessage({
          cmd: 'yt.transcript.summarize',
          data: {
            url: buttonUrl,
            text: currentTranscriptText,
            title: transcriptTitle,
            videoUrl: document.location.href,
            channelName: transcriptChannelName
          }
        }, function(){});
      }
    });
  };


  var renderOptimizeWidget = function(res){
    var settings = Starter.getSettings();
    var apiKey = '';   // 12.0.0: no key leaves the extension
    var settingEnabled = settings.sourceList.youtag;
    var query = getSearchQuery();
    var pur = Common.hasVolumes() ? 0 : 1;
    var version = chrome.runtime.getManifest().version;
    var buttons = `
      <button class="xt-optimize-btn xt-ke-btn" data-url="https://chatgpt.com">${SVGIcons.chatgpt} ChatGPT</button>
      <button class="xt-optimize-btn xt-ke-btn" data-url="https://claude.ai/chats">${SVGIcons.claude} Claude</button>
      <button class="xt-optimize-btn xt-ke-btn" data-url="https://gemini.google.com">${SVGIcons.gemini} Gemini</button>
      <button class="xt-optimize-btn xt-ke-btn" data-url="https://chat.deepseek.com">${SVGIcons.deepseek} Deepseek</button>
    `;
    let html = [
      '<div class="xt-close">✖</div>',
      `<h3><img src="${chrome.runtime.getURL('img/icon64.png')}"> Optimize This Video</h3>`,
      `<div class="xt-optimize-buttons">
        ${buttons}
      </div>`,
      `<div id="xt-optimize-wait-message" class="xt-hidden">Please wait for the Search Insights widget to finish computing all the data.</div>`,
      '<div class="xt-widget-iframe"><iframe src="https://keywordseverywhere.com/ke/widget.php?source=yvoptimize&enabled=' + settingEnabled + '&pur=' + pur + '&darkmode=' + isDarkMode() + '&query=' + encodeURIComponent(Common.escapeHtml(query)) + '&country=' + settings.country + '&version=' + version + Common.widgetAuthParams() + '" scrolling="no"></div>'
    ].join('\n');
    var selector = 'xt-yt-optimize-widget';
    var $root = $('#' + selector);
    $root.html(html);
    $root.addClass('xt-ke-card');
    checkWidgetsOrder();
    $root.find('.xt-close').click(function(){
      $root.hide();
    });
    $root.find('.xt-optimize-btn').click(async function(e){
      // if (advancedMetricsLoading) {
      //   $('#xt-rank-wait-message').removeClass('xt-hidden');
      //   return;
      // }
      const url = this.dataset.url;
      const llmSource = getLLMSourceFromUrl(url);
      const template = await getOptimizeTemplate(llmSource);
      rankTemplateData.search_query = getSearchQuery();
      rankTemplateData.optimization_score = res.optimizationScore;
      rankTemplateData.optimization_score_level =
        res.optimizationScore >= 90 ? 'high' :
        res.optimizationScore >= 75 ? 'medium' :
        res.optimizationScore >= 0 ? 'low' : '';
      rankTemplateData.engagement_score = res.engagementScore;
      rankTemplateData.engagement_score_level =
        res.engagementScore >= 6 ? 'high' :
        res.engagementScore >= 3 ? 'medium' :
        res.engagementScore >= 0 ? 'low' : '';
      rankTemplateData.views_per_day = parseInt(res.viewsPerDay.replace(/,/g, ''));
      rankTemplateData.views_per_day_level =
        rankTemplateData.views_per_day >= 6 ? 'high' :
        rankTemplateData.views_per_day >= 3 ? 'medium' :
        rankTemplateData.views_per_day >= 0 ? 'low' : '';
      rankTemplateData.topic_expertise = res.expertisePoints;
      rankTemplateData.topic_expertise_level =
        res.expertisePoints >= 10 ? 'high' :
        res.expertisePoints >= 5 ? 'medium' :
        res.expertisePoints >= 0 ? 'low' : '';
      rankTemplateData.total_subscriber_count = res.subscribers;
      rankTemplateData.total_subscriber_count_level = getSubscriberLevel(rankTemplateData.total_subscriber_count);
      rankTemplateData.broad_match_in_title = res.keywordOptimization?.broadMatchesTitle;
      rankTemplateData.broad_match_in_title_level = res.keywordOptimization?.broadMatchesTitle >= 10 ? 'high' : 'low';
      rankTemplateData.broad_match_in_description = res.keywordOptimization?.broadMatchesDescr;
      rankTemplateData.broad_match_in_description_level = res.keywordOptimization?.broadMatchesDescr >= 10 ? 'high' : 'low';
      rankTemplateData.exact_match_in_title = res.keywordOptimization?.exactMatchesTitle;
      rankTemplateData.exact_match_in_title_level = res.keywordOptimization?.exactMatchesTitle >= 10 ? 'high' : 'low';
      rankTemplateData.exact_match_in_description = res.keywordOptimization?.exactMatchesDescr;
      rankTemplateData.exact_match_in_description_level = res.keywordOptimization?.exactMatchesDescr >= 10 ? 'high' : 'low';
      rankTemplateData.total_tag_characters = res.tagsCharsLenPoints;
      rankTemplateData.total_tag_characters_level =
        res.tagsCharsLenPoints > 6 ? 'high' :
        res.tagsCharsLenPoints >= 4 ? 'medium' :
        'low';
      rankTemplateData.total_tags = res.tagsLenPoints;
      rankTemplateData.total_tags_level =
        res.tagsLenPoints > 6 ? 'high' :
        res.tagsLenPoints >= 4 ? 'medium' :
        'low';

      if (!template || !template.prompt) { Common.notify('Keywords Everywhere could not load the prompt template. Please try again in a minute.'); return; }

      const prompt = generatePrompt(template.prompt, rankTemplateData);
      chrome.runtime.sendMessage({
        cmd: 'prompt_pending.set',
        data: {
          url: url,
          prompt: prompt
        }
      }, function(){});
    });
  };


  var parseYTInitialData = function(contents){
    if (!contents) return {};
    var videoPrimaryInfoRenderer = contents[0].videoPrimaryInfoRenderer;
    var videoSecondaryInfoRenderer = contents[1].videoSecondaryInfoRenderer;
    var title = getObjValue(videoPrimaryInfoRenderer, '.title.runs[0].text');
    var views = getObjValue(videoPrimaryInfoRenderer, '.viewCount.videoViewCountRenderer.viewCount.simpleText');
    views = views.replace(/,/g, '');
    views = parseInt(views);
    var owner = getObjValue(videoSecondaryInfoRenderer, '.owner.videoOwnerRenderer.title.runs[0].text');
    var subscribersStr = getObjValue(videoSecondaryInfoRenderer, '.owner.videoOwnerRenderer.subscriberCountText');
    var subscribers = 0;
    if (subscribersStr) {
      subscribersStr = subscribersStr.runs[0].text;
      subscribersStr = subscribersStr.replace(/ subscribers/);
      subscribersStr = subscribersStr.replace(/,/g, '');
      var multiplier = 1;
      if (subscribersStr.indexOf('K') !== -1) multiplier = 1000;
      if (subscribersStr.indexOf('M') !== -1) multiplier = 1000000;
      subscribers = parseFloat(subscribersStr) * multiplier;
    }
    var descriptionLines = getObjValue(videoSecondaryInfoRenderer, '.description');
    if (descriptionLines) {
      descriptionLines = descriptionLines.runs.map(function(item){
        return item.text;
      });
    }
    else descriptionLines = [];
    var description = descriptionLines.join(' ');
    var res = {
      title,
      description,
      views,
      subscribers,
      owner
    };
    return res;
  };


  var getObjValue = function(o, s) {
    if (!o) {
      return '';
    }
    s = s.replace(/\[(\w+)\]/g, '.$1'); // convert indexes to properties
    s = s.replace(/^\./, '');
    var a = s.split('.');
    for (var i = 0, n = a.length; i < n; ++i) {
      var k = a[i];
      if (k in o) {
        o = o[k];
      } else {
        return '';
      }
    }
    return o;
  };


  var getVideoInsights = async function(html){
    var dom = (new DOMParser()).parseFromString(html, "text/html");
    let info = await getVideoInfo(dom, html, {
      getTotalVideos: true
    });
    let HDPoints = 2 * calcHDPoints(info.quality);
    let videoLenPoints = 4 * calcVideoLenPoints(info.lengthSeconds);
    let keywordOptimization = {
      sum: 0,
      broadMatchesTitle: 0,
      broadMatchesDescr: 0,
      exactMatchesTitle: 0,
      exactMatchesDescr: 0
    };
    let tags = info.keywords || [];
    tags.map(tag => {
      let res = calcKeywordsOptimizationPoints(tag, info.title, info.description, [10,10,20,10]);
      for (let key in keywordOptimization) {
        if (key !== 'sum' && res[key] > 0) keywordOptimization[key] = res[key];
      }
    });
    for (let key in keywordOptimization) {
      if (key !== 'sum') keywordOptimization.sum  += keywordOptimization[key];
    }
    if (!tags.length) rankTemplateData.all_tags = "The video does not have any tags";
    // with the Tags widget switched off the tags are not looked up (the lookup costs credits; 2026-11-10 review, H17):
    // the Optimize prompt then gets the tag list without volumes
    else if ((Starter.getSettings().sourceList || {}).youtag) getTagsMetrics(tags);
    else rankTemplateData.all_tags = tags.join('\n');
    let tagsLen = (info.keywords || []).length;
    let tagsLenPoints = calcTagsLenPoints(info.keywords);
    let tagsCharsLen = (info.keywords || []).join('').length;
    let tagsCharsLenPoints = calcTagsCharsLenPoints(info.keywords);
    let optimizationScore = HDPoints + videoLenPoints + keywordOptimization.sum + tagsLenPoints + tagsCharsLenPoints;
    let optimizationHint = `
      <table class="xt-video-insights-table">
        <tr><td>Video Quality</td><td class="xt-ke-text-right"><span class="xt-ke-badge xt-ke-badge-light xt-ke-px-10px">${HDPoints}/10</span></td></tr>
        <tr><td>Video Length</td><td class="xt-ke-text-right"><span class="xt-ke-badge xt-ke-badge-light xt-ke-px-10px">${videoLenPoints}/20</span></td></tr>
        <tr><td>Broad Match in Title</td><td class="xt-ke-text-right"><span class="xt-ke-badge xt-ke-badge-light xt-ke-px-10px">${keywordOptimization.broadMatchesTitle}/20</span></td></tr>
        <tr><td>Broad Match in Description</td><td class="xt-ke-text-right"><span class="xt-ke-badge xt-ke-badge-light xt-ke-px-10px">${keywordOptimization.broadMatchesDescr}/10</span></td></tr>
        <tr><td>Exact Match in Title</td><td class="xt-ke-text-right"><span class="xt-ke-badge xt-ke-badge-light xt-ke-px-10px">${keywordOptimization.exactMatchesTitle}/10</span></td></tr>
        <tr><td>Exact Match in Description</td><td class="xt-ke-text-right"><span class="xt-ke-badge xt-ke-badge-light xt-ke-px-10px">${keywordOptimization.exactMatchesDescr}/10</span></td></tr>
        <tr><td>Total Tag Characters (${tagsCharsLen})</td><td class="xt-ke-text-right"><span class="xt-ke-badge xt-ke-badge-light xt-ke-px-10px">${tagsCharsLenPoints}/10</span></td></tr>
        <tr><td>Total Tags (${tagsLen})</td><td class="xt-ke-text-right"><span class="xt-ke-badge xt-ke-badge-light xt-ke-px-10px">${tagsLenPoints}/10</span></td></tr></tr>
        <tr><td><span class="xt-ke-bold">Total</span></td><td class="xt-ke-text-right"><span class="xt-ke-badge xt-ke-badge-light xt-ke-px-10px xt-ke-bold">${optimizationScore}/100</span></td></tr>
      </table>
    `;
    let likes = info.likes || 0;
    let dislikes = info.dislikes || 0;
    let viewCount = info.viewCount || 0;
    let approvalScore = 0;
    let engagementScore = 0;
    let commentsCount = info.commentsCount ? info.commentsCount.count : 0;
    if (likes + dislikes > 0) {
      approvalScore = Math.round(likes * 100 / (likes + dislikes));
      engagementScore = parseFloat(((likes + dislikes + commentsCount) * 100 / viewCount).toFixed(2));
    }
    let subscribers = info.subscribers;
    let viewsPerDay = formatViewsPerDay(viewCount, info.publishDate);
    let channelTotalViews = info.channelTotalViews || '';
    let country = info.country || '';
    let channelTotalVideos = info.channelTotalVideos || '';
    let expertisePoints = calcExpertisePoints(info.channelId, info.ytInitialData);
    return {
      optimizationScore,
      optimizationHint,
      HDPoints,
      videoLenPoints,
      keywordOptimization,
      tagsLenPoints,
      tagsCharsLenPoints,
      approvalScore,
      engagementScore,
      viewsPerDay,
      expertisePoints,
      subscribers,
      channelTotalVideos,
      channelTotalViews,
      country
    };
  };


  const getTagsMetrics = list => {
    if (!list || !list.length) return;
    Common.processKeywords({
        keywords: list,
        tableNode: null,
        src: source
      },
      function(json){
        if (json && json.data && Object.keys(json.data).length) {
          const res = [];
          Object.values(json.data).map(item => {
            res.push(item.keyword + ', ' + item.vol);
          })
          rankTemplateData.all_tags = res.join('\n');
        }
      }
    );
  }


  const renderPromoIframe = function(promoParam){
    let query = getSearchQuery();
    var html = Common.renderIframeHTML({
      query: query,
      settingEnabled: true,
      darkMode: isDarkMode(),
      iframeSrcParam: 'freeuser_youtube',
      iframeValidSubParam: promoParam === 'valid_sub'
    });
    let params = {
      parentSelector: '#xt-yt-freeuser-container',
      addMethod: 'prependTo',
      rootId: 'xt-yt-freeuser-container',
      html: html,
      service: 'youtube',
      onAdded: function($root){
        checkWidgetsOrder();
      },
      onReady: function($root){
      }
    };
    $(params.parentSelector).addClass('xt-ke-card');
    let $root = Common.renderGenericWidget(params);
  };


  var renderVideoInsights = function(res){
    var settings = Starter.getSettings();
    var apiKey = '';   // 12.0.0: no key leaves the extension
    var settingEnabled = settings.sourceList.youtag;
    var query = getSearchQuery();
    var pur = Common.hasVolumes() ? 0 : 1;
    var version = chrome.runtime.getManifest().version;
    let html = [
      '<div class="xt-close">✖</div>',
      `<h3><img src="${chrome.runtime.getURL('img/icon64.png')}"> Video Insights</h3>`,
      `<table>`,
        `<tr><td class="xt-widget-table-td-keyword"><span class="xt-ke-d-flex xt-ke-align-items-center">Optimization Score <svg class="xt-yt-vi-advanced-metrics" data-xt-pk="${Common.popoverKey()}" data-popover="${encodeURIComponent(res.optimizationHint)}" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="feather feather-info xt-ke-ml-sm"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg></span></td><td><span class="xt-ke-badge xt-ke-badge-light xt-ke-px-10px">${res.optimizationScore}/100</span></td></tr>`,
        // `<tr><td class="xt-widget-table-td-keyword">Approval Score</td><td><span class="xt-ke-badge xt-ke-badge-light xt-ke-px-10px">${res.approvalScore}%</span></td></tr>`,
        `<tr><td class="xt-widget-table-td-keyword">Engagement Score</td><td><span class="xt-ke-badge xt-ke-badge-light xt-ke-px-10px">${res.engagementScore}%</span></td></tr>`,
        `<tr><td class="xt-widget-table-td-keyword">Views Per Day</td><td><span class="xt-ke-badge xt-ke-badge-light xt-ke-px-10px">${res.viewsPerDay}</span></td></tr>`,
        `<tr><td class="xt-widget-table-td-keyword">Topic Expertise</td><td><span class="xt-ke-badge xt-ke-badge-light xt-ke-px-10px">${res.expertisePoints === null || typeof res.expertisePoints === 'undefined' ? '-' : res.expertisePoints + '%'}</span></td></tr>`,
        res.subscribers ? `<tr><td class="xt-widget-table-td-keyword">Total Subscribers</td><td><span class="xt-ke-badge xt-ke-badge-light xt-ke-px-10px">${res.subscribers.toLocaleString()}</span></td></tr>` : '',
        res.channelTotalVideos ? `<tr><td class="xt-widget-table-td-keyword">Total Channel Videos</td><td><span class="xt-ke-badge xt-ke-badge-light xt-ke-px-10px">${res.channelTotalVideos.toLocaleString()}</span></td></tr>` : '',
        res.channelTotalViews ? `<tr><td class="xt-widget-table-td-keyword">Total Channel Views</td><td><span class="xt-ke-badge xt-ke-badge-light xt-ke-px-10px">${res.channelTotalViews.toLocaleString()}</span></td></tr>` : '',
        res.country ? `<tr><td class="xt-widget-table-td-keyword">Channel Country</td><td><span class="xt-ke-badge xt-ke-badge-light xt-ke-px-10px">${res.country}</span></td></tr>` : '',
      `</table>`,
      '<div class="xt-copy-export-row">',
        '<button class="xt-copy-csv xt-ke-btn" title="Copy">' + Common.getIcon('copy') + ' Copy</button>',
        '<button class="xt-export-csv xt-ke-btn" title="Export">' + Common.getIcon('export') + ' Export</button>',
      '</div>',
      `<div><a href="https://keywordseverywhere.com/youtube-metrics.html" target="_blank">How these metrics are calculated</a></div>`,
      '<div class="xt-widget-iframe"><iframe src="https://keywordseverywhere.com/ke/widget.php?source=yvinsights&enabled=' + settingEnabled + '&pur=' + pur + '&darkmode=' + isDarkMode() + '&query=' + encodeURIComponent(Common.escapeHtml(query)) + '&country=' + settings.country + '&version=' + version + Common.widgetAuthParams() + '" scrolling="no"></div>'
    ].join('\n');
    var selector = 'xt-yt-avg-widget';
    var $root = $('#' + selector);
    if (!$root[0] || $root.is(':hidden')) {
      $root = $('<div>', {id: selector, class: "xt-widget-table" }).prependTo('#xt-yt-widgets-avg-container');
    }
    $root.html(html);
    checkWidgetsOrder();
    $root.find('.xt-close').click(function(){
      $root.hide();
    });
    $root.find('.xt-copy-csv').click(function(e){
      Common.exportTableToCSV({
        table: $root.find('table'),
        method: 'copy'
      });
    });
    $root.find('.xt-export-csv').click(function(e){
      Common.exportTableToCSV({
        table: $root.find('table'),
        method: 'export',
        filename: 'videoinsights-' + videoTitle.replace(/\s+/g, '_') + '.csv'
      });
    });
  };


  var processTags = function(keywords, usage){
    Common.processKeywords({
        keywords: keywords,
        tableNode: null,
        src: source
      },
      function(json){
        processYTKeywordsResponse( json, keywords, usage );
      }
    );
  };


  var getVideoIdFromURL = function(){
    var res = '';
    var matches = document.location.href.match(/watch\?v=([\w-]+)/);
    if (matches) res = matches[1];
    return res;
  };


  var processYTKeywordsResponse = function( json, keywords, usage ){
    widgetRows = [];
    var data = json.data;
    if (json.error_code === 'NOCREDITS' || json.error_code === 'NO_API_KEY') {
      if ($('#xt-yt-keywords .xt-widget-table-td-keyword').length > 0) return;
      for (var keyword of keywords) {
        var keywordLC = keyword.toLowerCase();
        if (usage) widgetRows.push({keyword: keyword, usage: usage[keywordLC]});
        else widgetRows.push({keyword: keyword});
      }
      Common.renderWidgetTable(widgetRows, getRenderParams({json: null, nocredits: true}));
      return;
    }

    if (typeof json.data !== 'object') return;
    for (var key in json.data) {
      var item = json.data[key];
      var keywordLC = item.keyword.toLowerCase();
      if (usage && typeof usage[keywordLC] !== 'undefined') {
        item.usage = usage[keywordLC];
      }
      else {
      }
      widgetRows.push(item);
    }
    if (!widgetRows.length) return;
    widgetRows.sort(function(a,b){
      var aUsage = a.usage;
      var bUsage = b.usage;
      let res;
      if (aUsage && bUsage) {
        res = bUsage - aUsage;
      }
      if (res) return res;
      var aVol = parseInt(String(a.vol).replace(/[,.\s]/g, ''), 10) || 0;   // a row without a volume ("-") sorts as 0, not NaN
      var bVol = parseInt(String(b.vol).replace(/[,.\s]/g, ''), 10) || 0;
      return bVol - aVol;
    });
    let mostUsedTags = [];
    widgetRows.map(item => {
      mostUsedTags.push(item.keyword + ', ' + item.vol);
    });
    rankTemplateData.most_used_video_tags = mostUsedTags.join('\n');
    Common.renderWidgetTable(widgetRows, getRenderParams({json: json}));
  };


  var initWindowMessaging = function(){
    window.addEventListener("message", function(event){
      var payload = event.data;
      if (!payload || typeof payload !== 'object') return;
      var cmd = payload.cmd;
      var data = payload.data;
      if (payload.cmd === 'xt-get-config') {
        var obj;
        if (payload.data) {
          try {
            obj = JSON.parse( payload.data );
            if (onConfigReceived) onConfigReceived(obj);
          } catch(e) {
            obj = {};
          }
        }
      }
      else if (cmd === 'xt.resize') {
        if (event.origin !== 'https://keywordseverywhere.com' || !data) return;   // our own frames only
        var height = data.height;
        var source = data.source;
        var selector = '';
        if (source === 'youtube' || source === 'yvinsights' || source === 'ysinsights') selector = '#xt-yt-avg-widget .xt-widget-iframe';
        else if (source === 'trend' || source === 'ytrend') selector = '#xt-trend-chart-root .xt-widget-iframe';
        else if (source === 'tags') selector = '#xt-yt-keywords .xt-widget-iframe';
        else if (source === 'yttrendkw') selector = '#xt-yt-trenkw .xt-widget-iframe';
        else if (source === 'yttopkw') selector = '#xt-yt-topkw .xt-widget-iframe';
        else if (source === 'ytltkwid') selector = '#xt-yt-ltkwid .xt-widget-iframe';
        else if (source === 'ytrank') selector = '#xt-yt-widgets-rank-container .xt-widget-iframe';
        else if (source === 'also') selector = '#xt-yt-also .xt-widget-iframe';
        else if (source === 'free_youtube_search_volume') selector = '.xt-youtube-query .xt-widget-iframe';
        else if (source.indexOf('freeuser') !== -1) selector = '#xt-yt-freeuser-container';
        else if (source === 'yvsummarize') selector = '#xt-yt-transcript-widget';
        else if (source === 'yvoptimize') selector = '#xt-yt-optimize-widget';
        if (!selector) return;
        if (height <= 0) return;
        if (data.isEmpty) height = 0;
        $(selector + ' iframe').height(height);
        // an empty frame leaves no blank band in the card (owner 2026-11-07: the Optimize card's dead space)
        var $wrap = $(selector).filter('.xt-widget-iframe').add($(selector).find('.xt-widget-iframe'));
        $wrap.toggleClass('xt-frame-empty', !!data.isEmpty || height < 10);
      }
      else if (cmd === 'xt.yt.getVideos') {
        $('#xt-yt-videos-iframe iframe')[0].contentWindow.postMessage({cmd: 'xt.yt.videos', data: videoCache}, '*');
      }
    }, false);
  };


  var transcriptRequestPending = false;
  var transcriptTitle = '';
  var transcriptChannelName = '';
  var currentTranscriptText = '';
  var transcriptButtonClickCallback = null;
  var transcriptVideoId = '';   // the video the pending transcript request was made for

  // an answer is taken only for the video it was asked for, while that video is still the one on screen: a late answer
  // of the previous video came out under the next video's title (reviewer round 1, R32). answerVideoId is the stamp
  // cs-youtube-ajax.js puts on the event and on the template (the video on screen when the request left)
  var isTranscriptOfPendingVideo = function(answerVideoId){
    if (!transcriptVideoId) return false;
    if (transcriptVideoId !== getVideoIdFromURL()) return false;
    return answerVideoId === transcriptVideoId;
  };

  var initTranscriptListener = function(){
    // Listen for intercepted transcript responses via custom event
    window.addEventListener('xt-youtube-transcript', function(event) {
      if (!transcriptRequestPending) return;
      if (!isTranscriptOfPendingVideo(event.detail && event.detail.videoId)) return;
      const transcriptText = getTranscriptTextFromIntercept(event.detail);
      handleTranscriptTextReady(transcriptText, 'event');
    });

    // Also check for template elements (fallback method)
    var checkTranscriptTemplates = setInterval(function(){
      var templates = document.querySelectorAll('template[data-type="transcript"]');
      if (templates.length > 0 && transcriptRequestPending) {
        for (var i = 0; i < templates.length; i++) {
          var template = templates[i];
          if (!isTranscriptOfPendingVideo(template.getAttribute('data-video-id'))) {
            template.remove();   // another video's answer (R32)
            continue;
          }
          try {
            var json = JSON.parse(template.textContent);
            var transcriptText = extractTranscript(json);
            if (handleTranscriptTextReady(transcriptText, 'template')) {
              template.remove();
              break;
            }
          } catch (e) {
          }
        }
      }
    }, 500);
  };


  var getVideoTitleFromPage = function(){
    // Try multiple selectors to get video title
    var title = '';
    var titleEl = document.querySelector('h1.ytd-watch-metadata yt-formatted-string, h1.ytd-watch-metadata, #title h1 yt-formatted-string, ytd-watch-metadata h1');
    if (titleEl) {
      title = titleEl.textContent || titleEl.innerText || '';
    }
    return title.trim();
  };

  var getChannelNameFromPage = function(){
    // Try multiple selectors to get channel name
    var channelName = $('.ytd-channel-name #text').attr('title') || $('.ytd-channel-name #text').first().text() || '';
    return channelName.trim();
  };

  var getTranscriptByButtonClick = function(title, channelName){
    // If title/channelName not provided, try to get from page DOM
    if (!title) title = getVideoTitleFromPage();
    if (!channelName) channelName = getChannelNameFromPage();
    
    transcriptTitle = title;
    transcriptChannelName = channelName;
    transcriptVideoId = getVideoIdFromURL();   // answers for any other video are refused (R32)
    transcriptRequestPending = true;
    document.documentElement.setAttribute('data-xt-transcript-wanted', '1');   // read by cs-youtube-ajax.js

    // the "Show transcript" button: by its English label, else by its place in the description's transcript section
    // (the label is translated on other interface languages; 2026-11-10 review, M45)
    var findButton = function(){
      return document.querySelector('button[aria-label="Show transcript"]')
        || document.querySelector('ytd-video-description-transcript-section-renderer button');
    };
    var tries = 0;
    var attempt = function(){
      if (!transcriptRequestPending) return;
      var button = findButton();
      if (button) return button.click();
      if (++tries < 4) return setTimeout(attempt, 1000);
      // not found after three seconds: the request ends, and the user is told
      transcriptRequestPending = false;
      document.documentElement.removeAttribute('data-xt-transcript-wanted');
      renderTranscriptWidget({text: ''});
      Common.notify('The transcript of this video could not be opened. Open "Show transcript" under the video and try again.');
    };
    attempt();
  };


  var processKeywords = function( keywords, table ){
    Common.processKeywords({
        keywords: Object.keys( keywords ),
        tableNode: table,
        src: source
      },
      function(json){
      }
    );
  };


  var processQueryResponse = function( json ){
    var data;
    if (json && !json.error && Array.isArray(json.data)) data = json.data[0];   // an error answer carries a message, not rows (review M13)
    var $node = addSearchQueryLine();
    if (!data) {
      Common.processEmptyData(json, $node);
      return;
    }
    else {
      if(data.vol != '-') {
        rankTemplateData.search_volume = data.vol;
        Common.addKeywords(data.keyword);
        var html = '<span class="xt-sg xt-sg-line">' + Common.getResultBlockHTML(data) + '</span>';   // 12.0.0: the column block (mockup youtube.html)
        html = Common.appendStar(html, data);
        html = Common.appendKeg(html, json, data);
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


  var addSearchQueryLine = function(){
    var $node = $('#xt-info');
    if (!$node.length) {
      $node = $('<div/>', {
          class: 'xt-youtube-query'
        })
        .attr('id', 'xt-info');
      $node
        .insertAfter( $(rootSel)[0] );
      if ($('.ytSearchboxComponentInputBox, #search-form')[0]){
        $node.css({
          'margin-left': $('.ytSearchboxComponentInputBox, #search-form')[0].getBoundingClientRect().left,
          'top': '-8px'
        });
      }

      if (!$('#xt-' + source + '-offset')[0]) {
        $('<div id="xt-' + source + '-offset"></div>').insertAfter($('#masthead-positioner-height-offset'));
      }
    }
    return $node;
  };


  var initURLChangeListener = function( cbProcessPage ){
    var url = document.location.href;
    var timer = setInterval(function(){
      if (!chrome.runtime || !chrome.runtime.id) { clearInterval(timer); return; }   // the extension was updated: this copy retires
      if ( url !== document.location.href ) {
        if (url.indexOf('feature=youtu.be') !== -1) {
          url = document.location.href;
          return;
        }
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
      if ($node.hasClass('gsq_a')) {
        delayProcessSuggestions($node);
      }
      else if ($node.attr('role') === 'presentation') {
        delayProcessSuggestions($node);
      }
      else {
        var list = $node.find('ul[role=listbox]')[0];
        if (list) {
          delayProcessSuggestions($node);
        }
      }
    }
  };


  var delayProcessSuggestions = function($node){
    if (!suggestionsTimer) {
      suggestionsList = {};
      $('.xt-suggestions-search').remove();
    }
    if (suggestionsTimer) clearTimeout(suggestionsTimer);
    suggestionsTimer = setTimeout(function(){
      var list = $('.ytSearchboxComponentSuggestionsContainer, .sbdd_a ul[role=listbox]')[0];
      if (list) {
        $(list).find('[role=presentation]').map(function(i, node){
          processSuggestion(node);
        });
        processSuggestionsList();
        suggestionsTimer = null;
      }
    }, 1000);
  };


  var processSuggestion = function(node){
    var $node = $(node);
    var type = 'table';
    var option = $node.find('table tr td')[0];
    if (!option) {
      option = $node.find('div[role=option]')[0];
      type = 'ul';
    }
    if (!option) return;
    var keyword;
    if (type === 'table') {
      keyword = $(option).find('span').get(0).textContent;
    }
    else {
      keyword = $(option).find('.ytSuggestionComponentLeftContainer > span').get(0).textContent;
      // keyword = $(option).find('.sbqs_c, .sbpqs_a').text();
    }
    keyword = Common.cleanKeyword(keyword);
    suggestionsList[keyword] = option;
  };


  var processSuggestionsList = function(){
    var list = $.extend({}, suggestionsList);
    var key = Object.keys(list).join('');
    if (cachedSuggestions[key]) {
      processSuggestionsListResponse(cachedSuggestions[key], list);
      return;
    }
    suggestionsTimer = null;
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
      if (!node) continue;
      $node.find('.xt-suggestions-search').remove();
      // 12.0.0 (mockup youtube.html, approved 2026-11-07): the figures as the column block used on Google
      var $span = $('<span/>').addClass('xt-suggestions-search xt-sg');
      if (item.vol != '-' && item.vol != '0') {
        var html = Common.getResultBlockHTML(item);
        var color = Common.highlight(item);
        if (color) {
          $span.addClass('xt-highlight');
          $span.css({background: color});
        }
        $span.html(html);
      }
      else {
        $span.addClass('xt-sg-empty');
      }
      if ($node.find('.sbqs_c, .sbpqs_a')[0]) $node.find('.sbqs_c, .sbpqs_a').append( $span );
      else $node.append( $span );
    }
    var $parent = $($('ul[role=listbox] li')[0]);
    $parent.css('overflow', 'visible');
    var filename = document.location.host.replace('www.', '') + '-' + getSearchQuery() + '.csv';
    Common.addCopyExportButtons($parent, data, filename);
    $('#xt-suggestions-export').addClass('xt-yt-export');   // chips (style.css)
  };


  var initVideosMutationObserver = function( target ){
    var plan = Common.getPlan();
    // the listing figures are a free feature (owner 2026-10-31): a plan with credits or the "YouTube features free" switch
    if (!Common.hasVolumes() && !(Common.getConfig() || {}).yFeaturesFree) return;
    var settings = Starter.getSettings();
    if (!target) return;
    if (videosObserver) videosObserver.disconnect();

    // if (settings.showYoutubeAdvancedMetrics) return;
    videosObserver = new MutationObserver(function(mutations) {
      mutations.forEach(function(mutation) {
        if (mutation.type === 'childList') {
          if (!mutation.addedNodes.length) return;
          for (var i = 0, len = mutation.addedNodes.length; i < len; i++) {
            var node = mutation.addedNodes[i];
            if (node.tagName === 'YTD-VIDEO-RENDERER' && node.getAttribute('hidden') === null) {
              clearTimeout(processVideosTimer);
              processVideosTimer = setTimeout(function(){
                runVideosProcessing();
              }, 500);
              getAdvancedMetricsForNode(node);
            }
          }
        }
      });
    });

    var config = { subtree: true, childList: true, characterData: true };
    videosObserver.observe(target, config);
  };


  var runVideosProcessing = function(){
    if (processedVideosCount >= 20) return;
    resetVideoCache();
    processVideosList($('YTD-VIDEO-RENDERER'));
    processShorts($('ytm-shorts-lockup-view-model'));
    var settings = Starter.getSettings();
    if (settings.showYoutubeAdvancedMetrics) {
      getAdvancedMetricsClickHandler();
    }
  };


  var processVideosList = function(children){
    for (var i = 0, len = children.length; i < len; i++) {
      var node = children[i];
      // var $node = $(node);
      if (node.tagName === 'YTD-VIDEO-RENDERER' && node.getAttribute('hidden') === null) {
        processVideoItem(node);
        processedVideosCount++;
      }
    }
  };


  var processShorts = function(children){
    for (var i = 0, len = children.length; i < len; i++) {
      if (i >= 4) return;
      var node = children[i];
      processShort(node);
    }
  };


  var processShort = function(node){
    const $node = $(node);
    const res = {};
    res.url = $node.find('a')[0].href;
    res.title = $node.find('h3[aria-label]').attr('aria-label');
    shortsCache.cache[res.url] = res;
    shortsCache.order.push(res);
  };


  var processVideoItem = function(node){
    var query = getSearchQuery();
    if (lastActiveQuery !== query) {
      resetVideoCache();
      lastActiveQuery = query;
    }
    var $node = $(node);
    var href = node.querySelector('a').href;
    var res = getVideoData($node);
    if (videoCache.order.indexOf(href) !== -1) {
      if (avgTimer) clearTimeout(avgTimer);
      avgTimer = setTimeout(function(){
        calcAvg();
      }, 100);
      return;
    }
    videoCache.order.push(href);
    var ignore = false;
    if (node.parentNode.id !== 'contents') {
      ignore = true;
      res.ignore = true;
    }
    videoCache.cache[href] = res;
    if (avgTimer) clearTimeout(avgTimer);
    avgTimer = setTimeout(function(){
      calcAvg();
    }, 100);
    return;

    // loading every videos page
    // getConfig(href, function(configs, html){
    //   try {
    //     var ytplayerConfig = configs.ytplayerConfig;
    //     var ytInitialData = configs.ytInitialData;
    //     var contents = getObjValue(ytInitialData, '.contents.twoColumnWatchNextResults.results.results.contents');
    //     var initData = parseYTInitialData(contents);
    //     var dom = (new DOMParser()).parseFromString(html, "text/html");
    //     var response = JSON.parse(getObjValue(ytplayerConfig, '.args.player_response'));
    //     var data = getObjValue(response, '.microformat.playerMicroformatRenderer') || {};
    //     var res = {};
    //     res.ignore = ignore;
    //     res.ownerChannelName = initData.owner || data.ownerChannelName;
    //     res.viewCount = initData.views || data.viewCount;
    //     res.uploadDate = data.uploadDate;
    //     res.publishDate = data.publishDate;
    //     var date = new Date(data.publishDate);
    //     var days = Math.floor((Date.now() - date.getTime())/(24*3600*1000));
    //     res.publishedDays = days;
    //     res.publishedYears = (days / 365).toFixed(1);
    //     res.title = initData.title || getObjValue(data, 'title.simpleText');
    //     res.description = initData.description || getObjValue(data, 'description.simpleText');
    //     res.subscribers = initData.subscribers;
    //     var queryLC = getSearchQuery().toLowerCase();
    //     if (res.title.toLowerCase().indexOf(queryLC) !== -1) res.titleHasQuery = true;
    //     if (res.description.toLowerCase().indexOf(queryLC) !== -1) res.descriptionHasQuery = true;
    //     videoCache.cache[href] = res;
    //     // console.log(videoCache);
    //     if (avgTimer) clearTimeout(avgTimer);
    //     avgTimer = setTimeout(function(){
    //       calcAvg();
    //     }, 1000);
    //   } catch (e) {
    //   }
    // });
  };


  var getVideoData = function($node){
    var title = $node.find('#video-title').attr('title');
    var titleHasQuery = false;
    var queryLC = getSearchQuery().toLowerCase();
    if (title.toLowerCase().indexOf(queryLC) !== -1) titleHasQuery = true;
    var ownerChannelName = $.trim($node.find('#channel-name yt-formatted-string a')[0].textContent);
    var ownerChannelURL = ($node.find('#channel-name yt-formatted-string a')[0] || {}).href || '';
    var verified = !!$node.find('.badge-style-type-verified')[0];
    var viewCount = 0;
    var age = -1;
    var ageStr = '';
    var duration;
    var durationBadge = $node.find('.ytd-thumbnail-overlay-time-status-renderer .badge-shape-wiz__text')[0];
    if (durationBadge) {
      // "12:34" and "1:02:03": every part counts (an hour-long video used to read as minutes:seconds; review M55)
      duration = durationBadge.textContent.split(':').reduce(function(sum, part){ return sum * 60 + (parseInt(part, 10) || 0); }, 0);
    }
    $node.find('#metadata-line .ytd-video-meta-block').map(function(i, block){
        var text = $.trim(block.textContent);
        // YouTube writes "216K views" or just "216K" (2026), "4 years ago" or "4y ago" / "3mo ago" / "2w ago" / "5d ago" / "6h ago"
        if (text.indexOf('view') !== -1 || text.indexOf('watching') !== -1 || /^[\d.,]+\s*[KMB]?$/i.test(text)) {
          viewCount = parseFloat(text.replace(/,/g, ''));
          if (!viewCount) viewCount = 0;
          if (text.match(/[\d.]\s*K/i)) viewCount *= 1000;
          if (text.match(/[\d.]\s*M/)) viewCount *= 1000000;
          if (text.match(/[\d.]\s*B/)) viewCount *= 1000000000;
        }
        else if (text.indexOf(' ago') !== -1) {
          ageStr = text;
          var m = text.match(/(\d+)\s*([a-z]+)\s+ago/i);
          age = m ? parseInt(m[1]) : -1;
          var unit = m ? m[2].toLowerCase() : '';
          if (/^(y|yr|yrs|year|years)$/.test(unit)) age *= 365;
          else if (/^(mo|mos|month|months)$/.test(unit)) age = Math.round(age*30.5);
          else if (/^(w|wk|wks|week|weeks)$/.test(unit)) age *= 7;
          else if (/^(d|day|days)$/.test(unit)) {}
          else if (/^(h|hr|hrs|hour|hours|m|min|mins|minute|minutes|s|sec|secs|second|seconds)$/.test(unit)) age = 0;
          else age = -1;
        }
    });
    var addedIn7Days = age >= 0 && age <= 7;
    var addedIn6Weeks = age >= 0 && age <= 7*6;
    var res = {
      ownerChannelName,
      ownerChannelURL,
      verified: verified,
      title,
      titleHasQuery,
      viewCount,
      ageStr,
      publishedDays: age,
      duration,
      addedIn7Days,
      addedIn6Weeks
    };
    return res;
  };


  var calcAvg = function(params){
    if (!params) params = {};
    var calcDifficulty = params.difficulty;
    var maxViews = 0;
    var sumDays = 0;
    var hasAgeCount = 0;
    var sumViews = 0;
    var sumAddedIn7Days = 0;
    var sumAddedIn6Weeks = 0;
    // var sumSubscribers = 0;
    var owners = {};
    var timesInTitle = 0;
    var timesInDsc;
    var difficultyAvg;
    var difficultyPoints = 0;
    var difficultyCount = 0;
    var query = getSearchQuery();
    var count = 0;
    var advancedCount = 0;
    var countTotalVerified = 0;
    var percentTotalVerified;
    let totalDuration = 0;
    let maxDuration = 0;
    let durationCount = 0;

    for (var href in videoCache.cache) {
      var item = videoCache.cache[href];
      if (item.advanced && calcDifficulty) {
        let difficulty = getRankingDifficulty(item.advanced);
        item.difficulty = difficulty;
        if (difficulty && difficulty.total >= 0) {
          difficultyPoints += difficulty.total;
          difficultyCount++;
        }
      }
      if (item.ignore) continue;
      count++;
      var viewCount = parseInt(item.viewCount) || 0;
      if (viewCount > maxViews) maxViews = viewCount;
      sumViews += viewCount;
      if (item.addedIn7Days) sumAddedIn7Days++;
      if (item.addedIn6Weeks) sumAddedIn6Weeks++;
      if (item.publishedDays > -1) {
        sumDays += item.publishedDays;
        hasAgeCount++;
      }
      if (!owners[item.ownerChannelName]) {
        // sumSubscribers += item.subscribers;
        owners[item.ownerChannelName] = {videos: 1, views: item.viewCount, index: videoCache.order.indexOf(href), url: item.ownerChannelURL};
      }
      else {
        owners[item.ownerChannelName].videos++;
        owners[item.ownerChannelName].views += item.viewCount;
      }
      if (item.duration && item.duration > 0) {
        totalDuration += item.duration;
        durationCount++;
        if (item.duration > maxDuration) maxDuration = item.duration;
      }
      if (item.verified) countTotalVerified++;
      var title = item.title.toLowerCase();
      // var description = (item.description || '').toLowerCase();
      if (item.titleHasQuery) timesInTitle++;
      if (item.advanced) {
        advancedCount++;
        if (typeof timesInDsc === 'undefined') timesInDsc = 0;
        if (item.advanced.descriptionHasQuery) timesInDsc++;
      }
      // var re = new RegExp(query, 'g');
      // timesInTitle += (title.match(re) || []).length;
      // timesInDsc += (description.match(re) || []).length;
    }
    let averageDuration = durationCount > 0 ? totalDuration / durationCount : 0;
    // no countable videos (a page of shelves only): 0, never NaN (2026-11-10 review, M46)
    var percentInTitle = count ? Math.round((timesInTitle / count) * 100) : 0;
    var percentInDsc = advancedCount ? Math.round((timesInDsc / advancedCount) * 100) : 0;
    percentTotalVerified = count ? Math.round((countTotalVerified / count)*100) : 0;
    if (difficultyCount) {
      difficultyAvg = parseInt(difficultyPoints / difficultyCount);
    }
    var topCreator = '';
    Object.keys(owners).map(function(owner){
      var item = owners[owner];
      if (!topCreator) topCreator = owner;
      if (item.videos === owners[topCreator].videos && item.index < owners[topCreator].index) {
        topCreator = owner;
      }
      if (item.videos > owners[topCreator].videos) topCreator = owner;
    });
    var topCreatorShort = topCreator;
    if (topCreatorShort.length > 25) topCreatorShort = topCreatorShort.substr(0, 25) + '...';
    if (Object.keys(owners).length > 0) {
      var topCreatorVideos = owners[topCreator].videos;
      var topCreatorURL = owners[topCreator].url;
    }
    var avgViews = count ? Math.round(sumViews / count) : 0;
    var avgDays = hasAgeCount ? Math.round(sumDays / hasAgeCount) : 0;   // no age parsed = 0, never NaN (owner 2026-11-07)
    var avgYears = Math.round(avgDays / 365);
    // var avgSubscribers = Math.round(sumSubscribers / Object.keys(owners).length);
    var percentAddedIn6Weeks = count ? Math.round(sumAddedIn6Weeks / count * 100) : 0;

    rankTemplateData.ranking_difficulty = difficultyAvg;
    rankTemplateData.ranking_difficulty_level = difficultyAvg >= 70
      ? 'hard' : (difficultyAvg >= 50
      ? 'medium' : (difficultyAvg >= 30
      ? 'easy' : (difficultyAvg
      ? 'veryeasy' : '')));
    rankTemplateData.top_channel_name = topCreatorShort;
    rankTemplateData.top_channel_videos = topCreatorVideos;
    rankTemplateData.maximum_views = maxViews;
    rankTemplateData.average_views = avgViews;
    rankTemplateData.average_views_level =
      avgViews >= 10000 ? 'high' :
      avgViews >= 1000 ? 'medium' :
      avgViews >= 0 ? 'low' : '';

    if (avgYears > 0) {
      rankTemplateData.average_age = avgYears + ' year' + (avgYears > 1 ? 's' : '');
    }
    else {
      rankTemplateData.average_age = avgDays + ' days';
    }
    rankTemplateData.average_age_level =
      avgDays >= 365 * 2 ? 'high' :
      avgDays >= 365 / 2 ? 'medium' :
      avgDays >= 0 ? 'low' : '';

    rankTemplateData.added_last_6weeks_percent = percentAddedIn6Weeks;
    rankTemplateData.added_last_6weeks_percent_level =
      percentAddedIn6Weeks >= 50 ? 'high' :
      percentAddedIn6Weeks >= 10 ? 'medium' :
      percentAddedIn6Weeks >= 0 ? 'low' : '';

    rankTemplateData.keywords_in_title_percent = percentInTitle;
    rankTemplateData.keywords_in_title_percent_level =
      percentInTitle >= 70 ? 'high' :
      percentInTitle >= 20 ? 'medium' :
      percentInTitle > 0 ? 'low' :
      percentInTitle === 0 ? 'zero' : '';

    rankTemplateData.keywords_in_desc_percent = percentInDsc;
    rankTemplateData.keywords_in_desc_percent_level =
      percentInDsc >= 70 ? 'high' :
      percentInDsc >= 20 ? 'medium' :
      percentInDsc >= 0 ? 'low' : '';

    rankTemplateData.total_verified_channels_percent = percentTotalVerified;
    rankTemplateData.total_verified_channels_percent_level =
      percentTotalVerified >= 70 ? 'high' :
      percentTotalVerified >= 30 ? 'medium' :
      percentTotalVerified >= 0 ? 'low' : '';

    rankTemplateData.average_video_length = averageDuration;
    rankTemplateData.average_video_length_level =
      averageDuration >= 60*60 ? 'veryhigh' :
      averageDuration >= 15*60 ? 'high' :
      averageDuration >= 5*60 ? 'medium' :
      averageDuration >= 2*60 ? 'low' :
      averageDuration >= 0 ? 'verylow' : '';

    rankTemplateData.maximum_video_length = maxDuration;
    rankTemplateData.maximum_video_length_level =
      maxDuration >= 60*60 ? 'veryhigh' :
      maxDuration >= 15*60 ? 'high' :
      maxDuration >= 5*60 ? 'medium' :
      maxDuration >= 2*60 ? 'low' :
      maxDuration >= 0 ? 'verylow' : '';

    rankTemplateData.do_shorts_exist = shortsCache.order.length > 0 ? 'yes' : 'no';
    rankTemplateData.top_short_videos = shortsCache.order.map(function(item){
      return `
        Shorts Video URL: ${item.url}
        Shorts Video Title: ${item.title}
      `;
    }).join('\n');

    processAdvancedData();

    renderAvg({
      topCreator: topCreator,
      topCreatorShort: topCreatorShort,
      topCreatorVideos: topCreatorVideos,
      topCreatorURL: topCreatorURL,
      countTotalVerified: countTotalVerified,
      percentTotalVerified: percentTotalVerified,
      avgViews: avgViews,
      avgDays: avgDays,
      avgYears: avgYears,
      maxViews: maxViews,
      sumAddedIn7Days: sumAddedIn7Days,
      sumAddedIn6Weeks: sumAddedIn6Weeks,
      percentAddedIn7Days: Math.round(sumAddedIn7Days / count * 100),
      percentAddedIn6Weeks: percentAddedIn6Weeks,
      timesInTitle: timesInTitle,
      percentInTitle: percentInTitle,
      timesInDsc: timesInDsc,
      percentInDsc: percentInDsc,
      difficultyAvg: difficultyAvg,
      // avgSubscribers: avgSubscribers,
      count: count,
      advancedCount: advancedCount,
      query: query,
      queryEnc: Common.escapeHtml(query),
      url: document.location.href,
      metricsPromise: metricsPromise
    });
  };


  const getSubscriberLevel = (count) => {
    if (count > 1000000) return "veryhigh";
    if (count >= 100000 && count <= 1000000) return "high";
    if (count >= 10000 && count < 100000) return "medium";
    if (count >= 1000 && count < 10000) return "low";
    return "verylow";
  };


  var processAdvancedData = function() {
    const topSerpVideos = [];
    let minimumSubscriberCount = Infinity;
    let maximumSubscriberCount = -Infinity;
    const descriptionLength = 1000;

    videoCache.order.map((href, index) => {
      if (index >= 6) return;
      const item = videoCache.cache[href];
      const subs = item.advanced?.subscribers || 0;
      let description = (item.advanced?.description || '').substr(0, descriptionLength);

      topSerpVideos.push(`
        Video URL: ${href}
        Video Title: ${item.title}
        Video Description: ${description}
      `);
      if (subs > 0) {
        if (subs < minimumSubscriberCount) minimumSubscriberCount = subs;
        if (subs > maximumSubscriberCount) maximumSubscriberCount = subs;
      }
    });

    rankTemplateData.top_serp_videos = topSerpVideos.join('\n');
    rankTemplateData.minimum_subscriber_count = minimumSubscriberCount === Infinity ? 0 : minimumSubscriberCount;
    rankTemplateData.maximum_subscriber_count = maximumSubscriberCount === -Infinity ? 0 : maximumSubscriberCount;
    rankTemplateData.minimum_subscriber_count_level = getSubscriberLevel(rankTemplateData.minimum_subscriber_count);
    rankTemplateData.maximum_subscriber_count_level = getSubscriberLevel(rankTemplateData.maximum_subscriber_count);
  };


  var formatNumber = function(n){
    var res = n;
    if (n >= 1000000000) res = parseFloat((n/1000000000).toFixed(2)) + 'G';
    else if (n >= 1000000) res = parseFloat((n/1000000).toFixed(2)) + 'M';
    else if (n > 1000) res = parseFloat((n/1000).toFixed(2)) + 'K';
    return res;
  };


  var renderAvg = function(data){
    var selector = 'xt-yt-avg-widget';
    var $root = $('#' + selector);
    var $parent = $('ytd-secondary-search-container-renderer').removeAttr('hidden');
    if (!$root[0]) {
      var settings = Starter.getSettings();
      var apiKey = '';   // 12.0.0: no key leaves the extension
      var query = getSearchQuery();
      var pur = Common.hasVolumes() ? 0 : 1;
      var version = chrome.runtime.getManifest().version;
      var settingEnabled = settings.sourceList.youtag;
      $root = $('<div>', { id: selector, class: "xt-widget-table" }).prependTo('#xt-yt-widgets-avg-container');
      $root.html([
        '<div class="xt-yt-widgets-avg-body"></div>',
        '<div class="xt-yt-widgets-avg-footer">',
          '<div class="xt-widget-iframe"><iframe src="https://keywordseverywhere.com/ke/widget.php?source=ysinsights&enabled=' + settingEnabled + '&pur=' + pur + '&darkmode=' + isDarkMode() + '&query=' + encodeURIComponent(Common.escapeHtml(query)) + '&country=' + settings.country + '&version=' + version + Common.widgetAuthParams() + '" scrolling="no"></div>',
        '</div>'
      ].join('\n'));
      checkWidgetsOrder();
    }
    if (data) {
      getAvgHtml(data).then(html => {
        $root.find('.xt-yt-widgets-avg-body').html( html );
        $root.find('.xt-close').click(function(){
          $root.hide();
        });
        $root.find('.xt-yt-avg-full-btn').click(function(){
          let avg = $.extend({}, data);
          delete avg.metricsPromise;
          chrome.runtime.sendMessage({cmd: 'yt.setVideoCache', data: {videoCache: videoCache, avg: avg}});
        });
        $root.find('.xt-yt-avg-advanced-btn').click(function(e){
          getAdvancedMetricsClickHandler($root);
        });
        $root.find('.xt-copy-csv').click(function(e){
          Common.exportTableToCSV({
            table: $root.find('table'),
            method: 'copy'
          });
        });
        $root.find('.xt-export-csv').click(function(e){
          Common.exportTableToCSV({
            table: $root.find('table'),
            method: 'export',
            filename: 'searchinsights-' + data.query.replace(/\s+/g, '_') + '.csv'
          });
        });
      });
    }
    else {
      showVideosSpinner();
    }
  };


  var getAvgHtml = async function(data) {
    var settings = Starter.getSettings();
    var apiKey = '';   // 12.0.0: no key leaves the extension
    var query = getSearchQuery();
    var pur = Common.hasVolumes() ? 0 : 1;

    var metrics;
    var volume;
    if (data.metricsPromise) {
      metrics = await data.metricsPromise;
      if (metrics && !metrics.error && Array.isArray(metrics.data) && metrics.data[0] && typeof metrics.data[0].vol !== 'undefined') {
        volume = Common.escapeHtml(metrics.data[0].vol) + '/mo';
      }
      else if (metrics && metrics.error_code === 'NOCREDITS') {
        volume = '<a href="https://keywordseverywhere.com/how-to-purchase.html" target="_blank">Buy Credits</a>';
      }
      else volume = '-';   // an error or a signed-out answer: no figure (it read "undefined/mo")
    }
    else {
      volume = '-';
    }


    var settingEnabled = settings.sourceList.youtag;
    'maxViews avgViews'.split(' ').map((key) => {
      data[key + 'Fmt'] = formatNumber(data[key]);
    });
    data.topCreatorVideosStr = data.topCreatorVideos + ' video' + (data.topCreatorVideos > 1 ? 's' : '');
    if (data.avgYears > 0) {
      data.avgYearsStr = data.avgYears + ' year' + (data.avgYears > 1 ? 's' : '');
    }
    else {
      data.avgYearsStr = data.avgDays + ' days';
    }
    var advancedBtnHtml = '';
    if (!showAdvancedClicked) {
      advancedBtnHtml = `<button class="xt-ke-btn xt-ke-btn-pr xt-yt-avg-advanced-btn"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="feather feather-eye"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg> Show Advanced Metrics</button>`;
    }
    if (advancedMetricsLoading) {
      advancedBtnHtml = '<img class="xt-yt-avg-advanced-btn" src="' + chrome.runtime.getURL('img/spinner32.gif') + '"><span class="xt-yt-avg-advanced-status"></span>';
    }
    var html = [
      '<div class="xt-close">✖</div>',
      advancedBtnHtml,
      `<h3><img src="${chrome.runtime.getURL('img/icon64.png')}"> Search Insights</h3>`,
      '<table>',
        typeof data.difficultyAvg !== 'undefined' ? `<tr><td class="xt-widget-table-td-keyword xt-color-suggestive xt-ke-bold">Ranking Difficulty</td><td class="xt-ke-pb-10px"><span class="xt-ke-badge xt-ke-badge-suggestive xt-ke-px-10px xt-ke-bold xt-ke-border-2x">${data.difficultyAvg}/100</span></td></tr>` : '',
        `<tr><td class="xt-widget-table-td-keyword">Query</td><td><span class="xt-ke-badge xt-ke-badge-light xt-ke-px-10px">${data.queryEnc}</span></td></tr>`,
        `<tr><td class="xt-widget-table-td-keyword">Search Volume</td><td><span class="xt-ke-badge xt-ke-badge-light xt-ke-px-10px">${volume}</span></td></tr>`,
        `<tr><td class="xt-widget-table-td-keyword">Top Channel</td><td><span><a class="xt-yt-top-channel" href="${Common.escapeHtml(data.topCreatorURL || '#')}">${Common.escapeHtml(data.topCreatorShort || '-')}</a></span><span class="xt-ke-badge xt-ke-badge-light xt-ke-px-10px xt-yt-top-channel-badge">(${data.topCreatorVideosStr})</span></td></tr>`,
        `<tr><td class="xt-widget-table-td-keyword">Maximum Views</td><td><span class="xt-ke-badge xt-ke-badge-light xt-ke-px-10px">${data.maxViewsFmt}</span></td></tr>`,
        `<tr><td class="xt-widget-table-td-keyword">Average Views</td><td><span class="xt-ke-badge xt-ke-badge-light xt-ke-px-10px">${data.avgViewsFmt}</span></td></tr>`,
        `<tr><td class="xt-widget-table-td-keyword">Average Age</td><td><span class="xt-ke-badge xt-ke-badge-light xt-ke-px-10px">${data.avgYearsStr}</span></td></tr>`,
        `<tr><td class="xt-widget-table-td-keyword">Keywords in Title</td><td><span class="xt-ke-badge xt-ke-badge-light xt-ke-px-10px">${data.percentInTitle}% (${data.timesInTitle} / ${data.count})</span></td></tr>`,
        typeof data.timesInDsc !== 'undefined' ? `<tr><td class="xt-widget-table-td-keyword">Keywords in Description</td><td><span class="xt-ke-badge xt-ke-badge-light xt-ke-px-10px">${data.percentInDsc}% (${data.timesInDsc} / ${data.advancedCount})</span></td></tr>` : '',
        `<tr><td class="xt-widget-table-td-keyword">Added in last 7 days</td><td><span class="xt-ke-badge xt-ke-badge-light xt-ke-px-10px">${data.percentAddedIn7Days}% (${data.sumAddedIn7Days} / ${data.count})</span></td></tr>`,
        `<tr><td class="xt-widget-table-td-keyword">Added in last 6 weeks</td><td><span class="xt-ke-badge xt-ke-badge-light xt-ke-px-10px">${data.percentAddedIn6Weeks}% (${data.sumAddedIn6Weeks} / ${data.count})</span></td></tr>`,
        showAdvancedClicked ? `<tr><td class="xt-widget-table-td-keyword">Total verified channels</td><td><span class="xt-ke-badge xt-ke-badge-light xt-ke-px-10px">${data.percentTotalVerified}% (${data.countTotalVerified} / ${data.count})</span></td></tr>` : '',
      '</table>',
      '<div class="xt-copy-export-bottom-row-left">',
        '<button class="xt-copy-csv xt-ke-btn" title="Copy">' + Common.getIcon('copy') + ' Copy</button>',
        '<button class="xt-export-csv xt-ke-btn" title="Export">' + Common.getIcon('export') + ' Export</button>',
      '</div>',
      '<div style="text-align:right"><a class="xt-yt-avg-full-btn" href="' + chrome.runtime.getURL('html/ytstats.html?darkmode=' + isDarkMode()) + '" target="_blank">Detailed Breakdown</a></div>'
    ].join('\n');
    return html;
  };


  var renderRankWidget = function(params){
    var settings = Starter.getSettings();
    var apiKey = '';   // 12.0.0: no key leaves the extension
    var settingEnabled = settings.sourceList.youtag;
    var query = getSearchQuery();
    var pur = Common.hasVolumes() ? 0 : 1;
    var version = chrome.runtime.getManifest().version;
    var buttons = `
      <button class="xt-rank-summarize-btn xt-ke-btn" data-url="https://chatgpt.com">${SVGIcons.chatgpt} ChatGPT</button>
      <button class="xt-rank-summarize-btn xt-ke-btn" data-url="https://claude.ai/chats">${SVGIcons.claude} Claude</button>
      <button class="xt-rank-summarize-btn xt-ke-btn" data-url="https://gemini.google.com">${SVGIcons.gemini} Gemini</button>
      <button class="xt-rank-summarize-btn xt-ke-btn" data-url="https://chat.deepseek.com">${SVGIcons.deepseek} Deepseek</button>
    `;
    let html = [
      '<div class="xt-close">✖</div>',
      `<h3><img src="${chrome.runtime.getURL('img/icon64.png')}"> How can I rank for this YouTube search</h3>`,
      `<div class="xt-rank-summarize-buttons">
        ${buttons}
      </div>`,
      `<div id="xt-rank-wait-message" class="xt-hidden">Please wait for the Search Insights widget to finish computing all the data.</div>`,
      '<div class="xt-widget-iframe"><iframe src="https://keywordseverywhere.com/ke/widget.php?source=ytrank&enabled=' + settingEnabled + '&pur=' + pur + '&darkmode=' + isDarkMode() + '&query=' + encodeURIComponent(Common.escapeHtml(query)) + '&country=' + settings.country + '&version=' + version + Common.widgetAuthParams() + '" scrolling="no"></div>'
    ].join('\n');
    var selector = 'xt-yt-widgets-rank-container';
    var $root = $('#' + selector);
    $root.html(html);
    $root.addClass('xt-ke-card');
    checkWidgetsOrder();
    $root.find('.xt-close').click(function(){
      $root.hide();
    });
    $root.find('.xt-rank-summarize-btn').click(async function(e){
      if (advancedMetricsLoading) {
        $('#xt-rank-wait-message').removeClass('xt-hidden');
        return;
      }
      const url = this.dataset.url;
      const llmSource = getLLMSourceFromUrl(url);
      const template = await getRankTemplate(llmSource);
      rankTemplateData.search_query = getSearchQuery();
      if (!template || !template.prompt) { Common.notify('Keywords Everywhere could not load the prompt template. Please try again in a minute.'); return; }
      const prompt = generatePrompt(template.prompt, rankTemplateData);
      chrome.runtime.sendMessage({
        cmd: 'prompt_pending.set',
        data: {
          url: url,
          prompt: prompt
        }
      }, function(){});
    });
  };


  var getLTKQueries = async function(manual){
    var query = getSearchQuery();
    query = Common.cleanKeyword(query);

    var aQuery = query + ' *';
    var response1 = await autocompleteQuery(aQuery, aQuery.length - 1);
    if (!hasAutocompleteSuggestions(aQuery, response1)) response1 = await autocompleteQuery(query + ' ?', aQuery.length - 1);

    aQuery = '* ' + query;
    var response2 = await autocompleteQuery(aQuery, 1);
    if (!hasAutocompleteSuggestions(aQuery, response2)) response2 = await autocompleteQuery('? ' + query, 1);

    var response3, response4, response5;
    var words = query.split(' ');
    if (words.length >= 2)  {
      var words2 = words.slice();
      words2.splice(1, 0, '*');
      var wordsStr = words2.join(' ');
      response3 = await autocompleteQuery(wordsStr, words[0].length);
      if (!response3.length) {
        words2[1] = '?';
        response3 = await autocompleteQuery(words2.join(' '), words[0].length);
      }
    }
    if (words.length >= 3) {
      var words3 = words.slice();
      words3.splice(2, 0, '*');
      var wordsStr = words3.join(' ');
      response4 = await autocompleteQuery(wordsStr, words[0].length);
    }
    if (words.length >= 4) {
      var words4 = words.slice();
      words4.splice(3, 0, '*');
      var wordsStr = words4.join(' ');
      response5 = await autocompleteQuery(wordsStr, words[0].length);
    }

    var keywords = {};
    var rows = [];
    response1.map(item => {
      let kw = Common.decodeHTMLEntities(item.keyword);
      keywords[kw] = true;
    });
    response2.map(item => {
      let kw = Common.decodeHTMLEntities(item.keyword);
      keywords[kw] = true;
    });
    if (response3) {
      response3.map(item => {
        let kw = Common.decodeHTMLEntities(item.keyword);
        keywords[kw] = true;
      });
    }
    if (response4) {
      response4.map(item => {
        let kw = Common.decodeHTMLEntities(item.keyword);
        keywords[kw] = true;
      });
    }
    if (response5) {
      response5.map(item => {
        let kw = Common.decodeHTMLEntities(item.keyword);
        keywords[kw] = true;
      });
    }
    delete keywords[query];
    if (!Object.keys(keywords).length) return;
    var settings = Starter.getSettings();
    var hasCredits = Common.hasVolumes();
    if ( (!settings.sourceList.ltkwid && !manual) || !Common.getIsValidAPIKey() || !hasCredits ) {
      for (var keyword in keywords) {
        rows.push({keyword: keyword});
      }
      renderWidgetTable('ltkwid', rows, null);
      return;
    }
    Common.processKeywords({
      keywords: Object.keys(keywords),
      tableNode: null,
      src: source,
      from: 'ltkwid',
      seed: getSearchQuery(),
      noCheckCredits: true
    }, function(json){
      if (json.error_code === 'NOCREDITS' || json.error_code === 'INVALIDAPI') {
        for (var keyword in keywords) {
          rows.push({keyword: keyword});
        }
        renderWidgetTable('ltkwid', rows, null, 'nocredits');
      }
      else {
        ltkResponse(json, keywords, rows);
      }
    });
  };


  var autocompleteQuery = function(query){
    return new Promise(function(resolve, reject){
      chrome.runtime.sendMessage({
        cmd: 'autocomplete',
        data: {
          service: 'youtube',
          query: query,
          lng: 'en'
        }
      }, function(response){
        if (!response.error) resolve(response.data);
        else resolve([]);
      });
    });
  };


  var hasAutocompleteSuggestions = function(aQuery, response){
    if (!response) return false;
    if (!response.length) return false;
    if (response.length === 1) {
      let keyword = response[0].keyword;
      if (keyword === aQuery) return false;
    }
    return true;
  };


  var ltkResponse = function(json, keywords, rows){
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
    // rows.map(function(row){
    //   dataSEOReport.ltkw.push({keyword: row.keyword, vol: row.vol});
    // });
    renderWidgetTable('ltkwid', rows, json);
  };


  // Helper function to extract LLM source from URL
  const getLLMSourceFromUrl = function(url){
    if (!url) return '';
    if (url.includes('chatgpt.com')) return 'openai';
    if (url.includes('claude.ai')) return 'claude';
    if (url.includes('gemini.google.com')) return 'gemini';
    if (url.includes('deepseek.com')) return 'deepsk';
    return '';
  };

  var getRankTemplate = function(llmSource){
    return new Promise((resolve) => {
      chrome.runtime.sendMessage({
        cmd: 'api.openAIFetchKEPrompt',
        data: {id: 'youtubesearchoptimizer', source: llmSource || ''}
      }, function(response){
        resolve(response);
      });
    })
  };


  var getOptimizeTemplate = function(llmSource){
    return new Promise((resolve) => {
      chrome.runtime.sendMessage({
        cmd: 'api.openAIFetchKEPrompt',
        data: {id: 'youtubevideooptimizer', source: llmSource || ''}
      }, function(response){
        resolve(response);
      });
    })
  };


  const generatePrompt = function(template, data){
    return Common.fillTemplate(template, data);
  };


  var videoPageAnchor = null;   // the primary-column layout: the root stays right before this node (#below #related)
  var checkWidgetPosition = function($root, $parent){
    // if ($parent.is(':hidden')) return;
    // var $playerAds = $parent.find('#player-ads');
    // a root that processPage removed (the watch page is a single-page app) must stay removed: its check stops here
    if (!document.contains($root[0])) return;
    if (videoPageAnchor && $root.hasClass('xt-yt-primary')) {
      var anchor = videoPageAnchor[0];
      if (anchor && anchor.parentNode && $root[0].nextElementSibling !== anchor) anchor.parentNode.insertBefore($root[0], anchor);   // native: moves, never clones
    }
    else if ($parent.is(':visible') && $root[0].previousElementSibling) {
      $parent.prepend($root);
    }
    clearTimeout(checkWidgetPositionTimer);
    checkWidgetPositionTimer = setTimeout(function(){
      checkWidgetPosition($root, $parent);
    }, 1000);
  };


  var showVideosSpinner = function(){
    $('#xt-yt-avg-widget').html('<img src="' + chrome.runtime.getURL('img/spinner32.gif') + '">');
  };


  const initTrendsChart = (params) => {
    params.parentSelector = '#xt-yt-widgets-chart-container';
    params.parentClassName = 'xt-yt-google-trends-root';
    params.addMethod = 'appendTo';
    params.rootId = 'xt-trend-chart-root';
    params.property = 'youtube';
    params.title = 'Youtube Trend Data For';
    params.buttonCopy = 'Copy';
    params.buttonExport = 'Export';
    params.query = getSearchQuery();
    params.source = 'ytrend';
    params.darkMode = isDarkMode();
    params.aspectRatio = 3;
    TrendsChart.init(params);
  };


  const addFindLongTailKeywordsBtn = () => {
    let gl = document.documentElement.getAttribute('gl') || 'us';
    let params = {
      parentSelector: '#xt-yt-widgets-ltk-container', //'ytd-secondary-search-container-renderer',
      addMethod: 'prependTo',
      rootId:'xt-ltkbtn-root',
      query: getSearchQuery(),
      title: 'Find YouTube keywords for',
      service: 'youtube',
      lng: gl.toLowerCase()
    };
    Common.renderFindLongTailKeywordsBtn(params);
  };


  var getTrendingKeywords = function(manual){
    var query = getSearchQuery();
    query = Common.cleanKeyword(query);
    let params = {};
    let settings = Starter.getSettings();
    let geo = (settings.country || '').toUpperCase();
    if (!geo) geo = 'US';
    if (geo === 'UK') geo = 'GB';
    params.geo = geo;
    let property = 'youtube';
    let timeRange = '30d';
    chrome.runtime.sendMessage({cmd: 'googleTrendsAPI.relatedsearches', data: {
      keyword: query,
      timeRange: timeRange,
      geo: geo,
      property: property || ''
    }}, (res) => {
      processTrendingKeywordsResponse(res, manual);
    });
  };


  var processTrendingKeywordsResponse = function(res, manual){
    var rankedList = res && res.json && res.json.default && res.json.default.rankedList;
    if (!Array.isArray(rankedList)) return;
    var top = (rankedList[0] || {}).rankedKeyword;
    var trending = (rankedList[1] || {}).rankedKeyword;
    if (Array.isArray(top)) processTrendingKeywords(top, 'top-keywords');
    if (Array.isArray(trending)) processTrendingKeywords(trending, 'trending-keywords');
  };


  var processTrendingKeywords = function(arr, type){
    var keywords = {};
    var rows = [];
    arr.map(function(item) {
      let keyword = item.query;
      keywords[keyword] = item.value;
    });
    var listLen = Object.keys(keywords).length;
    if (listLen === 0) return;
    var settings = Starter.getSettings();
    if ( (!settings.sourceList.trenkw && !manual) || !Common.getIsValidAPIKey() ) {
      for (var keyword in keywords) {
        var item = {keyword: keyword};
        if (type === 'trending-keywords') item.trendingValue = keywords[keyword];
        rows.push(item);
      }
      renderWidgetTable(type, rows, null);
      return;
    }
    if (type === 'trending-keywords') {
      chrome.runtime.sendMessage({
        cmd: 'api.postTrendKeywords',
        data: {
          list: Object.keys(keywords)
        }
      }, function(){});
    }
    Common.processKeywords({
      keywords: Object.keys(keywords),
      tableNode: null,
      src: source,
      from: 'trenkw',
      seed: getSearchQuery(),
      noCheckCredits: true
    }, function(json){
      if (json.error_code === 'NOCREDITS') {
        for (var keyword in keywords) {
          var item = {keyword: keyword};
          if (type === 'trending-keywords') item.trendingValue = keywords[keyword];
          rows.push(item);
        }
        renderWidgetTable(type, rows, null, 'nocredits');
      }
      else {
        if (typeof json.data !== 'object') return;
        for (var key in json.data) {
          var item = json.data[key];
          if (type === 'trending-keywords') item.trendingValue = keywords[item.keyword];
          rows.push(item);
        }
        if (type === 'trending-keywords') {
          rows.sort(function(a,b){
            var aVal = parseInt(a.trendingValue);
            var bVal = parseInt(b.trendingValue);
            return bVal - aVal;
          });
        } else {
          rows.sort(function(a,b){
            var aVal = parseInt(a.vol.replace(/,/g, ''));
            var bVal = parseInt(b.vol.replace(/,/g, ''));
            return bVal - aVal;
          });
        }
        renderWidgetTable(type, rows, json);
      }
    });
  };


  var getPeopleAlsoSearch = function(){
    var $section = $('ytd-horizontal-card-list-renderer.ytd-item-section-renderer');
    var list = [];
    $section.find('#card-title .ytd-search-refinement-card-renderer').map(function(i, node){
      list.push($.trim(node.textContent));
    });
    if (!list.length) return;
    Common.processKeywords({
        keywords: list,
        tableNode: null,
        src: source
      },
      function(json){
        processPeopleAlsoSearchResponse( json, list );
      }
    );
  };


  var processPeopleAlsoSearchResponse = function( json, keywords ){
    var data = json.data;
    if (json.error_code === 'NOCREDITS' || json.error_code === 'NO_API_KEY') {
      for (var keyword of keywords) {
        widgetRows.push({keyword: keyword});
      }
      Common.renderWidgetTable(widgetRows, getRenderParams({json: null, nocredits: true, type: 'also'}));
      return;
    }

    if (typeof json.data !== 'object') return;
    for (var key in json.data) {
      var item = json.data[key];
      var keywordLC = item.keyword.toLowerCase();
      widgetRows.push(item);
    }
    if (!widgetRows.length) return;
    widgetRows.sort(function(a,b){
      var aVol = parseInt(String(a.vol).replace(/[,.\s]/g, ''), 10) || 0;   // a row without a volume ("-") sorts as 0, not NaN
      var bVol = parseInt(String(b.vol).replace(/[,.\s]/g, ''), 10) || 0;
      return bVol - aVol;
    });
    Common.renderWidgetTable(widgetRows, getRenderParams({json: json, type: 'also'}));
  };


  var renderWidgetTable = function(type, rows, json, nocredits){
    var query = getSearchQuery();
    var source = '';
    var title = '';
    var rootSelector;
    var addToSelector;
    var iframeSrcParam = '';
    if (type === 'trending-keywords') {
      source = 'trenkw';
      title = 'Trending Keywords';
      iframeSrcParam = 'yttrendkw';
      rootSelector = 'xt-yt-trenkw';
      addToSelector = '#xt-yt-widgets-trending-container';
    }
    if (type === 'top-keywords') {
      source = 'topkw';
      title = 'Related Keywords';
      iframeSrcParam = 'yttopkw';
      rootSelector = 'xt-yt-topkw';
      addToSelector = '#xt-yt-widgets-top-container';
    }
    if (type === 'ltkwid') {
      source = 'ltkwid';
      title = 'Long-Tail Keywords';
      iframeSrcParam = 'ytltkwid';
      rootSelector = 'xt-yt-ltkwid';
      addToSelector = '#xt-yt-widgets-ltkwid-container';
    }
    var settings = Starter.getSettings();
    var params = {
      settingEnabled: settings.sourceList[source],
      source: source,
      query: query,
      title: title,
      json: json,
      type: type,
      columnName: 'Keyword',
      rootSelector: rootSelector,
      addTo: addToSelector, //'ytd-secondary-search-container-renderer',
      addMethod: 'appendTo',
      iframeSrcParam: iframeSrcParam,
      filename: source + '-' + query.replace(/\s+/g, '_'),
      darkMode: isDarkMode(),
      fnGenerateLink: function(keywordEnc){
        return document.location.origin + '/results?search_query=' + keywordEnc;
      },
      onAdded: function($root){
        var $parent = $('ytd-secondary-search-container-renderer').removeAttr('hidden');
        checkWidgetsOrder();
      },
      onClosed: function(){
      },
      loadAll: function(){}
    };
    if (type === 'trending-keywords') {
      params.trendColumnName = '30d inc';
    }
    Common.renderWidgetTable(rows, params);
  };


  /**
   * Advanced metrics
   */

  var getAdvancedMetricsClickHandler = function($root){
    showAdvancedClicked = true;
    // if (videosObserver) videosObserver.disconnect();
    if (!$root) $root = $('body');
    $root.find('.xt-yt-avg-advanced-btn').replaceWith('<img class="xt-yt-avg-advanced-btn" src="' + chrome.runtime.getURL('img/spinner32.gif') + '"><span class="xt-yt-avg-advanced-status"></span>');
    getAdvancedMetrics();
  };


  // a video is known by its id: the address in a listing carries tracking parts that differ from visit to visit
  var videoIdOf = function(href){
    var m = /[?&]v=([\w-]{6,20})/.exec(href || '') || /\/shorts\/([\w-]{6,20})/.exec(href || '');
    return m ? m[1] : '';
  };


  // the figures of a video fetched earlier in this browser session (kept by the background per video id; review M47).
  // The answer carries the address of this listing's row, which is the key of the page's own video list.
  var getCachedData = function(href){
    return new Promise(function(resolve){
      var id = videoIdOf(href);
      if (!id) return resolve(false);
      try {
        chrome.runtime.sendMessage({
          cmd: 'yt.video.get',
          data: {id: id}
        }, function(response){
          void chrome.runtime.lastError;
          if (!response || typeof response !== 'object') return resolve(false);
          response.href = href;
          resolve(response);
        });
      } catch (e) { resolve(false); }
    });
  };


  var rememberAdvanced = function(res){
    let cachedItem = videoCache.cache[res.href];
    if (!cachedItem) return;
    let cloned = $.extend({}, res);
    delete cloned.ytInitialData;
    delete cloned.ytInitialPlayerResponse;
    cachedItem.advanced = cloned;
  };


  // One run of the advanced metrics owns its task manager and a generation number (reviewer round 1, R33): a cache
  // answer of a run that was replaced or left behind by a navigation queued its fetch into the NEW run's manager and
  // wrote the status line, the tags and the loading state of the new page. A cancelled run settles its promises with
  // null and touches nothing.
  var advancedRun = 0;
  var advancedRunSettle = null;
  var cancelAdvancedRun = function(){
    if (tm && typeof tm.stop === 'function') tm.stop();
    advancedRun++;
    if (advancedRunSettle) {
      var settle = advancedRunSettle;
      advancedRunSettle = null;
      settle();
    }
  };


  var getAdvancedMetrics = function(){
    cancelAdvancedRun();
    var run = advancedRun;
    var runTm = tm = new TaskManager({
      interval: 1000
    });
    var isLive = function(){ return run === advancedRun; };
    var waiting = [];
    advancedRunSettle = function(){
      waiting.forEach(function(resolve){ resolve(null); });
      waiting = [];
    };
    var children = $('YTD-VIDEO-RENDERER');
    var promises = [];
    var count = 0;
    var relatedCount = 0;
    var processedCount = 0;
    advancedMetricsLoading = true;
    children.map(function(i, node){
      if (count >= RANKING_DIFFICULTY_ITEMS) {
        // past the run's share of the list: figures this session has already, else the "Load metrics" action
        if (node.tagName === 'YTD-VIDEO-RENDERER' && node.getAttribute('hidden') === null) getAdvancedMetricsForNode(node);
        return;
      }
      if (node.parentNode.id !== 'contents') {
        relatedCount++;
        // return;
      }
      else count++;
      if (node.tagName === 'YTD-VIDEO-RENDERER' && node.getAttribute('hidden') === null) {
        promises.push(new Promise(function(resolve, reject){
          waiting.push(resolve);
          let href = node.querySelector('a').href;
          node.setAttribute('data-xt-adv', videoIdOf(href));   // this row is the run's: no "Load metrics" action on it
          getCachedData(href).then(function(response){
            if (!isLive()) return resolve(null);   // R33
            if (response) {
              let res = response;
              addSERPItemMetrics(node, res);
              rememberAdvanced(res);
              processedCount++;
              updateAdvancedStatus(processedCount, count + relatedCount);
              resolve(res);
            }
            else {
              runTm.push(async function(){
                if (!isLive()) return resolve(null);   // R33
                // one video page that cannot be read (a network error, a consent or "unusual traffic" page) counts as
                // done without figures: the status line and the widgets below no longer wait for ever (review M41)
                let res = null;
                try {
                  res = await fetchVideoPage(node);
                  if (!isLive()) return resolve(null);   // the run ended during the fetch (R33)
                  addSERPItemMetrics(node, res);
                  rememberAdvanced(res);
                } catch (e) {
                  res = null;
                }
                if (!isLive()) return resolve(null);   // R33
                processedCount++;
                updateAdvancedStatus(processedCount, count + relatedCount);
                resolve(res);
              });
            }
          });
        }));
      }
    });
    Promise.all(promises).then(function(items){
      if (!isLive()) return;   // a cancelled run updates nothing (R33)
      advancedRunSettle = null;
      items = items.filter(Boolean);
      calcAvg({difficulty: true});
      processAllVideosTags(items);
      advancedMetricsLoading = false;
      document.body.setAttribute('xt-advanced-metrics', true);
    });
  };


  // A video that arrives while the visitor scrolls (2026-11-10 review, M47; owner: option 2). Its figures are shown
  // when this browser session has them already. They are NOT fetched by themselves any more: every such video cost
  // three requests to YouTube with the visitor's session, hundreds on a long scroll, which is how an account meets
  // YouTube's "unusual traffic" page. The row gets a "Load metrics" action instead.
  var getAdvancedMetricsForNode = function(node){
    let link = node.querySelector('a');
    if (!link) return;
    let href = link.href;
    getCachedData(href).then(function(response){
      if (response) {
        addSERPItemMetrics(node, response);
        rememberAdvanced(response);
        return;
      }
      if (!showAdvancedClicked) return;   // the advanced metrics are not in use on this page
      // the run over the first results starts half a second after the rows arrive: a row it took needs no action
      setTimeout(function(){ addLoadMetricsAction(node); }, 900);
    });
  };


  var addLoadMetricsAction = function(node){
    if (!showAdvancedClicked || !node.isConnected) return;
    let link = node.querySelector('a');
    let id = link ? videoIdOf(link.href) : '';
    if (!id || node.getAttribute('data-xt-adv') === id) return;
    let $root = $(node);
    if ($root.find('.xt-yt-item-advanced-metrics').length) return;
    let $meta = $root.find('ytd-video-meta-block').first();
    if (!$meta.length) return;
    let $line = $('<div>', {class: 'xt-yt-item-advanced-metrics xt-yt-page-metrics'}).insertAfter($meta);
    let $btn = $('<span>', {class: 'xt-ke-badge xt-ke-badge-light xt-yt-load-metrics', role: 'button', tabindex: 0, text: 'Load metrics'}).appendTo($line);
    let busy = false;
    let run = function(e){
      e.preventDefault();
      e.stopPropagation();
      if (busy) return;
      busy = true;
      $btn.text('Loading...').addClass('is-busy');
      fetchVideoPage(node).then(function(res){
        addSERPItemMetrics(node, res);   // replaces this line
        rememberAdvanced(res);
      }).catch(function(){
        busy = false;
        $btn.text('Load metrics (try again)').removeClass('is-busy');
      });
    };
    $btn.on('click', run).on('keydown', function(e){ if (e.key === 'Enter' || e.key === ' ') run(e); });
  };


  var updateAdvancedStatus = function(count, total){
    let percent = Math.round(count * 100 / total);
    let str = `${count} of ${total} (${percent}%)`;
    $('.xt-yt-avg-advanced-status').text(str);
  };


  var addSERPItemMetrics = function(root, data){
    let $root = $(root);
    $root.find('.xt-yt-item-advanced-metrics').remove();
    let $metricsRoot = $('<div>', {class: 'xt-yt-item-advanced-metrics xt-yt-page-metrics'}).insertAfter($root.find('ytd-video-meta-block'));
    let subscribersStr = data.subscribersText || '';
    subscribersStr = subscribersStr.replace('subscribers', 'subs');
    let likes = data.likes || 0;
    let dislikes = data.dislikes || 0;
    let viewCount = data.viewCount || 0;
    let approvalScore = 'n/a';
    let engagementScore = 0;
    let commentsCount = data.commentsCount ? data.commentsCount.count : 0;
    if (likes + dislikes > 0) {
      approvalScore = Math.round(likes * 100 / (likes + dislikes));
      engagementScore = parseFloat(((likes + dislikes + commentsCount) * 100 / (data.viewCount)).toFixed(2));
      data.approvalScore = approvalScore;
      data.engagementScore = engagementScore;
    }
    let viewsPerDay = formatViewsPerDay(viewCount, data.publishDate);
    data.viewsPerDay = viewsPerDay;
    let seoScore = calcKeywordsOptimizationPoints(getSearchQuery(), data.title, data.description, [30,20,20,10]);
    let titlePoints = calcTitleLenPoints(data.title);
    let descriptionLen = 0;
    if (data.description) {
      let descriptionWords = data.description.match(/[\w-']+/g);
      if (!descriptionWords) {
        descriptionWords = data.description.split(/\s+/);
      }
      descriptionLen = descriptionWords.length;
    }
    let descriptionPoints = calcDescriptionLenPoints(descriptionLen);
    let HDPoints = calcHDPoints(data.quality);
    let seoSum = seoScore.sum + titlePoints + descriptionPoints + HDPoints;
    data.seoScore = seoSum;
    let html = [
      subscribersStr ? `<span class="xt-ke-badge xt-ke-badge-light">${subscribersStr}</span>` : '',
      // `<span class="xt-ke-badge xt-ke-badge-light ${getColorClassByValue(approvalScore)}">Appr: ${approvalScore}%</span>`,
      `<span class="xt-ke-badge xt-ke-badge-light ${getColorClassByValue(engagementScore)}"><em>Engagement</em> ${engagementScore}%</span>`,
      `<span class="xt-ke-badge xt-ke-badge-light ${getColorClassByValue(viewsPerDay)}"><em>Views/day</em> ${viewsPerDay}</span>`,
      `<span class="xt-ke-badge xt-ke-badge-light ${getColorClassByValue(seoSum)}"><em>SEO</em> ${seoSum}/100</span>`
    ].join('\n');
    // 12.0.0 (mockup youtube.html, approved 2026-11-07): the popover in the Website Profile language
    var kv = function(label, value, indent){ return '<div class="xt-kep-kv' + (indent ? ' is-in' : '') + '"><span class="xt-kep-kv-k">' + label + '</span><span class="xt-kep-kv-v">' + value + '</span></div>'; };
    var esc = Common.escapeHtml;
    let hint = `
      <div class="xt-kep xt-kep-video">
        <div class="xt-kep-head">
          <div class="xt-kep-title"><span class="xt-kep-eyebrow">Video</span><strong>${esc(data.title || '')}</strong>${data.channelName ? '<span class="xt-kep-sub">' + esc(data.channelName) + '</span>' : ''}</div>
          <span class="xt-kep-count">SEO ${seoSum}/100</span>
        </div>
        <div class="xt-kep-tiles xt-kep-tiles-3">
          <div class="xt-kep-tile"><span class="xt-kep-tile-k">Subscribers</span><span class="xt-kep-tile-v">${(data.subscribers || 'hidden').toLocaleString()}</span></div>
          <div class="xt-kep-tile"><span class="xt-kep-tile-k">Engagement score</span><span class="xt-kep-tile-v">${engagementScore}%</span></div>
          <div class="xt-kep-tile"><span class="xt-kep-tile-k">Views per day</span><span class="xt-kep-tile-v">${viewsPerDay}</span></div>
        </div>
        <h4>SEO score</h4>
        <div class="xt-kep-kvs">
          ${kv('Keyword optimization', seoScore.sum + '/80')}
          ${kv('Exact match title', seoScore.exactMatchesTitle + '/30', true)}
          ${kv('Exact match description', seoScore.exactMatchesDescr + '/20', true)}
          ${kv('Broad match title', seoScore.broadMatchesTitle + '/20', true)}
          ${kv('Broad match description', seoScore.broadMatchesDescr + '/10', true)}
          ${kv('Title length', titlePoints + '/10 <small>' + data.title.length + ' chars</small>')}
          ${kv('Description length', descriptionPoints + '/5 <small>' + descriptionLen + ' words</small>')}
          ${kv('Quality', HDPoints + '/5')}
          ${kv('<b>Total score</b>', '<b>' + seoSum + '/100</b>')}
        </div>
        <p class="xt-kep-note"><a href="https://keywordseverywhere.com/youtube-metrics.html" target="_blank">How these metrics are calculated</a></p>
      </div>
    `;
    $metricsRoot.html(html);
    $metricsRoot[0].dataset.popover = encodeURIComponent(hint);
    $metricsRoot[0].dataset.xtPk = Common.popoverKey();
    data.hint = hint;
  };


  var getColorClassByValue = function(val){
    if (val < 30) return 'xt-yt-item-good';
    if (val < 60) return 'xt-yt-item-avg';
    if (val >= 60) return 'xt-yt-item-bad';
    return '';   // no value: no colour class (it printed "undefined" into the class list)
  };


  // one fetch per video at a time: a second run over the list (it restarts when rows arrive) joined the first one's
  // queue too late and fetched the video that was under way a second time
  var videoFetches = {};
  var fetchVideoPage = function(node){
    let href = node.querySelector('a').href;
    let id = videoIdOf(href) || href;
    if (videoFetches[id]) {
      return videoFetches[id].then(function(info){ return $.extend({}, info, {href: href}); });
    }
    let p = fetchVideoPageNow(href);
    videoFetches[id] = p;
    let done = function(){ if (videoFetches[id] === p) delete videoFetches[id]; };
    p.then(done, done);
    return p;
  };


  var fetchVideoPageNow = async function(href){
    let response = await fetch(href);
    if (!response.ok) throw new Error('HTTP ' + response.status);
    let html = await response.text();
    let dom = (new DOMParser()).parseFromString(html, "text/html");
    let info = await getVideoInfo(dom, html, {});
    info.href = href;
    // the cache keeps the figures and the tags, not the page's whole data (megabytes per video; review M48)
    let slim = $.extend({}, info);
    delete slim.ytInitialData;
    slim.ytInitialPlayerResponse = {videoDetails: {keywords: getObjValue(info, '.ytInitialPlayerResponse.videoDetails.keywords') || []}};
    let id = videoIdOf(href);
    if (id) {
      try {
        chrome.runtime.sendMessage({
          cmd: 'yt.video.set',
          data: {
            id: id,
            res: slim
          }
        }, function(){ void chrome.runtime.lastError; });
      } catch (e) {}
    }
    return info;
  };


  var getVideoInfo = async function(dom, html, params){
    let res = {};
    res.videoId = dom.querySelector('meta[itemprop=identifier]').getAttribute('content');
    let matches = html.match(/"INNERTUBE_CLIENT_VERSION":"(.*?)",/);
    if (matches) {
      res.clientVersion = matches[1];
    }
    matches = html.match(/"INNERTUBE_API_KEY":"(.*?)"/);
    if (matches) {
      res.innertubeApiKey = matches[1];
    }
    let promises = $('script', dom).map(async function(i, script){
      let text = script.textContent;
      if (text.indexOf('var ytInitialPlayerResponse = ') !== -1) {
        let jsonText = Common.jsonObjectAt(text, text.indexOf('var ytInitialPlayerResponse = '));
        try {
          let json = JSON.parse(jsonText);
          res.ytInitialPlayerResponse = json;
        } catch (e) {}
      }
      if (text.indexOf('var ytInitialData = ') !== -1) {
        let jsonText = Common.jsonObjectAt(text, text.indexOf('var ytInitialData = '));
        try {
          let json = JSON.parse(jsonText);
          res.ytInitialData = json;
          res.visitorData = getObjValue(json, '.responseContext.webResponseContextExtensionData.ytConfigData.visitorData');
          // res.clientVersion = getObjValue(json, '.responseContext.serviceTrackingParams[3].params[0]');
          let panels = getObjValue(json, '.engagementPanels');
          let transcriptAPIURL, transcriptParam;

          // Render widget immediately without text
          if (panels && Array.isArray(panels)) {
            for (let panel of panels) {
              const panelId = getObjValue(panel, '.engagementPanelSectionListRenderer.panelIdentifier');
              if (panelId === 'engagement-panel-searchable-transcript') {
                // Render widget immediately without text
                renderTranscriptWidget({
                  text: '',
                  title: res.title || '',
                  channelName: res.channelName || ''
                });
                break; // Stop once the desired panel is found
              }
            }
          }
          let continuation = getObjValue(json, '.contents.twoColumnWatchNextResults.results.results.contents[2].itemSectionRenderer.contents[0].continuationItemRenderer.continuationEndpoint.continuationCommand.token');
          if (!continuation) {
            continuation = getObjValue(json, '.contents.twoColumnWatchNextResults.results.results.contents[3].itemSectionRenderer.contents[0].continuationItemRenderer.continuationEndpoint.continuationCommand.token');
          }
          if (!continuation) {
            continuation = getObjValue(json, '.contents.twoColumnWatchNextResults.results.results.contents[4].itemSectionRenderer.contents[0].continuationItemRenderer.continuationEndpoint.continuationCommand.token');
          }
          if (!continuation) {
            continuation = getObjValue(json, '.header.c4TabbedHeaderRenderer.tagline.channelTaglineRenderer.moreEndpoint.showEngagementPanelEndpoint.engagementPanel.engagementPanelSectionListRenderer.content.sectionListRenderer.contents[0].itemSectionRenderer.contents[0].continuationItemRenderer.continuationEndpoint.continuationCommand.token');
          }
          if (!continuation) {
            return;
          }
          res.continuation = continuation;
          res.commentsCount = await getComments(res);
        } catch (e) {
        }
      }
    });
    await Promise.all(promises);
    processYtInitial(res);
    if (res.channelId) {
      let channelInfo = await getChannelInfo(res);
      res.channelTotalViews = channelInfo.totalViews;
      res.country = channelInfo.country;
      if (params.getTotalVideos && res.channelId) {
        let cres = await getChannelTotalVideos(res);
        res.channelTotalVideos = cres.totalVideos;
        res.channelTotalViews = cres.totalViews;
      }
    }
    return res;
  };


  var getChannelTotalVideos = async function(res){
    if (!res.channelId) return;
    let url = 'https://www.youtube.com/channel/' + res.channelId + '/videos';
    let response = await fetch(url);
    let text = await response.text();

    var dom = (new DOMParser()).parseFromString(text, "text/html");
    let info = await getVideoInfo(dom, text, {
      getTotalVideos: false
    });
    let channelDataURL = `https://www.youtube.com/youtubei/v1/browse?prettyPrint=false`;
    let payload = {
        "context":
        {
            "client":
            {
              "hl": "en",
              "gl": "US",
              "deviceMake": "",
              "deviceModel": "",
              "visitorData": "",
              "userAgent": "",
              "clientName": "WEB",
              "clientVersion": res.clientVersion,
              "osName": "",
              "osVersion": "",
              "originalUrl": "",
              "screenPixelDensity": 1,
              "screenDensityFloat": 0,
              "screenHeightPoints": 0,
              "screenWidthPoints": 0,
              "platform": "DESKTOP",
              "clientFormFactor": "UNKNOWN_FORM_FACTOR",
              "acceptHeader": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7",
              "configInfo": {},
              "memoryTotalKbytes": "8000000",
              "remoteHost": "",
              "timeZone": "",
              "userInterfaceTheme": "USER_INTERFACE_THEME_DARK",
              "utcOffsetMinutes": "0"
            }
        },
        continuation: decodeURIComponent(info.continuation)
        // "browseId": res.channelId,
    };
    let response2 = await fetch(channelDataURL, {
      method: "POST",
      mode: "cors",
      body: JSON.stringify(payload)
    });
    let json = await response2.json();
    let totalViews = getObjValue(json, '.onResponseReceivedEndpoints[0].appendContinuationItemsAction.continuationItems[0].aboutChannelRenderer.metadata.aboutChannelViewModel.viewCountText');
    let totalVideos = getObjValue(json, 'onResponseReceivedEndpoints[0].appendContinuationItemsAction.continuationItems[0].aboutChannelRenderer.metadata.aboutChannelViewModel.videoCountText');
    if (totalViews) totalViews = parseInt(totalViews.replace(/,/g, ''));
    if (totalVideos) totalVideos = parseInt(totalVideos);
    return {
      totalVideos: totalVideos,
      totalViews: totalViews
    }
  };


  // a channel's page is read once per page: the same channel often has several videos in one listing
  var channelInfos = {};
  var getChannelInfo = function(res){
    let id = res.channelId;
    if (!channelInfos[id]) {
      channelInfos[id] = fetchChannelInfo(res);
      channelInfos[id].catch(function(){ delete channelInfos[id]; });
    }
    return channelInfos[id];
  };


  var fetchChannelInfo = async function(res){
    let url = 'https://www.youtube.com/channel/' + res.channelId + '/about';
    let response = await fetch(url);
    let text = await response.text();
    let totalViews, country;
    let matches = text.match(/"viewCountText":\{"simpleText":"([\d,]+) views"\}/);
    if (matches) totalViews = convertToInt(matches[1]);
    matches = text.match(/"country":\{"simpleText":"([\w ]+)"}/);
    if (matches) country = matches[1];
    return {
      totalViews: totalViews,
      country: country
    };
  };


  var processYtInitial = function(res){
    let ytInitialData = res.ytInitialData;
    let ytInitialPlayerResponse = res.ytInitialPlayerResponse;
    try {
      let videoPrimaryInfoRenderer = getObjValue(ytInitialData, '.contents.twoColumnWatchNextResults.results.results.contents[0].videoPrimaryInfoRenderer');
      if (!videoPrimaryInfoRenderer) videoPrimaryInfoRenderer = getObjValue(ytInitialData, '.contents.twoColumnWatchNextResults.results.results.contents[1].videoPrimaryInfoRenderer');
      let videoSecondaryInfoRenderer = getObjValue(ytInitialData, '.contents.twoColumnWatchNextResults.results.results.contents[1].videoSecondaryInfoRenderer');
      if (!videoSecondaryInfoRenderer) videoSecondaryInfoRenderer = getObjValue(ytInitialData, '.contents.twoColumnWatchNextResults.results.results.contents[2].videoSecondaryInfoRenderer');
      let likes = getObjValue(videoPrimaryInfoRenderer, '.videoActions.menuRenderer.topLevelButtons[0].segmentedLikeDislikeButtonRenderer.likeButton.toggleButtonRenderer.defaultText.simpleText');
      if (!likes) likes = getObjValue(videoPrimaryInfoRenderer, '.videoActions.menuRenderer.topLevelButtons[0].segmentedLikeDislikeButtonViewModel.likeButtonViewModel.likeButtonViewModel.toggleButtonViewModel.toggleButtonViewModel.toggledButtonViewModel.buttonViewModel.title');
      if (!likes) {
        for (var i = 0; i < 6; i++) {
          likes = getObjValue(ytInitialData, '.engagementPanels[' + i + '].engagementPanelSectionListRenderer.content.structuredDescriptionContentRenderer.items[0].videoDescriptionHeaderRenderer.factoid[0].factoidRenderer.value.simpleText');
          if (likes) break;
        }
      }
      res.likes = convertAbbreviatedNumber(likes);
      // convertToInt(likes);
      res.dislikes = 0; //convertToInt(dislikes);
      // let viewsText = ytInitialData.contents.twoColumnWatchNextResults.results.results.contents[0].videoPrimaryInfoRenderer.viewCount.videoViewCountRenderer.viewCount.simpleText;
      // res.views = convertToInt(viewsText);
      res.channelId = getObjValue(ytInitialPlayerResponse, '.videoDetails.channelId');
      res.channelName = getObjValue(ytInitialPlayerResponse, 'microformat.playerMicroformatRenderer.ownerChannelName');
      res.viewCount = parseInt(getObjValue(ytInitialPlayerResponse, '.videoDetails.viewCount'));
      if (isNaN(res.viewCount)) {
        res.viewCount = parseInt(getObjValue(ytInitialPlayerResponse, '.microformat.playerMicroformatRenderer.viewCount'));
      }
      res.subscribersText = getObjValue(videoSecondaryInfoRenderer, '.owner.videoOwnerRenderer.subscriberCountText.simpleText');
      res.subscribers = convertAbbreviatedNumber(res.subscribersText);
      res.verified = getObjValue(videoSecondaryInfoRenderer, '.owner.videoOwnerRenderer.badges[0].metadataBadgeRenderer.tooltip') === 'Verified';
      res.title = getObjValue(videoPrimaryInfoRenderer, '.title.runs[0].text');
      res.description = getObjValue(videoSecondaryInfoRenderer, 'attributedDescription.content');
      // let arrDescription = getObjValue(videoSecondaryInfoRenderer, '.description.runs') || [];
      // res.description = arrDescription.map(item => item.text).join('');
      res.keywords = getObjValue(ytInitialPlayerResponse, '.videoDetails.keywords');
      res.lengthSeconds = getObjValue(ytInitialPlayerResponse, '.videoDetails.lengthSeconds');
      res.publishDate = getObjValue(ytInitialPlayerResponse, '.microformat.playerMicroformatRenderer.publishDate');
      let arrFormats = getObjValue(ytInitialPlayerResponse, '.streamingData.adaptiveFormats') || [];
      arrFormats.map(item => {
        if (res.quality) return;
        if (item.qualityLabel) {
          var q = item.qualityLabel;
          q = q.replace(/p.*/, '');
          if (!q.match(/^\d+$/)) return;
          res.quality = parseInt(q);
        }
      });
      let queryLC = getSearchQuery().toLowerCase();
      if (res.description.toLowerCase().indexOf(queryLC) !== -1) res.descriptionHasQuery = true;
      if (res.title) rankTemplateData.video_title = res.title;

    } catch (e) {
    }
  };


  var processAllVideosTags = function(items){
    let usage = {};
    let keywords = [];
    items.map(item => {
      try {
        let list = getObjValue(item, '.ytInitialPlayerResponse.videoDetails.keywords') || [];
        list.map(keyword => {
          let k = keyword.toLowerCase();
          if (!usage[k]) {
            usage[k] = 0;
            keywords.push(keyword);
          }
          usage[k]++;
        });
      } catch (e) {
      }
    });
    keywords = keywords.filter(kw => usage[kw.toLowerCase()] >= TAG_OCCURRENCES);
    var settings = Starter.getSettings();
    if (!settings.sourceList.youtag) {
      var rows = [];
      for (var keyword of keywords) {
        let kwLC = keyword.toLowerCase();
        rows.push({keyword: keyword, usage: usage[kwLC]});
      }
      rows.sort(function(a, b){
        return b.usage - a.usage;
      });
      let params = getRenderParams({
        target: 'serp',
        json: null,
        loadAll: function(){
          processTags(keywords, usage);
        }
      });
      Common.renderWidgetTable(rows, params);
      return;
    }
    else processTags(keywords, usage);
  };


  /**
   * Difficulty
   */

  var getRankingDifficulty = function(item){
    try {
      let commentPoints = calcCommentPoints(item.commentsCount);
      let likeRatioPoints = calcLikeRatioPoints(item.likes, item.dislikes);
      let engagementSum = commentPoints + likeRatioPoints;

      let totalViewsPoints = calcTotalViewsPoints(item.viewCount);
      let videoLenPoints = calcVideoLenPoints(item.lengthSeconds);
      let HDPoints = calcHDPoints(item.quality);
      let freshnessPoints = calcFreshnessPoints(item.publishDate);
      let videoDetailsSum = totalViewsPoints + videoLenPoints + HDPoints + freshnessPoints;
      let keywordOptimization = calcKeywordsOptimizationPoints(getSearchQuery(), item.title, item.description, [13,7,7,3]);
      let subscribersPoints = calcSubscribersPoints(item.subscribers) || 0;
      let channelViewPoints = calcChannelViewsPoints(item.channelTotalViews) || 0;
      let channelAuthoritySum = subscribersPoints + channelViewPoints;
      let total = engagementSum + videoDetailsSum + keywordOptimization.sum + channelAuthoritySum;
      let brandedFactor = isBrandedQuery() ? BRANDED_FACTOR : 1;
      total = total * brandedFactor;
      if (total > 100) total = 100;
      else total = Math.round(total);
      let hint = `
        <table>
        <tr><td colspan="6">Video: ${Common.escapeHtml(item.title)}</td></tr>
        <tr><td colspan="6">Link: <a href="${Common.escapeHtml(item.href)}" target="_blank">${Common.escapeHtml(item.href)}</a></td></tr>
        <tr><td>Engagement</td><td><strong>${engagementSum}/20</strong></td><td>Comments: ${commentPoints}/10</td><td>Like Ratio: ${likeRatioPoints}/10</td><td></td><td></td></tr>
        <tr><td>Video Details:</td><td><strong>${videoDetailsSum}/30</strong></td><td>Total Views: ${totalViewsPoints}/10</td><td>Video Length: ${videoLenPoints}/5</td><td>HD: ${HDPoints}/5</td><td>Freshness: ${freshnessPoints}/10</td></tr>
        <tr><td>Keyword Optimization</td><td><strong>${keywordOptimization.sum}/30</strong></td><td>EMT: ${keywordOptimization.exactMatchesTitle}/13</td><td>EMD: ${keywordOptimization.exactMatchesDescr}/7</td><td>BMT: ${keywordOptimization.broadMatchesTitle}/7</td><td>BMD: ${keywordOptimization.broadMatchesDescr}/3</td></tr>
        <tr><td>Channel Authority</td><td><strong>${channelAuthoritySum}/20</strong></td><td>Total Subscribers: ${subscribersPoints}/10</td><td>Total Channel Views: ${channelViewPoints}/10</td><td></td><td></td></tr>
        <tr><td>Branded Factor</td><td><strong>${brandedFactor}</strong></td><td colspan="4"></td></tr>
        <tr><td>Total Score</td><td colspan="5"><strong>${total}/100</strong></td></tr>
        </table>`;
      return {total: total, hint: hint};
    } catch (e) {
    }
  };


  var calcCommentPoints = data => {
    if (!data) return 0;
    let count = data.count;
    if (!count) return 0;
    if (count < 10) return 0;
    if (count < 20) return 1;
    if (count < 100) return 2;
    if (count < 500) return 3;
    if (count < 1000) return 6;
    if (count >= 1000) return 10;
  };


  var calcLikeRatioPoints = (likes, dislikes) => {
    if (typeof likes === 'undefined' || typeof dislikes === 'undefined') return 0;
    let ratio = likes / (likes + dislikes) * 100;
    if (ratio < 80) return 0;
    if (ratio < 85) return 1;
    if (ratio < 90) return 3;
    if (ratio < 95) return 6;
    return 10;
  };


  var calcTotalViewsPoints = views => {
    if (typeof views === 'undefined') return 0;
    if (views < 10000) return 0;
    if (views < 50000) return 1;
    if (views < 70000) return 2;
    if (views < 90000) return 4;
    if (views < 110000) return 6;
    if (views < 130000) return 8;
    return 10;
  };


  var calcVideoLenPoints = len => {
    if (typeof len === 'undefined') return 0;
    if (len < 5*60) return 0;
    if (len < 10*60) return 2;
    if (len < 16*60) return 5;
    if (len < 25*60) return 2;
    if (len >= 25*60) return 0;
  };


  var calcTitleLenPoints = str => {
    if (!str) return 0;
    let len = str.length;
    if (len < 20) return 0;
    if (len < 40) return 5;
    if (len < 50) return 10;
    if (len < 60) return 5;
    if (len >= 60) return 0;
  };


  var calcDescriptionLenPoints = len => {
    if (len < 150) return 0;
    if (len < 250) return 3;
    if (len < 400) return 5;
    if (len < 450) return 3;
    if (len >= 450) return 0;
  };


  var calcTagsCharsLenPoints = keywords => {
    if (!keywords) return 0;
    let len = keywords.join('').length;
    if (len < 50) return 0;
    if (len < 200) return 6;
    if (len < 300) return 10;
    if (len < 600) return 6;
    if (len >= 600) return 0;
  };


  var calcTagsLenPoints = keywords => {
    if (!keywords) return 0;
    let len = keywords.length;
    if (len < 3) return 0;
    if (len < 10) return 5;
    if (len < 40) return 10;
    if (len < 60) return 5;
    if (len >= 60) return 0;
  };


  var calcHDPoints = q => {
    if (q >= 1080) return 5;
    if (q >= 720) return 3;
    if (q >= 480) return 1;
    return 0;
  };


  /** views a day as text; "-" when the views or the publish date are missing (it read "NaN"; 2026-11-10 review, M46) */
  var formatViewsPerDay = function(viewCount, publishDate){
    var days = getDaysPublished(publishDate);
    var perDay = Number(viewCount) / days;
    if (!isFinite(perDay) || !(days > 0)) return '-';
    return perDay < 10 ? perDay.toFixed(2) : Math.round(perDay).toLocaleString();
  };


  var getDaysPublished = function(dateStr){
    let date = new Date(dateStr);
    let diff = Date.now() - date.getTime();
    let days = diff / (24*3600*1000);
    return days;
  };


  var calcFreshnessPoints = dateStr => {
    let days = getDaysPublished(dateStr);
    // 6 weeks
    if (days > 6*7) return 10;
    return 0;
  };


  // every occurrence is tried, not only the first: "art" stands alone in "cart art" although its first occurrence is
  // inside a word (reviewer round 1, R34)
  var hasExactMatch = function(str, substr){
    var index = str.indexOf(substr);
    while (index !== -1) {
      var nextChar = index + substr.length;
      var before = index > 0 && str[index - 1].match(/\w/);
      var after = str[nextChar] && str[nextChar].match(/\w/);
      if (!before && !after) return true;
      if (!substr) return false;   // an empty query has one place only
      index = str.indexOf(substr, index + 1);
    }
    return false;
  };


  var preprocessWords = function(text, params){
    text = text.toLowerCase();
    let keywords = text.match(/[\w-']+/g);
    if (!keywords) {
      keywords = text.split(/\s+/);
    }
    if (!keywords) return '';
    keywords = keywords.map(function(kw){
      kw = kw.replace(/^'/, '');
      kw = kw.replace(/'$/, '');
      if (params.pluralize) kw = pluralize(kw);
      return kw;
    });
    if (params.split) return keywords;
    else return keywords.join(' ');
  };


  var calcKeywordsOptimizationPoints = (query, title, description, scale) => {
    let exactMatchesTitle = 0, exactMatchesDescr = 0, broadMatchesTitle = 0, broadMatchesDescr = 0;
    if (!title) title = '';
    if (!description) description = '';
    query = preprocessWords(query, {pluralize: true});
    title = preprocessWords(title, {pluralize: true});
    description = preprocessWords(description, {pluralize: true});
    if (hasExactMatch(title, query)) {
      exactMatchesTitle = scale[0];
    }
    if (hasExactMatch(description, query)) {
      exactMatchesDescr = scale[1];
    }
    let keywords = query.split(/\s+/);
    let arrTitle = title.split(/\s+/);
    let arrDscr = description.split(/\s+/);
    let titleHasAll = true;
    let dscrHasAll = true;
    keywords.map(keyword => {
      if (arrTitle.indexOf(keyword) === -1) titleHasAll = false;
      if (arrDscr.indexOf(keyword) === -1) dscrHasAll = false;
    });
    if (titleHasAll) broadMatchesTitle = scale[2];
    if (dscrHasAll) broadMatchesDescr = scale[3];
    let sum = exactMatchesTitle + exactMatchesDescr + broadMatchesTitle + broadMatchesDescr;
    return {
      sum: sum,
      exactMatchesTitle: exactMatchesTitle,
      exactMatchesDescr: exactMatchesDescr,
      broadMatchesTitle: broadMatchesTitle,
      broadMatchesDescr: broadMatchesDescr,
    };
  };


  var calcSubscribersPoints = val => {
    if (typeof val === 'undefined') return;
    if (val < 1000) return 0;
    if (val < 100000) return 1;
    if (val < 500000) return 4;
    if (val < 1000000) return 6;
    if (val < 1500000) return 8;
    if (val >= 1500000) return 10;
  };


  var calcChannelViewsPoints = val => {
    if (typeof val === 'undefined') return;
    if (val < 10000) return 0;
    if (val < 100000) return 1;
    if (val < 500000) return 3;
    if (val < 5000000) return 5;
    if (val < 10000000) return 8;
    if (val >= 10000000) return 10;
  };


  var calcExpertisePoints = function(channelId, ytInitialData){
    let total = 0;
    let fromChannel = 0;
    let results = getObjValue(ytInitialData, '.contents.twoColumnWatchNextResults.secondaryResults.secondaryResults.results');
    if (results && results[1] && results[1].itemSectionRenderer) results = results[1].itemSectionRenderer.contents;
    else if (results && results.length >= 20) {}
    else results = [];
    if (!results.length) return null;   // no related videos to compare with (the 2026 layout): no figure
    results.map(result => {
      let id = getObjValue(result, '.lockupViewModel.metadata.lockupMetadataViewModel.image.decoratedAvatarViewModel.rendererContext.commandContext.onTap.innertubeCommand.browseEndpoint.browseId');
      let title = getObjValue(result, '.compactVideoRenderer.title.simpleText');
      if (!id) return;
      total++;
      if (id === channelId) fromChannel++;
    });
    if (!total) return null;
    let res = Math.round(100 * fromChannel / total);
    return res;
  };


  var getComments = async function(params){
    let url = 'https://www.youtube.com/youtubei/v1/next?key=' + encodeURIComponent(params.innertubeApiKey);
    // let url = 'https://www.youtube.com/comment_service_ajax?action_get_comments=1&pbj=1&ctoken=' + encodeURIComponent(continuation);
    let response = await fetch(url, {
      "headers": {
        "content-type": "application/json",
      },
      "body": `{"context":{"client":{"visitorData":"${params.visitorData}","clientName":"WEB","clientVersion":"${params.clientVersion}"}},"continuation":"${params.continuation}"}`,
      "method": "POST",
      "mode": "cors"
    });
    let json = await response.json();
    let commentsCount;
    let countText;
    try {
      countText = getObjValue(json, '.onResponseReceivedEndpoints[0].reloadContinuationItemsCommand.continuationItems[0].commentsHeaderRenderer.countText.runs[0].text');
      commentsCount = getObjValue(json, '.onResponseReceivedEndpoints[0].reloadContinuationItemsCommand.continuationItems[0].commentsHeaderRenderer.commentsCount.runs[0].text');
    } catch (e) {
    }
    return {
      commentsCount: commentsCount,
      countText: countText,
      count: convertToInt(countText)
    };
  };


  var convertToInt = function(text){
    if (!text) return '';
    text = text.replace(/[^\d-]/g, '');
    return parseInt(text);
  };


  var convertAbbreviatedNumber = function(text){
    let matches = text.toLowerCase().match(/([\d.,]+)(k|m|b)?(\s|$)/);
    if (!matches) return '';
    let n = matches[1];
    let suffix = matches[2];
    n = parseFloat(n.replace(/,/g, ''));
    if (suffix === 'k') n = n*1000;
    if (suffix === 'm') n = n*1000000;
    if (suffix === 'b') n = n*1000000000;
    return parseInt(n);
  };


  var getSource = function(){
    return source;
  };


  return {
    init: init,
    getSource: getSource
  };

})();
