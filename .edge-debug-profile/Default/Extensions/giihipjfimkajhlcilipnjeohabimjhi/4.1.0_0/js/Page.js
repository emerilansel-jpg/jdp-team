var Page = (function () {

  var settings = {};
  var post = null;
  var taskManager = null;

  var i18n = chrome.i18n.getMessage.bind(chrome);

  var state = {
    nano: { ttl: null, ttl_curly: null, jsonld: null, rdf: null, json: null, jsonl: null }
  };
  
  const Constants = {
    rgxTtlNano: /(^\s*## (Nanotation|Turtle|RDF-Turtle) +Start ##[\s\n\r]*)((.|\n|\r)*?)(^\s*## (Nanotation|Turtle|RDF-Turtle) +(End|Stop) ##)(.*)/gmi,
    rgxJsonldNano: /(^\s*## JSON-LD +Start ##[\s\n\r]*)((.|\n|\r)*?)((^\s*## JSON-LD +(End|Stop) ##))(.*)/gmi,
    rgxJsonNano: /(^\s*## JSON +Start ##[\s\n\r]*)((.|\n|\r)*?)((^\s*## JSON +(End|Stop) ##))(.*)/gmi,
    rgxJsonlNano: /(^\s*## JSONL +Start ##[\s\n\r]*)((.|\n|\r)*?)((^\s*## JSONL +(End|Stop) ##))(.*)/gmi,
    rgxRdfNano: /(^\s*## RDF(\/|-)XML +Start ##[\s\n\r]*)((.|\n|\r)*?)((^\s*## RDF(\/|-)XML +(End|Stop) ##))(.*)/gmi
  }

  var init = function (params) {
    post = params.post;
    settings = params.settings || {};
  };


  var onMessage = function (cmd, data) {
    // console.log(cmd, data);
    if (cmd === 'page.url.get') {
      post('url', document.location.href);
    }
    else if (cmd === 'page.data.get') {
      post('page.data', {
        url: document.location.href,
        title: document.title,
        description: $('meta[name=description]').attr('content') || '',
        metaRobots: getMetaRobots()
      });
    }
    else if (cmd === 'page.get_seo_report') {
      getSEOReport(function (report) {
        post('seo_report', report);
      });
    }
    else if (cmd === 'page.highlight_links') {
      var params = data;
      // removeLinkClasses();
      removeHighlighting();
      highlightLinks(params);
    }
    // else if (cmd === 'page.highlight_broken_links') {
    //   var target = data;
    //   toggleLinksHighlight(target);
    // }
    else if (cmd === 'page.clear_highlighting') {
      removeLinkClasses();
    }
    else if (cmd === 'page.highlight_header') {
      highlightHeader(data);
    }
    else if (cmd === 'page.link_focus') {
      focusLink(data);
    }
    else if (cmd === 'page.get_highlighted_links') {
      getHighlightedLinks();
    }
    else if (cmd === 'page.check_broken_links') {
      checkBrokenLinks();
    }
    else if (cmd === 'page.set_broken_links_filter') {
      brokenLinksFilter = data;
      countBrokenLinks();
    }
    else if (cmd === 'page.get_hreflang_links') {
      getHreflangLinks();
    }
    else if (cmd === 'page.open_html_diff') {
      getHtmlDiff();
    }
    else if (cmd === 'page.open_structured_data') {
      getStructuredData();
    }
    else if (cmd === 'page.highlight_lcp') {
      toggleLCPHighlight();
    }
  };

  // the page's HTML for the HTML vs DOM and Analyze Structured Data pages; only the latest copy is kept alive
  var lastBlobUrl = null;
  var pageBlobUrl = function (html) {
    if (lastBlobUrl) { try { URL.revokeObjectURL(lastBlobUrl); } catch (e) { } }
    lastBlobUrl = URL.createObjectURL(new Blob([html], { type: 'text/plain' }));
    return lastBlobUrl;
  };

  var getHtmlDiff = function () {
    var html = document.documentElement.outerHTML;

    var docType = document.doctype;

    var DOCTYPE_HTML = '';

    if (docType) {
      DOCTYPE_HTML = `<!DOCTYPE ${docType.name} ${(docType.publicId ? ' PUBLIC "' + docType.publicId + '"' : '')}
        ${(!docType.publicId && docType.systemId ? ' SYSTEM' : '')}
        ${(docType.systemId ? ' "' + docType.systemId + '"' : '')}>`;
    }

    var blobUrl = pageBlobUrl(html);

    chrome.runtime.sendMessage({
      cmd: 'open_html_diff',
      data: { "payload": blobUrl, "doctype": DOCTYPE_HTML, "userAgent": navigator.userAgent }
    });
  }

  var getStructuredData = function () {
    var html = document.documentElement.outerHTML;

    var docType = document.doctype;

    var DOCTYPE_HTML = '';

    if (docType) {
      DOCTYPE_HTML = `<!DOCTYPE ${docType.name} ${(docType.publicId ? ' PUBLIC "' + docType.publicId + '"' : '')}
        ${(!docType.publicId && docType.systemId ? ' SYSTEM' : '')}
        ${(docType.systemId ? ' "' + docType.systemId + '"' : '')}>`;
    }

    var blobUrl = pageBlobUrl(html);

    chrome.runtime.sendMessage({
      cmd: 'open_structured_data',
      data: { "payload": blobUrl, "doctype": DOCTYPE_HTML, "userAgent": navigator.userAgent }
    });
  }


  /**
   * Highlight All Links
   */

  var highlightLinks = function (params) {
    // toggleLinksHighlight(params);
    var links = $('a');
    var counts = {
      internal: 0,
      external: 0,
      follow: 0,
      nofollow: 0,
      sponsored: 0,
      ugc: 0,
      total: 0,
      highlighted: 0
    };
    links.map(function (i, node) {
      if (!node.getAttribute('href') && !params.highlightEmpty) return;
      var href = getHref(node);
      var host = node.host;
      var internalExternal = host === document.location.host ? 'internal' : 'external';
      var followNofollow = [];
      var rel = node.getAttribute('rel');
      if (rel) {
        if (rel.indexOf('nofollow') !== -1) {
          followNofollow.push('nofollow');
        } else {
          followNofollow.push('follow');
        }
        if (rel.indexOf('sponsored') !== -1) {
          followNofollow.push('sponsored');
        }
        if (rel.indexOf('ugc') !== -1) {
          followNofollow.push('ugc');
        }
      } else {
        followNofollow.push('follow');
      }
      counts[internalExternal]++;
      counts.total++;
      addLinkClasses(node, internalExternal);
      var highlight = false;
      if (params.ieValue === internalExternal || params.ieValue === 'all') highlight = true;
      var fnfHighlight = false;
      followNofollow.forEach(function (r) {
        counts[r]++;
        addLinkClasses(node, r);
        if (highlight && (params.fnfValue === r || params.fnfValue === 'all')) fnfHighlight = true;
        // if (highlight && !fnfHighlight && (params.fnfValue === 'follow')) fnfHighlight = true;
      });

      highlight = (highlight && fnfHighlight);

      $(node).toggleClass(Prefix.get('link-highlighted'), highlight);
      if (highlight) counts.highlighted++;
    });
    post('update_links_count', counts);
  };


  var getHighlightedLinks = function () {
    var res = [['URL', 'Anchor Text']];
    $(Prefix.cc('link-highlighted')).map(function (i, node) {
      var href = node.href;
      var anchor = $.trim(node.textContent);
      res.push([href, anchor]);
    });
    post('highlighted_links', res);
  };


  var getHref = function (node) {
    var href = node.href;
    if (href.indexOf('http') !== 0) return '';
    if (href.length < 9) return '';
    return href;
  };


  // var toggleLinksHighlight = function(target){
  //   var $body = $(document.body);
  //   $body.removeClass([
  //     Prefix.get('highlight-link-all'),
  //     Prefix.get('highlight-link-internal'),
  //     Prefix.get('highlight-link-external')
  //   ].join(' '));
  //   if (target) {
  //     $body.addClass(Prefix.get('highlight-link-') + target);
  //   }
  // };


  var addLinkClasses = function (node, suffix) {
    var $node = $(node);
    var className = Prefix.get('link');
    var classNameSuffix = className;
    if (suffix) classNameSuffix += '-' + suffix;
    // console.log(node, classNameSuffix);
    $node.addClass(className + ' ' + classNameSuffix);
  };


  var removeLinkClasses = function () {
    $('a').map(function (index, node) {
      $(this).removeClass(function (i, className) {
        var res = className.split(/\s+/).filter(function (name) {
          if (name.indexOf(Prefix.get('link')) === 0) return true;
        });
        return res.join(' ');
      });
    });
    // toggleLinksHighlight('');
  };


  var removeHighlighting = function () {
    $('a').map(function (index, node) {
      $(this).removeClass(Prefix.get('link-highlighted'));
      $(this).removeClass(Prefix.get('highlight-link-active'));
    });
  };


  var focusLink = (function () {
    var lastFocused = {};
    return function (params) {
      var dir = params.dir;
      // for broken links target is:  // all | internal | external
      // for highlighting: target is "highlighted"
      var target = params.target;
      var type = params.type; // see brokenLinks section
      var key = target;
      if (type) key += '_' + type;
      if (params.ieValue && params.fnfValue) key += '_' + params.ieValue + '_' + params.fnfValue;
      var index = lastFocused[key];
      if (typeof index === 'undefined') {
        index = 0;
      }
      else {
        dir === 'next' ? index++ : index--;
      }
      var selector = Prefix.cc('link-' + target);
      if (target === 'all') selector = Prefix.cc('link');
      if (type && type !== 'all') selector += Prefix.cc('status-' + type);
      var $links = $(selector);
      var len = $links.length;
      if (!len) {
        // console.log('nothing to highlight');
        return;
      }
      if (index < 0) index = len - 1;
      else if (index >= len) index = 0;
      lastFocused[key] = index;
      var node = $links[index];
      var $node = $(node);
      var offset = $(node).offset();
      var className = Prefix.get('highlight-link-active');
      $('.' + className).removeClass(className);
      $node.addClass(className);
      $(document.documentElement).animate({
        scrollTop: parseInt(offset.top) - 30,
      }, {
        complete: function () {
        }
      });
    };
  })();


  var highlightHeader = function (params) {
    var on = params.state === 'on';
    $(params.tag).map(function (i, node) {
      if ($.trim(this.textContent) === params.text) {
        var $node = $(node);
        $node.toggleClass(Prefix.get('header-highlight'), on);
        if (on && params.scroll) {
          var offset = $node.offset();
          $(document.documentElement).animate({
            scrollTop: parseInt(offset.top) - 30,
          }, {
            complete: function () {
            }
          });
        }
      }
    });
  };


  /**
   * Check Broken Links
   */

  var brokenLinksFilter = { internalExternal: 'all', followNofollow: 'all' };


  var checkBrokenLinks = function () {
    // a fresh queue per run: a second click no longer runs two queues over the same links
    if (taskManager) taskManager.stop();
    taskManager = new TaskManager({
      interval: settings.brokenLinksCheckingInterval
    });
    removeLinkClasses();
    var $links = getLinkNodes();

    var counts = {
      processed: 0,
      total: $links.length,
      internal: 0,
      external: 0,
      follow: 0,
      nofollow: 0
    };

    $links.map(function (i, node) {
      var href = getHref(node);
      var anchor = $.trim(node.textContent);
      var host = node.host;
      var internalExternal = host === document.location.host ? 'internal' : 'external';
      var followNofollow = 'follow';
      var rel = node.getAttribute('rel');
      if (rel && rel.indexOf('nofollow') !== -1) {
        followNofollow = 'nofollow';
      }
      addLinkClasses(node, internalExternal);
      addLinkClasses(node, followNofollow);
      counts[internalExternal]++;
      counts[followNofollow]++;
      if (!node.getAttribute('href')) {
        // counts.total.all++;
        // counts.total[internalExternal]++;
        // counts.total[followNofollow]++;
        // counts.empty.all++;
        // counts.empty[internalExternal]++;
        // counts.empty[followNofollow]++;
        node.classList.add(Prefix.get('status-empty'));
        counts.processed++;
        post('check_links_add_link', { href: '', status: 'empty', internalExternal: internalExternal, followNofollow: followNofollow, count: counts.processed });

      } else {
        checkLink({ node: node, href: href, internalExternal: internalExternal, followNofollow: followNofollow }, function (data) {
          // console.log('[checkBrokenLinks checkLink]', href, data, node);
          var status = processLinkResponse(data, counts);
          counts.processed++;
          // post('check_links_status', counts);
          post('check_links_add_link', {
            href: href,
            anchor: anchor,
            internalExternal: internalExternal,
            followNofollow: followNofollow,
            status: status,
            count: counts.processed
          });
          countBrokenLinks(counts);
        });
      }
    });
    countBrokenLinks(counts);
  };


  /**
   * totalLinks - if present then the checking is in progress
   */
  // at most four times a second while results come in (every result used to rescan every link node)
  var countTimer = null;
  var countPending = null;
  var countBrokenLinks = function (totalLinks) {
    countPending = totalLinks;
    if (countTimer) return;
    countTimer = setTimeout(function () {
      countTimer = null;
      countBrokenLinksNow(countPending);
    }, 250);
  };

  var countBrokenLinksNow = function (totalLinks) {
    var types = 'nodomain broken server unknown redirect valid empty'.split(' ');
    var counts = {
      total: { filtered: 0 }
    };
    if (totalLinks) {
      counts.inProgress = totalLinks.processed < totalLinks.total;
      counts.total.processed = totalLinks.processed;
      counts.total.all = totalLinks.total;
      counts.total.internal = totalLinks.internal;
      counts.total.external = totalLinks.external;
      counts.total.follow = totalLinks.follow;
      counts.total.nofollow = totalLinks.nofollow;
    }
    types.map(function (type) {
      counts[type] = { all: 0 };
    });
    var selector = [Prefix.cc('link')];
    if (brokenLinksFilter.internalExternal !== 'all') selector.push(Prefix.cc('link-' + brokenLinksFilter.internalExternal));
    if (brokenLinksFilter.followNofollow !== 'all') selector.push(Prefix.cc('link-' + brokenLinksFilter.followNofollow));
    var $nodes = $(selector.join(''));
    $nodes.map(function (i, node) {
      types.map(function (type) {
        var className = Prefix.get('status' + '-' + type);
        if ($(node).hasClass(className)) {
          counts[type].all++;
        }
      });
    });
    counts.total.filtered = $nodes.length;
    // console.log('[countBrokenLinks counts]', counts);
    post('check_links_status', counts);
  };


  var getLinkNodes = function () {
    var blacklist = settings.linksBlacklist.split(/\s+/).filter(function (pattern) {
      return !!$.trim(pattern);
    });
    if (settings.vars && settings.vars.urlBlacklist) {
      settings.vars.urlBlacklist.map(function (item) {
        blacklist.push(item);
      });
    }
    // console.log(blacklist);
    var $links = $('a').filter(function (i, node) {
      // If an Empty link has an "id" attribute set, then let's not count it as an empty link or as a valid link either. This is often used for pagination, and so we should ignore it
      if (!node.getAttribute('href') && node.id) return false;
      if (node.getAttribute('href') === '#') return false;
      var href = node.href;
      if (href.match(/^https:\/\/chrome\.google\.com/)) return false;
      var nofollow = /\bnofollow\b/i.test(node.getAttribute('rel') || '');   // rel="nofollow noopener" too
      if (settings.dontCheckNoFollow && nofollow) return false;
      for (var i = 0, len = blacklist.length; i < len; i++) {
        var pattern = blacklist[i];
        if (href.indexOf(pattern) !== -1) return false;
      }
      return true;
    });
    return $links;
  };


  var checkLink = function (params, processResponse) {
    var node = params.node;
    var href = params.href;
    chrome.runtime.sendMessage({
      cmd: 'check_link',
      data: { fromCache: true, url: href }
    }, function (response) {
      if (response) {
        params.response = response;
        processResponse(params);
      }
      else {
        taskManager.push(function () {
          chrome.runtime.sendMessage({
            cmd: 'check_link',
            data: { url: href }
          }, function (response) {
            params.response = response;
            processResponse(params);
          });
        });
      }
    });
  }


  var processLinkResponse = function (data, counts) {
    var node = data.node;
    // var internalExternal = data.internalExternal;
    // var followNofollow = data.followNofollow;
    var response = data.response;
    // counts.total.all++;
    // counts.processed++;
    var res = '';
    if (response.error) {
      var code = response.code;
      if (code === 0) {
        res = 'nodomain';
      }
      else if (code === 404) {
        res = 'broken';
      }
      else if (code >= 500) {
        res = 'server';
      }
      else {
        console.log('undhandled status', code, data.href);
        res = 'unknown';
      }
    }
    else {
      if (response.redirected) {
        res = 'redirect';
      }
      else {
        res = 'valid';
      }
    }
    if (res) node.classList.add(Prefix.get('status-' + res));
    return res;
    // post('check_links_status', counts);
    // post('check_links_add_link', {href: data.href, internalExternal: internalExternal, followNofollow: followNofollow, status: res, count: counts.processed});
  };


  /**
   * SEO Report
   */

  var getSEOReport = function (cbContinue) {
    var vars = (settings.vars || {}).metrics;
    collectWebVitals(function (vitals) {
    getPageHTML(document.location.href, function (dom, html, error) {
      // the body text and the robots meta come from the page's source; when the source cannot be fetched (bot
      // protection, a page reached by POST), from the rendered page, and the report says so
      var pageData = processPageHTML(document, dom || document);
      var res = $.extend({}, pageData);
      if (error) res.sourceError = error;
      if (!res.description) {
        res.description = $('meta[name=description i]').attr('content') || '';
        if (res.description) {
          chrome.runtime.sendMessage({
            cmd: 'badge.clearType',
            data: { type: 'desc' }
          });
        }
      }
      res.url = document.location.href;
      res.title = document.title;
      res.titleChars = res.title.length;
      if (vars && vars.title) {
        res.titleCharsLimit = vars.title.recommended;
        if (res.titleChars > vars.title.recommended) {
          res.titleErrorText = vars.title.text;
          res.titleErrorLink = vars.title.link;
        }
      }
      res.descriptionChars = res.description.length;
      if (vars && vars['meta-description']) {
        res.descriptionCharsLimit = vars['meta-description'].recommended;
        if (res.descriptionChars > vars['meta-description'].recommended) {
          res.descriptionErrorText = vars['meta-description'].text;
          res.descriptionErrorLink = vars['meta-description'].link;
        }
      }
      // res.img = getImagesData(dom);
      res.img = getImagesData(document);
      res.imageAudit = getImageAudit();
      var ogdata = getOpenGraphData();
      res.og = ogdata.og;
      res.social = getSocialCardData();
      if (ogdata.tw && ogdata.tw.length) {
        res.tw = ogdata.tw;
        res.hasTwitterGraph = true;
      }
      res.vitals = vitals;
      cbContinue(res);
    });
    });
  };


  var getPageHTML = function (url, cbProcessResponse) {
    var parseHTML = function (html, error) {
      var parser = new DOMParser();
      var dom = parser.parseFromString(html, 'text/html');
      cbProcessResponse(dom, html, error);
    };
    // 20 s at most for the headers and the body together: a stalled server must not keep the report pending
    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = setTimeout(function () { if (controller) controller.abort(); }, 20000);
    fetch(url, { credentials: 'include', signal: controller ? controller.signal : undefined }).then(function (response) {
      if (response.ok) {
        return response.text();
      } else {
        throw new Error('HTTP ' + response.status);
      }
    }).then(function (html) {
      clearTimeout(timer);
      parseHTML(html);
    }).catch(function (error) {
      clearTimeout(timer);
      cbProcessResponse(null, '', error && error.name === 'AbortError' ? 'timeout' : ((error && error.message) || 'error'));
    });

    // $.get(url).then(function (html) {
    //   parseHTML(html);
    // }).fail(function (xhr) {
    //   if (xhr.status === 404 && xhr.responseText) {
    //     parseHTML(xhr.responseText, xhr.status);
    //   }
    // });

  };


  var processPageHTML = function (dom, fetchDOM) {
    // var fullHTMLTxt = new XMLSerializer().serializeToString(document);
    var title = $('head title', dom).text() || '';
    var description = $('meta[name=description i]', dom).attr('content') || '';
    // canonical
    var canonical = '';
    $('link[rel=canonical i]', dom).map(function (i, node) {
      canonical = node.href;
    });
    var robots = RobotsDirectives.metaValues(dom, 'googlebot').filter(function (v) { return v.trim(); }).join(' | ');   // every robots and googlebot tag
    // headers
    var headersTableUnsorted = [];
    $('h1,h2,h3,h4,h5,h6', dom).map(function (index, node) {
      let text = node.textContent.replace(/\s+/g, ' ');
      if (!text.trim()) {
        let img = node.querySelector('img');
        if (img) {
          text = 'Image (Alt text = "' + img.getAttribute('alt') + '")';
        }
      }
      var hidden = false;
      try { hidden = node.offsetParent === null && getComputedStyle(node).position !== 'fixed'; } catch (e) { }
      headersTableUnsorted.push({
        index: index + 1,
        tag: node.tagName,
        text: text,
        hidden: hidden,
        empty: !text.trim()
      });
    });
    var headingWarnings = getHeadingWarnings(headersTableUnsorted);
    if (!headersTableUnsorted.length) headersTableUnsorted = '';
    var $body = $('body', fetchDOM);
    // if (!$body[0]) $body = $html;
    var html = $body.html();
    html = Helpers.cleanHTML(html, { form: true });
    var text = html.replace(/<[^>]*>/g, " ");
    var fullText = $('<div>').html(text).text();
    var cleanFullText = clearText(fullText);
    var headersTableSorted = getHeadersTableSorted(headersTableUnsorted);

    var pageData = {
      title: title || '',
      cleanTitle: clearText(title),
      description: description || '',
      cleanDescription: clearText(description),
      canonical: canonical,
      robots: robots || i18n('None'),
      headersTableSorted: headersTableSorted,
      headersTableUnsorted: headersTableUnsorted,
      headersCount: headersTableUnsorted.length,
      headersTableMore: headersTableUnsorted.length > 5,
      headingWarnings: headingWarnings,
      hasHeadingWarnings: headingWarnings.length > 0,
      cleanFullText: cleanFullText,
      wordsTotal: Helpers.formatNumber(cleanFullText ? cleanFullText.split(/\s+/).length : 0, 0),
      charsTotal: Helpers.formatNumber(fullText.replace(/\s+/g, ' ').trim().length, 0),   // the source's indentation and line breaks do not count
      textStats: getTextStats(fullText, cleanFullText)
    };
    return pageData;
  };


  // Same rows as the unsorted table (document position, hidden and empty flags), ordered by heading level,
  // so the numbers in the heading warnings point at the same rows in both views.
  var getHeadersTableSorted = function (headers) {
    if (!headers || !headers.length) return '';
    return headers.slice().sort(function (a, b) {
      if (a.tag !== b.tag) return a.tag < b.tag ? -1 : 1;
      return a.index - b.index;
    });
  };


  var getImagesData = function (dom) {
    var res = {};
    var altCount = 0;
    var allImgs = [];
    var noAltImgs = [];
    // var $imgs = $('img', dom);
    var $imgs = $('img');
    var blacklist = [];
    if (settings.vars && settings.vars.imgDomainsBlacklist) {
      settings.vars.imgDomainsBlacklist.map(function (item) {
        blacklist.push(item);
      });
    }
    $imgs.map(function (i, img) {
      allImgs.push(img.src);
      if (img.alt) altCount++;
      else {
        var host = Helpers.getHost(img.src);
        for (var i = 0, len = blacklist.length; i < len; i++) {
          var pattern = blacklist[i];
          if (host === pattern) return;
        }
        noAltImgs.push(img.src);
      }
    });
    res.total = $imgs.length;
    res.altCount = altCount;
    res.noAltCount = noAltImgs.length;
    res.noAltImgs = noAltImgs;
    res.allImgs = allImgs;
    return res;
  };


  /**
   * Image audit: one entry per <img> with sizes, loading attribute, format
   * and the file weight from the Resource Timing API when it is known.
   */
  var getImageAudit = function () {
    var entries = {};
    try {
      performance.getEntriesByType('resource').forEach(function (entry) {
        entries[entry.name] = entry.encodedBodySize || entry.transferSize || 0;
      });
    } catch (e) { }
    var blacklist = (settings.vars && settings.vars.imgDomainsBlacklist) || [];
    var items = [];
    var summary = { total: 0, noAlt: 0, lazy: 0, noDimensions: 0, oversized: 0, hidden: 0, weightKB: 0, weightKnown: 0, formats: {} };
    $('img').each(function (i, img) {
      var src = img.currentSrc || img.src || '';
      if (!src) return;
      var host = '';
      try { host = new URL(src, document.location.href).hostname; } catch (e) { }
      if (blacklist.indexOf(host) !== -1) return;
      var rect = img.getBoundingClientRect();
      var displayedW = Math.round(rect.width);
      var displayedH = Math.round(rect.height);
      var naturalW = img.naturalWidth || 0;
      var naturalH = img.naturalHeight || 0;
      var format = 'unknown';
      if (/^data:/i.test(src)) format = 'data URI';
      else {
        var m = src.split(/[?#]/)[0].match(/\.([a-z0-9]+)$/i);
        if (m) format = m[1].toLowerCase().replace('jpeg', 'jpg');
      }
      var bytes = entries[src] || 0;
      var hasDimensions = img.hasAttribute('width') && img.hasAttribute('height');
      var dpr = window.devicePixelRatio || 1;   // a 2x image on a 2x screen is the right size, not oversized
      var oversized = displayedW > 0 && naturalW > 0 && naturalW >= displayedW * dpr * 2 && naturalH >= displayedH * dpr * 2;
      var hidden = displayedW === 0 && displayedH === 0 && !(img.getAttribute('loading') === 'lazy' && !img.complete);
      var item = {
        url: src,
        alt: img.getAttribute('alt'),
        hasAlt: !!(img.getAttribute('alt') || '').trim(),
        naturalSize: naturalW && naturalH ? naturalW + 'x' + naturalH : '',
        displayedSize: displayedW && displayedH ? displayedW + 'x' + displayedH : '',
        loading: img.getAttribute('loading') || '',
        format: format,
        weightKB: bytes ? (bytes / 1024).toFixed(1) : '',
        hasDimensions: hasDimensions,
        oversized: oversized,
        hidden: hidden,
        srcset: img.hasAttribute('srcset') || !!img.closest('picture')
      };
      items.push(item);
      summary.total++;
      if (!item.hasAlt) summary.noAlt++;
      if (item.loading === 'lazy') summary.lazy++;
      if (!hasDimensions) summary.noDimensions++;
      if (oversized) summary.oversized++;
      if (hidden) summary.hidden++;
      if (bytes) { summary.weightKB += bytes / 1024; summary.weightKnown++; }
      summary.formats[format] = (summary.formats[format] || 0) + 1;
    });
    summary.weightKB = Math.round(summary.weightKB);
    var formatNames = Object.keys(summary.formats).sort(function (a, b) { return summary.formats[b] - summary.formats[a]; });
    summary.formatsList = formatNames.map(function (f) { return { name: f, count: summary.formats[f] }; });   // one line each in the sidebar
    summary.formatsText = formatNames.map(function (f) { return f + ' (' + summary.formats[f] + ')'; }).join(', ');
    return { items: items, summary: summary };
  };

  /**
   * Heading outline warnings: H1 count, first heading level, skipped levels,
   * empty headings and headings inside hidden elements.
   */
  var getHeadingWarnings = function (headings) {
    var warnings = [];
    if (!headings || !headings.length) {
      warnings.push(i18n('HeadingNoH1'));   // a page without any heading has no H1 either
      return warnings;
    }
    var h1 = headings.filter(function (h) { return h.tag === 'H1'; });
    if (!h1.length) warnings.push(i18n('HeadingNoH1'));
    if (h1.length > 1) warnings.push(i18n('HeadingMultipleH1', [String(h1.length)]));
    if (headings[0].tag !== 'H1') warnings.push(i18n('HeadingFirstNotH1'));
    var skips = [];
    var prev = 0;
    headings.forEach(function (h) {
      var level = parseInt(h.tag.substring(1), 10);
      if (prev && level > prev + 1 && skips.length < 5) skips.push('H' + prev + ' > ' + h.tag + ' (#' + h.index + ')');
      prev = level;
    });
    if (skips.length) warnings.push(i18n('HeadingSkippedLevels', [skips.join(', ')]));
    var empty = headings.filter(function (h) { return h.empty; });
    if (empty.length) warnings.push(i18n('HeadingEmpty', [String(empty.length)]));
    var hidden = headings.filter(function (h) { return h.hidden; });
    if (hidden.length) warnings.push(i18n('HeadingHidden', [String(hidden.length), hidden.slice(0, 8).map(function (h) { return '#' + h.index; }).join(', ')]));
    return warnings;
  };


  /**
   * Core Web Vitals for this page load, from buffered performance entries.
   * Lab values for the current tab, not field data.
   */
  var vitalsState = { lcpElement: null, highlighted: null, prevOutline: '' };

  // the LCP element as { label, src, name }: label = tag#id.class (+ a text snippet when there is no file), src = the
  // file's full URL, name = its file name shortened for the table (the sidebar links the name to the URL)
  var describeElement = function (el) {
    var d = { label: '', src: '', name: '', text: '' };
    if (!el || !el.tagName) return d;
    var s = el.tagName.toLowerCase();
    if (el.id) s += '#' + el.id;
    else if (typeof el.className === 'string' && el.className.trim()) s += '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.');
    var src = el.currentSrc || el.src || '';
    var text = $.trim(el.textContent || '').replace(/\s+/g, ' ').substring(0, 60);
    if (src) {
      d.src = src;
      d.name = fileNameOf(src);
    }
    else if (text) d.text = $.trim(el.textContent || '').replace(/\s+/g, ' ').substring(0, 300);   // the sidebar shows "text" with this as the tooltip
    d.label = s;
    return d;
  };

  var fileNameOf = function (src) {
    if (/^data:/i.test(src)) return 'data URI';
    var name = src.split('#')[0].split('?')[0].replace(/\/+$/, '').split('/').pop() || src;
    try { name = decodeURIComponent(name); } catch (e) {}
    if (name.length > 40) name = name.substring(0, 24) + '…' + name.substring(name.length - 12);
    return name;
  };

  var rateVital = function (value, good, poor) {
    if (value === null || typeof value === 'undefined') return 'none';
    if (value <= good) return 'good';
    if (value <= poor) return 'ni';
    return 'poor';
  };

  var vitalText = function (value, rating, unit) {
    if (rating === 'none') return '';
    var label = { good: i18n('VitalGood'), ni: i18n('VitalNeedsImprovement'), poor: i18n('VitalPoor') }[rating];
    var text;
    if (unit === 'ms') text = value >= 1000 ? (value / 1000).toFixed(2) + ' s' : value + ' ms';
    else text = value.toFixed(3);
    return text + ' (' + label + ')';
  };

  // INP as Google defines it: the longest interaction, except that one highest interaction per 50 interactions is
  // dropped, counted over EVERY interaction of the page, not only the ones the observer recorded (SM400-024: the
  // observer skips interactions under 16 ms, so the number of recorded candidates is not the interaction count).
  // The count is performance.interactionCount where the browser has it; otherwise the estimate of Google's
  // web-vitals polyfill from the span of interaction ids (Chromium hands them out seven apart); otherwise the
  // candidates themselves. Several entries of one interaction (pointerdown, pointerup, click) count once.
  var inpFromEntries = function (events, nativeCount) {
    var byId = {};
    var minId = Infinity, maxId = 0;
    (events || []).forEach(function (e) {
      if (!e || !e.interactionId) return;
      byId[e.interactionId] = Math.max(byId[e.interactionId] || 0, e.duration);
      if (e.interactionId < minId) minId = e.interactionId;
      if (e.interactionId > maxId) maxId = e.interactionId;
    });
    var durations = Object.keys(byId).map(function (k) { return byId[k]; }).sort(function (a, b) { return b - a; });
    var total = durations.length;
    if (typeof nativeCount === 'number' && nativeCount >= durations.length) total = nativeCount;
    else if (maxId) total = Math.max(durations.length, (maxId - minId) / 7 + 1);
    var res = { interactions: Math.round(total), inp: null };
    if (durations.length) res.inp = Math.round(durations[Math.min(durations.length - 1, Math.floor(total / 50))]);
    return res;
  };

  var collectWebVitals = function (cb) {
    var res = { supported: typeof PerformanceObserver !== 'undefined', lcp: null, cls: null, inp: null, fcp: null, ttfb: null, lcpElement: '', lcpSrc: '', lcpName: '', lcpText: '', interactions: 0 };
    var supported = { lcp: false, cls: false, inp: false };
    var entries = { lcp: [], cls: [], event: [] };
    var observers = [];
    var observe = function (type, list, options) {
      try {
        // observe() does not throw for an unsupported type (Firefox has no layout-shift): ask first
        var known = PerformanceObserver.supportedEntryTypes;
        if (known && known.indexOf(type) === -1) return false;
        var po = new PerformanceObserver(function (l) { list.push.apply(list, l.getEntries()); });
        po.observe(Object.assign({ type: type, buffered: true }, options || {}));
        observers.push(po);
        return true;
      } catch (e) { return false; }
    };
    if (res.supported) {
      supported.lcp = observe('largest-contentful-paint', entries.lcp);
      supported.cls = observe('layout-shift', entries.cls);
      supported.inp = observe('event', entries.event, { durationThreshold: 16 });
    }
    try {
      var nav = performance.getEntriesByType('navigation')[0];
      if (nav) res.ttfb = Math.round(nav.responseStart);
      var paint = performance.getEntriesByType('paint').filter(function (p) { return p.name === 'first-contentful-paint'; })[0];
      if (paint) res.fcp = Math.round(paint.startTime);
    } catch (e) { }
    setTimeout(function () {
      observers.forEach(function (po) { try { po.disconnect(); } catch (e) { } });
      if (entries.lcp.length) {
        var last = entries.lcp[entries.lcp.length - 1];
        res.lcp = Math.round(last.renderTime || last.loadTime || last.startTime);
        vitalsState.lcpElement = last.element || null;
        var described = describeElement(last.element);
        res.lcpElement = described.label;
        res.lcpSrc = described.src;
        res.lcpName = described.name;
        res.lcpText = described.text;
      }
      if (supported.cls) {
        // Session windows as in Google's CLS definition: gaps under 1 s, windows capped at 5 s.
        var sessionValue = 0, sessionStart = 0, sessionEnd = 0, max = 0;
        entries.cls.filter(function (e) { return !e.hadRecentInput; }).forEach(function (e) {
          if (sessionValue && e.startTime - sessionEnd < 1000 && e.startTime - sessionStart < 5000) {
            sessionValue += e.value;
          } else {
            sessionValue = e.value;
            sessionStart = e.startTime;
          }
          sessionEnd = e.startTime;
          if (sessionValue > max) max = sessionValue;
        });
        res.cls = Math.round(max * 1000) / 1000;
      }
      if (supported.inp) {
        var native = null;
        try { if (typeof performance.interactionCount === 'number') native = performance.interactionCount; } catch (e) { }
        var inp = inpFromEntries(entries.event, native);
        res.interactions = inp.interactions;
        res.inp = inp.inp;
      }
      res.lcpRating = rateVital(res.lcp, 2500, 4000);
      res.clsRating = rateVital(res.cls, 0.1, 0.25);
      res.inpRating = rateVital(res.inp, 200, 500);
      res.fcpRating = rateVital(res.fcp, 1800, 3000);
      res.ttfbRating = rateVital(res.ttfb, 800, 1800);
      res.lcpValue = vitalText(res.lcp, res.lcpRating, 'ms') || i18n(supported.lcp ? 'VitalNotAvailable' : 'VitalNotSupported');
      res.clsText = vitalText(res.cls, res.clsRating, 'cls') || i18n('VitalNotSupported');
      res.inpText = vitalText(res.inp, res.inpRating, 'ms') || i18n(supported.inp ? 'VitalNoInteraction' : 'VitalNotSupported');
      res.fcpText = vitalText(res.fcp, res.fcpRating, 'ms') || i18n('VitalNotAvailable');
      res.ttfbText = vitalText(res.ttfb, res.ttfbRating, 'ms') || i18n('VitalNotAvailable');
      cb(res);
    }, 400);
  };

  var toggleLCPHighlight = function () {
    var el = vitalsState.lcpElement;
    if (!el || !el.style) return;
    if (vitalsState.highlighted === el) {
      el.style.outline = vitalsState.prevOutline;
      vitalsState.highlighted = null;
      return;
    }
    vitalsState.prevOutline = el.style.outline;
    el.style.outline = '3px solid #df7b26';
    vitalsState.highlighted = el;
    try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { }
  };

  var getOpenGraphData = function (res) {
    // var targets = 'og:url og:title og:type og:image og:description twitter:card twitter:title twitter:url twitter:description'.split(' ');
    var targets = 'og:url og:title og:type og:image og:description'.split(' ');
    var res = {};
    $('meta').map(function (i, meta) {
      var prop = meta.getAttribute('property');
      var name = meta.getAttribute('name');
      if (!prop && name) prop = name;
      if (!prop) return;
      var content = meta.getAttribute('content') || '';
      if (prop.match(/^(og|twitter):/)) res[prop] = content;
    });
    var hasTags = !!Object.keys(res).length;
    if (!hasTags) return '';
    var arrRes = [];
    var twitterRes = [];
    var hasOGTags = false;
    targets.map(function (prop) {
      var value = res[prop];
      if (value) {
        hasOGTags = true;
        var isLink = value.match(/^https?:\/\//);
        arrRes.push({
          prop: prop,
          content: res[prop],
          status: 'ok',
          isLink: isLink
        });
      }
      else if (prop.indexOf('og:') === 0) {
        arrRes.push({ prop: prop, content: i18n('Missing'), status: 'missing' });
      }
      delete res[prop];
    });
    for (var prop in res) {
      if (prop.indexOf('og:') === 0) arrRes.push({ prop: prop, content: res[prop] });
      else if (prop.indexOf('twitter:') === 0) {
        var value = res[prop];
        var isLink = value.match(/^https?:\/\//);
        if (!value) {
          twitterRes.push({ prop: prop, content: i18n('Missing'), status: 'missing' });
        }
        else {
          twitterRes.push({ prop: prop, content: res[prop], isLink: isLink });
        }

      }
    }
    if (!arrRes.length) return '';
    var result = { og: arrRes, tw: twitterRes };
    if (!hasOGTags) delete result.og;
    return result;
  };


  /**
   * Content statistics: readability, top terms and phrases.
   * fullText keeps the punctuation (for sentences), cleanText is the same text
   * with punctuation removed (for words).
   */
  var STOPWORDS = (function () {
    var list = 'a about above after again against all also am an and any are as at be because been before being below between both but by can could did do does doing down during each few for from further had has have having he her here hers herself him himself his how i if in into is it its itself just let me more most my myself no nor not now of off on once only or other our ours ourselves out over own same she should so some such than that the their theirs them themselves then there these they this those through to too under until up us very was we were what when where which while who whom why will with would you your yours yourself yourselves ' +
      // de
      'der die das und oder aber ist sind ein eine einer eines einem einen nicht mit von zu auf für im am den dem des als auch an bei aus nach über wie wir sie er es ich sich ihr ihre ihren wird werden kann können hat haben dass ' +
      // es
      'el la los las un una unos unas y o pero es son de del al en con por para como más su sus se lo le les que este esta estos estas ' +
      // fr
      'le la les un une des et ou mais est sont de du au aux en dans pour par sur avec ce cette ces qui que ne pas plus il elle ils elles nous vous se sa ses son leur leurs ' +
      // it
      'il lo la i gli le un uno una e o ma è sono di del della dei delle al alla ai alle in con per su come più che non si ' +
      // nl
      'de het een en of maar is zijn van voor met op te aan bij uit naar over als ook niet dat dit die deze er we ze je ik hij zij ' +
      // pt
      'o a os as um uma uns umas e ou mas é são de do da dos das no na nos nas em com por para como mais que não se ao à';
    var res = {};
    list.split(/\s+/).forEach(function (w) { if (w) res[w] = true; });
    return res;
  })();

  var countSyllables = function (word) {
    word = word.toLowerCase().replace(/[^a-z]/g, '');
    if (!word) return 1;
    if (word.length <= 3) return 1;
    word = word.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
    var groups = word.match(/[aeiouy]{1,2}/g);
    return groups ? groups.length : 1;
  };

  var readabilityLabel = function (score) {
    if (score >= 90) return i18n('ReadabilityVeryEasy');
    if (score >= 80) return i18n('ReadabilityEasy');
    if (score >= 70) return i18n('ReadabilityFairlyEasy');
    if (score >= 60) return i18n('ReadabilityStandard');
    if (score >= 50) return i18n('ReadabilityFairlyDifficult');
    if (score >= 30) return i18n('ReadabilityDifficult');
    return i18n('ReadabilityVeryDifficult');
  };

  var topCounts = function (counts, limit, minCount, wordCount) {
    var res = [];
    for (var key in counts) {
      if (counts[key] >= minCount) res.push({ term: key, count: counts[key] });
    }
    res.sort(function (a, b) {
      return b.count - a.count || (a.term < b.term ? -1 : 1);
    });
    return res.slice(0, limit).map(function (item) {
      item.density = wordCount ? (item.count * item.term.split(' ').length / wordCount * 100).toFixed(1) : '0.0';
      return item;
    });
  };

  var getTextStats = function (fullText, cleanText) {
    var tokens = (cleanText || '').toLowerCase().split(/\s+/).filter(function (t) { return !!t; });
    var wordCount = tokens.length;
    var res = {
      wordCount: wordCount,
      uniqueWords: 0,
      sentences: 0,
      wordsPerSentence: '0',
      readingTime: 0,
      fleschScore: 0,
      fleschLabel: '',
      fkGrade: '0',
      topTerms: [],
      topPhrases: [],
      hasTerms: false,
      hasPhrases: false
    };
    if (!wordCount) return res;
    var text = (fullText || '').replace(/\s+/g, ' ').trim();
    var sentences = text.split(/[.!?]+(?=\s|$)/).filter(function (s) { return /[\w\u00C0-\uFFFF]/.test(s); }).length;
    if (!sentences) sentences = 1;
    var syllables = 0;
    var unique = {};
    var termCounts = {};
    var phraseCounts = {};
    var isTerm = function (t) {
      return t.length >= 3 && !STOPWORDS[t] && !/^\d+$/.test(t);
    };
    tokens.forEach(function (t, i) {
      syllables += countSyllables(t);
      unique[t] = true;
      if (isTerm(t)) termCounts[t] = (termCounts[t] || 0) + 1;
      if (i > 0 && isTerm(t) && isTerm(tokens[i - 1])) {
        var phrase = tokens[i - 1] + ' ' + t;
        phraseCounts[phrase] = (phraseCounts[phrase] || 0) + 1;
      }
    });
    var wps = wordCount / sentences;
    var spw = syllables / wordCount;
    var flesch = Math.round(206.835 - 1.015 * wps - 84.6 * spw);
    flesch = Math.max(0, Math.min(100, flesch));
    var grade = 0.39 * wps + 11.8 * spw - 15.59;
    res.uniqueWords = Helpers.formatNumber(Object.keys(unique).length, 0);
    res.sentences = Helpers.formatNumber(sentences, 0);
    res.wordsPerSentence = wps.toFixed(1);
    res.readingTime = Math.max(1, Math.ceil(wordCount / 200));
    res.fleschScore = flesch;
    res.fleschLabel = readabilityLabel(flesch);
    res.fkGrade = Math.max(0, grade).toFixed(1);
    res.topTerms = topCounts(termCounts, 10, 1, wordCount);
    res.topPhrases = topCounts(phraseCounts, 5, 2, wordCount);
    res.hasTerms = res.topTerms.length > 0;
    res.hasPhrases = res.topPhrases.length > 0;
    return res;
  };

  /**
   * Social card preview: what Facebook, X and LinkedIn would render from the
   * Open Graph and Twitter tags, with the same fallbacks the networks use.
   */
  var getSocialCardData = function () {
    var meta = {};
    $('meta').each(function (i, node) {
      var key = (node.getAttribute('property') || node.getAttribute('name') || '').toLowerCase();
      if (!key.match(/^(og|twitter):/)) return;
      if (typeof meta[key] !== 'undefined') return; // first tag wins, as on the networks
      meta[key] = node.getAttribute('content') || '';
    });
    var pick = function (keys, fallbackValue, fallbackName) {
      for (var i = 0; i < keys.length; i++) {
        if (meta[keys[i]]) return { value: meta[keys[i]], source: keys[i] };
      }
      return { value: fallbackValue || '', source: fallbackValue ? fallbackName : i18n('None') };
    };
    var metaDescription = $('meta[name=description i]').attr('content') || '';
    var absolute = function (value) {
      if (!value) return '';
      try { return new URL(value, document.location.href).href; } catch (e) { return ''; }
    };
    // Facebook and LinkedIn read the Open Graph tags; X reads its own twitter:* tags first and falls back to Open Graph
    var title = pick(['og:title', 'twitter:title'], document.title, 'title');
    var description = pick(['og:description', 'twitter:description'], metaDescription, 'meta description');
    var image = pick(['og:image', 'og:image:url', 'twitter:image'], '', '');
    var xTitle = pick(['twitter:title', 'og:title'], document.title, 'title');
    var xDescription = pick(['twitter:description', 'og:description'], metaDescription, 'meta description');
    var xImage = pick(['twitter:image', 'twitter:image:src', 'og:image', 'og:image:url'], '', '');
    var pageUrl = meta['og:url'] || document.location.href;
    var domain = '';
    try { domain = new URL(pageUrl, document.location.href).hostname.replace(/^www\./, ''); } catch (e) { domain = document.location.hostname; }
    var imageUrl = absolute(image.value);
    var xImageUrl = absolute(xImage.value);
    var twitterCard = (meta['twitter:card'] || '').toLowerCase();
    var missing = ['og:title', 'og:description', 'og:image', 'og:url', 'twitter:card'].filter(function (key) { return !meta[key]; });
    var xDiffers = xTitle.value !== title.value || xDescription.value !== description.value || xImageUrl !== imageUrl;
    return {
      title: title.value,
      description: description.value,
      image: imageUrl,
      domain: domain.toUpperCase(),
      x: { title: xTitle.value, description: xDescription.value, image: xImageUrl },
      twitterCard: twitterCard || 'summary',
      twitterLarge: twitterCard === 'summary_large_image' || (!twitterCard && !!xImageUrl),
      sources: i18n('SocialCardSources', [title.source, description.source, imageUrl ? image.source : i18n('None')]),
      xSources: xDiffers ? i18n('SocialCardXSources', [xTitle.source, xDescription.source, xImageUrl ? xImage.source : i18n('None')]) : '',
      missing: missing.length ? missing.join(', ') : ''
    };
  };

  var clearText = function (text) {
    if (!text) return '';
    var punctRE = /[\u2000-\u206F\u2E00-\u2E7F\\'!"#$%&()*+,\/:;<=>?@\[\]^_`{|}~]/g;
    text = text
      .replace(punctRE, '')
      .replace(/\.(\s|$)/g, ' ')
      .replace(/ - /g, ' ')
      .replace(/\s+/g, ' ');
    text = $.trim(text);
    return text;
  };


  /**
   * Hreflang Checker
   */

  var getHreflangLinks = function () {
    getPageHTML(document.location.href, function (dom, html, error) {
      var htmlRes = [];
      if (!error && dom) {
        var $htmlLinks = $('link[rel=alternate][hreflang]', dom);
        $htmlLinks.map(function (i, link) {
          htmlRes.push(link.href);
        });
      }
      var res = [];
      var $links = $('link[rel=alternate][hreflang]');
      $links.map(function (i, link) {
        var domLink = false;
        if (!error && htmlRes.indexOf(link.href) === -1) domLink = true;
        res.push({ href: link.href, hreflang: link.hreflang, domOnly: domLink });
      });
      var url = document.location.href;
      var canonical = $('link[rel=canonical]')[0];
      if (canonical) url = canonical.href;
      post('hreflang.links', {
        url: url,
        links: res
      });
    });
  };


  /**
   * Robots
   */

  // every <meta name="robots"> and <meta name="googlebot"> tag of the rendered page combined (RobotsDirectives.js)
  var getMetaRobots = function () {
    var values = RobotsDirectives.metaValues(document, 'googlebot');
    var res = RobotsDirectives.merge(values, 'googlebot');
    res.values = values;
    return res;
  };

  var fetchBlob = function (url, fn) {
    const controller = new AbortController();
    const signal = controller.signal;

    setTimeout(() => controller.abort(), 10000);

    fetch(url, {
      method: 'GET',
      signal,
    }).then(response => {
      if (response.status === 200) {
        return response.text();
      } else {
        throw new Error('retry');
      }
    }).then(res => {
      const title = jQuery('head title').text();
      const description = jQuery('head meta[name="description"]').attr('content');
      fn && fn({
        status: "success", data: {
          dom: res,
          title, description
        }
      });
    }).catch(error => {
      fn && fn({ status: "error", message: 'Dom fetch error' });
    });
  }

  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request && request.cmd === "htmlvsdom_page.fetchBlob") {
      fetchBlob(request.blobUrl, sendResponse);
      return true;
    }
    return false;
  });

  const POSH = (function () {
    const posh_state = {
      terms: {
        'description': 'schema:description',
        'title': 'schema:title',
        'describedby': 'wdrs:describedby',
      },
      fbAlt: 'Image may contain:',
      xCardId: 0
    }
  
    const Module = {
      init: function(){
        posh_state.preUrls = {
          "xhv": "http://www.w3.org/1999/xhtml/vocab#",
          "wdrs": "http://www.w3.org/2007/05/powder-s#",
    
          "opltw": "http://www.openlinksw.com/schemas/twitter#",
          "schema": "https://schema.org/",
          "schemavideo": "https://schema.org/VideoObject#",
          "formats": "http://www.w3.org/ns/formats/",
          "geo": "http://www.w3.org/2003/01/geo/wgs84_pos#",
    
          "foaf": "http://xmlns.com/foaf/0.1/",
          "dc": "http://purl.org/dc/elements/1.1/",
          "sioc": "http://rdfs.org/sioc/ns#",
          "rdfs": "http://www.w3.org/2000/01/rdf-schema#",
          "rdf": "http://www.w3.org/1999/02/22-rdf-syntax-ns#",
        };
        posh_state.twcard = {
          "meta@name='twitter:url'": { p: "schema:mainEntityOfPage", o: "iri:content" },
          "meta@name='og:url'": { p: "schema:mainEntityOfPage", o: "iri:content" },
          "meta@property='og:url'": { p: "schema:mainEntityOfPage", o: "iri:content" },
    
          "meta@name='twitter:player:stream'": { p: "schemavideo:embedUrl", o: "iri:content" },
    
          "meta@name='twitter:player'": { p: "schemavideo:embedUrl", o: "iri:content" },
    
          "meta@name='twitter:player:stream:'": { p: "formats:media_type", o: "val:content" },
    
          "meta@name='twitter:url'": { p: "schema:mainEntityOfPage", o: "iri:content" },
    
          "meta@name='twitter:title'": [{ p: "schema:title", o: "val:content" }, { p: "schema:name", o: "val:content" }],
          "meta@name='og:title'": [{ p: "schema:title", o: "val:content" }, { p: "schema:name", o: "val:content" }],
          "meta@property='og:title'": [{ p: "schema:title", o: "val:content" }, { p: "schema:name", o: "val:content" }],
    
          "meta@name='twitter:description'": { p: "schema:description", o: "val:content" },
          "meta@name='og:description'": { p: "schema:description", o: "val:content" },
          "meta@property='og:description'": { p: "schema:description", o: "val:content" },
    
          "meta@name='twitter:image'": { p: "schema:image", o: "iri:content" },
          "meta@name='og:image'": { p: "schema:image", o: "iri:content" },
          "meta@property='og:image'": { p: "schema:image", o: "iri:content" },
    
    
          "meta@name='twitter:site'": { p: "schema:url", o: "iri:content" },
          "meta@name='twitter:site'@": { p: "schema:author", o: "cmd:content", cmd: Module.xOwnFix },
    
          "meta@name='twitter:site:id'": { p: "opltw:id", o: "content" },
    
          "meta@name='twitter:creator'": { p: "schema:author", o: "cmd:content", cmd: Module.xOwnFix },
    
          "meta@name='twitter:creator:id'": { p: "schema:author", o: "cmd:content", cmd: Module.xOwnFix },
        };
      },
      retriveData: function (_uri) {
        const links = {};
        let triples = "";
        let xCard = false;
        const url = new URL(_uri);
        const baseOrigin = url.origin;
        const baseURL = new URL(_uri);
        let basePath = '';
  
        baseURL.search = '';
        baseURL.hash = ''
  
        if (_uri.lastIndexOf('.') != -1) {
          var path = baseURL.pathname;
          if (path[path.length - 1] !== '/')
            baseURL.pathname += '/';
        }
  
        basePath = baseURL.href;
  
        function convertNodeToUriString(n) {
          if (n.length == 0) {
            return "<#this>";
          }
          else if (n.startsWith("http://")
            || n.startsWith("https://")
            || n.startsWith("mailto:")
          ) {
            return "<" + n + ">";
          }
          else if (n.startsWith("#")) {
            return "<" + encodeURI(n) + ">";
          }
          else if (n.lastIndexOf(":") != -1) {
              return "xhv:" + Helpers.fixedEncodeURIComponent(decodeURIComponent(n));
          }
          else {
            var s = posh_state.terms[n];
            if (s)
              return s;
            return "xhv:" + Helpers.fixedEncodeURIComponent(decodeURIComponent(n));
          }
        }
  
        function addTrivish_s(s, p, o, isObjectLiteral) {
          var ttl = "";
          var qv = '"';
  
          if (o.indexOf("\n") != -1 || o.indexOf("\r") != -1) {
            qv = "'''";
            o = o.replace(/\\/g, '\\\\').replace(/\"/g, "\\\"");
          } else {
            o = o.replace(/\\/g, '\\\\').replace(/\'/g, "''").replace(/\"/g, "\\\"");
          }
  
          ttl += convertNodeToUriString(s) + " " + convertNodeToUriString(p) + " ";
  
          if (isObjectLiteral) {
            ttl += qv + o + qv;
          }
          else {
            if (o === "<>" || o === "<#this>")
              ttl += o;
            else if (o.startsWith("http://")
              || o.startsWith("https://")
              || o.startsWith("mailto:")
            )
              ttl += "<" + o + ">";
            else if (o.startsWith("#"))
              ttl += "<" + encodeURI(o) + ">";
            else if (o.lastIndexOf(":") != -1) {
                ttl += qv + o + qv;
            }
            else
              ttl += qv + o + qv;
          }
  
          ttl += " .\n";
          return ttl;
        }
  
        function addTrivish(s, p, o, isObjectLiteral) {
          var s = addTrivish_s(s, p, o, isObjectLiteral);
          triples += s;
        }
  
        function xCardHandler() {
          var cardType = "SummaryCard";
          var triples = "";
          var elements = $("head link, meta[name='twitter:card']");
  
          if (elements.length > 0) {
            var content = elements[0].getAttribute("content");
            if (content === "player") {
              cardType = "PlayerCard";
            } else if (content === "photo") {
              cardType = "PhotoCard";
            }
          }
  
          for (var cardProperty of ["twitter:", "og:", "og:"]) {
            var entity = "#TwitterCard" + (posh_state.xCardId > 0 ? "_" + posh_state.xCardId : "");
            var ttl = xCardHandlerFor(entity, "head meta[name^='" + cardProperty + "']");
  
            if (ttl.length > 0) {
              posh_state.xCardId++;
              addTrivish("#this", "rdf:about", entity);
              addTrivish(entity, "rdf:type", "opltw:" + cardType);
              addTrivish(entity, "schema:url", "<>");
              triples += ttl;
            }
          }
        }
  
        function xCardHandlerFor(entity, mask) {
          var ttl = "";
          $(mask).each(function (i, el) {
            try {
              var name = el.getAttribute("name");
              var content = el.getAttribute("content");
              var property = el.getAttribute("property");
  
              var val = null;
              var add_dog = (content && content.startsWith("@")) ? "@" : "";
  
              if (name) {
                if (add_dog.length > 0)
                  val = posh_state.twcard["meta@name='" + name + "'" + add_dog];
                if (!val)
                  val = posh_state.twcard["meta@name='" + name + "'"];
              }
              else {
                if (add_dog.length > 0)
                  val = posh_state.twcard["meta@property='" + property + "'" + add_dog];
                if (!val)
                  val = posh_state.twcard["meta@property='" + property + "'"];
              }
  
              if (val) {
                var op_lst = $.isArray(val) ? val : [val];
  
                for (var i = 0; i < op_lst.length; i++) {
                  var op = op_lst[i];
                  if (op) {
                    if (!op.cmd) {
                      if (op.o === "iri:content")
                        ttl += addTrivish_s(entity, op.p, content);
                      else if (op.o === "val:content")
                        ttl += addTrivish_s(entity, op.p, content);
                      else
                        ttl += addTrivish_s(entity, op.p, content);
                    } else {
                      //command exec
                      ttl += addTrivish_s(entity, op.p, op.cmd(content));
                    }
                  }
                }
              }
            } catch (e) {
              console.log(e);
            }
          });
          return ttl;
        }
  
        function fix_href(n) {
          if (n.length == 0) {
            return n;
          }
          else if (n.startsWith("http://")
            || n.startsWith("https://")
            || n.startsWith("mailto:")
          ) {
            return n;
          }
          else if (n.startsWith("#")) {
            var u = new URL(_uri);
            u.hash = n;
            return u.toString();
          }
          else if (n.startsWith("/")) {
            return baseOrigin + n;
          }
          else {
            return basePath + n;
          }
        }
  
        function url_hash(href, hash) {
          if (href == _uri)
            return hash;
  
          var u = new URL(href);
          u.hash = hash;
          return u.toString();
        }
  
        //      $("head link,meta[name],meta[property]").each(function(i, el){
        $("head link,meta[name],title").each(function (i, el) {
          try {
            if (el.localName === "title") {
              addTrivish("#this", "title", el.textContent, true);
            }
            else if (el.localName === "link") {
              var rev = el.getAttribute("rev");
              var rel = el.getAttribute("rel");
              var href = el.href;
              var type = el.type;
  
              if (href && rel && type && rel === "alternate") {
                links[href] = type;
              }
  
              if (rel && href) {
                href = fix_href(href);
                var title = el.getAttribute("title");
                addTrivish("#this", rel, href);
                addTrivish(url_hash(href, "#this"), "rdf:type", "schema:CreativeWork");
                if (title)
                  addTrivish(url_hash(href, "#this"), "schema:name", title);
                if (type)
                  addTrivish(url_hash(href, "#this"), "schema:fileFormat", type);
              }
              else if (rev && href) {
                href = fix_href(href);
                addTrivish(href, rev, "<#this>")
              }
            }
            else if (el.localName === "meta") {
              var name = el.getAttribute("name");
              var content = el.getAttribute("content");
  
              if (name && name.startsWith("twitter:")) {
                if (!xCard) {
                  xCard = true;
                  xCardHandler();
                }
              }
              else if (name && content) {
                addTrivish("#this", name, content);
              }
  
            }
          } catch (e) {
            console.log(e);
          }
        });
  
        $("img[alt^='" + posh_state.fbAlt + "']").each(function (i, el) {
          var src = el.getAttribute("src");
          var alt = el.getAttribute("alt");
  
          addTrivish(url_hash(src, "#this"), "rdf:type", "schema:ImageObject");
          addTrivish(url_hash(src, "#this"), "schema:mainEntityOfPage", src);
          addTrivish(url_hash(src, "#this"), "schema:name", " " + src, true);
          addTrivish(url_hash(src, "#this"), "schema:description", alt.substring(posh_state.fbAlt.length));
          addTrivish(url_hash(src, "#this"), "schema:url", src);
        });
  
  
        var s = "";
        $.each(posh_state.preUrls, function (pref, link_url) {
          s += "@prefix " + pref + ": <" + link_url + "> .\n";
          return true;
        });
  
        return {
          triples: (triples.length > 0) ? s + triples : triples,
          links
        };
      },
      xOwnFix(content) {
        var o = "";
        var p = content.indexOf("@");
  
        if (p != -1)
          o += content.substring(p + 1);
  
        return "https://twitter.com/" + o + "#this";
      }
    }
  
    Module.init();
  
    return {
      retriveData: Module.retriveData
    };
  })();  

  function getSelection(el, win) {
    win = win || window;
    var doc = win.document, sel, range, prevRange, selString;

    if (win.getSelection && doc.createRange) {
      sel = win.getSelection();
      if (sel.rangeCount) {
        prevRange = sel.getRangeAt(0);
      }
      range = doc.createRange();
      range.selectNodeContents(el);
      sel.removeAllRanges();
      sel.addRange(range);
      selString = sel.toString();
      sel.removeAllRanges();
      prevRange && sel.addRange(prevRange);
    }
    else if (doc.body.createTextRange) {
      range = doc.body.createTextRange();
      range.moveToElementText(el);
      range.select();
    }
    return selString;
  }

  function nanoDataFix(s) {
    s = s.replace(/\xe2\x80\x9c/g, '"')
      .replace(/\xe2\x80\x9d/g, '"')
      .replace(/\xc3\xa2\xc2\x80\xc2\x9c/g, '"')
      .replace(/\xc3\xa2\xc2\x80\xc2\x9d/g, '"')
      .replace(/\u00a0/g, " ")
      .replace(/\u009d/g, " ")
      .replace(/\u0080/g, " ")
      .replace(/\u202F/g, " ")
      .replace(/\u2009/g, " ")
      .replace(/\u2007/g, " ")
      .replace(/\u200B/g, "")
      .replace(/\u200D/g, "")
      .replace(/\u200C/g, "")
      .replace(/\uFEFF/g, "")
      .replace(/\u201A/g, "'")
      .replace(/\u2018/g, "'")
      .replace(/\u2019/g, "'")
      .replace(/\u2039/g, "'")
      .replace(/\u203A/g, "'")
      .replace(/\u201C/g, '"')
      .replace(/\u201D/g, '"')
      .replace(/\u201E/g, '"')
      .replace(/\u00BB/g, '"')
      .replace(/\u00AB/g, '"');
    return s;
  }

  function gatherNanotation() {
    var eoln = /(?:\r\n)|(?:\n)|(?:\r)/g;
    var comment = /^ *#/;
    var documentText = [];
    var ret = { ttl: [], ttl_curly: [], jsonld: [], json: [], jsonl: [], rdf: [], csv: [], md: [] };

    function isWhitespace(c) {
      var cc = c.charCodeAt(0);
      if ((cc >= 0x0009 && cc <= 0x000D) ||
        (cc == 0x0020) ||
        (cc == 0x0085) ||
        (cc == 0x00A0)) {
        return true;
      }
      return false;
    }

    function dropComments(str) {
      if (str.length > 0) {
        var s_split = str.split(eoln);
        var v = [];
        s_split.forEach(function (item, i, arr) {
          if (!comment.test(item))
            v.push(item);
        });

        return v.join('\n');
      }
      else
        return str;
    }

    var txt = document.body.innerText;

    if (txt === undefined || (txt !== null && txt.length == 0))
      txt = getSelection(document.body, window);

    if (txt && txt.length > 0)
      documentText.push(txt);

    for (var i = 0; i < documentText.length; i++) {

      txt = documentText[i];
      if (txt) {

        var s_doc = nanoDataFix(txt);

        while (true) {
          var ndata = Constants.rgxTtlNano.exec(s_doc);
          if (ndata == null)
            break;

          var str = ndata[3];
          if (str.length > 0)
            ret.ttl.push(dropComments(str));
        }

        var j = 0;
        var inCurly = 0;
        var str = "";
        while (j < s_doc.length) {
          var ch = s_doc[j++];
          if (ch == '"') {
            var rc = s_doc.indexOf(ch, j);
            if (rc == -1)
              break;
            if (inCurly > 0)
              str += s_doc.substring(j - 1, rc + 1);
            j = rc + 1;
          }
          else if (ch == '{') {
            inCurly++;
          }
          else if (ch == '}') {
            inCurly--;
            ret.ttl_curly.push(dropComments(str));
            str = "";
          }
          else if (inCurly > 0) {
            str += ch;
          }
        }

        while (true) {
          var ndata = Constants.rgxJsonldNano.exec(s_doc);
          if (ndata == null)
            break;

          var str = ndata[2];
          if (str.length > 0) {
            var add = false;
            for (var c = 0; c < str.length; c++) {
              add = str[c] === "{" ? true : false;
              if (add)
                break;
              if (!isWhitespace(str[c]))
                break;
            }

            if (add)
              ret.jsonld.push(str);
          }
        }

        while (true) {
          var ndata = Constants.rgxRdfNano.exec(s_doc);
          if (ndata == null)
            break;

          var str = ndata[3];
          if (str.length > 0) {
            ret.rdf.push(str);
          }
        }

        while (true) {
          var ndata = Constants.rgxJsonNano.exec(s_doc);
          if (ndata == null)
            break;

          var str = ndata[2];
          if (str.length > 0) {
            var add = false;
            for (var c = 0; c < str.length; c++) {
              add = (str[c] === "{" || str[c] === "[") ? true : false;
              if (add)
                break;
              if (!isWhitespace(str[c]))
                break;
            }

            if (add)
              ret.json.push(str);
          }
        }

        while (true) {
          var ndata = Constants.rgxJsonlNano.exec(s_doc);
          if (ndata == null)
            break;

          var str = ndata[2];
          if (str.length > 0) {
            var add = false;
            for (var c = 0; c < str.length; c++) {
              add = (str[c] === "{" || str[c] === "[") ? true : false;
              if (add)
                break;
              if (!isWhitespace(str[c]))
                break;
            }

            if (add)
              ret.jsonl.push(str);
          }
        }
      }
    }

    if (ret.ttl.length > 0 || ret.ttl_curly.length > 0 || ret.jsonld.length > 0
      || ret.rdf.length > 0 || ret.json.length > 0 || ret.jsonl.length > 0)
      return { exists: true, data: ret };
    else
      return { exists: false, data: { ttl: [], ttl_curly: [], jsonld: [], json: [], jsonl: [], rdf: [] } };
  }

  function gatherNanotation2(_nano) {
    let closestPre, closestCode;

    const lst = document.querySelectorAll('div#__next main pre select#code_type option:checked');
    for (var el of lst) {
      var el_type = el.id;

      if (el_type === 'turtle') {
        closestPre = el.closest('pre');
        if (closestPre) {
          closestCode = closestPre.querySelector('code');
          if (closestCode) {
            _nano.exists = true;
            _nano.data.ttl.push(closestCode.textContent);
          }
        }
      }
      else if (el_type === 'jsonld') {
        closestPre = el.closest('pre');
        if (closestPre) {
          closestCode = closestPre.querySelector('code');
          if (closestCode) {
            _nano.exists = true;
            _nano.data.jsonld.push(closestCode.textContent);
          }
        }
      }
      else if (el_type === 'json') {
        closestPre = el.closest('pre');
        if (closestPre) {
          closestCode = closestPre.querySelector('code');
          if (closestCode) {
            _nano.exists = true;
            _nano.data.json.push(closestCode.textContent);
          }
        }
      }
      else if (el_type === 'csv') {
        closestPre = el.closest('pre');
        if (closestPre) {
          closestCode = closestPre.querySelector('code');
          if (closestCode) {
            _nano.exists = true;
            _nano.data.csv.push(closestCode.textContent);
          }
        }
      }
      else if (el_type === 'rdfxml') {
        closestPre = el.closest('pre');
        if (closestPre) {
          closestCode = closestPre.querySelector('code');
          if (closestCode) {
            _nano.exists = true;
            _nano.data.rdf.push(closestCode.textContent);
          }
        }
      }
      else if (el_type === 'markdown') {
        closestPre = el.closest('pre');
        if (closestPre) {
          closestCode = closestPre.querySelector('code');
          if (closestCode) {
            _nano.exists = true;
            _nano.data.md.push(closestCode.textContent);
          }
        }
      }
    }

    return _nano;
  }

  function gatherDocumentData() {
    try {
      if (!state.posh_Data) {
        try {
          state['posh_Data'] = POSH.retriveData(document.location.href);
        } catch (e) {
          console.log("ASD_STATUS:" + e);
        }
      }

      try {
        GreenTurtle.attach(document);
        state['rdfaSubjects'] = document.data.getSubjects();
      } catch (e) {
        console.log("ASD_STATUS:" + e);
      }

      state['json_ld_Text'] = null;
      var all = document.getElementsByTagName("script");
      for (var i = 0; i < all.length; i++) {
        if (all[i].hasAttribute('type')
          && all[i].getAttribute('type') == "application/ld+json") {
          var htmlText = all[i].innerHTML;
          if (state.json_ld_Text == null)
            state.json_ld_Text = [];

          htmlText = htmlText.replace("//<![CDATA[", "").replace("//]]>", "");
          htmlText = htmlText.replace("<![CDATA[", "").replace("]]>", "");
          if (htmlText.length > 0)
            state.json_ld_Text.push(htmlText);
        }
      }

      // console.log(state.json_ld_Text);

      state['turtle_Text'] = null;
      for (var i = 0; i < all.length; i++) {
        if (all[i].hasAttribute('type')
          && (all[i].getAttribute('type') == "text/turtle"
            || all[i].getAttribute('type') === "application/turtle")) {
          var htmlText = all[i].innerHTML;
          if (state.turtle_Text == null)
            state.turtle_Text = [];

          htmlText = htmlText.replace("//<![CDATA[", "").replace("//]]>", "");
          htmlText = htmlText.replace("<![CDATA[", "").replace("]]>", "");
          if (htmlText.length > 0)
            state.turtle_Text.push(htmlText);
        }
      }

      state['rdf_Text'] = null;
      for (var i = 0; i < all.length; i++) {
        if (all[i].hasAttribute('type')
          && all[i].getAttribute('type') == "application/rdf+xml") {
          var htmlText = all[i].innerHTML;
          if (state.rdf_Text == null)
            state.rdf_Text = [];

          htmlText = htmlText.replace("//<![CDATA[", "").replace("//]]>", "");
          htmlText = htmlText.replace("<![CDATA[", "").replace("]]>", "");
          if (htmlText.length > 0)
            state.rdf_Text.push(htmlText);
        }
      }

      var ret = gatherNanotation();
      state.nano = ret.data;

      if (location.href.startsWith('https://chat.openai.com') || location.href.startsWith('https://chatgpt.com')) {
        ret = gatherNanotation2(ret);
        state.nano = ret.data;
      }

    } catch (e) {
      console.log("ASD_STATUS:" + e);
    }
  }

  function normalizeIri(n) {
    return (n && n.substr(0, 2) === '_:') ? n : "<" + n + ">";
  }


  function normalizeNodeList(list) {
    var s = "";
    for (var i = 0; i < list.length; i++) {
      if (i > 0)
        s += "\n";
      if (list[i].innerHTML)
        s += list[i].innerHTML;
      else
        s += list[i].textContent;
    }
    return s;
  }

  function get_rdfa_data() {
    var escape = /["\\\t\n\r\b\f\u0000-\u0019\ud800-\udbff]/;
    var escapeAll = /["\\\t\n\r\b\f\u0000-\u0019]|[\ud800-\udbff][\udc00-\udfff]/g;
    var escapeReplacements = {
      '\\': '\\\\', '"': '\\"', '\t': '\\t',
      '\n': '\\n', '\r': '\\r', '\b': '\\b', '\f': '\\f'
    };

    function fmt(value) {
      function characterReplacer(character) {
        var result = escapeReplacements[character];
        if (result === undefined) {
          if (character.length === 1) {
            result = character.charCodeAt(0).toString(16);
            result = '\\u0000'.substr(0, 6 - result.length) + result;
          }
          else {
            result = ((character.charCodeAt(0) - 0xD800) * 0x400 +
              character.charCodeAt(1) + 0x2400).toString(16);
            result = '\\U00000000'.substr(0, 10 - result.length) + result;
          }
        }
        return result;
      }

      if (escape.test(value))
        value = value.replace(escapeAll, characterReplacer);

      return value;
    }


    var rdfa = null;
    var rdfaTtl = null;
    if (state.rdfaSubjects != null && state.rdfaSubjects.length > 0) {
      rdfa = [];
      rdfaTtl = "";

      for (var i = 0; i < state.rdfaSubjects.length; i++) {
        var s_triple = " " + normalizeIri(fmt(state.rdfaSubjects[i]));
        var p_triple;
        var o_triple;
        var s = { s: state.rdfaSubjects[i], n: i + 1 };
        rdfa.push(s);
        var plist = document.data.getProperties(state.rdfaSubjects[i]);
        s.props = new Object();

        for (var j = 0; j < plist.length; j++) {
          var prop = plist[j];

          var p = s.props[prop];
          if (p === undefined)
            s.props[prop] = [];

          p = s.props[prop];
          p_triple = " " + normalizeIri(fmt(prop));

          var vlist = document.data.getObjects(state.rdfaSubjects[i], plist[j]);
          for (var z = 0; z < vlist.length; z++) {
            var v = vlist[z];
            if (v.type === "http://www.w3.org/1999/02/22-rdf-syntax-ns#object") {
              p.push({ "iri": String(v.value) });
              o_triple = " " + normalizeIri(fmt(v.value));
            }
            else if (v.type === "http://www.w3.org/1999/02/22-rdf-syntax-ns#PlainLiteral") {
              var v_val = null;

              if (v.value instanceof NodeList)
                v_val = normalizeNodeList(v.value);
              else
                v_val = v.value != null ? String(v.value) : null;

              var v_lang = v.language != null ? String(v.language) : null;
              p.push({ value: v_val, type: null, lang: v_lang });
              o_triple = ' "' + fmt(v_val) + '"';
              if (v_lang != null)
                o_triple += '@' + v_lang;
            }
            else {
              var v_val = null;

              if (v.value instanceof NodeList)
                v_val = normalizeNodeList(v.value);
              else
                v_val = v.value != null ? String(v.value) : null;

              var v_lang = v.language != null ? String(v.language) : null;
              var v_type = v.type != null ? String(v.type) : null;
              p.push({ value: v_val, type: v_type, lang: v_lang });
              o_triple = ' "' + fmt(v_val) + '"';
              if (v_lang != null)
                o_triple += '@' + v_lang;
              else if (v_type != null)
                o_triple += '^^<' + v_type + ">";
            }
            rdfaTtl += s_triple + p_triple + o_triple + " .\n";
          }
        }
      }
    }

    return { data: rdfa, ttl: rdfaTtl };
  }

  function captureAndSendDocData() {
    var data_exists = false;
    var docData = {
      doc_URL: document.location.href,
      jsonld: { text: null },
      json: { text: null },
      rdfa: { data: null, ttl: null },
      rdf: { text: null },
      turtle: { text: null },
      ttl_nano: { text: null },
      ttl_curly_nano: { text: null },
      jsonld_nano: { text: null },
      json_nano: { text: null },
      jsonl_nano: { text: null },
      rdf_nano: { text: null },
      posh: { text: null }
    };

    var rdfa = get_rdfa_data();

    docData.jsonld.text = state.json_ld_Text;
    docData.turtle.text = state.turtle_Text;
    docData.rdf.text = state.rdf_Text;
    docData.rdfa.data = rdfa.data;
    docData.rdfa.ttl = rdfa.ttl;
    docData.posh.text = state.posh_Data.triples;
    docData.posh.links = state.posh_Data.links;

    docData.ttl_nano.text = state.nano.ttl;
    docData.ttl_curly_nano.text = state.nano.ttl_curly;
    docData.jsonld_nano.text = state.nano.jsonld;
    docData.json_nano.text = state.nano.json;
    docData.jsonl_nano.text = state.nano.jsonl;
    docData.rdf_nano.text = state.nano.rdf;

    var list = document.querySelectorAll('a[href$=".rss"]');

    docData.posh.dlinks = { rss: [] };

    for (var v of list) {
      var uri = decodeURIComponent(v.href);
      var i = 0;
      var p;

      if ((p = uri.lastIndexOf('https://')) > i)
        i = p;
      if ((p = uri.lastIndexOf('http://')) > i)
        i = p;

      if (i > 0)
        uri = uri.substring(i);

      docData.posh.dlinks.rss.push(uri);
    }


    if (
      (state.json_ld_Text && state.json_ld_Text.length > 0)
      || (state.turtle_Text && state.turtle_Text.length > 0)
      || (state.rdf_Text && state.rdf_Text.length > 0)
      || (rdfa.data && rdfa.data.length > 0)
      || (state.nano.ttl && state.nano.ttl.length > 0)
      || (state.nano.ttl_curly && state.nano.ttl_curly.length > 0)
      || (state.nano.jsonld && state.nano.jsonld.length > 0)
      || (state.nano.json && state.nano.json.length > 0)
      || (state.nano.jsonl && state.nano.jsonl.length > 0)
      || (state.nano.rdf && state.nano.rdf.length > 0)
      || (state.posh_Data && state.posh_Data.triples.length > 0)
      || (state.posh_Data && state.posh_Data.links.length > 0)
    )
      data_exists = true;

    chrome.runtime.sendMessage({
      property: "doc_data",
      data: JSON.stringify(docData, undefined, 2),
      is_data_exists: data_exists
    });
  }

  // the RDFa and N3 parsers are injected on demand (App.js inject.rdf), not with the sidebar
  function ensureRdfLibs(cb) {
    if (typeof GreenTurtle !== 'undefined') { cb(); return; }
    try {
      chrome.runtime.sendMessage({ cmd: 'inject.rdf' }, function () {
        void chrome.runtime.lastError;
        cb();
      });
    } catch (e) { cb(); }
  }

  function reqDocData(sendResponse) {
    ensureRdfLibs(function () {
      gatherDocumentData();
      captureAndSendDocData();
      if (sendResponse) sendResponse({ ping: true });
    });
  }

  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request && request.cmd === "analyze_structured_data_page.gatherDocData") {
      reqDocData(sendResponse);
      return true;
    }
    return false;
  });


  return {
    init: init,
    onMessage: onMessage
  };

})();
