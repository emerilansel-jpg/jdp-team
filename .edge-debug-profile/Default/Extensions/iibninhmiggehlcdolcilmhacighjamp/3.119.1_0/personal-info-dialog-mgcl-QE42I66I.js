import{a as N}from"./chunk-mgcl-IHQTVCTS.js";import{a as M}from"./chunk-mgcl-Q2G5Q6QS.js";import"./chunk-mgcl-H7SGW2AW.js";import"./chunk-mgcl-TVNKQU27.js";import{a as k,c as T}from"./chunk-mgcl-W3Q35KQQ.js";import"./chunk-mgcl-HWTEWSBK.js";import"./chunk-mgcl-UZV45OMO.js";import"./chunk-mgcl-MJF6SEOT.js";import"./chunk-mgcl-OEVQNMFP.js";import{a as S,d as x}from"./chunk-mgcl-SQSSJ7YP.js";import"./chunk-mgcl-UTBNXUCJ.js";import"./chunk-mgcl-UFJABP45.js";import{c as i}from"./chunk-mgcl-UYK37KGI.js";import"./chunk-mgcl-UHKDKIS6.js";import{r as e,s}from"./chunk-mgcl-JPKLAYFI.js";import{a as P}from"./chunk-mgcl-DT437CWL.js";import{a as c}from"./chunk-mgcl-GO4VUXPN.js";import{z as C}from"./chunk-mgcl-RGRY7QKH.js";import{U as h}from"./chunk-mgcl-HFZJ56IT.js";import{f as w}from"./chunk-mgcl-AX6GWJ6L.js";import"./chunk-mgcl-WT2FSTJ6.js";import"./chunk-mgcl-JCDGL5NK.js";import"./chunk-mgcl-LMZPXETZ.js";import"./chunk-mgcl-B3U3QKF6.js";import"./chunk-mgcl-SI3DN7BU.js";import"./chunk-mgcl-52COTP23.js";import"./chunk-mgcl-Z4ZB5CIT.js";import"./chunk-mgcl-63UC6WTQ.js";import"./chunk-mgcl-LFE3N4WL.js";import"./chunk-mgcl-NUZIIUEL.js";import{d as O}from"./chunk-mgcl-IU3NPYNW.js";var t=O(P());async function R(n){let a=new URL(window.location.href);for(let l of n)a.searchParams.delete(l);window.history.replaceState({},"",a.toString())}var H=new h("personal-info");function E(){c({type:"personal.info.modal.close"}),C.dispatch(w()),R(["dialog"])}function U(){c({type:"personal.info.modal.cancel"}),E()}var L=S`
    dialog {
      padding: 24px;
      padding-bottom: 16px;
      max-width: 460px;
      color: var(--magical-gray-80);
    }

    .cannot-edit {
      color: var(--magical-gray-60);
      cursor: auto;
      background: white;
    }

    .can-edit {
      color: var(--magical-gray-70);
      background: var(--magical-gray-00);
    }

    .personal-attributes input {
      width: 69%;
      height: 20px;
      margin-bottom: 18px;
      border: 1px solid var(--magical-gray-20);
      border-radius: 8px;
      outline: none;
    }

    .personal-attributes select {
      width: 75%;
      display: block;
      height: 40px;
      margin-bottom: 16px;
      border: 1px solid var(--magical-gray-20);
      border-radius: 8px;
      padding: 8px 12px;
      outline: none;
      font-family: 'Magical DM Sans', sans-serif;
    }

    .personal-attributes p {
      font-weight: bold;
    }

    .overview {
      margin-bottom: 12px;
      font-weight: normal;
    }

    h3 {
      margin-block-end: 0.25em;
    }

    p {
      margin-top: 0;
      margin-bottom: 0.25em;
    }

    .personal-attribute-container {
      margin-top: 1em;
    }

    .personal-attribute-value {
      word-wrap: break-word;
    }
  `;function d(n){let{id:a,title:l,readonly:m,value:r,dropdown:g,onBlurCallback:p}=n;return s("div",{className:"personal-attribute-container",children:[e("p",{children:l}),m&&e(M,{className:"personal-attribute-value",children:r}),!m&&e("input",{className:"can-edit",id:a,title:l,defaultValue:r,"data-magical-prevent-dropdown":g,"data-magical-prevent-expansion":"true",onBlur:v=>{let u=v.target;u.value&&p&&p(u.value)}})]})}function B(){let n=i(o=>o.global.userInfo.firstName),a=i(o=>o.global.userInfo.lastName),l=i(o=>o.global.userInfo.jobFunction),m=i(o=>o.global.userInfo.company),r=i(o=>o.global.userInfo.email),g=i(o=>o.dialogs.personalInformationDialogOpen),[p,v]=(0,t.useState)(n),[u,F]=(0,t.useState)(a),[b,D]=(0,t.useState)(l),[f,I]=(0,t.useState)(m);async function A(){if(r)try{await H.request("updateUserDetails",{firstName:p,lastName:u,jobFunction:b,company:f}),c({type:"personal.info.modal.save"}),k().textContent="Profile Updated"}catch{T().textContent="Profile could not be saved"}}return(0,t.useEffect)(()=>{c({type:"personal.info.modal.show"})},[g]),e(N,{title:"Edit profile",showModal:!0,onCloseCallback:E,onSubmitCallback:A,children:s(t.Fragment,{children:[e(x,{cssProp:L}),s("p",{className:"overview",children:["Update your profile to unlock better recommendations and personalization."," ",e("a",{href:"mailto:support@getmagical.com",target:"_blank",rel:"noreferrer",children:"Contact us"})," ","to change your email",n||a?" or name":"","."]}),s("div",{className:"personal-attributes",children:[e(d,{id:"firstName",title:"First Name",readonly:!!n,value:p||"",dropdown:"true",onBlurCallback:v}),e(d,{id:"lastName",title:"Last Name",readonly:!!a,value:u||"",dropdown:"true",onBlurCallback:F}),e(d,{id:"email",title:"Email",readonly:!0,value:r||"",dropdown:"true"}),e(d,{id:"company",title:"Company",readonly:!1,value:f||"",dropdown:"true",onBlurCallback:I}),e("p",{children:"Job Function"}),s("select",{className:"can-edit",id:"jobFunction",title:"Job Function","data-magical-prevent-dropdown":"true","data-magical-prevent-expansion":"true",onBlur:o=>{let y=o.target;y.value&&D(y.value)},children:[e("option",{value:"none",selected:!0,disabled:!0,hidden:!0,children:b}),e("option",{value:"Administrative",children:"Administrative"}),e("option",{value:"Administrative Team Manager",children:"Administrative Team Manager"}),e("option",{value:"Customer Success",children:"Customer Success"}),e("option",{value:"Customer Support",children:"Support"}),e("option",{value:"Customer Support Manager",children:"Support Team Manager"}),e("option",{value:"Engineering",children:"Engineering"}),e("option",{value:"Entrepreneur",children:"Founder/CEO"}),e("option",{value:"Finance",children:"Finance"}),e("option",{value:"Healthcare Services",children:"Healthcare Services"}),e("option",{value:"Human Resources",children:"Human Resources (HR)"}),e("option",{value:"Human Resources Team Manager",children:"Human Resources (HR) Team Manager"}),e("option",{value:"Information Technology",children:"Information Technology (IT)"}),e("option",{value:"Legal",children:"Legal"}),e("option",{value:"Marketing",children:"Marketing"}),e("option",{value:"Marketing Team Manager",children:"Marketing Team Manager"}),e("option",{value:"Product",children:"Product"}),e("option",{value:"Quality Assurance (QA)",children:"Quality Assurance"}),e("option",{value:"Real Estate",children:"Real Estate"}),e("option",{value:"Real Estate Team Manager",children:"Real Estate Team Manager"}),e("option",{value:"Recruiter",children:"Recruiter"}),e("option",{value:"Recruiter Team Manager",children:"Recruiter Team Manager"}),e("option",{value:"Research",children:"Research"}),e("option",{value:"Sales",children:"Sales"}),e("option",{value:"Sales Team Manager",children:"Sales Team Manager"}),e("option",{value:"Other",children:"Other (not listed)"})]}),e("button",{type:"submit",className:"button-medium primary",disabled:!r,children:"Save"}),e("button",{type:"button",className:"button-medium tertiary",onClick:U,disabled:!r,children:"Cancel"})]})]})})}export{B as default};
