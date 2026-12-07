  var Tool = (function(){

  var source = 'analyt';

  // var observerTarget = '#ID-view,ui-view';
  var observerTarget = 'ga-reporting-table';
  var tableSelector = 'ga-reporting-table table';
  var observer = null;
  var observedTarget = null;   // the report wrapper the table observer is attached to
  var rootObserver = null;
  var rebindTimer = null;
  var processTableTimer = null;
  var routeURL = document.location.href;
  var routeRetryTimer = null;


  var isSearchConsoleQueriesReport = function(){
    var hash = document.location.hash;
    var queryIndex = hash.indexOf('?');
    if (queryIndex === -1 || hash.substring(0, queryIndex).indexOf('/reports/explorer') === -1) return false;
    var params = new URLSearchParams(hash.substring(queryIndex + 1));
    return params.get('collectionId') === 'search-console' && params.get('r') === 'search-query';
  };


  var removeExtensionColumns = function(){
    $(tableSelector).find('.xt-col').remove();
  };


  var init = function(){
    initPage();
    initURLChangeListener();
    initRootObserver();
  };


  var initPage = function(){
    // wait for table initialization
    checkTarget();
    var timer = setInterval(function(){
      var found = checkTarget();
      if (found) clearInterval(timer);
    }, 500);
  };


  var checkTarget = function(){
    if (!isSearchConsoleQueriesReport()) {
      removeExtensionColumns();
      return true;
    }
    var $target = $( observerTarget );
    if (!$target.length) return;
    processTable( $(tableSelector)[0] );
    initMutationObserver( $target[0] );
    return true;
  };


  var initURLChangeListener = function(){
    setInterval(function(){
      if (routeURL === document.location.href) return;
      routeURL = document.location.href;
      if (!isSearchConsoleQueriesReport()) {
        removeExtensionColumns();
        return;
      }
      retryTableSetup();
    }, 500);
  };


  var retryTableSetup = function(){
    if (routeRetryTimer) clearTimeout(routeRetryTimer);
    var attempts = 0;
    var retry = function(){
      if (!isSearchConsoleQueriesReport()) return;
      var found = checkTarget();
      if (found && $(tableSelector)[0]) return;
      attempts++;
      // GA replaces its report table asynchronously after a route change.
      if (attempts < 10) routeRetryTimer = setTimeout(retry, 500);
    };
    retry();
  };


  // Analytics replaces the report wrapper some time after the address changes, so the set-up retry can find the OLD
  // wrapper, stop, and leave the table observer on an element that is then detached. The body outlives every report:
  // its observer only checks that the wrapper we watch is still the one in the page and binds again when it is not
  // (no polling; one short timer per burst of mutations) (reviewer round 1, R31)
  var initRootObserver = function(){
    if (rootObserver || !document.body) return;
    rootObserver = new MutationObserver(function(){
      if (rebindTimer) return;
      rebindTimer = setTimeout(function(){
        rebindTimer = null;
        rebindIfReplaced();
      }, 200);
    });
    rootObserver.observe(document.body, { subtree: true, childList: true });
  };


  var rebindIfReplaced = function(){
    if (!isSearchConsoleQueriesReport()) return;
    var current = $( observerTarget )[0];
    if (!current) return;   // the new wrapper is not there yet: its insertion comes through the root observer again
    if (observedTarget === current && observedTarget.isConnected) return;
    checkTarget();
  };


  var initMutationObserver = function( target ){
    if (observer) observer.disconnect();
    observedTarget = target;
    observer = new MutationObserver(function(mutations) {
      if (!isSearchConsoleQueriesReport()) {
        removeExtensionColumns();
        return;
      }
      mutations.forEach(function(mutation) {
        if (mutation.type === 'childList') {
          processChildList(mutation.addedNodes);
        }
      });
    });

    var config = { subtree: true, childList: true, characterData: false };
    observer.observe(target, config);
  };


  var processChildList = function(children){
    if (!isSearchConsoleQueriesReport()) return;
    for (var i = 0, len = children.length; i < len; i++) {
      var node = children[i];
      if (node.id === tableSelector.substring(1)) {
        processTable( node );
      }
      else if (node.tagName === 'TABLE' || node.tagName === 'TR' || node.tagName === 'TD' ||
               (node.querySelector && node.querySelector('table, tr, td'))) {
        if (node.classList.contains('xt-col')) continue;
        if (processTableTimer) clearTimeout(processTableTimer);
        processTableTimer = setTimeout(function(){
          processTable($('ga-reporting-table table')[0]);
        }, 1000);
      }
    }
  };


  var processTable = function( table ){
    if (!table || !isSearchConsoleQueriesReport()) return;
    addColumns( table );
    var rows;
    var href = document.location.href;
    if ( href.match(/acquisition-channels/) ) {
      rows = $(table).find('tbody td:nth-child(3)');
    }
    else if ( href.match(/trafficsources-seo-queries/) ) {
      rows = $(table).find('tbody td:nth-child(2)');
    }
    else if (href.match(/acquisition-sc-queries/)) {
      rows = $(table).find('tbody td:nth-child(2)');
    }
    else if (isSearchConsoleQueriesReport()) {
      rows = $(table).find('tbody td:nth-child(2)');
    }
    if (!rows.length) return;
    var keywords = {};
    for (var i = 0, len = rows.length; i < len; i++) {
      var td = rows[i];
      var keyword = Common.cleanKeyword( $(td).text() );
      if (!keyword) continue;
      keywords[ keyword ] = td;
    }
    processKeywords( keywords, table );
  };


  var addColumns = function( table ){
    var country = Common.getCountry();
    if (country) country = ' (' + country + ')';
    // if ($('.xt-col')[0]) return;
    var $table = $(table);
    var headRows = $table.find('thead tr');
    var metricsList = Starter.getSettings().metricsList;
    var metricsNumber = Common.getMetricsNumber();
    if ( document.location.href.match(/acquisition-channels/) ) {
      $(headRows[0]).find('th:nth-child(2)')
        .after('<th class="xt-col _GAnm" colspan="' + metricsNumber + '">Keyword data</td>');

      var $target = $(headRows[1]).find('th:first-child');
      if(metricsList.vol) {
        $target.before('<th class="xt-col _GAnm" style="line-height:1em">Monthly Volume' + country + '</td>');
      }
      if(metricsList.cpc) {
        $target.before('<th class="xt-col _GAnm" style="line-height:1em">CPC' + country + '</td>');
      }
      if(metricsList.comp) {
        $target.before('<th class="xt-col _GAnm" style="line-height:1em">Competition' + country + '</td>');
      }
      if(metricsList.trend) {
        $target.before('<th class="xt-col _GAnm" style="line-height:1em">Trend' + country + '</td>');
      }

      for (var i = 0; i < metricsNumber; i++) {
        $(headRows[2]).find('td:nth-child(2)').after('<td/>');
        $(headRows[3]).find('td:nth-child(2)').after('<td/>');
        $table.find('tbody td:nth-child(3)')
          .after('<td class="wmt-jstable-cell"></td>');
      }
    }
    else if ( document.location.href.match(/trafficsources-seo-queries|acquisition-sc-queries/) ) {
      var $target = $(headRows[0]).find('th:nth-child(1)');
      if(metricsList.trend) {
        $target.after('<th class="xt-col">Trend' + country + '</th>');
      }
      if(metricsList.comp) {
        $target.after('<th class="xt-col">Competition' + country + '</th>');
      }
      if(metricsList.cpc) {
        $target.after('<th class="xt-col">CPC' + country + '</th>')
      }
      if(metricsList.vol) {
        $target.after('<th class="xt-col">Monthly Volume' + country + '</th>');
      }
      for (var i = 0; i < metricsNumber; i++) {
        $(headRows[1]).find('td:nth-child(1)')
          .after('<th class="xt-col"></th>');
        $table.find('tbody td:nth-child(2)')
          .after('<td class="wmt-jstable-cell"></td>');
      }
    }
    else if (isSearchConsoleQueriesReport()) {
      var hasHeaders = $(headRows[0]).find('.xt-col')[0];
      if (!hasHeaders) {
        var $target = $(headRows[0]).find('th:nth-child(2)');
        if(metricsList.trend) {
          $target.after('<th class="xt-col">Trend' + country + '</th>');
        }
        if(metricsList.comp) {
          $target.after('<th class="xt-col">Competition' + country + '</th>');
        }
        if(metricsList.cpc) {
          $target.after('<th class="xt-col">CPC' + country + '</th>')
        }
        if(metricsList.vol) {
          $target.after('<th class="xt-col">Monthly Volume' + country + '</th>');
        }
        $target.next('.xt-col').addClass('xt-col-first');   // 12.0.0: a thin left rule where our columns start (the group label was dropped by the owner 2026-11-08)
      }
      for (var i = 0; i < metricsNumber; i++) {
        if (!hasHeaders) {
          $(headRows[1]).find('th:nth-child(2)')
          .after('<th class="xt-col mat-mdc-header-cell mdc-data-table__header-cell cdk-header-cell adv-table-summary-cell"></th>');
        }
        $table.find('tbody tr:nth-child(odd) td:nth-child(2)').each(function(){
          if ($(this).nextAll('.xt-col').length < metricsNumber) {
            $(this).after('<td class="xt-col mat-mdc-cell mdc-data-table__cell cdk-cell adv-table-data-cell adv-table-shaded-row adv-table-column-group-DEFAULT"></td>');
          }
        });
        $table.find('tbody tr:nth-child(even) td:nth-child(2)').each(function(){
          if ($(this).nextAll('.xt-col').length < metricsNumber) {
            $(this).after('<td class="xt-col mat-mdc-cell mdc-data-table__cell cdk-cell adv-table-data-cell adv-table-column-group-DEFAULT"></td>');
          }
        });
      }
      $(headRows[1]).find('th:nth-child(2)').next('.xt-col').addClass('xt-col-first');
      $table.find('tbody td:nth-child(2)').next('td.xt-col').addClass('xt-col-first');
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
    if (!isSearchConsoleQueriesReport()) return;
    var data = json.data;
    var metricsList = Starter.getSettings().metricsList;

    for (var key in data) {
      var item = data[key];
      var td = keywords[ item.keyword ];
      if (!td) continue;   // an answer row that was not asked for
      var $td = $(td);
      // only our own cells are written (the same rule as Search Console and Keyword Planner, reviewer round 1,
      // R03/R04): a row that lost its cells, or never got them, keeps Google's values untouched
      var $cells = $td.nextAll('.xt-col');
      if ($cells.length < Common.getMetricsNumber()) continue;
      if (!$td.find('.xt-star')[0]) Common.appendStar($td, item);
      if (!$td.find('.xt-keg')[0]) Common.appendKeg($td, json, item);
      var color = Common.highlight(item);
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
