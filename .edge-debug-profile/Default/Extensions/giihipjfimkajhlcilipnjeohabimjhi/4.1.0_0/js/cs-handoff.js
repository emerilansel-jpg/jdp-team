/**
 * The Rank Tracker's sign-in (4.1.0): the page's Sign in button opens keywordseverywhere.com/account/sign-in?for=seominion;
 * once the visitor is signed in there, /account/extension?app=seominion carries a one-time token for SEO Minion in
 * #sm-ext-handoff (the Keywords Everywhere extension has its own element on its own page and never sees this one).
 * This script hands the token to the background, which exchanges it for this browser's device, and tells the page
 * how it went. It runs on that one path only.
 */
(function () {
  var box = document.getElementById('sm-ext-handoff');
  var token = box ? box.getAttribute('data-token') : '';
  if (!box || !/^[A-Za-z0-9_-]{43}$/.test(token || '') || box.getAttribute('data-state') !== 'waiting') return;
  box.removeAttribute('data-token');   // one use
  try {
    chrome.runtime.sendMessage({ cmd: 'rank.signin', data: { token: token } }, function (res) {
      void chrome.runtime.lastError;
      box.setAttribute('data-state', res && res.ok ? 'done' : 'failed');
    });
  } catch (e) {
    box.setAttribute('data-state', 'failed');
  }
})();
