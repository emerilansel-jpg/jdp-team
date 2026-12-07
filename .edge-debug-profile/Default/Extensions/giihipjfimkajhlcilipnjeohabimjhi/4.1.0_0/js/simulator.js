(function(){

  var i18n = chrome.i18n.getMessage.bind(chrome);
  var $hintPopup = null;
  var mode = 'vs';
  var settings = {};


  var init = function(){
    Localize.init();
    initSettings(function(settings){
      initUI(settings);
      if (Helpers.getURLParam('single') === 'true') {
        mode = 'single';
        document.body.dataset.mode = 'single';
      }
      SERP.init({
        fnExecuteAgain: function(){
          $('#btn-location-exec').click();
        }
      });
    });
  };


  var initSettings = function(cbContinue){
    chrome.runtime.sendMessage({
      cmd: 'settings.get'
    }, function(_settings){
      settings = _settings;
      cbContinue(_settings);
    });
  };


  var initUI = function(settings){
    var $body = $('body');
    $hintPopup = $('<div/>')
      .attr('id', 'hint-popup')
      .appendTo( $('body') )
      .mouseleave(function(e){
        $hintPopup.hide();
      });

    $(".input-location-country").countrySelect({
      onlyCountries: SERP.getCountryCodes()
    });
    $(".input-location-lng").html( $('#tpl-lng-select').text() );

    'location1Country location2Country location1Lng location2Lng locationHighlightList'.split(' ').map(function(key){
      var selector = '#input-' + key;
      if (settings[key]) {
        if (key.indexOf('Country') !== -1) {
          $(selector).countrySelect('selectCountry', settings[key]);
        }
        else $(selector).val(settings[key]);
      }
      $(selector).change(function(){
        var id = this.id;
        var key = id.replace('input-', '');
        var value = this.value;
        if (key.indexOf('Country') !== -1) {
          value = $(this).countrySelect("getSelectedCountryData").iso2;
          var lng = SERP.getLanguageByCountryCode(value);
          if (lng) {
            var lngSelector = this.id.replace('Country', 'Lng');
            $('#' + lngSelector).val(lng).trigger('change');
          }
        }
        setSetting(key, value);
      });
    });

    $('#btn-location-exec').click(function(e){
      e.preventDefault();
      runLocationSimulator();
    });

    $('#btn-highlight-toggle').click(function(e){
      var $textarea = $('#input-locationHighlightList');
      if ($textarea.hasClass('hidden')) {
        $textarea.hide().removeClass('hidden').slideDown(400, resizeIframes);
        $('.highlight-arrow.arrow-dn').addClass('hidden');
        $('.highlight-arrow.arrow-up').removeClass('hidden');
      }
      else {
        $textarea.slideUp(400, resizeIframes);
        $textarea.addClass('hidden');
        $('.highlight-arrow.arrow-up').addClass('hidden');
        $('.highlight-arrow.arrow-dn').removeClass('hidden');
      }
      // setTimeout(resizeIframes, 1000);
    });

    $body.on('mouseenter', '.hint', function(e){
      var rect = e.target.getBoundingClientRect();
      $hintPopup.html(this.dataset.title)
        .show()
        .css('top', rect.top - 40)
        .css('left', rect.left)
        .css('max-width', '300px');
    });

    $body.on('mouseleave', '.hint', function(e){
      $hintPopup.hide();
    });

  };


  var runLocationSimulator = function(){
    var data = getSimulatorData();
    if (!data.query) {
      setStatus('.location-status', i18n('searchEmptyQuery'), 1000);
      $('#input-location-query').focus();
      return;
    }
    SERP.simulate(data);
  };


  var getSimulatorData = function(){
    var data = {};
    data.mode = mode;
    data.query = $.trim( $('.input-group #input-location-query').val() );
    data.location1 = {
      country: $('#input-location1Country_code').val(),
      lang: $('#input-location1Lng').val()
    };
    data.location2 = {
      country: $('#input-location2Country_code').val(),
      lang: $('#input-location2Lng').val()
    };
    data.highlightList = $.trim( $('#input-locationHighlightList').val() ).split(/\r?\n/).filter(function(str){
      return !!str;
    });
    if (settings.vars && settings.vars.serp) {
      data.itemSelector = settings.vars.serp.selector;
      data.itemURLSelector = settings.vars.serp.itemURLSelector;
    }
    else {
      // console.log('no vars', settings.vars);
    }
    data.iframeHeight = $(document).height() - $('.simulator-widget').height();
    return data;
  };


  var resizeIframes = function(){
    var iframeHeight = $(document).height() - $('.simulator-widget').height();
    SERP.resizeSimulator(iframeHeight);
  };


  var setSetting = function(key, value){
    chrome.runtime.sendMessage({
      cmd: 'settings.set',
      data: {
        key: key,
        value: value
      }
    });
  };


  var setStatus = function(selector, text, timeout){
    $(selector).html(text);
    setTimeout(function(){
      $(selector).text('');
    }, timeout);
  };


  return {
    init: init
  };

})().init();
