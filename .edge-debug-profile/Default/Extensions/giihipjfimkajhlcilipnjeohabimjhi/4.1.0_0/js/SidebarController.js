var SidebarController = (function(){

  var settings;
  var widget;


  var init = function(){
    chrome.runtime.sendMessage({
      cmd: 'settings.get',
      data: {}
    }, function( _settings ){
      settings = _settings;
      initMessaging();
      initWindowMessaging();
      initWidget();
      Page.init({
        post: widget.post.bind(widget),
        settings: settings
      });
    });
  };


  var initMessaging = function(){
    chrome.runtime.onMessage.addListener(
      function(request, sender, sendResponse) {
        var cmd = request.cmd;
        var data = request.data;
        var tabId = (sender.tab || {}).id;
        if (cmd === 'run') {
          if (widget) widget.toggle();
        }
      });
  };


  var initWindowMessaging = function(){
    // from the sidebar frame (the extension's own page) only
    window.addEventListener("message", function(event){
      if (!widget || !widget.$iframe || event.source !== widget.$iframe[0].contentWindow) return;
      var payload = event.data;
      if (!payload || typeof payload !== 'object') return;
      var cmd = payload.cmd;
      var data = payload.data;
      if (typeof cmd !== 'string') return;
      if (cmd.indexOf( Prefix.get('') ) !== 0) {
        // console.log('Command without prefix. Aborting to avoid collision', cmd, data);
        return;
      }
      cmd = cmd.replace( Prefix.get(''), '');
      if (!cmd) return;
      if (cmd.match(/^widget\./)) {
        widget.onMessage(cmd, data);
      }
      else if (cmd.match(/^page\./)) {
        Page.onMessage(cmd, data);
      }
      else if (cmd === 'serp.preview') {
        SERP.preview(data, settings);
      }
      else if (cmd === 'serp.update') {
        SERP.update(data, settings);
      }
      else if (cmd === 'serp.close') {
        SERP.close();
      }
      else if (cmd === 'serp.simulate') {
        SERP.simulate(data);
      }
      else if (cmd === 'iframe.close') {
        if (widget) widget.hide();
      }
    }, false);
  };


  var initWidget = function(template){
    try {
      widget = new Widget({
        prefix: Prefix.get(''),
        id: Prefix.get('widget'),
        src: chrome.runtime.getURL('html/sidebar.html'),
        parent: document.body,
        onReady: function(){
          toggleBodyWidth('on');
        },
        onShow: function(){toggleBodyWidth('on');},
        onHide: function(){toggleBodyWidth('');},
        onClosed: function(){}
      });
      widget.inject();
      widget.show();
    } catch (e) {
      console.log(e);
    }
  };


  var toggleBodyWidth = (function(){
    var style = window.getComputedStyle(document.body);
    var display = style.display;
    var position = style.position;
    return function(on){
      if (on) {
        document.body.style.display = 'block';
        document.body.style.position = 'relative';
        document.body.style.width = 'calc(100% - 400px)';
      }
      else {
        document.body.style.width = '';
        document.body.style.position = position;
        document.body.style.display = display;
      }
    };
  })();


  return {
    init: init
  };

})();
