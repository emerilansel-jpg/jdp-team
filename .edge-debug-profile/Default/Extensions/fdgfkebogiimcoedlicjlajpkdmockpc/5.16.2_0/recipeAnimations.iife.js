(function(){"use strict";let S=!1,E=null,H=0;function D(){H+=1,E!=null&&(cancelAnimationFrame(E),E=null)}const he=["facebook.com","instagram.com","meta.com"];function xe(t,e=!1){if(!e)return!1;try{const{protocol:n,hostname:i}=new URL(t);return(n==="https:"||n==="http:")&&he.some(l=>i===l||i.endsWith(`.${l}`))}catch{return!1}}function J(){var t;D(),ee(),!xe(window.location.href,(t=window.RecipeAnimation)==null?void 0:t.isLaunchTab)&&(window.animationBlocker=document.createElement("div"),window.animationBlocker.id="recipe-execution-blocker",window.animationBlocker.style.cssText=`
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    pointer-events: auto;
    cursor: not-allowed;
    z-index: 2147483646;
    will-change: transform;
    transform: translateZ(0);
    isolation: isolate;
    contain: strict;
  `,window.animationOverlay=document.createElement("div"),window.animationOverlay.id="recipe-execution-glow",window.animationOverlay.style.cssText=`
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    pointer-events: none;
    cursor: default;
    z-index: 2147483647;
    box-shadow:
      inset 0 0 80px 20px rgba(148, 50, 252, 0.4),
      inset 0 0 120px 40px rgba(148, 50, 252, 0.2);
    animation: breathingGlow 5s ease-in-out infinite;
    will-change: transform;
    transform: translateZ(0);
    isolation: isolate;
    contain: strict;
  `,window.animationStyle=document.createElement("style"),window.animationStyle.textContent=`
    @keyframes breathingGlow {
      0% {
        box-shadow:
          inset 0 0 80px 20px rgba(148, 50, 252, 0.5),
          inset 0 0 120px 40px rgba(148, 50, 252, 0.3);
      }
      33% {
        box-shadow:
          inset 0 0 80px 20px rgba(12, 189, 252, 0.5),
          inset 0 0 120px 40px rgba(12, 189, 252, 0.3);
      }
      66% {
        box-shadow:
          inset 0 0 80px 20px rgba(105, 94, 252, 0.5),
          inset 0 0 120px 40px rgba(105, 94, 252, 0.3);
      }
      100% {
        box-shadow:
          inset 0 0 80px 20px rgba(148, 50, 252, 0.5),
          inset 0 0 120px 40px rgba(148, 50, 252, 0.3);
      }
    }
  `,window.animationBlocker.style.display=S?"none":"block",window.animationOverlay.style.opacity=S?"0":"1",document.head.appendChild(window.animationStyle),document.body.appendChild(window.animationBlocker),document.body.appendChild(window.animationOverlay))}function K(){D(),S=!1,ee()}function ee(){if(window.animationBlocker!=null){try{document.body.removeChild(window.animationBlocker)}catch{}window.animationBlocker=null}if(window.animationOverlay!=null){try{document.body.removeChild(window.animationOverlay)}catch{}window.animationOverlay=null}if(window.animationStyle!=null){try{document.head.removeChild(window.animationStyle)}catch{}window.animationStyle=null}}function ye(){D(),S=!0,window.animationBlocker!=null&&(window.animationBlocker.style.display="none"),window.animationOverlay!=null&&(window.animationOverlay.style.opacity="0")}function _(t,e){const n=window.innerWidth,i=window.innerHeight,l=Math.min(e,t>0?e:0),s=t,o=t,a=n-t,r=i-t;return"M0,0 H"+n+" V"+i+" H0 Z M"+s+","+(o+l)+" Q"+s+","+o+" "+(s+l)+","+o+" H"+(a-l)+" Q"+a+","+o+" "+a+","+(o+l)+" V"+(r-l)+" Q"+a+","+r+" "+(a-l)+","+r+" H"+(s+l)+" Q"+s+","+r+" "+s+","+(r-l)+" Z"}function be(){D();const t=H,e=document.getElementById("recipe-user-action-border"),n=()=>{t===H&&(E=null,S=!1,window.animationOverlay==null&&J(),window.animationBlocker!=null&&(window.animationBlocker.style.display="block"),window.animationOverlay!=null&&(window.animationOverlay.style.opacity="1",window.animationOverlay.style.animation="none",window.animationOverlay.offsetHeight,window.animationOverlay.style.animation="breathingGlow 5s ease-in-out infinite"))};if(e!=null){let i=null;const l=500,s=5,o=a=>{if(t!==H)return;E=null;const r=document.getElementById("recipe-user-action-border");if(r==null){n();return}if(r!==e)return;i==null&&(i=a);const p=a-i,u=Math.min(p/l,1),y=u*u,f=s*(1-y);e!=null&&(e.style.boxShadow=`inset 0 0 0 ${f}px #1877F2`),u<1?E=requestAnimationFrame(o):(e.remove(),window.userActionBorderOverlay===e&&(window.userActionBorderOverlay=null),n())};E=requestAnimationFrame(o)}else n()}function ve(){window.failureBorderOverlay!=null&&ie(),K(),window.failureBorderStyle=document.createElement("style"),window.failureBorderStyle.id="recipe-failure-border-style",window.failureBorderStyle.textContent=`
    @keyframes failureBorderGlow {
      0% { box-shadow: inset 0 0 4px 2px rgba(150, 94, 3, 0.35); }
      50% { box-shadow: inset 0 0 20px 8px rgba(150, 94, 3, 0.55); }
      100% { box-shadow: inset 0 0 4px 2px rgba(150, 94, 3, 0.35); }
    }
  `,document.head.appendChild(window.failureBorderStyle),window.failureBorderGlowOverlay=document.createElement("div"),window.failureBorderGlowOverlay.id="recipe-failure-border-glow",window.failureBorderGlowOverlay.style.cssText=`
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    pointer-events: none;
    z-index: 2147483646;
    box-shadow: inset 0 0 4px 2px rgba(150, 94, 3, 0.35);
    animation: failureBorderGlow 2s ease-in-out infinite;
  `,window.failureBorderOverlay=document.createElement("div"),window.failureBorderOverlay.id="recipe-failure-border",window.failureBorderOverlay.style.cssText=`
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    pointer-events: none;
    z-index: 2147483647;
    background: rgba(150, 94, 3, 0.8);
  `;const t=5,e=10,n=800;window.failureBorderOverlay.style.clipPath="path(evenodd, '"+_(0,e)+"')",window.failureBorderGlowOverlay.style.opacity="0";let i=null;const l=s=>{if(window.failureBorderOverlay==null)return;i==null&&(i=s);const o=s-i,a=Math.min(o/n,1),r=1-Math.pow(1-a,3),p=r*t;window.failureBorderOverlay.style.clipPath="path(evenodd, '"+_(p,e)+"')",window.failureBorderGlowOverlay!=null&&(window.failureBorderGlowOverlay.style.opacity=String(r)),a<1&&requestAnimationFrame(l)};window.failureBorderResizeHandler=()=>{window.failureBorderOverlay!=null&&(window.failureBorderOverlay.style.clipPath="path(evenodd, '"+_(t,e)+"')")},window.addEventListener("resize",window.failureBorderResizeHandler),document.body.appendChild(window.failureBorderGlowOverlay),document.body.appendChild(window.failureBorderOverlay),requestAnimationFrame(l)}function ie(){if(window.failureBorderResizeHandler!=null&&(window.removeEventListener("resize",window.failureBorderResizeHandler),window.failureBorderResizeHandler=null),window.failureBorderStyle!=null){try{document.head.removeChild(window.failureBorderStyle)}catch{}window.failureBorderStyle=null}if(window.failureBorderGlowOverlay!=null){try{document.body.removeChild(window.failureBorderGlowOverlay)}catch{}window.failureBorderGlowOverlay=null}if(window.failureBorderOverlay!=null){try{document.body.removeChild(window.failureBorderOverlay)}catch{}window.failureBorderOverlay=null}}function Ie(){window.sideBorderOverlay!=null&&te(),window.sideBorderStyle=document.createElement("style"),window.sideBorderStyle.id="recipe-side-border-style",window.sideBorderStyle.textContent=`
    @keyframes sideBorderGlow {
      0% { box-shadow: 0 0 4px 2px rgba(150, 94, 3, 0.35); }
      50% { box-shadow: 0 0 20px 8px rgba(150, 94, 3, 0.55); }
      100% { box-shadow: 0 0 4px 2px rgba(150, 94, 3, 0.35); }
    }
  `,document.head.appendChild(window.sideBorderStyle),window.sideBorderOverlay=document.createElement("div"),window.sideBorderOverlay.id="recipe-side-border",window.sideBorderOverlay.style.cssText=`
    position: fixed;
    top: 0;
    right: 0;
    width: 0px;
    height: 100vh;
    pointer-events: none;
    z-index: 2147483647;
    background: rgba(150, 94, 3, 0.8);
    animation: sideBorderGlow 2s ease-in-out infinite;
  `,document.body.appendChild(window.sideBorderOverlay);const t=5,e=800;let n=null;const i=l=>{if(window.sideBorderOverlay==null)return;n==null&&(n=l);const s=l-n,o=Math.min(s/e,1),a=1-Math.pow(1-o,3);window.sideBorderOverlay.style.width=`${a*t}px`,o<1&&requestAnimationFrame(i)};requestAnimationFrame(i)}function te(){if(window.sideBorderStyle!=null){try{document.head.removeChild(window.sideBorderStyle)}catch{}window.sideBorderStyle=null}if(window.sideBorderOverlay!=null){try{document.body.removeChild(window.sideBorderOverlay)}catch{}window.sideBorderOverlay=null}}function ze(){ne(),window.userActionBorderOverlay=document.createElement("div"),window.userActionBorderOverlay.id="recipe-user-action-border",window.userActionBorderOverlay.style.cssText=`
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    pointer-events: none;
    z-index: 2147483647;
    box-shadow: inset 0 0 0 0px #1877F2;
  `;const t=5;let e=null;const n=800,i=l=>{if(window.userActionBorderOverlay==null)return;e==null&&(e=l);const s=l-e,o=Math.min(s/n,1),r=(1-Math.pow(1-o,3))*t;window.userActionBorderOverlay.style.boxShadow=`inset 0 0 0 ${r}px #1877F2`,o<1&&requestAnimationFrame(i)};document.body.appendChild(window.userActionBorderOverlay),requestAnimationFrame(i)}function ne(){window.userActionBorderOverlay=null;const t=document.getElementById("recipe-user-action-border");t!=null&&t.remove()}function Ce(t,e,n=!1){const i={CONTAINER_ID:"user-action-highlight-container",KEYFRAMES_ID:"user-action-highlight-keyframes",Z_INDEX:2147483646,COLORS:{primary:"#1877F2",tooltipBackground:"#1877F2",tooltipText:"#FFFFFF"},BORDER:{width:3,borderRadius:12,padding:8},CURSOR:{size:24,offsetX:4,offsetY:4},TOOLTIP:{padding:"8px 16px",borderRadius:24,fontSize:14,fontWeight:"500",offsetX:8,offsetY:8}},l="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4MSIgaGVpZ2h0PSI4MSIgdmlld0JveD0iMCAwIDgxIDgxIiBmaWxsPSJub25lIj48ZyBmaWx0ZXI9InVybCgjY3Vyc29yX3NoYWRvdykiIHRyYW5zZm9ybT0idHJhbnNsYXRlKDQsIDQpIHNjYWxlKDMuMzc1KSI+PHBhdGggZD0iTTUuOTE3MiAyLjAwNTVMNi4xNTE2IDIuMDM4N0w2Ljc4MjUgMi4xNzQ0QzguMzk0MiAyLjUzNDYgMTAuOTU1MyAzLjIxMDMgMTMuOTA5NCA0LjM3MzdDMTUuNzgxMiA1LjExMDggMTguMzM3IDYuNTQwNSAyMC4wNzg0IDcuNTYxMkMyMS42Mjk0IDguNDcwMyAyMS4xMTIyIDEwLjc1MTggMTkuMzkyOCAxMC45OTc3TDEzLjgwNDkgMTEuNzk1NUwxMy4wMDYxIDE3LjM5MjJDMTIuNzYwOCAxOS4xMDk5IDEwLjQ4MDIgMTkuNjMzMiA5LjU3MDYgMTguMDc3N0M4LjU1MSAxNi4zMzQ1IDcuMTIzMiAxMy43NzU3IDYuMzg3IDExLjkwMkM0Ljk3NjcgOC4zMTI4IDQuMzIxNSA1LjU5NDMgNC4wMzU0IDQuMTMyNUMzLjgwMTYgMi45Mzc5IDQuNzU5MyAxLjkxNTggNS45MTcyIDIuMDA1NVoiIGZpbGw9IiMxODc3RjIiLz48L2c+PGRlZnM+PGZpbHRlciBpZD0iY3Vyc29yX3NoYWRvdyIgeD0iMCIgeT0iMCIgd2lkdGg9IjgxIiBoZWlnaHQ9IjgxIiBmaWx0ZXJVbml0cz0idXNlclNwYWNlT25Vc2UiIGNvbG9yLWludGVycG9sYXRpb24tZmlsdGVycz0ic1JHQiI+PGZlRmxvb2QgZmxvb2Qtb3BhY2l0eT0iMCIgcmVzdWx0PSJCYWNrZ3JvdW5kSW1hZ2VGaXgiLz48ZmVDb2xvck1hdHJpeCBpbj0iU291cmNlQWxwaGEiIHR5cGU9Im1hdHJpeCIgdmFsdWVzPSIwIDAgMCAwIDAgMCAwIDAgMCAwIDAgMCAwIDAgMCAwIDAgMCAxMjcgMCIgcmVzdWx0PSJoYXJkQWxwaGEiLz48ZmVPZmZzZXQgZHk9IjYiLz48ZmVHYXVzc2lhbkJsdXIgc3RkRGV2aWF0aW9uPSI2Ii8+PGZlQ29sb3JNYXRyaXggdHlwZT0ibWF0cml4IiB2YWx1ZXM9IjAgMCAwIDAgMC4wMzkyMTU3IDAgMCAwIDAgMC4wNzQ1MDk4IDAgMCAwIDAgMC4wOTAxOTYxIDAgMCAwIDAuMiAwIi8+PGZlQmxlbmQgbW9kZT0ibm9ybWFsIiBpbjI9IkJhY2tncm91bmRJbWFnZUZpeCIgcmVzdWx0PSJlZmZlY3QxX2Ryb3BTaGFkb3ciLz48ZmVCbGVuZCBtb2RlPSJub3JtYWwiIGluPSJTb3VyY2VHcmFwaGljIiBpbjI9ImVmZmVjdDFfZHJvcFNoYWRvdyIgcmVzdWx0PSJzaGFwZSIvPjwvZmlsdGVyPjwvZGVmcz48L3N2Zz4=";window.userActionHighlight==null&&(window.userActionHighlight={container:null,styleSheet:null});function s(m){return document.evaluate(m,document,null,XPathResult.FIRST_ORDERED_NODE_TYPE,null).singleNodeValue}const o=s(t);if(!(o instanceof HTMLElement))return;function a(m){return"disabled"in m&&m.disabled===!0||typeof m.hasAttribute=="function"&&m.hasAttribute("disabled")===!0||typeof m.getAttribute=="function"&&m.getAttribute("aria-disabled")==="true"}function r(){window.userActionHighlight!=null&&window.userActionHighlight.container!=null&&(window.userActionHighlight.container.style.visibility="hidden")}function p(){window.userActionHighlight!=null&&window.userActionHighlight.container!=null&&(window.userActionHighlight.container.style.visibility="visible")}function u(m,L,U){window.userActionHighlight.disabledObserver!=null&&window.userActionHighlight.disabledObserver.disconnect();let k=a(m);const N=new MutationObserver(()=>{const Y=a(m);k&&!Y?(k=!1,window.userActionHighlight.container==null?window.RecipeAnimation.createUserActionHighlight(L,U,n):p()):!k&&Y&&(k=!0,r())});N.observe(m,{attributes:!0,attributeFilter:["disabled","aria-disabled"]}),window.userActionHighlight.disabledObserver=N}if(a(o)){u(o,t,e);return}window.userActionHighlight.container!=null&&window.userActionHighlight.container.remove(),window.userActionHighlight.styleSheet!=null&&window.userActionHighlight.styleSheet.remove(),u(o,t,e);const y=document.createElement("style");y.id=i.KEYFRAMES_ID,y.textContent=`
    @keyframes userActionCursorSlideIn {
      0% {
        opacity: 0;
        transform: translate(-20px, -20px) scale(0.5);
      }
      100% {
        opacity: 1;
        transform: translate(0, 0) scale(1);
      }
    }
    @keyframes userActionTooltipSlideIn {
      0% {
        opacity: 0;
        transform: translateX(-10px);
      }
      100% {
        opacity: 1;
        transform: translateX(0);
      }
    }
    @keyframes userActionTooltipSlideInReverse {
      0% {
        opacity: 0;
        transform: translateX(10px);
      }
      100% {
        opacity: 1;
        transform: translateX(0);
      }
    }
    @keyframes userActionBorderPulse {
      0% {
        opacity: 1;
        box-shadow: 0 0 0 0 rgba(24, 119, 242, 0.4);
      }
      50% {
        opacity: 0.6;
        box-shadow: 0 0 12px 4px rgba(24, 119, 242, 0.6);
      }
      100% {
        opacity: 1;
        box-shadow: 0 0 0 0 rgba(24, 119, 242, 0.4);
      }
    }
  `,document.head.appendChild(y),window.userActionHighlight.styleSheet=y;const f=document.createElement("div");f.id=i.CONTAINER_ID,f.style.cssText=`
    position: fixed;
    pointer-events: none;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    z-index: ${i.Z_INDEX};
    visibility: hidden;
  `,document.body.appendChild(f),window.userActionHighlight.container=f;const b=document.createElement("div");b.style.cssText=`
    position: fixed;
    border: ${i.BORDER.width}px solid ${i.COLORS.primary};
    border-radius: ${i.BORDER.borderRadius}px;
    pointer-events: none;
    box-sizing: border-box;
    animation: userActionBorderPulse 1.5s ease-in-out infinite;
  `,f.appendChild(b);const c=document.createElement("div");c.style.cssText=`
    position: fixed;
    display: flex;
    flex-direction: row;
    align-items: flex-start;
    pointer-events: none;
    z-index: ${i.Z_INDEX+1};
  `;const h=document.createElement("div");h.style.cssText=`
    width: ${i.CURSOR.size}px;
    height: ${i.CURSOR.size}px;
    min-width: ${i.CURSOR.size}px;
    min-height: ${i.CURSOR.size}px;
    flex-shrink: 0;
  `;const g=document.createElement("img");g.src=l,g.style.cssText=`
    width: ${i.CURSOR.size}px;
    height: ${i.CURSOR.size}px;
    display: block;
    pointer-events: none;
  `,h.appendChild(g);const x=e!=null&&e.length>0?e:"[Action]",v=x.length>50?x.substring(0,47)+"...":x,w=document.createElement("div");w.style.cssText=`
    background: ${i.COLORS.tooltipBackground};
    color: ${i.COLORS.tooltipText};
    padding: ${i.TOOLTIP.padding};
    border-radius: ${i.TOOLTIP.borderRadius}px;
    font-size: ${i.TOOLTIP.fontSize}px;
    font-weight: ${i.TOOLTIP.fontWeight};
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    pointer-events: none;
    max-width: 300px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  `,w.textContent=v,f.appendChild(c);const z=()=>{const m=o.getBoundingClientRect();if(m.width===0||m.height===0){b.style.display="none",c.style.display="none";return}const L=i.BORDER.padding+i.BORDER.width;b.style.top=m.top-L+"px",b.style.left=m.left-L+"px",b.style.width=m.width+L*2+"px",b.style.height=m.height+L*2+"px",b.style.display="block";const U=window.innerWidth,k=window.innerHeight,N=m.left+m.width/2,Y=m.top+m.height/2,ge=N<U/2,Q=Y<k/2;let q,R,T,O;Q?(q=m.bottom+i.CURSOR.offsetY,ge?(R=m.right+i.CURSOR.offsetX,T="none",O=!0):(R=m.left-i.CURSOR.size-i.CURSOR.offsetX,T="scaleX(-1)",O=!1)):(q=m.top-i.CURSOR.size-i.CURSOR.offsetY,ge?(R=m.right+i.CURSOR.offsetX,T="scaleY(-1)",O=!0):(R=m.left-i.CURSOR.size-i.CURSOR.offsetX,T="scale(-1, -1)",O=!1)),c.style.top=q+"px",c.style.display="flex",g.style.transform=T,c.innerHTML="",O?(c.style.left=R+"px",c.style.right="",c.style.flexDirection="row",h.style.animation="userActionCursorSlideIn 500ms ease-out forwards",w.style.marginLeft=i.TOOLTIP.offsetX+"px",w.style.marginRight="0",Q?(c.style.alignItems="flex-start",w.style.marginTop=i.TOOLTIP.offsetY+"px",w.style.marginBottom="0"):(c.style.alignItems="flex-end",w.style.marginTop="0",w.style.marginBottom=i.TOOLTIP.offsetY+"px"),w.style.animation="userActionTooltipSlideIn 500ms ease-out forwards",c.appendChild(h),c.appendChild(w)):(c.style.left="",c.style.right=U-R-i.CURSOR.size+"px",c.style.flexDirection="row-reverse",h.style.animation="userActionCursorSlideIn 500ms ease-out forwards",w.style.marginRight=i.TOOLTIP.offsetX+"px",w.style.marginLeft="0",Q?(c.style.alignItems="flex-start",w.style.marginTop=i.TOOLTIP.offsetY+"px",w.style.marginBottom="0"):(c.style.alignItems="flex-end",w.style.marginTop="0",w.style.marginBottom=i.TOOLTIP.offsetY+"px"),w.style.animation="userActionTooltipSlideInReverse 500ms ease-out forwards",c.appendChild(h),c.appendChild(w))};let C=0;const I=()=>{const m=performance.now();m-C<16||(C=m,z())},M=()=>{z()};window.addEventListener("scroll",I,!0),window.addEventListener("resize",M),window.userActionHighlight.scrollListener=I,window.userActionHighlight.resizeListener=M;const fe=300;if(!n){setTimeout(()=>{window.userActionHighlight==null||window.userActionHighlight.container==null||requestAnimationFrame(()=>{z(),f.style.visibility="visible"})},fe);return}const A=window.userActionHighlight;A.settleTimer=setTimeout(()=>{A.settleTimer=null,A.container===f&&(A.animationFrame=requestAnimationFrame(()=>{A.animationFrame=null,A.container===f&&(z(),f.style.visibility="visible")}))},fe)}function Me(t=!1){window.userActionHighlight!=null&&(t&&window.userActionHighlight.settleTimer!=null&&(clearTimeout(window.userActionHighlight.settleTimer),window.userActionHighlight.settleTimer=null),t&&window.userActionHighlight.animationFrame!=null&&(cancelAnimationFrame(window.userActionHighlight.animationFrame),window.userActionHighlight.animationFrame=null),window.userActionHighlight.disabledObserver!=null&&(window.userActionHighlight.disabledObserver.disconnect(),window.userActionHighlight.disabledObserver=null),window.userActionHighlight.scrollListener!=null&&(window.removeEventListener("scroll",window.userActionHighlight.scrollListener,!0),window.userActionHighlight.scrollListener=null),window.userActionHighlight.resizeListener!=null&&(window.removeEventListener("resize",window.userActionHighlight.resizeListener),window.userActionHighlight.resizeListener=null),window.userActionHighlight.container!=null&&(window.userActionHighlight.container.remove(),window.userActionHighlight.container=null),window.userActionHighlight.styleSheet!=null&&(window.userActionHighlight.styleSheet.remove(),window.userActionHighlight.styleSheet=null))}function le(){window.milestoneIslandStyle==null&&(window.milestoneIslandStyle=document.createElement("style"),window.milestoneIslandStyle.textContent=`
      @keyframes milestoneSlideUp {
        from {
          opacity: 0;
          transform: translate(-50%, 20px) translateZ(0);
        }
        to {
          opacity: 1;
          transform: translate(-50%, 0) translateZ(0);
        }
      }

      @keyframes milestoneProgressSlide {
        0% { background-position: 100% 0%; }
        100% { background-position: 0% 100%; }
      }

      #milestone-island-container {
        position: fixed;
        bottom: 32px;
        left: 50%;
        transform: translateX(-50%) translateZ(0);
        z-index: 2147483648;
        pointer-events: auto;
        animation: milestoneSlideUp 0.3s ease-out forwards;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
        will-change: transform;
        isolation: isolate;
        contain: layout style;
      }

      #milestone-island-pill {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 10px 12px 10px 16px;
        background: #1c1c1c;
        border-radius: 50px;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
      }

      #milestone-island-content {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      #milestone-island-icon {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 20px;
        height: 20px;
      }

      #milestone-island-icon svg {
        width: 16px;
        height: 16px;
      }

      #milestone-island-icon img {
        width: 20px;
        height: 20px;
        object-fit: contain;
      }

      #milestone-island-text {
        color: #ffffff;
        font-size: 14px;
        font-weight: 500;
        white-space: nowrap;
        max-width: 300px;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      #milestone-island-pause-btn {
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 8px 16px;
        border-radius: 50px;
        border: 1px solid rgba(255, 255, 255, 0.4);
        background: transparent;
        color: #ffffff;
        font-size: 14px;
        font-weight: 500;
        cursor: pointer;
        transition: all 0.2s ease;
        white-space: nowrap;
        flex-shrink: 0;
      }

      #milestone-island-pause-btn:hover {
        background: rgba(255, 255, 255, 0.1);
        border-color: rgba(255, 255, 255, 0.6);
      }

      #milestone-island-pause-btn:active {
        transform: scale(0.98);
      }

      @keyframes milestoneShimmer {
        0% { transform: translateX(-100%); }
        100% { transform: translateX(100%); }
      }

      #milestone-island-pill.milestone-action-state {
        background: linear-gradient(269deg, rgba(10, 19, 23, 0.90) 3.82%, #2975D4 98.97%), #1E1E1E;
        position: relative;
        overflow: hidden;
        box-shadow: 0 6px 16px 0 rgba(0, 0, 0, 0.15), 0 8px 32px 0 rgba(0, 0, 0, 0.15);
      }

      /* Amber variant of the action-state pill, used by setMilestoneIslandActionFailed.
         The user-action (action-required) state keeps the default blue gradient above. */
      #milestone-island-pill.milestone-action-state.milestone-action-failed-state {
        background: linear-gradient(269deg, rgba(10, 19, 23, 0.90) 3.82%, #965E03 98.97%), #1E1E1E;
      }

      /* Failure copy is wider than the user-action copy, so widen the
         text track to avoid an ellipsis truncation. */
      #milestone-island-pill.milestone-action-failed-state #milestone-island-text {
        max-width: 420px;
      }

      #milestone-island-pill.milestone-action-state::after {
        content: '';
        position: absolute;
        inset: 0;
        border-radius: 50px;
        border: 2px solid transparent;
        background: radial-gradient(circle at 95% 0%, rgba(255, 255, 255, 0.4) 0%, transparent 9%) border-box;
        -webkit-mask:
          linear-gradient(#fff 0 0) padding-box,
          linear-gradient(#fff 0 0);
        -webkit-mask-composite: xor;
        mask-composite: exclude;
        pointer-events: none;
        z-index: 10;
      }

      #milestone-island-blue-overlay {
        display: none;
      }

      #milestone-island-shimmer {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.15) 50%, transparent 100%);
        border-radius: 65px;
        z-index: 2;
        animation: milestoneShimmer 2.5s ease-in-out infinite;
      }

      #milestone-island-pill.milestone-action-state #milestone-island-content {
        position: relative;
        z-index: 3;
      }

      #milestone-island-text.milestone-action-text {
        font-size: 14px;
        color: #ffffff;
        font-weight: 500;
      }

      #milestone-island-arrow-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        position: relative;
        z-index: 3;
      }

      #milestone-island-arrow-btn img {
        width: 37px;
        height: 34px;
        object-fit: contain;
      }

      #milestone-island-pill.milestone-action-state:hover #milestone-island-arrow-btn {
        display: none;
      }

      #milestone-island-minimize-btn {
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 50px;
        border: 1px solid transparent;
        background: transparent;
        color: #ffffff;
        font-size: 14px;
        font-weight: 500;
        cursor: pointer;
        white-space: nowrap;
        flex-shrink: 0;
        overflow: hidden;
        max-width: 0;
        padding: 8px 0;
        opacity: 0;
        position: relative;
        z-index: 3;
        transition: max-width 0.3s ease, padding 0.3s ease, opacity 0.2s ease, border-color 0.2s ease;
      }

      #milestone-island-pill.milestone-action-state:hover #milestone-island-minimize-btn,
      #milestone-island-pill.milestone-action-state:focus-within #milestone-island-minimize-btn {
        max-width: 120px;
        padding: 8px 16px;
        border-color: rgba(255, 255, 255, 0.4);
        opacity: 1;
      }

      #milestone-island-pill.milestone-action-state:hover,
      #milestone-island-pill.milestone-action-state:focus-within {
        padding-right: 12px !important;
      }

      #milestone-island-pill.milestone-action-state:hover #milestone-island-arrow-btn,
      #milestone-island-pill.milestone-action-state:focus-within #milestone-island-arrow-btn {
        display: none;
      }

      #milestone-island-minimize-btn:hover {
        background: rgba(255, 255, 255, 0.1);
        border-color: rgba(255, 255, 255, 0.6);
      }

      #milestone-island-minimize-btn:active {
        transform: scale(0.98);
      }

      #milestone-island-container.milestone-minimized {
        left: 36px;
        transform: none;
        animation: none;
      }

      #milestone-island-pill.milestone-minimized-pill {
        min-width: 56px;
        min-height: 56px;
        border-radius: 28px;
        padding: 0 !important;
        justify-content: center;
        gap: 0;
        cursor: pointer;
        background: linear-gradient(269deg, rgba(10, 19, 23, 0.90) 3.82%, #2975D4 98.97%), #1E1E1E;
        position: relative;
        overflow: hidden;
        box-shadow: 0 6px 16px 0 rgba(0, 0, 0, 0.15), 0 8px 32px 0 rgba(0, 0, 0, 0.15);
        transition: gap 0.3s ease, padding 0.3s ease, border-radius 0.3s ease;
      }

      #milestone-island-pill.milestone-minimized-pill::after {
        content: '';
        position: absolute;
        inset: 0;
        border-radius: 28px;
        border: 2px solid transparent;
        background: radial-gradient(circle at 95% 0%, rgba(255, 255, 255, 0.4) 0%, transparent 40%) border-box;
        -webkit-mask:
          linear-gradient(#fff 0 0) padding-box,
          linear-gradient(#fff 0 0);
        -webkit-mask-composite: xor;
        mask-composite: exclude;
        pointer-events: none;
        z-index: 10;
        transition: border-radius 0.3s ease;
      }

      #milestone-island-pill.milestone-minimized-pill #milestone-island-content {
        position: relative;
        z-index: 3;
        gap: 0;
        transition: gap 0.3s ease;
      }

      /* Truly hidden elements */
      #milestone-island-pill.milestone-minimized-pill #milestone-island-arrow-btn,
      #milestone-island-pill.milestone-minimized-pill #milestone-island-minimize-btn,
      #milestone-island-pill.milestone-minimized-pill #milestone-island-shimmer,
      #milestone-island-pill.milestone-minimized-pill #milestone-island-blue-overlay {
        display: none !important;
      }

      /* Text - hidden via max-width for smooth transition */
      #milestone-island-pill.milestone-minimized-pill #milestone-island-text {
        max-width: 0;
        overflow: hidden;
        opacity: 0;
        white-space: nowrap;
        transition: max-width 0.3s ease, opacity 0.2s ease;
      }

      #milestone-island-pill.milestone-minimized-pill #milestone-island-icon {
        width: 16px !important;
        height: 16px !important;
        flex-shrink: 0;
      }

      #milestone-island-pill.milestone-minimized-pill #milestone-island-icon svg {
        width: 16px !important;
        height: 16px !important;
      }

      /* Hover: smoothly extend pill to the right */
      #milestone-island-pill.milestone-minimized-pill:hover,
      #milestone-island-pill.milestone-minimized-pill:focus-within {
        padding: 0 12px 0 20px !important;
        justify-content: flex-start;
        gap: 12px;
        border-radius: 50px;
      }

      #milestone-island-pill.milestone-minimized-pill:hover::after,
      #milestone-island-pill.milestone-minimized-pill:focus-within::after {
        border-radius: 50px;
        background: radial-gradient(circle at 95% 0%, rgba(255, 255, 255, 0.4) 0%, transparent 9%) border-box;
      }

      #milestone-island-pill.milestone-minimized-pill:hover #milestone-island-content,
      #milestone-island-pill.milestone-minimized-pill:focus-within #milestone-island-content {
        gap: 8px;
      }

      #milestone-island-pill.milestone-minimized-pill:hover #milestone-island-text,
      #milestone-island-pill.milestone-minimized-pill:focus-within #milestone-island-text {
        max-width: 300px;
        opacity: 1;
      }

      /* Failure copy is wider than the user-action copy, so widen the
         text track when the minimized pill expands on hover/focus too. */
      #milestone-island-pill.milestone-minimized-pill.milestone-action-failed-state:hover #milestone-island-text,
      #milestone-island-pill.milestone-minimized-pill.milestone-action-failed-state:focus-within #milestone-island-text {
        max-width: 420px;
      }

      #milestone-island-pill.milestone-minimized-pill:hover #milestone-island-expand-btn,
      #milestone-island-pill.milestone-minimized-pill:focus-within #milestone-island-expand-btn {
        max-width: 120px;
        padding: 8px 16px;
        border-color: rgba(255, 255, 255, 0.4);
        opacity: 1;
      }

      #milestone-island-expand-btn {
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 50px;
        border: 1px solid transparent;
        background: transparent;
        color: #ffffff;
        font-size: 14px;
        font-weight: 500;
        cursor: pointer;
        white-space: nowrap;
        flex-shrink: 0;
        overflow: hidden;
        max-width: 0;
        padding: 8px 0;
        opacity: 0;
        position: relative;
        z-index: 3;
        transition: max-width 0.3s ease, padding 0.3s ease, opacity 0.2s ease, border-color 0.2s ease;
      }

      #milestone-island-expand-btn:hover {
        background: rgba(255, 255, 255, 0.1);
        border-color: rgba(255, 255, 255, 0.6);
      }

      #milestone-island-expand-btn:active {
        transform: scale(0.98);
      }

      /* Suppress hover expansion during drag */
      #milestone-island-pill.milestone-minimized-pill.milestone-dragging,
      #milestone-island-pill.milestone-minimized-pill.milestone-dragging:hover,
      #milestone-island-pill.milestone-minimized-pill.milestone-dragging:focus-within {
        padding: 0 !important;
        justify-content: center;
        gap: 0;
        border-radius: 28px;
        cursor: grabbing;
      }

      #milestone-island-pill.milestone-minimized-pill.milestone-dragging #milestone-island-text,
      #milestone-island-pill.milestone-minimized-pill.milestone-dragging #milestone-island-expand-btn {
        max-width: 0 !important;
        opacity: 0 !important;
      }

      #milestone-island-pill.milestone-minimized-pill {
        cursor: grab;
      }

      #milestone-island-pill.milestone-minimized-pill:active {
        cursor: grabbing;
      }

      /* Compact running state: scaled-down pill; full size on hover */
      #milestone-island-pill:not(.milestone-action-state):not(.milestone-minimized-pill) {
        gap: 0;
        padding: 6px 10px;
        transition: padding 0.3s ease, gap 0.3s ease;
      }

      #milestone-island-pill:not(.milestone-action-state):not(.milestone-minimized-pill):hover,
      #milestone-island-pill:not(.milestone-action-state):not(.milestone-minimized-pill):focus-within {
        gap: 12px;
        padding: 10px 12px 10px 16px;
      }

      #milestone-island-pill:not(.milestone-action-state):not(.milestone-minimized-pill) #milestone-island-content {
        gap: 6px;
        transition: gap 0.3s ease;
      }

      #milestone-island-pill:not(.milestone-action-state):not(.milestone-minimized-pill):hover #milestone-island-content,
      #milestone-island-pill:not(.milestone-action-state):not(.milestone-minimized-pill):focus-within #milestone-island-content {
        gap: 8px;
      }

      #milestone-island-pill:not(.milestone-action-state):not(.milestone-minimized-pill) #milestone-island-icon {
        width: 14px;
        height: 14px;
        transition: width 0.3s ease, height 0.3s ease;
      }

      #milestone-island-pill:not(.milestone-action-state):not(.milestone-minimized-pill) #milestone-island-icon svg {
        width: 12px;
        height: 12px;
      }

      #milestone-island-pill:not(.milestone-action-state):not(.milestone-minimized-pill) #milestone-island-icon img {
        width: 14px;
        height: 14px;
      }

      #milestone-island-pill:not(.milestone-action-state):not(.milestone-minimized-pill):hover #milestone-island-icon,
      #milestone-island-pill:not(.milestone-action-state):not(.milestone-minimized-pill):focus-within #milestone-island-icon {
        width: 20px;
        height: 20px;
      }

      #milestone-island-pill:not(.milestone-action-state):not(.milestone-minimized-pill):hover #milestone-island-icon svg,
      #milestone-island-pill:not(.milestone-action-state):not(.milestone-minimized-pill):focus-within #milestone-island-icon svg {
        width: 16px;
        height: 16px;
      }

      #milestone-island-pill:not(.milestone-action-state):not(.milestone-minimized-pill):hover #milestone-island-icon img,
      #milestone-island-pill:not(.milestone-action-state):not(.milestone-minimized-pill):focus-within #milestone-island-icon img {
        width: 20px;
        height: 20px;
      }

      #milestone-island-pill:not(.milestone-action-state):not(.milestone-minimized-pill) #milestone-island-text {
        font-size: 12px;
        max-width: 200px;
        transition: font-size 0.3s ease, max-width 0.3s ease;
      }

      #milestone-island-pill:not(.milestone-action-state):not(.milestone-minimized-pill):hover #milestone-island-text,
      #milestone-island-pill:not(.milestone-action-state):not(.milestone-minimized-pill):focus-within #milestone-island-text {
        font-size: 14px;
        max-width: 500px;
      }

      #milestone-island-pill:not(.milestone-action-state):not(.milestone-minimized-pill) #milestone-island-pause-btn {
        max-width: 0;
        overflow: hidden;
        opacity: 0;
        padding: 6px 0;
        border-color: transparent;
        transition: max-width 0.3s ease, padding 0.3s ease, opacity 0.2s ease, border-color 0.2s ease, background 0.2s ease;
      }

      #milestone-island-pill:not(.milestone-action-state):not(.milestone-minimized-pill):hover #milestone-island-pause-btn,
      #milestone-island-pill:not(.milestone-action-state):not(.milestone-minimized-pill):focus-within #milestone-island-pause-btn {
        max-width: 120px;
        padding: 8px 16px;
        border-color: rgba(255, 255, 255, 0.4);
        opacity: 1;
      }

      /* askUserSelect variant: permanent right-arrow, no Minimize button. The
         base action-state rules hide the arrow on hover (to reveal Minimize) —
         keep it visible here since there is no Minimize. */
      #milestone-island-pill.milestone-ask-user-select #milestone-island-arrow-btn,
      #milestone-island-pill.milestone-ask-user-select:hover #milestone-island-arrow-btn,
      #milestone-island-pill.milestone-ask-user-select:focus-within #milestone-island-arrow-btn {
        display: inline-flex !important;
      }
    `,document.head.appendChild(window.milestoneIslandStyle))}function oe(t,e){if(window.milestoneIsland!=null){try{document.body.removeChild(window.milestoneIsland)}catch{}window.milestoneIsland=null}window.milestoneIsland=document.createElement("div"),window.milestoneIsland.id="milestone-island-container";const n=document.createElement("div");n.id="milestone-island-pill";const i=document.createElement("div");if(i.id="milestone-island-icon",e){const a=document.createElement("img");a.src=e,a.alt="milestone icon",a.style.width="20px",a.style.height="20px",a.style.objectFit="contain",i.appendChild(a)}else i.innerHTML=`
        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"
                fill="url(#starGradient)" stroke="url(#starGradient)" stroke-width="1"/>
          <defs>
            <linearGradient id="starGradient" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#9432FC"/>
              <stop offset="50%" stop-color="#0CBDFC"/>
              <stop offset="100%" stop-color="#695EFC"/>
            </linearGradient>
          </defs>
        </svg>
      `;const l=document.createElement("span");l.id="milestone-island-text",l.textContent=t;const s=document.createElement("div");s.id="milestone-island-content",s.appendChild(i),s.appendChild(l);const o=document.createElement("button");o.id="milestone-island-pause-btn",o.title="Pause",o.textContent="Pause",o.addEventListener("click",()=>{chrome.runtime.sendMessage({type:"MILESTONE_ISLAND_PAUSE_ACTION"})}),n.appendChild(s),n.appendChild(o),window.milestoneIsland.appendChild(n),document.body.appendChild(window.milestoneIsland)}function Ee(t){if(window.milestoneIsland==null)return;const e=window.milestoneIsland.querySelector("#milestone-island-text");e!=null&&(e.textContent=t)}function se(){if(window.milestoneIsland!=null){try{document.body.removeChild(window.milestoneIsland)}catch{}window.milestoneIsland=null}if(window.milestoneIslandStyle!=null){try{document.head.removeChild(window.milestoneIslandStyle)}catch{}window.milestoneIslandStyle=null}window._milestoneIslandMinimized=!1}function Le(){const t=document.getElementById("milestone-island-container");t!=null&&(t.style.display="none",t.style.pointerEvents="none")}function Be(t){F(t||"Please complete action to continue");const e=document.getElementById("milestone-island-pill");e!=null&&e.classList.remove("milestone-action-failed-state");const n=document.getElementById("milestone-island-icon");n!=null&&(n.style.width="",n.style.height="");const i=document.getElementById("milestone-island-arrow-btn");i!=null&&i.remove();const l=document.getElementById("milestone-island-pill");if(l!=null&&document.getElementById("milestone-island-minimize-btn")==null){l.style.paddingRight="";const s=document.createElement("button");s.id="milestone-island-minimize-btn",s.textContent="Minimize",s.setAttribute("aria-label","Minimize automation island"),s.addEventListener("click",o=>{o.stopPropagation(),P()}),l.appendChild(s)}}function Ae(t){F(t||"Please complete action to continue");const e=document.getElementById("milestone-island-pill");e!=null&&(e.classList.remove("milestone-action-failed-state"),e.classList.add("milestone-ask-user-select"),e.style.paddingRight="");const n=document.getElementById("milestone-island-icon");n!=null&&(n.style.width="",n.style.height="");const i=document.getElementById("milestone-island-minimize-btn");if(i!=null&&i.remove(),e!=null&&document.getElementById("milestone-island-arrow-btn")==null){const l=document.createElement("div");l.id="milestone-island-arrow-btn";const s=document.createElement("img");s.src=chrome.runtime.getURL("arrow-right-white.gif"),s.alt="",s.width=37,s.height=34,s.setAttribute("aria-hidden","true"),l.appendChild(s),e.appendChild(l)}}function ke(t){F(t||"Please complete action to continue");const e=document.getElementById("milestone-island-pill");e!=null&&e.classList.add("milestone-action-failed-state");const n=document.getElementById("milestone-island-icon");n!=null&&(n.style.width="24px",n.style.height="24px",n.innerHTML='<svg width="24" height="24" viewBox="0 0 24 24" fill="white" xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" clip-rule="evenodd" d="M10.29 2.86a2 2 0 013.42 0l8.69 14.99c.81 1.4-.18 3.15-1.71 3.15H3.31c-1.53 0-2.52-1.75-1.71-3.15L10.29 2.86zM12 6c-.55 0-1 .45-1 1v6c0 .55.45 1 1 1s1-.45 1-1V7c0-.55-.45-1-1-1zm0 10a1.25 1.25 0 100 2.5 1.25 1.25 0 000-2.5z"/></svg>');const i=document.getElementById("milestone-island-content");if(i!=null&&document.getElementById("milestone-island-arrow-btn")==null){const s=document.createElement("div");s.id="milestone-island-arrow-btn";const o=document.createElement("img");o.src=chrome.runtime.getURL("arrow-right-white.gif"),o.alt="",o.width=37,o.height=34,o.setAttribute("aria-hidden","true"),s.appendChild(o),i.appendChild(s)}const l=document.getElementById("milestone-island-pill");if(l!=null&&document.getElementById("milestone-island-minimize-btn")==null){l.style.paddingRight="6px";const s=document.createElement("button");s.id="milestone-island-minimize-btn",s.textContent="Minimize",s.setAttribute("aria-label","Minimize automation island"),s.addEventListener("click",o=>{o.stopPropagation(),P()}),l.appendChild(s)}}function F(t){const e=document.getElementById("milestone-island-container");if(e==null)return;e.style.display="block",e.style.pointerEvents="auto";const n=document.getElementById("milestone-island-pill");if(n==null)return;if(n.classList.add("milestone-action-state"),document.getElementById("milestone-island-blue-overlay")==null){const o=document.createElement("div");o.id="milestone-island-blue-overlay",n.insertBefore(o,n.firstChild)}if(document.getElementById("milestone-island-shimmer")==null){const o=document.createElement("div");o.id="milestone-island-shimmer",n.insertBefore(o,n.firstChild!=null?n.firstChild.nextSibling:null)}const i=document.getElementById("milestone-island-icon");i!=null&&(i.innerHTML='<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M14.2719 6.15093C11.1404 3.93379 7.45282 2.47094 3.00329 1.66332C2.62996 1.59475 2.24901 1.71664 1.98234 1.98331C1.71568 2.24998 1.59377 2.63093 1.66234 3.00426C2.46996 7.45378 3.93282 11.1414 6.14996 14.2728C6.3633 14.5776 6.71377 14.7528 7.07949 14.7528C7.15568 14.7528 7.22424 14.7528 7.30044 14.73C7.74234 14.6386 8.10044 14.3033 8.19949 13.8614L8.65664 11.8347L11.2243 14.4023C11.6662 14.8443 12.3976 14.8443 12.8395 14.4023L14.3938 12.8481C14.8357 12.4062 14.8357 11.6747 14.3938 11.2328L11.8262 8.66521L13.8528 8.20808C14.2947 8.10903 14.6376 7.75854 14.7214 7.30902C14.8052 6.86711 14.63 6.4176 14.2642 6.15856L14.2719 6.15093Z" fill="white"/></svg>');const l=document.getElementById("milestone-island-text");l!=null&&(l.textContent=t,l.classList.add("milestone-action-text"));const s=document.getElementById("milestone-island-pause-btn");s!=null&&(s.style.display="none"),window._milestoneIslandMinimized===!0&&P()}function ae(t){const e=window.innerWidth,n=window.innerHeight,i=56,l=36,s=32;switch(t){case"bottom-right":return{left:e-l-i,top:n-s-i};case"top-left":return{left:l,top:s};case"top-right":return{left:e-l-i,top:s};default:return{left:l,top:n-s-i}}}function G(t,e,n){const i=ae(e),l=e==="bottom-right"||e==="top-right",s=e==="top-left"||e==="top-right",o=36,a=32,r=()=>{t.style.transition="",t.style.left=l?"auto":o+"px",t.style.right=l?o+"px":"",t.style.top=s?a+"px":"",t.style.bottom=s?"auto":a+"px",t.style.transform="none"};if(n){t.style.transition="left 0.3s ease, top 0.3s ease",t.style.left=i.left+"px",t.style.top=i.top+"px",t.style.bottom="auto",t.style.right="",t.style.transform="none";const u=()=>{t.removeEventListener("transitionend",u),r()};t.addEventListener("transitionend",u)}else r();const p=document.getElementById("milestone-island-pill");p!=null&&(l?p.classList.add("milestone-right-corner"):p.classList.remove("milestone-right-corner"))}function P(){const t=document.getElementById("milestone-island-container"),e=document.getElementById("milestone-island-pill");if(!(t==null||e==null)){if(window._milestoneIslandMinimized=!0,t.classList.add("milestone-minimized"),e.classList.add("milestone-minimized-pill"),window._milestoneCorner==null&&(window._milestoneCorner="bottom-left"),G(t,window._milestoneCorner,!1),document.getElementById("milestone-island-expand-btn")==null){const n=document.createElement("button");n.id="milestone-island-expand-btn",n.textContent="Expand",n.addEventListener("click",i=>{i.stopPropagation(),re()}),e.appendChild(n)}window._milestoneDragHandler==null&&(window._milestoneDragHandler=n=>{if(n.target instanceof HTMLElement&&n.target.closest("#milestone-island-expand-btn")!=null)return;n.preventDefault();let i=!1,l=n.clientX,s=n.clientY;const o=document.getElementById("milestone-island-container"),a=document.getElementById("milestone-island-pill");if(o==null||a==null)return;const r=o.getBoundingClientRect();let p=r.left,u=r.top;const y=n.clientX-r.left,f=n.clientY-r.top,b=h=>{let g=h.clientX-l,x=h.clientY-s;if(!i&&(Math.abs(g)>5||Math.abs(x)>5)){i=!0,a.classList.add("milestone-dragging"),p=h.clientX-y,u=h.clientY-f,l=h.clientX,s=h.clientY,g=0,x=0,o.style.transition="none",o.style.left=p+"px",o.style.top=u+"px",o.style.bottom="auto",o.style.right="auto";return}i&&(o.style.left=p+g*1.6+"px",o.style.top=u+x*1.6+"px",o.style.bottom="auto",o.style.right="auto")},c=()=>{if(document.removeEventListener("mousemove",b),document.removeEventListener("mouseup",c),a!=null&&a.classList.remove("milestone-dragging"),!i)return;const h=window.innerWidth,g=window.innerHeight,x=o.getBoundingClientRect(),v=x.left+x.width/2,w=x.top+x.height/2,z=v>h/2,C=w>g/2;let I;C&&!z?I="bottom-left":C&&z?I="bottom-right":!C&&!z?I="top-left":I="top-right",window._milestoneCorner=I,G(o,I,!0)};document.addEventListener("mousemove",b),document.addEventListener("mouseup",c)}),e.addEventListener("mousedown",window._milestoneDragHandler),window._milestoneResizeHandler==null&&(window._milestoneResizeHandler=()=>{if(window._milestoneIslandMinimized===!0&&window._milestoneCorner!=null){const n=document.getElementById("milestone-island-container");n!=null&&G(n,window._milestoneCorner,!1)}},window.addEventListener("resize",window._milestoneResizeHandler))}}function re(){const t=document.getElementById("milestone-island-container"),e=document.getElementById("milestone-island-pill");if(t==null||e==null)return;window._milestoneIslandMinimized=!1,t.classList.remove("milestone-minimized"),e.classList.remove("milestone-minimized-pill"),e.classList.remove("milestone-dragging"),e.classList.remove("milestone-right-corner"),window._milestoneDragHandler!=null&&e.removeEventListener("mousedown",window._milestoneDragHandler),t.style.left="",t.style.top="",t.style.bottom="",t.style.right="",t.style.transition="",t.style.transform="",t.style.animation="none";const n=document.getElementById("milestone-island-expand-btn");n!=null&&n.remove()}function Re(t,e){const n=document.getElementById("milestone-island-container");if(n!=null){n.style.display="block",n.style.pointerEvents="auto",n.classList.remove("milestone-minimized"),n.style.left="",n.style.top="",n.style.bottom="",n.style.right="",n.style.transition="",n.style.transform="";const i=document.getElementById("milestone-island-pill");if(i!=null){i.classList.remove("milestone-action-state"),i.classList.remove("milestone-action-failed-state"),i.classList.remove("milestone-ask-user-select"),i.classList.remove("milestone-minimized-pill"),i.classList.remove("milestone-dragging"),i.classList.remove("milestone-right-corner"),i.style.padding="",i.style.paddingRight="",i.style.borderRadius="50px";const a=document.getElementById("milestone-island-icon");a!=null&&(a.style.width="",a.style.height=""),window._milestoneDragHandler!=null&&i.removeEventListener("mousedown",window._milestoneDragHandler);const r=document.getElementById("milestone-island-blue-overlay");r!=null&&r.remove();const p=document.getElementById("milestone-island-shimmer");p!=null&&p.remove();const u=document.getElementById("milestone-island-arrow-btn");u!=null&&u.remove();const y=document.getElementById("milestone-island-minimize-btn");y!=null&&y.remove();const f=document.getElementById("milestone-island-expand-btn");f!=null&&f.remove()}const l=document.getElementById("milestone-island-icon");if(l!=null)if(e){l.innerHTML="";const a=document.createElement("img");a.src=e,a.alt="milestone icon",a.style.width="20px",a.style.height="20px",a.style.objectFit="contain",l.appendChild(a)}else l.innerHTML='<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" fill="url(#starGradient)" stroke="url(#starGradient)" stroke-width="1"/><defs><linearGradient id="starGradient" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#9432FC"/><stop offset="50%" stop-color="#0CBDFC"/><stop offset="100%" stop-color="#695EFC"/></linearGradient></defs></svg>';const s=document.getElementById("milestone-island-text");s!=null&&(s.classList.remove("milestone-action-text"),t!=null&&(s.textContent=t));const o=document.getElementById("milestone-island-pause-btn");if(o!=null&&(o.style.display="flex"),window._milestoneRestoreHandler!=null){const a=document.getElementById("milestone-island-pill");a!=null&&a.removeEventListener("click",window._milestoneRestoreHandler),window._milestoneRestoreHandler=null}}else t!=null&&(le(),oe(t,e))}function d(t){var n,i;const e=((n=window.milestoneIsland)==null?void 0:n.isConnected)===!0?window.milestoneIsland:null;return t==="milestone-island-container"?e??document.getElementById(t):((i=e==null?void 0:e.shadowRoot)==null?void 0:i.getElementById(t))??null}function j(){var n,i,l,s,o,a;(n=d("milestone-island-arrow-btn"))==null||n.remove(),(i=d("milestone-island-pause-btn"))==null||i.remove(),(l=d("milestone-island-continue-btn"))==null||l.remove(),(s=d("milestone-island-minimize-btn"))==null||s.remove(),(o=d("milestone-island-control-status"))==null||o.remove(),(a=d("milestone-island-expand-btn"))==null||a.remove();const t=d("milestone-island-pill");t==null||t.classList.remove("milestone-action-failed-state","milestone-ask-user-select"),t!=null&&(t.style.paddingRight="",delete t.dataset.expandLabel);const e=d("milestone-island-icon");e!=null&&(e.style.width="",e.style.height="")}function de(t){const e=d("milestone-island-pill");if(e==null)return;let n=d("milestone-island-control-status");n==null&&(n=document.createElement("span"),n.id="milestone-island-control-status",n.setAttribute("role","status"),n.setAttribute("aria-live","polite"),e.appendChild(n)),n.textContent=t}function Se(t,e){t.dataset.expandLabel=e.expandLabel,t.style.paddingRight="";const n=document.createElement("button");n.id="milestone-island-minimize-btn",n.innerHTML='<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M6 2v4H2M10 14v-4h4M2.5 6.5 6 3m4 10 3.5-3.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',n.title=e.minimizeLabel,n.setAttribute("aria-label",e.minimizeLabel),n.addEventListener("click",i=>{i.stopPropagation(),i.isTrusted&&ue()}),t.appendChild(n)}function Z(t,e){t!=null&&(e==null?void 0:e.minimizeLabel)!=null&&e.minimizeLabel!==""&&Se(t,e)}function me(t,e){var i;if((i=d("milestone-island-pause-btn"))==null||i.remove(),(e==null?void 0:e.pauseLabel)==null||e.pauseLabel==="")return;const n=document.createElement("button");n.id="milestone-island-pause-btn",n.type="button",n.textContent=e.pauseLabel,n.addEventListener("click",async l=>{if(l.stopPropagation(),!l.isTrusted||n.disabled)return;const s=window.milestoneIsland;n.disabled=!0;try{if(e.pauseIdentity==null){await chrome.runtime.sendMessage({type:"MILESTONE_ISLAND_PAUSE_ACTION"});return}const o=await chrome.runtime.sendMessage({type:"MILESTONE_ISLAND_PAUSE_ACTION",payload:e.pauseIdentity}),a=Te(o);if(a!=null){if(window.milestoneIsland!==s||!n.isConnected)return;pe(e.pausedMessage??e.pauseLabel,{...e,pauseIdentity:void 0,resumeIdentity:a});return}}catch(o){console.warn("[MilestoneIsland] Failed to send the pause request",o)}window.milestoneIsland!==s||!n.isConnected||(n.disabled=!1,de(e.pauseErrorLabel??""))}),t.appendChild(n)}function Te(t){if(typeof t!="object"||t==null||!("ok"in t)||t.ok!==!0||!("resumeIdentity"in t)||typeof t.resumeIdentity!="object"||t.resumeIdentity==null)return null;const e=t.resumeIdentity;return"automationId"in e&&typeof e.automationId=="string"&&e.automationId!==""&&"epoch"in e&&typeof e.epoch=="string"&&e.epoch!==""&&"promptId"in e&&typeof e.promptId=="string"&&e.promptId!==""&&"promptRevision"in e&&typeof e.promptRevision=="number"&&Number.isSafeInteger(e.promptRevision)&&e.promptRevision>0?{automationId:e.automationId,epoch:e.epoch,promptId:e.promptId,promptRevision:e.promptRevision}:null}function X(){window.milestoneIslandStyle==null&&(window.milestoneIslandStyle=document.createElement("style"),window.milestoneIslandStyle.textContent=`
      @keyframes milestoneSlideUp {
        from {
          opacity: 0;
          transform: translate(-50%, 20px) translateZ(0);
        }
        to {
          opacity: 1;
          transform: translate(-50%, 0) translateZ(0);
        }
      }

      @keyframes milestoneProgressSlide {
        0% { background-position: 100% 0%; }
        100% { background-position: 0% 100%; }
      }

      :host {
        all: initial;
        position: fixed;
        bottom: 32px;
        left: 50%;
        transform: translateX(-50%) translateZ(0);
        z-index: 2147483648;
        pointer-events: auto;
        animation: milestoneSlideUp 0.3s ease-out forwards;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
        will-change: transform;
        isolation: isolate;
        contain: layout style;
      }

      #milestone-island-pill {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 10px 12px 10px 16px;
        background: #1c1c1c;
        border-radius: 50px;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
      }

      #milestone-island-content {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      #milestone-island-icon {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 20px;
        height: 20px;
      }

      #milestone-island-icon svg {
        width: 16px;
        height: 16px;
      }

      #milestone-island-icon img {
        width: 20px;
        height: 20px;
        object-fit: contain;
      }

      #milestone-island-text {
        color: #ffffff;
        font-size: 14px;
        font-weight: 500;
        white-space: nowrap;
        max-width: 300px;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      #milestone-island-pause-btn {
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 8px 16px;
        border-radius: 50px;
        border: 1px solid rgba(255, 255, 255, 0.4);
        background: transparent;
        color: #ffffff;
        font-size: 14px;
        font-weight: 500;
        cursor: pointer;
        transition: all 0.2s ease;
        white-space: nowrap;
        flex-shrink: 0;
      }

      #milestone-island-pause-btn:hover {
        background: rgba(255, 255, 255, 0.1);
        border-color: rgba(255, 255, 255, 0.6);
      }

      #milestone-island-pause-btn:active {
        transform: scale(0.98);
      }

      @keyframes milestoneShimmer {
        0% { transform: translateX(-100%); }
        100% { transform: translateX(100%); }
      }

      #milestone-island-pill.milestone-action-state {
        background: linear-gradient(269deg, rgba(10, 19, 23, 0.90) 3.82%, #2975D4 98.97%), #1E1E1E;
        position: relative;
        overflow: hidden;
        box-shadow: 0 6px 16px 0 rgba(0, 0, 0, 0.15), 0 8px 32px 0 rgba(0, 0, 0, 0.15);
      }

      /* Amber variant of the action-state pill, used by setMilestoneIslandActionFailed.
         The user-action (action-required) state keeps the default blue gradient above. */
      #milestone-island-pill.milestone-action-state.milestone-action-failed-state {
        background: linear-gradient(269deg, rgba(10, 19, 23, 0.90) 3.82%, #965E03 98.97%), #1E1E1E;
      }

      /* Failure copy is wider than the user-action copy, so widen the
         text track to avoid an ellipsis truncation. */
      #milestone-island-pill.milestone-action-failed-state #milestone-island-text {
        max-width: 420px;
      }

      #milestone-island-pill.milestone-action-state::after {
        content: '';
        position: absolute;
        inset: 0;
        border-radius: 50px;
        border: 2px solid transparent;
        background: radial-gradient(circle at 95% 0%, rgba(255, 255, 255, 0.4) 0%, transparent 9%) border-box;
        -webkit-mask:
          linear-gradient(#fff 0 0) padding-box,
          linear-gradient(#fff 0 0);
        -webkit-mask-composite: xor;
        mask-composite: exclude;
        pointer-events: none;
        z-index: 10;
      }

      #milestone-island-blue-overlay {
        display: none;
      }

      #milestone-island-shimmer {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.15) 50%, transparent 100%);
        border-radius: 65px;
        z-index: 2;
        animation: milestoneShimmer 2.5s ease-in-out infinite;
      }

      #milestone-island-pill.milestone-action-state #milestone-island-content {
        position: relative;
        z-index: 3;
      }

      #milestone-island-text.milestone-action-text {
        font-size: 14px;
        color: #ffffff;
        font-weight: 500;
      }

      #milestone-island-arrow-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        position: relative;
        z-index: 3;
      }

      #milestone-island-arrow-btn img {
        width: 37px;
        height: 34px;
        object-fit: contain;
      }

      #milestone-island-pill.milestone-action-state:hover #milestone-island-arrow-btn {
        display: none;
      }

      #milestone-island-minimize-btn {
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 50px;
        border: 1px solid transparent;
        background: transparent;
        color: #ffffff;
        font-size: 14px;
        font-weight: 500;
        cursor: pointer;
        white-space: nowrap;
        flex-shrink: 0;
        overflow: hidden;
        max-width: 0;
        padding: 8px 0;
        opacity: 0;
        position: relative;
        z-index: 3;
        transition: max-width 0.3s ease, padding 0.3s ease, opacity 0.2s ease, border-color 0.2s ease;
      }

      #milestone-island-continue-btn {
        position: relative;
        z-index: 3;
        padding: 8px 16px;
        border: 1px solid rgba(255, 255, 255, 0.4);
        border-radius: 50px;
        color: #ffffff;
        background: transparent;
        font-size: 14px;
        font-weight: 500;
        cursor: pointer;
        transition: all 0.2s ease;
        white-space: nowrap;
      }

      #milestone-island-continue-btn:hover {
        background: rgba(255, 255, 255, 0.1);
        border-color: rgba(255, 255, 255, 0.6);
      }

      #milestone-island-control-status {
        position: relative;
        z-index: 3;
        color: #ffffff;
        font-size: 12px;
        font-weight: 600;
        white-space: nowrap;
      }

      #milestone-island-control-status:empty {
        display: none;
      }

      #milestone-island-pill.milestone-action-state:hover #milestone-island-minimize-btn,
      #milestone-island-pill.milestone-action-state:focus-within #milestone-island-minimize-btn {
        max-width: 120px;
        padding: 8px 16px;
        border-color: rgba(255, 255, 255, 0.4);
        opacity: 1;
      }

      #milestone-island-pill.milestone-action-state:hover,
      #milestone-island-pill.milestone-action-state:focus-within {
        padding-right: 12px !important;
      }

      #milestone-island-pill.milestone-action-state:hover #milestone-island-arrow-btn,
      #milestone-island-pill.milestone-action-state:focus-within #milestone-island-arrow-btn {
        display: none;
      }

      #milestone-island-minimize-btn:hover {
        background: rgba(255, 255, 255, 0.1);
        border-color: rgba(255, 255, 255, 0.6);
      }

      #milestone-island-minimize-btn:active {
        transform: scale(0.98);
      }

      :host(.milestone-minimized) {
        left: 36px;
        transform: none;
        animation: none;
      }

      #milestone-island-pill.milestone-minimized-pill {
        min-width: 56px;
        min-height: 56px;
        border-radius: 28px;
        padding: 0 !important;
        justify-content: center;
        gap: 0;
        cursor: pointer;
        background: linear-gradient(269deg, rgba(10, 19, 23, 0.90) 3.82%, #2975D4 98.97%), #1E1E1E;
        position: relative;
        overflow: hidden;
        box-shadow: 0 6px 16px 0 rgba(0, 0, 0, 0.15), 0 8px 32px 0 rgba(0, 0, 0, 0.15);
        transition: gap 0.3s ease, padding 0.3s ease, border-radius 0.3s ease;
      }

      #milestone-island-pill.milestone-minimized-pill::after {
        content: '';
        position: absolute;
        inset: 0;
        border-radius: 28px;
        border: 2px solid transparent;
        background: radial-gradient(circle at 95% 0%, rgba(255, 255, 255, 0.4) 0%, transparent 40%) border-box;
        -webkit-mask:
          linear-gradient(#fff 0 0) padding-box,
          linear-gradient(#fff 0 0);
        -webkit-mask-composite: xor;
        mask-composite: exclude;
        pointer-events: none;
        z-index: 10;
        transition: border-radius 0.3s ease;
      }

      #milestone-island-pill.milestone-minimized-pill #milestone-island-content {
        position: relative;
        z-index: 3;
        gap: 0;
        transition: gap 0.3s ease;
      }

      /* Truly hidden elements */
      #milestone-island-pill.milestone-minimized-pill #milestone-island-arrow-btn,
      #milestone-island-pill.milestone-minimized-pill #milestone-island-continue-btn,
      #milestone-island-pill.milestone-minimized-pill #milestone-island-minimize-btn,
      #milestone-island-pill.milestone-minimized-pill #milestone-island-shimmer,
      #milestone-island-pill.milestone-minimized-pill #milestone-island-blue-overlay {
        display: none !important;
      }

      /* Text - hidden via max-width for smooth transition */
      #milestone-island-pill.milestone-minimized-pill #milestone-island-text {
        max-width: 0;
        overflow: hidden;
        opacity: 0;
        white-space: nowrap;
        transition: max-width 0.3s ease, opacity 0.2s ease;
      }

      #milestone-island-pill.milestone-minimized-pill #milestone-island-icon {
        width: 16px !important;
        height: 16px !important;
        flex-shrink: 0;
      }

      #milestone-island-pill.milestone-minimized-pill #milestone-island-icon svg {
        width: 16px !important;
        height: 16px !important;
      }

      /* Hover: smoothly extend pill to the right */
      #milestone-island-pill.milestone-minimized-pill:hover,
      #milestone-island-pill.milestone-minimized-pill:focus-within {
        padding: 0 12px 0 20px !important;
        justify-content: flex-start;
        gap: 12px;
        border-radius: 50px;
      }

      #milestone-island-pill.milestone-minimized-pill:hover::after,
      #milestone-island-pill.milestone-minimized-pill:focus-within::after {
        border-radius: 50px;
        background: radial-gradient(circle at 95% 0%, rgba(255, 255, 255, 0.4) 0%, transparent 9%) border-box;
      }

      #milestone-island-pill.milestone-minimized-pill:hover #milestone-island-content,
      #milestone-island-pill.milestone-minimized-pill:focus-within #milestone-island-content {
        gap: 8px;
      }

      #milestone-island-pill.milestone-minimized-pill:hover #milestone-island-text,
      #milestone-island-pill.milestone-minimized-pill:focus-within #milestone-island-text {
        max-width: 300px;
        opacity: 1;
      }

      /* Failure copy is wider than the user-action copy, so widen the
         text track when the minimized pill expands on hover/focus too. */
      #milestone-island-pill.milestone-minimized-pill.milestone-action-failed-state:hover #milestone-island-text,
      #milestone-island-pill.milestone-minimized-pill.milestone-action-failed-state:focus-within #milestone-island-text {
        max-width: 420px;
      }

      #milestone-island-pill.milestone-minimized-pill:hover #milestone-island-expand-btn,
      #milestone-island-pill.milestone-minimized-pill:focus-within #milestone-island-expand-btn {
        max-width: 120px;
        padding: 8px 16px;
        border-color: rgba(255, 255, 255, 0.4);
        opacity: 1;
      }

      #milestone-island-expand-btn {
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 50px;
        border: 1px solid transparent;
        background: transparent;
        color: #ffffff;
        font-size: 14px;
        font-weight: 500;
        cursor: pointer;
        white-space: nowrap;
        flex-shrink: 0;
        overflow: hidden;
        max-width: 0;
        padding: 8px 0;
        opacity: 0;
        position: relative;
        z-index: 3;
        transition: max-width 0.3s ease, padding 0.3s ease, opacity 0.2s ease, border-color 0.2s ease;
      }

      #milestone-island-expand-btn:hover {
        background: rgba(255, 255, 255, 0.1);
        border-color: rgba(255, 255, 255, 0.6);
      }

      #milestone-island-expand-btn svg {
        width: 16px;
        height: 16px;
      }

      #milestone-island-expand-btn:active {
        transform: scale(0.98);
      }

      /* Suppress hover expansion during drag */
      #milestone-island-pill.milestone-minimized-pill.milestone-dragging,
      #milestone-island-pill.milestone-minimized-pill.milestone-dragging:hover,
      #milestone-island-pill.milestone-minimized-pill.milestone-dragging:focus-within {
        padding: 0 !important;
        justify-content: center;
        gap: 0;
        border-radius: 28px;
        cursor: grabbing;
      }

      #milestone-island-pill.milestone-minimized-pill.milestone-dragging #milestone-island-text,
      #milestone-island-pill.milestone-minimized-pill.milestone-dragging #milestone-island-expand-btn {
        max-width: 0 !important;
        opacity: 0 !important;
      }

      #milestone-island-pill.milestone-minimized-pill {
        cursor: grab;
      }

      #milestone-island-pill.milestone-minimized-pill:active {
        cursor: grabbing;
      }

      /* Compact running state: scaled-down pill; full size on hover */
      #milestone-island-pill:not(.milestone-action-state):not(.milestone-minimized-pill) {
        gap: 0;
        padding: 6px 10px;
        transition: padding 0.3s ease, gap 0.3s ease;
      }

      #milestone-island-pill:not(.milestone-action-state):not(.milestone-minimized-pill):hover,
      #milestone-island-pill:not(.milestone-action-state):not(.milestone-minimized-pill):focus-within {
        gap: 12px;
        padding: 10px 12px 10px 16px;
      }

      #milestone-island-pill:not(.milestone-action-state):not(.milestone-minimized-pill) #milestone-island-content {
        gap: 6px;
        transition: gap 0.3s ease;
      }

      #milestone-island-pill:not(.milestone-action-state):not(.milestone-minimized-pill):hover #milestone-island-content,
      #milestone-island-pill:not(.milestone-action-state):not(.milestone-minimized-pill):focus-within #milestone-island-content {
        gap: 8px;
      }

      #milestone-island-pill:not(.milestone-action-state):not(.milestone-minimized-pill) #milestone-island-icon {
        width: 14px;
        height: 14px;
        transition: width 0.3s ease, height 0.3s ease;
      }

      #milestone-island-pill:not(.milestone-action-state):not(.milestone-minimized-pill) #milestone-island-icon svg {
        width: 12px;
        height: 12px;
      }

      #milestone-island-pill:not(.milestone-action-state):not(.milestone-minimized-pill) #milestone-island-icon img {
        width: 14px;
        height: 14px;
      }

      #milestone-island-pill:not(.milestone-action-state):not(.milestone-minimized-pill):hover #milestone-island-icon,
      #milestone-island-pill:not(.milestone-action-state):not(.milestone-minimized-pill):focus-within #milestone-island-icon {
        width: 20px;
        height: 20px;
      }

      #milestone-island-pill:not(.milestone-action-state):not(.milestone-minimized-pill):hover #milestone-island-icon svg,
      #milestone-island-pill:not(.milestone-action-state):not(.milestone-minimized-pill):focus-within #milestone-island-icon svg {
        width: 16px;
        height: 16px;
      }

      #milestone-island-pill:not(.milestone-action-state):not(.milestone-minimized-pill):hover #milestone-island-icon img,
      #milestone-island-pill:not(.milestone-action-state):not(.milestone-minimized-pill):focus-within #milestone-island-icon img {
        width: 20px;
        height: 20px;
      }

      #milestone-island-pill:not(.milestone-action-state):not(.milestone-minimized-pill) #milestone-island-text {
        font-size: 12px;
        max-width: 200px;
        transition: font-size 0.3s ease, max-width 0.3s ease;
      }

      #milestone-island-pill:not(.milestone-action-state):not(.milestone-minimized-pill):hover #milestone-island-text,
      #milestone-island-pill:not(.milestone-action-state):not(.milestone-minimized-pill):focus-within #milestone-island-text {
        font-size: 14px;
        max-width: 500px;
      }

      #milestone-island-pill:not(.milestone-action-state):not(.milestone-minimized-pill) #milestone-island-pause-btn {
        max-width: 0;
        overflow: hidden;
        opacity: 0;
        padding: 6px 0;
        border-color: transparent;
        transition: max-width 0.3s ease, padding 0.3s ease, opacity 0.2s ease, border-color 0.2s ease, background 0.2s ease;
      }

      #milestone-island-pill:not(.milestone-action-state):not(.milestone-minimized-pill):hover #milestone-island-pause-btn,
      #milestone-island-pill:not(.milestone-action-state):not(.milestone-minimized-pill):focus-within #milestone-island-pause-btn {
        max-width: 120px;
        padding: 8px 16px;
        border-color: rgba(255, 255, 255, 0.4);
        opacity: 1;
      }

      /* Keep the directional cue visible while exposing the separate
         minimize control on hover or keyboard focus. */
      #milestone-island-pill.milestone-ask-user-select #milestone-island-arrow-btn,
      #milestone-island-pill.milestone-ask-user-select:hover #milestone-island-arrow-btn,
      #milestone-island-pill.milestone-ask-user-select:focus-within #milestone-island-arrow-btn {
        display: inline-flex !important;
      }

      @media (prefers-reduced-motion: reduce) {
        *, *::before, *::after {
          animation-duration: 0.01ms !important;
          animation-iteration-count: 1 !important;
          transition-duration: 0.01ms !important;
        }
      }
    `)}function ce(t,e,n){if(window.milestoneIsland!=null){try{document.body.removeChild(window.milestoneIsland)}catch{}window.milestoneIsland=null}window.milestoneIsland=document.createElement("div"),window.milestoneIsland.id="milestone-island-container";const i=window.milestoneIsland.attachShadow({mode:"open"});X(),window.milestoneIslandStyle!=null&&i.appendChild(window.milestoneIslandStyle);const l=document.createElement("div");l.id="milestone-island-pill";const s=document.createElement("div");if(s.id="milestone-island-icon",e){const r=document.createElement("img");r.src=e,r.alt="",r.setAttribute("aria-hidden","true"),r.style.width="20px",r.style.height="20px",r.style.objectFit="contain",s.appendChild(r)}else s.innerHTML=`
        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"
                fill="url(#starGradient)" stroke="url(#starGradient)" stroke-width="1"/>
          <defs>
            <linearGradient id="starGradient" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#9432FC"/>
              <stop offset="50%" stop-color="#0CBDFC"/>
              <stop offset="100%" stop-color="#695EFC"/>
            </linearGradient>
          </defs>
        </svg>
      `;const o=document.createElement("span");o.id="milestone-island-text",o.setAttribute("role","status"),o.setAttribute("aria-live","polite"),o.textContent=t;const a=document.createElement("div");a.id="milestone-island-content",a.appendChild(s),a.appendChild(o),l.appendChild(a),me(l,n),i.appendChild(l),document.body.appendChild(window.milestoneIsland)}function Oe(t){if(window.milestoneIsland==null)return;const e=d("milestone-island-text");e!=null&&(e.textContent=t)}function He(){if(window.milestoneIsland!=null){try{document.body.removeChild(window.milestoneIsland)}catch{}window.milestoneIsland=null}window.milestoneIslandStyle!=null&&(window.milestoneIslandStyle.remove(),window.milestoneIslandStyle=null),window._milestoneIslandMinimized=!1}function De(){const t=d("milestone-island-container");t!=null&&(t.style.display="none",t.style.pointerEvents="none")}function pe(t,e){j(),W(t??"",e==null?void 0:e.milestoneLabel,e==null?void 0:e.currentMilestoneLabel);const n=d("milestone-island-pill");if(n!=null&&(e==null?void 0:e.continueLabel)!=null&&e.resumeIdentity!=null){const i=document.createElement("button");i.id="milestone-island-continue-btn",i.textContent=e.continueLabel,i.addEventListener("click",async l=>{if(l.stopPropagation(),!l.isTrusted||i.disabled)return;const s=window.milestoneIsland;i.disabled=!0;try{const o=await chrome.runtime.sendMessage({type:"MILESTONE_ISLAND_RESUME_ACTION",payload:e.resumeIdentity});if(typeof o=="object"&&o!=null&&"ok"in o&&o.ok===!0)return}catch(o){console.warn("[MilestoneIsland] Failed to send the resume request",o)}window.milestoneIsland!==s||!i.isConnected||(i.disabled=!1,de(e.continueErrorLabel??""))}),n.appendChild(i)}Z(n,e)}function _e(t,e){j(),W(t??"",e==null?void 0:e.milestoneLabel,e==null?void 0:e.currentMilestoneLabel);const n=d("milestone-island-pill");if(n!=null&&n.classList.add("milestone-ask-user-select"),n!=null&&d("milestone-island-arrow-btn")==null){const i=document.createElement("div");i.id="milestone-island-arrow-btn";const l=document.createElement("img");l.src=chrome.runtime.getURL("arrow-right-white.gif"),l.alt="",l.width=37,l.height=34,l.setAttribute("aria-hidden","true"),i.appendChild(l),n.appendChild(i)}Z(n,e)}function Fe(t,e){j(),W(t??"");const n=d("milestone-island-pill");n!=null&&n.classList.add("milestone-action-failed-state");const i=d("milestone-island-icon");i!=null&&(i.style.width="24px",i.style.height="24px",i.innerHTML='<svg width="24" height="24" viewBox="0 0 24 24" fill="white" xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" clip-rule="evenodd" d="M10.29 2.86a2 2 0 013.42 0l8.69 14.99c.81 1.4-.18 3.15-1.71 3.15H3.31c-1.53 0-2.52-1.75-1.71-3.15L10.29 2.86zM12 6c-.55 0-1 .45-1 1v6c0 .55.45 1 1 1s1-.45 1-1V7c0-.55-.45-1-1-1zm0 10a1.25 1.25 0 100 2.5 1.25 1.25 0 000-2.5z"/></svg>');const l=d("milestone-island-content");if(l!=null&&d("milestone-island-arrow-btn")==null){const o=document.createElement("div");o.id="milestone-island-arrow-btn";const a=document.createElement("img");a.src=chrome.runtime.getURL("arrow-right-white.gif"),a.alt="",a.width=37,a.height=34,a.setAttribute("aria-hidden","true"),o.appendChild(a),l.appendChild(o)}const s=d("milestone-island-pill");Z(s,e)}function W(t,e,n){const i=d("milestone-island-container");if(i==null)return;i.style.display="block",i.style.pointerEvents="auto";const l=d("milestone-island-pill");if(l==null)return;if(l.classList.add("milestone-action-state"),d("milestone-island-blue-overlay")==null){const r=document.createElement("div");r.id="milestone-island-blue-overlay",l.insertBefore(r,l.firstChild)}if(d("milestone-island-shimmer")==null){const r=document.createElement("div");r.id="milestone-island-shimmer",l.insertBefore(r,l.firstChild!=null?l.firstChild.nextSibling:null)}const s=d("milestone-island-icon");s!=null&&(s.innerHTML='<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M14.2719 6.15093C11.1404 3.93379 7.45282 2.47094 3.00329 1.66332C2.62996 1.59475 2.24901 1.71664 1.98234 1.98331C1.71568 2.24998 1.59377 2.63093 1.66234 3.00426C2.46996 7.45378 3.93282 11.1414 6.14996 14.2728C6.3633 14.5776 6.71377 14.7528 7.07949 14.7528C7.15568 14.7528 7.22424 14.7528 7.30044 14.73C7.74234 14.6386 8.10044 14.3033 8.19949 13.8614L8.65664 11.8347L11.2243 14.4023C11.6662 14.8443 12.3976 14.8443 12.8395 14.4023L14.3938 12.8481C14.8357 12.4062 14.8357 11.6747 14.3938 11.2328L11.8262 8.66521L13.8528 8.20808C14.2947 8.10903 14.6376 7.75854 14.7214 7.30902C14.8052 6.86711 14.63 6.4176 14.2642 6.15856L14.2719 6.15093Z" fill="white"/></svg>');const o=d("milestone-island-text");if(o!=null){if(o.textContent=e==null||e===""?t:`${e} → ${t}`,o.title=t,e!=null&&e!==""){const r=n==null||n===""?"":`${n}: `;o.setAttribute("aria-label",`${r}${e}. ${t}`)}else o.removeAttribute("aria-label");o.classList.add("milestone-action-text")}const a=d("milestone-island-pause-btn");a!=null&&(a.style.display="none"),window._milestoneIslandMinimized===!0&&ue()}function Ge(t){const e=window.innerWidth,n=window.innerHeight,i=56,l=36,s=32;switch(t){case"bottom-right":return{left:e-l-i,top:n-s-i};case"top-left":return{left:l,top:s};case"top-right":return{left:e-l-i,top:s};default:return{left:l,top:n-s-i}}}function $(t,e,n){const i=Ge(e),l=e==="bottom-right"||e==="top-right",s=e==="top-left"||e==="top-right",o=36,a=32,r=()=>{t.style.transition="",t.style.left=l?"auto":o+"px",t.style.right=l?o+"px":"",t.style.top=s?a+"px":"",t.style.bottom=s?"auto":a+"px",t.style.transform="none"};if(n){t.style.transition="left 0.3s ease, top 0.3s ease",t.style.left=i.left+"px",t.style.top=i.top+"px",t.style.bottom="auto",t.style.right="",t.style.transform="none";const u=()=>{t.removeEventListener("transitionend",u),r()};t.addEventListener("transitionend",u)}else r();const p=d("milestone-island-pill");p!=null&&(l?p.classList.add("milestone-right-corner"):p.classList.remove("milestone-right-corner"))}function ue(){var n;const t=d("milestone-island-container"),e=d("milestone-island-pill");if(!(t==null||e==null)){if(window._milestoneIslandMinimized=!0,t.classList.add("milestone-minimized"),e.classList.add("milestone-minimized-pill"),window._milestoneCorner==null&&(window._milestoneCorner="bottom-left"),$(t,window._milestoneCorner,!1),d("milestone-island-expand-btn")==null){const i=document.createElement("button");i.id="milestone-island-expand-btn",i.setAttribute("aria-label",e.getAttribute("data-expand-label")??""),i.innerHTML='<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M2 6V2h4M14 10v4h-4M2.5 2.5 6 6m4 4 3.5 3.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',i.addEventListener("click",l=>{l.stopPropagation(),l.isTrusted&&Pe()}),e.appendChild(i)}(n=d("milestone-island-expand-btn"))==null||n.focus(),window._milestoneDragHandler==null&&(window._milestoneDragHandler=i=>{if(!i.isTrusted||i.target instanceof HTMLElement&&i.target.closest("#milestone-island-expand-btn")!=null)return;i.preventDefault();let l=!1,s=i.clientX,o=i.clientY;const a=d("milestone-island-container"),r=d("milestone-island-pill");if(a==null||r==null)return;const p=a.getBoundingClientRect();let u=p.left,y=p.top;const f=i.clientX-p.left,b=i.clientY-p.top,c=g=>{let x=g.clientX-s,v=g.clientY-o;if(!l&&(Math.abs(x)>5||Math.abs(v)>5)){l=!0,r.classList.add("milestone-dragging"),u=g.clientX-f,y=g.clientY-b,s=g.clientX,o=g.clientY,x=0,v=0,a.style.transition="none",a.style.left=u+"px",a.style.top=y+"px",a.style.bottom="auto",a.style.right="auto";return}l&&(a.style.left=u+x*1.6+"px",a.style.top=y+v*1.6+"px",a.style.bottom="auto",a.style.right="auto")},h=()=>{if(document.removeEventListener("mousemove",c),document.removeEventListener("mouseup",h),r!=null&&r.classList.remove("milestone-dragging"),!l)return;const g=window.innerWidth,x=window.innerHeight,v=a.getBoundingClientRect(),w=v.left+v.width/2,z=v.top+v.height/2,C=w>g/2,I=z>x/2;let M;I&&!C?M="bottom-left":I&&C?M="bottom-right":!I&&!C?M="top-left":M="top-right",window._milestoneCorner=M,$(a,M,!0)};document.addEventListener("mousemove",c),document.addEventListener("mouseup",h)}),e.addEventListener("mousedown",window._milestoneDragHandler),window._milestoneResizeHandler==null&&(window._milestoneResizeHandler=()=>{if(window._milestoneIslandMinimized===!0&&window._milestoneCorner!=null){const i=d("milestone-island-container");i!=null&&$(i,window._milestoneCorner,!1)}},window.addEventListener("resize",window._milestoneResizeHandler))}}function Pe(){var i;const t=d("milestone-island-container"),e=d("milestone-island-pill");if(t==null||e==null)return;window._milestoneIslandMinimized=!1,t.classList.remove("milestone-minimized"),e.classList.remove("milestone-minimized-pill"),e.classList.remove("milestone-dragging"),e.classList.remove("milestone-right-corner"),window._milestoneDragHandler!=null&&e.removeEventListener("mousedown",window._milestoneDragHandler),t.style.left="",t.style.top="",t.style.bottom="",t.style.right="",t.style.transition="",t.style.transform="",t.style.animation="none";const n=d("milestone-island-expand-btn");n!=null&&n.remove(),(i=d("milestone-island-minimize-btn"))==null||i.focus()}function je(t,e,n){const i=d("milestone-island-container");if(i!=null){i.style.display="block",i.style.pointerEvents="auto",i.classList.remove("milestone-minimized"),i.style.left="",i.style.top="",i.style.bottom="",i.style.right="",i.style.transition="",i.style.transform="";const l=d("milestone-island-pill");if(l!=null){j(),l.classList.remove("milestone-action-state"),l.classList.remove("milestone-minimized-pill"),l.classList.remove("milestone-dragging"),l.classList.remove("milestone-right-corner"),l.style.padding="",l.style.borderRadius="50px",window._milestoneDragHandler!=null&&l.removeEventListener("mousedown",window._milestoneDragHandler);const a=d("milestone-island-blue-overlay");a!=null&&a.remove();const r=d("milestone-island-shimmer");r!=null&&r.remove(),me(l,n)}const s=d("milestone-island-icon");if(s!=null)if(e){s.innerHTML="";const a=document.createElement("img");a.src=e,a.alt="",a.setAttribute("aria-hidden","true"),a.style.width="20px",a.style.height="20px",a.style.objectFit="contain",s.appendChild(a)}else s.innerHTML='<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" fill="url(#starGradient)" stroke="url(#starGradient)" stroke-width="1"/><defs><linearGradient id="starGradient" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#9432FC"/><stop offset="50%" stop-color="#0CBDFC"/><stop offset="100%" stop-color="#695EFC"/></linearGradient></defs></svg>';const o=d("milestone-island-text");if(o!=null&&(o.classList.remove("milestone-action-text"),o.removeAttribute("title"),o.removeAttribute("aria-label"),t!=null&&(o.textContent=t)),window._milestoneRestoreHandler!=null){const a=d("milestone-island-pill");a!=null&&a.removeEventListener("click",window._milestoneRestoreHandler),window._milestoneRestoreHandler=null}}else t!=null&&(X(),ce(t,e,n))}function we(){this.style.display="none"}function Ue(t,e){V();const n=5e3,i=document.createElement("div");i.id="recipe-success-celebration",i.style.cssText="position: fixed; top: 0; left: 0; right: 0; bottom: 0;display: flex; align-items: center; justify-content: center;z-index: 2147483647; pointer-events: none;opacity: 0; transition: opacity 0.3s ease-in;";const l=document.createElement("img");l.src=e,l.alt="",l.style.cssText="position: absolute; width: 90vmin; height: 90vmin; object-fit: contain; pointer-events: none;",l.onerror=we;const s=document.createElement("img");s.src=t,s.alt="",s.style.cssText="position: relative; width: 40vmin; height: 40vmin; max-width: 400px; max-height: 400px; object-fit: contain; pointer-events: none;opacity: 0; transition: opacity 0.4s ease-in;",s.onerror=we,i.appendChild(l),i.appendChild(s),document.body.appendChild(i),window.successCelebration=i,requestAnimationFrame(()=>{i.style.opacity="1"}),window.successCelebrationCheckTimer=setTimeout(()=>{s.style.opacity="1"},500),window.successCelebrationTimer=setTimeout(()=>{i.style.opacity="0",window.successCelebrationFadeTimer=setTimeout(()=>{V()},300)},n)}function V(){if(window.successCelebrationTimer!=null&&(clearTimeout(window.successCelebrationTimer),window.successCelebrationTimer=null),window.successCelebrationFadeTimer!=null&&(clearTimeout(window.successCelebrationFadeTimer),window.successCelebrationFadeTimer=null),window.successCelebrationCheckTimer!=null&&(clearTimeout(window.successCelebrationCheckTimer),window.successCelebrationCheckTimer=null),window.successCelebration!=null){try{document.body.removeChild(window.successCelebration)}catch{}window.successCelebration=null}}function Ne(t){var l;const e=window.milestoneIsland,n=(l=window.milestoneIslandStyle)==null?void 0:l.parentNode;(t?e!=null&&e.shadowRoot==null||n===document.head:(e==null?void 0:e.shadowRoot)!=null||n instanceof ShadowRoot)&&(window._milestoneResizeHandler!=null&&window.removeEventListener("resize",window._milestoneResizeHandler),se(),window._milestoneDragHandler=null,window._milestoneResizeHandler=null,window._milestoneRestoreHandler=null)}function B(t,e){return(...n)=>{Ne(t),e(...n)}}window.RecipeAnimation={createGlowOverlay:J,removeGlowOverlay:K,pauseGlowOverlay:ye,resumeGlowOverlay:be,_buildRoundedFrameClipPath:_,createFailureBorderOverlay:ve,removeFailureBorderOverlay:ie,createSideBorderOverlay:Ie,removeSideBorderOverlay:te,createUserActionBorderOverlay:ze,removeUserActionBorderOverlay:ne,createUserActionHighlight:Ce,removeUserActionHighlight:Me,injectMilestoneIslandStyles:B(!1,le),createMilestoneIsland:B(!1,oe),updateMilestoneIsland:Ee,removeMilestoneIsland:se,pauseMilestoneIsland:Le,setMilestoneIslandActionRequired:Be,setMilestoneIslandAskUserSelect:Ae,setMilestoneIslandActionFailed:ke,_applyActionStateBase:F,_getMinimizedCornerPosition:ae,_applyMinimizedCornerPosition:G,minimizeMilestoneIsland:P,restoreMilestoneIsland:re,resumeMilestoneIsland:B(!1,Re),showSuccessCelebration:Ue,removeSuccessCelebration:V,resilient:{injectMilestoneIslandStyles:B(!0,X),createMilestoneIsland:B(!0,ce),updateMilestoneIsland:Oe,removeMilestoneIsland:He,pauseMilestoneIsland:De,setMilestoneIslandActionRequired:pe,setMilestoneIslandAskUserSelect:_e,setMilestoneIslandActionFailed:Fe,resumeMilestoneIsland:B(!0,je)}}})();
