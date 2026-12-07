(function () {
  'use strict';
  let noScripts = false;
  try {
    noScripts = document?.defaultView?.frameElement.getAttribute("data-magical-no-scripts") === 'true';
  } catch {}
  if (noScripts) { return; }
  const importPath = /*@__PURE__*/JSON.parse('"../content-scripts/entrypoints/all-frames-entrypoint.js"');
  import(chrome.runtime.getURL(importPath));
}());