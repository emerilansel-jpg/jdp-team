(function () {
  'use strict';
  let noScripts = false;
  try {
    noScripts = document?.defaultView?.frameElement.getAttribute("data-magical-no-scripts") === 'true';
  } catch {}
  if (noScripts) { return; }
  const importPath = /*@__PURE__*/JSON.parse('"../content-scripts/root-ui/content-ui/content-ui.js"');
  import(chrome.runtime.getURL(importPath));
}());