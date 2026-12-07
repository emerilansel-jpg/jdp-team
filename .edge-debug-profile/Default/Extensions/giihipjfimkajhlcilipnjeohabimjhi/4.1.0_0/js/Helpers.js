var Helpers = (function () {

  var vendor = (navigator.userAgent.match(/(Chrome|Firefox|Edg)/)  || [])[1];


  var cleanHTML = function (html, filter) {
    html = html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
    html = html.replace(/<style[\s\S]*?\/style>/ig, '');
    html = html.replace(/onload=".*?"/ig, '');
    if (filter && filter.image) {/*...*/ }
    else html = html.replace(/<img[^>]*>/ig, '');
    if (filter && filter.form) { }
    else html = html.replace(/<form [\s\S]+?<\/form>/ig, '');
    return html;
  };


  // for text AND attribute values (the text-node serialisation of old left " and ' alone)
  var escapeHTML = function (str) {
    return String(str === undefined || str === null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };

  /**
   * Handling URL
   */

  var getLocation = function (href) {
    return new URL(href);
  };


  var getURLParam = function (sParam, locationObj) {
    if (!locationObj) locationObj = document.location;
    var sPageURL = locationObj.search.substring(1);
    var sURLVariables = sPageURL.split('&');
    for (var i = 0; i < sURLVariables.length; i++) {
      var sParameterName = sURLVariables[i].split('=');
      if (sParameterName[0] == sParam) {
        return sParameterName[1];
      }
    }
  };


  var removeURLParam = function (key, sourceURL) {
    var rtn = sourceURL.split("?")[0];
    var param;
    var params_arr = [];
    var queryString = (sourceURL.indexOf("?") !== -1) ? sourceURL.split("?")[1] : "";
    if (queryString !== "") {
      params_arr = queryString.split("&");
      for (var i = params_arr.length - 1; i >= 0; i -= 1) {
        param = params_arr[i].split("=")[0];
        if (param === key) {
          params_arr.splice(i, 1);
        }
      }
      rtn = rtn + "?" + params_arr.join("&");
    }
    return rtn;
  };


  var getOrigin = function (url) {
    var aLink = document.createElement("a");
    aLink.href = url;
    return aLink.origin;
  };


  var getHost = function (url) {
    var aLink = document.createElement("a");
    aLink.href = url;
    return aLink.host;
  };


  var getDomainName = function (domain) {
    var parts = domain.split('.').reverse();
    var cnt = parts.length;
    if (cnt >= 3) {
      if (parts[1].match(/^(com|edu|gov|net|mil|org|nom|co|name|info|biz)$/i)) {
        return parts[2] + '.' + parts[1] + '.' + parts[0];
      }
    }
    return parts[1] + '.' + parts[0];
  };

  var getDomainNameWithoutExt = function (url) {
    const parsedUrl = new URL(url);
    let domain = parsedUrl.hostname.replace(/^www\./i, '');
    domain = domain.replace(/\.[^.]+$/, '');
    return domain.charAt(0).toUpperCase() + domain.slice(1);
  };

  var getDate = function (format, date) {
    if (typeof date === 'undefined') date = new Date();
    if (!format) format = 'YYYY-MM-DD hh:mm:ss';
    var year = date.getFullYear();
    var month = ('0' + (date.getMonth() + 1)).substr(-2);
    var day = ('0' + date.getDate()).substr(-2);
    var hours = ('0' + date.getHours()).substr(-2);
    var min = ('0' + date.getMinutes()).substr(-2);
    var sec = ('0' + date.getSeconds()).substr(-2);

    var res = format;
    res = res.replace('YYYY', year);
    res = res.replace(/YY/g, year.toString().substr(-2));
    res = res.replace('MM', month);
    res = res.replace('DD', day);
    res = res.replace('hh', hours);
    res = res.replace('mm', min);
    res = res.replace('ss', sec);
    return res;
  };


  /**
   * Misc
   */

  var clipboardWrite = function (text) {
    var textarea = document.createElement('textarea');
    document.body.appendChild(textarea);
    textarea.value = text;
    textarea.select();
    document.execCommand('copy');
    textarea.parentNode.removeChild(textarea);
  };


  var saveToFile = function (fileContents, fileName) {
    var link = document.createElement('a');
    link.download = fileName;
    link.href = fileContents;
    document.body.appendChild(link);
    link.click();
    link.parentNode.removeChild(link);
  };


  /**
   * Formatting numbers
   */

  var formatNumber = function (val, fractionDigits) {
    if (typeof fractionDigits === 'undefined') fractionDigits = 2;
    var number = Number(val);
    var neg = false;
    if (number < 0) {
      neg = true;
      number = -number;
    }
    val = number.toFixed(fractionDigits);
    var pair = val.split('.');
    pair[0] = Number(pair[0]).toLocaleString();
    var decimalSeparator = getDecimalSeparator();
    var res = pair.join(decimalSeparator);
    if (neg) res = '-' + res;
    return res;
  };


  var getDecimalSeparator = function () {
    var decSep = ".";
    try {
      var sep = parseFloat(3 / 2).toLocaleString().substring(1, 2);
      if (sep === '.' || sep === ',') {
        decSep = sep;
      }
    } catch (e) { }
    return decSep;
  };


  var deepSearchFormatNumber = function (obj, path) {
    var pointer = obj;
    for (var i = 0, path = path.split('.'), len = path.length; i < len; i++) {
      if (typeof pointer[path[i]] === 'undefined') return;
      if (i === len - 1) {
        var key = path[i] + '_fmt';
        pointer[key] = formatNumber(pointer[path[i]], 2);
      }
      else pointer = pointer[path[i]];
    }
  };


  var getNrString = function (n) {
    var sizes = ['', 'K', 'M', 'G', 'T'];
    if (typeof n !== 'number') return n;
    if (n === 0) return n + '';
    var i = parseInt(Math.floor(Math.log(n) / Math.log(1000)));
    return Math.round(n / Math.pow(1000, i), 2) + sizes[i];
  };


  var percent = function (val) {
    if (!val) return '';
    return (parseFloat(val) * 100).toFixed(0);
  };


  var convertPriceToNumber = function (text) {
    var n = text.replace(/[^\d,.]+/g, '');
    // special case for currency with dot, e.g. "rub."
    if (n.substr(-1) === '.') n = n.substr(0, n.length - 1);
    if (!n) return 0;
    var separator;
    if (n.substr(-3, 1).match(/[.,]/)) separator = n.substr(-3, 1);
    else if (n.substr(-2, 1).match(/[.,]/)) separator = n.substr(-2, 1);
    else separator = getDecimalSeparator();
    if (separator === '.') n = n.replace(/,/g, '');
    if (separator === ',') {
      n = n.replace(/\./g, '');
      n = n.replace(',', '.');
    }
    return parseFloat(n);
  };


  /**
   * Array
   */

  // Object.defineProperty(Array.prototype, 'chunk', {
  //   value: function (chunkSize) {
  //     var R = [];
  //     for (var i = 0; i < this.length; i += chunkSize)
  //       R.push(this.slice(i, i + chunkSize));
  //     return R;
  //   }
  // });


  // Object.defineProperty(Array.prototype, 'merge', {
  //   value: function () {
  //     for (var i = 0; i < arguments.length; i++) {
  //       var array = arguments[i];
  //       for (var j = 0; j < array.length; j++) {
  //         if (this.indexOf(array[j]) === -1) {
  //           this.push(array[j]);
  //         }
  //       }
  //     }
  //     return this;
  //   }
  // });


  /**
   * String
   */

  String.prototype.toUpperCaseFirstChar = function () {
    return this.substr(0, 1).toUpperCase() + this.substr(1);
  };


  var shortenStr = function (str, maxLen, separator = ' ') {
    if (str.length <= maxLen) return str;
    return str.substr(0, str.lastIndexOf(separator, maxLen));
  }


  // Text widths through a canvas (no DOM node per measurement: the SERP preview measures on every keystroke, the
  // URL line on every page message). 2026-11-03.
  var measureCanvas = null;
  var textWidth = function (str, font) {
    try {
      if (!measureCanvas) measureCanvas = document.createElement('canvas');
      var ctx = measureCanvas.getContext('2d');
      ctx.font = font;
      return ctx.measureText(String(str)).width;
    } catch (e) {
      return String(str).length * 8;
    }
  };

  var strLenPx = function (str) {
    return Math.ceil(textWidth(str, 'normal 18px Arial'));
  };


  // the longest prefix ending at a separator that fits: a binary search over the separator positions
  var shortenStrPx = function (str, maxLenPx, separator = ' ') {
    if (!maxLenPx) maxLenPx = Infinity;
    if (strLenPx(str) <= maxLenPx) return str;
    var cuts = [];
    for (var i = str.indexOf(separator); i !== -1; i = str.indexOf(separator, i + 1)) cuts.push(i);
    var lo = 0, hi = cuts.length - 1, best = -1;
    while (lo <= hi) {
      var mid = (lo + hi) >> 1;
      if (strLenPx(str.substr(0, cuts[mid])) <= maxLenPx) { best = mid; lo = mid + 1; }
      else hi = mid - 1;
    }
    return best === -1 ? '' : str.substr(0, cuts[best]);
  };

  var getStorage = function (keys) {
    return new Promise((resolve, reject) => {
      chrome.storage.local.get(keys, (result) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message || 'storage'));
        } else {
          resolve(result);
        }
      });
    });
  };

  var setStorage = function (data) {
    return new Promise((resolve, reject) => {
      chrome.storage.local.set(data, () => {
        if (chrome.runtime.lastError) {
          reject(`Ext lastError: ${JSON.stringify(chrome.runtime.lastError)}`)
        } else {
          resolve(data);
        }
      });
    });
  };

  var extractBodyFromHTML = function (htmlString) {
    const bodyRegex = /<body\b[^>]*>([\s\S]*)<\/body>/i;
    const match = htmlString.match(bodyRegex);

    if (match && match.length >= 2) {
      return match[1];
    }

    return '';
  };

  var fixedEncodeURIComponent = function(str) {
    // console.log('fixedEncodeURIComponent', str);
    return encodeURIComponent(str).replace(/[!'()*&?#$,.:@=;+\/]/g, function(c) {
      return '%' + c.charCodeAt(0).toString(16);
    });
  }
  
  var ajaxFetch = function(url, options, timeout) {
    return Promise.race([
      fetch(url, options),
      new Promise((_, reject) =>
          setTimeout(() => reject(new Error('timeout')), timeout)
      )
    ]);
  }

  var encodeHtmlEntities = function(s) {
    s = s || '';
    return s.replace(/&/g, '&amp;')
                   .replace(/</g, '&lt;')
                   .replace(/>/g, '&gt;')
                   .replace(/"/g, '&quot;')
                   .replace(/'/g, '&#39;');
  }

  var customDecodeURI = function(val) {
    try {
      return decodeURI(val);
    } catch (ex) {
      return val;
    }
  }

  // str cut to the parent's width with "..." (binary search over the length, measured on a canvas)
  const truncate = function (str, $parentElement, useWordBoundary, width) {
    str = String(str === undefined || str === null ? '' : str);
    const maxWidth = width || ($parentElement.width() * 2) - 130;
    const font = ($parentElement.css('font-weight') || 'normal') + ' ' + ($parentElement.css('font-size') || '13px') + ' ' + ($parentElement.css('font-family') || 'sans-serif');
    if (textWidth(str, font) <= maxWidth) return str;
    let lo = 1, hi = str.length - 1, best = 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (textWidth(str.slice(0, mid) + '...', font) <= maxWidth) { best = mid; lo = mid + 1; }
      else hi = mid - 1;
    }
    let subString = str.slice(0, best);
    if (useWordBoundary && subString.lastIndexOf(' ') > 0) subString = subString.slice(0, subString.lastIndexOf(' '));
    return subString + '...';
  };

  /**
   * Exports
   */

  return {
    cleanHTML: cleanHTML,
    escapeHTML: escapeHTML,
    getLocation: getLocation,
    getURLParam: getURLParam,
    removeURLParam: removeURLParam,
    getHost: getHost,
    getOrigin: getOrigin,
    getDomainName: getDomainName,
    getDomainNameWithoutExt: getDomainNameWithoutExt,
    getDate: getDate,
    clipboardWrite: clipboardWrite,
    saveToFile: saveToFile,
    formatNumber: formatNumber,
    getDecimalSeparator: getDecimalSeparator,
    deepSearchFormatNumber: deepSearchFormatNumber,
    getNrString: getNrString,
    percent: percent,
    convertPriceToNumber: convertPriceToNumber,
    shortenStr: shortenStr,
    strLenPx: strLenPx,
    shortenStrPx: shortenStrPx,
    getStorage: getStorage,
    setStorage: setStorage,
    extractBodyFromHTML: extractBodyFromHTML,
    fixedEncodeURIComponent: fixedEncodeURIComponent,
    ajaxFetch: ajaxFetch,
    encodeHtmlEntities: encodeHtmlEntities,
    customDecodeURI: customDecodeURI,
    truncate: truncate,
  };


})();


