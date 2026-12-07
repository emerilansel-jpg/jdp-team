import{a as u}from"./chunk-mgcl-IHQTVCTS.js";import{a as N}from"./chunk-mgcl-PYF7URHY.js";import{a as w}from"./chunk-mgcl-7N3OFNJP.js";import"./chunk-mgcl-HSO7M2EE.js";import{a as R}from"./chunk-mgcl-H7SGW2AW.js";import"./chunk-mgcl-TVNKQU27.js";import"./chunk-mgcl-HWTEWSBK.js";import"./chunk-mgcl-UZV45OMO.js";import"./chunk-mgcl-MJF6SEOT.js";import"./chunk-mgcl-OEVQNMFP.js";import{a as x,d as m}from"./chunk-mgcl-SQSSJ7YP.js";import{b as h}from"./chunk-mgcl-IOPILM6C.js";import"./chunk-mgcl-UTBNXUCJ.js";import"./chunk-mgcl-UFJABP45.js";import{c as v}from"./chunk-mgcl-UYK37KGI.js";import"./chunk-mgcl-UHKDKIS6.js";import{r as e,s as t}from"./chunk-mgcl-JPKLAYFI.js";import{a as P}from"./chunk-mgcl-DT437CWL.js";import{a as s}from"./chunk-mgcl-HUH62L6S.js";import"./chunk-mgcl-E43ZRPED.js";import"./chunk-mgcl-EZMCCQYC.js";import"./chunk-mgcl-JCNFFGRA.js";import"./chunk-mgcl-ATAZZ7OK.js";import"./chunk-mgcl-FZGPWS23.js";import"./chunk-mgcl-AX6GWJ6L.js";import"./chunk-mgcl-WT2FSTJ6.js";import"./chunk-mgcl-JCDGL5NK.js";import"./chunk-mgcl-LMZPXETZ.js";import"./chunk-mgcl-B3U3QKF6.js";import"./chunk-mgcl-SI3DN7BU.js";import"./chunk-mgcl-52COTP23.js";import"./chunk-mgcl-Z4ZB5CIT.js";import"./chunk-mgcl-63UC6WTQ.js";import"./chunk-mgcl-K37LJRMO.js";import"./chunk-mgcl-LFE3N4WL.js";import{a as H}from"./chunk-mgcl-NUZIIUEL.js";import{d as p}from"./chunk-mgcl-IU3NPYNW.js";var n=p(R()),C=p(H()),r=p(P());var k=x`
  .question {
    color: var(--magical-gray-80);
    display: flex;
    flex-direction: column;
    font-size: 17px;
    font-weight: bold;
  }
  .required {
    color: red;
  }
  .csat-circle {
    display: flex;
    width: 40px;
    height: 40px;
    background-color: var(--magical-gray-10);
    border-radius: 50%;
    margin-right: 10px;
    cursor: pointer;
  }
  .csat-circle-red {
    background-color: var(--magical-red-60);
  }
  .csat-circle-orange {
    background-color: var(--magical-orange-40);
  }
  .csat-circle-green {
    background-color: var(--magical-secondary-60);
  }
  .csat-circle-gradient {
    background: linear-gradient(180deg, var(--magical-secondary-30) 13.54%, var(--magical-primary-40) 100%);
  }
  .csat-circle-text {
    margin: auto;
    color: var(--magical-gray-50);
  }
  .csat-circle-text-selected {
    color: white;
  }
  .csat-circle-container {
    display: flex;
  }
  .pmf-outer-circle {
    display: flex;
    height: 24px;
    width: 24px;
    border-radius: 50%;
    border-style: solid;
    border-width: 1px;
    border-color: var(--magical-gray-50);
    margin-right: 8px;
  }
  .pmf-outer-circle-selected {
    border-color: var(--magical-primary-60);
  }
  .pmf-inner-circle {
    height: 12px;
    width: 12px;
    border-radius: 50%;
    background-color: var(--magical-primary-60);
    margin: auto;
    visibility: hidden;
  }
  .pmf-inner-circle-selected {
    visibility: visible;
  }
  .pmf-option {
    display: inline-flex;
    align-items: center;
    cursor: pointer;
  }
  .pmf-option > p {
    color: var(--magical-gray-80);
    margin: 0px;
  }
  input[type="radio"] {
    display: none;
  }
  .question-container {
    display: flex;
    flex-direction: column;
    gap: 16px;
    margin-bottom: 16px;
  }
  .under-title-text {
    font-size: 1.3em;
  }
  .under-heading-text {
    color: var(--magical-gray-50);
    font-weight: normal;
  }
  textarea {
    width: 100%;
    box-sizing: border-box;
    background: var(--magical-gray-00);
    border: 1px solid var(--magical-gray-30);
    resize: none;
  }
  #add-button {
    margin-right: 10px;
  }
  .button-container {
    display: flex;
    gap: 10px;
  }
`,I=[8,9,10];function z(){let g=v(a=>a.global.notifications.CSATDialogV2?.source??"auto");(0,r.useEffect)(()=>{s({type:"csat-dialog.show",source:g})},[g]);let[l,S]=(0,r.useState)(!1),[o,d]=(0,r.useState)(""),[c,A]=(0,r.useState)(-1),[f,M]=(0,r.useState)(""),[y,q]=(0,r.useState)(""),[T,D]=(0,r.useState)(!1);async function F(a){a.preventDefault(),S(!0),I.includes(c)&&(D(!0),await N({headerType:"share-app",autoLaunched:!0}).then(()=>{h("shareModal")}).catch(i=>{C.default.error(`Error opening share modal: ${i}`)})),s({type:"csat-dialog.required.submit",csat:c,productMarketFit:o})}function b(){s({type:"csat-dialog.close",step:l?"freeform":"required"}),w({CSATDialogV2:{state:l?"completed":"closed"}})}function E(){s({type:"csat-dialog.freeform.submit",mainBenefit:f,areaForImprovement:y})}let V=(0,r.useCallback)(a=>{if(c!==a+1)return"csat-circle";let i;return a<3?i="csat-circle-red":a<6?i="csat-circle-orange":a<9?i="csat-circle-green":i="csat-circle-gradient",(0,n.default)("csat-circle",i)},[c]);return l&&!T?e(u,{title:"\u{1F973} Thank you for your feedback!",showModal:!0,onCloseCallback:b,children:t(r.Fragment,{children:[e(m,{cssProp:k}),t("div",{className:"question-container",children:[e("span",{className:"under-heading-text under-title-text",children:"Anything else?"}),e("span",{className:"question",children:"What is the main benefit you receive from Magical, if any?"}),e("textarea",{rows:3,placeholder:"Main benefit",onChange:a=>{a.target instanceof HTMLTextAreaElement&&M(a.target.value)}}),e("span",{className:"question",children:"How can we improve Magical for you?"}),e("textarea",{rows:3,placeholder:"Ways to improve",onChange:a=>{a.target instanceof HTMLTextAreaElement&&q(a.target.value)}}),t("div",{className:"button-container",children:[e("button",{className:"button-large primary",id:"add-button",disabled:!f&&!y,onClick:E,children:"Add"}),e("button",{className:"button-large secondary",children:"Skip"})]})]})]})}):e(u,{title:"Thoughts on Magical?",showModal:!l,onCloseCallback:b,children:t(r.Fragment,{children:[e(m,{cssProp:k}),t("div",{className:"question-container",children:[t("div",{className:"question",children:[t("span",{children:[e("span",{className:"required",children:"*"}),"On a scale from 1-10, how satisfied are you with Magical?"]}),e("span",{className:"under-heading-text",children:"1 = worst, 10 = best"})]}),e("div",{className:"csat-circle-container",children:[...Array(10)].map((a,i)=>e("div",{className:V(i),onClick:()=>{A(i+1)},children:e("p",{className:(0,n.default)("csat-circle-text",c===i+1?"csat-circle-text-selected":""),children:i+1},i)},i))}),e("div",{className:"question",children:t("span",{children:[e("span",{className:"required",children:"*"}),"How would you feel if you could no longer use Magical?"]})}),t("span",{className:"pmf-option",onClick:()=>{d("Very disappointed")},children:[e("div",{className:(0,n.default)("pmf-outer-circle",o==="Very disappointed"?"pmf-outer-circle-selected":""),children:e("div",{className:(0,n.default)("pmf-inner-circle",o==="Very disappointed"?"pmf-inner-circle-selected":"")})}),t("p",{style:{...o==="Very disappointed"?{color:"var(--magical-primary-60)"}:{}},children:[e("b",{children:"A:"})," Very disappointed"]})]}),t("span",{className:"pmf-option",onClick:()=>{d("Somewhat disappointed")},children:[e("div",{className:(0,n.default)("pmf-outer-circle",o==="Somewhat disappointed"?"pmf-outer-circle-selected":""),children:e("div",{className:(0,n.default)("pmf-inner-circle",o==="Somewhat disappointed"?"pmf-inner-circle-selected":"")})}),t("p",{style:{...o==="Somewhat disappointed"?{color:"var(--magical-primary-60)"}:{}},children:[e("b",{children:"B:"})," Somewhat disappointed"]})]}),t("span",{className:"pmf-option",onClick:()=>{d("Not disappointed")},children:[e("div",{className:(0,n.default)("pmf-outer-circle",o==="Not disappointed"?"pmf-outer-circle-selected":""),children:e("div",{className:(0,n.default)("pmf-inner-circle",o==="Not disappointed"?"pmf-inner-circle-selected":"")})}),t("p",{style:{...o==="Not disappointed"?{color:"var(--magical-primary-60)"}:{}},children:[e("b",{children:"C:"})," Not disappointed"]})]})]}),e("button",{className:"button-large primary",type:"submit",disabled:c===-1||o==="",onClick:F,children:"Submit"})]})})}export{z as default};
