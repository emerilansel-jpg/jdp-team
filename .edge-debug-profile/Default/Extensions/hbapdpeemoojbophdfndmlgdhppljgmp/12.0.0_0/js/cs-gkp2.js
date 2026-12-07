var Tool = (function(){

  var source = 'gkplan';

  var observerTarget = 'body';
  var observer = null;
  var timer;

  var processedKeywords = {};


  var init = function(){
    initPage();
  };


  var initPage = function(){
    // wait for table initialization
    checkTarget();
    var timer = setInterval(function(){
      var found = checkTarget();
      if (found) clearInterval(timer);
    }, 1500);
  };


  var checkTarget = function(){
    var $target = $( observerTarget );
    if (!$target.length) return;
    initMutationObserver( $target[0] );
    // rows that were on the page before the observer was attached never come through a mutation: they get their cells
    // and their lookup here (reviewer round 1, R04)
    var rows = $target[0].querySelectorAll('.particle-table-row');
    if (rows.length) {
      for (var i = 0, len = rows.length; i < len; i++) ensureRowCells(rows[i]);
      scheduleProcessTable();
    }
    return true;
  };


  var initMutationObserver = function( target ){
    if (observer) observer.disconnect();
    observer = new MutationObserver(function(mutations) {
      mutations.forEach(function(mutation) {
        if (mutation.type === 'childList') {
          processChildList(mutation.addedNodes, mutation);
        }
      });
    });

    var config = { subtree: true, childList: true, characterData: false };
    observer.observe(target, config);
  };


  var hasClass = function(node, name){
    return !!(node.className && node.className.indexOf && node.className.indexOf(name) !== -1);
  };


  var keywordCellOf = function($row){
    var $target = $row.find('[essfield=text]');
    if (!$target[0]) $target = $row.find('[essfield=keyword]');
    return $target;
  };


  // The row's own cells (.xt-col), one per enabled metric, right after the keyword cell. Every path that requests or
  // renders figures goes through here, so a row always has its cells first and a figure never lands in a cell of
  // Google Ads (reviewer round 1, R04). Returns the cells, null when the row has no keyword cell (yet).
  var ensureRowCells = function(row){
    var $target = keywordCellOf($(row));
    if (!$target[0]) return null;
    var $cells = $target.parent().children('.xt-col');
    var metricsNumber = Common.getMetricsNumber();
    if ($cells.length < metricsNumber) {
      var role = $target.attr('role');
      for (var i = $cells.length; i < metricsNumber; i++) {
        var $cell = $('<ess-cell tabindex="-1" class="xt-col resizable" style="width:64px;padding-left:8px;padding-right:8px"></ess-cell>');
        if (role) $cell.attr('role', role);
        ($cells.length ? $cells.last() : $target).after($cell);
      }
      $cells = $target.parent().children('.xt-col');
    }
    $cells.first().addClass('xt-col-first');   // 12.0.0: the thin left rule where our group starts
    return $cells;
  };


  var scheduleProcessTable = function(){
    if (timer) clearTimeout(timer);
    timer = setTimeout(function(){
      processTable();
    }, 500);
  };


  var processChildList = function(children, mutation){
    var found = false;
    for (var i = 0, len = children.length; i < len; i++) {
      var node = children[i];
      if (node.nodeType !== 1) continue;
      if (hasClass(node, 'particle-table-row')) {
        found = true;
        ensureRowCells(node);
      }
      else if (node.tagName === 'ESS-CELL') {
        if (hasClass(node, 'xt-col')) continue;   // our own cell
        found = true;
        var $parent = $(node).closest('.particle-table-row');
        if ($parent[0]) ensureRowCells($parent[0]);
      }
      else if (node.querySelectorAll) {
        // a wrapper inserted with its rows inside (reviewer round 1, R04)
        var rows = node.querySelectorAll('.particle-table-row');
        for (var j = 0; j < rows.length; j++) {
          found = true;
          ensureRowCells(rows[j]);
        }
      }
    }
    if (found) scheduleProcessTable();
  };


  // the keyword shown in a cell: its light DOM text, else its shadow root's; the first non-empty line (Google Ads cells carry
  // icon names and tooltips after the keyword)
  var cellKeyword = function(cell){
    var text = (cell.textContent || '').trim();
    if (!text && cell.shadowRoot) text = (cell.shadowRoot.textContent || '').trim();
    var lines = text.split(/\n/).map(function(l){ return l.trim(); }).filter(Boolean);
    return lines[0] || '';
  };


  var processTable = function(){
    var $table = $('.ess-table-wrapper');
    if (!$table[0]) return;
    addColumns( $table );
    var rows = $table.find('.particle-table-row');
    if (!rows.length) return;
    var keywords = {};
    for (var i = 0, len = rows.length; i < len; i++) {
      var row = rows[i];
      var td = $(row).find('ess-cell[essfield=text]');
      if (!td[0]) td = $(row).find('ess-cell[essfield=keyword]');
      var keyword = Common.cleanKeyword( $(row).find('keyword-text').text() );
      // 12.0.0 (owner's test 2026-11-08): the plan's "Saved keywords" table has no keyword-text element, read the cell itself
      if (!keyword && td[0]) keyword = Common.cleanKeyword( cellKeyword(td[0]) );
      if (!keyword) continue;
      if (!ensureRowCells(row)) continue;   // a row that cannot take our cells is not looked up (reviewer round 1, R04)
      if (processedKeywords[keyword] && $(row).find('.xt-col').text()) continue;
      keywords[ keyword ] = [row, td];
    }
    // Common.clearKeywordsStorage();
    if (!Object.keys(keywords).length) return;
    processKeywords( keywords, $table[0] );
  };


  var addColumns = function( $table ){
    var country = Common.getCountry();
    if (country) country = ' (' + country + ')';
    if ($('.particle-table-header .xt-col')[0]) return;
    var rows = $table.find('.particle-table-header');
    var metricsList = Starter.getSettings().metricsList;
    var metricsNumber = Common.getMetricsNumber();
    // $(headRows[0]).find('th:nth-child(1)')
    //   .after('<th class="xt-col" colspan="' + metricsNumber + '">Keyword data</td>');
    for (var i = 0, len = rows.length; i < len; i++) {
      var row = rows[i];
      var $row = $(row);
      var $target = $row.find('[essfield=text]');
      if (!$target[0]) $target = $row.find('[essfield=keyword]');
      if (!$target[0]) {
      }
      if(metricsList.trend) {
        if ($row.hasClass('particle-table-header')) {
          $target.after('<div class="xt-col particle-table-header-cell resizable" style="width:64px;padding-left:8px;padding-right:8px">Trend' + country + '</div>');
        }
      }
      if(metricsList.comp) {
        if ($row.hasClass('particle-table-header')) {
          $target.after('<div class="xt-col particle-table-header-cell resizable" style="width:64px;padding-left:8px;padding-right:8px">Comp' + country + '</div>');
        }
      }
      if(metricsList.cpc) {
        if ($row.hasClass('particle-table-header')) {
          $target.after('<div class="xt-col particle-table-header-cell resizable" style="width:64px;padding-left:8px;padding-right:8px">CPC' + country + '</div>');
        }
      }
      if(metricsList.vol) {
        if ($row.hasClass('particle-table-header')) {
          $target.after('<div class="xt-col particle-table-header-cell resizable" style="width:64px;padding-left:8px;padding-right:8px">Vol' + country + '</div>');
        }
      }
      $target.next('.xt-col').addClass('xt-col-first');   // 12.0.0: a thin left rule where our columns start (the group label was dropped by the owner 2026-11-08)
    }
  };


  var processKeywords = function( keywords, table ){
    Common.processKeywords({
        keywords: Object.keys( keywords ),
        tableNode: table,
        src: source
      },
      function(json){
        processJSON( json, keywords );
      }
    );
  };


  var processJSON = function( json, keywords ){
    var data = json.data;
    var metricsList = Starter.getSettings().metricsList;
    var lower = {};
    for (var k in keywords) lower[k.toLowerCase()] = keywords[k];
    for (var key in data) {
      var item = data[key];
      var nodes = keywords[ item.keyword ] || lower[ String(item.keyword).toLowerCase() ];   // 12.0.0: the answer's spelling may differ in case
      if (!nodes) continue;
      var $row = $(nodes[0]);
      var $cell = $(nodes[1]);
      processedKeywords[item.keyword] = true;
      var $kw = $row.find('keyword-text');
      if ($kw[0]) {
        if (!$row.find('.xt-keg')[0]) Common.appendKeg($kw[0], json, item, 'after');
        if (!$row.find('.xt-star')[0]) Common.appendStar($kw[0], item, 'after');
      } else {   // the saved-keywords table: the star and the keg inside the keyword cell
        if (!$row.find('.xt-keg')[0]) Common.appendKeg($cell, json, item);
        if (!$row.find('.xt-star')[0]) Common.appendStar($cell, item);
      }
      var color = Common.highlight(item);
      // only the row's own cells are written, never "the next sibling" (reviewer round 1, R04)
      var $cells = ensureRowCells($row[0]) || $();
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
        $cells.eq(n++).html(Common.getTrendImgHTML(item.trend, false, {color: '#5f6368'})).toggleClass('xt-highlight', color).css('background', color);   // 12.0.0: the bars muted
      }
    }
  };


  var getSource = function(){
    return source;
  };


  return {
    init: init,
    getSource: getSource
  };


})();
