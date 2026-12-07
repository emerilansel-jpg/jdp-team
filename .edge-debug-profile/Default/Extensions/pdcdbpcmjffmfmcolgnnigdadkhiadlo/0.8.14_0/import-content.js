(function () {

	const importPath = /*@__PURE__*/ JSON.parse('"content.js?commonjs-entry"');

	import(chrome.runtime.getURL(importPath));

}());
