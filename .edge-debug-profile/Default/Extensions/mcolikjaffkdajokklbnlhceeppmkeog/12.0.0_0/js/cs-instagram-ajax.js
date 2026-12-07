(()=>{
  let xhr = XMLHttpRequest.prototype;
  if (xhr.__xtIgTap) return;   // already patched in this page (a second injection would store every answer twice)
  xhr.__xtIgTap = true;
  let send = xhr.send;
  // one load listener per XHR object however often send() runs on it (a reused object stored its answer once per
  // earlier send), and what is known when the request LEAVES: the page's path and the profile the request names
  // (reviewer round 1, R39 + R35)
  let sent = new WeakMap();
  let namedProfile = function(text){
    let m = /\/api\/v1\/feed\/user\/([\w.]+)\/username/.exec(text) || /(?:"|%22)username(?:"|%22)(?::|%3A)(?:"|%22)([\w.]+)/i.exec(text);
    return m ? m[1].toLowerCase() : '';
  };
  // the path an answer belongs to: the one at the time the request was sent, not at completion (an answer for
  // /alice/ that arrived on /bob/ was counted as Bob's). Only a request that names the profile now shown keeps the
  // current path (a request sent just before Instagram changed the address)
  let answerPath = function(st, url){
    let now = document.location.pathname;
    if (!st || st.path === now) return now;
    let named = namedProfile(url) || st.named;
    if (named && named === (now.split('/')[1] || '').toLowerCase()) return now;
    return st.path;
  };
  xhr.send = function(body) {
    let st = sent.get(this);
    if (!st) {
      st = {};
      sent.set(this, st);
      this.addEventListener("load", onLoad);
    }
    st.path = document.location.pathname;
    st.named = typeof body === 'string' ? namedProfile(body) : '';
    return send.apply(this, arguments);
  };
  let onLoad = function() {
      let url = this.responseURL;
      let path = answerPath(sent.get(this), url);
      if (url.indexOf('/graphql/query') === -1 && url.indexOf('/api/graphql') === -1 && url.indexOf('/api/v1/feed/user') === -1 && url.indexOf('api/v1/tags/web_info') === -1 && url.indexOf('/api/v1/fbsearch/web/top_serp') === -1) return;
      // the home feed, the inbox, stories and reels are never analysed: their answers stay out of the page
      // (2026-11-10 review, H23: every answer was copied into the DOM and logged)
      let skip = /^\/($|direct\b|stories\b|reels?\b|accounts\b|notifications\b)/;
      if (skip.test(document.location.pathname) || skip.test(path)) return;
      if (this.responseType === '' || this.responseType === 'text') {
        try {
          let response = this.responseText;
          JSON.parse(response);   // JSON answers only
          let node = document.createElement("template");
          node.className = 'xt-ig-tap';
          node.setAttribute("data-url", url);
          node.setAttribute("data-path", path);
          node.textContent = response;
          document.body.appendChild(node);
          let kept = document.querySelectorAll('body > template.xt-ig-tap');   // the newest 40 answers are enough
          for (let i = 0; i < kept.length - 40; i++) kept[i].remove();
        } catch (e) {}
      }
  };
})();
