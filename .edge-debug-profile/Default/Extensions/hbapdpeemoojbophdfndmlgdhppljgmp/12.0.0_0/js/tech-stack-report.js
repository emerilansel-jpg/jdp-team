(function(){

  var REPORTS_KEY = 'techStackReports';
  var MAX_REPORT_AGE = 60 * 60 * 1000;

  var getReportId = function(){
    return new URLSearchParams(window.location.search).get('id');
  };

  var validURL = function(value){
    try {
      var url = new URL(value);
      return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '';
    }
    catch (e) {
      return '';
    }
  };

  var showError = function(message){
    $('#xt-tech-stack-report-summary').text(message);
  };

  var renderReport = function(report){
    document.title = 'SERP Technologies: ' + report.query;
    $('#xt-tech-stack-report-query').text('Search: ' + report.query);
    $('#xt-tech-stack-report-summary').text(report.technologies.length + ' technologies shared by at least three results');
    var $list = $('#xt-tech-stack-report-list');
    report.technologies.forEach(function(technology){
      var $card = $('<article>', {class: 'xt-tech-stack-report-card'}).appendTo($list);
      $('<h2>').text(technology.name).append($('<span>', {class: 'xt-tech-stack-report-count'}).text(technology.domains.length)).appendTo($card);
      var $domains = $('<div>', {class: 'xt-tech-stack-report-domains'}).appendTo($card);
      technology.domains.forEach(function(item){
        var $domain = $('<span>', {class: 'xt-tech-stack-report-domain'}).text(item.domain);
        var url = validURL(item.url);
        if (url) $('<a>', {href: url, target: '_blank', rel: 'noopener noreferrer'}).append($domain).appendTo($domains);
        else $domains.append($domain);
      });
    });
  };

  var init = function(){
    var reportId = getReportId();
    if (!reportId) {
      showError('This Tech Stack report is unavailable. Return to the search results and open it again.');
      return;
    }
    chrome.storage.local.get(REPORTS_KEY, function(data){
      var report = data[REPORTS_KEY] && data[REPORTS_KEY][reportId];
      if (!report || !Array.isArray(report.technologies) || Date.now() - report.createdAt > MAX_REPORT_AGE) {
        showError('This Tech Stack report has expired. Return to the search results and open it again.');
        return;
      }
      if (report.darkMode) $('html').attr('dark', 'true');
      renderReport(report);
    });
  };

  init();
})();
