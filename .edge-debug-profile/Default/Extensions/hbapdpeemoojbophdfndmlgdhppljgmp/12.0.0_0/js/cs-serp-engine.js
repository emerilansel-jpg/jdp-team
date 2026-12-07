/* 12.0.0 (owner 2026-11-08): the search-engine feature set (the result lines, the popovers, the sidebar column with every
   widget, the query line, the free-volume and promo frames), written for Bing and since 2026-11-10 the ONE copy: Bing,
   DuckDuckGo and Yahoo each pass an ENGINE adapter with their host-specific spots (cs-bing.js, cs-duckduckgo.js,
   cs-yahoo.js). Adapter fields: source, name, autocompleteName, autocompleteService, searchFormSelector, resultSelector,
   getQuery(), isDark(), resultItems(), resultLinks(), resultOf(node), resolveUrl(href, $item) (optional), itemData($item)
   -> {url, title, description, descriptionBold, when}, hasDeeplinks($item), relatedLinksSelector, columns() -> {results,
   content, context}, sidebarContainer(), placeQueryLine($node) (optional), searchUrl(keywordEnc), freeVolumeSource,
   promoSource, initSuggestions() (optional: the host's own dropdown handling; the default below is Bing's).
   Internal ids and classes keep their xt-bing-* names (nobody sees them). */
var SerpEngine = function(ENGINE){

  var source = ENGINE.source;

  const OFFPAGE_PERCENT = 0.65;
  const ONPAGE_PERCENT = 0.35;
  const PAGINATION_OPTIONS = [10, 20, 50, 100, 200];
  const BACKLINKS_LINK_LEN = 50;
  const BACKLINKS_ANCHOR_LEN = 20;
  const MAX_TOP_KEYWORDS_PER_RESULT = 100;
  var currentBacklinksPerPage;
  var darkMode = false;

  var rootSel = ENGINE.searchFormSelector;
  var observer;
  var cachedSuggestions = {};
  var showLinkData = false;
  var showTopKeywords = false;


  var debugBing = function(event, details){
  };


  var getDebugHost = function(url){
    return Common.getHost(url) || null;
  };

  var $popover;
  var popoverTimeout;

  var suggestionsTimer = null;


  var init = function(){
    initWindowMessaging();
    darkMode = isDarkMode();
    if (darkMode && !(ENGINE.isHomePage && ENGINE.isHomePage())) {   // Bing's home page keeps its own look; DuckDuckGo's results live at "/" (review M28)
      document.documentElement.setAttribute('dark', true);
    }
    setTimeout( function(){
      processPage();
      (ENGINE.initSuggestions || initSuggestions)();
    }, 500 );
    var lastQuery = (getQuery() || '').trim();
    initURLChangeListener(function(){
      // only a NEW search re-runs the page: the hosts also change the address of the same search in place (Bing adds
      // &rdr=1, DuckDuckGo adds &ia=web), which used to run everything twice (duplicate lines, double totals). The
      // state of the previous search does not leak into the next one (2026-11-10 review, M29)
      var query = (getQuery() || '').trim();
      if (query === lastQuery) return;
      lastQuery = query;
      dataSEOReport = {};
      topKeywordsByURL = {};
      setTimeout( function(){
        processPage();
      }, 500 );
    });
    initPopover();
  };


  var isDarkMode = function() {
    return !!(ENGINE.isDark && ENGINE.isDark());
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
        var selector = '';
        if (source === 'ltkwid') selector = '#xt-bing-ltkwid';
        else if (source === 'related') selector = '#xt-related-search';
        else if (source === 'trend') selector = '#xt-trend-chart-root';
        else if (source === 'trenkw') selector = '#xt-bing-trenkw';
        else if (source === 'difficulty') selector = '#xt-difficulty-root';
        else if (source === ENGINE.freeVolumeSource) selector = '#xt-bing-free-search-volume';
        else if (source.indexOf('freeuser') !== -1) selector = '#xt-freeuser-root';
        if (!selector) return;
        if (height <= 0) return;
        $(selector + ' iframe').height(height + 10);
      }
    }, false);
  };


  var initPopover = function(){
    $popover = $('<div/>')
      .attr('id', 'xt-popover')
      .appendTo( $('body') );
    var hideTimer;

    $('body').on('mouseenter', '.xt-bing-url-metrics, .xt-bing-domain-link-metrics, .xt-bing-tech-profile, .xt-tech-stack-popover-link',
      function(e){
        if (this.dataset.xtPk !== Common.popoverKey()) return;   // only elements this script made (review M33)
        var html = this.dataset.popover;
        if (this.dataset.popoverEncoded) html = decodeURIComponent(html);
        if (!html) return;
        var trendStr = this.dataset.trend;
        var rect = e.target.getBoundingClientRect();
        $popover[0].dataset.type = $(this).hasClass('xt-bing-tech-profile') ? 'tech-profile' : $(this).hasClass('xt-tech-stack-popover-link') ? 'tech-stack' : $(this).hasClass('xt-bing-domain-link-metrics') ? 'links' : $(this).hasClass('xt-bing-url-metrics') ? 'traffic' : '';
        $popover.html(html);
        $popover.find('.xt-tech-stack-show-all').click(function(event){
          event.preventDefault();
          event.stopPropagation();
          openTechStackReport(this.dataset.reportId);
        });
        var top = document.documentElement.scrollTop + rect.top + rect.height - 5;
        clearTimeout(hideTimer);
        showPopover($popover, top, e.pageX - 50);
        if (trendStr) {
          renderPopoverTrendChart($popover, trendStr, {darkMode: darkMode});
          var domain = this.dataset.domain;
          var arr = Common.parseTrendStr(trendStr, {moz: true});
          var $table = $popover.find('table');
            $table.append(`<tr class="xt-hidden"><td></td><td></td></tr>`);
            $table.append(`<tr class="xt-hidden"><td>Month</td><td>Domain Authority</td></tr>`);
          arr.map(function(item){
            $table.append(`<tr class="xt-hidden"><td>${item.date}</td><td>${item.val}</td></tr>`);
          });
          $popover.find('.xt-copy-csv').click(function(e){
            Common.exportTableToCSV({
              table: $popover.find('table'),
              method: 'copy'
            });
          });
          $popover.find('.xt-export-csv').click(function(e){
            Common.exportTableToCSV({
              table: $popover.find('table'),
              method: 'export',
              filename: domain.replace(/\s+/g, '_') + '-domain-link-metrics-' + Common.getDate('YYYY-MM-DD') + '.csv'
            });
          });
        }
      });
    $('body').on('mouseleave', '.xt-bing-url-metrics, .xt-bing-domain-link-metrics, .xt-bing-tech-profile, .xt-tech-stack-popover-link',
      function(e){
        clearTimeout(popoverTimeout);
        if ($(e.relatedTarget).closest('#xt-popover')[0] || e.relatedTarget === $popover[0]) return;
        hideTimer = setTimeout(function(){
          $popover.hide();
        }, 500);
      });
    $('body').on('mouseenter', '#xt-popover', function(e){   // the popover itself (it has no xt-popover class: the old selector never matched)
      if (hideTimer) clearTimeout(hideTimer);
      hideTimer = null;
    });

    $popover.mouseleave(function(e){
      $popover.hide();
    });

    $('body').on('click', '.xt-bing-backlinks', function(e){
      var $self = $(this);
      var $next = $self.next();
      if ($next[0] && $next.hasClass('xt-backlinks-widget')) {
        if ($next.is(':visible')) {
          $next.hide();
          $self.text('Show backlinks');
        }
        else {
          $self.text('Hide backlinks');
          $next.show();
        }
        return;
      }
      else {
        $next = $('<section>', {class: 'xt-backlinks-widget xt-widget-table'}).insertAfter($self);
        $self.text('Hide backlinks');
      }
      var domain = this.dataset.domain;
      var page = this.dataset.page;
      runBacklinks({page: page, domain: domain, uniq: true, perDomain: false, $root: $next});
    });
  };


  var runBacklinks = function(params){
    var html = `<div style="text-align:center"><img src="${chrome.runtime.getURL('img/spinner32.gif')}"></div>`;
    var settings = Starter.getSettings();
    var keywordsPerPage = settings.widgetBacklinksPerPage || 10;
    if (currentBacklinksPerPage) keywordsPerPage = currentBacklinksPerPage;
    params.$root.html(html);
    getBacklinks({
      domain: params.domain,
      page: params.page,
      uniq: params.uniq,
      perDomain: params.perDomain
    })
      .then(getBacklinksDomainsAuthority)
      .then(function(response){
        let html = processGetBacklinksResponse(response, params);
        params.$root.html(html);
        let $table = params.$root.find('table');
        Common.showWidgetTablePage($table, response.links, keywordsPerPage, 1);
        initBacklinksPopoverEvents(response, params);
      })
      .catch(function(response){
      });
  };


  var initBacklinksPopoverEvents = function(response, params){
    let $root = params.$root;
    $root.find('.xt-show-backlinks-retry').click(function(e){
      e.preventDefault();
      runBacklinks(params);
    });
    $root.find('.xt-show-backlinks-domain-page-toggle').click(function(e){
      e.preventDefault();
      let target = this.dataset.target;
      params.perDomain = target === 'domain';
      runBacklinks(params);
    });
    $root.find('.xt-show-backlinks-uniq-toggle').click(function(e){
      e.preventDefault();
      let uniq = this.dataset.uniq;
      params.uniq = uniq === 'uniq';
      runBacklinks(params);
    });
    $root.on('click', '[data-page]', function(e){
      e.preventDefault();
      var page = parseInt(this.dataset.page);
      var perPage = $root.find('.xt-widget-page-select').val();
      var html = Common.getPaginationHTML({perPage: perPage, rows: response.links, currentPage: page, options: PAGINATION_OPTIONS});
      $root.find('.xt-widget-pagination').html(html);
      var $table = $root.find('table');
      Common.showWidgetTablePage($table, response.links, perPage, page);
    });

    $root.on('change', '.xt-widget-page-select', function(e){
      var perPage = this.value;
      var html = Common.getPaginationHTML({perPage: perPage, rows: response.links, currentPage: 1, options: PAGINATION_OPTIONS});
      $root.find('.xt-widget-pagination').html(html);
      var $table = $root.find('table');
      Common.showWidgetTablePage($table, response.links, perPage, 1);
      currentBacklinksPerPage = perPage;
      chrome.runtime.sendMessage({
        cmd: 'setting.set',
        data: {
          key: 'widgetBacklinksPerPage',
          value: perPage
        }
      });
    });

    let filename = getBacklinksExportFilename(params);

    $root.find('.xt-copy-csv').click(function(e){
      e.preventDefault();
      var table = exportBacklinksTable( $($root.find('table')[0]), params );
      Common.exportTableToCSV({table: table, filename: filename, method: 'copy'});
    });

    $root.find('.xt-export-csv').click(function(e){
      e.preventDefault();
      var table = exportBacklinksTable( $($root.find('table')[0]), params );
      Common.exportTableToCSV({table: table, filename: filename});
    });
  };


  var getBacklinksExportFilename = function(params){
    var res = ['Backlinks'];
    res.push(params.uniq ? 'Unique' : 'All');
    if (!params.perDomain) {
      res.push('Page');
      res.push(params.page.replace(/https?:\/\//, '').substr(0, 40));
    }
    else {
      res.push('Domain');
      res.push(params.domain);
    }
    res = res.join('-') + '.csv';
    return res;
  };


  var exportBacklinksTable = function($table, params){
    var $result = $('<table>');
    $table.find('tr').each(function(i, tr){
      var $tr = $('<tr>').appendTo($result);
      $(tr).find('td,th').each(function(j, td){
        var text = td.textContent;
        if (td.querySelector('a[title]')) {
          text = td.querySelector('a').getAttribute('title');
        }
        $('<td>').text(text).appendTo($tr);
      });
    });
    return $result;
  };


  var getBacklinks = function(params){
    let cmd = '';
    if (params.uniq && params.perDomain) cmd = 'api.getUniqueDomainBacklinks';
    if (params.uniq && !params.perDomain) cmd = 'api.getUniquePageBacklinks';
    if (!params.uniq && params.perDomain) cmd = 'api.getDomainBacklinks';
    if (!params.uniq && !params.perDomain) cmd = 'api.getPageBacklinks';

    return new Promise(function(resolve, reject){
      chrome.runtime.sendMessage({
        cmd: cmd,
        data: params
      }, function(response){
        resolve(response);
      });
    });
  };


  var getBacklinksDomainsAuthority = function(response){
    if (response.error) {
      response.links = [];
      return response;
    }
    let links = response.backlinks || [];
    let authorityByDomain = {};
    let promises = [];
    let chunks = [];
    let chunkSize = 500;
    let settings = Starter.getSettings();
    let linksClone = links.slice();
    for (let i = 0, len = Math.ceil(linksClone.length/chunkSize); i < len; i++) {
      chunks.push( linksClone.splice(0, chunkSize));
    }
    chunks.map(function(chunk){
      let promise = new Promise(function(resolve){
        let domains = [];
        if (!chunk.length) {
          resolve({links: chunk});
          return;
        }
        chunk.map(function(item){
          domains.push(item.domain_source);
        });
        chrome.runtime.sendMessage({
          cmd: 'api.getDomainLinkMetrics',
          data: {
            domains: domains,
            country: settings.country
          }
        }, function(json){
          if (json.error) {
            resolve({links: chunk});
            return;
          }
          json.data.map(function(item){
            if (item.error) return;
            let da = item.data.moz_domain_authority;
            authorityByDomain[item.domain] = da;
          });
          resolve({
            links: chunk,
            authorityByDomain: authorityByDomain
          });
        });
      });
      promises.push(promise);
    });
    return Promise.all(promises).then(function(responses){
      return {
        links: links,
        authorityByDomain: authorityByDomain
      };
    });
  };


  var processGetBacklinksResponse = function(response, params){
    let links = response.links;
    let authorityByDomain = response.authorityByDomain;
    var settings = Starter.getSettings();
    var keywordsPerPage = settings.widgetBacklinksPerPage || 10;
    if (currentBacklinksPerPage) keywordsPerPage = currentBacklinksPerPage;
    let html = `
      <div class="xt-backlinks-widget-controls">
        <button class="xt-ke-btn xt-show-backlinks-domain-page-toggle" data-target="${params.perDomain ? 'page' : 'domain'}">show backlinks for ${params.perDomain ? 'page' : 'entire domain'}</button>
        <button class="xt-ke-btn xt-show-backlinks-uniq-toggle" data-uniq="${params.uniq ? '' : 'uniq'}">show ${params.uniq ? 'all backlinks' : 'only one backlink'} per subdomain</button>
      </div>
    `;
    if (response.error) {
      html += '<div class="xt-ke-mt-md xt-text-center">Unable to get data <a href="#" class="xt-show-backlinks-retry" data-target="domain">Try again?</a></div>';
    }
    else if (!links.length) {
      html += '<div class="xt-ke-mt-md xt-text-center">No backlinks found for this page <a href="#" class="xt-show-backlinks-domain-page-toggle" data-target="domain">View backlinks for the entire domain</a></div>';
    }
    else {
      html += '<table><thead>';
      html += '<tr><th>URL</th><th>Anchor Text</th><th class="xt-ke-text-right">Moz DA</th><th class="xt-hidden">Target URL</th></tr></thead><tbody>';
      let domains = [];
      links.map(function(item){
        let da = authorityByDomain[item.domain_source];
        let daStr = da ? `${da}/100` : '-';
        let tr = `<tr data-domain="${Common.escapeHtml(item.domain_source)}">`;
        tr += `<td><a href="${Common.escapeHtml(item.url_source)}" target="_blank" title="${Common.escapeHtml(item.url_source)}">${Common.escapeHtml(Common.shortenStr(String(item.url_source || ''), BACKLINKS_LINK_LEN))}</a></td>`;
        // the anchor text is whatever a crawled page wrote: shortened first, then escaped (quotes included) for the
        // title attribute and the cell (2026-11-10 review, H7)
        let anchorRaw = Common.decodeHTMLEntities(item.anchor_text);
        let anchorText = Common.escapeHtml(anchorRaw);
        tr += `<td><a href="${Common.escapeHtml(item.url_target)}" target="_blank" title="${anchorText}">${Common.escapeHtml(Common.shortenStr(anchorRaw, BACKLINKS_ANCHOR_LEN))}</a></td>`;
        tr += `<td class="xt-ke-text-right"><span class="xt-ke-badge xt-ke-badge-light xt-ke-px-10px">${daStr}</span></td>`;
        tr += `<td class="xt-hidden">${Common.escapeHtml(item.url_target)}</td>`;
        tr += '</tr>';
        html += tr;
      });
      html += '</tbody></table>';
      html += '<div class="xt-widget-pagination">' + Common.getPaginationHTML({perPage: keywordsPerPage, rows: links, currentPage: 1, options: PAGINATION_OPTIONS}) + '</div>';
      html += [
        '<div class="xt-copy-export-row">',
          '<button class="xt-copy-csv xt-ke-btn" title="Copy">' + Common.getIcon('copy') + ' Copy</button>',
          '<button class="xt-export-csv xt-ke-btn" title="Export">' + Common.getIcon('export') + ' Export</button>',
        '</div>'].join('\n');
    }
    return html;
  };


  var showPopover = function($popover, top, left){
    if (popoverTimeout) clearTimeout(popoverTimeout);
    popoverTimeout = setTimeout(function(){
      $popover
        .show()
        .css('top', top)
        .css('left', left);
    }, 300);
  };


  var initSuggestions = function(){
    var timer = setInterval(function(){
      if (!observer) {
        var node = $('#sw_as')[0];
        if (node) {
          clearInterval(timer);
          initMutationObserver(node);
        }
      }
    }, 500);
  };


  var getQuery = function(){
    return ENGINE.getQuery() || '';
  };


  var processPage = function(){
    var plan = Common.getPlan() || {};
    var config = Common.getConfig() || {};
    showTopKeywords = config.showTopKeywords;
    showSEOReports = !!config.showSEOReports;
    var hasCredits = Common.hasVolumes();
    var query = getQuery();
    if (!query) {
      UIHelper.moveButtons(50);
      return;
    }
    else UIHelper.moveButtons(10);
    query = Common.cleanKeyword(query);
    var metricsPromise = Promise.resolve({});
    if (hasCredits) {
      metricsPromise = new Promise((resolve) => {
        chrome.runtime.sendMessage({
          cmd: 'api.getKeywordData',
          data: {
            keywords: [query],
            src: source
          }
        }, function( json ){
          try { processQueryResponse( json || {} ); } catch (e) {}   // the promise settles whatever the line does
          resolve(json || {});
        });
      });
    }
    else {
      renderFreeSearchVolume(query);
    }
    var promoParam = Common.subscriptionPromoCondition();
    if (promoParam) {
      renderPromoIframe(promoParam);
      return;
    }

    var settings = Starter.getSettings();
    if (settings.showGoogleTrendChart) {
      initTrendsChart({
        showVolume: hasCredits,
        query: query,
        metrics: metricsPromise,
        timeRange: settings.googleTrendChartDefaultTime
      });
    }
    if (settings.showDifficultyMetrics) {
      getDifficulty();
    }
    if (showSEOReports) {
      renderWhenSettled('seo_report', processSEOReport, '#xt-google-seoreport-select select', 200);
    }
    getLTKQueries();
    chrome.runtime.sendMessage({cmd: 'api.getConfig'}, function(json){
      if (json.error) return;
      if (json.data && json.data.showLinkData) showLinkData = true;
      // the SEO report widget: the switch read again from the answer (the owner saw no widget: the config was not in the
      // store when processPage read it), rendered once
      if (json.data && json.data.showSEOReports && !showSEOReports) { showSEOReports = true; renderWhenSettled('seo_report', processSEOReport, '#xt-google-seoreport-select select', 200); }
      setTimeout(function(){
        processRelatedSearch();
      }, 1000);
    });
    runURLMetricsChecking();
  };


  var processRelatedSearch = function(manual){
    var list = ENGINE.relatedLinksSelector ? $(ENGINE.relatedLinksSelector) : $([]);
    if (!list.length) return;   // no related block on this page: no empty card, no empty request (review M30)
    var keywords = {};
    for (var i = 0, len = list.length; i < len; i++) {
      var keyword = Common.cleanKeyword( list[i].textContent );
      keywords[ keyword ] = list[i];
    }
    var settings = Starter.getSettings();
    if ((!settings.sourceList.gprsea && !manual) || !Common.getIsValidAPIKey() ) {
      var rows = [];
      for (var keyword in keywords) {
        rows.push({keyword: keyword});
      }
      Common.renderWidgetTable(rows, getRenderParams({json: null}));
      return;
    }
    processKeywords( keywords, {} );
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
    renderWidgetTable('ltkwid', rows, json);
  };


  var renderWidgetTable = function(type, rows, json, nocredits){
    var query = getQuery();
    var source = '';
    var title = '';
    var rootSelector;
    var iframeSrcParam = '';
    if (type === 'related-keywords') {
      source = 'gprsea';
      title = 'Related Keywords';
      iframeSrcParam = 'related';
      rootSelector = 'xt-related-search';
    }
    if (type === 'people-also-search') {
      source = 'gpasea';
      title = 'People Also Search For';
      iframeSrcParam = 'pasf';
      rootSelector = 'xt-bing-people-search';
    }
    if (type === 'ltkwid') {
      source = 'ltkwid';
      title = 'Long-Tail Keywords';
      iframeSrcParam = 'ltkwid';
      rootSelector = 'xt-bing-ltkwid';
    }
    if (type === 'trending-keywords') {
      source = 'trenkw';
      title = 'Trending Keywords';
      iframeSrcParam = 'trenkw';
      rootSelector = 'xt-bing-trenkw';
    }
    var excludeCols = [];
    if (type === 'top-keywords') {
      source = 'topkw';
      title = 'SERP Keywords';
      iframeSrcParam = 'topkw';
      rootSelector = 'xt-bing-topkw';
      excludeCols = ['cpc', 'comp'];
    }
    var seoKey = {'related-keywords': 'related', 'people-also-search': 'pasf', 'ltkwid': 'ltkw', 'top-keywords': 'topkw'}[type];
    if (seoKey) dataSEOReport[seoKey] = rows.map(function(r){ return {keyword: r.keyword, vol: r.vol}; });   // for the SEO report prompt
    var settings = Starter.getSettings();
    var params = {
      settingEnabled: settings.sourceList[source],
      source: source,
      darkMode: darkMode,
      query: query,
      title: title,
      json: json,
      type: type,
      columnName: 'Keyword',
      excludeCols: excludeCols,
      rootTagName: '<section>',
      populateBeforeAttach: true,
      rootSelector: rootSelector,
      addTo: getWidgetsParent(),
      addMethod: 'appendTo',
      iframeSrcParam: iframeSrcParam,
      filename: source + '-' + query.replace(/\s+/g, '_'),
      fnGenerateLink: function(keywordEnc){
        return ENGINE.searchUrl(keywordEnc);
      },
      onAdded: function($root){
        if ($('#xt-bing-ltkwid')[0]) {
          $root.insertBefore($('#xt-bing-ltkwid'));
        }
        if ($('#xt-bing-people-search')[0]){
          if (type === 'ltkwid' || type === 'trending-keywords') {
            $root.insertAfter($('#xt-bing-people-search'));
          }
          else {
            $root.insertBefore($('#xt-bing-people-search'));
          }
        }
      },
      onClosed: function(){},
      loadAll: function(){
        var $this = $(this);
        var $parent = $this.closest('.xt-widget-table');
        if (nocredits || !Common.getIsValidAPIKey()) {
          chrome.runtime.sendMessage({
            cmd: 'new_tab',
            data: 'https://keywordseverywhere.com/ctl/subscriptions'
          });
          return;
        }
        $this.remove();
        if ($parent[0].id === 'xt-related-search') {
          processRelatedSearch('manual');
        }
        else if ($parent[0].id === 'xt-bing-ltkwid') {
          getLTKQueries('manual');
        }
        else if ($parent[0].id === 'xt-bing-topkw') {
          renderTopKeywordsWidget('manual');   // the SERP Keywords table (review M31: the button did nothing)
        }
      }
    };
    if (type === 'trending-keywords') {
      params.trendColumnName = '30d inc';
    }
    Common.renderWidgetTable(rows, params);
  };


  var processQueryResponse = function( json ){
    var data;
    if (json.data) data = json.data[0];
    if (!data && (json.error_code === 'NOCREDITS' || json.error_code === 'NO_API_KEY')) {
      renderFreeSearchVolume(getQuery());
      return;
    }
    var $node = $('#xt-info');
    if (!$node.length) {
      $node = $('<link/>', {
          class: 'xt-bing-query'
        })
        .attr('id', 'xt-info');
      var settings = Starter.getSettings();
      if (ENGINE.placeQueryLine) ENGINE.placeQueryLine($node);
      else {
        var $form = $(rootSel).first();
        if (!$form[0]) return;   // the search form is not there: no line, and the callers go on (review M38)
        $node.insertAfter($form[0]).css('margin-left', ($form.position() || {left: 0}).left);
      }
    }
    if (!data) {
      Common.processEmptyData(json, $node);
      return;
    }
    else {
      if(data.vol != '-') {
        Common.addKeywords(data.keyword);
        var html = Common.getResultLineHTML(data);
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


  var renderFreeSearchVolume = function(query){
    $('#xt-bing-free-search-volume').remove();
    var $root = $('<section/>', {id: 'xt-bing-free-search-volume', class: 'xt-bing-query'});
    $root.html(Common.renderIframeHTML({
      query: query,
      settingEnabled: true,
      darkMode: darkMode,
      iframeSrcParam: ENGINE.freeVolumeSource
    }));
    if (ENGINE.placeQueryLine) ENGINE.placeQueryLine($root);
    else {
      var $form = $(rootSel).first();
      if (!$form[0]) return;
      $root.insertAfter($form[0]).css('margin-left', ($form.position() || {left: 0}).left);
    }
  };


  var processRelatedSearchResponse = function( json, keywords ){
    var data = json.data;
    var rows = [];
    if (json.error_code === 'NOCREDITS') {
      for (var keyword in keywords) {
        rows.push({keyword: keyword});
      }
      Common.renderWidgetTable(rows, getRenderParams({json: null, nocredits: true}));
      return;
    }

    if (typeof json.data !== 'object') return;
    for (var key in json.data) {
      var item = json.data[key];
      rows.push(item);
    }
    if (!rows.length) return;
    rows.sort(function(a,b){
      var aVol = parseInt(String(a.vol).replace(/[,.\s]/g, ''), 10) || 0;   // a row without a volume ("-") sorts as 0, not NaN
      var bVol = parseInt(String(b.vol).replace(/[,.\s]/g, ''), 10) || 0;
      return bVol - aVol;
    });
    Common.renderWidgetTable(rows, getRenderParams({json: json}));
  };


  var getLTKQueries = async function(manual){
    var query = getQuery();
    query = Common.cleanKeyword(query);

    if (!query) return;
    var response1, response2, response3, response4, response5;
    var words = query.split(' ');
    // the wildcard forms ("shoes *", "* shoes") are Bing's own suggest feature. Every other host asks ITS OWN suggest
    // service for the plain query: a DuckDuckGo or Yahoo search must not travel to Bing (2026-11-10 review, H12)
    var wildcards = ENGINE.autocompleteService === 'bing';
    if (!wildcards) {
      response1 = await autocompleteQuery(query + ' ');
      response2 = await autocompleteQuery(query);
      words = [];
    }
    else {
      var aQuery = query + ' *';
      response1 = await autocompleteQuery(aQuery, aQuery.length - 1);
      if (!hasAutocompleteSuggestions(aQuery, response1)) response1 = await autocompleteQuery(query + ' ?', aQuery.length - 1);

      aQuery = '* ' + query;
      response2 = await autocompleteQuery(aQuery, 1);
      if (!hasAutocompleteSuggestions(aQuery, response2)) response2 = await autocompleteQuery('? ' + query, 1);
    }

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
      seed: getQuery('corrected'),
      noCheckCredits: true
    }, function(json){
      if (json.error_code === 'NOCREDITS') {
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


  var parseAutocompleteResponse = function(text){
    try {
      let dom = (new DOMParser()).parseFromString(text, "text/html");
      let lis = dom.querySelectorAll('ul li[role=option]');
      let res = [];
      for (let li of lis) {
        if (li.getAttribute('pw') === null && li.getAttribute('sw') === null) {
          res.push({keyword: $.trim(li.textContent)});
        }
      }
      return res;
    } catch (e) {
      return {error: true, data: 'Parse error'};
    }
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


  var autocompleteQuery = function(query, cp){
    return new Promise(function(resolve, reject){
      chrome.runtime.sendMessage({
        cmd: 'autocomplete',
        data: {
          service: ENGINE.autocompleteService,
          query: query,
        }
      }, function(response){
        if (!response || response.error || !response.data) return resolve([]);
        if (Array.isArray(response.data)) return resolve(response.data);   // the hosts' own services answer [{keyword}]
        var parsed = parseAutocompleteResponse(response.data.html);          // Bing answers its dropdown's HTML
        resolve(Array.isArray(parsed) ? parsed : []);
      });
    });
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
      // var $node = $(node);
      if (node.id === 'sa_ul' || node.tagName === 'STRONG') {
        if (node.tagName === 'STRONG') node = $(node).closest('li')[0];
        if (suggestionsTimer) clearTimeout(suggestionsTimer);
        suggestionsTimer = setTimeout(function(){
          processSuggestion(node);
        }, 500);
      }
    }
  };


  var processSuggestion = function(node){
    // var $node = $(node);
    // var suggestionsList = {};
    // $node.find('.sa_sg .sa_tm').map(function(i, item){
    //   var keyword = item.textContent;
    //   // console.log(keyword, item);
    //   suggestionsList[keyword] = item;
    // });
    var suggestionsList = {};
    $('ul[role=listbox] .sa_sg .sa_tm').map(function(i, item){
      if (item.parentNode.querySelector('.xt-suggestions-search')) return;
      var keyword = item.textContent;
      suggestionsList[keyword] = item;
    });
    processSuggestionsList(suggestionsList);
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
      var $node = $(node).parent();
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
    var $parent = $('#sa_ul');
    var filename = document.location.host.replace('www.', '') + '-' + getQuery() + '.csv';
    Common.addCopyExportButtons($parent, data, filename);
  };


  var getRenderParams = function(params){
    var nocredits = params.nocredits;
    var settings = Starter.getSettings();
    var query = getQuery() || '';
    var res = {
      settingEnabled: settings.sourceList.bingco,
      type: 'related',
      title: 'Related Keywords',
      query: query,
      columnName: 'Keyword',
      rootSelector: 'xt-related-search',
      addTo: getWidgetsParent(),   // 12.0.0: with the other widgets (it was appended to #b_context on its own)
      addMethod: 'appendTo',
      rootTagName: '<section>',
      populateBeforeAttach: true,
      iframeSrcParam: 'related',
      filename: source + '-' + query.replace(/\s+/g, '_'),
      fnGenerateLink: function(keywordEnc){
        return ENGINE.searchUrl(keywordEnc);
      },
      onAdded: function($root){
        // checkWidgetPosition($root, $('#related'));
      },
      onClosed: function(){
        // clearTimeout(checkWidgetPositionTimer);
      },
      loadAll: function(){
        var $this = $(this);
        var $parent = $this.closest('.xt-widget-table');
        if (nocredits || !Common.getIsValidAPIKey()) {
          chrome.runtime.sendMessage({
            cmd: 'new_tab',
            data: 'https://keywordseverywhere.com/ctl/subscriptions'
          });
          return;
        }
        processRelatedSearch('manual');
        $this.remove();
      }
    };
    for (var key in params) {
      res[key] = params[key];
    }
    return res;
  };


  var runURLMetricsChecking = function(){
    var settings = Starter.getSettings();
    // the two settings are independent: link metrics still run with traffic off, as on Google (reviewer round 1, R30)
    if (!settings.showGoogleTraffic && !settings.showGoogleMetrics) {
      debugBing('result_metrics_skipped', {reason: 'traffic_and_link_metrics_disabled'});
      return;
    }
    debugBing('result_metrics_start', {
      showGoogleTraffic: !!settings.showGoogleTraffic,
      showGoogleMetrics: !!settings.showGoogleMetrics,
      showTopKeywords: !!showTopKeywords,
      hasVolumes: Common.hasVolumes()
    });
    processURLs(settings.showGoogleTraffic, settings.showGoogleMetrics);
  };


  var processURLs = function(showGoogleTraffic, showGoogleMetrics){
    var $items = ENGINE.resultLinks();
    var urls = {};
    var serpItems = [];
    debugBing('result_scan_start', {titleLinkCount: $items.length});
    $items.map(function(i, node){
      var $node = $(node);
      var $parent = ENGINE.resultOf(node);
      if ($parent.find('.xt-bing-domain-link-metrics, .xt-bing-url-metrics')[0]) {
        debugBing('result_skipped', {reason: 'metrics_already_rendered', title: $node.text().trim()});
        return;
      }

      var href = node.href;
      var urlSource = 'title_link';

      if (ENGINE.resolveUrl) { var resolved = ENGINE.resolveUrl(href, $parent); if (resolved && resolved !== href) { href = resolved; urlSource = 'resolved'; } }
      urls[href] = node;
      let domain = Common.getHost(href);
      serpItems.push({node: node, url: href, domain: domain});
      debugBing('result_resolved', {
        title: $node.text().trim(),
        urlSource: urlSource,
        host: getDebugHost(href),
        domain: domain || null
      });
    });

    var domains = Object.keys(urls);
    var list = Object.keys(urls);
    var settings = Starter.getSettings();
    debugBing('result_scan_complete', {
      resolvedUrlCount: list.length,
      resolvedDomainCount: Array.from(new Set(serpItems.map(function(item){ return item.domain; }).filter(Boolean))).length,
      showTopKeywords: !!showTopKeywords
    });
    if (showGoogleMetrics) {
      getGoogleMetrics(serpItems);
    }
    getWebsiteProfiles(serpItems);
    if (showTopKeywords) {
      getURLsKeywords(urls);
    }
    if (showGoogleTraffic) {
      var urlPromise = new Promise(function(resolve){
        chrome.runtime.sendMessage({
          cmd: 'api.getURLMetrics',
          data: {
            urls: list,
            country: settings.country
          }
        }, function(json){
          resolve(json);
        });
      });
      var domainPromise = new Promise(function(resolve){
        chrome.runtime.sendMessage({
          cmd: 'api.getDomainMetrics',
          data: {
            domains: domains,
            country: settings.country
          }
        }, function(json){
          resolve(json);
        });
      });
      Promise.all([urlPromise, domainPromise]).then(function(responses){
        debugBing('traffic_metrics_response', {
          urlError: !!(responses[0] && responses[0].error),
          domainError: !!(responses[1] && responses[1].error)
        });
        processGetMetricsResponse(responses, {
          urls: urls,
          country: settings.country
        });
      });
    }
  };


  var processGetURLKeywordsResponse = function(json){
    if (!json || json.error || !json.data || !json.data.data) return;
    var keywords = Array.from(new Set(json.data.data.slice(0, MAX_TOP_KEYWORDS_PER_RESULT).map(function(item){ return item.keyword; }))).slice(0, 20);
    if (!keywords.length) return;
    return keywords;
  };


  var renderTopKeywordsForResult = function(node, keywords, countryStr, keywordsURL){
    var $parent = $(node).closest(ENGINE.resultSelector);
    if (!$parent[0]) return 'result_container_missing';
    if ($parent.find('.xt-bing-top-keywords-root')[0]) return 'already_rendered';
    var $root = $('<span>', {class: 'xt-bing-top-keywords-root'}).html(
      '<span class="xt-bing-top-keywords-line"><span class="xt-ke-cl-dk">Top keywords</span> <span class="xt-ke-cl-gr">' + countryStr + ':</span> ' + keywords.map(function(k){ return Common.escapeHtml(k); }).join(', ') + '</span>' +
      '<a class="xt-bing-top-keywords-viewall" href="' + keywordsURL + '" target="_blank">View all</a>'
    );
    $root.appendTo($parent);
    var $line = $root.find('.xt-bing-top-keywords-line');
    var $viewAll = $root.find('.xt-bing-top-keywords-viewall');
    if ($line[0].scrollWidth > $parent.width() - 50) {
      $line.css({width: '90%', overflow: 'hidden', 'text-overflow': 'ellipsis'});
      $viewAll.show();
    }
    else {
      $viewAll.hide();
    }
    orderBingMetricRows($parent);
    return 'rendered';
  };


  var getURLsKeywords = function(urls){
    if (!Common.hasVolumes()) {
      debugBing('top_keywords_skipped', {reason: 'no_credits'});
      return;
    }
    var settings = Starter.getSettings();
    var countryStr = '(' + (settings.country || 'us') + ')';
    debugBing('top_keywords_request_batch', {urlCount: Object.keys(urls).length, country: settings.country || 'us'});
    topKeywordsPending += Object.keys(urls).length;
    Object.keys(urls).forEach(function(url){
      debugBing('top_keywords_request_start', {host: getDebugHost(url)});
      chrome.runtime.sendMessage({
        cmd: 'api.getURLKeywords',
        data: {url: url, num: 20, country: settings.country}
      }, function(json){
        var runtimeError = chrome.runtime.lastError;
        var keywords = processGetURLKeywordsResponse(json);
        if (keywords) topKeywordsByURL[url] = keywords;
        if (--topKeywordsPending <= 0) { topKeywordsPending = 0; renderTopKeywordsWidget(); }   // the SERP Keywords table once every result answered
        debugBing('top_keywords_response', {
          host: getDebugHost(url),
          runtimeError: runtimeError ? runtimeError.message : null,
          error: !!(json && json.error),
          hasPayload: !!(json && json.data && json.data.data),
          resultCount: json && json.data && json.data.data ? json.data.data.length : 0,
          keywordCount: keywords ? keywords.length : 0
        });
        if (!keywords) return;
        var renderResult = renderTopKeywordsForResult(urls[url], keywords, countryStr, Common.getKeOrganicRankingUrl(url));
        debugBing('top_keywords_' + renderResult, {host: getDebugHost(url), keywordCount: keywords.length});
      });
    });
  };


  var renderWebsiteProfile = function(item, profile){
    if (!profile) return 'profile_missing';
    if (!profile.tracked) return 'profile_not_tracked';
    var $parent = $(item.node).closest(ENGINE.resultSelector);
    if (!$parent[0]) return 'result_container_missing';
    if ($parent.find('.xt-bing-tech-profile-root')[0]) return 'already_rendered';
    var audience = profile.audience || {};
    var countries = Array.isArray(audience.countries) ? audience.countries.slice(0, 3).map(function(country){ return (country.cc || '').toUpperCase(); }).filter(Boolean) : [];
    var details = profile.url ? ' <a href="' + Common.escapeHtml(profile.url) + '" target="_blank">View details</a>' : '';
    var summary = '<span class="xt-ke-cl-dk">Techs found</span> <b>' + (Number(profile.tech && profile.tech.count) || 0) + '</b> <span class="xt-ke-cl-dk">Demographics</span> <b>' + (Common.escapeHtml(countries.join(', ')) || '-') + '</b>' + details;   // 12.0.0: labels muted, figures bold
    var $root = $('<span>', {class: 'xt-bing-tech-profile-root'}).html('<span class="xt-bing-tech-profile">' + summary + '</span>').appendTo($parent);
    $root.find('.xt-bing-tech-profile')[0].dataset.popover = techProfilePopoverHTML(item.domain, profile);   // the Website Profile popover, as on Google
    $root.find('.xt-bing-tech-profile')[0].dataset.xtPk = Common.popoverKey();
    orderBingMetricRows($parent);
    return 'rendered';
  };


  var getWebsiteProfiles = function(serpItems){
    var domains = Array.from(new Set(serpItems.map(function(item){ return item.domain; }).filter(Boolean))).slice(0, 100);
    if (!domains.length) {
      debugBing('tech_profiles_skipped', {reason: 'no_resolved_domains'});
      return;
    }
    debugBing('tech_profiles_request_start', {domainCount: domains.length, domains: domains});
    chrome.runtime.sendMessage({cmd: 'api.getPoweredByDomains', data: {domains: domains}}, function(response){
      var runtimeError = chrome.runtime.lastError;
      if (!response || response.error || !response.data) {
        debugBing('tech_profiles_response', {
          runtimeError: runtimeError ? runtimeError.message : null,
          error: !!(response && response.error),
          rateLimited: !!(response && response.rateLimited),
          status: response && response.status ? response.status : null,
          hasData: !!(response && response.data)
        });
        return;
      }
      var map = response.data.map || {};
      var profiles = response.data.domains || {};
      debugBing('tech_profiles_response', {
        runtimeError: runtimeError ? runtimeError.message : null,
        error: false,
        mappedDomainCount: Object.keys(map).length,
        profileCount: Object.keys(profiles).length
      });
      var profilesByDomain = {};
      serpItems.forEach(function(item){
        var profileDomain = map[item.domain] || item.domain;
        var profile = profiles[profileDomain];
        if (profile && profile.tracked) { profile._techProfileDomain = profileDomain; profilesByDomain[profileDomain] = profile; }
        var renderResult = renderWebsiteProfile(item, profile);
        debugBing('tech_profile_' + renderResult, {
          domain: item.domain,
          profileDomain: profileDomain,
          tracked: !!(profile && profile.tracked)
        });
      });
      var list = Object.keys(profilesByDomain).map(function(domain){ return profilesByDomain[domain]; });
      websiteProfilesForDifficulty = list;
      debugBing('tech_stack_summary_start', {profiles: list.length});
      renderWhenSettled('tech_stack', function(){
        try {
          renderWebsiteProfileDifficultySummary(list);   // the SERP Tech Stack widget
          debugBing('tech_stack_summary_done', {widget: !!document.getElementById('xt-serp-tech-stack-root')});
        } catch (e) {
          debugBing('tech_stack_summary_error', {message: String(e && e.message), stack: String(e && e.stack).slice(0, 300)});
        }
      }, '#xt-serp-tech-stack-root .xt-serp-tech-stack', 200);
    });
  };


  var orderBingMetricRows = function($parent){
    var order = {
      'xt-bing-domain-link-metrics-root': 1,
      'xt-bing-url-metrics': 2,
      'xt-bing-tech-profile-root': 3,
      'xt-bing-top-keywords-root': 4
    };
    $parent.children('.xt-bing-domain-link-metrics-root, .xt-bing-url-metrics, .xt-bing-tech-profile-root, .xt-bing-top-keywords-root').sort(function(a, b){
      var aOrder = order[Object.keys(order).find(function(className){ return $(a).hasClass(className); })] || 99;
      var bOrder = order[Object.keys(order).find(function(className){ return $(b).hasClass(className); })] || 99;
      return aOrder - bOrder;
    }).appendTo($parent);
  };


  var getGoogleMetrics = function(list){
    var domains = list.map(function(item){
      return item.domain;
    });
    var settings = Starter.getSettings();
    chrome.runtime.sendMessage({
      cmd: 'api.getDomainLinkMetrics',
      data: {
        domains: domains,
        country: settings.country
      }
    }, function(json){
      processGetDomainLinkMetricsResponse(json, list);
      // resolve(json);
    });
  };


  var processGetMetricsResponse = function(responses, params){
    var urls = params.urls;
    var country = params.country;
    var urlsJSON = responses[0];
    var domainsJSON = responses[1];
    if (urlsJSON.error) return;
    var payload = urlsJSON.data;
    if (!Array.isArray(urlsJSON.data)) return;
    var domainsPayload = (domainsJSON && !domainsJSON.error && Array.isArray(domainsJSON.data)) ? domainsJSON.data : [];   // a failed domain call leaves the URL figures standing (review M21)
    var domainDataByDomain = {};
    domainsPayload.map(item => {
      domainDataByDomain[item.domain] = item.data;
    });
    var countryStr = `(${ country ? country : 'us'})`;
    for (let url in urls) {
      let item = (payload.filter(function(x){
        return x.url === url;
      }))[0];
      let domain = Common.getHost(url);
      let domainData = domainDataByDomain[domain];
      if (!domainData && !item) continue;
      var toolUrls = Common.getSerpMetricsToolUrls(url);
      let keywordsURL = toolUrls.keywordsURL;
      let keywordsDomainURL = toolUrls.keywordsDomainURL;
      let toppagesURL = toolUrls.toppagesURL;
      let etv_format = '-';
      let total_keywords_format = '-';
      let trafURLData = '-';
      let kwURLData = '-';
      // no_data: the data host has no figure for this page (a YouTube video or any page whose identity is in its query
      // string: the store folded them into one row; owner 2026-11-09): the page shows "-", the website figure stays
      let known = !!(item && item.data && !item.data.error && !item.data.no_data);
      if (known) {
        let data = item.data;
        trafURLData = data.etv.toLocaleString();
        kwURLData = data.total_keywords.toLocaleString();
        etv_format = data.etv_format;
        total_keywords_format = data.total_keywords_format;
      }
      let popoverParams = {
        country: (country || 'us').toUpperCase(),   // an account without a country set threw here (headless check 2026-11-08)
        countryStr: countryStr,
        url: url,
        domain: domain,
        keywordsURL: keywordsURL,
        keywordsDomainURL: keywordsDomainURL,
        toppagesURL: toppagesURL,
        trafURLData: trafURLData,
        kwURLData: kwURLData
      };
      if (!dataSEOReport.metrics) dataSEOReport.metrics = {};
      if (!dataSEOReport.metrics[url]) dataSEOReport.metrics[url] = {};
      dataSEOReport.metrics[url].country = countryStr;
      dataSEOReport.metrics[url].page = etv_format;
      dataSEOReport.metrics[url].domain = domainData ? domainData.etv_format : '-';
      let trafVals = known ? aHrefHTML(keywordsURL, etv_format + '/mo') : '-';
      if (domainData) {
        trafVals += ', <span class="xt-ke-cl-dk">website</span> ' + aHrefHTML(keywordsDomainURL, domainData.etv_format + '/mo');
        popoverParams.trafDomData = domainData.etv.toLocaleString();
      }
      let kwVals = known ? aHrefHTML(keywordsURL, total_keywords_format) : '-';
      if (domainData) {
        kwVals += ', <span class="xt-ke-cl-dk">website</span> ' + aHrefHTML(keywordsDomainURL, domainData.total_keywords_format);
        popoverParams.kwDomData = domainData.total_keywords_format;
      }
      let str = `
        <span class="xt-ke-cl-dk">Search traffic ${countryStr}</span> <span class="xt-ke-value xt-ke-traf-vals">${trafVals}</span>
        <span class="xt-ke-cl-dk">Keywords ${countryStr}</span> <span class="xt-ke-value xt-ke-kw-vals">${kwVals}</span>`;
      let node = urls[url];
      if (!node) continue;
      let $node = $(node);
      var popoverHTML = metricsPopoverHTML(popoverParams);
      var $root;
      var $parent = $node.closest(ENGINE.resultSelector);
      var style = {};
      if ($parent.find('.xt-bing-url-metrics')[0]) continue;   // already there (a second answer for the same results)
      $root = $(`<span class="xt-bing-url-metrics">${str}</span>`);
      $root.appendTo($parent);
      orderBingMetricRows($parent);
      $root[0].dataset.popover = popoverHTML;
      $root[0].dataset.xtPk = Common.popoverKey();
      $parent.find('.xt-bing-url-metrics a').click(function(e){
        e.preventDefault();
        chrome.runtime.sendMessage({
          cmd: 'new_tab',
          data: this.href
        });
      });
    }
  };


  var processGetDomainLinkMetricsResponse = function(response, serpItems){
    if (response.error) {
      return;
    }
    var dataByDomain = {};
    response.data.map(function(item){
      var domain = item.domain;
      dataByDomain[domain] = item.data;
    });
    serpItems.map(function(item){
      var node = item.node;
      var $node = $(node);
      var data = dataByDomain[item.domain];
      if (!data) return;
      var $parent = $(node).closest(ENGINE.resultSelector);
      var popoverParams = data;
      popoverParams.domain = item.domain;
      popoverParams.url = item.url;
      var $root;
      if (!data.moz_da_history_values) return;
      if (!dataSEOReport.metrics) dataSEOReport.metrics = {};
      if (!dataSEOReport.total) dataSEOReport.total = {min_moz_root_domains_to_subdomain: Infinity, max_moz_root_domains_to_subdomain: 0, min_moz_external_pages_to_subdomain: Infinity, max_moz_external_pages_to_subdomain: 0};
      if (!dataSEOReport.metrics[item.url]) dataSEOReport.metrics[item.url] = {};
      var t = dataSEOReport.total;
      t.min_moz_root_domains_to_subdomain = Math.min(t.min_moz_root_domains_to_subdomain, data.moz_root_domains_to_subdomain);
      t.max_moz_root_domains_to_subdomain = Math.max(t.max_moz_root_domains_to_subdomain, data.moz_root_domains_to_subdomain);
      t.min_moz_external_pages_to_subdomain = Math.min(t.min_moz_external_pages_to_subdomain, data.moz_external_pages_to_subdomain);
      t.max_moz_external_pages_to_subdomain = Math.max(t.max_moz_external_pages_to_subdomain, data.moz_external_pages_to_subdomain);
      t.moz_root_domains_to_subdomain = (t.moz_root_domains_to_subdomain || 0) + data.moz_root_domains_to_subdomain;
      t.moz_external_pages_to_subdomain = (t.moz_external_pages_to_subdomain || 0) + data.moz_external_pages_to_subdomain;
      t.count = (t.count || 0) + 1;
      Object.assign(dataSEOReport.metrics[item.url], {moz_domain_authority: data.moz_domain_authority, moz_root_domains_to_subdomain: data.moz_root_domains_to_subdomain, moz_external_pages_to_subdomain: data.moz_external_pages_to_subdomain});
      popoverParams.trendPercent = Common.getTrendPercent(data.moz_da_history_values, {moz: true});
      // popoverParams.trendImg = Common.getTrendImgHTML(data.moz_da_history_values, false, {color: '#aaa', sizeFactor: 3, moz: true});
      var popoverHTML = domainLinkPopoverHTML(popoverParams);
      // 12.0.0 (mockup site-bing.html): labels muted, figures bold (style.css "THE OTHER SITES", Bing); the same four figures
      var str = `<span><span class="xt-ke-cl-dk">Moz DA</span> <b>${data.moz_domain_authority}</b><small>/100</small> (${popoverParams.trendPercent}%)</span><span><span class="xt-ke-cl-dk">Ref domains</span> <b>${Common.formatNumber(data.moz_root_domains_to_subdomain)}</b></span><span><span class="xt-ke-cl-dk">Ref links</span> <b>${Common.formatNumber(data.moz_external_pages_to_subdomain)}</b></span><span><span class="xt-ke-cl-dk">Spam</span> <b>${data.moz_spam_score >= 0 ? data.moz_spam_score + '%' : '-'}</b></span>`;
      if ($parent[0]) {
        if ($parent.find('.xt-bing-domain-link-metrics-root')[0]) return;
        $root = $('<span>', {class: 'xt-bing-domain-link-metrics-root'});
        if (!$parent.find('.xt-bing-url-metrics')[0]) $root.appendTo($parent);
        else $root.insertBefore($parent.find('.xt-bing-url-metrics'));
        var $metricsRoot = $(`<span class="xt-bing-domain-link-metrics">${str}</span>`).appendTo($root);
        $metricsRoot[0].dataset.popover = popoverHTML;
        $metricsRoot[0].dataset.xtPk = Common.popoverKey();
        $metricsRoot[0].dataset.trend = data.moz_da_history_values;
        $metricsRoot[0].dataset.domain = item.domain;
        if (showLinkData) {
          var $a = $(`<a class="xt-bing-backlinks" data-domain="${item.domain}" data-page="${item.url}" data-da="${data.moz_domain_authority}">Show backlinks</a>`).appendTo($root);
        }
        orderBingMetricRows($parent);
      }
    });
  };


  var popoverTrendChart = null;   // the popover's chart: the previous one is released before the next is drawn

  var renderPopoverTrendChart = function($popover, trendStr, params, data){
    if (!params) params = {};
    if (!data) data = {};
    var arr = Common.parseTrendStr(trendStr, {moz: true});
    var labels = [];
    var values = [];
    arr.map(function(item){
      labels.push(item.date);
      values.push(item.val);
    });
    var $canvas = $($popover.find('canvas'));
    var ctx = $canvas[0].getContext('2d');
    var grayColor = params.darkMode ? '#aaa' : '#70757a';
    var gridColor = params.darkMode ? '#3e3e3e' : '#d9e2ef';
    var chartColor = '#c0504f';
    if (popoverTrendChart) { try { popoverTrendChart.destroy(); } catch (e) {} }   // one per hover used to stay registered
    var chart = popoverTrendChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          label: '',
          backgroundColor: chartColor,
          borderColor: chartColor,
          fill: true,
          // partialColor: '#00f000',
          data: values,
          colors: ['', 'red', 'green', 'blue']
        }],
        type: "line",
        pointRadius: 0,
        lineTension: 0,
        borderWidth: 1
      },
      options: {
        elements: {
          point:{
            radius: 0
          }
        },
        animation: {
          duration: 0
        },
        scales: {
          x: {
            grid: {
              display: false
            }
          },
          y: {
            beginAtZero: true,
            max: 100,
            ticks: {
              stepSize: 20,
              padding: 10,
              fontColor: grayColor,
            },
            border: {
              display: false,
            },
            grid: {
              color: gridColor,
            },
            title: {
              display: true,
              fontColor: grayColor,
              text: 'Domain Authority'
            }
          }
        },
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            intersect: false,
            mode: "index",
            // callbacks: {
            //   label: function(e, t) {
            //     let res = parseFloat(e.value).toLocaleString();
            //     return `${res}`;
            //   },
            //   title: function(e, t){
            //     let index = e[0].index;
            //     let res = data.formattedTime[index];
            //     return res;
            //   }
            // }
          }
        }
      }
    });
    chart.update();
  };


  // 12.0.0 (owner's test 2026-11-08): the popover as redesigned on Google (mockup popovers.html), ported as it stands
  var domainLinkPopoverHTML = function(params) {
    var formatLinkCount = function(value){ return typeof value === 'number' ? value.toLocaleString() : '-'; };
    var formatLinkValue = function(value, suffix){ return typeof value === 'number' || typeof value === 'string' ? value + suffix : '-'; };
    let propensity = typeof params.moz_link_propensity === 'number' ? params.moz_link_propensity / 100 : null;
    if (propensity) propensity = propensity.toFixed(2) + '%';
    else propensity = '-';
    const data = [
      { title: "Domain Authority", value: formatLinkValue(params.moz_domain_authority, '/100') },
      { title: "DA trend, 12 months", value: formatLinkValue(params.trendPercent, '%') },
      { title: "Spam score", value: typeof params.moz_spam_score === 'number' && params.moz_spam_score >= 0 ? params.moz_spam_score + '%' : '-' },
      { title: "Link propensity", value: propensity },
      { title: "Referring domains", value: formatLinkCount(params.moz_root_domains_to_subdomain) },
      { title: "Total backlinks", value: formatLinkCount(params.moz_external_pages_to_subdomain) }
    ];

    const dataLength = data.length;

    let tableHTML = '<table class="xt-hidden">' + data.map((row) => {
      return `<tr><td>${row.title}</td><td>${row.value}</td></tr>`;
    }).join('') + '</table>';

    // 12.0.0 (mockup /mockups/extension-ui/popovers.html, approved 2026-11-07): the popover in the Website Profile language,
    // the six figures in tiles, the DA chart thin over a soft fill, Copy/Export as chips, "Data by Moz" in the head
    const tiles = data.map((row) => `<div class="xt-kep-tile"><span class="xt-kep-tile-k">${row.title}</span><span class="xt-kep-tile-v">${row.value}</span></div>`).join('');
    let html = `
      <div class="xt-kep xt-kep-links">
        <div class="xt-kep-head">
          <div class="xt-kep-title"><span class="xt-kep-eyebrow">Link metrics</span><strong><a href="${params.url}" target="_blank">${params.domain}</a></strong></div>
          <span class="xt-kep-src">Data by Moz</span>
        </div>
        <div class="xt-kep-tiles xt-kep-tiles-3">${tiles}</div>
        <h4>Domain Authority <small>by month</small></h4>
        <div class="xt-kep-chart"><canvas class="xt-popover-trend-chart"></canvas></div>
        <div class="xt-kep-actions">
          <button class="xt-copy-csv xt-kep-act">${Common.getIcon('copy')} Copy</button>
          <button class="xt-export-csv xt-kep-act">${Common.getIcon('export')} Export</button>
          <span class="xt-kep-note">Domain metrics, refreshed monthly</span>
        </div>
      </div>
      ${tableHTML}
    `;

    return html;
  };


  // 12.0.0 (owner's test 2026-11-08): the popover as redesigned on Google (mockup popovers.html), ported as it stands
  var metricsPopoverHTML = function(params){
    // 12.0.0 (mockup popovers.html, approved 2026-11-07): eyebrow with the country, the page URL as the title, the domain
    // and "View top pages" below, the four figures in tiles, each the link it was
    var tile = function(label, href, value){ return `<div class="xt-kep-tile"><span class="xt-kep-tile-k">${label}</span><span class="xt-kep-tile-v"><a href="${href}" target="_blank">${value}</a></span></div>`; };
    var country = String(params.countryStr || '').replace(/[()]/g, '').trim().toUpperCase();
    var perMonth = function(v){ return v === '-' || v === undefined || v === null || v === '' ? '-' : v + '/mo'; };   // no '/mo' behind a missing figure
    var html = `
      <div class="xt-kep xt-kep-traffic">
        <div class="xt-kep-head">
          <div class="xt-kep-title">
            <span class="xt-kep-eyebrow">Search traffic${country ? ', ' + country : ''}</span>
            <strong class="xt-kep-oneline"><a href="${params.url}" target="_blank" title="${params.url}">${params.url}</a></strong>
            <span class="xt-kep-subrow">${params.domain} <a class="xt-kep-chip" href="${params.toppagesURL}" target="_blank">View top pages</a></span>
          </div>
        </div>
        <div class="xt-kep-tiles xt-kep-tiles-2">
          ${tile('Organic traffic a month, this page', params.keywordsURL, perMonth(params.trafURLData))}
          ${tile('Organic traffic a month, ' + params.domain, params.keywordsDomainURL, perMonth(params.trafDomData))}
          ${tile('Keywords this page ranks for', params.keywordsURL, params.kwURLData)}
          ${tile('Keywords ' + params.domain + ' ranks for', params.keywordsDomainURL, params.kwDomData)}
        </div>
        <p class="xt-kep-note">A figure opens the keyword list behind it.</p>
      </div>
    `;
    return html;
  };


  var aHrefHTML = function(href, anchor){
    return `<a href="${href}" target="_blank">${anchor}</a>`;
  };


  // the widgets root is kept by reference: Bing replaces its sidebar container's content late (the owner's page 2026-11-08:
  // the SERP Tech Stack and SEO report cards were built, then gone, and a new root held only the later widgets), so a
  // detached root is put back with its children instead of being recreated empty
  var widgetsRoot = null;
  var getWidgetsParent = function(){
    if (widgetsRoot && widgetsRoot.isConnected) return widgetsRoot;
    if (!widgetsRoot) {
      widgetsRoot = $('<section>', {id: 'xt-ke-widgets-root'})[0];
      [1500, 4000, 8000, 15000, 30000].forEach(function(ms){ setTimeout(placeWidgetsColumn, ms); });   // the column's place, checked while the page settles (lost in r101, back 2026-11-08)
      window.addEventListener('resize', function(){ placeWidgetsColumn(); });
      var content = ENGINE.columns().content;
      if (content && window.MutationObserver) {
        var t = null;
        new MutationObserver(function(){ if (t) clearTimeout(t); t = setTimeout(placeWidgetsColumn, 300); }).observe(content, {childList: true});
      }
      // the SERP Tech Stack and SEO report cards leave the column a few ms after they are added, by a removal none of the
      // extension's calls make (owner's test 2026-11-08, hours of hooks: not jQuery, not Bing's own scripts in a probe): a card
      // that leaves without the user's close click is put back. Logged, so a repeat shows in the console.
      if (window.MutationObserver) new MutationObserver(function(ms){
        ms.forEach(function(m){
          Array.from(m.removedNodes).forEach(function(n){
            if (!n || !n.id || n._keClosed || n.isConnected || n.parentNode) return;   // moved elsewhere, in a fragment, or closed: not ours to restore
            if (n.id !== 'xt-serp-tech-stack-root' && n.id !== 'xt-seoreport-root') return;
            n._keRestored = (n._keRestored || 0) + 1;
            if (n._keRestored > 3) return;
            widgetsRoot.appendChild(n);
            debugBing('card_restored', {id: n.id, times: n._keRestored});
            checkWidgetsOrder();
          });
        });
      }).observe(widgetsRoot, {childList: true});
    }
    if (!widgetsRoot.isConnected) {
      widgetsFloated = false;
      $(widgetsRoot).appendTo(ENGINE.sidebarContainer());
      placeWidgetsColumn();
    }
    return widgetsRoot;
  }


  // 12.0.0 (owner's test 2026-11-08): on his Bing the sidebar container #b_context is laid out UNDER the results (its top at
  // 2,013 px, in the results' column) although the right half of the page is empty, and our widgets went with it. When the
  // container sits below the results and there is room at their right, the widgets root becomes its own column: absolute in
  // #b_content at the results' right edge, 432 px wide like Google's column when the room allows (296 at least). Checked a few times after load (Bing finishes
  // its layout late) and on resize.
  var widgetsFloated = false;
  var placeWidgetsColumn = function(){
    var root = widgetsRoot;
    var cols = ENGINE.columns();
    var results = cols.results, content = cols.content, context = cols.context;
    if (!root || !results || !content) return;
    if (!root.isConnected) { widgetsFloated = false; $(root).appendTo(ENGINE.sidebarContainer()); }
    var rr = results.getBoundingClientRect();
    var cr = content.getBoundingClientRect();
    if (!rr.height || !cr.width) return;
    // Bing's own sidebar content, if any, keeps the column in Bing's container (the float would cover it)
    var bingContent = context ? Array.from(context.children).filter(function(c){ return c !== root && (c.offsetHeight || 0) > 0; }).length : 0;
    var below = context ? context.getBoundingClientRect().top > rr.top + 40 : true;
    var room = cr.right - rr.right;
    if (!widgetsFloated && ((!below && bingContent) || room < 330)) return;
    if (!widgetsFloated) {
      content.appendChild(root);
      root.classList.add('xt-ke-widgets-float');
      widgetsFloated = true;
    }
    root.style.left = Math.round(rr.right - cr.left + 20) + 'px';
    root.style.top = Math.round(rr.top - cr.top) + 'px';
    // the widgets were drawn for Google's 432 px column: take that width when the room allows, never under 296 (Bing's own)
    root.style.width = Math.max(296, Math.min(432, Math.round(room - 24))) + 'px';
  };


  const initTrendsChart = (params) => {
    // example of ".rfli" - serp with results on the map, e.g. pizza
    params.parentSelector = getWidgetsParent();
    params.parentClassName = 'xt-g-bing-trends-root';
    params.addFn = function($node){
      let $difficultyRoot = $('#xt-difficulty-root');
      let $ltkbtn = $('#xt-ltkbtn-root');
      if ($difficultyRoot[0]) $node.insertAfter($difficultyRoot);
      else if ($ltkbtn[0]) $node.insertAfter($ltkbtn);
      else $node.prependTo(getWidgetsParent());
    };
    params.rootTagName = '<section>';
    params.populateBeforeAttach = true;
    params.rootId = 'xt-trend-chart-root';
    params.title = 'Trend Data For';
    params.buttonCopy = 'Copy';
    params.buttonExport = 'Export';
    params.query = getQuery();
    params.source = 'trend';
    params.darkMode = darkMode;
    TrendsChart.init(params);
  };


  const addDifficultyWidget = () => {
    let page = getURLParameter('start');
    if (page && page !== '0') return;
    let rootId = 'xt-difficulty-root';
    let $node = $('<section>', { id: rootId });
    let $ltkbtn = $('#xt-ltkbtn-root');
    if ($ltkbtn[0]) {
      $node.insertAfter($ltkbtn);
    }
    else $node.prependTo(getWidgetsParent());
    getDifficulty();
  };


  const getDifficulty = async () => {
    let page = getURLParameter('start');
    if (page && page !== '0') return;
    let query = getQuery().trim();
    let domains = [];
    let serpData = [];
    let count = 0;
    let total = 0;
    let branded = false;
    let social = 'twitter.com facebook.com linkedin.com instagram.com tiktok.com'.split(' ');
    let socialCount = {sum: 0};
    ENGINE.resultItems().map(function(i, node){
      if (count > 10) return;
      let $node = $(node);
      count++;
      let data = ENGINE.itemData($node);
      if (!data || !data.url) return;
      // the destination, not the engine's redirect (Bing /ck/a links all read www.bing.com): the domain list, the
      // social count, the URL scoring and the branded check use it (reviewer round 1, R29)
      if (ENGINE.resolveUrl) {
        let resolved = ENGINE.resolveUrl(data.url, $node);
        if (resolved) data.url = resolved;
      }
      data.domain = Common.getHost(data.url);
      social.map(function(domain){
        if (data.domain.indexOf(domain) !== -1 && !socialCount[domain]) {
          socialCount.sum++;
          socialCount[domain] = true;
        }
      });
      domains.push(data.domain);
      if (count === 3 && domains[0] === domains[1] && domains[1] === domains[2]) branded = true;
      if (ENGINE.hasDeeplinks && ENGINE.hasDeeplinks($node)) {
        branded = true;
      }
      let res = calcOnPagePoints(query, data, {exactMatchesTitle: 15, exactMatchesURL: 5, exactMatchesDescr: 5, broadMatchesTitle: 25, broadMatchesURL: 10, broadMatchesDescr: 10, hasBolded: 30});
      total += res.sum;
      data.onpage = res;
      serpData.push(data);
    });
    dataSEOReport.serp = serpData;
    if (socialCount.sum > 1) branded = true;
    if (!serpData.length) return;   // no results on the page: no card (it read "NaN/100")
    let onpageAvg = Math.round(total / serpData.length);
    let offpage = await getOffpageDifficulty(domains);
    if (offpage.avg === null) return;   // no link figures (an error, a cap): no difficulty card rather than "NaN/100"
    let difficulty = OFFPAGE_PERCENT * offpage.avg + ONPAGE_PERCENT * onpageAvg;
    if (branded) difficulty *= 1.2;
    if (difficulty > 100) difficulty = 100;
    else difficulty = Math.round(difficulty);
    dataSEOReport.seo_metrics = `
      SEO Difficulty: ${difficulty}/100
      Off-Page Difficulty: ${offpage.avg}/100
      On-Page Difficulty: ${onpageAvg}/100
      Brand Query: ${branded}
    `;
    let title = 'Find ' + (ENGINE.autocompleteName || ENGINE.name) + ' keywords for';
    let queryQuotes = '"' + Common.escapeHtml(query) + '"';   // the URL's q, as text (2026-11-10 review, H6)
    if (query.length > 38) queryQuotes = 'this search query';
    let country = (Starter.getSettings().country || '').toUpperCase();
    let countryTitle = country ? `(${country})` : '';
    let btnURL = chrome.runtime.getURL(`html/page.html?page=autocomplete&query=${encodeURIComponent(query)}&service=${ENGINE.autocompleteService}`);
    renderDifficulty({
      title: title,
      countryTitle: countryTitle,
      btnURL: btnURL,
      query: query,
      queryQuotes: queryQuotes,
      onpage: {
        avg: onpageAvg,
        data: serpData
      },
      offpage: offpage,
      difficulty: difficulty,
      branded: branded
    });
  };


  const getOffpageDifficulty = domains => {
    return new Promise((resolve, reject) => {
      let settings = Starter.getSettings();
      chrome.runtime.sendMessage({
        cmd: 'api.getDomainLinkMetrics',
        data: {
          domains: domains,
          country: settings.country
        }
      }, function(response){
        let dataByDomain = {};
        let total = 0;
        let count = 0;
        // an error answer ({error: true, data: <message>}), no answer at all, or the host's own error object: the
        // promise still settles, with "no figure" (2026-11-10 review, M22: it never settled and the card never came)
        if (!response || response.error || !Array.isArray(response.data)) {
          resolve({avg: null, data: {}});
          return;
        }
        response.data.map(function(item){
          if (!item || !item.data) return;
          let domain = item.domain;
          dataByDomain[domain] = item.data;
          if (item.data.error) return;
          let moz_domain_authority = item.data.moz_domain_authority;
          let page_rank = item.data.page_rank * 10;
          if (typeof moz_domain_authority === 'undefined' || typeof page_rank === 'undefined') return;
          let sum = moz_domain_authority*0.75 + page_rank*0.25;
          total += sum;
          dataByDomain[domain].sum = sum;
          count++;
        });
        let avg = count ? Math.round(total / count) : null;
        resolve({
          avg: avg,
          data: dataByDomain
        });
      });
    });
  };


  const renderDifficulty = function(data){
    let html = '';
    let settings = Starter.getSettings();
    if (settings.showAutocompleteButton) {
      html = `
      <table><tr>
      <td><button class="xt-ke-btn">${data.title} <span style="margin-left: .25rem">${data.queryQuotes} ${data.countryTitle}</span></button>
      </td></tr></table>`;
    }
    html += `<div class="xt-ke-row xt-ke-mb-md">
        <div class="xt-ke-col">
            <div class="xt-ke-row xt-ke-align-items-center">
              <div class="xt-ke-col xt-ke-col-60">SEO Difficulty</div>
              <div class="xt-ke-col xt-ke-col-40">
                <span class="xt-ke-badge xt-ke-badge-light xt-ke-px-10px">${data.difficulty}/100</span>
              </div>
            </div>
        </div>

        <div class="xt-ke-col">
          <div class="xt-ke-row xt-ke-align-items-center">
            <div class="xt-ke-col xt-ke-col-60">Brand Query</div>
            <div class="xt-ke-col xt-ke-col-40 xt-difficulty-branded">
                <span class="xt-ke-badge xt-ke-badge-light">${data.branded ? 'Yes' : 'No'}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="xt-ke-row xt-ke-mb-md">
        <div class="xt-ke-col">
          <div class="xt-ke-row xt-ke-align-items-center">
            <div class="xt-ke-col xt-ke-col-60">Off-Page Difficulty</div>
            <div class="xt-ke-col xt-ke-col-40"><span class="xt-ke-badge xt-ke-badge-light">${data.offpage.avg}/100</span></div>
          </div>
        </div>

        <div class="xt-ke-col">
          <div class="xt-ke-row xt-ke-align-items-center">
            <div class="xt-ke-col xt-ke-col-60">On-Page Difficulty</div>
            <div class="xt-ke-col xt-ke-col-40"><span class="xt-ke-badge xt-ke-badge-light">${data.onpage.avg}/100</span></div>
          </div>
        </div>
      </div>

      <div class="xt-ke-difficulty-links">
        <a href="https://keywordseverywhere.com/seo-metrics.html" target="_blank">How these metrics are calculated</a>
        <a href="${chrome.runtime.getURL('html/diffstats.html?theme=' + Common.hostTheme())}" class="xt-difficulty-breakdown-btn" target="_blank">Detailed breakdown</a>
      </div>
    `;
    html += Common.renderIframeHTML({
      query: data.query,
      settingEnabled: true,
      darkMode: darkMode,
      iframeSrcParam: 'difficulty'
    });
    let params = {
      parentSelector: getWidgetsParent(),
      addMethod: 'prependTo',
      rootTagName: '<section>',
      populateBeforeAttach: true,
      rootId:'xt-difficulty-root',
      html: html,
      service: 'bing',
      onAdded: function($root){
        let $ltkbtn = $('#xt-ltkbtn-root');
        if ($ltkbtn[0]) {
          $root.insertAfter($ltkbtn);
        }
      },
      onReady: function($root){
        $root.find('.xt-difficulty-breakdown-btn').click(function(e){
          chrome.runtime.sendMessage({
            cmd: 'google.setDifficultyData',
            data: data
          });
        });
        if (data.branded) {
          $root.find('.xt-difficulty-branded').attr('title', 'Google considers "' + getQuery() + '" to be a branded query, the SEO Difficulty is increased by 20%.');
        }
      }
    };
    let $root = Common.renderGenericWidget(params);
    $root.find('button').click(() => {
      chrome.runtime.sendMessage({
        cmd: 'new_tab',
        data: data.btnURL
      });
    });
  };


  const renderPromoIframe = function(promoParam){
    let query = getQuery().trim();
    var html = Common.renderIframeHTML({
      query: query,
      settingEnabled: true,
      darkMode: darkMode,
      iframeSrcParam: ENGINE.promoSource,
      iframeValidSubParam: promoParam === 'valid_sub'
    });
    let params = {
      parentSelector: getWidgetsParent(),
      addMethod: 'prependTo',
      rootTagName: '<section>',
      populateBeforeAttach: true,
      rootId: 'xt-freeuser-root',
      html: html,
      service: 'bing',
      onAdded: function($root){
      },
      onReady: function($root){
      }
    };
    let $root = Common.renderGenericWidget(params);
  };


  var hasExactMatch = function(str, substr){
    // every occurrence is tried, not only the first: "art" in "cart art" is an exact match (reviewer round 1, R34;
    // the same function as in cs-youtube.js)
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
    let stopwords = 'a am an and any are as at be by can did do does for from had has have how i if in is it its may me might mine must my mine must my nor not of oh ok when who whom why will with yes yet you your'.split(' ');
    stopwords.map(function(word){
      let re = new RegExp(`\\b${word}\\b`);
      text = text.replace(re, '');
    });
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


  var calcOnPagePoints = (query, item, scale) => {
    let title = item.title;
    let description = item.description;
    let queryNoSpaces = query.replace(/\W/g, '');
    let url = item.url;
    url = url.replace(/https?:\/\//, '').replace(/[-_.]+/g, ' ');
    let exactMatchesTitle = 0, exactMatchesDescr = 0, broadMatchesTitle = 0, broadMatchesDescr = 0, exactMatchesURL = 0, broadMatchesURL = 0;
    if (!title) title = '';
    if (!description) description = '';
    let urlP = preprocessWords(url, {pluralize: true});
    query = preprocessWords(query, {});
    let queryP = preprocessWords(query, {pluralize: true});
    queryNoSpaces = preprocessWords(queryNoSpaces, {pluralize: true});
    let titleP = preprocessWords(title, {pluralize: true});
    let descriptionP = preprocessWords(description, {pluralize: true});
    if (hasExactMatch(titleP, queryP)) {
      exactMatchesTitle = scale.exactMatchesTitle;
    }
    if (hasExactMatch(urlP, queryP)) {
      exactMatchesURL = scale.exactMatchesURL;
    }
    if (hasExactMatch(urlP, queryNoSpaces)) {
      exactMatchesURL = scale.exactMatchesURL;
    }
    if (hasExactMatch(descriptionP, queryP)) {
      exactMatchesDescr = scale.exactMatchesDescr;
    }
    let keywords = query.split(/\s+/);
    let keywordsP = queryP.split(/\s+/);
    let arrTitle = titleP.split(/\s+/);
    let arrDescr = descriptionP.split(/\s+/);
    let arrURL = urlP.split(/\s+/);
    let titleMatchesCount = 0;
    let urlMatchesCount = 0;
    let descrMatchesCount = 0;
    let permArr = [];
    if (keywords.length <= 3) {
      permArr = permutator(keywords);
    }
    permArr.map(function(arr){
      let joined = arr.join('');
      if (url.indexOf(joined) !== -1) {
        broadMatchesURL = scale.broadMatchesURL;
      }
    });
    keywordsP.map((keyword, index) => {
      if (arrTitle.indexOf(keyword) !== -1) titleMatchesCount++;
      if (arrURL.indexOf(keyword) !== -1) urlMatchesCount++;
      else if (url.indexOf(keywords[index]) !== -1) urlMatchesCount++;
      if (arrDescr.indexOf(keyword) !== -1) descrMatchesCount++;
    });
    broadMatchesTitle = parseFloat(((titleMatchesCount / keywords.length) * scale.broadMatchesTitle).toFixed(2));
    if (!broadMatchesURL) {
      broadMatchesURL = parseFloat(((urlMatchesCount / keywords.length) * scale.broadMatchesURL).toFixed(2));
    }
    broadMatchesDescr = parseFloat(((descrMatchesCount / keywords.length) * scale.broadMatchesDescr).toFixed(2));

    var boldFactor = parseFloat((item.descriptionBold.length / keywords.length).toFixed(2));
    if (boldFactor > 1) boldFactor = 1;
    let boldPoints = parseFloat((boldFactor * scale.hasBolded).toFixed(2));

    if (item.descriptionOptimized) boldPoints = 30;
    let sum = exactMatchesTitle + exactMatchesDescr + exactMatchesURL + broadMatchesTitle + broadMatchesDescr + broadMatchesURL + boldPoints;

    return {
      sum: parseFloat(sum.toFixed(2)),
      exactMatchesTitle: exactMatchesTitle,
      exactMatchesDescr: exactMatchesDescr,
      exactMatchesURL: exactMatchesURL,
      broadMatchesTitle: broadMatchesTitle,
      broadMatchesDescr: broadMatchesDescr,
      broadMatchesURL: broadMatchesURL,
      boldPoints: boldPoints
    };
  };


  const permutator = (inputArr) => {
    let result = [];

    const permute = (arr, m = []) => {
      if (arr.length === 0) {
        result.push(m);
      } else {
        for (let i = 0; i < arr.length; i++) {
          let curr = arr.slice();
          let next = curr.splice(i, 1);
          permute(curr.slice(), m.concat(next));
       }
     }
   };
   permute(inputArr);
   return result;
  };


  var getURLParameter = function(sParam, useHash) {
    var qs = window.location.search.substring(1);
    if (useHash) qs = window.location.hash.substring(1);
    qs = qs.split('+').join(' ');
    var params = {},
        tokens,
        re = /[?&]?([^=]+)=([^&]*)/g;
    while (tokens = re.exec(qs)) {
      try {
        params[decodeURIComponent(tokens[1])] = decodeURIComponent(tokens[2]);
      } catch (e) {
        params[tokens[1]] = tokens[2];
      }
    }
    return params[sParam];
  };



  // ===================================================================================================================
  // 12.0.0 (owner's test 2026-11-08): the Google sidebar widgets Bing lacked, ported from cs-google.js as they stand there:
  // the Website Profile popover on the "Techs found" line, the SERP Tech Stack widget (+ its report page), the SERP Keywords
  // table (the keywords the results share), the Run SEO Report widget (the prompt templates of the account, sent to an AI chat).
  // Topical Keywords has no Bing source (it reads Google's refinement chips) and stays Google-only.
  // ===================================================================================================================
  var dataSEOReport = {};
  var topKeywordsByURL = {};
  var topKeywordsPending = 0;
  var websiteProfilesForDifficulty = [];
  var techStackReports = {};
  var showSEOReports = false;
  const MAX_FREQUENT_TOP_KEYWORDS = 100;

  // Bing's inline "AdPrevention" MutationObserver (search pages) removes every directly added <div>/<li> whose class is not
  // on its allow-list and that is wider than 20 px, and every added <iframe>/<img> with a foreign src; nodes inside an added
  // subtree are not inspected (owner's test 2026-11-08, the stack captured in a main-world probe). Widgets must therefore be
  // built before they are attached (populateBeforeAttach) and never add a classed <div> to the page on its own. The helper
  // renders a widget and renders it again, up to three times, should its content still be gone.
  var renderWhenSettled = function(name, render, intactSelector, delay){
    var tries = 0;
    var go = function(){
      render();
      setTimeout(function(){
        if (document.querySelector(intactSelector)) return;
        if (++tries >= 3) return;
        debugBing(name + '_rerender', {tries: tries});
        go();
      }, 1200);
    };
    setTimeout(go, delay || 1500);
  };

  var checkWidgetsOrder = function(){
    const order = ['#xt-freeuser-root', '#xt-difficulty-root', '#xt-serp-tech-stack-root', '#xt-seoreport-root', '#xt-trend-chart-root',
      '#xt-bing-trenkw', '#xt-bing-topkw', '#xt-related-search', '#xt-bing-ltkwid', '#xt-bing-people-search'];
    const $parent = $(getWidgetsParent());
    order.map(selector => { let $widget = $(selector); if ($widget[0] && $widget[0].parentElement === $parent[0]) $parent.append($widget); });   // direct children only: never pull a nested root out of a card
  };

  var getProfileDevice = function(audience){
    audience = audience || {};
    if (typeof audience.desktop !== 'number' && typeof audience.mobile !== 'number' && typeof audience.tablet !== 'number') return '';
    var device = 'desktop';
    if ((audience.mobile || 0) > (audience.desktop || 0)) device = 'mobile';
    if ((audience.tablet || 0) > Math.max(audience.desktop || 0, audience.mobile || 0)) device = 'tablet';
    return device;
  };

  var profileDeviceIconHTML = function(device){
    var paths = {
      desktop: '<rect x="3" y="4" width="18" height="12" rx="1"/><path d="M8 20h8M12 16v4"/>',
      mobile: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
      tablet: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M11 18h2"/>'
    };
    if (!paths[device]) return '';
    return '<svg class="xt-tech-profile-device" viewBox="0 0 24 24" aria-label="' + device + '">' + paths[device] + '</svg>';
  };

  var getBlockedCrawlerCount = function(profile){
    var explicit = profile.ai && profile.ai.explicit ? profile.ai.explicit : {};
    return Object.keys(explicit).filter(function(name){ return explicit[name] === 'blocked'; }).length;
  };

  var getAiFileCount = function(profile){
    var standards = profile.ai && profile.ai.standards ? profile.ai.standards : {};
    return Object.keys(standards).filter(function(name){ return standards[name] === true; }).length;
  };

  var techProfilePopoverHTML = function(domain, profile){
    var esc = Common.escapeHtml;
    var techs = profile.tech && Array.isArray(profile.tech.items) ? profile.tech.items : [];
    var techCount = Math.max(techs.length, (profile.tech && profile.tech.count) || 0);
    var audience = profile.audience || {};
    var countries = Array.isArray(audience.countries) ? audience.countries : [];
    var cwv = profile.cwv || {};
    var ai = profile.ai || {};
    var page = profile.page || {};
    var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var month = function(value){   // "2026-09" -> "Sep 2026", "2026-10-26" -> "26 Oct 2026"
      var m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(value || '');
      if (!m) return '';
      return (m[3] ? parseInt(m[3], 10) + ' ' : '') + MONTHS[parseInt(m[2], 10) - 1] + ' ' + m[1];
    };
    var when = function(value){ var t = month(value); return t ? '<small>' + t + '</small>' : ''; };
    var num = function(value){ return typeof value === 'number' ? value.toLocaleString() : '-'; };
    var chip = function(text, extra){ return '<span class="xt-kep-chip">' + text + (extra ? '<em>' + extra + '</em>' : '') + '</span>'; };
    var metric = function(label, value, threshold, unit, digits){   // the value's colour says good or poor; no accent bar (owner 2026-11-01)
      var ok = typeof value === 'number' ? value <= threshold : null;
      var text = typeof value === 'number' ? (digits ? value.toFixed(digits) : value.toLocaleString()) + unit : '-';
      return '<div class="xt-kep-metric ' + (ok === null ? 'is-na' : ok ? 'is-good' : 'is-bad') + '"><span class="xt-kep-metric-k">' + label + '</span><span class="xt-kep-metric-v">' + text + '</span></div>';
    };

    var devices = ['desktop', 'mobile', 'tablet'].filter(function(d){ return typeof audience[d] === 'number' && audience[d] >= 1; })
      .map(function(d){ return chip(profileDeviceIconHTML(d) + d.charAt(0).toUpperCase() + d.slice(1) + ' ' + Math.round(audience[d]) + '%'); }).join('');
    var countryHTML = countries.slice(0, 6).map(function(c){ return chip(esc((c.cc || '').toUpperCase())); }).join('');
    var audienceHTML = (devices || countryHTML) ? '<div class="xt-kep-chips">' + devices + countryHTML + '</div>' : '<p class="xt-kep-na">No audience data</p>';

    var blocked = getBlockedCrawlerCount(profile);
    var standards = ai.standards || {};
    var fileNames = {llmsTxt: 'llms.txt', llmsFullTxt: 'llms-full.txt', aiTxt: 'ai.txt', contentSignal: 'Content-Signal'};
    var files = Object.keys(fileNames).filter(function(k){ return standards[k] === true; }).map(function(k){ return fileNames[k]; });
    var aiLines = [];
    if (blocked > 0) aiLines.push('<b>' + blocked + '</b> AI crawler' + (blocked === 1 ? '' : 's') + ' blocked in robots.txt');
    else if (ai.inherited === 'restricted' && ai.inheritedCount) aiLines.push('<b>' + ai.inheritedCount + '</b> AI crawlers restricted by the general robots.txt rules');
    else if (ai.robots) aiLines.push('robots.txt ' + esc(String(ai.robots)) + ', no AI crawler blocked');
    aiLines.push(files.length ? 'AI files: <b>' + files.join('</b>, <b>') + '</b>' : 'No AI files (llms.txt, ai.txt)');
    var aiHTML = '<p>' + aiLines.join('</p><p>') + '</p>';

    var pageBits = [];
    if (page.lang) pageBits.push('Language <b>' + esc(String(page.lang).toUpperCase()) + '</b>');
    if (page.cdn) pageBits.push('CDN <b>' + esc(page.cdn) + '</b>');
    if (typeof page.weightKb === 'number') pageBits.push('<b>' + (page.weightKb >= 1024 ? (page.weightKb / 1024).toFixed(1) + ' MB' : page.weightKb + ' KB') + '</b>' + (typeof page.requests === 'number' ? ', <b>' + num(page.requests) + '</b> requests' : ''));
    var sdNames = {jsonld: 'JSON-LD', microdata: 'Microdata', opengraph: 'Open Graph', twitter: 'Twitter cards'};
    var sd = Object.keys(sdNames).filter(function(k){ return page.sd && page.sd[k] === true; }).map(function(k){ return sdNames[k]; });
    if (page.sd) pageBits.push(sd.length ? 'Structured data: <b>' + sd.join('</b>, <b>') + '</b>' : 'No structured data');
    var pageHTML = pageBits.length ? '<p>' + pageBits.join('</p><p>') + '</p>' : '<p class="xt-kep-na">No page data</p>';

    var groups = {}, order = [];
    techs.forEach(function(t){ var c = t.c || 'Other'; if (!groups[c]) { groups[c] = []; order.push(c); } groups[c].push(t); });
    var MAX = 24, shown = 0;
    var techHTML = order.map(function(c){
      if (shown >= MAX) return '';
      var items = groups[c].slice(0, MAX - shown); shown += items.length;
      return '<div class="xt-kep-techgroup"><span class="xt-kep-techcat">' + esc(c) + '</span><span class="xt-kep-chips">' + items.map(function(t){
        return chip(esc(t.n || t.s || ''), t.v ? esc(String(t.v).split('.').slice(0, 2).join('.')) : '');
      }).join('') + '</span></div>';
    }).join('');
    var more = techCount - shown;
    if (!techHTML) techHTML = '<p class="xt-kep-na">No technologies listed</p>';
    else if (more > 0) techHTML += '<p class="xt-kep-more">+ ' + num(more) + ' more in the full profile</p>';

    var detailsURL = profile.url ? esc(profile.url) : '';
    return '<div class="xt-kep">' +
      '<div class="xt-kep-head"><div class="xt-kep-title"><span class="xt-kep-eyebrow">Website profile</span><strong>' + esc(domain) + '</strong></div></div>' +
      '<div class="xt-kep-grid">' +
        '<section><h4>Core Web Vitals ' + when(cwv.month) + '</h4><div class="xt-kep-metrics">' + metric('LCP', cwv.lcpMs, 2500, ' ms') + metric('INP', cwv.inpMs, 200, ' ms') + metric('CLS', cwv.cls, 0.1, '', 2) + metric('TTFB', cwv.ttfbMs, 800, ' ms') + '</div></section>' +
        '<section><h4>Audience ' + when(audience.month) + '</h4>' + audienceHTML + '</section>' +
        '<section><h4>AI access ' + when(ai.checked) + '</h4><div class="xt-kep-text">' + aiHTML + '</div></section>' +
        '<section><h4>Page ' + when(page.month) + '</h4><div class="xt-kep-text">' + pageHTML + '</div></section>' +
      '</div>' +
      '<section class="xt-kep-techs"><h4>Technologies <small>' + num(techCount) + '</small></h4>' + techHTML + '</section>' +
      (detailsURL ? '<div class="xt-kep-foot"><a class="xt-kep-btn" href="' + detailsURL + '" target="_blank">View the full profile of ' + esc(domain) + '</a></div>' : '') +
    '</div>';
  };

  var techStackDomainChips = function(profiles){
    return '<div class="xt-kep-chips">' + profiles.map(function(profile){
      var domain = Common.escapeHtml(profile._techProfileDomain || '');
      return profile.url ? '<a class="xt-kep-chip" href="' + Common.escapeHtml(profile.url) + '" target="_blank">' + domain + '</a>' : '<span class="xt-kep-chip">' + domain + '</span>';
    }).join('') + '</div>';
  };

  var techStackPopoverHTML = function(title, profiles, total){
    return '<div class="xt-kep xt-kep-stack">' +
      '<div class="xt-kep-head"><div class="xt-kep-title"><span class="xt-kep-eyebrow">This results page</span><strong>' + Common.escapeHtml(title) + '</strong></div><span class="xt-kep-count">' + profiles.length + ' of ' + total + '</span></div>' +
      techStackDomainChips(profiles) +
    '</div>';
  };

  var renderWebsiteProfileDifficultySummary = function(profiles){
    if (!profiles.length) return;
    var groups = {blocked: [], aiFiles: [], countries: {}, devices: {}, technologies: {}, categories: {}};
    profiles.forEach(function(profile){
      if (getBlockedCrawlerCount(profile) > 0) groups.blocked.push(profile);
      if (getAiFileCount(profile) > 0) groups.aiFiles.push(profile);
      var country = profile.audience && profile.audience.countries && profile.audience.countries[0];
      if (country && country.cc) (groups.countries[country.cc.toUpperCase()] || (groups.countries[country.cc.toUpperCase()] = [])).push(profile);
      var device = getProfileDevice(profile.audience);
      if (device) (groups.devices[device] || (groups.devices[device] = [])).push(profile);
      var seenTechs = {};
      ((profile.tech && profile.tech.items) || []).forEach(function(item){
        var name = item.n || item.s;
        if (!name || seenTechs[name]) return;
        seenTechs[name] = true;
        (groups.technologies[name] || (groups.technologies[name] = [])).push(profile);
        if (item.c && !groups.categories[name]) groups.categories[name] = item.c;
      });
    });
    var topKey = function(group){ return Object.keys(group).sort(function(a, b){ return group[b].length - group[a].length; })[0]; };
    var percentage = function(items){ return Math.round(items.length / profiles.length * 100); };
    var statLine = function(items, text){
      if (!items.length) return '';
      var percent = percentage(items);
      return `<div class="xt-tech-stack-line"><a href="#" class="xt-tech-stack-popover-link" data-xt-pk="${Common.popoverKey()}" data-popover="${encodeURIComponent(techStackPopoverHTML('Websites that ' + text, items, profiles.length))}" data-popover-encoded="true">${percent}%</a> of websites ${text}</div>`;
    };
    var topCountry = topKey(groups.countries);
    var topDevice = topKey(groups.devices);
    var commonTechnologies = Object.keys(groups.technologies).filter(function(name){ return groups.technologies[name].length >= 3; }).sort(function(a, b){ return groups.technologies[b].length - groups.technologies[a].length; });
    var reportId = commonTechnologies.length > 5 ? createTechStackReport(commonTechnologies, groups.technologies) : '';
    var technologyRows = commonTechnologies.slice(0, 5).map(function(name){
      var sites = groups.technologies[name];
      var category = groups.categories[name] ? `<span class="xt-kep-cat">${Common.escapeHtml(groups.categories[name])}</span>` : '';
      return `<li><div class="xt-kep-row"><strong>${Common.escapeHtml(name)}</strong>${category}<span class="xt-kep-count">${sites.length} of ${profiles.length}</span></div><div class="xt-kep-bar"><i style="width:${percentage(sites)}%"></i></div>${techStackDomainChips(sites)}</li>`;
    }).join('');
    var technologyFooter = reportId ? `<div class="xt-kep-foot"><a href="#" class="xt-kep-btn xt-tech-stack-show-all" data-report-id="${reportId}">Show all ${commonTechnologies.length} technologies</a></div>` : '';
    var technologyPopover = `<div class="xt-kep xt-kep-stack"><div class="xt-kep-head"><div class="xt-kep-title"><span class="xt-kep-eyebrow">This results page</span><strong>Common technologies</strong><span class="xt-kep-sub">used by at least 3 of the ${profiles.length} websites with a profile</span></div></div><ul class="xt-kep-rows">${technologyRows}</ul>${technologyFooter}</div>`;
    var html = `<h3><img src="${chrome.runtime.getURL('/img/icon24.png')}" width="24" height="24"> SERP Tech Stack</h3><div class="xt-serp-tech-stack">
      ${statLine(groups.blocked, 'have blocked AI crawlers')}
      ${statLine(groups.aiFiles, 'have AI files')}
      ${topCountry ? statLine(groups.countries[topCountry], 'have most visitors from ' + topCountry) : ''}
      ${topDevice ? statLine(groups.devices[topDevice], 'have most visitors from ' + topDevice) : ''}
      ${commonTechnologies.length ? `<div class="xt-tech-stack-line"><a href="#" class="xt-tech-stack-popover-link" data-xt-pk="${Common.popoverKey()}" data-popover="${encodeURIComponent(technologyPopover)}" data-popover-encoded="true">View the top technologies powering this SERP</a></div>` : ''}
    </div>`;
    html += Common.renderIframeHTML({
      query: getQuery(),
      settingEnabled: true,
      darkMode: darkMode,
      iframeSrcParam: 'tech_profiler'
    });
    Common.renderGenericWidget({
      parentSelector: getWidgetsParent(),
      addMethod: 'prependTo',
      rootId: 'xt-serp-tech-stack-root',
      rootTagName: '<section>',
      populateBeforeAttach: true,   // Bing's AdPrevention observer removes any classed <div>/<li> wider than 20 px that is ADDED to the page directly (and foreign iframes/imgs); nodes inside an added subtree are not inspected, so the card is filled first and attached whole (2026-11-08)
      html: html,
      service: 'bing',
      onAdded: function($root){
        checkWidgetsOrder();   // Bing: no insertAfter(#xt-difficulty-root): that anchor is not a direct child of the column here and the card left it with it (2026-11-08)
      },
      onReady: function($root){
        $root.find('.xt-tech-stack-popover-link').click(function(e){ e.preventDefault(); });
        $root.find('.xt-close').on('click', function(){ $root[0]._keClosed = true; });
      }
    });
  };

  var createTechStackReport = function(technologies, technologyGroups){
    var reportId = Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
    techStackReports[reportId] = {
      createdAt: Date.now(),
      query: getQuery(),
      darkMode: darkMode,
      technologies: technologies.map(function(name){
        return {
          name: name,
          domains: technologyGroups[name].map(function(profile){
            return {domain: profile._techProfileDomain || '', url: profile.url || ''};
          })
        };
      })
    };
    return reportId;
  };

  var openTechStackReport = function(reportId){
    var report = techStackReports[reportId];
    if (!report) return;
    chrome.storage.local.get('techStackReports', function(data){
      var reports = data.techStackReports || {};
      var oldestAllowed = Date.now() - 60 * 60 * 1000;
      Object.keys(reports).forEach(function(key){
        if (!reports[key] || reports[key].createdAt < oldestAllowed) delete reports[key];
      });
      reports[reportId] = report;
      chrome.storage.local.set({techStackReports: reports}, function(){
        chrome.runtime.sendMessage({
          cmd: 'new_tab',
          data: chrome.runtime.getURL('html/tech-stack-report.html?id=' + encodeURIComponent(reportId) + '&theme=' + Common.hostTheme())
        });
      });
    });
  };

  function countKeywordOccurrences(topKeywordsByURL) {
    const keywordCount = {};
    for (const url in topKeywordsByURL) {
      const keywords = topKeywordsByURL[url];
      keywords.forEach(keyword => {
        const lowerKeyword = keyword.toLowerCase(); // Normalize case sensitivity
        keywordCount[lowerKeyword] = (keywordCount[lowerKeyword] || 0) + 1;
      });
    }
    return keywordCount;
  }

  function getFrequentKeywords(keywordCount) {
    const frequentKeywords = Object.entries(keywordCount)
    .filter(([keyword, count]) => count >= 3)
    .sort((a, b) => b[1] - a[1])
    .slice(0, MAX_FREQUENT_TOP_KEYWORDS);
    return frequentKeywords;
  }

  var renderTopKeywordsWidget = function(manual){
    const keywordCount = countKeywordOccurrences(topKeywordsByURL);
    const frequentKeywords = getFrequentKeywords(keywordCount);
    if (!frequentKeywords.length) return;
    var settings = Starter.getSettings();
    var hasCredits = Common.hasVolumes();
    var rows = [];
    if (!hasCredits || !Common.getIsValidAPIKey()) return;
    if ( (!settings.sourceList.topkw && !manual) || !Common.getIsValidAPIKey() || !hasCredits) {
      frequentKeywords.map(function(item){
        rows.push({keyword: item[0]});
      });
      renderWidgetTable('top-keywords', rows, null);
      dataSEOReport.topkw = rows;
      return;
    }
    Common.processKeywords({
      keywords: frequentKeywords.map(x => x[0]),
      tableNode: null,
      src: source,
      from: 'topkw',
      seed: getQuery(),
      noCheckCredits: true
    }, function(json){
      if (json.error_code === 'NOCREDITS' || json.error_code === 'INVALIDAPI') {
        frequentKeywords.map(function(item){
          rows.push({keyword: item[0]});
        });
        dataSEOReport.topkw = rows;
        renderWidgetTable('top-keywords', rows, null, 'nocredits');
      }
      else {
        processTopKeywordsResponse(json, keywordCount, rows);
      }
    });
  };

  var processTopKeywordsResponse = function(json, keywordCount, rows){
    if (typeof json.data !== 'object') return;
    for (var key in json.data) {
      var item = json.data[key];
      item.usage = keywordCount[item.keyword] || '';
      rows.push(item);
    }
    rows.sort(function(a,b){
      var aVol = parseInt(String(a.vol).replace(/[,.\s]/g, ''), 10) || 0;   // a row without a volume ("-") sorts as 0, not NaN
      var bVol = parseInt(String(b.vol).replace(/[,.\s]/g, ''), 10) || 0;
      return bVol - aVol;
    });
    dataSEOReport.topkw = [];
    rows.map(function(row){
      dataSEOReport.topkw.push({keyword: row.keyword, vol: row.vol});
    });
    renderWidgetTable('top-keywords', rows, json);
  };

  const processSEOReport = async function(){
    const res = await getSEOReportTemplates();
    if (typeof res !== 'object') return;
    renderSEOReport();
    const settings = Starter.getSettings();
    let html = [];
    for (let key in res) {
      let selected = '';
      if (key === settings.googleSelectedReport) selected = 'selected';
      html.push(`<option value="${Common.escapeHtml(key)}" ${selected}>${Common.escapeHtml(res[key])}</option>`);
    }
    let $select = $('#xt-google-seoreport-select');
    $select.html( '<select>' + html.join('') + '</select>');
    $select.find('select').change(function(){
      const id = this.value;
      Starter.getSettings()['googleSelectedReport'] = id;
      chrome.runtime.sendMessage({
        cmd: 'setting.set',
        data: {
          key: 'googleSelectedReport',
          value: id
        }
      });
    });

  };

  const getSEOReportTemplates = function(){
    return new Promise(function(resolve){
      chrome.runtime.sendMessage({
        cmd: 'api.openAIFetchSEOReports',
        data: {source: source} // Pass source from cs-google.js ('gsearc')
      }, function(response){
        resolve(response);
      });
    })
  };

  const getLLMSourceFromUrl = function(url){
    if (!url) return '';
    if (url.includes('chatgpt.com')) return 'openai';
    if (url.includes('claude.ai')) return 'claude';
    if (url.includes('gemini.google.com')) return 'gemini';
    if (url.includes('deepseek.com')) return 'deepsk';
    return '';
  };

  const getSEOReportTemplate = function(id, llmSource){
    return new Promise(function(resolve){
      chrome.runtime.sendMessage({
        cmd: 'api.openAIFetchSEOReport',
        data: {id: id, source: llmSource || source} // Pass LLM source if provided, otherwise use default ('gsearc')
      }, function(response){
        if (response && response.prompt) resolve(response);
        else {
          resolve(response);
        }
      });
    })
  };

  const renderSEOReport = function(data){
    let html = '';
    let settings = Starter.getSettings();
    var buttons =`
      <a class="xt-google-seoreport-run-btn xt-ke-btn" data-url="https://chatgpt.com">${SVGIcons.chatgpt} ChatGPT</a>
      <a class="xt-google-seoreport-run-btn xt-ke-btn" data-url="https://claude.ai/chats">${SVGIcons.claude} Claude</a>
      <a class="xt-google-seoreport-run-btn xt-ke-btn" data-url="https://gemini.google.com">${SVGIcons.gemini} Gemini</a>
      <a class="xt-google-seoreport-run-btn xt-ke-btn" data-url="https://chat.deepseek.com">${SVGIcons.deepseek} Deepseek</a>
      `;
    html += `
      <div class="xt-ke-row xt-ke-mb-md">
        <div class="xt-google-seoreport-template">
          <h3><img src="${chrome.runtime.getURL('/img/icon24.png')}" width="24" height="24"> Run SEO Report</h3>
          <div id="xt-google-seoreport-select"></div>
        </div>
        <div id="xt-google-seoreport-buttons">
          ${buttons}
        </div>
      </div>
    `;
    html += Common.renderIframeHTML({
      query: '', //data.query,
      settingEnabled: true,
      darkMode: darkMode,
      iframeSrcParam: 'seoreport'
    });
    let params = {
      parentSelector: getWidgetsParent(),
      addMethod: 'prependTo',
      rootId:'xt-seoreport-root',
      rootTagName: '<section>',
      populateBeforeAttach: true,   // see the tech stack widget
      html: html,
      service: 'bing',
      onAdded: function($root){
        checkWidgetsOrder();   // Bing: no insertAfter(#xt-ltkbtn-root), see the tech stack widget (2026-11-08)
      },
      onReady: function($root){
        $root.find('.xt-close').on('click', function(){ $root[0]._keClosed = true; });
      }
    };
    let $root = Common.renderGenericWidget(params);
    $root.find('.xt-ke-btn').click(function(e){
      e.preventDefault();
      runSEOReport(this.dataset.url);
    });
  };

  const runSEOReport = async function(url){
    const id = $('#xt-google-seoreport-select select').val();
    const llmSource = getLLMSourceFromUrl(url);
    const template = await getSEOReportTemplate(id, llmSource);
    const data = prepareSEOReportTemplateData();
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

  const prepareSEOReportTemplateData = function(){
    const res = {
      search_query: getQuery().trim(),
      serp_data_basic: '',
      seo_metrics: dataSEOReport.seo_metrics
    };
    if (dataSEOReport.serp) {
      const  arr = [];
      const arrAdvanced = [];
      dataSEOReport.serp.map(function(item, index){
        let str = `
            Position: ${index + 1}
            Title: ${item.title}
            Description: ${item.description}
            URL: ${item.url}
          `;
        arr.push(str);
        const metrics = (dataSEOReport.metrics || {})[item.url] || {};   // no metrics yet (off, late or failed): the report still runs
        const country = Starter.getSettings().country;
        const countryUC = country ? country.toUpperCase() : 'US';
        str += [
          metrics.page ? `Page Traffic from ${countryUC}: ${metrics.page}` : '',
          metrics.domain ? `Domain Traffic from ${countryUC}: ${metrics.domain}` : '',
          metrics.moz_domain_authority ? `Moz Domain Authority: ${metrics.moz_domain_authority}` : ''
        ].join('\n');
        arrAdvanced.push(str);
      });
      res.serp_data_basic = arr.join('\n');
      res.serp_data_advanced = arrAdvanced.join('\n');
    }
    if (dataSEOReport.total && dataSEOReport.total.count) {
      res.average_referring_domains = Math.round( dataSEOReport.total.moz_root_domains_to_subdomain / dataSEOReport.total.count );
      res.average_referring_links = Math.round( dataSEOReport.total.moz_external_pages_to_subdomain / dataSEOReport.total.count );
      res.minimum_referring_domains = dataSEOReport.total.min_moz_root_domains_to_subdomain;
      res.maximum_referring_domains = dataSEOReport.total.max_moz_root_domains_to_subdomain;
      res.minimum_referring_links = dataSEOReport.total.min_moz_external_pages_to_subdomain;
      res.maximum_referring_links = dataSEOReport.total.max_moz_external_pages_to_subdomain;
    }
    'related pasf ltkw topkw'.split(' ').map(key => {
      const kwList = [];
      const kwVolList = [];
      if (dataSEOReport[key]) {
        dataSEOReport[key].map(item => {
          kwList.push(item.keyword);
          if (item.vol) {
            let val = parseInt(item.vol.replace(/,/g, ''));
            if (val > 0) kwVolList.push(item.keyword + ',' + val);
          }
          else kwVolList.push(item.keyword + ',0');
        });
      }
      let id = key;
      if (key === 'ltkw') id = 'longtail';
      if (key === 'topkw') id = 'serp';
      res[id + '_keywords'] = kwList.join('\n');
      res[id + '_keywords_volume'] = kwVolList.join('\n');
    });
    return res;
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

};
