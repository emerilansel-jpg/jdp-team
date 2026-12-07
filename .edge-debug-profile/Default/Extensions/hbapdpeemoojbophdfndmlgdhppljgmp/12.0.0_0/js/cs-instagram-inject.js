(() => {
  let head = document.head || document.documentElement;
  let script = document.createElement("script");
  script.src = chrome.runtime.getURL("js/cs-instagram-ajax.js");
  script.onload = script.onerror = function(){ script.remove(); };   // the tag leaves the page once the script has run
  head.append(script);
})();
