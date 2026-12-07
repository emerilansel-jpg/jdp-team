var Popover = (function(){

  var root = null;


  var el = function(tag, cls, text){
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (typeof text === 'string') node.textContent = text;
    return node;
  };


  // one figure as a chip: the label muted, the value bold (the chips of the Trend Data card; restyle 2026-11-11, owner)
  var chip = function(label, value){
    var node = el('span', 'xtkwd-chip');
    node.appendChild(el('span', 'xtkwd-chip-label', label));
    node.appendChild(el('span', 'xtkwd-chip-value', String(value)));
    return node;
  };


  var inject = function( data, text ){
    root = document.createElement('div');
    root.id = 'xtkwd-root';
    var card = el('div', 'xtkwd-card');
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-label', 'Keywords Everywhere keyword data');

    var head = el('div', 'xtkwd-head');
    var mark = document.createElement('img');
    mark.className = 'xtkwd-mark';
    mark.alt = '';
    mark.src = chrome.runtime.getURL('/img/icon24.png');
    head.appendChild(mark);
    head.appendChild(el('span', 'xtkwd-brand', 'Keywords Everywhere'));
    var close = el('button', 'xtkwd-close', '×');
    close.type = 'button';
    close.setAttribute('aria-label', 'Close');
    head.appendChild(close);
    card.appendChild(head);

    var item = JSON.parse(data);
    if (item.keyword) {
      var title = el('div', 'xtkwd-keyword');
      // the keyword is the selected page text, echoed by the server: as text, never as HTML (2026-11-10 review, H8)
      title.innerHTML = Common.appendStar(Common.escapeHtml(item.keyword), item, 'prepend') || Common.escapeHtml(item.keyword);
      card.appendChild(title);
      var metricsList = (Starter.getSettings() || {}).metricsList || {};
      if (item.vol === '-' || typeof item.vol === 'undefined') {
        card.appendChild(el('p', 'xtkwd-none', 'No search volume data for this keyword.'));
      }
      else {
        // the same figures, in the same order and under the same settings as before (Common.getResultStr)
        var chips = el('div', 'xtkwd-chips');
        if (metricsList.vol) chips.appendChild(chip('Search volume', item.vol + '/mo'));
        if (metricsList.cpc && item.cpc !== '-') chips.appendChild(chip('CPC', item.cpc));
        if (metricsList.comp) chips.appendChild(chip('Competition', item.competition));
        if (chips.childNodes.length) card.appendChild(chips);
        if (metricsList.trend) {
          var dark = !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
          var trendHTML = Common.getTrendImgHTML(item.trend, dark, {sizeFactor: 3, color: dark ? '#b7b1a5' : '#5f6368'});
          if (trendHTML) {
            var trend = el('div', 'xtkwd-trend');
            trend.appendChild(el('span', 'xtkwd-chip-label', 'Trend, last 12 months'));
            var holder = el('span', 'xtkwd-trend-img');
            holder.innerHTML = trendHTML;   // built by Common from numbers only
            trend.appendChild(holder);
            card.appendChild(trend);
          }
        }
      }
    }
    else {
      var none = el('p', 'xtkwd-none');
      none.appendChild(document.createTextNode('No metrics found for '));
      none.appendChild(el('strong', '', '"' + text + '"'));
      card.appendChild(none);
    }
    document.body.appendChild(root);
    root.appendChild(card);
    root.addEventListener('click', function(e){
      if (e.target && typeof e.target.className === 'string' && e.target.className.indexOf('xt-star') !== -1 ) return;
      hide();
    });
  };


  // Every lookup builds its own popover: a popover that is still open is replaced by the new result, and one the
  // page removed or moved elsewhere is not reused (reviewer round 4, R4-03: after a host page had removed the
  // element, the next lookups only switched the detached element to "visible", so nothing appeared until a reload).
  var show = function( data, text ){
    hide();
    inject( data, text );
  };


  // safe to call at any time and any number of times: the element is taken out of wherever it is now, if anywhere
  var hide = function(){
    var node = root;
    root = null;
    if (!node) return;
    try {
      if (node.parentNode) node.parentNode.removeChild(node);
    } catch (e) {}
  };


  return {
    show: show,
    hide: hide
  };

})();
