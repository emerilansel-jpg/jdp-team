/**
 * The Rank Tracker page (4.1.0). Everything it shows comes from the background (js/RankStore.js, rank.* messages):
 * the state (domains, keywords, account, run) and the light rows of every check (hosts by position). Every value
 * that came from a results page (titles, hosts) is escaped before it enters the page.
 */
(function () {

  const i18n = chrome.i18n.getMessage.bind(chrome);
  const esc = Helpers.escapeHTML;

  let state = null;
  let lite = {};          // key -> [{id, t, h: [[position, host]]}] oldest first
  let domain = '';        // the domain the table shows
  let openKeys = {};      // the opened keywords: key -> { a, b, diff } (the two checks compared, the comparison's rows)
  let shownKeys = [];     // the keys of the page of the table that is on screen
  let filter = '';
  let lastSig = '';
  let sort = { col: 'last', dir: -1 };   // the table's order (owner 2026-11-14: sortable); default = newest check first
  let page = 0;
  // keywords per page: 10 by default, the user's choice of 10, 20, 50 or 100 is remembered in this browser
  const SIZES = [10, 20, 50, 100];
  let PER_PAGE = 10;
  try { const v = parseInt(localStorage.getItem('rankPerPage'), 10); if (SIZES.indexOf(v) !== -1) PER_PAGE = v; } catch (e) { }

  const send = (cmd, data) => new Promise(resolve => {
    try {
      chrome.runtime.sendMessage({ cmd: cmd, data: data }, res => { void chrome.runtime.lastError; resolve(res === undefined ? null : res); });
    } catch (e) { resolve(null); }
  });

  const dateText = (ts, time) => {
    const o = time ? { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' } : { day: 'numeric', month: 'short', year: 'numeric' };
    try { return new Date(ts).toLocaleString(undefined, o); } catch (e) { return new Date(ts).toISOString().slice(0, time ? 16 : 10); }
  };

  // the position of a domain in a check: its own host or a subdomain of it; null = not on the page
  // SM410-012: a domain is compared in the form the result addresses come in (bücher.de = xn--bcher-kva.de)
  const canonCache = {};
  const canon = d => {
    if (canonCache[d] === undefined) { try { canonCache[d] = new URL('http://' + d).hostname.toLowerCase().replace(/^www\./, '') || d; } catch (e) { canonCache[d] = d; } }
    return canonCache[d];
  };
  const posOf = function (row, d) {
    let best = null;
    d = canon(d);
    (row.h || []).forEach(pair => {
      const host = String(pair[1] || ''), pos = parseInt(pair[0], 10);   // SM410-016: a position is a number here, whatever was stored
      if (!(pos >= 1)) return;
      if (host === d || host.slice(-d.length - 1) === '.' + d) { if (best === null || pos < best) best = pos; }
    });
    return best;
  };
  const mine = host => state.domains.some(d => { d = canon(d); return host === d || host.slice(-d.length - 1) === '.' + d; });
  const hostOf = url => { try { return new URL(url).hostname.toLowerCase().replace(/^www\./, ''); } catch (e) { return ''; } };
  const depth = row => Math.max(10, (row.h || []).length);

  const load = function () {
    return Promise.all([send('rank.state'), send('rank.lite')]).then(res => {
      state = res[0] || { domains: [], keywords: [], account: null, run: null, googleSignedOut: false, limit: 100, maxDomains: 10, auto: true, lastExport: 0 };
      lite = {};
      (res[1] || []).forEach(r => { (lite[r.key] = lite[r.key] || []).push(r); });
      Object.keys(lite).forEach(k => lite[k].sort((a, b) => a.t - b.t));
      if (state.domains.indexOf(domain) === -1) domain = state.domains[0] || '';
      // Nothing is drawn again when nothing changed (owner 2026-11-14: the open tables flickered under the pointer
      // every time the tab came back in front, because the sync that runs then redrew the whole table). The time of
      // the last sync is not a change of the table: only the account line shows it.
      const sig = JSON.stringify([state.domains, state.keywords, state.limit, state.auto, state.googleSignedOut, state.lastExport, !!state.account, state.account && state.account.error,
        state.run && [state.run.active, state.run.index, state.run.phase], res[1] && res[1].length, (res[1] || []).reduce((m, r) => Math.max(m, r.id), 0)]);
      if (sig === lastSig) { renderAccount(); renderRun(); return; }
      lastSig = sig;
      render();
    });
  };

  /* ---------- cells ---------- */

  const posCell = p => p === null ? '<span class="dim" title="' + esc(i18n('RankBelowTitle')) + '">&gt;10</span>' : esc(String(p));

  const changeCell = function (cur, prev, known) {
    if (!known) return '<span class="dim">-</span>';
    if (cur === null && prev === null) return '<span class="dim">-</span>';
    if (cur === null) return '<span class="down" title="' + esc(i18n('RankLeftTitle', [String(prev)])) + '">&#9660;</span>';
    if (prev === null) return '<span class="up" title="' + esc(i18n('RankEnteredTitle')) + '">&#9650;</span>';
    if (cur === prev) return '<span class="dim">-</span>';
    return cur < prev ? '<span class="up">&#9650; ' + (prev - cur) + '</span>' : '<span class="down">&#9660; ' + (cur - prev) + '</span>';
  };

  // One point per day in the lines (owner 2026-11-14): a keyword checked several times in a day shows that day's
  // LAST check, the one the Position column shows too. The comparison lists and the Checks count keep every check.
  const daily = function (rows) {
    const out = [];
    let lastDay = '';
    rows.forEach(r => {
      const dt = new Date(r.t), day = dt.getFullYear() + '-' + dt.getMonth() + '-' + dt.getDate();
      if (day === lastDay) out[out.length - 1] = r; else out.push(r);
      lastDay = day;
    });
    return out;
  };

  const spark = function (all, d) {
    const rows = daily(all);
    const vals = rows.slice(-30).map(r => posOf(r, d));
    if (vals.length < 2) return '';
    const pts = vals.map((v, i) => (2 + i * 76 / (vals.length - 1)).toFixed(1) + ',' + (v === null ? 20 : 2 + Math.min(9, v - 1) * 16 / 9).toFixed(1));
    return '<svg class="spark" viewBox="0 0 80 22"><polyline points="' + pts.join(' ') + '"/></svg>';
  };

  // The chart shows EVERY site of the first page (owner 2026-11-14), not only the user's domains: the domain chosen
  // above is orange, each other site of the latest check has its own colour, and a site that was on the first page
  // and no longer is, is grey. The comparison's # numbers below carry the same colours, so they are the legend.
  const ORANGE = '#dc7824', GREY = '#b4b8bd';
  const OTHERS = ['#2f6fb5', '#3a8f3a', '#8a4fb5', '#1f8f8f', '#b5484f', '#7a7a2a', '#4f5fb5', '#c2548f', '#5f8f5f', '#8f6a3a', '#3f8fbf', '#6a5fa0'];
  const isChosen = host => { const d = domain ? canon(domain) : ''; return !!d && (host === d || host.slice(-d.length - 1) === '.' + d); };
  const colorsOf = function (all) {
    const rows = daily(all), last = rows[rows.length - 1], map = {};
    let i = 0;
    ((last && last.h) || []).slice().sort((p, q) => p[0] - q[0]).forEach(pair => {
      const h = pair[1];
      if (h && !map[h] && !isChosen(h)) map[h] = OTHERS[i++ % OTHERS.length];
    });
    return host => isChosen(host) ? ORANGE : (map[host] || GREY);
  };

  const chartWidth = function () { const main = document.querySelector('#main'); return Math.max(860, Math.round(((main && main.clientWidth) || 0) - 100)); };
  // SM410-023: an open chart is drawn again when the page's width changes (a window resize, a zoom), or its old drawing
  // would be scaled with its text. Each chart is compared by the width IT was drawn at (its viewBox), never by a
  // remembered one: a table render in the middle of a resize draws charts at the width of that moment. Only the
  // drawing is replaced: the open keywords, the two checks compared and the scroll position stay. The width alone
  // is compared, so the chart's own height never starts a redraw.
  let redrawTimer = null;
  const redrawCharts = function () {
    const w = chartWidth();
    $('#rank-table tr.detail').each(function () {
      const key = this.getAttribute('data-key'), rows = lite[key] || [], $box = $(this).find('.js-chart'), svg = $box.find('svg.chart')[0];
      if (!openKeys[key] || !rows.length || !$box[0]) return;
      const drawn = svg ? parseFloat((svg.getAttribute('viewBox') || '').split(' ')[2]) : NaN;
      if (drawn !== w) $box.html(chart(rows));
    });
  };
  const onWidthChange = function () { clearTimeout(redrawTimer); redrawTimer = setTimeout(redrawCharts, 150); };
  const chart = function (all) {
    const rows = daily(all);
    // drawn at the width the page gives it (the page takes the whole window since r104), so a wide window gets a
    // wider chart of the same height and the same text size, not a magnified one
    const W = chartWidth(), H = 230, L = 46, T = 14, pw = W - L - 20, ph = 170, n = rows.length;
    const x = i => n === 1 ? L + pw / 2 : L + i * pw / (n - 1);
    const y = v => T + (v === null ? 10.9 : Math.min(10, v) - 1) * ph / 10;
    const f = v => v.toFixed(1);
    let g = '', hits = '';
    [1, 3, 5, 7, 10].forEach(p => { g += '<line class="grid" x1="' + L + '" x2="' + (W - 20) + '" y1="' + f(y(p)) + '" y2="' + f(y(p)) + '"/><text class="ax" x="' + (L - 10) + '" y="' + f(y(p) + 4) + '" text-anchor="end">' + p + '</text>'; });
    g += '<line class="grid" stroke-dasharray="3 4" x1="' + L + '" x2="' + (W - 20) + '" y1="' + f(y(null)) + '" y2="' + f(y(null)) + '"/><text class="ax" x="' + (L - 10) + '" y="' + f(y(null) + 4) + '" text-anchor="end">&gt;10</text>';
    const step = Math.max(1, Math.ceil(n / 8));
    // a date under every step-th point and under the last one; a stepped date too close to the last is left out
    // (owner 2026-11-14: "13 Nov" and "14 Nov" printed over each other)
    rows.forEach((r, i) => { if ((i % step === 0 && (n - 1 - i) * pw / Math.max(1, n - 1) >= 56) || i === n - 1) g += '<text class="ax" x="' + f(x(i)) + '" y="' + (H - 4) + '" text-anchor="' + (i === 0 ? 'start' : (i === n - 1 ? 'end' : 'middle')) + '">' + esc(new Date(r.t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })) + '</text>'; });
    const hitR = f(Math.max(4, Math.min(11, pw / Math.max(1, n - 1) / 2)));
    const tip = (v, host, r) => esc((v === null ? '>10' : String(v)) + '  ·  ' + host + '  ·  ' + dateText(r.t));
    const color = colorsOf(all);
    // the other sites: a point where the site was on the page, a line between neighbouring days, a gap elsewhere
    const series = {};
    rows.forEach((r, i) => (r.h || []).forEach(pair => {
      const h = pair[1];
      if (!h || isChosen(h)) return;
      const sr = series[h] = series[h] || {};
      if (sr[i] === undefined || pair[0] < sr[i]) sr[i] = pair[0];
    }));
    const hosts = Object.keys(series);
    // drawn grey first, then the coloured ones, the chosen domain last: what matters most lies on top
    hosts.filter(h => color(h) === GREY).concat(hosts.filter(h => color(h) !== GREY)).forEach(h => {
      const c = color(h), grey = c === GREY, sr = series[h];
      let run = [];
      const flush = () => { if (run.length > 1) g += '<polyline class="' + (grey ? 'gone' : 'other') + '" stroke="' + c + '" points="' + run.join(' ') + '"/>'; run = []; };
      for (let i = 0; i < n; i++) {
        if (sr[i] === undefined) { flush(); continue; }
        const px = f(x(i)), py = f(y(sr[i]));
        run.push(px + ',' + py);
        if (n <= 60) g += '<circle fill="' + c + '" cx="' + px + '" cy="' + py + '" r="' + (grey ? 2 : 2.6) + '"/>';
        hits += '<circle class="hit" cx="' + px + '" cy="' + py + '" r="' + hitR + '" data-tip="' + tip(sr[i], h, rows[i]) + '"/>';
      }
      flush();
    });
    if (domain) {
      const pts = rows.map((r, i) => [x(i), y(posOf(r, domain))]);
      g += '<polyline stroke="' + ORANGE + '" points="' + pts.map(p => f(p[0]) + ',' + f(p[1])).join(' ') + '"/>';
      if (n <= 60) pts.forEach(p => { g += '<circle fill="' + ORANGE + '" cx="' + f(p[0]) + '" cy="' + f(p[1]) + '" r="3.5"/>'; });
      pts.forEach((p, i) => { hits += '<circle class="hit" cx="' + f(p[0]) + '" cy="' + f(p[1]) + '" r="' + hitR + '" data-tip="' + tip(posOf(rows[i], domain), domain, rows[i]) + '"/>'; });
    }
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '">' + g + hits + '</svg>';
  };

  /* ---------- the page ---------- */

  const renderAccount = function () {
    const $b = $('#account-band').empty();
    const a = state.account;
    if (a) {
      // SM410-003: keywords the account did not take (its limit) are named, not passed over as "saved"
      const when = (a.lastSync ? i18n('RankLastSaved', [dateText(a.lastSync, true)]) : i18n('RankSaving')) + (a.refused ? ' · ' + i18n('RankNotAllSaved', [String(a.refused), String(state.limit)]) : '');
      $b.append($('<div class="grow"/>').append($('<b/>').text(i18n('RankSavedToAccount')), ' ', $('<span class="dim"/>').text(a.email + ' · ' + (a.error ? i18n('RankSyncError', [a.error]) : when))));
      $b.append($('<button class="btn ghost sm"/>').text(i18n('RankExport')).click(doExport), $('<button class="btn ghost sm"/>').text(i18n('RankSignOut')).click(() => send('rank.signout').then(load)));
      return;
    }
    $b.append($('<div class="grow"/>').append($('<b/>').text(i18n('RankLocalOnly')), ' ', document.createTextNode(i18n('RankSignInPitch'))));
    $b.append($('<button class="btn sm"/>').text(i18n('RankSignIn')).click(() => chrome.tabs.create({ url: 'https://keywordseverywhere.com/account/sign-in?for=seominion' })),
      $('<button class="btn ghost sm"/>').text(i18n('RankExport')).click(doExport), $('<button class="btn ghost sm"/>').text(i18n('RankImport')).click(() => $('#import-file').val('').click()));
  };

  const renderRun = function () {
    const r = state.run;
    const active = !!(r && r.active);
    $('#run-band').toggleClass('hidden', !active);
    $('#btn-check-all').prop('disabled', active || !state.keywords.length);
    $('#google-band').toggleClass('hidden', !state.googleSignedOut);
    if (!active) return;
    const stalled = r.phase === 'collect' && Date.now() - r.stepAt > 60000;
    $('#run-text').text(i18n('RankRunProgress', [String(r.index), String(r.keys.length)]) + (stalled ? ' ' + i18n('RankRunStalled') : ''));
  };

  const renderDomains = function () {
    const $l = $('#domain-list').empty();
    state.domains.forEach((d, i) => {
      const $d = $('<span class="dom"/>').toggleClass('on', d === domain).append($('<i/>').css('background', d === domain ? ORANGE : GREY), document.createTextNode(d));
      $d.append($('<button type="button"/>').attr('title', i18n('RankRemoveDomain')).html('&times;').click(e => { e.stopPropagation(); send('rank.domains.set', { domains: state.domains.filter(x => x !== d) }).then(load); }));
      $d.click(() => { domain = d; render(); });
      $l.append($d);
    });
  };

  const rowHtml = function (k) {
    const rows = lite[k.key] || [];
    const last = rows[rows.length - 1], prev = rows[rows.length - 2];
    const open = !!openKeys[k.key];
    let cells;
    if (!rows.length || !domain) {
      cells = '<td class="r big"><span class="dim">-</span></td><td class="r"><span class="dim">-</span></td><td class="r"><span class="dim">-</span></td><td class="r"><span class="dim">-</span></td><td></td>';
    } else {
      const all = rows.map(r => posOf(r, domain));
      const seen = all.filter(v => v !== null);
      cells = '<td class="r big">' + posCell(all[all.length - 1]) + '</td><td class="r">' + changeCell(all[all.length - 1], prev ? all[all.length - 2] : null, !!prev) + '</td>' +
        '<td class="r">' + (seen.length ? Math.min.apply(null, seen) : '<span class="dim">-</span>') + '</td><td class="r">' + posCell(all[0]) + '</td><td>' + spark(rows, domain) + '</td>';
    }
    return '<tr class="' + (open ? 'open' : '') + '" data-key="' + esc(k.key) + '"><td class="kw">' + esc(k.query) + '</td><td>' + esc(k.host.replace(/^www\./, '') + (k.gl ? ' · ' + k.gl : '') + (k.hl ? ' · ' + k.hl : '')) + '</td>' + cells +
      '<td class="r">' + rows.length + '</td><td>' + (last ? esc(dateText(last.t)) : '<span class="dim">-</span>') + '</td><td class="r"><button type="button" class="tog js-open" title="' + esc(i18n(open ? 'RankClose' : 'RankOpen')) + '" aria-label="' + esc(i18n(open ? 'RankClose' : 'RankOpen')) + '" aria-expanded="' + open + '"><svg viewBox="0 0 16 16" aria-hidden="true"><polyline points="' + (open ? '3,10.5 8,5.5 13,10.5' : '3,5.5 8,10.5 13,5.5') + '"/></svg></button></td></tr>' +
      (open ? '<tr class="detail" data-key="' + esc(k.key) + '"><td colspan="10"></td></tr>' : '');
  };

  const render = function () {
    $('#check-all-tip').text(i18n('RankCheckAllTip'));
    $('#auto-check').prop('checked', !!state.auto);
    renderRun();
    renderAccount();
    renderDomains();
    $('#kw-count').text('(' + state.keywords.length + ')');
    $('#table-cap').html(domain ? esc(i18n('RankPositionsOf')) + ' <b>' + esc(domain) + '</b>' : esc(i18n('RankAddDomainFirst')));
    const f = filter.toLowerCase();
    // the value a column sorts by; null = nothing to show there (always at the end, whatever the direction)
    const val = function (k) {
      const rows = lite[k.key] || [], n = rows.length;
      if (sort.col === 'keyword') return k.query.toLowerCase();
      if (sort.col === 'google') return k.host + ' ' + k.gl + ' ' + k.hl;
      if (sort.col === 'checks') return n;
      if (sort.col === 'last') return n ? rows[n - 1].t : null;
      if (!n || !domain) return null;
      const all = rows.map(r => posOf(r, domain)), seen = all.filter(v => v !== null);
      const p = v => v === null ? 11 : v;   // below the first page sorts behind position 10
      if (sort.col === 'pos') return p(all[n - 1]);
      if (sort.col === 'first') return p(all[0]);
      if (sort.col === 'best') return seen.length ? Math.min.apply(null, seen) : null;
      if (sort.col === 'change') return n > 1 ? p(all[n - 2]) - p(all[n - 1]) : null;   // places gained
      return null;
    };
    const list = state.keywords.filter(k => !f || k.query.toLowerCase().indexOf(f) !== -1).map(k => ({ k: k, v: val(k) })).sort((a, b) => {
      if (a.v === null || b.v === null) return a.v === b.v ? b.k.added - a.k.added : (a.v === null ? 1 : -1);
      if (a.v === b.v) return a.k.query.toLowerCase() < b.k.query.toLowerCase() ? -1 : 1;
      return (a.v < b.v ? -1 : 1) * sort.dir;
    }).map(x => x.k);
    $('#rank-table thead th[data-sort]').each(function () {
      const on = this.getAttribute('data-sort') === sort.col;
      $(this).find('.sortmark').remove();
      $(this).attr('aria-sort', on ? (sort.dir > 0 ? 'ascending' : 'descending') : 'none');
      if (on) $(this).append($('<span class="sortmark"/>').text(sort.dir > 0 ? ' \u25B2' : ' \u25BC'));
    });
    // pages, beside the filter
    const total = list.length, pages = Math.max(1, Math.ceil(total / PER_PAGE));
    page = Math.max(0, Math.min(page, pages - 1));
    $('#pager').toggleClass('hidden', total <= PER_PAGE);
    $('#per-page').toggleClass('hidden', total <= SIZES[0]).val(String(PER_PAGE));
    $('#pager-text').text(total ? i18n('RankPageOf', [String(page * PER_PAGE + 1), String(Math.min(total, (page + 1) * PER_PAGE)), String(total)]) : '');
    $('#pager-prev').prop('disabled', page === 0);
    $('#pager-next').prop('disabled', page >= pages - 1);
    const shown = list.slice(page * PER_PAGE, (page + 1) * PER_PAGE);
    $('#rank-table tbody').html(shown.length ? shown.map(rowHtml).join('') : '<tr><td colspan="10" class="empty">' + esc(i18n(state.keywords.length ? 'RankNoMatch' : 'RankEmpty')) + '</td></tr>');
    shownKeys = shown.map(k => k.key);
    shown.forEach(k => { if (openKeys[k.key]) renderDetail(k.key); });
    const anyOpen = shownKeys.some(key => openKeys[key]), allOpen = shownKeys.length > 0 && shownKeys.every(key => openKeys[key]);
    $('#btn-open-all').prop('disabled', !shownKeys.length || allOpen);
    $('#btn-close-all').prop('disabled', !Object.keys(openKeys).length);
  };

  const note = text => $('#setup-note').text(text || '').toggleClass('hidden', !text);

  /* ---------- an opened keyword ---------- */


  const renderDetail = function (openKey) {
    const $td = $('#rank-table tr.detail').filter(function () { return this.getAttribute('data-key') === openKey; }).children('td');
    const rows = lite[openKey] || [];
    const pick = openKeys[openKey];   // a = the later of the two checks compared (ids)
    if (!$td[0]) return;
    const k = state.keywords.filter(x => x.key === openKey)[0];
    if (!k || !pick) { delete openKeys[openKey]; return; }
    const ids = rows.map(r => r.id);
    if (ids.indexOf(pick.a) === -1) pick.a = ids[ids.length - 1] || 0;
    if (ids.indexOf(pick.b) === -1 || pick.b === pick.a) pick.b = ids[ids.length - 2] || 0;
    const legend = (domain ? '<span class="lg"><i style="border-color:' + ORANGE + '"></i>' + esc(domain) + '</span>' : '') + '<span class="lg"><i style="border-color:' + GREY + '"></i>' + esc(i18n('RankGoneLegend')) + '</span>';
    const opts = sel => rows.slice().reverse().map(r => '<option value="' + r.id + '"' + (r.id === sel ? ' selected' : '') + '>' + esc(dateText(r.t, true)) + ' (' + r.h.length + ')</option>').join('');
    let html = '<div class="bar"><b>' + esc(i18n('RankChartTitle')) + '</b>' + legend + '<span class="grow"></span><button class="btn sm js-check-now">' + esc(i18n('RankCheckNow')) + '</button></div>';
    html += rows.length ? '<div class="inner js-chart" style="padding:10px 6px 4px">' + chart(rows) + '</div>' : '<div class="inner"><div class="empty">' + esc(i18n('RankNoChecksYet')) + '</div></div>';
    html += '<div class="bar" style="margin-top:16px"><b>' + esc(i18n('RankWhatChanged')) + '</b>';
    if (rows.length >= 2) html += '<span>' + esc(i18n('CompareSnapshot')) + '</span><select class="field xs js-a">' + opts(pick.a) + '</select><span>' + esc(i18n('RankWith')) + '</span><select class="field xs js-b">' + opts(pick.b) + '</select>';
    html += '<span class="grow"></span>' + (rows.length >= 2 ? '<button class="btn ghost sm js-dl">' + esc(i18n('DownloadComparison')) + '</button>' : '') +
      '<button class="btn ghost sm js-untrack">' + esc(i18n('RankStopTracking')) + '</button></div><div class="inner js-diff"></div>';
    $td.html(html);
    $td.find('.js-a').change(function () { pick.a = parseInt(this.value, 10); renderDiff(openKey, $td); });
    $td.find('.js-b').change(function () { pick.b = parseInt(this.value, 10); renderDiff(openKey, $td); });
    $td.find('.js-check-now').click(() => startRun([openKey]));
    // no "Delete this check" (owner 2026-11-14: confusing beside the keyword's own button, and nobody minds an extra check)
    $td.find('.js-untrack').click(() => { if (window.confirm(i18n('RankStopTrackingConfirm'))) { delete openKeys[openKey]; send('rank.keyword.remove', { key: openKey }).then(load); } });
    $td.find('.js-dl').click(() => downloadDiff(k, pick.diff || []));
    renderDiff(openKey, $td);
  };

  const renderDiff = function (key, $td) {
    const $d = $td.find('.js-diff');
    const pick = openKeys[key];
    if (!$d[0] || !pick) return;
    if (!pick.a) { $d.html(''); return; }
    Promise.all([send('rank.check.get', { id: pick.a }), pick.b ? send('rank.check.get', { id: pick.b }) : Promise.resolve(null)]).then(res => {
      const now = res[0], before = res[1];
      if (!now) { $d.html(''); return; }
      const norm = u => String(u || '').replace(/#.*$/, '').replace(/\/$/, '').toLowerCase();
      const prevBy = {};
      ((before && before.results) || []).forEach(r => { prevBy[norm(r.url)] = r; });
      const seen = {};
      const diffRows = pick.diff = (now.results || []).map(r => {
        const p = prevBy[norm(r.url)];
        if (p) seen[norm(r.url)] = true;
        return { position: r.position, was: p ? p.position : '', url: r.url, title: r.title, kind: !before ? 'only' : (!p ? 'new' : (p.position === r.position ? 'same' : (p.position > r.position ? 'up' : 'down'))), by: p ? Math.abs(p.position - r.position) : 0 };
      });
      ((before && before.results) || []).forEach(r => { if (!seen[norm(r.url)]) diffRows.push({ position: '', was: r.position, url: r.url, title: r.title, kind: 'gone', by: 0 }); });
      const dash = v => v === '' ? '<span class="dim">-</span>' : esc(v);
      const color = colorsOf(lite[key] || []);   // the chart's colours: the # numbers are its legend
      const sign = function (r) {
        if (r.kind === 'up') return '<span class="up">&#9650; ' + r.by + '</span>';
        if (r.kind === 'down') return '<span class="down">&#9660; ' + r.by + '</span>';
        if (r.kind === 'new') return '<span class="tipwrap sign" tabindex="0"><span class="up">+</span><span class="tipbox">' + esc(i18n('RankNewTip')) + '</span></span>';
        if (r.kind === 'gone') return '<span class="tipwrap sign" tabindex="0"><span class="down">&times;</span><span class="tipbox">' + esc(i18n('RankGoneTip', [String(r.was)])) + '</span></span>';
        return '<span class="dim">-</span>';
      };
      $d.html('<table class="tbl"><thead><tr><th class="r">#</th><th class="r">' + esc(i18n('RankWas')) + '</th><th class="r">' + esc(i18n('Change')) + '</th><th>' + esc(i18n('Site')) + '</th><th>' + esc(i18n('Title')) + '</th></tr></thead><tbody>' +
        diffRows.map(r => '<tr class="' + (mine(hostOf(r.url)) ? 'mine' : '') + '"><td class="r num" style="color:' + color(hostOf(r.url)) + '">' + dash(r.position) + '</td><td class="r' + (r.position === '' ? ' num" style="color:' + color(hostOf(r.url)) : '') + '">' + dash(r.was) + '</td><td class="r">' + sign(r) + '</td><td title="' + esc(r.url) + '">' + esc(hostOf(r.url)) + '</td><td>' + esc(r.title) + '</td></tr>').join('') + '</tbody></table>');
    });
  };

  const save = function (text, type, filename) {
    Helpers.saveToFile(window.URL.createObjectURL(new Blob([text], { type: type })), filename);
  };

  const downloadDiff = function (k, diffRows) {
    const label = { up: i18n('ChangeUp', ['']), down: i18n('ChangeDown', ['']), new: i18n('ChangeNew'), gone: i18n('ChangeDropped', ['']), same: i18n('ChangeSame'), only: '' };
    const rows = [[i18n('Position'), i18n('PreviousPosition'), i18n('Change'), i18n('URL'), i18n('Title')]].concat(diffRows.map(r => [r.position, r.was, r.kind === 'up' ? '+' + r.by : (r.kind === 'down' ? '-' + r.by : $.trim(label[r.kind]).replace(/\s*\(.*$/, '')), r.url, r.title]));
    save('﻿' + CSV.stringify(rows, ','), 'text/csv', 'rank-comparison-' + k.query.replace(/[^a-z0-9]+/gi, '-').toLowerCase() + '-' + Helpers.getDate('YYYY-MM-DD') + '.csv');
  };

  const downloadCsv = function () {
    const rows = [[i18n('Keyword'), 'Google', i18n('RankDomain'), i18n('Position'), i18n('PreviousPosition'), i18n('RankBest'), i18n('RankFirst'), i18n('RankChecks'), i18n('RankLastChecked')]];
    state.keywords.forEach(k => {
      const r = lite[k.key] || [];
      state.domains.forEach(d => {
        const all = r.map(x => posOf(x, d)), seen = all.filter(v => v !== null);
        const cell = v => v === null || v === undefined ? (r.length ? '>10' : '') : v;
        rows.push([k.query, k.host, d, cell(all[all.length - 1]), r.length > 1 ? cell(all[all.length - 2]) : '', seen.length ? Math.min.apply(null, seen) : '', cell(all[0]), r.length, r.length ? new Date(r[r.length - 1].t).toISOString().slice(0, 16).replace('T', ' ') : '']);
      });
    });
    save('﻿' + CSV.stringify(rows, ','), 'text/csv', 'rank-tracker-' + Helpers.getDate('YYYY-MM-DD') + '.csv');
  };

  const doExport = function () {
    send('rank.export').then(data => {
      if (!data) return;
      save(JSON.stringify(data), 'application/json', 'seominion-rank-tracker-' + Helpers.getDate('YYYY-MM-DD') + '.json');
      load();
    });
  };

  const doImport = function (file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function () {
      let data = null;
      try { data = JSON.parse(String(reader.result)); } catch (e) { }
      send('rank.import', { data: data }).then(res => {
        note(res && res.ok ? i18n('RankImported', [String(res.checks)]) + (res.refused ? ' ' + limitText() : '') : i18n('RankImportFailed'));
        load();
      });
    };
    reader.readAsText(file);
  };

  const limitText = () => i18n('RankKeywordLimit', [String(state.limit)]);

  const startRun = function (keys) {
    send('rank.run.start', { delay: parseInt($('#run-delay').val(), 10) || 30, keys: keys || null }).then(res => {
      if (res && res.ok) { note(''); load(); return; }
      note(i18n(res && res.reason === 'paa' ? 'RankRunPaaBusy' : (res && res.reason === 'running' ? 'RankRunBusy' : 'RankRunFailed')));
    });
  };

  const addKeyword = function () {
    const query = $.trim($('#kw-input').val());
    if (!query) return;
    let host = $.trim($('#kw-host').val()).toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '') || 'www.google.com';
    if (/^google\./.test(host)) host = 'www.' + host;
    if (!/^www\.google\.[a-z.]{2,10}$/.test(host)) { note(i18n('RankGoogleHostInvalid')); return; }
    send('rank.keyword.add', { query: query, host: host, gl: '', hl: '' }).then(res => {
      if (res && res.ok) { $('#kw-input').val(''); note(''); }
      else note(res && res.reason === 'limit' ? limitText() : i18n('RankKeywordInvalid'));
      load();
    });
  };

  const addDomain = function () {
    const raw = $.trim($('#domain-input').val());
    if (!raw) return;
    if (state.domains.length >= state.maxDomains) { note(i18n('RankDomainLimit', [String(state.maxDomains)])); return; }
    send('rank.domains.set', { domains: state.domains.concat([raw]) }).then(list => {
      if (Array.isArray(list) && list.length > state.domains.length) { $('#domain-input').val(''); note(''); domain = list[list.length - 1]; }
      else note(i18n('RankDomainInvalid'));
      load();
    });
  };

  const init = function () {
    Localize.init();
    $('#domain-input').attr('placeholder', i18n('RankAddDomain'));
    $('#kw-filter').attr('placeholder', i18n('RankFilter')).on('input', function () { filter = $.trim(this.value); page = 0; render(); });
    $('#per-page').attr('title', i18n('RankPerPage')).attr('aria-label', i18n('RankPerPage')).html(SIZES.map(n => '<option value="' + n + '">' + n + '</option>').join('')).change(function () {
      PER_PAGE = parseInt(this.value, 10) || 10;
      try { localStorage.setItem('rankPerPage', String(PER_PAGE)); } catch (e) { }
      page = 0;
      render();
    });
    // the chart's points answer the pointer at once (a title attribute waits a second): position, domain, day
    const $tip = $('<div class="charttip hidden"/>').appendTo(document.body);
    $('#rank-table').on('mouseenter mousemove', 'circle.hit', function (e) {
      $tip.text(this.getAttribute('data-tip')).removeClass('hidden');
      const w = $tip.outerWidth(), x = Math.max(8, Math.min(window.innerWidth - w - 8, e.clientX - w / 2));
      $tip.css({ left: x + 'px', top: (e.clientY - $tip.outerHeight() - 14) + 'px' });
    }).on('mouseleave', 'circle.hit', () => $tip.addClass('hidden'));
    // open / close every keyword of the page on screen (owner 2026-11-14)
    $('#btn-open-all').attr('title', i18n('RankOpenAll')).attr('aria-label', i18n('RankOpenAll')).click(() => { shownKeys.forEach(key => { if (!openKeys[key]) openKeys[key] = { a: 0, b: 0, diff: [] }; }); render(); });
    $('#btn-close-all').attr('title', i18n('RankCloseAll')).attr('aria-label', i18n('RankCloseAll')).click(() => { openKeys = {}; render(); });
    $('#pager-prev').attr('title', i18n('RankPagePrev')).click(() => { page--; render(); });
    $('#pager-next').attr('title', i18n('RankPageNext')).click(() => { page++; render(); });
    $('#rank-table thead').on('click', 'th[data-sort]', function () {
      const col = this.getAttribute('data-sort');
      // a first click on a column: A to Z, best position first, most checks / newest first
      sort = sort.col === col ? { col: col, dir: -sort.dir } : { col: col, dir: (col === 'checks' || col === 'last' || col === 'change') ? -1 : 1 };
      page = 0;
      render();
    });
    $('#kw-input').attr('placeholder', i18n('RankAddKeyword')).on('keydown', e => { if (e.key === 'Enter') addKeyword(); });
    $('#domain-input').on('keydown', e => { if (e.key === 'Enter') addDomain(); });
    $('#btn-kw-add').click(addKeyword);
    $('#btn-domain-add').click(addDomain);
    $('#btn-check-all').click(() => startRun(null));
    $('#btn-run-stop').click(() => send('rank.run.stop', {}).then(load));
    $('#btn-csv').click(downloadCsv);
    $('#google-text').text(i18n('RankGoogleSignedOut'));
    $('#btn-google-signin').text(i18n('RankGoogleSignIn')).click(() => chrome.tabs.create({ url: 'https://accounts.google.com/ServiceLogin?continue=' + encodeURIComponent('https://www.google.com/') }));
    $('#auto-check').change(function () { send('rank.auto.set', { value: this.checked }); });
    $('#import-file').change(function () { doImport(this.files && this.files[0]); });
    $('#rank-table').on('click', '.js-open', function () {
      const key = $(this).closest('tr').attr('data-key');
      if (openKeys[key]) delete openKeys[key]; else openKeys[key] = { a: 0, b: 0, diff: [] };
      render();
    });
    // the page follows what happens elsewhere: a check recorded on a Google tab, the run's steps, the sync, a sign-in
    // (at most 400 ms after the first of a burst of changes: a timer that started again with every change could
    // wait for as long as a long sync kept writing)
    let reload = null;
    chrome.storage.onChanged.addListener(function (changes, area) {
      if (area !== 'local' || !(changes.rank || changes.rankRun || changes.rankGoogle)) return;
      if (!reload) reload = setTimeout(() => { reload = null; load(); }, 400);
    });
    setInterval(() => { if (state && state.run && state.run.active) renderRun(); }, 5000);
    // The page must never show an old picture (owner 2026-11-14: it showed 3 keywords until he reloaded it, with 100
    // in his account). Nothing is cached: an OPEN page only asked the account when it was loaded. Now it asks again
    // every time the tab comes back in front, every five minutes while it is in front, and shows what came back.
    let lastSync = 0;
    const syncNow = function () {
      if (document.visibilityState !== 'visible' || Date.now() - lastSync < 5000) return;
      lastSync = Date.now();
      send('rank.sync').then(load);
    };
    window.addEventListener('resize', onWidthChange);
    if (typeof ResizeObserver !== 'undefined' && document.querySelector('#main')) new ResizeObserver(onWidthChange).observe(document.querySelector('#main'));
    document.addEventListener('visibilitychange', syncNow);
    window.addEventListener('focus', syncNow);
    setInterval(() => { if (Date.now() - lastSync >= 300000) syncNow(); }, 30000);
    load().then(syncNow);
  };

  init();
})();
