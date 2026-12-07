try {
  importScripts(
    "/js/conf.js",
    "/js/IndexedDB.js",
    "/js/Cache.js",
    "/js/Redirect.js",
    "/js/RobotsDirectives.js",
    "/js/Robots.js",
    "/js/RobotsParser.js",
    "/js/BulkRedirect.js",
    "/js/RankStore.js",
    "/js/App.js",
    "/js/background.js"
  );
} catch (e) {
  console.log(e);
}
