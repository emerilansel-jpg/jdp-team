var Options = (function () {

  var i18n = chrome.i18n.getMessage.bind(chrome);


  var init = function () {
    Localize.init();
    chrome.runtime.sendMessage({
      cmd: 'settings.get',
      data: {}
    }, function (settings) {
      initSettings(settings);
      // console.log(settings);
      initUI();
    });
  };


  var initSettings = function (settings) {
    for (var key in settings) {
      var id = '#input-' + key;
      var $node = $(id);
      if (!$node[0]) continue;
      if ($node.attr('type') === 'checkbox') {
        $(id).prop('checked', settings[key]);
      }
      else if ($node[0].tagName === 'TEXTAREA' || $node.attr('type') === 'number' || $node.attr('type') === 'text') {
        $node.val(settings[key]);
      }
    }
  };

  // 4.0.0: every control saves itself on change (no save button); a "Saved" note shows next to it for a moment
  var initUI = function () {
    var version = chrome.runtime.getManifest().version;
    $('#version-badge').text(i18n('ExtensionVersion', version));
    $('#version-foot').text('SEO Minion ' + version);
    $('body').on('change', 'input[id^="input-"], textarea[id^="input-"]', function () {
      saveControl(this);
    });
    $('.subnav a').click(function () {
      $('.subnav a').removeClass('on');
      $(this).addClass('on');
    });
    SmTips.init();
  };


  var saveControl = function (node) {
    var key = (node.id || '').replace('input-', '');
    if (node.tagName === 'INPUT') {
      if (node.type === 'checkbox') {
        setSetting(key, node.checked);
      }
      else if (node.type === 'number') {
        var number = parseInt(node.value, 10);
        setSetting(key, isNaN(number) ? 0 : number);
      }
    }
    else if (node.tagName === 'TEXTAREA') {
      setSetting(key, $.trim(node.value));
    }
    var $saved = $(node).closest('.setrow, .card').find('.saved').first();
    $saved.addClass('show');
    clearTimeout($saved.data('t'));
    $saved.data('t', setTimeout(function () { $saved.removeClass('show'); }, 1500));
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


  return {
    init: init
  };

})();


Options.init();
