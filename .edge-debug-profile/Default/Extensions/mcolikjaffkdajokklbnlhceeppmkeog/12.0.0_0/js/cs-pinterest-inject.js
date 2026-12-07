(() => {
  if (!/^(?:(?:www|[a-z]{2})\.)?pinterest\.(?:com|[a-z]{2}|com?\.[a-z]{2})$/.test(window.location.hostname)) return;   // the manifest glob also matches look-alike addresses (review H11)
  let head = document.head || document.documentElement;
  let script = document.createElement("script");
  script.src = chrome.runtime.getURL("js/cs-pinterest-ajax.js");
  script.onload = script.onerror = function(){ script.remove(); };   // the tag leaves the page once the script has run
  head.append(script);
})();
