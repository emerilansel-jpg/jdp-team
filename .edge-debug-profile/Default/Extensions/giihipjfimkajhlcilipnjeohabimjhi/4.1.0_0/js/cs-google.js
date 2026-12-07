(function () {

  var vendor = (navigator.userAgent.match(/(Chrome|Firefox|Edg)/) || [])[1];
  var i18n = chrome.i18n.getMessage.bind(chrome);
  let pageResults = {};
  let pageQuestions = [];

  let darkMode = false;


  let settings;
  const state = {
    serpHeadingTags: {
      count: 0,
      rows: [],
      currentUrlIndex: 0
    },
    loadMoreResultLen: 0,
    debugEnabled: false
  };

  const init = function () {
    try {
      if (!GoogleHost.isSearchHost(document.location.hostname)) return;   // the manifest glob also matches www.google.<anything>
      if (document.location.href.indexOf('sorry/index') !== -1) {
        return;
      }
      var itemtype = document.documentElement.getAttribute('itemtype');
      if (!itemtype) itemtype = '';
      if (document.location.href.match(/google\.[\w.]+\/?$/)) itemtype = 'SearchResultsPage';
      if (document.location.href.match(/google\.[\w.]+\/[\w=?&]+$/)) itemtype = 'SearchResultsPage';
      if (itemtype.indexOf('SearchResultsPage') === -1) {
        return;
      }
      darkMode = isDarkMode();
      // state.debugEnabled && createDownloadButton();
      if (darkMode) {
        document.documentElement.setAttribute('dark', true);
      }

      initSettings(function (_settings, plan) {
        settings = _settings;
        if (!_settings || !_settings.enabled) return;
        if (!_settings.vars || !_settings.vars.serp || !_settings.vars.serp.googleSelectors) return;   // no selectors yet (first start without a network)
        if (_settings.googleSERPUtil) {
          setTimeout(() => {
            processPage();
            if (_settings.googleSERPUtilShowTable) {
              renderBreakdownTable();
            }
            initScroll();
            scheduleAIOverviewRecheck();
            BatchPAA.init();
          }, 1000);
        }
        // the Rank Tracker works with or without the SERP widget: a tracked keyword is recorded, a "Check all keywords"
        // run goes on (the panel itself is part of the widget)
        Rank.early();
        if (_settings.googleSERPUtil) BatchPAA.early();
        setTimeout(() => Rank.init(), _settings.googleSERPUtil ? 1200 : 1000);
        if (_settings.googleShowExportWidget) {
          initWindowMessaging();
          injectSERPWidget(_settings, plan);
        }
      });
    } catch (err) {
    }
  };

  const initScroll = function () {
    let scrollTimeout;
    let loadMoreResultLen = 0;
    $(window).on("scroll", function () {
      clearTimeout(scrollTimeout);

      scrollTimeout = setTimeout(function () {
        loadMoreResultLen = $(settings.vars.serp.googleSelectors.loadMoreSelector).length;
        if (state.loadMoreResultLen < loadMoreResultLen) {
          // console.log("scrolled");
          state.loadMoreResultLen = loadMoreResultLen;
          processPage();
          if (settings.googleSERPUtilShowTable) {
            renderBreakdownTable();
          }
        }
      }, 2000);
    });
  }

  const initSettings = function (cbContinue) {
    try {

      // const $currentPageItem = $('a[aria-current="page"]');
      // const $parentList = $currentPageItem.parent().parent();

      // if (!$parentList.find('a').first().attr('aria-current')) {
        // return;
      // }

      chrome.runtime.sendMessage({ cmd: 'settings.get' }, function (_settings) {
        void chrome.runtime.lastError;
        settings = _settings;

        cbContinue(_settings, 'free');   // 4.0.0: every feature is free, the plan only reaches the widget frame
      });
    } catch (e) {
    }
  };

  var initWindowMessaging = function () {
    // console.log('initWindowMessaging');
    window.addEventListener("message", function (event) {
      var payload = event.data;
      if (typeof payload !== 'object') return;
      var cmd = payload.cmd;
      var data = payload.data;
      if (!cmd) return;
      if (cmd === Prefix.get('banner-resize')) {
        var height = data.height;
        if (height <= 0) return;
        $(Prefix.cc('serp-widget-iframe') + ' iframe').height(height + 10);
      }
    }, false);
  };


  const isDarkMode = () => {
    let bgColor = getComputedStyle(document.body).backgroundColor;
    if (bgColor === "rgb(255, 255, 255)") return false;
    else return true;
  };

  // const initURLChangeListener = function( cbProcessPage ){
  //   var url = document.location.href;
  //   var timer = setInterval(function(){
  //     if ( url !== document.location.href ) {
  //       url = document.location.href;
  //       cbProcessPage( url );
  //     }
  //   }, 1000);
  // };


  /**
   * Where the sidebar sits when Google's results area is a grid without a right-hand column (owner 2026-11-14, his
   * saved page /home/claude/incoming/SEOMinion/google-keyword-research-2). On such a page a full-width block above
   * the results holds the ads and the AI Overview (3,234 px tall there), and #center_col claims its whole row
   * (grid-column 2 / -2) although it is 652 px wide: no cell is free beside the results, and an auto-placed column
   * lands in the narrow last cell or, behind another auto-placed item, in the left margin of a new row at the page
   * bottom. So the column is taken OUT of the grid's flow (position absolute inside #rcnt) and put at ONE spot at
   * every window width: beside the top of the results column, below the ads and the AI Overview (r77 put it at the
   * top right on a wide window; the owner wants the same place wide and narrow, 2026-11-14).
   * The column is the container the widget lives in: our own root, or the Keywords Everywhere root when that
   * extension is installed (the widget moves into it, checkWidgetPosition); the same placement goes into Keywords
   * Everywhere so that each of the three combinations gives the same picture. #rhs and the non-grid fallbacks are
   * left as they are. #rcnt gets bottom padding so a column longer than the results does not run over the footer.
   */
  const Sidebar = (function () {
    const WIDTH = 400, GAP_SIDE = 30;
    let watched = null, observer = null, widgetNode = null, queued = false;
    let padBase = null, padOwn = 0;   // #rcnt's own bottom padding, and what this module added to it
    const columnOf = node => node && node.closest ? node.closest('#smin-widgets-root, #xt-ke-widgets-root') : null;
    const place = function (widget) {
      try {
        if (widget) widgetNode = widget;
        const rcnt = document.querySelector('#rcnt'), center = document.querySelector('#center_col');
        const column = columnOf(widgetNode);
        if (!rcnt || !center || !column || !rcnt.contains(column) || column.closest('#rhs')) return null;
        if (getComputedStyle(rcnt).display !== 'grid') return null;
        // out of the grid's flow first: the grid lays itself out again without the column (its columns can move), and
        // the spot is measured on that layout
        rcnt.style.position = 'relative';
        column.style.position = 'absolute';
        column.style.margin = '0';
        column.style.width = WIDTH + 'px';
        const base = rcnt.getBoundingClientRect(), c = center.getBoundingClientRect();
        const above = c.top - base.top;   // the height of what Google shows above the results inside the grid
        // one spot at every window width (owner 2026-11-14: not at the top beside the ads on a wide window)
        const left = c.right + GAP_SIDE;
        const top = above;
        column.style.left = Math.round(left - base.left) + 'px';
        column.style.top = Math.round(top) + 'px';
        // room for a column longer than the results goes UNDER the grid as padding. A min-height on the grid (r77 to
        // r102) was shared out among its rows: the row of the AI Overview grew, the results moved down, the spot moved
        // with them, and a white gap opened above the results whenever the column was the longer one (with Keywords
        // Everywhere's widgets in it; owner 2026-11-15)
        rcnt.style.minHeight = '';
        if (padBase === null) padBase = parseFloat(getComputedStyle(rcnt).paddingBottom) || 0;
        const natural = base.height - padOwn;
        padOwn = Math.max(0, Math.ceil(top + column.offsetHeight + 20 - natural));
        rcnt.style.paddingBottom = (padBase + padOwn) + 'px';
        watch(column, center);
        return 'beside';
      } catch (e) { return null; }
    };
    // Google changes the page after the load (the AI Overview opens, results arrive) and the column grows with its
    // panels: the spot is worked out again when the column, the results or the block above them change size
    const again = function () {
      if (queued) return;
      queued = true;
      setTimeout(() => { queued = false; place(); }, 150);
    };
    const watch = function (column, center) {
      if (watched === column || typeof ResizeObserver === 'undefined') return;
      watched = column;
      if (observer) observer.disconnect();
      observer = new ResizeObserver(again);
      observer.observe(column);
      observer.observe(center);
      for (let n = center.previousElementSibling; n; n = n.previousElementSibling) if (n !== column) observer.observe(n);
      window.addEventListener('resize', again);
    };
    return { place: place };
  })();

  const getWidgetsParent = function () {
    try {
      let $rhs = $('#rhs');
      if ($rhs[0]) return $rhs;

      // let $rootId = Prefix.id('widgets-root');
      if ($(Prefix.id('widgets-root'))[0]) {
        return $(Prefix.id('widgets-root'));
      }

      let $widgetsRoot = $('<div>', { id: Prefix.get('widgets-root') });
      let $rcnt = $('#rcnt');
      let $centerCol = $('#center_col');

      if ($centerCol[0]) {
        const rect = $centerCol[0].getBoundingClientRect();
        const display = getComputedStyle($rcnt[0] || document.body).display;

        if ($rcnt[0] && $centerCol[0] && (display === 'flex' || display === 'grid')) {
          $widgetsRoot.insertAfter($centerCol).css({ 'margin-left': 30 });
          $rcnt.css({ 'max-width': 'fit-content' });
          if (document.documentElement.clientWidth > 2232 && $centerCol[0].previousElementSibling) {
            $rcnt.css({ 'max-width': 'min-content' });
          }
          // Firefox's results page (owner 2026-11-06): #rcnt is a 22-column grid whose last 420 px column is reserved
          // for #rhs and #center_col spans every middle column (grid-column 2 / -2), so an auto-placed sibling lands
          // in that last column at the window's far right. The root then takes the whole row and sits 30 px right
          // of the results column instead, as it does on Chrome's page.
          if (display === 'grid') {
            const placed = $widgetsRoot[0].getBoundingClientRect();
            if (placed.left - rect.right > 80) {   // shifted in place; the grid's rows and columns stay as Google laid them out
              $widgetsRoot.css({ position: 'relative', left: Math.round(rect.right + 30 - placed.left) });
            }
          }
        }
        else if ($rcnt[0] && $centerCol[0] && display !== 'grid') {
          const left = rect.right;
          $widgetsRoot.insertAfter($centerCol.parent())
            .addClass(Prefix.get('google-widgets-float'))
            .css({ 'margin-left': left + 50 });
        }
        else {
          $widgetsRoot.appendTo('body').addClass(Prefix.get('google-widgets-absolute'));
          if (rect.right) {
            $widgetsRoot.css({ 'left': rect.right + 50 });
          }
        }

      }
      return $widgetsRoot;
    } catch (err) {
      return null;
    }
  };

  var isSearchResultsView = function () {
    try {
      const tbm = getURLParameter('tbm');
      const udm = getURLParameter('udm');
      // Return false if it's a places search (udm=1), AI mode (udm=50), or other non-organic search types
      if (udm === '1' || udm === '2' || udm === '18' || udm === '7' || udm === '50' || udm === '39') {
        return false;
      }
      return !tbm;
    } catch (err) {
      return false;
    }
  };

  const injectSERPWidget = function (settings, plan) {
    try {
      if (!isSearchResultsView()) {
        return;
      }

      let $parent = getWidgetsParent();
      if (!$parent || !$parent[0]) {
        return;
      }

      // let ratio = $parent.width() / document.documentElement.clientWidth;
      // if (ratio > 0.5) return; // temporarily disabled for debug

      let prefix = Prefix.get('serp-widget');
      let lang = chrome.i18n.getUILanguage();
      let $root = $('<div>', { id: prefix }).prependTo($parent);
      if (!isGoogleSignedIn()) $root.addClass(prefix + '-locked');

      checkWidgetPosition($root);
      Sidebar.place($root[0]);
      Pill.jump($root[0]);
      [1000, 2000, 5000, 8000].forEach(delay => {
        setTimeout(() => { checkWidgetPosition($root); Sidebar.place($root[0]); Pill.jump(); }, delay);
      });
      $root.addClass(prefix + '-lang-' + lang);

      let PAAOptions = '';
      // (settings.vars.googlePAASlimit || '').split(',').map(clicks => {
      //   if (!clicks) return;
      //   PAAOptions += `<option value="paas${clicks}">${i18n('PAASuggestions', [clicks])}</option>`;
      // });
      if (settings.vars.googlePAASlvl > 1) {
        let max = (settings.vars.googlePAASlvlET || '').split(',');
        max.unshift('');
        max.unshift('');
        for (let i = 2, len = settings.vars.googlePAASlvl; i <= len; i++) {
          let item = max[i] || '...';
          let time = item.replace('seconds', i18n('seconds')).replace('minutes', i18n('minutes'));
          PAAOptions += `<option value="paaslevel${i}">${i18n('PAASuggestionsLevel', [i, time])}</option>`;
        }
      }

      PAAParser.init({ query: getQuery() });
      state.plan = plan;
      let logoURL = chrome.runtime.getURL('img/logo_on.png');
      let version = chrome.runtime.getManifest().version;
      // console.log('pageResults', pageResults);
      let html = [
        `<div class="${prefix}-close">✖</div>`,
        `<div class="${prefix}-inner">`,
        `<div class="${prefix}-row">`,
        `<div class="${prefix}-logo"><img src="${logoURL}"></div>`,
        `<div class="${prefix}-tools">`,
        `<select class="${prefix}-select ${prefix}-select-action">`,
        `<option value="download">${i18n('Download')}</option>`,
        `<option value="copy">${i18n('Copy')}</option>`,
        `</select>`,
        `<select class="${prefix}-select ${prefix}-select-target">`,
        `<option value="serp_heading_tags">${i18n('AllSERPHeadingTags')}</option>`,
        `<option value="competitor_table">${i18n('CompetitorTable')}</option>`,
        PAAOptions,
        `</select>`,
        `<button class="${prefix}-btn ${prefix}-go-btn">Go</button>`,
        `</div>`,
        `</div>`,
        isGoogleSignedIn() ? '' : googleSignInBand(),
        `<div class="${prefix}-row ${prefix}-options">`,
        `<div id="${prefix}-spinner" class="${Prefix.get('hidden')}"><img src="${chrome.runtime.getURL('img/loading.gif')}"></div>`,
        `<div id="${prefix}-status" class="${Prefix.get('hidden')}"></div>`,
        `<div id="${prefix}-paas-control-buttons" class="${Prefix.get('hidden')}"><button class="${prefix}-btn ${prefix}-paas-pause-btn" data-state="running">${i18n('PauseTask')}</button> <button class="${prefix}-btn ${prefix}-paas-stop-btn">${i18n('EndTask')}</button> </div>`,
        `<div id="${prefix}-paa-tree" class="${Prefix.get('hidden')}"><button class="${prefix}-btn ${prefix}-btn-tree">${i18n('ViewPAATree')}</button></div>`,
        `</div>`,
        `<div id="${prefix}-own-url" class="${Prefix.get('hidden')}"><input type="text" placeholder="${i18n('YourURLOptional')}">${helpIcon(i18n('OwnURLHelp'))}</div>`,
        `<div id="${prefix}-table"></div>`,
        `<div id="${prefix}-competitors" class="${Prefix.get('hidden')}"></div>`,
        `<div id="${prefix}-snapshots" class="${Prefix.get('hidden')}"></div>`,
        `<div id="${prefix}-batch" class="${Prefix.get('hidden')}"></div>`,
        `<div class="${prefix}-iframe"><iframe src="https://keywordseverywhere.com/seominion/service/serpWidget.php?from=google&version=${version}&darkmode=${darkMode}&plan=${plan}&t=${new Date().valueOf()}" scrolling="no"></iframe></div>`,
        `</div>`
      ].join('\n');
      $root.html(html);
      $root.find(`#${prefix}-paa-tree button`).click(function (e) {
        e.preventDefault();
        chrome.runtime.sendMessage({
          cmd: 'open_paa_tree',
          data: {
            questions: pageQuestions
          }
        });
      });
      $root.find(`.${prefix}-close`).click(function (e) {
        e.preventDefault();
        $root.remove();
      });
      initSelectorUI($root, settings);
      // links inside the widget carry href="#": keep the page where it is; form controls keep their default behaviour
      $('body').on('click', Prefix.id('serp-widget'), function (e) {
        if (!$(e.target).closest('input, label, select, textarea, a[href^="https://accounts.google.com/"]').length) e.preventDefault();   // the sign-in link must navigate
      });

    } catch (err) {
    }
  };

   const checkWidgetPosition = function ($root) {
    let $chart = $('#xt-trend-chart-root');
    let $diff = $('#xt-difficulty-root');
    let $free = $('#xt-freeuser-root');
    if ($chart[0]) {
      if (!$chart.next('#' + Prefix.get('serp-widget'))[0]) {
        $root.insertAfter($chart);
      }
    }
    else if ($diff[0]) {
      if (!$diff.next('#' + Prefix.get('serp-widget'))[0]) {
        $root.insertAfter($diff);
      }
    }
    else if ($free[0]) {
      $root.insertAfter($free);
    }
  };

  function stripTags(s) {
    return s.replace(/<\/?[^>]+>/gi, ' ').replace(/\s+/g, ' ');
  }

  const recurseUrlFetch = function (action) {
    const organicUrl = pageResults.organic[state.serpHeadingTags.currentUrlIndex].url;
    chrome.runtime.sendMessage({
      cmd: 'fetchHTML',
      data: { url: organicUrl }
    }, function (res) {
      const lastErr = chrome.runtime.lastError;
      if (lastErr) {
        console.log(`lastError: ${JSON.stringify(lastErr)}`);
      }
      const html = res && res.data;
      try {
        if (res && !res.error && html) {
          const bodyStr = Helpers.extractBodyFromHTML(html);
          const parser = new DOMParser();
          const doc = parser.parseFromString(bodyStr, 'text/html');
          const htmlTemp = doc.documentElement;
          const $html = $(htmlTemp);
          const $headings = $('h1, h2, h3, h4, h5, h6', $html);
          $headings.each((i, h) => {
            const $h = $(h);
            const tag = $h.prop("tagName");
            const text = $h.text() ? stripTags($h.html()) : '';
            state.serpHeadingTags.count++;
            state.serpHeadingTags.rows.push([state.serpHeadingTags.count, organicUrl, tag, text]);
          }).get();
          // a page cut at the worker's size cap: the headings after the cut are missing, the export says so
          if (res.truncated) state.serpHeadingTags.rows.push(['', organicUrl, '-', i18n('PartialAnalysis', [String(res.limitMB || 5)])]);
        }
      } catch (e) { console.log(e); }

      state.serpHeadingTags.currentUrlIndex++;
      statusText(i18n('XUrlsCompleted', [state.serpHeadingTags.currentUrlIndex]));
      if (state.serpHeadingTags.currentUrlIndex < state.serpHeadingTags.totalUrls) {
        recurseUrlFetch(action);
      } else {
        $(Prefix.id('serp-widget-spinner')).addClass(Prefix.get('hidden'));
        if (action === 'download') {
          let csv = CSV.stringify(state.serpHeadingTags.rows, ',');
          let date = Helpers.getDate('DD-MM-YYYY');
          let filename = 'serp-heading-tags-' + getQuery().replace(/\s+/g, '-') + '-' + date + '.csv';
          var csvData = 'data:application/csv;charset=utf-8,' + '\ufeff' + encodeURIComponent(csv);
          statusText(i18n('DownloadedXResults', [state.serpHeadingTags.count]));
          Helpers.saveToFile(csvData, filename);
        } else if (action === 'copy') {
          clipboardWrite(CSV.stringify(state.serpHeadingTags.rows, '\t'));
          statusText(i18n('CopiedXResults', [state.serpHeadingTags.count]));
        }
      }
    });
  };

  const getAllHeadingTags = function (action) {
    state.serpHeadingTags['totalUrls'] = pageResults.organic.length;
    state.serpHeadingTags.currentUrlIndex = 0;
    state.serpHeadingTags.rows = [['No', 'Webpage', 'Heading Type', 'Heading']];
    $(Prefix.id('serp-widget-spinner')).removeClass(Prefix.get('hidden'));
    statusText(i18n('HeadingTagsFetchingStarted'));
    recurseUrlFetch(action);
  }

  /**
   * Competitor on-page table: title, description, headings, words, canonical,
   * robots and schema types for every organic result, optionally compared
   * with the user's own page. Pages are fetched one at a time by the background.
   */
  const competitorState = { rows: [], queue: [], index: 0, total: 0 };

  const analyzePageHTML = function (html, url) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const $doc = $(doc);
    // Sizzle cannot parse the "i" attribute flag in every context, so match attributes by hand.
    const attrIs = (selector, attr, value) => $doc.find(selector).filter(function () {
      return (this.getAttribute(attr) || '').trim().toLowerCase() === value;
    });
    const title = $.trim($doc.find('title').first().text());
    const description = $.trim(attrIs('meta', 'name', 'description').first().attr('content') || '');
    const $h1 = $doc.find('h1');
    const types = [];
    attrIs('script', 'type', 'application/ld+json').each(function () {
      try {
        const data = JSON.parse(this.textContent);
        const items = Array.isArray(data) ? data : ((data && data['@graph']) ? data['@graph'] : [data]);
        items.forEach(item => {
          const t = item && item['@type'];
          if (t) types.push(Array.isArray(t) ? t.join('/') : String(t));
        });
      } catch (e) {
        types.push('invalid JSON');
      }
    });
    const $body = $doc.find('body').clone();
    $body.find('script, style, noscript, template').remove();
    const words = ($body.text() || '').trim().split(/\s+/).filter(Boolean).length;
    return {
      url: url,
      title: title,
      titleChars: title.length,
      description: description,
      descriptionChars: description.length,
      h1: $.trim($h1.first().text()).replace(/\s+/g, ' '),
      h1Count: $h1.length,
      headings: $doc.find('h1, h2, h3, h4, h5, h6').length,
      words: words,
      canonical: attrIs('link', 'rel', 'canonical').first().attr('href') || '',
      robots: attrIs('meta', 'name', 'robots').first().attr('content') || '',
      schema: types.join(', '),
      images: $doc.find('img').length,
      links: $doc.find('a[href]').length,
      error: false,
      partial: false   // set by fetchCompetitorPage when the worker cut the page at its size cap (counts are then lower bounds)
    };
  };

  const competitorErrorItem = function (url, code) {
    return {
      url: url, title: i18n('FetchFailed') + (code ? ' (HTTP ' + code + ')' : ''), titleChars: '', description: '', descriptionChars: '',
      h1: '', h1Count: '', headings: '', words: '', canonical: '', robots: '', schema: '', images: '', links: '', error: true, partial: false
    };
  };

  const fetchCompetitorPage = function (done) {
    const job = competitorState.queue[competitorState.index];
    chrome.runtime.sendMessage({ cmd: 'fetchHTML', data: { url: job.url } }, function (res) {
      let item;
      try {
        item = (res && !res.error && res.data) ? analyzePageHTML(res.data, job.url) : competitorErrorItem(job.url, res && res.code);
        if (res && res.truncated) { item.partial = true; item.limitMB = res.limitMB || 5; }
      } catch (e) {
        console.log(e);
        item = competitorErrorItem(job.url, 0);
      }
      item.label = job.label;
      competitorState.rows.push(item);
      competitorState.index++;
      statusText(i18n('CompetitorTableFetching', [String(competitorState.index), String(competitorState.total)]));
      if (competitorState.index < competitorState.total) fetchCompetitorPage(done);
      else done();
    });
  };

  const renderCompetitorTable = function (rows) {
    const $root = $(Prefix.id('serp-widget-competitors'));
    const esc = s => String(s === undefined || s === null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const host = url => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch (e) { return url; } };
    let html = `<table><tr><th>#</th><th>${i18n('Site')}</th><th>${i18n('TitleChars')}</th><th>${i18n('DescChars')}</th><th>${i18n('WordCount')}</th><th>H1</th><th>${i18n('SchemaTypes')}</th></tr>`;
    let partial = 0;
    rows.forEach(item => {
      const cls = item.label === i18n('You') ? ` class="${Prefix.get('serp-widget-you')}"` : '';
      const schema = esc(item.schema).split(',')[0];
      if (item.partial) partial++;
      const mark = item.partial ? ` <span class="${Prefix.get('serp-widget-partial')}" title="${esc(i18n('PartialAnalysis', [String(item.limitMB)]))}">*</span>` : '';
      html += `<tr${cls}><td>${esc(item.label)}</td><td title="${esc(item.url)}">${esc(host(item.url))}${mark}</td>` +
        `<td class="smin-text-right">${item.error ? esc(item.title) : item.titleChars}</td><td class="smin-text-right">${item.descriptionChars}</td>` +
        `<td class="smin-text-right">${item.words}</td><td class="smin-text-right">${item.h1Count}</td><td title="${esc(item.schema)}">${schema}</td></tr>`;
    });
    html += '</table>';
    if (partial) html += `<p class="${Prefix.get('serp-widget-note')}">* ${esc(i18n('PartialAnalysisNote', [String(rows.find(r => r.partial).limitMB)]))}</p>`;
    $root.html(html).removeClass(Prefix.get('hidden'));
  };

  const getCompetitorTable = function (action, ownUrl) {
    const limit = parseInt(settings.vars.competitorTableLimit, 10) || 10;
    if (!isGoogleSignedIn()) { lockedNotice(); return; }
    competitorState.rows = [];
    competitorState.index = 0;
    competitorState.queue = [];
    ownUrl = $.trim(ownUrl || '');
    if (ownUrl && !/^https?:\/\//i.test(ownUrl)) ownUrl = 'https://' + ownUrl;
    if (ownUrl) competitorState.queue.push({ url: ownUrl, label: i18n('You') });
    const seen = {};
    const max = limit + (ownUrl ? 1 : 0);
    pageResults.organic.forEach((item) => {
      if (!item.url || seen[item.url] || competitorState.queue.length >= max) return;
      seen[item.url] = true;
      competitorState.queue.push({ url: item.url, label: String(competitorState.queue.length + (ownUrl ? 0 : 1)) });
    });
    competitorState.total = competitorState.queue.length;
    if (!competitorState.total) {
      statusText(i18n('NoOrganicResults'));
      return;
    }
    $(Prefix.id('serp-widget-competitors')).addClass(Prefix.get('hidden')).empty();
    $(Prefix.id('serp-widget-spinner')).removeClass(Prefix.get('hidden'));
    statusText(i18n('CompetitorTableFetching', ['0', String(competitorState.total)]));
    fetchCompetitorPage(function () {
      $(Prefix.id('serp-widget-spinner')).addClass(Prefix.get('hidden'));
      const headers = [i18n('Position'), i18n('URL'), i18n('Title'), i18n('TitleChars'), i18n('Description'), i18n('DescChars'), 'H1', i18n('H1Count'), i18n('Headings'), i18n('WordCount'), i18n('Canonical'), i18n('MetaRobots'), i18n('SchemaTypes'), i18n('ImagesCount'), i18n('LinksCount'), i18n('Analysis')];
      const analysis = item => item.error ? '' : (item.partial ? i18n('PartialAnalysis', [String(item.limitMB)]) : i18n('CompleteAnalysis'));
      const rows = competitorState.rows.map(item => [item.label, item.url, item.title, item.titleChars, item.description, item.descriptionChars, item.h1, item.h1Count, item.headings, item.words, item.canonical, item.robots, item.schema, item.images, item.links, analysis(item)]);
      renderCompetitorTable(competitorState.rows);
      const date = Helpers.getDate('DD-MM-YYYY');
      const filename = 'google-competitor-table-' + getQuery().replace(/\s+/g, '-') + '-' + date + '.csv';
      if (action === 'download') {
        const csv = CSV.stringify([headers].concat(rows), ',');
        Helpers.saveToFile('data:application/csv;charset=utf-8,' + '﻿' + encodeURIComponent(csv), filename);
        statusText(i18n('DownloadedXResults', [rows.length]));
      } else if (action === 'copy') {
        clipboardWrite(CSV.stringify([headers].concat(rows), '\t'));
        statusText(i18n('CopiedXResults', [rows.length]));
      }
    });
  };

  /**
   * The progress pill (4.1.0): while a batch runs in this tab (batch People Also Ask, or the Rank Tracker's "Check
   * all keywords"), a pill beside Google's search box shows the SEO Minion logo in a ring, the count of finished
   * keywords and a stop button. The ring makes ONE full circle per keyword: it fills while the keyword is collected
   * (by an estimate, slowing down so that it never completes before the keyword really is), then by the clock
   * through the pause before the next search, and starts empty on the next keyword's page. Something always moves.
   */
  const Pill = (function () {
    const LEN = 97.4;   // the ring's circumference (r = 15.5)
    let el = null, timer = null, phase = null, onStop = null, heldAt = 0, heldText = '', note = null;

    // The same spot holds the jump icon while no run shows its pill (owner 2026-11-14): other extensions fill the
    // right-hand side too, so the logo beside the search box takes the user to our panel. One of the two is on the
    // page at a time: build() of the pill takes the icon away, hide() brings it back.
    const JUMP = 28;   // the icon's size (owner: much smaller than the pill)
    let jumpEl = null, jumpTarget = null, jumpUsed = false;
    // Google's search form changes its box once the page is scrolled (its header sticks), so the spot is measured
    // only with the page at its top; a placed icon or pill keeps its spot while the page is scrolled, and is
    // measured again when the page is back at the top (owner's test 2026-11-14: the icon had moved after a scroll)
    // (r82: still seen moving at the return to the top, so a spot measured at the top is final until the window is
    // resized; only a spot first measured on a scrolled page is measured once more at the top)
    const scrolled = node => node.dataset.placed === '1' && (window.scrollY > 0 || !resized);
    const mark = node => { node.dataset.placed = window.scrollY > 0 ? 's' : '1'; resized = false; };
    let resized = false;
    window.addEventListener('resize', () => { resized = true; });
    let topWatch = false;
    const watchTop = function () {
      if (topWatch) return;
      topWatch = true;
      window.addEventListener('scroll', () => { if (window.scrollY <= 0) { placeJump(); place(); } }, { passive: true });   // acts on 's' spots only
    };
    const placeJump = function () {
      if (!jumpEl || scrolled(jumpEl)) return;
      mark(jumpEl); watchTop();
      const box = document.querySelector('form[role="search"]') || document.querySelector('#searchform form') || document.querySelector('textarea[name="q"], input[name="q"]');
      const r = box ? box.getBoundingClientRect() : null;
      jumpEl.style.position = 'absolute';
      if (r && r.width > 0 && r.right + 12 + JUMP < window.innerWidth - 150) {
        jumpEl.style.right = 'auto';
        jumpEl.style.left = Math.round(r.right + window.scrollX + 12) + 'px';
        jumpEl.style.top = Math.round(r.top + window.scrollY + (r.height - JUMP) / 2) + 'px';
        jumpEl.style.display = '';
      } else {
        jumpEl.style.display = 'none';   // no room beside the search box: no icon over Google's own controls
      }
    };
    const jumpOff = function () {
      if (jumpEl && jumpEl.parentNode) jumpEl.parentNode.removeChild(jumpEl);
      jumpEl = null;
    };
    const jumpOn = function () {
      if (el || jumpUsed || !jumpTarget || !document.body.contains(jumpTarget)) return;
      if (jumpEl && document.body.contains(jumpEl)) { placeJump(); return; }
      jumpEl = document.createElement('button');
      jumpEl.type = 'button';
      jumpEl.className = Prefix.get('jump');
      jumpEl.title = i18n('JumpToPanel'); jumpEl.setAttribute('aria-label', i18n('JumpToPanel'));
      const img = document.createElement('img'); img.src = chrome.runtime.getURL('img/logo_on.png'); img.alt = '';
      jumpEl.appendChild(img);
      jumpEl.addEventListener('click', e => {
        e.preventDefault();
        if (!jumpTarget || !document.body.contains(jumpTarget)) return;
        // below Google's header, which stays on screen while the page scrolls
        const y = jumpTarget.getBoundingClientRect().top + window.scrollY - 90;
        window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
        // it has done its work: gone for the rest of this page (owner 2026-11-14), back at the next search
        jumpUsed = true;
        jumpOff();
      });
      document.body.appendChild(jumpEl);
      window.addEventListener('resize', placeJump);
      placeJump();
    };

    const place = function () {
      if (!el || scrolled(el)) return;
      mark(el); watchTop();
      const box = document.querySelector('form[role="search"]') || document.querySelector('#searchform form') || document.querySelector('textarea[name="q"], input[name="q"]');
      const r = box ? box.getBoundingClientRect() : null;
      const w = el.offsetWidth || 150;
      if (r && r.width > 0 && r.right + 16 + w < window.innerWidth - 150) {
        el.style.position = 'absolute'; el.style.right = 'auto';
        el.style.left = Math.round(r.right + window.scrollX + 16) + 'px';
        el.style.top = Math.round(r.top + window.scrollY + (r.height - 46) / 2) + 'px';
      } else {
        el.style.position = 'fixed'; el.style.left = 'auto'; el.style.right = '12px'; el.style.top = '70px';
      }
    };

    const build = function () {
      if (el && document.body.contains(el)) return;
      jumpOff();
      const c = Prefix.get('pill');
      el = document.createElement('div');
      el.className = c;
      const ns = 'http://www.w3.org/2000/svg';
      const ring = document.createElement('div'); ring.className = c + '-ring';
      const svg = document.createElementNS(ns, 'svg'); svg.setAttribute('viewBox', '0 0 36 36');
      ['bg', 'fg'].forEach(name => {
        const circle = document.createElementNS(ns, 'circle');
        circle.setAttribute('class', c + '-' + name); circle.setAttribute('cx', '18'); circle.setAttribute('cy', '18'); circle.setAttribute('r', '15.5');
        if (name === 'fg') { circle.setAttribute('stroke-dasharray', String(LEN)); circle.setAttribute('stroke-dashoffset', String(LEN)); }
        svg.appendChild(circle);
      });
      const img = document.createElement('img'); img.src = chrome.runtime.getURL('img/logo_on.png'); img.alt = '';
      ring.appendChild(svg); ring.appendChild(img);
      const text = document.createElement('div'); text.className = c + '-text';
      const b = document.createElement('b'); const sub = document.createElement('span');
      text.appendChild(b); text.appendChild(sub);
      const stop = document.createElement('button'); stop.type = 'button'; stop.className = c + '-stop';
      stop.title = i18n('PillStop'); stop.setAttribute('aria-label', i18n('PillStop'));
      stop.appendChild(document.createElement('i'));
      stop.addEventListener('click', e => { e.preventDefault(); if (onStop) onStop(); });
      el.appendChild(ring); el.appendChild(text); el.appendChild(stop);
      // a line under the pill (a People Also Ask run: "Keep me open", the explanation in its tooltip)
      const line = document.createElement('div'); line.className = c + '-note';
      el.appendChild(line);
      document.body.appendChild(el);
      drawNote();
      window.addEventListener('resize', place);
      place();
    };

    const drawNote = function () {
      if (!el) return;
      const line = el.querySelector('.' + Prefix.get('pill') + '-note');
      line.textContent = '';
      line.style.display = note ? '' : 'none';
      if (!note) return;
      const words = document.createElement('span'); words.textContent = note.text;
      const help = document.createElement('i'); help.textContent = '?';
      line.appendChild(words); line.appendChild(help);
      line.title = note.tip;
    };

    const fraction = function () {
      if (!phase) return 0;
      const t = Date.now() - phase.at;
      if (phase.mode === 'collect') return phase.share * (1 - Math.exp(-2.2 * t / phase.est));
      if (phase.mode === 'wait') return phase.from + (1 - phase.from) * Math.min(1, t / phase.dur);
      return phase.f;
    };

    const draw = function () {
      if (!el) return;
      el.querySelector('.' + Prefix.get('pill') + '-fg').setAttribute('stroke-dashoffset', (LEN * (1 - Math.max(0, Math.min(1, fraction())))).toFixed(1));
    };

    const set = function (done, total, label, sub, stopFn, next) {
      build();
      const f = fraction();
      phase = next(f);
      heldAt = 0;
      onStop = stopFn || null;
      el.querySelector('b').textContent = done + '/' + total + (label ? ' ' + label : '');
      el.querySelector('span').textContent = sub || '';
      el.querySelector('.' + Prefix.get('pill') + '-stop').style.display = stopFn ? '' : 'none';
      if (timer) clearInterval(timer);
      timer = phase.mode === 'static' ? null : setInterval(draw, 100);
      draw();
      place();
    };

    return {
      // collecting a keyword: estMs = the usual time of this step, delayMs = the pause that follows it
      collect: function (done, total, estMs, delayMs, stopFn) {
        const est = Math.max(1500, estMs) * 1.3;
        const share = Math.max(0.15, Math.min(0.6, est / (est + Math.max(1, delayMs))));
        // called again for the same step (the early pill, then the step itself): the ring goes on from where it is
        const started = phase && phase.mode === 'collect' ? phase.at : Date.now();
        set(done, total, '', '', stopFn, () => ({ mode: 'collect', at: started, est: est, share: share }));
      },
      // the pause before the next search: the rest of the circle by the clock
      wait: function (done, total, delayMs, stopFn) {
        set(done, total, '', '', stopFn, f => ({ mode: 'wait', at: Date.now(), dur: Math.max(1000, delayMs), from: Math.min(0.9, f) }));
      },
      paused: function (done, total, stopFn) { set(done, total, i18n('PillPaused'), '', stopFn, f => ({ mode: 'static', f: f })); },
      // the run is held while the tab is not in front (Hold): the ring stands still and the count says "paused";
      // on release the step's clock goes on from where it stood
      hold: function (on) {
        if (!el || !phase || on === !!heldAt) return;
        const b = el.querySelector('b');
        if (on) {
          heldAt = Date.now(); heldText = b.textContent;
          if (heldText.indexOf(i18n('PillPaused')) === -1) b.textContent = heldText + ' ' + i18n('PillPaused');
          if (timer) clearInterval(timer);
          timer = null;
        } else {
          if (phase.at) phase.at += Date.now() - heldAt;
          heldAt = 0;
          b.textContent = heldText;
          if (phase.mode !== 'static') timer = setInterval(draw, 100);
          draw();
        }
      },
      finished: function (total, sub) { note = null; drawNote(); set(total, total, '', sub || '', null, () => ({ mode: 'static', f: 1 })); },
      // the line under the pill, kept until the run finishes or the pill goes
      note: function (text, tip) { note = text ? { text: text, tip: tip || '' } : null; drawNote(); },
      hide: function () {
        if (timer) clearInterval(timer);
        timer = null; phase = null; onStop = null; heldAt = 0; note = null;
        if (el && el.parentNode) el.parentNode.removeChild(el);
        el = null;
        jumpOn();
      },
      // the panel is on the page: the icon beside the search box leads to it (called again when Google moves things)
      jump: function (widget) { if (widget) jumpTarget = widget; jumpOn(); }
    };
  })();

  /**
   * A People Also Ask run holds while its tab is not in front (owner 2026-11-14: he started a batch and went to
   * another browser; Google wrote no answers into the page he was not looking at and the file had empty rows).
   * A run says it is working here (Hold.active); while the page is then not visible, Hold.on() is true: the loops
   * click nothing and do not move to the next keyword, the pill and the tab's title say "paused", and listeners
   * (the status lines) are told. Everything goes on when the page is visible again.
   */
  const Hold = (function () {
    let working = false, on = false, title = null;
    const listeners = [];
    const update = function () {
      const want = working && document.visibilityState !== 'visible';
      if (want === on) return;
      on = want;
      if (on) { title = document.title; document.title = '(' + i18n('PillPaused') + ') ' + title; }
      else if (title !== null) { if (document.title.indexOf('(' + i18n('PillPaused') + ') ') === 0) document.title = title; title = null; }
      Pill.hold(on);
      listeners.forEach(cb => { try { cb(on); } catch (e) { } });
    };
    document.addEventListener('visibilitychange', update);
    return {
      active: function (flag) { working = !!flag; update(); },
      on: function () { update(); Pill.hold(on); return on; },   // the pill may have been redrawn by a step since
      onChange: function (cb) { listeners.push(cb); }
    };
  })();

  /**
   * The Rank Tracker on the Google page (4.1.0; in 4.0.0 "SERP snapshots"): track this keyword, record a check of
   * its first results page, compare the page with an earlier check. A tracked keyword is recorded by itself when it
   * is searched (the setting on the Rank Tracker page), and this is also the tab's part of "Check all keywords": the
   * run names a tab and a keyword; the tab records the check, waits the pause and moves to the next keyword.
   * The background owns the data (js/RankStore.js, rank.* messages).
   */
  const Rank = (function () {
    let list = [];
    let state = null;
    let tabId = null;
    let stepTimer = null;

    const send = (cmd, data) => new Promise(resolve => {
      try {
        chrome.runtime.sendMessage({ cmd: cmd, data: data }, res => {
          if (chrome.runtime.lastError) resolve(null);
          else resolve(res);
        });
      } catch (e) { resolve(null); }
    });

    const params = function () {
      try { return new URL(document.location.href).searchParams; } catch (e) { return new URLSearchParams(''); }
    };
    const keyword = function () {
      const p = params();
      return { host: document.location.hostname, query: $.trim(getQuery()), gl: p.get('gl') || '', hl: p.get('hl') || '' };
    };
    const key = function () {
      const k = keyword();
      return [k.host, k.query.toLowerCase().replace(/\s+/g, ' '), k.gl.toLowerCase(), k.hl.toLowerCase()].join('|');
    };
    // a check is the FIRST results page of the plain web search: page 2 would number its results from 1 again
    const firstPage = function () {
      const p = params();
      return !(parseInt(p.get('start'), 10) > 0) && !p.get('tbm') && (!p.get('udm') || p.get('udm') === '14');
    };
    const tracked = () => !!(state && state.keywords.some(k => k.key === key()));

    const normalizeUrl = url => String(url || '').replace(/#.*$/, '').replace(/\/$/, '').toLowerCase();

    const currentResults = () => (pageResults.organic || []).filter(r => r.url).map((r, i) => ({ position: i + 1, url: r.url, title: r.title || '' }));

    const featureCounts = function () {
      const counts = {};
      order.forEach(item => { counts[item.key] = (pageResults[item.key] || []).length; });
      counts.ai_overview_found = !!pageResults.ai_overview_found;
      return counts;
    };

    const $root = () => $(Prefix.id('serp-widget-snapshots'));

    const dateText = ts => {
      const d = new Date(ts);
      const pad = n => String(n).padStart(2, '0');
      return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    };

    const render = function () {
      if (!$root()[0]) return;
      const prefix = Prefix.get('serp-widget');
      const options = list.map(s => `<option value="${s.id}">${dateText(s.timestamp)} (${s.count})</option>`).join('');
      const html = [
        `<div class="${prefix}-snapshots-row">`,
        `<span class="${prefix}-snapshots-title">${i18n('RankTracker')}</span>`,
        helpIcon(i18n('RankPanelHelp')),
        `<a href="#" class="${prefix}-rank-open">${i18n('RankOpenPage')}</a>`,
        `</div>`,
        `<div class="${prefix}-snapshots-row">`,
        `<button class="${prefix}-btn ${prefix}-snapshot-save">${i18n(tracked() ? 'RankCheckNow' : 'RankTrackKeyword')}</button>`,
        list.length ? `<select class="${prefix}-select ${prefix}-snapshot-select">${options}</select>` : '',
        list.length ? `<button class="${prefix}-btn ${prefix}-snapshot-compare">${i18n('CompareSnapshot')}</button>` : '',
        `</div>`,
        `<div class="${prefix}-snapshot-status"></div>`,
        `<div class="${prefix}-snapshot-diff"></div>`
      ].join('');
      const $el = $root().html(html).removeClass(Prefix.get('hidden'));
      $el.find(`.${prefix}-snapshot-save`).click(e => { e.preventDefault(); save(true); });
      $el.find(`.${prefix}-snapshot-compare`).click(e => { e.preventDefault(); compare(parseInt($el.find(`.${prefix}-snapshot-select`).val(), 10)); });
      $el.find(`.${prefix}-rank-open`).click(e => { e.preventDefault(); chrome.runtime.sendMessage({ cmd: 'new_tab', data: chrome.runtime.getURL('html/ranktracker.html') }); });
    };

    const status = text => $root().find(Prefix.cc('serp-widget-snapshot-status')).text(text);

    const refresh = () => Promise.all([send('rank.state'), send('rank.check.list', { key: key() })]).then(res => {
      state = res[0] || state;
      list = Array.isArray(res[1]) ? res[1] : [];
      render();
    });

    // byUser: the button (the keyword is added when it is new); otherwise only a tracked keyword is recorded
    const save = function (byUser) {
      if (!isGoogleSignedIn()) { if (byUser) lockedNotice(); return Promise.resolve(null); }
      if (!firstPage()) { if (byUser) status(i18n('RankFirstPageOnly')); return Promise.resolve(null); }
      processPage();
      const results = currentResults();
      if (!results.length) { if (byUser) status(i18n('NoOrganicResults')); return Promise.resolve(null); }
      const k = keyword();
      return send('rank.check.save', { query: k.query, host: k.host, gl: k.gl, hl: k.hl, results: results, features: featureCounts(), track: !!byUser }).then(res => {
        return refresh().then(() => {
          if (res && res.ok) status(i18n('RankCheckSaved'));
          else if (res && res.reason === 'limit' && byUser) status(i18n('RankKeywordLimit', [String(res.limit)]));
          return res;
        });
      });
    };


    const diffRows = function (prev, current) {
      const prevByUrl = {};
      (prev.results || []).forEach(r => { prevByUrl[normalizeUrl(r.url)] = r; });
      const seen = {};
      const rows = current.map(r => {
        const before = prevByUrl[normalizeUrl(r.url)];
        if (before) seen[normalizeUrl(r.url)] = true;
        let change = 'new', changeText = i18n('ChangeNew'), previous = '';
        if (before) {
          previous = before.position;
          if (before.position === r.position) { change = 'same'; changeText = i18n('ChangeSame'); }
          else if (before.position > r.position) { change = 'up'; changeText = i18n('ChangeUp', [String(before.position - r.position)]); }
          else { change = 'down'; changeText = i18n('ChangeDown', [String(r.position - before.position)]); }
        }
        return { position: r.position, url: r.url, title: r.title, change: change, changeText: changeText, previous: previous };
      });
      (prev.results || []).forEach(r => {
        if (!seen[normalizeUrl(r.url)]) rows.push({ position: '', url: r.url, title: r.title, change: 'dropped', changeText: i18n('ChangeDropped', [String(r.position)]), previous: r.position });
      });
      return rows;
    };

    const compare = function (id) {
      if (!id) return;
      if (!isGoogleSignedIn()) { lockedNotice(); return; }
      send('rank.check.get', { id: id }).then(prev => {
        if (!prev) { status(i18n('NoSnapshots')); return; }
        processPage();
        const rows = diffRows(prev, currentResults());
        const prefix = Prefix.get('serp-widget');
        const esc = s => String(s === undefined || s === null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
        const host = url => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch (e) { return url; } };
        let html = `<div class="${prefix}-snapshot-diff-title">${i18n('ComparedWith', [dateText(prev.timestamp)])}</div>`;
        // owner 2026-11-13: a narrow # column, the whole domain, arrows instead of words (as on the Rank Tracker page)
        const sign = r => {
          if (r.change === 'up') return '&#9650; ' + (r.previous - r.position);
          if (r.change === 'down') return '&#9660; ' + (r.position - r.previous);
          if (r.change === 'new') return `<span title="${esc(i18n('RankNewTip'))}">+</span>`;
          if (r.change === 'dropped') return `<span title="${esc(i18n('RankGoneTip', [String(r.previous)]))}">&times;</span>`;
          return '-';
        };
        html += `<table><colgroup><col class="${prefix}-col-pos"><col><col class="${prefix}-col-change"></colgroup><tr><th>#</th><th>${i18n('Site')}</th><th>${i18n('Change')}</th></tr>`;
        rows.forEach(r => {
          html += `<tr class="${prefix}-change-${r.change}"><td>${r.position === '' ? '-' : esc(r.position)}</td><td title="${esc(r.url)}">${esc(host(r.url))}</td><td>${sign(r)}</td></tr>`;
        });
        html += `</table><div class="${Prefix.get('serp-widget-table-buttons')}"><button class="${prefix}-btn ${prefix}-snapshot-download">${i18n('DownloadComparison')}</button></div>`;
        const $diff = $root().find(Prefix.cc('serp-widget-snapshot-diff')).html(html);
        $diff.find(`.${prefix}-snapshot-download`).click(e => {
          e.preventDefault();
          const csvRows = [[i18n('Position'), i18n('URL'), i18n('Title'), i18n('Change'), i18n('PreviousPosition')]].concat(rows.map(r => [r.position, r.url, r.title, r.changeText, r.previous]));
          const csv = CSV.stringify(csvRows, ',');
          const filename = 'google-serp-comparison-' + getQuery().replace(/\s+/g, '-') + '-' + Helpers.getDate('DD-MM-YYYY') + '.csv';
          Helpers.saveToFile('data:application/csv;charset=utf-8,' + '﻿' + encodeURIComponent(csv), filename);
        });
        status('');
      });
    };

    // a tracked keyword searched by hand is recorded by itself when its results differ from the last check
    const autoSave = function () {
      if (!state || !state.auto || !tracked() || !firstPage() || !isGoogleSignedIn()) return;
      if (!currentResults().length) processPage();   // SM410-017: nothing has read the page when the results widget is off
      const results = currentResults();
      if (!results.length) return;
      const latest = list[0];
      if (!latest) { save(false); return; }
      send('rank.check.get', { id: latest.id }).then(prev => {
        const same = prev && (prev.results || []).length === results.length && prev.results.every((r, i) => normalizeUrl(r.url) === normalizeUrl(results[i].url));
        if (!same) save(false);
      });
    };

    /* ----- "Check all keywords": this tab's part ----- */

    const stopRun = reason => { if (stepTimer) clearTimeout(stepTimer); stepTimer = null; send('rank.run.stop', { reason: typeof reason === 'string' ? reason : '' }); };

    const estimate = run => {
      const ms = run.collectMs || [];
      return ms.length ? ms.reduce((a, b) => a + b, 0) / ms.length : 3500;
    };

    // SM410-015: the end of a run says how many checks were saved when it is not all of them
    const finishedPill = r => Pill.finished(r.keys.length, (r.saved || 0) < r.keys.length ? i18n('PillSavedOf', [String(r.saved || 0), String(r.keys.length)]) : '');

    const waitThenNext = function (run) {
      Pill.wait(run.index, run.keys.length, run.delay * 1000, stopRun);
      stepTimer = setTimeout(() => {
        send('rank.run.step', { runId: run.runId, op: 'next' }).then(res => {
          const r = res && res.run;
          if (r && r.active && res.url) document.location.href = res.url;
          else if (r && !r.active && r.ended === 'done') finishedPill(r);   // the keywords that were left have been deleted meanwhile
        });
      }, Math.max(0, run.delay * 1000 - (Date.now() - run.stepAt)));
    };

    const runHere = function (run) {
      if (!run || run.tabId !== tabId) return false;
      if (!run.active) {
        if (run.ended === 'done' && Date.now() - run.stepAt < 600000) finishedPill(run);
        return false;
      }
      const total = run.keys.length;
      if (run.phase === 'wait') {
        // the page was reloaded during the pause: the keyword before is done, go on from the pause
        waitThenNext(run);
        return true;
      }
      if (run.keys[run.index] !== key()) { Pill.paused(run.index, total, stopRun); return true; }   // the user searched something else in the run's tab
      if (!isGoogleSignedIn()) { stopRun('signedout'); Pill.hide(); return true; }   // no check is possible signed out: the run ends and the Rank Tracker page says why
      Pill.collect(run.index, total, estimate(run), run.delay * 1000, stopRun);
      // the results can take a moment after the script starts: look for them for up to 8 s, then record what is there
      const attempt = tries => {
        processPage();
        const results = currentResults();
        if (!results.length && tries > 0) { stepTimer = setTimeout(() => attempt(tries - 1), 800); return; }
        (results.length && firstPage() ? save(false) : Promise.resolve(null)).then(saved => {
          send('rank.run.step', { runId: run.runId, op: 'checked', index: run.index, saved: !!(saved && saved.ok) }).then(res => {
            const r = res && res.run;
            if (!r) { Pill.hide(); return; }
            if (!r.active) { if (r.ended === 'done') finishedPill(r); else Pill.hide(); return; }
            waitThenNext(r);
          });
        });
      };
      attempt(10);
      return true;
    };

    const onStorage = function (changes, area) {
      if (area !== 'local' || !changes || !changes.rankRun) return;
      const r = changes.rankRun.newValue;
      if (r && r.tabId === tabId && !r.active && r.ended !== 'done') { if (stepTimer) clearTimeout(stepTimer); stepTimer = null; Pill.hide(); }
    };

    const init = function () {
      send('tab.getId').then(res => {
        tabId = res && typeof res.id === 'number' ? res.id : null;
        try { chrome.storage.onChanged.addListener(onStorage); } catch (e) { }
        send('rank.google', { signedIn: isGoogleSignedIn() });   // the Rank Tracker page shows a notice while Google is signed out
        return refresh();
      }).then(() => {
        if (state && runHere(state.run)) return;   // the run records this page itself
        autoSave();
      });
    };

    // as soon as the page is there: the pill of a run this tab is part of (the recording follows in init)
    const early = function () {
      Promise.all([send('tab.getId'), send('rank.state')]).then(res => {
        const run = res[1] && res[1].run;
        if (!run || !run.active || !res[0] || run.tabId !== res[0].id) return;
        if (run.phase === 'collect' && run.keys[run.index] === key() && isGoogleSignedIn()) Pill.collect(run.index, run.keys.length, estimate(run), run.delay * 1000, stopRun);
      });
    };

    // the batch People Also Ask asks before it starts: one automated run at a time
    const runActive = () => send('rank.state').then(st => !!(st && st.run && st.run.active));

    return { init: init, early: early, runActive: runActive };
  })();

  /**
   * Batch PAA: run the People Also Ask export for a list of keywords, one search
   * after another in this tab, with a long pause between searches. Google may
   * still ask for a captcha; the batch state lives in chrome.storage.local so it
   * survives the page loads and can be resumed.
   */
  const BatchPAA = (function () {
    const KEY = 'batchPAA';
    let batch = null;
    let countdown = null;
    let tabId = null;          // this tab's id, asked from the background at init (null when it could not be asked)
    let running = false;       // this tab runs the batch (between run() and the end of its last delayed step)

    const $root = () => $(Prefix.id('serp-widget-batch'));
    const stored = () => Helpers.getStorage([KEY]).then(res => (res && res[KEY]) || null);
    const load = () => stored().then(b => { batch = b; return batch; });
    const myTabId = () => new Promise(resolve => {
      try {
        chrome.runtime.sendMessage({ cmd: 'tab.getId' }, res => { void chrome.runtime.lastError; resolve((res && typeof res.id === 'number') ? res.id : null); });
      } catch (e) { resolve(null); }
    });

    // SM400-023: a run has a stable id and ONE owner tab, and the stored copy is the truth. This tab never writes
    // it: every change is an OPERATION sent to the background (App.js batchOp), which applies it to the latest stored
    // state in one serialized queue (start, progress, takeover, stop), so two tabs' changes cannot interleave and a
    // stale view can never replace newer progress. The answer carries the resulting state; a rejected operation
    // (another run, ended, taken over, a step already applied) cancels the local run and shows the current state.
    // A storage-change listener does the same the moment another tab's operation lands.
    const sameRun = (a, b) => !!(a && b && a.runId && a.runId === b.runId);
    const owns = b => !!(b && b.active && tabId !== null && b.owner === tabId);
    const op = payload => new Promise(resolve => {
      try {
        chrome.runtime.sendMessage({ cmd: 'batch.op', data: payload }, res => { void chrome.runtime.lastError; resolve(res && typeof res === 'object' ? res : { ok: false, reason: 'no-answer', batch: batch }); });
      } catch (e) { resolve({ ok: false, reason: 'no-answer', batch: batch }); }
    });
    // SM400-028: an operation the coordinator could not persist (storage read or write failed, or the background did
    // not answer) changes nothing here: the local copy stays as it is, the user sees the error and can send the same
    // step again (nothing is navigated or dropped meanwhile)
    const unsaved = res => !res.ok && (res.reason === 'storage' || res.reason === 'no-answer');
    const saveError = res => i18n('BatchSaveFailed', [res.error || res.reason || '']);
    // a run is complete when its last step was applied (the coordinator clears `active` at the last keyword); an
    // ended run (End Task) is inactive with keywords left
    const completed = b => !!(b && !b.active && b.keywords && b.index >= b.keywords.length);

    const searchUrl = function (keyword) {
      const url = new URL(document.location.origin + '/search');
      url.searchParams.set('q', keyword);
      try {
        const current = new URL(document.location.href).searchParams;
        ['hl', 'gl', 'uule', 'pws'].forEach(p => { if (current.get(p)) url.searchParams.set(p, current.get(p)); });
      } catch (e) { }
      return url.href;
    };

    let statusShown = '';
    const status = text => { statusShown = text; $root().find(Prefix.cc('serp-widget-batch-status')).text(Hold.on() && running ? i18n('RunHeld') : text); };
    Hold.onChange(on => { if (running) $root().find(Prefix.cc('serp-widget-batch-status')).text(on ? i18n('RunHeld') : statusShown); });

    let loadError = '';   // the stored run could not be read at init: the widget says so instead of offering a new run
    const render = function () {
      const $el = $root();
      if (!$el[0]) return;
      const prefix = Prefix.get('serp-widget');
      if (loadError) {
        $el.html([
          `<div class="${prefix}-snapshots-row"><span class="${prefix}-snapshots-title">${i18n('BatchPAA')}</span>${helpIcon(i18n('BatchPAAWarning'))}</div>`,
          `<div class="${prefix}-snapshot-status ${prefix}-batch-status"></div>`,
          `<div class="${prefix}-snapshots-row ${prefix}-row-center"><button class="${prefix}-btn ${prefix}-batch-reload">${i18n('BatchRetry')}</button></div>`
        ].join('')).removeClass(Prefix.get('hidden'));
        $el.find(`.${prefix}-batch-reload`).click(e => { e.preventDefault(); boot(); });
        status(i18n('BatchLoadFailed', [loadError]));
        return;
      }
      const maxLevel = Math.min(parseInt(settings.vars.googlePAASlvl, 10) || 3, 4);
      let levels = '';
      for (let i = 2; i <= maxLevel; i++) levels += `<option value="${i}">${i18n('PAALevels', [String(i)])}</option>`;
      const active = batch && batch.active;
      const html = [
        `<div class="${prefix}-snapshots-row"><span class="${prefix}-snapshots-title">${i18n('BatchPAA')}</span>${helpIcon(i18n('BatchPAAWarning'))}</div>`,
        active ? '' : `<textarea class="${prefix}-batch-keywords" rows="4" placeholder="${i18n('BatchPAAPlaceholder', [String(limit())])}"></textarea>`,
        active ? '' : `<div class="${prefix}-snapshots-row"><select class="${prefix}-select ${prefix}-batch-level">${levels}</select><select class="${prefix}-select ${prefix}-batch-delay"><option value="15">15 s</option><option value="30" selected>30 s</option><option value="60">60 s</option><option value="120">120 s</option></select><button class="${prefix}-btn ${prefix}-batch-start">${i18n('StartBatch')}</button></div>`,
        active ? '' : `<div class="${prefix}-snapshots-row"><span class="${prefix}-batch-note">${i18n('BatchKeepFront')}</span>${helpIcon(i18n('BatchKeepFrontTip'))}</div>`,
        `<div class="${prefix}-snapshot-status ${prefix}-batch-status"></div>`,
        active ? `<div class="${prefix}-snapshots-row"><button class="${prefix}-btn ${prefix}-batch-resume ${Prefix.get('hidden')}">${i18n('ContinueTask')}</button><button class="${prefix}-btn ${prefix}-batch-retry ${Prefix.get('hidden')}">${i18n('BatchRetry')}</button><button class="${prefix}-btn ${prefix}-batch-stop">${i18n('EndTask')}</button><button class="${prefix}-btn ${prefix}-batch-download">${i18n('DownloadPartial')}</button></div>` :
          ((batch && batch.results && batch.results.length) ? `<div class="${prefix}-snapshots-row ${prefix}-row-center"><button class="${prefix}-btn ${prefix}-batch-download">${i18n('DownloadLastBatch', [String(batch.results.length)])}</button></div>` : '')
      ].join('');
      $el.html(html).removeClass(Prefix.get('hidden'));
      $el.find(`.${prefix}-batch-start`).click(e => { e.preventDefault(); if (!isGoogleSignedIn()) { lockedNotice(); return; } Rank.runActive().then(busy => { if (busy) status(i18n('BatchRankRunning')); else start(); }); });
      $el.find(`.${prefix}-batch-stop`).click(e => { e.preventDefault(); stop(); });
      $el.find(`.${prefix}-batch-download`).click(e => { e.preventDefault(); download(); });
      $el.find(`.${prefix}-batch-resume`).click(e => { e.preventDefault(); resume(); });
      $el.find(`.${prefix}-batch-retry`).click(e => { e.preventDefault(); retry(); });
      if (active && !running) showWaiting();
    };

    // the view of a run this tab does not run: the owner's own tab off the expected query shows "paused, continue";
    // any other tab says the task runs elsewhere; Continue in that other tab is the explicit takeover (the owner tab
    // was closed, or the user wants the run here), End Task ends the actual run through storage
    const showWaiting = function () {
      if (!batch || !batch.active) return;
      if (owns(batch)) { status(i18n('BatchWaiting', [batch.keywords[batch.index]])); Pill.paused(batch.index, batch.keywords.length, stop); }
      else status(i18n('BatchOtherTab'));
      $root().find(Prefix.cc('serp-widget-batch-resume')).removeClass(Prefix.get('hidden'));
    };

    const limit = () => parseInt(settings.vars.batchPAALimit, 10) || 100;

    const start = function () {
      const $el = $root();
      const seen = {};
      const keywords = [];
      ($el.find(Prefix.cc('serp-widget-batch-keywords')).val() || '').split(/\r?\n/).forEach(line => {
        const kw = $.trim(line).replace(/\s+/g, ' ');
        const key = kw.toLowerCase();
        if (!kw || seen[key]) return;
        seen[key] = true;
        keywords.push(kw);
      });
      if (!keywords.length) { status(i18n('NoKeywords')); return; }
      const fresh = {
        runId: Date.now().toString(36) + Math.random().toString(36).slice(2, 10),
        keywords: keywords.slice(0, limit()),
        level: parseInt($el.find(Prefix.cc('serp-widget-batch-level')).val(), 10) || 2,
        delay: parseInt($el.find(Prefix.cc('serp-widget-batch-delay')).val(), 10) || 30,
        startedAt: Date.now()
      };
      // a new run replaces whatever run was stored (the coordinator sets owner, index, results): a tab still running
      // the old one sees the new id and stops
      op({ op: 'start', batch: fresh }).then(res => {
        if (unsaved(res)) { status(saveError(res)); return; }   // nothing started: the form keeps the keywords for another try
        if (res && res.reason === 'rank') { status(i18n('BatchRankRunning')); return; }   // "Check all keywords" began in between
        batch = res.batch;
        if (!res.ok || !batch) { render(); return; }
        if ($.trim(getQuery()).toLowerCase() === batch.keywords[0].toLowerCase()) { render(); run(); }
        else document.location.href = searchUrl(batch.keywords[0]);
      });
    };

    // Every delayed step of a run (the wait for the PAA block, the parser's completion, the guard, the countdown)
    // carries the token of the run it belongs to; End Task invalidates the token, so a callback that fires later
    // finds a stale token and does nothing. A new run gets a new token and is untouched by a stopped one.
    let runToken = 0;
    let guard = null;
    const cancelLocal = function () {
      runToken++;
      running = false;
      if (countdown) clearInterval(countdown);
      if (guard) clearTimeout(guard);
      countdown = null;
      guard = null;
      PAAParser.stop();
      Hold.active(false);
      Pill.hide();
    };
    // how long a keyword's questions took in this tab's run so far (the pill's ring fills by it); kept across the
    // run's page loads in the tab's sessionStorage
    const paaTimes = function () {
      try { const v = JSON.parse(window.sessionStorage.getItem('smin-paa-ms') || '[]'); return Array.isArray(v) ? v.filter(n => n > 0) : []; } catch (e) { return []; }
    };
    const paaRecord = function (ms) {
      try { window.sessionStorage.setItem('smin-paa-ms', JSON.stringify(paaTimes().concat([ms]).slice(-8))); } catch (e) { }
    };
    const paaEstimate = function () {
      const t = paaTimes();
      return t.length ? t.reduce((a, b) => a + b, 0) / t.length : 20000;
    };
    const stop = function () {
      cancelLocal();
      if (!batch) return;
      // end the ACTUAL run: the stored run is marked inactive whichever tab runs it (its listener cancels its steps);
      // index and results stay as they are
      op({ op: 'stop', runId: batch.runId }).then(res => {
        if (unsaved(res)) { render(); status(saveError(res)); return; }   // the run is still active in storage: End Task stays
        batch = res.batch;
        render();
      });
    };
    const resume = function () {
      if (!batch || !batch.active) return;
      const go = () => {
        if ($.trim(getQuery()).toLowerCase() === (batch.keywords[batch.index] || '').toLowerCase()) { render(); run(); }
        else document.location.href = searchUrl(batch.keywords[batch.index]);
      };
      if (owns(batch)) { go(); return; }
      if (tabId === null) return;
      // takeover: this tab becomes the owner of the run AS IT IS NOW (latest index and results); the previous owner's
      // listener sees the change and cancels its steps
      op({ op: 'takeover', runId: batch.runId }).then(res => {
        if (unsaved(res)) { status(saveError(res)); return; }   // still a view: Continue stays for another try
        batch = res.batch;
        if (res.ok && owns(batch)) go(); else render();
      });
    };

    const clean = row => row.map(v => (v === undefined || v === null) ? '' : String(v));
    const rows = () => [[i18n('Keyword'), 'PAA Title', 'Parent', 'Text', 'URLs']].concat(((batch && batch.results) || []).map(clean));

    const download = function () {
      const csv = CSV.stringify(rows(), ',', true);   // the lines of an answer and one address per line stay
      const filename = 'google-paa-batch-' + Helpers.getDate('DD-MM-YYYY') + '.csv';
      Helpers.saveToFile('data:application/csv;charset=utf-8,' + '﻿' + encodeURIComponent(csv), filename);
    };

    // The last progress operation ends the run (the coordinator clears `active` at the last keyword). SM400-027: the
    // completed run reaches this tab twice, as the storage change and as the operation's answer, in either order;
    // whichever comes first finishes the run (once per run id), the other finds it finished. Finishing invalidates
    // the run's token like a cancellation, so no later callback of the run does anything.
    let finishedRunId = null;
    const finish = function () {
      if (!batch || finishedRunId === batch.runId) return;
      finishedRunId = batch.runId;
      pending = null;
      runToken++;
      running = false;
      if (countdown) clearInterval(countdown);
      if (guard) clearTimeout(guard);
      countdown = null;
      guard = null;
      Hold.active(false);
      render();
      status(i18n('BatchDone', [String(batch.keywords.length), String(batch.results.length)]));
      Pill.finished(batch.keywords.length, i18n('PillQuestions', [String(batch.results.length)]));
      download();
    };

    // the rows of the keyword just processed go to the coordinator as ONE progress step for the index this tab
    // worked on; it appends them and advances the index, or rejects the step (not the owner any more, run ended or
    // replaced, step already applied after a reload)
    // SM400-028: a step the coordinator could not save is kept here (the operation and the token) and sent again by
    // Retry; the tab stays on its page meanwhile (no countdown, no navigation), nothing is dropped.
    // Round 10: the step is built ONCE (next), with its own id and the index this tab worked on, and Retry sends THAT
    // object again, never a new one from the index of the moment: when the step was saved but its answer lost, the
    // storage change may already have moved the local index on, and a step rebuilt from it would file the old rows
    // under the next keyword. The coordinator knows the id of the last step applied and answers the same step with
    // the saved state (nothing appended twice), so the run goes on from where it really is.
    let pending = null;
    const retry = function () {
      const p = pending;
      if (!p) return;
      pending = null;
      $root().find(Prefix.cc('serp-widget-batch-retry')).addClass(Prefix.get('hidden'));
      if (p.token !== runToken) { render(); return; }   // the run changed meanwhile: show its state
      send(p.token, p.step);
    };
    const next = function (token, rows) {
      if (token !== runToken || !batch || !batch.active) return;
      const stepId = batch.runId + ':' + batch.index + ':' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      send(token, { op: 'progress', runId: batch.runId, index: batch.index, rows: rows, stepId: stepId });
    };
    const send = function (token, step) {
      op(step).then(res => {
        if (token !== runToken) return;
        if (unsaved(res)) {
          pending = { token: token, step: step };
          status(saveError(res));
          $root().find(Prefix.cc('serp-widget-batch-retry')).removeClass(Prefix.get('hidden'));
          return;
        }
        batch = res.batch;
        if (!res.ok || !batch) { cancelLocal(); render(); return; }
        // SM400-029: an inactive answer is a completion only when the last step was applied; an ended run (End Task
        // committed before this answer, its storage change still on the way) is a cancellation here as in the listener
        if (completed(batch)) { finish(); return; }
        if (!batch.active) { cancelLocal(); render(); return; }
        if (countdown) clearInterval(countdown);
        let remaining = batch.delay;
        Pill.wait(batch.index, batch.keywords.length, batch.delay * 1000, stop);
        status(i18n('BatchNextIn', [String(remaining), batch.keywords[batch.index]]));
        countdown = setInterval(() => {
          if (token !== runToken || !batch || !batch.active) { clearInterval(countdown); return; }
          if (remaining > 0) remaining--;
          if (remaining <= 0) {
            if (Hold.on()) return;   // the next search starts when the tab is in front again
            clearInterval(countdown);
            document.location.href = searchUrl(batch.keywords[batch.index]);
            return;
          }
          status(i18n('BatchNextIn', [String(remaining), batch.keywords[batch.index]]));
        }, 1000);
      });
    };

    const run = function () {
      const token = ++runToken;
      running = true;
      Hold.active(true);
      const keyword = batch.keywords[batch.index];
      const t0 = Date.now();
      Pill.note(i18n('PillKeepOpen'), i18n('BatchKeepFrontTip'));
      Pill.collect(batch.index, batch.keywords.length, paaEstimate(), batch.delay * 1000, stop);
      status(i18n('BatchProgress', [String(batch.index + 1), String(batch.keywords.length), keyword]));
      $(Prefix.id('serp-widget-paas-control-buttons')).addClass(Prefix.get('hidden'));
      let finished = false;
      const done = res => {
        if (finished || token !== runToken || !batch || !batch.active) return;
        finished = true;
        if (guard) clearInterval(guard);
        guard = null;
        paaRecord(Date.now() - t0);
        next(token, (res || []).map(row => [keyword].concat(row)));
      };
      // The People Also Ask block can render a few seconds after the page: look for it for up to 6 s before giving up.
      const waitForPAA = tries => {
        if (token !== runToken || !batch || !batch.active) return;
        if (Hold.on()) { setTimeout(() => waitForPAA(tries), 500); return; }   // not in front: the look starts later
        if (document.querySelector('.related-question-pair')) {
          // Never hang on one keyword: stop the parser after two minutes in front (held time is not counted), which
          // ends it through its own loop.
          let worked = 0;
          guard = setInterval(() => {
            if (token !== runToken) { clearInterval(guard); return; }
            if (Hold.on()) return;
            worked += 1000;
            if (worked < 120000) return;
            clearInterval(guard); guard = null;
            PAAParser.stop(); setTimeout(() => done([]), 1000);
          }, 1000);
          runQuestionsParser('level' + batch.level, 'batch', done);
          return;
        }
        if (tries <= 0) { done([]); return; }
        setTimeout(() => waitForPAA(tries - 1), 500);
      };
      waitForPAA(12);
    };

    // another tab's operation changed the stored run: a view follows it; a runner stops when the run was ended,
    // replaced or taken over (its own pending operation is then rejected by the coordinator as well)
    const onStorageChange = function (changes, area) {
      if (area !== 'local' || !changes || !changes[KEY]) return;
      const after = changes[KEY].newValue || null;
      if (running) {
        if (after && sameRun(after, batch) && after.owner === tabId) {
          // this tab's own step landed: progress, or the last step (SM400-027: finish here when the change arrives
          // before the operation's answer); an End Task from another tab (inactive, keywords left) cancels the steps
          batch = after;
          if (completed(after)) finish();
          else if (!after.active) { cancelLocal(); render(); }
          return;
        }
        cancelLocal();
        batch = after;
        render();
        return;
      }
      batch = after;
      if (completed(after) && after.runId === finishedRunId) return;   // the answer finished it already: keep the done status
      render();
    };

    // SM400-028: a stored run that cannot be read is not "no run": the widget shows the error and a Retry instead of
    // the form for a new run (which would replace a run that may well exist)
    const boot = function () {
      return load().then(() => {
        loadError = '';
        render();
        if (!batch || !batch.active) return;
        const current = $.trim(getQuery()).toLowerCase();
        const expected = (batch.keywords[batch.index] || '').toLowerCase();
        // only the owner tab resumes by itself (navigation or reload of the owner); every other tab is a view
        if (current === expected && owns(batch)) run();
        else showWaiting();
      }, err => {
        loadError = String((err && err.message) || err || 'storage');
        render();
      });
    };
    const init = function () {
      if (!$root()[0]) return;
      myTabId().then(id => {
        tabId = id;
        try { chrome.storage.onChanged.addListener(onStorageChange); } catch (e) { }
        boot();
      });
    };

    // as soon as the page is there: the pill of the batch this tab runs, so the first keyword shows "0/N" from the
    // start (the run itself begins when the widget is up; owner 2026-11-13: the count seemed to start at 1)
    const early = function () {
      Promise.all([myTabId(), stored().catch(() => null)]).then(res => {
        const b = res[1];
        if (running || !b || !b.active || res[0] === null || b.owner !== res[0] || !isGoogleSignedIn()) return;
        if ($.trim(getQuery()).toLowerCase() !== (b.keywords[b.index] || '').toLowerCase()) return;
        tabId = res[0];
        if (!batch) batch = b;
        Pill.note(i18n('PillKeepOpen'), i18n('BatchKeepFrontTip'));
        Pill.collect(b.index, b.keywords.length, paaEstimate(), b.delay * 1000, stop);
      });
    };

    return { init: init, early: early };
  })();

  const initSelectorUI = function ($root, settings) {
    // let $status = $(Prefix.id('serp-widget-status'));
    let actionSetting = settings.googleSERPUtilDefaultAction || '';
    actionSetting = actionSetting.replace('organic_', '').replace('ad_', '');
    $root.find(Prefix.cc('serp-widget-select-action')).val(actionSetting);
    $root.find('select').change(function (e) {
      var key = 'googleSERPUtilDefaultAction';
      if (this.classList.contains(Prefix.get('serp-widget-select-target'))) {
        key = 'googleSERPUtilDefaultTarget';
        $(Prefix.id('serp-widget-own-url')).toggleClass(Prefix.get('hidden'), this.value !== 'competitor_table');
      }
      chrome.runtime.sendMessage({
        cmd: 'settings.set',
        data: { key: key, value: this.value }
      });
    });
    $root.find(Prefix.cc('serp-widget-go-btn')).click(function (e) {
            let action = $root.find(Prefix.cc('serp-widget-select-action')).val();
      let target = $root.find(Prefix.cc('serp-widget-select-target')).val();
      // console.log(action, target);
      let urlsOnly = target.indexOf('_urls') !== -1;
      target = target.replace('_urls', '');
      processPage();

      // console.log('[go-btn click] pageResults', pageResults);
      // console.log('[go-btn click] target', target);

      if (!isGoogleSignedIn()) {   // every tool, PAA included: signed out, the PAA answers carry no URL either
        lockedNotice();
        return;
      }
      if (target === 'serp_heading_tags') {
        getAllHeadingTags(action);
      } else if (target === 'competitor_table') {
        getCompetitorTable(action, $root.find(Prefix.id('serp-widget-own-url') + ' input').val());
      } else if (!target.startsWith('paas')) {
        let headers = [i18n('URL'), i18n('Title'), i18n('Description')];
        if (target === 'fresh') headers.push(i18n('Date'));
        if (target === 'faq') headers = [i18n('Question'), i18n('Answer'), i18n('URL')];
        if (target === 'things_to_know') headers = [i18n('Thing'), i18n('Description')];
        if (target === 'ai_overview') headers = [i18n('Type'), i18n('Text'), i18n('URL')];
        if (target === 'related_searches') headers = [i18n('SearchQuery'), i18n('URL')];
        let res = [];
        let resURLs = [];
        let uniqURLs = {};
        // console.log('[go-btn click] pageResults', pageResults);
        let arr = target === 'ai_overview' ? getAIOverviewRows() : pageResults[target];
        if (typeof arr === 'undefined') {
          console.log('Not found', target);
          return;
        }
        arr.map((item) => {
          let row = [item.url, item.title, item.description];
          if (target === 'faq') row = [item.question, item.answer, item.url];
          if (target === 'things_to_know') row = [item.thing, item.description];
          if (target === 'ai_overview') row = [item.type, item.text, item.url];
          if (target === 'related_searches') row = [item.query, item.url];
          if (target === 'fresh') row.push(item.when);
          res.push(row);
          if (item.url) {
            if (target.startsWith('faq')) {
              if (!uniqURLs[item.url]) resURLs.push([item.url]);
            }
            else resURLs.push([item.url]);
            uniqURLs[item.url] = true;
          }
        });
        let date = Helpers.getDate('DD-MM-YYYY');
        let filename = 'google-' + target + '-results-' + getQuery().replace(/\s+/g, '-') + '-' + date + '.csv';
        if (action === 'download') {
          let csv;
          res.unshift(headers);
          let arrRes = res;
          if (urlsOnly) arrRes = resURLs;
          csv = CSV.stringify(arrRes, ',');
          let csvData = 'data:application/csv;charset=utf-8,' + '\ufeff' + encodeURIComponent(csv);
          Helpers.saveToFile(csvData, filename);
          // The URL-only list has no header row.
          statusText(i18n('DownloadedXResults', [urlsOnly ? arrRes.length : Math.max(0, arrRes.length - 1)]));
        } else if (action === 'copy') {
          let csv;
          let count;
          if (urlsOnly) {
            csv = CSV.stringify(resURLs, '\t');
            count = resURLs.length;
          }
          else {
            csv = CSV.stringify(res, '\t');
            count = res.length;
          }
          if (!res.length) csv = ' ';
          clipboardWrite(csv);
          statusText(i18n('CopiedXResults', [count]));
        }
      } else {
        target = target.replace('paas', ''); // "level3", "30", "50"
        $(Prefix.id('serp-widget-paas-control-buttons')).removeClass(Prefix.get('hidden'));
        runQuestionsParser(target, action);
      }
    
    });
    $root.find(Prefix.cc('serp-widget-paas-pause-btn')).click(function (e) {
      if (PAAParser.isPaused()) {
        PAAParser.unpause();
        this.textContent = i18n('PauseTask');
        $(Prefix.id('serp-widget-spinner img')).attr('src', chrome.runtime.getURL('img/loading.gif'));
      }
      else {
        PAAParser.pause();
        this.textContent = i18n('ContinueTask');
        $(Prefix.id('serp-widget-spinner img')).attr('src', chrome.runtime.getURL('img/loading.png'));
      }
    });
    $root.find(Prefix.cc('serp-widget-paas-stop-btn')).click(function (e) {
      PAAParser.stop();
    });
  };

  // A "?" icon whose tooltip is a box inside the widget row (the row is position: relative; a native title
  // tooltip was cut off at the widget's edge on Google's page).
  const helpIcon = function (text) {
    const prefix = Prefix.get('serp-widget');
    return `<span class="${prefix}-help" tabindex="0" aria-label="${escAttr(text)}">?</span><span class="${prefix}-tip">${escAttr(text)}</span>`;
  };
  const escAttr = s => String(s === undefined || s === null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  // Google serves a reduced results page to signed-out visitors, so the features that read the
  // results (snapshots, competitor table, the exports) ask for a Google sign-in first (owner 2026-11-02).
  // The header's account link tells the state: SignOutOptions = signed in, ServiceLogin/signin = signed out.
  const isGoogleSignedIn = function () {
    const links = document.querySelectorAll('a[href*="accounts.google.com"]');
    let signInLink = false;
    for (let i = 0; i < links.length; i++) {
      const href = links[i].getAttribute('href') || '';
      if (/SignOutOptions|\/Logout/i.test(href)) return true;   // a signed-in page carries sign-in links too (other accounts)
      if (/ServiceLogin|\/signin|AccountChooser/i.test(href)) signInLink = true;
    }
    return !signInLink;   // nothing to go by: do not block
  };
  // Signed out, the widget renders in full but locked (every tool, PAA included: owner 2026-11-02): the counts
  // and the option lists show what the tools do, one band under the toolbar says why, every locked action flashes it.
  const googleSignInBand = function () {
    const prefix = Prefix.get('serp-widget');
    const url = 'https://accounts.google.com/ServiceLogin?continue=' + encodeURIComponent(document.location.href);
    return `<div class="${prefix}-signin-band"><a href="${url}">${i18n('SignInToGoogleTools')}</a>${helpIcon(i18n('GoogleSignInNeeded'))}</div>`;
  };
  const lockedNotice = function () {
    const $band = $(Prefix.cc('serp-widget-signin-band'));
    const flash = Prefix.get('serp-widget-flash');
    $band.removeClass(flash);
    setTimeout(() => $band.addClass(flash), 20);
    setTimeout(() => $band.removeClass(flash), 1600);
  };



  const clipboardWrite = Helpers.clipboardWrite;


  const statusText = function (text) {
    $(Prefix.id('serp-widget-status')).html(text).removeClass(Prefix.get('hidden'));
  };


  const textContentRetainSpaces = function (node) {
    switch (node.nodeType) {
      case Node.TEXT_NODE:
        return node.textContent;
      case Node.ELEMENT_NODE:
        const nodeName = node.nodeName.toLowerCase();
        if (nodeName === 'script' || nodeName === 'style') {
          return '';
        }
        if (nodeName === 'a' && node.href && node.href.startsWith('https://www.youtube.com')) {
          return '';
        }
        if (nodeName === 'div' && node.hasAttribute && node.hasAttribute('data-curl')) {
          return '';
        }
        if (node.hasChildNodes()) {
          var res = '';
          var isElement = false;
          for (var i = 0, len = node.childNodes.length; i < len; i++) {
            var child = node.childNodes[i];
            var isPreviousElement = isElement;
            var content = textContentRetainSpaces(child);
            isElement = child.nodeType == Node.ELEMENT_NODE;
            if (isElement && isPreviousElement) {
              res += ' ';
            }
            res += content;
          }
          return res;
        }
        switch (nodeName) {
          case "br": return "\n";
        }
      default:
        return '';
    }
  };


  const processPage = function (params) {
    pageResults.ad = [];
    pageResults.organic = [];
    pageResults.product_ad = [];
    pageResults.local = [];
    pageResults.video = [];
    pageResults.image = [];
    pageResults.fresh = [];
    pageResults.news = [];
    pageResults.what_people_saying = [];
    pageResults.things_to_know = [];
    pageResults.about_entity = [];
    pageResults.ai_overview = [];
    pageResults.ai_overview_text = '';
    pageResults.ai_overview_found = false;
    pageResults.related_searches = [];
    pageResults.discussions = [];
    // pageResults.faq = [];
    // let parentSelector = settings.vars.serp.googleSelectors.parentSelector + ", " + settings.vars.serp.googleSelectors.loadMoreSelector;
    const titleSelector = settings.vars.serp.googleSelectors.titleSelector;
    const adsSelector = settings.vars.serp.googleSelectors.adsSelector;
    // console.log(parentSelector)
    // console.log(adsSelector)
    // if ($(parentSelector).length === 0) parentSelector = titleSelector;
    $(titleSelector).each(function (i, node) {
      const $h = $(node);
      const $a = $h.closest('a');
      const $node = $a.closest('div[data-hveid]');
      if ($h.closest('.related-question-pair')[0]) return;
      if ($h.find('.g')[0]) return;
      if ($h.closest('.g-blk')[0]) return;
      // console.log($node[0]);
      let data = getSERPItemData($h, $a, $node);
      if (data.url && data.url.match(/^https:\/\/www.youtube.com\//)) {
        pageResults.video.push(data);
      }
      pageResults.organic.push(data);
      if (data.when) {
        pageResults.fresh.push(data);
      }
    });
    $(adsSelector).map(function (i, node) {
      let $node = $(node);
      if (node.dataset.pcu) {
        $node = $node.closest('[data-hveid]');
      }
      const data = getAdItemData($node);
      pageResults.ad.push(data);
      // console.log(data);
    });
    processProductAds(pageResults);
    processNews(pageResults);
    processLocalListings(pageResults);
    processVideoItems(pageResults);
    processImageItems(pageResults);
    processWhatPeopleAreSaying(pageResults);
    processAboutEntity(pageResults);
    processThingsToKnow(pageResults);
    processAIOverview(pageResults);
    processRelatedSearches(pageResults);
    processDiscussions(pageResults);
    // console.log(pageResults);
  };

  /**
   * AI Overview
   * Google changes its class names often, so the container selector and the
   * localized "AI Overview" labels can be overridden from vars.php
   * (serp.googleSelectors.aiOverviewSelector / aiOverviewLabels).
   */
  const AI_OVERVIEW_DEFAULTS = {
    selector: '#m-x-content, div[data-attrid="AIOverview"], div[data-async-type="aiOverview"], div[data-async-type="folsrch"], div[id^="folsrch"], div#eKIzJc, div.YzCcne[data-mcpr], div[data-mcp="18"], div[aria-label="AI Overview"], div[data-mlros]',
    labels: ['AI Overview', 'Übersicht mit KI', 'KI-Übersicht', 'Vista creada con IA', 'Aperçu IA', 'Panoramica IA', 'AI-overzicht', 'Przegląd AI', 'Visão geral criada por IA', 'AI-översikt', 'Yapay zeka özeti', 'Tổng quan AI', 'Ringkasan AI']
  };

  const getAIOverviewConfig = function () {
    const sel = ((settings.vars || {}).serp || {}).googleSelectors || {};
    return {
      selector: sel.aiOverviewSelector || AI_OVERVIEW_DEFAULTS.selector,
      labels: (Array.isArray(sel.aiOverviewLabels) && sel.aiOverviewLabels.length) ? sel.aiOverviewLabels : AI_OVERVIEW_DEFAULTS.labels
    };
  };

  const matchesLabel = function (text, labels) {
    const t = $.trim(text || '').toLowerCase();
    if (!t) return false;
    return labels.some(label => String(label).toLowerCase() === t);
  };

  // Climb from a node inside the AI Overview to the block that holds the whole feature.
  const getAIOverviewBlock = function (node) {
    const stopIds = { rso: 1, rcnt: 1, center_col: 1, search: 1, res: 1, botstuff: 1 };
    let el = node;
    while (el && el.parentElement) {
      const parent = el.parentElement;
      if (parent === document.body || stopIds[parent.id] || parent.getAttribute('role') === 'main') break;
      el = parent;
    }
    // A wrapper that holds the whole page is not the AI Overview block.
    if (el && el.textContent.length > 20000) return node;
    return el || node;
  };

  const findAIOverviewNode = function () {
    const config = getAIOverviewConfig();
    let node = null;
    try {
      // Several of the selectors match nested wrappers and hidden follow-up containers: prefer a visible
      // match that holds the "AI Overview" heading, and the innermost (smallest) of those.
      let best = -1;
      $(config.selector).each(function () {
        if ($(this).closest('.related-question-pair')[0]) return;
        const visible = this.getClientRects().length > 0;
        const labelled = $(this).find('[role="heading"], h1, h2, h3').filter(function () { return matchesLabel(this.textContent, config.labels); }).length > 0;
        const score = (visible ? 2 : 0) + (labelled ? 1 : 0);
        if (score > best || (score === best && this.textContent.length < node.textContent.length)) { node = this; best = score; }
      });
    } catch (e) { console.log(e); }
    if (!node) {
      $('#rcnt h1, #rcnt h2, #rcnt h3, #rcnt [role="heading"], #center_col h1, #center_col h2, #center_col [role="heading"]').each(function () {
        if ($(this).closest('.related-question-pair')[0]) return;
        if (matchesLabel(this.textContent, config.labels)) {
          node = this;
          return false;
        }
      });
    }
    if (!node) return null;
    return getAIOverviewBlock(node);
  };

  // Plain text of the overview: one line per block element, without the label,
  // buttons, citation chips and the source list.
  const getAIOverviewText = function (block, labels) {
    const lines = [];
    let current = '';
    const flush = function () {
      const t = current.replace(/\s+/g, ' ').trim();
      if (t && !matchesLabel(t, labels)) lines.push(t);
      current = '';
    };
    const blockTags = /^(p|div|li|ul|ol|h[1-6]|br|tr|table|section|article|blockquote|hr|dd|dt)$/;
    const skipTags = /^(script|style|svg|button|noscript|template|img)$/;
    const walk = function (node) {
      if (node.nodeType === Node.TEXT_NODE) {
        current += node.textContent;
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      const name = node.nodeName.toLowerCase();
      if (skipTags.test(name)) return;
      if (node.getAttribute('role') === 'button' || node.getAttribute('aria-hidden') === 'true') return;
      const style = window.getComputedStyle(node);   // hidden fallbacks ("Can't generate an AI overview right now"); display:contents wrappers are fine
      if (style.display === 'none' || style.visibility === 'hidden') return;
      if (name === 'a') {
        const text = $.trim(node.textContent);
        if (!text) return; // citation chip
        const li = node.closest('li');
        if (li && $.trim(li.textContent) === text) return; // entry in the source list
      }
      const isBlock = blockTags.test(name);
      if (isBlock) flush();
      for (let i = 0, len = node.childNodes.length; i < len; i++) walk(node.childNodes[i]);
      if (isBlock) flush();
    };
    walk(block);
    flush();
    return lines.join('\n');
  };

  const getAIOverviewSources = function (block) {
    const sources = [];
    const seen = {};
    $(block).find('a[href]').each(function () {
      const href = unwrapGoogleRedirect(this.href || '');
      if (!isExternalResultURL(href)) return;
      const $a = $(this);
      let title = $.trim($a.attr('aria-label') || '');
      if (!title) title = $.trim($a.find('[role="heading"]').first().text());
      if (!title) title = $.trim($a.text());
      if (seen[href]) {
        // An inline citation chip has no text; the source list entry for the same URL has the title.
        if (!seen[href].title && title) seen[href].title = title;
        return;
      }
      seen[href] = { url: href, title: title, description: '' };
      sources.push(seen[href]);
    });
    return sources;
  };

  const processAIOverview = (pageResults) => {
    pageResults.ai_overview = [];
    pageResults.ai_overview_text = '';
    pageResults.ai_overview_found = false;
    try {
      const block = findAIOverviewNode();
      if (!block) return;
      const config = getAIOverviewConfig();
      pageResults.ai_overview_found = true;
      pageResults.ai_overview_text = getAIOverviewText(block, config.labels);
      pageResults.ai_overview = getAIOverviewSources(block);
    } catch (e) { console.log(e); }
  };

  // Rows for the export: the overview text first, then one row per cited source.
  const getAIOverviewRows = function () {
    const rows = [];
    if (!pageResults.ai_overview_found) return rows;
    rows.push({ type: i18n('AIOverview'), text: pageResults.ai_overview_text, url: '' });
    (pageResults.ai_overview || []).forEach(item => {
      rows.push({ type: i18n('Source'), text: item.title, url: item.url });
    });
    return rows;
  };

  // The AI Overview often streams in after the page has loaded, so look again a few times.
  const scheduleAIOverviewRecheck = function () {
    [3000, 7000, 12000].forEach(delay => {
      setTimeout(() => {
        const wasFound = pageResults.ai_overview_found;
        const count = (pageResults.ai_overview || []).length;
        processAIOverview(pageResults);
        const changed = wasFound !== pageResults.ai_overview_found || count !== pageResults.ai_overview.length;
        if (changed && settings.googleSERPUtilShowTable) {
          renderBreakdownTable();
        }
      }, delay);
    });
  };

  /**
   * Related searches (bottom of the page) and "Discussions and forums".
   * Both can be re-targeted from vars.php (serp.googleSelectors.relatedSearchesSelector,
   * discussionsSelector, discussionsLabels) without an extension release.
   */
  const RELATED_SEARCHES_DEFAULTS = {
    selector: '#botstuff a[href*="/search?"], #bres a[href*="/search?"], #brs a[href*="/search?"]'
  };

  const DISCUSSIONS_DEFAULTS = {
    selector: '',
    labels: ['Discussions and forums', 'Diskussionen und Foren', 'Debates y foros', 'Discusiones y foros', 'Discussions et forums', 'Discussioni e forum', 'Discussies en forums', 'Dyskusje i fora', 'Discussões e fóruns', 'Diskussioner och forum', 'Tartışmalar ve forumlar', 'Thảo luận và diễn đàn', 'Diskusi dan forum']
  };

  const getGoogleSelectors = function () {
    return ((settings.vars || {}).serp || {}).googleSelectors || {};
  };

  // Google sometimes wraps result links as /url?q=<target>: use the target.
  const unwrapGoogleRedirect = function (href) {
    try {
      const u = new URL(href);
      if (/(^|\.)google\.[a-z.]+$/i.test(u.hostname) && u.pathname === '/url') {
        const t = u.searchParams.get('q') || u.searchParams.get('url');
        if (t && /^https?:\/\//.test(t)) return t;
      }
    } catch (e) { }
    return href;
  };

  // A link to a result page: an outside site, or Google's opaque /goto?url=<token> redirect (signed-out
  // visitors get those since late 2026: the real address is not in the page, only the title is).
  const isExternalResultURL = function (href) {
    if (!/^https?:\/\//.test(href || '')) return false;
    let u;
    try { u = new URL(href); } catch (e) { return false; }
    if (/(^|\.)google\.[a-z.]+$/i.test(u.hostname)) return u.pathname === '/goto' && !!u.searchParams.get('url');
    return !/(^|\.)gstatic\.com$/i.test(u.hostname);
  };

  const processRelatedSearches = (pageResults) => {
    const selector = getGoogleSelectors().relatedSearchesSelector || RELATED_SEARCHES_DEFAULTS.selector;
    const currentQuery = $.trim(getQuery()).toLowerCase();
    const seen = {};
    try {
      $(selector).each(function () {
        const $a = $(this);
        if ($a.closest('.related-question-pair, [role="navigation"]')[0]) return;
        if ((this.id || '').indexOf('pn') === 0) return; // pagination
        if (/^page\b/i.test($a.attr('aria-label') || '')) return;
        let params;
        try { params = new URL(this.href).searchParams; } catch (e) { return; }
        if (!params.get('q') || params.get('start')) return; // "More results" and page links carry start=
        let query = $.trim($a.find('.s75CSd').first().text()) || $.trim($a.text()) || $.trim(params.get('q'));
        if (!query || /^\d+$/.test(query)) return;
        const key = query.toLowerCase();
        if (key === currentQuery || seen[key]) return;
        seen[key] = true;
        pageResults.related_searches.push({ query: query, url: this.href });
      });
    } catch (e) { console.log(e); }
  };

  const findDiscussionsBlock = function () {
    const sel = getGoogleSelectors();
    const selector = typeof sel.discussionsSelector === 'string' ? sel.discussionsSelector : DISCUSSIONS_DEFAULTS.selector;
    const labels = (Array.isArray(sel.discussionsLabels) && sel.discussionsLabels.length) ? sel.discussionsLabels : DISCUSSIONS_DEFAULTS.labels;
    let node = null;
    if (selector) {
      try {
        $(selector).each(function () {
          if ($(this).closest('.related-question-pair')[0]) return;
          node = this;
          return false;
        });
      } catch (e) { console.log(e); }
    }
    if (node) return node;
    let heading = null;
    $('#rso [role="heading"], #rso h2, #rso h3, #center_col [role="heading"], #center_col h2').each(function () {
      if ($(this).closest('.related-question-pair')[0]) return;
      if (matchesLabel(this.textContent, labels)) {
        heading = this;
        return false;
      }
    });
    if (!heading) return null;
    // Climb from the heading until the element holds the forum links.
    const stopIds = { rso: 1, rcnt: 1, center_col: 1, search: 1, res: 1, botstuff: 1 };
    let el = heading;
    while (el && el.parentElement) {
      const hasLinks = $(el).find('a[href]').filter(function () { return isExternalResultURL(this.href); }).length > 0;
      if (hasLinks) return el;
      const parent = el.parentElement;
      if (parent === document.body || stopIds[parent.id] || parent.getAttribute('role') === 'main') return null;
      el = parent;
    }
    return null;
  };

  const processDiscussions = (pageResults) => {
    try {
      const block = findDiscussionsBlock();
      if (!block) return;
      const entries = [];
      const byContainer = [];
      $(block).find('a[href]').each(function () {
        if (!isExternalResultURL(this.href)) return;
        const $a = $(this);
        let title = $.trim($a.find('[role="heading"]').first().text());
        if (!title) title = $.trim($a.attr('aria-label') || '');
        if (!title) title = $.trim($a.text());
        const container = $a.parentsUntil(block, '[data-hveid]').last()[0] || this;
        let entry = null;
        for (let i = 0; i < byContainer.length; i++) {
          if (byContainer[i].container === container) { entry = byContainer[i].entry; break; }
        }
        if (entry) {
          if (!entry.title && title) { entry.title = title; entry.url = this.href; }
          return;
        }
        entry = { url: this.href, title: title, description: '' };
        byContainer.push({ container: container, entry: entry });
        entries.push(entry);
      });
      byContainer.forEach(item => {
        let text = $.trim(textContentRetainSpaces(item.container)).replace(/\s+/g, ' ');
        if (item.entry.title && text.indexOf(item.entry.title) === 0) text = text.slice(item.entry.title.length);
        item.entry.description = $.trim(text);
      });
      pageResults.discussions = entries;
    } catch (e) { console.log(e); }
  };

  const processThingsToKnow = (pageResults) => {
    const $item = $('.JlqpRe.PZPZlf');
    if ($item.length) {
      try {
        $item.each(function () {
          const $thing = $('[jsname="r4nke"]', this);
          const $desc = $('[jsname="VdSJob"]', this);
          if ($thing.length && $desc.length) {
            pageResults.things_to_know.push({
              thing: $thing.text(),
              description: $desc.text()
            });
          }
        });
      } catch (e) { console.log(e); }
    }
  };

  const processAboutEntity = (pageResults) => {
    const $parentNode = $('#wxVGi div[jsname="s2gQvd"]');
    if ($parentNode.length) {
      const $aNodes = $('a', $parentNode);
      if ($aNodes.length) {
        try {
          $aNodes.each(function () {
            const $node = $(this);
            const url = $node.attr('href');
            const title = $node.closest('div').find('[role="heading"]').text();
            pageResults.about_entity.push({
              url: url,
              title: title
            });
          });
        } catch (e) { console.log(e); }
      }
    }
  };

  const processWhatPeopleAreSaying = (pageResults) => {
    const $node = $('div[data-news-doc-id]');
    if ($node.length) {
      try {
        $node.each(function () {
          const $aNodes = $('a.WlydOe', this);
          const url = $aNodes.attr('href');
          const title = $aNodes.find('[role="heading"]').text();
          pageResults.what_people_saying.push({
            url: url,
            title: title
          });
        });
      } catch (e) { console.log(e); }
    }
  };


  const processProductAds = (pageResults) => {
    $('.cu-container .pla-unit').map(function (i, node) {
      const $node = $(node);
      try {
        let a = $node.find('a[target="_blank"]')[0];
        if (!a) return;
        let url = a.href;
        let title = '';
        let $targetEle = $node.find('[role=heading]');
        if (!$targetEle.length) {
          $targetEle = $node.find('g-img');
          if ($targetEle.length) {
            title = $.trim($targetEle.attr('title'));
          }
        } else {
          title = $.trim($targetEle.text());
        }
        pageResults.ad.push({
          url: url,
          title: title
        });
      } catch (e) { console.log(e); }
    });
    $('[data-num-of-products] ul li').map(function (i, node) {
      const $node = $(node);
      let a = $node.find('a[role="button"]')[0];
      if (!a) return;
      let url = ''; //a.href;
      let title = '';
      let $targetEle = $node.find('[role=heading], .SaPmZ');
      if (!$targetEle.length) {
        $targetEle = $node.find('g-img');
        if ($targetEle.length) {
          title = $.trim($targetEle.attr('title'));
        }
      } else {
        title = $.trim($targetEle.text());
      }
      if (title) {
        pageResults.product_ad.push({
          url: url,
          title: title
        });
      }
    });
    $('[data-num-of-products] div[data-gid]').map(function (i, node) {
      const $node = $(node);
      let url = ''; //a.href;
      let title = '';
      let $targetEle = $node.find('[role=heading], .SaPmZ, .gkQHve.SsM98d.RmEs5b.cQPo1d');
      if (!$targetEle.length) {
        $targetEle = $node.find('g-img');
        if ($targetEle.length) {
          title = $.trim($targetEle.attr('title'));
        }
      } else {
        title = $.trim($targetEle.text());
      }
      if (!title) {
        const label = $node.attr('aria-label');
        if (label) {
          title = $.trim(label.split('.  ')[0]);
        }
      }
      if (title) {
        pageResults.product_ad.push({
          url: url,
          title: title
        });
      }
    });
  };


  const processNews = (pageResults) => {
    let $newsNode = $('g-scrolling-carousel [jscontroller=eJCXmc]');
    if ($newsNode[0]) {
      try {
        $newsNode.find('g-inner-card > div').map((i, node) => {
          let $node = $(node);
          let url = $node.find('a[ping]').attr('href');
          let title = $.trim($node.find('[role=heading]').text());
          pageResults.news.push({
            url: url,
            title: title
          });
        });
        return;
      } catch (e) { console.log(e); }
    }
    // new stories
    let hasNews = !!$('g-section-with-header:not(:has(g-scrolling-carousel)) hr[role=presentation]')[0];
    if (hasNews) {
      let nodes = $('g-section-with-header:not(:has(g-scrolling-carousel)) div a');
      nodes.map(function (i, node) {
        let $parent = $(node.parentNode);
        let url = node.href;
        let title = $.trim($parent.find('[role=heading]').text());
        if (!url || !title) return;
        pageResults.news.push({
          url: url,
          title: title
        });
      });
      return;
    } else {
      let nodes = $('g-section-with-header .MkXWrd a');
      nodes.map(function (i, node) {
        let $parent = $(node.parentNode);
        let url = node.href;
        let title = $.trim($parent.find('[role=heading]').text());
        if (!url || !title) return;
        pageResults.news.push({
          url: url,
          title: title
        });
      });
      return;
    }
  };



  const processImageItems = (pageResults) => {
    // mosaic
    $('[jscontroller="IkchZc"] g-img img').map(function (i, node) {
      // let $item = $(node).closest('a');
      let url = node.title;
      let title = node.alt;
      pageResults.image.push({
        url: url,
        title: title
      });
    });
    const $node = $('#iur [data-lpage]');
    if ($node.length) {
      $node.each(function () {
        var $this = $(this);
        let url = $this.attr('data-lpage');
        let title = $this.find('img').attr('alt');
        pageResults.image.push({
          url: url,
          title: title
        });
      });
    } else {
      const ei = $('input[name="ei"]');
      const $node = $('#iur [data-docid]');
      if (ei.length && $node.length) {
        $node.each(function () {
          var $this = $(this);
          if ($this.closest('[data-ni]').length) return;
          let url = $this.find('a[aria-labelledby]').attr('href');
          let title = $this.find(`img[id*='dimg_${ei.val()}_']`).attr('alt');
          pageResults.image.push({
            url: url,
            title: title
          });
        });
      }
    }
    let $imgNode = $('g-scrolling-carousel [jscontroller=xc1DSd]');
    if (!$imgNode[0]) {
      $imgNode = $('g-scrolling-carousel[jscontroller=XjCeUc]');
    }
    if (!$imgNode[0]) {
      $imgNode = $('g-scrolling-carousel[jscontroller=pgCXqb]');
    }
    if (!$imgNode[0]) return;
    try {
      let items = $imgNode.find('[jscontroller="E2Spzb"] g-img img, [jscontroller="E19wJb"] g-inner-card img').map((i, node) => {
        let $node = $(node);
        let url = node.title;
        let title = node.alt;
        if (!url) url = $(node).closest('[data-lpage]').attr('data-lpage');
        pageResults.image.push({
          url: url,
          title: title
        });
      });
    } catch (e) { console.log(e); }
  };



  const processVideoItems = (pageResults) => {
    const $suggestedVideo = $('.g-blk [jscontroller=D7eyH]');
    if ($suggestedVideo[0]) {
      try {
        let $urlNode = $('.g-blk .g .r a');
        let url = $urlNode[0].href;
        let title = $($urlNode[0]).find('h3').text();
        pageResults.video.push({
          url: url,
          title: title
        });
      } catch (e) {
        console.log(e);
      }
    }
    const $videoNode = $('g-scrolling-carousel [jscontroller=F8FRnd]');
    if ($videoNode[0]) {
      try {
        let $videoRoot = $videoNode.closest('g-scrolling-carousel');
        $videoRoot.find('[jscontroller=F8FRnd]').each((i, node) => {
          let $node = $(node);
          let url = $node.find('a')[0].href;
          let title = $.trim($node.find('[role=heading]').text());
          pageResults.video.push({
            url: url,
            title: title
          });
        });
      } catch (e) { console.log(e); }
    }
    const $videos = $('[jscontroller="UzbKLd"] [data-is-hero], [jscontroller="UzbKLd"] video-voyager');
    if ($videos.length) {
      $videos.each((i, node) => {
        let $node = $(node);
        let url = $node.find('a')[0].href;
        let title = $.trim($node.find('[role=heading]').text());
        pageResults.video.push({
          url: url,
          title: title
        });
      });
    }
    const $videoParent = $('[data-vid][data-surl]');
    if ($videoParent.length) {
      $videoParent.each((i, node) => {
        let $node = $(node);
        if ($node.closest('.related-question-pair').length) return;
        let url = $node.attr('data-surl');
        const $title = $node.find('[role=heading] .y05Tsc.tNxQIb.ynAwRc.OSrXXb');
        if ($title.length) {
          let title = $.trim($title.text());
          pageResults.video.push({
            url: url,
            title: title
          });
        }
      });
    }
  };


  const processLocalListings = (pageResults) => {
    // old
    let $localListingMapNode = $('.vk_c [jscontroller=WS2nkd] g-img');
    if (!$localListingMapNode[0]) $localListingMapNode = $('[jscontroller=dmIOCd] g-img');
    if ($localListingMapNode[0]) {
      let $localListingRoot = $localListingMapNode.closest('.vk_c');
      if (!$localListingRoot[0]) $localListingRoot = $('[jscontroller=dmIOCd]');
      $localListingRoot.find('[jscontroller=o5YE5d]').map((i, node) => {
        let $node = $(node);
        try {
          let title = $.trim($node.find('[role=heading] span')[0].textContent);
          let url = $node.find('a[ping]').attr('href') || '';
          pageResults.local.push({ url: url, title: title });
        } catch (e) { console.log(e); }
      });
    }
    // new
    $('[jscontroller="AtSb"]').map(function (i, node) {
      // console.log(node);
      let $node = $(node);
      let title = $.trim($node.find('[role=heading] span')[0].textContent);
      let url = $node.find('a[ping]').attr('href') || '';
      if (title) {
        pageResults.local.push({ url: url, title: title });
      }
    });
  };


  const getSERPItemData = function ($h, $a, $node) {
    let res = {};
    // let titleSelector = settings.vars.serp.googleSelectors.titleSelector;
    let descriptionSelector = settings.vars.serp.googleSelectors.descriptionSelector;
    let ignoreInDescriptionSelector = settings.vars.serp.googleSelectors.ignoreInDescriptionSelector;
    let whenSelector = settings.vars.serp.googleSelectors.whenSelector;
    // const $contentNode = $('div[data-snhf="1"]', $node);
    try {
      if (!$a) {
        $a = $('a', $node);
      }
      res.url = $a.attr('href');
      if (!res.url) {
        res.url = $node.find('a[ping]').first().attr('href');
        if (vendor === 'Firefox') {
          res.url = $node.find('a').first().attr('href');
        }
      }
      if (!res.url) {
        let link = $node.find('g-link');
        if (link[0]) { // e.g. twitter results
          let $link = $(link);
          res.url = $link.find('a').get(0).getAttribute('href');
          // res.title = $.trim($link.text());
        }
      }
      if (!$h) {
        $h = $('a h3', $node);
      }
      res.title = $.trim($h.text());
      // console.log('[getSERPItemData] $node', $node)
      descriptionSelector.forEach(function (ele) {
        if (!res.description) {
          res.description = $node.find(ele + ignoreInDescriptionSelector).text();
        }
      })
      // res.description = $node.find('.s .st').text();
      // if (!res.description) {
      //   res.description = $node.find('[data-snf="nke7rc"] span').text();
      // }
      let $when = $node.find(whenSelector);
      if ($when[0]) {
        let text = $when[0].textContent.replace(/—/, '');
        let date = new Date(text);
        text = text.trim();
        let isValid = !isNaN(date.getTime()) || text.match(/ago/);
        if (isValid) {
          res.when = text;
        }
      }
    } catch (e) {
      console.log(e);
      console.log($node[0]);
    }
    return res;
  };


  const getAdItemData = function ($node) {
    let res = {};
    try {
      let $urlNode = $node.find(settings.vars.serp.googleSelectors.adsUrlNodeSelector);
      if ($urlNode[0]) {
        res.url = $urlNode.text();
        res.url = 'https://' + res.url.replace(/\/$/, '');
        res.title = $.trim($node.find('h3').text());
        res.description = $node.find('.ads-creative').text();
      } else if ($node.find('a[data-pcu]')[0]) {
        res.url = $node.find('a[data-pcu]')[0].dataset.pcu;
        res.title = $.trim($node.find('a[data-pcu] [role=heading]').text());
        res.description = $.trim($node.find(settings.vars.serp.googleSelectors.adsDescriptionSelector).text());
      }
    } catch (e) {
      console.log(e);
      console.log($node[0]);
    }
    return res;
  };



  const runQuestionsParser = function (target, action, cbDone) {
    let level;
    let clicks;
    let condition;
    PAAParser.reset();
    if (target.startsWith('level')) {
      condition = 'level';
      level = parseInt(target.replace('level', ''));
      PAAParser.setMaxLevel(level);
    }
    else {
      condition = 'clicks';
      PAAParser.setMaxLevel(-1);
      clicks = parseInt(target);
    }

    let $status = $(Prefix.id('serp-widget-status'));
    let found = PAAParser.parse();
    if (!found && !pageQuestions.length) {
      statusText(i18n('googlePAASNoSuggestions'));
      $(Prefix.id('serp-widget-paas-control-buttons')).addClass(Prefix.get('hidden'));
      if (typeof cbDone === 'function') cbDone([]);
      return;
    }
    // The end of the clicking is not the end of the answers (owner 2026-11-14: the last four questions of a keyword had
    // no Text and no URLs): Google writes an AI answer some seconds after its question is opened, and the clicks are
    // faster. So the run waits until every collected question has its answer and the answers stopped growing for
    // 1.5 s, 25 s at most; Stop ends it at once.
    let ending = false;
    let onEnd = () => {
      clearInterval(timer);
      if (ending) return;
      ending = true;
      let started = Date.now();
      let size = -1, stableSince = Date.now();
      // SM410-014: while the run is held the clocks stand, by the time that really passed. A page that is not in
      // front gets its timers late (a second apart, a minute apart, or not at all until it returns), so the hold is
      // measured from the moment it began to the moment it ended (the page is told both), never counted in ticks.
      let heldAt = null, settled = false;
      const mark = on => {
        const t = Date.now();
        if (on && heldAt === null) heldAt = t;
        else if (!on && heldAt !== null) { started += t - heldAt; stableSince += t - heldAt; heldAt = null; }
      };
      Hold.onChange(on => { if (!settled) mark(on); });
      const settle = () => {
        const held = Hold.on() && !PAAParser.isStopped();
        mark(held);
        if (held) { setTimeout(settle, 300); return; }
        PAAParser.parse();
        const missing = pageQuestions.filter(item => !item.text && !(item.urls || []).length).length;
        // SM410-013: an answer that has its source links and no text yet may still be writing: it gets 4 s without
        // growth, not 1.5 s (an answer that never has text costs its keyword 2.5 s, not the whole 25 s)
        const thin = pageQuestions.some(item => !item.text && (item.urls || []).length);
        const now = pageQuestions.reduce((sum, item) => sum + (item.text || '').length + (item.urls || []).length, 0);
        if (now !== size) { size = now; stableSince = Date.now(); }
        const waited = Date.now() - started;
        if (PAAParser.isStopped() || waited >= 25000 || (!missing && Date.now() - stableSince >= (thin ? 4000 : 1500))) { settled = true; finish(); return; }
        setTimeout(settle, 300);
      };
      settle();
    };
    let finish = () => {
      if (typeof cbDone !== 'function') Hold.active(false);   // a batch stays "working" until its last keyword
      // console.log('done', pageQuestions);
      $(Prefix.id('serp-widget-spinner')).addClass(Prefix.get('hidden'));
      $(Prefix.id('serp-widget-paas-control-buttons')).addClass(Prefix.get('hidden'));
      PAAParser.parse();   // a last pass: the answers of the questions opened last
      let headers = ['PAA Title', 'Parent', 'Text', 'URLs'];
      let res = [];
      let arr = pageQuestions;
      arr.map((item) => {
        let question = item.question.replace(/^\d+\. /, '');
        let parentQuestion = item.parentQuestion.replace(/^\d+\. /, '');
        res.push([question, parentQuestion, item.text, (item.urls || []).join('\n')]);   // every link of the answer, one per line
      });
      if (typeof cbDone === 'function') {
        cbDone(res);
        return;
      }
      if (action === 'download') {
        res.unshift(headers);
        let csv = CSV.stringify(res, ',', true);
        let date = Helpers.getDate('DD-MM-YYYY');
        let levelStr = level ? 'level' + level : '';
        let filename = 'google-paa-' + getQuery().replace(/\s+/g, '-') + '-' + levelStr + '-' + date + '.csv';
        var csvData = 'data:application/csv;charset=utf-8,' + '\ufeff' + encodeURIComponent(csv);
        Helpers.saveToFile(csvData, filename);
        let len = res.length - 1;
        statusText(i18n('XPAAsDownloaded', [len]));
      }
      else if (action === 'copy') {
        clipboardWrite(CSV.stringify(res, '\t', true));
        statusText(i18n('CopiedXResults', [arr.length]));
      }
      $(Prefix.id('serp-widget-paa-tree')).removeClass(Prefix.get('hidden'));
    };
    $(Prefix.id('serp-widget-spinner')).removeClass(Prefix.get('hidden'));
    Hold.active(true);
    let timer = setInterval(() => {
      if (PAAParser.isStopped()) {
        onEnd();
        return;
      }
      if (PAAParser.isPaused()) return;
      if (Hold.on()) { statusText(i18n('RunHeld')); return; }   // the tab is not in front: nothing is clicked
      let count = PAAParser.getClickCount();
      if (condition === 'clicks' && count >= clicks) {
        onEnd();
        return;
      }
      if (condition === 'clicks') {
        let percent = Math.floor((count / clicks) * 100);
        statusText(i18n('PercentDone', [percent]));
      }
      else if (condition === 'level') {
        statusText(count + ' clicks');
      }
      PAAParser.parse();
      PAAParser.click(onEnd);
    }, 200);
  };


  const order = [
    { name: 'AIOverviewSources', key: 'ai_overview', allUrls: `${i18n('AllAIOverviewURLs')}`, allResults: `${i18n('AllAIOverviewResults')}` },
    { name: 'OrganicResults', key: 'organic', allUrls: `${i18n('AllOrganicURLs')}`, allResults: `${i18n('AllOrganicResults')}` },
    { name: 'AdResults', key: 'ad', allUrls: `${i18n('AllAdURLs')}`, allResults: `${i18n('AllAdResults')}` },
    { name: 'ProductListings', key: 'product_ad', allUrls: `${i18n('AllProductListingURLs')}`, allResults: `${i18n('AllProductListingAds')}` },
    { name: 'LocalListings', key: 'local', allUrls: `${i18n('AllLocalListingURLs')}`, allResults: `${i18n('AllLocalListings')}` },
    { name: 'VideoListings', key: 'video', allUrls: `${i18n('AllVideoListingURLs')}`, allResults: `${i18n('AllVideoListings')}` },
    { name: 'ImageListings', key: 'image', allUrls: `${i18n('AllImageListingURLs')}`, allResults: `${i18n('AllImageListings')}` },
    { name: 'FreshListings', key: 'fresh', allUrls: `${i18n('AllFreshListingURLs')}`, allResults: `${i18n('AllFreshListings')}` },
    { name: 'NewsListings', key: 'news', allUrls: `${i18n('AllNewsListingURLs')}`, allResults: `${i18n('AllNewsListings')}` },
    { name: 'WhatPeopleAreSaying', key: 'what_people_saying', allUrls: `${i18n('AllWhatPeopleAreSayingURLs')}`, allResults: `${i18n('AllWhatPeopleAreSaying')}` },
    { name: 'ThingsToKnow', key: 'things_to_know', allResults: `${i18n('AllThingsToKnow')}` },
    { name: 'AboutEntity', key: 'about_entity', allUrls: `${i18n('AllAboutEntityURLs')}`, allResults: `${i18n('AllAboutEntity')}` },
    { name: 'DiscussionsAndForums', key: 'discussions', allUrls: `${i18n('AllDiscussionsAndForumsURLs')}`, allResults: `${i18n('AllDiscussionsAndForums')}` },
    { name: 'RelatedSearches', key: 'related_searches', allResults: `${i18n('AllRelatedSearches')}` },
    // { name: 'FAQData', key: 'faq', allUrls: `${i18n('FAQURLs')}`, allResults: `${i18n('FAQData')}` }
  ];

  const renderBreakdownTable = () => {
    let $root = $(Prefix.id('serp-widget-table'));
    let $table = $('<table>');
    let query = getQuery();
    let res = [[i18n('SearchQuery'), query]];
    const aiFlag = pageResults.ai_overview_found ? i18n('Yes') : i18n('No');
    $table.append(`<tr><td>${i18n('AIOverviewTriggered')}</td><td class="smin-text-right"><span class="${Prefix.get('serp-widget-badge')}">${aiFlag}</span></td></tr>`);
    res.push([i18n('AIOverviewTriggered'), aiFlag]);
    const $selectTarget = $(Prefix.id('serp-widget')).find(Prefix.cc('serp-widget-select-target'));
    const dynClass = Prefix.get('serp-widget-dyn-option');
    $selectTarget.find('.' + dynClass).remove(); // the table is rendered again on scroll
    const options = [];
    order.map(item => {
      let count = (pageResults[item.key] || []).length;
      let show = count > 0 || (item.key === 'ai_overview' && pageResults.ai_overview_found);
      if (show) {
        let tr = `<tr><td>${i18n(item.name)}</td><td class="smin-text-right"><span class="${Prefix.get('serp-widget-badge')}">${count}</span></td></tr>`;
        if (item.allUrls) options.push(`<option class="${dynClass}" value="${item.key}_urls">${item.allUrls}</option>`);
        options.push(`<option class="${dynClass}" value="${item.key}">${item.allResults}</option>`);
        $table.append(tr);
        res.push([i18n(item.name), count]);
      }
    });
    $selectTarget.prepend(options.join(''));
    $selectTarget.val(settings.googleSERPUtilDefaultTarget);
    $(Prefix.id('serp-widget-own-url')).toggleClass(Prefix.get('hidden'), $selectTarget.val() !== 'competitor_table');
    $root.html($table);
    $root.append(`<div class="${Prefix.get('serp-widget-table-buttons')}"><button id="${Prefix.get('serp-widget-table-download-btn')}" class="${Prefix.get('serp-widget')}-btn">${i18n("DownloadThisData")}</button></div>`);
    $root.find(Prefix.id('serp-widget-table-download-btn')).click((e) => {
      e.preventDefault();
            let date = Helpers.getDate('DD-MM-YYYY');
      let filename = 'google-results-' + query.replace(/\s+/g, '-') + '-' + date + '.csv';
      let csv = CSV.stringify(res, ',');
      let csvData = 'data:application/csv;charset=utf-8,' + '\ufeff' + encodeURIComponent(csv);
      Helpers.saveToFile(csvData, filename);
    
    });
  };


  var getQuery = function () {
    var query = getURLParameter('q', true);
    if (!query) query = getURLParameter('q');
    if (!query) query = '';
    return query;
  };


  var getURLParameter = function (sParam, useHash) {
    var qs = window.location.search.substring(1);
    if (useHash) qs = window.location.hash.substring(1);
    qs = qs.split('+').join(' ');
    var params = {},
      tokens,
      re = /[?&]?([^=]+)=([^&]*)/g;
    while (tokens = re.exec(qs)) {
      params[decodeURIComponent(tokens[1])] = decodeURIComponent(tokens[2]);
    }
    return params[sParam];
  };


  /**
   * PAAParser
   */

  const PAAParser = (function () {

    const parentByQuestion = {};
    let lastQuestion = '';
    let levelByQuestion = {};
    let maxLevel;
    let waiting = false;
    let watchdog;
    const processedQuestions = [];
    const uniqueQuestions = {};
    let questionsCount = 0;
    let clickCount = 0;
    let paused = false;
    let stopped = false;


    let init = params => {
      if (params.query) lastQuestion = params.query;
      levelByQuestion = {};
      levelByQuestion[params.query] = 0;
      questionsCount = 0;
      clickCount = 0;
      if (watchdog) clearTimeout(watchdog);
    };


    let setMaxLevel = level => {
      maxLevel = level;
    };


    let click = function (onEnd, index) {
      paused = false;
      stopped = false;
      if (waiting) {
        // console.log('no click, waiting', lastQuestion);
        return false;
      }
      let $main = $('#res');
      if(!$main[0]) $main = $('#rso');
      let $node = $('.related-question-pair div[aria-controls][role=button][aria-expanded="false"]', $main);
      if (!index) index = 0;
      let node = $node[index];
      if (node) {
        lastQuestion = $($(node).find('div[id]')[0]).text();
        if (!lastQuestion) lastQuestion = $(node).find('div > span > span').text();
        let pair = $node.closest('.related-question-pair')[0];
        let $root = $('.related-question-pair').parent().closest('[jscontroller]');
        let allPairs = $root.find('.related-question-pair');
        let pairIndex = allPairs.index(pair);
        lastQuestion = pairIndex + '. ' + lastQuestion;
        // if (uniqueQuestions[lastQuestion] > 1) {
        //   console.log('non unique, ignore', index);
        //   click(onEnd, index + 1);
        //   return;
        // }
        waiting = true;
        watchdog = setTimeout(function () {
          waiting = false;
        }, 3000);
        // 4.1.0 (owner 2026-11-13): the questions of the last level are opened too, because Google loads a question's
        // answer only when it is opened; the questions those openings add (one level deeper) are not collected
        if (maxLevel > 0 && levelByQuestion[lastQuestion] > maxLevel) {
          waiting = false;
          clearTimeout(watchdog);
          console.log('Stop at maxLevel', maxLevel, lastQuestion, levelByQuestion[lastQuestion]);
          onEnd();
          return false;
        }
        $node[0].click();
        clickCount++;
        return true;
      }
      else {
        waiting = false;
        clearTimeout(watchdog);
        console.log("Can't find question node", index, $node);
        onEnd();
        return false;
      }
    };


    // the answer of one question: the result it quotes (addresses) and its text; fields already found stay
    const processedData = [];
    // a link that leaves Google, without the "scroll to text" fragment; '' for Google's own links
    const outsideLink = function (a) {
      let u;
      try { u = new URL(a.href); } catch (e) { return ''; }
      if (!/^https?:$/.test(u.protocol)) return '';
      if (/(^|\.)google\.[a-z.]+$/.test(u.hostname) || /gstatic\.com$/.test(u.hostname)) return '';
      return a.href.replace(/#:~:text=.*$/, '');
    };
    // An AI answer (owner 2026-11-14: the file had "Related links" as its text and one link): the whole text as shown,
    // a line per paragraph, heading and bullet, without the source chips (buttons), the sources carousel and the hidden
    // panels (the part under "Show more" is in the page, marked aria-hidden, and is read; a name Google makes clickable
    // is a span with role=button and is read too); and every link of the answer that leaves Google, chips and sources list included, each once.
    const AI_SKIP = 'button, script, style, svg, div[role="button"], [role="list"], [role="dialog"], [role="alert"], [style*="display:none"], [style*="display: none"]';
    const aiAnswer = function (root) {
      let out = '';
      const walk = function (node) {
        if (node.nodeType === Node.TEXT_NODE) { out += node.textContent; return; }
        if (node.nodeType !== Node.ELEMENT_NODE || node.matches(AI_SKIP)) return;
        const name = node.nodeName.toLowerCase();
        if (name === 'h3' && !out.trim()) return;   // Google's label for screen readers ("AI Mode replied:")
        // a div inside a span is part of its sentence (Google wraps sentence ends that way), not a new line
        const inSentence = name === 'div' && node.parentNode && /^(span|a|strong|em|b|i|mark)$/i.test(node.parentNode.nodeName);
        const block = !inSentence && (/^(div|p|li|ul|ol|h[1-6]|tr|table|section|br)$/.test(name) || node.getAttribute('role') === 'heading');
        if (block) out += '\n';
        for (let i = 0; i < node.childNodes.length; i++) walk(node.childNodes[i]);
        if (name === 'td' || name === 'th') out += ' | ';
        if (block) out += '\n';
      };
      walk(root);
      const text = out.split('\n').map(l => l.replace(/\s+/g, ' ').replace(/( \| )+$/, '').replace(/ ([.,;:])/g, '$1').trim()).filter(l => l).join('\n');   // no bullet sign: a list item is its own line (owner 2026-11-14: a sign would have to be cleaned out of every paste)
      const urls = [];
      const seen = {};   // one address once, with or without its closing slash
      root.querySelectorAll('a[href]').forEach(a => { const u = outsideLink(a); const k = u.replace(/\/$/, ''); if (u && !seen[k]) { seen[k] = 1; urls.push(u); } });
      return { text: text, urls: urls };
    };
    const fillAnswer = function ($qNode, data) {
      let ai = $qNode.find('[data-subtree="aimc"]')[0] || $qNode.find('[data-attrid="SrpGenSumSummary"]')[0];
      if (ai) {
        // read again on every pass: the answer is written into the page piece by piece, the longest reading is kept
        const got = aiAnswer(ai);
        data.ai = true;
        if (got.text.length >= (data.text || '').length) data.text = got.text;
        data.urls = (data.urls || []).concat(got.urls.filter(u => (data.urls || []).indexOf(u) === -1));
        data.url = data.urls[0] || '';
        return;
      }
      let $gItem = $qNode.find('.g');
      if (!$gItem[0]) $gItem = $qNode.find('[data-g]');
      if ($gItem[0] && !data.url) {
        let found = {};
        try { found = getSERPItemData(null, null, $gItem) || {}; } catch (e) { }
        Object.keys(found).forEach(k => { if (found[k] && !data[k]) data[k] = found[k]; });
      }
      if (!data.url) {
        // no result block in the answer: the first link that leaves Google is the source
        $qNode.find('a[href^="http"]').each(function () {
          let host = '';
          try { host = new URL(this.href).hostname; } catch (e) { return; }
          if (/(^|\.)google\.[a-z.]+$/.test(host) || /gstatic\.com$/.test(host)) return;
          data.url = this.href;
          const $h = $(this).find('h3, [role="heading"]').first();
          if (!data.title) data.title = $.trim($h.length ? $h.text() : $(this).text());
          return false;
        });
      }
      if (data.url) data.urls = [data.url];
      if (!data.text) {
        var $textNode = $qNode.find('.mod');
        if (!$textNode.length) $textNode = $qNode.find('.wDYxhc[data-md]');
        if (!$textNode.length) $textNode = $qNode.find('.scm-c');
        if (!$textNode.length) $textNode = $qNode.find('div[data-attrid="SrpGenSumSummary"]');
        if (!$textNode.length) $textNode = $qNode.find('[data-attrid="wa:/description"], .hgKElc');
        if ($textNode.length) {
          var lines = [];
          for (var n = 0, len = $textNode.length; n < len; n++) lines.push(textContentRetainSpaces($textNode[n]));
          data.text = lines.join('\n').trim();
        }
      }
    };

    const parse = function () {
      const results = [];
      let arrived = 0;
      let $main = $('#res');
      if(!$main[0]) $main = $('#rso');
      let $root = $('.related-question-pair', $main).parent().closest('[jscontroller]');
      $root.find('.related-question-pair').map((i, qNode) => {
        if (processedQuestions[i]) {
          // Google loads a question's answer when the question is opened, after its first sight here: the answer
          // (text, source address and title) is read again on every pass until it is there (4.1.0, owner 2026-11-13:
          // the download had empty Text, URL and URL Title columns)
          const known = processedData[i];
          if (known && (!known.text || !known.url || known.ai)) fillAnswer($(qNode), known);
          return;
        }
        processedQuestions[i] = qNode;
        let $qNode = $(qNode);
        let data = {};
        processedData[i] = data;
        fillAnswer($qNode, data);
        var q = $($qNode.find('[role=button] div[id]')[0]).text();
        if (!q) q = $qNode.attr('data-q') || '';
        data.question = i + '. ' + q;
        if (uniqueQuestions[data.question]) {
          uniqueQuestions[data.question]++;
          // console.log('Duplicate', data.question, parentByQuestion[data.question]);
          data.question = '[duplicate] ' + data.question;
          // return;
        }
        else uniqueQuestions[data.question] = 1;
        data.parentQuestion = lastQuestion;
        data.level = levelByQuestion[lastQuestion] + 1;
        levelByQuestion[data.question] = data.level;
        parentByQuestion[data.question] = lastQuestion;
        arrived++;
        if (maxLevel > 0 && data.level > maxLevel) return;   // deeper than asked: seen, not collected
        results.push(data);
        questionsCount++;
      });
      if (arrived) {
        pageQuestions = pageQuestions.concat(results);
        waiting = false;
        clearTimeout(watchdog);
        // console.log(lastQuestion, '++++ found');
      }
      else {
        // console.log(lastQuestion, '---- not found');
      }
      return results.length;
    };


    let getClickCount = () => {
      return clickCount;
    };

    let pause = () => { paused = true; };
    let unpause = () => { paused = false; };
    let stop = () => { stopped = true; };
    let reset = () => {
      stopped = false;
    };

    let isWaiting = () => { return waiting; };
    let isPaused = () => { return paused; };
    let isStopped = () => { return stopped; };

    return {
      init,
      setMaxLevel,
      click,
      parse,
      getClickCount,
      isStopped,
      stop,
      isPaused,
      pause,
      unpause,
      reset
    };

  })();

  /**
   * =======================
   */

  return {
    init: init
  };

})().init();

