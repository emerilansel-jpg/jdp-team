var Tool = (function(){

  var source = 'gtrend';

  var urlRE = new RegExp(/(trends\/explore|trends\/story|explore)/i);
  var observerTarget = 'body';
  var observer = null;

  var volBtnTimer = null;

  /** True when chart parent is new UI (no `.fe-line-chart`); synced in getChartParentNode. */
  var isGoogleTrendsNewDesign = false;

  /** Google Trends explore: legacy Angular pills vs newer UI. */
  var SEARCH_PILL_SELECTOR_NEW = 'div[data-type="Search term"]';
  var SEARCH_PILL_SELECTOR_LEGACY = '.search-term-wrapper ng-include';
  var getSearchPillRoots = function(){
    var $new = $(SEARCH_PILL_SELECTOR_NEW);
    if ($new.length) return $new;
    return $(SEARCH_PILL_SELECTOR_LEGACY);
  };

  var processReportTimer = null;
  var reportKeywordsList = [];

  var loadRelatedQueriesPermission = false;


  var init = function(){
    initPage();
    initURLChangeListener(function(){
      initPage();
    });
  };


  var targetTimer = null;
  var pillsTimer = null;

  // One number per navigation: the chart run of a page (keyword request + captured timeline) carries the number it
  // started under, and an answer that comes back after the address moved on is dropped without touching the page
  // (reviewer round 1, R23)
  var pageRun = 0;

  // what the explore page shows, read from its address; cs-gtrends-ajax.js stamps every captured timeline with the
  // same key (pageKey there), so a run only takes a timeline that was requested for its own page (R23)
  var pageKey = function(){
    try {
      var p = new URLSearchParams(window.location.search);
      return ['q', 'geo', 'date', 'gprop', 'cat'].map(function(name){ return p.get(name) || ''; }).join('\n');
    } catch (e) {
      return '';
    }
  };

  var initPage = function(){
    pageRun++;
    clearTrendChartLoadingUI();   // a spinner of the previous page's run: that run no longer cleans up after itself (R23)
    syncNewDesignGlobalFlag(false);
    // "Show Chart in Google Trends" (Credit Usage for Widgets) covers the related-query figures too: no Load Metrics gate
    // when it is on (owner 2026-11-08)
    if (Starter.getSettings().showChartsForGoogleTrends) loadRelatedQueriesPermission = true;
    $('.xt-gtrend-query').remove();
    // wait for table initialization
    checkTarget();
    // ONE pair of timers: every address change used to start another pair, and the stacked ones all fired on the next
    // explore page with the same paid lookup (2026-11-10 review, M43)
    if (targetTimer) clearInterval(targetTimer);
    if (pillsTimer) clearInterval(pillsTimer);
    targetTimer = setInterval(function(){
      var found = checkTarget();
      if (found) {
        clearInterval(targetTimer);
        targetTimer = null;
      }
    }, 500);
    pillsTimer = setInterval(function(){
      var found = $(SEARCH_PILL_SELECTOR_NEW)[0] || $(SEARCH_PILL_SELECTOR_LEGACY)[0];
      if (found) {
        clearInterval(pillsTimer);
        pillsTimer = null;
        processKeywordPills();
      }
    }, 500);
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


  var getPagePrefs = function(){
    var geo = getURLParameter('geo') || '';
    var date = getURLParameter('date') || '';
    var q = getURLParameter('q');
    var property = getURLParameter('gprop') || '';
    var category = getURLParameter('cat') || 0;
    var res = {};
    let mapping = {
      'All Time': ['all'],
      'All Time Yt': ['all_2008'],
      '5yrs': ['today 5-y'],
      // Legacy UI can emit empty `date` for past 12 months.
      '12mo': ['today 1-y', ''],
      '3mo': ['today 3-m'],
      '30d': ['today 1-m'],
      '7d': ['now 7-d'],
      '1d': ['now 1-d'],
      '4h': ['now 4-H'],
      '1h': ['now 1-H']
    };
    for (var key in mapping) {
      if (mapping[key].indexOf(date) !== -1) res.date = key.replace(' Yt', '');
    }
    if (date && !res.date) res.date = 'custom';
    'US GB CA AU IN NZ ZA'.split(' ').map(function(country){
      if (geo === country) {
        res.geo = country;
        if (country === 'GB') res.geo = 'UK';
      }
    });
    if (geo === '' || geo === 'Worldwide') res.geo = 'worldwide';
    res.property = property;
    res.category = category;
    return res;
  };


  var getURLParameter = function(sParam, useHash, url) {
    var location = window.location;
    if (url) location = new URL(url);
    var qs = location.search.substring(1);
    if (useHash) qs = location.hash.substring(1);
    qs = qs.split('+').join(' ');
    var params = {},
        tokens,
        re = /[?&]?([^=]+)=([^&]*)/g;
    while (tokens = re.exec(qs)) {
      params[decodeURIComponent(tokens[1])] = decodeURIComponent(tokens[2]);
    }
    return params[sParam];
  };


  var addLoadRelatedBtn = function(reportKeywordsList){
    var $secBtn = $('.xt-gtrends-related-btn');
    if ($secBtn[0]) $secBtn.remove();
    var $widgets = $('[id^=RELATED_QUERIES]');
    $widgets.map(function(i, widget){
      var $root = $(widget.parentNode);
      var $prependTo = $root.find('.pagination');
      if (!$prependTo[0]) $prependTo = $root.find('.pagination-container');
      $secBtn = $('<button>', {class: 'xt-gtrends-related-btn'}).prependTo($prependTo);
      $secBtn.text("Load Metrics (uses 25 credits)");
      $secBtn.click(function(e){
        e.preventDefault();
        e.stopPropagation();
        loadRelatedQueriesPermission = true;
        $('.xt-gtrends-related-btn').remove();
        processKeywords(reportKeywordsList, null);
      });

    });
  };


  var addSearchVolButtons = function(){
    var s = getPageSettings();
    var showButton = true;
    if (s.date !== 'Past 5 years' && s.date.indexOf(' - present') === -1) showButton = false;
    if (s.prop !== 'YouTube Search' && s.prop !== 'Web Search') showButton = false;
    var text = 'Get Trend Data in Bulk';
    if (s.prop === 'YouTube Search') {
      text = text.replace('2004', '2008');
    }
    var timerange = 'All Time';
    if (s.date === 'Past 5 years') {
      text = 'Get Trend Data in Bulk';
      timerange = '5yrs';
    }

    var $btn = $('#xt-gtrends-get-vol-main-btn');
    if ($btn[0]) $btn.remove();
    $btn = $('<button>', {
      id: 'xt-gtrends-get-vol-main-btn',
      class: 'compare-picker'
    }).appendTo('.compare-pickers ');
    $btn.text(text);
    $btn.toggleClass('xt-hidden', !showButton);
    $btn.click(function(e){
      e.preventDefault();
      var prop = s.prop === 'YouTube Search' ? 'youtube' : 'google';
      // each value encoded ("at&t" and "c#" used to break the link; 2026-11-10 review, M52)
      var termsStr = s.terms.map(function(term){ return encodeURIComponent(term); }).join(',');
      var url = chrome.runtime.getURL(`html/page.html?page=trends&country=${encodeURIComponent(s.country || '')}&prop=${prop}&timerange=${encodeURIComponent(timerange || '')}&terms=${termsStr}`);
      chrome.runtime.sendMessage({
        cmd: 'new_tab',
        data: url
      });
    });

    // var $secBtn = $('.xt-gtrends-get-vol-sec-btn');
    // if ($secBtn[0]) $secBtn.remove();
    // var $widgets = $('[id^=RELATED_QUERIES]');
    // $widgets.map(function(i, widget){
    //   var $root = $(widget.parentNode);
    //   var $prependTo = $root.find('.pagination');
    //   if (!$prependTo[0]) $prependTo = $root.find('.pagination-container');
    //   $secBtn = $('<button>', {class: 'xt-gtrends-get-vol-sec-btn'}).prependTo($prependTo);
    //   $secBtn.text(text);
    //   $secBtn.toggleClass('xt-hidden', !showButton);
    //   $secBtn.click(function(e){
    //     e.preventDefault();
    //     var prop = s.prop === 'YouTube Search' ? 'youtube' : 'google';
    //     var termsStr = $root.find('[ng-bind="bidiText"]').map(function(j, node){
    //       return $(node).contents().get(0).nodeValue;
    //     }).toArray().join(',');
    //     var url = chrome.runtime.getURL(`html/page.html?page=trends&country=${s.country}&prop=${prop}&timerange=${timerange}&terms=${termsStr}`);
    //     chrome.runtime.sendMessage({
    //       cmd: 'new_tab',
    //       data: url
    //     });
    //   });
    // });

  };


  var getPageSettings = function(){
    var country = $.trim($('.compare-pickers [ng-model="ctrl.model.geo"]').text());
    var date = $.trim($('.compare-pickers custom-date-picker ._md-select-value').text());
    var prop = $.trim($('.compare-pickers [ng-model="ctrl.model.property"] ._md-select-value').text());
    var $termInputs = $(SEARCH_PILL_SELECTOR_NEW + ' input');
    if (!$termInputs.length) $termInputs = $('explore-search-term input');
    var terms = $termInputs.map(function(i, input){
      return input.value;
    }).toArray();
    return {country: country, date: date, prop: prop, terms: terms};
  };


  var checkTarget = function(){
    var $target = $( observerTarget );
    if (!$target.length) {
      return;
    }
    initMutationObserver( $target[0] );
    processChildList($('#RELATED_QUERIES').parent().find('.widget-template'), {});
    scheduleNewDesignRows();
    return true;
  };


  var initMutationObserver = function( target ){
    if (observer) observer.disconnect();
    observer = new MutationObserver(function(mutations) {
      if ( !document.location.href.match(urlRE) ) return;
      mutations.forEach(function(mutation) {
        if (mutation.type === 'childList') {
          processChildList(mutation.addedNodes, mutation);
        }
      });
    });

    var config = {subtree: true, childList: true, characterData: true };
    observer.observe(target, config);
  };


  var processChildList = function(children, mutation){
    for (var i = 0, len = children.length; i < len; i++) {
      var node = children[i];
      var $node = $(node);
      if (node.id === 'report') {
        processReport( node );
      }
      else if ( $node.hasClass('widget-template') &&
                node.children &&
                $(node.children[0]).hasClass('fe-related-queries') ) {
        processReport( node );
      }
      else if (mutation.target && mutation.target.getAttribute('ng-bind') === 'bidiText' && mutation.addedNodes[0] && mutation.addedNodes[0].nodeType === Node.TEXT_NODE) {
        var $target = $(mutation.target);
        processReport($target.closest('.item'));
      }
      else if (node.nodeType === 1 && ((node.matches && node.matches(NEW_ROW_SEL)) || (node.querySelector && node.querySelector(NEW_ROW_SEL)))) {
        scheduleNewDesignRows();
      }
    }
  };


  // ---- the 2026 Trends design (owner's inspector copy, 2026-11-08): the Top queries / Rising queries cards are tables whose rows
  // are tr[jsname=oKdM2c] with the query in span.Z9Uqw; the Related topics cards share the markup, so a row counts only when
  // the card's heading says "queries". The figures go after the query text as the column block (mockup site-google-trends),
  // the Load Metrics button beside the card's heading until the user clicks it (the credits gate, as in the old design). ----
  var NEW_ROW_SEL = 'tr[jsname="oKdM2c"]';
  var newRowsTimer = null;

  var scheduleNewDesignRows = function(){
    if (newRowsTimer) clearTimeout(newRowsTimer);
    newRowsTimer = setTimeout(processNewDesignRows, 300);
  };

  // the card = the nearest ancestor whose text starts with "Top queries", "Rising queries", "Top topics" or "Rising topics"
  // (the title comes first in the card, whatever element Google gives it); the heading = the innermost element with that text
  var CARD_TITLE_RE = /^(top|rising)\s+(queries|topics)/i;
  var newDesignCardOf = function(tr){
    var el = tr.parentElement;
    for (var i = 0; i < 12 && el && el !== document.body; i++) {
      var text = (el.textContent || '').trim();
      var m = CARD_TITLE_RE.exec(text);
      if (m) {
        var heading = el;
        for (var guard = 0; guard < 12; guard++) {
          var child = Array.from(heading.children).find(function(c){ return CARD_TITLE_RE.test((c.textContent || '').trim()); });
          if (!child) break;
          heading = child;
        }
        return {el: el, heading: heading, text: m[0].toLowerCase()};
      }
      el = el.parentElement;
    }
    return null;
  };

  // Other interface languages (2026-11-10 review, H16): the headings are translated, so the English titles find nothing.
  // The card is then the nearest ancestor that holds a heading (h3), and a row is a query row when its interest bar
  // carries the query as plain text (data-query; a topic is named by an id that starts with "/").
  var structuralCardOf = function(tr){
    var bar = tr.querySelector('[data-query]');
    var q = bar ? (bar.getAttribute('data-query') || '') : '';
    var el = tr.parentElement;
    for (var i = 0; i < 12 && el && el !== document.body; i++) {
      var heading = el.querySelector('h3');
      if (heading) return {el: el, heading: heading, text: (q && q.charAt(0) !== '/') ? 'queries' : 'topics'};
      el = el.parentElement;
    }
    return null;
  };


  var processNewDesignRows = function(){
    var rows = document.querySelectorAll(NEW_ROW_SEL);
    if (!rows.length) return;
    var cards = [];
    var added = 0;
    var skipped = 0;
    for (var i = 0; i < rows.length; i++) {
      var span = rows[i].querySelector('span.Z9Uqw');
      if (!span || !span.parentElement) continue;
      var card = newDesignCardOf(rows[i]) || structuralCardOf(rows[i]);
      if (!card || card.text.indexOf('quer') === -1) { skipped++; continue; }
      if (cards.indexOf(card) === -1 && !cards.some(function(c){ return c.el === card.el; })) cards.push(card);
      var node = span.parentElement;
      if (node.querySelector('.xt-gtrends-line')) continue;
      var keyword = Common.cleanKeyword(span.textContent);
      if (!keyword) continue;
      reportKeywordsList.push({keyword: keyword, node: node});
      added++;
    }
    if (!cards.length) return;
    if (added && Common.hasVolumes()) {
      if (processReportTimer) clearTimeout(processReportTimer);
      processReportTimer = setTimeout(function(){
        processKeywords(reportKeywordsList, null);
      }, 200);
    }
    if (!loadRelatedQueriesPermission) {
      cards.forEach(function(card){
        if (card.el.querySelector('.xt-gtrends-related-btn')) return;
        var $btn = $('<button>', {class: 'xt-gtrends-related-btn'}).text('Load Metrics (uses 25 credits)');
        $(card.heading).after($btn);
        $btn.click(function(e){
          e.preventDefault();
          e.stopPropagation();
          loadRelatedQueriesPermission = true;
          $('.xt-gtrends-related-btn').remove();
          processNewDesignRows();
          // processNewDesignRows has just scheduled the same lookup 200 ms from now: one click, one request
          // (reviewer round 1, R24)
          if (processReportTimer) { clearTimeout(processReportTimer); processReportTimer = null; }
          processKeywords(reportKeywordsList, null);
        });
      });
    }
  };


  var chartParentClassName = 'xt-gtrends-chart-parent';

  var getNewDesignChartParentNode = function(){
    var heading = Array.from(document.querySelectorAll('h2, h3, [role="heading"]')).find(function(node){
      if (!node || !node.textContent) return false;
      var text = node.textContent.trim().toLowerCase();
      return text === 'interest over time' || text.indexOf('interest over time') === 0;
    });
    if (heading) {
      var jsControllerNode = heading.closest('div[jscontroller]');
      if (jsControllerNode && jsControllerNode.parentElement && jsControllerNode.parentElement.parentElement) {
        return jsControllerNode.parentElement.parentElement;
      }
    }
    var byJsname = document.querySelector('[jsname="kAWM8c"]');
    if (byJsname) {
      return byJsname;
    }
    return null;
  };


  var syncNewDesignGlobalFlag = function(value){
    isGoogleTrendsNewDesign = value;
    if (typeof window !== 'undefined') {
      window.__KE_GTRENDS_NEW_DESIGN__ = value;
    }
  };

  var getChartParentNode = function(){
    var legacyNode = $('.fe-line-chart')[0];
    if (legacyNode) {
      syncNewDesignGlobalFlag(false);
      return legacyNode;
    }
    var newDesignNode = getNewDesignChartParentNode();
    syncNewDesignGlobalFlag(!!newDesignNode);
    return newDesignNode;
  };


  var getChartParentSelector = function(){
    var parentNode = getChartParentNode();
    if (!parentNode) {
      return null;
    }
    $('.' + chartParentClassName).removeClass(chartParentClassName);
    parentNode.classList.add(chartParentClassName);
    return '.' + chartParentClassName;
  };


  const waitGoogleChartReady = function(opts){
    opts = opts || {};
    var timeoutMs = opts.timeoutMs != null ? opts.timeoutMs : 30000;
    return new Promise(function(resolve){
      var start = Date.now();
      var interval = setInterval(function(){
        var chartParent = getChartParentNode();
        if (chartParent) {
          clearInterval(interval);
          resolve(true);
          return;
        }
        if (Date.now() - start >= timeoutMs) {
          clearInterval(interval);
          resolve(false);
        }
      }, 200);
    });
  };

  // only the spinner: the chart is drawn into the same element, and a late "nothing arrived" clean-up of another run
  // must not remove a chart that is already there
  var clearTrendChartLoadingUI = function(){
    $('#xt-trend-chart-root[data-xt-loading]').remove();
  };

  /** Same selectors as getChartValues — payload is injected asynchronously by cs-gtrends-ajax (page world). */
  var chartPayloadTemplatesSel =
    'template[data-multiline], template[data-req], template[data-url]';
  var chartPayloadScriptsSel =
    'script[data-req], script[data-url], script[type="application/json"][data-req], script[type="application/json"][data-url]';

  // ---- Whose timeline is this? (reviewer round 2, R2-04) A captured payload is drawn only when its OWN request shows
  // that it belongs to the page: no acceptance by arrival time any more (a previous page's answer that came in under
  // the new address was taken after three seconds).

  // A term as compared: only what cannot change the query is folded (case, runs of spaces, the spaces around it).
  // "+" is an operator for Trends ("running+shoes" = running OR shoes) and a quoted phrase is another query than its
  // words: both stay. Decoding is not done here: every value reaches this already decoded, once, where it is read
  // from an address (URLSearchParams / getURLParameter) (reviewer round 3, R3-04)
  var normTerm = function(term){
    return String(term == null ? '' : term).toLowerCase().replace(/\s+/g, ' ').trim();
  };

  var isTopicTerm = function(term){
    return /^\/[a-z]\//.test(term);
  };

  // The page as its address states it. terms = the q values, as typed (quotes and operators kept). names = what a
  // series of this page may be called in an answer: the term itself, and for a topic (its /m/ id in the address) also
  // the display text of its search pill, read here as the pill shows it (the chart run's own pill values have their
  // quotes stripped for the volume lookup and are not used for identity) (R3-04)
  var pageIdentity = function(){
    var p = new URLSearchParams(window.location.search);
    var list = function(name){ var v = p.get(name) || ''; return v === '' ? [] : v.split(','); };
    var terms = list('q').map(normTerm);
    var pills = getSearchPillRoots().map(function(i, node){
      var $node = $(node);
      return normTerm($node.find('input[type=search]').val() || $node.find('input').val() || '');
    }).toArray();
    return {
      key: pageKey(),
      terms: terms,
      names: terms.map(function(term, i){
        return (isTopicTerm(term) && pills.length === terms.length && pills[i]) ? [term, pills[i]] : [term];
      }),
      geos: list('geo').map(function(geo){ geo = geo.trim().toUpperCase(); return geo === 'WORLDWIDE' ? '' : geo; }),
      dates: list('date').map(function(date){ return date.replace(/\s+/g, ' ').trim(); }),
      gprop: (p.get('gprop') || '').trim().toLowerCase(),
      cat: Number(p.get('cat') || 0) || 0
    };
  };

  // the request a payload was captured with: data-req, or the req parameter of data-url (the legacy multiline call)
  var readPayloadRequest = function(node){
    var dr = node.getAttribute('data-req');
    if (dr) return JSON.parse(dr.trim().replace(/^\)\]\}'\s*\n/, ''));
    var url = node.getAttribute('data-url');
    if (url) {
      var req = getURLParameter('req', false, url);
      // getURLParameter has decoded it already: a second decode threw on "100% cotton" and the chart payload was
      // dropped (reviewer round 1, R22)
      if (req) return {request: JSON.parse(req)};
    }
    return null;
  };

  // The term of a comparison item, in the spelling of the address, or null when it cannot be stated for sure.
  // {keyword: '...'} in the explore form; {complexKeywordsRestriction: {keyword: [{type, value}]}} in the widget
  // request: one BROAD value = the term as typed, one ENTITY value = the topic's /m/ id, one PHRASE value = the quoted
  // phrase (quotes put back). Several values or another type (an operator expression Trends has taken apart) are not
  // rebuilt by guessing: null (R3-04)
  var itemTerm = function(item){
    if (!item) return null;
    if (typeof item.keyword === 'string') return item.keyword;
    var kws = item.complexKeywordsRestriction && item.complexKeywordsRestriction.keyword;
    if (!Array.isArray(kws) || kws.length !== 1 || !kws[0] || typeof kws[0].value !== 'string') return null;
    if (kws[0].type === 'BROAD' || kws[0].type === 'ENTITY') return kws[0].value;
    if (kws[0].type === 'PHRASE') return '"' + kws[0].value.replace(/^"|"$/g, '') + '"';
    return null;
  };

  // the geo of a comparison item: {} = worldwide, {country: 'US'}, {region: 'US-CA'}, or the code itself
  var itemGeo = function(item){
    var geo = item.geo;
    if (geo === undefined) return null;
    if (geo === null || geo === '') return '';
    if (typeof geo === 'string') return geo.toUpperCase();
    if (typeof geo !== 'object') return null;
    var parts = Object.keys(geo).map(function(k){ return String(geo[k]); });
    return parts.join('-').toUpperCase();
  };

  // ---- The time of a request against the date of the page (reviewer round 3, R3-05). The request states resolved
  // ends ("2025-11-11 2026-11-11", "2026-11-04T10\:00\:00 2026-11-11T10\:00\:00"), the address a relative range
  // ("today 5-y", "now 7-d", nothing = the past 12 months), "all", or an explicit range. Round two compared the LENGTH
  // only, so a 2020 one-year range passed for "the past 12 months". Now both ends must lie where the page's range lies
  // at ref = the moment the request was sent (data-xt-sent, stamped by the page script; now when there is no stamp).
  var DAY_MS = 86400000;
  var HOUR_MS = 3600000;

  // one end of a range: the instants it may mean. A date alone is taken as UTC midnight and gets a day of slack from
  // the caller (Trends resolves dates in the user's timezone); a date with a time is tried as UTC and as local time.
  var parseTimeEnd = function(token){
    var m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(token);
    if (!m) return null;
    var utc = Date.UTC(+m[1], m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));
    if (isNaN(utc)) return null;
    if (m[4] === undefined) return {dateOnly: true, at: [utc]};
    return {dateOnly: false, at: [utc, new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0)).getTime()]};
  };

  var endNear = function(end, target, tolerance){
    if (end.dateOnly) tolerance += DAY_MS;
    return end.at.some(function(at){ return Math.abs(at - target) <= tolerance; });
  };

  // true / false, or null when the request's time is missing or cannot be read: that is NOT proof (R3-05)
  var sameTime = function(time, date, ref){
    if (typeof time !== 'string' || !time) return null;
    time = time.replace(/\\/g, '').replace(/\s+/g, ' ').trim();
    date = date || 'today 12-m';
    var relative = /^(today|now) (\d+)-([ymdH])$/.exec(date);
    if ((relative || /^all/.test(date)) && time.toLowerCase() === date.toLowerCase()) return true;   // the request repeats the relative range itself
    var ends = time.split(' ');
    var from = ends.length === 2 ? parseTimeEnd(ends[0]) : null;
    var to = ends.length === 2 ? parseTimeEnd(ends[1]) : null;
    if (!from || !to) return null;
    if (relative) {
      var n = Number(relative[2]);
      var unit = relative[3];
      var start = new Date(ref);
      if (unit === 'y') start.setUTCFullYear(start.getUTCFullYear() - n);
      else if (unit === 'm') start.setUTCMonth(start.getUTCMonth() - n);
      else start = new Date(ref - n * (unit === 'd' ? DAY_MS : HOUR_MS));
      // month and year ranges: a couple of days; day ranges: hours; hour ranges: minutes
      var tolerance = {y: 2 * DAY_MS, m: 2 * DAY_MS, d: 2 * HOUR_MS, H: 10 * 60000}[unit];
      return endNear(to, ref, tolerance) && endNear(from, start.getTime(), tolerance);
    }
    if (/^all/.test(date)) {
      return /^200[48]-01-01$/.test(ends[0]) && endNear(to, ref, 2 * DAY_MS);
    }
    // an explicit range in the address: both ends equal
    var want = date.replace(/\\/g, '').split(' ');
    return want.length === 2 && want[0] === ends[0] && want[1] === ends[1];
  };

  // when the payload's request left (ms), else now
  var payloadSentAt = function(node){
    var at = Number(node.getAttribute('data-xt-sent'));
    return at > 0 ? at : Date.now();
  };

  // true = the request names this page in every field; false = a field names another page; null = not proved: it
  // names nothing (the page script's own {request: {resolution}} of a batchexecute capture) or a field is missing or
  // unreadable (term, geo, time, property, category). null never accepts by itself: the stamp rules decide (R3-05)
  var requestProvesPage = function(req, page, ref){
    req = req && req.request ? req.request : req;
    if (!req || !Array.isArray(req.comparisonItem) || !req.comparisonItem.length) return null;
    var items = req.comparisonItem;
    if (items.length !== page.terms.length) return false;
    var per = function(list, i){ return (list.length > 1 ? list[i] : list[0]) || ''; };
    var unread = false;
    for (var i = 0; i < items.length; i++) {
      var term = itemTerm(items[i]);
      if (term === null) unread = true;
      else if (normTerm(term) !== page.terms[i]) return false;
      var geo = items[i] ? itemGeo(items[i]) : null;
      if (geo === null) unread = true;
      else if (geo !== per(page.geos, i)) return false;
      var time = sameTime(items[i] && items[i].time || req.time, per(page.dates, i), ref);
      if (time === null) unread = true;
      else if (time === false) return false;
    }
    var opts = req.requestOptions || req;
    if (typeof opts.property !== 'string') unread = true;
    else if (opts.property.toLowerCase() !== page.gprop) return false;
    if (opts.category == null || isNaN(Number(opts.category))) unread = true;
    else if (Number(opts.category) !== page.cat) return false;
    return unread ? null : true;
  };

  // the terms of the series of a payload, in the order of a row's values: from its request, else the names the page
  // script read from the answer (data-xt-series); null when neither names them
  var payloadSeries = function(node, req){
    req = req && req.request ? req.request : req;
    if (req && Array.isArray(req.comparisonItem) && req.comparisonItem.length) {
      var terms = req.comparisonItem.map(itemTerm);
      return terms.every(function(term){ return term !== null; }) ? terms : null;
    }
    try {
      var names = JSON.parse(node.getAttribute('data-xt-series') || 'null');
      if (Array.isArray(names) && names.length && names.every(function(name){ return typeof name === 'string'; })) return names;
    } catch (e) {}
    return null;
  };

  // Do the names of a payload's series agree with the page? (reviewer round 3, R3-04)
  //  null  = the payload names nothing: no information, nothing is contradicted;
  //  false = a contradiction: a name that is none of the page's terms (page.names: the term; for a topic its /m/ id or
  //          its pill text), more series than terms, or a series for every term but not in the page's order (the
  //          position then decides the labels, so the order must be the page's);
  //  else the owners: for each series the number of the page term it belongs to (fewer series than terms = a partial
  //  payload, each series goes to its own term).
  var seriesOwners = function(series, page){
    if (!series) return null;
    if (series.length > page.terms.length) return false;
    var owners = [];
    for (var s = 0; s < series.length; s++) {
      var name = normTerm(series[s]);
      var owner = -1;
      for (var i = 0; i < page.names.length && owner < 0; i++) {
        if (owners.indexOf(i) === -1 && name !== '' && page.names[i].indexOf(name) !== -1) owner = i;
      }
      if (owner < 0) return false;
      owners.push(owner);
    }
    if (owners.length === page.terms.length && owners.some(function(owner, pos){ return owner !== pos; })) return false;
    return owners;
  };

  // A payload whose request does not prove the page (the 2026 design's batchexecute answer: its request body is not
  // readable as terms/geo/time; or a request with an unreadable field). What is known about it: the address when its
  // request LEFT (data-xt-page, set by the page script in send()) and the term of each series (owners, above).
  //  - series names that contradict the page: never taken, whatever the stamp says (reviewer round 3, R3-04);
  //  - sent under this page's address (names agreeing, or none: absent names say nothing): taken;
  //  - sent under another address: taken only when that address differs in the terms alone (same geo, date, property,
  //    category) AND the names are there for every term of this page, i.e. a term change whose request left before
  //    the address followed. Anything else (another geo/date/category, no names, a partial payload) is not this page's;
  //  - no stamp at all (a page script of an older build): never taken, nothing ties it to a page.
  var stampProvesPage = function(node, page, owners){
    var sent = node.getAttribute('data-xt-page');
    if (sent === null || owners === false) return false;
    if (sent === page.key) return true;
    if (!owners || owners.length !== page.terms.length) return false;
    return sent.split('\n').slice(1).join('\n') === page.key.split('\n').slice(1).join('\n');
  };

  // the last captured payload that is proved to be this page's: {node, req, series, owners}, or null
  var pickChartPayload = function (page) {
    var nodes = $(chartPayloadTemplatesSel).add($(chartPayloadScriptsSel)).toArray();
    var picked = null;
    nodes.forEach(function (node) {
      if (!node.getAttribute) return;
      var req = null;
      try { req = readPayloadRequest(node); } catch (e) { return; }   // an unreadable request proves nothing
      var series = payloadSeries(node, req);
      var owners = seriesOwners(series, page);
      var proved = requestProvesPage(req, page, payloadSentAt(node));
      if (proved === null) proved = stampProvesPage(node, page, owners);
      if (proved) picked = {node: node, req: req, series: series, owners: owners};
    });
    return picked;
  };

  /** Keyword API often returns before batchexecute finishes; poll until the page's payload appears or timeout. */
  const waitForInjectedChartPayload = function (opts) {
    opts = opts || {};
    var timeoutMs = opts.timeoutMs != null ? opts.timeoutMs : 15000;
    var pollMs = opts.pollMs != null ? opts.pollMs : 100;
    return new Promise(function (resolve) {
      var start = Date.now();
      function tick() {
        if (opts.isStale && opts.isStale()) {
          resolve(false);
          return;
        }
        if (pickChartPayload(opts.page)) {
          resolve(true);
          return;
        }
        if (Date.now() - start >= timeoutMs) {
          resolve(false);
          return;
        }
        setTimeout(tick, pollMs);
      }
      tick();
    });
  };

  var showSpinner = function(){
    var rootId = 'xt-trend-chart-root';
    var $root = $('#' + rootId);
    var $parent = $(getChartParentNode());
    if (!$parent[0]) {
      return;
    }
    if (!$root[0]) {
      $root = $('<div>', {
        id: rootId,
        class: 'xt-ke-card'
      });
      if (!isGoogleTrendsNewDesign) {
        $parent.css({
          'overflow': 'auto',
          'height': 'auto'
        });
      }
      $parent.prepend($root);
    }
    $root.attr('data-xt-loading', '1');   // marks the element as the spinner (see clearTrendChartLoadingUI)
    $root.html('<img src="' + chrome.runtime.getURL('img/spinner32.gif') + '" style="vertical-align:middle"> Loading Keywords Everywhere Trend Chart');
  };


  // page = the identity of the calling run's page (pageIdentity); the caller has checked that the address still shows
  // that page, so every template present is either this page's or an older page's leftover and all of them can go
  // (R23). Nothing proved to be this page's = null: no chart is drawn (reviewer round 2, R2-04).
  var getChartValues = function(page){
    // Legacy UI used to inject `template[data-multiline]`. New UI often injects only
    // `data-req` / `data-url`, so we need to be more permissive here.
    var $templates = $(chartPayloadTemplatesSel);

    var res = null;
    var picked = pickChartPayload(page);

    if (picked) {
      try {
        res = {};

        var rawText = (picked.node.textContent || '').trim();
        // Handle common XSSI prefix used by Google endpoints.
        rawText = rawText.replace(/^\)\]\}'\s*\n/, '');
        res.json = JSON.parse(rawText);
        if (picked.req) res.req = picked.req;
        // the term of each series, and for each series the number of the page term it belongs to (settled here, by
        // the strict rule of seriesOwners): TrendsChart draws a payload with fewer series than terms under the
        // right terms (reviewer round 3, R3-04)
        if (picked.series) res.series = picked.series;
        if (picked.owners) res.seriesOwners = picked.owners;

        if (!res.json) res = null;
      } catch (e) {
        res = null;
      }
    }

    // Only remove injected templates; never remove script tags.
    $templates.remove();

    if (!res || !res.json) res = null;
    return res;
  };


  var processKeywordPills = async function(){
    var settings = Starter.getSettings();
    if (!settings.showChartsForGoogleTrends) {
      return;
    }
    // this run belongs to the page it started on (reviewer round 1, R23)
    var run = pageRun;
    var runKey = pageKey();
    var isStale = function(){ return run !== pageRun || pageKey() !== runKey; };
    var chartParentReady = await waitGoogleChartReady();
    if (!chartParentReady || isStale()) {
      return;
    }
    var s = getPagePrefs();
    if (s.date === '1d' || s.date === '1h' || s.date === '4h' || s.date === 'custom') {
      return;
    }
    var hasCredits = Common.hasVolumes();
    var geo = s.geo;
    if (!geo) {
      return;
    }
    if (geo === 'worldwide') geo = '';
    var $chartParent = $(getChartParentNode());
    if ($chartParent.find('.widget-error-title')[0]) {
      return;
    }
    var pageQueries = [];
    var urlQueries = [];
    var promises = [];
    var q = getURLParameter('q') || '';
    // if (q && q.indexOf('/m/') !== -1) return;
    var qs = q ? q.split(',') : [];
    var nodes = [];
    var abort = false;
    getSearchPillRoots().map(function(i, node){
        var $node = $(node);
        var value = $node.find('input[type=search]').val();
        if (!value) value = $node.find('input').val();
        if (value.match(/^".*"$/)) abort = true;
        value = value.replace(/"/g, '');
        var urlValue = qs[i];
        urlQueries.push(urlValue);
        pageQueries.push(value.toLowerCase());
        nodes.push($node);
    });
    if (abort) return;
    var uniqQueries = pageQueries.filter(function(val, index){
      return pageQueries.indexOf(val) === index;
    });
    if (!uniqQueries.length) {
      return;
    }
    showSpinner();
    chrome.runtime.sendMessage({
      cmd: 'api.getKeywordData',
      data: {
        keywords: uniqQueries,
        country: geo,
        src: source
      }
    }, function( json ){
      (async function () {
        try {
          // the address moved on while the request was out: the spinner, the templates and the chart belong to the
          // newer run now, nothing is drawn and nothing is removed (R23)
          if (isStale()) return;
          if (!json || !json.data) {
            clearTrendChartLoadingUI();
            return;
          }
          var dataByKeyword = {};
          var keys = Object.keys(json.data);
          for (var i = 0; i < keys.length; i++) {
            var row = json.data[keys[i]];
            if (row && row.keyword) dataByKeyword[row.keyword.toLowerCase()] = row;
          }
          // fighting with keywords with double quotes issue
          // reconstruct the json
          var clonedJSON = structuredClone(json);
          clonedJSON.data = [];
          var extra = {};
          for (var i = 0, len = nodes.length; i < len; i++) {
            var node = nodes[i];
            var keyword = pageQueries[i];
            var row = dataByKeyword[keyword];
            if (!row) {
              clearTrendChartLoadingUI();
              return;
            }
            clonedJSON.data.push(row);
            extra[keyword] = {vol: geo + ' Volume: ' + row.vol + '/mo'};
            // processQueryResponse(dataByKeyword[keyword], node, geo);
          }
          var runPage = pageIdentity();
          await waitForInjectedChartPayload({ timeoutMs: 15000, pollMs: 100, page: runPage, isStale: isStale });
          if (isStale()) return;
          var values = getChartValues(runPage);
          if (!values || !values.json) {
            clearTrendChartLoadingUI();
            return;
          }
          initTrendsChart({
            showVolume: hasCredits,
            extra: extra,
            queries: pageQueries,
            metrics: clonedJSON.data,
            chartData: values,
            geo: geo,
            timeRange: s.date,
            property: s.property,
            category: s.category
          });
        } catch (e) {
          if (!isStale()) clearTrendChartLoadingUI();
        }
      })();
    });
  };


  var processQueryResponse = function(data, $pill, geo){
    var $node = $pill.find('#xt-info');
    if (!$node.length) {
      $node = $('<div/>', {
          class: 'xt-gtrend-query'
        })
        .attr('id', 'xt-info');
      var $afterNode = $pill.find('input[type=search]');
      if (!$afterNode[0]) $afterNode = $pill.find('input');
      $node.insertAfter($afterNode);
    }
    if (!data) {
      Common.processEmptyData(json, $node);
      return;
    }
    else {
      if (data.vol != '-') {
        var html = geo + ' Volume: ' + data.vol + '/mo';
        $node.html(html);
      }
      else {
        $node.html('');
      }
    }
  };


  const initTrendsChart = (params) => {
    params.parentSelector = getChartParentSelector() || '.fe-line-chart';
    params.addFn = function($node){
      var $parent = $(params.parentSelector);
      if (!$parent[0]) {
        return;
      }
      if (!isGoogleTrendsNewDesign) {
        $parent.css({
          'overflow': 'auto',
          'height': 'auto'
        });
      }
      $parent.prepend($node);
    };
    params.parentClassName = 'xt-gtrends-trends-root';
    if (params.queries && params.queries.length === 1) {
      params.parentClassName = 'xt-gtrends-trends-single-root';
    }
    var query = params.query;
    if (!query) query = params.queries[0];
    params.rootId = 'xt-trend-chart-root';
    $('#xt-trend-chart-root').removeAttr('data-xt-loading');   // the chart takes the element over from the spinner
    params.title = 'Trend Data';
    params.buttonCopy = 'Copy';
    params.buttonExport = 'Export';
    params.buttonScreenshot = 'Screenshot',
    params.source = source;
    params.darkMode = false;
    params.aspectRatio = 5;
    params.captcha = $('.g-recaptcha-response').val();
    params.hideIfNoData = true;
    params.maintainAspectRatio = true;
    TrendsChart.init(params);
  };


  var processReport = function( node ){
    var $node = $(node);
    if ($node.closest('.geo-widget-wrapper, .multi-heat-map-widget')[0]) return;
    if ($node.closest('[widget-name="RELATED_TOPICS"]')[0]) return;
    var list = $node.find('.trends-bar-chart-name, .label-text span:first-child');
    for (var i = 0, len = list.length; i < len; i++) {
      if (list.find('.xt-gtrends-line')[0]) continue;
      var keyword = Common.cleanKeyword( list[i].textContent );
      reportKeywordsList.push({
        keyword: keyword,
        node: list[i]
      });
    }
    var hasCredits = Common.hasVolumes();
    if (hasCredits) {
      if (processReportTimer) clearTimeout(processReportTimer);
      processReportTimer = setTimeout(function(){
        processKeywords( reportKeywordsList, null );
      }, 200);
    }

    if (volBtnTimer) clearTimeout(volBtnTimer);
    volBtnTimer = setTimeout(function(){
      if (!loadRelatedQueriesPermission) {
        addLoadRelatedBtn(reportKeywordsList);
      }
      addSearchVolButtons();
    }, 100);
  };


  // keywords whose request is out: a second call while the first is in flight does not ask for them again
  // (reviewer round 1, R24)
  var pendingReportKeywords = {};

  var processKeywords = function( keywordsList, table ){
    var keywords = {};
    for (var i = 0, len = keywordsList.length; i < len; i++) {
      if (pendingReportKeywords[ keywordsList[i].keyword ] === true) continue;
      keywords[ keywordsList[i].keyword ] = '';
      // if (!loadRelatedQueriesPermission) {
      //   var node = keywordsList[i].node;
      //   var $node = $(node);
      //   var $a = $('<a class="xt-gtrends-line">Load Metrics (uses 25 credits)</a>');
      //   if (!$node.find('.xt-gtrends-line')[0]) $node.append($a);
      //   $a.click(function(e){
      //     e.preventDefault();
      //     e.stopPropagation();
      //     loadRelatedQueriesPermission = true;
      //     $('.xt-gtrends-line').remove();
      //     processKeywords(keywordsList, table);
      //   });
      // }
    }
    if (!loadRelatedQueriesPermission) return;
    var list = Object.keys( keywords );
    if (!list.length) return;   // everything is already on its way (R24)
    list.forEach(function(keyword){ pendingReportKeywords[keyword] = true; });
    Common.processKeywords({
        keywords: list,
        tableNode: table,
        src: source
      },
      function(json, batch){
        (batch || list).forEach(function(keyword){ delete pendingReportKeywords[keyword]; });
        processJSON( json, keywordsList );
        reportKeywordsList = [];
      }
    );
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
      var item = dataByKeyword[ keyword];
      if (item) {
        var title = Common.getResultBlockHTML(item);   // 12.0.0: the column block, no brackets (mockup site-google-trends.html)
        var $res = $('<span/>').addClass('xt-gtrends-line xt-sg').html(title);
        var color = Common.highlight(item);
        if (color) {
          $res.addClass('xt-highlight');
          $res.css('background', color);
        }
        // Common.appendStar($res, item);
        Common.addKeywords(keyword, item);
        Common.appendKeg($res, json, item);
        var $node = $( keywordsList[i].node );
        if ($node.find('.xt-gtrends-line')[0]) {
          $node.find('.xt-gtrends-line').remove();
        }
        $node.append( $res );
      }
    }
  };


  var getSource = function(){
    return source;
  };


  return {
    init: init,
    getSource: getSource,
    isGoogleTrendsNewDesign: function(){
      return isGoogleTrendsNewDesign;
    },
    // the payload identity rules, for tests/google/gtrends-explore-identity.html only (nothing in the extension calls them)
    test: {
      normTerm: normTerm,
      pageIdentity: pageIdentity,
      sameTime: sameTime,
      requestProvesPage: requestProvesPage,
      seriesOwners: seriesOwners,
      stampProvesPage: stampProvesPage
    }
  };


})();
