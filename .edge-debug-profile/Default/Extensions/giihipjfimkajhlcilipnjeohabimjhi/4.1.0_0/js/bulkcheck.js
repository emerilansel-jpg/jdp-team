(function () {

  const i18n = chrome.i18n.getMessage.bind(chrome);
  const CONCURRENCY = 3;
  const DEFAULT_LIMIT = 200;
  const FETCH_TIMEOUT = 20000;   // headers and body together, per page fetch and per robots.txt fetch

  const state = {
    limit: DEFAULT_LIMIT,
    rows: [],
    next: 0,
    active: 0,
    done: 0,
    running: false,
    stopped: false,
    robotsByOrigin: {},   // per run (start() empties it): a corrected robots.txt is read again on the next check
    controllers: [],      // the AbortControllers of the fetches in flight (Stop aborts them)
    titlePxMax: 600,      // the on-page analysis' rule and fallbacks (sidebar-content.js updateSERPInputCounts): a title
    descMax: 300          // wider than the recommended pixels, a description longer than the recommended characters
  };

  const $urls = $('#bulk-urls');
  const $status = $('#bulk-status');
  const $tbody = $('#results tbody');

  const init = function () {
    Localize.init();
    chrome.runtime.sendMessage({ cmd: 'settings.get' }, function (settings) {
      const vars = (settings && settings.vars) || {};
      state.limit = parseInt(vars.bulkCheckerLimit, 10) || DEFAULT_LIMIT;
      try {
        state.titlePxMax = parseInt(vars.metrics.titlePx.recommended, 10) || state.titlePxMax;
        state.descMax = parseInt(vars.metrics['meta-description'].recommended, 10) || state.descMax;
      } catch (e) { /* the fallbacks stay */ }
      $('#bulk-hint').text(i18n('BulkCheckerHint', [String(state.limit)]));
    });
    $('#btn-check').on('click', start);
    $('#btn-stop').on('click', function () { state.stopped = true; abortActive(); });
    $('#btn-download').on('click', download);
    $('#btn-copy').on('click', copy);
    $('#version-foot').text('SEO Minion ' + chrome.runtime.getManifest().version);
  };

  const esc = function (value) {
    return String(value === undefined || value === null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };

  const parseInput = function () {
    const seen = {};
    const urls = [];
    $urls.val().split(/\r?\n/).forEach(function (line) {
      let url = line.trim();
      if (!url || url.charAt(0) === '#') return;
      if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
      try { url = new URL(url).href; } catch (e) { return; }
      if (seen[url]) return;
      seen[url] = true;
      urls.push(url);
    });
    state.truncated = urls.length > state.limit;
    return urls.slice(0, state.limit);
  };

  // the worker records the redirect chains of this page's fetches only while a run is on (BulkRedirect.js)
  const tellWorker = function (cmd) {
    return new Promise(function (resolve) {
      try {
        chrome.runtime.sendMessage({ cmd: cmd }, function () { void chrome.runtime.lastError; resolve(); });
      } catch (e) { resolve(); }
    });
  };
  window.addEventListener('pagehide', function () { tellWorker('bulk.end'); });

  // every fetch of a run is bounded (FETCH_TIMEOUT) and abortable (Stop): a stalled server cannot keep a row pending
  const fetchBounded = function (url, options) {
    const controller = new AbortController();
    const timer = setTimeout(function () { controller.abort(); }, FETCH_TIMEOUT);
    state.controllers.push(controller);
    const release = function () {
      clearTimeout(timer);
      const i = state.controllers.indexOf(controller);
      if (i !== -1) state.controllers.splice(i, 1);
    };
    return fetch(url, Object.assign({ signal: controller.signal }, options || {})).then(function (response) {
      // the body is read by the caller: keep the timer until it has been (readText resolves) or the caller is done
      response.release = release;
      return response;
    }, function (e) { release(); throw e; });
  };
  const abortActive = function () {
    state.controllers.slice().forEach(function (c) { try { c.abort(); } catch (e) { } });
  };

  // The body up to 2 MB, counted in bytes: the first 2 MB of a page are what Googlebot reads (crawling-indexing/googlebot,
  // "Googlebot crawls the first 2MB of a supported file type"), so the verdict is judged on what Google sees, and the
  // row says "partial" when the page was larger (metadata after the cut is not audited, not "absent").
  const BODY_MAX_MB = 2;
  const BODY_MAX = BODY_MAX_MB * 1024 * 1024;
  const readText = function (response) {
    if (!response.body || !response.body.getReader) return response.text().then(function (text) { return { text: text, truncated: false, bytes: text.length }; });
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let text = '';
    let bytes = 0;
    const step = function () {
      return reader.read().then(function (r) {
        if (r.done) return { text: text + decoder.decode(), truncated: false, bytes: bytes };
        const take = bytes + r.value.byteLength > BODY_MAX ? r.value.subarray(0, BODY_MAX - bytes) : r.value;
        bytes += take.byteLength;
        text += decoder.decode(take, { stream: true });
        if (bytes >= BODY_MAX) { reader.cancel().catch(function () { }); return { text: text, truncated: true, bytes: bytes }; }
        return step();
      });
    };
    return step();
  };

  const start = function () {
    if (state.running) return;
    const urls = parseInput();
    if (!urls.length) {
      $status.text(i18n('NoValidURLs'));
      return;
    }
    state.rows = urls.map(function (url, i) {
      return { index: i + 1, url: url, status: '', hops: [], finalUrl: '', title: '', contentType: '', description: '', canonical: '', metaRobots: '', xRobots: '', h1: '', robotsAllowed: null, indexable: '', reason: '', pending: true };
    });
    state.next = 0;
    state.active = 0;
    state.done = 0;
    state.running = true;
    state.stopped = false;
    state.robotsByOrigin = {};
    state.controllers = [];
    $('#results_section').removeClass('hidden');
    $tbody.html(state.rows.map(renderRow).join(''));
    $('#btn-check').prop('disabled', true);
    $('#btn-stop').prop('disabled', false);
    $('#btn-download, #btn-copy').prop('disabled', true);
    updateStatus();
    tellWorker('bulk.begin').then(pump);
  };

  const pump = function () {
    while (state.active < CONCURRENCY && state.next < state.rows.length && !state.stopped) {
      const row = state.rows[state.next++];
      state.active++;
      checkRow(row).then(function () {
        state.active--;
        state.done++;
        row.pending = false;
        $('#row-' + row.index).replaceWith(renderRow(row));
        updateStatus();
        pump();
      });
    }
    if (state.active === 0 && (state.next >= state.rows.length || state.stopped)) {
      finish();
    }
  };

  const finish = function () {
    state.running = false;
    // the rows Stop left in the queue settle as "stopped" too: nothing stays pending after a run
    state.rows.forEach(function (row) {
      if (!row.pending) return;
      row.pending = false;
      row.aborted = true;
      judge(row);
      $('#row-' + row.index).replaceWith(renderRow(row));
    });
    tellWorker('bulk.end');
    // the note for the rows marked *: their page was larger than the 2 MB read
    $('#bulk-partial-note').remove();
    if (state.rows.some(function (r) { return r.partial; })) $('#results_section').append('<p id="bulk-partial-note" class="count">' + esc(i18n('BulkPartialNote', [String(BODY_MAX_MB)])) + '</p>');
    $('#btn-check').prop('disabled', false);
    $('#btn-stop').prop('disabled', true);
    $('#btn-download, #btn-copy').prop('disabled', false);
    $status.text(i18n('CheckedXofY', [String(state.done), String(state.rows.length)]) + (state.stopped ? ' (' + i18n('Stopped') + ')' : '') + (state.truncated ? ' (' + i18n('FirstNURLsOnly', [String(state.limit)]) + ')' : ''));
  };

  const updateStatus = function () {
    $status.text(i18n('CheckedXofY', [String(state.done), String(state.rows.length)]));
  };

  const wait = function (ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  };

  const getRedirects = function (url, attempt) {
    return new Promise(function (resolve) {
      chrome.runtime.sendMessage({ cmd: 'bulk.getRedirects', data: { url: url } }, function (res) {
        if (chrome.runtime.lastError) res = null;
        if (res || attempt >= 4 || state.stopped) resolve(res || null);   // no retry after Stop
        else wait(300).then(function () { resolve(getRedirects(url, attempt + 1)); });
      });
    });
  };

  // true / false / null (robots.txt could not be read) / 'aborted' (the read was cut by Stop: not a failed lookup)
  const getRobots = function (url) {
    let origin = '';
    try { origin = new URL(url).origin; } catch (e) { return Promise.resolve(null); }
    if (!state.robotsByOrigin[origin]) {
      state.robotsByOrigin[origin] = fetchBounded(origin + '/robots.txt', { credentials: 'omit', cache: 'no-cache' }).then(function (response) {
        const done = function (value) { response.release(); return value; };
        if (response.status === 404 || response.status === 410) return done({ exists: false });
        if (!response.ok) { done(); throw new Error(String(response.status)); }
        return readText(response).then(function (body) { return done({ exists: true, text: body.text }); }, function (e) { done(); throw e; });
      }).catch(function (e) {
        if (e && e.name === 'AbortError' && state.stopped) return { aborted: true };
        return { error: true };
      });
    }
    return state.robotsByOrigin[origin].then(function (robots) {
      if (robots && robots.aborted) return 'aborted';
      if (!robots || robots.error) return null;
      if (!robots.exists) return true;
      const parser = new RobotsParser(url, robots.text);
      return parser.isAllowed(url, 'googlebot') !== false;
    });
  };

  const parseHTML = function (row, html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const $doc = $(doc);
    const attrIs = (selector, attr, value) => $doc.find(selector).filter(function () {
      return (this.getAttribute(attr) || '').trim().toLowerCase() === value;
    });
    row.title = $.trim($doc.find('title').first().text());
    row.description = $.trim(attrIs('meta', 'name', 'description').first().attr('content') || '');
    // every robots and googlebot meta tag, combined by RobotsDirectives in judge()
    row.metaRobotsValues = RobotsDirectives.metaValues(doc, 'googlebot').map(function (v) { return $.trim(v); }).filter(Boolean);
    row.metaRobots = row.metaRobotsValues.join(' | ');
    row.h1 = $.trim($doc.find('h1').first().text()).replace(/\s+/g, ' ');
    const canonical = attrIs('link', 'rel', 'canonical').first().attr('href') || '';
    if (canonical) {
      try { row.canonical = new URL(canonical, row.finalUrl || row.url).href; } catch (e) { row.canonical = canonical; }
    }
  };

  const normalizeUrl = function (url) {
    try {
      const u = new URL(url);
      u.hash = '';
      return u.href.replace(/\/$/, '');
    } catch (e) { return url; }
  };

  // Indexable for Googlebot: No with the reasons, Yes when every check passed, Unknown when robots.txt could not be
  // checked and nothing else restricts; a row stopped before its check finished has no verdict
  const judge = function (row) {
    if (row.aborted) {
      row.indexable = '';
      row.reason = i18n('ReasonStopped');
      return;
    }
    const reasons = [];
    if (row.error) reasons.push(i18n('ReasonFetchFailed'));
    else if (row.status < 200 || row.status >= 300) reasons.push('HTTP ' + row.status);
    const metaValues = row.metaRobotsValues || (row.metaRobots ? [row.metaRobots] : []);
    const meta = RobotsDirectives.merge(metaValues, 'googlebot');
    // the worker's per-field record when it has one (the Fetch API joins several header fields with ", " and loses
    // the crawler scope boundary between them); the joined header otherwise, which is ambiguous when a value scoped
    // to another crawler is followed by a comma (a hidden unscoped field may be in there): no Yes on that
    const headers = RobotsDirectives.merge(RobotsDirectives.splitHeaders(row.xRobotsFields || row.xRobots), 'googlebot');
    const ambiguous = !row.xRobotsFields && /^\s*[a-z][\w.-]*\s*:/i.test(row.xRobots || '') && !/^\s*(googlebot|robots)\s*:/i.test(row.xRobots) && (row.xRobots || '').indexOf(',') !== -1;
    if (meta.noindex) reasons.push(i18n('ReasonMetaNoindex'));
    if (headers.noindex) reasons.push(i18n('ReasonHeaderNoindex'));
    if (row.canonical && normalizeUrl(row.canonical) !== normalizeUrl(row.finalUrl || row.url)) reasons.push(i18n('ReasonCanonical'));
    if (row.robotsAllowed === false) reasons.push(i18n('ReasonRobots'));
    if (!reasons.length && row.robotsAllowed === null) {
      row.indexable = i18n('Unknown');
      row.reason = i18n('ReasonRobotsUnknown');
      return;
    }
    if (!reasons.length && ambiguous) {
      row.indexable = i18n('Unknown');
      row.reason = i18n('ReasonHeaderAmbiguous');
      return;
    }
    row.indexable = reasons.length ? i18n('No') : i18n('Yes');
    row.reason = reasons.join(', ');
  };

  const checkRow = function (row) {
    return tellWorker('bulk.begin').then(function () {   // again per row: a restarted worker has no listeners
      if (state.stopped) { row.aborted = true; return; }
      return fetchBounded(row.url, { credentials: 'omit', cache: 'no-store', redirect: 'follow' }).then(function (response) {
        row.status = response.status;
        row.finalUrl = response.url || row.url;
        row.xRobots = response.headers.get('x-robots-tag') || '';
        const type = response.headers.get('content-type') || '';
        if (!type || /html|xml/i.test(type)) {
          return readText(response).then(function (body) { response.release(); row.partial = body.truncated; parseHTML(row, body.text); }, function (e) { response.release(); throw e; });
        }
        response.release();
        row.contentType = type;
      });
    }).catch(function (e) {
      row.status = 0;
      if (e && e.name === 'AbortError' && state.stopped) row.aborted = true;
      else row.error = (e && e.name === 'AbortError') ? 'timeout' : ((e && e.message) || 'error');
    }).then(function () {
      // Stop between the stages: the row settles as stopped and no later request starts
      if (state.stopped) row.aborted = true;
      if (row.aborted) return null;
      return getRedirects(row.url, 0);
    }).then(function (redirects) {
      if (redirects) {
        row.hops = redirects.hops || [];
        if (!row.finalUrl) row.finalUrl = redirects.finalUrl || '';
        if (row.status === 0 && redirects.status) row.status = redirects.status;
        if (redirects.xRobots && redirects.xRobots.length) { row.xRobotsFields = redirects.xRobots; row.xRobots = redirects.xRobots.join('; '); }
      }
      if (state.stopped) row.aborted = true;
      if (row.aborted) return null;
      return getRobots(row.finalUrl || row.url);
    }).then(function (allowed) {
      if (allowed === 'aborted') row.aborted = true;
      else if (!row.aborted) row.robotsAllowed = allowed;
      judge(row);
    }).catch(function (e) {
      console.log(e);
      judge(row);
    });
  };

  const chainText = function (row) {
    if (!row.hops.length) return '';
    return row.hops.map(function (hop) { return hop.status + ' ' + hop.url; }).join(' > ') + ' > ' + (row.finalUrl || '');
  };

  const renderRow = function (row) {
    if (row.pending) {
      return `<tr id="row-${row.index}" class="pending"><td class="n">${row.index}</td><td title="${esc(row.url)}">${esc(row.url)}</td><td colspan="10">${i18n('Pending')}</td></tr>`;
    }
    const partial = row.partial ? ` <span class="count" title="${esc(i18n('PartialAnalysis', [String(BODY_MAX_MB)]))}">*</span>` : '';
    const statusClass = row.aborted ? '' : (row.status === 200 ? 'ok' : (row.error || row.status >= 400 || row.status === 0 ? 'bad' : ''));
    const statusText = row.aborted ? i18n('Stopped') : (row.error ? esc(row.error) : row.status);
    const hops = row.hops.length ? row.hops.map(h => h.status).join(' > ') + ' (' + row.hops.length + ')' : '-';
    const robots = row.robotsAllowed === null ? '-' : (row.robotsAllowed ? i18n('Yes') : i18n('No'));
    const indexClass = row.indexable === i18n('Yes') ? 'ok' : (row.indexable === i18n('No') ? 'bad' : '');
    return `<tr id="row-${row.index}">
      <td class="n">${row.index}</td>
      <td title="${esc(row.url)}"><a href="${esc(row.url)}" target="_blank">${esc(row.url)}</a>${partial}</td>
      <td><span class="pill ${statusClass}">${statusText}</span></td>
      <td title="${esc(chainText(row))}">${esc(hops)}</td>
      <td title="${esc(row.finalUrl)}">${row.finalUrl && row.finalUrl !== row.url ? esc(row.finalUrl) : '-'}</td>
      <td title="${esc(row.title || row.contentType)}">${esc(row.title)}<span class="count${row.title && Helpers.strLenPx(row.title) > state.titlePxMax ? ' over' : ' within'}">${row.title ? ' (' + row.title.length + ')' : esc(row.contentType)}</span></td>
      <td title="${esc(row.description)}">${esc(row.description)}<span class="count${row.description.length > state.descMax ? ' over' : ' within'}">${row.description ? ' (' + row.description.length + ')' : ''}</span></td>
      <td title="${esc(row.canonical)}">${esc(row.canonical) || '-'}</td>
      <td>${esc(row.metaRobots) || '-'}</td>
      <td>${esc(row.xRobots) || '-'}</td>
      <td>${robots}</td>
      <td title="${esc(row.reason)}">${row.indexable ? '<span class="pill ' + indexClass + '">' + esc(row.indexable) + '</span>' : '-'}${row.reason ? '<span class="count reason">' + esc(row.reason) + '</span>' : ''}</td>
    </tr>`;
  };

  const csvRows = function () {
    const headers = [i18n('URL'), i18n('Status'), i18n('Redirects'), i18n('RedirectChain'), i18n('FinalURL'), i18n('Title'), i18n('TitleChars'), i18n('Description'), i18n('DescChars'), i18n('Canonical'), i18n('MetaRobots'), i18n('XRobotsTag'), 'H1', i18n('RobotsTxt'), i18n('Indexable'), i18n('Reason'), i18n('Analysis')];
    const rows = state.rows.filter(r => !r.pending).map(function (row) {
      const robots = row.robotsAllowed === null ? '' : (row.robotsAllowed ? i18n('Yes') : i18n('No'));
      const analysis = row.aborted || row.error ? '' : (row.partial ? i18n('PartialAnalysis', [String(BODY_MAX_MB)]) : i18n('CompleteAnalysis'));
      return [row.url, row.aborted ? i18n('Stopped') : (row.error ? row.error : row.status), row.hops.length, chainText(row), row.finalUrl, row.title, row.title.length, row.description, row.description.length, row.canonical, row.metaRobots, row.xRobots, row.h1, robots, row.indexable, row.reason, analysis];
    });
    return [headers].concat(rows);
  };

  const download = function () {
    const csv = CSV.stringify(csvRows(), ',');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv' });
    const filename = 'bulk-url-check-' + Helpers.getDate('YYYY-MM-DD') + '.csv';
    Helpers.saveToFile(window.URL.createObjectURL(blob), filename);
  };

  const copy = function () {
    const textarea = document.createElement('textarea');
    document.body.appendChild(textarea);
    textarea.value = CSV.stringify(csvRows(), '\t');
    textarea.select();
    document.execCommand('copy');
    textarea.parentNode.removeChild(textarea);
    $status.text(i18n('Copied'));
  };

  init();

})();
