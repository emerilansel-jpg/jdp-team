var Tool = (function(){

  // One way to split a query into words for the treemap, the charts and the breakdowns: lower-cased, punctuation out,
  // letters and digits of EVERY script kept (the old /[^ -\w\s]/ deleted every non-Latin letter, so Russian, Japanese or
  // Arabic properties got empty charts; 2026-11-10 review, M54)
  var tokenizeQuery = function(text){
    return String(text || '').toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, '').split(/\s+/).filter(Boolean);
  };

  var source = 'gwmtoo';

  var observerTarget = '#query,[jsrenderer=Mtipq]';
  var tableSelector = '#query table,[jsrenderer=Mtipq] table:visible';
  var observer = null;

  var xtTableData = [];
  var wordSummary = {};


  var processTableTimer = null;


  // === Treemap config constants ===
  // Maximum number of blocks to show in the treemap
  const TREEMAP_MAX_BLOCKS = 80;
  // Exponent for block size ratio (lower = less aggressive, e.g. 0.5-1)
  const TREEMAP_SIZE_EXPONENT = 0.4;
  // Font sizes for treemap labels
  const TREEMAP_LABEL_FONT_SIZE = 14;
  const TREEMAP_VALUE_FONT_SIZE = 10;
  // 12.0.0 (owner 2026-11-08): the treemap blocks and the bars in the site header's oxblood; the trend bars in the host's muted grey
  const BRAND = '#7a1f1c';
  const BRAND_DARK = '#5e1512';
  const TREND_COLOR = '#5f6368';
  const STOPWORDS = ["i", "me", "my", "myself", "we", "our", "ours", "ourselves", "you", "your", "yours", "yourself", "yourselves", "he", "him", "his", "himself", "she", "her", "hers", "herself", "it", "its", "itself", "they", "them", "their", "theirs", "themselves", "what", "which", "who", "whom", "this", "that", "these", "those", "am", "is", "are", "was", "were", "be", "been", "being", "have", "has", "had", "having", "do", "does", "did", "doing", "a", "an", "the", "and", "but", "if", "or", "because", "as", "until", "while", "of", "at", "by", "for", "with", "about", "against", "between", "into", "through", "during", "before", "after", "above", "below", "to", "from", "up", "down", "in", "out", "on", "off", "over", "under", "again", "further", "then", "once", "here", "there", "when", "where", "why", "how", "all", "any", "both", "each", "few", "more", "most", "other", "some", "such", "no", "nor", "not", "only", "own", "same", "so", "than", "too", "very", "s", "t", "can", "will", "just", "don", "should", "now", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
  const STOPWORDS_SET = new Set(STOPWORDS);


  var init = function(){
    initPage();
  };


  var initPage = function(){
    checkTarget();
    var timer = setInterval(function(){
      var found = checkTarget();
      if (found) clearInterval(timer);
    }, 500);
    initMutationObserver(document.body);
  };


  var checkTarget = function(){
    var $target = $( observerTarget );
    if (!$target.length) return;
    processTable( $(tableSelector).last()[0] );
    return true;
  };


  var initMutationObserver = function( target ){
    if (observer) observer.disconnect();
    observer = new MutationObserver(function(mutations) {
      mutations.forEach(function(mutation) {
        if (mutation.type === 'childList') {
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
      if (node.nodeName === 'C-WIZ') {
        processTable($(tableSelector).last()[0]);
      }
      else if (node.children && node.children[0] && node.children[0].nodeName === 'C-WIZ') {
        processTable($(tableSelector).last()[0]);
      }
    }
  };


  var processTable = function(table) {
    if (!table) return;
    const rootBlocks = Array.from(document.querySelectorAll('c-wiz[jsrenderer="Mtipq"]'));
    const visibleBlock = rootBlocks.find(el => el.offsetParent !== null);
    const queryTabSelected = isQueryTabSelected();
    if (!queryTabSelected) {
      injectSummaryButton(visibleBlock);
      return;
    }
    // const queryTabSelected = Array.from(visibleBlock.querySelectorAll('[jscontroller="ragstd"][role="tab"][aria-selected="true"]')).find(tab =>
    //   tab.innerText.trim().toLowerCase() === 'queries'
    // );
    // if (!queryTabSelected) {
    //   injectSummaryButton(visibleBlock);
    //   return;
    // }
    $('body').addClass('xt-' + source);
    if (processTableTimer) clearTimeout(processTableTimer);

    const $rows = $(table).find('tbody tr');
    if (!$rows.length) return;

    const keywords = {};
    const wordStats = {};
    xtTableData = [];

    $rows.each(function() {
      const $row = $(this);
      const $firstTd = $row.find('td').eq(0);
      let text = ($firstTd.find('content span[title], .zRhise span[title]').attr('title')
               || $firstTd.data('string-value')
               || $firstTd.find('.PkjLuf').text()
               || '').toString();

      text = text.trim();
      if (!text) return;

      // Get metrics
      const impressions = parseInt($row.find('td[data-label="IMPRESSIONS"]').data('numeric-value')) || 0;
      const clicks = parseInt($row.find('td[data-label="CLICKS"]').data('numeric-value')) || 0;
      const ctr = parseFloat($row.find('td[data-label="CTR"]').data('numeric-value')) || 0;
      const position = parseFloat($row.find('td[data-label="POSITION"]').data('numeric-value')) || 0;

      // Add to xtTableData
      const words = tokenizeQuery(text).filter(word => word.length > 1 && !STOPWORDS_SET.has(word));
      const uniqueWords = new Set(words);
      xtTableData.push({
        q: text,
        clicks,
        impressions,
        ctr,
        position,
        _filteredUniqueWords: uniqueWords
      });

      uniqueWords.forEach(word => {
        if (!wordStats[word]) {
          wordStats[word] = {
            impressions: 0,
            clicks: 0,
            ctrSum: 0,
            positionSum: 0,
            count: 0 // add count property
          };
        }
        wordStats[word].impressions += impressions;
        wordStats[word].clicks += clicks;
        wordStats[word].ctrSum += impressions * ctr;
        wordStats[word].positionSum += impressions * position;
        wordStats[word].count += 1; // increment count for each unique word occurrence per query
      });

      // the cell remembers the query text it was looked up for, not a bare flag: a cell that Search Console reuses for
      // another query is looked up again, and the mark is only set when the request really goes out (reviewer round 1, R28)
      const keyword = Common.cleanKeyword(text);
      if ($firstTd.data('fetch') !== keyword && !$firstTd.is(':hidden')) {
        if (!Object.prototype.hasOwnProperty.call(keywords, keyword)) keywords[keyword] = [];
        keywords[keyword].push($firstTd[0]);
      }
    });

    wordSummary = {};
    for (const [word, stats] of Object.entries(wordStats)) {
      const { impressions, clicks, ctrSum, positionSum } = stats;
      wordSummary[word] = {
        impressions,
        clicks,
        ctr: impressions ? +(ctrSum / impressions).toFixed(2) : 0,
        position: impressions ? +(positionSum / impressions).toFixed(2) : 0,
        count: stats.count || 0
      };
    }


    injectSummaryButton(visibleBlock);

    var plan = Common.getPlan();
    var config = Common.getConfig();
    var hasCredits = Common.hasVolumes();
    if (!hasCredits) return;

    addColumns(table);
    // after a failed lookup the 5 s poll waits before it asks again (reviewer round 1, R28)
    if (Object.keys(keywords).length !== 0 && Date.now() >= lookupRetryAt) {
      markFetch(keywords);
      processKeywords(keywords, table);
    }

    processTableTimer = setTimeout(() => processTable(table), 5000);
  };


  function injectChartContainersInPage(container) {
    if (container.querySelector('#xt-chart-wrapper')) return;

    const main = Array.from(container.querySelectorAll('div[role="main"]')).find(
      el => el.offsetParent !== null
    );
    if (!main) {
      return;
    }

    const firstSection = Array.from(main.children).find(el => el.tagName === 'DIV');
    if (!firstSection) {
      return;
    }


    const newSection = document.createElement('div');
    newSection.className = firstSection.className;
    newSection.id = 'xt-chart-wrapper';

    if (firstSection.nextSibling) {
      main.insertBefore(newSection, firstSection.nextSibling);
    } else {
      main.appendChild(newSection);
    }

    // 12.0.0 (mockup site-search-console): Copy/Export chips in the title row, captions over the bars (they count the queries in
    // each band), the card on the shared sites skin
    newSection.innerHTML = `
      <div class="xt-ke-card">
        <div class="xt-ka-head">
          <h3>
            <img src="${chrome.runtime.getURL('/img/icon24.png')}" width="20" height="20"> Keyword Analytics
          </h3>
          <div class="xt-ka-acts">
            <button class="xt-ke-btn xt-ka-copy" title="Copy the word table to paste into a spreadsheet">${Common.getIcon('copy')} Copy</button>
            <button class="xt-ke-btn xt-ka-export" title="Export the word table as a CSV file">${Common.getIcon('export')} Export</button>
          </div>
        </div>
        <div id="xt-treemap-wrapper">
          <canvas id="chart-treemap" width="600" height="200"></canvas>
        </div>
        <div id="xt-bar-charts">
          <div><div class="xt-ka-cap">Queries by position</div><canvas id="chart-position" width="300" height="200"></canvas></div>
          <div><div class="xt-ka-cap">Queries by CTR band</div><canvas id="chart-ctr" width="300" height="200"></canvas></div>
          <div><div class="xt-ka-cap">Queries by impressions band</div><canvas id="chart-impressions" width="300" height="200"></canvas></div>
        </div>
        <div id="xt-hierarchical-table"></div>
      </div>
    `;
    newSection.querySelector('.xt-ka-copy').addEventListener('click', function(e){ e.preventDefault(); exportWordTable('copy'); });
    newSection.querySelector('.xt-ka-export').addEventListener('click', function(e){ e.preventDefault(); exportWordTable(''); });
  }


  // the word table behind the card (word, clicks, impressions, CTR, position, queries), copied as tab-separated text or saved as CSV
  function exportWordTable(method) {
    var $t = $('<table>');
    $t.append('<tr><th>Word</th><th>Clicks</th><th>Impressions</th><th>CTR</th><th>Position</th><th>Queries</th></tr>');
    Object.entries(wordSummary)
      .sort((a, b) => b[1].clicks - a[1].clicks)
      .forEach(([word, v]) => {
        var $tr = $('<tr>');
        [word, v.clicks, v.impressions, v.ctr, v.position, v.count].forEach(val => { $('<td>').text(val).appendTo($tr); });
        $t.append($tr);
      });
    Common.exportTableToCSV({table: $t, filename: 'search-console-keyword-analytics.csv', method: method});
  }


  var isQueryTabSelected = function(){
    const rootBlocks = Array.from(document.querySelectorAll('c-wiz[jsrenderer="Mtipq"]'));
    const visibleBlock = rootBlocks.find(el => el.offsetParent !== null);
    const firstTab = Array.from(visibleBlock.querySelectorAll('[jscontroller="ragstd"][role="tab"]'))[0];
    const firstSelectedTab = Array.from(visibleBlock.querySelectorAll('[jscontroller="ragstd"][role="tab"][aria-selected="true"]'))[0];
    return firstSelectedTab === firstTab;
  };


  function injectSummaryButton(container) {
    const existing = container.querySelector('#xt-show-charts-btn');
    if (existing) return;

    // Step 1: find element with "Last update:"
    const candidates = Array.from(container.querySelectorAll('div'));
    let target = candidates.find(el =>
      el.textContent.trim().toLowerCase().startsWith('last update')
    );

    if (!target) {
      target = container.querySelector('.oAMBf');
    }
    if (!target) {
      return;
    }

    // Step 2: create the button
    const btn = document.createElement('button');
    btn.id = 'xt-show-charts-btn';
    btn.className = 'xt-show-summary-btn';
    btn.innerHTML = `<img src="${chrome.runtime.getURL('/img/icon16.png')}"> Visualize`;

    // Step 3: inject it before the target
    const wrapper = document.createElement('div');
    wrapper.style.display = 'flex';
    wrapper.style.alignItems = 'center';

    target.parentNode.insertBefore(wrapper, target);
    wrapper.appendChild(btn);
    wrapper.appendChild(target);

    // Step 4: handle click
    btn.addEventListener('click', () => {
      // Check if Queries tab is selected
      // const queryTabSelected = Array.from(container.querySelectorAll('[jscontroller="ragstd"][role="tab"][aria-selected="true"]')).find(tab =>
      //   tab.innerText.trim().toLowerCase() === 'queries'
      // );
      const queryTabSelected = isQueryTabSelected();
      if (!queryTabSelected) {
        // Show error message (simple alert, or you can replace with a styled div if you prefer)
        alert('Please select the Queries tab to use the Visualize feature.');
        return;
      }
      injectChartContainersInPage(container);
      const chartWrapper = container.querySelector('#xt-chart-wrapper');
      renderKeywordCharts(wordSummary, chartWrapper);
      const hierDiv = chartWrapper.querySelector('#xt-hierarchical-table');
      if (hierDiv && xtTableData && xtTableData.length) {
        hierDiv.innerHTML = '';
        injectHierarchicalSmartTables(hierDiv, xtTableData);
      }
    });
  }


  let xtCharts = {};

  function renderKeywordCharts(wordSummary, container) {
    // --- Treemap metric state ---
    if (!container._xtTreemapMetric) container._xtTreemapMetric = 'clicks';
    let treemapMetric = container._xtTreemapMetric;

    // --- Treemap toggle UI ---
    const treemapWrapper = container.querySelector('#xt-treemap-wrapper');
    let treemapToggle = treemapWrapper.querySelector('#xt-treemap-toggle');
    if (!treemapToggle) {
      treemapToggle = document.createElement('div');
      treemapToggle.id = 'xt-treemap-toggle';
      const btnClicks = document.createElement('button');
      btnClicks.textContent = 'Clicks';
      btnClicks.className = 'xt-ke-btn';
      const btnImpr = document.createElement('button');
      btnImpr.textContent = 'Impressions';
      btnImpr.className = 'xt-ke-btn';
      const btnCount = document.createElement('button');
      btnCount.textContent = 'Count';
      btnCount.className = 'xt-ke-btn';
      treemapToggle.appendChild(btnClicks);
      treemapToggle.appendChild(btnImpr);
      treemapToggle.appendChild(btnCount);
      // Insert treemap toggle before the treemap chart, or append if not found
      const chartTreemap = treemapWrapper.querySelector('#chart-treemap');
      if (chartTreemap && chartTreemap.parentNode === treemapWrapper) {
        treemapWrapper.insertBefore(treemapToggle, chartTreemap);
      } else {
        treemapWrapper.appendChild(treemapToggle);
      }
      // Handlers
      function setTreemapMetric(metric) {
        container._xtTreemapMetric = metric;
        btnClicks.classList.toggle('selected', metric === 'clicks');
        btnImpr.classList.toggle('selected', metric === 'impressions');
        btnCount.classList.toggle('selected', metric === 'count');
        renderKeywordCharts(wordSummary, container);
      }
      btnClicks.onclick = () => { setTreemapMetric('clicks'); };
      btnImpr.onclick = () => { setTreemapMetric('impressions'); };
      btnCount.onclick = () => { setTreemapMetric('count'); };
      // Default
      setTreemapMetric('clicks');
      return;
    } else {
      // Set selected state
      const [btnClicks, btnImpr, btnCount] = treemapToggle.querySelectorAll('button');
      btnClicks.classList.toggle('selected', treemapMetric === 'clicks');
      btnImpr.classList.toggle('selected', treemapMetric === 'impressions');
      btnCount.classList.toggle('selected', treemapMetric === 'count');
    }

    // Clear previous Chart.js instances for each chart before creating new ones
    xtCharts = xtCharts || {};
    const getValues = (prop) => Object.values(wordSummary).map(w => w[prop]);

    const binData = (values, bins) => {
      const counts = new Array(bins.length - 1).fill(0);
      values.forEach(v => {
        for (let i = 0; i < bins.length - 1; i++) {
          if (v >= bins[i] && v < bins[i + 1]) {
            counts[i]++;
            break;
          }
        }
      });
      return counts;
    };

    const drawBarChartOnce = (id, labels, data, title) => {
      if (xtCharts[id]) {
        xtCharts[id].destroy();
      }
      xtCharts[id] = new Chart(container.querySelector(`#${id}`), {
        type: 'bar',
        data: {
          labels,
          datasets: [{
            label: title,
            data,
            backgroundColor: BRAND,
            borderRadius: 3,
            barThickness: 20
          }]
        },
        options: {
          scales: {
            y: { type: 'logarithmic', beginAtZero: true, grid: { color: '#e8eaed' }, ticks: { font: { size: 10 }, color: '#5f6368' } },
            x: { grid: { display: false }, ticks: { font: { size: 10 }, color: '#5f6368' } }
          },
          plugins: {
            title: { display: false },   // the caption sits over the canvas (.xt-ka-cap)
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: (ctx) => `Queries: ${ctx.parsed.y.toLocaleString()}`
              },
              backgroundColor: '#000',
              titleColor: '#fff',
              bodyColor: '#fff',
            }
          }
        }
      });
    };

    // Treemap
    if (xtCharts['chart-treemap']) {
      xtCharts['chart-treemap'].destroy();
    }
    // Sort and limit blocks
    let metricKey = treemapMetric;
    let treemapTitle = 'Keyword Treemap';
    if (metricKey === 'clicks') treemapTitle = 'Keyword Clicks Treemap';
    else if (metricKey === 'impressions') treemapTitle = 'Keyword Impressions Treemap';
    else if (metricKey === 'count') treemapTitle = 'Keyword Count Treemap';
    let sortedEntries;
    if (metricKey === 'count') {
      sortedEntries = Object.entries(wordSummary)
        .sort((a, b) => b[1].count - a[1].count)
        .slice(0, TREEMAP_MAX_BLOCKS);
    } else {
      sortedEntries = Object.entries(wordSummary)
        .sort((a, b) => b[1][metricKey] - a[1][metricKey])
        .slice(0, TREEMAP_MAX_BLOCKS);
    }
    const treeData = sortedEntries.map(([word, val]) => ({
      label: word,
      value: Math.pow((metricKey === 'count' ? (val.count || 0) : val[metricKey]), TREEMAP_SIZE_EXPONENT),
      clicks: val.clicks,
      impressions: val.impressions,
      count: val.count || 0
    }));
    xtCharts['chart-treemap'] = new Chart(container.querySelector('#chart-treemap'), {
      type: 'treemap',
      data: {
        datasets: [{
          tree: treeData,
          labels: {
            display: true,
            formatter: (ctx) => {
              const { raw } = ctx;
              let originalValue = 0;
              if (raw._data && raw._data.children && raw._data.children[0]) {
                if (metricKey === 'clicks') originalValue = raw._data.children[0].clicks || 0;
                else if (metricKey === 'impressions') originalValue = raw._data.children[0].impressions || 0;
                else if (metricKey === 'count') originalValue = raw._data.children[0].count || 0;
              }
              const formatted = (typeof originalValue === 'number' && !isNaN(originalValue))
                ? originalValue.toLocaleString()
                : '';
              return [raw.g, formatted];
            },
            color: ['#fff', 'rgba(255,255,255,.85)'],
            font: [
              { size: TREEMAP_LABEL_FONT_SIZE, weight: 'bold' }, // word
              { size: TREEMAP_VALUE_FONT_SIZE, weight: 'normal' } // number
            ]
          },
          key: 'value',
          groups: ['label'],
          backgroundColor: BRAND,
          borderColor: '#fff',
          borderWidth: 2,
          borderRadius: 4,
          hoverBackgroundColor: BRAND_DARK,
        }]
      },
      options: {
        plugins: {
          title: { display: false },   // the selected chip names the metric (mockup); treemapTitle stays for the tooltip readers
          legend: { display: false },
          tooltip: {
            callbacks: {
              title: (ctx) => '',
              label: (ctx) => {
                const raw = ctx.raw;
                let originalValue = 0;
                if (raw._data && raw._data.children && raw._data.children[0]) {
                  if (metricKey === 'clicks') originalValue = raw._data.children[0].clicks || 0;
                  else if (metricKey === 'impressions') originalValue = raw._data.children[0].impressions || 0;
                  else if (metricKey === 'count') originalValue = raw._data.children[0].count || 0;
                }
                return `${raw.g}: ${originalValue.toLocaleString()}`;
              }
            },
            backgroundColor: '#222',
            titleColor: '#fff',
            bodyColor: '#fff',
          }
        }
      }
    });

    // Bar charts (unchanged)
    drawBarChartOnce(
      'chart-position',
      ['1–3', '4–10', '11–20', '21–50', '51+'],
      binData(getValues('position'), [0, 3, 10, 20, 50, 100]),
      'Position'
    );
    drawBarChartOnce(
      'chart-ctr',
      ['0–1%', '1–3%', '3–5%', '5–10%', '10%+'],
      binData(getValues('ctr'), [0, 1, 3, 5, 10, 100]),
      'CTR (%)'
    );
    drawBarChartOnce(
      'chart-impressions',
      ['0–10', '10–100', '100–1K', '1K–10K', '10K–100K', '100K+'],
      binData(getValues('impressions'), [0, 10, 100, 1000, 10000, 100000, 1000000]),
      'Impressions'
    );
  }


  // The header and the rows are prepared independently: paging or filtering replaces the body rows and keeps the header
  // we already augmented, so "the header has our columns" says nothing about a row (reviewer round 1, R03)
  var addColumns = function( table ){
    var $table = $(table);
    var metricsNumber = Common.getMetricsNumber();
    if (!$table.find('thead .xt-col')[0]) {
      var country = Common.getCountry();
      if (country) country = ' (' + country + ')';
      var metricsList = Starter.getSettings().metricsList;
      var $target = $table.find('thead th:nth-child(1)');
      if (metricsList.trend) {
        $target.after('<th class="xt-col XgRaPc sbEvHd">Trend' + country + '</td>');
      }
      if (metricsList.comp) {
        $target.after('<th class="xt-col XgRaPc sbEvHd">Comp' + country + '</td>');
      }
      if (metricsList.cpc) {
        $target.after('<th class="xt-col XgRaPc sbEvHd">CPC' + country + '</td>');
      }
      if (metricsList.vol) {
        $target.after('<th class="xt-col XgRaPc sbEvHd">Vol' + country + '</td>');
      }
      $target.next('.xt-col').addClass('xt-col-first');   // 12.0.0: the first of our columns (no label, no rule on Search Console: owner 2026-11-08)
    }
    $table.find('tbody tr').each(function(){
      ensureRowCells($(this).children('td').first(), metricsNumber);
    });
  };


  // the row's own cells (.xt-gwmtoo-cell), created when the row has fewer than the enabled metrics; the figures are only
  // ever written into these, never into a sibling Google put there (reviewer round 1, R03)
  var ensureRowCells = function( $firstTd, metricsNumber ){
    if (!$firstTd[0]) return $();
    var $cells = $firstTd.parent().children('td.xt-gwmtoo-cell');
    if ($cells.length < metricsNumber) {
      for (var i = $cells.length; i < metricsNumber; i++) {
        ($cells.length ? $cells.last() : $firstTd).after('<td class="xt-gwmtoo-cell sbEvHd"></td>');
      }
      $cells = $firstTd.parent().children('td.xt-gwmtoo-cell');
    }
    $cells.first().addClass('xt-col-first');
    return $cells;
  };


  // Lookup state of a first cell = the query text the request went out for (reviewer round 1, R28)
  var lookupRetryAt = 0;
  var lookupFailures = 0;

  var markFetch = function( keywords ){
    for (var keyword in keywords) {
      keywords[keyword].forEach(function(td){
        var $td = $(td);
        if ($td.data('fetch') !== undefined) {
          // the cell showed another query before: its star and figures belong to that one
          $td.find('.xt-star, .xt-keg').remove();
          $td.parent().children('td.xt-gwmtoo-cell').empty().removeClass('xt-highlight').css('background', '');
        }
        $td.data('fetch', keyword);
      });
    }
  };

  // a failed request gives its cells back to the poll; list = the keywords of the failed batch
  var releaseFetch = function( keywords, list ){
    (list || Object.keys(keywords)).forEach(function(keyword){
      if (!Object.prototype.hasOwnProperty.call(keywords, keyword)) return;
      keywords[keyword].forEach(function(td){
        if ($(td).data('fetch') === keyword) $(td).removeData('fetch');
      });
    });
  };


  // Is this an answer with rows to read? (reviewer round 2, R2-03) The host's standard error is
  // {error: true, data: '<message>'}: the error flag is read first, and the data must be a collection (a string has
  // enumerable indexes, which the round-one test took for rows). The one error that is rendered is the local
  // NOCREDITS answer, which carries a "-" row per keyword (as an array) and must not be asked again.
  var isRow = function( item ){
    return !!item && typeof item === 'object' && typeof item.keyword === 'string';
  };

  var isAnswer = function( json ){
    if (!json || typeof json !== 'object') return false;
    if (json.error && json.error_code !== 'NOCREDITS') return false;
    return !!json.data && typeof json.data === 'object';
  };

  var lookupFailed = function( keywords, list ){
    releaseFetch(keywords, list);
    lookupFailures++;
    lookupRetryAt = Date.now() + Math.min(5000 * Math.pow(2, lookupFailures - 1), 300000);
  };

  // a keyword that a proper answer left without a row is asked again at the next poll, but not for ever: three
  // answers without it and the cell keeps its mark (R2-03)
  var LOOKUP_MISSES_MAX = 3;
  var lookupMisses = {};


  var processKeywords = function( keywords, table ){
    Common.processKeywords({
        keywords: Object.keys( keywords ),
        tableNode: table,
        src: source
      },
      function(json, list){
        // an error or no answer (network, sign-in, 429, server): the cells are free for the next poll, which backs off
        // from 5 s up to 5 min while the failures last (reviewer round 1, R28)
        if (!isAnswer(json)) {
          lookupFailed(keywords, list);
          return;
        }
        lookupFailures = 0;
        lookupRetryAt = 0;
        var answered = processJSON( json, keywords );
        // a partial, empty or unrelated answer (reviewer round 2, R2-03): the keywords of this batch that got no row
        // go back to the poll; releaseFetch only touches a cell that still shows that keyword
        var missing = (list || Object.keys(keywords)).filter(function(keyword){ return answered[keyword] !== true; });
        missing = missing.filter(function(keyword){
          var n = (Object.prototype.hasOwnProperty.call(lookupMisses, keyword) ? lookupMisses[keyword] : 0) + 1;
          lookupMisses[keyword] = n;
          return n < LOOKUP_MISSES_MAX;
        });
        if (missing.length) releaseFetch(keywords, missing);
      }
    );
  };


  var processJSON = function( json, keywords ){
    var data = json.data;
    var metricsList = Starter.getSettings().metricsList;
    var metricsNumber = Common.getMetricsNumber();
    var own = function(key){ return Object.prototype.hasOwnProperty.call(keywords, key); };
    // the answer's spelling may differ in case from the request's ("iPhone" / "iphone"), and a row we did not ask for
    // must not stop the rest of the batch (reviewer round 1, R27)
    var lower = {};
    for (var k in keywords) lower[k.toLowerCase()] = k;
    var answered = {};   // the requested keywords that got a row (R2-03)
    for (var key in data) {
      var item = data[key];
      if (!isRow(item)) continue;
      var mapKey = own(item.keyword) ? item.keyword : lower[ String(item.keyword).toLowerCase() ];
      if (mapKey === undefined || !own(mapKey)) continue;
      answered[mapKey] = true;
      var tds = keywords[ mapKey ];
      for (var i = 0, len = tds.length; i < len; i++) {
        var td = tds[i];
        var $td = $(td);
        if ($td.data('fetch') !== mapKey) continue;   // the cell shows another query by now (R28)
        if ($td.find('.xt-star')[0]) continue;
        Common.appendStar($td, item);
        Common.appendKeg($td, json, item);
        var color = Common.highlight(item);
        // only the row's own cells are written, in the order of the header (reviewer round 1, R03)
        var $cells = ensureRowCells($td, metricsNumber);
        var n = 0;
        if (metricsList.vol) {
          $cells.eq(n++).text(item.vol).toggleClass('xt-highlight', color).css('background', color);
        }
        if (metricsList.cpc) {
          $cells.eq(n++).text(item.cpc).toggleClass('xt-highlight', color).css('background', color);
        }
        if (metricsList.comp) {
          $cells.eq(n++).text(item.competition).toggleClass('xt-highlight', color).css('background', color);
        }
        if (metricsList.trend) {
          $cells.eq(n++).html(Common.getTrendImgHTML(item.trend, false, {color: TREND_COLOR})).toggleClass('xt-highlight', color).css('background', color);
        }
      }
    }
    return answered;
  };


  var getSource = function(){
    return source;
  };


  function injectHierarchicalSmartTables(container, tableData) {
    // --- Helper functions ---
    function formatNumberWithCommas(number) {
      return number.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    }
    function getTopWords(queries, count) {
      const wordCounts = {};
      queries.forEach((query) => {
        const words = tokenizeQuery(query);
        words.forEach((word) => {
          if (!STOPWORDS_SET.has(word)) {
            wordCounts[word] = (wordCounts[word] || 0) + 1;
          }
        });
      });
      return Object.entries(wordCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, count)
        .map((entry) => entry[0]);
    }

    // --- UI containers ---
    container.innerHTML = '';
    const tabsContainer = document.createElement('div');
    tabsContainer.className = 'xt-hierarchical-tabs';

    // Create breakdown buttons
    const breakdownByClicksBtn = document.createElement('button');
    breakdownByClicksBtn.textContent = 'Breakdown by clicks';
    breakdownByClicksBtn.className = 'xt-ke-btn';

    const breakdownByImpressionsBtn = document.createElement('button');
    breakdownByImpressionsBtn.textContent = 'Breakdown by impressions';
    breakdownByImpressionsBtn.className = 'xt-ke-btn';

    const breakdownByCountBtn = document.createElement('button');
    breakdownByCountBtn.textContent = 'Breakdown by count';
    breakdownByCountBtn.className = 'xt-ke-btn';

    tabsContainer.appendChild(breakdownByClicksBtn);
    tabsContainer.appendChild(breakdownByImpressionsBtn);
    tabsContainer.appendChild(breakdownByCountBtn);
    container.appendChild(tabsContainer);

    const mainFlex = document.createElement('div');
    mainFlex.className = 'xt-hierarchical-panel';
    container.appendChild(mainFlex);

    const leftPanel = document.createElement('div');
    leftPanel.className = 'xt-hierarchical-left';
    const rightPanel = document.createElement('div');
    rightPanel.className = 'xt-hierarchical-right';
    mainFlex.appendChild(leftPanel);
    mainFlex.appendChild(rightPanel);

    // --- State ---
    let currentTab = 'clicks'; // Default to Clicks
    let currentPath = [];

    function getFilteredData(path) {
      let filtered = tableData;
      for (let i = 0; i < path.length; i++) {
        const word = path[i];
        filtered = filtered.filter(row => {
          const q = row.q || "";
          return q.toLowerCase().includes(word);
        });
      }
      return filtered;
    }
    function getTopWordsForPath(path, count) {
      const filtered = getFilteredData(path);
      const queries = filtered.map(row => row.q || "").filter(Boolean);
      return getTopWords(queries, count);
    }
    function getWordStatsForPath(path, word) {
      const filtered = getFilteredData(path);
      const queries = filtered.map(row => row.q || "").filter(Boolean);
      let value = 0;
      if (currentTab === 'impressions') {
        value = filtered.reduce((sum, row) => {
          if (row._filteredUniqueWords && row._filteredUniqueWords.has(word)) {
            return sum + (row.impressions || 0);
          }
          return sum;
        }, 0);
      } else if (currentTab === 'clicks') {
        value = filtered.reduce((sum, row) => {
          if (row._filteredUniqueWords && row._filteredUniqueWords.has(word)) {
            return sum + (row.clicks || 0);
          }
          return sum;
        }, 0);
      } else {
        value = queries.reduce((sum, q) => sum + (tokenizeQuery(q).filter(w => w === word).length), 0);
      }
      return value;
    }

    // --- Metrics cache ---
    const metricsCache = {};

    // --- Renderers ---
    function renderLeft(level, path, container) {
      if (!container) {
        leftPanel.innerHTML = '<div class="xt-ka-lh">Word</div>';
        container = leftPanel;
      }
      if (level >= 3) return;
      let words = getTopWordsForPath(path, TREEMAP_MAX_BLOCKS);
      // Only show words with value > 0 for the current metric
      words = words.filter(word => getWordStatsForPath(path, word) > 0);
      // Sort left table by currentTab
      words = words.sort((a, b) => getWordStatsForPath(path, b) - getWordStatsForPath(path, a));
      if (level > 0 && words.length > 0 && words[0] === path[level - 1]) {
        words = words.slice(1);
      }
      words.forEach(word => {
        const rowDiv = document.createElement('div');
        rowDiv.className = 'xt-hierarchical-row' + (currentPath[level] === word ? ' xt-hierarchical-selected' : '');
        // the word comes from the property's query list (anyone can search anything): as text (review M44)
        const wordSpan = document.createElement('span');
        wordSpan.textContent = word;
        const countSpan = document.createElement('span');
        countSpan.textContent = formatNumberWithCommas(getWordStatsForPath(path, word));
        rowDiv.appendChild(wordSpan);
        rowDiv.appendChild(countSpan);
        rowDiv.onclick = (e) => {
          e.stopPropagation();
          if (currentPath[level] === word) {
            currentPath = currentPath.slice(0, level);
          } else {
            currentPath = currentPath.slice(0, level);
            currentPath[level] = word;
          }
          renderLeft(0, [], null);
          renderRight();
          renderCharts();
        };
        container.appendChild(rowDiv);
        if (currentPath[level] === word) {
          const childDiv = document.createElement('div');
          childDiv.className = 'xt-hierarchical-nested';
          renderLeft(level + 1, [...path, word], childDiv);
          container.appendChild(childDiv);
        }
      });
    }
    function renderRight() {
      // the previous table's DataTable is released before its element goes (it was tested on the NEW table, so never)
      try {
        var $oldTable = $(rightPanel).find('#xt-hierarchical-right-table');
        if ($oldTable.length && $.fn.DataTable && $.fn.DataTable.isDataTable($oldTable)) $oldTable.DataTable().destroy();
      } catch (e) {}
      rightPanel.innerHTML = '';
      const filtered = getFilteredData(currentPath);
      const caption = document.createElement('div');
      caption.className = 'xt-ka-lh';
      caption.textContent = currentPath.length ? 'Queries with ' + currentPath.map(w => '"' + w + '"').join(' and ') : 'Queries';
      rightPanel.appendChild(caption);
      const metricsList = Starter.getSettings().metricsList;
      const metricsOrder = ['vol', 'cpc', 'comp', 'trend'];
      const metricsLabels = { vol: 'Vol', cpc: 'CPC', comp: 'Comp', trend: 'Trend' };
      const table = document.createElement('table');
      table.id = 'xt-hierarchical-right-table';
      const settings = Starter.getSettings();;
      const apiKey = '';   // 12.0.0: no key leaves the extension
      const plan = Common.getPlan();
      const config = Common.getConfig();
      const hasCredits = Common.hasVolumes();
      if (filtered.length) {
        let headers = Object.keys(filtered[0]).filter(h => h !== '_filteredUniqueWords');
        // Header renaming and capitalization
        headers = headers.map(h => {
          if (h === 'q') return 'Queries';
          if (h === 'ctr') return 'CTR';
          return h.charAt(0).toUpperCase() + h.slice(1);
        });
        // Insert metrics columns after the keyword column (first column)
        const thead = document.createElement('thead');
        const tr = document.createElement('tr');
        headers.forEach((h, i) => {
          const th = document.createElement('th');
          th.textContent = h;
          // Mark metrics columns as not sortable
          if (i === 1) {
            metricsOrder.forEach(metric => {
              if (metricsList[metric]) {
                const thMetric = document.createElement('th');
                thMetric.textContent = metricsLabels[metric];
                thMetric.setAttribute('data-orderable', 'false');
                tr.appendChild(thMetric);
              }
            });
          }
          tr.appendChild(th);
        });
        thead.appendChild(tr);
        table.appendChild(thead);
        const tbody = document.createElement('tbody');
        filtered.forEach(row => {
          const tr = document.createElement('tr');
          let rowKeys = Object.keys(row).filter(h => h !== '_filteredUniqueWords');
          rowKeys = rowKeys.map(h => (h === 'q' ? 'Queries' : h.charAt(0).toUpperCase() + h.slice(1)));
          headers.forEach((h, i) => {
            // Map header back to original key for data
            let origKey = h === 'Queries' ? 'q' : h.toLowerCase();
            const td = document.createElement('td');
            let val = row[origKey];
            // Format Clicks and Impressions columns
            if ((h === 'Clicks' || h === 'Impressions') && typeof val === 'number') {
              td.textContent = val.toLocaleString();
            } else {
              td.textContent = val;
            }
            if (i === 0) td.setAttribute('data-keyword', row[origKey]);
            tr.appendChild(td);
            if (i === 0) {
              metricsOrder.forEach(metric => {
                if (metricsList[metric]) {
                  const tdMetric = document.createElement('td');
                  tdMetric.className = 'xt-metric-cell xt-metric-' + metric;
                  if (!hasCredits) {
                    // Shopping cart icon with link (inline SVG)
                    const a = document.createElement('a');
                    a.href = 'https://keywordseverywhere.com/ctl/subscriptions';   // the site session signs the visitor in (12.0.0)
                    a.target = '_blank';
                    a.rel = 'noopener noreferrer';
                    a.title = 'Purchase a Keywords Everywhere subscription';
                    a.style.display = 'inline-block';
                    a.style.lineHeight = '0';
                    a.innerHTML = `
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
                        <path d="M7 18c-1.104 0-2 .896-2 2s.896 2 2 2 2-.896 2-2-.896-2-2-2zm10 0c-1.104 0-2 .896-2 2s.896 2 2 2 2-.896 2-2-.896-2-2-2zM7.16 16l.94-2h7.45c.75 0 1.41-.41 1.75-1.03l3.24-5.88A1 1 0 0 0 20.5 6H5.21l-.94-2H1v2h2l3.6 7.59-1.35 2.44C4.52 16.37 5.48 18 7 18h12v-2H7.42c-.14 0-.25-.11-.25-.25l.03-.09zM6.16 8h12.31l-2.76 5H8.53l-2.37-5z" fill="#7a1f1c"/>
                      </svg>
                    `;
                    tdMetric.appendChild(a);
                  } else {
                    tdMetric.textContent = '';
                  }
                  tr.appendChild(tdMetric);
                }
              });
            }
          });
          tbody.appendChild(tr);
        });
        table.appendChild(tbody);
      }
      rightPanel.appendChild(table);
      // DataTables integration
      const $container = $(container);
      var $datatable = $container.find('#xt-hierarchical-right-table');
      if ($datatable.length) {
        if ($.fn.DataTable.isDataTable($datatable)) {
          $datatable.DataTable().destroy();
        }
        // Always sort by Clicks (descending)
        let defaultSortCol = 0;
        let defaultSortDir = 'desc';
        const headerCells = $(table).find('thead th');
        headerCells.each(function(idx) {
          if ($(this).text().toLowerCase() === 'clicks') defaultSortCol = idx;
        });
        let order = [[defaultSortCol, defaultSortDir]];
        // Make Vol, CPC, Comp, Trend columns not sortable, others default to desc first
        const columnDefs = [];
        headerCells.each(function(idx) {
          const txt = $(this).text().toLowerCase();
          if (["vol", "cpc", "comp", "trend"].includes(txt)) {
            columnDefs.push({ targets: idx, orderable: false });
          } else {
            columnDefs.push({ targets: idx, orderSequence: ["desc", "asc"] });
          }
        });
        const dt = $datatable.DataTable({
          pageLength: 20,
          lengthMenu: [[10, 20, 50, 100, 500], [10, 20, 50, 100, 500]],
          searching: true,
          ordering: true,
          info: true,
          autoWidth: false,
          order: order,
          columnDefs: columnDefs
        });
        function fetchAndUpdateMetrics() {
          const plan = Common.getPlan();
          const config = Common.getConfig();
          const hasCredits = Common.hasVolumes();
          if (!hasCredits) return;
          const visibleKeywords = [];
          $('#xt-hierarchical-right-table tbody tr').each(function() {
            const keyword = $(this).find('td[data-keyword]').text();
            if (keyword) visibleKeywords.push(keyword);
          });
          const toFetch = visibleKeywords.filter(k => !metricsCache[k]);
          if (toFetch.length === 0) {
            updateMetricsCells();
            return;
          }
          Common.processKeywords({
            keywords: toFetch,
            src: 'gwmtoo',
            tableNode: null
          }, function(json) {
            if (json && json.data) {
              for (const key in json.data) {
                const item = json.data[key];
                if (item && item.keyword) {
                  metricsCache[item.keyword] = item;
                }
              }
              updateMetricsCells();
            }
          });
        }
        function updateMetricsCells() {
          $('#xt-hierarchical-right-table tbody tr').each(function() {
            const $row = $(this);
            const keyword = $row.find('td[data-keyword]').text();
            const metrics = metricsCache[keyword];
            if (!metrics) return;
            let metricCellIdx = 1; // after keyword
            metricsOrder.forEach(metric => {
              if (metricsList[metric]) {
                const $cell = $row.find('td.xt-metric-' + metric);
                if (metric === 'trend') {
                  $cell.html(Common.getTrendImgHTML(metrics.trend, false, {color: TREND_COLOR}));
                } else {
                  var metricKey = metric;
                  if (metric === 'comp') metricKey = 'competition';
                  $cell.text(metrics[metricKey] !== undefined ? metrics[metricKey] : '');
                }
                metricCellIdx++;
              }
            });
          });
        }
        // Initial fetch
        fetchAndUpdateMetrics();
        // On page/search change
        dt.on('draw', function() {
          fetchAndUpdateMetrics();
        });
      }
    }
    function renderCharts() {
      const filtered = getFilteredData(currentPath);
      const wordStats = {};
      filtered.forEach(row => {
        const text = (row.q || "").toLowerCase();
        const words = tokenizeQuery(text).filter(w => w.length > 1);
        const filteredWords = words.filter(w => !STOPWORDS_SET.has(w));
        const uniqueWords = new Set(filteredWords);
        uniqueWords.forEach(word => {
          if (!wordStats[word]) {
            wordStats[word] = {
              impressions: 0,
              clicks: 0,
              ctrSum: 0,
              positionSum: 0,
              count: 0 // add count property
            };
          }
          wordStats[word].impressions += row.impressions || 0;
          wordStats[word].clicks += row.clicks || 0;
          wordStats[word].ctrSum += (row.impressions || 0) * (row.ctr || 0);
          wordStats[word].positionSum += (row.impressions || 0) * (row.position || 0);
          wordStats[word].count += 1; // increment count for each unique word occurrence per query
        });
      });
      const wordSummary = {};
      for (const [word, stats] of Object.entries(wordStats)) {
        const { impressions, clicks, ctrSum, positionSum } = stats;
        wordSummary[word] = {
          impressions,
          clicks,
          ctr: impressions ? +(ctrSum / impressions).toFixed(2) : 0,
          position: impressions ? +(positionSum / impressions).toFixed(2) : 0,
          count: stats.count || 0 // add count property
        };
      }
      const topChartDiv = container.querySelector('#xt-chart-wrapper');
      if (topChartDiv) {
        renderKeywordCharts(wordSummary, topChartDiv);
      }
    }

    // --- Tab switching ---
    function setBreakdownTab(tab) {
      currentTab = tab;
      currentPath = [];
      breakdownByClicksBtn.classList.remove('selected');
      breakdownByImpressionsBtn.classList.remove('selected');
      breakdownByCountBtn.classList.remove('selected');
      if (tab === 'clicks') breakdownByClicksBtn.classList.add('selected');
      if (tab === 'impressions') breakdownByImpressionsBtn.classList.add('selected');
      if (tab === 'numbers') breakdownByCountBtn.classList.add('selected');
      renderLeft(0, [], null);
      renderRight();
      renderCharts();
    }
    breakdownByClicksBtn.onclick = () => setBreakdownTab('clicks');
    breakdownByImpressionsBtn.onclick = () => setBreakdownTab('impressions');
    breakdownByCountBtn.onclick = () => setBreakdownTab('numbers');
    setBreakdownTab('clicks');
  }


  return {
    init: init,
    getSource: getSource
  };


})();
