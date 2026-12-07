(() => {
  if (!/^(?:www|trends)\.google\.(?:com|cat|[a-z]{2}|com?\.[a-z]{2})$/.test(window.location.hostname)) return;   // the manifest glob also matches look-alike addresses (review H11)
  const injectPrefix = "[KE gtrends inject]";
  if (window.__KE_GTRENDS_AJAX_HOOKED__) {
    if (window.__KE_GTRENDS_DEBUG__) {
    }
    return;
  }
  let head = document.head || document.documentElement;
  let script = document.createElement("script");
  const ajaxUrl = chrome.runtime.getURL("js/cs-gtrends-ajax.js");
  script.src = ajaxUrl;
  script.async = false;
  script.addEventListener("load", function () {
    if (window.__KE_GTRENDS_DEBUG__) {
    }
  });
  script.addEventListener("error", function () {
  });
  head.append(script);
})();
