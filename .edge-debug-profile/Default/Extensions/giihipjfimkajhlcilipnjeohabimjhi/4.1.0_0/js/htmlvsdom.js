(function () {

  const i18n = chrome.i18n.getMessage.bind(chrome);
  const $sourceCols = $(".source-col");
  const $filterCheckbox = $('.filter-checkbox');
  const $main = $('#main');
  const $seo_primary_tags_section = $('#seo_primary_tags_section');
  const $copyBtns = $('.copy-btn', $main);
  const $sourceTables = $('table', $main);
  const $htmlCode = $('#html-code', $main);
  const $domCode = $('#dom-code', $main);
  const $diffCode = $('#diff-code', $main);
  const $tableTh = $('.table-th', $main);
  const $siteUrl = $('#site-url');
  const $siteUrlLink = $('#site-url-link');
  const $htmlLoader = $('#html-loader');
  const $domLoader = $('#dom-loader');
  const $diffLoader = $('#diff-loader');
  const $currentCount = $('#current-count');
  const $scrollToTop = $('#scroll_to_top');
  const $titleWrapper = $('#titleWrapper');
  const $descriptionWrapper = $('#descriptionWrapper');
  const $headingsWrapper = $('#headingsWrapper');
  const $showAllHeadingsBtn = $('#showAllHeadingsBtn');
  const $showFewHeadingsBtn = $('#showFewHeadingsBtn');

  const sminWorker = new Worker('/js/sminWorker.js');
  const currentUrl = new URL(window.location.href);

  const state = {
    tabID: currentUrl.searchParams.get("tabID"),
    isCurrentUrl: false,
    docTypeNode: '',
    htmlRes: '',
    domRes: '',
    htmlURL: '',
    diffNodes: [],
    diffNodesPosList: [],
    primaryTags: {},
  }

  const compareConstants = {
    same: 'same',
    different: 'different'
  }

  // page-derived text (title, description, headings) is shown as text, never as markup
  const esc = Helpers.encodeHtmlEntities;

  const beautifyConfig = {
    "indent_size": "1",
    "indent_char": "\t",
    "max_preserve_newlines": "-1",
    "preserve_newlines": false,
    "keep_array_indentation": false,
    "break_chained_methods": false,
    "indent_scripts": "normal",
    "brace_style": "collapse",
    "space_before_conditional": true,
    "unescape_strings": false,
    "jslint_happy": false,
    "end_with_newline": false,
    "wrap_line_length": "0",
    "indent_inner_html": true,
    "comma_first": false,
    "e4x": false
  };

  const init = function () {
    Localize.init();
    getStorageSettings();
    initUI();
    getSources();
    bindEvents();
  };

  function getStorageSettings() {
    chrome.storage.local.get({
      activeHtmlFilter: true,
      activeDomFilter: true,
      activeDiffFilter: true
    }, function (items) {
      $filterCheckbox[0].checked = items.activeHtmlFilter;
      $filterCheckbox[1].checked = items.activeDomFilter;
      $filterCheckbox[2].checked = items.activeDiffFilter;
      filterSourceCols();
    });
  }

  function bindEvents() {
    $filterCheckbox.on('change', filterSourceCols);
    $copyBtns.eq(0).on('click', function () { onCopy($htmlCode[0], this) });
    $copyBtns.eq(1).on('click', function () { onCopy($domCode[0], this) });
    $copyBtns.eq(2).on('click', function () { onCopy($diffCode[0], this) });
    $scrollToTop.on('click', function () { window.scrollTo(0, 0); });
    $siteUrl.on('click', currentUrlHandler);
    $showAllHeadingsBtn.on('click', onShowAllHeadingsBtn);
    $showFewHeadingsBtn.on('click', onShowFewHeadingsBtn);
    window.onscroll = onScroll;
  }

  const initUI = function () {
    SmTips.init();
    $('#version-foot').text('SEO Minion ' + chrome.runtime.getManifest().version);
  };

  function getSources() {
    chrome.tabs.get(parseInt(state.tabID), function (tab) {

      if (chrome.runtime.lastError) {
        console.log(i18n('OriginalTabClosedError'));
        return
      }

      state.htmlURL = tab.url;
      document.title = 'SEO Minion: ' + state.htmlURL.substring(0, 150);
      $siteUrl.text(state.htmlURL);
      $siteUrlLink.attr('href', state.htmlURL);

      const docTypeKey = `SEOM_DOC_TYPE_${state.tabID}`;
      const blobKey = `SEOM_${state.tabID}`;

      chrome.storage.local.get(docTypeKey, function (result) {
        state.docTypeNode = result[docTypeKey];
      });

      chrome.storage.local.get(blobKey, function (result) {
        const blobUrl = result[blobKey];
        fetchDom(tab.id, blobUrl);
        // fetchCode(blobUrl, 'dom');
        // fetchCode(state.htmlURL, 'html');
      });
    });
  }

  function storeToLocal() {
    chrome.storage.local.set({
      activeHtmlFilter: $filterCheckbox[0].checked,
      activeDomFilter: $filterCheckbox[1].checked,
      activeDiffFilter: $filterCheckbox[2].checked
    });
  }

  function retryAjax() {
    $('#ajax_retry').off('click').on('click', function (e) {
      e.preventDefault();
      // fetchCode(state.htmlURL, 'html');
      fetchHtml(state.htmlURL, 'html');
    });
  }

  function getDiffNodesPosList() {
    if (typeof state.diffNodes == "undefined") {
      return;
    }

    state.diffNodesPosList = [];

    for (let i = 0; i < state.diffNodes.length; i++) {
      state.diffNodesPosList.push(state.diffNodes[i].getBoundingClientRect().top);
    }
  }

  function filterSourceCols() {

    storeToLocal();

    let isFilter = false;

    if ($('.toggler[type=checkbox]:checked').length) {
      isFilter = true;
    }

    $('#filter-empty').html(isFilter ? '' : i18n('NoFilterSelected'));

    $filterCheckbox.each(function (i) {
      if (this.checked) {
        $sourceCols.eq(i).css('display', '');
      } else {
        $sourceCols.eq(i).css('display', 'none');
      }
    });
    getDiffNodesPosList();
  }

  function currentUrlHandler() {
    if (state.isCurrentUrl == false) {
      $siteUrl.addClass('site-url-show');
      state.isCurrentUrl = true;
    } else {
      $siteUrl.removeClass('site-url-show');
      state.isCurrentUrl = false;
    }
  }

  function onCopy(el, buttonClicked) {
    const range = document.createRange();
    const sel = window.getSelection();
    sel.removeAllRanges();
    range.selectNodeContents(el);
    sel.addRange(range);
    document.execCommand('copy');
    sel.removeAllRanges();
    buttonClicked.innerHTML = i18n('Copied');
    setTimeout(function () {
      buttonClicked.innerHTML = i18n('Copy');
    }, 1400);
  }

  function getMainTop(ele) {
    return ele.getBoundingClientRect().top;
  }

  function onScroll() {

    if (window.pageYOffset >= state.headTop + $seo_primary_tags_section.height() + 50) {
      $tableTh.addClass('pos-fix');
      $main.addClass('table-margin-fix');
    } else {
      $tableTh.removeClass('pos-fix');
      $main.removeClass('table-margin-fix');
    }

    let count = 0;
    for (let i = 0; i < state.diffNodesPosList.length; i++) {
      if (window.pageYOffset + 43 >= state.diffNodesPosList[i]) {
        count++;
        $currentCount.html(count);
      } else {
        $currentCount.html(count);
        count = 0;
        break;
      }
    }

    if (window.pageYOffset >= 800) {
      $scrollToTop.css('display', 'block');
    } else {
      $scrollToTop.css('display', 'none');
    }
  };

  function onShowFewHeadingsBtn(e) {
    e.preventDefault();
    $showAllHeadingsBtn.show();
    $showFewHeadingsBtn.hide();
    $headingsWrapper.html('');
    showHeadings(0, 2);
    $('html, body').animate({
      scrollTop: 0
    }, 50);
  }
  function onShowAllHeadingsBtn(e) {
    e.preventDefault();
    const end = state.primaryTags.dom.hList.length
    $showFewHeadingsBtn.show();
    $showAllHeadingsBtn.hide();
    showHeadings(2, end);
  }
  function showHeadings(start, end) {
    state['headings_compare_status'] = compareConstants.same;
    $headingsWrapper.html('');
    state.output.forEach((o, i) => {
      const isSame = (o.status === compareConstants.same);
      if (!isSame) {
        state.headings_compare_status = compareConstants.different;
      }
      if (i < end) {
        $headingsWrapper.append(`
          <div class="row">
            <div class="col-3">
              <div class="cell_head ${isSame ? compareConstants.same : compareConstants.different}">${o.a ? o.a.tag : o.b.tag}</div>
            </div>
            <div class="col-47 html_col">
              <div class="cell html_cell">${esc(o.a ? o.a.text : '')}</div>
            </div>
            <div class="col-50 dom_col">
              <div class="cell dom_cell">${esc(o.b ? o.b.text : '')}</div>
            </div>
          </div>
        `);
      }
    });
    $('#headings_compare_status').addClass(state.headings_compare_status).text(i18n(state.headings_compare_status));
  }

  function findElement(arr, tag, text) {
    for (let i = 0; i < arr.length; i++) {
      if (arr[i].tag === tag && arr[i].text === text) {
        return arr[i];
      }
    }
    return null;
  }

  function matchResult(a, b, uID) {
    let result = [];
    let isExist = false;
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      const aElement = a[i];
      const bElement = b[i];

      if (aElement && bElement && (aElement.tag === bElement.tag && aElement.text === bElement.text)) {
        isExist = result.some((r) => {
          return r.a && r.b && (r.a.state === aElement[uID]) && (r.b.state === bElement[uID])
        });
        if (!isExist) {
          aElement["state"] = aElement[uID];
          bElement["state"] = bElement[uID];
          result.push({
            'a': aElement,
            'b': bElement,
            'status': 'same'
          });
        }
      } else {
        const bMatchedEle = aElement ? findElement(b, aElement.tag, aElement.text) : null;
        if (bMatchedEle) {
          isExist = result.some((r) => {
            return r.a && r.b && (r.a.state === aElement[uID]) && (r.b.state === bMatchedEle[uID])
          });
          if (!isExist) {
            aElement["state"] = aElement[uID];
            bMatchedEle["state"] = bMatchedEle[uID];
            result.push({
              'a': aElement,
              'b': bMatchedEle,
              'status': 'same'
            });
          }
        } else if (aElement && bElement && aElement.tag === bElement.tag && aElement.text !== bElement.text) {
          isExist = result.some((r) => {
            return r.a && r.b && (r.a.state === aElement[uID]) && (r.b.state === bElement[uID])
          });
          if (!isExist) {
            aElement["state"] = aElement[uID];
            bElement["state"] = bElement[uID];
            result.push({
              'a': aElement,
              'b': bElement,
              'status': 'different'
            });
          }
        } else if (aElement) {
          isExist = result.some((r) => {
            return r.a && (r.a.state === aElement[uID]);
          });
          if (!isExist) {
            aElement["state"] = aElement[uID];
            result.push({
              'a': aElement,
              'status': 'different'
            });
          }
        }
        const aMatchedEle = bElement ? findElement(a, bElement.tag, bElement.text) : null;
        if (aMatchedEle && bElement) {
          isExist = result.some((r) => {
            return r.a && r.b && (r.a.state === aMatchedEle[uID]) && (r.b.state === bElement[uID])
          });
          if (!isExist) {
            aMatchedEle["state"] = aMatchedEle[uID];
            bElement["state"] = bElement[uID];
            result.push({
              'a': aMatchedEle,
              'b': bElement,
              'status': 'same'
            });
          }
        } else if (bElement) {
          isExist = result.some((r) => {
            return r.b && (r.b.state === bElement[uID])
          });
          if (!isExist) {
            bElement["state"] = bElement[uID];
            result.push({
              'b': bElement,
              'status': 'different'
            });
          }
        }
      }
    }
    // console.log(result);
    return result;
  }

  function processHeadings(html, dom) {
    const a = html.hList;
    const b = dom.hList;
    // console.log(JSON.stringify(a));
    // console.log(JSON.stringify(b));

    state['output'] = matchResult(a, b, 'uID');
  }

  function renderPrimaryTagsDiff() {
    const { html, dom } = state.primaryTags;
    const title_compare_status = html.title === dom.title ? compareConstants.same : compareConstants.different;
    const description_compare_status = html.description === state.primaryTags.dom.description ? compareConstants.same : compareConstants.different;
    $('.html_cell', $titleWrapper).text(html.title);
    $('.dom_cell', $titleWrapper).text(dom.title);
    $('.html_cell', $descriptionWrapper).text(html.description);
    $('.dom_cell', $descriptionWrapper).text(dom.description);
    $('#title_compare_status').addClass(title_compare_status).text(i18n(title_compare_status));
    $('#description_compare_status').addClass(description_compare_status).text(i18n(description_compare_status));

    processHeadings(html, dom);

    $headingsWrapper.html('');
    showHeadings(0, 2);
    renderSummary();
  }

  /**
   * SEO summary: the elements that JavaScript may change between the raw HTML
   * and the rendered DOM, one row each with a same/different verdict.
   */
  function getSummary($html) {
    // Sizzle cannot parse the "i" attribute flag inside a detached element, so filter by hand.
    const attrIs = (selector, attr, value) => $(selector, $html).filter(function () {
      return (this.getAttribute(attr) || '').trim().toLowerCase() === value;
    });
    const canonical = attrIs('link', 'rel', 'canonical').first().attr('href') || '';
    // every <meta name="robots"> and <meta name="googlebot"> tag, in source order, each with its scope (SM400-025:
    // Google combines the restrictions of all of them, so a second tag or a Googlebot tag that JavaScript adds is a
    // change of the indexing rules; a tag for another crawler is not)
    const robots = attrIs('meta', 'name', 'robots').add(attrIs('meta', 'name', 'googlebot')).map(function () {
      const name = (this.getAttribute('name') || '').trim().toLowerCase();
      const value = (this.getAttribute('content') || '').trim();
      return name === 'robots' ? value : name + ': ' + value;
    }).get().join(' | ');
    const hCounts = [1, 2, 3, 4, 5, 6].map(n => 'H' + n + ': ' + $('h' + n, $html).length).join(', ');
    const types = [];
    let jsonldCount = 0;
    attrIs('script', 'type', 'application/ld+json').each(function () {
      jsonldCount++;
      try {
        const data = JSON.parse(this.textContent);
        const items = Array.isArray(data) ? data : ((data && data['@graph']) ? data['@graph'] : [data]);
        items.forEach(item => {
          const t = item && item['@type'];
          if (t) types.push(Array.isArray(t) ? t.join('/') : String(t));
        });
      } catch (e) {
        types.push('invalid JSON');
      }
    });
    const $body = $('body', $html).clone();
    $body.find('script, style, noscript, template').remove();
    const words = ($body.text() || '').trim().split(/\s+/).filter(Boolean).length;
    return {
      canonical: canonical,
      robots: robots,
      hCounts: hCounts,
      links: $('a[href]', $html).length,
      images: $('img', $html).length,
      hreflang: attrIs('link', 'rel', 'alternate').filter('[hreflang]').length,
      structuredData: jsonldCount ? (jsonldCount + ' JSON-LD' + (types.length ? ' (' + types.join(', ') + ')' : '')) : '',
      words: words
    };
  }

  function escapeText(value) {
    return String(value === undefined || value === null ? '' : value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function renderSummary() {
    const a = state.primaryTags.html.summary;
    const b = state.primaryTags.dom.summary;
    if (!a || !b) return;
    const rows = [
      { key: 'Canonical', a: a.canonical, b: b.canonical },
      { key: 'MetaRobots', a: a.robots, b: b.robots },
      { key: 'HeadingCounts', a: a.hCounts, b: b.hCounts },
      { key: 'LinksCount', a: a.links, b: b.links },
      { key: 'ImagesCount', a: a.images, b: b.images },
      { key: 'HreflangLinks', a: a.hreflang, b: b.hreflang },
      { key: 'StructuredData', a: a.structuredData, b: b.structuredData },
      { key: 'WordCount', a: a.words, b: b.words }
    ];
    let changed = 0;
    const html = rows.map(r => {
      const same = String(r.a) === String(r.b);
      if (!same) changed++;
      const status = same ? compareConstants.same : compareConstants.different;
      const show = v => (v === '' ? i18n('None') : escapeText(v));
      return `
          <div class="row">
            <div class="col col-10">
              <div class="cell_head">${i18n(r.key)}</div>
              <div class="compare_status ${status}">${i18n(status)}</div>
            </div>
            <div class="col col-90">
              <div class="row">
                <div class="col col-50 html_col"><div class="cell html_cell">${show(r.a)}</div></div>
                <div class="col col-50 dom_col"><div class="cell dom_cell">${show(r.b)}</div></div>
              </div>
            </div>
          </div>`;
    }).join('');
    $('#seoSummaryWrapper').html(html);
    const html_ = state.primaryTags.html;
    const dom_ = state.primaryTags.dom;
    if (html_.title !== dom_.title) changed++;
    if (html_.description !== dom_.description) changed++;
    if (state.headings_compare_status === compareConstants.different) changed++;
    $('#js_changes_status')
      .removeClass('same different')
      .addClass(changed ? compareConstants.different : compareConstants.same)
      .text(changed ? i18n('JavaScriptChangesSEO', [String(changed)]) : i18n('JavaScriptChangesNone'));
  }

  function stripTags(s) {
    return s.replace(/<\/?[^>]+>/gi, ' ').replace(/\s+/g, ' ');
  }

  function comparePrimaryTags($html, type, res) {
    let title = $('head title', $html).text();
    let description = $('head meta[name="description"]', $html).attr('content');
    const $headings = $('h1, h2, h3, h4, h5, h6', $html);
    // const $firstTwoHeadings = $headings.slice(0,2);
    const hList = $headings.map((i, h) => {
      const $h = $(h);
      return {
        uID: `uID${i + 1}`,
        tag: $h.prop("tagName"),
        text: $h.text().replace(/\s+/g, ' ').trim()
      }
    }).get();
    if (type === 'dom' && (!title || !description)) {
      title = res.title;
      description = res.description;
    }
    state.primaryTags[type] = {
      title: title || '', description: description || '', hList,
      summary: getSummary($html)
    };
  }

  function compareAndFixHtml(res, type) {
    // an inert document: nothing in the audited page's markup loads or runs here
    const htmlTemp = new DOMParser().parseFromString(String(res.dom || ''), 'text/html').documentElement;
    const $htmlTemp = $(htmlTemp);
    $htmlTemp.find('#smin-widget').remove();
    comparePrimaryTags($htmlTemp, type, res);
    return state.docTypeNode + "\n" + $htmlTemp[0].outerHTML;
  }

  function hasStr(haystack, needle) {
    if (haystack.indexOf(needle) == -1) {
      return false;
    } else {
      return true;
    }
  }

  function getRenderedSource(str, type) {

    let tr = '<tr><td class="html-code-line"></td></tr><tr><td class="html-code-line"></td></tr>';
    let isInsOpen = false;
    let isDelOpen = false;

    str = str.split("\n");

    str.forEach(function (line) {

      if (type == 'diff') {
        if (isInsOpen) {
          if (!hasStr(line, '</ins>')) {
            line = '<ins>' + line + '</ins>';
          } else {

            if (line.trim().indexOf("</ins>") > 0) {
              line = '<ins>' + line;
            }
            isInsOpen = false;
          }
        }

        if (isDelOpen) {
          if (!hasStr(line, '</del>')) {
            line = '<del>' + line + '</del>';
          } else {
            if (line.trim().indexOf("</del>") > 0) {
              line = '<del>' + line;
            }
            isDelOpen = false;
          }
        }

        if (hasStr(line, '<ins>') && !hasStr(line, '</ins>')) {
          isInsOpen = true;
        }

        if (hasStr(line, '<del>') && !hasStr(line, '</del>')) {
          isDelOpen = true;
        }

        tr += '<tr><td class="traked-diff">' + line + "\n</td></tr>";
      } else {
        tr += '<tr><td class="html-code-line">' + line.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;') + "\n</td></tr>";
      }
    });

    return tr;
  }

  function showLoader($ele) {
    $ele.html('<img src="/img/loading.gif" />');
  }

  const BEAUTIFY_MAX = 2 * 1024 * 1024;   // larger sources are shown as they are (the beautifier runs on the main thread)
  function renderSource(resData, type) {
    let res = compareAndFixHtml(resData, type);
    if (res.length <= BEAUTIFY_MAX) res = html_beautify(res, beautifyConfig);
    if (type === 'html') {
      state.htmlRes = res;
      $htmlCode.html(getRenderedSource(res, type));
    } else if (type === 'dom') {
      state.domRes = res;
      $domCode.html(getRenderedSource(res, type));
    }

    if (state.htmlRes && state.domRes) {
      handleDiff(state.htmlRes, state.domRes);
    }
  }

  function fetchDom(tabId, blobUrl) {
    showLoader($domLoader);
    chrome.tabs.sendMessage(tabId, { cmd: "htmlvsdom_page.fetchBlob", blobUrl }, function (response) {
      if (chrome.runtime.lastError) {
        console.log(chrome.runtime.lastError);
        return;
      }
      $domLoader.html('&nbsp;');
      if (response.status === "success") {
        renderSource(response.data, 'dom');
        fetchHtml(state.htmlURL);
      } else if (response.status === "error") {
        $domLoader.html(`<span class="error">${i18n('ErrorGettingDomSource')}</span>`);
      }
    });
  }

  function fetchHtml(url) {
    $htmlCode.html('');
    $diffCode.html('');
    showLoader($htmlLoader);
    showLoader($diffLoader);

    const controller = new AbortController();
    const signal = controller.signal;

    setTimeout(() => controller.abort(), 10000);

    let status = 0;
    let statusText = '';
    fetch(url, {
      method: 'GET',
      signal,
    }).then(response => {
      $htmlLoader.html('&nbsp;');
      status = response.status;
      statusText = response.statusText || '';
      const server = (response.headers.get('server') || '').toLowerCase();
      if (response.ok) {
        return response.text();
      } else if (server === 'cloudflare') {
        $htmlLoader.html(`<span class="error">${i18n('ErrorFetchingHtmlSource')}. "HTTP ${status}". ${i18n('BlockedByCloudflare')}. <a href="https://support.cloudflare.com/hc/en-us/articles/217074967-How-do-I-control-IP-access-to-my-site-" target="_blank">${i18n('WhitelistIPHere')}</a>.</span>`);
      } else {
        throw new Error('retry');
      }
    }).then(data => {
      if (data !== undefined) renderSource({ dom: data }, 'html')
    }).catch(error => {
      $diffLoader.html('');
      if (error.name === 'AbortError') {
        $htmlLoader.html(`<span class="error">${i18n('TimeoutError')}. <a id="ajax_retry" href="#">Retry?</a></span>`);
        retryAjax();
      } else if (error.message === 'retry') {
        $htmlLoader.html(`<span class="error">${i18n('ErrorFetchingHtmlSource')}. "HTTP ${status} ${esc(statusText)}". <a id="ajax_retry" href="#">Retry?</a></span>`);
        retryAjax();
      } else {
        $htmlLoader.html(`<span class="error">${i18n('NetworkError')}. <a id="ajax_retry" href="#">Retry?</a></span>`);
        retryAjax();
      }
    });
  }

  function handleDiff(str1, str2) {

    sminWorker.postMessage([str1, str2]);

    sminWorker.onmessage = function (e) {

      const data = e.data;

      const fragment = document.createDocumentFragment();

      for (let i = 0; i < data.length; i++) {

        if (data[i].added && data[i + 1] && data[i + 1].removed) {
          const swap = data[i];
          data[i] = data[i + 1];
          data[i + 1] = swap;
        }
        let node;
        if (data[i].removed) {
          node = document.createElement('del');
          node.appendChild(document.createTextNode(data[i].value));
        } else if (data[i].added) {
          node = document.createElement('ins');
          node.appendChild(document.createTextNode(data[i].value));
        } else {
          node = document.createTextNode(data[i].value);
        }
        fragment.appendChild(node);
      }
      const tempEle = document.createElement('div');
      tempEle.appendChild(fragment);
      const diffHTML = tempEle.innerHTML;
      $diffLoader.html('');

      $diffCode.html(getRenderedSource(diffHTML, 'diff'));

      state.diffNodes = document.querySelectorAll('ins, del');
      $('#diff-count-total').html(state.diffNodes.length);

      getDiffNodesPosList();
      state.headTop = getMainTop($main[0]);
      renderPrimaryTagsDiff();
    };

  }

  init();

})();