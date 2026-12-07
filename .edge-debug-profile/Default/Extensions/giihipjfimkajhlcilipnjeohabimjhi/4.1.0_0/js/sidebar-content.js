(function () {

  var settings;
  var $hintPopup = null;
  var currentURL = '';
  var $body = null;

  var vendor = (navigator.userAgent.match(/(Chrome|Firefox|Edg)/)  || [])[1];

  var i18n = chrome.i18n.getMessage.bind(chrome);


  var init = function () {
    Localize.init();
    initSettings(function (settings) {
      initWindowMessaging();
      initUI(settings);
      post('widget.ready');
      initContent();
    });
  };


  var initSettings = function (cbContinue) {
    chrome.runtime.sendMessage({
      cmd: 'settings.get'
    }, function (_settings) {
      settings = _settings;
      cbContinue(_settings);
    });
  };


  var initWindowMessaging = function () {
    // Messages come from the content script in the parent page. The page's own scripts share that window, so
    // every value is still treated as untrusted (escaped at every sink); other frames are refused here.
    window.addEventListener("message", function (event) {
      if (event.source !== window.parent) return;
      var payload = event.data;
      if (!payload || typeof payload !== 'object') return;
      var cmd = payload.cmd;
      var data = payload.data;
      var prefix = Prefix.get('');
      if (typeof cmd !== 'string' || cmd.indexOf(prefix) !== 0) {
        return;
      }
      cmd = cmd.replace(prefix, '');
      if (cmd === 'url') {
        data = String(data || '');
        const truncated = Helpers.truncate(data, $('body'), true);
        $('.url').attr('data-fullurl', data).text(truncated);
        currentURL = data;
      }
      else if (cmd === 'page.data') {
        if (!data || typeof data !== 'object') return;
        currentURL = String(data.url || '');
        const truncated = Helpers.truncate(currentURL, $('body'), true);
        $('.url').attr('data-fullurl', currentURL).text(truncated);
        if (data.url.indexOf('chrome-extension') !== 0) $('#input-url').val(data.url);
        $('#input-title').val(data.title);
        $('#input-description').val(data.description);
        processURL(data.url);
        processRobots(data.metaRobots);
      }
      else if (cmd === 'seo_report') {
        processOnPageSEO(data);
      }
      else if (cmd === 'update_links_count') {
        updateLinksCounts(data);
      }
      else if (cmd === 'check_links_status') {
        updateBrokenLinksTable(data);
      }
      else if (cmd === 'check_links_add_link') {
        addLinkToTable(data);
      }
      else if (cmd === 'banner-resize') {
        var height = data.height;
        var from = data.from;
        $('.banner-bottom iframe[data-from="' + from + '"]').height(height + 10);
      }
      else if (cmd === 'highlighted_links') {
        downloadHighlightedLinks(data);
      }
      else if (cmd === 'hreflang.links') {
        checkHreflangLinks(data);
      }
    }, false);
  };


  var processURL = function (url) {
    if (url.match(/chrome-extension.*\/html\/welcome.html/)) {
      $('.menu-item').map(function (i, item) {
        var $item = $(item);
        if ($item.find('[data-view^=google_simulator]')[0]) return;
        if ($item.find('[data-view^=serp_preview]')[0]) return;
        $item.addClass('disabled');
      });
    }
  };


  var initUI = function (settings) {
    var previewTimer = null;
    $('.view-main').toggleClass('hidden', !settings.enabled);
    $('#toggle-hint').toggleClass('hidden', settings.enabled);
    $body = $('body');
    SmTips.init();   // the help icons next to the Core Web Vitals and Social card preview headlines (owner 2026-11-06)
    $hintPopup = $('<div/>')
      .attr('id', 'hint-popup')
      .appendTo($body)
      .mouseleave(function (e) {
        $hintPopup.hide();
      });


    var disableViews = (settings.vars || {}).disableViews || [];
    disableViews.map(function (view) {
      $(`[data-view="${view}"]`).closest('.menu-item').hide();
    });

    $('[name="input-highlightLinksIETarget"]').val([settings.highlightLinksIETarget]);
    $('[name="input-highlightLinksFNFTarget"]').val([settings.highlightLinksFNFTarget]);
    $('[name="input-brokenLinksIETarget"]').val([settings.brokenLinksIETarget]);
    $('[name="input-brokenLinksFNFTarget"]').val([settings.brokenLinksFNFTarget]);
    var filter = {
      internalExternal: settings.brokenLinksIETarget,
      followNofollow: settings.brokenLinksFNFTarget
    };
    post('page.set_broken_links_filter', filter);


    try {
      var metrics = (settings.vars || {}).metrics;
      $('.title-recommended').text(metrics.title.recommended);
      $('.description-recommended').text(metrics['meta-description'].recommended);
    } catch (e) { }


    $('#toggle-extension')[0].dataset.state = settings.enabled;

    $('#toggle-extension').click(function (e) {
      var state = !settings.enabled;
      this.dataset.state = state;
      settings.enabled = state;
      setSetting('enabled', state);
      $('.view-main').toggleClass('hidden', !settings.enabled);
      $('#toggle-hint').toggleClass('hidden', settings.enabled);
    });


    function processAfterValidated(ele) {
      var view = ele.dataset.view;
      var title = ele.textContent;
      setView(view, title);
      post('page.clear_highlighting');
      if (view === 'onpage_seo') {
        post('page.get_seo_report');
      }
      else if (view === 'broken_links') {
        $('#brokenLinks-allLinks-table tbody tr').slice(1).remove();   // the rows, not the header row
        post('page.check_broken_links');
        highlightBrokenLinks();
        loadPromoIframe('.view-broken_links');
      }
      else if (view === 'hreflang_checker') {
        post('page.get_hreflang_links');
      }
      else if (view === 'serp_preview') {
        updateSERPInputCounts();
        loadPromoIframe('.view-serp_preview');
      }
      else if (view.indexOf('google_simulator') === 0) {
        if (vendor === 'Firefox' && !settings.cookieConsent) {
          showCookieConsent(view);
          return;
        }
        else runLocationChecker(view);
      }
    }

    $('[data-view]').click(function (e) {
      var _this = this;
      if ($(_this).closest('.menu-item').hasClass('disabled'))
        return;
      if (!settings.enabled) return;
            processAfterValidated(_this);
    
    });

    $('.btn-close').click(function (e) {
      post('widget.close');
    });

    // $body.on('click', '.words-breakdown', function(){
    //   var w = window.open();
    //   w.document.write('test');
    // });

    $('#menu-highlightLinks').click(function (e) {
      if ($(this).closest('.menu-item').hasClass('disabled')) return;
            $('.highlight-options').toggleClass('hidden');
      highlightLinks();
    
    });

    $body.on('change', '[name="input-headingsSorted"]', function (e) {
      var value = this.value;
      var key = this.name.replace('input-', '');
      setSetting(key, value);
      $('.headers-table-unsorted').toggleClass('hidden', value !== 'no');
      $('.headers-table-sorted').toggleClass('hidden', value === 'no');
    });

    $body.on('click', '#btn-headings-download', function (e) {
      e.preventDefault();
      var $table = $('.headers-table:visible').clone();
      $table.find('.heading-hidden').remove();
      var filename = 'headings_' + Helpers.getDate('YYYY-MM-DD') + '_' + currentURL.replace(/[^a-z0-9]/gi, '_').toLowerCase() + '.csv';
      exportTableToCSV($table, filename);
    });

    $('[name="input-highlightLinksIETarget"], [name="input-highlightLinksFNFTarget"]').change(function (e) {
      var value = this.value;
      var key = this.name.replace('input-', '');
      setSetting(key, value);
      highlightLinks();
    });

    $('[name="input-brokenLinksIETarget"], [name="input-brokenLinksFNFTarget"]').change(function (e) {
      var internalExternal = $('[name="input-brokenLinksIETarget"]:checked').val();
      var followNofollow = $('[name="input-brokenLinksFNFTarget"]:checked').val();
      var filter = {
        internalExternal: internalExternal,
        followNofollow: followNofollow
      };
      post('page.set_broken_links_filter', filter);
      // updateBrokenLinksTable();
      var key = this.name.replace('input-', '');
      var value = this.value;
      setSetting(key, value);
      highlightBrokenLinks();
      filterBrokenLinksTable();
    });

    $('#brokenLinks-download-btn').click(function (e) {
      e.preventDefault();
      var $table = $('#brokenLinks-allLinks-table');
      var links = [['URL', 'Anchor Text', 'Error']];
      $table.find('tr[data-status]').map(function (i, tr) {   // not the header row
        var $tr = $(tr);
        if ($tr.is(':visible')) {
          var anchor = tr.dataset.anchor;
          var href = tr.dataset.href;
          var status = tr.dataset.status;
          links.push([href, anchor, status]);
        }
      });
      var csv = CSV.stringify(links, ',');
      var blob = new Blob([csv], { type: "text/plain" });
      var objectURL = window.URL.createObjectURL(blob);
      var filename = 'broken_links_' + Helpers.getDate('YYYY-MM-DD') + '_' + currentURL.replace(/[^a-z0-9]/gi, '_').toLowerCase() + '.csv';
      filename = filename.replace(/https?_+/, '');
      filename = filename.replace(/_\.csv$/, '.csv');
      Helpers.saveToFile(objectURL, filename);
    });

    $('.link-focus').click(function (e) {
      e.stopPropagation();
      var params = {
        dir: this.dataset.dir,
        target: 'highlighted'
      };
      params.ieValue = $('[name="input-highlightLinksIETarget"]:checked').val();
      params.fnfValue = $('[name="input-highlightLinksFNFTarget"]:checked').val();
      post('page.link_focus', params);
    });

    $('#highlight-download-btn').click(function (e) {
      e.stopPropagation();
      post('page.get_highlighted_links');
    });

    $body.on('change', '#brokenLinks-filters input', function (e) {
      filterBrokenLinksTable();
    });

    $body.on('click', '#hreflang-download-btn', function (e) {
      var filename = 'hreflang_' + Helpers.getDate('YYYY-MM-DD') + '_' + currentURL.replace(/[^a-z0-9]/gi, '_').toLowerCase() + '.csv';
      filename = filename.replace(/https?_+/, '');
      filename = filename.replace(/_\.csv$/, '.csv');
      var csv = decodeURIComponent(this.dataset.csv);
      var blob = new Blob([csv], { type: "text/plain" });
      var objectURL = window.URL.createObjectURL(blob);
      Helpers.saveToFile(objectURL, filename);
    });

    $body.on('click', '.brokenLinks-focus', function (e) {
      var params = {
        dir: this.dataset.dir,
        target: 'highlighted'
      };
      params.ieValue = $('[name="input-brokenLinksIETarget"]:checked').val();
      params.fnfValue = $('[name="input-brokenLinksFNFTarget"]:checked').val();
      params.type = $(this).closest('tr').data('type');
      post('page.link_focus', params);
    });

    $body.on('click', '#btn-headersTable-expand', function (e) {
      e.preventDefault();
      $('.headers-table').removeClass('collapsed');
      this.classList.add('hidden');
      $('#btn-headersTable-collapse').removeClass('hidden');
    });

    $body.on('click', '#btn-headersTable-collapse', function (e) {
      e.preventDefault();
      $('.headers-table').addClass('collapsed');
      this.classList.add('hidden');
      $('#btn-headersTable-expand').removeClass('hidden');
    });

    $body.on('click', '.icon-bulb', function (e) {
      var state = this.dataset.state;
      var newState = state === 'on' ? 'off' : 'on';
      if (this.dataset.target === 'all') {
        $('.icon-bulb').map(function (i, icon) {
          icon.dataset.state = newState;
          highlightHeader(icon, newState, { scroll: false });
        });
      }
      else {
        this.dataset.state = newState;
        highlightHeader(this, newState, { scroll: true });
      }
    });

    $body.on('mouseenter', '.icon-exclamation', function (e) {
      var bodyRect = document.body.getBoundingClientRect();
      $hintPopup.html(this.dataset.title)
        .show();
      $hintPopup.css('top', e.target.getBoundingClientRect().top - bodyRect.top - $hintPopup.outerHeight())
        .css('left', 5);
    });

    $body.on('mouseenter', '.img-list a', function (e) {
      $hintPopup.empty().append($('<img>').attr('src', this.href));
      $hintPopup
        .show()
        .css('top', e.pageY + 5)
        .css('left', 5);
    });

    $body.on('mouseleave', '.img-list a', function (e) {
      if (e.toElement === $hintPopup[0]) return;
      $hintPopup.hide();
    });

    $body.on('mouseenter', '.menu-item.disabled', function (e) {
      var rect = e.target.getBoundingClientRect();
      var text = i18n('menuDisabledHint');
      $hintPopup.html(text)
        .show()
        .css('top', rect.top - 55)
        .css('left', rect.left)
        .css('max-width', '300px');
    });

    $body.on('mouseleave', '.menu-item.disabled, .icon-exclamation, .captcha-hint', function (e) {
      $hintPopup.hide();
    });

    $body.on('mouseenter', '.hint', function (e) {
      var rect = e.target.getBoundingClientRect();
      if($(this).hasClass('captcha-hint')){
        var bodyRect = document.body.getBoundingClientRect();
        $hintPopup.html(this.dataset.title)
          .show()
          .css('top', rect.top - bodyRect.top - 40)
          .css('left', rect.left)
          .css('max-width', '300px');
      } else {
        $hintPopup.html(this.dataset.title)
        .show()
        .css('top', rect.top - $hintPopup.height() - 20)
        .css('left', rect.left - $hintPopup.width())
        .css('width', '200px');
      }
    });

    $body.on('mouseleave', '.hint', function (e) {
      $hintPopup.hide();
    });

    $body.on('click', '#btn-show-no-alt-imgs', function (e) {
      e.preventDefault();
      this.textContent = this.textContent === i18n('Show') ? i18n('Hide') : i18n('Show');
      $('.img-list').toggleClass('hidden');
    });

    $body.on('click', '.url', function (e) {
      e.preventDefault();
      chrome.runtime.sendMessage({
        cmd: 'new_tab',
        data: $(this).attr('data-fullurl')
      });
    });

    $('#btn-preview-serp').click(function (e) {
      e.preventDefault();
      if (previewTimer) {
        clearTimeout(previewTimer);
        previewTimer = null;
      }
      previewSERP();
    });

    $('.view-serp_preview .input-group input, .view-serp_preview .input-group textarea').keyup(function () {
      updateSERPPreview();
    });

    $('.view-serp_preview .input-group input, .view-serp_preview .input-group textarea').change(function () {
      updateSERPPreview();
    });

    $('#input-preview-query').change(function () {
      previewTimer = setTimeout(function () {
        previewSERP();
      }, 100);
    });


    $(".input-location-country").countrySelect({
      onlyCountries: SERP.getCountryCodes()
    });
    $(".input-location-lng").html($('#tpl-lng-select').text());

    'location1Country location2Country location1Lng location2Lng locationHighlightList'.split(' ').map(function (key) {
      var selector = '#input-' + key;
      if (settings[key]) {
        if (key.indexOf('Country') !== -1) {
          $(selector).countrySelect('selectCountry', settings[key]);
        }
        else $(selector).val(settings[key]);
      }
      $(selector).change(function () {
        var id = this.id;
        var key = id.replace('input-', '');
        var value = this.value;
        if (key.indexOf('Country') !== -1) {
          value = $(this).countrySelect("getSelectedCountryData").iso2;
        }
        setSetting(key, value);
      });
    });

    $('#btn-location-exec').click(function (e) {
      e.preventDefault();
      runLocationSimulator();
    });

    $body.on('click', '#html_vs_dom', function (e) {
      if (!settings.enabled) return;
            post('page.open_html_diff');
    
    });
    
    $body.on('click', '#bulk_url_checker', function (e) {
      if (!settings.enabled) return;
            chrome.runtime.sendMessage({ cmd: 'new_tab', data: chrome.runtime.getURL('html/bulkcheck.html') });
    
    });

    $body.on('click', '#rank_tracker', function (e) {
      if (!settings.enabled) return;
      chrome.runtime.sendMessage({ cmd: 'new_tab', data: chrome.runtime.getURL('html/ranktracker.html') });
    });

    $body.on('click', '#analyze_structured_data', function (e) {
      if (!settings.enabled) return;
            post('page.open_structured_data');
    
    });

    // tmp
    // $('[data-view=google_simulator]').click();
  };


  var showCookieConsent = function (view) {
    setView('google_simulator');
    $('#cookie-consent-yes-btn').one('click', function (e) {
      setSetting('cookieConsent', true);
      runLocationChecker(view);
    });
    $('#cookie-consent-no-btn').one('click', function (e) {
      setView('main');
    });
  };


  var runLocationChecker = function (view) {
    var url = chrome.runtime.getURL('html/simulator.html');
    if (view === 'google_simulator') url += '?single=true';
    if (currentURL.match(/^http/)) {
      chrome.runtime.sendMessage({
        cmd: 'new_tab',
        data: url
      });
      setView('main');
    }
    else {
      window.top.location.href = url;
    }
  };


  var setSetting = function (key, value) {
    chrome.runtime.sendMessage({
      cmd: 'settings.set',
      data: {
        key: key,
        value: value
      }
    });
  };


  var setView = function (viewId, viewTitle) {
    $('.view').addClass('hidden');
    $('.view-' + viewId).removeClass('hidden');
    if (viewId !== 'main') {
      $('.breadcrumb')
        .removeClass('hidden')
        .find('.viewTitle').text(viewTitle);
    }
    else {
      $('.breadcrumb').addClass('hidden');
      post('serp.close');
    }
  };


  var loadPromoIframe = function (selector) {
    var $iframe = $(selector + ' .iframe-widget');
    var from = $iframe.data('from');
    if (!$iframe.attr('src')) {
      $iframe[0].src = 'https://keywordseverywhere.com/seominion/service/widget.php?from=' + from + '&locale=' + chrome.i18n.getMessage('@@ui_locale');
    }
  };


  var initContent = function () {
    // post('page.url.get');
    post('page.data.get');
    processRedirects();
    loadPromoIframe('.view-main');
  };


  /**
   * On Page SEO
   */

  var processOnPageSEO = function (data) {
    // $('#debug').text(JSON.stringify(data, '', '  '));
    data["truncatedUrl"] = Helpers.truncate(data.url, $('body'), true);
    data.hasOg = !!data.og;
    data.noOg = !data.og;
    var html = Mustache.render($('#tpl-page-seo').text(), data);
    $('.view-onpage_seo').html(html);
    Localize.localizeHTML($('.view-onpage_seo')[0]);
    $('[name="input-headingsSorted"]').val([settings.headingsSorted]);
    if (data.headersCount) {
      $('.headers-table-unsorted').toggleClass('hidden', settings.headingsSorted !== 'no');
      $('.headers-table-sorted').toggleClass('hidden', settings.headingsSorted === 'no');
    }
    $('#input-keyword-density').on('input', function () {
      $('#keyword-density-result').html(keywordDensity(data, this.value));
    });
    $('.words-breakdown').click(function (e) {
      e.preventDefault();
      var html = Mustache.render($('#tpl-words-breakdown').text(), data);
      var $div = $('<div>').html(html);
      Localize.localizeHTML($div[0]);
      var w = window.open();
      w.document.write($div.html());
    });
    $('#btn-all-imgs-download, #btn-no-alt-imgs-download').click(function (e) {
      e.preventDefault();
      let type = this.dataset.type;
      let list = data.img.allImgs;
      if (type === 'noalt') list = data.img.noAltImgs;
      let content = list.join('\n');
      var blob = new Blob([content], { type: "text/plain" });
      var objectURL = window.URL.createObjectURL(blob);
      var filename = `imgs_${type}_` + Helpers.getDate('YYYY-MM-DD') + '_' + currentURL.replace(/[^a-z0-9]/gi, '_').toLowerCase() + '.txt';
      filename = filename.replace(/https?_+/, '');
      filename = filename.replace(/_\.csv$/, '.csv');
      Helpers.saveToFile(objectURL, filename);
    });

    $('#btn-download-report').click(function (e) {
      e.preventDefault();
      downloadReport();
    });
    $('#btn-highlight-lcp').click(function (e) {
      e.preventDefault();
      post('page.highlight_lcp');
    });
    $('#btn-image-audit-download').click(function (e) {
      e.preventDefault();
      var audit = data.imageAudit || { items: [] };
      var yes = i18n('Yes');
      var no = i18n('No');
      var rows = [[i18n('URL'), i18n('AltText'), i18n('NaturalSize'), i18n('DisplayedSize'), i18n('Loading'), i18n('Format'), i18n('WeightKB'), i18n('HasDimensions'), i18n('Oversized'), i18n('HiddenImages'), 'srcset']];
      audit.items.forEach(function (item) {
        rows.push([item.url, item.alt === null ? '' : item.alt, item.naturalSize, item.displayedSize, item.loading, item.format, item.weightKB, item.hasDimensions ? yes : no, item.oversized ? yes : no, item.hidden ? yes : no, item.srcset ? yes : no]);
      });
      var blob = new Blob(['\ufeff' + CSV.stringify(rows, ',')], { type: 'text/csv' });
      var filename = 'image-audit_' + Helpers.getDate('YYYY-MM-DD') + '_' + currentURL.replace(/[^a-z0-9]/gi, '_').toLowerCase() + '.csv';
      filename = filename.replace(/https?_+/, '');
      Helpers.saveToFile(window.URL.createObjectURL(blob), filename);
    });
    $('.social-card img').on('error', function () {
      $(this).closest('.social-card-image').addClass('social-card-noimage').empty().text(i18n('NoImage'));
    });

    loadPromoIframe('.view-onpage_seo');
  };


  // Standalone HTML copy of the on-page report for client hand-offs (print it for a PDF).
  var downloadReport = function () {
    var $copy = $('.view-onpage_seo').clone();
    // the head card's counters line: the download link and the words popover go, the word and character counts stay as
    // plain text (SM400-022: the separator between them was left behind as a lone middle dot under the URL)
    var $counters = $copy.find('.head-card .counters');
    var $words = $counters.find('.words-breakdown').clone();
    $words.find('svg').remove();
    $counters.text($.trim($words.text()).replace(/\s+/g, ' '));
    $copy.find('.banner-bottom, input, button, .headings-sort-setting, .table-footer, #btn-download-report, .words-breakdown, .keyword-density, .icon-bulb, .social-card-notes a').remove();
    $copy.find('a[href="#"]').each(function () { $(this).replaceWith($(this).text()); });
    $copy.find('.collapsed').removeClass('collapsed');
    $copy.find('.hidden').remove();
    var date = Helpers.getDate('YYYY-MM-DD');
    // the design tokens (sm-ui.css) and the sidebar's own rules, both inlined: the report is a standalone file
    var cssOf = function (file) { return fetch(chrome.runtime.getURL(file)).then(function (r) { return r.text(); }).catch(function () { return ''; }); };
    Promise.all([cssOf('css/sm-ui.css'), cssOf('css/sidebar.css')]).then(function (parts) {
      var css = parts.join('\n').replace(/@import[^;]*;/g, '').replace(/url\((['"]?)\.\.\/fonts[^)]*\)/g, 'none');
      var html = '<!doctype html><html><head><meta charset="utf-8"><title>SEO Minion report ' + Helpers.escapeHTML(currentURL) + '</title>' +
        '<style>' + css + ' body{max-width:900px;margin:20px auto;padding:0 16px;} .view{display:block !important;} .banner-bottom{display:none}</style></head><body>' +
        '<h1 style="font-size:20px">SEO Minion report</h1><div class="counters">' + Helpers.escapeHTML(currentURL) + ' &middot; ' + date + '</div>' +
        $copy.html() + '</body></html>';
      var blob = new Blob([html], { type: 'text/html' });
      var filename = 'seo-report_' + date + '_' + currentURL.replace(/[^a-z0-9]/gi, '_').toLowerCase().replace(/https?_+/, '') + '.html';
      Helpers.saveToFile(window.URL.createObjectURL(blob), filename);
    });
  };

  // Same normalisation as Page.clearText(), so that the phrase matches the text used for the word count.
  var normalizeText = function (text) {
    var punctRE = /[\u2000-\u206F\u2E00-\u2E7F\\'!"#$%&()*+,\/:;<=>?@\[\]^_`{|}~]/g;
    return $.trim(String(text || '').toLowerCase().replace(punctRE, '').replace(/\.(\s|$)/g, ' ').replace(/ - /g, ' ').replace(/\s+/g, ' '));
  };

  var keywordDensity = function (data, value) {
    var keyword = normalizeText(value);
    if (!keyword) return '';
    var stats = data.textStats || {};
    var text = ' ' + normalizeText(data.cleanFullText) + ' ';
    var occurrences = text.split(' ' + keyword + ' ').length - 1;
    var wordCount = stats.wordCount || 0;
    var density = wordCount ? (occurrences * keyword.split(' ').length / wordCount * 100) : 0;
    var h1 = (data.headersTableSorted || []).filter(function (h) { return h.tag === 'H1'; }).map(function (h) { return h.text; }).join(' ');
    var url = '';
    try { url = decodeURIComponent(data.url || ''); } catch (e) { url = data.url || ''; }
    var contains = function (haystack) {
      return (' ' + normalizeText(haystack) + ' ').indexOf(' ' + keyword + ' ') !== -1;
    };
    var yesNo = function (state) {
      return state ? i18n('Yes') : '<span class="robots-td-no">' + i18n('No') + '</span>';
    };
    var parts = [
      Helpers.escapeHTML(i18n('KeywordDensityResult', [String(occurrences), density.toFixed(1)])),
      i18n('Title') + ': ' + yesNo(contains(data.title)),
      i18n('Description') + ': ' + yesNo(contains(data.description)),
      'H1: ' + yesNo(contains(h1)),
      i18n('URL') + ': ' + yesNo(contains(url.replace(/[\/\-_+.]+/g, ' ')))
    ];
    return parts.join(' &middot; ');
  };


  var highlightHeader = function (icon, state, params) {
    var $tr = $(icon).closest('tr');
    var text = $tr.find('.td-header').text();
    var tag = $tr.find('.td-tag').text();
    if (tag && text) {
      post('page.highlight_header', {
        tag: tag,
        text: text,
        state: state,
        scroll: params.scroll
      });
    }
  };


  /**
   * Highlight Links
   */

  var highlightLinks = function () {
    var params = {};
    params.ieValue = $('[name="input-highlightLinksIETarget"]:checked').val();
    params.fnfValue = $('[name="input-highlightLinksFNFTarget"]:checked').val();
    if ($('#highlight-options').is(':hidden')) params = false;
    post('page.highlight_links', params);
  };


  var updateLinksCounts = function (counts) {
    $('.highlight-count').text('(' + counts.highlighted + ')');
    $('#highlighted-ie-count-all').text('(' + Helpers.formatNumber(counts.total, 0) + ')');
    $('#highlighted-ie-count-internal').text('(' + Helpers.formatNumber(counts.internal, 0) + ')');
    $('#highlighted-ie-count-external').text('(' + Helpers.formatNumber(counts.external, 0) + ')');
    $('#highlighted-fnf-count-all').text('(' + Helpers.formatNumber(counts.total, 0) + ')');
    $('#highlighted-fnf-count-follow').text('(' + Helpers.formatNumber(counts.follow, 0) + ')');
    $('#highlighted-fnf-count-nofollow').text('(' + Helpers.formatNumber(counts.nofollow, 0) + ')');
    $('#highlighted-fnf-count-sponsored').text('(' + Helpers.formatNumber(counts.sponsored, 0) + ')');
    $('#highlighted-fnf-count-ugc').text('(' + Helpers.formatNumber(counts.ugc, 0) + ')');
  };


  var downloadHighlightedLinks = function (links) {
    var csv = CSV.stringify(links, ',');
    var blob = new Blob([csv], { type: "text/plain" });
    var objectURL = window.URL.createObjectURL(blob);
    var filename = 'highlighted_' + Helpers.getDate('YYYY-MM-DD') + '_' + currentURL.replace(/[^a-z0-9]/gi, '_').toLowerCase() + '.csv';
    filename = filename.replace(/https?_+/, '');
    filename = filename.replace(/_\.csv$/, '.csv');
    Helpers.saveToFile(objectURL, filename);
  };


  /**
   * Broken Links
   */

  var updateBrokenLinksCounts = function (counts) {
    if (typeof counts.internal === 'undefined') return;
    $('#broken-ie-count-all').text('(' + Helpers.formatNumber(counts.all, 0) + ')');
    $('#broken-ie-count-internal').text('(' + Helpers.formatNumber(counts.internal, 0) + ')');
    $('#broken-ie-count-external').text('(' + Helpers.formatNumber(counts.external, 0) + ')');
    $('#broken-fnf-count-all').text('(' + Helpers.formatNumber(counts.all, 0) + ')');
    $('#broken-fnf-count-follow').text('(' + Helpers.formatNumber(counts.follow, 0) + ')');
    $('#broken-fnf-count-nofollow').text('(' + Helpers.formatNumber(counts.nofollow, 0) + ')');
  };


  var updateBrokenLinksTable = (function () {
    var lastUsedData;
    return function (data) {
      if (data) lastUsedData = data;
      else data = lastUsedData;
      var inProgress = data.inProgress;
      updateBrokenLinksCounts(data.total);
      var res = [];
      res.push({ name: i18n('Total_Links_Checked'), count: Helpers.formatNumber(data.total.filtered, 0), type: 'all' });
      res.push({ name: i18n('Valid_Links'), count: Helpers.formatNumber(data.valid.all, 0), type: 'valid' });
      res.push({ name: i18n('404_Links'), count: Helpers.formatNumber(data.broken.all, 0), type: 'broken' });
      res.push({ name: i18n('No_Domain_Links'), count: Helpers.formatNumber(data.nodomain.all, 0), type: 'nodomain' });
      res.push({ name: i18n('Empty_Links'), count: Helpers.formatNumber(data.empty.all, 0), type: 'empty' });
      res.push({ name: i18n('Redirects'), count: Helpers.formatNumber(data.redirect.all, 0), type: 'redirect' });
      res.push({ name: i18n('Server_Errors'), count: Helpers.formatNumber(data.server.all, 0), type: 'server' });
      res.push({ name: i18n('Unknown'), count: Helpers.formatNumber(data.unknown.all, 0), type: 'unknown' });

      var processed = Helpers.formatNumber(data.total.processed, 0);
      var total = Helpers.formatNumber(data.total.all, 0);
      var statusLine = i18n('brokenLinksChecked', [processed, total]);

      var html = Mustache.render($('#tpl-broken-links').text(), {
        table: res,
        inProgress: inProgress,
        processed: Helpers.formatNumber(data.total.processed, 0),
        total: Helpers.formatNumber(data.total.all, 0),
        statusLine: statusLine
      });
      $('#brokenLinks-table-container').html(html);
      Localize.localizeHTML($('#brokenLinks-table-container')[0]);
    };
  })();


  var highlightBrokenLinks = function () {
    var params = {};
    params.ieValue = $('[name="input-brokenLinksIETarget"]:checked').val();
    params.fnfValue = $('[name="input-brokenLinksFNFTarget"]:checked').val();
    params.highlightEmpty = true;
    post('page.highlight_links', params);
  };


  var addLinkToTable = function (data) {
    var status = {
      valid: i18n('linkStatusVal'),
      broken: i18n('linkStatus404'),
      nodomain: i18n('linkStatusNod'),
      empty: i18n('linkStatusEmp'),
      redirect: i18n('linkStatusRed'),
      server: i18n('linkStatusSer'),
      unknown: i18n('linkStatusUnk')
    };
    if (data.status === 'empty') return;
    var $table = $('#brokenLinks-allLinks-table');
    var filters = getBrokenLinksFilters();
    var hidden = data.status === 'valid';
    if (filters.status[data.status]) {
      hidden = false;
    }
    var href = String(data.href || '');
    if (!/^(https?|ftp|mailto|tel):/i.test(href)) href = '';   // only real link schemes become a clickable link
    var $tr = $('<tr>').toggleClass('hidden', hidden)
      .attr('data-status', String(data.status)).attr('data-internalExternal', String(data.internalExternal)).attr('data-followNofollow', String(data.followNofollow))
      .attr('data-href', String(data.href || '')).attr('data-anchor', String(data.anchor || ''));
    if (!hidden) $table.removeClass('hidden');
    $('<td>').text('').appendTo($tr);
    $('<td>').append($('<a>').attr('href', href || '#').attr('target', '_blank').text(String(data.href || ''))).appendTo($tr);
    $('<td>').text(status[data.status]).appendTo($tr);
    $table.append($tr);
    updateBrokenLinksTableIndexes();
    filterBrokenLinksTable();
  };


  var getBrokenLinksFilters = function () {
    var res = {
      status: {}
    };
    $('#brokenLinks-filters input').map(function (i, node) {
      res.status[node.dataset.status] = node.checked;
    });
    var internalExternal = $('[name="input-brokenLinksIETarget"]:checked').val();
    var followNofollow = $('[name="input-brokenLinksFNFTarget"]:checked').val();
    res.internalExternal = internalExternal;
    res.followNofollow = followNofollow;
    return res;
  };


  var filterBrokenLinksTable = function () {
    var filters = getBrokenLinksFilters();
    var showTable = false;
    $('#brokenLinks-allLinks-table tr[data-status]').map(function (i, tr) {
      var $tr = $(tr);
      var internalExternal = this.dataset.internalexternal;
      var followNofollow = this.dataset.follownofollow;
      var status = this.dataset.status;
      var hidden = false;
      if (!filters.status[status]) hidden = true;
      if (filters.internalExternal !== 'all' && filters.internalExternal !== internalExternal) hidden = true;
      if (filters.followNofollow !== 'all' && filters.followNofollow !== followNofollow) hidden = true;

      if (hidden) $tr.addClass('hidden');
      else {
        $tr.removeClass('hidden');
        showTable = true;
      }
    });
    $('#brokenLinks-allLinks-table').toggleClass('hidden', !showTable);
    updateBrokenLinksTableIndexes();
  };


  var updateBrokenLinksTableIndexes = function () {
    $('#brokenLinks-allLinks-table').find('tr[data-status]:visible').map(function (i, tr) {   // the header row has no data-status (it was counted as No 1; owner 2026-11-06)
      var td = $(tr).find('td')[0];
      if (td) td.textContent = i + 1;
    });
  };

  /**
   * Hreflang Checker
   */

  var checkHreflangLinks = function (data) {
    var currentURL = data.url;
    var links = data.links;
    if (!links.length) {
      $('.hreflang-status').text(i18n('hreflangNotImplemented'));
      return;
    }
    $('.hreflang-spinner').removeClass('hidden');
    var promises = [];
    var count = 0;
    links.map(function (link, i) {
      var promise = new Promise(function (resolve, reject) {
        var url = link.href;
        setTimeout(function () {
          chrome.runtime.sendMessage({
            cmd: 'fetchHTML',
            data: { url: url }
          }, function (response) {
            resolve({ link: link, response: response });
            count++;
          });
        }, i * 100);
      });
      promises.push(promise);
    });
    Promise.all(promises).then(function (responses) {
      // console.log(responses.length, responses);
      processHreflangResponses(responses, currentURL);
      $('.hreflang-spinner').addClass('hidden');
    });
  };


  var processHreflangResponses = function (items, currentURL) {
    var allPages = [];
    var currentPageHasDefault = false;
    items.map(function (item) {
      var res = {};
      res.href = item.link.href;
      res.lang = item.link.hreflang;
      if (res.lang.match(/x-default/i)) currentPageHasDefault = true;
      // console.log(items);
      if (item.response && !item.response.error) {
        res.exist = true;
        var parser = new DOMParser();
        var dom = parser.parseFromString(item.response.data, 'text/html');
        var hasDefault = !!$('link[rel=alternate][hreflang="x-default"]', dom)[0];
        res.default = hasDefault;
        res.return = false;
        res.domOnly = item.link.domOnly;
        $('link[rel=alternate]', dom).map(function (i, link) {
          // resolved against the fetched page, not against the sidebar's own URL
          var href = link.getAttribute('href') || '';
          try { href = new URL(href, item.link.href).href; } catch (e) { }
          if (href === currentURL) res.return = true;
        });
        // only the first MBs of a very large page were read: a tag not found there is unconfirmed, not absent
        res.partial = !!item.response.truncated && !(res.return && res.default);
      }
      else {
        res.exist = false;
        res.default = false;
        res.return = false;
      }
      res.valid = isHreflangValid(res.lang);
      allPages.push(res);
    });
    if (!currentPageHasDefault) {
      allPages.unshift({
        lang: 'x-default',
        href: i18n('Missing'),
        missing: true,
        exist: false,
        default: false,
        return: false,
        valid: false
      });
    }
    renderHreflangTable(allPages);
    // console.log(allPages);
  };


  var isHreflangValid = function (lang) {
    if (lang === 'x-default') return true;
    // language[-script][-region]: a four-letter script subtag (zh-Hant-TW) is skipped, a UN M49 region (es-419) accepted
    var pair = lang.toLowerCase().split('-');
    var lng = pair[0];
    var rest = pair.slice(1).filter(function (p) { return !/^[a-z]{4}$/.test(p); });
    var country = rest[0] || '';
    var countries = 'af ax al dz as ad ao ai aq ag ar am aw au at az bs bh bd bb by be bz bj bm bt bo ba bw bv br io bn bg bf bi kh cm ca cv ky cf td cl cn cx cc co km cg cd ck cr ci hr cu cy cz dk dj dm do ec eg sv gq er ee et fk fo fj fi fr gf pf tf ga gm ge de gh gi gr gl gd gp gu gt gg gn gw gy ht hm va hn hk hu is in id ir iq ie im il it jm jp je jo kz ke ki kr kw kg la lv lb ls lr ly li lt lu mo mk mg mw my mv ml mt mh mq mr mu yt mx fm md mc mn me ms ma mz mm na nr np nl an nc nz ni ne ng nu nf mp no om pk pw ps pa pg py pe ph pn pl pt pr qa re ro ru rw bl sh kn lc mf pm vc ws sm st sa sn rs sc sl sg sk si sb so za gs es lk sd sr sj sz se ch sy tw tj tz th tl tg tk to tt tn tr tm tc tv ug ua ae gb us um uy uz vu ve vn vg vi wf eh ye zm zw'.split(' ');
    var lngs = 'ab aa af ak sq am ar an hy as av ae ay az bm ba eu be bn bh bi bs br bg my ca ch ce ny zh cv kw co cr hr cs da dv nl dz en eo et ee fo fj fi fr ff gl ka de el gn gu ht ha he hz hi ho hu is io ig id ia ie iu ik ga it ja jv kl kn kr ks kk km ki rw ky rn kv kg ko ku kj lo la lv li ln lt lu lg lb mk mg ml ms mt gv mi mr mh mn na nv ng ne nd se nb nn no ii oc oj cu or om os pi pa ps fa pl pt qu ro rm ru sm sg sa sc gd sr sn sd si sk sl so nr st es su sw ss sv tl ty tg ta tt te th bo ti to ts tn tr tk tw ug uk ur uz ve vi vo wa cy fy wo xh yi yo za zu'.split(' ');
    var valid = true;
    if (/^\d{3}$/.test(country)) country = '';   // UN M49 region code (es-419)
    if (country && countries.indexOf(country) === -1) {
      valid = false;
      // console.log('Country "' + country + '" is not valid', lang);
    }
    if (lngs.indexOf(lng) === -1) {
      console.log('Lng "' + lng + '" is not valid', lang);
      valid = false;
    }
    return valid;
  };


  var renderHreflangTable = function (data) {
    var templateData = {
      table: data
    };
    templateData.csv = encodeURIComponent(getHrefLangCSV(data));
    var html = Mustache.render($('#tpl-hreflang-table').text(), templateData);
    $('.hreflang-table').html(html);
    Localize.localizeHTML($('.hreflang-table')[0]);
  };


  var getHrefLangCSV = function (data) {
    var res = [[i18n('Lang'), i18n('Link'), i18n('Valid'), i18n('Exists'), i18n('ReturnTag'), i18n('DefaultExists')]];
    var yesNo = val => val ? 'Yes' : 'No';
    var unsure = (item, val) => val ? 'Yes' : ((item.partial || item.domOnly) ? 'Unknown' : 'No');
    data.map(function (item) {
      res.push([item.lang, item.href, yesNo(item.valid), yesNo(item.exist), unsure(item, item.return), unsure(item, item.default)]);
    });
    // console.log(res);
    return CSV.stringify(res, ',');
  };


  // the visible cells of a table as CSV, through the one serializer (formula guard, quoting)
  var exportTableToCSV = function ($table, filename) {
    var rows = $table.find('tr:has(td,th)').map(function (i, row) {
      return [$(row).find('td,th').map(function (j, col) { return $.trim($(col).text()); }).get()];
    }).get();
    var csv = CSV.stringify(rows, ',');
    var blob = new Blob(['\ufeff' + csv], { type: "text/csv" });
    var objectURL = window.URL.createObjectURL(blob);
    Helpers.saveToFile(objectURL, filename);
  };


  /**
   * SERP Preview
   */

  var previewSERP = function () {
    var data = getPreviewData();
    if (!data.query) {
      setStatus('.preview-status', i18n('searchEmptyQuery'), 2000);
      $('#input-preview-query').focus();
      return;
    }
    if (!data.html) return;
    post('serp.preview', data);
  };


  var updateSERPInputCounts = function () {
    try {
      var metrics = (settings.vars || {}).metrics;
      var titleRecommended = metrics.title.recommended;
      var titlePXRecommended = metrics.titlePx.recommended;
      var descriptionRecommended = metrics['meta-description'].recommended;
    } catch (e) {
      titleRecommended = 70;
      titlePXRecommended = 600;
      descriptionRecommended = 300;
    }
    var titleFull = $('.input-group #input-title').val();
    var descriptionFull = $('.input-group #input-description').val();
    var titleLenPx = Helpers.strLenPx(titleFull);
    $('.title-count').text(titleFull.length);
    $('.title-count-px').text(titleLenPx);
    $('.title-recommended-px').text(titlePXRecommended);
    $('.description-count').text(descriptionFull.length);
    $('.title-count').closest('.input-limit-container').toggleClass('limit-warning', titleLenPx > titlePXRecommended);
    $('.description-count').closest('.input-limit-container').toggleClass('limit-warning', descriptionFull.length > descriptionRecommended);
  };


  var updateSERPPreview = function () {
    updateSERPInputCounts();
    var data = getPreviewData();
    if (!data.html) return;
    post('serp.update', data);
  };

  var getPreviewData = function () {
    try {
      var metrics = (settings.vars || {}).metrics;
      var titleRecommended = metrics.title.recommended;
      var titlePXRecommended = metrics.titlePx.recommended;
      var descriptionRecommended = metrics['meta-description'].recommended;
    } catch (e) {
      titleRecommended = 70;
      titlePXRecommended = 600;
      descriptionRecommended = 300;
    }

    var data = {};
    data.query = $.trim($('.input-group #input-preview-query').val());
    data.titleFull = $.trim($('.input-group #input-title').val());
    // data.title = Helpers.shortenStr(data.titleFull, titleRecommended);
    data.title = Helpers.shortenStrPx(data.titleFull, titlePXRecommended);
    if (data.titleFull.length > data.title.length) {
      data.title += '...';
    }
    data.descriptionFull = $.trim($('.input-group #input-description').val());
    data.description = Helpers.shortenStr(data.descriptionFull, descriptionRecommended);
    var keywords = data.query.split(/\s+/);
    keywords.map(function (keyword) {
      if (!keyword) return;
      var re = new RegExp('\\b(' + keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')\\b', 'ig');
      data.description = data.description.replace(re, '<b>$1</b>');
    });
    if (data.descriptionFull.length > descriptionRecommended) {
      data.description += ' ...';
    }
    data.url = $.trim($('.input-group #input-url').val());
    data.favicon = `https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=${encodeURIComponent(data.url)}&size=32`;
    data.domainName = Helpers.getDomainNameWithoutExt(data.url);
    data.host = Helpers.getHost(data.url);
    // data.host = data.url.replace(/\/$/, '').replace(/https?:\/\//, '');
    data.breadcrumbs = data.url
      .replace(/https?:\/\/[^/]+\//, '')
      .replace(/\/$/, '')
      .replace(/\.(php|htm|html)$/, '')
      .replace(/\//g, ' › ');
    if (data.breadcrumbs) data.breadcrumbs = ' › ' + data.breadcrumbs;
    data.date = $.trim($('.input-group #input-date').val());
    if (/^\d{4}-\d{2}-\d{2}$/.test(data.date)) {   // the date picker's value, shown the way Google prints dates (Nov 6, 2026)
      var picked = new Date(data.date + 'T00:00:00');
      if (!isNaN(picked.getTime())) data.date = picked.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    }
    data.richText = $.trim($('.input-group #input-richText').val());
    if (settings.vars && settings.vars.serp) {
      var template = settings.vars.serp.template;
      data.html = Mustache.render(template, data);
    }
    else {
      setStatus('.preview-status', 'No template found', 1000);
    }
    return data;
  };


  var setStatus = function (selector, text, timeout) {
    $(selector).html(text);
    setTimeout(function () {
      $(selector).text('');
    }, timeout);
  };


  /**
   * Google Location Simulator
   */

  var runLocationSimulator = function () {
    var data = getSimulatorData();
    if (!data.query) {
      setStatus('.location-status', i18n('searchEmptyQuery'), 1000);
      $('#input-location-query').focus();
      return;
    }
    post('serp.simulate', data);
  };


  var getSimulatorData = function () {
    var data = {};
    data.query = $.trim($('.input-group #input-location-query').val());
    data.location1 = {
      country: $('#input-location1Country_code').val(),
      lang: $('#input-location1Lng').val()
    };
    data.location2 = {
      country: $('#input-location2Country_code').val(),
      lang: $('#input-location2Lng').val()
    };
    data.highlightList = $.trim($('#input-locationHighlightList').val()).split(/\r?\n/).filter(function (str) {
      return !!str;
    });
    if (settings.vars && settings.vars.serp) {
      data.itemSelector = settings.vars.serp.selector;
      data.itemURLSelector = settings.vars.serp.itemURLSelector;
    }
    else {
      // console.log('no vars', settings.vars);
    }
    return data;
  };


  /**
   * Redirects
   */

  var processRedirects = function () {
    chrome.runtime.sendMessage({
      cmd: 'redirect.getInfo'
    }, function (data) {
      var redirectsHtml = renderRedirects(data);
      $('#redirects').html(redirectsHtml);
      Localize.localizeHTML($('#redirects')[0]);
      // $('#debug').text( JSON.stringify(data, '', '  ') );
    });
  };


  var renderRedirects = function (data) {
    var templateData = {
      redirectsCount: data.path.length - 1,
      path: []
    }
    if (templateData.redirectsCount < 1) return '';

    data.path.map(function (item, i) {
      if (item.type === 'normal') return;
      if (i === 0) {
        templateData.path.push({
          statusCode: '',
          redirectType: '',
          redirectUrl: item.url
        });
      }
      templateData.path.push({
        statusCode: item.statusCode,
        redirectType: item.redirectType,
        redirectUrl: item.redirectUrl
      });
    });
    var vars;
    try {
      vars = settings.vars.metrics.redirects;
      if (vars && vars.recommended && templateData.redirectsCount > vars.recommended) {
        templateData.hintHTML = '<a href="' + vars.link + '" target="_blank" class="hint block">' + vars.text + '</a>';
      }
    } catch (e) { }
    // console.log(templateData);
    var html = Mustache.render($('#tpl-redirects').text(), templateData);
    return html;
  };


  /**
   * Robots
   */

  var processRobots = function (metaRobots) {
    chrome.runtime.sendMessage({
      cmd: 'robots.getInfo'
    }, function (data) {
      data = data || {};
      // The response headers are only known when the page was loaded while the
      // extension was active; the robots.txt verdict does not depend on them.
      var headers = data.headers || {};
      var robotstxt = data.robotstxt || {};
      var templateData = {
        status: headers.status || i18n('Unknown')
      };
      if (headers.noindex) {
        templateData.noindex = true;
        templateData.noindexReason = 'header';
      }
      else if (metaRobots.noindex) {
        templateData.noindex = true;
        templateData.noindexReason = 'meta tag';
      }
      else if (robotstxt.allowedGooglebot === false) {
        templateData.noindex = true;
        templateData.noindexReason = 'robots.txt';
      }

      if (headers.nofollow) {
        templateData.nofollow = true;
        templateData.nofollowReason = 'header';
      }
      else if (metaRobots.nofollow) {
        templateData.nofollow = true;
        templateData.nofollowReason = 'meta tag';
      }

      // robots.txt verdict for Googlebot
      templateData.robotsTxtUrl = robotstxt.url || '';
      if (robotstxt.error) {
        templateData.robotsTxtUnknown = true;
        templateData.robotsTxtNote = i18n('CouldNotFetchRobotsTxt');
      }
      else if (robotstxt.exists === false) {
        templateData.robotsTxtNote = i18n('NoRobotsTxt');
      }
      else if (robotstxt.allowedGooglebot === false) {
        templateData.robotsTxtBlocked = true;
        templateData.robotsTxtNote = robotstxt.line ? i18n('RobotsTxtLine', [String(robotstxt.line)]) + (robotstxt.rule ? ': ' + robotstxt.rule : '') : '';
      }
      else if (typeof robotstxt.allowedGooglebot === 'undefined') {
        templateData.robotsTxtUnknown = true;
      }

      var html = Mustache.render($('#tpl-robots-table').text(), templateData);
      $('#robots').html(html);
      Localize.localizeHTML($('#robots')[0]);
    });
  };


  var post = function (cmd, data) {
    window.parent.postMessage({ cmd: Prefix.get(cmd), data: data }, '*');
  };


  return {
    init: init
  };

})().init();
