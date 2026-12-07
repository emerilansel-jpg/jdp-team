/**
 * Keywords Everywhere 12.0.0: the website-to-extension sign-in hand-off (docs/extension-auth.md 12.4). The popup's Sign in
 * button opens keywordseverywhere.com/account/sign-in?for=extension; after the code is verified there the site lands on
 * /account/extension, whose card carries a one-time token. This script hands the token to the background, which
 * exchanges it for this browser's device, then tells the page so it can say "done".
 */
(function(){
  var box = document.getElementById('ke-ext-handoff');
  if (!box) return;
  var token = box.getAttribute('data-token') || '';
  if (!token || box.getAttribute('data-state') !== 'waiting') return;
  box.setAttribute('data-state', 'sent');
  chrome.runtime.sendMessage({cmd: 'auth.handoff', data: {token: token}}, function(res){
    var ok = res && !res.error && res.data && res.data.signedIn;
    box.setAttribute('data-state', ok ? 'done' : 'failed');
  });
})();
