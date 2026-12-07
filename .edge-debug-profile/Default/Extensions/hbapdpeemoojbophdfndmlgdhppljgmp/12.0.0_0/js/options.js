(function(){

  var settings = {};
  var status;


  var init = function(){
    initUI();
    // A setting changed somewhere else while this page is open (the popup's country or on/off switch, a widget's own
    // choice, the background) is taken over field by field: the page's next save then no longer writes its older copy
    // of that field back (2026-11-10 review, M2)
    chrome.storage.onChanged.addListener(function(changes, area){
      if (area !== 'local' || !changes.settings || !changes.settings.newValue) return;
      var now = changes.settings.newValue;
      var before = changes.settings.oldValue || {};
      Object.keys(now).forEach(function(key){
        if (JSON.stringify(now[key]) !== JSON.stringify(before[key])) settings[key] = now[key];
      });
      if ($('#country')[0] && $('#country').val() !== (settings.country || '')) $('#country').val(settings.country || '');
      updateSettingsBreakdown();
    });
    chrome.storage.local.get(['settings'], function( data ){
      if (data.settings) settings = data.settings;
      getPlan();
      updateSettingsBreakdown();
      processSettings();
      populateCountries();
      populateCurrencies();
    });
  };


  Object.defineProperty(String.prototype, 'capitalize', {
    value: function() {
      return this.charAt(0).toUpperCase() + this.slice(1);
    },
    enumerable: false
  });


  /** the plan block and the account block from the sign-in state (12.0.0: no key, docs/extension-auth.md 5.3) */
  var getPlan = function(){
    return new Promise(function(resolve, reject){
      chrome.runtime.sendMessage({cmd: 'auth.state'}, function(st){
        authState = st || null;
        renderAccount(st || {signedIn: false});
        updateSettingsBreakdown();
        if (!st || !st.signedIn) {
          $('#purchase-plan-btn').addClass('hidden');
          $('#plan-info').addClass('hidden');
          $('#email-box').addClass('hidden');
          resolve(null);
          return;
        }
        var me = st.me || {};
        var account = me.account || {};
        var plan = account.status === 'active' ? (account.plan || '') : '';
        var planImg = plan || 'legacy';
        var planText = account.plan_label || (plan).capitalize();
        var emailText = account.email || (st.device && st.device.email) || '';
        // the e-mail and the plan label come from the server: written as text into links built here (review M9)
        var $plan, $email;
        if (!plan) {
          $plan = $('<a href="#"/>').attr('data-to', '/ctl/subscriptions').text('No Plan Purchased');
          $email = $(document.createTextNode(emailText));
          $('#purchase-plan-btn').removeClass('hidden').attr('href', '#').attr('data-to', '/ctl/subscriptions');
        }
        else {
          $plan = $('<a href="#"/>').attr('data-to', '/ctl/subscriptions/plan-info').text(planText);
          $email = $('<a href="#"/>').attr('data-to', '/ctl/subscriptions/plan-info').text(emailText);
          $('#purchase-plan-btn').addClass('hidden');
        }
        // the credits line only while the answer carries a balance (today's plans); none after the pricing change (phase 1b)
        var creditsText = '';
        if (me.usage && typeof me.usage.credits === 'number') creditsText = me.usage.credits ? me.usage.credits.toLocaleString() + ' credits remaining' : 'No credits';
        $('#plan-info').removeClass('hidden');
        $('#email-box').removeClass('hidden');
        $('#email').empty().append($email);
        $('#credits').text( creditsText );
        $('#plan-info img').attr('src', `https://keywordseverywhere.com/img/plans/${planImg}.png`)
        $('#plan').empty().append($plan);
        resolve(me);
      });
    });
  };


  var showAccountState = function(name){
    $('#account .account-state').addClass('hidden');
    $('#account .account-state[data-state="' + name + '"]').removeClass('hidden');
  };

  var accountNotice = function(sel, text){
    var $n = $(sel);
    if (!text) { $n.addClass('hidden').text(''); return; }
    $n.removeClass('hidden').text(text);
  };

  var renderAccount = function(st){
    if (st.signedIn) {
      showAccountState('signed-in');
      var account = (st.me && st.me.account) || {};
      $('#signed-in-email').text(account.email || (st.device && st.device.email) || '');
      $('#signed-in-since').text(st.device && st.device.signed_in_at ? ' (since ' + new Date(st.device.signed_in_at).toLocaleDateString() + ')' : '');
      $('#lists-row').removeClass('hidden');
      renderLists();
      return;
    }
    $('#lists-row').addClass('hidden');
    showAccountState('signed-out');
    if (st.signedOut && st.signedOut.message) {
      accountNotice('#signin-notice', st.signedOut.message);
      chrome.runtime.sendMessage({cmd: 'auth.clearNotice'});
    }
    else if (st.keyRejected && st.keyRejected.message) {
      accountNotice('#signin-notice', st.keyRejected.message);
    }
  };

  /** the current list of this browser (docs/extension-auth.md 11): the popup's picker moved here (owner 2026-10-31) */
  var renderLists = function(){
    chrome.runtime.sendMessage({cmd: 'lists.get'}, function(res){
      var $sel = $('#current-list');
      $sel.find('option:not([value="0"])').remove();
      if (!res || res.error) return;
      (res.data.lists || []).forEach(function(l){
        $('<option/>').attr('value', l.id).text(l.name + ' (' + l.count + ')').appendTo($sel);
      });
      $('<option/>').attr('value', 'new').text('New list…').appendTo($sel);
      $sel.val(res.data.current_list_id ? String(res.data.current_list_id) : '0');
    });
  };

  var initAccountHandlers = function(){
    $('#current-list').change(function(){
      var id = parseInt(this.value, 10) || 0;
      if (this.value === 'new') {
        var name = prompt('Name of the new list (for example "Client: Acme Dental")');
        if (!name) { renderLists(); return; }
        chrome.runtime.sendMessage({cmd: 'lists.create', data: {name: name}}, function(res){
          if (!res || res.error) { status.error(res && res.data ? res.data : 'The list could not be created.'); renderLists(); return; }
          chrome.runtime.sendMessage({cmd: 'lists.setCurrent', data: {id: res.data.list.id}}, function(sel){
            void chrome.runtime.lastError;
            renderLists();   // shows the list that really is the destination now
            // the list exists either way; whether starred keywords go to it depends on this second answer (reviewer round 1, R47)
            if (!sel || sel.error) status.error('The list ' + res.data.list.name + ' was created, but it could not be selected' + (sel && sel.data ? ': ' + sel.data : '.') + ' Starred keywords still go to the list shown here.');
            else status.success('Starred keywords go to ' + res.data.list.name + '.', 3000);
          });
        });
        return;
      }
      chrome.runtime.sendMessage({cmd: 'lists.setCurrent', data: {id: id}}, function(res){
        if (!res || res.error) status.error(res && res.data ? res.data : 'The list could not be selected.');
        else status.success('Saved.', 2000);
      });
    });
    // the website does the sign-in (captcha there) and hands the device back through /account/extension (12.4)
    $('#btn-signin').click(function(e){
      e.preventDefault();
      chrome.runtime.sendMessage({cmd: 'auth.openLink', data: {to: '/account/sign-in?for=extension'}});
    });
    $('#btn-signout').click(function(e){
      e.preventDefault();
      chrome.runtime.sendMessage({cmd: 'auth.signOut'}, function(){
        settings.apiKey = '';   // the sign-out removed the old key from the stored settings
        chrome.runtime.sendMessage({cmd: 'settings.update'});
        getPlan();
      });
    });
    // links to the website: device-signed, they land signed in on the site session
    $(document).on('click', '[data-to]', function(e){
      e.preventDefault();
      chrome.runtime.sendMessage({cmd: 'auth.openLink', data: {to: this.dataset.to}});
    });
  };


  /** "Your current settings" (owner 2026-11-01): a JSON the customer copies into a mail to support; account facts from the
   *  sign-in state, every setting by name, never a credential (apiKey and the sign-in device are left out) */
  var authState = null;
  var updateSettingsBreakdown = function(){
    var names = function(type, on){
      var out = [];
      for (var key in SourceList) {
        if (SourceList[key].type === type && !!(settings.sourceList || {})[key] === on) out.push(SourceList[key].name.trim());
      }
      return out;
    };
    var onOff = function(keys){
      var out = {on: [], off: []};
      keys.split(' ').forEach(function(k){ out[settings[k] ? 'on' : 'off'].push(k); });
      return out;
    };
    var cond = function(k){   // "> 1000 and < 5000" or "off"
      if (!settings[k]) return 'off';
      var t = settings[k + 'Cond'] + ' ' + settings[k + 'Value'];
      if (settings[k + 'ValueSec'] !== '' && settings[k + 'ValueSec'] !== undefined && settings[k + 'ValueSec'] !== null) t += ' and ' + settings[k + 'CondSec'] + ' ' + settings[k + 'ValueSec'];
      return t;
    };
    // one key per line, arrays of strings on one line: readable in a mail without running to 100 lines
    var fmt = function(v, ind){
      if (Array.isArray(v)) return '[' + v.map(function(x){ return JSON.stringify(x); }).join(', ') + ']';
      if (v && typeof v === 'object') {
        var pad = ind + '  ';
        return '{\n' + Object.keys(v).map(function(k){ return pad + JSON.stringify(k) + ': ' + fmt(v[k], pad); }).join(',\n') + '\n' + ind + '}';
      }
      return JSON.stringify(v === undefined ? null : v);
    };
    var st = authState || {};
    var account = (st.me && st.me.account) || {};
    var view = {
      extension: chrome.runtime.getManifest().version,
      browser: navigator.userAgent,
      generated: new Date().toISOString(),
      account: st.signedIn ? {
        email: account.email || (st.device && st.device.email) || '',
        plan: account.plan_label || account.plan || 'none',
        status: account.status || '',
        credits: st.me && st.me.usage ? st.me.usage.credits : null,
        signed_in_at: st.device ? st.device.signed_in_at : null,
        default_list_id: (st.me && st.me.current_list_id) || 0
      } : 'signed out',
      country: settings.country || '',
      currency: settings.currency || '',
      dataSource: settings.dataSource || '',
      metrics: (function(){ var m = settings.metricsList || {}, out = {on: [], off: []}; ['vol', 'cpc', 'comp', 'trend'].forEach(function(k){ out[m[k] ? 'on' : 'off'].push(k); }); return out; })(),
      highlighting: {color: settings.highlightColor || '', volume: cond('highlightVolume'), cpc: cond('highlightCPC'), competition: cond('highlightComp')},
      websites: {on: names('site', true), off: names('site', false)},
      widgets: {on: names('widget', true), off: names('widget', false)},
      other: onOff('showAutocompleteButton showDifficultyMetrics showGoogleTrendChart showYoutubeAdvancedMetrics showAddAllButton showExportButton showMetricsForSuggestions showChartsForGoogleTrends showGoogleTraffic showGoogleMetrics showChatGPTactions'),
      metricsPosition: settings.googlePos || ''
    };
    $('#settings-json').text(fmt(view, ''));
  };


  var initUI = function(){

    // 12.0.0: one page of cards with a sticky section row (the chips scroll to the cards; the one in view is marked)
    $('#ext-version').text('Extension ' + chrome.runtime.getManifest().version);
    var $chips = $('.subnav a');
    $chips.click(function(e){
      e.preventDefault();
      var target = document.getElementById(this.hash.slice(1));
      if (target) target.scrollIntoView({behavior: 'smooth', block: 'start'});
      $chips.removeClass('on'); $(this).addClass('on');
    });
    if (window.IntersectionObserver) {
      var seen = {};
      var io = new IntersectionObserver(function(entries){
        entries.forEach(function(en){ seen[en.target.id] = en.isIntersecting; });
        var first = $chips.toArray().find(function(a){ return seen[a.hash.slice(1)]; });
        if (first) { $chips.removeClass('on'); $(first).addClass('on'); }
      }, {rootMargin: '-80px 0px -60% 0px'});
      $chips.each(function(){ var t = document.getElementById(this.hash.slice(1)); if (t) io.observe(t); });
    }

    status = new Helpers.Status( $('#status'), {
      show: {method: 'slideDown', params: []},
      hide: {method: 'slideUp', params: []}
    } );

    $('input, select').change(function(e){
      // custom handler for sources list
      if (this.dataset.source) return;
      if (this.dataset.metric) return;
      if (this.dataset.selector) return;
      if (this.type === 'file') return;   // the import control is not a setting
      var id = this.id;
      if (!id) return;
      if (this.type === 'checkbox') settings[id] = this.checked;
      else if (this.type === 'number') {
        settings[id] = parseFloat(this.value) || '';
      }
      else if (this.type === 'radio') {
        var key = this.name.replace('input-', '');
        settings[key] = this.value;
      }
      else settings[id] = $.trim(this.value);
      saveSettings();
      updateSettingsBreakdown();
    });

    $('.section-toggle').change(function(e){
      var selector = this.dataset.selector;
      var $inputs = $(selector + ' input[type=checkbox]');
      var checked = this.checked;
      $inputs.map(function(i, node){
        node.checked = checked;
        if (selector === '#miscList') {
          settings[node.id] = checked;
        }
        else settings.sourceList[node.dataset.source] = checked;
      });
      saveSettings();
    });

    initAccountHandlers();

    $('#reset-btn').click(function() {
      $('#reset-modal').fadeIn();
    });

    $('#reset-no').click(function() {
      $('#reset-modal').fadeOut();
    });

    $('#reset-confirm').click(function() {
      chrome.runtime.sendMessage({
          cmd: 'settings.reset',
          data: {
            apiKey: settings.apiKey
          }
        }, function(){
        document.location.reload();
      });
    });

    $('#copy-settings').click(function() {
      var $b = $(this), text = $('#settings-json').text();
      var done = function(){ $b.text('Copied'); setTimeout(function(){ $b.text('Copy'); }, 2000); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function(){ status.error('Select the text and copy it with Ctrl+C.'); });
      else { var r = document.createRange(); r.selectNodeContents($('#settings-json')[0]); var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r); document.execCommand('copy'); done(); }
    });

    $('#export-btn').click(function() {
      downloadSettings();   // 12.0.0: the export never carries a credential
    });

    $('#import-btn').click(function() {
      $('#import-file').click();
    });

    $('#import-file').change(function(event) {
      const file = event.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
          try {
            const importedSettings = JSON.parse(e.target.result);
            if (!importedSettings || typeof importedSettings !== 'object' || Array.isArray(importedSettings)) throw new Error('not a settings file');
            delete importedSettings.apiKey;   // 12.0.0: a settings file never brings a key (saveSettings keeps the stored one)
            if (!importedSettings.sourceList || typeof importedSettings.sourceList !== 'object') importedSettings.sourceList = settings.sourceList;   // a file without the list would switch every site off
            if (!importedSettings.metricsList || typeof importedSettings.metricsList !== 'object') importedSettings.metricsList = settings.metricsList;
            settings = importedSettings;
            saveSettings(function(){
              document.location.reload();
            });
          } catch (err) {
            alert('Failed to import settings: Invalid JSON format.');
          }
        };
        reader.readAsText(file);
      }
    });

  };


  function downloadSettings() {
    const today = new Date().toISOString().slice(0, 10); // Format as YYYY-MM-DD
    let exportData = { ...settings };
    delete exportData.apiKey;   // the file never carries the old key
    const filename = `ke-settings-${today}.json`;

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(exportData, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", filename);
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  }


  var processSettings = function(){
    processHighlightSettings();
    $('[name=input-dataSource][value="' + String(settings.dataSource || '').replace(/[^\w-]/g, '') + '"]').prop('checked', true);
    $('#showAddAllButton').prop('checked', !!settings.showAddAllButton);
    $('#showExportButton').prop('checked', !!settings.showExportButton);
    $('#showChatGPTactions').prop('checked', !!settings.showChatGPTactions);
    $('#showMetricsForSuggestions').prop('checked', !!settings.showMetricsForSuggestions);
    $('#showChartsForGoogleTrends').prop('checked', !!settings.showChartsForGoogleTrends);
    $('#showAutocompleteButton').prop('checked', !!settings.showAutocompleteButton);
    $('#showDifficultyMetrics').prop('checked', !!settings.showDifficultyMetrics);
    $('#showGoogleTraffic').prop('checked', !!settings.showGoogleTraffic);
    $('#showGoogleMetrics').prop('checked', !!settings.showGoogleMetrics);
    $('#showGoogleTrendChart').prop('checked', !!settings.showGoogleTrendChart);
    $('#showYoutubeAdvancedMetrics').prop('checked', !!settings.showYoutubeAdvancedMetrics);
    $('#googlePos').val(settings.googlePos);

    $('#sourceList').append(getSourceListTable('site', true));
    $('#widgetsList').append(getSourceListTable('widget', false));
    for (var key in settings.metricsList) {
      var checked = settings.metricsList[key];
      $('input[data-metric="' + key + '"]').prop('checked', checked);
    }
    initSourceListClickHandlers();
    initMeticsListClickHandlers();

    $('.section-toggle').map(function(i, node){
      var selector = node.dataset.selector;
      var off = true;
      $(selector + ' input[type=checkbox]').map(function(j, input){
        if (input.checked) off = false;
      });
      node.checked = !off;
    });
  };

  var getSourceListTable = function(type, useThreeColumns) {
    const items = [];

    for (var key in SourceList) {
      var item = SourceList[key];
      if (item.type !== type) continue;

      items.push($(getSourceInputHTML(key, item.name, item.type === 'widget')));
    }
    return items;   // the containers (#sourceList, #widgetsList) are CSS grids (css/ke-ui.css .checks)
  };


  var processHighlightSettings = function(){
    'highlightVolume highlightCPC highlightComp'.split(' ').map(function(key){
      var isChecked = !!settings[key];

      ['', 'Sec'].map(function(suffix){
        var condId = key + 'Cond' + suffix;
        var valId = key + 'Value' + suffix;
        $('#' + key).prop('checked', isChecked);
        if (typeof settings[condId] !== 'undefined') {
          $('#' + condId).val( settings[condId] );
        }
        if (typeof settings[valId] !== 'undefined' && settings[valId] !== '') {
          $('#' + valId).val( settings[valId] );
        }
      });

      /**
       * Open the highlighting conditions for the particular setting
       **/
      if (isChecked) {
        $('#' + key).parent('.group-row').next().addClass('open');
      }

      /**
       * Enable collapse on toggle change
       **/
      $('#' + key).on('change', function(e) {
        var target = e.target;
        var row = $(target).parent('.group-row').next();

        if (target.checked) {
          row.addClass('open');
        } else {
          row.removeClass('open');
        }
      });
    });
    if (settings.highlightColor) $('#highlightColor').val(settings.highlightColor);
  };


  var getSourceInputHTML = function( key, name, splitSites ) {
    var checked = '';
    if (settings.sourceList && settings.sourceList[key]) {
      checked = 'checked';
    }
    // the widget names carry their sites in brackets: name on one line, the sites muted under it (mockup, owner 2026-10-31)
    var m = splitSites ? /^(.*?)\s*\((.*)\)\s*$/.exec(name) : null;
    var text = m ? `<span><span class="t">${m[1]}</span><span class="m">${m[2]}</span></span>` : `<span><span class="t">${name}</span></span>`;
    var html = `<label for="${key}" class="check top"><input type="checkbox" id="${key}" data-source="${key}" ${checked}>${text}</label>`;
    return html;
  };


  var initSourceListClickHandlers = function(){
    $('#sourceList input[type=checkbox], #widgetsList input[type=checkbox]').change(function(e){
      var checked = this.checked;
      var src = this.dataset.source;
      settings.sourceList[src] = checked;
      saveSettings();
      updateSettingsBreakdown();
    });
  };


  var initMeticsListClickHandlers = function(){
    $('#metricsList input[type=checkbox]').change(function(e){
      var checked = this.checked;
      var metric = this.dataset.metric;
      settings.metricsList[metric] = checked;
      saveSettings();
      updateSettingsBreakdown();
    });
  };


  var populateCountries = function(){
    chrome.runtime.sendMessage({cmd: 'api.getCountries'}, function(json){
      if (!json || !Object.keys(json).length) {
        status.error('An error has occured');
        return;
      }
      for (var key in json) {
        var $option = $('<option/>')
          .attr('value', key)
          .text(json[key]);
        if (settings.country === key) $option.attr('selected', 'true');
        $option.appendTo($('#country'));
      }
    });
  };


  var populateCurrencies = function(){
    chrome.runtime.sendMessage({cmd: 'api.getCurrencies'}, function(json){
      if (!json || !Object.keys(json).length) {
        status.error('An error has occured');
        return;
      }
      for (var key in json) {
        var $option = $('<option/>')
          .attr('value', key)
          .text(json[key]);
        if (settings.currency === key) $option.attr('selected', 'true');
        $option.appendTo($('#currency'));
      }
    });
  };


  var saveSettings = function(cbContinue){
    // the old API key belongs to the background (Auth removes it at sign-out and after 60 days): this page keeps
    // whatever is stored now, never its own older copy (2026-11-10 review, K1/M2)
    chrome.storage.local.get(['settings'], function(data){
      settings.apiKey = (data.settings && data.settings.apiKey) || '';
      chrome.storage.local.set({settings: settings}, function(){
        chrome.runtime.sendMessage({cmd: 'settings.update'});
        if (cbContinue) cbContinue();
      });
    });
    updateSettingsBreakdown();   // the support JSON follows every change
  };


  return {
    init: init
  };

})().init();

// help icons (12.0.0, owner 2026-11-01): the help text of each setting lives in the icon's data-tip and shows in one shared
// tooltip on hover, keyboard focus or a click; a click inside a label must not toggle the label's control
(function () {
  var $tip = $('<div id="tip" role="tooltip"/>').appendTo('body'), cur = null;
  function show(el) {
    if (cur) $(cur).removeClass('on');
    cur = el;
    $(el).addClass('on');
    $tip.text(el.getAttribute('data-tip') || '').addClass('show');
    var r = el.getBoundingClientRect(), tw = $tip.outerWidth(), th = $tip.outerHeight();
    var left = Math.max(8, Math.min(r.left + r.width / 2 - tw / 2, window.innerWidth - tw - 8)) + window.scrollX;
    var top = (r.bottom + 8 + th > window.innerHeight ? r.top - th - 8 : r.bottom + 8) + window.scrollY;   // above the icon near the bottom edge
    $tip.css({ left: left + 'px', top: top + 'px' });
  }
  function hide() {
    if (cur) $(cur).removeClass('on');
    cur = null;
    $tip.removeClass('show');
  }
  $(document)
    .on('mouseenter focus', '.hi', function () { show(this); })
    .on('mouseleave blur', '.hi', hide)
    .on('click', '.hi', function (e) { e.preventDefault(); e.stopPropagation(); show(this); })
    .on('keydown', function (e) { if (e.key === 'Escape') hide(); });
  $(window).on('scroll', hide);   // the position goes stale; mouseleave/blur hide it otherwise
})();
