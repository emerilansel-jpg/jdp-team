(function(){

  // the extension context is gone after an update until the page reloads: a message then throws
  var send = function (message) {
    try {
      chrome.runtime.sendMessage(message, function () { void chrome.runtime.lastError; });
    } catch (e) { }
  };

  var init = function(){
    var started = false;
    var start = function (settings) {
      if (started || !settings || !settings.enabled) return;
      started = true;
      if (document.readyState === 'interactive' || document.readyState === 'complete') {
        run();
      }
      else {
        document.addEventListener("DOMContentLoaded", function(event) {
          run();
        });
      }
    };
    try {
      chrome.runtime.sendMessage({cmd: 'settings.get'}, function (settings) {
        void chrome.runtime.lastError;
        start(settings);
      });
    } catch (e) { }
  };


  var run = function(){
    initClicks();
    processMetaTags();
    processTitleDescription();
  };


  var initClicks = function(){
    // a click marks the next navigation as the user's, not a client-side redirect (Redirect.js)
    document.documentElement.addEventListener('click', function () {
      send({cmd: 'page.click'});
    });
  }


  var processMetaTags = function(){
    var nodes = document.querySelectorAll("meta[http-equiv='refresh']");
    if (!nodes.length) return;
    var node = nodes.item(nodes.length-1);
    var content = node.getAttribute('content');
    var pair = content.split(/;\s?url\s?=\s?/i);
    var timer = pair[0];
    var url = (typeof(pair[1]) !== 'undefined') ? pair[1] : '';
    if (url) {
      send({
        cmd: 'meta.data',
        data: {
          url: convertURL(url),
          timer: timer
        }
      });
    }
  };


  // The badge ("title" / "desc" missing): once now, then once more after the load event and once 3 s later, because
  // client-side frameworks fill the head late. Only a changed verdict is sent (three messages at most per page,
  // instead of a message every second for 20 s).
  var processTitleDescription = function(){
    var sent = null;
    var report = function(){
      var title = document.title;
      var description = document.querySelector('meta[name=description i]');
      if (description) description = description.getAttribute('content');
      var type = '';
      if (!title) type = 'title';
      else if (!description) type = 'description';
      if (type === sent) return;
      sent = type;
      send({
        cmd: 'badge.set',
        data: {type: type}
      });
    };
    report();
    var later = function () {
      report();
      setTimeout(report, 3000);
    };
    if (document.readyState === 'complete') later();
    else window.addEventListener('load', later);
  };


  var convertURL = function(url) {
    var a = document.createElement('a');
    a.href = url;
    return a.href;
  }


  return {
    init: init
  };

})().init();


