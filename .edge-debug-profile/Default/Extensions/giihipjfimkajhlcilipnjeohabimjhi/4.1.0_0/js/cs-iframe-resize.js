var getURLParam = function(sParam, locationObj) {
  if (!locationObj) locationObj = document.location;
  var sPageURL = locationObj.search.substring(1);
  var sURLVariables = sPageURL.split('&');
  for (var i = 0; i < sURLVariables.length; i++)
  {
    var sParameterName = sURLVariables[i].split('=');
    if (sParameterName[0] == sParam)
    {
      return sParameterName[1];
    }
  }
};


window.onload = function() {
  // 4.0.0: the content's height, not the body's (the widget page gives html and body height 100%, so body.offsetHeight
  // is the frame's own height and the sidebar grew the frame to 160 px for two lines of text)
  var bottom = 0;
  var kids = document.body.children;
  for (var i = 0; i < kids.length; i++) {
    var r = kids[i].getBoundingClientRect();
    if (r.bottom > bottom) bottom = r.bottom;
  }
  var data = {
    height: Math.ceil(bottom + window.scrollY) || document.body.offsetHeight,
    from: getURLParam('from')
  };
  window.parent.postMessage({cmd: 'smin-banner-resize', data: data}, '*');
};
