/* Help icons on the extension's own pages (4.0.0, 2026-11-02): a <span class="hi" data-tip-i18n="Key"> (or data-tip="text")
   shows its text in one shared #tip element on hover, keyboard focus or a click; the locale strings may carry <p> HTML,
   shown as plain text. Needs jQuery and the Localize i18n (chrome.i18n). */
var SmTips = (function () {
  var i18n = chrome.i18n.getMessage.bind(chrome);
  var init = function () {
    var $tip = $('#tip');
    if (!$tip[0]) $tip = $('<div id="tip" role="tooltip"/>').appendTo('body');
    var textOf = function (el) {
      var key = el.getAttribute('data-tip-i18n');
      var html = key ? i18n(key) : (el.getAttribute('data-tip') || '');
      return $('<div>').html(html.replace(/<\/p>\s*<p>/g, ' ')).text();
    };
    var show = function (el) {
      $tip.text(textOf(el)).addClass('show');
      var r = el.getBoundingClientRect(), tw = $tip.outerWidth(), th = $tip.outerHeight();
      var left = Math.max(8, Math.min(r.left + r.width / 2 - tw / 2, window.innerWidth - tw - 8)) + window.scrollX;
      var top = (r.bottom + 8 + th > window.innerHeight ? r.top - th - 8 : r.bottom + 8) + window.scrollY;
      $tip.css({ left: left + 'px', top: top + 'px' });
    };
    var hide = function () { $tip.removeClass('show'); };
    $(document)
      .on('mouseenter focus', '.hi', function () { show(this); })
      .on('mouseleave blur', '.hi', hide)
      .on('click', '.hi', function (e) { e.preventDefault(); e.stopPropagation(); show(this); })
      .on('keydown', function (e) { if (e.key === 'Escape') hide(); });
    $(window).on('scroll', hide);
  };
  return { init: init };
})();
