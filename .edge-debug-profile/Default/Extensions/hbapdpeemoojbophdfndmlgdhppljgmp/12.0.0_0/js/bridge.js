window.addEventListener("message", function(event){
  // only this page's own script may drive the bridge (2026-11-10 review, K2): a message from another window (a parent
  // that framed the page, an opener) or from another origin is ignored. The site's Bridge posts to its own window.
  if (event.source !== window || event.origin !== window.location.origin) return;
  var payload = event.data;
  if (!payload || typeof payload !== 'object') return;
  var cmd = payload.cmd;
  var data = payload.data;
  var handlerId = payload.handlerId;
  if (!cmd || !handlerId) return;

  if (cmd === 'xtkt.getAPIparams') {
    chrome.runtime.sendMessage({
      cmd: 'api.getParams'
    }, function(response){
      postResponse(cmd, handlerId, response);
    });
  }
  if (cmd === 'xtkt.getExtensionURL') {
    var response = chrome.runtime.getURL('');
    postResponse(cmd, handlerId, response);
  }
  if (cmd === 'xtkt.getSettings') {
    chrome.runtime.sendMessage({
      cmd: 'settings.get'
    }, function(response){
      postResponse(cmd, handlerId, response);
    });
  }
  if (cmd === 'xtkt.getCountries') {
    chrome.runtime.sendMessage({
      cmd: 'api.getCountries'
    }, function(response){
      postResponse(cmd, handlerId, response);
    });
  }
  if (cmd === 'xtkt.processKeywords') {
    Common.processKeywords(payload.data, function(response, list){
      postResponse(cmd, handlerId, {
        response: response,
        list: list
      });
    });
  }
  else if (cmd === 'xtkt.getKeywordData') {
    chrome.runtime.sendMessage({
      cmd: 'api.getKeywordData',
      data: data
    }, function(response){
      postResponse(cmd, handlerId, response);
    });
  }
  else if (cmd === 'xtkt.getTagsData') {
    chrome.runtime.sendMessage({
      cmd: 'api.getTagsData',
      data: data
    }, function(response){
      postResponse(cmd, handlerId, response);
    });
  }
  else if (cmd === 'xtkt.getFavoriteKeywords') {
    chrome.runtime.sendMessage({
      cmd: 'api.getFavoriteKeywords'
    }, function(response){
      postResponse(cmd, handlerId, response);
    });
  }
  else if (cmd === 'xtkt.addKeywords') {
    chrome.runtime.sendMessage({
      cmd: 'api.addKeywords',
      data: data
    }, function(response){
      postResponse(cmd, handlerId, response);
    });
  }
  else if (cmd === 'xtkt.deleteKeywords') {
    chrome.runtime.sendMessage({
      cmd: 'api.deleteKeywords',
      data: data
    }, function(response){
      postResponse(cmd, handlerId, response);
    });
  }
  else if (cmd === 'xtkt.getPageHTML') {
    // The analysis page asks with the id it was opened with; the job of this tab travels in the frame's address
    // (page.js) and names exactly one analysis (reviewer round 2, R2-05). A caller that names an address itself
    // ({url}) passes through unchanged.
    var job = (/[?&]job=([\w-]{8,80})(?:&|$)/.exec(window.location.search) || [])[1];
    chrome.runtime.sendMessage({
      cmd: 'ajax.getPageHTML',
      data: (job && typeof data === 'string') ? {job: job} : data
    }, function(response){
      if (response && response.error && response.code === 'snapshot_gone') showBridgeNotice(response.data);
      postResponse(cmd, handlerId, response);
    });
  }
  else if (cmd === 'xtkt.getURLKeywords') {
    chrome.runtime.sendMessage({
      cmd: 'api.getURLKeywords',
      data: data
    }, function(response){
      postResponse(cmd, handlerId, response);
    });
  }
  else if (cmd === 'xtkt.getDomainKeywords') {
    chrome.runtime.sendMessage({
      cmd: 'api.getDomainKeywords',
      data: data
    }, function(response){
      postResponse(cmd, handlerId, response);
    });
  }
  else if (cmd === 'xtkt.getURLMetrics') {
    chrome.runtime.sendMessage({
      cmd: 'api.getURLMetrics',
      data: data
    }, function(response){
      postResponse(cmd, handlerId, response);
    });
  }
  else if (cmd === 'xtkt.getDomainMetrics') {
    chrome.runtime.sendMessage({
      cmd: 'api.getDomainMetrics',
      data: data
    }, function(response){
      postResponse(cmd, handlerId, response);
    });
  }
  else if (cmd === 'xtkt.getDomainPages') {
    chrome.runtime.sendMessage({
      cmd: 'api.getDomainPages',
      data: data
    }, function(response){
      postResponse(cmd, handlerId, response);
    });
  }
  else if (cmd === 'xtkt.getCompetitorKeywords') {
    chrome.runtime.sendMessage({
      cmd: 'api.getCompetitorKeywords',
      data: data
    }, function(response){
      postResponse(cmd, handlerId, response);
    });
  }
  else if (cmd === 'xtkt.getCompetitorUrlKeywords') {
    chrome.runtime.sendMessage({
      cmd: 'api.getCompetitorUrlKeywords',
      data: data
    }, function(response){
      postResponse(cmd, handlerId, response);
    });
  }
  else if (cmd === 'xtkt.getMatchingDomains') {
    chrome.runtime.sendMessage({
      cmd: 'api.getMatchingDomains',
      data: data
    }, function(response){
      postResponse(cmd, handlerId, response);
    });
  }
  else if (cmd === 'xtkt.getMatchingUrls') {
    chrome.runtime.sendMessage({
      cmd: 'api.getMatchingUrls',
      data: data
    }, function(response){
      postResponse(cmd, handlerId, response);
    });
  }
  else if (cmd === 'xtkt.getKeywordsPendingList') {
    chrome.runtime.sendMessage({
      cmd: 'getKeywordsPendingList',
      data: {}
    }, function(response){
      postResponse(cmd, handlerId, response);
    });
  }
  else if (cmd === 'xtkt.googleTrendsAPI.multiline') {
    chrome.runtime.sendMessage({
      cmd: 'googleTrendsAPI.multiline',
      data: data
    }, function(response){
      postResponse(cmd, handlerId, response);
    });
  }
  else if (cmd === 'xtkt.autocomplete') {
    var req = data || {};
    if (req.service === 'googleplay') {
      var getParam = function (name) {
        var match = location.search.match(new RegExp('[?&]' + name + '=([^&]*)'));
        if (!match) return '';
        try {
          return decodeURIComponent(match[1].replace(/\+/g, ' '));
        } catch (e) {
          return match[1];
        }
      };
      req = Object.assign({
        sourcePath: getParam('sourcePath'),
        hl: getParam('hl'),
        catalog: getParam('catalog'),
        at: getParam('at'),
        bl: getParam('bl'),
        fSid: getParam('fSid')
      }, req);
    }
    chrome.runtime.sendMessage({
      cmd: 'autocomplete',
      data: req
    }, function(response){
      postResponse(cmd, handlerId, response);
    });
  }
  else if (cmd === 'xtkt.getBulkConfig') {
    chrome.runtime.sendMessage({
      cmd: 'api.getBulkConfig',
      data: {}
    }, function(response){
      postResponse(cmd, handlerId, response);
    });
  }
  else if (cmd === 'xtkt.getPlan') {
    chrome.runtime.sendMessage({
      cmd: 'api.getPlan',
      data: {}
    }, function(response){
      postResponse(cmd, handlerId, response);
    });
  }
  else if (cmd === 'xtkt.getCredits') {
    chrome.runtime.sendMessage({
      cmd: 'api.getCredits'
    }, function(json){
      // 11.56 called an undefined resolve() here (a console ReferenceError on every signed-out answer, owner 2026-11-06)
      if (!json || json.error) postResponse(cmd, handlerId, false);
      else {
        Common.setCredits(json.data);
        postResponse(cmd, handlerId, json.data);
      }
    });
  }
  else if (cmd === 'xtkt.newtab') {
    chrome.runtime.sendMessage({
      cmd: 'new_tab',
      data: data
    }, function(){
      postResponse(cmd, handlerId, true);   // 11.56 referenced an undefined json/resolve here
    });
  }
  else if (cmd === 'xtkt.is_installed') {
    window.postMessage({cmd: 'xtkt.is_installed_response'}, window.location.origin);
  }
}, false);


/** a plain line at the top of the page for something the page itself has no place for (the captured page is gone) */
var showBridgeNotice = function(text){
  if (!document.body || document.getElementById('xt-bridge-notice')) return;
  var node = document.createElement('div');
  node.id = 'xt-bridge-notice';
  node.setAttribute('role', 'alert');
  node.style.cssText = 'margin:16px;padding:12px 16px;border:1px solid #c9c4b8;border-radius:8px;background:#faf8f3;color:#1f1d1a;font:500 14px/1.5 system-ui,sans-serif';
  node.textContent = String(text || '');
  document.body.insertBefore(node, document.body.firstChild);
};


var postResponse = function(cmd, handlerId, data){
  window.postMessage({
    cmd: cmd + '_response',
    handlerId: handlerId,
    data: data
  }, window.location.origin);
};
