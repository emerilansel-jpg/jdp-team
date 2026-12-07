var SERP = (function () {

  var $previewRoot = null;
  var $simulateRoot = null;

  var higlightColors = [];

  var currentTabId;
  var simulateParams;

  var vendor = (navigator.userAgent.match(/(Chrome|Firefox|Edg)/) || [])[1];


  var init = function (params) {
    initWindowMessaging();
    // for simulate functionality
    chrome.runtime.sendMessage({ cmd: 'tab.getCurrent' }, tab => {
      void chrome.runtime.lastError;
      if (!tab || !tab.id) return;   // no tab (the sidebar frame of a page without one): the simulator runs without header rules
      currentTabId = tab.id;
      if (chrome.declarativeNetRequest) initDeclarativeNetRequests(tab.id);   // Manifest V3
      else if (chrome.webRequest) initWebRequests(tab.id);   // the Firefox build (Manifest V2)
    });
  };


  var preview = function (params, settings) {
    var query = params.query;
    var url = 'https://www.google.com/search?q=' + encodeURIComponent(query);
    if ($previewRoot) $previewRoot.remove();
    $previewRoot = inject('<iframe>', Prefix.get('serp-root'));
    chrome.runtime.sendMessage({
      cmd: 'fetchHTML',
      data: { url: url }
    }, function (res) {
      if (res && !res.error && !res.truncated) {   // a page cut at the worker's size cap cannot be previewed
        const html = preprocessSERPHTML(res.data);
        try {
          if (vendor === 'Firefox') {
            $previewRoot[0].contentWindow.document.body.innerHTML = html;
            $previewRoot[0].contentWindow.document.body.classList.add('srp');
          }
          else {
            $previewRoot[0].contentWindow.document.write(html);
          }
        } catch (e) {
          console.log(e);
        }
        setTimeout(function () {
          var doc = $previewRoot[0].contentDocument;
          appendCloseButton(doc.querySelector('body'));
          addCustomStyles(doc);
          preprocessSERP(doc);
          addPreviewItem(params, settings);
        }, 100);
      }
      else {
        $previewRoot[0].contentWindow.document.write('ERROR');
        setTimeout(function () {
          $previewRoot.remove();
          $previewRoot = null;
        }, 2000);
      }
    });
  };


  var update = function (params) {
    if (!$previewRoot) return;
    var doc = $previewRoot[0].contentDocument;
    var item = doc.querySelector(Prefix.id('serp-item'));
    if (item) {
      item.innerHTML = params.html;
    }
  };


  /**
   * Simulation
   */

  var initWindowMessaging = function () {
    window.addEventListener("message", function (event) {
      var payload = event.data;
      var frame = event.source;
      if (!payload || typeof payload !== 'object') return;
      var cmd = payload.cmd;
      var data = payload.data;
      var prefix = Prefix.get('');
      if (typeof cmd !== 'string' || cmd.indexOf(prefix) !== 0) {
        return;
      }
      cmd = cmd.replace(prefix, '');
      // console.log(cmd, data);
      if (cmd === 'simulator-iframe.ready') {
        frame.postMessage({
          cmd: Prefix.get('serp.highlight'),
          data: simulateParams
        }, '*');
      }
      else if (cmd === 'scrollTo') {
        var frames = window.frames;
        for (var i = 0, len = frames.length; i < len; i++) {
          var frame = frames[i];
          frame.postMessage({
            cmd: Prefix.get('scrollTo'),
            data: data
          }, '*');
        }
      }
    }, false);
  };


  var simulate = function (params) {
    simulateParams = params;
    var query = params.query;
    if ($simulateRoot) $simulateRoot.remove();
    $simulateRoot = inject('<div>', Prefix.get('simulate-root'));
    $simulateRoot.css('height', params.iframeHeight + 'px');
    var res1 = simulateIframe({ root: $simulateRoot, query: query, location: params.location1, pos: 'left' });
    if (params.mode !== 'single') {
      var res2 = simulateIframe({ root: $simulateRoot, query: query, location: params.location2, pos: 'right' });
    }
  };


  var simulateIframe = function (params) {
    var $root = params.root;
    var query = params.query;
    var location = params.location;
    var pos = params.pos;
    var $iframe = $('<iframe>', { class: Prefix.get('simulate-iframe') });
    $iframe.css(pos, 0);
    $root.append($iframe);
    var url = domains[location.country];
    url += '/search?hl=' + location.lang + '&gl=' + location.country + '&q=' + encodeURIComponent(query);
    $iframe.attr('src', url);
    return {
      iframe: $iframe[0],
    };
  };


  var resizeSimulator = function (height) {
    if ($simulateRoot) $simulateRoot.css('height', height);
  };


  // One session rule per simulator tab, its id = the tab id, so that two simulator windows do not replace each
  // other's rule; the worker removes it when the tab closes (App.js initTabRemoved).
  var initDeclarativeNetRequests = function (tabId) {
    chrome.declarativeNetRequest.updateSessionRules({
      removeRuleIds: [tabId],
      addRules: [{
        id: tabId,
        condition: {
          tabIds: [tabId],
          resourceTypes: ['sub_frame'],
        },
        action: {
          type: 'modifyHeaders',
          requestHeaders: [
            { header: 'Cookie', operation: 'remove' }
          ],
          responseHeaders: [
            { header: 'X-Frame-Options', operation: 'remove' },
            { header: 'Frame-Options', operation: 'remove' },
            { header: 'Set-Cookie', operation: 'remove' },
          ],
        },
      }],
    }, function () { void chrome.runtime.lastError; });
  };


  var initWebRequests = function (tabId) {
    var filters = {
      urls: ['http://*/*', 'https://*/*'],
      types: ['sub_frame']   // the framed results pages only, not every request of the simulator tab
    };
    if (tabId) filters.tabId = tabId;

    var extraInfoSpec = ['blocking', 'responseHeaders', 'extraHeaders'];
    if (vendor === 'Firefox') {
      extraInfoSpec = ['blocking', 'responseHeaders'];
    }


    chrome.webRequest.onBeforeSendHeaders.addListener(webRequestOnBeforeSendHeaders, filters, ['blocking', 'requestHeaders']);

    chrome.webRequest.onHeadersReceived.addListener(webRequestOnHeadersReceived, filters, extraInfoSpec);


    chrome.webRequest.onResponseStarted.addListener(webRequestOnResponseStarted, filters, ['responseHeaders']);

    chrome.webRequest.onBeforeRedirect.addListener(webRequestOnResponseStarted, filters, ['responseHeaders']);
  };



  var webRequestOnBeforeSendHeaders = function (details) {
    var url = new URL(details.url);
    var headers = details.requestHeaders.filter(header => header.name.toLowerCase() !== 'cookie');

    if (CookieJar.hasDomain(url.hostname)) {
      headers.push({ name: 'cookie', value: CookieJar.toHeader(url.hostname) });
    }
    return { requestHeaders: headers };
  };

  // var webRequestOnBeforeSendHeaders = function(details){
  //   filterCookieList = 'SID SIDCC SSID HSID APISID SAPISID'.split(' ');
  //   console.log(details.url, details.requestHeaders);
  //   details.requestHeaders.map(header => {
  //     if (header.name.toLowerCase() === 'cookie') {
  //       var cookies = header.value;
  //       console.log(cookies);
  //       var res = [];
  //       cookies.split(/;\s*/).map(function(cookie){
  //         var index = cookie.indexOf('=');
  //         if (index === -1) return;
  //         var name = cookie.substr(0, index);
  //         if (filterCookieList.indexOf(name) !== -1) return;
  //         console.log(name, filterCookieList);
  //         res.push(cookie);
  //       });
  //       header.value = res.join('; ');
  //       console.log(header);
  //     }
  //     return header;
  //   });
  //   console.log('----', details.requestHeaders);
  //   return {requestHeaders: details.requestHeaders};
  // };


  var webRequestOnResponseStarted = function (details) {
    var url = new URL(details.url);
    for (var header in details.responseHeaders) {
      if (details.responseHeaders[header].name === 'set-cookie') {
        CookieJar.add(url.hostname, details.responseHeaders[header].value);
      }
    }
  };


  var webRequestOnHeadersReceived = function (details) {
    var names = [];
    var headers = details.responseHeaders.filter(header => {
      names.push(header.name.toLowerCase());
      var name = header.name.toLowerCase();
      if (name === 'x-frame-options') return false;
      return true;
    });
    return { responseHeaders: headers };
  };


  var generateHighlightColors = function () {
    var count = 24;
    var colors = [];
    for (var i = 0; i < count; i++) {
      var hue = i * 30 % 360 + Math.floor(i * 30 / 360) * 15;
      var color = 'hsl(' + hue + ', 100%, 85%)';
      colors.push(color);
    }
    return { count: count, colors: colors };
  };


  var highlightResults = function (iframe, params) {
    var list = params.highlightList;
    var selector = params.itemSelector;
    var itemURLSelector = params.itemURLSelector;
    var doc = iframe.contentDocument;
    var $items = $(doc).find(selector);
    var { colors, count } = generateHighlightColors();
    $items.map(function (j, item) {
      var url = $(item).find(itemURLSelector).text();
      for (var i = 0, len = list.length; i < len; i++) {
        var pattern = list[i];
        if (url && url.indexOf(pattern) !== -1) {
          item.style.background = colors[i % count];
        }
      }
    });
  };


  var inject = function (node, id) {
    return $(node, { id: id })
      .appendTo('body')
      .hide()
      .fadeIn();
  };


  var addCustomStyles = function (doc) {
    $('<style>').text(`
      .TbwUpd cite {
        display: inline-block;
        max-width: 345px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .rfiSsc.XtQzZd{
        display: none;
      }
      .Tg0csd #bqHHPb{
        display: none;
      }
      .ym1pid.qS9jbf.KLEmSd{display: none;}
      `).appendTo(doc.head);
  };


  var appendCloseButton = function (node) {
    var $close = $('<div class="top-close-button">', {})
      .css({
        position: 'absolute',
        width: '50px',
        height: '50px',
        boxSizing: 'border-box',
        top: '0px',
        right: '0px',
        background: '#fff',
        opacity: 0.8,
        cursor: 'pointer',
        zIndex: 2147483647,
        fontSize: '16px',
        lineHeight: '38px',
        textAlign: 'center',
        border: '1px solid #EBEEF0',
        borderRadius: '0 0 0 4px',
        borderWidth: '0 0 1px 1px',
        padding: '7px 0px',
        outline: 'none',
        verticalAlign: 'middle',
        boxShadow: '-1px 1px 7px rgba(0, 0, 0, 0.2)'
      })
      .html('❌')
      .appendTo(node);
    $close.click(function () {
      close();
    });
  };


  var preprocessSERPHTML = function (html) {
    html = html.replace(/<script[\s\S]+?<\/script>/g, '');
    html = html.replace(/(img[^<>]+?src=")(\/[^\/])/g, '$1https://www.google.com$2');
    html = html.replace(/((?:background|content):\s*url\()\/\//g, '$1https://');
    html = html.replace(/((?:background|content):\s*url\()(\/[^\/])/g, '$1https://www.google.com$2');
    return html;
  };


  var preprocessSERP = function (doc) {
    var $doc = $(doc);
    $doc.find('img').map(function (i, img) {
      var src = img.getAttribute('src');
      if (src && src.indexOf('/') === 0) {
        img.src = 'https://www.google.com' + src;
      }
    });
  };


  var addPreviewItem = function (params, settings) {
    var doc = $previewRoot[0].contentDocument;
    var serpSettings = settings.vars.serp;
    var node = doc.querySelector(serpSettings.selector);
    var method = serpSettings.insertMethod;
    if (!node) {
      node = doc.querySelector('#rso');
      method = 'prependTo';
    }
    if (node) {
      var $item = $(params.html);
      $item[0].id = Prefix.get('serp-item');
      $item.find('.eqA2re').css('margin-right', '12px');   // the gap between the favicon and the site name/URL (Google's current CSS no longer adds it to the template's classes; owner 2026-11-06)
      $item.css({ position: 'relative' });
      $item[method](node);
    }
  };


  var close = function () {
    if ($previewRoot) $previewRoot.remove();
    if ($simulateRoot) $simulateRoot.remove();
  };




  const domains = {
    ad: 'https://www.google.ad',
    ae: 'https://www.google.ae',
    af: 'https://www.google.com.af',
    ag: 'https://www.google.com.ag',
    ai: 'https://www.google.com.ai',
    al: 'https://www.google.al',
    am: 'https://www.google.am',
    ao: 'https://www.google.co.ao',
    ar: 'https://www.google.com.ar',
    as: 'https://www.google.as',
    at: 'https://www.google.at',
    au: 'https://www.google.com.au',
    az: 'https://www.google.az',
    ba: 'https://www.google.ba',
    bd: 'https://www.google.com.bd',
    be: 'https://www.google.be',
    bf: 'https://www.google.bf',
    bg: 'https://www.google.bg',
    bh: 'https://www.google.com.bh',
    bi: 'https://www.google.bi',
    bj: 'https://www.google.bj',
    bn: 'https://www.google.com.bn',
    bo: 'https://www.google.com.bo',
    br: 'https://www.google.com.br',
    bs: 'https://www.google.bs',
    bw: 'https://www.google.co.bw',
    by: 'https://www.google.by',
    bz: 'https://www.google.com.bz',
    ca: 'https://www.google.ca',
    kh: 'https://www.google.com.kh',
    cc: 'https://www.google.cc',
    cd: 'https://www.google.cd',
    cf: 'https://www.google.cf',
    cg: 'https://www.google.cg',
    ch: 'https://www.google.ch',
    ci: 'https://www.google.ci',
    ck: 'https://www.google.co.ck',
    cl: 'https://www.google.cl',
    cm: 'https://www.google.cm',
    cn: 'https://www.g.cn',
    co: 'https://www.google.com.co',
    cr: 'https://www.google.co.cr',
    cu: 'https://www.google.com.cu',
    cv: 'https://www.google.cv',
    cy: 'https://www.google.com.cy',
    cz: 'https://www.google.cz',
    de: 'https://www.google.de',
    dj: 'https://www.google.dj',
    dk: 'https://www.google.dk',
    dm: 'https://www.google.dm',
    do: 'https://www.google.com.do',
    dz: 'https://www.google.dz',
    ec: 'https://www.google.com.ec',
    ee: 'https://www.google.ee',
    eg: 'https://www.google.com.eg',
    es: 'https://www.google.es',
    et: 'https://www.google.com.et',
    fi: 'https://www.google.fi',
    fj: 'https://www.google.com.fj',
    fm: 'https://www.google.fm',
    fr: 'https://www.google.fr',
    ga: 'https://www.google.ga',
    gb: 'https://www.google.co.uk',
    ge: 'https://www.google.ge',
    gf: 'https://www.google.gf',
    gh: 'https://www.google.com.gh',
    gi: 'https://www.google.com.gi',
    gl: 'https://www.google.gl',
    gm: 'https://www.google.gm',
    gp: 'https://www.google.gp',
    gr: 'https://www.google.gr',
    gt: 'https://www.google.com.gt',
    gy: 'https://www.google.gy',
    hk: 'https://www.google.com.hk',
    hn: 'https://www.google.hn',
    hr: 'https://www.google.hr',
    ht: 'https://www.google.ht',
    hu: 'https://www.google.hu',
    id: 'https://www.google.co.id',
    iq: 'https://www.google.iq',
    ie: 'https://www.google.ie',
    il: 'https://www.google.co.il',
    in: 'https://www.google.co.in',
    is: 'https://www.google.is',
    it: 'https://www.google.it',
    jm: 'https://www.google.com.jm',
    jo: 'https://www.google.jo',
    jp: 'https://www.google.co.jp',
    ke: 'https://www.google.co.ke',
    ki: 'https://www.google.ki',
    kg: 'https://www.google.kg',
    kr: 'https://www.google.co.kr',
    kw: 'https://www.google.com.kw',
    kz: 'https://www.google.kz',
    la: 'https://www.google.la',
    lb: 'https://www.google.com.lb',
    li: 'https://www.google.li',
    lk: 'https://www.google.lk',
    ls: 'https://www.google.co.ls',
    lt: 'https://www.google.lt',
    lu: 'https://www.google.lu',
    lv: 'https://www.google.lv',
    ly: 'https://www.google.com.ly',
    ma: 'https://www.google.co.ma',
    md: 'https://www.google.md',
    me: 'https://www.google.me',
    mg: 'https://www.google.mg',
    mk: 'https://www.google.mk',
    ml: 'https://www.google.ml',
    mn: 'https://www.google.mn',
    ms: 'https://www.google.ms',
    mt: 'https://www.google.com.mt',
    mu: 'https://www.google.mu',
    mv: 'https://www.google.mv',
    mw: 'https://www.google.mw',
    mx: 'https://www.google.com.mx',
    my: 'https://www.google.com.my',
    mz: 'https://www.google.co.mz',
    na: 'https://www.google.com.na',
    ne: 'https://www.google.ne',
    nf: 'https://www.google.com.nf',
    ng: 'https://www.google.com.ng',
    ni: 'https://www.google.com.ni',
    nl: 'https://www.google.nl',
    no: 'https://www.google.no',
    np: 'https://www.google.com.np',
    nr: 'https://www.google.nr',
    nu: 'https://www.google.nu',
    nz: 'https://www.google.co.nz',
    om: 'https://www.google.com.om',
    pa: 'https://www.google.com.pa',
    pe: 'https://www.google.com.pe',
    ph: 'https://www.google.com.ph',
    pk: 'https://www.google.com.pk',
    pl: 'https://www.google.pl',
    pg: 'https://www.google.com.pg',
    pn: 'https://www.google.pn',
    pr: 'https://www.google.com.pr',
    ps: 'https://www.google.ps',
    pt: 'https://www.google.pt',
    py: 'https://www.google.com.py',
    qa: 'https://www.google.com.qa',
    ro: 'https://www.google.ro',
    rs: 'https://www.google.rs',
    ru: 'https://www.google.ru',
    rw: 'https://www.google.rw',
    sa: 'https://www.google.com.sa',
    sb: 'https://www.google.com.sb',
    sc: 'https://www.google.sc',
    se: 'https://www.google.se',
    sg: 'https://www.google.com.sg',
    sh: 'https://www.google.sh',
    si: 'https://www.google.si',
    sk: 'https://www.google.sk',
    sl: 'https://www.google.com.sl',
    sn: 'https://www.google.sn',
    sm: 'https://www.google.sm',
    so: 'https://www.google.so',
    st: 'https://www.google.st',
    sv: 'https://www.google.com.sv',
    td: 'https://www.google.td',
    tg: 'https://www.google.tg',
    th: 'https://www.google.co.th',
    tj: 'https://www.google.com.tj',
    tk: 'https://www.google.tk',
    tl: 'https://www.google.tl',
    tm: 'https://www.google.tm',
    to: 'https://www.google.to',
    tn: 'https://www.google.tn',
    tr: 'https://www.google.com.tr',
    tt: 'https://www.google.tt',
    tw: 'https://www.google.com.tw',
    tz: 'https://www.google.co.tz',
    ua: 'https://www.google.com.ua',
    ug: 'https://www.google.co.ug',
    us: 'https://www.google.com',
    uy: 'https://www.google.com.uy',
    uz: 'https://www.google.co.uz',
    vc: 'https://www.google.com.vc',
    ve: 'https://www.google.co.ve',
    vg: 'https://www.google.vg',
    vi: 'https://www.google.co.vi',
    vn: 'https://www.google.com.vn',
    vu: 'https://www.google.vu',
    ws: 'https://www.google.ws',
    za: 'https://www.google.co.za',
    zm: 'https://www.google.co.zm',
    zw: 'https://www.google.co.zw',
    mm: 'https://www.google.com.mm'
  };


  var languageByCountryCode = {
    'af': 'fa',
    'al': 'sq',
    'dz': 'ar',
    'as': 'en',
    'ad': 'ca',
    'ao': 'en',
    'ai': 'en',
    'aq': 'en',
    'ag': 'en',
    'ar': 'es',
    'am': 'en',
    'aw': 'nl',
    'au': 'en',
    'at': 'de',
    'az': 'az',
    'bs': 'en',
    'bh': 'ar',
    'bd': 'bn',
    'bb': 'en',
    'by': 'be',
    'be': 'nl',
    'bz': 'en',
    'bj': 'fr',
    'bm': 'en',
    'bt': 'en',
    'bo': 'es',
    'ba': 'bs',
    'bw': 'en',
    'bv': 'en',
    'br': 'pt-BR',
    'io': 'en',
    'bn': 'ms',
    'bg': 'bg',
    'bf': 'fr',
    'bi': 'fr',
    'kh': 'km',
    'cm': 'en',
    'ca': 'en',
    'cv': 'en',
    'ky': 'en',
    'cf': 'fr',
    'td': 'fr',
    'cl': 'es',
    'cn': 'zh-CN',
    'cx': 'en',
    'cc': 'ms',
    'co': 'es',
    'km': 'ar',
    'cg': 'fr',
    'cd': 'fr',
    'ck': 'en',
    'cr': 'es',
    'ci': 'fr',
    'hr': 'hr',
    'cu': 'es',
    'cw': 'nl',
    'cy': 'el',
    'cz': 'cs',
    'dk': 'da',
    'dj': 'fr',
    'dm': 'en',
    'do': 'es',
    'ec': 'es',
    'eg': 'ar',
    'sv': 'es',
    'gq': 'es',
    'er': 'ar',
    'ee': 'et',
    'et': 'en',
    'fk': 'en',
    'fo': 'fo',
    'fj': 'en',
    'fi': 'fi',
    'fr': 'fr',
    'gf': 'fr',
    'pf': 'fr',
    'tf': 'fr',
    'ga': 'fr',
    'gm': 'en',
    'ge': 'ka',
    'de': 'de',
    'gh': 'en',
    'gi': 'en',
    'gr': 'el',
    'gl': 'da',
    'gd': 'en',
    'gp': 'fr',
    'gu': 'en',
    'gt': 'es',
    'gg': 'en',
    'gn': 'fr',
    'gw': 'en',
    'gy': 'en',
    'ht': 'fr',
    'hm': 'en',
    'va': 'la',
    'hn': 'es',
    'hk': 'en',
    'hu': 'hu',
    'is': 'is',
    'in': 'en',
    'id': 'id',
    'ir': 'fa',
    'iq': 'ar',
    'ie': 'en',
    'il': 'he',
    'it': 'it',
    'jm': 'en',
    'jp': 'ja',
    'je': 'en',
    'jo': 'ar',
    'kz': 'ru',
    'ke': 'en',
    'ki': 'en',
    'kp': 'ko',
    'kr': 'ko',
    'kw': 'ar',
    'kg': 'ky',
    'la': 'lo',
    'lv': 'lv',
    'lb': 'ar',
    'ls': 'en',
    'lr': 'en',
    'ly': 'ar',
    'li': 'de',
    'lt': 'lt',
    'lu': 'de',
    'mo': 'en',
    'mk': 'mk',
    'mg': 'fr',
    'mw': 'en',
    'my': 'ms',
    'mv': 'en',
    'ml': 'fr',
    'mt': 'mt',
    'mh': 'en',
    'mq': 'fr',
    'mr': 'ar',
    'mu': 'en',
    'yt': 'fr',
    'mx': 'es',
    'fm': 'en',
    'md': 'ro',
    'mc': 'fr',
    'mn': 'ru',
    'me': 'sr',
    'ms': 'en',
    'ma': 'ar',
    'mz': 'en',
    'mm': 'en',
    'na': 'en',
    'nr': 'en',
    'np': 'ne',
    'nl': 'nl',
    'an': 'nl',
    'nc': 'fr',
    'nz': 'en',
    'ni': 'es',
    'ne': 'fr',
    'ng': 'en',
    'nu': 'en',
    'nf': 'en',
    'mp': 'tl',
    'no': 'no',
    'om': 'ar',
    'pk': 'ur',
    'pw': 'en',
    'ps': 'ar',
    'pa': 'es',
    'pg': 'en',
    'py': 'es',
    'pe': 'es',
    'ph': 'tl',
    'pn': 'en',
    'pl': 'pl',
    'pt': 'pt-PT',
    'pr': 'en',
    'qa': 'ar',
    're': 'fr',
    'ro': 'ro',
    'ru': 'ru',
    'rw': 'en',
    'sh': 'en',
    'kn': 'en',
    'lc': 'en',
    'pm': 'fr',
    'vc': 'en',
    'ws': 'sm',
    'sm': 'it',
    'st': 'en',
    'sa': 'ar',
    'sn': 'fr',
    'rs': 'sr',
    'sc': 'en',
    'sl': 'en',
    'sg': 'en',
    'sk': 'sk',
    'si': 'sl',
    'sb': 'en',
    'so': 'ar',
    'za': 'zu',
    'gs': 'en',
    'es': 'es',
    'lk': 'si',
    'sd': 'ar',
    'sr': 'nl',
    'sj': 'no',
    'sz': 'en',
    'se': 'sv',
    'ch': 'de',
    'sy': 'ar',
    'tw': 'zh-TW',
    'tj': 'ru',
    'tz': 'sw',
    'th': 'th',
    'tl': 'id',
    'tg': 'fr',
    'tk': 'en',
    'to': 'en',
    'tt': 'en',
    'tn': 'ar',
    'tr': 'tr',
    'tm': 'ru',
    'tc': 'en',
    'tv': 'en',
    'ug': 'en',
    'ua': 'uk',
    'ae': 'ar',
    'uk': 'en',
    'us': 'en',
    'um': 'en',
    'uy': 'es',
    'uz': 'uz',
    'vu': 'en',
    've': 'es',
    'vn': 'vi',
    'vg': 'en',
    'vi': 'en',
    'wf': 'fr',
    'eh': 'ar',
    'ye': 'ar',
    'zm': 'en',
    'zw': 'en'
  };



  var getCountryCodes = function () {
    return Object.keys(domains);
  };


  var getLanguageByCountryCode = function (code) {
    return languageByCountryCode[code];
  };


  return {
    init: init,
    preview: preview,
    update: update,
    simulate: simulate,
    resizeSimulator: resizeSimulator,
    close: close,
    getCountryCodes: getCountryCodes,
    getLanguageByCountryCode: getLanguageByCountryCode
  };

})();
