/* The report tabs (ytstats, igstats, twitterstats, diffstats, tech-stack-report, aio-overview) follow the theme of the
   page they were opened from: the content script adds ?theme=dark|light (YouTube: the older ?darkmode=true|false).
   Without a flag the page follows the browser setting (css/ke-ui.css prefers-color-scheme). Runs before the page
   renders, so there is no flash. */
(function () {
  var q = window.location.search.substring(1).split('&');
  var theme = '';
  for (var i = 0; i < q.length; i++) {
    var kv = q[i].split('=');
    if (kv[0] === 'theme' && (kv[1] === 'dark' || kv[1] === 'light')) theme = kv[1];
    if (kv[0] === 'darkmode' && !theme) theme = kv[1] === 'true' ? 'dark' : (kv[1] === 'false' ? 'light' : '');
  }
  if (theme) document.documentElement.setAttribute('data-theme', theme);
})();
