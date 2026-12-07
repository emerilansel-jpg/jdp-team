var Common = (function(){

  var vendor = (navigator.userAgent.match(/(Chrome|Firefox)/) || [])[1];

  var _country = '';
  var _credits = -1;
  var _config = {};
  var _plan = {};
  var _features = {};      // 12.0.0: entitlements.features from /v1/me; the paid/free gates read hasVolumes(), never the credits
  var _isValidAPIKey = false;
  var _deviceId = 0;        // 12.0.0: this install's device (docs/extension-auth.md 3.6)
  var _configRev = 1;
  var _accountStatus = 'free';

  var keywordsStorage = {};

  /**
   * [processKeywords description]
   * @param  {object} params          {keywords, src, tableNode}
   * @param  {function} cbProcessResult
   */
  var processKeywords = function( params, cbProcessResult ){
    var keywords = params.keywords;
    if (params.noCheckCredits) {}
    else if (_credits !== null && keywords.length > _credits) {   // null = no credit balance sent (phase 1b): the server decides
      var resData = [];
      keywords.map(function(keyword, i){
        resData.push({keyword: keyword, vol: '-', cpc: '-', competition: '-'});
      });
      cbProcessResult({error: true, error_code: 'NOCREDITS', data: resData}, keywords);
      return;
    }
    var useGlobal = !!params.global;
    var queue = splitKeywords(keywords);
    for (var i = 0, len = queue.length; i < len; i++) {
      var requestKeywords = queue[i];
      (function (list) {
        var data = {
          keywords: requestKeywords,
          src: params.src,
          global: useGlobal
        };
        if (params.from) data.from = params.from;
        if (params.seed) data.seed = params.seed;
        chrome.runtime.sendMessage({
          cmd: 'api.getKeywordData',
          data: data
        }, function( json ){
          void chrome.runtime.lastError;
          if (!json) json = {error: true};   // no answer (the extension is switched off, or was just updated): the callers get an object
          if (typeof UIHelper !== 'undefined') UIHelper.checkErrors(json, params.tableNode);
          cbProcessResult( json, list );
        });
      })(requestKeywords);
    }
  };


  var splitKeywords = function( keywords ){
    var URL_LEN_LIMIT = 1850;
    // &kw%5B%5D=
    var extraLen = 10;
    var queue = [];
    var request = [];
    var count = 0;
    for (var i = 0, len = keywords.length; i < len; i++) {
      var keyword = keywords[i];
      if (count + extraLen + encodeURIComponent(keyword).length > URL_LEN_LIMIT || request.length >= 20) {
        if (request.length) queue.push(request);
        request = [];
        count = 0;
      }
      request.push(keyword);
      count += encodeURIComponent(keyword).length + extraLen;
    }
    queue.push(request);
    return queue;
  };


  var cleanKeyword = function( keyword ){
    if (!keyword) return '';
    var res = keyword;
    // https://stackoverflow.com/questions/990904/remove-accents-diacritics-in-a-string-in-javascript
    // "dégustation vins paris" should be "degustation vins paris"
    res = res.normalize('NFD').replace(/[\u0300-\u036f]/g, "");
    res = res.replace(/[^-\w.& ]/g, '');
    res = res.replace(/\./g, ' ');
    res = res.replace(/[-_]/g, ' ');
    res = res.replace(/\s+/g, ' ');
    return $.trim(res);
  };


  var getResultStr = function( data, params ){
    var useLong = false;
    if (typeof params === 'string') useLong = true;
    else if (!params) params = {};
    if (params.useLong) useLong = params.useLong;

    if (data.vol === '-') return '';
    var settings = Starter.getSettings();
    var res = [];
    if (settings.metricsList.vol) {
      var val = '';
      if (useLong) val = 'Search Volume: ';
      res.push(val + data.vol + '/mo');
    }
    if (settings.metricsList.cpc && data.cpc !== '-') {
      if (useLong) res.push(' CPC: ' + data.cpc);
      else res.push(data.cpc);
    }
    if (settings.metricsList.comp) {
      if (useLong) res.push(' Competition: ' + data.competition);
      else res.push(data.competition);
    }
    if (settings.metricsList.trend) {
      var trendParams;
      if (params.trendSizeFactor) {
        trendParams = {};
        trendParams.sizeFactor = params.trendSizeFactor;
      }
      var trendImgHTML = getTrendImgHTML(data.trend, false, trendParams);
      if (trendImgHTML) res.push(trendImgHTML);
    }
    return res.join(' - ');
  };


  // 12.0.0 (mockup /mockups/extension-ui/autocomplete.html, option B chosen 2026-11-07): the same figures as getResultStr
  // as a column block for Google's suggestion rows: volume bold, CPC and competition muted, the sparkline, one span each
  // so they line up down the list; the settings decide which columns exist, as everywhere
  var getResultBlockHTML = function(data){
    if (data.vol === '-') return '';
    var settings = Starter.getSettings();
    var res = [];
    if (settings.metricsList.vol) res.push('<span class="xt-sg-v">' + data.vol + '<small>/mo</small></span>');
    if (settings.metricsList.cpc) res.push('<span class="xt-sg-c">' + (data.cpc !== '-' ? data.cpc : '-') + '</span>');
    if (settings.metricsList.comp) res.push('<span class="xt-sg-c">' + data.competition + '</span>');
    if (settings.metricsList.trend) {
      var trendImgHTML = getTrendImgHTML(data.trend, false);
      res.push('<span class="xt-sg-t">' + (trendImgHTML || '') + '</span>');
    }
    return res.join('');
  };


  var getResultStrType2 = function(data, extra){
    if (data.vol === '-') return '';
    if (!extra) extra = {};
    var settings = Starter.getSettings();
    var res = [];
    if (settings.metricsList.vol) {
      res.push('Volume: ' + data.vol + '/mo');
    }
    if (settings.metricsList.cpc) {
      res.push('CPC: ' + data.cpc);
    }
    if (settings.metricsList.comp) {
      res.push('Competition: ' + data.competition);
    }
    if (settings.metricsList.trend) {
      var trendImgHTML = getTrendImgHTML(data.trend, extra.darkMode);
      if (trendImgHTML) res.push(trendImgHTML);
    }
    if (!res.length) return '';
    return res.join(' | ');
  };


  // 12.0.0 (mockups /mockups/extension-ui/site-*.html, approved 2026-11-07): the query line under a host's search box as
  // labels muted + figures bold, the same figures in the same order as getResultStrType2 (volume, CPC, competition, the
  // trend), one span per figure; style.css "THE OTHER SITES" dresses it in the host's type
  var getResultLineHTML = function(data, extra){
    if (data.vol === '-') return '';
    if (!extra) extra = {};
    var settings = Starter.getSettings();
    var res = [];
    if (settings.metricsList.vol) res.push('<span class="xt-ql-i">Volume <b>' + data.vol + '/mo</b></span>');
    if (settings.metricsList.cpc) res.push('<span class="xt-ql-i">CPC <b>' + data.cpc + '</b></span>');
    if (settings.metricsList.comp) res.push('<span class="xt-ql-i">Competition <b>' + data.competition + '</b></span>');
    if (settings.metricsList.trend) {
      var trendImgHTML = getTrendImgHTML(data.trend, extra.darkMode);
      if (trendImgHTML) res.push('<span class="xt-ql-t">' + trendImgHTML + '</span>');
    }
    if (!res.length) return '';
    return '<span class="xt-ql">' + res.join('') + '</span>';
  };


  var getTrendPercent = function(trendStr, params){
    var vals = trendStr.split('|');
    if (params && params.moz) vals.pop(); // moz data ends with |
    vals = vals.reverse();
    var now = vals[0];
    var len = vals.length;
    var was = len > 12 ? vals[12] : vals[len - 1];   // exactly twelve values have no index 12
    var percent = Math.round((now - was) * 100 / was);
    if (!isFinite(percent)) return '-';   // a start of 0 or a missing value: no percentage (it read "NaN%" or "+Infinity%")
    return percent >= 0 ? '+' + percent : percent;
  };


  var parseTrendStr = function(trendStr, params){
    var vals = trendStr.split('|');
    if (params && params.moz) vals.pop(); // moz data ends with |
    var months = vals.length;
    var date = new Date();
    date.setDate(15); // to fix the problem with setMonth for Feb 30
    date.setMonth(date.getMonth() - months);
    var monthNames = ["Jan", "Feb", "Mar", "Apr", "May","Jun","Jul", "Aug", "Sep", "Oct", "Nov","Dec"];
    if (!params || params.reverse) vals = vals.reverse();
    var res = [];
    vals = vals.map(val => {
      val = parseInt(val) || 0;
      var str = monthNames[date.getMonth()] + ' ' + date.getFullYear();
      res.push({date: str, val: val});
      date.setMonth(date.getMonth() + 1);
    });
    return res;
  };


  var getTrendImgHTML = function(trendStr, dark, params){
    var trendImg = getTrendImgData(trendStr, dark, params);
    if (params && params.notitle) trendImg.title = '';
    if (trendImg) return '<img class="xt-trend-img" src="' + trendImg.src + '" title="' + trendImg.title + '">';
    else return '';
  };


  var getTrendImgData = function(trendStr, dark, params){
    if (!trendStr) return '';
    var sizeFactor = 1;
    if (params && params.sizeFactor) sizeFactor = params.sizeFactor;
    var COLUMN_W = 3*sizeFactor;
    var SPACE = 0.6*sizeFactor;
    if (params && typeof params.space !== 'undefined') SPACE = params.space;
    if (params && typeof params.columnW !== 'undefined') COLUMN_W = params.columnW;
    var maxVal = 0;
    var noValues = true;
    var title = [];
    var date = new Date();
    var vals = trendStr.split('|');
    if (params && params.moz) vals.pop(); // moz data ends with |
    var months = vals.length;
    if (months !== 12) {
    }
    var CANVAS_W = COLUMN_W * months;
    var CANVAS_H = 10 * sizeFactor;
    date.setDate(15); // to fix the problem with setMonth for Feb 30
    date.setMonth(date.getMonth() - months);
    var monthNames = ["Jan", "Feb", "Mar", "Apr", "May","Jun","Jul", "Aug", "Sep", "Oct", "Nov","Dec"];
    if (!params || params.reverse) vals = vals.reverse();
    vals = vals.map(val => {
      val = parseInt(val) || 0;
      if (val > 0) noValues = false;
      if (val > maxVal) maxVal = val;
      var str = monthNames[date.getMonth()] + ' ' + date.getFullYear() + ' - ' + val.toLocaleString();
      title.push(str);
      date.setMonth(date.getMonth() + 1);
      return val;
    });
    if (noValues) return '';
    if (!maxVal) maxVal = CANVAS_H - 1;
    var heightRatio = (CANVAS_H - 1) / maxVal;
    var canvas = document.createElement('canvas');
    canvas.width = CANVAS_W;
    canvas.height = CANVAS_H;
    if (canvas.getContext) {
      var ctx = canvas.getContext('2d');
      vals.map((val, index) => {
        var margin = index * COLUMN_W;
        var h = Math.round(val*heightRatio) + 1;
        if (h === 0) h = 1;
        var w = COLUMN_W - SPACE*2;
        var x = margin + SPACE;
        var y = CANVAS_H - h;
        if (params && params.color) ctx.fillStyle = params.color;
        else if (dark) ctx.fillStyle = '#aaaaaa';
        else ctx.fillStyle = "#5e9ce4";
        ctx.fillRect(x, y, w, h);
      });
    }
    var dataURL = canvas.toDataURL();
    return {
      src: dataURL,
      title: title.join('\n')
    };
  };


  var getTrendVals = function(trendStr){
    if (!trendStr) return Array(12).fill('');
    var vals = trendStr.split('|').reverse().map(val => {
      val = parseInt(val) || 0;
      val = val.toLocaleString();
      return val;
    });
    return vals;
  };


  var getTrendTitles = function(){
    var date = new Date();
    date.setMonth(date.getMonth() - 12);
    var monthNames = ["Jan", "Feb", "Mar", "Apr", "May","Jun","Jul", "Aug", "Sep", "Oct", "Nov","Dec"];
    var res = [];
    for (var i = 0; i < 12; i++) {
      var str = monthNames[date.getMonth()] + ' ' + date.getFullYear();
      date.setMonth(date.getMonth() + 1);
      res.push({title: str});
    }
    return res;
  };


  var processEmptyData = function(json, $node){
    if (json.ext_error) {
      // // Since we now want to encourage free users to get data without registering for an API key, let's remove this message
      //
      // var html = json.ext_error;
      // if (html === 'Please setup a valid API key') {
      //   html = '<a href="https://keywordseverywhere.com/first-install-addon.html" target="_blank">Please setup a valid API key</a>';
      // }
      // $node.html(html);
    }
    // Since now we have paid & free users, we need to be careful not to show this to free users, as it implies that the keyword does not have any volume.
    // else $node.html('No search volume');
  };


  var appendStar = function(html, data, method){
    if (!method) method = 'append';
    var state = data.fav ? 'on' : 'off';
    var $star = $('<span/>', {
      class: 'xt-star',
      "data-state": state,
      "data-keyword": data.keyword
    });
    UIHelper.addBrowserClass($star);
    if (typeof html === 'string') {
      if (html.indexOf('xt-star') !== -1) return;
      if (method === 'prepend') html = $star[0].outerHTML + html;
      else html += $star[0].outerHTML;
    }
    else {
      if (!(html instanceof jQuery)) html = $(html);
      if (html.find('.xt-star')[0]) return;
      html[method]($star);
    }
    addKeywords(data.keyword, data);
    return html;
  };


  var appendKeg = function(html, json, data, method){
    if (json.showSearchIcon !== 1) return html;
    if (!method) method = 'append';
    var $keg = $('<a/>', {
      class: 'xt-keg',
      "data-keyword": data.keyword
    });
    if (json.searchIconLink) {
      var href = json.searchIconLink.replace('#query#', encodeURIComponent(data.keyword));
      $keg.attr('href', href);
    }
    if (json.searchIconImage) {
      $keg.css('background-image', 'url(' + json.searchIconImage + ')');
    }
    UIHelper.addBrowserClass($keg);
    if (typeof html === 'string') {
      if (html.indexOf('xt-keg') !== -1) return;
      if (method === 'prepend') html = $keg[0].outerHTML + html;
      else html += $keg[0].outerHTML;
    }
    else {
      if (!(html instanceof jQuery)) html = $(html);
      if (html.find('.xt-keg')[0]) return;
      html[method]($keg);
    }
    return html;
  };


  var appendLTKBtn = function(html, params){
    let country = (Starter.getSettings().country || '').toUpperCase();
    let countryTitle = country ? `(${country})` : '';
    let btnURL = chrome.runtime.getURL(`html/page.html?page=autocomplete&query=${encodeURIComponent(params.query)}&service=${params.service}`);
    if (params.tld) btnURL += '&tld=' + encodeURIComponent(params.tld);
    if (params.lng) btnURL += '&lng=' + encodeURIComponent(params.lng);
    if (params.sourcePath) btnURL += '&sourcePath=' + encodeURIComponent(params.sourcePath);
    if (params.hl) btnURL += '&hl=' + encodeURIComponent(params.hl);
    if (params.catalog) btnURL += '&catalog=' + encodeURIComponent(params.catalog);
    if (params.at) btnURL += '&at=' + encodeURIComponent(params.at);
    if (params.bl) btnURL += '&bl=' + encodeURIComponent(params.bl);
    if (params.fSid) btnURL += '&fSid=' + encodeURIComponent(params.fSid);
    let title = 'Find long-tail keywords for';
    if (params.title) title = params.title;
    // the query is the page's search-box text: escaped (2026-11-10 review, K3)
    html += `<a href="${escapeHtml(btnURL)}" class="xt-ltkbtn-str" target="_blank">${escapeHtml(title)}<span> "${escapeHtml(params.query)}"${countryTitle? ' ' + escapeHtml(countryTitle) : ''}</span></a>`;
    return html;
  };


  var appendListBtn = function(html, params){
    let country = (Starter.getSettings().country || '').toUpperCase();
    let countryTitle = country ? `(${country})` : '';
    let btnURL = chrome.runtime.getURL(`html/page.html?page=list&query=${encodeURIComponent(params.query)}&service=${params.service}`);
    if (params.tld) btnURL += '&tld=' + encodeURIComponent(params.tld);
    if (params.lng) btnURL += '&lng=' + encodeURIComponent(params.lng);
    let title = '';
    if (params.title) title = params.title;
    html += `<a href="${escapeHtml(btnURL)}" class="xt-listbtn-str" target="_blank">${escapeHtml(title)}</a>`;
    return html;
  };


  var highlight = function(params){
    if (!params) params = {};
    var vol = params.vol;
    var cpc = params.cpc;
    var comp = params.competition;
    if (vol === '-') return false;
    if (vol) vol = parseInt(vol.replace(/[,.\s]/g, ''));
    if (cpc && typeof cpc === 'object') cpc = cpc.value;
    if (typeof cpc === 'number') cpc = cpc;
    else if (cpc) cpc = parseFloat(cpc.replace(/[^\d,.]/g, '').replace(',', '.'));
    if (comp) comp = parseFloat(comp);
    var settings = Starter.getSettings();
    if (!settings.highlightCPC && !settings.highlightVolume && !settings.highlightComp) return false;
    var resVol = false;
    var resCPC = false;
    var resComp = false;
    if (settings.highlightCPC && cpc >= 0) {
      if (settings.highlightCPCCond === 'eq' && cpc == settings.highlightCPCValue) resCPC = true;
      if (settings.highlightCPCCond === 'lt' && cpc < settings.highlightCPCValue) resCPC = true;
      if (settings.highlightCPCCond === 'gt' && cpc > settings.highlightCPCValue) resCPC = true;
      if (typeof settings.highlightCPCValueSec === 'number' && resCPC) {
        if (settings.highlightCPCCondSec === 'eq' && cpc != settings.highlightCPCValueSec) resCPC = false;
        if (settings.highlightCPCCondSec === 'lt' && cpc > settings.highlightCPCValueSec) resCPC = false;
        if (settings.highlightCPCCondSec === 'gt' && cpc < settings.highlightCPCValueSec) resCPC = false;
      }
    }
    else resCPC = true;

    if (settings.highlightVolume && vol >= 0) {
      if (settings.highlightVolumeCond === 'eq' && vol == settings.highlightVolumeValue) resVol = true;
      if (settings.highlightVolumeCond === 'lt' && vol < settings.highlightVolumeValue) resVol = true;
      if (settings.highlightVolumeCond === 'gt' && vol > settings.highlightVolumeValue) resVol = true;
      if (typeof settings.highlightVolumeValueSec === 'number' && resVol) {
        if (settings.highlightVolumeCondSec === 'eq' && vol != settings.highlightVolumeValueSec) resVol = false;
        if (settings.highlightVolumeCondSec === 'lt' && vol > settings.highlightVolumeValueSec) resVol = false;
        if (settings.highlightVolumeCondSec === 'gt' && vol < settings.highlightVolumeValueSec) resVol = false;
      }
    }
    else resVol = true;

    if (settings.highlightComp && comp >= 0) {
      if (settings.highlightCompCond === 'eq' && comp == settings.highlightCompValue) resComp = true;
      if (settings.highlightCompCond === 'lt' && comp < settings.highlightCompValue) resComp = true;
      if (settings.highlightCompCond === 'gt' && comp > settings.highlightCompValue) resComp = true;
      if (typeof settings.highlightCompValueSec === 'number' && resComp) {
        if (settings.highlightCompCondSec === 'eq' && comp != settings.highlightCompValueSec) resComp = false;
        if (settings.highlightCompCondSec === 'lt' && comp > settings.highlightCompValueSec) resComp = false;
        if (settings.highlightCompCondSec === 'gt' && comp < settings.highlightCompValueSec) resComp = false;
      }
    }
    else resComp = true;
    if (resCPC && resVol && resComp) return settings.highlightColor;
    else return false;
  };


  var subscriptionPromoCondition = function(){
    if (_config.areSubsEnabled && (!_plan.plan || !hasVolumes())) {
      if (_plan.expiry_date) {
        var activeSubscription = new Date(_plan.expiry_date) > new Date();
        if (activeSubscription) return 'valid_sub';
      }
      return 'freeuser';
    }
    return '';
  };


  var setPlan = function(val, isValidAPIKey){
    _plan = val;
    _isValidAPIKey = isValidAPIKey;
  };


  /** the feature flags of the entitlements answer (docs/extension-auth.md 3.4); {} while unknown or signed out */
  var setFeatures = function(features){
    _features = features || {};
  };


  /** the one paid/free gate of the content scripts: the server's "volumes" flag (today: a plan or credits with a balance; after the pricing change: the plan alone) */
  var hasVolumes = function(){
    return _features.volumes === true;
  };


  var setDevice = function(id, rev, status){
    _deviceId = id || 0;
    _configRev = rev || 1;
    _accountStatus = status || 'free';
  };


  /** the widget frame's parameters that replaced the key: device id (outside the cache key), revision, promotion flag */
  var widgetAuthParams = function(){
    return '&d=' + _deviceId + '&rev=' + _configRev + '&promo=' + (_accountStatus === 'active' ? 0 : 1);
  };


  var getPlan = function(){
    // the device fields travel with the plan (the prompts widget reads them for its frame and links)
    return Object.assign({}, _plan, {device_id: _deviceId, config_rev: _configRev, status: _accountStatus});
  };


  var getIsValidAPIKey = function(){
    return _isValidAPIKey;
  };


  var setConfig = function(val){
    _config = val;
  };


  var getConfig = function(){
    return _config;
  };


  var setCredits = function(val){
    _credits = (typeof val === 'number') ? val : null;   // null = the answer carries no balance (phase 1b)
  };


  var getCredits = function(){
    return _credits;
  };


  var setCountry = function(country){
    _country = country;
  };


  var getCountry = function(){
    return _country;
  };


  var clearKeywordsStorage = function(){
    keywordsStorage = {};
  };


  var addKeywords = function(keywords, data){
    if (typeof keywords === 'object') {
      keywords.map(function(keyword){
        keywordsStorage[keyword] = keywords[keyword];
      });
    }
    else keywordsStorage[keywords] = data;
  };


  var addCopyExportButtons = function($parent, res, filename){
    $('#xt-suggestions-export').remove();
    var  html = '<a href="#" data-type="copy">Copy</a><a href="#" data-type="export">Export</a>';
    var $div = $('<div>', {id: 'xt-suggestions-export'}).html(html).appendTo($parent);
    $div.find('a').click(function(e){
      e.preventDefault();
      var type = this.dataset.type;
      if (type === 'export') {
        Common.exportKeywords(res, '', filename);
      }
      else if (type === 'copy') {
        Common.exportKeywords(res, 'copy');
      }
    });
  };


  var exportKeywords = function(storage, copy, filename){
    if (!storage) storage = keywordsStorage;
    if (copy) copy = true;
    var metricsList = Starter.getSettings().metricsList;
    var $result = $('<table>');
    var $tr = $('<tr>').appendTo($result);
    $tr.append('<th>Keyword</th>');
    if (metricsList.vol) $tr.append('<th>Vol</th>');
    if (metricsList.cpc) $tr.append('<th>CPC</th>');
    if (metricsList.comp) $tr.append('<th>Comp</th>');
    if (metricsList.trend) {
      getTrendTitles().map(function(item){
        $tr.append('<th>' + item.title + '</th>');
      });
    }
    for (var key in storage) {
      if (!storage[key]) continue;
      var $tr = $('<tr>').appendTo($result);
      var data = storage[key];
      var keyword = data.keyword;
      if (!keyword) keyword = key;
      $('<td>').text(keyword).appendTo($tr);
      if (!data) continue;
      if (metricsList.vol) $('<td>').text(data.vol.replace(/,/g, '')).appendTo($tr);
      if (metricsList.cpc) $('<td>').text(data.cpc).appendTo($tr);
      if (metricsList.comp) $('<td>').text(data.competition).appendTo($tr);
      if (metricsList.trend) {
        getTrendVals(data.trend).map(function(val){
           $('<td>').text(val).appendTo($tr);
        });

      }
    }
    if (!filename) filename = document.location.host + '_' + Date.now() + '.csv';
    exportTableToCSV({
      table: $result,
      filename: filename,
      method: copy ? 'copy' : 'export'
    });
  };


  var uploadKeywords = function(cbProcessResult){
    var keywords = Object.keys( keywordsStorage );
    if (!keywords.length) {
      cbProcessResult({error: false});
      return;
    }
    chrome.runtime.sendMessage({
      cmd: 'api.addKeywords',
      data: keywords
    }, cbProcessResult);
  };


  var uploadKeywordsList = function(keywords, cbProcessResult){
    chrome.runtime.sendMessage({
      cmd: 'api.addKeywords',
      data: keywords
    }, cbProcessResult);
  };


  var getMetricsNumber = function(){
    var metricsList = Starter.getSettings().metricsList;
    var metricsNumber = 0;
    for (var key in metricsList) {
      if (metricsList[key]) metricsNumber++;
    }
    return metricsNumber;
  };


  var exportTableToCSV = function(params) {
    var $table = params.table;
    var filename = params.filename;
    var method = params.method;
    var $rows = $table.find('tr:has(td,th)');
    var tmpColDelim = String.fromCharCode(11);
    var tmpRowDelim = String.fromCharCode(0);
    var colDelim = '","';
    var rowDelim = '"\n"';
    if (method === 'copy') colDelim = '"\t"';
    if (getDecimalSeparator() === ',') colDelim = '";"';
    var csv = '"' + $rows.map(function (i, row) {
      var $row = $(row),
      $cols = $row.find('td,th');
      return $cols.map(function (j, col) {
        var $col = $(col),
        text = $.trim( $col.text() );
        // a cell that starts with = + - or @ would run as a formula in a spreadsheet (a pinner's name, a raw suggestion):
        // a leading apostrophe makes it text; plain negative numbers stay numbers
        if (/^[=+@]/.test(text) || (/^-/.test(text) && !/^-[\d.,\s%$]*$/.test(text))) text = "'" + text;
        return text.replace(/"/g, '""'); // escape double quotes
      }).get().join(tmpColDelim);
    }).get().join(tmpRowDelim)
    .split(tmpRowDelim).join(rowDelim)
    .split(tmpColDelim).join(colDelim) + '"';
    if (method === 'copy') {
      clipboardWrite(csv);
      return;
    }
    if (vendor === 'Firefox') {
      chrome.runtime.sendMessage({
        cmd: 'file.download',
        data: {
          content: csv,
          name: filename
        }
      });
      return;
    }
    var csvData = 'data:application/csv;charset=utf-8,' + '\ufeff' + encodeURIComponent(csv);
    saveToFile(csvData, filename);
  };


  var getDecimalSeparator = function() {
    var decSep = ".";
    try {
      var sep = parseFloat(3/2).toLocaleString().substring(1,2);
      if (sep === '.' || sep === ',') {
        decSep = sep;
      }
    } catch(e){
      decSep = '.';
    }
    return decSep;
  };


  var saveToFile = function(fileContents, fileName) {
    var link = document.createElement('a');
    link.download = fileName;
    link.href = fileContents;
    link.click();
  };


  var clipboardWrite = function( text ){
    var textarea = document.createElement('textarea');
    document.body.appendChild(textarea);
    textarea.value = text;
    textarea.select();
    document.execCommand('copy');
    textarea.parentNode.removeChild(textarea);
  };


  // text -> HTML, safe as element text AND inside a quoted attribute (2026-11-10 review, H7: the text-node version
  // left quotes alone while its result was used in title="..." and data-keyword="...")
  var ESCAPE_HTML_MAP = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'};
  var escapeHtml = function(str) {
    if (str === null || typeof str === 'undefined') return '';
    return String(str).replace(/[&<>"']/g, function(c){ return ESCAPE_HTML_MAP[c]; });
  };


  // "&amp;quot;" -> '"' without building nodes: a textarea's innerHTML is parsed as text only (jQuery's .html() parsed
  // strings holding <style>, <script> or <link> into live elements; 2026-11-10 review, M16)
  var decodeHTMLEntities = function(str){
    if (str === null || typeof str === 'undefined') return '';
    var textarea = document.createElement('textarea');
    textarea.innerHTML = String(str).replace(/</g, '&lt;');
    return textarea.value;
  };


  var shortenStr = function(str, len){
    if (str.length <= len) return str;
    else {
      return str.substr(0, len) + '…';
    }
  };


  /**
   * "{{name}}" placeholders of a prompt template filled from data. The values are page text: they go in through a
   * function, so "$&", "$'" or "$$" in a title or a comment are not read as replacement patterns; a missing value
   * and a placeholder nobody filled become empty text, never the word "undefined" (2026-11-10 review, L4)
   */
  var fillTemplate = function(template, data){
    var prompt = String(template || '');
    Object.keys(data || {}).forEach(function(key){
      var value = data[key];
      if (value === null || typeof value === 'undefined' || (typeof value === 'number' && isNaN(value))) value = '';
      prompt = prompt.split('{{' + key + '}}').join(String(value));
    });
    return prompt.replace(/\{\{[a-z0-9_]+\}\}/gi, '');
  };


  /**
   * the JSON object that starts at the first "{" at or after `from`, cut at its matching "}" (strings and escapes are
   * skipped). The pages' inline data used to be cut at the first "};", which also occurs inside strings (a code sample
   * in a video description; 2026-11-10 review, M50). Returns '' when no complete object is found.
   */
  var jsonObjectAt = function(text, from){
    var start = text.indexOf('{', from || 0);
    if (start === -1) return '';
    var depth = 0, inString = false, escaped = false;
    for (var i = start, len = text.length; i < len; i++) {
      var c = text.charCodeAt(i);
      if (inString) {
        if (escaped) escaped = false;
        else if (c === 92) escaped = true;        // backslash
        else if (c === 34) inString = false;      // "
        continue;
      }
      if (c === 34) inString = true;
      else if (c === 123) depth++;                // {
      else if (c === 125 && --depth === 0) return text.substring(start, i + 1);   // }
    }
    return '';
  };


  /**
   * A value known only to this content script, stamped (data-xt-pk) on every element whose data-popover the popover
   * handlers may show as HTML. The handlers are delegated from <body> by class name, so without it any element of the
   * page carrying one of our class names and a data-popover attribute (user content on a results page) would have its
   * attribute rendered as HTML (2026-11-10 review, M33).
   */
  var POPOVER_KEY = 'k' + Math.random().toString(36).slice(2) + Date.now().toString(36);
  var popoverKey = function(){ return POPOVER_KEY; };


  /**
   * Work that costs the visited site one request per item (a pin's details, a business's page) is done only for
   * items on screen, a few at a time (2026-11-10 review, M25 and the Pinterest pins; owner's decision). It used to
   * start for every item the page held, all at once.
   *   var queue = Common.onScreenQueue(3);
   *   queue.add(element, function(done){ ...; done(); });
   * The job runs once its element is on screen and one of the slots is free, and calls done() when its request has
   * ended (a slot is freed after 30 s in any case). An element that leaves the screen before its turn waits until it
   * is back. add() answers false when the element's job has started already.
   */
  /**
   * A prompt handed over from another page (a results page, a YouTube video) was sent to a chat site: when its
   * answer appears, the START of the answer is brought into view, ONCE, inside the conversation's own scroll area
   * (owner 2026-11-10). The prompts are long, so the answer starts below the fold.
   * The first version (r105) scrolled the tallest scrollable element of the page to its END five times in twelve
   * seconds and measured every element of the page each time: it fought the reader's own scrolling (ChatGPT went
   * back up after the owner had scrolled down) and was removed there. The rules now:
   *   - one scroll, to the start of the answer, and nothing after it;
   *   - any input of the reader's before that (wheel, touch, key, pointer) cancels it for good;
   *   - an answer whose start is in view already is left alone; no answer within 90 s: nothing happens.
   * selector: the site's answer elements. Called right after the prompt is sent.
   */
  var scrollToAnswerOnce = function(selector){
    var ended = false;
    var timer = null;
    var tries = 225;                       // 90 s for the answer to appear
    var events = ['wheel', 'touchstart', 'touchmove', 'keydown', 'pointerdown', 'mousedown'];
    var answers = function(){
      try { return document.querySelectorAll(selector); } catch (e) { return []; }
    };
    var known = answers().length;          // answers that were there before the prompt was sent
    var end = function(){
      if (ended) return;
      ended = true;
      clearTimeout(timer);
      events.forEach(function(name){ window.removeEventListener(name, onInput, true); });
    };
    var onInput = function(e){
      if (e && e.isTrusted === false) return;   // our own typing and click on the send button
      end();
    };
    // the conversation's own scroll area: the answer's nearest ancestor that scrolls (its ancestors only are looked at)
    var scrollAreaOf = function(el){
      for (var node = el.parentElement; node && node !== document.body && node !== document.documentElement; node = node.parentElement) {
        if (node.scrollHeight <= node.clientHeight + 10) continue;
        var overflow = window.getComputedStyle(node).overflowY;
        if (overflow === 'auto' || overflow === 'scroll') return node;
      }
      return null;
    };
    var bring = function(){
      if (ended) return;
      end();                               // one scroll: whatever happens below, nothing follows it
      var el = answers()[known];
      if (!el || !el.isConnected) return;
      var area = scrollAreaOf(el);
      var areaTop = area ? area.getBoundingClientRect().top : 0;
      var areaHeight = area ? area.clientHeight : window.innerHeight;
      var offset = el.getBoundingClientRect().top - areaTop;   // where the answer starts in the visible part of its area
      if (offset >= 0 && offset <= areaHeight * 0.5) return;   // its start is in view already
      try {
        (area || window).scrollBy({top: offset - 72, behavior: 'smooth'});   // 72 px: the site's fixed header, the prompt's last line
      } catch (e) {}
    };
    var tick = function(){
      if (ended) return;
      if (answers().length > known) {
        timer = setTimeout(bring, 600);    // the site places the new exchange first; an input in this time still cancels
        return;
      }
      if (--tries <= 0) return end();
      timer = setTimeout(tick, 400);
    };
    events.forEach(function(name){ window.addEventListener(name, onInput, {capture: true, passive: true}); });
    timer = setTimeout(tick, 400);
  };


  var onScreenQueue = function(max){
    var running = 0;
    var waiting = [];
    var jobs = new WeakMap();
    var observer = null;
    // An element that left the page before its turn is not watched any longer (reviewer round 1, R20: it stayed
    // registered with the observer for the life of the page). Its job is parked, not dropped: add() for the same
    // element watches it again. The pending elements are held weakly, so this list keeps nothing alive.
    var pending = [];
    var sweepTimer = null;
    var park = function(el, j){
      if (observer) observer.unobserve(el);
      j.parked = true;
      j.visible = false;
      j.queued = false;
    };
    // The sweep runs by itself while something is pending and stops when nothing is (reviewer round 2, R2-07: it ran
    // only inside add(), and the observer does not report the removal of an element that was already off screen, so
    // such an element stayed registered when no further job was added).
    var sweep = function(){
      sweepTimer = null;
      if (!observer || typeof WeakRef !== 'function') return;
      pending = pending.filter(function(ref){
        var el = ref.deref();
        if (!el) return false;
        var j = jobs.get(el);
        if (!j || j.started || j.parked) return false;
        if (!el.isConnected) { park(el, j); return false; }
        return true;
      });
      watchPending();
    };
    var watchPending = function(){
      if (sweepTimer === null && pending.length) sweepTimer = setTimeout(sweep, 3000);
    };
    var track = function(el){
      if (!observer || typeof WeakRef !== 'function') return;
      pending.push(new WeakRef(el));
      watchPending();
    };
    var start = function(el, j){
      j.started = true;
      running++;
      if (observer) observer.unobserve(el);
      var ended = false;
      var guard = null;
      var done = function(){
        if (ended) return;
        ended = true;
        clearTimeout(guard);
        running--;
        pump();
      };
      guard = setTimeout(done, 30000);
      try { j.job(done); } catch (e) { done(); }
    };
    var pump = function(){
      while (running < max && waiting.length) {
        var el = waiting.shift();
        var j = jobs.get(el);
        if (!j || j.started) continue;
        j.queued = false;
        if (!j.visible || !el.isConnected) continue;   // gone before its turn: queued again when it is back on screen
        start(el, j);
      }
    };
    if (typeof IntersectionObserver === 'function') {
      observer = new IntersectionObserver(function(entries){
        entries.forEach(function(entry){
          var j = jobs.get(entry.target);
          if (!j || j.started) return;
          if (!entry.target.isConnected) { park(entry.target, j); return; }
          j.visible = entry.isIntersecting;
          if (j.visible && !j.queued) {
            j.queued = true;
            waiting.push(entry.target);
          }
        });
        pump();
      });
    }
    return {
      add: function(el, job){
        if (!el || typeof job !== 'function') return false;
        var j = jobs.get(el);
        if (j) {
          if (j.started) return false;
          j.job = job;
          if (j.parked) {   // it left the page and is back: watched again
            j.parked = false;
            if (observer) observer.observe(el);
            track(el);
          }
          return true;
        }
        j = {job: job, visible: !observer, queued: false, started: false};
        jobs.set(el, j);
        track(el);
        if (observer) observer.observe(el);
        else {
          j.queued = true;
          waiting.push(el);
          pump();
        }
        return true;
      }
    };
  };


  /** black or white text for a background colour given as "rrggbb" */
  var getContrastYIQ = function(hexcolor){
    hexcolor = String(hexcolor || '').replace('#', '');
    var r = parseInt(hexcolor.substr(0,2),16);
    var g = parseInt(hexcolor.substr(2,2),16);
    var b = parseInt(hexcolor.substr(4,2),16);
    var yiq = ((r*299)+(g*587)+(b*114))/1000;
    return (yiq >= 128) ? 'black' : 'white';
  };


  /** a short notice at the bottom of the page, gone after five seconds (a click on a button that could not do its work) */
  var notify = function(text){
    try {
      var old = document.getElementById('xt-ke-notify');
      if (old) old.remove();
      var node = document.createElement('div');
      node.id = 'xt-ke-notify';
      node.textContent = text;
      node.setAttribute('style', 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483647;max-width:420px;padding:10px 16px;border-radius:8px;background:#2b2b2b;color:#fff;font:14px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.25);');
      (document.body || document.documentElement).appendChild(node);
      setTimeout(function(){ node.remove(); }, 5000);
    } catch (e) {}
  };


  var inject = function( fn, args ){
    if (!args) args = [];
    args = args.map(function(val){
      return '"' + val + '"';
    });
    var script = document.createElement('script');
    script.textContent = '(' + fn + ')(' + args.join(',') + ')';
    (document.head||document.documentElement).appendChild(script);
    script.parentNode.removeChild(script);
  };



  var renderWidgetTable = function(rows, params){
    var type = params.type;
    var json = params.json;
    var nocredits = params.nocredits;
    var title = params.title;
    var addTo = params.addTo;
    var addMethod = params.addMethod;
    var loadAll = params.loadAll;
    var rootSelector = params.rootSelector;
    var rootTagName = params.rootTagName || '<div>';
    var filename = params.filename;
    var darkMode = params.darkMode;
    var trendColumnName = params.trendColumnName || 'Trend';
    var iframeSrcParam = params.iframeSrcParam || '';
    var iframeSettingEnabledParam = params.settingEnabled;
    var settings = Starter.getSettings();
    var country = (settings.country || '').toUpperCase();
    var metricsList = settings.metricsList;
    var keywordsPerPage = settings.widgetKeywordsPerPage || 'All';
    if (params.keywordsPerPage) keywordsPerPage = params.keywordsPerPage;
    var pur = hasVolumes() ? 0 : 1;
    var excludeCols = params.excludeCols || [];
    var hasCPCColumn = metricsList.cpc && excludeCols.indexOf('cpc') === -1;
    var hasCompColumn = metricsList.comp && excludeCols.indexOf('comp') === -1;
    var hasTrendColumn = metricsList.trend && excludeCols.indexOf('trend') === -1;
    var hasUsageColumn = rows && rows[0] && typeof rows[0].usage !== 'undefined';
    var html = [
      '<div class="xt-copy-export-row">',
        '<button class="xt-copy-csv xt-ke-btn" title="Copy">' + getIcon('copy') + ' Copy</button>',
        '<button class="xt-export-csv xt-ke-btn" title="Export">' + getIcon('export') + ' Export</button>',
      '</div>',
      '<h3 class="' + (json ? '' : 'xt-ke-h-no-credits') + '"><img src="' + chrome.runtime.getURL('/img/icon24.png') + '" width="24" height="24"> ' + title + '</h3>',
      '<table class="' + (json ? '' : 'xt-g-table-no-credits') + '">',
      '<thead><tr>'
    ];
    if (json) {
      var columnName = 'Keyword';
      if (params.columnName) columnName = params.columnName;
      html.push(
        '<th><span id="xt-widget-table-add-all" class="xt-star" data-state="off"></span></th>',
        '<th class="xt-widget-table-th-keyword">' + columnName + '</th>',
        metricsList.vol ? '<th>Vol' + (country ? ' (' + country + ')' : '') + '</th>' : '',
        hasCPCColumn ? '<th>CPC</th>' : '',
        hasCompColumn ? '<th>Cmp</th>' : '',
        hasTrendColumn && metricsList.trend ? '<th>' + trendColumnName + '</th>' : '',
        hasUsageColumn ? `<th>${params.usageColumnName ? params.usageColumnName : 'Usage'}</th>` : ''
      );
    }
    else {
      var thHTML = '<th class="xt-widget-table-th-keyword"><div class="xt-ke-col-no-credits"><button class="xt-widget-load-all xt-ke-btn">Load Metrics (uses ' + rows.length + ' credits)</button>Keyword</div></th>';
      if (hasUsageColumn) {
        thHTML += `<th>${params.usageColumnName ? params.usageColumnName : 'Usage'}</th>`;
      }
      html.push(thHTML);
    }
    html.push('</tr><thead><tbody>'),
    html = html.join('\n');
    var keywords = [];
    for (var i = 0, len = rows.length; i < len; i++) {
      var row = rows[i];
      var keyword = row.keyword;
      if (keyword.length > 100) continue;
      keywords.push(keyword);
      var keywordEnc = escapeHtml(keyword);
      var link;
      if (params.fnGenerateLink) {
        var url = params.fnGenerateLink(encodeURIComponent(keyword));
        link = '<a href="' + escapeHtml(url) + '">' + keywordEnc + '</a>';
      }
      else link = keywordEnc;   // as text (2026-11-10 review, M15: the raw keyword went in here)
      var tr = [
        '<td class="xt-widget-table-td-keyword" data-keyword="' + keywordEnc + '">' + appendKeg(link, {}, row) + '</td>',
      ];
      if (json) {
        tr = [
          '<td>' + appendStar('', row) + '</td>',
          '<td class="xt-widget-table-td-keyword" data-keyword="' + keywordEnc + '">' + appendKeg(link, json, row) + '</td>',
          metricsList.vol  ? '<td>' + formatLongNumber(row.vol) + '</td>' : '',
          hasCPCColumn  ? '<td>' + escapeHtml(row.cpc) + '</td>' : '',
          hasCompColumn ? '<td>' + escapeHtml(row.competition) + '</td>' : '',
        ];
        if (row.trendingValue) {
          tr.push('<td>+' + escapeHtml(row.trendingValue) + '%</td>');
        }
        else {
          tr.push(metricsList.trend ? '<td>' + Common.getTrendImgHTML(row.trend) + '</td>' : '');
        }
        if (row.usage) {
          tr.push('<td>' + escapeHtml(row.usage) + '</td>');
        }
        tr = tr.join('\n');
        var color = highlight(row);
      }
      else if (row.usage) {
        tr += '<td>' + row.usage + '</td>';
      }
      if (color) {
        tr = '<tr style="background:' + color + '">' + tr + '</tr>';
      }
      else tr = '<tr>' + tr + '</tr>';
      html += tr;
    }
    html += '</tbody></table>';
    if (!params.noPagination) {
    html += '<div class="xt-widget-pagination">' + getPaginationHTML({perPage: keywordsPerPage, rows: rows, currentPage: 1}) + '</div>';
    }
    var version = chrome.runtime.getManifest().version;
    var validSubParam = subscriptionPromoCondition() === 'valid_sub' ? '&validSub=1' : '';
    var validAPIKeyParam = _isValidAPIKey ? '&validAPIKey=1' : '';
    var planParam = '&plan=' + _plan?.plan;

    var iframeSrc = 'https://keywordseverywhere.com/ke/widget.php?source=' + iframeSrcParam + '&enabled=' + iframeSettingEnabledParam + '&country=' + country + '&version=' + version + '&pur=' + pur + validSubParam + planParam + validAPIKeyParam + widgetAuthParams() + '&query=' + encodeURIComponent(Common.escapeHtml(params.query));
    if (params.darkMode) iframeSrc += '&darkmode=' + params.darkMode;
    if (!params.noIframe) {
      // the frame is closed properly: without </iframe> everything after it, the close mark included, became the
      // frame's fallback text, so no table widget ever had its close mark (2026-11-10 review, M17; owner: fix)
      html += '<div class="xt-widget-iframe"><iframe src="' + escapeHtml(iframeSrc) + '" scrolling="no"></iframe></div>';
    }
    html += '<div class="xt-close">✖</div>';

    var $root = $('#' + rootSelector);
    var isNewRoot = !$root[0];
    var populateBeforeAttach = params.populateBeforeAttach;
    var addRoot = function(){
      var addToNode;
      if (typeof addTo === 'object' && typeof addTo.map === 'function') {
        addTo.map(sel => {
          if (addToNode) return;
          if ($(sel).is(':visible')) addToNode = sel;
        });
      }
      else addToNode = addTo;
      $root[addMethod](addToNode);
    };
    if (isNewRoot) {
      $root = $(rootTagName, {id: rootSelector, class: 'xt-widget-table'});
      if (!populateBeforeAttach) {
        addRoot();
        if (params.onAdded) params.onAdded($root);
      }
    }
    else if (populateBeforeAttach) {
      $root.detach();
    }
    $root.html(html);
    if (populateBeforeAttach) {
      addRoot();
      if (isNewRoot && params.onAdded) params.onAdded($root);
    }

    if (params.dragInit) {
      params.dragInit();
    }

    if (keywordsPerPage !== 'All') {
      showWidgetTablePage($root.find('table'), rows, keywordsPerPage, 1);
    }

    $root.find('.xt-close').click(function(e){
      $root.remove();
      if (params.onClosed) params.onClosed();
    });

    $root.find('#xt-widget-table-add-all').click(function(e){
      var $parent = $(this).closest('.xt-widget-table');
      var $icons = $parent.find('.xt-star');
      $icons.addClass('xt-rotate');
      var state = this.dataset.state;
      var cmd = (state === 'on')? 'api.deleteKeywords' : 'api.addKeywords';
      var newState = (state === 'on') ? 'off' : 'on';
      chrome.runtime.sendMessage({
        cmd: cmd,
        data: keywords
      }, function(json){
        $icons.removeClass('xt-rotate');
        if (!json.error) {
          $icons.map(function(i, node){
            node.dataset.state = newState;
          });
        }
      });
    });

    $root.find('.xt-widget-load-all').click(function(e){
      var $this = $(this);
      var $parent = $this.closest('.xt-widget-table');
      if (nocredits || !_isValidAPIKey) {   // 12.0.0: signed out, or no credits
        chrome.runtime.sendMessage({
          cmd: 'new_tab',
          data: 'https://keywordseverywhere.com/ctl/subscriptions'
        });
        return;
      }
      if (loadAll) loadAll.call(this, 'manual');
      $this.remove();
    });

    $root.find('.xt-copy-csv').click(function(e){
      e.preventDefault();
      var $parent = $(this).closest('.xt-widget-table');
      var table = $parent.find('table')[0];
      exportTable({table: table, filename: filename, method: 'copy'});
    });

    $root.find('.xt-export-csv').click(function(e){
      e.preventDefault();
      var $parent = $(this).closest('.xt-widget-table');
      var table = $parent.find('table')[0];
      exportTable({table: table, filename: filename});
    });

    // bound once per root: the root outlives its content, and every redraw added one more pair of handlers that
    // each repeated the page change and the settings write with the rows of an older render (reviewer round 1, R18)
    $root.off('.xtpaging');
    $root.on('click.xtpaging', '[data-page]', function(e){
      e.preventDefault();
      var page = parseInt(this.dataset.page);
      var perPage = $root.find('.xt-widget-page-select').val();
      var html = getPaginationHTML({perPage: perPage, rows: rows, currentPage: page});
      $root.find('.xt-widget-pagination').html(html);
      var $table = $root.find('table');
      showWidgetTablePage($table, rows, perPage, page);
    });

    $root.on('change.xtpaging', '.xt-widget-page-select', function(e){
      var perPage = this.value;
      var html = getPaginationHTML({perPage: perPage, rows: rows, currentPage: 1});
      $root.find('.xt-widget-pagination').html(html);
      var $table = $root.find('table');
      showWidgetTablePage($table, rows, perPage, 1);
      chrome.runtime.sendMessage({
        cmd: 'setting.set',
        data: {
          key: 'widgetKeywordsPerPage',
          value: perPage
        }
      });
    });
  };


  var renderIframeHTML = function(params){
    var settings = Starter.getSettings();
    var country = (settings.country || '').toUpperCase();
    var pur = hasVolumes() ? 0 : 1;
    var iframeSettingEnabledParam = true;
    if (typeof params.settingEnabled !== 'undefined') iframeSettingEnabledParam = params.settingEnabled;

    var version = chrome.runtime.getManifest().version;
    var validSubParam = subscriptionPromoCondition() === 'valid_sub' ? '&validSub=1' : '';
    var validAPIKeyParam = _isValidAPIKey ? '&validAPIKey=1' : '';
    var planParam = '&plan=' + _plan?.plan;
    // var validSubParam = params.iframeValidSubParam ? '&validSub=1' : '';
    var iframeSrc = 'https://keywordseverywhere.com/ke/widget.php?source=' + params.iframeSrcParam + validSubParam + planParam + validAPIKeyParam + widgetAuthParams() + '&enabled=' + iframeSettingEnabledParam + '&country=' + country + '&version=' + version + '&pur=' + pur + '&query=' + encodeURIComponent(Common.escapeHtml(params.query));
    if (params.darkMode) iframeSrc += '&darkmode=' + params.darkMode;
    if (params.url) iframeSrc += '&url=' + encodeURIComponent(params.url);
    var html = '<div class="xt-widget-iframe"><iframe src="' + iframeSrc + '" scrolling="no"></iframe></div>';
    return html;
  };


  var getPaginationHTML = function(params){
    var keywordsPerPage = params.perPage;
    var rows = params.rows;
    var currentPage = params.currentPage;
    var options = params.options;
    var len = rows.length;
    var start = 1;
    var end = len;
    if (keywordsPerPage !== 'All') {
      keywordsPerPage = parseInt(keywordsPerPage);
      start = (currentPage - 1) * keywordsPerPage + 1;
      end = start + keywordsPerPage - 1;
    }
    if (end > rows.length) end = rows.length;
    var status = `<span class="xt-widget-pagination-status">${start}-${end} of ${len}</span>`;
    if (start !== 1) {
      status += `<span class="xt-ke-pg xt-ke-pg-back"><a href="" data-page="${currentPage - 1}"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="feather feather-chevron-left"><polyline points="15 18 9 12 15 6"></polyline></svg></a></span>`;
    }
    if (end < len) {
      status += `<span class="xt-ke-pg xt-ke-pg-next"><a href="#" data-page="${currentPage + 1}"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="feather feather-chevron-right"><polyline points="9 18 15 12 9 6"></polyline></svg></a></span>`;
    }
    var html = 'Per page: ';
    var select = '<select class="xt-widget-page-select">';
    if (!options) options = [5, 10, 20, 'All'];
    options.map(function(val){
      var selected = val === keywordsPerPage ? 'selected' : '';
      select += `<option value="${val}" ${selected}>${val}</option>`;
    });
    select += '</select>';
    html += select + status;
    return html;
  };


  var showWidgetTablePage = function($table, rows, keywordsPerPage, currentPage){
    var len = rows.length;
    var start = 0;
    var end = len;
    if (keywordsPerPage !== 'All') {
      keywordsPerPage = parseInt(keywordsPerPage);
      start = (currentPage - 1) * keywordsPerPage;
      end = start + keywordsPerPage;
    }
    $table.find('tbody tr').map(function(i, tr){
      var $tr = $(tr);
      if (i >= start && i < end) {
        $tr.removeClass('xt-hidden');
      }
      else {
        $tr.addClass('xt-hidden');
      }
    });
  };


  var exportTable = function(params){
    var table = params.table;
    var filename = params.filename;
    var method = params.method;
    var $result = $('<table>');
    var $table = $(table);
    var trendIndex = -1;
    var hasStarColumn = true;
    if ($table.hasClass('xt-g-table-no-credits')) hasStarColumn = false;
    $table.find('tr').each(function(i, tr){
      var $tr = $('<tr>').appendTo($result);
      $(tr).find('td,th').each(function(j, td){
        if (j === 0 && hasStarColumn) return; // no star
        var text = td.textContent;
        if (td.tagName === 'TH' && text === 'Trend') {
          trendIndex = j;
        }
        if ($(td).find('button')[0]) {
          var cloned = $(td).clone();
          cloned.find('button').remove();
          text = cloned.text();
        }
        if (text === 'CPC') text = 'CPC ($)';
        if (text.match(/^[$\d,.]+$/)) text = text.replace(/[$,]/g, '');
        if (td.tagName === 'TD' && trendIndex === j) {
          var title = $(td).find('img').attr('title');
          if (title) {
            title.split('\n').map(function(str, index){
              var [mon, val] = str.split(' - ');
              $result.find('tr:first-child td')[trendIndex + index - (hasStarColumn? 1 : 0)].textContent = mon;
              $('<td>').text(val).appendTo($tr);
            });
          }
        }
        else if (td.tagName === 'TH' && text === 'Trend') {
          for (var i = 0; i < 12; i++) {
            $('<td>').text('Trend').appendTo($tr);
          }
        }
        else $('<td>').text(text).appendTo($tr);
      });
    });
    exportTableToCSV({table: $result, filename: filename + '.csv', method: method });
  };


  const getHost = str => {
    try {
      let url = new URL(str);
      return url.host;
    } catch (e) {
      return '';
    }
  };


  const formatNumber = n => {
    var res = n;
    if (n >= 1000000000) res = parseFloat((n/1000000000).toFixed(2)) + 'B';
    else if (n >= 1000000) res = parseFloat((n/1000000).toFixed(2)) + 'M';
    else if (n > 1000) res = parseFloat((n/1000).toFixed(2)) + 'K';
    else if (Number.isInteger(n)) return res;
    else res = n.toFixed(2);
    return res;
  };


  const formatLongNumber = (n) => {
    var num = parseFloat(n.replace(/,/g, ''));
    var res = n;
    if (num >= 1000000000) res = (num/1000000000).toLocaleString() + ' bil';
    else if (num >= 1000000) res = (num/1000000).toLocaleString() + ' mil';
    return res;
  };


  const getDate = (format, date) => {
    if (typeof date === 'undefined') date = new Date();
    if (!format) format = 'YYYY-MM-DD hh:mm:ss';
    var year = date.getFullYear();
    var month = ('0' + (date.getMonth() + 1)).substr(-2);
    var day = ('0' + date.getDate()).substr(-2);
    var hours = ('0' + date.getHours()).substr(-2);
    var min = ('0' + date.getMinutes()).substr(-2);
    var sec = ('0' + date.getSeconds()).substr(-2);
    var monthStr = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[date.getMonth()];

    var res = format;
    res = res.replace('MON', monthStr);
    res = res.replace('YYYY', year);
    res = res.replace(/YY/g, year.toString().substr(-2));
    res = res.replace('MM', month);
    res = res.replace('DD', day);
    res = res.replace('hh', hours);
    res = res.replace('mm', min);
    res = res.replace('ss', sec);
    return res;
  };


  const renderFindLongTailKeywordsBtn = function(params){
    let rootId = params.rootId;
    let rootTagName = params.rootTagName || '<div>';
    let addMethod = params.addMethod;
    let $root = $('#' + rootId);
    let country = (Starter.getSettings().country || '').toUpperCase();
    let countryTitle = country ? `(${country})` : '';
    if (!$root[0]) {
      $root = $(rootTagName, {
        id: rootId,
        class: 'xt-ltkbtn-root xt-ke-card'
      });
      let $addTo = $(params.parentSelector);
      $root[addMethod]($addTo);
      if (params.onAdded) params.onAdded($root);
    }
    let title = 'Find long-tail keywords for';
    if (params.title) title = params.title;
    let rawQuery = String(params.query || '');
    let query = Common.escapeHtml(rawQuery);   // for the label only; the report URL carries the raw text (review M19)
    let queryQuotes = '"' + query + '"';
    if (rawQuery.length > 26) queryQuotes = 'this search query';   // 12.0.0: the chip stays one line at the widget width (was 38)

    let html = [
      '<div class="xt-close">✖</div>',
      '<table><tr>',
      `<td><button class="xt-ke-btn xt-ltk-btn"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>${title} <span style="margin-left: .25rem">${queryQuotes} ${countryTitle}</span></button>`,   // 12.0.0: a search icon so it reads as a button (owner 2026-11-07)
      '</td></tr></table>',
    ].join('\n');
    $root.html(html);
    let btnURL = chrome.runtime.getURL(`html/page.html?page=autocomplete&query=${encodeURIComponent(rawQuery)}&service=${params.service}`);
    if (params.tld) btnURL += '&tld=' + encodeURIComponent(params.tld);
    if (params.lng) btnURL += '&lng=' + encodeURIComponent(params.lng);

    $root.find('button').click(() => {
      chrome.runtime.sendMessage({
        cmd: 'new_tab',
        data: btnURL
      });
    });
    $root.find('.xt-close').click(function(){
      $root.remove();
    });
  };


  const renderGenericWidget = function(params){
    let rootId = params.rootId;
    let rootTagName = params.rootTagName || '<div>';
    let addMethod = params.addMethod;
    let $root = $('#' + rootId);
    let country = (Starter.getSettings().country || '').toUpperCase();
    let countryTitle = country ? `(${country})` : '';
    let rootClassName = '';
    if (params.rootClassName) rootClassName = params.rootClassName;
    let isNewRoot = !$root[0];
    let populateBeforeAttach = params.populateBeforeAttach;
    let addRoot = function(){
      let $addTo = $(params.parentSelector);
      $root[addMethod]($addTo);
    };
    if (isNewRoot) {
      $root = $(rootTagName, {
        id: rootId,
        class: `xt-ke-card xt-widget-generic ${rootClassName}`
      });
      if (!populateBeforeAttach) {
        addRoot();
        if (params.onAdded) params.onAdded($root);
      }
    }
    else if (populateBeforeAttach) {
      $root.detach();
    }
    let title = '';
    if (params.title) title = params.title;
    let query = Common.escapeHtml(params.query);
    let html = [
      '<div class="xt-close">✖</div>'
    ].join('\n');
    if (params.html) html += params.html;
    $root.html(html);
    if (populateBeforeAttach) {
      addRoot();
      if (isNewRoot && params.onAdded) params.onAdded($root);
    }
    if (params.onReady) params.onReady($root);
    // only buttons that carry an address: a card's other buttons have their own handlers (a second, address-less
    // tab used to be asked for on every such click; 2026-11-10 review, M39)
    $root.find('button[data-url]').click(function(){
      chrome.runtime.sendMessage({
        cmd: 'new_tab',
        data: this.dataset.url
      });
    });
    $root.find('.xt-close').click(function(){
      $root.remove();
    });
    return $root;
  };


  const getIcon = function(icon) {
    switch (icon) {
      case 'copy':
        return `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="feather feather-copy"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>`;
      case 'export':
        return `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="feather feather-download"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>`;
      case 'screenshot':
        return `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" stroke="currentColor" stroke-width="1.5"><rect x="2" y="2" width="20" height="20" fill="none" stroke="none"/><path d="M18 7H15.83L14 5H10L8.17 7H6C4.9 7 4 7.9 4 9V17C4 18.1 4.9 19 6 19H18C19.1 19 20 18.1 20 17V9C20 7.9 19.1 7 18 7Z" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="13" r="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="18" cy="6" r="1" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
      case 'star':
        return `<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>`;
    }
  };


  var buildKeToolsUrl = function(toolPath, extraParams){
    var settings = Starter.getSettings();
    var url = 'https://keywordseverywhere.com/tools/' + toolPath + '/?t=' + Date.now();   // 12.0.0: no key; the tools take the customer from the site session
    if (extraParams) {
      for (var key in extraParams) {
        if (extraParams[key] === undefined || extraParams[key] === null) continue;
        url += '&' + key + '=' + encodeURIComponent(extraParams[key]);
      }
    }
    return url;
  };


  var getKeOrganicRankingUrl = function(pageUrl){
    var settings = Starter.getSettings();
    return buildKeToolsUrl('organic-ranking-checker', {
      country: settings.country || '',
      url: pageUrl
    });
  };


  var getKeOrganicRankingDomainUrl = function(domain){
    var settings = Starter.getSettings();
    return buildKeToolsUrl('organic-ranking-checker', {
      country: settings.country || '',
      domain: domain
    });
  };


  var getKeTopPagesFinderUrl = function(domain){
    return buildKeToolsUrl('top-pages-finder', {
      domain: domain
    });
  };


  var getKeWebsiteTrafficCheckerUrl = function(){
    var settings = Starter.getSettings();
    return 'https://keywordseverywhere.com/tools/website-traffic-checker/';
  };


  var getKeSearchVolumeCheckerUrl = function(){
    var settings = Starter.getSettings();
    return buildKeToolsUrl('search-volume-checker', {
      country: settings.country || '',
      dataSource: settings.dataSource || 'cli'
    });
  };


  var getKeKeywordGapAnalysisUrl = function(){
    var settings = Starter.getSettings();
    return buildKeToolsUrl('keyword-gap-analysis', {
      country: settings.country || ''
    });
  };


  var getSerpMetricsToolUrls = function(pageUrl){
    var domain = getHost(pageUrl);
    return {
      keywordsURL: getKeOrganicRankingUrl(pageUrl),
      keywordsDomainURL: getKeOrganicRankingDomainUrl(domain),
      toppagesURL: getKeTopPagesFinderUrl(domain)
    };
  };


  /** 'dark' | 'light': the theme of the host page, from the luminance of its body (or html) background; a report tab
   *  opened from here gets ?theme=... so it matches the page it came from (12.0.0, owner 2026-10-31) */
  var hostTheme = function(){
    try {
      var pick = function(el){ var c = el && window.getComputedStyle(el).backgroundColor; var m = c && /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/.exec(c); return (m && (m[4] === undefined || parseFloat(m[4]) > 0)) ? m : null; };
      var m = pick(document.body) || pick(document.documentElement);
      if (!m) return 'light';
      var lum = (0.2126 * m[1] + 0.7152 * m[2] + 0.0722 * m[3]) / 255;
      return lum < 0.5 ? 'dark' : 'light';
    } catch (e) { return 'light'; }
  };

  return {
    hostTheme: hostTheme,
    processKeywords: processKeywords,
    cleanKeyword: cleanKeyword,
    highlight: highlight,
    appendStar: appendStar,
    appendKeg: appendKeg,
    appendLTKBtn: appendLTKBtn,
    appendListBtn: appendListBtn,
    formatNumber: formatNumber,
    getResultStr: getResultStr,
    getResultBlockHTML: getResultBlockHTML,
    getResultStrType2: getResultStrType2,
    getResultLineHTML: getResultLineHTML,
    getTrendPercent: getTrendPercent,
    parseTrendStr: parseTrendStr,
    getTrendImgHTML: getTrendImgHTML,
    processEmptyData: processEmptyData,
    setCredits: setCredits,
    setDevice: setDevice,
    widgetAuthParams: widgetAuthParams,
    getCredits: getCredits,
    setConfig: setConfig,
    getConfig: getConfig,
    setPlan: setPlan,
    getPlan: getPlan,
    setFeatures: setFeatures,
    hasVolumes: hasVolumes,
    getIsValidAPIKey: getIsValidAPIKey,
    subscriptionPromoCondition: subscriptionPromoCondition,
    setCountry: setCountry,
    getCountry: getCountry,
    clearKeywordsStorage: clearKeywordsStorage,
    addKeywords: addKeywords,
    addCopyExportButtons: addCopyExportButtons,
    exportKeywords: exportKeywords,
    exportTableToCSV: exportTableToCSV,
    saveToFile: saveToFile,
    clipboardWrite: clipboardWrite,
    uploadKeywords: uploadKeywords,
    uploadKeywordsList: uploadKeywordsList,
    getMetricsNumber: getMetricsNumber,
    getHost: getHost,
    escapeHtml: escapeHtml,
    fillTemplate: fillTemplate,
    popoverKey: popoverKey,
    onScreenQueue: onScreenQueue,
    scrollToAnswerOnce: scrollToAnswerOnce,
    getContrastYIQ: getContrastYIQ,
    jsonObjectAt: jsonObjectAt,
    notify: notify,
    decodeHTMLEntities: decodeHTMLEntities,
    shortenStr: shortenStr,
    inject: inject,
    renderWidgetTable: renderWidgetTable,
    getPaginationHTML: getPaginationHTML,
    showWidgetTablePage: showWidgetTablePage,
    renderFindLongTailKeywordsBtn: renderFindLongTailKeywordsBtn,
    renderGenericWidget: renderGenericWidget,
    renderIframeHTML: renderIframeHTML,
    getDate: getDate,
    getIcon: getIcon,
    buildKeToolsUrl: buildKeToolsUrl,
    getKeOrganicRankingUrl: getKeOrganicRankingUrl,
    getKeOrganicRankingDomainUrl: getKeOrganicRankingDomainUrl,
    getKeTopPagesFinderUrl: getKeTopPagesFinderUrl,
    getKeWebsiteTrafficCheckerUrl: getKeWebsiteTrafficCheckerUrl,
    getKeSearchVolumeCheckerUrl: getKeSearchVolumeCheckerUrl,
    getKeKeywordGapAnalysisUrl: getKeKeywordGapAnalysisUrl,
    getSerpMetricsToolUrls: getSerpMetricsToolUrls
  };

})();
