(function(){

  var init = function(){
    if (!GoogleHost.isSearchHost(document.location.hostname)) return;
    initSettings(function(settings){
      if (!settings || !settings.enabled) return;
      if (!settings.googleShowPrerender) return;
      var preRenderText = '';
      try {
        preRenderText = settings.vars.serp.preRenderText || '';
      }
      catch (e) { }
      processPage({
        preRenderText: preRenderText
      });
      // initURLChangeListener(function(){
      //   setTimeout( function(){
      //     processPage();
      //   }, 500 );
      // });
    });
  };


  var initSettings = function(cbContinue){
    chrome.runtime.sendMessage({
      cmd: 'settings.get'
    }, function(_settings){
      void chrome.runtime.lastError;
      cbContinue(_settings);
    });
  };


  // var initURLChangeListener = function( cbProcessPage ){
  //   var url = document.location.href;
  //   var timer = setInterval(function(){
  //     if ( url !== document.location.href ) {
  //       url = document.location.href;
  //       cbProcessPage( url );
  //     }
  //   }, 1000);
  // };


  var processPage = function(params){
    $('#ires .g, #res .g').map(function(i, node){
      var $node = $(node);
      if ($node.find('.g')[0]) return;
      var link = $node.find('link[rel=prerender]')[0];
      if (!link) return;
      var $icon = $('<span>', {class: Prefix.get('google-prerender')});
      $icon.attr('title', params.preRenderText);
      $icon.css({
        display: 'inline-block',
        width: '24px',
        height: '16px',
        background: 'url(' + chrome.runtime.getURL('img/prerender-icon.png') + ') left no-repeat',
        backgroundSize: 'contain',
        marginLeft: '35px'
      });
      let $parent = $node.find('cite').parent();
      let $next = $node.next();
      if ($next.hasClass('B6fmyf')) {
        if ($next.find('.fl')[0]) {
          $parent = $next.find('.eFM0qc');
        }
      }
      $($parent[0]).append($icon);
    });
  };


  return {
    init: init
  };

})().init();
