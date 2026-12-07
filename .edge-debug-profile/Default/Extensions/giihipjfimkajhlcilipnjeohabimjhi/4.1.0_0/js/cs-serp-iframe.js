if (typeof S === 'undefined') {

var S = (function(){

  var vendor = (navigator.userAgent.match(/(Chrome|Firefox|Edg)/)  || [])[1];
  var scrollTimer = null;
  var scrollHandler = null;


  var init = function(){
    if (window.self === window.top) {
      return;
    }
    if (!GoogleHost.isSearchHost(document.location.hostname)) return;
    initWindowMessaging();
    post('simulator-iframe.ready');
    checkForConsentWindow(0);
  };


  // Google's consent frame inside the simulator shows blank: a link to open the page itself. Looked for once a
  // second for a minute, not forever.
  var checkForConsentWindow = function(attempt){
    var $iframe = $('iframe[src^="https://consent.google"]');
    if ($iframe[0]) {
      var $note = $('<div style="padding: 30px 10px">Seeing a blank popup? <a target="_blank">Click here</a> to fix</div>');
      $note.find('a').attr('href', document.location.href);
      $iframe.parent().prepend($note);
      return;
    }
    if (attempt >= 60) return;
    setTimeout(function () { checkForConsentWindow(attempt + 1); }, 1000);
  };


  var run = function(){
  };


  var initWindowMessaging = function(){
    window.addEventListener("message", function(event){
      var payload = event.data;
      if (!payload || typeof payload !== 'object') return;
      var cmd = payload.cmd;
      var data = payload.data;
      var prefix = Prefix.get('');
      if (typeof cmd !== 'string' || cmd.indexOf( prefix ) !== 0) {
        return;
      }
      cmd = cmd.replace( prefix, '');
      if (cmd === 'serp.highlight') {
        addIndexes(data);
        addOnScrollHandlers();
      }
      else if (cmd === 'scrollTo') {
        if (vendor === 'Firefox') {
          clearTimeout(scrollTimer);
          scrollTimer = setTimeout(function(){
            scrollTo(data);
            scrollTimer = null;
          }, 50);
        }
        else scrollTo(data);
      }
    }, false);
  };


  var addIndexes = function(params){
    const $all = $('#rso a[data-ved] h3');
    const $excluded  = $('#rso .related-question-pair a[data-ved] h3');
    const $items = $all.not($excluded);
    // let index = 0;
    const {colors, count} = generateHighlightColors();
    const list = params.highlightList;

    $items.each(function(i, item){
      var $item = $(item);
      // index++;
      $('<span>').css({
          position: 'absolute',
          left: '-20px',
          'line-height': '20px',
          'font-size': '15px',
          top: '8px'
        }).text(i + 1).prependTo($item);

        const url = $item.closest('a').find('cite').text();
        for (var i = 0, len = list.length; i < len; i++) {
          var pattern = list[i];
          if (url && url.indexOf(pattern) !== -1) {
            item.style.background = colors[i%count];
          }
        }
    });
  };

  // var highlightResults = function(params){
  //   var list = params.highlightList;
  //   var selector = params.itemSelector;
  //   var itemURLSelector = params.itemURLSelector;
  //   var doc = document;
  //   var $items = $(doc).find(selector);
  //   var {colors, count} = generateHighlightColors();
  //   $items.map(function(j, item){
  //     var url = $(item).find(itemURLSelector).text();
  //     for (var i = 0, len = list.length; i < len; i++) {
  //       var pattern = list[i];
  //       if (url && url.indexOf(pattern) !== -1) {
  //         item.style.background = colors[i%count];
  //       }
  //     }
  //   });
  // };


  var generateHighlightColors = function(){
    var count = 24;
    var colors = [];
    for (var i = 0; i < count; i++) {
      var hue = i*30%360 + Math.floor(i*30/360)*15;
      var color = 'hsl(' + hue + ', 100%, 85%)';
      colors.push(color);
    }
    return {count: count, colors: colors};
  };


  var addOnScrollHandlers = function(){
    if (scrollHandler) return;   // one handler per frame, however often the parent asks
    scrollHandler = function(e){
      post('scrollTo', {
        top: document.documentElement.scrollTop,
        left: document.documentElement.scrollLeft,
        from: document.location.href
      });
    };
    document.addEventListener('scroll', scrollHandler);
  };


  var scrollTo = function(data){
    document.documentElement.scrollTo({left: data.left, top: data.top});
  };


  var post = function(cmd, data){
    window.parent.postMessage({cmd: Prefix.get(cmd), data: data}, '*');
  };


  return {
    init: init,
    run: run
  };

})();

S.init();

}
else {
  S.run();
}

