(function(){"use strict";var Gr=typeof globalThis<"u"?globalThis:typeof window<"u"?window:typeof global<"u"?global:typeof self<"u"?self:{},Kr={exports:{}};(function(n,e){(function(t,r){r(n)})(typeof globalThis<"u"?globalThis:typeof self<"u"?self:Gr,function(t){if(!(globalThis.chrome&&globalThis.chrome.runtime&&globalThis.chrome.runtime.id))throw new Error("This script should only be loaded in a browser extension.");if(globalThis.browser&&globalThis.browser.runtime&&globalThis.browser.runtime.id)t.exports=globalThis.browser;else{const r="The message port closed before a response was received.",i=s=>{const a={alarms:{clear:{minArgs:0,maxArgs:1},clearAll:{minArgs:0,maxArgs:0},get:{minArgs:0,maxArgs:1},getAll:{minArgs:0,maxArgs:0}},bookmarks:{create:{minArgs:1,maxArgs:1},get:{minArgs:1,maxArgs:1},getChildren:{minArgs:1,maxArgs:1},getRecent:{minArgs:1,maxArgs:1},getSubTree:{minArgs:1,maxArgs:1},getTree:{minArgs:0,maxArgs:0},move:{minArgs:2,maxArgs:2},remove:{minArgs:1,maxArgs:1},removeTree:{minArgs:1,maxArgs:1},search:{minArgs:1,maxArgs:1},update:{minArgs:2,maxArgs:2}},browserAction:{disable:{minArgs:0,maxArgs:1,fallbackToNoCallback:!0},enable:{minArgs:0,maxArgs:1,fallbackToNoCallback:!0},getBadgeBackgroundColor:{minArgs:1,maxArgs:1},getBadgeText:{minArgs:1,maxArgs:1},getPopup:{minArgs:1,maxArgs:1},getTitle:{minArgs:1,maxArgs:1},openPopup:{minArgs:0,maxArgs:0},setBadgeBackgroundColor:{minArgs:1,maxArgs:1,fallbackToNoCallback:!0},setBadgeText:{minArgs:1,maxArgs:1,fallbackToNoCallback:!0},setIcon:{minArgs:1,maxArgs:1},setPopup:{minArgs:1,maxArgs:1,fallbackToNoCallback:!0},setTitle:{minArgs:1,maxArgs:1,fallbackToNoCallback:!0}},browsingData:{remove:{minArgs:2,maxArgs:2},removeCache:{minArgs:1,maxArgs:1},removeCookies:{minArgs:1,maxArgs:1},removeDownloads:{minArgs:1,maxArgs:1},removeFormData:{minArgs:1,maxArgs:1},removeHistory:{minArgs:1,maxArgs:1},removeLocalStorage:{minArgs:1,maxArgs:1},removePasswords:{minArgs:1,maxArgs:1},removePluginData:{minArgs:1,maxArgs:1},settings:{minArgs:0,maxArgs:0}},commands:{getAll:{minArgs:0,maxArgs:0}},contextMenus:{remove:{minArgs:1,maxArgs:1},removeAll:{minArgs:0,maxArgs:0},update:{minArgs:2,maxArgs:2}},cookies:{get:{minArgs:1,maxArgs:1},getAll:{minArgs:1,maxArgs:1},getAllCookieStores:{minArgs:0,maxArgs:0},remove:{minArgs:1,maxArgs:1},set:{minArgs:1,maxArgs:1}},devtools:{inspectedWindow:{eval:{minArgs:1,maxArgs:2,singleCallbackArg:!1}},panels:{create:{minArgs:3,maxArgs:3,singleCallbackArg:!0},elements:{createSidebarPane:{minArgs:1,maxArgs:1}}}},downloads:{cancel:{minArgs:1,maxArgs:1},download:{minArgs:1,maxArgs:1},erase:{minArgs:1,maxArgs:1},getFileIcon:{minArgs:1,maxArgs:2},open:{minArgs:1,maxArgs:1,fallbackToNoCallback:!0},pause:{minArgs:1,maxArgs:1},removeFile:{minArgs:1,maxArgs:1},resume:{minArgs:1,maxArgs:1},search:{minArgs:1,maxArgs:1},show:{minArgs:1,maxArgs:1,fallbackToNoCallback:!0}},extension:{isAllowedFileSchemeAccess:{minArgs:0,maxArgs:0},isAllowedIncognitoAccess:{minArgs:0,maxArgs:0}},history:{addUrl:{minArgs:1,maxArgs:1},deleteAll:{minArgs:0,maxArgs:0},deleteRange:{minArgs:1,maxArgs:1},deleteUrl:{minArgs:1,maxArgs:1},getVisits:{minArgs:1,maxArgs:1},search:{minArgs:1,maxArgs:1}},i18n:{detectLanguage:{minArgs:1,maxArgs:1},getAcceptLanguages:{minArgs:0,maxArgs:0}},identity:{launchWebAuthFlow:{minArgs:1,maxArgs:1}},idle:{queryState:{minArgs:1,maxArgs:1}},management:{get:{minArgs:1,maxArgs:1},getAll:{minArgs:0,maxArgs:0},getSelf:{minArgs:0,maxArgs:0},setEnabled:{minArgs:2,maxArgs:2},uninstallSelf:{minArgs:0,maxArgs:1}},notifications:{clear:{minArgs:1,maxArgs:1},create:{minArgs:1,maxArgs:2},getAll:{minArgs:0,maxArgs:0},getPermissionLevel:{minArgs:0,maxArgs:0},update:{minArgs:2,maxArgs:2}},pageAction:{getPopup:{minArgs:1,maxArgs:1},getTitle:{minArgs:1,maxArgs:1},hide:{minArgs:1,maxArgs:1,fallbackToNoCallback:!0},setIcon:{minArgs:1,maxArgs:1},setPopup:{minArgs:1,maxArgs:1,fallbackToNoCallback:!0},setTitle:{minArgs:1,maxArgs:1,fallbackToNoCallback:!0},show:{minArgs:1,maxArgs:1,fallbackToNoCallback:!0}},permissions:{contains:{minArgs:1,maxArgs:1},getAll:{minArgs:0,maxArgs:0},remove:{minArgs:1,maxArgs:1},request:{minArgs:1,maxArgs:1}},runtime:{getBackgroundPage:{minArgs:0,maxArgs:0},getPlatformInfo:{minArgs:0,maxArgs:0},openOptionsPage:{minArgs:0,maxArgs:0},requestUpdateCheck:{minArgs:0,maxArgs:0},sendMessage:{minArgs:1,maxArgs:3},sendNativeMessage:{minArgs:2,maxArgs:2},setUninstallURL:{minArgs:1,maxArgs:1}},sessions:{getDevices:{minArgs:0,maxArgs:1},getRecentlyClosed:{minArgs:0,maxArgs:1},restore:{minArgs:0,maxArgs:1}},storage:{local:{clear:{minArgs:0,maxArgs:0},get:{minArgs:0,maxArgs:1},getBytesInUse:{minArgs:0,maxArgs:1},remove:{minArgs:1,maxArgs:1},set:{minArgs:1,maxArgs:1}},managed:{get:{minArgs:0,maxArgs:1},getBytesInUse:{minArgs:0,maxArgs:1}},sync:{clear:{minArgs:0,maxArgs:0},get:{minArgs:0,maxArgs:1},getBytesInUse:{minArgs:0,maxArgs:1},remove:{minArgs:1,maxArgs:1},set:{minArgs:1,maxArgs:1}}},tabs:{captureVisibleTab:{minArgs:0,maxArgs:2},create:{minArgs:1,maxArgs:1},detectLanguage:{minArgs:0,maxArgs:1},discard:{minArgs:0,maxArgs:1},duplicate:{minArgs:1,maxArgs:1},executeScript:{minArgs:1,maxArgs:2},get:{minArgs:1,maxArgs:1},getCurrent:{minArgs:0,maxArgs:0},getZoom:{minArgs:0,maxArgs:1},getZoomSettings:{minArgs:0,maxArgs:1},goBack:{minArgs:0,maxArgs:1},goForward:{minArgs:0,maxArgs:1},highlight:{minArgs:1,maxArgs:1},insertCSS:{minArgs:1,maxArgs:2},move:{minArgs:2,maxArgs:2},query:{minArgs:1,maxArgs:1},reload:{minArgs:0,maxArgs:2},remove:{minArgs:1,maxArgs:1},removeCSS:{minArgs:1,maxArgs:2},sendMessage:{minArgs:2,maxArgs:3},setZoom:{minArgs:1,maxArgs:2},setZoomSettings:{minArgs:1,maxArgs:2},update:{minArgs:1,maxArgs:2}},topSites:{get:{minArgs:0,maxArgs:0}},webNavigation:{getAllFrames:{minArgs:1,maxArgs:1},getFrame:{minArgs:1,maxArgs:1}},webRequest:{handlerBehaviorChanged:{minArgs:0,maxArgs:0}},windows:{create:{minArgs:0,maxArgs:1},get:{minArgs:1,maxArgs:2},getAll:{minArgs:0,maxArgs:1},getCurrent:{minArgs:0,maxArgs:1},getLastFocused:{minArgs:0,maxArgs:1},remove:{minArgs:1,maxArgs:1},update:{minArgs:2,maxArgs:2}}};if(Object.keys(a).length===0)throw new Error("api-metadata.json has not been included in browser-polyfill");class c extends WeakMap{constructor(h,v=void 0){super(v),this.createItem=h}get(h){return this.has(h)||this.set(h,this.createItem(h)),super.get(h)}}const u=f=>f&&typeof f=="object"&&typeof f.then=="function",o=(f,h)=>(...v)=>{s.runtime.lastError?f.reject(new Error(s.runtime.lastError.message)):h.singleCallbackArg||v.length<=1&&h.singleCallbackArg!==!1?f.resolve(v[0]):f.resolve(v)},l=f=>f==1?"argument":"arguments",d=(f,h)=>function(A,...D){if(D.length<h.minArgs)throw new Error(`Expected at least ${h.minArgs} ${l(h.minArgs)} for ${f}(), got ${D.length}`);if(D.length>h.maxArgs)throw new Error(`Expected at most ${h.maxArgs} ${l(h.maxArgs)} for ${f}(), got ${D.length}`);return new Promise(($,V)=>{if(h.fallbackToNoCallback)try{A[f](...D,o({resolve:$,reject:V},h))}catch(w){console.warn(`${f} API method doesn't seem to support the callback parameter, falling back to call it without a callback: `,w),A[f](...D),h.fallbackToNoCallback=!1,h.noCallback=!0,$()}else h.noCallback?(A[f](...D),$()):A[f](...D,o({resolve:$,reject:V},h))})},p=(f,h,v)=>new Proxy(h,{apply(A,D,$){return v.call(D,f,...$)}});let g=Function.call.bind(Object.prototype.hasOwnProperty);const m=(f,h={},v={})=>{let A=Object.create(null),D={has(V,w){return w in f||w in A},get(V,w,j){if(w in A)return A[w];if(!(w in f))return;let P=f[w];if(typeof P=="function")if(typeof h[w]=="function")P=p(f,f[w],h[w]);else if(g(v,w)){let Ne=d(w,v[w]);P=p(f,f[w],Ne)}else P=P.bind(f);else if(typeof P=="object"&&P!==null&&(g(h,w)||g(v,w)))P=m(P,h[w],v[w]);else if(g(v,"*"))P=m(P,h[w],v["*"]);else return Object.defineProperty(A,w,{configurable:!0,enumerable:!0,get(){return f[w]},set(Ne){f[w]=Ne}}),P;return A[w]=P,P},set(V,w,j,P){return w in A?A[w]=j:f[w]=j,!0},defineProperty(V,w,j){return Reflect.defineProperty(A,w,j)},deleteProperty(V,w){return Reflect.deleteProperty(A,w)}},$=Object.create(f);return new Proxy($,D)},E=f=>({addListener(h,v,...A){h.addListener(f.get(v),...A)},hasListener(h,v){return h.hasListener(f.get(v))},removeListener(h,v){h.removeListener(f.get(v))}}),R=new c(f=>typeof f!="function"?f:function(v){const A=m(v,{},{getContent:{minArgs:0,maxArgs:0}});f(A)}),x=new c(f=>typeof f!="function"?f:function(v,A,D){let $=!1,V,w=new Promise(Ye=>{V=function(Y){$=!0,Ye(Y)}}),j;try{j=f(v,A,V)}catch(Ye){j=Promise.reject(Ye)}const P=j!==!0&&u(j);if(j!==!0&&!P&&!$)return!1;const Ne=Ye=>{Ye.then(Y=>{D(Y)},Y=>{let fn;Y&&(Y instanceof Error||typeof Y.message=="string")?fn=Y.message:fn="An unexpected error occurred",D({__mozWebExtensionPolyfillReject__:!0,message:fn})}).catch(Y=>{console.error("Failed to send onMessage rejected reply",Y)})};return Ne(P?j:w),!0}),C=({reject:f,resolve:h},v)=>{s.runtime.lastError?s.runtime.lastError.message===r?h():f(new Error(s.runtime.lastError.message)):v&&v.__mozWebExtensionPolyfillReject__?f(new Error(v.message)):h(v)},O=(f,h,v,...A)=>{if(A.length<h.minArgs)throw new Error(`Expected at least ${h.minArgs} ${l(h.minArgs)} for ${f}(), got ${A.length}`);if(A.length>h.maxArgs)throw new Error(`Expected at most ${h.maxArgs} ${l(h.maxArgs)} for ${f}(), got ${A.length}`);return new Promise((D,$)=>{const V=C.bind(null,{resolve:D,reject:$});A.push(V),v.sendMessage(...A)})},b={devtools:{network:{onRequestFinished:E(R)}},runtime:{onMessage:E(x),onMessageExternal:E(x),sendMessage:O.bind(null,"sendMessage",{minArgs:1,maxArgs:3})},tabs:{sendMessage:O.bind(null,"sendMessage",{minArgs:2,maxArgs:3})}},N={clear:{minArgs:1,maxArgs:1},get:{minArgs:1,maxArgs:1},set:{minArgs:1,maxArgs:1}};return a.privacy={network:{"*":N},services:{"*":N},websites:{"*":N}},m(s,b,a)};t.exports=i(chrome)}})})(Kr);var Je=function(n,e,t,r){function i(s){return s instanceof t?s:new t(function(a){a(s)})}return new(t||(t=Promise))(function(s,a){function c(l){try{o(r.next(l))}catch(d){a(d)}}function u(l){try{o(r.throw(l))}catch(d){a(d)}}function o(l){l.done?s(l.value):i(l.value).then(c,u)}o((r=r.apply(n,e||[])).next())})},Xe=function(n,e){var t={label:0,sent:function(){if(s[0]&1)throw s[1];return s[1]},trys:[],ops:[]},r,i,s,a;return a={next:c(0),throw:c(1),return:c(2)},typeof Symbol=="function"&&(a[Symbol.iterator]=function(){return this}),a;function c(o){return function(l){return u([o,l])}}function u(o){if(r)throw new TypeError("Generator is already executing.");for(;a&&(a=0,o[0]&&(t=0)),t;)try{if(r=1,i&&(s=o[0]&2?i.return:o[0]?i.throw||((s=i.return)&&s.call(i),0):i.next)&&!(s=s.call(i,o[1])).done)return s;switch(i=0,s&&(o=[o[0]&2,s.value]),o[0]){case 0:case 1:s=o;break;case 4:return t.label++,{value:o[1],done:!1};case 5:t.label++,i=o[1],o=[0];continue;case 7:o=t.ops.pop(),t.trys.pop();continue;default:if(s=t.trys,!(s=s.length>0&&s[s.length-1])&&(o[0]===6||o[0]===2)){t=0;continue}if(o[0]===3&&(!s||o[1]>s[0]&&o[1]<s[3])){t.label=o[1];break}if(o[0]===6&&t.label<s[1]){t.label=s[1],s=o;break}if(s&&t.label<s[2]){t.label=s[2],t.ops.push(o);break}s[2]&&t.ops.pop(),t.trys.pop();continue}o=e.call(n,t)}catch(l){o=[6,l],i=0}finally{r=s=0}if(o[0]&5)throw o[1];return{value:o[0]?o[1]:void 0,done:!0}}},Yr=function(n,e){var t=typeof Symbol=="function"&&n[Symbol.iterator];if(!t)return n;var r=t.call(n),i,s=[],a;try{for(;(e===void 0||e-- >0)&&!(i=r.next()).done;)s.push(i.value)}catch(c){a={error:c}}finally{try{i&&!i.done&&(t=r.return)&&t.call(r)}finally{if(a)throw a.error}}return s},pn=function(n,e,t){if(t||arguments.length===2)for(var r=0,i=e.length,s;r<i;r++)(s||!(r in e))&&(s||(s=Array.prototype.slice.call(e,0,r)),s[r]=e[r]);return n.concat(s||Array.prototype.slice.call(e))},H;(function(n){n.Local="local",n.Sync="sync",n.Managed="managed",n.Session="session"})(H||(H={}));var It;(function(n){n.ExtensionPagesOnly="TRUSTED_CONTEXTS",n.ExtensionPagesAndContentScripts="TRUSTED_AND_UNTRUSTED_CONTEXTS"})(It||(It={}));function gn(n,e){return Je(this,void 0,void 0,function(){function t(i){return typeof i=="function"}function r(i){return i instanceof Promise}return Xe(this,function(i){switch(i.label){case 0:return t(n)?r(n)?[4,n(e)]:[3,2]:[3,4];case 1:return[2,i.sent()];case 2:return[2,n(e)];case 3:return[3,5];case 4:return[2,n];case 5:return[2]}})})}var mn=!1;function vn(n){if(chrome.storage[n]===void 0)throw new Error("Check your storage permission in manifest.json: ".concat(n," is not defined"))}function ye(n,e,t){var r=this,i,s,a,c,u,o,l=null,d=[],p=(i=t==null?void 0:t.storageType)!==null&&i!==void 0?i:H.Local,g=(s=t==null?void 0:t.liveUpdate)!==null&&s!==void 0?s:!1,m=(c=(a=t==null?void 0:t.serialization)===null||a===void 0?void 0:a.serialize)!==null&&c!==void 0?c:function(f){return f},E=(o=(u=t==null?void 0:t.serialization)===null||u===void 0?void 0:u.deserialize)!==null&&o!==void 0?o:function(f){return f};mn===!1&&p===H.Session&&(t==null?void 0:t.sessionAccessForContentScripts)===!0&&(vn(p),chrome.storage[p].setAccessLevel({accessLevel:It.ExtensionPagesAndContentScripts}).catch(function(f){console.warn(f),console.warn("Please call setAccessLevel into different context, like a background script.")}),mn=!0);var R=function(){return Je(r,void 0,void 0,function(){var f,h;return Xe(this,function(v){switch(v.label){case 0:return vn(p),[4,chrome.storage[p].get([n])];case 1:return f=v.sent(),[2,(h=E(f[n]))!==null&&h!==void 0?h:e]}})})},x=function(){d.forEach(function(f){return f()})},C=function(f){return Je(r,void 0,void 0,function(){var h;return Xe(this,function(v){switch(v.label){case 0:return[4,gn(f,l)];case 1:return l=v.sent(),[4,chrome.storage[p].set((h={},h[n]=m(l),h))];case 2:return v.sent(),x(),[2]}})})},O=function(f){return d=pn(pn([],Yr(d),!1),[f],!1),function(){d=d.filter(function(h){return h!==f})}},b=function(){return l};R().then(function(f){l=f,x()});function N(f){return Je(this,void 0,void 0,function(){var h;return Xe(this,function(v){switch(v.label){case 0:return f[n]===void 0?[2]:(h=E(f[n].newValue),l===h?[2]:[4,gn(h,l)]);case 1:return l=v.sent(),x(),[2]}})})}return g&&chrome.storage[p].onChanged.addListener(N),{get:R,set:C,getSnapshot:b,subscribe:O}}var Tt=function(){return Tt=Object.assign||function(n){for(var e,t=1,r=arguments.length;t<r;t++){e=arguments[t];for(var i in e)Object.prototype.hasOwnProperty.call(e,i)&&(n[i]=e[i])}return n},Tt.apply(this,arguments)},Jr=ye("user-storage-key",null,{storageType:H.Local,liveUpdate:!0}),U=Tt({},Jr),y=Object.freeze({OFF:"off",ON:"on",CONNECTING:"connecting",DISCONNECTING:"disconnecting",ERROR:"error",WAITING:"waiting"}),yn=["http://*.ssports.com/*","http://ssports.com/*","http://ssports.smgbb.cn/*","https://pstream.api.mgtv.com/*","http://kandian.com/player/getEpgInfo*"],Xr=["http://bangumi.bilibili.com/index/ding-count.json"],_n=["https://dmd-fifajs-h5-ikuweb.youku.com/*","https://dmd-fifa-h5-ikuweb.youku.com/*","http://acs.youku.com/*","https://acs.youku.com/*","http://pl-ali.youku.com/*","http://list.youku.com/category/*","http://api.youku.com/player/*","http://play.youku.com/play/get.json*","http://play-dxk.youku.com/play/get.json*","http://play-ali.youku.com/play/get.json*","http://list.youku.com/show/module?*","http://list.youku.com/show/point?*","http://list.youku.com/show/episode?*","http://v.youku.com/page/playlist*","http://ups.youku.com/ups/get.json*","https://ups.youku.com/","https://ac.qq.com/*","http://player.aplus.pptv.com/*","http://api.aixifan.com/plays/*","http://www.acfun.cn/video/getVideo*","https://www.acfun.cn/*","http://video.tudou.com/v/*","http://www.tudou.com/a/*","http://www.tudou.com/v/*","http://www.tudou.com/outplay/goto/*","http://www.tudou.com/tvp/alist.action*","http://s.plcloud.music.qq.com/fcgi-bin/p.fcg*","http://i.y.qq.com/*/fcg-bin/*","http://i.y.qq.com/*/fcgi-bin/*","http://c.y.qq.com/*/fcg-bin/*","http://c.y.qq.com/*/fcgi-bin/*","https://c.y.qq.com/*","http://api.unipay.qq.com/cgi-bin/get_pay_info.fcg?*","https://api.unipay.qq.com/*","http://hot.vrs.sohu.com/*","https://hot.vrs.sohu.com/*","http://live.tv.sohu.com/live/player*","http://pad.tv.sohu.com/playinfo*","http://my.tv.sohu.com/play/m3u8version.do*","http://hot.vrs.letv.com/*","http://api.le.com/mms/out/video/*","http://player.pc.le.com/mms/out/video/*","http://player-pc.le.com/mms/out/video/*","http://data.video.qiyi.com/*","http://data.video.iqiyi.com/*","https://data.video.qiyi.com/*","https://data.video.iqiyi.com/*","http://cache.vip.qiyi.com/*","http://cache.video.qiyi.com/*","http://cache.vip.iqiyi.com/*","http://cache.video.iqiyi.com/*","https://cache.video.iqiyi.com/*","http://iplocation.geo.qiyi.com/cityjson*","http://iplocation.geo.iqiyi.com/cityjson*","http://*.cupid.iqiyi.com/*","http://v.api.hunantv.com/player/video*","http://mobile.api.hunantv.com/v5/video/getSource*","http://v.api.mgtv.com/player/video*","https://v.api.mgtv.com/*","http://pcweb.api.mgtv.com/player/video*","https://pcweb.api.mgtv.com/*","http://acc.music.qq.com/base/fcgi-bin/getsession*","http://182.254.116.117/*","http://api.appsdk.soku.com/*","http://app.bilibili.com/bangumi/*","http://bangumi.bilibili.com/*","http://122.72.82.31/*","http://211.151.158.155/*","http://*.video.qq.com/get*","http://*.video.qq.com/fcgi-bin/*","https://*.video.qq.com/*","http://info.zb.qq.com/?*","https://info.zb.qq.com/*","http://info.zb.video.qq.com/?*","https://info.zb.video.qq.com/*","http://qzs.qq.com/tencentvideo_v1/*","https://qzs.qq.com/*","http://vd.l.qq.com/*","https://vd.l.qq.com/*","http://vi.l.qq.com/*","https://vi.l.qq.com/*","http://dispatcher.video.sina.com.cn/*","http://geo.js.kankan.com/*","http://web-play.pptv.com/*","http://v.pptv.com/show/*","https://ppi.api.pptv.com/*","http://web-play.pplive.cn/*","http://tools.aplusapi.pptv.com/get_ppi?*","http://live.pptv.com/api/subject_list?*","http://dyn.ugc.pps.tv/*","http://v.pps.tv/ugc/ajax/aj_html5_url.php*","http://inner.kandian.com/*","http://ipservice.163.com/*","http://so.open.163.com/open/info.htm*","http://zb.s.qq.com/*","https://zb.s.qq.com/*","http://ip.kankan.com/*","http://vxml.56.com/json/*","http://music.sina.com.cn/yueku/intro/*","http://music.sina.com.cn/radio/port/webFeatureRadioLimitList.php*","http://play.baidu.com/data/music/songlink*","http://v.iask.com/v_play.php*","http://v.iask.com/v_play_ipad.cx.php*","http://tv.weibo.com/player/*","http://wtv.v.iask.com/*.m3u8*","http://wtv.v.iask.com/mcdn.php","http://video.sina.com.cn/interface/l/u/getFocusStatus.php*","http://wtv.v.iask.com/player/ovs1_idc_list.php*","http://www.yinyuetai.com/insite/*","http://www.yinyuetai.com/main/get-*","http://www.kugou.com/interface/geoip/*","http://www.kuwo.cn/yy/PlayCheckIp?callback=checkIpCallback&_=*","http://antiserver.kuwo.cn/anti.s?*","http://ipcheck.kuwo.cn/ip_check.kuwo*","http://*.dpool.sina.com.cn/iplookup*","http://api.letv.com/streamblock*","http://api.letv.com/mms/out/video/play*","http://api.www.letv.com/mms/out/video/playJson?*","http://*.letv.com/mms/out/video/play*","http://api.letv.com/mms/out/common/geturl*","http://api.letv.com/geturl*","http://api.letv.com/api/geturl*","http://st.live.letv.com/live/*","http://live.gslb.letv.com/gslb?*","http://live.g3proxy.lecloud.com/gslb?*","http://api.live.letv.com/crossdomain.xml","http://static.itv.letv.com/api*","https://ip.apps.cntv.cn/*","https://vdn.apps.cntv.cn/*","http://vdn.live.cntv.cn/*","https://vdn.live.cntv.cn/*","http://vdnx.live.cntv.cn/*","https://vdnx.live.cntv.cn/*","http://vdnx.apps.cntv.cn/*","https://vdnx.apps.cntv.cn/*","https://vdnxbk.apps.cntv.cn/*","http://vdnxbk.apps.cntv.cn/*","https://vdnxbk.live.cntv.cn/*","http://vdnxbk.live.cntv.cn/*","https://*.liveplay.myqcloud.com/*","http://ip.apps.cntv.cn/js/player.do*","http://vdn.apps.cntv.cn/api/get*","http://vdn.live.cntv.cn/api2/*","http://cctv1.vtime.cntv.cloudcdn.net/cache/*","http://cctv5.vtime.cntv.cloudcdn.net/cache/*","https://cctv1.vtime.cntv.cloudcdn.net/cache/*","https://cctv5.vtime.cntv.cloudcdn.net/cache/*","http://cctv5plus.vtime.cntv.cloudcdn.net/cache/*","http://cctv13.vtime.cntv.cloudcdn.net/cache/*","http://sports1pull.live.wscdns.com/live/aoyun2","https://cctv5plus.vtime.cntv.cloudcdn.net/cache/*","https://cctv13.vtime.cntv.cloudcdn.net/cache/*","https://sports1pull.live.wscdns.com/live/aoyun2","http://vip.sports.cntv.cn/check.do*","http://vip.sports.cntv.cn/play.do*","http://vip.sports.cntv.cn/servlets/encryptvideopath.do*","https://vip.sports.cntv.cn/check.do*","https://vip.sports.cntv.cn/play.do*","https://vip.sports.cntv.cn/servlets/encryptvideopath.do*","http://211.151.157.15/*","https://webapi.miguvideo.com/*","https://app-sc.miguvideo.com/*","https://vms-sc.miguvideo.com/*","http://www.tudou.com/programs/view/*","http://www.tudou.com/albumplay/*","http://www.tudou.com/listplay/*","http://www.youku.com/show_page/*","http://v.youku.com/v_show/*","http://www.soku.com/search_video/*","http://search.api.3g.youku.com/*","http://search.api.3g.tudou.com/*","http://*.api.tv.itc.cn/*","http://api.tv.sohu.com/*","http://ac.qq.com/Comic*","http://ac.qq.com/Jump*","http://live.api.hunantv.com/pc/getSourceById*","http://mobile.api.hunantv.com/*","http://www.qie.tv/*","http://www.bilibili.com/video/*","https://www.bilibili.com/*","http://api.bilibili.com/*","https://api.bilibili.com/*","http://interface.bilibili.com/*","https://interface.bilibili.com/*","http://bangumi.bilibili.com/api/*","https://bangumi.bilibili.com/*","http://m10.music.126.net/*","http://douban.fm/*","https://douban.fm/*","http://www.xiami.com/*","http://lixian.xunlei.com/*","http://lixian.vip.xunlei.com/*","http://dynamic.cloud.vip.xunlei.com/*","http://cloud.vip.xunlei.com/*","http://www.iqiyi.com/dongman/","https://www.iqiyi.com/","http://36.110.222.105/*","http://36.110.222.119/*","http://36.110.222.146/*","http://36.110.222.156/*","http://123.125.89.6/*","http://123.125.89.101/*","http://123.125.89.102/*","http://123.125.89.103/*","http://123.125.89.157/*","http://123.125.89.159/*","http://123.126.32.134/*","http://123.59.122.75/*","http://123.59.122.76/*","http://123.59.122.77/*","http://123.59.122.104/*","http://111.206.208.36/*","http://111.206.208.37/*","http://111.206.208.38/*","http://111.206.208.61/*","http://111.206.208.62/*","http://111.206.208.163/*","http://111.206.208.164/*","http://111.206.208.166/*","http://111.206.211.145/*","http://111.206.211.146/*","http://111.206.211.147/*","http://111.206.211.148/*","http://111.206.211.129/*","http://111.206.211.130/*","http://111.206.211.131/*","http://220.181.153.113/*","http://14.152.77.32/*","http://14.152.77.26/*","http://14.152.77.25/*","http://14.152.77.22/*","http://183.232.229.22/*","http://183.232.229.21/*","http://183.232.229.25/*","http://183.232.229.32/*","http://115.182.200.51/*","http://115.182.200.50/*","http://115.182.200.54/*","http://115.182.200.53/*","http://115.182.200.52/*","http://115.182.63.51/*","http://115.182.63.93/*","http://*.letv.cn/vod/v2/*","http://ark.letv.com/s*","http://search.lekan.letv.com/*","http://pay.youku.com/buy/redirect.html*","http://pay.tudou.com/buy/redirect.html*","http://aid.video.qq.com/fcgi-bin/userip?*","http://aidbak.video.qq.com/fcgi-bin/userip?*","http://pay.video.qq.com/fcgi-bin/paylimit*","http://paybak.video.qq.com/fcgi-bin/paylimit*","https://*.l.qq.com/*","http://chrome.2345.com/dianhua/index.php?m=call&f=check&*","http://music.163.com/eapi/*","https://chat.deepseek.com/*","https://bailian.console.aliyun.com/*","https://doubao.com/*","https://www.doubao.com/*","https://yiyan.baidu.com/*","https://qianwen.aliyun.com/*","https://www.cnki.net/*","http://flask-test-iwauxcyxjb.cn-hangzhou.fcapp.run/*","https://flask-test-iwauxcyxjb.cn-hangzhou.fcapp.run/*"],Qr="HTTP",Et="secure.unblockpro.app:8088",Zr="HTTP",St="secure.unblockpro.app:8088";function ei(n){var e=null;if(n.startsWith("http://"))n=n.slice(7),e="http";else if(n.startsWith("https://"))n=n.slice(8),e="https";else return console.error("URL does not start with http:// or https://"),null;var t=n.indexOf("/");t<0&&(t=n.length,n+="/");var r=n.indexOf(":"),i=t;return r>=0&&r<t&&(i=r),{protocol:e,hostname:n.slice(0,i),portpath:n.slice(i)}}function bn(n,e,t){var r={white:{any:[]},proxy:{any:[]}};function i(c){var u=c.white,o=c.proxy,l=["{","  'white': {"].join(`
`)+`
`;return l+=s(u),l+=["  },","  'proxy': {"].join(`
`)+`
`,l+=s(o),l+=["  }","}"].join(`
`),l}function s(c){var u="",o,l=null;for(var d in c)if(c.hasOwnProperty(d))if(u+="    '"+d+"': [",l=c[d],l.length===0)u+=`],
`;else{for(u+=`
`,o=0;o<l.length;o++)u+="      "+l[o]+`,
`;u=u.slice(0,-2)+`
`,u+=`    ],
`}return u=u.slice(0,-2)+`
`,u}function a(c,u){var o,l,d,p,g,m;for(o=0;o<u.length;o++){if(l=ei(u[o]),l===null){console.error("Invalid URL pattern: "+u[o]);continue}if(l.protocol===n){if(d=l.hostname,p=l.portpath,d.indexOf("*")>=0)if(d.slice(1).indexOf("*")>=0){console.error("Invalid wildcard URL pattern: "+u[o]);continue}else g="any",m=d+p;else c.hasOwnProperty(d)||(c[d]=[]),g=d,m=p;m=m.replace(/[\-\[\]\/\{\}\(\)\+\?\.\\\^\$\|]/g,"\\$&"),m=m.replace(/\*/g,".*"),m=m.replace(/^\.\*/i,"[^/]*"),m="/^"+m+"$/i",m.slice(-5)===".*$/i"&&(m=m.slice(0,-5)+"/i"),c[g].push(m)}}}return a(r.white,e),a(r.proxy,t),i(r)}function ti(n,e,t,r,i,s){var a=bn("http",n,e),c=bn("https",n,e);typeof t>"u"?t="PROXY":(t=t.replace(/:/g,""),t=t.replace(/\//g,""),t=t.toUpperCase(),t==="HTTP"&&(t="PROXY"));var u=t+" "+r+"; ";return typeof i>"u"&&(i="PROXY"),i=i.replace(/:/g,""),i=i.replace(/\//g,""),i=i.toUpperCase(),i==="HTTP"&&(i="PROXY"),u+=i+" "+s+"; ",u+="DIRECT;",["var _http_map = "+a+";","var _https_map = "+c+";","var _proxy_str = '"+u+"';","","function _check_regex_list(regex_list, str) {","  if (str.slice(0, 4) === ':80/')","    str = str.slice(3);","  for (var i = 0; i < regex_list.length; i++)","    if (regex_list[i].test(str))","      return true;","  return false;","}","","function _check_patterns(patterns, hostname, full_url, prot_len) {","  if (patterns.hasOwnProperty(hostname))","    if (_check_regex_list(patterns[hostname],","        full_url.slice(prot_len + hostname.length)))","      return true;","  if (_check_regex_list(patterns.any,","      full_url.slice(prot_len)))","    return true;","  return false;","}","","function _find_proxy(url_map, host, url, prot_len) {","  if (_check_patterns(url_map.white, host, url, prot_len))","      return 'DIRECT';","  if (_check_patterns(url_map.proxy, host, url, prot_len))","    return _proxy_str;","  return 'DIRECT';","}","","function FindProxyForURL(url, host) {","  var prot = url.slice(0, 6);","  if (prot === 'http:/')","    return _find_proxy(_http_map, host, url, 7);","  else if (prot === 'https:')","    return _find_proxy(_https_map, host, url, 8);","  return 'DIRECT';","}"].join(`
`)+`
`}var kt=function(n,e,t,r){function i(s){return s instanceof t?s:new t(function(a){a(s)})}return new(t||(t=Promise))(function(s,a){function c(l){try{o(r.next(l))}catch(d){a(d)}}function u(l){try{o(r.throw(l))}catch(d){a(d)}}function o(l){l.done?s(l.value):i(l.value).then(c,u)}o((r=r.apply(n,e||[])).next())})},Ct=function(n,e){var t={label:0,sent:function(){if(s[0]&1)throw s[1];return s[1]},trys:[],ops:[]},r,i,s,a;return a={next:c(0),throw:c(1),return:c(2)},typeof Symbol=="function"&&(a[Symbol.iterator]=function(){return this}),a;function c(o){return function(l){return u([o,l])}}function u(o){if(r)throw new TypeError("Generator is already executing.");for(;a&&(a=0,o[0]&&(t=0)),t;)try{if(r=1,i&&(s=o[0]&2?i.return:o[0]?i.throw||((s=i.return)&&s.call(i),0):i.next)&&!(s=s.call(i,o[1])).done)return s;switch(i=0,s&&(o=[o[0]&2,s.value]),o[0]){case 0:case 1:s=o;break;case 4:return t.label++,{value:o[1],done:!1};case 5:t.label++,i=o[1],o=[0];continue;case 7:o=t.ops.pop(),t.trys.pop();continue;default:if(s=t.trys,!(s=s.length>0&&s[s.length-1])&&(o[0]===6||o[0]===2)){t=0;continue}if(o[0]===3&&(!s||o[1]>s[0]&&o[1]<s[3])){t.label=o[1];break}if(o[0]===6&&t.label<s[1]){t.label=s[1],s=o;break}if(s&&t.label<s[2]){t.label=s[2],t.ops.push(o);break}s[2]&&t.ops.pop(),t.trys.pop();continue}o=e.call(n,t)}catch(l){o=[6,l],i=0}finally{r=s=0}if(o[0]&5)throw o[1];return{value:o[0]?o[1]:void 0,done:!0}}};function ni(){return ri(Qr,Et,Zr,St)}function ri(n,e,t,r){return kt(this,void 0,void 0,function(){var i;return Ct(this,function(s){switch(s.label){case 0:return console.log("To generate and set the PAC script"),i=ti(Xr,_n,n,e,t,r),[4,chrome.proxy.settings.set({value:{mode:"pac_script",pacScript:{data:i}},scope:"regular"})];case 1:return s.sent(),console.log("Successfully set the PAC script with: "+n+" "+e),[4,xt()];case 2:return s.sent(),[2]}})})}function ii(){return kt(this,void 0,void 0,function(){return Ct(this,function(n){switch(n.label){case 0:return[4,chrome.proxy.settings.set({value:{mode:"system"},scope:"regular"})];case 1:return n.sent(),console.log("Successfully cleared the proxy (changed to system setting)"),[2]}})})}function xt(){return kt(this,void 0,void 0,function(){var n;return Ct(this,function(e){switch(e.label){case 0:return console.log("Getting proxy settings..."),n=new Set,n.add("http://".concat(Et)),n.add("https://".concat(Et)),n.add("http://".concat(St)),n.add("https://".concat(St)),n.add("http://secure.unblockpro.app"),n.add("https://secure.unblockpro.app"),n.add("https://unblockpro.app"),n.add("https://unblockpro.app"),console.log("Removing browsing data for proxy origins:",Array.from(n)),[4,chrome.browsingData.remove({origins:Array.from(n)},{cookies:!0})];case 1:return e.sent(),console.log("Browsing data removal complete."),[2]}})})}function wn(n){xt(),console.error(`Received errors from onProxyError:
`+JSON.stringify(n,null,2))}console.log("Setting up proxy.onProxyError listener for debugging purposes"),chrome.proxy.onProxyError.hasListener(wn)?console.log("The proxy.onProxyError listener is already set, so it won't be set again"):chrome.proxy.onProxyError.addListener(wn);var An=function(n,e,t,r){function i(s){return s instanceof t?s:new t(function(a){a(s)})}return new(t||(t=Promise))(function(s,a){function c(l){try{o(r.next(l))}catch(d){a(d)}}function u(l){try{o(r.throw(l))}catch(d){a(d)}}function o(l){l.done?s(l.value):i(l.value).then(c,u)}o((r=r.apply(n,e||[])).next())})},In=function(n,e){var t={label:0,sent:function(){if(s[0]&1)throw s[1];return s[1]},trys:[],ops:[]},r,i,s,a;return a={next:c(0),throw:c(1),return:c(2)},typeof Symbol=="function"&&(a[Symbol.iterator]=function(){return this}),a;function c(o){return function(l){return u([o,l])}}function u(o){if(r)throw new TypeError("Generator is already executing.");for(;a&&(a=0,o[0]&&(t=0)),t;)try{if(r=1,i&&(s=o[0]&2?i.return:o[0]?i.throw||((s=i.return)&&s.call(i),0):i.next)&&!(s=s.call(i,o[1])).done)return s;switch(i=0,s&&(o=[o[0]&2,s.value]),o[0]){case 0:case 1:s=o;break;case 4:return t.label++,{value:o[1],done:!1};case 5:t.label++,i=o[1],o=[0];continue;case 7:o=t.ops.pop(),t.trys.pop();continue;default:if(s=t.trys,!(s=s.length>0&&s[s.length-1])&&(o[0]===6||o[0]===2)){t=0;continue}if(o[0]===3&&(!s||o[1]>s[0]&&o[1]<s[3])){t.label=o[1];break}if(o[0]===6&&t.label<s[1]){t.label=s[1],s=o;break}if(s&&t.label<s[2]){t.label=s[2],t.ops.push(o);break}s[2]&&t.ops.pop(),t.trys.pop();continue}o=e.call(n,t)}catch(l){o=[6,l],i=0}finally{r=s=0}if(o[0]&5)throw o[1];return{value:o[0]?o[1]:void 0,done:!0}}};function si(){var n="220.181.111.";return n+=Math.floor(Math.random()*254+1),n}var Tn=si(),oi=[chrome.declarativeNetRequest.ResourceType.MAIN_FRAME,chrome.declarativeNetRequest.ResourceType.SUB_FRAME,chrome.declarativeNetRequest.ResourceType.SCRIPT,chrome.declarativeNetRequest.ResourceType.OBJECT,chrome.declarativeNetRequest.ResourceType.XMLHTTPREQUEST,chrome.declarativeNetRequest.ResourceType.MEDIA,chrome.declarativeNetRequest.ResourceType.WEBSOCKET,chrome.declarativeNetRequest.ResourceType.OTHER],En=10;function ai(){return An(this,void 0,void 0,function(){var n,e,t;return In(this,function(r){switch(r.label){case 0:return[4,Sn()];case 1:for(r.sent(),n=[{id:1,priority:En,condition:{urlFilter:"https://httpbin.org/headers",resourceTypes:[chrome.declarativeNetRequest.ResourceType.MAIN_FRAME]},action:{type:chrome.declarativeNetRequest.RuleActionType.MODIFY_HEADERS,requestHeaders:[{header:"X-Unblock-Pro-Test",operation:chrome.declarativeNetRequest.HeaderOperation.SET,value:Tn}]}}],e=0;e<yn.length;e++)t=yn[e],n.push({id:e+2,priority:En,condition:{urlFilter:t,resourceTypes:oi},action:{type:chrome.declarativeNetRequest.RuleActionType.MODIFY_HEADERS,requestHeaders:[{header:"X-Forwarded-For",operation:chrome.declarativeNetRequest.HeaderOperation.SET,value:Tn}]}});return[4,chrome.declarativeNetRequest.updateDynamicRules({addRules:n})];case 2:return r.sent(),console.log("Successfully set header modifying rules"),[2]}})})}function Sn(){return An(this,void 0,void 0,function(){var n,e;return In(this,function(t){switch(t.label){case 0:return[4,chrome.declarativeNetRequest.getDynamicRules()];case 1:return n=t.sent(),e=n.map(function(r){return r.id}),console.log("Clearing header modifying rules with IDs: "+e),[4,chrome.declarativeNetRequest.updateDynamicRules({removeRuleIds:e})];case 2:return t.sent(),console.log("Successfully cleared header modifying rules"),[2]}})})}var Qe="../../icons/";function ci(){var n=new Date,e=n.getFullYear(),t=n.getMonth()+1;switch(e){case 2023:return t===1;case 2024:return t===2;case 2025:return t===1;case 2026:return t===2;case 2027:return t===2}return!1}function ui(){var n=new Date,e=n.getMonth()+1,t=n.getDate();return e===12&&t>=15}function Ot(n){if(n===y.OFF||n===y.ERROR||n===y.WAITING||n===y.DISCONNECTING){chrome.action.setIcon({path:Qe+"icon19gray.png"}),chrome.action.setBadgeText({text:y.OFF}),chrome.action.setTitle({title:"Unblock Youku has been turned off."});return}if(ci()){chrome.action.setIcon({path:Qe+"icon19spring.png"}),chrome.action.setTitle({title:"Happy Spring Festival! (Unblock Youku "+chrome.runtime.getManifest().version+")"});return}else if(ui()){chrome.action.setIcon({path:Qe+"icon19xmas.png"}),chrome.action.setTitle({title:"Merry Christmas! (Unblock Youku "+chrome.runtime.getManifest().version+")"});return}chrome.action.setIcon({path:Qe+"icon19.png"}),chrome.action.setTitle({title:"Unblock Youku "+chrome.runtime.getManifest().version})}function De(n){chrome.action.setBadgeText({text:n})}function li(){chrome.action.setBadgeText({text:""})}function Rt(){chrome.action.setBadgeText({text:"✓"}),chrome.action.setTitle({title:"Signed in to Unblock Youku — click to connect"})}function di(n){Ot(n),De(n)}var q;(function(n){n.PageView="page_view",n.Account="account",n.Vpn="vpn",n.Iap="iap",n.Setting="setting",n.Content="content"})(q||(q={}));var I;(function(n){n.action="action",n.screen_name="screen_name",n.source="source",n.title="title",n.duration="duration",n.language="language",n.first_time="first_time",n.trigger_count="trigger_count",n.error_code="error_code",n.reason="reason",n.latency_ms="latency_ms",n.network="network",n.upload_speed="upload_speed",n.download_speed="download_speed",n.trigger="trigger",n.result="result",n.version="version",n.loss_rate="loss_rate",n.app_name="app_name"})(I||(I={}));var Nt=function(n,e,t,r){function i(s){return s instanceof t?s:new t(function(a){a(s)})}return new(t||(t=Promise))(function(s,a){function c(l){try{o(r.next(l))}catch(d){a(d)}}function u(l){try{o(r.throw(l))}catch(d){a(d)}}function o(l){l.done?s(l.value):i(l.value).then(c,u)}o((r=r.apply(n,e||[])).next())})},Dt=function(n,e){var t={label:0,sent:function(){if(s[0]&1)throw s[1];return s[1]},trys:[],ops:[]},r,i,s,a;return a={next:c(0),throw:c(1),return:c(2)},typeof Symbol=="function"&&(a[Symbol.iterator]=function(){return this}),a;function c(o){return function(l){return u([o,l])}}function u(o){if(r)throw new TypeError("Generator is already executing.");for(;a&&(a=0,o[0]&&(t=0)),t;)try{if(r=1,i&&(s=o[0]&2?i.return:o[0]?i.throw||((s=i.return)&&s.call(i),0):i.next)&&!(s=s.call(i,o[1])).done)return s;switch(i=0,s&&(o=[o[0]&2,s.value]),o[0]){case 0:case 1:s=o;break;case 4:return t.label++,{value:o[1],done:!1};case 5:t.label++,i=o[1],o=[0];continue;case 7:o=t.ops.pop(),t.trys.pop();continue;default:if(s=t.trys,!(s=s.length>0&&s[s.length-1])&&(o[0]===6||o[0]===2)){t=0;continue}if(o[0]===3&&(!s||o[1]>s[0]&&o[1]<s[3])){t.label=o[1];break}if(o[0]===6&&t.label<s[1]){t.label=s[1],s=o;break}if(s&&t.label<s[2]){t.label=s[2],t.ops.push(o);break}s[2]&&t.ops.pop(),t.trys.pop();continue}o=e.call(n,t)}catch(l){o=[6,l],i=0}finally{r=s=0}if(o[0]&5)throw o[1];return{value:o[0]?o[1]:void 0,done:!0}}},hi="6.2.51",Ze="6.2.52",re=null,Pe=null,fi=function(n){var e=n.trim();if(!e)return null;var t=e[e.length-1],r=Number.parseInt(t,16);return Number.isNaN(r)?null:r%2===1?hi:Ze},pi=function(){return Nt(void 0,void 0,void 0,function(){return Dt(this,function(n){return re?[2,re]:Pe?[2,Pe]:(Pe=function(){return Nt(void 0,void 0,void 0,function(){var e,t,r,i;return Dt(this,function(s){switch(s.label){case 0:return s.trys.push([0,2,3,4]),typeof chrome>"u"||!(!((r=chrome==null?void 0:chrome.storage)===null||r===void 0)&&r.sync)?(re=Ze,[2,re]):[4,chrome.storage.sync.get("userUUID")];case 1:return e=s.sent(),t=typeof(e==null?void 0:e.userUUID)=="string"?e.userUUID:"",re=(i=fi(t))!==null&&i!==void 0?i:Ze,[2,re];case 2:return s.sent(),re=Ze,[2,re];case 3:return Pe=null,[7];case 4:return[2]}})})}(),[2,Pe])})})},gi=function(){function n(){this.userId=null,this.tier="unknown",this.createdAt=null}return n.getInstance=function(){return n.instance||(n.instance=new n),n.instance},n.prototype.setUserId=function(e){this.userId=e??null},n.prototype.setUserTier=function(e){this.tier=e},n.prototype.setUserCreatedAt=function(e){this.createdAt=e??null},n.prototype.setUser=function(e){var t,r,i,s,a,c;this.userId=(r=(t=e==null?void 0:e.uid)!==null&&t!==void 0?t:this.userId)!==null&&r!==void 0?r:null,this.tier=(s=(i=e==null?void 0:e.tier)!==null&&i!==void 0?i:this.tier)!==null&&s!==void 0?s:"unknown",this.createdAt=(c=(a=e==null?void 0:e.createdAt)!==null&&a!==void 0?a:this.createdAt)!==null&&c!==void 0?c:null},n.prototype.setLocale=function(e){this.locale=e},n.prototype.report=function(e,t){return Nt(this,void 0,void 0,function(){var r,i,s,a,c,u,o,l,d,p,g,m,E,R,x,C,O;return Dt(this,function(b){switch(b.label){case 0:if(r=(C=(x=this.locale)!==null&&x!==void 0?x:typeof localStorage<"u"&&localStorage.getItem("locale_pref"))!==null&&C!==void 0?C:typeof navigator<"u"?navigator.language:"en",i=typeof t[I.action]=="string"&&t[I.action]||typeof t.action=="string"&&t.action||"unknown",s=typeof t[I.source]=="string"&&t[I.source]||typeof t.source=="string"&&t.source||"",a=["evt",String(e),String(i),String(s)].filter(Boolean).join("."),c=0,!(typeof chrome<"u"&&chrome.storage&&chrome.storage.local))return[3,6];b.label=1;case 1:return b.trys.push([1,4,,5]),[4,chrome.storage.local.get("analytics_count_".concat(a))];case 2:return u=b.sent(),c=Number((O=u["analytics_count_".concat(a)])!==null&&O!==void 0?O:0)+1,[4,chrome.storage.local.set((R={},R["analytics_count_".concat(a)]=c,R))];case 3:return b.sent(),[3,5];case 4:return o=b.sent(),console.info("[Analytics] failed to persist trigger count:",o),[3,5];case 5:return[3,7];case 6:if(typeof localStorage<"u")try{l=localStorage.getItem("analytics_count_".concat(a)),c=Number(l??0)+1,localStorage.setItem("analytics_count_".concat(a),String(c))}catch(N){console.info("[Analytics] failed to persist trigger count:",N)}else c=1;b.label=7;case 7:return t[I.trigger_count]=c,d=this.createdAt?Date.now()-this.createdAt<7*24*60*60*1e3:null,d!==null&&d&&(t[I.first_time]="new"),p=t,g=I.version,[4,pi()];case 8:if(p[g]=b.sent(),t[I.app_name]="Unblock-Youku",console.log("[Analytics] report",{event:e,payload:t,userId:this.userId,tier:this.tier,locale:String(r||"en")}),m={message:"reportEvent",event:e,payload:t,userId:this.userId,tier:this.tier,locale:String(r||"en")},!(typeof chrome<"u"&&chrome.runtime&&chrome.runtime.sendMessage))return[3,12];b.label=9;case 9:return b.trys.push([9,11,,12]),[4,new Promise(function(N,f){chrome.runtime.sendMessage(m,function(h){var v;if(chrome.runtime.lastError){f(chrome.runtime.lastError);return}h&&h.status==="success"?N(h):f((v=h==null?void 0:h.error)!==null&&v!==void 0?v:"report failed")})})];case 10:return b.sent(),console.log("[Analytics] 上报成功",{event:e,payload:t}),[3,12];case 11:return E=b.sent(),console.warn(E),[3,12];case 12:return[2]}})})},n.instance=null,n}(),J=function(){return gi.getInstance()},B=function(){return B=Object.assign||function(n){for(var e,t=1,r=arguments.length;t<r;t++){e=arguments[t];for(var i in e)Object.prototype.hasOwnProperty.call(e,i)&&(n[i]=e[i])}return n},B.apply(this,arguments)},S=function(n,e,t,r){function i(s){return s instanceof t?s:new t(function(a){a(s)})}return new(t||(t=Promise))(function(s,a){function c(l){try{o(r.next(l))}catch(d){a(d)}}function u(l){try{o(r.throw(l))}catch(d){a(d)}}function o(l){l.done?s(l.value):i(l.value).then(c,u)}o((r=r.apply(n,e||[])).next())})},k=function(n,e){var t={label:0,sent:function(){if(s[0]&1)throw s[1];return s[1]},trys:[],ops:[]},r,i,s,a;return a={next:c(0),throw:c(1),return:c(2)},typeof Symbol=="function"&&(a[Symbol.iterator]=function(){return this}),a;function c(o){return function(l){return u([o,l])}}function u(o){if(r)throw new TypeError("Generator is already executing.");for(;a&&(a=0,o[0]&&(t=0)),t;)try{if(r=1,i&&(s=o[0]&2?i.return:o[0]?i.throw||((s=i.return)&&s.call(i),0):i.next)&&!(s=s.call(i,o[1])).done)return s;switch(i=0,s&&(o=[o[0]&2,s.value]),o[0]){case 0:case 1:s=o;break;case 4:return t.label++,{value:o[1],done:!1};case 5:t.label++,i=o[1],o=[0];continue;case 7:o=t.ops.pop(),t.trys.pop();continue;default:if(s=t.trys,!(s=s.length>0&&s[s.length-1])&&(o[0]===6||o[0]===2)){t=0;continue}if(o[0]===3&&(!s||o[1]>s[0]&&o[1]<s[3])){t.label=o[1];break}if(o[0]===6&&t.label<s[1]){t.label=s[1],s=o;break}if(s&&t.label<s[2]){t.label=s[2],t.ops.push(o);break}s[2]&&t.ops.pop(),t.trys.pop();continue}o=e.call(n,t)}catch(l){o=[6,l],i=0}finally{r=s=0}if(o[0]&5)throw o[1];return{value:o[0]?o[1]:void 0,done:!0}}},mi="unblock_youku_mode",vi="proxy_server",yi="queue_info",_i="error_info",Pt=ye(yi,null,{storageType:H.Local,liveUpdate:!0}),z=ye(_i,null,{storageType:H.Local,liveUpdate:!0}),L=ye(mi,y.OFF,{storageType:H.Local,liveUpdate:!0}),et=ye(vi,null,{storageType:H.Local,liveUpdate:!0});function kn(){return S(this,void 0,void 0,function(){return k(this,function(n){switch(n.label){case 0:return[4,L.get()];case 1:return n.sent()!==null?[3,3]:[4,L.set(y.OFF)];case 2:return n.sent(),[2,y.OFF];case 3:return[2,L.get()]}})})}function Cn(n,e,t){return S(this,void 0,void 0,function(){return k(this,function(r){switch(r.label){case 0:return[4,et.set({username:n,password:e,expireTime:t})];case 1:return[2,r.sent()]}})})}function xn(){return S(this,void 0,void 0,function(){return k(this,function(n){switch(n.label){case 0:return[4,et.get()];case 1:return[2,n.sent()]}})})}function tt(){return S(this,void 0,void 0,function(){return k(this,function(n){switch(n.label){case 0:return[4,et.set(null)];case 1:return[2,n.sent()]}})})}function nt(n){var e=this;if(n===y.OFF||n===null)return Promise.all([ii(),Sn(),tt(),Ot(y.OFF),chrome.alarms.clear("checkCred")]);var t=function(){return S(e,void 0,void 0,function(){var i;return k(this,function(s){switch(s.label){case 0:return[4,xn()];case 1:return i=s.sent(),i===null?[2]:i.expireTime&&Date.now()>i.expireTime?[2]:[2,ni()]}})})},r=function(){return S(e,void 0,void 0,function(){var i;return k(this,function(s){switch(s.label){case 0:return n!==y.ON?[3,1]:[2,rt()];case 1:return n!==y.WAITING?[3,3]:[4,Pt.get()];case 2:return i=s.sent(),i&&i.waitTime?[2,bi(i.waitTime)]:[2,rt()];case 3:return[2,chrome.alarms.clear("checkCred")];case 4:return[2]}})})};return Promise.all([t(),ai(),Ot(n),r()])}function bi(n){return S(this,void 0,void 0,function(){var e=this;return k(this,function(t){return chrome.alarms.get("checkCred",function(r){return S(e,void 0,void 0,function(){return k(this,function(i){return r||chrome.alarms.create("checkCred",{when:n+300,periodInMinutes:1}),[2]})})}),[2]})})}function rt(){return S(this,void 0,void 0,function(){var n=this;return k(this,function(e){return chrome.alarms.get("checkCred",function(t){return S(n,void 0,void 0,function(){return k(this,function(r){return t||chrome.alarms.create("checkCred",{when:1e3,periodInMinutes:1}),[2]})})}),[2]})})}function wi(){return S(this,void 0,void 0,function(){var n;return k(this,function(e){switch(e.label){case 0:return[4,kn()];case 1:return n=e.sent(),n!==y.ON?[3,3]:[4,rt()];case 2:e.sent(),e.label=3;case 3:return[4,nt(n)];case 4:return e.sent(),[2]}})})}function Ai(n){return S(this,void 0,void 0,function(){var e,t,r,i,i,s,a,c,u,o,l,d,p,g;return k(this,function(m){switch(m.label){case 0:return m.trys.push([0,11,,12]),[4,U.get()];case 1:return e=m.sent(),e&&e.tier!=="vip"?(t="freeTrialRemainingMs:".concat(e.uid),r="freeTrialLastTickAt:".concat(e.uid),n!==y.ON?[3,6]:[4,chrome.storage.sync.get(t)]):[3,10];case 2:return i=m.sent(),typeof i[t]=="number"?[3,4]:[4,chrome.storage.sync.set((d={},d[t]=30*60*1e3,d))];case 3:m.sent(),m.label=4;case 4:return[4,chrome.storage.sync.set((p={},p[r]=Date.now(),p))];case 5:return m.sent(),[3,10];case 6:return n!==y.OFF?[3,10]:[4,chrome.storage.sync.get([t,r])];case 7:return i=m.sent(),s=Date.now(),a=typeof i[t]=="number"?i[t]:30*60*1e3,c=typeof i[r]=="number"?i[r]:s,u=Math.max(0,s-c),o=Math.max(0,a-u),[4,chrome.storage.sync.set((g={},g[t]=o,g))];case 8:return m.sent(),[4,chrome.storage.sync.remove(r)];case 9:m.sent(),m.label=10;case 10:return[3,12];case 11:return l=m.sent(),console.info("Failed to settle free trial time before switching mode:",l),[3,12];case 12:return[4,Promise.all([nt(n),L.set(n),De(n)])];case 13:return m.sent(),n==y.OFF?De(y.OFF):n==y.ON&&li(),console.log("Successfully set the mode to "+n),[2]}})})}function On(){return S(this,arguments,void 0,function(n){var e,t,r,i,s,a,c,u;return n===void 0&&(n=!1),k(this,function(o){switch(o.label){case 0:return[4,kn()];case 1:return e=o.sent(),t=e===y.ON?y.OFF:y.ON,t!==y.ON?[3,3]:[4,L.set(y.CONNECTING)];case 2:o.sent(),console.log("Mode set to connecting"),o.label=3;case 3:return o.trys.push([3,17,,19]),[4,xn()];case 4:return r=o.sent(),t!==y.ON?[3,9]:(i=r!==null&&r.expireTime&&Date.now()<r.expireTime,i?(console.log("Using existing credentials"),[3,8]):[3,5]);case 5:return[4,new Promise(function(l,d){var p="getProxyCredentials";n&&(p="skipToConnect"),chrome.runtime.sendMessage({message:p,trialAction:"resume",loginSource:"plugin"},function(g){chrome.runtime.lastError?d(chrome.runtime.lastError.message):g.status==="success"?l(g):d(g.error)})})];case 6:return s=o.sent(),[4,Me(s)];case 7:if(a=o.sent(),!a)return[2];o.label=8;case 8:return[3,16];case 9:return[4,U.get()];case 10:return c=o.sent(),c&&c.tier!=="vip"?[4,new Promise(function(l,d){chrome.runtime.sendMessage({message:"getProxyCredentials",trialAction:"pause",loginSource:"plugin"},function(p){chrome.runtime.lastError?d(chrome.runtime.lastError.message):p.status==="success"?l(p):d(p.error)})}).then(Me).catch(function(){})]:[3,12];case 11:o.sent(),o.label=12;case 12:return[4,tt()];case 13:return o.sent(),[4,Lt.set(null)];case 14:return o.sent(),[4,Ut.set(null)];case 15:o.sent(),o.label=16;case 16:return[3,19];case 17:return u=o.sent(),console.info("Failed to receive new credentials:",u),[4,L.set(y.ERROR)];case 18:return o.sent(),[2];case 19:return[4,Ai(t)];case 20:return o.sent(),[2]}})})}function Me(n){return S(this,void 0,void 0,function(){var e,t,r,i,s,a,c,u,o,l,d,p,g,m,E,R,x,C,O,b,N,f;return k(this,function(h){switch(h.label){case 0:return e=n.result.data,e.allowed?[3,2]:(console.info("Failed to receive new credentials:",e.message),[4,ki(e)]);case 1:return h.sent(),[2,!1];case 2:return t=e.statusCode,[4,U.get()];case 3:return r=h.sent(),t!==200?[3,5]:r&&r.tier!=="vip"?[4,U.set(B(B({},r),{tier:"vip"}))]:[3,5];case 4:h.sent(),h.label=5;case 5:return t!==201?[3,7]:r&&r.tier!=="free"?[4,U.set(B(B({},r),{tier:"free"}))]:[3,7];case 6:h.sent(),h.label=7;case 7:return i=Date.now(),r&&r.tier!=="vip"?(s="freeTrialRemainingMs:".concat(r.uid),a="freeTrialLastTickAt:".concat(r.uid),c="freeTrialStatus:".concat(r.uid),u="freeTrialTotalMs:".concat(r.uid),o="freeTrialConsumedMs:".concat(r.uid),l="freeTrialClaimedSources:".concat(r.uid),d="freeTrialLastSource:".concat(r.uid),p=e.trialStatus,g=p==="running"||p==="paused"||p==="ended"?p:void 0,m=typeof e.remainingTrialMs=="number"?Math.max(0,e.remainingTrialMs):void 0,E={},g&&(E[c]=g),typeof e.totalTrialMs=="number"&&(E[u]=Math.max(0,e.totalTrialMs)),typeof e.consumedTrialMs=="number"&&(E[o]=Math.max(0,e.consumedTrialMs)),e.claimedSources&&typeof e.claimedSources=="object"&&(E[l]=e.claimedSources),e.trialSource&&(E[d]=e.trialSource),typeof m=="number"&&(E[s]=m,g==="running"&&(E[a]=i)),[4,chrome.storage.sync.set(E)]):[3,10];case 8:return h.sent(),g==="running"?[3,10]:[4,chrome.storage.sync.remove(a)];case 9:h.sent(),h.label=10;case 10:return R=(b=e.username)!==null&&b!==void 0?b:null,x=(N=e.password)!==null&&N!==void 0?N:null,C=(f=e.expireTime)!==null&&f!==void 0?f:null,t===201&&e.trialStatus==="paused"?[4,tt()]:[3,13];case 11:return h.sent(),[4,L.set(y.OFF)];case 12:return h.sent(),[2,!1];case 13:return R&&x&&C?(O=0,C>=1e12?O=C:C>=1e9?O=C*1e3:C>=1e6?O=i+Math.max(0,C):O=i+Math.max(0,C*1e3),[4,Cn(R,x,O)]):[3,15];case 14:return h.sent(),[3,17];case 15:return t===200||t===201&&e.trialStatus==="running"?(console.info("Invalid credentials received:",e),[4,L.set(y.ERROR)]):[3,17];case 16:return h.sent(),[2,!1];case 17:return[2,!0]}})})}function Ii(){return S(this,void 0,void 0,function(){return k(this,function(n){switch(n.label){case 0:return[4,On()];case 1:return n.sent(),[2]}})})}function Ti(){return S(this,void 0,void 0,function(){var n;return k(this,function(e){switch(e.label){case 0:return[4,U.get()];case 1:return n=e.sent(),n&&n.tier!=="vip"?[4,new Promise(function(t,r){chrome.runtime.sendMessage({message:"getProxyCredentials",trialAction:"pause",loginSource:"plugin"},function(i){chrome.runtime.lastError?r(chrome.runtime.lastError.message):i.status==="success"?t(i):r(i.error)})}).then(Me).catch(function(){})]:[3,3];case 2:e.sent(),e.label=3;case 3:return[4,tt()];case 4:return e.sent(),[4,Lt.set(null)];case 5:return e.sent(),[4,Ut.set(null)];case 6:return e.sent(),[2,Promise.all([nt(y.OFF),L.set(y.OFF),De(y.OFF)])]}})})}function Ei(){return S(this,void 0,void 0,function(){return k(this,function(n){return[2,Promise.all([nt(y.OFF),L.set(y.ERROR),De(y.ERROR)])]})})}function Si(){return S(this,void 0,void 0,function(){return k(this,function(n){switch(n.label){case 0:return[4,On(!0)];case 1:return n.sent(),[2]}})})}function ki(n){return S(this,void 0,void 0,function(){var e,t,r,i,s,a,c,u,o,l,d,p;return k(this,function(g){switch(g.label){case 0:switch(e=n.statusCode,e){case 400:return[3,1];case 401:return[3,3];case 402:return[3,5];case 403:return[3,10];case 404:return[3,12];case 405:return[3,14];case 406:return[3,17];case 408:return[3,20]}return[3,22];case 1:return console.info("Invalid arguments or maximum skips reached:",n.message),[4,z.set({statusCode:n.statusCode,message:n.message})];case 2:return g.sent(),J().report(q.Vpn,(t={},t[I.action]="error_code",t[I.error_code]=n.statusCode,t)),[3,24];case 3:return console.info("User is not authenticated or queue expired: ",n.message),[4,L.set(y.OFF)];case 4:return g.sent(),z.set({statusCode:n.statusCode,message:n.message}),J().report(q.Vpn,(r={},r[I.action]="error_code",r[I.error_code]=n.statusCode,r)),[3,24];case 5:return console.log("User needs to wait for ".concat(n.waitTime," seconds. Skips remaining: ").concat(n.remainingSkipCount)),[4,L.set(y.WAITING)];case 6:return g.sent(),[4,Pt.set({waitTime:Date.now()+((d=n.waitTime)!==null&&d!==void 0?d:0)*1e3,remainingSkipCount:(p=n.remainingSkipCount)!==null&&p!==void 0?p:null})];case 7:return g.sent(),[4,rt()];case 8:return g.sent(),[4,z.set({statusCode:n.statusCode,message:n.message})];case 9:return g.sent(),J().report(q.Vpn,(i={},i[I.action]="error_code",i[I.error_code]=n.statusCode,i)),[2];case 10:return console.info("Maximum number of registered devices reached:",n.message),[4,z.set({statusCode:n.statusCode,message:n.message})];case 11:return g.sent(),J().report(q.Vpn,(s={},s[I.action]="error_code",s[I.error_code]=n.statusCode,s)),[3,24];case 12:return console.info("Invalid arguments:",n.message),[4,z.set({statusCode:n.statusCode,message:n.message})];case 13:return g.sent(),J().report(q.Vpn,(a={},a[I.action]="error_code",a[I.error_code]=n.statusCode,a)),[3,24];case 14:return console.info("User is not authenticated:",n.message),[4,L.set(y.OFF)];case 15:return g.sent(),[4,z.set({statusCode:n.statusCode,message:n.message})];case 16:return g.sent(),J().report(q.Vpn,(c={},c[I.action]="error_code",c[I.error_code]=n.statusCode,c)),[3,24];case 17:return console.info("Free trial ended:",n.message),[4,L.set(y.OFF)];case 18:return g.sent(),[4,z.set({statusCode:n.statusCode,message:n.message})];case 19:return g.sent(),J().report(q.Vpn,(u={},u[I.action]="error_code",u[I.error_code]=n.statusCode,u)),[3,24];case 20:return console.info("Trial not started yet:",n.message),[4,z.set({statusCode:n.statusCode,message:n.message})];case 21:return g.sent(),J().report(q.Vpn,(o={},o[I.action]="error_code",o[I.error_code]=n.statusCode,o)),[3,24];case 22:return console.info("Unknown status code:",n.statusCode,n.message),[4,z.set({statusCode:n.statusCode,message:n.message})];case 23:return g.sent(),J().report(q.Vpn,(l={},l[I.action]="error_code",l[I.error_code]=n.statusCode,l)),[3,24];case 24:return[4,L.set(y.ERROR)];case 25:return g.sent(),[2]}})})}var M=B(B({},L),{toggle:function(){return S(void 0,void 0,void 0,function(){return k(this,function(n){switch(n.label){case 0:return[4,Ii()];case 1:return n.sent(),[2]}})})},skip:function(){return S(void 0,void 0,void 0,function(){return k(this,function(n){switch(n.label){case 0:return[4,Si()];case 1:return n.sent(),[2]}})})},init:function(){return S(void 0,void 0,void 0,function(){return k(this,function(n){switch(n.label){case 0:return[4,wi()];case 1:return n.sent(),[2]}})})},toggleOff:function(){return S(void 0,void 0,void 0,function(){return k(this,function(n){switch(n.label){case 0:return[4,Ti()];case 1:return n.sent(),[2]}})})},toggleError:function(){return S(void 0,void 0,void 0,function(){return k(this,function(n){switch(n.label){case 0:return[4,Ei()];case 1:return n.sent(),[2]}})})},clearAuthHeader:function(){return S(void 0,void 0,void 0,function(){return k(this,function(n){switch(n.label){case 0:return[4,xt()];case 1:return n.sent(),[2]}})})}}),Mt=B(B({},et),{setProxyCredential:function(n,e,t){return S(void 0,void 0,void 0,function(){return k(this,function(r){switch(r.label){case 0:return[4,Cn(n,e,t)];case 1:return r.sent(),[2]}})})}}),Lt=B({},Pt),Ut=B({},z),it=ye("appLoginStatus",!1,{storageType:H.Local,liveUpdate:!0}),st=function(){return st=Object.assign||function(n){for(var e,t=1,r=arguments.length;t<r;t++){e=arguments[t];for(var i in e)Object.prototype.hasOwnProperty.call(e,i)&&(n[i]=e[i])}return n},st.apply(this,arguments)},Ci=function(n,e,t,r){function i(s){return s instanceof t?s:new t(function(a){a(s)})}return new(t||(t=Promise))(function(s,a){function c(l){try{o(r.next(l))}catch(d){a(d)}}function u(l){try{o(r.throw(l))}catch(d){a(d)}}function o(l){l.done?s(l.value):i(l.value).then(c,u)}o((r=r.apply(n,e||[])).next())})},xi=function(n,e){var t={label:0,sent:function(){if(s[0]&1)throw s[1];return s[1]},trys:[],ops:[]},r,i,s,a;return a={next:c(0),throw:c(1),return:c(2)},typeof Symbol=="function"&&(a[Symbol.iterator]=function(){return this}),a;function c(o){return function(l){return u([o,l])}}function u(o){if(r)throw new TypeError("Generator is already executing.");for(;a&&(a=0,o[0]&&(t=0)),t;)try{if(r=1,i&&(s=o[0]&2?i.return:o[0]?i.throw||((s=i.return)&&s.call(i),0):i.next)&&!(s=s.call(i,o[1])).done)return s;switch(i=0,s&&(o=[o[0]&2,s.value]),o[0]){case 0:case 1:s=o;break;case 4:return t.label++,{value:o[1],done:!1};case 5:t.label++,i=o[1],o=[0];continue;case 7:o=t.ops.pop(),t.trys.pop();continue;default:if(s=t.trys,!(s=s.length>0&&s[s.length-1])&&(o[0]===6||o[0]===2)){t=0;continue}if(o[0]===3&&(!s||o[1]>s[0]&&o[1]<s[3])){t.label=o[1];break}if(o[0]===6&&t.label<s[1]){t.label=s[1],s=o;break}if(s&&t.label<s[2]){t.label=s[2],t.ops.push(o);break}s[2]&&t.ops.pop(),t.trys.pop();continue}o=e.call(n,t)}catch(l){o=[6,l],i=0}finally{r=s=0}if(o[0]&5)throw o[1];return{value:o[0]?o[1]:void 0,done:!0}}},Oi={connected:!1,watched:!1},ot=ye("onboardingProgress",Oi,{storageType:H.Local,liveUpdate:!0});function Rn(n){return Ci(this,void 0,void 0,function(){var e,t,r;return xi(this,function(i){switch(i.label){case 0:return(r=ot.getSnapshot())!==null&&r!==void 0?(t=r,[3,3]):[3,1];case 1:return[4,ot.get()];case 2:t=i.sent(),i.label=3;case 3:return e=t,e[n]?[2]:[4,ot.set(function(s){var a;return st(st({},s),(a={},a[n]=!0,a))})];case 4:return i.sent(),[2]}})})}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *//**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Nn=function(n){const e=[];let t=0;for(let r=0;r<n.length;r++){let i=n.charCodeAt(r);i<128?e[t++]=i:i<2048?(e[t++]=i>>6|192,e[t++]=i&63|128):(i&64512)===55296&&r+1<n.length&&(n.charCodeAt(r+1)&64512)===56320?(i=65536+((i&1023)<<10)+(n.charCodeAt(++r)&1023),e[t++]=i>>18|240,e[t++]=i>>12&63|128,e[t++]=i>>6&63|128,e[t++]=i&63|128):(e[t++]=i>>12|224,e[t++]=i>>6&63|128,e[t++]=i&63|128)}return e},Ri=function(n){const e=[];let t=0,r=0;for(;t<n.length;){const i=n[t++];if(i<128)e[r++]=String.fromCharCode(i);else if(i>191&&i<224){const s=n[t++];e[r++]=String.fromCharCode((i&31)<<6|s&63)}else if(i>239&&i<365){const s=n[t++],a=n[t++],c=n[t++],u=((i&7)<<18|(s&63)<<12|(a&63)<<6|c&63)-65536;e[r++]=String.fromCharCode(55296+(u>>10)),e[r++]=String.fromCharCode(56320+(u&1023))}else{const s=n[t++],a=n[t++];e[r++]=String.fromCharCode((i&15)<<12|(s&63)<<6|a&63)}}return e.join("")},Dn={byteToCharMap_:null,charToByteMap_:null,byteToCharMapWebSafe_:null,charToByteMapWebSafe_:null,ENCODED_VALS_BASE:"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789",get ENCODED_VALS(){return this.ENCODED_VALS_BASE+"+/="},get ENCODED_VALS_WEBSAFE(){return this.ENCODED_VALS_BASE+"-_."},HAS_NATIVE_SUPPORT:typeof atob=="function",encodeByteArray(n,e){if(!Array.isArray(n))throw Error("encodeByteArray takes an array as a parameter");this.init_();const t=e?this.byteToCharMapWebSafe_:this.byteToCharMap_,r=[];for(let i=0;i<n.length;i+=3){const s=n[i],a=i+1<n.length,c=a?n[i+1]:0,u=i+2<n.length,o=u?n[i+2]:0,l=s>>2,d=(s&3)<<4|c>>4;let p=(c&15)<<2|o>>6,g=o&63;u||(g=64,a||(p=64)),r.push(t[l],t[d],t[p],t[g])}return r.join("")},encodeString(n,e){return this.HAS_NATIVE_SUPPORT&&!e?btoa(n):this.encodeByteArray(Nn(n),e)},decodeString(n,e){return this.HAS_NATIVE_SUPPORT&&!e?atob(n):Ri(this.decodeStringToByteArray(n,e))},decodeStringToByteArray(n,e){this.init_();const t=e?this.charToByteMapWebSafe_:this.charToByteMap_,r=[];for(let i=0;i<n.length;){const s=t[n.charAt(i++)],c=i<n.length?t[n.charAt(i)]:0;++i;const o=i<n.length?t[n.charAt(i)]:64;++i;const d=i<n.length?t[n.charAt(i)]:64;if(++i,s==null||c==null||o==null||d==null)throw new Ni;const p=s<<2|c>>4;if(r.push(p),o!==64){const g=c<<4&240|o>>2;if(r.push(g),d!==64){const m=o<<6&192|d;r.push(m)}}}return r},init_(){if(!this.byteToCharMap_){this.byteToCharMap_={},this.charToByteMap_={},this.byteToCharMapWebSafe_={},this.charToByteMapWebSafe_={};for(let n=0;n<this.ENCODED_VALS.length;n++)this.byteToCharMap_[n]=this.ENCODED_VALS.charAt(n),this.charToByteMap_[this.byteToCharMap_[n]]=n,this.byteToCharMapWebSafe_[n]=this.ENCODED_VALS_WEBSAFE.charAt(n),this.charToByteMapWebSafe_[this.byteToCharMapWebSafe_[n]]=n,n>=this.ENCODED_VALS_BASE.length&&(this.charToByteMap_[this.ENCODED_VALS_WEBSAFE.charAt(n)]=n,this.charToByteMapWebSafe_[this.ENCODED_VALS.charAt(n)]=n)}}};class Ni extends Error{constructor(){super(...arguments),this.name="DecodeBase64StringError"}}const Di=function(n){const e=Nn(n);return Dn.encodeByteArray(e,!0)},Pn=function(n){return Di(n).replace(/\./g,"")},Mn=function(n){try{return Dn.decodeString(n,!0)}catch(e){console.error("base64Decode failed: ",e)}return null};/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Pi(){if(typeof self<"u")return self;if(typeof window<"u")return window;if(typeof global<"u")return global;throw new Error("Unable to locate global object.")}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Mi=()=>Pi().__FIREBASE_DEFAULTS__,Li=()=>{if(typeof process>"u"||typeof process.env>"u")return;const n=process.env.__FIREBASE_DEFAULTS__;if(n)return JSON.parse(n)},Ui=()=>{if(typeof document>"u")return;let n;try{n=document.cookie.match(/__FIREBASE_DEFAULTS__=([^;]+)/)}catch{return}const e=n&&Mn(n[1]);return e&&JSON.parse(e)},Ln=()=>{try{return Mi()||Li()||Ui()}catch(n){console.info(`Unable to get __FIREBASE_DEFAULTS__ due to: ${n}`);return}},Un=n=>{var e,t;return(t=(e=Ln())===null||e===void 0?void 0:e.emulatorHosts)===null||t===void 0?void 0:t[n]},Fi=n=>{const e=Un(n);if(!e)return;const t=e.lastIndexOf(":");if(t<=0||t+1===e.length)throw new Error(`Invalid host ${e} with no separate hostname and port!`);const r=parseInt(e.substring(t+1),10);return e[0]==="["?[e.substring(1,t-1),r]:[e.substring(0,t),r]},Fn=()=>{var n;return(n=Ln())===null||n===void 0?void 0:n.config};/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class $i{constructor(){this.reject=()=>{},this.resolve=()=>{},this.promise=new Promise((e,t)=>{this.resolve=e,this.reject=t})}wrapCallback(e){return(t,r)=>{t?this.reject(t):this.resolve(r),typeof e=="function"&&(this.promise.catch(()=>{}),e.length===1?e(t):e(t,r))}}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function G(){return typeof navigator<"u"&&typeof navigator.userAgent=="string"?navigator.userAgent:""}function Bi(){return typeof window<"u"&&!!(window.cordova||window.phonegap||window.PhoneGap)&&/ios|iphone|ipod|ipad|android|blackberry|iemobile/i.test(G())}function Vi(){return typeof navigator<"u"&&navigator.userAgent==="Cloudflare-Workers"}function ji(){const n=typeof chrome=="object"?chrome.runtime:typeof browser=="object"?browser.runtime:void 0;return typeof n=="object"&&n.id!==void 0}function Hi(){return typeof navigator=="object"&&navigator.product==="ReactNative"}function qi(){try{return typeof indexedDB=="object"}catch{return!1}}function Wi(){return new Promise((n,e)=>{try{let t=!0;const r="validate-browser-context-for-indexeddb-analytics-module",i=self.indexedDB.open(r);i.onsuccess=()=>{i.result.close(),t||self.indexedDB.deleteDatabase(r),n(!0)},i.onupgradeneeded=()=>{t=!1},i.onerror=()=>{var s;e(((s=i.error)===null||s===void 0?void 0:s.message)||"")}}catch(t){e(t)}})}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const zi="FirebaseError";class X extends Error{constructor(e,t,r){super(t),this.code=e,this.customData=r,this.name=zi,Object.setPrototypeOf(this,X.prototype),Error.captureStackTrace&&Error.captureStackTrace(this,Le.prototype.create)}}class Le{constructor(e,t,r){this.service=e,this.serviceName=t,this.errors=r}create(e,...t){const r=t[0]||{},i=`${this.service}/${e}`,s=this.errors[e],a=s?Gi(s,r):"Error",c=`${this.serviceName}: ${a} (${i}).`;return new X(i,c,r)}}function Gi(n,e){return n.replace(Ki,(t,r)=>{const i=e[r];return i!=null?String(i):`<${r}?>`})}const Ki=/\{\$([^}]+)}/g;function at(n,e){if(n===e)return!0;const t=Object.keys(n),r=Object.keys(e);for(const i of t){if(!r.includes(i))return!1;const s=n[i],a=e[i];if($n(s)&&$n(a)){if(!at(s,a))return!1}else if(s!==a)return!1}for(const i of r)if(!t.includes(i))return!1;return!0}function $n(n){return n!==null&&typeof n=="object"}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Ft(n){const e=[];for(const[t,r]of Object.entries(n))Array.isArray(r)?r.forEach(i=>{e.push(encodeURIComponent(t)+"="+encodeURIComponent(i))}):e.push(encodeURIComponent(t)+"="+encodeURIComponent(r));return e.length?"&"+e.join("&"):""}function Ue(n){const e={};return n.replace(/^\?/,"").split("&").forEach(r=>{if(r){const[i,s]=r.split("=");e[decodeURIComponent(i)]=decodeURIComponent(s)}}),e}function Fe(n){const e=n.indexOf("?");if(!e)return"";const t=n.indexOf("#",e);return n.substring(e,t>0?t:void 0)}function Yi(n,e){const t=new Ji(n,e);return t.subscribe.bind(t)}class Ji{constructor(e,t){this.observers=[],this.unsubscribes=[],this.observerCount=0,this.task=Promise.resolve(),this.finalized=!1,this.onNoObservers=t,this.task.then(()=>{e(this)}).catch(r=>{this.error(r)})}next(e){this.forEachObserver(t=>{t.next(e)})}error(e){this.forEachObserver(t=>{t.error(e)}),this.close(e)}complete(){this.forEachObserver(e=>{e.complete()}),this.close()}subscribe(e,t,r){let i;if(e===void 0&&t===void 0&&r===void 0)throw new Error("Missing Observer.");Xi(e,["next","error","complete"])?i=e:i={next:e,error:t,complete:r},i.next===void 0&&(i.next=$t),i.error===void 0&&(i.error=$t),i.complete===void 0&&(i.complete=$t);const s=this.unsubscribeOne.bind(this,this.observers.length);return this.finalized&&this.task.then(()=>{try{this.finalError?i.error(this.finalError):i.complete()}catch{}}),this.observers.push(i),s}unsubscribeOne(e){this.observers===void 0||this.observers[e]===void 0||(delete this.observers[e],this.observerCount-=1,this.observerCount===0&&this.onNoObservers!==void 0&&this.onNoObservers(this))}forEachObserver(e){if(!this.finalized)for(let t=0;t<this.observers.length;t++)this.sendOne(t,e)}sendOne(e,t){this.task.then(()=>{if(this.observers!==void 0&&this.observers[e]!==void 0)try{t(this.observers[e])}catch(r){typeof console<"u"&&console.error&&console.error(r)}})}close(e){this.finalized||(this.finalized=!0,e!==void 0&&(this.finalError=e),this.task.then(()=>{this.observers=void 0,this.onNoObservers=void 0}))}}function Xi(n,e){if(typeof n!="object"||n===null)return!1;for(const t of e)if(t in n&&typeof n[t]=="function")return!0;return!1}function $t(){}/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function ie(n){return n&&n._delegate?n._delegate:n}class _e{constructor(e,t,r){this.name=e,this.instanceFactory=t,this.type=r,this.multipleInstances=!1,this.serviceProps={},this.instantiationMode="LAZY",this.onInstanceCreated=null}setInstantiationMode(e){return this.instantiationMode=e,this}setMultipleInstances(e){return this.multipleInstances=e,this}setServiceProps(e){return this.serviceProps=e,this}setInstanceCreatedCallback(e){return this.onInstanceCreated=e,this}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const be="[DEFAULT]";/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Qi{constructor(e,t){this.name=e,this.container=t,this.component=null,this.instances=new Map,this.instancesDeferred=new Map,this.instancesOptions=new Map,this.onInitCallbacks=new Map}get(e){const t=this.normalizeInstanceIdentifier(e);if(!this.instancesDeferred.has(t)){const r=new $i;if(this.instancesDeferred.set(t,r),this.isInitialized(t)||this.shouldAutoInitialize())try{const i=this.getOrInitializeService({instanceIdentifier:t});i&&r.resolve(i)}catch{}}return this.instancesDeferred.get(t).promise}getImmediate(e){var t;const r=this.normalizeInstanceIdentifier(e==null?void 0:e.identifier),i=(t=e==null?void 0:e.optional)!==null&&t!==void 0?t:!1;if(this.isInitialized(r)||this.shouldAutoInitialize())try{return this.getOrInitializeService({instanceIdentifier:r})}catch(s){if(i)return null;throw s}else{if(i)return null;throw Error(`Service ${this.name} is not available`)}}getComponent(){return this.component}setComponent(e){if(e.name!==this.name)throw Error(`Mismatching Component ${e.name} for Provider ${this.name}.`);if(this.component)throw Error(`Component for ${this.name} has already been provided`);if(this.component=e,!!this.shouldAutoInitialize()){if(es(e))try{this.getOrInitializeService({instanceIdentifier:be})}catch{}for(const[t,r]of this.instancesDeferred.entries()){const i=this.normalizeInstanceIdentifier(t);try{const s=this.getOrInitializeService({instanceIdentifier:i});r.resolve(s)}catch{}}}}clearInstance(e=be){this.instancesDeferred.delete(e),this.instancesOptions.delete(e),this.instances.delete(e)}async delete(){const e=Array.from(this.instances.values());await Promise.all([...e.filter(t=>"INTERNAL"in t).map(t=>t.INTERNAL.delete()),...e.filter(t=>"_delete"in t).map(t=>t._delete())])}isComponentSet(){return this.component!=null}isInitialized(e=be){return this.instances.has(e)}getOptions(e=be){return this.instancesOptions.get(e)||{}}initialize(e={}){const{options:t={}}=e,r=this.normalizeInstanceIdentifier(e.instanceIdentifier);if(this.isInitialized(r))throw Error(`${this.name}(${r}) has already been initialized`);if(!this.isComponentSet())throw Error(`Component ${this.name} has not been registered yet`);const i=this.getOrInitializeService({instanceIdentifier:r,options:t});for(const[s,a]of this.instancesDeferred.entries()){const c=this.normalizeInstanceIdentifier(s);r===c&&a.resolve(i)}return i}onInit(e,t){var r;const i=this.normalizeInstanceIdentifier(t),s=(r=this.onInitCallbacks.get(i))!==null&&r!==void 0?r:new Set;s.add(e),this.onInitCallbacks.set(i,s);const a=this.instances.get(i);return a&&e(a,i),()=>{s.delete(e)}}invokeOnInitCallbacks(e,t){const r=this.onInitCallbacks.get(t);if(r)for(const i of r)try{i(e,t)}catch{}}getOrInitializeService({instanceIdentifier:e,options:t={}}){let r=this.instances.get(e);if(!r&&this.component&&(r=this.component.instanceFactory(this.container,{instanceIdentifier:Zi(e),options:t}),this.instances.set(e,r),this.instancesOptions.set(e,t),this.invokeOnInitCallbacks(r,e),this.component.onInstanceCreated))try{this.component.onInstanceCreated(this.container,e,r)}catch{}return r||null}normalizeInstanceIdentifier(e=be){return this.component?this.component.multipleInstances?e:be:e}shouldAutoInitialize(){return!!this.component&&this.component.instantiationMode!=="EXPLICIT"}}function Zi(n){return n===be?void 0:n}function es(n){return n.instantiationMode==="EAGER"}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ts{constructor(e){this.name=e,this.providers=new Map}addComponent(e){const t=this.getProvider(e.name);if(t.isComponentSet())throw new Error(`Component ${e.name} has already been registered with ${this.name}`);t.setComponent(e)}addOrOverwriteComponent(e){this.getProvider(e.name).isComponentSet()&&this.providers.delete(e.name),this.addComponent(e)}getProvider(e){if(this.providers.has(e))return this.providers.get(e);const t=new Qi(e,this);return this.providers.set(e,t),t}getProviders(){return Array.from(this.providers.values())}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */var T;(function(n){n[n.DEBUG=0]="DEBUG",n[n.VERBOSE=1]="VERBOSE",n[n.INFO=2]="INFO",n[n.WARN=3]="WARN",n[n.ERROR=4]="ERROR",n[n.SILENT=5]="SILENT"})(T||(T={}));const ns={debug:T.DEBUG,verbose:T.VERBOSE,info:T.INFO,warn:T.WARN,error:T.ERROR,silent:T.SILENT},rs=T.INFO,is={[T.DEBUG]:"log",[T.VERBOSE]:"log",[T.INFO]:"info",[T.WARN]:"warn",[T.ERROR]:"error"},ss=(n,e,...t)=>{if(e<n.logLevel)return;const r=new Date().toISOString(),i=is[e];if(i)console[i](`[${r}]  ${n.name}:`,...t);else throw new Error(`Attempted to log a message with an invalid logType (value: ${e})`)};class Bn{constructor(e){this.name=e,this._logLevel=rs,this._logHandler=ss,this._userLogHandler=null}get logLevel(){return this._logLevel}set logLevel(e){if(!(e in T))throw new TypeError(`Invalid value "${e}" assigned to \`logLevel\``);this._logLevel=e}setLogLevel(e){this._logLevel=typeof e=="string"?ns[e]:e}get logHandler(){return this._logHandler}set logHandler(e){if(typeof e!="function")throw new TypeError("Value assigned to `logHandler` must be a function");this._logHandler=e}get userLogHandler(){return this._userLogHandler}set userLogHandler(e){this._userLogHandler=e}debug(...e){this._userLogHandler&&this._userLogHandler(this,T.DEBUG,...e),this._logHandler(this,T.DEBUG,...e)}log(...e){this._userLogHandler&&this._userLogHandler(this,T.VERBOSE,...e),this._logHandler(this,T.VERBOSE,...e)}info(...e){this._userLogHandler&&this._userLogHandler(this,T.INFO,...e),this._logHandler(this,T.INFO,...e)}warn(...e){this._userLogHandler&&this._userLogHandler(this,T.WARN,...e),this._logHandler(this,T.WARN,...e)}error(...e){this._userLogHandler&&this._userLogHandler(this,T.ERROR,...e),this._logHandler(this,T.ERROR,...e)}}const os=(n,e)=>e.some(t=>n instanceof t);let Vn,jn;function as(){return Vn||(Vn=[IDBDatabase,IDBObjectStore,IDBIndex,IDBCursor,IDBTransaction])}function cs(){return jn||(jn=[IDBCursor.prototype.advance,IDBCursor.prototype.continue,IDBCursor.prototype.continuePrimaryKey])}const Hn=new WeakMap,Bt=new WeakMap,qn=new WeakMap,Vt=new WeakMap,jt=new WeakMap;function us(n){const e=new Promise((t,r)=>{const i=()=>{n.removeEventListener("success",s),n.removeEventListener("error",a)},s=()=>{t(se(n.result)),i()},a=()=>{r(n.error),i()};n.addEventListener("success",s),n.addEventListener("error",a)});return e.then(t=>{t instanceof IDBCursor&&Hn.set(t,n)}).catch(()=>{}),jt.set(e,n),e}function ls(n){if(Bt.has(n))return;const e=new Promise((t,r)=>{const i=()=>{n.removeEventListener("complete",s),n.removeEventListener("error",a),n.removeEventListener("abort",a)},s=()=>{t(),i()},a=()=>{r(n.error||new DOMException("AbortError","AbortError")),i()};n.addEventListener("complete",s),n.addEventListener("error",a),n.addEventListener("abort",a)});Bt.set(n,e)}let Ht={get(n,e,t){if(n instanceof IDBTransaction){if(e==="done")return Bt.get(n);if(e==="objectStoreNames")return n.objectStoreNames||qn.get(n);if(e==="store")return t.objectStoreNames[1]?void 0:t.objectStore(t.objectStoreNames[0])}return se(n[e])},set(n,e,t){return n[e]=t,!0},has(n,e){return n instanceof IDBTransaction&&(e==="done"||e==="store")?!0:e in n}};function ds(n){Ht=n(Ht)}function hs(n){return n===IDBDatabase.prototype.transaction&&!("objectStoreNames"in IDBTransaction.prototype)?function(e,...t){const r=n.call(qt(this),e,...t);return qn.set(r,e.sort?e.sort():[e]),se(r)}:cs().includes(n)?function(...e){return n.apply(qt(this),e),se(Hn.get(this))}:function(...e){return se(n.apply(qt(this),e))}}function fs(n){return typeof n=="function"?hs(n):(n instanceof IDBTransaction&&ls(n),os(n,as())?new Proxy(n,Ht):n)}function se(n){if(n instanceof IDBRequest)return us(n);if(Vt.has(n))return Vt.get(n);const e=fs(n);return e!==n&&(Vt.set(n,e),jt.set(e,n)),e}const qt=n=>jt.get(n);function ps(n,e,{blocked:t,upgrade:r,blocking:i,terminated:s}={}){const a=indexedDB.open(n,e),c=se(a);return r&&a.addEventListener("upgradeneeded",u=>{r(se(a.result),u.oldVersion,u.newVersion,se(a.transaction),u)}),t&&a.addEventListener("blocked",u=>t(u.oldVersion,u.newVersion,u)),c.then(u=>{s&&u.addEventListener("close",()=>s()),i&&u.addEventListener("versionchange",o=>i(o.oldVersion,o.newVersion,o))}).catch(()=>{}),c}const gs=["get","getKey","getAll","getAllKeys","count"],ms=["put","add","delete","clear"],Wt=new Map;function Wn(n,e){if(!(n instanceof IDBDatabase&&!(e in n)&&typeof e=="string"))return;if(Wt.get(e))return Wt.get(e);const t=e.replace(/FromIndex$/,""),r=e!==t,i=ms.includes(t);if(!(t in(r?IDBIndex:IDBObjectStore).prototype)||!(i||gs.includes(t)))return;const s=async function(a,...c){const u=this.transaction(a,i?"readwrite":"readonly");let o=u.store;return r&&(o=o.index(c.shift())),(await Promise.all([o[t](...c),i&&u.done]))[0]};return Wt.set(e,s),s}ds(n=>({...n,get:(e,t,r)=>Wn(e,t)||n.get(e,t,r),has:(e,t)=>!!Wn(e,t)||n.has(e,t)}));/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class vs{constructor(e){this.container=e}getPlatformInfoString(){return this.container.getProviders().map(t=>{if(ys(t)){const r=t.getImmediate();return`${r.library}/${r.version}`}else return null}).filter(t=>t).join(" ")}}function ys(n){const e=n.getComponent();return(e==null?void 0:e.type)==="VERSION"}const zt="@firebase/app",zn="0.10.13";/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Q=new Bn("@firebase/app"),_s="@firebase/app-compat",bs="@firebase/analytics-compat",ws="@firebase/analytics",As="@firebase/app-check-compat",Is="@firebase/app-check",Ts="@firebase/auth",Es="@firebase/auth-compat",Ss="@firebase/database",ks="@firebase/data-connect",Cs="@firebase/database-compat",xs="@firebase/functions",Os="@firebase/functions-compat",Rs="@firebase/installations",Ns="@firebase/installations-compat",Ds="@firebase/messaging",Ps="@firebase/messaging-compat",Ms="@firebase/performance",Ls="@firebase/performance-compat",Us="@firebase/remote-config",Fs="@firebase/remote-config-compat",$s="@firebase/storage",Bs="@firebase/storage-compat",Vs="@firebase/firestore",js="@firebase/vertexai-preview",Hs="@firebase/firestore-compat",qs="firebase",Ws="10.14.1";/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Gt="[DEFAULT]",zs={[zt]:"fire-core",[_s]:"fire-core-compat",[ws]:"fire-analytics",[bs]:"fire-analytics-compat",[Is]:"fire-app-check",[As]:"fire-app-check-compat",[Ts]:"fire-auth",[Es]:"fire-auth-compat",[Ss]:"fire-rtdb",[ks]:"fire-data-connect",[Cs]:"fire-rtdb-compat",[xs]:"fire-fn",[Os]:"fire-fn-compat",[Rs]:"fire-iid",[Ns]:"fire-iid-compat",[Ds]:"fire-fcm",[Ps]:"fire-fcm-compat",[Ms]:"fire-perf",[Ls]:"fire-perf-compat",[Us]:"fire-rc",[Fs]:"fire-rc-compat",[$s]:"fire-gcs",[Bs]:"fire-gcs-compat",[Vs]:"fire-fst",[Hs]:"fire-fst-compat",[js]:"fire-vertex","fire-js":"fire-js",[qs]:"fire-js-all"};/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const ct=new Map,Gs=new Map,Kt=new Map;function Gn(n,e){try{n.container.addComponent(e)}catch(t){Q.debug(`Component ${e.name} failed to register with FirebaseApp ${n.name}`,t)}}function Ee(n){const e=n.name;if(Kt.has(e))return Q.debug(`There were multiple attempts to register component ${e}.`),!1;Kt.set(e,n);for(const t of ct.values())Gn(t,n);for(const t of Gs.values())Gn(t,n);return!0}function Yt(n,e){const t=n.container.getProvider("heartbeat").getImmediate({optional:!0});return t&&t.triggerHeartbeat(),n.container.getProvider(e)}function oe(n){return n.settings!==void 0}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Ks={"no-app":"No Firebase App '{$appName}' has been created - call initializeApp() first","bad-app-name":"Illegal App name: '{$appName}'","duplicate-app":"Firebase App named '{$appName}' already exists with different options or config","app-deleted":"Firebase App named '{$appName}' already deleted","server-app-deleted":"Firebase Server App has been deleted","no-options":"Need to provide options, when not being deployed to hosting via source.","invalid-app-argument":"firebase.{$appName}() takes either no argument or a Firebase App instance.","invalid-log-argument":"First argument to `onLog` must be null or a function.","idb-open":"Error thrown when opening IndexedDB. Original error: {$originalErrorMessage}.","idb-get":"Error thrown when reading from IndexedDB. Original error: {$originalErrorMessage}.","idb-set":"Error thrown when writing to IndexedDB. Original error: {$originalErrorMessage}.","idb-delete":"Error thrown when deleting from IndexedDB. Original error: {$originalErrorMessage}.","finalization-registry-not-supported":"FirebaseServerApp deleteOnDeref field defined but the JS runtime does not support FinalizationRegistry.","invalid-server-app-environment":"FirebaseServerApp is not for use in browser environments."},ae=new Le("app","Firebase",Ks);/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Ys{constructor(e,t,r){this._isDeleted=!1,this._options=Object.assign({},e),this._config=Object.assign({},t),this._name=t.name,this._automaticDataCollectionEnabled=t.automaticDataCollectionEnabled,this._container=r,this.container.addComponent(new _e("app",()=>this,"PUBLIC"))}get automaticDataCollectionEnabled(){return this.checkDestroyed(),this._automaticDataCollectionEnabled}set automaticDataCollectionEnabled(e){this.checkDestroyed(),this._automaticDataCollectionEnabled=e}get name(){return this.checkDestroyed(),this._name}get options(){return this.checkDestroyed(),this._options}get config(){return this.checkDestroyed(),this._config}get container(){return this._container}get isDeleted(){return this._isDeleted}set isDeleted(e){this._isDeleted=e}checkDestroyed(){if(this.isDeleted)throw ae.create("app-deleted",{appName:this._name})}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Jt=Ws;function Kn(n,e={}){let t=n;typeof e!="object"&&(e={name:e});const r=Object.assign({name:Gt,automaticDataCollectionEnabled:!1},e),i=r.name;if(typeof i!="string"||!i)throw ae.create("bad-app-name",{appName:String(i)});if(t||(t=Fn()),!t)throw ae.create("no-options");const s=ct.get(i);if(s){if(at(t,s.options)&&at(r,s.config))return s;throw ae.create("duplicate-app",{appName:i})}const a=new ts(i);for(const u of Kt.values())a.addComponent(u);const c=new Ys(t,r,a);return ct.set(i,c),c}function Yn(n=Gt){const e=ct.get(n);if(!e&&n===Gt&&Fn())return Kn();if(!e)throw ae.create("no-app",{appName:n});return e}function ce(n,e,t){var r;let i=(r=zs[n])!==null&&r!==void 0?r:n;t&&(i+=`-${t}`);const s=i.match(/\s|\//),a=e.match(/\s|\//);if(s||a){const c=[`Unable to register library "${i}" with version "${e}":`];s&&c.push(`library name "${i}" contains illegal characters (whitespace or "/")`),s&&a&&c.push("and"),a&&c.push(`version name "${e}" contains illegal characters (whitespace or "/")`),Q.warn(c.join(" "));return}Ee(new _e(`${i}-version`,()=>({library:i,version:e}),"VERSION"))}/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Js="firebase-heartbeat-database",Xs=1,$e="firebase-heartbeat-store";let Xt=null;function Jn(){return Xt||(Xt=ps(Js,Xs,{upgrade:(n,e)=>{switch(e){case 0:try{n.createObjectStore($e)}catch(t){console.warn(t)}}}}).catch(n=>{throw ae.create("idb-open",{originalErrorMessage:n.message})})),Xt}async function Qs(n){try{const t=(await Jn()).transaction($e),r=await t.objectStore($e).get(Qn(n));return await t.done,r}catch(e){if(e instanceof X)Q.warn(e.message);else{const t=ae.create("idb-get",{originalErrorMessage:e==null?void 0:e.message});Q.warn(t.message)}}}async function Xn(n,e){try{const r=(await Jn()).transaction($e,"readwrite");await r.objectStore($e).put(e,Qn(n)),await r.done}catch(t){if(t instanceof X)Q.warn(t.message);else{const r=ae.create("idb-set",{originalErrorMessage:t==null?void 0:t.message});Q.warn(r.message)}}}function Qn(n){return`${n.name}!${n.options.appId}`}/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Zs=1024,eo=30*24*60*60*1e3;class to{constructor(e){this.container=e,this._heartbeatsCache=null;const t=this.container.getProvider("app").getImmediate();this._storage=new ro(t),this._heartbeatsCachePromise=this._storage.read().then(r=>(this._heartbeatsCache=r,r))}async triggerHeartbeat(){var e,t;try{const i=this.container.getProvider("platform-logger").getImmediate().getPlatformInfoString(),s=Zn();return((e=this._heartbeatsCache)===null||e===void 0?void 0:e.heartbeats)==null&&(this._heartbeatsCache=await this._heartbeatsCachePromise,((t=this._heartbeatsCache)===null||t===void 0?void 0:t.heartbeats)==null)||this._heartbeatsCache.lastSentHeartbeatDate===s||this._heartbeatsCache.heartbeats.some(a=>a.date===s)?void 0:(this._heartbeatsCache.heartbeats.push({date:s,agent:i}),this._heartbeatsCache.heartbeats=this._heartbeatsCache.heartbeats.filter(a=>{const c=new Date(a.date).valueOf();return Date.now()-c<=eo}),this._storage.overwrite(this._heartbeatsCache))}catch(r){Q.warn(r)}}async getHeartbeatsHeader(){var e;try{if(this._heartbeatsCache===null&&await this._heartbeatsCachePromise,((e=this._heartbeatsCache)===null||e===void 0?void 0:e.heartbeats)==null||this._heartbeatsCache.heartbeats.length===0)return"";const t=Zn(),{heartbeatsToSend:r,unsentEntries:i}=no(this._heartbeatsCache.heartbeats),s=Pn(JSON.stringify({version:2,heartbeats:r}));return this._heartbeatsCache.lastSentHeartbeatDate=t,i.length>0?(this._heartbeatsCache.heartbeats=i,await this._storage.overwrite(this._heartbeatsCache)):(this._heartbeatsCache.heartbeats=[],this._storage.overwrite(this._heartbeatsCache)),s}catch(t){return Q.warn(t),""}}}function Zn(){return new Date().toISOString().substring(0,10)}function no(n,e=Zs){const t=[];let r=n.slice();for(const i of n){const s=t.find(a=>a.agent===i.agent);if(s){if(s.dates.push(i.date),er(t)>e){s.dates.pop();break}}else if(t.push({agent:i.agent,dates:[i.date]}),er(t)>e){t.pop();break}r=r.slice(1)}return{heartbeatsToSend:t,unsentEntries:r}}class ro{constructor(e){this.app=e,this._canUseIndexedDBPromise=this.runIndexedDBEnvironmentCheck()}async runIndexedDBEnvironmentCheck(){return qi()?Wi().then(()=>!0).catch(()=>!1):!1}async read(){if(await this._canUseIndexedDBPromise){const t=await Qs(this.app);return t!=null&&t.heartbeats?t:{heartbeats:[]}}else return{heartbeats:[]}}async overwrite(e){var t;if(await this._canUseIndexedDBPromise){const i=await this.read();return Xn(this.app,{lastSentHeartbeatDate:(t=e.lastSentHeartbeatDate)!==null&&t!==void 0?t:i.lastSentHeartbeatDate,heartbeats:e.heartbeats})}else return}async add(e){var t;if(await this._canUseIndexedDBPromise){const i=await this.read();return Xn(this.app,{lastSentHeartbeatDate:(t=e.lastSentHeartbeatDate)!==null&&t!==void 0?t:i.lastSentHeartbeatDate,heartbeats:[...i.heartbeats,...e.heartbeats]})}else return}}function er(n){return Pn(JSON.stringify({version:2,heartbeats:n})).length}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function io(n){Ee(new _e("platform-logger",e=>new vs(e),"PRIVATE")),Ee(new _e("heartbeat",e=>new to(e),"PRIVATE")),ce(zt,zn,n),ce(zt,zn,"esm2017"),ce("fire-js","")}io("");var so="firebase",oo="10.14.1";/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */ce(so,oo,"app");for(var ao=ho,K=[],tr="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",ut=0,co=tr.length;ut<co;++ut)K[ut]=tr[ut];function uo(n){return K[n>>18&63]+K[n>>12&63]+K[n>>6&63]+K[n&63]}function lo(n,e,t){for(var r,i=[],s=e;s<t;s+=3)r=(n[s]<<16&16711680)+(n[s+1]<<8&65280)+(n[s+2]&255),i.push(uo(r));return i.join("")}function ho(n){for(var e,t=n.length,r=t%3,i=[],s=16383,a=0,c=t-r;a<c;a+=s)i.push(lo(n,a,a+s>c?c:a+s));return r===1?(e=n[t-1],i.push(K[e>>2]+K[e<<4&63]+"==")):r===2&&(e=(n[t-2]<<8)+n[t-1],i.push(K[e>>10]+K[e>>4&63]+K[e<<2&63]+"=")),i.join("")}function Qt(n,e){var t={};for(var r in n)Object.prototype.hasOwnProperty.call(n,r)&&e.indexOf(r)<0&&(t[r]=n[r]);if(n!=null&&typeof Object.getOwnPropertySymbols=="function")for(var i=0,r=Object.getOwnPropertySymbols(n);i<r.length;i++)e.indexOf(r[i])<0&&Object.prototype.propertyIsEnumerable.call(n,r[i])&&(t[r[i]]=n[r[i]]);return t}typeof SuppressedError=="function"&&SuppressedError;function nr(){return{"dependent-sdk-initialized-before-auth":"Another Firebase SDK was initialized and is trying to use Auth before Auth is initialized. Please be sure to call `initializeAuth` or `getAuth` before starting any other Firebase SDK."}}const fo=nr,rr=new Le("auth","Firebase",nr());/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const lt=new Bn("@firebase/auth");function po(n,...e){lt.logLevel<=T.WARN&&lt.warn(`Auth (${Jt}): ${n}`,...e)}function dt(n,...e){lt.logLevel<=T.ERROR&&lt.error(`Auth (${Jt}): ${n}`,...e)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function we(n,...e){throw Zt(n,...e)}function ir(n,...e){return Zt(n,...e)}function sr(n,e,t){const r=Object.assign(Object.assign({},fo()),{[e]:t});return new Le("auth","Firebase",r).create(e,{appName:n.name})}function Ae(n){return sr(n,"operation-not-supported-in-this-environment","Operations that alter the current user are not supported in conjunction with FirebaseServerApp")}function Zt(n,...e){if(typeof n!="string"){const t=e[0],r=[...e.slice(1)];return r[0]&&(r[0].appName=n.name),n._errorFactory.create(t,...r)}return rr.create(n,...e)}function _(n,e,...t){if(!n)throw Zt(e,...t)}function Z(n){const e="INTERNAL ASSERTION FAILED: "+n;throw dt(e),new Error(e)}function ht(n,e){n||Z(e)}function go(){return or()==="http:"||or()==="https:"}function or(){var n;return typeof self<"u"&&((n=self.location)===null||n===void 0?void 0:n.protocol)||null}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function mo(){return typeof navigator<"u"&&navigator&&"onLine"in navigator&&typeof navigator.onLine=="boolean"&&(go()||ji()||"connection"in navigator)?navigator.onLine:!0}function vo(){if(typeof navigator>"u")return null;const n=navigator;return n.languages&&n.languages[0]||n.language||null}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class yo{constructor(e,t){this.shortDelay=e,this.longDelay=t,ht(t>e,"Short delay should be less than long delay!"),this.isMobile=Bi()||Hi()}get(){return mo()?this.isMobile?this.longDelay:this.shortDelay:Math.min(5e3,this.shortDelay)}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function _o(n,e){ht(n.emulator,"Emulator should always be set here");const{url:t}=n.emulator;return e?`${t}${e.startsWith("/")?e.slice(1):e}`:t}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ar{static initialize(e,t,r){this.fetchImpl=e,t&&(this.headersImpl=t),r&&(this.responseImpl=r)}static fetch(){if(this.fetchImpl)return this.fetchImpl;if(typeof self<"u"&&"fetch"in self)return self.fetch;if(typeof globalThis<"u"&&globalThis.fetch)return globalThis.fetch;if(typeof fetch<"u")return fetch;Z("Could not find fetch implementation, make sure you call FetchProvider.initialize() with an appropriate polyfill")}static headers(){if(this.headersImpl)return this.headersImpl;if(typeof self<"u"&&"Headers"in self)return self.Headers;if(typeof globalThis<"u"&&globalThis.Headers)return globalThis.Headers;if(typeof Headers<"u")return Headers;Z("Could not find Headers implementation, make sure you call FetchProvider.initialize() with an appropriate polyfill")}static response(){if(this.responseImpl)return this.responseImpl;if(typeof self<"u"&&"Response"in self)return self.Response;if(typeof globalThis<"u"&&globalThis.Response)return globalThis.Response;if(typeof Response<"u")return Response;Z("Could not find Response implementation, make sure you call FetchProvider.initialize() with an appropriate polyfill")}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const bo={CREDENTIAL_MISMATCH:"custom-token-mismatch",MISSING_CUSTOM_TOKEN:"internal-error",INVALID_IDENTIFIER:"invalid-email",MISSING_CONTINUE_URI:"internal-error",INVALID_PASSWORD:"wrong-password",MISSING_PASSWORD:"missing-password",INVALID_LOGIN_CREDENTIALS:"invalid-credential",EMAIL_EXISTS:"email-already-in-use",PASSWORD_LOGIN_DISABLED:"operation-not-allowed",INVALID_IDP_RESPONSE:"invalid-credential",INVALID_PENDING_TOKEN:"invalid-credential",FEDERATED_USER_ID_ALREADY_LINKED:"credential-already-in-use",MISSING_REQ_TYPE:"internal-error",EMAIL_NOT_FOUND:"user-not-found",RESET_PASSWORD_EXCEED_LIMIT:"too-many-requests",EXPIRED_OOB_CODE:"expired-action-code",INVALID_OOB_CODE:"invalid-action-code",MISSING_OOB_CODE:"internal-error",CREDENTIAL_TOO_OLD_LOGIN_AGAIN:"requires-recent-login",INVALID_ID_TOKEN:"invalid-user-token",TOKEN_EXPIRED:"user-token-expired",USER_NOT_FOUND:"user-token-expired",TOO_MANY_ATTEMPTS_TRY_LATER:"too-many-requests",PASSWORD_DOES_NOT_MEET_REQUIREMENTS:"password-does-not-meet-requirements",INVALID_CODE:"invalid-verification-code",INVALID_SESSION_INFO:"invalid-verification-id",INVALID_TEMPORARY_PROOF:"invalid-credential",MISSING_SESSION_INFO:"missing-verification-id",SESSION_EXPIRED:"code-expired",MISSING_ANDROID_PACKAGE_NAME:"missing-android-pkg-name",UNAUTHORIZED_DOMAIN:"unauthorized-continue-uri",INVALID_OAUTH_CLIENT_ID:"invalid-oauth-client-id",ADMIN_ONLY_OPERATION:"admin-restricted-operation",INVALID_MFA_PENDING_CREDENTIAL:"invalid-multi-factor-session",MFA_ENROLLMENT_NOT_FOUND:"multi-factor-info-not-found",MISSING_MFA_ENROLLMENT_ID:"missing-multi-factor-info",MISSING_MFA_PENDING_CREDENTIAL:"missing-multi-factor-session",SECOND_FACTOR_EXISTS:"second-factor-already-in-use",SECOND_FACTOR_LIMIT_EXCEEDED:"maximum-second-factor-count-exceeded",BLOCKING_FUNCTION_ERROR_RESPONSE:"internal-error",RECAPTCHA_NOT_ENABLED:"recaptcha-not-enabled",MISSING_RECAPTCHA_TOKEN:"missing-recaptcha-token",INVALID_RECAPTCHA_TOKEN:"invalid-recaptcha-token",INVALID_RECAPTCHA_ACTION:"invalid-recaptcha-action",MISSING_CLIENT_TYPE:"missing-client-type",MISSING_RECAPTCHA_VERSION:"missing-recaptcha-version",INVALID_RECAPTCHA_VERSION:"invalid-recaptcha-version",INVALID_REQ_TYPE:"invalid-req-type"};/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const wo=new yo(3e4,6e4);function ue(n,e){return n.tenantId&&!e.tenantId?Object.assign(Object.assign({},e),{tenantId:n.tenantId}):e}async function Ie(n,e,t,r,i={}){return cr(n,i,async()=>{let s={},a={};r&&(e==="GET"?a=r:s={body:JSON.stringify(r)});const c=Ft(Object.assign({key:n.config.apiKey},a)).slice(1),u=await n._getAdditionalHeaders();u["Content-Type"]="application/json",n.languageCode&&(u["X-Firebase-Locale"]=n.languageCode);const o=Object.assign({method:e,headers:u},s);return Vi()||(o.referrerPolicy="no-referrer"),ar.fetch()(ur(n,n.config.apiHost,t,c),o)})}async function cr(n,e,t){n._canInitEmulator=!1;const r=Object.assign(Object.assign({},bo),e);try{const i=new Io(n),s=await Promise.race([t(),i.promise]);i.clearNetworkTimeout();const a=await s.json();if("needConfirmation"in a)throw ft(n,"account-exists-with-different-credential",a);if(s.ok&&!("errorMessage"in a))return a;{const c=s.ok?a.errorMessage:a.error.message,[u,o]=c.split(" : ");if(u==="FEDERATED_USER_ID_ALREADY_LINKED")throw ft(n,"credential-already-in-use",a);if(u==="EMAIL_EXISTS")throw ft(n,"email-already-in-use",a);if(u==="USER_DISABLED")throw ft(n,"user-disabled",a);const l=r[u]||u.toLowerCase().replace(/[_\s]+/g,"-");if(o)throw sr(n,l,o);we(n,l)}}catch(i){if(i instanceof X)throw i;we(n,"network-request-failed",{message:String(i)})}}async function Be(n,e,t,r,i={}){const s=await Ie(n,e,t,r,i);return"mfaPendingCredential"in s&&we(n,"multi-factor-auth-required",{_serverResponse:s}),s}function ur(n,e,t,r){const i=`${e}${t}?${r}`;return n.config.emulator?_o(n.config,i):`${n.config.apiScheme}://${i}`}function Ao(n){switch(n){case"ENFORCE":return"ENFORCE";case"AUDIT":return"AUDIT";case"OFF":return"OFF";default:return"ENFORCEMENT_STATE_UNSPECIFIED"}}class Io{constructor(e){this.auth=e,this.timer=null,this.promise=new Promise((t,r)=>{this.timer=setTimeout(()=>r(ir(this.auth,"network-request-failed")),wo.get())})}clearNetworkTimeout(){clearTimeout(this.timer)}}function ft(n,e,t){const r={appName:n.name};t.email&&(r.email=t.email),t.phoneNumber&&(r.phoneNumber=t.phoneNumber);const i=ir(n,e,r);return i.customData._tokenResponse=t,i}function lr(n){return n!==void 0&&n.enterprise!==void 0}class To{constructor(e){if(this.siteKey="",this.recaptchaEnforcementState=[],e.recaptchaKey===void 0)throw new Error("recaptchaKey undefined");this.siteKey=e.recaptchaKey.split("/")[3],this.recaptchaEnforcementState=e.recaptchaEnforcementState}getProviderEnforcementState(e){if(!this.recaptchaEnforcementState||this.recaptchaEnforcementState.length===0)return null;for(const t of this.recaptchaEnforcementState)if(t.provider&&t.provider===e)return Ao(t.enforcementState);return null}isProviderEnabled(e){return this.getProviderEnforcementState(e)==="ENFORCE"||this.getProviderEnforcementState(e)==="AUDIT"}}async function Eo(n,e){return Ie(n,"GET","/v2/recaptchaConfig",ue(n,e))}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function So(n,e){return Ie(n,"POST","/v1/accounts:delete",e)}async function dr(n,e){return Ie(n,"POST","/v1/accounts:lookup",e)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Ve(n){if(n)try{const e=new Date(Number(n));if(!isNaN(e.getTime()))return e.toUTCString()}catch{}}async function ko(n,e=!1){const t=ie(n),r=await t.getIdToken(e),i=hr(r);_(i&&i.exp&&i.auth_time&&i.iat,t.auth,"internal-error");const s=typeof i.firebase=="object"?i.firebase:void 0,a=s==null?void 0:s.sign_in_provider;return{claims:i,token:r,authTime:Ve(en(i.auth_time)),issuedAtTime:Ve(en(i.iat)),expirationTime:Ve(en(i.exp)),signInProvider:a||null,signInSecondFactor:(s==null?void 0:s.sign_in_second_factor)||null}}function en(n){return Number(n)*1e3}function hr(n){const[e,t,r]=n.split(".");if(e===void 0||t===void 0||r===void 0)return dt("JWT malformed, contained fewer than 3 sections"),null;try{const i=Mn(t);return i?JSON.parse(i):(dt("Failed to decode base64 JWT payload"),null)}catch(i){return dt("Caught error parsing JWT payload as JSON",i==null?void 0:i.toString()),null}}function fr(n){const e=hr(n);return _(e,"internal-error"),_(typeof e.exp<"u","internal-error"),_(typeof e.iat<"u","internal-error"),Number(e.exp)-Number(e.iat)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function tn(n,e,t=!1){if(t)return e;try{return await e}catch(r){throw r instanceof X&&Co(r)&&n.auth.currentUser===n&&await n.auth.signOut(),r}}function Co({code:n}){return n==="auth/user-disabled"||n==="auth/user-token-expired"}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class xo{constructor(e){this.user=e,this.isRunning=!1,this.timerId=null,this.errorBackoff=3e4}_start(){this.isRunning||(this.isRunning=!0,this.schedule())}_stop(){this.isRunning&&(this.isRunning=!1,this.timerId!==null&&clearTimeout(this.timerId))}getInterval(e){var t;if(e){const r=this.errorBackoff;return this.errorBackoff=Math.min(this.errorBackoff*2,96e4),r}else{this.errorBackoff=3e4;const i=((t=this.user.stsTokenManager.expirationTime)!==null&&t!==void 0?t:0)-Date.now()-3e5;return Math.max(0,i)}}schedule(e=!1){if(!this.isRunning)return;const t=this.getInterval(e);this.timerId=setTimeout(async()=>{await this.iteration()},t)}async iteration(){try{await this.user.getIdToken(!0)}catch(e){(e==null?void 0:e.code)==="auth/network-request-failed"&&this.schedule(!0);return}this.schedule()}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class nn{constructor(e,t){this.createdAt=e,this.lastLoginAt=t,this._initializeTime()}_initializeTime(){this.lastSignInTime=Ve(this.lastLoginAt),this.creationTime=Ve(this.createdAt)}_copy(e){this.createdAt=e.createdAt,this.lastLoginAt=e.lastLoginAt,this._initializeTime()}toJSON(){return{createdAt:this.createdAt,lastLoginAt:this.lastLoginAt}}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function pt(n){var e;const t=n.auth,r=await n.getIdToken(),i=await tn(n,dr(t,{idToken:r}));_(i==null?void 0:i.users.length,t,"internal-error");const s=i.users[0];n._notifyReloadListener(s);const a=!((e=s.providerUserInfo)===null||e===void 0)&&e.length?pr(s.providerUserInfo):[],c=Ro(n.providerData,a),u=n.isAnonymous,o=!(n.email&&s.passwordHash)&&!(c!=null&&c.length),l=u?o:!1,d={uid:s.localId,displayName:s.displayName||null,photoURL:s.photoUrl||null,email:s.email||null,emailVerified:s.emailVerified||!1,phoneNumber:s.phoneNumber||null,tenantId:s.tenantId||null,providerData:c,metadata:new nn(s.createdAt,s.lastLoginAt),isAnonymous:l};Object.assign(n,d)}async function Oo(n){const e=ie(n);await pt(e),await e.auth._persistUserIfCurrent(e),e.auth._notifyListenersIfCurrent(e)}function Ro(n,e){return[...n.filter(r=>!e.some(i=>i.providerId===r.providerId)),...e]}function pr(n){return n.map(e=>{var{providerId:t}=e,r=Qt(e,["providerId"]);return{providerId:t,uid:r.rawId||"",displayName:r.displayName||null,email:r.email||null,phoneNumber:r.phoneNumber||null,photoURL:r.photoUrl||null}})}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function No(n,e){const t=await cr(n,{},async()=>{const r=Ft({grant_type:"refresh_token",refresh_token:e}).slice(1),{tokenApiHost:i,apiKey:s}=n.config,a=ur(n,i,"/v1/token",`key=${s}`),c=await n._getAdditionalHeaders();return c["Content-Type"]="application/x-www-form-urlencoded",ar.fetch()(a,{method:"POST",headers:c,body:r})});return{accessToken:t.access_token,expiresIn:t.expires_in,refreshToken:t.refresh_token}}async function Do(n,e){return Ie(n,"POST","/v2/accounts:revokeToken",ue(n,e))}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Se{constructor(){this.refreshToken=null,this.accessToken=null,this.expirationTime=null}get isExpired(){return!this.expirationTime||Date.now()>this.expirationTime-3e4}updateFromServerResponse(e){_(e.idToken,"internal-error"),_(typeof e.idToken<"u","internal-error"),_(typeof e.refreshToken<"u","internal-error");const t="expiresIn"in e&&typeof e.expiresIn<"u"?Number(e.expiresIn):fr(e.idToken);this.updateTokensAndExpiration(e.idToken,e.refreshToken,t)}updateFromIdToken(e){_(e.length!==0,"internal-error");const t=fr(e);this.updateTokensAndExpiration(e,null,t)}async getToken(e,t=!1){return!t&&this.accessToken&&!this.isExpired?this.accessToken:(_(this.refreshToken,e,"user-token-expired"),this.refreshToken?(await this.refresh(e,this.refreshToken),this.accessToken):null)}clearRefreshToken(){this.refreshToken=null}async refresh(e,t){const{accessToken:r,refreshToken:i,expiresIn:s}=await No(e,t);this.updateTokensAndExpiration(r,i,Number(s))}updateTokensAndExpiration(e,t,r){this.refreshToken=t||null,this.accessToken=e||null,this.expirationTime=Date.now()+r*1e3}static fromJSON(e,t){const{refreshToken:r,accessToken:i,expirationTime:s}=t,a=new Se;return r&&(_(typeof r=="string","internal-error",{appName:e}),a.refreshToken=r),i&&(_(typeof i=="string","internal-error",{appName:e}),a.accessToken=i),s&&(_(typeof s=="number","internal-error",{appName:e}),a.expirationTime=s),a}toJSON(){return{refreshToken:this.refreshToken,accessToken:this.accessToken,expirationTime:this.expirationTime}}_assign(e){this.accessToken=e.accessToken,this.refreshToken=e.refreshToken,this.expirationTime=e.expirationTime}_clone(){return Object.assign(new Se,this.toJSON())}_performRefresh(){return Z("not implemented")}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function le(n,e){_(typeof n=="string"||typeof n>"u","internal-error",{appName:e})}class ee{constructor(e){var{uid:t,auth:r,stsTokenManager:i}=e,s=Qt(e,["uid","auth","stsTokenManager"]);this.providerId="firebase",this.proactiveRefresh=new xo(this),this.reloadUserInfo=null,this.reloadListener=null,this.uid=t,this.auth=r,this.stsTokenManager=i,this.accessToken=i.accessToken,this.displayName=s.displayName||null,this.email=s.email||null,this.emailVerified=s.emailVerified||!1,this.phoneNumber=s.phoneNumber||null,this.photoURL=s.photoURL||null,this.isAnonymous=s.isAnonymous||!1,this.tenantId=s.tenantId||null,this.providerData=s.providerData?[...s.providerData]:[],this.metadata=new nn(s.createdAt||void 0,s.lastLoginAt||void 0)}async getIdToken(e){const t=await tn(this,this.stsTokenManager.getToken(this.auth,e));return _(t,this.auth,"internal-error"),this.accessToken!==t&&(this.accessToken=t,await this.auth._persistUserIfCurrent(this),this.auth._notifyListenersIfCurrent(this)),t}getIdTokenResult(e){return ko(this,e)}reload(){return Oo(this)}_assign(e){this!==e&&(_(this.uid===e.uid,this.auth,"internal-error"),this.displayName=e.displayName,this.photoURL=e.photoURL,this.email=e.email,this.emailVerified=e.emailVerified,this.phoneNumber=e.phoneNumber,this.isAnonymous=e.isAnonymous,this.tenantId=e.tenantId,this.providerData=e.providerData.map(t=>Object.assign({},t)),this.metadata._copy(e.metadata),this.stsTokenManager._assign(e.stsTokenManager))}_clone(e){const t=new ee(Object.assign(Object.assign({},this),{auth:e,stsTokenManager:this.stsTokenManager._clone()}));return t.metadata._copy(this.metadata),t}_onReload(e){_(!this.reloadListener,this.auth,"internal-error"),this.reloadListener=e,this.reloadUserInfo&&(this._notifyReloadListener(this.reloadUserInfo),this.reloadUserInfo=null)}_notifyReloadListener(e){this.reloadListener?this.reloadListener(e):this.reloadUserInfo=e}_startProactiveRefresh(){this.proactiveRefresh._start()}_stopProactiveRefresh(){this.proactiveRefresh._stop()}async _updateTokensIfNecessary(e,t=!1){let r=!1;e.idToken&&e.idToken!==this.stsTokenManager.accessToken&&(this.stsTokenManager.updateFromServerResponse(e),r=!0),t&&await pt(this),await this.auth._persistUserIfCurrent(this),r&&this.auth._notifyListenersIfCurrent(this)}async delete(){if(oe(this.auth.app))return Promise.reject(Ae(this.auth));const e=await this.getIdToken();return await tn(this,So(this.auth,{idToken:e})),this.stsTokenManager.clearRefreshToken(),this.auth.signOut()}toJSON(){return Object.assign(Object.assign({uid:this.uid,email:this.email||void 0,emailVerified:this.emailVerified,displayName:this.displayName||void 0,isAnonymous:this.isAnonymous,photoURL:this.photoURL||void 0,phoneNumber:this.phoneNumber||void 0,tenantId:this.tenantId||void 0,providerData:this.providerData.map(e=>Object.assign({},e)),stsTokenManager:this.stsTokenManager.toJSON(),_redirectEventId:this._redirectEventId},this.metadata.toJSON()),{apiKey:this.auth.config.apiKey,appName:this.auth.name})}get refreshToken(){return this.stsTokenManager.refreshToken||""}static _fromJSON(e,t){var r,i,s,a,c,u,o,l;const d=(r=t.displayName)!==null&&r!==void 0?r:void 0,p=(i=t.email)!==null&&i!==void 0?i:void 0,g=(s=t.phoneNumber)!==null&&s!==void 0?s:void 0,m=(a=t.photoURL)!==null&&a!==void 0?a:void 0,E=(c=t.tenantId)!==null&&c!==void 0?c:void 0,R=(u=t._redirectEventId)!==null&&u!==void 0?u:void 0,x=(o=t.createdAt)!==null&&o!==void 0?o:void 0,C=(l=t.lastLoginAt)!==null&&l!==void 0?l:void 0,{uid:O,emailVerified:b,isAnonymous:N,providerData:f,stsTokenManager:h}=t;_(O&&h,e,"internal-error");const v=Se.fromJSON(this.name,h);_(typeof O=="string",e,"internal-error"),le(d,e.name),le(p,e.name),_(typeof b=="boolean",e,"internal-error"),_(typeof N=="boolean",e,"internal-error"),le(g,e.name),le(m,e.name),le(E,e.name),le(R,e.name),le(x,e.name),le(C,e.name);const A=new ee({uid:O,auth:e,email:p,emailVerified:b,displayName:d,isAnonymous:N,photoURL:m,phoneNumber:g,tenantId:E,stsTokenManager:v,createdAt:x,lastLoginAt:C});return f&&Array.isArray(f)&&(A.providerData=f.map(D=>Object.assign({},D))),R&&(A._redirectEventId=R),A}static async _fromIdTokenResponse(e,t,r=!1){const i=new Se;i.updateFromServerResponse(t);const s=new ee({uid:t.localId,auth:e,stsTokenManager:i,isAnonymous:r});return await pt(s),s}static async _fromGetAccountInfoResponse(e,t,r){const i=t.users[0];_(i.localId!==void 0,"internal-error");const s=i.providerUserInfo!==void 0?pr(i.providerUserInfo):[],a=!(i.email&&i.passwordHash)&&!(s!=null&&s.length),c=new Se;c.updateFromIdToken(r);const u=new ee({uid:i.localId,auth:e,stsTokenManager:c,isAnonymous:a}),o={uid:i.localId,displayName:i.displayName||null,photoURL:i.photoUrl||null,email:i.email||null,emailVerified:i.emailVerified||!1,phoneNumber:i.phoneNumber||null,tenantId:i.tenantId||null,providerData:s,metadata:new nn(i.createdAt,i.lastLoginAt),isAnonymous:!(i.email&&i.passwordHash)&&!(s!=null&&s.length)};return Object.assign(u,o),u}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const gr=new Map;function Te(n){ht(n instanceof Function,"Expected a class definition");let e=gr.get(n);return e?(ht(e instanceof n,"Instance stored in cache mismatched with class"),e):(e=new n,gr.set(n,e),e)}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class mr{constructor(){this.type="NONE",this.storage={}}async _isAvailable(){return!0}async _set(e,t){this.storage[e]=t}async _get(e){const t=this.storage[e];return t===void 0?null:t}async _remove(e){delete this.storage[e]}_addListener(e,t){}_removeListener(e,t){}}mr.type="NONE";const vr=mr;/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function rn(n,e,t){return`firebase:${n}:${e}:${t}`}class ke{constructor(e,t,r){this.persistence=e,this.auth=t,this.userKey=r;const{config:i,name:s}=this.auth;this.fullUserKey=rn(this.userKey,i.apiKey,s),this.fullPersistenceKey=rn("persistence",i.apiKey,s),this.boundEventHandler=t._onStorageEvent.bind(t),this.persistence._addListener(this.fullUserKey,this.boundEventHandler)}setCurrentUser(e){return this.persistence._set(this.fullUserKey,e.toJSON())}async getCurrentUser(){const e=await this.persistence._get(this.fullUserKey);return e?ee._fromJSON(this.auth,e):null}removeCurrentUser(){return this.persistence._remove(this.fullUserKey)}savePersistenceForRedirect(){return this.persistence._set(this.fullPersistenceKey,this.persistence.type)}async setPersistence(e){if(this.persistence===e)return;const t=await this.getCurrentUser();if(await this.removeCurrentUser(),this.persistence=e,t)return this.setCurrentUser(t)}delete(){this.persistence._removeListener(this.fullUserKey,this.boundEventHandler)}static async create(e,t,r="authUser"){if(!t.length)return new ke(Te(vr),e,r);const i=(await Promise.all(t.map(async o=>{if(await o._isAvailable())return o}))).filter(o=>o);let s=i[0]||Te(vr);const a=rn(r,e.config.apiKey,e.name);let c=null;for(const o of t)try{const l=await o._get(a);if(l){const d=ee._fromJSON(e,l);o!==s&&(c=d),s=o;break}}catch{}const u=i.filter(o=>o._shouldAllowMigration);return!s._shouldAllowMigration||!u.length?new ke(s,e,r):(s=u[0],c&&await s._set(a,c.toJSON()),await Promise.all(t.map(async o=>{if(o!==s)try{await o._remove(a)}catch{}})),new ke(s,e,r))}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function yr(n){const e=n.toLowerCase();if(e.includes("opera/")||e.includes("opr/")||e.includes("opios/"))return"Opera";if(Uo(e))return"IEMobile";if(e.includes("msie")||e.includes("trident/"))return"IE";if(e.includes("edge/"))return"Edge";if(Po(e))return"Firefox";if(e.includes("silk/"))return"Silk";if($o(e))return"Blackberry";if(Bo(e))return"Webos";if(Mo(e))return"Safari";if((e.includes("chrome/")||Lo(e))&&!e.includes("edge/"))return"Chrome";if(Fo(e))return"Android";{const t=/([a-zA-Z\d\.]+)\/[a-zA-Z\d\.]*$/,r=n.match(t);if((r==null?void 0:r.length)===2)return r[1]}return"Other"}function Po(n=G()){return/firefox\//i.test(n)}function Mo(n=G()){const e=n.toLowerCase();return e.includes("safari/")&&!e.includes("chrome/")&&!e.includes("crios/")&&!e.includes("android")}function Lo(n=G()){return/crios\//i.test(n)}function Uo(n=G()){return/iemobile/i.test(n)}function Fo(n=G()){return/android/i.test(n)}function $o(n=G()){return/blackberry/i.test(n)}function Bo(n=G()){return/webos/i.test(n)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function _r(n,e=[]){let t;switch(n){case"Browser":t=yr(G());break;case"Worker":t=`${yr(G())}-${n}`;break;default:t=n}const r=e.length?e.join(","):"FirebaseCore-web";return`${t}/JsCore/${Jt}/${r}`}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Vo{constructor(e){this.auth=e,this.queue=[]}pushCallback(e,t){const r=s=>new Promise((a,c)=>{try{const u=e(s);a(u)}catch(u){c(u)}});r.onAbort=t,this.queue.push(r);const i=this.queue.length-1;return()=>{this.queue[i]=()=>Promise.resolve()}}async runMiddleware(e){if(this.auth.currentUser===e)return;const t=[];try{for(const r of this.queue)await r(e),r.onAbort&&t.push(r.onAbort)}catch(r){t.reverse();for(const i of t)try{i()}catch{}throw this.auth._errorFactory.create("login-blocked",{originalMessage:r==null?void 0:r.message})}}}/**
 * @license
 * Copyright 2023 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function jo(n,e={}){return Ie(n,"GET","/v2/passwordPolicy",ue(n,e))}/**
 * @license
 * Copyright 2023 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Ho=6;class qo{constructor(e){var t,r,i,s;const a=e.customStrengthOptions;this.customStrengthOptions={},this.customStrengthOptions.minPasswordLength=(t=a.minPasswordLength)!==null&&t!==void 0?t:Ho,a.maxPasswordLength&&(this.customStrengthOptions.maxPasswordLength=a.maxPasswordLength),a.containsLowercaseCharacter!==void 0&&(this.customStrengthOptions.containsLowercaseLetter=a.containsLowercaseCharacter),a.containsUppercaseCharacter!==void 0&&(this.customStrengthOptions.containsUppercaseLetter=a.containsUppercaseCharacter),a.containsNumericCharacter!==void 0&&(this.customStrengthOptions.containsNumericCharacter=a.containsNumericCharacter),a.containsNonAlphanumericCharacter!==void 0&&(this.customStrengthOptions.containsNonAlphanumericCharacter=a.containsNonAlphanumericCharacter),this.enforcementState=e.enforcementState,this.enforcementState==="ENFORCEMENT_STATE_UNSPECIFIED"&&(this.enforcementState="OFF"),this.allowedNonAlphanumericCharacters=(i=(r=e.allowedNonAlphanumericCharacters)===null||r===void 0?void 0:r.join(""))!==null&&i!==void 0?i:"",this.forceUpgradeOnSignin=(s=e.forceUpgradeOnSignin)!==null&&s!==void 0?s:!1,this.schemaVersion=e.schemaVersion}validatePassword(e){var t,r,i,s,a,c;const u={isValid:!0,passwordPolicy:this};return this.validatePasswordLengthOptions(e,u),this.validatePasswordCharacterOptions(e,u),u.isValid&&(u.isValid=(t=u.meetsMinPasswordLength)!==null&&t!==void 0?t:!0),u.isValid&&(u.isValid=(r=u.meetsMaxPasswordLength)!==null&&r!==void 0?r:!0),u.isValid&&(u.isValid=(i=u.containsLowercaseLetter)!==null&&i!==void 0?i:!0),u.isValid&&(u.isValid=(s=u.containsUppercaseLetter)!==null&&s!==void 0?s:!0),u.isValid&&(u.isValid=(a=u.containsNumericCharacter)!==null&&a!==void 0?a:!0),u.isValid&&(u.isValid=(c=u.containsNonAlphanumericCharacter)!==null&&c!==void 0?c:!0),u}validatePasswordLengthOptions(e,t){const r=this.customStrengthOptions.minPasswordLength,i=this.customStrengthOptions.maxPasswordLength;r&&(t.meetsMinPasswordLength=e.length>=r),i&&(t.meetsMaxPasswordLength=e.length<=i)}validatePasswordCharacterOptions(e,t){this.updatePasswordCharacterOptionsStatuses(t,!1,!1,!1,!1);let r;for(let i=0;i<e.length;i++)r=e.charAt(i),this.updatePasswordCharacterOptionsStatuses(t,r>="a"&&r<="z",r>="A"&&r<="Z",r>="0"&&r<="9",this.allowedNonAlphanumericCharacters.includes(r))}updatePasswordCharacterOptionsStatuses(e,t,r,i,s){this.customStrengthOptions.containsLowercaseLetter&&(e.containsLowercaseLetter||(e.containsLowercaseLetter=t)),this.customStrengthOptions.containsUppercaseLetter&&(e.containsUppercaseLetter||(e.containsUppercaseLetter=r)),this.customStrengthOptions.containsNumericCharacter&&(e.containsNumericCharacter||(e.containsNumericCharacter=i)),this.customStrengthOptions.containsNonAlphanumericCharacter&&(e.containsNonAlphanumericCharacter||(e.containsNonAlphanumericCharacter=s))}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Wo{constructor(e,t,r,i){this.app=e,this.heartbeatServiceProvider=t,this.appCheckServiceProvider=r,this.config=i,this.currentUser=null,this.emulatorConfig=null,this.operations=Promise.resolve(),this.authStateSubscription=new br(this),this.idTokenSubscription=new br(this),this.beforeStateQueue=new Vo(this),this.redirectUser=null,this.isProactiveRefreshEnabled=!1,this.EXPECTED_PASSWORD_POLICY_SCHEMA_VERSION=1,this._canInitEmulator=!0,this._isInitialized=!1,this._deleted=!1,this._initializationPromise=null,this._popupRedirectResolver=null,this._errorFactory=rr,this._agentRecaptchaConfig=null,this._tenantRecaptchaConfigs={},this._projectPasswordPolicy=null,this._tenantPasswordPolicies={},this.lastNotifiedUid=void 0,this.languageCode=null,this.tenantId=null,this.settings={appVerificationDisabledForTesting:!1},this.frameworks=[],this.name=e.name,this.clientVersion=i.sdkClientVersion}_initializeWithPersistence(e,t){return t&&(this._popupRedirectResolver=Te(t)),this._initializationPromise=this.queue(async()=>{var r,i;if(!this._deleted&&(this.persistenceManager=await ke.create(this,e),!this._deleted)){if(!((r=this._popupRedirectResolver)===null||r===void 0)&&r._shouldInitProactively)try{await this._popupRedirectResolver._initialize(this)}catch{}await this.initializeCurrentUser(t),this.lastNotifiedUid=((i=this.currentUser)===null||i===void 0?void 0:i.uid)||null,!this._deleted&&(this._isInitialized=!0)}}),this._initializationPromise}async _onStorageEvent(){if(this._deleted)return;const e=await this.assertedPersistence.getCurrentUser();if(!(!this.currentUser&&!e)){if(this.currentUser&&e&&this.currentUser.uid===e.uid){this._currentUser._assign(e),await this.currentUser.getIdToken();return}await this._updateCurrentUser(e,!0)}}async initializeCurrentUserFromIdToken(e){try{const t=await dr(this,{idToken:e}),r=await ee._fromGetAccountInfoResponse(this,t,e);await this.directlySetCurrentUser(r)}catch(t){console.warn("FirebaseServerApp could not login user with provided authIdToken: ",t),await this.directlySetCurrentUser(null)}}async initializeCurrentUser(e){var t;if(oe(this.app)){const a=this.app.settings.authIdToken;return a?new Promise(c=>{setTimeout(()=>this.initializeCurrentUserFromIdToken(a).then(c,c))}):this.directlySetCurrentUser(null)}const r=await this.assertedPersistence.getCurrentUser();let i=r,s=!1;if(e&&this.config.authDomain){await this.getOrInitRedirectPersistenceManager();const a=(t=this.redirectUser)===null||t===void 0?void 0:t._redirectEventId,c=i==null?void 0:i._redirectEventId,u=await this.tryRedirectSignIn(e);(!a||a===c)&&(u!=null&&u.user)&&(i=u.user,s=!0)}if(!i)return this.directlySetCurrentUser(null);if(!i._redirectEventId){if(s)try{await this.beforeStateQueue.runMiddleware(i)}catch(a){i=r,this._popupRedirectResolver._overrideRedirectResult(this,()=>Promise.reject(a))}return i?this.reloadAndSetCurrentUserOrClear(i):this.directlySetCurrentUser(null)}return _(this._popupRedirectResolver,this,"argument-error"),await this.getOrInitRedirectPersistenceManager(),this.redirectUser&&this.redirectUser._redirectEventId===i._redirectEventId?this.directlySetCurrentUser(i):this.reloadAndSetCurrentUserOrClear(i)}async tryRedirectSignIn(e){let t=null;try{t=await this._popupRedirectResolver._completeRedirectFn(this,e,!0)}catch{await this._setRedirectUser(null)}return t}async reloadAndSetCurrentUserOrClear(e){try{await pt(e)}catch(t){if((t==null?void 0:t.code)!=="auth/network-request-failed")return this.directlySetCurrentUser(null)}return this.directlySetCurrentUser(e)}useDeviceLanguage(){this.languageCode=vo()}async _delete(){this._deleted=!0}async updateCurrentUser(e){if(oe(this.app))return Promise.reject(Ae(this));const t=e?ie(e):null;return t&&_(t.auth.config.apiKey===this.config.apiKey,this,"invalid-user-token"),this._updateCurrentUser(t&&t._clone(this))}async _updateCurrentUser(e,t=!1){if(!this._deleted)return e&&_(this.tenantId===e.tenantId,this,"tenant-id-mismatch"),t||await this.beforeStateQueue.runMiddleware(e),this.queue(async()=>{await this.directlySetCurrentUser(e),this.notifyAuthListeners()})}async signOut(){return oe(this.app)?Promise.reject(Ae(this)):(await this.beforeStateQueue.runMiddleware(null),(this.redirectPersistenceManager||this._popupRedirectResolver)&&await this._setRedirectUser(null),this._updateCurrentUser(null,!0))}setPersistence(e){return oe(this.app)?Promise.reject(Ae(this)):this.queue(async()=>{await this.assertedPersistence.setPersistence(Te(e))})}_getRecaptchaConfig(){return this.tenantId==null?this._agentRecaptchaConfig:this._tenantRecaptchaConfigs[this.tenantId]}async validatePassword(e){this._getPasswordPolicyInternal()||await this._updatePasswordPolicy();const t=this._getPasswordPolicyInternal();return t.schemaVersion!==this.EXPECTED_PASSWORD_POLICY_SCHEMA_VERSION?Promise.reject(this._errorFactory.create("unsupported-password-policy-schema-version",{})):t.validatePassword(e)}_getPasswordPolicyInternal(){return this.tenantId===null?this._projectPasswordPolicy:this._tenantPasswordPolicies[this.tenantId]}async _updatePasswordPolicy(){const e=await jo(this),t=new qo(e);this.tenantId===null?this._projectPasswordPolicy=t:this._tenantPasswordPolicies[this.tenantId]=t}_getPersistence(){return this.assertedPersistence.persistence.type}_updateErrorMap(e){this._errorFactory=new Le("auth","Firebase",e())}onAuthStateChanged(e,t,r){return this.registerStateListener(this.authStateSubscription,e,t,r)}beforeAuthStateChanged(e,t){return this.beforeStateQueue.pushCallback(e,t)}onIdTokenChanged(e,t,r){return this.registerStateListener(this.idTokenSubscription,e,t,r)}authStateReady(){return new Promise((e,t)=>{if(this.currentUser)e();else{const r=this.onAuthStateChanged(()=>{r(),e()},t)}})}async revokeAccessToken(e){if(this.currentUser){const t=await this.currentUser.getIdToken(),r={providerId:"apple.com",tokenType:"ACCESS_TOKEN",token:e,idToken:t};this.tenantId!=null&&(r.tenantId=this.tenantId),await Do(this,r)}}toJSON(){var e;return{apiKey:this.config.apiKey,authDomain:this.config.authDomain,appName:this.name,currentUser:(e=this._currentUser)===null||e===void 0?void 0:e.toJSON()}}async _setRedirectUser(e,t){const r=await this.getOrInitRedirectPersistenceManager(t);return e===null?r.removeCurrentUser():r.setCurrentUser(e)}async getOrInitRedirectPersistenceManager(e){if(!this.redirectPersistenceManager){const t=e&&Te(e)||this._popupRedirectResolver;_(t,this,"argument-error"),this.redirectPersistenceManager=await ke.create(this,[Te(t._redirectPersistence)],"redirectUser"),this.redirectUser=await this.redirectPersistenceManager.getCurrentUser()}return this.redirectPersistenceManager}async _redirectUserForId(e){var t,r;return this._isInitialized&&await this.queue(async()=>{}),((t=this._currentUser)===null||t===void 0?void 0:t._redirectEventId)===e?this._currentUser:((r=this.redirectUser)===null||r===void 0?void 0:r._redirectEventId)===e?this.redirectUser:null}async _persistUserIfCurrent(e){if(e===this.currentUser)return this.queue(async()=>this.directlySetCurrentUser(e))}_notifyListenersIfCurrent(e){e===this.currentUser&&this.notifyAuthListeners()}_key(){return`${this.config.authDomain}:${this.config.apiKey}:${this.name}`}_startProactiveRefresh(){this.isProactiveRefreshEnabled=!0,this.currentUser&&this._currentUser._startProactiveRefresh()}_stopProactiveRefresh(){this.isProactiveRefreshEnabled=!1,this.currentUser&&this._currentUser._stopProactiveRefresh()}get _currentUser(){return this.currentUser}notifyAuthListeners(){var e,t;if(!this._isInitialized)return;this.idTokenSubscription.next(this.currentUser);const r=(t=(e=this.currentUser)===null||e===void 0?void 0:e.uid)!==null&&t!==void 0?t:null;this.lastNotifiedUid!==r&&(this.lastNotifiedUid=r,this.authStateSubscription.next(this.currentUser))}registerStateListener(e,t,r,i){if(this._deleted)return()=>{};const s=typeof t=="function"?t:t.next.bind(t);let a=!1;const c=this._isInitialized?Promise.resolve():this._initializationPromise;if(_(c,this,"internal-error"),c.then(()=>{a||s(this.currentUser)}),typeof t=="function"){const u=e.addObserver(t,r,i);return()=>{a=!0,u()}}else{const u=e.addObserver(t);return()=>{a=!0,u()}}}async directlySetCurrentUser(e){this.currentUser&&this.currentUser!==e&&this._currentUser._stopProactiveRefresh(),e&&this.isProactiveRefreshEnabled&&e._startProactiveRefresh(),this.currentUser=e,e?await this.assertedPersistence.setCurrentUser(e):await this.assertedPersistence.removeCurrentUser()}queue(e){return this.operations=this.operations.then(e,e),this.operations}get assertedPersistence(){return _(this.persistenceManager,this,"internal-error"),this.persistenceManager}_logFramework(e){!e||this.frameworks.includes(e)||(this.frameworks.push(e),this.frameworks.sort(),this.clientVersion=_r(this.config.clientPlatform,this._getFrameworks()))}_getFrameworks(){return this.frameworks}async _getAdditionalHeaders(){var e;const t={"X-Client-Version":this.clientVersion};this.app.options.appId&&(t["X-Firebase-gmpid"]=this.app.options.appId);const r=await((e=this.heartbeatServiceProvider.getImmediate({optional:!0}))===null||e===void 0?void 0:e.getHeartbeatsHeader());r&&(t["X-Firebase-Client"]=r);const i=await this._getAppCheckToken();return i&&(t["X-Firebase-AppCheck"]=i),t}async _getAppCheckToken(){var e;const t=await((e=this.appCheckServiceProvider.getImmediate({optional:!0}))===null||e===void 0?void 0:e.getToken());return t!=null&&t.error&&po(`Error while retrieving App Check token: ${t.error}`),t==null?void 0:t.token}}function Ce(n){return ie(n)}class br{constructor(e){this.auth=e,this.observer=null,this.addObserver=Yi(t=>this.observer=t)}get next(){return _(this.observer,this.auth,"internal-error"),this.observer.next.bind(this.observer)}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */let wr={async loadJS(){throw new Error("Unable to load external scripts")},recaptchaV2Script:"",recaptchaEnterpriseScript:"",gapiScript:""};function zo(n){return wr.loadJS(n)}function Go(){return wr.recaptchaEnterpriseScript}const Ko="recaptcha-enterprise",Yo="NO_RECAPTCHA";class Jo{constructor(e){this.type=Ko,this.auth=Ce(e)}async verify(e="verify",t=!1){async function r(s){if(!t){if(s.tenantId==null&&s._agentRecaptchaConfig!=null)return s._agentRecaptchaConfig.siteKey;if(s.tenantId!=null&&s._tenantRecaptchaConfigs[s.tenantId]!==void 0)return s._tenantRecaptchaConfigs[s.tenantId].siteKey}return new Promise(async(a,c)=>{Eo(s,{clientType:"CLIENT_TYPE_WEB",version:"RECAPTCHA_ENTERPRISE"}).then(u=>{if(u.recaptchaKey===void 0)c(new Error("recaptcha Enterprise site key undefined"));else{const o=new To(u);return s.tenantId==null?s._agentRecaptchaConfig=o:s._tenantRecaptchaConfigs[s.tenantId]=o,a(o.siteKey)}}).catch(u=>{c(u)})})}function i(s,a,c){const u=window.grecaptcha;lr(u)?u.enterprise.ready(()=>{u.enterprise.execute(s,{action:e}).then(o=>{a(o)}).catch(()=>{a(Yo)})}):c(Error("No reCAPTCHA enterprise script loaded."))}return new Promise((s,a)=>{r(this.auth).then(c=>{if(!t&&lr(window.grecaptcha))i(c,s,a);else{if(typeof window>"u"){a(new Error("RecaptchaVerifier is only supported in browser"));return}let u=Go();u.length!==0&&(u+=c),zo(u).then(()=>{i(c,s,a)}).catch(o=>{a(o)})}}).catch(c=>{a(c)})})}}async function Ar(n,e,t,r=!1){const i=new Jo(n);let s;try{s=await i.verify(t)}catch{s=await i.verify(t,!0)}const a=Object.assign({},e);return r?Object.assign(a,{captchaResp:s}):Object.assign(a,{captchaResponse:s}),Object.assign(a,{clientType:"CLIENT_TYPE_WEB"}),Object.assign(a,{recaptchaVersion:"RECAPTCHA_ENTERPRISE"}),a}async function Ir(n,e,t,r){var i;if(!((i=n._getRecaptchaConfig())===null||i===void 0)&&i.isProviderEnabled("EMAIL_PASSWORD_PROVIDER")){const s=await Ar(n,e,t,t==="getOobCode");return r(n,s)}else return r(n,e).catch(async s=>{if(s.code==="auth/missing-recaptcha-token"){console.log(`${t} is protected by reCAPTCHA Enterprise for this project. Automatically triggering the reCAPTCHA flow and restarting the flow.`);const a=await Ar(n,e,t,t==="getOobCode");return r(n,a)}else return Promise.reject(s)})}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Xo(n,e){const t=Yt(n,"auth");if(t.isInitialized()){const i=t.getImmediate(),s=t.getOptions();if(at(s,e??{}))return i;we(i,"already-initialized")}return t.initialize({options:e})}function Qo(n,e){const t=(e==null?void 0:e.persistence)||[],r=(Array.isArray(t)?t:[t]).map(Te);e!=null&&e.errorMap&&n._updateErrorMap(e.errorMap),n._initializeWithPersistence(r,e==null?void 0:e.popupRedirectResolver)}function Zo(n,e,t){const r=Ce(n);_(r._canInitEmulator,r,"emulator-config-failed"),_(/^https?:\/\//.test(e),r,"invalid-emulator-scheme");const i=!1,s=Tr(e),{host:a,port:c}=ea(e),u=c===null?"":`:${c}`;r.config.emulator={url:`${s}//${a}${u}/`},r.settings.appVerificationDisabledForTesting=!0,r.emulatorConfig=Object.freeze({host:a,port:c,protocol:s.replace(":",""),options:Object.freeze({disableWarnings:i})}),ta()}function Tr(n){const e=n.indexOf(":");return e<0?"":n.substr(0,e+1)}function ea(n){const e=Tr(n),t=/(\/\/)?([^?#/]+)/.exec(n.substr(e.length));if(!t)return{host:"",port:null};const r=t[2].split("@").pop()||"",i=/^(\[[^\]]+\])(:|$)/.exec(r);if(i){const s=i[1];return{host:s,port:Er(r.substr(s.length+1))}}else{const[s,a]=r.split(":");return{host:s,port:Er(a)}}}function Er(n){if(!n)return null;const e=Number(n);return isNaN(e)?null:e}function ta(){function n(){const e=document.createElement("p"),t=e.style;e.innerText="Running in emulator mode. Do not use with production credentials.",t.position="fixed",t.width="100%",t.backgroundColor="#ffffff",t.border=".1em solid #000000",t.color="#b50000",t.bottom="0px",t.left="0px",t.margin="0px",t.zIndex="10000",t.textAlign="center",e.classList.add("firebase-emulator-warning"),document.body.appendChild(e)}typeof console<"u"&&typeof console.info=="function"&&console.info("WARNING: You are using the Auth Emulator, which is intended for local testing only.  Do not use with production credentials."),typeof window<"u"&&typeof document<"u"&&(document.readyState==="loading"?window.addEventListener("DOMContentLoaded",n):n())}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Sr{constructor(e,t){this.providerId=e,this.signInMethod=t}toJSON(){return Z("not implemented")}_getIdTokenResponse(e){return Z("not implemented")}_linkToIdToken(e,t){return Z("not implemented")}_getReauthenticationResolver(e){return Z("not implemented")}}async function na(n,e){return Ie(n,"POST","/v1/accounts:signUp",e)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function ra(n,e){return Be(n,"POST","/v1/accounts:signInWithPassword",ue(n,e))}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function ia(n,e){return Be(n,"POST","/v1/accounts:signInWithEmailLink",ue(n,e))}async function sa(n,e){return Be(n,"POST","/v1/accounts:signInWithEmailLink",ue(n,e))}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class je extends Sr{constructor(e,t,r,i=null){super("password",r),this._email=e,this._password=t,this._tenantId=i}static _fromEmailAndPassword(e,t){return new je(e,t,"password")}static _fromEmailAndCode(e,t,r=null){return new je(e,t,"emailLink",r)}toJSON(){return{email:this._email,password:this._password,signInMethod:this.signInMethod,tenantId:this._tenantId}}static fromJSON(e){const t=typeof e=="string"?JSON.parse(e):e;if(t!=null&&t.email&&(t!=null&&t.password)){if(t.signInMethod==="password")return this._fromEmailAndPassword(t.email,t.password);if(t.signInMethod==="emailLink")return this._fromEmailAndCode(t.email,t.password,t.tenantId)}return null}async _getIdTokenResponse(e){switch(this.signInMethod){case"password":const t={returnSecureToken:!0,email:this._email,password:this._password,clientType:"CLIENT_TYPE_WEB"};return Ir(e,t,"signInWithPassword",ra);case"emailLink":return ia(e,{email:this._email,oobCode:this._password});default:we(e,"internal-error")}}async _linkToIdToken(e,t){switch(this.signInMethod){case"password":const r={idToken:t,returnSecureToken:!0,email:this._email,password:this._password,clientType:"CLIENT_TYPE_WEB"};return Ir(e,r,"signUpPassword",na);case"emailLink":return sa(e,{idToken:t,email:this._email,oobCode:this._password});default:we(e,"internal-error")}}_getReauthenticationResolver(e){return this._getIdTokenResponse(e)}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function sn(n,e){return Be(n,"POST","/v1/accounts:signInWithIdp",ue(n,e))}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const oa="http://localhost";class te extends Sr{constructor(){super(...arguments),this.pendingToken=null}static _fromParams(e){const t=new te(e.providerId,e.signInMethod);return e.idToken||e.accessToken?(e.idToken&&(t.idToken=e.idToken),e.accessToken&&(t.accessToken=e.accessToken),e.nonce&&!e.pendingToken&&(t.nonce=e.nonce),e.pendingToken&&(t.pendingToken=e.pendingToken)):e.oauthToken&&e.oauthTokenSecret?(t.accessToken=e.oauthToken,t.secret=e.oauthTokenSecret):we("argument-error"),t}toJSON(){return{idToken:this.idToken,accessToken:this.accessToken,secret:this.secret,nonce:this.nonce,pendingToken:this.pendingToken,providerId:this.providerId,signInMethod:this.signInMethod}}static fromJSON(e){const t=typeof e=="string"?JSON.parse(e):e,{providerId:r,signInMethod:i}=t,s=Qt(t,["providerId","signInMethod"]);if(!r||!i)return null;const a=new te(r,i);return a.idToken=s.idToken||void 0,a.accessToken=s.accessToken||void 0,a.secret=s.secret,a.nonce=s.nonce,a.pendingToken=s.pendingToken||null,a}_getIdTokenResponse(e){const t=this.buildRequest();return sn(e,t)}_linkToIdToken(e,t){const r=this.buildRequest();return r.idToken=t,sn(e,r)}_getReauthenticationResolver(e){const t=this.buildRequest();return t.autoCreate=!1,sn(e,t)}buildRequest(){const e={requestUri:oa,returnSecureToken:!0};if(this.pendingToken)e.pendingToken=this.pendingToken;else{const t={};this.idToken&&(t.id_token=this.idToken),this.accessToken&&(t.access_token=this.accessToken),this.secret&&(t.oauth_token_secret=this.secret),t.providerId=this.providerId,this.nonce&&!this.pendingToken&&(t.nonce=this.nonce),e.postBody=Ft(t)}return e}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function aa(n){switch(n){case"recoverEmail":return"RECOVER_EMAIL";case"resetPassword":return"PASSWORD_RESET";case"signIn":return"EMAIL_SIGNIN";case"verifyEmail":return"VERIFY_EMAIL";case"verifyAndChangeEmail":return"VERIFY_AND_CHANGE_EMAIL";case"revertSecondFactorAddition":return"REVERT_SECOND_FACTOR_ADDITION";default:return null}}function ca(n){const e=Ue(Fe(n)).link,t=e?Ue(Fe(e)).deep_link_id:null,r=Ue(Fe(n)).deep_link_id;return(r?Ue(Fe(r)).link:null)||r||t||e||n}class on{constructor(e){var t,r,i,s,a,c;const u=Ue(Fe(e)),o=(t=u.apiKey)!==null&&t!==void 0?t:null,l=(r=u.oobCode)!==null&&r!==void 0?r:null,d=aa((i=u.mode)!==null&&i!==void 0?i:null);_(o&&l&&d,"argument-error"),this.apiKey=o,this.operation=d,this.code=l,this.continueUrl=(s=u.continueUrl)!==null&&s!==void 0?s:null,this.languageCode=(a=u.languageCode)!==null&&a!==void 0?a:null,this.tenantId=(c=u.tenantId)!==null&&c!==void 0?c:null}static parseLink(e){const t=ca(e);try{return new on(t)}catch{return null}}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class xe{constructor(){this.providerId=xe.PROVIDER_ID}static credential(e,t){return je._fromEmailAndPassword(e,t)}static credentialWithLink(e,t){const r=on.parseLink(t);return _(r,"argument-error"),je._fromEmailAndCode(e,r.code,r.tenantId)}}xe.PROVIDER_ID="password",xe.EMAIL_PASSWORD_SIGN_IN_METHOD="password",xe.EMAIL_LINK_SIGN_IN_METHOD="emailLink";/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ua{constructor(e){this.providerId=e,this.defaultLanguageCode=null,this.customParameters={}}setDefaultLanguage(e){this.defaultLanguageCode=e}setCustomParameters(e){return this.customParameters=e,this}getCustomParameters(){return this.customParameters}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class He extends ua{constructor(){super(...arguments),this.scopes=[]}addScope(e){return this.scopes.includes(e)||this.scopes.push(e),this}getScopes(){return[...this.scopes]}}class qe extends He{static credentialFromJSON(e){const t=typeof e=="string"?JSON.parse(e):e;return _("providerId"in t&&"signInMethod"in t,"argument-error"),te._fromParams(t)}credential(e){return this._credential(Object.assign(Object.assign({},e),{nonce:e.rawNonce}))}_credential(e){return _(e.idToken||e.accessToken,"argument-error"),te._fromParams(Object.assign(Object.assign({},e),{providerId:this.providerId,signInMethod:this.providerId}))}static credentialFromResult(e){return qe.oauthCredentialFromTaggedObject(e)}static credentialFromError(e){return qe.oauthCredentialFromTaggedObject(e.customData||{})}static oauthCredentialFromTaggedObject({_tokenResponse:e}){if(!e)return null;const{oauthIdToken:t,oauthAccessToken:r,oauthTokenSecret:i,pendingToken:s,nonce:a,providerId:c}=e;if(!r&&!i&&!t&&!s||!c)return null;try{return new qe(c)._credential({idToken:t,accessToken:r,nonce:a,pendingToken:s})}catch{return null}}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class de extends He{constructor(){super("facebook.com")}static credential(e){return te._fromParams({providerId:de.PROVIDER_ID,signInMethod:de.FACEBOOK_SIGN_IN_METHOD,accessToken:e})}static credentialFromResult(e){return de.credentialFromTaggedObject(e)}static credentialFromError(e){return de.credentialFromTaggedObject(e.customData||{})}static credentialFromTaggedObject({_tokenResponse:e}){if(!e||!("oauthAccessToken"in e)||!e.oauthAccessToken)return null;try{return de.credential(e.oauthAccessToken)}catch{return null}}}de.FACEBOOK_SIGN_IN_METHOD="facebook.com",de.PROVIDER_ID="facebook.com";/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class he extends He{constructor(){super("google.com"),this.addScope("profile")}static credential(e,t){return te._fromParams({providerId:he.PROVIDER_ID,signInMethod:he.GOOGLE_SIGN_IN_METHOD,idToken:e,accessToken:t})}static credentialFromResult(e){return he.credentialFromTaggedObject(e)}static credentialFromError(e){return he.credentialFromTaggedObject(e.customData||{})}static credentialFromTaggedObject({_tokenResponse:e}){if(!e)return null;const{oauthIdToken:t,oauthAccessToken:r}=e;if(!t&&!r)return null;try{return he.credential(t,r)}catch{return null}}}he.GOOGLE_SIGN_IN_METHOD="google.com",he.PROVIDER_ID="google.com";/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class fe extends He{constructor(){super("github.com")}static credential(e){return te._fromParams({providerId:fe.PROVIDER_ID,signInMethod:fe.GITHUB_SIGN_IN_METHOD,accessToken:e})}static credentialFromResult(e){return fe.credentialFromTaggedObject(e)}static credentialFromError(e){return fe.credentialFromTaggedObject(e.customData||{})}static credentialFromTaggedObject({_tokenResponse:e}){if(!e||!("oauthAccessToken"in e)||!e.oauthAccessToken)return null;try{return fe.credential(e.oauthAccessToken)}catch{return null}}}fe.GITHUB_SIGN_IN_METHOD="github.com",fe.PROVIDER_ID="github.com";/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class pe extends He{constructor(){super("twitter.com")}static credential(e,t){return te._fromParams({providerId:pe.PROVIDER_ID,signInMethod:pe.TWITTER_SIGN_IN_METHOD,oauthToken:e,oauthTokenSecret:t})}static credentialFromResult(e){return pe.credentialFromTaggedObject(e)}static credentialFromError(e){return pe.credentialFromTaggedObject(e.customData||{})}static credentialFromTaggedObject({_tokenResponse:e}){if(!e)return null;const{oauthAccessToken:t,oauthTokenSecret:r}=e;if(!t||!r)return null;try{return pe.credential(t,r)}catch{return null}}}pe.TWITTER_SIGN_IN_METHOD="twitter.com",pe.PROVIDER_ID="twitter.com";/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class We{constructor(e){this.user=e.user,this.providerId=e.providerId,this._tokenResponse=e._tokenResponse,this.operationType=e.operationType}static async _fromIdTokenResponse(e,t,r,i=!1){const s=await ee._fromIdTokenResponse(e,r,i),a=kr(r);return new We({user:s,providerId:a,_tokenResponse:r,operationType:t})}static async _forOperation(e,t,r){await e._updateTokensIfNecessary(r,!0);const i=kr(r);return new We({user:e,providerId:i,_tokenResponse:r,operationType:t})}}function kr(n){return n.providerId?n.providerId:"phoneNumber"in n?"phone":null}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class gt extends X{constructor(e,t,r,i){var s;super(t.code,t.message),this.operationType=r,this.user=i,Object.setPrototypeOf(this,gt.prototype),this.customData={appName:e.name,tenantId:(s=e.tenantId)!==null&&s!==void 0?s:void 0,_serverResponse:t.customData._serverResponse,operationType:r}}static _fromErrorAndOperation(e,t,r,i){return new gt(e,t,r,i)}}function la(n,e,t,r){return t._getIdTokenResponse(n).catch(s=>{throw s.code==="auth/multi-factor-auth-required"?gt._fromErrorAndOperation(n,s,e,r):s})}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function da(n,e,t=!1){if(oe(n.app))return Promise.reject(Ae(n));const r="signIn",i=await la(n,r,e),s=await We._fromIdTokenResponse(n,r,i);return t||await n._updateCurrentUser(s.user),s}async function Cr(n,e){return da(Ce(n),e)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function ha(n,e){return Be(n,"POST","/v1/accounts:signInWithCustomToken",ue(n,e))}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function fa(n,e){if(oe(n.app))return Promise.reject(Ae(n));const t=Ce(n),r=await ha(t,{token:e,returnSecureToken:!0}),i=await We._fromIdTokenResponse(t,"signIn",r);return await t._updateCurrentUser(i.user),i}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function pa(n){const e=Ce(n);e._getPasswordPolicyInternal()&&await e._updatePasswordPolicy()}function ga(n,e,t){return oe(n.app)?Promise.reject(Ae(n)):Cr(ie(n),xe.credential(e,t)).catch(async r=>{throw r.code==="auth/password-does-not-meet-requirements"&&pa(n),r})}const xr="__sak";/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function ma(n){return Promise.all(n.map(async e=>{try{return{fulfilled:!0,value:await e}}catch(t){return{fulfilled:!1,reason:t}}}))}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class mt{constructor(e){this.eventTarget=e,this.handlersMap={},this.boundEventHandler=this.handleEvent.bind(this)}static _getInstance(e){const t=this.receivers.find(i=>i.isListeningto(e));if(t)return t;const r=new mt(e);return this.receivers.push(r),r}isListeningto(e){return this.eventTarget===e}async handleEvent(e){const t=e,{eventId:r,eventType:i,data:s}=t.data,a=this.handlersMap[i];if(!(a!=null&&a.size))return;t.ports[0].postMessage({status:"ack",eventId:r,eventType:i});const c=Array.from(a).map(async o=>o(t.origin,s)),u=await ma(c);t.ports[0].postMessage({status:"done",eventId:r,eventType:i,response:u})}_subscribe(e,t){Object.keys(this.handlersMap).length===0&&this.eventTarget.addEventListener("message",this.boundEventHandler),this.handlersMap[e]||(this.handlersMap[e]=new Set),this.handlersMap[e].add(t)}_unsubscribe(e,t){this.handlersMap[e]&&t&&this.handlersMap[e].delete(t),(!t||this.handlersMap[e].size===0)&&delete this.handlersMap[e],Object.keys(this.handlersMap).length===0&&this.eventTarget.removeEventListener("message",this.boundEventHandler)}}mt.receivers=[];/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function va(n="",e=10){let t="";for(let r=0;r<e;r++)t+=Math.floor(Math.random()*10);return n+t}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ya{constructor(e){this.target=e,this.handlers=new Set}removeMessageHandler(e){e.messageChannel&&(e.messageChannel.port1.removeEventListener("message",e.onMessage),e.messageChannel.port1.close()),this.handlers.delete(e)}async _send(e,t,r=50){const i=typeof MessageChannel<"u"?new MessageChannel:null;if(!i)throw new Error("connection_unavailable");let s,a;return new Promise((c,u)=>{const o=va("",20);i.port1.start();const l=setTimeout(()=>{u(new Error("unsupported_event"))},r);a={messageChannel:i,onMessage(d){const p=d;if(p.data.eventId===o)switch(p.data.status){case"ack":clearTimeout(l),s=setTimeout(()=>{u(new Error("timeout"))},3e3);break;case"done":clearTimeout(s),c(p.data.response);break;default:clearTimeout(l),clearTimeout(s),u(new Error("invalid_response"));break}}},this.handlers.add(a),i.port1.addEventListener("message",a.onMessage),this.target.postMessage({eventType:e,eventId:o,data:t},[i.port2])}).finally(()=>{a&&this.removeMessageHandler(a)})}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Or(){return window}/**
 * @license
 * Copyright 2020 Google LLC.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Rr(){return typeof Or().WorkerGlobalScope<"u"&&typeof Or().importScripts=="function"}async function _a(){if(!(navigator!=null&&navigator.serviceWorker))return null;try{return(await navigator.serviceWorker.ready).active}catch{return null}}function ba(){var n;return((n=navigator==null?void 0:navigator.serviceWorker)===null||n===void 0?void 0:n.controller)||null}function wa(){return Rr()?self:null}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Nr="firebaseLocalStorageDb",Aa=1,vt="firebaseLocalStorage",Dr="fbase_key";class ze{constructor(e){this.request=e}toPromise(){return new Promise((e,t)=>{this.request.addEventListener("success",()=>{e(this.request.result)}),this.request.addEventListener("error",()=>{t(this.request.error)})})}}function yt(n,e){return n.transaction([vt],e?"readwrite":"readonly").objectStore(vt)}function Ia(){const n=indexedDB.deleteDatabase(Nr);return new ze(n).toPromise()}function an(){const n=indexedDB.open(Nr,Aa);return new Promise((e,t)=>{n.addEventListener("error",()=>{t(n.error)}),n.addEventListener("upgradeneeded",()=>{const r=n.result;try{r.createObjectStore(vt,{keyPath:Dr})}catch(i){t(i)}}),n.addEventListener("success",async()=>{const r=n.result;r.objectStoreNames.contains(vt)?e(r):(r.close(),await Ia(),e(await an()))})})}async function Pr(n,e,t){const r=yt(n,!0).put({[Dr]:e,value:t});return new ze(r).toPromise()}async function Ta(n,e){const t=yt(n,!1).get(e),r=await new ze(t).toPromise();return r===void 0?null:r.value}function Mr(n,e){const t=yt(n,!0).delete(e);return new ze(t).toPromise()}const Ea=800,Sa=3;class Lr{constructor(){this.type="LOCAL",this._shouldAllowMigration=!0,this.listeners={},this.localCache={},this.pollTimer=null,this.pendingWrites=0,this.receiver=null,this.sender=null,this.serviceWorkerReceiverAvailable=!1,this.activeServiceWorker=null,this._workerInitializationPromise=this.initializeServiceWorkerMessaging().then(()=>{},()=>{})}async _openDb(){return this.db?this.db:(this.db=await an(),this.db)}async _withRetries(e){let t=0;for(;;)try{const r=await this._openDb();return await e(r)}catch(r){if(t++>Sa)throw r;this.db&&(this.db.close(),this.db=void 0)}}async initializeServiceWorkerMessaging(){return Rr()?this.initializeReceiver():this.initializeSender()}async initializeReceiver(){this.receiver=mt._getInstance(wa()),this.receiver._subscribe("keyChanged",async(e,t)=>({keyProcessed:(await this._poll()).includes(t.key)})),this.receiver._subscribe("ping",async(e,t)=>["keyChanged"])}async initializeSender(){var e,t;if(this.activeServiceWorker=await _a(),!this.activeServiceWorker)return;this.sender=new ya(this.activeServiceWorker);const r=await this.sender._send("ping",{},800);r&&!((e=r[0])===null||e===void 0)&&e.fulfilled&&!((t=r[0])===null||t===void 0)&&t.value.includes("keyChanged")&&(this.serviceWorkerReceiverAvailable=!0)}async notifyServiceWorker(e){if(!(!this.sender||!this.activeServiceWorker||ba()!==this.activeServiceWorker))try{await this.sender._send("keyChanged",{key:e},this.serviceWorkerReceiverAvailable?800:50)}catch{}}async _isAvailable(){try{if(!indexedDB)return!1;const e=await an();return await Pr(e,xr,"1"),await Mr(e,xr),!0}catch{}return!1}async _withPendingWrite(e){this.pendingWrites++;try{await e()}finally{this.pendingWrites--}}async _set(e,t){return this._withPendingWrite(async()=>(await this._withRetries(r=>Pr(r,e,t)),this.localCache[e]=t,this.notifyServiceWorker(e)))}async _get(e){const t=await this._withRetries(r=>Ta(r,e));return this.localCache[e]=t,t}async _remove(e){return this._withPendingWrite(async()=>(await this._withRetries(t=>Mr(t,e)),delete this.localCache[e],this.notifyServiceWorker(e)))}async _poll(){const e=await this._withRetries(i=>{const s=yt(i,!1).getAll();return new ze(s).toPromise()});if(!e)return[];if(this.pendingWrites!==0)return[];const t=[],r=new Set;if(e.length!==0)for(const{fbase_key:i,value:s}of e)r.add(i),JSON.stringify(this.localCache[i])!==JSON.stringify(s)&&(this.notifyListeners(i,s),t.push(i));for(const i of Object.keys(this.localCache))this.localCache[i]&&!r.has(i)&&(this.notifyListeners(i,null),t.push(i));return t}notifyListeners(e,t){this.localCache[e]=t;const r=this.listeners[e];if(r)for(const i of Array.from(r))i(t)}startPolling(){this.stopPolling(),this.pollTimer=setInterval(async()=>this._poll(),Ea)}stopPolling(){this.pollTimer&&(clearInterval(this.pollTimer),this.pollTimer=null)}_addListener(e,t){Object.keys(this.listeners).length===0&&this.startPolling(),this.listeners[e]||(this.listeners[e]=new Set,this._get(e)),this.listeners[e].add(t)}_removeListener(e,t){this.listeners[e]&&(this.listeners[e].delete(t),this.listeners[e].size===0&&delete this.listeners[e]),Object.keys(this.listeners).length===0&&this.stopPolling()}}Lr.type="LOCAL";const ka=Lr;var Ur="@firebase/auth",Fr="1.7.9";/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Ca{constructor(e){this.auth=e,this.internalListeners=new Map}getUid(){var e;return this.assertAuthConfigured(),((e=this.auth.currentUser)===null||e===void 0?void 0:e.uid)||null}async getToken(e){return this.assertAuthConfigured(),await this.auth._initializationPromise,this.auth.currentUser?{accessToken:await this.auth.currentUser.getIdToken(e)}:null}addAuthTokenListener(e){if(this.assertAuthConfigured(),this.internalListeners.has(e))return;const t=this.auth.onIdTokenChanged(r=>{e((r==null?void 0:r.stsTokenManager.accessToken)||null)});this.internalListeners.set(e,t),this.updateProactiveRefresh()}removeAuthTokenListener(e){this.assertAuthConfigured();const t=this.internalListeners.get(e);t&&(this.internalListeners.delete(e),t(),this.updateProactiveRefresh())}assertAuthConfigured(){_(this.auth._initializationPromise,"dependent-sdk-initialized-before-auth")}updateProactiveRefresh(){this.internalListeners.size>0?this.auth._startProactiveRefresh():this.auth._stopProactiveRefresh()}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function xa(n){switch(n){case"Node":return"node";case"ReactNative":return"rn";case"Worker":return"webworker";case"Cordova":return"cordova";case"WebExtension":return"web-extension";default:return}}function Oa(n){Ee(new _e("auth",(e,{options:t})=>{const r=e.getProvider("app").getImmediate(),i=e.getProvider("heartbeat"),s=e.getProvider("app-check-internal"),{apiKey:a,authDomain:c}=r.options;_(a&&!a.includes(":"),"invalid-api-key",{appName:r.name});const u={apiKey:a,authDomain:c,clientPlatform:n,apiHost:"identitytoolkit.googleapis.com",tokenApiHost:"securetoken.googleapis.com",apiScheme:"https",sdkClientVersion:_r(n)},o=new Wo(r,i,s,u);return Qo(o,t),o},"PUBLIC").setInstantiationMode("EXPLICIT").setInstanceCreatedCallback((e,t,r)=>{e.getProvider("auth-internal").initialize()})),Ee(new _e("auth-internal",e=>{const t=Ce(e.getProvider("auth").getImmediate());return(r=>new Ca(r))(t)},"PRIVATE").setInstantiationMode("EXPLICIT")),ce(Ur,Fr,xa(n)),ce(Ur,Fr,"esm2017")}/**
 * @license
 * Copyright 2023 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Ra(n=Yn()){const e=Yt(n,"auth");if(e.isInitialized())return e.getImmediate();const t=Xo(n,{persistence:[ka]}),r=Un("auth");return r&&Zo(t,`http://${r}`),t}Oa("WebExtension");/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Na="type.googleapis.com/google.protobuf.Int64Value",Da="type.googleapis.com/google.protobuf.UInt64Value";function $r(n,e){const t={};for(const r in n)n.hasOwnProperty(r)&&(t[r]=e(n[r]));return t}function cn(n){if(n==null)return null;if(n instanceof Number&&(n=n.valueOf()),typeof n=="number"&&isFinite(n)||n===!0||n===!1||Object.prototype.toString.call(n)==="[object String]")return n;if(n instanceof Date)return n.toISOString();if(Array.isArray(n))return n.map(e=>cn(e));if(typeof n=="function"||typeof n=="object")return $r(n,e=>cn(e));throw new Error("Data cannot be encoded in JSON: "+n)}function _t(n){if(n==null)return n;if(n["@type"])switch(n["@type"]){case Na:case Da:{const e=Number(n.value);if(isNaN(e))throw new Error("Data cannot be decoded from JSON: "+n);return e}default:throw new Error("Data cannot be decoded from JSON: "+n)}return Array.isArray(n)?n.map(e=>_t(e)):typeof n=="function"||typeof n=="object"?$r(n,e=>_t(e)):n}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const un="functions";/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Br={OK:"ok",CANCELLED:"cancelled",UNKNOWN:"unknown",INVALID_ARGUMENT:"invalid-argument",DEADLINE_EXCEEDED:"deadline-exceeded",NOT_FOUND:"not-found",ALREADY_EXISTS:"already-exists",PERMISSION_DENIED:"permission-denied",UNAUTHENTICATED:"unauthenticated",RESOURCE_EXHAUSTED:"resource-exhausted",FAILED_PRECONDITION:"failed-precondition",ABORTED:"aborted",OUT_OF_RANGE:"out-of-range",UNIMPLEMENTED:"unimplemented",INTERNAL:"internal",UNAVAILABLE:"unavailable",DATA_LOSS:"data-loss"};class Oe extends X{constructor(e,t,r){super(`${un}/${e}`,t||""),this.details=r}}function Pa(n){if(n>=200&&n<300)return"ok";switch(n){case 0:return"internal";case 400:return"invalid-argument";case 401:return"unauthenticated";case 403:return"permission-denied";case 404:return"not-found";case 409:return"aborted";case 429:return"resource-exhausted";case 499:return"cancelled";case 500:return"internal";case 501:return"unimplemented";case 503:return"unavailable";case 504:return"deadline-exceeded"}return"unknown"}function Ma(n,e){let t=Pa(n),r=t,i;try{const s=e&&e.error;if(s){const a=s.status;if(typeof a=="string"){if(!Br[a])return new Oe("internal","internal");t=Br[a],r=a}const c=s.message;typeof c=="string"&&(r=c),i=s.details,i!==void 0&&(i=_t(i))}}catch{}return t==="ok"?null:new Oe(t,r,i)}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class La{constructor(e,t,r){this.auth=null,this.messaging=null,this.appCheck=null,this.auth=e.getImmediate({optional:!0}),this.messaging=t.getImmediate({optional:!0}),this.auth||e.get().then(i=>this.auth=i,()=>{}),this.messaging||t.get().then(i=>this.messaging=i,()=>{}),this.appCheck||r.get().then(i=>this.appCheck=i,()=>{})}async getAuthToken(){if(this.auth)try{const e=await this.auth.getToken();return e==null?void 0:e.accessToken}catch{return}}async getMessagingToken(){if(!(!this.messaging||!("Notification"in self)||Notification.permission!=="granted"))try{return await this.messaging.getToken()}catch{return}}async getAppCheckToken(e){if(this.appCheck){const t=e?await this.appCheck.getLimitedUseToken():await this.appCheck.getToken();return t.error?null:t.token}return null}async getContext(e){const t=await this.getAuthToken(),r=await this.getMessagingToken(),i=await this.getAppCheckToken(e);return{authToken:t,messagingToken:r,appCheckToken:i}}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const ln="us-central1";function Ua(n){let e=null;return{promise:new Promise((t,r)=>{e=setTimeout(()=>{r(new Oe("deadline-exceeded","deadline-exceeded"))},n)}),cancel:()=>{e&&clearTimeout(e)}}}class Fa{constructor(e,t,r,i,s=ln,a){this.app=e,this.fetchImpl=a,this.emulatorOrigin=null,this.contextProvider=new La(t,r,i),this.cancelAllRequests=new Promise(c=>{this.deleteService=()=>Promise.resolve(c())});try{const c=new URL(s);this.customDomain=c.origin+(c.pathname==="/"?"":c.pathname),this.region=ln}catch{this.customDomain=null,this.region=s}}_delete(){return this.deleteService()}_url(e){const t=this.app.options.projectId;return this.emulatorOrigin!==null?`${this.emulatorOrigin}/${t}/${this.region}/${e}`:this.customDomain!==null?`${this.customDomain}/${e}`:`https://${this.region}-${t}.cloudfunctions.net/${e}`}}function $a(n,e,t){n.emulatorOrigin=`http://${e}:${t}`}function Ba(n,e,t){return r=>ja(n,e,r,{})}async function Va(n,e,t,r){t["Content-Type"]="application/json";let i;try{i=await r(n,{method:"POST",body:JSON.stringify(e),headers:t})}catch{return{status:0,json:null}}let s=null;try{s=await i.json()}catch{}return{status:i.status,json:s}}function ja(n,e,t,r){const i=n._url(e);return Ha(n,i,t,r)}async function Ha(n,e,t,r){t=cn(t);const i={data:t},s={},a=await n.contextProvider.getContext(r.limitedUseAppCheckTokens);a.authToken&&(s.Authorization="Bearer "+a.authToken),a.messagingToken&&(s["Firebase-Instance-ID-Token"]=a.messagingToken),a.appCheckToken!==null&&(s["X-Firebase-AppCheck"]=a.appCheckToken);const c=r.timeout||7e4,u=Ua(c),o=await Promise.race([Va(e,i,s,n.fetchImpl),u.promise,n.cancelAllRequests]);if(u.cancel(),!o)throw new Oe("cancelled","Firebase Functions instance was deleted.");const l=Ma(o.status,o.json);if(l)throw l;if(!o.json)throw new Oe("internal","Response is not valid JSON object.");let d=o.json.data;if(typeof d>"u"&&(d=o.json.result),typeof d>"u")throw new Oe("internal","Response is missing data field.");return{data:_t(d)}}const Vr="@firebase/functions",jr="0.11.8";/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const qa="auth-internal",Wa="app-check-internal",za="messaging-internal";function Ga(n,e){const t=(r,{instanceIdentifier:i})=>{const s=r.getProvider("app").getImmediate(),a=r.getProvider(qa),c=r.getProvider(za),u=r.getProvider(Wa);return new Fa(s,a,c,u,i,n)};Ee(new _e(un,t,"PUBLIC").setMultipleInstances(!0)),ce(Vr,jr,e),ce(Vr,jr,"esm2017")}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function ge(n=Yn(),e=ln){const r=Yt(ie(n),un).getImmediate({identifier:e}),i=Fi("functions");return i&&Ka(r,...i),r}function Ka(n,e,t){$a(ie(n),e,t)}function me(n,e,t){return Ba(ie(n),e)}Ga(fetch.bind(self));var Ge;(function(n){n.PageView="page_view",n.Account="account",n.Vpn="vpn",n.Iap="iap",n.Setting="setting",n.Content="content"})(Ge||(Ge={}));var F;(function(n){n.action="action",n.screen_name="screen_name",n.source="source",n.title="title",n.duration="duration",n.language="language",n.first_time="first_time",n.trigger_count="trigger_count",n.error_code="error_code",n.reason="reason",n.latency_ms="latency_ms",n.network="network",n.upload_speed="upload_speed",n.download_speed="download_speed",n.trigger="trigger",n.result="result",n.version="version",n.loss_rate="loss_rate",n.app_name="app_name"})(F||(F={}));var dn=function(n,e,t,r){function i(s){return s instanceof t?s:new t(function(a){a(s)})}return new(t||(t=Promise))(function(s,a){function c(l){try{o(r.next(l))}catch(d){a(d)}}function u(l){try{o(r.throw(l))}catch(d){a(d)}}function o(l){l.done?s(l.value):i(l.value).then(c,u)}o((r=r.apply(n,e||[])).next())})},hn=function(n,e){var t={label:0,sent:function(){if(s[0]&1)throw s[1];return s[1]},trys:[],ops:[]},r,i,s,a;return a={next:c(0),throw:c(1),return:c(2)},typeof Symbol=="function"&&(a[Symbol.iterator]=function(){return this}),a;function c(o){return function(l){return u([o,l])}}function u(o){if(r)throw new TypeError("Generator is already executing.");for(;a&&(a=0,o[0]&&(t=0)),t;)try{if(r=1,i&&(s=o[0]&2?i.return:o[0]?i.throw||((s=i.return)&&s.call(i),0):i.next)&&!(s=s.call(i,o[1])).done)return s;switch(i=0,s&&(o=[o[0]&2,s.value]),o[0]){case 0:case 1:s=o;break;case 4:return t.label++,{value:o[1],done:!1};case 5:t.label++,i=o[1],o=[0];continue;case 7:o=t.ops.pop(),t.trys.pop();continue;default:if(s=t.trys,!(s=s.length>0&&s[s.length-1])&&(o[0]===6||o[0]===2)){t=0;continue}if(o[0]===3&&(!s||o[1]>s[0]&&o[1]<s[3])){t.label=o[1];break}if(o[0]===6&&t.label<s[1]){t.label=s[1],s=o;break}if(s&&t.label<s[2]){t.label=s[2],t.ops.push(o);break}s[2]&&t.ops.pop(),t.trys.pop();continue}o=e.call(n,t)}catch(l){o=[6,l],i=0}finally{r=s=0}if(o[0]&5)throw o[1];return{value:o[0]?o[1]:void 0,done:!0}}},Ya="6.2.51",bt="6.2.52",ve=null,Ke=null,Ja=function(n){var e=n.trim();if(!e)return null;var t=e[e.length-1],r=Number.parseInt(t,16);return Number.isNaN(r)?null:r%2===1?Ya:bt},Xa=function(){return dn(void 0,void 0,void 0,function(){return hn(this,function(n){return ve?[2,ve]:Ke?[2,Ke]:(Ke=function(){return dn(void 0,void 0,void 0,function(){var e,t,r,i;return hn(this,function(s){switch(s.label){case 0:return s.trys.push([0,2,3,4]),typeof chrome>"u"||!(!((r=chrome==null?void 0:chrome.storage)===null||r===void 0)&&r.sync)?(ve=bt,[2,ve]):[4,chrome.storage.sync.get("userUUID")];case 1:return e=s.sent(),t=typeof(e==null?void 0:e.userUUID)=="string"?e.userUUID:"",ve=(i=Ja(t))!==null&&i!==void 0?i:bt,[2,ve];case 2:return s.sent(),ve=bt,[2,ve];case 3:return Ke=null,[7];case 4:return[2]}})})}(),[2,Ke])})})},Qa=function(){function n(){this.userId=null,this.tier="unknown",this.createdAt=null}return n.getInstance=function(){return n.instance||(n.instance=new n),n.instance},n.prototype.setUserId=function(e){this.userId=e??null},n.prototype.setUserTier=function(e){this.tier=e},n.prototype.setUserCreatedAt=function(e){this.createdAt=e??null},n.prototype.setUser=function(e){var t,r,i,s,a,c;this.userId=(r=(t=e==null?void 0:e.uid)!==null&&t!==void 0?t:this.userId)!==null&&r!==void 0?r:null,this.tier=(s=(i=e==null?void 0:e.tier)!==null&&i!==void 0?i:this.tier)!==null&&s!==void 0?s:"unknown",this.createdAt=(c=(a=e==null?void 0:e.createdAt)!==null&&a!==void 0?a:this.createdAt)!==null&&c!==void 0?c:null},n.prototype.setLocale=function(e){this.locale=e},n.prototype.report=function(e,t){return dn(this,void 0,void 0,function(){var r,i,s,a,c,u,o,l,d,p,g,m,E,R,x,C,O;return hn(this,function(b){switch(b.label){case 0:if(r=(C=(x=this.locale)!==null&&x!==void 0?x:typeof localStorage<"u"&&localStorage.getItem("locale_pref"))!==null&&C!==void 0?C:typeof navigator<"u"?navigator.language:"en",i=typeof t[F.action]=="string"&&t[F.action]||typeof t.action=="string"&&t.action||"unknown",s=typeof t[F.source]=="string"&&t[F.source]||typeof t.source=="string"&&t.source||"",a=["evt",String(e),String(i),String(s)].filter(Boolean).join("."),c=0,!(typeof chrome<"u"&&chrome.storage&&chrome.storage.local))return[3,6];b.label=1;case 1:return b.trys.push([1,4,,5]),[4,chrome.storage.local.get("analytics_count_".concat(a))];case 2:return u=b.sent(),c=Number((O=u["analytics_count_".concat(a)])!==null&&O!==void 0?O:0)+1,[4,chrome.storage.local.set((R={},R["analytics_count_".concat(a)]=c,R))];case 3:return b.sent(),[3,5];case 4:return o=b.sent(),console.info("[Analytics] failed to persist trigger count:",o),[3,5];case 5:return[3,7];case 6:if(typeof localStorage<"u")try{l=localStorage.getItem("analytics_count_".concat(a)),c=Number(l??0)+1,localStorage.setItem("analytics_count_".concat(a),String(c))}catch(N){console.info("[Analytics] failed to persist trigger count:",N)}else c=1;b.label=7;case 7:return t[F.trigger_count]=c,d=this.createdAt?Date.now()-this.createdAt<7*24*60*60*1e3:null,d!==null&&d&&(t[F.first_time]="new"),p=t,g=F.version,[4,Xa()];case 8:if(p[g]=b.sent(),t[F.app_name]="Unblock-Youku",console.log("[Analytics] report",{event:e,payload:t,userId:this.userId,tier:this.tier,locale:String(r||"en")}),m={message:"reportEvent",event:e,payload:t,userId:this.userId,tier:this.tier,locale:String(r||"en")},!(typeof chrome<"u"&&chrome.runtime&&chrome.runtime.sendMessage))return[3,12];b.label=9;case 9:return b.trys.push([9,11,,12]),[4,new Promise(function(N,f){chrome.runtime.sendMessage(m,function(h){var v;if(chrome.runtime.lastError){f(chrome.runtime.lastError);return}h&&h.status==="success"?N(h):f((v=h==null?void 0:h.error)!==null&&v!==void 0?v:"report failed")})})];case 10:return b.sent(),console.log("[Analytics] 上报成功",{event:e,payload:t}),[3,12];case 11:return E=b.sent(),console.warn(E),[3,12];case 12:return[2]}})})},n.instance=null,n}(),Re=function(){return Qa.getInstance()};const Za="https://us-central1-anku-e1b04.cloudfunctions.net/collectAnalytics",ne=Kn({apiKey:"AIzaSyBXVBXNBWEj-rgy_P_JxoY8U3l_RibE7mk",authDomain:"anku-e1b04.firebaseapp.com",projectId:"anku-e1b04",storageBucket:"anku-e1b04.appspot.com",messagingSenderId:"205916028918",appId:"1:205916028918:web:5bcf1bfa05d25ece2a91d7",measurementId:"G-V7J1BD0YMR"}),W=Ra(ne);async function ec(){let e=(await chrome.storage.local.get("gaClientId")).gaClientId;return e||(e=self.crypto.randomUUID(),await chrome.storage.local.set({gaClientId:e})),e}const Hr=30;async function tc(){let{sessionData:n}=await chrome.storage.session.get("sessionData");const e=Date.now();let t=0;if(n&&n.timestamp){const r=e-n.timestamp;r/6e4>Hr?n=null:(t=Math.max(0,Math.min(r,Hr*6e4)),n.timestamp=e,await chrome.storage.session.set({sessionData:n}))}return n||(n={session_id:e,timestamp:e},await chrome.storage.session.set({sessionData:n})),{sessionId:n.session_id,engagementTimeMsec:t}}function qr(){console.group("To initialize the extension..."),W.onAuthStateChanged(async n=>{try{if(n){const e=await wt(n);await U.set(e);const t=ge(ne),r=me(t,"getAppLogin");console.log("Calling getAppLogin function..."),r().then(i=>{const s=i.data.appLogin;console.log("getAppLogin success:",s),it.set(s)}).catch(i=>{console.error("Failed to get app login status:",i),it.set(!1)})}else await U.set(null),it.set(!1)}catch{}}),chrome.storage.sync.get("userUUID").then(n=>{if(!n.userUUID){const e=At();chrome.storage.sync.set({userUUID:e})}}),M.init().then(()=>{M.get().then(async n=>{n===y.ON&&await nc(),n===y.CONNECTING&&await M.toggleOff()}),console.groupEnd()})}async function nc(){chrome.alarms.get("checkCred",async n=>{n||chrome.alarms.create("checkCred",{when:1e3,periodInMinutes:1})})}chrome.alarms.onAlarm.addListener(async n=>{if(n.name==="checkCred"){const e=await M.get();(e===y.ON||e===y.WAITING)&&await zr()}});const Wr=async()=>{try{await W.signOut(),await U.set(null),await M.toggleOff(),await Mt.set(null),await Ut.set(null),setTimeout(()=>{chrome.runtime.reload()},300)}catch(n){console.info("Sign-out error:",n)}},rc=async n=>{try{const t=(await Cr(W,n)).user,r=await wt(t);await U.set(r),Re().setUser({uid:t.uid,tier:r==null?void 0:r.tier}),Re().report(Ge.Account,{[F.action]:"login_success"}),Rt()}catch(e){console.info("Sign-in error:",e)}},ic=async(n,e)=>{try{const r=(await ga(W,n,e)).user,i=await wt(r);await U.set(i),Re().setUser({uid:r.uid,tier:i==null?void 0:i.tier}),Re().report(Ge.Account,{[F.action]:"login_success"}),Rt()}catch(t){console.info("Sign-in error:",t)}},sc="https://us-central1-anku-e1b04.cloudfunctions.net/desktopExchange",oc=async n=>{try{const e=await fetch(sc,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({idToken:n})});if(!e.ok)throw new Error(`exchange failed with ${e.status}`);const{customToken:t}=await e.json();if(!t)throw new Error("exchange returned no custom token");const i=(await fa(W,t)).user,s=await wt(i);await U.set(s),Re().setUser({uid:i.uid,tier:s==null?void 0:s.tier}),Re().report(Ge.Account,{[F.action]:"login_success"}),Rt()}catch(e){console.info("Sign-in error:",e)}};function ac(n,e){const r=`${(n.getUTCFullYear()%100).toString().padStart(2,"0")}${(n.getUTCMonth()+1).toString().padStart(2,"0")}${n.getUTCDate().toString().padStart(2,"0")}${n.getUTCHours().toString().padStart(2,"0")}${n.getUTCMinutes().toString().padStart(2,"0")}${n.getUTCSeconds().toString().padStart(2,"0")}`,s=BigInt(r).toString(16),a=s.length%2===0?s:"0"+s,c=new Uint8Array(a.match(/.{1,2}/g).map(d=>parseInt(d,16))),u=ao(c).replace(/=/g,"");return`${encodeURIComponent(e.slice(0,2))}${u}`}const wt=async n=>{if(W.currentUser===null)return null;const e=await n.getIdTokenResult(),t=e.claims;let r="free";e.claims.revenueCatEntitlements&&(r=t.revenueCatEntitlements.includes("pro")?"vip":"free");let i="",s;const a=n.metadata.creationTime;if(a){const c=new Date(a);i=ac(c,n.uid),s=c.getTime()}return{uid:n.uid,email:n.email,tier:r,referralCode:i,createdAt:s}};chrome.runtime.onMessageExternal.addListener(n=>{if((n==null?void 0:n.message)==="logout")return Wr(),!0;let e;try{e=JSON.parse((n==null?void 0:n.message)??"")}catch(t){return console.info("Ignoring malformed external message:",t),!0}if(!e||typeof e!="object")return!0;if(e.providerId==="google.com"||e.providerId==="apple.com"){const t=qe.credentialFromResult(e);t&&rc(t)}else e.idToken?oc(e.idToken):e.email&&e.password&&ic(e.email,e.password);return!0});const zr=async()=>{const n=await M.get();if(n===y.ON){const e=await Mt.get();if(!e)await M.toggle();else if(e.expireTime&&Date.now()>e.expireTime){const t=ge(ne),r=me(t,"getProxyCredentials"),i=chrome.storage.sync.get("userUUID");Promise.resolve(i).then(s=>s).then(s=>r({deviceID:s.userUUID,loginSource:"plugin"})).then(async s=>{await Me({result:s}),await M.clearAuthHeader()}).catch(async s=>{console.info("Failed to refresh proxy credentials, disconnecting:",s),await M.toggleOff()})}}if(n===y.WAITING){const e=await Lt.get();if(e){if(e.waitTime&&Date.now()>e.waitTime){await M.set(y.CONNECTING);const t=ge(ne),r=me(t,"getProxyCredentials"),i=chrome.storage.sync.get("userUUID");Promise.resolve(i).then(s=>s).then(s=>r({deviceID:s.userUUID,loginSource:"plugin"})).then(async s=>{const a={result:s};await Me(a),a.result.data.allowed&&(await M.toggle(),await M.clearAuthHeader())}).catch(async s=>{console.info("Failed to leave the queue, surfacing an error state:",s),await M.toggleError()})}}else await M.toggleOff()}};chrome.runtime.onMessage.addListener((n,e,t)=>{var r;if(n.message==="getProxyCredentials"){const i=ge(ne),s=me(i,"getProxyCredentials"),a=chrome.storage.sync.get("userUUID");Promise.resolve(a).then(c=>c).then(c=>{const u=typeof c.userUUID=="string"?c.userUUID:At();c.userUUID===void 0&&chrome.storage.sync.set({userUUID:u});const o=n.trialAction==="pause"?"pause":"resume",l=typeof n.loginSource=="string"?n.loginSource:"plugin";return s({deviceID:u,trialAction:o,loginSource:l})}).then(c=>{t({status:"success",result:c})}).catch(c=>{t({status:"error",error:c.message})})}else if(n.message==="internationalization"){const s=["en","zh_CN","zh_TW","ja"].map(a=>{const c=chrome.runtime.getURL(`/_locales/${a}/messages.json`);return fetch(c).then(u=>u.json()).then(u=>{const o={};for(const l in u)if(Object.prototype.hasOwnProperty.call(u,l)){const d=l.replace(".message","");o[d]=u[l].message}return{[a]:{translation:o}}})});Promise.all(s).then(a=>{const c=a.reduce((u,o)=>({...u,...o}),{});t(c)}).catch(a=>{t({status:"error",error:a.message})})}else if(n.message==="skipToConnect"){const i=ge(ne),s=me(i,"getProxyCredentials"),a=chrome.storage.sync.get("userUUID");Promise.resolve(a).then(c=>c).then(c=>{const u=typeof c.userUUID=="string"?c.userUUID:At();c.userUUID===void 0&&chrome.storage.sync.set({userUUID:u});const o=typeof n.loginSource=="string"?n.loginSource:"plugin";return s({deviceID:u,trialAction:"resume",loginSource:o})}).then(c=>{t({status:"success",result:c})}).catch(c=>{t({status:"error",error:c.message})})}else if(n.message==="getFreeTrialStatus"){const i=ge(ne),s=me(i,"getFreeTrialStatus");Promise.resolve().then(async()=>{W.currentUser&&await W.currentUser.getIdToken(!0)}).then(()=>s()).then(async a=>{var o;const c=await U.get(),u=(c==null?void 0:c.uid)??((o=W.currentUser)==null?void 0:o.uid);if(u){const l=a.data,d=`freeTrialRemainingMs:${u}`,p=`freeTrialLastTickAt:${u}`,g=`freeTrialStatus:${u}`,m=`freeTrialTotalMs:${u}`,E=`freeTrialConsumedMs:${u}`,R=`freeTrialClaimedSources:${u}`,x=`freeTrialLastSource:${u}`;await chrome.storage.sync.set({[d]:Math.max(0,Number(l.remainingTrialMs)||0),[g]:l.status,[m]:Math.max(0,Number(l.totalTrialMs)||0),[E]:Math.max(0,Number(l.consumedTrialMs)||0),[R]:l.claimedSources??{},[x]:l.lastSource??null}),l.status==="running"?await chrome.storage.sync.set({[p]:Date.now()}):await chrome.storage.sync.remove(p)}t({status:"success",result:a})}).catch(a=>{t({status:"error",error:a.message})})}else if(n.message==="resetAllDevices"){const i=ge(ne);me(i,"resetUserDevice")({removeAll:!0}).then(a=>{t({status:"success",result:a})}).catch(a=>{t({status:"error",error:a.message})})}else if(n.message==="getAppLogin"){const i=ge(ne),s=me(i,"getAppLogin");Promise.resolve().then(async()=>{W.currentUser&&await W.currentUser.getIdToken(!0)}).then(()=>s()).then(a=>{const c=a.data.appLogin;it.set(c),t({status:"success",appLogin:c})}).catch(a=>{t({status:"error",error:a.message})})}else n.message==="checkCredentials"?zr().then(()=>{t({status:"success"})}):n.message==="reportEvent"?(console.log("[Analytics][BG] received",{event:n.event,payload:n.payload,userId:n.userId,user_tier:n.tier,timestamp:((r=n.options)==null?void 0:r.timestamp)??Date.now()}),Promise.resolve().then(async()=>{const i=await ec(),{sessionId:s,engagementTimeMsec:a}=await tc(),c={...n.payload,locale:n.locale,user_id:n.userId??null,user_tier:n.tier,session_id:s,engagement_time_msec:a,timestamp:n.options&&n.options.timestamp?n.options.timestamp:Date.now()},u={client_id:i,events:[{name:String(n.event),params:c}]};return fetch(Za,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(u)}).then(async o=>{if(!o.ok){console.error("[Analytics][BG] 上报被拒绝",{event:n.event,status:o.status}),t({status:"error",error:`HTTP ${o.status}`});return}console.log("[Analytics][BG] 上报成功",{event:n.event}),t({status:"success"})}).catch(o=>{console.error("[Analytics][BG] 上报失败",o),t({status:"error",error:String((o==null?void 0:o.message)??o)})})}).catch(i=>t({status:"error",error:String((i==null?void 0:i.message)??i)}))):n.message==="popupOpened"?M.get().then(i=>{di(i),t({status:"success"})}).catch(i=>t({status:"error",error:String((i==null?void 0:i.message)??i)})):n.message==="logout"?(Wr(),t({status:"success"})):t({status:"error",error:"Unknown message"});return!0});function At(){return"xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,n=>{const e=Math.random()*16|0;return(n==="x"?e:e&3|8).toString(16)})}function cc(){return new Promise((n,e)=>{Mt.get().then(t=>{t?n(t):e(new Error("No credentials found"))},e)})}const uc=async(n,e)=>{if(!e)return;const{challenger:t}=n;if(t&&t.host!=="secure.unblockpro.app"){e({});return}try{const r=await cc();if(r&&r.username&&r.password){e({authCredentials:{username:r.username,password:r.password}});return}}catch(r){console.info("[onAuthRequiredHandler] no usable proxy credentials:",r)}e({})};chrome.webRequest.onAuthRequired.addListener(uc,{urls:["<all_urls>"]},["asyncBlocking"]),M.subscribe(()=>{M.getSnapshot()===y.ON&&Rn("connected")});async function lc(){if((await ot.get()).watched)return;const e=()=>{Rn("watched"),chrome.webRequest.onCompleted.removeListener(e)};chrome.webRequest.onCompleted.addListener(e,{urls:[..._n]})}lc(),chrome.runtime.onStartup.addListener(function(){qr()}),chrome.runtime.onInstalled.addListener(function(n){if(n.reason==="install"){const e=At();chrome.storage.sync.set({userUUID:e}),chrome.tabs.create({url:chrome.i18n.getMessage("post_install_url")})}qr()})})();
