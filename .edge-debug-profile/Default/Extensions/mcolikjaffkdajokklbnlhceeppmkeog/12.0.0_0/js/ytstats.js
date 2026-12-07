(function(){

  var $popover;
  var popoverTimeout;


  var init = function(){
    initTheme();
    initUI();
    initPopover();
    chrome.runtime.sendMessage({cmd: 'yt.getVideoCache'}, function(data){
      if (!data || !data.videoCache || !data.avg) { $('#result').text('This report is no longer available. Go back to the page it came from and open it again.'); return; }
      processVideoData(data);
      document.title = (data && data.avg && data.avg.query) || document.title;
    });
  };


  var initTheme = function(){
    var dark = getURLParameter('darkmode');
    if (dark && dark === "true") $('html').attr('dark', true);
  };


  var initUI = function(){
    $('.xt-copy-csv').click(function(e){
      $popover.text('').hide();
      Common.exportTableToCSV({
        table: $('table'),
        method: 'copy'
      });
    });
    $('.xt-export-csv').click(function(e){
      $popover.text('').hide();
      Common.exportTableToCSV({
        table: $('table'),
        method: 'export',
        filename: 'breakdown-' + document.title.replace(/\s+/g, '_') + '.csv'
      });
    });
  };


  var initPopover = function() {
    $popover = $('<div/>')
      .attr('id', 'xt-popover')
      .appendTo( $('body') );
    var hideTimer;


    $('body').on('click', '[data-popover]',
      function(e){
        e.stopPropagation();
        var html = decodeURIComponent(this.dataset.popover);
        var rect = e.target.getBoundingClientRect();
        $popover.html(html);
        var top = document.documentElement.scrollTop + rect.top + rect.height;
        showPopover($popover, top, e.pageX - $popover.width() - 20);
      });

    $('body').on('click',
      function(e){
        if ($(e.target).closest('#xt-popover')[0] || e.target === $popover[0]) return;
        $popover.text('').hide();
      });
  };


  var showPopover = function($popover, top, left){
    // if (popoverTimeout) clearTimeout(popoverTimeout);
    popoverTimeout = setTimeout(function(){
      $popover
        .show()
        .css('top', top)
        .css('left', left);
    }, 0);
  };


  var initWindowMessaging = function(){
    window.addEventListener("message", function(event){
      var payload = event.data;
      if (typeof payload !== 'object') return;
      var cmd = payload.cmd;
      var data = payload.data;
      if (!cmd) return;
      if (cmd === 'xt.yt.videos') {
        processVideoData(data);
      }
    }, false);
  };


  var processVideoData = function(data){
    var videoCache = data.videoCache;
    var avg = data.avg;
    var order = videoCache.order;
    var html = `<div id="main-line">Full report for the YouTube search: <a href="${Common.escapeHtml(avg.url)}" id="open-query-btn">${Common.escapeHtml(avg.query || '')}</a></div>`;
    var $table = $('<table class="table">');
    var $tbody = $('<tbody />');
    $table.append('<thead><tr><th>No</th><th>Title</th><th>Channel</th><th class="centered">Views</th><th class="centered">Age</th><th>Keyword in Title</th><th>Keyword in Desc</th><th>Added in last 7 days</th><th>Added in last 6 weeks</th><th class="centered">Ranking Difficulty</th><th class="centered">Total Subscribers</th><th class="centered">Engagement Score</th><th class="centered">Views Per Day</th><th class="centered">SEO Score</th></tr></thead>');
    var index = 0;
    for (var i = 0, len = order.length; i < len; i++) {
      var href = order[i];
      var item = videoCache.cache[href];
      if (!item.ignore) index++;
      let data = $.extend({}, item, {href: href, index: index});
      let html = renderTableRow(data);
      $tbody.append(html);
    }
    $table.append($tbody);
    $('#result').append(html).append($table);
  };


  var renderTableRow = function(item) {
    var className = '';
    if (item.ignore) {
      className = 'tr-na';
      item = {
        index: '-',
        title: item.title,
        ownerChannelName: item.ownerChannelName,
        ageStr: 'n/a',
        viewCount: 'n/a',
        titleHasQuery: 'n/a',
        addedIn7Days: 'n/a',
        addedIn6Weeks: 'n/a'
      };
    }
    item.viewCountFmt = formatNumber(item.viewCount);
    var difficultyTotal = '';
    var difficultyHint = '';
    if (item.difficulty) {
      difficultyTotal = item.difficulty.total;
      difficultyHint = encodeURIComponent(item.difficulty.hint);
    }
    var advanced = item.advanced || {};
    var seoScoreHint = advanced.hint ? encodeURIComponent(advanced.hint) : '';
    var html = [
      `<td>${item.index}</td>`,
      `<td><a href="${Common.escapeHtml(item.href)}" target="_blank">${Common.escapeHtml(item.title)}</a></td>`,
      `<td>${Common.escapeHtml(item.ownerChannelName)} ${item.verified ? verifiedIconSVG : ''}</td>`,
      `<td class="centered">${item.viewCountFmt}</td>`,
      `<td class="centered">${item.ageStr || '-'}</td>`,
      `<td class="centered">${checkMarkHTML(item.titleHasQuery)}</td>`,
      `<td class="centered">${checkMarkHTML((item.advanced || {}).descriptionHasQuery)}</td>`,
      `<td class="centered">${checkMarkHTML(item.addedIn7Days)}</td>`,
      `<td class="centered">${checkMarkHTML(item.addedIn6Weeks)}</td>`,
      `<td class="centered" data-popover="${difficultyHint}">${difficultyTotal}</td>`,
      `<td class="centered">${Common.escapeHtml((advanced.subscribersText || '').replace(/\s*subscribers?\s*$/i, ''))}</td>`,
      `<td class="centered">${advanced.engagementScore || ''}</td>`,
      `<td class="centered">${advanced.viewsPerDay || ''}</td>`,
      `<td class="centered" data-popover="${seoScoreHint}">${advanced.seoScore || ''}</td>`,
    ].join('\n');
    return `<tr class="${className}">${html}</tr>`;
  };


  var getURLParameter = function(sParam, useHash) {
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


  var formatNumber = function(n){
    var res = n;
    if (n >= 1000000000) res = parseFloat((n/1000000000).toFixed(2)) + 'G';
    else if (n >= 1000000) res = parseFloat((n/1000000).toFixed(2)) + 'M';
    else if (n > 1000) res = parseFloat((n/1000).toFixed(2)) + 'K';
    return res;
  };


  var checkMarkHTML = function(cond){
    if (cond === true) return '&#10004;';
    else return '';
  };


  var verifiedIconSVG = '<svg viewBox="0 0 24 24" preserveAspectRatio="xMidYMid meet" focusable="false" class="style-scope yt-icon" style="pointer-events: none; width: 12px; height: 12px; opacity: 0.35; vertical-align:middle;"><g class="style-scope yt-icon"><path fill-rule="evenodd" clip-rule="evenodd" d="M12,2C6.48,2,2,6.48,2,12s4.48,10,10,10s10-4.48,10-10 S17.52,2,12,2z M9.92,17.93l-4.95-4.95l2.05-2.05l2.9,2.9l7.35-7.35l2.05,2.05L9.92,17.93z" class="style-scope yt-icon"></path></g></svg>';


  return {
    init: init
  };

})().init();
