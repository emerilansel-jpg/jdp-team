(function(){

  var settings;


  var init = function(){
    initSettings(function(){
      injectIframe();
    });
  };


  var initSettings = function( cbContinue ){
    chrome.storage.local.get(['settings'], function( data ){
      if (data.settings) {
        settings = data.settings;
        cbContinue();
      }
    });
  };


  var injectIframe = function(){
    var $iframe = $('<iframe>').appendTo('body');
    var page = getURLParam('page');
    var id = getURLParam('id');
    var loc = btoa(document.location.href);
    // 12.0.0: the frame URL is signed by this install's device (docs/extension-auth.md 3.6); the old pages run unchanged
    var query = {t: Date.now()};
    var src = '';
    if (page === 'autocomplete' || page === 'list') {
      var q = getURLParam('query') || '';
      var service = getURLParam('service') || '';
      var tld = getURLParam('tld') || '';
      var lng = getURLParam('lng') || '';
      var sourcePath = getURLParam('sourcePath') || '';
      var hl = getURLParam('hl') || '';
      var catalog = getURLParam('catalog') || '';
      var at = getURLParam('at') || '';
      var bl = getURLParam('bl') || '';
      var fSid = getURLParam('fSid') || '';
      src += '&query=' + q + '&service=' + service + '&tld=' + tld + '&lng=' + lng;
      src += '&sourcePath=' + sourcePath + '&hl=' + hl + '&catalog=' + catalog + '&at=' + at;
      src += '&bl=' + bl + '&fSid=' + fSid;
    }
    if (page === 'hashtags') {
      var service = getURLParam('service') || '';
      src += '&service=' + service;
      src += '&version=' + chrome.runtime.getManifest().version;
    }
    if (page === 'analyze' || page === 'keywords') {
      src += '&loc=' + loc;
    }
    if (page === 'keywords' || page === 'bulkTraffic') {
      src += '&target=' + getURLParam('target');
    }
    if (page === 'gap') {
      src += '&type=' + getURLParam('type');
    }
    if (page === 'trends') {
      var country = getURLParam('country');
      if (country) src += '&country=' + country;
      src += '&timerange=' + getURLParam('timerange');
      src += '&prop=' + getURLParam('prop');
      src += '&terms=' + (getURLParam('terms') || '');
    }
    if (id) src += '&id=' + id;
    // the analysis job of this tab (R2-05): the frame's bridge reads it from the frame's address and asks for that job
    var job = getURLParam('job');
    if (page === 'analyze' && job && /^[\w-]{8,80}$/.test(job)) src += '&job=' + job;
    // src holds "&name=value" pairs (raw, as the page URL carried them); they join the signed URL as they are
    chrome.runtime.sendMessage({cmd: 'auth.frameUrl', data: {path: '/ke/3/' + page + '.php', query: query}}, function(response){
      var url = response && response.data ? response.data : 'https://keywordseverywhere.com/ke/3/' + page + '.php?t=' + Date.now();
      $iframe.attr('src', url + src);
    });
  };


  var getURLParam = function(sParam, locationObj) {
    if (!locationObj) locationObj = document.location;
    var sPageURL = locationObj.search.substring(1);
    var sURLVariables = sPageURL.split('&');
    for (var i = 0; i < sURLVariables.length; i++)
    {
      var sParameterName = sURLVariables[i].split('=');
      if (sParameterName[0] == sParam)
      {
        return sParameterName[1];
      }
    }
  };


  return {
    init: init
  };

})().init();
