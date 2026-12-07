(function () {

  var i18n = chrome.i18n.getMessage.bind(chrome);
  let settings = {};
  let plan = 'free';
  let darkMode = false;
  const pageResults = {};

  // Bing keeps its class names for years; these can still be overridden from vars.php (serp.bingSelectors).
  const DEFAULT_SELECTORS = {
    organic: '#b_results > li.b_algo',
    organicTitle: 'h2 a',
    organicDescription: '.b_caption p, p.b_lineclamp2, p.b_lineclamp3, .b_algoSlug',
    ad: '#b_results li.b_ad li.sb_add, #b_pole li.b_ad li.sb_add',
    adTitle: 'h2 a',
    adDescription: '.b_caption p, p.b_lineclamp2, p.b_lineclamp3',
    paa: '#b_results .df_alaskcard, #relatedQnAListDisplay .df_alaskcard',
    paaQuestion: '.df_qntext',
    paaAnswer: '.df_con',
    paaLink: '.df_con a[href], a[href]',
    related: '#b_context .b_rs li a, #b_results .b_rs li a',
    video: '#b_results .mc_vtvc, #b_results .b_vidCard',
    videoTitle: '.mc_vtvc_title, [role="heading"]',
    copilot: '#b_ans_copilot, .b_copilotAns, .cib-serp-main, [data-tag="copilot"]'
  };

  const selectors = () => Object.assign({}, DEFAULT_SELECTORS, ((settings.vars || {}).serp || {}).bingSelectors || {});

  const order = [
    { name: 'OrganicResults', key: 'organic', allUrls: 'AllOrganicURLs', allResults: 'AllOrganicResults' },
    { name: 'AdResults', key: 'ad', allUrls: 'AllAdURLs', allResults: 'AllAdResults' },
    { name: 'PeopleAlsoAsk', key: 'paa', allUrls: 'AllPeopleAlsoAskURLs', allResults: 'AllPeopleAlsoAsk' },
    { name: 'VideoListings', key: 'video', allUrls: 'AllVideoListingURLs', allResults: 'AllVideoListings' },
    { name: 'RelatedSearches', key: 'related_searches', allResults: 'AllRelatedSearches' }
  ];

  const getQuery = function () {
    try { return new URL(document.location.href).searchParams.get('q') || ''; } catch (e) { return ''; }
  };

  // Bing wraps result links in /ck/a?...&u=a1<base64url> (and ads in /aclick); return the real URL.
  const decodeBingUrl = function (href) {
    try {
      const u = new URL(href, document.location.href);
      if (!/(^|\.)bing\.com$/i.test(u.hostname) || !/^\/(ck\/a|aclick)/.test(u.pathname)) return u.href;
      let encoded = u.searchParams.get('u') || '';
      if (!encoded) return u.href;
      encoded = encoded.replace(/^a1/, '').replace(/_/g, '/').replace(/-/g, '+');
      while (encoded.length % 4) encoded += '=';
      const bytes = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
      const real = new TextDecoder().decode(bytes);
      return /^https?:\/\//i.test(real) ? real : u.href;
    } catch (e) {
      return href;
    }
  };

  const text = $el => $.trim(($el.first().text() || '').replace(/\s+/g, ' '));

  const processPage = function () {
    const s = selectors();
    pageResults.organic = [];
    pageResults.ad = [];
    pageResults.paa = [];
    pageResults.video = [];
    pageResults.related_searches = [];
    pageResults.copilot = false;
    try {
      $(s.organic).each(function () {
        const $a = $(this).find(s.organicTitle).first();
        if (!$a[0]) return;
        pageResults.organic.push({ url: decodeBingUrl($a.attr('href') || ''), title: text($a), description: text($(this).find(s.organicDescription)) });
      });
      $(s.ad).each(function () {
        const $a = $(this).find(s.adTitle).first();
        if (!$a[0]) return;
        pageResults.ad.push({ url: decodeBingUrl($a.attr('href') || ''), title: text($a), description: text($(this).find(s.adDescription)) });
      });
      $(s.paa).each(function () {
        const question = text($(this).find(s.paaQuestion));
        if (!question) return;
        const $link = $(this).find(s.paaLink).first();
        const answer = text($(this).find(s.paaAnswer).first().clone().find('a').remove().end());
        pageResults.paa.push({ question: question, answer: answer, url: $link[0] ? decodeBingUrl($link.attr('href') || '') : '' });
      });
      $(s.video).each(function () {
        const $a = $(this).is('a') ? $(this) : $(this).find('a[href]').first();
        const title = text($(this).find(s.videoTitle)) || text($a);
        if (!title) return;
        pageResults.video.push({ url: $a[0] ? decodeBingUrl($a.attr('href') || '') : '', title: title, description: '' });
      });
      const seen = {};
      const current = $.trim(getQuery()).toLowerCase();
      $(s.related).each(function () {
        const query = text($(this));
        const key = query.toLowerCase();
        if (!query || seen[key] || key === current) return;
        seen[key] = true;
        pageResults.related_searches.push({ query: query, url: this.href || '' });
      });
      pageResults.copilot = !!$(s.copilot)[0];
    } catch (e) { console.log(e); }
  };

  // Bing's body background is transparent (the html element carries the colour): read the first painted background
  // up the tree and call it dark below half luminance; nothing painted = light.
  const isDarkBackground = function () {
    for (const el of [document.body, document.documentElement]) {
      const m = (getComputedStyle(el).backgroundColor || '').match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
      if (!m || (m[4] !== undefined && parseFloat(m[4]) === 0)) continue;
      return (0.2126 * m[1] + 0.7152 * m[2] + 0.0722 * m[3]) / 255 < 0.5;
    }
    return false;
  };

  const init = function () {
    if (!/(^|\.)bing\.com$/i.test(document.location.hostname) || !/^\/search/.test(document.location.pathname) || !getQuery()) return;
    darkMode = document.body.classList.contains('b_dark') || isDarkBackground();
    if (darkMode) document.documentElement.setAttribute('dark', true);
    chrome.runtime.sendMessage({ cmd: 'settings.get' }, function (_settings) {
      void chrome.runtime.lastError;
      settings = _settings || {};
      if (!settings.enabled || !settings.googleShowExportWidget) return;
      setTimeout(() => {
        processPage();
        injectWidget();
      }, 800);
    });
  };

  const getWidgetParent = function () {
    const $context = $('#b_context');
    if ($context[0]) return $context;
    if ($(Prefix.id('widgets-root'))[0]) return $(Prefix.id('widgets-root'));
    const $root = $('<div>', { id: Prefix.get('widgets-root') }).css({ maxWidth: '431px', margin: '0 0 16px' });
    const $results = $('#b_results');
    if ($results[0]) $root.insertBefore($results);
    else $root.prependTo(document.body);
    return $root;
  };

  const injectWidget = function () {
    const prefix = Prefix.get('serp-widget');
    if ($('#' + prefix)[0]) return;
    // Bing's inline "AdPrevention" script watches the whole page with a MutationObserver (after window load) and removes
    // every added DIV/LI whose first class is not b_* and every added IFRAME/IMG with a foreign src. It looks at the added
    // node only, never at its descendants, and a node without a class passes: so the widget is built in full and attached
    // as one classless root, and every later insertion goes in through one classless wrapper (renderTable).
    const $parent = getWidgetParent();
    const $root = $('<div>', { id: prefix });
    const logoURL = chrome.runtime.getURL('img/logo_on.png');
    const version = chrome.runtime.getManifest().version;
    $root.html([
      `<div class="${prefix}-close">✖</div>`,
      `<div class="${prefix}-inner">`,
      `<div class="${prefix}-row">`,
      `<div class="${prefix}-logo"><img src="${logoURL}"></div>`,
      `<div class="${prefix}-tools">`,
      `<select class="${prefix}-select ${prefix}-select-action"><option value="download">${i18n('Download')}</option><option value="copy">${i18n('Copy')}</option></select>`,
      `<select class="${prefix}-select ${prefix}-select-target"></select>`,
      `<button class="${prefix}-btn ${prefix}-go-btn">Go</button>`,
      `</div></div>`,
      `<div class="${prefix}-row ${prefix}-options">`,
      `<div id="${prefix}-spinner" class="${Prefix.get('hidden')}"><img src="${chrome.runtime.getURL('img/loading.gif')}"></div>`,
      `<div id="${prefix}-status" class="${Prefix.get('hidden')}"></div>`,
      `</div>`,
      `<div id="${prefix}-table"></div>`,
      `<div class="${prefix}-iframe"><iframe src="https://keywordseverywhere.com/seominion/service/serpWidget.php?from=bing&version=${version}&darkmode=${darkMode}&plan=${plan}&t=${Date.now()}" scrolling="no"></iframe></div>`,
      `</div>`
    ].join('\n'));
    $root.find(`.${prefix}-close`).click(e => { e.preventDefault(); $root.remove(); });
    $root.find(`.${prefix}-select-action`).val((settings.googleSERPUtilDefaultAction || 'download').replace(/^(organic|ad)_/, ''));
    $root.prependTo($parent);
    renderTable();
    $root.find(`.${prefix}-go-btn`).click(e => {
      e.preventDefault();
      exportTarget($root.find(`.${prefix}-select-action`).val(), $root.find(`.${prefix}-select-target`).val());
    });
    window.addEventListener('message', function (event) {
      const payload = event.data;
      if (!payload || typeof payload !== 'object' || payload.cmd !== Prefix.get('banner-resize')) return;
      const height = (payload.data || {}).height;
      if (height > 0) $(`.${prefix}-iframe iframe`, $root).height(height + 10);
    }, false);
  };

  const renderTable = function () {
    const prefix = Prefix.get('serp-widget');
    const $root = $(Prefix.id('serp-widget-table'));
    const $select = $(Prefix.id('serp-widget')).find(`.${prefix}-select-target`).empty();
    const query = getQuery();
    const res = [[i18n('SearchQuery'), query]];
    const copilot = pageResults.copilot ? i18n('Yes') : i18n('No');
    let html = `<table><tr><td>${i18n('CopilotAnswer')}</td><td class="smin-text-right"><span class="${Prefix.get('serp-widget-badge')}">${copilot}</span></td></tr>`;
    res.push([i18n('CopilotAnswer'), copilot]);
    order.forEach(item => {
      const count = (pageResults[item.key] || []).length;
      if (!count) return;
      html += `<tr><td>${i18n(item.name)}</td><td class="smin-text-right"><span class="${Prefix.get('serp-widget-badge')}">${count}</span></td></tr>`;
      res.push([i18n(item.name), count]);
      if (item.allUrls) $select.append(`<option value="${item.key}_urls">${i18n(item.allUrls)}</option>`);
      $select.append(`<option value="${item.key}">${i18n(item.allResults)}</option>`);
    });
    html += '</table>';
    $root.html(`<div>${html}<div class="${Prefix.get('serp-widget-table-buttons')}"><button id="${prefix}-table-download-btn" class="${prefix}-btn">${i18n('DownloadThisData')}</button></div></div>`);   // one classless wrapper, see injectWidget
    if ($select.find(`option[value="${settings.googleSERPUtilDefaultTarget}"]`)[0]) $select.val(settings.googleSERPUtilDefaultTarget);
    $root.find(`#${prefix}-table-download-btn`).click(e => {
      e.preventDefault();
            const csv = CSV.stringify(res, ',');
      Helpers.saveToFile('data:application/csv;charset=utf-8,' + '﻿' + encodeURIComponent(csv), 'bing-results-' + query.replace(/\s+/g, '-') + '-' + Helpers.getDate('DD-MM-YYYY') + '.csv');
    
    });
  };

  const exportTarget = function (action, target) {
    if (!target) return;
    const urlsOnly = target.indexOf('_urls') !== -1;
    target = target.replace('_urls', '');
    processPage();
    const items = pageResults[target] || [];
    let headers = [i18n('URL'), i18n('Title'), i18n('Description')];
    let rows = items.map(item => [item.url, item.title, item.description]);
    if (target === 'paa') {
      headers = [i18n('Question'), i18n('Answer'), i18n('URL')];
      rows = items.map(item => [item.question, item.answer, item.url]);
    } else if (target === 'related_searches') {
      headers = [i18n('SearchQuery'), i18n('URL')];
      rows = items.map(item => [item.query, item.url]);
    }
    if (urlsOnly) {
      const seen = {};
      rows = items.filter(item => item.url && !seen[item.url] && (seen[item.url] = true)).map(item => [item.url]);
      headers = null;
    }
    const filename = 'bing-' + target + '-results-' + getQuery().replace(/\s+/g, '-') + '-' + Helpers.getDate('DD-MM-YYYY') + '.csv';
    if (action === 'download') {
      const csv = CSV.stringify(headers ? [headers].concat(rows) : rows, ',');
      Helpers.saveToFile('data:application/csv;charset=utf-8,' + '﻿' + encodeURIComponent(csv), filename);
      statusText(i18n('DownloadedXResults', [rows.length]));
    } else {
      clipboardWrite(rows.length ? CSV.stringify(rows, '\t') : ' ');
      statusText(i18n('CopiedXResults', [rows.length]));
    }
  };

  const statusText = function (value) {
    $(Prefix.id('serp-widget-status')).html(value).removeClass(Prefix.get('hidden'));
  };

  const clipboardWrite = Helpers.clipboardWrite;


  init();

})();
