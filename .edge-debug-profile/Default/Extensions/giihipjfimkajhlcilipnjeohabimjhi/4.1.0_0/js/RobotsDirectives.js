/**
 * Robots directives for one crawler from every robots meta tag and X-Robots-Tag header of a page: the restrictions
 * of all applicable tags and headers are combined (a "noindex" tag next to a "nofollow" tag restricts both), "none"
 * means noindex and nofollow, and a value scoped to another crawler ("bingbot: noindex") is ignored. One parser for
 * the sidebar (Page.js), the worker (Robots.js) and the Bulk URL Checker (bulkcheck.js). Reference:
 * https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag (read 2026-11-03).
 */
var RobotsDirectives = (function () {

  // the tokens that restrict; "index", "follow", "all" and the max-* hints restrict nothing
  var RESTRICTIONS = { noindex: 'noindex', nofollow: 'nofollow', none: 'none' };
  // every directive name Google documents: a leading "name:" that is one of these is a directive with a value
  // ("max-snippet:-1", "unavailable_after: 25 Jun 2030"), any other leading "name:" is a crawler scope ("googlebot:")
  var DIRECTIVES = { all: 1, noindex: 1, nofollow: 1, none: 1, index: 1, follow: 1, noarchive: 1, nosnippet: 1, indexifembedded: 1, 'max-snippet': 1, 'max-image-preview': 1, 'max-video-preview': 1, notranslate: 1, noimageindex: 1, unavailable_after: 1, nositelinkssearchbox: 1 };

  // one header or meta value -> { noindex, nofollow } for the crawler, or null when it is scoped to another one
  var parse = function (value, bot) {
    var text = String(value === undefined || value === null ? '' : value).trim();
    var scope = text.match(/^([a-z][\w.-]*)\s*:\s*/i);
    if (scope && DIRECTIVES[scope[1].toLowerCase()]) scope = null;
    if (scope) {
      var name = scope[1].toLowerCase();
      if (name !== 'robots' && name !== String(bot || '*').toLowerCase() && name !== '*') return null;
      text = text.slice(scope[0].length);
    }
    var res = { noindex: false, nofollow: false };
    text.toLowerCase().split(/[,\s]+/).forEach(function (token) {
      var directive = RESTRICTIONS[token.split(':')[0].trim()];
      if (directive === 'noindex' || directive === 'none') res.noindex = true;
      if (directive === 'nofollow' || directive === 'none') res.nofollow = true;
    });
    return res;
  };

  // one X-Robots-Tag header FIELD -> its values, one per crawler scope. A comma starts a new value only when a
  // crawler name follows it ("noindex, bingbot: nofollow"); a comma before a directive with a value stays inside the
  // current scope ("bingbot: nofollow, max-snippet: 10, noindex" is one Bingbot value). Several header fields of a
  // response are separate values and must be passed separately: the Fetch API joins them with ", " and loses the
  // boundary, so the worker records them per field (BulkRedirect.js) for the Bulk URL Checker.
  var splitHeader = function (field) {
    var out = [];
    var current = '';
    var flush = function () {
      var value = current.replace(/^[\s,]+|[\s,]+$/g, '');   // a value of commas and spaces only is nothing
      if (value) out.push(value);
      current = '';
    };
    String(field === undefined || field === null ? '' : field).split(',').forEach(function (part) {
      var scope = part.match(/^\s*([a-z][\w.-]*)\s*:/i);
      if (scope && !DIRECTIVES[scope[1].toLowerCase()]) flush();
      current = current ? current + ',' + part : part;
    });
    flush();
    return out;
  };

  // several header fields -> every value of every field (the input is one field or a list of fields)
  var splitHeaders = function (fields) {
    var out = [];
    (Array.isArray(fields) ? fields : [fields]).forEach(function (field) {
      splitHeader(field).forEach(function (v) { out.push(v); });
    });
    return out;
  };

  // several values (every tag and header that applies) -> the combined restrictions
  var merge = function (values, bot) {
    var res = { noindex: false, nofollow: false, applied: 0 };
    (values || []).forEach(function (value) {
      var one = parse(value, bot);
      if (!one) return;
      res.applied++;
      res.noindex = res.noindex || one.noindex;
      res.nofollow = res.nofollow || one.nofollow;
    });
    return res;
  };

  // the content of every <meta name="robots"> and <meta name="<bot>"> tag of a document, in source order
  var metaValues = function (doc, bot) {
    var out = [];
    var tags = (doc || document).querySelectorAll('meta[name]');
    for (var i = 0; i < tags.length; i++) {
      var name = (tags[i].getAttribute('name') || '').trim().toLowerCase();
      if (name !== 'robots' && name !== String(bot || '').toLowerCase()) continue;
      out.push(tags[i].getAttribute('content') || '');
    }
    return out;
  };

  return { parse: parse, merge: merge, metaValues: metaValues, splitHeader: splitHeader, splitHeaders: splitHeaders };

})();
