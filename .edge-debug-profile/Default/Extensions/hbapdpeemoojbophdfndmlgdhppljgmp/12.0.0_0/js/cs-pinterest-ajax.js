(()=>{
  let xhr = XMLHttpRequest.prototype;
  if (xhr.__xtPinTap) return;   // already patched in this page (a second injection would store every answer twice)
  xhr.__xtPinTap = true;
  let send = xhr.send;
  // one load listener per XHR object however often send() runs on it: a reused object stored its answer once per
  // earlier send (reviewer round 1, R39)
  let tapped = new WeakSet();
  xhr.send = function() {
    if (!tapped.has(this)) {
      tapped.add(this);
      this.addEventListener("load", onLoad);
    }
    return send.apply(this, arguments);
  };
  let onLoad = function() {
      let url = this.responseURL;
      let ignore = true;
      if (url.indexOf('resource/BaseSearchResource/get/') !== -1) ignore = false;
      if (url.indexOf('resource/BoardContentRecommendationResource/') !== -1) ignore = false;
      if (url.indexOf('resource/PinResource/get/') !== -1) ignore = false;
      if (url.indexOf('UserActivityPinsResource/get/') !== -1) ignore = false;
      if (ignore) return;
      if (this.responseType === '' || this.responseType === 'text') {
        try {
          let response = this.responseText;
          var json = JSON.parse(response);
          let node = document.createElement("template");
          node.setAttribute("data-url", url);
          node.setAttribute("data-resource", json.request_identifier);
          if (url.indexOf('resource/BoardContentRecommendationResource/') !== -1) {
            node.setAttribute("data-res", "BoardContentRecommendationResource");
          }
          else if (url.indexOf('BaseSearchResource') !== -1) {
            node.setAttribute("data-res", "BaseSearchResource");
          }
          else if (url.indexOf('UserActivityPinsResource') !== -1) {
            node.setAttribute("data-res", "UserActivityPinsResource");
          }
          else if (json.resource.options.id) {
            node.setAttribute("data-pinid", json.resource.options.id);
          }
          node.textContent = response;
          document.body.appendChild(node);
          // the newest 30 answers stay (they were kept for the life of the tab; 2026-11-10 review, M71)
          let kept = document.querySelectorAll('body > template[data-resource]');
          for (let i = 0; i < kept.length - 30; i++) kept[i].remove();
        } catch (e) {}
      }
  };
})();
