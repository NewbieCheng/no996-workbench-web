window.__ModuleLoader__.load({ id: "@no996/workbench-views", factory: (require) => {
var module = { exports: {} }; var exports = module.exports;
"use strict";var Yu=Object.create;var Uo=Object.defineProperty;var Zu=Object.getOwnPropertyDescriptor;var Ju=Object.getOwnPropertyNames;var ep=Object.getPrototypeOf,ap=Object.prototype.hasOwnProperty;var tp=(e,a)=>{for(var t in a)Uo(e,t,{get:a[t],enumerable:!0})},Qr=(e,a,t,s)=>{if(a&&typeof a=="object"||typeof a=="function")for(let o of Ju(a))!ap.call(e,o)&&o!==t&&Uo(e,o,{get:()=>a[o],enumerable:!(s=Zu(a,o))||s.enumerable});return e};var sp=(e,a,t)=>(t=e!=null?Yu(ep(e)):{},Qr(a||!e||!e.__esModule?Uo(t,"default",{value:e,enumerable:!0}):t,e)),op=e=>Qr(Uo({},"__esModule",{value:!0}),e);var Lf={};tp(Lf,{apply:()=>Sf,inject:()=>bf,name:()=>gf});module.exports=op(Lf);var ot=require("react"),Cu=require("react-dom");var Ho=require("react");var Yr=e=>e?.replace(/([a-z0-9])([A-Z])/g,"$1-$2").toLowerCase();function Zr(e,a,t=[]){if(a==null)throw new Error("[lucide]: iconNode is required when icon name is used");return{name:Yr(e),size:24,node:a,...t.length>0?{aliases:t}:{}}}var Jr=e=>{let a="",t=!1;for(let s of e){if(s==="-"||s==="_"||s<=" "){t=a.length>0;continue}a.length===0?a+=s.toLowerCase():a+=t?s.toUpperCase():s,t=!1}return a};var ei=e=>{let a=Jr(e);return a.charAt(0).toUpperCase()+a.slice(1)};var ys=require("react");var Ps=(...e)=>e.filter((a,t,s)=>!!a&&a.trim()!==""&&s.indexOf(a)===t).join(" ").trim();var it={xmlns:"http://www.w3.org/2000/svg",width:24,height:24,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor","stroke-width":2,"stroke-linecap":"round","stroke-linejoin":"round"};function On(e){return e!=null}function ai(e,a={}){let t=a.attributeNames??{},s=L=>t[L]??L,o=e.size??e.width??it.width,n=e.size??e.height??it.height,i=e.aliases?.filter(L=>typeof L=="string"&&L.trim()!=="").map(L=>`lucide-${L}`)??[],d=[...e.name?[`lucide-${e.name}`]:[],...i],v=a.className?.split(" ").filter(Boolean)??[],y=a.includeDefaultClasses===!1?Ps(...v):Ps("lucide",...d,...v),h=a.absoluteStrokeWidth?Number(a.strokeWidth??it["stroke-width"])*Number(e.size??e.width??it.width)/Number(a.size??a.width??it.width):a.strokeWidth??it["stroke-width"];return["svg",{...Object.entries(it).reduce((L,[j,C])=>(L[s(j)]=C,L),{}),..."color"in a&&a.color&&{[s("stroke")]:a.color},..."size"in a&&On(a.size)&&{[s("width")]:a.size,[s("height")]:a.size},..."width"in a&&On(a.width)&&{[s("width")]:a.width},..."height"in a&&On(a.height)&&{[s("height")]:a.height},[s("stroke-width")]:h,...y&&{[s("class")]:y},[s("viewBox")]:`0 0 ${o} ${n}`,...a.hasA11yProp===!1?{[s("aria-hidden")]:"true"}:{},..."attributes"in a&&a.attributes},e.node.map(L=>{let[j,C,B]=L,S=a.nonScalingStroke?{[s("vector-effect")]:"non-scaling-stroke",...C}:C;return B?[j,S,B]:[j,S]})]}function ti(e,a={}){return ai(e,{...a,attributeNames:{...a.attributeNames,class:"className","stroke-width":"strokeWidth","stroke-linecap":"strokeLinecap","stroke-linejoin":"strokeLinejoin","vector-effect":"vectorEffect"}})}var si=e=>{for(let a in e)if(a.startsWith("aria-")||a==="role"||a==="title")return!0;return!1};var Ht=require("react");var np=(0,Ht.createContext)({});var oi=()=>(0,Ht.useContext)(np);var ni=(0,ys.forwardRef)(({color:e,size:a,width:t,height:s,strokeWidth:o,absoluteStrokeWidth:n,nonScalingStroke:i,className:d="",children:v,iconNode:y=[],icon:h={node:y,aliases:[],size:24},...k},L)=>{let{size:j=24,strokeWidth:C=2,absoluteStrokeWidth:B=!1,nonScalingStroke:S=!1,color:g="currentColor",className:w=""}=oi()??{},U=!!v||si(k),[F,c,q=[]]=ti(h,{color:e??g,width:t??a??j,height:s??a??j,strokeWidth:o??C,absoluteStrokeWidth:n??B,nonScalingStroke:i??S,className:Ps(w,d),hasA11yProp:U,attributes:k});return(0,ys.createElement)(F,{ref:L,...c},[...q.map(([de,ue])=>(0,ys.createElement)(de,ue)),...Array.isArray(v)?v:[v]])});function f(e,a=[],t=[]){let s=typeof e=="string"?Zr(e,a,t):e,o=(0,Ho.forwardRef)(({className:n,...i},d)=>(0,Ho.createElement)(ni,{ref:d,icon:s,className:n,...i}));return s.name&&(o.displayName=ei(s.name)),o}var ri={name:"archive",size:24,node:[["rect",{width:"20",height:"5",x:"2",y:"3",rx:"1",key:"1wp1u1"}],["path",{d:"M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8",key:"1s80jp"}],["path",{d:"M10 12h4",key:"a56b0p"}]]};ri.node;var Is=f(ri);var ii={name:"arrow-right",size:24,node:[["path",{d:"M5 12h14",key:"1ays0h"}],["path",{d:"m12 5 7 7-7 7",key:"xquz4c"}]]};ii.node;var Dt=f(ii);var di={name:"arrow-up",size:24,node:[["path",{d:"m5 12 7-7 7 7",key:"hav0vg"}],["path",{d:"M12 19V5",key:"x0mq9r"}]]};di.node;var Ss=f(di);var li={name:"at-sign",size:24,node:[["circle",{cx:"12",cy:"12",r:"4",key:"4exip2"}],["path",{d:"M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8",key:"7n84p3"}]]};li.node;var Ls=f(li);var ci={name:"audio-lines",size:24,node:[["path",{d:"M2 10v3",key:"1fnikh"}],["path",{d:"M6 6v11",key:"11sgs0"}],["path",{d:"M10 3v18",key:"yhl04a"}],["path",{d:"M14 8v7",key:"3a1oy3"}],["path",{d:"M18 5v13",key:"123xd1"}],["path",{d:"M22 10v3",key:"154ddg"}]]};ci.node;var dt=f(ci);var ui={name:"bot",size:24,node:[["path",{d:"M12 8V4H8",key:"hb8ula"}],["rect",{width:"16",height:"12",x:"4",y:"8",rx:"2",key:"enze0r"}],["path",{d:"M2 14h2",key:"vft8re"}],["path",{d:"M20 14h2",key:"4cs60a"}],["path",{d:"M15 13v2",key:"1xurst"}],["path",{d:"M9 13v2",key:"rq6x2g"}]]};ui.node;var qt=f(ui);var pi={name:"box",size:24,node:[["path",{d:"M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z",key:"hh9hay"}],["path",{d:"m3.3 7 8.7 5 8.7-5",key:"g66t2b"}],["path",{d:"M12 22V12",key:"d0xqtd"}]]};pi.node;var Cs=f(pi);var fi={name:"brain",size:24,node:[["path",{d:"M12 18V5",key:"adv99a"}],["path",{d:"M15 13a4.17 4.17 0 0 1-3-4 4.17 4.17 0 0 1-3 4",key:"1e3is1"}],["path",{d:"M17.598 6.5A3 3 0 1 0 12 5a3 3 0 1 0-5.598 1.5",key:"1gqd8o"}],["path",{d:"M17.997 5.125a4 4 0 0 1 2.526 5.77",key:"iwvgf7"}],["path",{d:"M18 18a4 4 0 0 0 2-7.464",key:"efp6ie"}],["path",{d:"M19.967 17.483A4 4 0 1 1 12 18a4 4 0 1 1-7.967-.517",key:"1gq6am"}],["path",{d:"M6 18a4 4 0 0 1-2-7.464",key:"k1g0md"}],["path",{d:"M6.003 5.125a4 4 0 0 0-2.526 5.77",key:"q97ue3"}]]};fi.node;var Pt=f(fi);var mi={name:"calendar-days",size:24,node:[["path",{d:"M8 2v3",key:"1ioesn"}],["path",{d:"M16 2v3",key:"otl347"}],["rect",{x:"3",y:"3",width:"18",height:"18",rx:"2",key:"h1oib"}],["path",{d:"M3 9h18",key:"1pudct"}],["path",{d:"M8 13h.01",key:"1sbv64"}],["path",{d:"M12 13h.01",key:"y0uutt"}],["path",{d:"M16 13h.01",key:"wip0gl"}],["path",{d:"M8 17h.01",key:"p3bg7i"}],["path",{d:"M12 17h.01",key:"p32p05"}],["path",{d:"M16 17h.01",key:"ql8jdd"}]]};mi.node;var Fs=f(mi);var hi={name:"check",size:24,node:[["path",{d:"M20 6 9 17l-5-5",key:"1gmf2c"}]]};hi.node;var Ie=f(hi);var gi={name:"chevron-down",size:24,node:[["path",{d:"m6 9 6 6 6-6",key:"qrunsl"}]]};gi.node;var Ns=f(gi);var bi={name:"chevron-left",size:24,node:[["path",{d:"m15 18-6-6 6-6",key:"1wnfg3"}]]};bi.node;var ia=f(bi);var wi={name:"chevron-right",size:24,node:[["path",{d:"m9 18 6-6-6-6",key:"mthhwq"}]]};wi.node;var Ke=f(wi);var xi={name:"circle-check",size:24,node:[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"m16 9-5.5 5.5L8 12",key:"xofnsj"}]],aliases:["check-circle-2"]};xi.node;var Pe=f(xi);var vi={name:"circle-dot",size:24,node:[["circle",{cx:"12",cy:"12",r:"1",key:"41hilf"}],["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}]]};vi.node;var Ms=f(vi);var ki={name:"circle",size:24,node:[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}]]};ki.node;var Ae=f(ki);var Di={name:"clapperboard",size:24,node:[["path",{d:"m12.296 3.464 3.02 3.956",key:"qash78"}],["path",{d:"M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3z",key:"1h7j8b"}],["path",{d:"M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",key:"4lm6w1"}],["path",{d:"m6.18 5.276 3.1 3.899",key:"zjj9t3"}]]};Di.node;var $a=f(Di);var Pi={name:"clipboard-check",size:24,node:[["rect",{width:"8",height:"4",x:"8",y:"2",rx:"1",ry:"1",key:"tgr4d6"}],["path",{d:"M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2",key:"116196"}],["path",{d:"m9 14 2 2 4-4",key:"df797q"}]]};Pi.node;var Ga=f(Pi);var yi={name:"clock-3",size:24,node:[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"M12 6v6h4",key:"135r8i"}]]};yi.node;var Pa=f(yi);var Ii={name:"cloud-off",size:24,node:[["path",{d:"M10.94 5.274A7 7 0 0 1 15.71 10h1.79a4.5 4.5 0 0 1 4.222 6.057",key:"1uxyv8"}],["path",{d:"M18.796 18.81A4.5 4.5 0 0 1 17.5 19H9A7 7 0 0 1 5.79 5.78",key:"99tcn7"}],["path",{d:"m2 2 20 20",key:"1ooewy"}]]};Ii.node;var ea=f(Ii);var Si={name:"copy",size:24,node:[["rect",{width:"14",height:"14",x:"8",y:"8",rx:"2",ry:"2",key:"17jyea"}],["path",{d:"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2",key:"zix9uf"}]]};Si.node;var yt=f(Si);var Li={name:"crosshair",size:24,node:[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["line",{x1:"22",x2:"18",y1:"12",y2:"12",key:"l9bcsi"}],["line",{x1:"6",x2:"2",y1:"12",y2:"12",key:"13hhkx"}],["line",{x1:"12",x2:"12",y1:"6",y2:"2",key:"10w3f3"}],["line",{x1:"12",x2:"12",y1:"22",y2:"18",key:"15g9kq"}]]};Li.node;var js=f(Li);var Ci={name:"download",size:24,node:[["path",{d:"M12 15V3",key:"m9g1x1"}],["path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4",key:"ih7n3h"}],["path",{d:"m7 10 5 5 5-5",key:"brsn70"}]]};Ci.node;var As=f(Ci);var Fi={name:"earth",size:24,node:[["path",{d:"M21.54 15H17a2 2 0 0 0-2 2v4.54",key:"1djwo0"}],["path",{d:"M7 3.34V5a3 3 0 0 0 3 3a2 2 0 0 1 2 2c0 1.1.9 2 2 2a2 2 0 0 0 2-2c0-1.1.9-2 2-2h3.17",key:"1tzkfa"}],["path",{d:"M11 21.95V18a2 2 0 0 0-2-2a2 2 0 0 1-2-2v-1a2 2 0 0 0-2-2H2.05",key:"14pb5j"}],["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}]],aliases:["globe-2"]};Fi.node;var lt=f(Fi);var Ni={name:"eraser",size:24,node:[["path",{d:"M21 21H8a2 2 0 0 1-1.42-.587l-3.994-3.999a2 2 0 0 1 0-2.828l10-10a2 2 0 0 1 2.829 0l5.999 6a2 2 0 0 1 0 2.828L12.834 21",key:"g5wo59"}],["path",{d:"m5.082 11.09 8.828 8.828",key:"1wx5vj"}]]};Ni.node;var Ts=f(Ni);var Mi={name:"eye",size:24,node:[["path",{d:"M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0",key:"1nclc0"}],["circle",{cx:"12",cy:"12",r:"3",key:"1v7zrd"}]]};Mi.node;var $t=f(Mi);var ji={name:"file-pen-line",size:24,node:[["path",{d:"M14.364 13.634a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506l4.013-4.009a1 1 0 0 0-3.004-3.004z",key:"ukzhwg"}],["path",{d:"M14.487 7.858A1 1 0 0 1 14 7V2",key:"1klhew"}],["path",{d:"M20 19.645V20a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l2.516 2.516",key:"rxaxab"}],["path",{d:"M8 18h1",key:"13wk12"}]],aliases:["file-signature"]};ji.node;var Re=f(ji);var Ai={name:"file-text",size:24,node:[["path",{d:"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z",key:"1oefj6"}],["path",{d:"M14 2v5a1 1 0 0 0 1 1h5",key:"wfsgrz"}],["path",{d:"M10 9H8",key:"b1mrlr"}],["path",{d:"M16 13H8",key:"t4e002"}],["path",{d:"M16 17H8",key:"z1uh3a"}]]};Ai.node;var da=f(Ai);var Ti={name:"film",size:24,node:[["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2",key:"afitv7"}],["path",{d:"M7 3v18",key:"bbkbws"}],["path",{d:"M3 7.5h4",key:"zfgn84"}],["path",{d:"M3 12h18",key:"1i2n21"}],["path",{d:"M3 16.5h4",key:"1230mu"}],["path",{d:"M17 3v18",key:"in4fa5"}],["path",{d:"M17 7.5h4",key:"myr1c1"}],["path",{d:"M17 16.5h4",key:"go4c1d"}]]};Ti.node;var Es=f(Ti);var Ei={name:"folder-kanban",size:24,node:[["path",{d:"M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z",key:"1fr9dc"}],["path",{d:"M8 10v4",key:"tgpxqk"}],["path",{d:"M12 10v2",key:"hh53o1"}],["path",{d:"M16 10v6",key:"1d6xys"}]]};Ei.node;var ya=f(Ei);var zi={name:"folder-open",size:24,node:[["path",{d:"m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2",key:"usdka0"}]]};zi.node;var Gt=f(zi);var Ri={name:"frame",size:24,node:[["line",{x1:"22",x2:"2",y1:"6",y2:"6",key:"15w7dq"}],["line",{x1:"22",x2:"2",y1:"18",y2:"18",key:"1ip48p"}],["line",{x1:"6",x2:"6",y1:"2",y2:"22",key:"a2lnyx"}],["line",{x1:"18",x2:"18",y1:"2",y2:"22",key:"8vb6jd"}]]};Ri.node;var zs=f(Ri);var Bi={name:"git-branch",size:24,node:[["path",{d:"M15 6a9 9 0 0 0-9 9V3",key:"1cii5b"}],["circle",{cx:"18",cy:"6",r:"3",key:"1h7g24"}],["circle",{cx:"6",cy:"18",r:"3",key:"fqmcym"}]]};Bi.node;var Rs=f(Bi);var Oi={name:"heading",size:24,node:[["path",{d:"M6 12h12",key:"8npq4p"}],["path",{d:"M6 20V4",key:"1w1bmo"}],["path",{d:"M18 20V4",key:"o2hl4u"}]]};Oi.node;var Bs=f(Oi);var _i={name:"heart",size:24,node:[["path",{d:"M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5",key:"mvr1a0"}]]};_i.node;var It=f(_i);var Ui={name:"house",size:24,node:[["path",{d:"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8",key:"5wwlr5"}],["path",{d:"M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",key:"r6nss1"}]],aliases:["home"]};Ui.node;var ct=f(Ui);var Hi={name:"image",size:24,node:[["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2",ry:"2",key:"1m3agn"}],["circle",{cx:"9",cy:"9",r:"2",key:"af1f0g"}],["path",{d:"m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21",key:"1xmnt7"}]]};Hi.node;var Os=f(Hi);var qi={name:"images",size:24,node:[["path",{d:"m22 11-1.296-1.296a2.4 2.4 0 0 0-3.408 0L11 16",key:"9kzy35"}],["path",{d:"M4 8a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2",key:"1t0f0t"}],["circle",{cx:"13",cy:"7",r:"1",fill:"currentColor",key:"1obus6"}],["rect",{x:"8",y:"2",width:"14",height:"14",rx:"2",key:"1gvhby"}]]};qi.node;var St=f(qi);var $i={name:"inbox",size:24,node:[["polyline",{points:"22 12 16 12 14 15 10 15 8 12 2 12",key:"o97t9d"}],["path",{d:"M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z",key:"oot6mr"}]]};$i.node;var _s=f($i);var Gi={name:"info",size:24,node:[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"M12 16v-4",key:"1dtifu"}],["path",{d:"M12 8h.01",key:"e9boi3"}]]};Gi.node;var Me=f(Gi);var Vi={name:"layout-grid",size:24,node:[["rect",{width:"7",height:"7",x:"3",y:"3",rx:"1",key:"1g98yp"}],["rect",{width:"7",height:"7",x:"14",y:"3",rx:"1",key:"6d4xhi"}],["rect",{width:"7",height:"7",x:"14",y:"14",rx:"1",key:"nxv5o0"}],["rect",{width:"7",height:"7",x:"3",y:"14",rx:"1",key:"1bb6yr"}]]};Vi.node;var xa=f(Vi);var Wi={name:"layout-template",size:24,node:[["rect",{width:"18",height:"7",x:"3",y:"3",rx:"1",key:"f1a2em"}],["rect",{width:"9",height:"7",x:"3",y:"14",rx:"1",key:"jqznyg"}],["rect",{width:"5",height:"7",x:"16",y:"14",rx:"1",key:"q5h2i8"}]]};Wi.node;var Us=f(Wi);var Xi={name:"list-checks",size:24,node:[["path",{d:"M13 5h8",key:"a7qcls"}],["path",{d:"M13 12h8",key:"h98zly"}],["path",{d:"M13 19h8",key:"c3s6r1"}],["path",{d:"m3 17 2 2 4-4",key:"1jhpwq"}],["path",{d:"m3 7 2 2 4-4",key:"1obspn"}]]};Xi.node;var Hs=f(Xi);var Ki={name:"list-todo",size:24,node:[["path",{d:"M13 5h8",key:"a7qcls"}],["path",{d:"M13 12h8",key:"h98zly"}],["path",{d:"M13 19h8",key:"c3s6r1"}],["path",{d:"m3 17 2 2 4-4",key:"1jhpwq"}],["rect",{x:"3",y:"4",width:"6",height:"6",rx:"1",key:"cif1o7"}]]};Ki.node;var Vt=f(Ki);var Qi={name:"list-tree",size:24,node:[["path",{d:"M8 5h13",key:"1pao27"}],["path",{d:"M13 12h8",key:"h98zly"}],["path",{d:"M13 19h8",key:"c3s6r1"}],["path",{d:"M3 10a2 2 0 0 0 2 2h3",key:"1npucw"}],["path",{d:"M3 5v12a2 2 0 0 0 2 2h3",key:"x1gjn2"}]]};Qi.node;var qs=f(Qi);var Yi={name:"map-pin",size:24,node:[["path",{d:"M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0",key:"1r0f0z"}],["circle",{cx:"12",cy:"10",r:"3",key:"ilqhr7"}]]};Yi.node;var $s=f(Yi);var Zi={name:"maximize-2",size:24,node:[["path",{d:"M15 3h6v6",key:"1q9fwt"}],["path",{d:"m21 3-7 7",key:"1l2asr"}],["path",{d:"m3 21 7-7",key:"tjx5ai"}],["path",{d:"M9 21H3v-6",key:"wtvkvv"}]]};Zi.node;var Gs=f(Zi);var Ji={name:"message-circle",size:24,node:[["path",{d:"M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719",key:"1sd12s"}]]};Ji.node;var sa=f(Ji);var ed={name:"messages-square",size:24,node:[["path",{d:"M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z",key:"1n2ejm"}],["path",{d:"M20 9a2 2 0 0 1 2 2v10.286a.71.71 0 0 1-1.212.502l-2.202-2.202A2 2 0 0 0 17.172 19H10a2 2 0 0 1-2-2v-1",key:"1qfcsi"}]]};ed.node;var ut=f(ed);var ad={name:"mic",size:24,node:[["path",{d:"M12 19v3",key:"npa21l"}],["path",{d:"M19 10v2a7 7 0 0 1-14 0v-2",key:"1vc78b"}],["rect",{x:"9",y:"2",width:"6",height:"13",rx:"3",key:"s6n7sd"}]]};ad.node;var Va=f(ad);var td={name:"minimize-2",size:24,node:[["path",{d:"m14 10 7-7",key:"oa77jy"}],["path",{d:"M20 10h-6V4",key:"mjg0md"}],["path",{d:"m3 21 7-7",key:"tjx5ai"}],["path",{d:"M4 14h6v6",key:"rmj7iw"}]]};td.node;var Vs=f(td);var sd={name:"minus",size:24,node:[["path",{d:"M5 12h14",key:"1ays0h"}]]};sd.node;var Ws=f(sd);var od={name:"monitor",size:24,node:[["rect",{width:"20",height:"14",x:"2",y:"3",rx:"2",key:"48i651"}],["line",{x1:"8",x2:"16",y1:"21",y2:"21",key:"1svkeh"}],["line",{x1:"12",x2:"12",y1:"17",y2:"21",key:"vw1qmm"}]]};od.node;var Xs=f(od);var nd={name:"moon",size:24,node:[["path",{d:"M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401",key:"kfwtm"}]]};nd.node;var Ks=f(nd);var rd={name:"network",size:24,node:[["rect",{x:"16",y:"16",width:"6",height:"6",rx:"1",key:"4q2zg0"}],["rect",{x:"2",y:"16",width:"6",height:"6",rx:"1",key:"8cvhb9"}],["rect",{x:"9",y:"2",width:"6",height:"6",rx:"1",key:"1egb70"}],["path",{d:"M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3",key:"1jsf9p"}],["path",{d:"M12 12V8",key:"2874zd"}]]};rd.node;var Wt=f(rd);var id={name:"package",size:24,node:[["path",{d:"M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z",key:"1a0edw"}],["path",{d:"M12 22V12",key:"d0xqtd"}],["polyline",{points:"3.29 7 12 12 20.71 7",key:"ousv84"}],["path",{d:"m7.5 4.27 9 5.15",key:"1c824w"}]]};id.node;var Lt=f(id);var dd={name:"palette",size:24,node:[["path",{d:"M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z",key:"e79jfc"}],["circle",{cx:"13.5",cy:"6.5",r:".5",fill:"currentColor",key:"1okk4w"}],["circle",{cx:"17.5",cy:"10.5",r:".5",fill:"currentColor",key:"f64h9f"}],["circle",{cx:"6.5",cy:"12.5",r:".5",fill:"currentColor",key:"qy21gx"}],["circle",{cx:"8.5",cy:"7.5",r:".5",fill:"currentColor",key:"fotxhn"}]]};dd.node;var Qs=f(dd);var ld={name:"panel-left-close",size:24,node:[["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2",key:"afitv7"}],["path",{d:"M9 3v18",key:"fh3hqa"}],["path",{d:"m16 15-3-3 3-3",key:"14y99z"}]],aliases:["sidebar-close"]};ld.node;var Na=f(ld);var cd={name:"panel-left-open",size:24,node:[["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2",key:"afitv7"}],["path",{d:"M9 3v18",key:"fh3hqa"}],["path",{d:"m14 9 3 3-3 3",key:"8010ee"}]],aliases:["sidebar-open"]};cd.node;var Ma=f(cd);var ud={name:"panel-right-close",size:24,node:[["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2",key:"afitv7"}],["path",{d:"M15 3v18",key:"14nvp0"}],["path",{d:"m8 9 3 3-3 3",key:"12hl5m"}]]};ud.node;var Ys=f(ud);var pd={name:"panel-right-open",size:24,node:[["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2",key:"afitv7"}],["path",{d:"M15 3v18",key:"14nvp0"}],["path",{d:"m10 15-3-3 3-3",key:"1pgupc"}]]};pd.node;var Zs=f(pd);var fd={name:"paperclip",size:24,node:[["path",{d:"m16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586a4 4 0 1 0-5.657-5.657l-8.379 8.551a6 6 0 1 0 8.485 8.485l8.379-8.551",key:"1miecu"}]]};fd.node;var Ct=f(fd);var md={name:"pen-line",size:24,node:[["path",{d:"M13 21h8",key:"1jsn5i"}],["path",{d:"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z",key:"1a8usu"}]],aliases:["edit-3"]};md.node;var ja=f(md);var hd={name:"pencil-line",size:24,node:[["path",{d:"M13 21h8",key:"1jsn5i"}],["path",{d:"m15 5 4 4",key:"1mk7zo"}],["path",{d:"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z",key:"1a8usu"}]]};hd.node;var Wa=f(hd);var gd={name:"pencil",size:24,node:[["path",{d:"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z",key:"1a8usu"}],["path",{d:"m15 5 4 4",key:"1mk7zo"}]]};gd.node;var Xt=f(gd);var bd={name:"pin",size:24,node:[["path",{d:"M12 17v5",key:"bb1du9"}],["path",{d:"M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z",key:"1nkz8b"}]]};bd.node;var Js=f(bd);var wd={name:"play",size:24,node:[["path",{d:"M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z",key:"10ikf1"}]]};wd.node;var Xa=f(wd);var xd={name:"plus",size:24,node:[["path",{d:"M5 12h14",key:"1ays0h"}],["path",{d:"M12 5v14",key:"s699le"}]]};xd.node;var Te=f(xd);var vd={name:"puzzle",size:24,node:[["path",{d:"M15.39 4.39a1 1 0 0 0 1.68-.474 2.5 2.5 0 1 1 3.014 3.015 1 1 0 0 0-.474 1.68l1.683 1.682a2.414 2.414 0 0 1 0 3.414L19.61 15.39a1 1 0 0 1-1.68-.474 2.5 2.5 0 1 0-3.014 3.015 1 1 0 0 1 .474 1.68l-1.683 1.682a2.414 2.414 0 0 1-3.414 0L8.61 19.61a1 1 0 0 0-1.68.474 2.5 2.5 0 1 1-3.014-3.015 1 1 0 0 0 .474-1.68l-1.683-1.682a2.414 2.414 0 0 1 0-3.414L4.39 8.61a1 1 0 0 1 1.68.474 2.5 2.5 0 1 0 3.014-3.015 1 1 0 0 1-.474-1.68l1.683-1.682a2.414 2.414 0 0 1 3.414 0z",key:"w46dr5"}]]};vd.node;var eo=f(vd);var kd={name:"quote",size:24,node:[["path",{d:"M16 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z",key:"rib7q0"}],["path",{d:"M5 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z",key:"1ymkrd"}]]};kd.node;var ao=f(kd);var Dd={name:"radio",size:24,node:[["path",{d:"M16.247 7.761a6 6 0 0 1 0 8.478",key:"1fwjs5"}],["path",{d:"M19.075 4.933a10 10 0 0 1 0 14.134",key:"ehdyv1"}],["path",{d:"M4.925 19.067a10 10 0 0 1 0-14.134",key:"1q22gi"}],["path",{d:"M7.753 16.239a6 6 0 0 1 0-8.478",key:"r2q7qm"}],["circle",{cx:"12",cy:"12",r:"2",key:"1c9p78"}]]};Dd.node;var Kt=f(Dd);var Pd={name:"refresh-cw",size:24,node:[["path",{d:"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8",key:"v9h5vc"}],["path",{d:"M21 3v5h-5",key:"1q7to0"}],["path",{d:"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16",key:"3uifl3"}],["path",{d:"M8 16H3v5",key:"1cv678"}]]};Pd.node;var pt=f(Pd);var yd={name:"rotate-ccw",size:24,node:[["path",{d:"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8",key:"1357e3"}],["path",{d:"M3 3v5h5",key:"1xhq8a"}]]};yd.node;var Le=f(yd);var Id={name:"send",size:24,node:[["path",{d:"M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z",key:"1ffxy3"}],["path",{d:"m21.854 2.147-10.94 10.939",key:"12cjpa"}]]};Id.node;var Ft=f(Id);var Sd={name:"shield-alert",size:24,node:[["path",{d:"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",key:"oel41y"}],["path",{d:"M12 8v4",key:"1got3b"}],["path",{d:"M12 16h.01",key:"1drbdi"}]]};Sd.node;var Aa=f(Sd);var Ld={name:"shield-check",size:24,node:[["path",{d:"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",key:"oel41y"}],["path",{d:"m9 12 2 2 4-4",key:"dzmm74"}]]};Ld.node;var Ve=f(Ld);var Cd={name:"shield-plus",size:24,node:[["path",{d:"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",key:"oel41y"}],["path",{d:"M9 12h6",key:"1c52cq"}],["path",{d:"M12 9v6",key:"199k2o"}]]};Cd.node;var ft=f(Cd);var Fd={name:"sparkles",size:24,node:[["path",{d:"M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z",key:"1s2grr"}],["path",{d:"M20 2v4",key:"1rf3ol"}],["path",{d:"M22 4h-4",key:"gwowj6"}],["circle",{cx:"4",cy:"20",r:"2",key:"6kqj1y"}]],aliases:["stars"]};Fd.node;var we=f(Fd);var Nd={name:"star",size:24,node:[["path",{d:"M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z",key:"r04s7s"}]]};Nd.node;var to=f(Nd);var Md={name:"sun",size:24,node:[["circle",{cx:"12",cy:"12",r:"4",key:"4exip2"}],["path",{d:"M12 2v2",key:"tus03m"}],["path",{d:"M12 20v2",key:"1lh1kg"}],["path",{d:"m4.93 4.93 1.41 1.41",key:"149t6j"}],["path",{d:"m17.66 17.66 1.41 1.41",key:"ptbguv"}],["path",{d:"M2 12h2",key:"1t8f8n"}],["path",{d:"M20 12h2",key:"1q8mjw"}],["path",{d:"m6.34 17.66-1.41 1.41",key:"1m8zz5"}],["path",{d:"m19.07 4.93-1.41 1.41",key:"1shlcs"}]]};Md.node;var so=f(Md);var jd={name:"target",size:24,node:[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["circle",{cx:"12",cy:"12",r:"6",key:"1vlfrh"}],["circle",{cx:"12",cy:"12",r:"2",key:"1c9p78"}]]};jd.node;var oo=f(jd);var Ad={name:"trash",size:24,node:[["path",{d:"M10 11v6",key:"nco0om"}],["path",{d:"M14 11v6",key:"outv1u"}],["path",{d:"M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6",key:"miytrc"}],["path",{d:"M3 6h18",key:"d0wm0j"}],["path",{d:"M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2",key:"e791ji"}]],aliases:["trash-2"]};Ad.node;var Ta=f(Ad);var Td={name:"undo-2",size:24,node:[["path",{d:"M9 14 4 9l5-5",key:"102s5s"}],["path",{d:"M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11",key:"f3b9sd"}]]};Td.node;var no=f(Td);var Ed={name:"user-round",size:24,node:[["circle",{cx:"12",cy:"8",r:"5",key:"1hypcn"}],["path",{d:"M20 21a8 8 0 0 0-16 0",key:"rfgkzh"}]],aliases:["user-2"]};Ed.node;var oa=f(Ed);var zd={name:"users",size:24,node:[["path",{d:"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2",key:"1yyitq"}],["path",{d:"M16 3.128a4 4 0 0 1 0 7.744",key:"16gr8j"}],["path",{d:"M22 21v-2a4 4 0 0 0-3-3.87",key:"kshegd"}],["circle",{cx:"9",cy:"7",r:"4",key:"nufk8"}]]};zd.node;var Ea=f(zd);var Rd={name:"video",size:24,node:[["path",{d:"m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5",key:"ftymec"}],["rect",{x:"2",y:"6",width:"14",height:"12",rx:"2",key:"158x01"}]]};Rd.node;var ro=f(Rd);var Bd={name:"volume-2",size:24,node:[["path",{d:"M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z",key:"uqj9uw"}],["path",{d:"M16 9a5 5 0 0 1 0 6",key:"1q6k2b"}],["path",{d:"M19.364 18.364a9 9 0 0 0 0-12.728",key:"ijwkga"}]]};Bd.node;var io=f(Bd);var Od={name:"x",size:24,node:[["path",{d:"M18 6 6 18",key:"1bl5f8"}],["path",{d:"m6 6 12 12",key:"d8bk6v"}]]};Od.node;var la=f(Od);var _d="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA4ODQgODM2IiByb2xlPSJpbWciIGFyaWEtbGFiZWxsZWRieT0idGl0bGUgZGVzYyI+Cjx0aXRsZSBpZD0idGl0bGUiPuS7iuWkqeS4jeWKoOePrUFJIOagh+W/l++8iOW9qeiJsu+8iTwvdGl0bGU+CjxkZXNjIGlkPSJkZXNjIj7mt7Hmtbflhpvok53lnIbnjq/kuI7igJzkuI3igJ3lrZfvvIzlj6DliqDmqZnoibLkuIrljYfnrq3lpLTjgII8L2Rlc2M+CjxwYXRoIGQ9Ik0gMjAxIDIxNiBMIDIwMSAyODAgTCAyMDIgMjgxIEwgMzcyIDI4MSBMIDM3MyAyODMgTCAzNTIgMzEyIEwgMzM2IDMzMiBMIDI4MiAzOTIgTCAyODAgMzkzIEwgMjYxIDQxNCBMIDI1OSA0MTUgTCAyMjYgNDQ5IEwgMTg1IDQ4OCBMIDE0NyA1MjIgTCAyNDkgNTIyIEwgMjc2IDUwMCBMIDMwMyA0NzUgTCAzMzYgNDQyIEwgMzc2IDM5OSBMIDM3NyA0MDAgTCAzNzcgNjEwIEwgMzc4IDYxMSBMIDQ0OCA2MTEgTCA0NDggMzk0IEwgNDQ5IDM5MyBMIDQ3NyA0MTkgTCA1MzUgNDc4IEwgNTgzIDUzNCBMIDU4NiA1MzMgTCA2MjEgNTA0IEwgNjQ1IDQ4NiBMIDU4NCA0MjEgTCA1MjggMzY3IEwgNTI3IDM2NSBMIDUwMSAzNDEgTCA0OTYgMzM4IEwgNDM5IDMzNyBMIDQzOCAzMzYgTCA0MzAgMzM2IEwgNDI5IDMzNSBMIDQ2OSAyODEgTCA2MzUgMjgxIEwgNjM1IDIxNSBMIDIwMiAyMTUgWiBNIDQ5MiA5IEwgNDg1IDkgTCA0ODQgOCBMIDQ3MCA3IEwgNDY5IDYgTCA0NTggNiBMIDQ1NyA1IEwgNDE1IDQgTCA0MTQgNSBMIDM5MyA1IEwgMzkyIDYgTCAzNzIgNyBMIDM3MSA4IEwgMzU5IDkgTCAzNTggMTAgTCAzNTMgMTAgTCAzNTIgMTEgTCAzNDcgMTEgTCAzNDYgMTIgTCAzMzIgMTQgTCAzMzEgMTUgTCAzMDggMjAgTCAzMDEgMjMgTCAyOTggMjMgTCAyODAgMjkgTCAyNzcgMzEgTCAyNzIgMzIgTCAyNTIgNDEgTCAyNTAgNDEgTCAyMTYgNTggTCAyMDkgNjMgTCAxOTkgNjggTCAxNzcgODMgTCAxNDggMTA2IEwgMTE0IDEzOSBMIDg4IDE3MCBMIDY0IDIwNSBMIDU0IDIyNCBMIDUyIDIyNiBMIDQwIDI1MCBMIDQwIDI1MiBMIDMyIDI2OSBMIDE5IDMwOCBMIDE5IDMxMSBMIDE0IDMyOCBMIDExIDM0NyBMIDEwIDM0OCBMIDggMzY4IEwgNyAzNjkgTCA3IDM3NyBMIDYgMzc4IEwgNiAzODggTCA1IDM4OSBMIDUgNDA1IEwgNCA0MDYgTCA0IDQzMiBMIDUgNDMzIEwgNCA0MzUgTCA1IDQzNiBMIDUgNDUzIEwgNiA0NTQgTCA3IDQ3NSBMIDggNDc2IEwgOCA0ODIgTCA5IDQ4MyBMIDkgNDg5IEwgMTAgNDkwIEwgMTIgNTA1IEwgMTQgNTEwIEwgMTYgNTIyIEwgMjAgNTMzIEwgMjAgNTM2IEwgMjcgNTU3IEwgMzYgNTc3IEwgMzYgNTc5IEwgNDggNjAzIEwgNzUgNjQ2IEwgOTkgNjc3IEwgMTI3IDcwNyBMIDE1NSA3MzIgTCAxOTcgNzYyIEwgMjM1IDc4MyBMIDIzNyA3ODMgTCAyNDYgNzg4IEwgMjQ4IDc4OCBMIDI1NSA3OTIgTCAyNTcgNzkyIEwgMjcwIDc5OCBMIDMwNCA4MDkgTCAzMTEgODEwIEwgMzIzIDgxNCBMIDM0MiA4MTcgTCAzNDMgODE4IEwgMzU1IDgxOSBMIDM2MiA4MjEgTCAzNzcgODIyIEwgMzM5IDc5MSBMIDMyMCA3NzMgTCAyNjIgNzEyIEwgMjQxIDcwMSBMIDIxMyA2ODIgTCAxODkgNjYyIEwgMTYyIDYzNCBMIDEzOSA2MDUgTCAxMTggNTcxIEwgOTkgNTI5IEwgOTYgNTE4IEwgOTQgNTE1IEwgOTQgNTEyIEwgOTIgNTA4IEwgOTIgNTA1IEwgOTAgNTAxIEwgOTAgNDk4IEwgODYgNDg1IEwgODQgNDcwIEwgODMgNDY5IEwgODMgNDY0IEwgODIgNDYzIEwgODEgNDQ2IEwgODAgNDQ1IEwgODAgNDMyIEwgNzkgNDMxIEwgODAgMzkwIEwgODEgMzg5IEwgODEgMzgxIEwgODIgMzgwIEwgODMgMzY3IEwgODQgMzY2IEwgODYgMzUyIEwgODggMzQ3IEwgODggMzQzIEwgOTAgMzM5IEwgOTEgMzMyIEwgMTAwIDMwNCBMIDEwOCAyODcgTCAxMDggMjg1IEwgMTIyIDI1NyBMIDEzNiAyMzQgTCAxNTEgMjEzIEwgMTY1IDE5NiBMIDE5NCAxNjcgTCAyMjYgMTQyIEwgMjU3IDEyMyBMIDI5OSAxMDQgTCAzMTMgMTAwIEwgMzE2IDk4IEwgMzE5IDk4IEwgMzI2IDk1IEwgMzI5IDk1IEwgMzMzIDkzIEwgMzM2IDkzIEwgMzQ5IDg5IEwgMzY0IDg3IEwgMzY1IDg2IEwgMzcwIDg2IEwgMzcxIDg1IEwgMzc2IDg1IEwgMzc3IDg0IEwgMzk0IDgzIEwgMzk1IDgyIEwgNDM1IDgxIEwgNDM2IDgyIEwgNDUzIDgyIEwgNDU0IDgzIEwgNDYzIDgzIEwgNDY0IDg0IEwgNDc4IDg1IEwgNDc5IDg2IEwgNDg0IDg2IEwgNDg1IDg3IEwgNDg5IDg3IEwgNDkwIDg4IEwgNDk0IDg4IEwgNDk1IDg5IEwgNDk5IDg5IEwgNTAwIDkwIEwgNTE1IDkzIEwgNTQzIDEwMiBMIDU0NiAxMDQgTCA1NjMgMTEwIEwgNjA1IDEzMiBMIDYxNiAxNDAgTCA2MjIgMTQzIEwgNjQyIDE1OCBMIDY1NyAxNzEgTCA2ODIgMTk2IEwgNjk0IDIxMCBMIDcxNCAyMzggTCA3MjMgMjUzIEwgNzI2IDI2MCBMIDcyOCAyNjIgTCA3MzYgMjc4IEwgNzM2IDI4MCBMIDc0MCAyODcgTCA3NDAgMjg5IEwgNzQ2IDMwMiBMIDc0NyAzMDcgTCA3NDkgMzEwIEwgNzQ5IDMxMyBMIDc1OCAzNDAgTCA3NTggMzQzIEwgNzYyIDM1NiBMIDc2MiAzNjAgTCA3OTQgMzUwIEwgNzk3IDM0OCBMIDgwMCAzNDggTCA4MjQgMzM5IEwgODMwIDMzOCBMIDgzNiAzMzUgTCA4MzUgMzM0IEwgODM1IDMzMCBMIDgzNCAzMjkgTCA4MzEgMzE0IEwgODI3IDMwMyBMIDgyNyAzMDAgTCA4MTcgMjcxIEwgODA4IDI1MSBMIDgwOCAyNDkgTCA3ODggMjEwIEwgNzc4IDE5NSBMIDc3NyAxOTIgTCA3NzQgMTg5IEwgNzczIDE4NiBMIDc1MSAxNTcgTCA3MzggMTQyIEwgNzExIDExNSBMIDY5NSAxMDEgTCA2NjkgODEgTCA2NDAgNjIgTCA2MDAgNDEgTCA1OTggNDEgTCA1NzYgMzEgTCA1NjggMjkgTCA1NjUgMjcgTCA1NTMgMjMgTCA1NTAgMjMgTCA1NDYgMjEgTCA1NDMgMjEgTCA1MzkgMTkgTCA1MzYgMTkgTCA1MjMgMTUgTCA1MTkgMTUgTCA1MTggMTQgTCA1MTQgMTQgTCA1MTMgMTMgTCA1MDkgMTMgTCA1MDMgMTEgTCA0OTggMTEgWiIgZmlsbD0iIzA1MUQ0MyIgZmlsbC1ydWxlPSJldmVub2RkIi8+CjxwYXRoIGQ9Ik0gODc5IDM4NCBMIDg3NyAzODIgTCA4NzMgMzg0IEwgODY5IDM4NCBMIDg1NiAzODggTCA4NDMgMzkwIEwgODM5IDM5MiBMIDgzNSAzOTIgTCA4MjIgMzk2IEwgODE4IDM5NiBMIDgxNCAzOTggTCA4MDkgMzk4IEwgODA1IDQwMCBMIDc5MiA0MDIgTCA3ODggNDA0IEwgNzg0IDQwNCBMIDc3MiA0MDggTCA3NjcgNDA4IEwgNzYzIDQxMCBMIDc1MCA0MTIgTCA3NDYgNDE0IEwgNzMzIDQxNiBMIDcyOSA0MTggTCA3MjUgNDE4IEwgNzI0IDQxOSBMIDY5MyA0MjYgTCA2OTIgNDI3IEwgNjkzIDQzMCBMIDcwNiA0MzcgTCA3MTEgNDQxIEwgNzE2IDQ0MyBMIDcyMSA0NDcgTCA3MjYgNDQ5IEwgNzMxIDQ1MyBMIDczNiA0NTUgTCA3NDEgNDU5IEwgNzM1IDQ2NCBMIDczMiA0NjggTCA3MTUgNDgyIEwgNzA4IDQ5MCBMIDY5MyA1MDIgTCA2ODggNTA4IEwgNjgxIDUxMyBMIDY3MSA1MjIgTCA2NjggNTI2IEwgNjYyIDUzMCBMIDY2MSA1MzIgTCA2NTEgNTQwIEwgNjQ4IDU0NCBMIDYxMSA1NzYgTCA2MDYgNTgyIEwgNTkxIDU5NCBMIDU4NiA2MDAgTCA1NjkgNjE0IEwgNTY2IDYxOCBMIDU0NyA2MzQgTCA1NDQgNjM4IEwgNTA1IDY3MiBMIDUwMiA2NzYgTCA0OTQgNjgyIEwgNDgzIDY5MiBMIDQ3OCA2OTggTCA0NzAgNzA0IEwgNDUwIDcyMyBMIDQ0NSA3MjAgTCA0NDIgNzE2IEwgNDIzIDcwMCBMIDQyMiA2OTggTCA0MDEgNjgwIEwgMzk2IDY3NCBMIDM3NyA2NTggTCAzNzYgNjU2IEwgMzU4IDY0MCBMIDM1MyA2NDMgTCAzNDUgNjUwIEwgMzQyIDY1NCBMIDMyNyA2NjYgTCAzMjQgNjcwIEwgMzA5IDY4MiBMIDMwOSA2ODMgTCAzMDMgNjg4IEwgMzA0IDY5MSBMIDM3OCA3NjEgTCAzOTUgNzc5IEwgNDQyIDgyMyBMIDQ0OSA4MzEgTCA0NTEgODMxIEwgNDU4IDgyNSBMIDQ1OSA4MjMgTCA0NzYgODA5IEwgNDc5IDgwNSBMIDUxNCA3NzUgTCA1MTcgNzcxIEwgNTMyIDc1OSBMIDUzNSA3NTUgTCA1NzAgNzI1IEwgNTczIDcyMSBMIDU4MCA3MTYgTCA2MDkgNjg5IEwgNjI2IDY3NSBMIDYyOSA2NzEgTCA2NDQgNjU5IEwgNjQ0IDY1OCBMIDY1NiA2NDcgTCA2NjQgNjQxIEwgNjY3IDYzNyBMIDY3NCA2MzIgTCA2ODQgNjIzIEwgNjg1IDYyMSBMIDY5MyA2MTUgTCA3MDMgNjA1IEwgNzM4IDU3NSBMIDc0MSA1NzEgTCA3NzQgNTQzIEwgNzc5IDUzNyBMIDc4NSA1MzMgTCA4MDQgNTE1IEwgODIzIDU0MCBMIDgyNSA1NDQgTCA4MjkgNTQ4IEwgODMxIDU1MiBMIDgzNSA1NTYgTCA4MzcgNTYwIEwgODQwIDU2MyBMIDg0MiA1NjMgTCA4NDQgNTU4IEwgODQ0IDU1MiBMIDg0NiA1NDcgTCA4NDYgNTQyIEwgODQ4IDUzNyBMIDg0OCA1MzIgTCA4NTAgNTI3IEwgODUwIDUyMiBMIDg1MiA1MTcgTCA4NTIgNTEyIEwgODU0IDUwNyBMIDg1NiA0OTIgTCA4NTggNDg4IEwgODU4IDQ4MyBMIDg2MCA0NzggTCA4NjIgNDY0IEwgODY0IDQ1OSBMIDg2NCA0NTQgTCA4NjYgNDQ5IEwgODY2IDQ0NCBMIDg2OCA0MzkgTCA4NjggNDM0IEwgODcwIDQyOSBMIDg3MCA0MjQgTCA4NzIgNDE5IEwgODcyIDQxNCBMIDg3NCA0MTAgTCA4NzQgNDA1IEwgODc2IDQwMCBMIDg3NiAzOTYgTCA4NzcgMzk1IEwgODc3IDM5MSBaIiBmaWxsPSIjRkY2NDAwIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiLz4KPC9zdmc+";var ie=require("react");var Hd=require("react"),Xd=require("react/jsx-runtime"),qd={pathname:"/workbench/control",search:"",hash:"",state:null,key:"initial"},Ka=qd,qo=0,_n=new Set,Un=null;function $d(){for(let e of[..._n])e()}function rp(e){return _n.add(e),()=>{_n.delete(e)}}function Ud(){return Ka}function Hn(e){Un=e}function Gd(){Ka=qd,Un=null,qo=0,$d()}function ip(e){if(typeof e=="string"){let a=e.indexOf("#"),t=a>=0?e.slice(a):"",s=a>=0?e.slice(0,a):e,o=s.indexOf("?"),n=o>=0?s.slice(0,o):s,i=o>=0?s.slice(o):"";return{pathname:n||Ka.pathname,search:i,hash:t,state:null,key:`route-${++qo}`}}if(e!==null&&typeof e=="object"){let a=e;return{pathname:a.pathname??Ka.pathname,search:a.search??"",hash:a.hash??"",state:a.state??null,key:`route-${++qo}`}}return{...Ka,key:`route-${++qo}`}}function Vd(){return(0,Hd.useSyncExternalStore)(rp,Ud,Ud)}function Wd(){return!0}function lo(){return(e,a)=>{let t=ip(e);t.pathname===Ka.pathname&&t.search===Ka.search&&t.hash===Ka.hash||(Ka=t,$d())}}function qn({to:e,replace:a,children:t,onClick:s,...o}){let n=lo(),d=e!==null&&typeof e=="object"?e:null,v=d?.search??(typeof e=="string"&&e.includes("?")?e.slice(e.indexOf("?")):""),y=typeof e=="string"&&v==="",h=y?"#no996-workbench":`${d?.pathname??(typeof e=="string"?e.split("?")[0]:"/workbench/control")}${v}`;function k(L){if(s?.(L),!(L.defaultPrevented||L.button!==0||L.metaKey||L.ctrlKey||L.shiftKey||L.altKey)){if(L.preventDefault(),y){Un?.();return}n(e)}}return(0,Xd.jsx)("a",{...o,href:h,onClick:k,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/plugins/workbench-views/src/client/router-shim.tsx:155:10:a",children:t})}var Qd=require("react"),Vo=!1,$n=null,$o=null,Gn=new Set;function Go(){for(let e of[...Gn])e()}function dp(e){return Gn.add(e),()=>{Gn.delete(e)}}function Kd(){return Vo}function Yd(e){Vo!==e&&(Vo=e,Go())}function Zd(e){return $o?.(),Vo=e.dark,$n=e.setMode,$o=e.subscribe(Go),Go(),()=>{$o?.(),$o=null,$n=null,Go()}}function Jd(){return{dark:(0,Qd.useSyncExternalStore)(dp,Kd,Kd),setMode:a=>{$n?.(a)}}}var lp="control",Nt="/workbench/control",Vn=[{id:"home",label:"总控台",description:"指挥、任务与复核"},{id:"agents",label:"智能体",description:"岗位与团队协作"},{id:"tools",label:"工具",description:"内容、电商与音视频"},{id:"projects",label:"项目",description:"任务、交付与审核"}],cp=[["control","home","平面指挥","组织协作、任务分配、复核和退回。"],["space","home","3D 空间","按工作空间查看场景与岗位占位。"],["group","agents","团队沟通","项目群聊、岗位交接、附件与人工复核。"],["team","agents","我的团队","团队与成员信息；岗位预设和实际成员分开。"],["roles","agents","岗位预设","复用工作方法，不自动创建运行会话。"],["architecture","agents","编辑架构","示例协作图支持新增和调整岗位关系。"],["projects","projects","我的项目","项目关联工作区、任务、交付与参考资料。"],["tasks","projects","我的任务","当前空间的任务列表与阶段摘要。"],["review","home","待我审核","业务成果复核，区别于原生工具授权审批。"],["persona","tools","人设账号卡","填写创作者定位、表达风格与边界。"],["archive","tools","人设档案","查看和编辑一份人设的完整内容。"],["product-hub","tools","产品中心","维护产品基础信息、卖点和母文档。"],["position","tools","产品定位","梳理核心人群、场景和差异点。"],["titles","tools","爆款标题","围绕主题探索不同标题切入角度。"],["video-script","tools","视频脚本","按镜头整理短视频脚本与节奏。"],["live-script","tools","直播脚本","编排直播段落、要点与互动提示。"],["xiaohongshu","tools","小红书工坊","图文笔记的正文、图片和发布前检查。"],["wechat-article","tools","公众号工坊","长文编辑、排版与审稿。"],["panels","tools","我的面板","把做事方法保存成可复用的工作模板。"],["product-images","tools","产品细节图","规划白底主图、口感细节与场景图。"],["posters","tools","模板海报","调整海报模板、标题、尺寸和主视觉。"],["poster-remake","tools","海报复刻","参考已授权构图，替换产品与文案。"],["detail-page","tools","电商详情页","从资料到分屏内容和视觉预览。"],["moments","tools","朋友圈运营","安排一周发圈主题与内容草稿。"],["voice","tools","配音工坊","稿纸编辑、音色选择与参数试听。"],["digital-human","tools","数字人","组织口播形象、声音与分段画面。"],["extension","tools","采集与素材","查看采集插件状态、权限与安装说明。"]];function up(e){let[a,t,s,o]=e;return{id:a,group:t,label:s,description:o,migrated:!1,requiredCapabilities:["page.read","reference.preview","draft.local"],previewNotice:"布局已接入，业务组件尚未迁移；此处不提交任务或调用模型。"}}var Ia=cp.map(up);if(Ia.length!==27||new Set(Ia.map(e=>e.id)).size!==27)throw new Error("超级工作台预览资产必须包含 27 个唯一视图");function co(e){let a=Ia.find(t=>t.id===e);if(!a)throw new Error(`未知的超级工作台页面：${e}`);return a}function Wn(e){return Ia.filter(a=>a.group===e)}function el(e){let t=new URLSearchParams(e.startsWith("?")?e:`?${e}`).get("swb");return t===null?null:!t||t==="1"?lp:Ia.some(s=>s.id===t)?t:null}function Qt(e){return`?${new URLSearchParams({swb:e}).toString()}`}var mt={spaces:[{id:"sample-space-a",label:"内容工作室（示例空间）",state:"ready",sample:!0},{id:"sample-space-b",label:"新店铺（示例空间）",state:"stopped",sample:!0}],workspaces:[{ref:"sample-workspace-a",spaceId:"sample-space-a",label:"新品上市（示例工作区）",sample:!0},{ref:"sample-workspace-b",spaceId:"sample-space-b",label:"店铺筹备（示例工作区）",sample:!0}],sessions:[]};var al={home:"首页",agents:"智能体",tools:"工具",projects:"项目"};function Wo(e){return Number.isFinite(e)?Math.round(Math.min(315,Math.max(174,e))):211}function tl(e,a,t=12){switch(a){case"ArrowLeft":return Wo(e-t);case"ArrowRight":return Wo(e+t);case"Home":return 174;case"End":return 315;default:return null}}function sl(e){return e!=="home"}var pp={ready:{tone:"ok",label:"就绪 · 示例",shortLabel:"就绪"},stopped:{tone:"idle",label:"未启动 · 示例",shortLabel:"未启动"},starting:{tone:"busy",label:"启动中 · 示例",shortLabel:"启动中"},draining:{tone:"busy",label:"收尾中 · 示例",shortLabel:"收尾中"},error:{tone:"error",label:"启动失败 · 示例",shortLabel:"启动失败"}};function Xo(e){return pp[e]}var Yt=["page.read","reference.preview","draft.local","space.read","workspace.read"];function Zt(...e){return e}function fp(e){let a=e.superPages??e.default;return a?Array.isArray(a)?a:[a]:[]}function Ko(e){let a=new Set(Ia.map(o=>o.id)),t=new Map,s=[];for(let[o,n]of Object.entries(e)){if(!n||typeof n!="object"){s.push(`${o}: 注册模块必须导出页面数组`);continue}let i=fp(n);if(i.length===0){s.push(`${o}: 未导出 superPages 或默认页面数组`);continue}for(let d of i){if(!d||typeof d!="object"||typeof d.pageId!="string"){s.push(`${o}: 页面注册缺少 pageId`);continue}if(!a.has(d.pageId)){s.push(`${o}: 未知页面 ${d.pageId}`);continue}let v=d.component;if(!(typeof v=="function"||typeof v=="object"&&v!==null)){s.push(`${o}: 页面 ${d.pageId} 缺少可渲染的 component`);continue}if(t.has(d.pageId)){s.push(`${o}: 页面 ${d.pageId} 被重复注册，已忽略后一项`);continue}t.set(d.pageId,d)}}return{byPageId:t,issues:s}}function mp(e,a,t=Yt){let s=new Set(t);return[...new Set([...e.requiredCapabilities,...a?.requiredCapabilities??[]])].filter(n=>!s.has(n))}function ol(e,a,t=Yt){let s=a.byPageId.get(e.id)??null;if(!s)return{kind:"placeholder"};let o=mp(e,s,t);return o.length>0?{kind:"missing-capabilities",registration:s,missing:o}:{kind:"registered",registration:s}}var Za=require("react");var Ee=require("react"),yl=require("react-dom"),Jo=require("@deepseek-ai/dsh-client-ui-primitives");var nl=`/* No996 Workbench shared UI layer v3 — 记忆 / 知识库 plugin-owned surfaces.
 * Semantic tokens follow the host theme and the 今天不加班 brand override
 * (--dsw-alias-*). Never target :root, body or host-owned selectors.
 * Both plugin bundles import this file as text and inject it inside their own
 * <style data-plugin="..."> element. */

.wb-ui {
  --wb-bg: var(--dsw-alias-bg-base, #fbfbfc);
  --wb-surface: var(--dsw-alias-bg-layer-1, #ffffff);
  --wb-surface-2: var(--dsw-alias-bg-layer-2, #f7f8fa);
  --wb-surface-3: var(--dsw-alias-bg-layer-3, #f1f3f5);
  --wb-fg: var(--dsw-alias-label-primary, #0a0b0d);
  --wb-fg-2: var(--dsw-alias-label-secondary, #63666e);
  --wb-muted: var(--dsw-alias-label-tertiary, #81858c);
  --wb-border: var(--dsw-alias-border-l1, rgba(9, 9, 11, 0.07));
  --wb-border-strong: var(--dsw-alias-border-l2, rgba(9, 9, 11, 0.13));
  --wb-border-stronger: var(--dsw-alias-border-l3, rgba(9, 9, 11, 0.16));
  --wb-hover: var(--dsw-alias-interactive-bg-hover, rgba(5, 29, 67, 0.05));
  --wb-active: var(--dsw-alias-interactive-bg-active, rgba(255, 100, 0, 0.1));
  --wb-accent: var(--dsw-alias-brand-primary, #ff6400);
  --wb-accent-hover: var(--dsw-alias-button-primary-hover, color-mix(in srgb, var(--wb-accent) 88%, #000));
  --wb-accent-soft: color-mix(in srgb, var(--wb-accent) 9%, transparent);
  --wb-on-accent: var(--dsw-alias-label-primary-foreground, var(--wb-bg));
  --wb-ok: var(--dsw-alias-state-success-primary, #188a5a);
  --wb-ok-soft: color-mix(in srgb, var(--wb-ok) 12%, transparent);
  --wb-warn: var(--dsw-alias-state-warn-primary, #a76a00);
  --wb-warn-soft: color-mix(in srgb, var(--wb-warn) 13%, transparent);
  --wb-danger: var(--dsw-alias-state-error-primary, #c93b3b);
  --wb-danger-soft: color-mix(in srgb, var(--wb-danger) 11%, transparent);
  --wb-focus: var(--dsw-focus-ring-color, var(--wb-accent));
  --wb-elevation: var(--dsw-elevation-panel, 0 14px 36px -14px rgba(9, 11, 17, 0.22), 0 3px 10px -6px rgba(9, 11, 17, 0.1));
  --wb-font: var(--dsw-font-family, 'Alibaba PuHuiTi', -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Microsoft YaHei', sans-serif);
  --wb-radius-sm: 6px;
  --wb-radius-md: 10px;
  --wb-radius-lg: 12px;
  --wb-control-h: 36px;
  --wb-control-h-sm: 30px;
  --wb-fs-xs: 11.5px;
  --wb-fs-sm: 12.5px;
  --wb-fs-base: 13.5px;
  --wb-fs-md: 15px;
  --wb-fs-lg: 18px;
  --wb-fs-xl: 20px;
  --wb-line: 1.55;
  --wb-weight-strong: 600;
  --wb-gutter: clamp(16px, 1.7vw, 24px);
  --wb-topbar-h: 64px;
  --wb-z-popover: 1300;
  color: var(--wb-fg);
  font-family: var(--wb-font);
  font-size: var(--wb-fs-base);
  line-height: var(--wb-line);
}

.wb-ui *,
.wb-ui *::before,
.wb-ui *::after {
  box-sizing: border-box;
}

.wb-ui :where(button, input, textarea) {
  font: inherit;
  color: inherit;
}

.wb-ui :where(button, a, summary, [tabindex]):focus-visible {
  outline: 2px solid var(--wb-focus);
  outline-offset: 2px;
}

.wb-ui :where(input, textarea):focus-visible {
  outline: none;
}

.wb-ui ::selection {
  background: var(--wb-accent-soft);
}

/* ----------------------------- page shell ----------------------------- */

.wb-page {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  background: var(--wb-bg);
  color: var(--wb-fg);
  font-family: var(--wb-font);
  font-size: var(--wb-fs-base);
  line-height: var(--wb-line);
}

.wb-page__body {
  flex: 1 1 auto;
  min-height: 0;
  min-width: 0;
  overflow: auto;
  padding: 20px var(--wb-gutter) 32px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.wb-page__body--fill {
  overflow: hidden;
  padding: 16px var(--wb-gutter) 16px;
  gap: 12px;
}

/* ------------------------------- topbar ------------------------------- */

.wb-topbar {
  flex: none;
  min-width: 0;
  padding: 0 var(--wb-gutter);
  border-bottom: 1px solid var(--wb-border);
  background: var(--wb-bg);
  color: var(--wb-fg);
}

.wb-topbar__row {
  display: flex;
  align-items: stretch;
  gap: 0;
  height: calc(var(--wb-topbar-h) - 1px);
  min-height: calc(var(--wb-topbar-h) - 1px);
  min-width: 0;
}

.wb-topbar__title {
  margin: 0;
  align-self: center;
  flex: none;
  color: var(--wb-fg);
  font-size: 20px;
  font-weight: 600;
  line-height: 28px;
  letter-spacing: 0.01em;
  white-space: nowrap;
}

.wb-topbar__back {
  align-self: center;
  margin: 0 6px 0 -8px;
}

.wb-topbar__tabs {
  display: flex;
  align-items: stretch;
  gap: 22px;
  margin-left: 22px;
  min-width: 0;
  flex: 0 1 auto;
  overflow-x: auto;
  scrollbar-width: none;
}

.wb-topbar__tabs::-webkit-scrollbar {
  display: none;
}

.wb-topbar__tab {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0 1px;
  border: 0;
  background: transparent;
  color: var(--wb-fg-2);
  font-family: inherit;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.4;
  white-space: nowrap;
  cursor: pointer;
  flex: none;
  transition: color 0.14s ease;
}

.wb-topbar__tab:hover {
  color: var(--wb-fg);
}

.wb-topbar__tab.is-active,
.wb-topbar__tab[aria-selected="true"] {
  color: var(--wb-fg);
  font-weight: 600;
}

.wb-topbar__tab.is-active::after,
.wb-topbar__tab[aria-selected="true"]::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 2px;
  border-radius: 2px 2px 0 0;
  background: var(--wb-accent);
}

.wb-tab__count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 17px;
  height: 17px;
  padding: 0 4px;
  border-radius: 5px;
  background: var(--wb-surface-2);
  color: var(--wb-fg-2);
  font-size: var(--wb-fs-xs);
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  line-height: 17px;
}

.wb-tab__count.is-hot,
.wb-tab__count.is-accent {
  background: var(--wb-accent-soft);
  color: var(--wb-accent);
}

.wb-topbar__actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: none;
  align-self: center;
  margin-left: auto;
  padding-left: 16px;
  min-width: 0;
}

.wb-topbar__actions .wb-btn {
  height: 36px;
}

/* ------------------------------- buttons ------------------------------ */

.wb-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: var(--wb-control-h);
  padding: 0 14px;
  border: 1px solid transparent;
  border-radius: var(--wb-radius-md);
  background: transparent;
  color: var(--wb-fg);
  font-family: inherit;
  font-size: var(--wb-fs-base);
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  user-select: none;
  flex: none;
  transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease, opacity 0.14s ease, transform 0.1s ease;
}

.wb-btn:hover:not(:disabled) {
  background: var(--wb-hover);
}

.wb-btn:active:not(:disabled) {
  transform: translateY(0.5px);
}

.wb-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.wb-btn--sm {
  height: var(--wb-control-h-sm);
  padding: 0 11px;
  border-radius: 8px;
  font-size: var(--wb-fs-sm);
  gap: 5px;
}

.wb-btn--lg {
  height: 40px;
  padding: 0 18px;
}

.wb-btn--icon {
  width: var(--wb-control-h);
  padding: 0;
}

.wb-btn--sm.wb-btn--icon,
.wb-btn--icon.wb-btn--sm {
  width: var(--wb-control-h-sm);
}

.wb-btn__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
}

.wb-btn--primary {
  background: var(--wb-accent);
  border-color: var(--wb-accent);
  color: var(--wb-on-accent);
  font-weight: 600;
}

.wb-btn--primary:hover:not(:disabled) {
  background: var(--wb-accent-hover);
  border-color: var(--wb-accent-hover);
  color: var(--wb-on-accent);
}

.wb-btn--outline {
  background: var(--wb-surface);
  border-color: var(--wb-border-strong);
  color: var(--wb-fg);
}

.wb-btn--outline:hover:not(:disabled) {
  background: var(--wb-surface-2);
  border-color: var(--wb-border-stronger);
}

.wb-btn--ghost {
  background: transparent;
  border-color: transparent;
  color: var(--wb-fg-2);
}

.wb-btn--ghost:hover:not(:disabled) {
  background: var(--wb-hover);
  color: var(--wb-fg);
}

.wb-btn--danger {
  background: var(--wb-danger);
  border-color: var(--wb-danger);
  color: #ffffff;
  font-weight: 600;
}

.wb-btn--danger:hover:not(:disabled) {
  background: color-mix(in srgb, var(--wb-danger) 88%, #000);
  border-color: color-mix(in srgb, var(--wb-danger) 88%, #000);
}

.wb-btn--danger-ghost {
  background: transparent;
  border-color: transparent;
  color: var(--wb-danger);
}

.wb-btn--danger-ghost:hover:not(:disabled) {
  background: var(--wb-danger-soft);
  color: var(--wb-danger);
}

.wb-spinner {
  width: 14px;
  height: 14px;
  flex: none;
  border: 2px solid currentColor;
  border-right-color: transparent;
  border-radius: 50%;
  animation: wb-spin 0.7s linear infinite;
}

@keyframes wb-spin {
  to { transform: rotate(360deg); }
}

.wb-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border: 0;
  border-radius: var(--wb-radius-md);
  background: transparent;
  color: var(--wb-fg-2);
  cursor: pointer;
  flex: none;
}

.wb-icon-btn:hover {
  background: var(--wb-hover);
  color: var(--wb-fg);
}

.wb-link {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 0;
  border: 0;
  border-radius: 3px;
  background: transparent;
  color: var(--wb-accent);
  font: inherit;
  cursor: pointer;
  white-space: nowrap;
}

.wb-link:hover {
  text-decoration: underline;
  text-underline-offset: 2px;
}

.wb-pressable {
  appearance: none;
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.wb-pressable:disabled {
  cursor: not-allowed;
}

/* ------------------------------ segmented ----------------------------- */

.wb-seg {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  height: var(--wb-control-h);
  padding: 3px;
  border: 1px solid var(--wb-border-strong);
  border-radius: var(--wb-radius-md);
  background: var(--wb-surface-2);
  flex: none;
}

.wb-seg__item {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  height: 28px;
  padding: 0 12px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--wb-fg-2);
  font-family: inherit;
  font-size: var(--wb-fs-sm);
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
}

.wb-seg__item:hover:not(:disabled) {
  color: var(--wb-fg);
}

.wb-seg__item.is-active,
.wb-seg__item[aria-selected="true"] {
  background: var(--wb-surface);
  color: var(--wb-fg);
  font-weight: 600;
  box-shadow: 0 1px 3px rgba(9, 11, 17, 0.08);
}

.wb-seg__item:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.wb-seg--sm {
  height: var(--wb-control-h-sm);
  padding: 2px;
  border-radius: 8px;
}

.wb-seg--sm .wb-seg__item {
  height: 24px;
  padding: 0 9px;
  border-radius: 6px;
  font-size: 12px;
}

/* ------------------------------- toolbar ------------------------------ */

.wb-toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  min-width: 0;
}

.wb-filters {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  min-width: 0;
}

.wb-toolbar__spacer {
  flex: 1 1 auto;
}

.wb-search {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1 1 260px;
  min-width: 160px;
  max-width: 560px;
  height: var(--wb-control-h);
  padding: 0 10px 0 12px;
  border: 1px solid var(--wb-border-strong);
  border-radius: var(--wb-radius-md);
  background: var(--wb-surface);
  color: var(--wb-muted);
  transition: border-color 0.14s ease;
}

.wb-search:hover {
  border-color: var(--wb-border-stronger);
}

.wb-search:focus-within {
  border-color: var(--wb-border-stronger);
}

.wb-search--sm {
  height: var(--wb-control-h-sm);
  border-radius: 8px;
  padding: 0 8px 0 10px;
}

.wb-search--full {
  max-width: none;
  width: 100%;
}

.wb-search__icon {
  flex: none;
  color: var(--wb-muted);
}

.wb-search__input {
  flex: 1 1 auto;
  min-width: 0;
  height: 100%;
  padding: 0;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--wb-fg);
  font-family: inherit;
  font-size: var(--wb-fs-base);
}

.wb-search__input::placeholder {
  color: var(--wb-muted);
}

.wb-search__clear {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--wb-muted);
  cursor: pointer;
  flex: none;
}

.wb-search__clear:hover {
  background: var(--wb-hover);
  color: var(--wb-fg);
}

/* ------------------------------- fields ------------------------------- */

.wb-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.wb-field__label {
  color: var(--wb-fg-2);
  font-size: var(--wb-fs-sm);
  font-weight: 500;
  line-height: 1.4;
}

.wb-field__hint {
  margin: 0;
  color: var(--wb-muted);
  font-size: var(--wb-fs-sm);
  line-height: 1.5;
}

.wb-field__error {
  margin: 0;
  color: var(--wb-danger);
  font-size: var(--wb-fs-sm);
  line-height: 1.5;
}

/* ------------------------------ checkbox ------------------------------ */

.wb-checkbox-field {
  gap: 4px;
}
.wb-checkbox {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  min-height: var(--wb-control-h-sm);
  padding: 2px 0;
  color: var(--wb-fg);
  font-size: var(--wb-fs-base);
  line-height: 1.45;
  cursor: pointer;
  user-select: none;
}
.wb-checkbox__input {
  position: relative;
  flex: none;
  width: 16px;
  height: 16px;
  margin: 0;
  padding: 0;
  appearance: none;
  -webkit-appearance: none;
  border: 1.5px solid var(--wb-border-stronger);
  border-radius: 4px;
  background: var(--wb-surface);
  cursor: pointer;
  transition: background-color 0.14s ease, border-color 0.14s ease;
}
.wb-checkbox__input::after {
  content: "";
  position: absolute;
  left: 4px;
  top: 1px;
  width: 5px;
  height: 9px;
  border: solid var(--wb-on-accent);
  border-width: 0 2px 2px 0;
  opacity: 0;
  transform: rotate(45deg) scale(0);
  transition: transform 0.12s ease, opacity 0.12s ease;
}
.wb-checkbox:hover .wb-checkbox__input:not(:disabled) {
  border-color: var(--wb-accent);
}
.wb-checkbox__input:checked {
  border-color: var(--wb-accent);
  background: var(--wb-accent);
}
.wb-checkbox:hover .wb-checkbox__input:checked:not(:disabled) {
  border-color: var(--wb-accent-hover);
  background: var(--wb-accent-hover);
}

.wb-checkbox__input:checked::after {
  opacity: 1;
  transform: rotate(45deg) scale(1);
}

.wb-checkbox .wb-checkbox__input:focus-visible {
  outline: 2px solid var(--wb-focus);
  outline-offset: 2px;
}

.wb-checkbox__label {
  min-width: 0;
  color: var(--wb-fg);
}

.wb-switch {
  display: inline-flex;
  align-items: center;
  min-height: 30px;
}

.wb-checkbox.is-disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

.wb-checkbox.is-disabled .wb-checkbox__input {
  cursor: not-allowed;
}

.wb-checkbox-field.has-error .wb-checkbox__input {
  border-color: var(--wb-danger);
}

.wb-checkbox-field.has-error .wb-checkbox__input:checked {
  border-color: var(--wb-danger);
  background: var(--wb-danger);
}

@media (prefers-reduced-motion: reduce) {
  .wb-checkbox__input,
  .wb-checkbox__input::after {
    transition: none;
  }
}

.wb-input {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  height: var(--wb-control-h);
  padding: 0 12px;
  border: 1px solid var(--wb-border-strong);
  border-radius: var(--wb-radius-md);
  background: var(--wb-surface);
  color: var(--wb-muted);
  transition: border-color 0.14s ease;
}

.wb-input:hover {
  border-color: var(--wb-border-stronger);
}

.wb-input:focus-within {
  border-color: var(--wb-border-stronger);
}

.wb-input--sm {
  height: var(--wb-control-h-sm);
  border-radius: 8px;
  padding: 0 10px;
}

.wb-input__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  color: var(--wb-muted);
}

.wb-input__el {
  flex: 1 1 auto;
  min-width: 0;
  height: 100%;
  padding: 0;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--wb-fg);
  font-family: inherit;
  font-size: var(--wb-fs-base);
}

.wb-input__el::placeholder {
  color: var(--wb-muted);
}

.wb-field.has-error .wb-input,
.wb-field.has-error .wb-textarea {
  border-color: var(--wb-danger);
}

.wb-textarea {
  display: flex;
  min-width: 0;
  border: 1px solid var(--wb-border-strong);
  border-radius: var(--wb-radius-md);
  background: var(--wb-surface);
  transition: border-color 0.14s ease;
}

.wb-textarea:focus-within,
.wb-textarea:hover {
  border-color: var(--wb-border-stronger);
}

.wb-textarea textarea {
  flex: 1 1 auto;
  width: 100%;
  min-height: 120px;
  min-width: 0;
  padding: 10px 12px;
  border: 0;
  outline: none;
  resize: vertical;
  background: transparent;
  color: var(--wb-fg);
  font-family: inherit;
  font-size: var(--wb-fs-base);
  line-height: 1.65;
}

.wb-textarea textarea::placeholder {
  color: var(--wb-muted);
}

.wb-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
  max-width: 720px;
  min-width: 0;
}

.wb-form--wide {
  max-width: none;
}

.wb-form-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.wb-form-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  flex-wrap: wrap;
}

.wb-setting-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 12px 0;
  border-top: 1px solid var(--wb-border);
  min-width: 0;
}

.wb-setting-row__main {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.wb-setting-row__title {
  color: var(--wb-fg);
  font-size: var(--wb-fs-base);
  font-weight: 500;
  line-height: 1.45;
}

.wb-setting-row__hint {
  color: var(--wb-muted);
  font-size: var(--wb-fs-sm);
  line-height: 1.5;
}

/* ------------------------------- select ------------------------------- */

.wb-select-wrap {
  position: relative;
  display: inline-flex;
  min-width: 0;
  max-width: 100%;
}

.wb-select-wrap--field {
  display: flex;
  width: 100%;
}

.wb-select {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 100%;
  min-width: 0;
  height: var(--wb-control-h);
  padding: 0 10px 0 12px;
  border: 1px solid var(--wb-border-strong);
  border-radius: var(--wb-radius-md);
  background: var(--wb-surface);
  color: var(--wb-fg);
  font-family: inherit;
  font-size: var(--wb-fs-base);
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition: border-color 0.14s ease, background 0.14s ease;
}

.wb-select:hover:not(:disabled) {
  border-color: var(--wb-border-stronger);
}

.wb-select[aria-expanded="true"] {
  border-color: var(--wb-border-stronger);
}

.wb-select:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.wb-select--sm {
  height: var(--wb-control-h-sm);
  border-radius: 8px;
  padding: 0 8px 0 10px;
  font-size: var(--wb-fs-sm);
}

.wb-select--field {
  width: 100%;
  justify-content: space-between;
}

.wb-select__label {
  flex: none;
  color: var(--wb-muted);
  font-size: var(--wb-fs-sm);
  font-weight: 400;
}

.wb-select__value {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--wb-fg);
  font-weight: 500;
}

.wb-select--placeholder .wb-select__value {
  color: var(--wb-muted);
  font-weight: 400;
}

.wb-select__chevron {
  flex: none;
  color: var(--wb-fg-2);
  transition: transform 0.14s ease;
}

.wb-select[aria-expanded="true"] .wb-select__chevron {
  transform: rotate(180deg);
}

.wb-select__menu {
  position: fixed;
  z-index: var(--wb-z-popover, 1000);
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 6px;
  overflow-y: auto;
  border: 1px solid var(--wb-border);
  border-radius: var(--wb-radius-lg);
  background: var(--wb-surface);
  color: var(--wb-fg);
  box-shadow: var(--wb-elevation);
  box-sizing: border-box;
  font-family: var(--wb-font);
  font-size: var(--wb-fs-base);
  line-height: 1.45;
  animation: wb-pop-in 0.12s ease-out;
}

.wb-select__menu:focus {
  outline: none;
}

.wb-select__option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  min-height: 34px;
  padding: 6px 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--wb-fg);
  font-family: inherit;
  font-size: var(--wb-fs-base);
  line-height: 1.4;
  text-align: left;
  cursor: pointer;
}

.wb-select__option.is-active {
  background: var(--wb-hover);
}

.wb-select__option.is-selected {
  color: var(--wb-accent);
  font-weight: 600;
}

.wb-select__option:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.wb-select__option-label {
  min-width: 0;
  overflow-wrap: anywhere;
}

.wb-select__option-check {
  flex: none;
  color: var(--wb-accent);
}

@keyframes wb-pop-in {
  from { opacity: 0; transform: translateY(-3px) scale(0.985); }
  to { opacity: 1; transform: none; }
}

/* ------------------------------- menus -------------------------------- */

.wb-menu {
  position: fixed;
  z-index: var(--wb-z-popover, 1000);
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 6px;
  border: 1px solid var(--wb-border);
  border-radius: var(--wb-radius-lg);
  background: var(--wb-surface);
  color: var(--wb-fg);
  box-shadow: var(--wb-elevation);
  box-sizing: border-box;
  font-family: var(--wb-font);
  font-size: var(--wb-fs-base);
  line-height: 1.45;
  animation: wb-pop-in 0.12s ease-out;
}

.wb-menu__item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 34px;
  padding: 6px 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--wb-fg);
  font-family: inherit;
  font-size: var(--wb-fs-base);
  text-align: left;
  cursor: pointer;
}

.wb-menu__item:hover:not(:disabled),
.wb-menu__item:focus-visible {
  background: var(--wb-hover);
  outline: none;
}

.wb-menu__item.danger {
  color: var(--wb-danger);
}

.wb-menu__item:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.wb-menu__item-icon {
  display: inline-flex;
  flex: none;
  color: var(--wb-fg-2);
}

.wb-menu__item.danger .wb-menu__item-icon {
  color: var(--wb-danger);
}

.wb-menu__item-label {
  flex: 1 1 auto;
  min-width: 0;
}

.wb-menu__sep {
  height: 1px;
  margin: 4px;
  background: var(--wb-border);
  flex: none;
}

/* ------------------------------- chips -------------------------------- */

.wb-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 22px;
  padding: 0 7px;
  border-radius: 6px;
  background: var(--wb-surface-2);
  color: var(--wb-fg-2);
  font-size: var(--wb-fs-xs);
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
}

.wb-chip--accent {
  background: var(--wb-accent-soft);
  color: var(--wb-accent);
}

.wb-chip--ok {
  background: var(--wb-ok-soft);
  color: var(--wb-ok);
}

.wb-chip--warn {
  background: var(--wb-warn-soft);
  color: var(--wb-warn);
}

.wb-chip--danger {
  background: var(--wb-danger-soft);
  color: var(--wb-danger);
}

/* ------------------------------- banners ------------------------------ */

.wb-banner {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 9px 12px;
  border: 1px solid transparent;
  border-radius: var(--wb-radius-md);
  background: var(--wb-surface-2);
  color: var(--wb-fg);
  font-size: var(--wb-fs-sm);
  line-height: 1.55;
  min-width: 0;
}

.wb-banner__icon {
  flex: none;
  margin-top: 1px;
}

.wb-banner__text {
  flex: 1 1 auto;
  min-width: 0;
  overflow-wrap: anywhere;
}

.wb-banner__action {
  flex: none;
}

.wb-banner--error {
  border-color: color-mix(in srgb, var(--wb-danger) 30%, transparent);
  background: var(--wb-danger-soft);
}

.wb-banner--error .wb-banner__icon {
  color: var(--wb-danger);
}

.wb-banner--warn {
  border-color: color-mix(in srgb, var(--wb-warn) 30%, transparent);
  background: var(--wb-warn-soft);
}

.wb-banner--warn .wb-banner__icon {
  color: var(--wb-warn);
}

.wb-banner--ok {
  border-color: color-mix(in srgb, var(--wb-ok) 28%, transparent);
  background: var(--wb-ok-soft);
}

.wb-banner--ok .wb-banner__icon {
  color: var(--wb-ok);
}

.wb-banner--info {
  border-color: var(--wb-border);
  background: var(--wb-surface-2);
}

.wb-banner--info .wb-banner__icon {
  color: var(--wb-fg-2);
}

/* ------------------------------- empty -------------------------------- */

.wb-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 40px 20px;
  text-align: center;
  color: var(--wb-fg-2);
  min-width: 0;
}

.wb-empty--compact {
  padding: 24px 16px;
}

.wb-empty__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  margin-bottom: 4px;
  border: 1px solid var(--wb-border);
  border-radius: 10px;
  background: var(--wb-surface);
  color: var(--wb-muted);
}

.wb-empty__title {
  margin: 0;
  color: var(--wb-fg);
  font-size: var(--wb-fs-md);
  font-weight: 600;
}

.wb-empty__hint {
  margin: 0;
  max-width: 46ch;
  color: var(--wb-muted);
  font-size: var(--wb-fs-sm);
  line-height: 1.6;
}

.wb-empty__action {
  margin-top: 10px;
}

/* ------------------------------- surfaces ----------------------------- */

.wb-panel {
  background: var(--wb-surface);
  border: 1px solid var(--wb-border);
  border-radius: var(--wb-radius-lg);
  min-width: 0;
}

.wb-surface {
  background: var(--wb-surface);
  border: 1px solid var(--wb-border);
  border-radius: var(--wb-radius-lg);
  min-width: 0;
}

.wb-section-title {
  margin: 0;
  color: var(--wb-fg);
  font-size: var(--wb-fs-md);
  font-weight: 600;
  line-height: 1.4;
}

.wb-muted {
  color: var(--wb-muted);
}

.wb-mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace;
  font-size: 12px;
}

/* ------------------------------- stats -------------------------------- */

.wb-stats {
  display: flex;
  align-items: stretch;
  width: 100%;
  min-width: 0;
  border-top: 1px solid var(--wb-border);
  border-bottom: 1px solid var(--wb-border);
}

.wb-stat {
  flex: 1 1 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  padding: 18px 24px;
  border: 0;
  border-left: 1px solid var(--wb-border);
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: default;
  transition: background 0.14s ease;
}

.wb-stat:first-child {
  border-left: 0;
  padding-left: 2px;
}

button.wb-stat {
  cursor: pointer;
}

button.wb-stat:hover {
  background: color-mix(in srgb, var(--wb-hover) 65%, transparent);
}

.wb-stat__value {
  color: var(--wb-fg);
  font-size: 30px;
  font-weight: 600;
  line-height: 1.15;
  letter-spacing: -0.01em;
  font-variant-numeric: tabular-nums;
}

.wb-stat__label {
  color: var(--wb-fg);
  font-size: 14px;
  font-weight: 600;
  line-height: 1.4;
}

.wb-stat__hint {
  color: var(--wb-muted);
  font-size: var(--wb-fs-sm);
  line-height: 1.45;
}

/* ----------------------------- nav rows ------------------------------- */

.wb-navlist {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.wb-navrow {
  display: flex;
  align-items: center;
  gap: 14px;
  width: 100%;
  min-height: 66px;
  padding: 12px 6px;
  border: 0;
  border-top: 1px solid var(--wb-border);
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: background 0.14s ease;
}

.wb-navrow:last-child {
  border-bottom: 1px solid var(--wb-border);
}

.wb-navrow:hover {
  background: color-mix(in srgb, var(--wb-hover) 60%, transparent);
}

.wb-navrow__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  flex: none;
  border: 1px solid var(--wb-border);
  border-radius: 10px;
  background: var(--wb-surface);
  color: var(--wb-fg-2);
}

.wb-navrow__main {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.wb-navrow__title {
  color: var(--wb-fg);
  font-size: 14px;
  font-weight: 600;
  line-height: 1.35;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.wb-navrow__hint {
  color: var(--wb-muted);
  font-size: var(--wb-fs-sm);
  line-height: 1.45;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.wb-navrow__count {
  flex: none;
  min-width: 24px;
  text-align: right;
  color: var(--wb-fg-2);
  font-size: var(--wb-fs-base);
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}

.wb-navrow__chevron {
  flex: none;
  display: inline-flex;
  color: var(--wb-muted);
}

/* ------------------------------- skeleton ----------------------------- */

.wb-skeleton {
  display: block;
  border-radius: var(--wb-radius-sm);
  background: linear-gradient(90deg, var(--wb-surface-2) 25%, var(--wb-surface) 50%, var(--wb-surface-2) 75%);
  background-size: 200% 100%;
  animation: wb-shimmer 1.4s ease-in-out infinite;
}

.wb-skeleton-rows {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

.wb-skeleton-row {
  height: 14px;
  width: 100%;
}

@keyframes wb-shimmer {
  from { background-position: 200% 0; }
  to { background-position: -200% 0; }
}

@media (prefers-reduced-motion: reduce) {
  .wb-skeleton { animation: none; }
  .wb-select__menu,
  .wb-menu { animation: none; }
}

/* ------------------------------ info help ----------------------------- */

.wb-help {
  position: relative;
  display: inline-flex;
  flex: none;
}

.wb-help > summary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  color: var(--wb-muted);
  cursor: pointer;
  list-style: none;
}

.wb-help > summary::-webkit-details-marker {
  display: none;
}

.wb-help > summary:hover,
.wb-help[open] > summary {
  background: var(--wb-hover);
  color: var(--wb-fg);
}

.wb-help__panel {
  position: absolute;
  z-index: 30;
  top: calc(100% + 6px);
  right: 0;
  width: min(320px, calc(100vw - 32px));
  padding: 10px 12px;
  border: 1px solid var(--wb-border);
  border-radius: var(--wb-radius-lg);
  background: var(--wb-surface);
  box-shadow: var(--wb-elevation);
  color: var(--wb-fg-2);
  font-size: var(--wb-fs-sm);
  line-height: 1.65;
}

.wb-help__panel p {
  margin: 0 0 6px;
}

.wb-help__panel p:last-child {
  margin-bottom: 0;
}

.wb-help__row {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin: 0 0 6px;
}

.wb-help__row:last-child {
  margin-bottom: 0;
}

/* ------------------------------- list head ---------------------------- */

.wb-list-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  flex-wrap: wrap;
  min-height: 32px;
  padding: 0 2px;
  color: var(--wb-fg-2);
  font-size: var(--wb-fs-sm);
}

.wb-list-head__meta {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  min-width: 0;
}

.wb-count {
  font-variant-numeric: tabular-nums;
}

.wb-section-label {
  margin: 0;
  color: var(--wb-fg);
  font-size: 13px;
  font-weight: 600;
  line-height: 1.4;
}

/* ------------------------------- dialog ------------------------------- */

.wb-dialog.wb-dialog--sm { width: min(400px, 100%); }
.wb-dialog.wb-dialog--md { width: min(480px, 100%); }
.wb-dialog.wb-dialog--lg { width: min(640px, 100%); }
.wb-dialog.wb-dialog--xl { width: min(820px, 100%); }

.wb-dialog__body {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  color: var(--wb-fg);
  font-family: var(--wb-font);
  font-size: var(--wb-fs-base);
  line-height: var(--wb-line);
}

.wb-dialog__message {
  margin: 0;
  color: var(--wb-fg-2);
  font-size: var(--wb-fs-base);
  line-height: 1.65;
}

.wb-dialog__footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  width: 100%;
  min-width: 0;
}

/* ------------------------------- side sheet --------------------------- */

.wb-sheet-root {
  position: fixed;
  inset: 0;
  z-index: 1100;
  display: flex;
  justify-content: flex-end;
}

.wb-sheet__scrim {
  position: absolute;
  inset: 0;
  background: rgba(9, 9, 11, 0.32);
  animation: wb-fade-in 0.16s ease-out;
}

.wb-sheet {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  width: var(--wb-sheet-width, 520px);
  max-width: 100vw;
  height: 100%;
  min-height: 0;
  background: var(--wb-surface);
  border-left: 1px solid var(--wb-border);
  box-shadow: -16px 0 44px -18px rgba(9, 11, 17, 0.28);
  color: var(--wb-fg);
  font-family: var(--wb-font);
  font-size: var(--wb-fs-base);
  line-height: var(--wb-line);
  outline: none;
  animation: wb-sheet-in 0.18s ease-out;
}

.wb-sheet__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex: none;
  padding: 16px 20px;
  border-bottom: 1px solid var(--wb-border);
}

.wb-sheet__title {
  margin: 0;
  color: var(--wb-fg);
  font-size: 16px;
  font-weight: 600;
  line-height: 1.4;
}

.wb-sheet__body {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 18px 20px;
}

.wb-sheet__foot {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  flex: none;
  padding: 12px 20px;
  border-top: 1px solid var(--wb-border);
  background: var(--wb-bg);
}

@keyframes wb-fade-in {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes wb-sheet-in {
  from { transform: translateX(24px); opacity: 0; }
  to { transform: none; opacity: 1; }
}

@media (prefers-reduced-motion: reduce) {
  .wb-sheet,
  .wb-sheet__scrim { animation: none; }
}

/* ------------------------------ responsive ---------------------------- */

@media (max-width: 960px) {
  .wb-topbar__row {
    flex-wrap: wrap;
    height: auto;
    min-height: 0;
    padding: 6px 0 0;
    gap: 0 12px;
    align-items: center;
  }

  .wb-topbar__back {
    order: 1;
    margin: 0;
  }

  .wb-topbar__title {
    order: 1;
    height: 44px;
    display: flex;
    align-items: center;
    font-size: 18px;
    line-height: 26px;
  }

  .wb-topbar__actions {
    order: 2;
    height: 44px;
    margin-left: auto;
    padding-left: 0;
    gap: 6px;
  }

  .wb-topbar__tabs {
    order: 3;
    flex: 1 1 100%;
    height: 40px;
    margin-left: 0;
    gap: 18px;
  }

  .wb-topbar__tab {
    font-size: 13.5px;
  }
}

@media (max-width: 700px) {
  .wb-page__body {
    padding: 16px 12px 24px;
    gap: 14px;
  }

  .wb-page__body--fill {
    padding: 12px 12px 12px;
  }

  .wb-topbar {
    padding: 0 12px;
  }

  .wb-stats {
    flex-direction: column;
  }

  .wb-stat {
    border-left: 0;
    border-top: 1px solid var(--wb-border);
    padding: 12px 2px;
  }

  .wb-stat:first-child {
    border-top: 0;
  }

  .wb-form-row {
    grid-template-columns: minmax(0, 1fr);
  }

  .wb-search {
    flex-basis: 100%;
    max-width: none;
  }

  .wb-navrow {
    min-height: 60px;
    gap: 10px;
    padding: 10px 2px;
  }

  .wb-navrow__hint {
    white-space: normal;
  }

.wb-sheet {
    width: 100vw;
  }
}

/* --------------------------- interface mode --------------------------- */

.wb-mode-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding: 16px 18px;
  border: 1px solid var(--wb-border);
  border-radius: var(--wb-radius-lg);
  background: var(--wb-surface);
}

.wb-mode-card__copy {
  min-width: 0;
}

.wb-mode-card__title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.wb-mode-card__description {
  margin: 4px 0 0;
  color: var(--wb-fg-2);
  font-size: var(--wb-fs-base);
  line-height: 1.6;
}

.wb-mode-card__controls {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
  flex: 0 0 auto;
}

.wb-mode-card__note {
  color: var(--wb-muted);
  font-size: var(--wb-fs-xs);
  line-height: 1.45;
  text-align: right;
}

@media (max-width: 960px) {
  .wb-mode-card {
    align-items: stretch;
    flex-direction: column;
    gap: 12px;
  }

  .wb-mode-card__controls {
    align-items: flex-start;
  }

  .wb-mode-card__note {
    text-align: left;
  }
}
`;function il(e){return["wb-btn",`wb-btn--${e.variant}`,e.size==="md"?"":`wb-btn--${e.size}`,e.iconOnly?"wb-btn--icon":"",e.className??""].filter(Boolean).join(" ")}function dl(e,a=""){return`wb-seg ${e==="sm"?"wb-seg--sm":""} ${a}`.trim()}function ll(e){return`wb-seg__item ${e?"is-active":""}`.trim()}function vp(e,a,t){let s=a.height-e.bottom-8,o=e.top-8,n=s<t&&o>s,i=Math.max(120,Math.min(300,n?o:s));return n?{maxHeight:i,top:"auto",bottom:a.height-e.top+6}:{maxHeight:i,top:e.bottom+6,bottom:"auto"}}function kp(e,a,t){return Math.max(8,Math.min(e,Math.max(8,t-a-8)))}function cl(e,a,t){let s=Math.min(Math.max(e.width,t.minWidth),a.width-16),o=t.align==="end"?e.right-s:e.left;return{left:kp(o,s,a.width),width:s,...vp(e,a,200)}}function ul(e){return e.map((a,t)=>a.disabled?-1:t).filter(a=>a>=0)}function pl(e,a,t){return a>=0&&!e[a]?.disabled?a:t[0]??-1}function fl(e,a,t){if(e.length===0)return null;let s=e.indexOf(a),o=s<0?t>0?0:e.length-1:(s+t+e.length)%e.length;return e[o]??-1}function ml(e,a){return`${e}${a.toLowerCase()}`}function hl(e,a,t){return a.find(s=>e[s]?.label.toLowerCase().startsWith(t)??!1)}var Qo=require("react"),po=require("@deepseek-ai/dsh-client-ui-primitives");var va=require("react/jsx-runtime"),fo=(0,Qo.forwardRef)(function({variant:a="ghost",size:t="md",icon:s,loading:o=!1,className:n="",children:i,disabled:d,...v},y){let h=i==null&&s!==void 0,k=il({variant:a,size:t,iconOnly:h,className:n});return(0,va.jsxs)("button",{ref:y,type:"button",className:k,disabled:d||o,...v,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/shared/workbench-ui/client/ui/base.tsx:50:5:button",children:[o?(0,va.jsx)("span",{className:"wb-spinner","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/shared/workbench-ui/client/ui/base.tsx:51:18:span"}):s?(0,va.jsx)("span",{className:"wb-btn__icon","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/shared/workbench-ui/client/ui/base.tsx:51:78:span",children:s}):null,i!=null?(0,va.jsx)("span",{className:"wb-btn__label","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/shared/workbench-ui/client/ui/base.tsx:52:54:span",children:i}):null]})}),Yo=(0,Qo.forwardRef)(function({label:a,icon:t,variant:s="ghost",size:o="md",className:n="",tooltipSide:i="bottom",...d},v){let y=(0,va.jsx)(fo,{ref:v,variant:s,size:o,icon:t,"aria-label":a,className:`wb-icon-btn ${n}`.trim(),...d});return(0,va.jsx)(po.Tooltip,{label:a,side:i,portal:!0,children:y})}),gl=(0,Qo.forwardRef)(function({className:a="",type:t="button",...s},o){return(0,va.jsx)("button",{ref:o,type:t,className:`wb-pressable ${a}`.trim(),...s,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/shared/workbench-ui/client/ui/base.tsx:92:10:button"})});function bl({value:e,options:a,onChange:t,ariaLabel:s,size:o="md",disabled:n=!1,className:i=""}){return(0,va.jsx)("div",{className:dl(o,i),role:"tablist","aria-label":s,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/shared/workbench-ui/client/ui/base.tsx:123:5:div",children:a.map(d=>(0,va.jsx)("button",{type:"button",role:"tab","aria-selected":d.value===e,disabled:n||d.disabled,title:d.title,className:ll(d.value===e),onClick:()=>{d.value!==e&&t(d.value)},...d.data??{},"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/shared/workbench-ui/client/ui/base.tsx:125:9:button",children:d.label},d.value))})}var Mt=require("react"),Zo=require("@deepseek-ai/dsh-client-ui-primitives"),Dp=sp(require("@deepseek-ai/dsh-client-ui-primitives"),1),Ce=require("react/jsx-runtime");function Xn(e){let a=(0,Mt.useId)();return e??a}var Pp=(0,Mt.forwardRef)(function({value:a,onChange:t,placeholder:s,ariaLabel:o,inputData:n,className:i="",inputClassName:d="",disabled:v=!1,onSubmit:y,allowClear:h=!0,clearLabel:k="清除搜索",autoFocus:L=!1,size:j="md",fullWidth:C=!1},B){return(0,Ce.jsxs)("div",{className:`wb-search ${j==="sm"?"wb-search--sm":""} ${C?"wb-search--full":""} ${i}`.trim(),"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/shared/workbench-ui/client/ui/forms.tsx:58:5:div",children:[(0,Ce.jsx)(Zo.IconSearchOutlineRegular,{size:16,className:"wb-search__icon","aria-hidden":"true"}),(0,Ce.jsx)("input",{ref:B,className:`wb-search__input ${d}`.trim(),value:a,onChange:S=>t(S.target.value),onKeyDown:S=>{S.key==="Enter"&&y&&(S.preventDefault(),y())},placeholder:s,"aria-label":o,disabled:v,autoFocus:L,spellCheck:!1,...n??{},"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/shared/workbench-ui/client/ui/forms.tsx:60:7:input"}),h&&a?(0,Ce.jsx)("button",{type:"button",className:"wb-search__clear","aria-label":k,onClick:()=>t(""),"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/shared/workbench-ui/client/ui/forms.tsx:79:9:button",children:(0,Ce.jsx)(Zo.IconCloseOutlineRegular,{size:13,"aria-hidden":"true"})}):null]})}),wl=(0,Mt.forwardRef)(function({label:a,hint:t,error:s,icon:o,id:n,className:i="",containerClassName:d="",inputClassName:v="",...y},h){let k=Xn(n);return(0,Ce.jsxs)("div",{className:`wb-field ${s?"has-error":""} ${d}`.trim(),"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/shared/workbench-ui/client/ui/forms.tsx:109:5:div",children:[a?(0,Ce.jsx)("label",{className:"wb-field__label",htmlFor:k,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/shared/workbench-ui/client/ui/forms.tsx:110:16:label",children:a}):null,(0,Ce.jsxs)("div",{className:`wb-input ${i}`.trim(),"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/shared/workbench-ui/client/ui/forms.tsx:111:7:div",children:[o?(0,Ce.jsx)("span",{className:"wb-input__icon","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/shared/workbench-ui/client/ui/forms.tsx:112:17:span",children:o}):null,(0,Ce.jsx)("input",{ref:h,id:k,className:`wb-input__el ${v}`.trim(),...y,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/shared/workbench-ui/client/ui/forms.tsx:113:9:input"})]}),t?(0,Ce.jsx)("p",{className:"wb-field__hint","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/shared/workbench-ui/client/ui/forms.tsx:115:15:p",children:t}):null,s?(0,Ce.jsx)("p",{className:"wb-field__error",role:"alert","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/shared/workbench-ui/client/ui/forms.tsx:116:16:p",children:s}):null]})}),xl=(0,Mt.forwardRef)(function({label:a,hint:t,error:s,id:o,className:n="",containerClassName:i="",textareaClassName:d="",...v},y){let h=Xn(o);return(0,Ce.jsxs)("div",{className:`wb-field ${s?"has-error":""} ${i}`.trim(),"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/shared/workbench-ui/client/ui/forms.tsx:141:5:div",children:[a?(0,Ce.jsx)("label",{className:"wb-field__label",htmlFor:h,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/shared/workbench-ui/client/ui/forms.tsx:142:16:label",children:a}):null,(0,Ce.jsx)("div",{className:`wb-textarea ${n}`.trim(),"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/shared/workbench-ui/client/ui/forms.tsx:143:7:div",children:(0,Ce.jsx)("textarea",{ref:y,id:h,className:d||void 0,...v,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/shared/workbench-ui/client/ui/forms.tsx:144:9:textarea"})}),t?(0,Ce.jsx)("p",{className:"wb-field__hint","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/shared/workbench-ui/client/ui/forms.tsx:146:15:p",children:t}):null,s?(0,Ce.jsx)("p",{className:"wb-field__error",role:"alert","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/shared/workbench-ui/client/ui/forms.tsx:147:16:p",children:s}):null]})}),vl=(0,Mt.forwardRef)(function({checked:a,onChange:t,label:s,hint:o,error:n,id:i,disabled:d=!1,className:v="",containerClassName:y="",inputClassName:h="",...k},L){let j=Xn(i),C=o?`${j}-hint`:void 0,B=n?`${j}-error`:void 0,{"aria-describedby":S,"aria-invalid":g,...w}=k,U=[S,C,B].filter(Boolean).join(" ")||void 0;return(0,Ce.jsxs)("div",{className:`wb-field wb-checkbox-field ${n?"has-error":""} ${y}`.trim(),"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/shared/workbench-ui/client/ui/forms.tsx:187:5:div",children:[(0,Ce.jsxs)("label",{className:`wb-checkbox ${d?"is-disabled":""} ${v}`.trim(),htmlFor:j,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/shared/workbench-ui/client/ui/forms.tsx:188:7:label",children:[(0,Ce.jsx)("input",{...w,ref:L,id:j,type:"checkbox",className:`wb-checkbox__input ${h}`.trim(),checked:a,disabled:d,onChange:F=>t(F.currentTarget.checked),"aria-describedby":U,"aria-invalid":g??(n?!0:void 0),"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/shared/workbench-ui/client/ui/forms.tsx:192:9:input"}),s!=null?(0,Ce.jsx)("span",{className:"wb-checkbox__label","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/shared/workbench-ui/client/ui/forms.tsx:204:50:span",children:s}):null]}),o?(0,Ce.jsx)("p",{id:C,className:"wb-field__hint","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/shared/workbench-ui/client/ui/forms.tsx:206:15:p",children:o}):null,n?(0,Ce.jsx)("p",{id:B,className:"wb-field__error",role:"alert","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/shared/workbench-ui/client/ui/forms.tsx:207:16:p",children:n}):null]})});var yp=require("@deepseek-ai/dsh-client-ui-primitives");var kl=require("react/jsx-runtime");var Dl=require("react"),Ip=require("react-dom"),Pl=require("@deepseek-ai/dsh-client-ui-primitives");var Kn=require("react/jsx-runtime");var mo=require("react"),Sp=require("react-dom"),Lp=require("@deepseek-ai/dsh-client-ui-primitives");var Qn=require("react/jsx-runtime");var Ue=require("react/jsx-runtime");var W=fo,Qa=Yo,R=gl,je=bl;var se=wl,ne=xl,en=vl;function Il(){if(typeof document>"u")return()=>{};let e="style[data-workbench-ui-shared]",a=document.querySelector(e);a||(a=document.createElement("style"),a.setAttribute("data-workbench-ui-shared",""),a.setAttribute("data-plugin","shared-workbench-ui"),a.textContent=nl,document.head.appendChild(a));let t=Number(a.getAttribute("data-refs")??"0")+1;a.setAttribute("data-refs",String(t));let s=!1;return()=>{if(s)return;s=!0;let o=document.querySelector(e);if(!o)return;let n=Math.max(0,Number(o.getAttribute("data-refs")??"1")-1);n<=0?o.remove():o.setAttribute("data-refs",String(n))}}function jt({value:e,options:a,onChange:t,ariaLabel:s,label:o,placeholder:n="请选择",disabled:i=!1,variant:d="toolbar",size:v="md",align:y="start",hint:h,error:k,className:L="",triggerClassName:j="",triggerData:C,menuData:B,optionData:S,minMenuWidth:g=176,id:w,title:U}){let F=(0,Ee.useId)(),c=w??F,q=`${c}-label`,de=`${c}-listbox`,ue=(0,Ee.useRef)(null),N=(0,Ee.useRef)(null),[u,I]=(0,Ee.useState)(!1),[G,te]=(0,Ee.useState)({}),m=(0,Ee.useMemo)(()=>a,[a]),ee=m.findIndex(ve=>ve.value===e),$=ee>=0?m[ee]:null,[le,H]=(0,Ee.useState)(-1),me=(0,Ee.useMemo)(()=>ul(m),[m]),Xe=(0,Ee.useRef)(""),Ca=(0,Ee.useRef)(null),Se=(0,Ee.useCallback)(()=>{let ve=ue.current;ve&&te(cl(ve.getBoundingClientRect(),{width:window.innerWidth,height:window.innerHeight},{align:y,minWidth:g}))},[y,g]),ta=(0,Ee.useCallback)((ve=!1)=>{I(!1),ve&&ue.current?.focus()},[]);(0,Ee.useEffect)(()=>{if(!u)return;Se();let ve=Je=>{let ye=Je.target;ye&&(ue.current?.contains(ye)||N.current?.contains(ye))||I(!1)},ge=()=>Se();return document.addEventListener("pointerdown",ve,!0),window.addEventListener("resize",ge),window.addEventListener("scroll",ge,!0),()=>{document.removeEventListener("pointerdown",ve,!0),window.removeEventListener("resize",ge),window.removeEventListener("scroll",ge,!0)}},[u,Se]),(0,Ee.useEffect)(()=>{i&&u&&I(!1)},[i,u]),(0,Ee.useEffect)(()=>{if(!u||le<0)return;N.current?.querySelector(`[data-index="${le}"]`)?.scrollIntoView({block:"nearest"})},[u,le]);let ae=()=>pl(m,ee,me),O=()=>{i||(H(ae()),Se(),I(!0))},he=ve=>{let ge=fl(me,le,ve);ge!==null&&H(ge)},Fa=ve=>{let ge=m[ve];!ge||ge.disabled||(ge.value!==e&&t(ge.value),ta(!0))},Ot=ve=>{if(i)return;let{key:ge}=ve;if(ge==="ArrowDown"||ge==="ArrowUp"){ve.preventDefault(),u?he(ge==="ArrowDown"?1:-1):O();return}if(ge==="Home"||ge==="End"){if(!u)return;ve.preventDefault();let Je=ge==="Home"?me[0]:me[me.length-1];Je!==void 0&&H(Je);return}if(ge==="Enter"||ge===" "){ve.preventDefault(),u?le>=0&&Fa(le):O();return}if(ge==="Escape"){u&&(ve.preventDefault(),ve.stopPropagation(),ta(!0));return}if(ge==="Tab"){u&&I(!1);return}if(ge.length===1&&!ve.ctrlKey&&!ve.metaKey&&!ve.altKey){Xe.current=ml(Xe.current,ge),Ca.current&&clearTimeout(Ca.current),Ca.current=setTimeout(()=>{Xe.current=""},600);let Je=hl(m,me,Xe.current);Je!==void 0&&(u?H(Je):(H(Je),Se(),I(!0)))}},vt=(0,Ue.jsxs)("button",{ref:ue,id:c,type:"button",role:"combobox","aria-haspopup":"listbox","aria-expanded":u,"aria-controls":u?de:void 0,"aria-activedescendant":u&&le>=0?`${c}-opt-${le}`:void 0,"aria-label":d==="field"&&o?void 0:s,"aria-labelledby":d==="field"&&o?q:void 0,className:["wb-select",d==="field"?"wb-select--field":"",v==="sm"?"wb-select--sm":"",$?"":"wb-select--placeholder",j].filter(Boolean).join(" "),disabled:i,title:U,onClick:()=>{u?ta(!0):O()},onKeyDown:Ot,...C??{},"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/shared/workbench-ui/client/ui.tsx:330:5:button",children:[d!=="field"&&o?(0,Ue.jsx)("span",{className:"wb-select__label","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/shared/workbench-ui/client/ui.tsx:354:39:span",children:o}):null,(0,Ue.jsx)("span",{className:"wb-select__value","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/shared/workbench-ui/client/ui.tsx:355:7:span",children:$?$.label:n}),(0,Ue.jsx)(Jo.IconChevronDownOutlineRegular,{size:14,className:"wb-select__chevron","aria-hidden":"true"})]}),nt=d==="field"?(0,Ue.jsxs)("div",{className:`wb-field ${k?"has-error":""} ${L}`.trim(),"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/shared/workbench-ui/client/ui.tsx:361:5:div",children:[o?(0,Ue.jsx)("span",{className:"wb-field__label",id:q,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/shared/workbench-ui/client/ui.tsx:362:16:span",children:o}):null,(0,Ue.jsx)("div",{className:"wb-select-wrap wb-select-wrap--field","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/shared/workbench-ui/client/ui.tsx:363:7:div",children:vt}),h?(0,Ue.jsx)("p",{className:"wb-field__hint","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/shared/workbench-ui/client/ui.tsx:364:15:p",children:h}):null,k?(0,Ue.jsx)("p",{className:"wb-field__error",role:"alert","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/shared/workbench-ui/client/ui.tsx:365:16:p",children:k}):null]}):(0,Ue.jsx)("div",{className:`wb-select-wrap ${L}`.trim(),"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/shared/workbench-ui/client/ui.tsx:368:5:div",children:vt});return(0,Ue.jsxs)(Ue.Fragment,{children:[nt,u?(0,yl.createPortal)((0,Ue.jsx)("div",{ref:N,id:de,role:"listbox","aria-label":s,className:"wb-ui wb-select__menu",style:G,...B??{},"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/shared/workbench-ui/client/ui.tsx:375:9:div",children:m.map((ve,ge)=>{let Je=ve.value===e,ye=ge===le;return(0,Ue.jsxs)("button",{id:`${c}-opt-${ge}`,type:"button",role:"option","aria-selected":Je,disabled:ve.disabled,"data-index":ge,"data-wb-option":ve.value,className:`wb-select__option ${ye?"is-active":""} ${Je?"is-selected":""}`.trim(),onMouseDown:wa=>wa.preventDefault(),onMouseEnter:()=>{ve.disabled||H(ge)},onClick:()=>Fa(ge),...S?S(ve,ge):{},"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/shared/workbench-ui/client/ui.tsx:388:15:button",children:[(0,Ue.jsx)("span",{className:"wb-select__option-label","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/shared/workbench-ui/client/ui.tsx:403:17:span",children:ve.label}),Je?(0,Ue.jsx)(Jo.IconCheckOutlineRegular,{size:14,className:"wb-select__option-check","aria-hidden":"true"}):null]},ve.value)})}),document.body):null]})}var Sl=[{id:"control",label:"平面指挥"},{id:"space",label:"3D 空间"},{id:"group",label:"团队沟通"},{id:"team",label:"我的团队"}],ho={lead:{id:"lead",color:"#d5682c",role:"AI总管",name:"乔木",sub:"调度与交办",pal:{h:"#593827",s:"#ffd6ae",e:"#33211a",m:"#c9785e",c:"#d5682c",w:"#fff1e2",a:"#ffd27d"},rows:["....hhhh....","..hhhhhhhh..",".hhhhhhhhhh.",".hhhssssshh.",".hhsssssshh.","..ssessess..","..sssmmsss..","...ssssss...","....ssss....","..cccccccc..",".cccwwwwccc.",".ccwwaawwcc."]},product:{id:"product",color:"#21867d",role:"产品营销策划专家",name:"林夏",sub:"卖点与场景",pal:{h:"#493326",g:"#2f5350",s:"#ffd6ae",e:"#33211a",m:"#c9785e",c:"#21867d",w:"#eafff8"},rows:["....hhhh....","..hhhhhhhh..",".hhhhhhhhhh.",".hhhhssshhh.",".hhsssssshh.",".hggeggeggh.",".hhsssssshh.",".hhssmmsshh.",".hh.ssss.hh.","..cccccccc..",".cccccccccc.",".ccccwwcccc."]},writer:{id:"writer",color:"#5476bd",role:"内容创作",name:"阿言",sub:"文案与脚本",pal:{a:"#8fb8f5",h:"#352d42",s:"#ffd6ae",e:"#2c2438",m:"#c9785e",c:"#5476bd"},rows:["...aaaaaa...","..aaaaaaaa..",".aaaaaaaaaa.",".aaahhhhhhh.",".hhsssssshh.","..ssessess..","..sssmmsss..","...ssssss...","....ssss....","..cccccccc..",".cccccccccc.",".cccaaaaccc."]},designer:{id:"designer",color:"#ae5788",role:"视觉设计",name:"小满",sub:"海报与主视觉",pal:{a:"#d982b6",h:"#5c3047",s:"#ffd6ae",e:"#3a2233",m:"#c9785e",c:"#ae5788",w:"#ffe2f0"},rows:["....aaaa....","..aaaaaaa...",".aaaaaaaaa..",".hhhsssshh..",".hhsssssshh.","..ssessess..","..sssmmsss..","..hssssssh..","..hssssssh..","..cccccccc..",".cccccccccc.",".ccccwwcccc."]},commerce:{id:"commerce",color:"#ac7225",role:"电商转化",name:"陆川",sub:"详情页与分屏",pal:{h:"#4a3222",H:"#77533a",s:"#ffd6ae",e:"#33231a",m:"#c9785e",c:"#ac7225",a:"#ffd27d",w:"#fff0da"},rows:["...hhhhhh...","..hhhhhhhh..",".hhhHhhhhhh.",".hhhssssshh.",".hhsssssshh.","..ssessess..","..sssmmsss..","...ssssss...","....ssss....","..cccaaccc..",".cccccccccc.",".ccccwaawcc."]},sales:{id:"sales",color:"#23839d",role:"私域销售",name:"苏禾",sub:"社群问答",pal:{h:"#2c3f50",s:"#ffd9b5",e:"#22313e",m:"#c9785e",c:"#23839d",a:"#ffd27d"},rows:["...hhhhhh...","..hhhhhhhh..",".hhhhhhhhhh.",".hhhssssshh.",".hhsssssshhh","a.ssessess.h","a.sssmmsss.h","..sssssssshh","...ssssss.hh","..cccccccchh",".ccccccccchh",".cccccccccc."]},reviewer:{id:"reviewer",color:"#8064b9",role:"内容合规审核",name:"方舟",sub:"事实与用语",pal:{h:"#bdb2d8",g:"#3c2e5b",s:"#ffe0c4",e:"#2f2545",m:"#c9785e",c:"#8064b9",a:"#ffd27d"},rows:[".....hh.....","....hhhh....","..hhhhhhhh..",".hhhhhhhhhh.",".hhsssssshh.",".hggeggeggh.",".hhssmmsshh.","..hssssssh..","...ssssss...","..cccccccc..",".ccccaacccc.",".cccccccccc."]},me:{id:"me",color:"#e0713a",role:"我",name:"我",sub:"本人",pal:{h:"#5b3a2a",s:"#ffd6ae",e:"#33221a",m:"#c9785e",c:"#c9673a",w:"#ffe9d9"},rows:["....hhhh....","..hhhhhhhh..",".hhhhhhhhhh.",".hhhhssshhh.",".hhsssssshh.","..ssessess..","..sssmmsss..","...ssssss...","....ssss....","..cccccccc..",".cccccccccc.",".cccwwwwccc."]},ops:{id:"ops",color:"#d5682c",role:"运营策划",name:"周予",sub:"选题与投放节奏",pal:{h:"#2f3a4a",s:"#ffd6ae",e:"#1f2630",m:"#c9785e",c:"#d5682c",w:"#fff1e2",a:"#ffd27d"},rows:["....hhhh....","..hhhhhhhh..",".hhhhhhhhhh.",".hhhssssshh.",".hhsssssshh.","..ssessess..","..sssmmsss..","...ssssss...","....ssss....","..cccccccc..",".cccwwwwccc.",".ccwwaawwcc."]},data:{id:"data",color:"#3f6fb5",role:"数据分析",name:"沈知",sub:"复盘与转化",pal:{h:"#493326",g:"#3b6a9c",s:"#ffd6ae",e:"#33211a",m:"#c9785e",c:"#3f6fb5",w:"#eaf4ff"},rows:["....hhhh....","..hhhhhhhh..",".hhhhhhhhhh.",".hhhhssshhh.",".hhsssssshh.",".hggeggeggh.",".hhsssssshh.",".hhssmmsshh.",".hh.ssss.hh.","..cccccccc..",".cccccccccc.",".ccccwwcccc."]}};function ht(e){return ho[e]??ho.me}var go=[{id:"group",label:"项目群聊",sub:"全员接活 · 8 人",avatar:"group"},{id:"lead",label:"AI总管",sub:"乔木 · 调度与交办",avatar:"lead"},{id:"product",label:"产品营销策划专家",sub:"林夏 · 卖点与场景",avatar:"product"},{id:"writer",label:"内容创作",sub:"阿言 · 文案与脚本",avatar:"writer"},{id:"designer",label:"视觉设计",sub:"小满 · 海报与主视觉",avatar:"designer"},{id:"commerce",label:"电商转化",sub:"陆川 · 详情页与分屏",avatar:"commerce"},{id:"sales",label:"私域销售",sub:"苏禾 · 社群问答",avatar:"sales"},{id:"reviewer",label:"内容合规审核",sub:"方舟 · 事实与用语",avatar:"reviewer"}],Ll=[{id:"g-01",from:"lead",to:"me",time:"09:56",text:"今天青柚气泡水上新的物料由你汇总，请在 17:00 前对照清单确认。",file:{name:"上新物料清单.md",meta:"示例附件 · 6 KB"}},{id:"g-02",from:"lead",to:"product",time:"10:02",text:"请结合产品母文档、目标用户和消费场景提炼卖点，给四条业务线共用。"},{id:"g-03",from:"product",to:"writer",time:"10:08",text:"卖点整理好了。请围绕午后、通勤、朋友聚会，各写一条朋友圈。",file:{name:"产品卖点清单.md",meta:"示例附件 · 18 KB"}},{id:"g-04",from:"product",to:"designer",time:"10:09",text:"这份清单也给你一份，海报重点突出青柚和细密气泡。",file:{name:"产品卖点清单.md",meta:"示例附件 · 18 KB"}},{id:"g-05",from:"writer",to:"reviewer",time:"10:24",text:"三条朋友圈文案已经写好，请帮我审核。",file:{name:"朋友圈文案 · 3 条.md",meta:"示例附件 · 4 KB"}},{id:"g-06",from:"reviewer",to:"writer",time:"10:31",text:"第二条「消除所有疲劳」缺乏依据，建议改成具体的口感描述。",file:{name:"文案审核意见.md",meta:"示例附件 · 3 KB"}},{id:"g-07",from:"designer",to:"reviewer",time:"10:38",text:"上新海报排版稿已完成，请核对主视觉和标题。",file:{name:"新品上市海报.png",meta:"示例附件 · 2.8 MB"}},{id:"g-08",from:"commerce",to:"reviewer",time:"10:40",text:"详情页已拆成三屏，请核对产品规格与描述。",file:{name:"商品详情页 · 三屏稿.md",meta:"示例附件 · 12 KB"}},{id:"g-09",from:"sales",to:"reviewer",time:"10:45",text:"社群问答已整理，请检查有没有不当承诺。",file:{name:"私域产品问答.md",meta:"示例附件 · 9 KB"}},{id:"g-10",from:"reviewer",to:"me",time:"10:52",text:"合规复核已完成：第 2、4 条已退回修改，其余可进入汇总确认。"}],Cl=["总管派活","策划提炼卖点","四条业务线产出","合规逐项复核","总管汇总交付"],Yn=[{label:"@总管",mention:"AI总管"},{label:"@产品策划",mention:"产品营销策划专家"},{label:"@内容创作",mention:"内容创作"},{label:"@视觉设计",mention:"视觉设计"},{label:"@电商转化",mention:"电商转化"},{label:"@私域销售",mention:"私域销售"},{label:"@合规审核",mention:"内容合规审核"}],Zn="青柚气泡水上新_项目简报.pdf",an=[{id:"lead",avatar:"lead",role:"AI总管",name:"乔木",sub:"调度与交办",duty:"任务拆分、指派与进度复核",responsibilities:["把需求拆成可交付的任务","按岗位分派并跟进每一次交接","汇总成果并提示待人工确认的事项"],relatedPresetIds:[]},{id:"product",avatar:"product",role:"产品营销策划专家",name:"林夏",sub:"卖点与场景",duty:"产品定位与选题",responsibilities:["阅读产品资料与用户场景","提炼有依据的卖点","为内容和设计准备卖点清单"],relatedPresetIds:["ops"]},{id:"writer",avatar:"writer",role:"内容创作",name:"阿言",sub:"文案与脚本",duty:"小红书笔记、公众号与脚本",responsibilities:["按渠道撰写文案与脚本","保留资料来源与用词边界","送审前自检并附带修改说明"],relatedPresetIds:["ops","video"]},{id:"designer",avatar:"designer",role:"视觉设计",name:"小满",sub:"海报与主视觉",duty:"商品主图和上市海报",responsibilities:["把卖点转成主视觉","输出海报与主图版式","配合品牌与商品审核回改"],relatedPresetIds:["visual"]},{id:"commerce",avatar:"commerce",role:"电商转化",name:"陆川",sub:"详情页与分屏",duty:"商品详情与卖点梳理",responsibilities:["组织详情页的信息层级","校对规格与卖点表达","跟进审核意见并回改"],relatedPresetIds:["visual","goodsAudit"]},{id:"sales",avatar:"sales",role:"私域销售",name:"苏禾",sub:"社群问答",duty:"社群问答和朋友圈运营",responsibilities:["整理高频问题与参考回答","按人设口吻运营朋友圈","避免绝对化承诺并主动送审"],relatedPresetIds:["ops"]},{id:"reviewer",avatar:"reviewer",role:"内容合规审核",name:"方舟",sub:"事实与用语",duty:"文案与产品信息复核",responsibilities:["核对事实依据与表述边界","区分业务审核与工具权限","退回时写明原因与可执行建议"],relatedPresetIds:["brandAudit","goodsAudit"]}],Fl="岗位预设用于选择工作方法，实际成员以运行会话为准；当前成员均为离线示例，未启动任何会话。",bo=[{id:"ops",name:"运营策划",avatar:"ops",summary:"制定选题方向与投放节奏",duties:["拆解新品上市节奏与选题方向","安排内容投放与复盘节点","把需求对应到合适的执行岗位"],deliverables:["选题清单","投放节奏表"]},{id:"visual",name:"视觉设计",avatar:"designer",summary:"规划商品主图与场景",duties:["确定主图与海报的视觉方向","把卖点转成版式与场景提示","整理可复用的视觉规范"],deliverables:["主视觉稿","版式规范"]},{id:"video",name:"视频制作",avatar:"writer",summary:"脚本与分镜设计",duties:["拆分短视频结构与镜头","标注画面、字幕与节奏点","输出可拍摄或可生成的分镜"],deliverables:["分镜脚本","镜头清单"]},{id:"data",name:"数据分析",avatar:"data",summary:"复盘转化与销售表现",duties:["整理指标口径与对比周期","定位转化异常并给出假设","输出复盘建议与待验证项"],deliverables:["复盘摘要","指标看板"]},{id:"brandAudit",name:"品牌审核",avatar:"reviewer",summary:"校对品牌风格",duties:["检查用词与品牌口吻是否一致","核对版式、颜色与标识使用","给出可执行的修改意见"],deliverables:["品牌审核意见"]},{id:"goodsAudit",name:"商品审核",avatar:"commerce",summary:"核实产品事实",duties:["核对规格、成分与卖点依据","排查绝对化或未经证实的表述","标记需要回原岗位修改的条目"],deliverables:["商品审核意见"]}],Nl="预设只决定工作方法，派活时再选择项目；不会自动创建成员、预设或会话（当前为离线示例）。",Ml=["role","audit"],tn={width:1e3,height:560},sn={commander:"总指挥",lead:"负责人",role:"岗位",audit:"业务审核",delivery:"交付确认"},Jt={nodes:[{id:"commander",kind:"commander",label:"总大脑 · 总指挥",sub:"交办与汇总",hint:"点击发起指令，或把需求交给总管拆解；所有内容均为示例，不会发送或派出成员。",x:50,y:9},{id:"lead-content",kind:"lead",label:"内容负责人",sub:"内容方向与复核",hint:"统筹内容方向，连接策划、设计与品牌审核；示例负责人，不是已启动成员。",x:30,y:28},{id:"lead-commerce",kind:"lead",label:"电商负责人",sub:"转化与上架",hint:"统筹电商转化，连接视频、数据与商品审核；示例负责人，不是已启动成员。",x:70,y:28},{id:"role-ops",kind:"role",label:"运营策划",sub:"选题与投放节奏",hint:"制定选题方向与投放节奏；当前为岗位占位，未派出任务。",x:14,y:52,avatar:"ops"},{id:"role-visual",kind:"role",label:"视觉设计",sub:"商品主图与场景",hint:"规划商品主图与场景；当前为岗位占位，未派出任务。",x:38,y:52,avatar:"designer"},{id:"role-video",kind:"role",label:"视频制作",sub:"脚本与分镜设计",hint:"负责脚本与分镜设计；当前为岗位占位，未派出任务。",x:62,y:52,avatar:"writer"},{id:"role-data",kind:"role",label:"数据分析",sub:"复盘转化与销售表现",hint:"复盘转化与销售表现；当前为岗位占位，未派出任务。",x:86,y:52,avatar:"data"},{id:"audit-brand",kind:"audit",label:"品牌审核",sub:"校对品牌风格",hint:"业务审核：校对品牌风格与用词，区别于工具权限审批；当前不会改变真实审核状态。",x:30,y:73},{id:"audit-goods",kind:"audit",label:"商品审核",sub:"核实产品事实",hint:"业务审核：核实产品事实与规格，区别于工具权限审批；当前不会改变真实审核状态。",x:70,y:73},{id:"delivery",kind:"delivery",label:"确认交付",sub:"人工确认后归档",hint:"人工确认后才允许交付归档；当前仅示例，不会改变任何真实状态。",x:50,y:91}],edges:[{id:"e-01",from:"commander",to:"lead-content",kind:"report"},{id:"e-02",from:"commander",to:"lead-commerce",kind:"report"},{id:"e-03",from:"lead-content",to:"role-ops",kind:"report"},{id:"e-04",from:"lead-content",to:"role-visual",kind:"report"},{id:"e-05",from:"lead-commerce",to:"role-video",kind:"report"},{id:"e-06",from:"lead-commerce",to:"role-data",kind:"report"},{id:"e-07",from:"role-ops",to:"audit-brand",kind:"handoff"},{id:"e-08",from:"role-visual",to:"audit-brand",kind:"handoff"},{id:"e-09",from:"role-visual",to:"audit-goods",kind:"handoff"},{id:"e-10",from:"role-video",to:"audit-goods",kind:"handoff"},{id:"e-11",from:"role-data",to:"audit-goods",kind:"handoff"},{id:"e-12",from:"audit-brand",to:"delivery",kind:"handoff"},{id:"e-13",from:"audit-goods",to:"delivery",kind:"handoff"},{id:"e-14",from:"audit-goods",to:"role-data",kind:"return",label:"退回修改"}]},jl="此页修改只保留在本页内存中，用于预览编辑交互；不会写入正式架构、不创建成员，返回平面指挥后恢复默认示例。",Jn=[{id:"qingyou",name:"青柚气泡水上新",subtitle:"上市海报和商品详情待审核",status:"review",statusLabel:"待审核",description:"新品上市物料进入人工复核阶段，海报与详情页分别由品牌审核、商品审核跟进。",nextStep:"等待人工确认第 2 版商品文案与海报主视觉。",materials:["产品卖点清单.md","品牌表达规范","新品审核清单"],relatedTaskIds:["task-poster","task-detail","task-qa","task-review"]},{id:"summer",name:"夏季社媒选题",subtitle:"备选主题整理中",status:"active",statusLabel:"整理中",description:"围绕午后、通勤与朋友聚会整理选题，尚未进入派发。",nextStep:"补齐三个场景的人群与内容切入点。",materials:["夏季选题池","人设与写作风格"],relatedTaskIds:[]},{id:"live",name:"直播间脚本梳理",subtitle:"已归档",status:"archived",statusLabel:"已归档",description:"直播分段、互动提示与口播要点已归档为示例资料。",nextStep:"归档只读，不参与当前任务列表。",materials:["直播间脚本 v2"],relatedTaskIds:[]}],er="青柚气泡水上新",Al="任务可以由多个岗位共同推进。",on=[{id:"task-poster",title:"核对新品上市海报",routeFrom:"视觉设计",routeTo:"品牌审核",status:"review",statusLabel:"待审核",summary:"核对主视觉用词、品牌色和标题信息，审核通过后再进入汇总交付。",note:"审核中仅展示示例状态，不会催促成员或发送真实提醒。",steps:[{label:"提交海报稿",state:"done"},{label:"品牌审核",state:"active"},{label:"汇总交付",state:"todo"}]},{id:"task-detail",title:"校对商品详情页",routeFrom:"电商转化",routeTo:"商品审核",status:"review",statusLabel:"待复核",summary:"按三屏结构核对规格、卖点依据与描述用词。",note:"复核意见只存在于示例数据中，不会写回原稿。",steps:[{label:"详情拆屏",state:"done"},{label:"商品审核",state:"active"},{label:"归档详情页",state:"todo"}]},{id:"task-qa",title:"修改私域产品问答",routeFrom:"内容合规审核",routeTo:"私域销售",status:"revise",statusLabel:"待修改",summary:"按审核意见修改绝对化表述后重新提交，重新提交会保留新版本。",note:"已退回原岗位；当前只展示退回示例，不会真的派发修改任务。",steps:[{label:"提交问答初稿",state:"done"},{label:"合规退回",state:"done"},{label:"原岗位回改中",state:"active"}]},{id:"task-review",title:"整理复盘数据",routeFrom:"数据分析",routeTo:"总指挥",status:"deliver",statusLabel:"待交付",summary:"汇总上市首周的转化与互动指标，准备交付给总指挥确认。",note:"等待交付只是示例阶段，不会创建真实运行记录或回执。",steps:[{label:"整理指标",state:"done"},{label:"等待交付",state:"active"},{label:"汇总归档",state:"todo"}]}],Tl="青柚气泡水上新 · 以下 3 项为待我复核的离线示例稿件。",nn=[{id:"copy-2",title:"商品文案",kind:"文案",version:"文案第 2 版",fromRole:"内容创作",avatar:"writer",statusLabel:"待复核",excerptBefore:"青柚的微苦混着细密气泡。喝一口，",flagged:"消除所有疲劳",excerptAfter:"。",source:"团队沟通 · 文案审核意见.md（示例）",note:"「消除所有疲劳」缺乏依据，建议改成具体的口感描述。",suggestion:"改为「入口清爽，微苦回甘」，只描述可验证的口感。",history:["10:24 内容创作提交初稿","10:31 内容合规审核退回第二条","刚刚 修改后重新提交，等待确认"]},{id:"poster-1",title:"新品上市海报",kind:"海报",version:"主视觉第 1 版",fromRole:"视觉设计",avatar:"designer",statusLabel:"待复核",excerptBefore:"青柚气泡水上新，",flagged:"轻卡零负担",excerptAfter:"，午后给自己一点清爽。",source:"团队沟通 · 新品上市海报.png（示例）",note:"主视觉未标注「图片示意」，且「轻卡零负担」缺少检测依据。",suggestion:"补充「图片示意」说明，删除未经证实的负担描述，保留口感与场景表达。",history:["10:38 视觉设计提交排版稿","10:42 自动规则提示：疑似绝对化用语","等待人工复核"]},{id:"qa-3",title:"私域产品问答",kind:"问答",version:"问答第 3 版",fromRole:"私域销售",avatar:"sales",statusLabel:"待复核",excerptBefore:"关于饮用建议：青柚气泡水口感清爽，",flagged:"所有人都能喝",excerptAfter:"，请放心推荐。",source:"团队沟通 · 私域产品问答.md（示例）",note:"绝对化表述，未提醒特殊人群按产品标签选择。",suggestion:"改为「多数人可日常饮用，特殊人群请按产品标签选择」。",history:["10:45 私域销售提交问答稿","10:47 送审来源：社群问答整理","等待人工复核"]}],El="业务审核只针对内容成果，区别于工具权限审批；当前仅离线示例，退回或通过都不会写回原稿、通知成员或改变真实审核状态。";function Rl(e){let a=ht(e),t=[];for(let s=0;s<a.rows.length;s++){let o=a.rows[s]??"",n=0;for(;n<o.length;){let i=o[n];if(i==="."||i===" "){n++;continue}let d=1;for(;n+d<o.length&&o[n+d]===i;)d++;t.push({x:n,y:s,w:d,h:1,fill:a.pal[i]??a.color}),n+=d}}return t}function es(e,a,t=e.length,s=t){let o=typeof e=="string"?e:"",n=String(a??"").trim().replace(/^@+/,"").trim(),i=C=>{let B=Number.isFinite(C)?Math.trunc(C):o.length;return Math.min(o.length,Math.max(0,B))},d=i(t),v=i(s);if(d>v&&([d,v]=[v,d]),!n)return{value:o,caret:d};let y=o.slice(0,d),h=o.slice(v),k=y.length>0&&!/\s$/.test(y)?" ":"",L=h.length===0||!/^\s/.test(h)?" ":"",j=`${k}@${n}${L}`;return{value:`${y}${j}${h}`,caret:y.length+j.length}}var ln=176,cn=340,wo=256,Bl=76,Np=12;function rn(e){return Number.isFinite(e)?Math.round(Math.min(cn,Math.max(ln,e))):wo}function Ol(e,a,t=Np){switch(a){case"ArrowLeft":return rn(e-t);case"ArrowRight":return rn(e+t);case"Home":return ln;case"End":return cn;default:return null}}function un(e){return go.find(a=>a.id===e)??go[0]}function _l(e){return un(e).label}function Ul(e,a,t="all"){let s=a==="group"?e:e.filter(o=>o.from===a||o.to===a);return t==="all"?s:s.filter(o=>o.to==="me"||o.text.includes("@我"))}function Hl(e){let a=e.from==="me"?{role:"我",name:""}:ho[e.from]?{role:ht(e.from).role,name:ht(e.from).name}:{role:"项目群聊",name:""},t=e.to==="group"?{role:"项目群聊",name:""}:e.to==="me"?{role:"我",name:""}:ho[e.to]?{role:ht(e.to).role,name:ht(e.to).name}:{role:"项目群聊",name:""};return{fromRole:a.role,fromName:a.name,toRole:t.role,toName:t.name}}function Mp(e){let a=e.text.trim(),t=e.attach?.trim()??"";return!a&&!t?{ok:!1,reason:"先写一条消息，或点回形针添加示例附件。"}:{ok:!0,message:{id:`local-${e.sequence}`,from:"me",to:un(e.pick).id,time:"刚刚",text:a||"请查收附件。",...t?{file:{name:t,meta:"示例附件 · 仅本页"}}:{}}}}function ql(e,a){let t=Mp({...a,sequence:e.length+1});return{sent:t.ok?[...e,t.message]:e,result:t}}function Be(e,a){return a?e.nodes.find(t=>t.id===a)??null:null}function dn(e){return{x:e.x*(tn.width/100),y:e.y*(tn.height/100)}}function $l(e,a,t){let s=dn(e),o=dn(a);if(t==="return"){let i=Math.min(tn.width-18,Math.max(s.x,o.x)+72);return`M ${s.x} ${s.y} C ${i} ${s.y}, ${i} ${o.y}, ${o.x} ${o.y}`}if(Math.abs(o.y-s.y)>=Math.abs(o.x-s.x)){let i=(s.y+o.y)/2;return`M ${s.x} ${s.y} C ${s.x} ${i}, ${o.x} ${i}, ${o.x} ${o.y}`}let n=(s.x+o.x)/2;return`M ${s.x} ${s.y} C ${n} ${s.y}, ${n} ${o.y}, ${o.x} ${o.y}`}function Gl(e,a){let t=dn(e),s=dn(a);return{x:(t.x+s.x)/2+(s.x>=t.x?24:-24),y:(t.y+s.y)/2-6}}function Vl(e,a){let t=(s,o)=>{let n=new Set,i=[];for(let d of e.edges){if(!s(d))continue;let v=Be(e,o(d));!v||n.has(v.id)||(n.add(v.id),i.push(v))}return i};return{upstream:t(s=>s.to===a&&s.kind!=="return",s=>s.from),downstream:t(s=>s.from===a&&s.kind!=="return",s=>s.to),returnsToUpstream:t(s=>s.to===a&&s.kind==="return",s=>s.from),returnsToDownstream:t(s=>s.from===a&&s.kind==="return",s=>s.to)}}function Wl(e){return e==="return"?"退回修改":e==="report"?"汇报":"交接"}function ar(e){return Ml.includes(e)}function as(){return{nodes:[...Jt.nodes],edges:[...Jt.edges]}}function Xl(e,a){let t=1;for(let s of e.nodes){let o=new RegExp(`^${a}-(\\d+)$`).exec(s.id);o&&(t=Math.max(t,Number(o[1])+1))}for(let s of e.edges){let o=new RegExp(`^${a}-(\\d+)$`).exec(s.id);o&&(t=Math.max(t,Number(o[1])+1))}return t}var jp=[{x:15,y:18},{x:85,y:18},{x:50,y:33},{x:10,y:69},{x:90,y:69},{x:20,y:88},{x:80,y:88},{x:36,y:88},{x:64,y:88},{x:50,y:64},{x:24,y:13},{x:76,y:13}];function Ap(e){let a=t=>e.nodes.some(s=>Math.abs(s.x-t.x)<9&&Math.abs(s.y-t.y)<9);for(let t of jp)if(!a(t))return{...t};for(let t=14;t<=90;t+=8)for(let s=10;s<=90;s+=10)if(!a({x:s,y:t}))return{x:s,y:t};return{x:50,y:40}}var zl=["ops","designer","writer","data"];function pn(e,a,t){let s=a==="role"?"role-custom":"audit-custom",o=Xl(e,s),n=Ap(e),i=e.nodes.filter(y=>y.kind==="role"&&y.custom).length,d=a==="role"?`新岗位 ${o}`:`新审核 ${o}`,v={id:`${s}-${o}`,kind:a,label:(t?.trim()||d).slice(0,24),sub:a==="role"?"新增示例岗位":"新增示例审核",hint:"本页新增的示例节点，仅存在于当前页内存；不会写入正式架构，也不会创建成员。",x:n.x,y:n.y,...a==="role"?{avatar:zl[i%zl.length]}:{},custom:!0};return{graph:{nodes:[...e.nodes,v],edges:e.edges},node:v}}function fn(e,a){let t=Be(e,a);if(!t||!ar(t.kind))return{graph:e,removed:!1,removedEdges:0};let s=e.edges.filter(o=>o.from!==a&&o.to!==a);return{graph:{nodes:e.nodes.filter(o=>o.id!==a),edges:s},removed:!0,removedEdges:e.edges.length-s.length}}function Kl(e,a,t){let s=Be(e,a);if(!s)return e;let o=t.trim().replace(/\s+/g," ").slice(0,24);return!o||o===s.label?e:{nodes:e.nodes.map(n=>n.id===a?{...n,label:o}:n),edges:e.edges}}function Ql(e,a,t,s="handoff"){if(!Be(e,a)||!Be(e,t))return{graph:e,edge:null,reason:"请选择两个存在的节点。"};if(a===t)return{graph:e,edge:null,reason:"不能把节点连接到它自己。"};if(e.edges.some(i=>i.from===a&&i.to===t))return{graph:e,edge:null,reason:"这两个节点之间已经有连线。"};let n={id:`edge-custom-${Xl(e,"edge-custom")}`,from:a,to:t,kind:s,...s==="return"?{label:"退回修改"}:{}};return{graph:{nodes:e.nodes,edges:[...e.edges,n]},edge:n,reason:null}}function Yl(e,a){return e.edges.some(t=>t.id===a)?{graph:{nodes:e.nodes,edges:e.edges.filter(t=>t.id!==a)},removed:!0}:{graph:e,removed:!1}}function Zl(e,a){let t=!1,s=e.edges.map(o=>o.id!==a?o:(t=!0,o.kind==="return"?{id:o.id,from:o.from,to:o.to,kind:"handoff"}:{id:o.id,from:o.from,to:o.to,kind:"return",label:"退回修改"}));return t?{nodes:e.nodes,edges:s}:e}function mn(e){return{nodes:e.nodes.length,edges:e.edges.length,roles:e.nodes.filter(a=>a.kind==="role").length,audits:e.nodes.filter(a=>a.kind==="audit").length,returns:e.edges.filter(a=>a.kind==="return").length,custom:e.nodes.filter(a=>a.custom).length}}function gt(e,a){return e.find(t=>t.id===a)??e[0]}var tr={review:"warn",revise:"danger",deliver:"info",done:"ok"},sr={review:"warn",active:"info",archived:"neutral"};var Oe=require("react/jsx-runtime");function He({person:e,size:a=36,className:t=""}){let s=ht(e),o=Rl(e),n=Math.max(22,a-10);return(0,Oe.jsx)("span",{className:`operations-ava ${t}`.trim(),style:{"--operations-ava":s.color,width:`${a}px`,height:`${a}px`},"aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/shared.tsx:14:5:span",children:(0,Oe.jsx)("svg",{viewBox:"0 0 12 12",width:n,height:n,shapeRendering:"crispEdges",focusable:"false","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/shared.tsx:19:7:svg",children:o.map((i,d)=>(0,Oe.jsx)("rect",{x:i.x,y:i.y,width:i.w,height:i.h,fill:i.fill,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/shared.tsx:21:11:rect"},`${i.x}-${i.y}-${d}`))})})}function Tp(e){return`${Nt}${Qt(e)}`}function Ep({pageId:e,href:a,className:t,title:s,ariaLabel:o,ariaCurrent:n,onClick:i,children:d}){let v=lo();function y(h){i?.(),!(h.defaultPrevented||h.button!==0||h.metaKey||h.ctrlKey||h.shiftKey||h.altKey)&&(h.preventDefault(),v({pathname:Nt,search:Qt(e)}))}return(0,Oe.jsx)("a",{href:a,className:t,title:s,"aria-label":o,"aria-current":n,onClick:y,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/shared.tsx:51:5:a",children:d})}function ca(e){let a=Wd(),t=Tp(e.pageId);if(!a){let{className:s,title:o,ariaLabel:n,ariaCurrent:i,onClick:d,children:v}=e;return(0,Oe.jsx)("a",{href:t,className:s,title:o,"aria-label":n,"aria-current":i,onClick:d,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/shared.tsx:64:7:a",children:v})}return(0,Oe.jsx)(Ep,{...e,href:t})}function ts({active:e,children:a}){return(0,Oe.jsxs)("div",{className:"operations-bar","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/shared.tsx:75:5:div",children:[(0,Oe.jsx)("nav",{className:"operations-tabs","aria-label":"总控台视图","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/shared.tsx:76:7:nav",children:Sl.map(t=>{let s=t.id===e;return(0,Oe.jsx)(ca,{pageId:t.id,className:`operations-tab ${s?"is-active":""}`,ariaCurrent:s?"page":void 0,children:t.label},t.id)})}),a?(0,Oe.jsx)("div",{className:"operations-bar-side","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/shared.tsx:91:19:div",children:a}):null]})}function za({tone:e="neutral",children:a}){return(0,Oe.jsx)("span",{className:`operations-pill operations-tone-${e}`,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/shared.tsx:97:10:span",children:a})}function Ya({children:e}){return(0,Oe.jsxs)("p",{className:"operations-hint","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/shared.tsx:102:5:p",children:[(0,Oe.jsx)(Me,{size:14,"aria-hidden":"true"}),(0,Oe.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/shared.tsx:104:7:span",children:e})]})}function At({rows:e}){return(0,Oe.jsx)("dl",{className:"operations-meta","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/shared.tsx:116:5:dl",children:e.map((a,t)=>(0,Oe.jsxs)("div",{className:"operations-meta-row","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/shared.tsx:118:9:div",children:[(0,Oe.jsx)("dt",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/shared.tsx:119:11:dt",children:a.label}),(0,Oe.jsx)("dd",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/shared.tsx:120:11:dd",children:a.value})]},`${a.label}-${t}`))})}var xe=require("react/jsx-runtime");function zp({node:e}){return e.kind==="commander"?(0,xe.jsx)("span",{className:"operations-node-ico is-commander","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/OrgBoard.tsx:8:41:span",children:(0,xe.jsx)(Pt,{size:18,"aria-hidden":"true"})}):e.kind==="lead"?(0,xe.jsx)("span",{className:"operations-node-ico is-lead","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/OrgBoard.tsx:9:36:span",children:(0,xe.jsx)(oa,{size:15,"aria-hidden":"true"})}):e.kind==="audit"?(0,xe.jsx)("span",{className:"operations-node-ico is-audit","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/OrgBoard.tsx:10:37:span",children:(0,xe.jsx)(Ve,{size:15,"aria-hidden":"true"})}):e.kind==="delivery"?(0,xe.jsx)("span",{className:"operations-node-ico is-delivery","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/OrgBoard.tsx:11:40:span",children:(0,xe.jsx)(Pe,{size:16,"aria-hidden":"true"})}):(0,xe.jsx)(He,{person:e.avatar??"ops",size:28})}function Rp(e){return e.kind==="commander"?"查看总大脑 · 总指挥（离线示例）":e.kind==="role"?`查看岗位「${e.label}」并 @ 派活（离线示例）`:e.kind==="audit"?`查看业务审核「${e.label}」（离线示例）`:e.kind==="lead"?`查看负责人「${e.label}」（离线示例）`:`查看「${e.label}」（离线示例）`}function hn({graph:e,selectedId:a,onSelect:t,label:s="公司协作图（离线示例，多对多交接）"}){let o=e.edges.flatMap(n=>{let i=Be(e,n.from),d=Be(e,n.to);return!i||!d?[]:[{edge:n,from:i,to:d}]});return(0,xe.jsx)("div",{className:"operations-canvas-scroll","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/OrgBoard.tsx:43:5:div",children:(0,xe.jsxs)("div",{className:"operations-board",role:"group","aria-label":s,"data-operations-org":"true","data-operations-node-count":e.nodes.length,"data-operations-edge-count":e.edges.length,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/OrgBoard.tsx:44:7:div",children:[(0,xe.jsxs)("svg",{className:"operations-edges",viewBox:"0 0 1000 560",preserveAspectRatio:"none","aria-hidden":"true",focusable:"false","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/OrgBoard.tsx:52:9:svg",children:[o.map(({edge:n,from:i,to:d})=>{let v=a!==null&&(n.from===a||n.to===a);return(0,xe.jsx)("path",{d:$l(i,d,n.kind),className:`operations-edge${n.kind==="return"?" is-return":""}${v?" is-active":""}`,vectorEffect:"non-scaling-stroke","data-operations-edge":n.id,"data-operations-edge-kind":n.kind,"data-operations-edge-active":v?"true":"false","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/OrgBoard.tsx:62:15:path"},n.id)}),o.filter(({edge:n})=>n.kind==="return"&&n.label).map(({edge:n,from:i,to:d})=>{let v=Gl(i,d);return(0,xe.jsx)("text",{x:v.x,y:v.y,textAnchor:"middle",className:"operations-edge-label","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/OrgBoard.tsx:78:17:text",children:n.label},`${n.id}-label`)})]}),e.nodes.map(n=>{let i=n.id===a;return(0,xe.jsxs)(R,{className:`operations-node operations-node-${n.kind}${i?" is-selected":""}${n.custom?" is-custom":""}`,style:{left:`${n.x}%`,top:`${n.y}%`},"aria-label":Rp(n),"aria-pressed":i,"data-operations-node":n.id,"data-operations-node-kind":n.kind,"data-operations-custom":n.custom?"true":"false",onClick:()=>t(n.id),children:[(0,xe.jsx)(zp,{node:n}),(0,xe.jsxs)("span",{className:"operations-node-txt","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/OrgBoard.tsx:106:15:span",children:[(0,xe.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/OrgBoard.tsx:107:17:b",children:n.label}),n.kind==="role"?(0,xe.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/OrgBoard.tsx:108:41:small",children:"@ 派活"}):null,n.kind==="audit"?(0,xe.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/OrgBoard.tsx:109:42:small",children:"业务审核"}):null]}),n.custom?(0,xe.jsx)("i",{className:"operations-node-new","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/OrgBoard.tsx:111:30:i",children:"新增"}):null]},n.id)})]})})}function gn(){return(0,xe.jsxs)("div",{className:"operations-legend","aria-label":"协作图图例","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/OrgBoard.tsx:122:5:div",children:[(0,xe.jsxs)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/OrgBoard.tsx:123:7:span",children:[(0,xe.jsx)("i",{className:"operations-lg-dot is-commander","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/OrgBoard.tsx:123:13:i"}),"总指挥"]}),(0,xe.jsxs)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/OrgBoard.tsx:124:7:span",children:[(0,xe.jsx)("i",{className:"operations-lg-dot is-lead","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/OrgBoard.tsx:124:13:i"}),"负责人"]}),(0,xe.jsxs)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/OrgBoard.tsx:125:7:span",children:[(0,xe.jsx)("i",{className:"operations-lg-dot is-role","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/OrgBoard.tsx:125:13:i"}),"岗位（像素头像）"]}),(0,xe.jsxs)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/OrgBoard.tsx:126:7:span",children:[(0,xe.jsx)("i",{className:"operations-lg-dot is-audit","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/OrgBoard.tsx:126:13:i"}),"业务审核"]}),(0,xe.jsxs)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/OrgBoard.tsx:127:7:span",children:[(0,xe.jsx)("i",{className:"operations-lg-line","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/OrgBoard.tsx:127:13:i"}),"交接 / 汇报"]}),(0,xe.jsxs)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/OrgBoard.tsx:128:7:span",children:[(0,xe.jsx)("i",{className:"operations-lg-dash","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/OrgBoard.tsx:128:13:i"}),"退回修改"]}),(0,xe.jsx)("em",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/OrgBoard.tsx:129:7:em",children:"连线为示例关系，不代表真实任务或执行路径"})]})}var K=require("react/jsx-runtime");function Bp({node:e}){return e.kind==="role"?(0,K.jsx)(He,{person:e.avatar??"ops",size:36}):e.kind==="commander"?(0,K.jsx)("span",{className:"operations-node-ico is-commander","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ArchitecturePage.tsx:45:41:span",children:(0,K.jsx)(Pt,{size:17,"aria-hidden":"true"})}):e.kind==="lead"?(0,K.jsx)("span",{className:"operations-node-ico is-lead","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ArchitecturePage.tsx:46:36:span",children:(0,K.jsx)(oa,{size:15,"aria-hidden":"true"})}):e.kind==="audit"?(0,K.jsx)("span",{className:"operations-node-ico is-audit","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ArchitecturePage.tsx:47:37:span",children:(0,K.jsx)(Ve,{size:15,"aria-hidden":"true"})}):(0,K.jsx)("span",{className:"operations-node-ico is-delivery","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ArchitecturePage.tsx:48:10:span",children:(0,K.jsx)(Pe,{size:16,"aria-hidden":"true"})})}function Jl({appearance:e,notify:a}){let[t,s]=(0,Za.useState)(()=>as()),[o,n]=(0,Za.useState)("role-visual"),[i,d]=(0,Za.useState)("视觉设计"),[v,y]=(0,Za.useState)("role-ops"),[h,k]=(0,Za.useState)("audit-goods"),[L,j]=(0,Za.useState)(!1),C=Be(t,o),B=mn(t),S=Be(t,v)?v:t.nodes[0]?.id??"",g=Be(t,h)?h:t.nodes[1]?.id??t.nodes[0]?.id??"",w=t.nodes.map(u=>({value:u.id,label:u.label}));(0,Za.useEffect)(()=>{d(Be(t,o)?.label??"")},[o]);function U(u){let I=pn(t,u);s(I.graph),n(I.node.id),a(`仅本页预览：已添加${u==="role"?"岗位":"审核"}节点「${I.node.label}」，尚未连线；不会写入正式架构。`)}function F(){if(!C)return;let u=fn(t,C.id);if(!u.removed){a(`仅预览：「${C.label}」是固定示例节点，不能移除。`);return}s(u.graph),n(null),a(`仅本页预览：已移除「${C.label}」及其 ${u.removedEdges} 条连线；未写入正式架构，也未改变任何真实任务。`)}function c(){if(!C)return;let u=Kl(t,C.id,i);if(u===t){d(C.label),i.trim()===""&&a("节点名称不能为空，已保留原名称（仅本页预览）。");return}let I=Be(u,C.id)?.label??C.label;s(u),d(I),a(`仅本页预览：节点已重命名为「${I}」，未写入正式架构。`)}function q(){s(as()),n("role-visual"),d("视觉设计"),y("role-ops"),k("audit-goods"),j(!1),a("已恢复默认示例架构；本页所有新增、删除、重命名与连线改动均已丢弃。")}function de(u){u.preventDefault();let G=Ql(t,S,g,L?"return":"handoff");if(!G.edge){a(`仅本页预览：无法添加连线——${G.reason??"请检查所选节点。"}`);return}let te=Be(G.graph,S),m=Be(G.graph,g);s(G.graph),a(`仅本页预览：已连接「${te?.label??"起点"} → ${m?.label??"终点"}」${L?"，标记为退回修改":""}；不会改变真实流程，也不会通知成员。`)}function ue(u){let I=Zl(t,u);if(I===t)return;let G=I.edges.find(te=>te.id===u)?.kind==="return";s(I),a(G?"仅本页预览：该连线已改为「退回修改」（橙色虚线）；不会真的退回任何稿件或通知成员。":"仅本页预览：该连线已取消「退回修改」，恢复为普通交接；不会改变真实流程。")}function N(u){let I=Yl(t,u);I.removed&&(s(I.graph),a("仅本页预览：已移除该连线；未写入正式架构，也不会改变真实流程。"))}return(0,K.jsxs)("div",{className:"operations operations-arch","data-operations-page":"architecture","data-operations-dark":String(e.dark),"data-operations-glow":e.glow?"on":"off","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ArchitecturePage.tsx:150:5:div",children:[(0,K.jsxs)("div",{className:"operations-bar operations-bar-wrap","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ArchitecturePage.tsx:156:7:div",children:[(0,K.jsxs)("div",{className:"operations-bar-title","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ArchitecturePage.tsx:157:9:div",children:[(0,K.jsx)("span",{className:"operations-eyebrow","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ArchitecturePage.tsx:158:11:span",children:"架构编辑 · 仅本页离线预览"}),(0,K.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ArchitecturePage.tsx:159:11:b",children:"示例协作图"}),(0,K.jsxs)("small",{"data-operations-arch-stats":`${B.nodes}/${B.edges}/${B.returns}`,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ArchitecturePage.tsx:160:11:small",children:[B.nodes," 个节点 · ",B.edges," 条连线 · ",B.returns," 条退回修改"]})]}),(0,K.jsxs)("div",{className:"operations-bar-side","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ArchitecturePage.tsx:162:9:div",children:[(0,K.jsx)(W,{className:"operations-btn operations-btn-ghost",onClick:()=>U("role"),"aria-label":"添加示例岗位节点（仅本页预览）",icon:(0,K.jsx)(Te,{size:15,"aria-hidden":"true"}),children:"添加岗位"}),(0,K.jsx)(W,{className:"operations-btn operations-btn-ghost",onClick:()=>U("audit"),"aria-label":"添加示例审核节点（仅本页预览）",icon:(0,K.jsx)(ft,{size:15,"aria-hidden":"true"}),children:"添加审核"}),(0,K.jsx)(W,{className:"operations-btn operations-btn-ghost",onClick:q,"aria-label":"恢复默认示例架构",icon:(0,K.jsx)(Le,{size:14,"aria-hidden":"true"}),children:"恢复默认"}),(0,K.jsxs)(ca,{pageId:"control",className:"operations-btn operations-btn-primary",onClick:()=>a("已返回平面指挥；编辑架构的改动仅保留在本页，返回后恢复默认示例，不会写入正式架构。"),children:[(0,K.jsx)(Ie,{size:15,"aria-hidden":"true"}),"返回平面指挥"]})]})]}),(0,K.jsxs)("p",{className:"operations-arch-banner",role:"note","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ArchitecturePage.tsx:182:7:p",children:[(0,K.jsx)(Me,{size:14,"aria-hidden":"true"}),(0,K.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ArchitecturePage.tsx:184:9:span",children:jl})]}),(0,K.jsxs)("div",{className:"operations-arch-grid","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ArchitecturePage.tsx:187:7:div",children:[(0,K.jsxs)("section",{className:"operations-board-card","aria-label":"可编辑协作图（离线示例）","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ArchitecturePage.tsx:188:9:section",children:[(0,K.jsx)("div",{className:"operations-board-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ArchitecturePage.tsx:189:11:div",children:(0,K.jsxs)("div",{className:"operations-board-title","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ArchitecturePage.tsx:190:13:div",children:[(0,K.jsx)("span",{className:"operations-eyebrow","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ArchitecturePage.tsx:191:15:span",children:"编辑模式 · 离线示例"}),(0,K.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ArchitecturePage.tsx:192:15:b",children:"点击节点后可重命名或移除；连线在右侧面板设置"})]})}),(0,K.jsx)(hn,{graph:t,selectedId:o,onSelect:n,label:"编辑架构（离线示例，可增删节点与连线）"}),(0,K.jsx)(gn,{})]}),(0,K.jsxs)("aside",{className:"operations-arch-panel","aria-label":"架构编辑面板","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ArchitecturePage.tsx:199:9:aside",children:[(0,K.jsxs)("section",{className:"operations-panel-section","aria-label":"节点编辑","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ArchitecturePage.tsx:200:11:section",children:[(0,K.jsx)("h2",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ArchitecturePage.tsx:201:13:h2",children:"节点"}),C?(0,K.jsxs)(K.Fragment,{children:[(0,K.jsxs)("div",{className:"operations-arch-current","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ArchitecturePage.tsx:204:17:div",children:[(0,K.jsx)(Bp,{node:C}),(0,K.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ArchitecturePage.tsx:206:19:div",children:[(0,K.jsxs)("span",{className:"operations-tag","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ArchitecturePage.tsx:207:21:span",children:[sn[C.kind],C.custom?" · 本页新增":""]}),(0,K.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ArchitecturePage.tsx:211:21:b",children:C.label})]})]}),(0,K.jsx)(se,{containerClassName:"operations-field",label:"节点名称",type:"text",value:i,maxLength:24,onChange:u=>d(u.target.value),onBlur:c,onKeyDown:u=>{u.key==="Enter"&&(u.preventDefault(),u.currentTarget.blur())},"aria-label":"节点名称（仅本页预览）",placeholder:"输入节点名称"}),(0,K.jsx)("p",{className:"operations-panel-note","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ArchitecturePage.tsx:231:17:p",children:C.hint}),ar(C.kind)?(0,K.jsx)(W,{className:"operations-btn operations-btn-danger",onClick:F,"aria-label":`移除节点「${C.label}」及其连线（仅本页预览）`,icon:(0,K.jsx)(Ta,{size:14,"aria-hidden":"true"}),children:"移除节点及其连线"}):(0,K.jsx)("p",{className:"operations-panel-note is-fixed","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ArchitecturePage.tsx:237:19:p",children:"总指挥、负责人与交付确认为固定示例节点，不可移除；可移除自己新增的岗位与审核。"})]}):(0,K.jsx)("p",{className:"operations-panel-note","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ArchitecturePage.tsx:241:15:p",children:"先点击左侧协作图中的一个岗位或审核节点，即可重命名或移除它。"})]}),(0,K.jsxs)("section",{className:"operations-panel-section","aria-label":"连线编辑","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ArchitecturePage.tsx:245:11:section",children:[(0,K.jsx)("h2",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ArchitecturePage.tsx:246:13:h2",children:"连线"}),(0,K.jsxs)("form",{className:"operations-edge-form",onSubmit:de,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ArchitecturePage.tsx:247:13:form",children:[(0,K.jsxs)("div",{className:"operations-field-row","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ArchitecturePage.tsx:248:15:div",children:[(0,K.jsx)(jt,{className:"operations-field",variant:"field",label:"起点",ariaLabel:"连线起点节点",value:S,options:w,onChange:u=>y(u)}),(0,K.jsx)(jt,{className:"operations-field",variant:"field",label:"终点",ariaLabel:"连线终点节点",value:g,options:w,onChange:u=>k(u)})]}),(0,K.jsx)(en,{className:"operations-check",checked:L,onChange:j,label:"设为「退回修改」（橙色虚线）"}),(0,K.jsx)(W,{type:"submit",className:"operations-btn operations-btn-soft","aria-label":"添加连线（仅本页预览）",icon:(0,K.jsx)(Rs,{size:14,"aria-hidden":"true"}),children:"添加连线"})]}),(0,K.jsx)("ul",{className:"operations-edge-list","aria-label":"当前连线（仅本页预览）","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ArchitecturePage.tsx:279:13:ul",children:t.edges.map(u=>{let I=Be(t,u.from),G=Be(t,u.to),te=u.kind==="return";return(0,K.jsxs)("li",{className:`operations-edge-item${te?" is-return":""}`,"data-operations-edge-item":u.id,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ArchitecturePage.tsx:285:19:li",children:[(0,K.jsxs)("span",{className:"operations-edge-route","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ArchitecturePage.tsx:286:21:span",children:[(0,K.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ArchitecturePage.tsx:287:23:b",children:I?.label??"已移除"}),(0,K.jsx)(Dt,{size:12,"aria-hidden":"true"}),(0,K.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ArchitecturePage.tsx:289:23:b",children:G?.label??"已移除"})]}),(0,K.jsx)("span",{className:`operations-edge-kind${te?" is-return":""}`,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ArchitecturePage.tsx:291:21:span",children:Wl(u.kind)}),(0,K.jsxs)("span",{className:"operations-edge-tools","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ArchitecturePage.tsx:292:21:span",children:[(0,K.jsx)(R,{className:"operations-mini-btn",onClick:()=>ue(u.id),"aria-label":te?"取消该连线的退回修改标记":"把该连线设为退回修改",children:te?"取消退回":"设为退回"}),(0,K.jsx)(R,{className:"operations-mini-icon",onClick:()=>N(u.id),"aria-label":`移除连线「${I?.label??""} → ${G?.label??""}」`,title:"移除连线",children:(0,K.jsx)(la,{size:13,"aria-hidden":"true"})})]})]},u.id)})})]})]})]})]})}var xo=require("react");var J=require("react/jsx-runtime"),Op=["运营策划","视觉设计","视频制作","数据分析"];function _p(e,a){let t=Vl(e,a.id),s=[];return t.upstream.length&&s.push(`上游：${t.upstream.map(o=>o.label).join("、")}`),t.downstream.length&&s.push(`下游：${t.downstream.map(o=>o.label).join("、")}`),t.returnsToUpstream.length&&s.push(`退回自：${t.returnsToUpstream.map(o=>o.label).join("、")}`),t.returnsToDownstream.length&&s.push(`退回至：${t.returnsToDownstream.map(o=>o.label).join("、")}`),s.join("；")||"暂未连接其他节点，可到「编辑架构」补充连线。"}function Up({node:e}){return e.kind==="role"?(0,J.jsx)(He,{person:e.avatar??"ops",size:34}):e.kind==="audit"?(0,J.jsx)("span",{className:"operations-node-ico is-audit","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ControlPage.tsx:37:37:span",children:(0,J.jsx)(ft,{size:16,"aria-hidden":"true"})}):e.kind==="commander"?(0,J.jsx)("span",{className:"operations-node-ico is-commander","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ControlPage.tsx:38:41:span",children:(0,J.jsx)(Ea,{size:16,"aria-hidden":"true"})}):(0,J.jsx)("span",{className:"operations-node-ico is-lead","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ControlPage.tsx:39:10:span",children:(0,J.jsx)(Ea,{size:16,"aria-hidden":"true"})})}function ec({appearance:e,draft:a,setDraft:t,assistant:s,notify:o}){let[n,i]=(0,xo.useState)(()=>as()),[d,v]=(0,xo.useState)(null),y=(0,xo.useRef)(null),h=Be(n,d),k=mn(n),L=n.nodes.length!==Jt.nodes.length||n.edges.length!==Jt.edges.length;function j(){y.current?.focus({preventScroll:!0})}function C(c){v(q=>q===c?null:c)}function B(c){let q=pn(n,c);i(q.graph),v(q.node.id),o(`仅本页预览：已新增${c==="role"?"岗位":"审核"}节点「${q.node.label}」，不会写入正式架构，也不会创建成员或派出任务。`)}function S(){i(as()),v(null),o("已恢复默认示例架构；本页新增的节点和连线已清除，未影响任何真实数据。")}function g(){if(!h||!h.custom)return;let c=fn(n,h.id);c.removed&&(i(c.graph),v(null),o(`仅本页预览：已移除新增节点「${h.label}」及其 ${c.removedEdges} 条连线，未写入正式架构。`))}function w(c){let q=es(a,c);q.value!==a&&(t(q.value),j(),o(`仅预览：已把 @${c} 填入共享草稿（未发送、未创建会话，也不会派出成员）。`))}function U(){if(h){if(h.kind==="commander"){j(),o("仅预览：已定位共享草稿输入框；写下要求后只会保存在草稿，不会发送或启动成员。");return}h.kind==="role"&&w(h.label)}}function F(){if(!a.trim()){j(),o("先写下要交办的要求，或点击岗位节点把 @岗位 填入共享草稿。");return}o("仅预览：共享草稿已带到 AI 对话面板；未发送、未创建会话，也不会派出成员。"),s.openPanel()}return(0,J.jsxs)("div",{className:"operations operations-control","data-operations-page":"control","data-operations-dark":String(e.dark),"data-operations-glow":e.glow?"on":"off","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ControlPage.tsx:113:5:div",children:[(0,J.jsxs)(ts,{active:"control",children:[(0,J.jsxs)(ca,{pageId:"team",className:"operations-btn operations-btn-soft",title:"查看我的团队（离线示例）",children:[(0,J.jsx)(Ea,{size:15,"aria-hidden":"true"}),"新品上市团队"]}),(0,J.jsxs)(ca,{pageId:"architecture",className:"operations-btn operations-btn-soft",title:"进入编辑架构（仅本页离线预览）",children:[(0,J.jsx)(Xt,{size:15,"aria-hidden":"true"}),"编辑架构"]})]}),(0,J.jsxs)("section",{className:"operations-board-card","aria-label":"平面指挥协作图","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ControlPage.tsx:128:7:section",children:[(0,J.jsxs)("div",{className:"operations-board-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ControlPage.tsx:129:9:div",children:[(0,J.jsxs)("div",{className:"operations-board-title","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ControlPage.tsx:130:11:div",children:[(0,J.jsx)("span",{className:"operations-eyebrow","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ControlPage.tsx:131:13:span",children:"公司协作图 · 仅离线示例"}),(0,J.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ControlPage.tsx:132:13:b",children:"新品上市团队"}),(0,J.jsxs)("small",{"data-operations-org-stats":`${k.nodes}/${k.edges}/${k.returns}`,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ControlPage.tsx:133:13:small",children:[k.nodes," 个节点 · ",k.edges," 条连线 · ",k.audits," 项业务审核 · ",k.returns," 条退回修改"]})]}),(0,J.jsxs)("div",{className:"operations-board-actions","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ControlPage.tsx:137:11:div",children:[(0,J.jsx)(W,{className:"operations-btn operations-btn-ghost",onClick:()=>B("role"),"aria-label":"新增示例岗位（仅本页预览）",icon:(0,J.jsx)(Te,{size:15,"aria-hidden":"true"}),children:"新增岗位"}),(0,J.jsx)(W,{className:"operations-btn operations-btn-ghost",onClick:()=>B("audit"),"aria-label":"新增示例审核（仅本页预览）",icon:(0,J.jsx)(ft,{size:15,"aria-hidden":"true"}),children:"新增审核"}),(0,J.jsx)(W,{className:"operations-btn operations-btn-ghost",onClick:S,disabled:!L,"aria-label":"恢复默认示例架构",icon:(0,J.jsx)(Le,{size:14,"aria-hidden":"true"}),children:"重置"})]})]}),(0,J.jsx)(hn,{graph:n,selectedId:d,onSelect:C}),(0,J.jsx)(gn,{})]}),h?(0,J.jsxs)("section",{className:"operations-inspector","aria-label":"节点说明","data-operations-inspector":h.id,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ControlPage.tsx:155:9:section",children:[(0,J.jsxs)("div",{className:"operations-inspector-main","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ControlPage.tsx:156:11:div",children:[(0,J.jsx)(Up,{node:h}),(0,J.jsxs)("div",{className:"operations-inspector-copy","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ControlPage.tsx:158:13:div",children:[(0,J.jsxs)("span",{className:"operations-tag","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ControlPage.tsx:159:15:span",children:[sn[h.kind],h.custom?" · 本页新增（仅预览）":" · 离线示例"]}),(0,J.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ControlPage.tsx:163:15:b",children:h.label}),(0,J.jsx)("p",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ControlPage.tsx:164:15:p",children:h.hint}),(0,J.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ControlPage.tsx:165:15:small",children:_p(n,h)})]})]}),(0,J.jsxs)("div",{className:"operations-inspector-actions","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ControlPage.tsx:168:11:div",children:[h.kind==="commander"||h.kind==="role"?(0,J.jsx)(W,{className:"operations-btn operations-btn-primary",onClick:U,children:h.kind==="commander"?"起草给总指挥的指令":"@ 派活 · 填入草稿"}):null,h.kind==="lead"?(0,J.jsx)(W,{className:"operations-btn",onClick:()=>o(`仅预览：「${h.label}」是示例负责人，仅用于展示汇报关系，不会派出任务或启动成员。`),children:"负责人说明（预览）"}):null,h.kind==="audit"?(0,J.jsx)(ca,{pageId:"review",className:"operations-btn operations-btn-primary",onClick:()=>o(`仅预览：正在前往「待我审核」查看「${h.label}」相关示例，不改变真实审核状态。`),children:"查看待我审核"}):null,h.kind==="delivery"?(0,J.jsx)(ca,{pageId:"tasks",className:"operations-btn operations-btn-primary",onClick:()=>o("仅预览：正在前往「我的任务」查看示例进度，不改变真实交付状态。"),children:"查看我的任务"}):null,h.custom&&(h.kind==="role"||h.kind==="audit")?(0,J.jsx)(W,{className:"operations-btn operations-btn-ghost",onClick:g,children:"移除新增节点"}):null,(0,J.jsx)(R,{className:"operations-icon-btn",onClick:()=>v(null),"aria-label":"关闭节点说明",title:"关闭节点说明",children:(0,J.jsx)(la,{size:16,"aria-hidden":"true"})})]})]}):(0,J.jsx)("div",{className:"operations-inspector is-empty","data-operations-inspector":"none","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ControlPage.tsx:211:9:div",children:(0,J.jsxs)("div",{className:"operations-inspector-main","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ControlPage.tsx:212:11:div",children:[(0,J.jsx)("span",{className:"operations-node-ico is-hint","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ControlPage.tsx:213:13:span",children:(0,J.jsx)(Xt,{size:15,"aria-hidden":"true"})}),(0,J.jsxs)("div",{className:"operations-inspector-copy","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ControlPage.tsx:214:13:div",children:[(0,J.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ControlPage.tsx:215:15:b",children:"点击图中的总指挥、岗位或审核节点"}),(0,J.jsx)("p",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ControlPage.tsx:216:15:p",children:"可查看连接关系并把 @岗位 填入指令草稿；虚线表示「退回修改」示例。新增节点只在本页内存生效，明确为离线预览。"})]})]})}),(0,J.jsxs)("section",{className:"operations-command-bar","aria-label":"指令草稿（仅本地预览）","data-operations-command":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ControlPage.tsx:222:7:section",children:[(0,J.jsxs)("div",{className:"operations-command-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ControlPage.tsx:223:9:div",children:[(0,J.jsx)("span",{className:"operations-command-title","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ControlPage.tsx:224:11:span",children:"交给总指挥，或 @ 指定岗位…"}),(0,J.jsxs)("span",{className:"operations-offline-tag","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ControlPage.tsx:225:11:span",children:[(0,J.jsx)(ea,{size:13,"aria-hidden":"true"}),"共享草稿 · 未发送"]})]}),(0,J.jsx)(ne,{ref:y,className:"operations-command-shell",textareaClassName:"operations-command-input",rows:2,value:a,onChange:c=>t(c.target.value),placeholder:"写下要交办的要求，例如：@运营策划 先整理三周选题节奏…（仅本地共享草稿）","aria-label":"给总指挥或岗位的指令草稿（与右侧助手共享，仅本地预览）","data-operations-draft-count":a.length}),(0,J.jsxs)("div",{className:"operations-command-foot","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ControlPage.tsx:238:9:div",children:[(0,J.jsx)("div",{className:"operations-command-chips","aria-label":"快捷填入 @岗位","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ControlPage.tsx:239:11:div",children:Op.map(c=>(0,J.jsxs)(R,{className:"operations-chip-btn",onClick:()=>w(c),children:["@",c]},c))}),(0,J.jsxs)("span",{className:"operations-command-count","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ControlPage.tsx:246:11:span",children:[a.length," 字 · 共享草稿，未发送"]}),(0,J.jsx)(W,{className:"operations-btn operations-btn-primary operations-send-btn",onClick:F,"aria-label":"交给总指挥（仅预览：打开 AI 对话面板，不发送）",icon:(0,J.jsx)(Ft,{size:15,"aria-hidden":"true"}),children:"交给总指挥"})]})]}),(0,J.jsx)(Ya,{children:"所有节点、连线与审核均为虚构示例；新增节点、@岗位 与指令只在本页或共享草稿中生效，不会发送消息、创建会话、派出成员或改变真实审核状态。"})]})}var _e=require("react");var z=require("react/jsx-runtime");function ac({appearance:e,notify:a}){let[t,s]=(0,_e.useState)("group"),[o,n]=(0,_e.useState)("all"),[i,d]=(0,_e.useState)(""),[v,y]=(0,_e.useState)(null),[h,k]=(0,_e.useState)([]),[L,j]=(0,_e.useState)(wo),[C,B]=(0,_e.useState)(!1),[S,g]=(0,_e.useState)(!1),[w,U]=(0,_e.useState)(!1),F=(0,_e.useRef)(null),c=(0,_e.useRef)(null),q=(0,_e.useRef)(null),de=(0,_e.useRef)(null),ue=un(t),N=(0,_e.useMemo)(()=>Ul([...Ll,...h],t,o),[t,o,h]),u=_l(t),I=C?Bl:L;(0,_e.useEffect)(()=>{let O=F.current;O&&(O.scrollTop=O.scrollHeight)},[N.length,t,o]),(0,_e.useEffect)(()=>{let O=q.current,he=c.current;if(!(O===null||!he)){q.current=null,he.focus({preventScroll:!0});try{he.setSelectionRange(O,O)}catch{}}},[i]);function G(O){s(O),n("all")}function te(){let O=!C;B(O),a(O?"仅本地 UI：已把成员栏收起为 76px 头像列；不改变外壳导航或偏好设置。":"仅本地 UI：已展开成员栏；宽度只保存在本页，不写入偏好设置。")}function m(){j(wo),B(!1),a(`已恢复成员栏默认宽度 ${wo}px（仅本地 UI，不保存到偏好设置）。`)}function ee(O){if(!(O.button!==0||C)){de.current={pointerId:O.pointerId,startX:O.clientX,startWidth:L};try{O.currentTarget.setPointerCapture(O.pointerId)}catch{}g(!0)}}function $(O){let he=de.current;!he||he.pointerId!==O.pointerId||j(rn(he.startWidth+O.clientX-he.startX))}function le(O){de.current?.pointerId===O.pointerId&&(de.current=null,g(!1))}function H(O){if(O.key==="Enter"){O.preventDefault(),m();return}let he=Ol(L,O.key);he!==null&&(O.preventDefault(),C&&B(!1),j(he),a(`仅本地 UI：成员栏宽度 ${he}px（方向键可调，Home/End 到边界，双击或 Enter 复位；不写入偏好设置）。`))}function me(O){let he=c.current,Fa=he!==null&&document.activeElement===he,Ot=Fa?he.selectionStart:i.length,vt=Fa?he.selectionEnd:i.length,nt=es(i,O,Ot,vt);nt.value!==i&&(q.current=nt.caret,d(nt.value))}function Xe(){if(v){y(null),a("已移除草稿中的示例附件（未读取或删除任何真实文件）。");return}y(Zn),a(`仅预览：已添加示例附件「${Zn}」到草稿，未读取真实文件，也不会真的上传。`)}function Ca(){let{sent:O,result:he}=ql(h,{pick:t,text:i,attach:v});if(!he.ok){a(`仅本地 UI 预览：${he.reason??"先写一条消息，或点回形针添加示例附件。"}`),c.current?.focus();return}k(O),d(""),y(null),n("all"),a("仅本地 UI 预览：消息已显示在本页消息区，不会发送到真实群聊，也不代表成员已收到或已接活。"),c.current?.focus()}function Se(O){O.key==="Enter"&&!O.shiftKey&&!O.nativeEvent.isComposing&&(O.preventDefault(),Ca())}function ta(){k([]),d(""),y(null),n("all"),a("已恢复为离线示例消息（仅本页），不会影响任何真实群聊记录。")}function ae(O){a(`仅预览：「${O.name}」是虚构示例附件（${O.meta}），不会打开或下载真实文件，也不代表已交付。`)}return(0,z.jsxs)("div",{className:"operations operations-group","data-operations-page":"group","data-operations-dark":String(e.dark),"data-operations-glow":e.glow?"on":"off","data-operations-group-pick":t,"data-operations-group-filter":o,"data-operations-group-side":C?"collapsed":"expanded","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:204:5:div",children:[(0,z.jsxs)(ts,{active:"group",children:[(0,z.jsxs)("span",{className:"operations-project-pill",title:"示例项目，不读取真实项目数据","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:214:9:span",children:[(0,z.jsx)(ya,{size:14,"aria-hidden":"true"}),(0,z.jsxs)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:216:11:span",children:[(0,z.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:216:17:small",children:"示例项目"}),(0,z.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:216:36:b",children:"青柚气泡水上新"})]})]}),(0,z.jsxs)("span",{className:"operations-offline-tag","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:218:9:span",children:[(0,z.jsx)(ea,{size:13,"aria-hidden":"true"}),"仅本地 UI · 示例消息"]})]}),(0,z.jsx)("section",{className:"operations-group-card","aria-label":"团队沟通（离线示例，仅本地 UI）","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:221:7:section",children:(0,z.jsxs)("div",{className:`operations-group-layout${C?" is-collapsed":""}${S?" is-dragging":""}`,style:{"--operations-group-side":`${I}px`},"data-operations-group-side-width":I,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:222:9:div",children:[(0,z.jsxs)("aside",{className:"operations-channels","aria-label":"成员与频道（示例）","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:227:11:aside",children:[(0,z.jsxs)("div",{className:"operations-channels-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:228:13:div",children:[(0,z.jsxs)("div",{className:"operations-channels-title","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:229:15:div",children:[(0,z.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:230:17:b",children:"成员与频道"}),(0,z.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:231:17:small",children:"8 位成员 · 示例团队"})]}),(0,z.jsx)(R,{className:"operations-icon-btn",onClick:te,"aria-expanded":!C,"aria-label":C?"展开成员栏":"收起成员栏",title:C?"展开成员栏":"收起成员栏",children:C?(0,z.jsx)(Ma,{size:16,"aria-hidden":"true"}):(0,z.jsx)(Na,{size:16,"aria-hidden":"true"})})]}),(0,z.jsx)("div",{className:"operations-channel-list",role:"navigation","aria-label":"选择沟通频道","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:244:13:div",children:go.map(O=>{let he=O.id===t;return(0,z.jsxs)(R,{className:`operations-channel${he?" is-active":""}${C?" is-compact":""}`,"aria-pressed":he,"aria-label":`${O.label}：${O.sub}`,title:`${O.label} · ${O.sub}`,onClick:()=>G(O.id),"data-operations-channel":O.id,children:[O.avatar==="group"?(0,z.jsx)("span",{className:"operations-group-ava","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:258:25:span",children:(0,z.jsx)(ut,{size:17,"aria-hidden":"true"})}):(0,z.jsx)(He,{person:O.avatar,size:34}),C?null:(0,z.jsxs)("span",{className:"operations-channel-copy","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:261:23:span",children:[(0,z.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:262:25:b",children:O.label}),(0,z.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:263:25:small",children:O.sub})]}),!C&&O.id==="group"?(0,z.jsx)("span",{className:"operations-channel-count","aria-label":"8 位示例成员","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:266:58:span",children:"8"}):null]},O.id)})}),(0,z.jsxs)("div",{className:"operations-channels-foot","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:272:13:div",children:[(0,z.jsx)(Me,{size:13,"aria-hidden":"true"}),(0,z.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:274:15:span",children:C?"已收起为头像列；仍可点选成员频道。":"成员、消息与附件均为离线示例；发送只追加到本页。"}),C?null:(0,z.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:275:29:small",children:"拖动右缘可调宽 / 双击复位"})]}),(0,z.jsx)("div",{className:"operations-channels-resizer",role:"separator","aria-orientation":"vertical","aria-label":"拖动或用方向键调整成员栏宽度（仅本地 UI）","aria-valuemin":ln,"aria-valuemax":cn,"aria-valuenow":I,tabIndex:0,title:"拖动调宽，方向键微调，双击或 Enter 复位",onPointerDown:ee,onPointerMove:$,onPointerUp:le,onPointerCancel:le,onDoubleClick:m,onKeyDown:H,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:278:13:div",children:(0,z.jsx)("span",{className:"operations-resizer-grip","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:295:15:span"})})]}),(0,z.jsxs)("section",{className:"operations-chat","aria-label":"群聊消息与本地输入","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:299:11:section",children:[(0,z.jsxs)("div",{className:"operations-chat-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:300:13:div",children:[(0,z.jsxs)("div",{className:"operations-chat-title","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:301:15:div",children:[ue.avatar==="group"?(0,z.jsx)("span",{className:"operations-group-ava is-large","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:303:21:span",children:(0,z.jsx)(ut,{size:19,"aria-hidden":"true"})}):(0,z.jsx)(He,{person:ue.avatar,size:38}),(0,z.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:305:17:div",children:[(0,z.jsxs)("div",{className:"operations-chat-name","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:306:19:div",children:[(0,z.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:307:21:b",children:ue.label}),(0,z.jsx)("span",{className:"operations-tag","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:308:21:span",children:"示例记录"})]}),(0,z.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:310:19:small",children:t==="group"?"青柚气泡水上新 · 8 位示例成员":`青柚气泡水上新 · 与 ${ue.sub.split(" · ")[0]??"成员"} 的交接记录（示例）`})]})]}),(0,z.jsxs)("div",{className:"operations-chat-tools",role:"group","aria-label":"消息筛选与交接流程","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:317:15:div",children:[(0,z.jsx)(R,{className:`operations-chipbtn${o==="all"?" is-active":""}`,"aria-pressed":o==="all",onClick:()=>n("all"),children:"全部消息"}),(0,z.jsx)(R,{className:`operations-chipbtn${o==="mentions"?" is-active":""}`,"aria-pressed":o==="mentions",onClick:()=>n("mentions"),children:"@我"}),(0,z.jsxs)(R,{className:`operations-chipbtn${w?" is-active":""}`,"aria-pressed":w,onClick:()=>U(O=>!O),children:[(0,z.jsx)(qs,{size:13,"aria-hidden":"true"}),"交接流程"]}),(0,z.jsx)(R,{className:"operations-icon-btn",onClick:ta,"aria-label":"恢复离线示例消息",title:"恢复离线示例消息",children:(0,z.jsx)(Le,{size:15,"aria-hidden":"true"})})]})]}),w?(0,z.jsxs)("div",{className:"operations-flow-strip",role:"note","aria-label":"演示流程（离线示例，不代表已执行）","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:330:15:div",children:[(0,z.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:331:17:b",children:"演示流程 · 示例，不代表已执行"}),(0,z.jsx)("ol",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:332:17:ol",children:Cl.map((O,he)=>(0,z.jsxs)("li",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:334:21:li",children:[(0,z.jsx)("i",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:334:36:i",children:he+1}),(0,z.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:334:54:span",children:O})]},O))})]}):null,(0,z.jsx)("div",{className:"operations-feed",ref:F,role:"log","aria-live":"polite","aria-label":"示例交接消息","data-operations-message-count":N.length,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:340:13:div",children:N.length===0?(0,z.jsxs)("div",{className:"operations-feed-empty","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:342:17:div",children:[(0,z.jsx)(_s,{size:22,"aria-hidden":"true"}),(0,z.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:344:19:b",children:"当前筛选下没有交接消息"}),(0,z.jsx)("p",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:345:19:p",children:"切换到「全部消息」或选择其他成员频道查看离线示例；这里不会请求真实消息记录。"})]}):N.map(O=>{let he=Hl(O);return(0,z.jsxs)("article",{className:`operations-msg${O.from==="me"?" is-mine":""}`,"data-operations-message-id":O.id,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:350:19:article",children:[(0,z.jsx)(He,{person:O.from==="group"?"lead":O.from,size:36}),(0,z.jsxs)("div",{className:"operations-msg-body","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:352:21:div",children:[(0,z.jsxs)("div",{className:"operations-msg-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:353:23:div",children:[(0,z.jsxs)("span",{className:"operations-route","aria-label":`${he.fromRole}交给${he.toRole}（示例交接方向）`,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:354:25:span",children:[(0,z.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:355:27:b",children:he.fromRole}),he.fromName?(0,z.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:356:45:small",children:he.fromName}):null,(0,z.jsx)(Dt,{size:12,"aria-hidden":"true"}),(0,z.jsx)("b",{className:"operations-route-to","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:358:27:b",children:he.toRole}),he.toName?(0,z.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:359:43:small",children:he.toName}):null]}),(0,z.jsx)("time",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:361:25:time",children:O.time})]}),(0,z.jsx)("p",{className:"operations-bubble","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:363:23:p",children:O.text}),O.file?(0,z.jsxs)(R,{className:"operations-file",onClick:()=>ae(O.file),"aria-label":`查看示例附件「${O.file.name}」（不会打开真实文件）`,children:[(0,z.jsx)(da,{size:15,"aria-hidden":"true"}),(0,z.jsxs)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:371:27:span",children:[(0,z.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:371:33:b",children:O.file.name}),(0,z.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:371:59:small",children:O.file.meta})]}),(0,z.jsx)(Ct,{size:13,"aria-hidden":"true"})]}):null]})]},O.id)})}),(0,z.jsxs)("div",{className:"operations-dock","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:381:13:div",children:[(0,z.jsxs)("div",{className:"operations-composer","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:382:15:div",children:[(0,z.jsxs)("div",{className:"operations-composer-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:383:17:div",children:[(0,z.jsxs)("span",{className:"operations-sendto","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:384:19:span",children:["发送到 ",(0,z.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:384:59:b",children:u})]}),(0,z.jsx)("div",{className:"operations-mentions","aria-label":"插入 @ 岗位","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:385:19:div",children:Yn.map(O=>(0,z.jsx)(R,{className:"operations-mention",onClick:()=>me(O.mention),"aria-label":`插入 ${O.label} 提及`,children:O.label},O.label))})]}),(0,z.jsxs)("div",{className:"operations-composer-row","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:398:17:div",children:[(0,z.jsx)(R,{className:`operations-attach-btn${v?" is-on":""}`,onClick:Xe,"aria-label":v?"移除示例附件":"添加示例附件（不会读取真实文件）","aria-pressed":!!v,title:"添加或移除示例附件（不读取真实文件）",children:(0,z.jsx)(Ct,{size:17,"aria-hidden":"true"})}),(0,z.jsx)(ne,{ref:c,containerClassName:"operations-composer-field",className:"operations-composer-shell",rows:1,value:i,onChange:O=>d(O.target.value),onKeyDown:Se,placeholder:"说点什么，@ 成员交办任务…（仅本地 UI 预览）","aria-label":"群聊输入框（仅本地 UI，不发送真实消息）","data-operations-group-draft":i.length}),(0,z.jsxs)(R,{className:"operations-send-btn",onClick:Ca,"aria-label":"发送到本地预览消息区（不会发送真实消息）",children:[(0,z.jsx)(Ss,{size:15,"aria-hidden":"true"}),(0,z.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:425:61:span",children:"发送"})]})]}),v?(0,z.jsxs)("div",{className:"operations-draft-attach","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:429:19:div",children:[(0,z.jsxs)("span",{className:"operations-attach-chip","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:430:21:span",children:[(0,z.jsx)(Ct,{size:13,"aria-hidden":"true"}),(0,z.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:432:23:span",children:v}),(0,z.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:433:23:small",children:"示例附件 · 未上传"})]}),(0,z.jsx)(R,{className:"operations-mini-icon",onClick:()=>y(null),"aria-label":"移除草稿附件",children:(0,z.jsx)(la,{size:13,"aria-hidden":"true"})})]}):null]}),(0,z.jsxs)("p",{className:"operations-group-note","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:441:15:p",children:[(0,z.jsx)(Me,{size:13,"aria-hidden":"true"}),(0,z.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/GroupPage.tsx:443:17:span",children:"仅本地 UI 预览：输入、@ 提及、附件与发送只作用于本页；不写库、不发送真实消息、不通知成员，也不代表已接活。"})]})]})]})]})})]})}var vo=require("react");var E=require("react/jsx-runtime");function ss({page:e,appearance:a,children:t}){return(0,E.jsx)("div",{className:`operations operations-library-page operations-${e}-page`,"data-operations-page":e,"data-operations-dark":String(a.dark),"data-operations-glow":a.glow?"on":"off","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:38:5:div",children:(0,E.jsx)("div",{className:"operations-library","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:44:7:div",children:t})})}function os({eyebrow:e,title:a,lede:t,action:s,footNote:o,children:n}){return(0,E.jsxs)("section",{className:"operations-list-card","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:60:5:section",children:[(0,E.jsxs)("div",{className:"operations-list-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:61:7:div",children:[(0,E.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:62:9:div",children:[(0,E.jsx)("span",{className:"operations-eyebrow","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:63:11:span",children:e}),(0,E.jsx)("h2",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:64:11:h2",children:a}),(0,E.jsx)("p",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:65:11:p",children:t})]}),s?(0,E.jsx)("div",{className:"operations-list-action","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:67:19:div",children:s}):null]}),n,o?(0,E.jsxs)("p",{className:"operations-list-foot","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:71:9:p",children:[(0,E.jsx)(Me,{size:13,"aria-hidden":"true"}),(0,E.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:71:82:span",children:o})]}):null]})}function ns({heading:e,label:a,children:t}){return(0,E.jsxs)("aside",{className:"operations-detail-card","aria-label":a??e,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:79:5:aside",children:[(0,E.jsx)("h3",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:80:7:h3",children:e}),t]})}function rs({id:e,selected:a,leading:t,title:s,subtitle:o,status:n,tone:i="neutral",onSelect:d}){return(0,E.jsxs)(R,{className:`operations-row${a?" is-selected":""}`,"aria-pressed":a,"data-operations-row":e,onClick:d,children:[(0,E.jsx)("span",{className:"operations-row-lead","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:106:7:span",children:t}),(0,E.jsxs)("span",{className:"operations-row-copy","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:107:7:span",children:[(0,E.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:108:9:b",children:s}),(0,E.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:109:9:small",children:o})]}),n?(0,E.jsx)(za,{tone:i,children:n}):null,(0,E.jsx)(Ke,{size:16,className:"operations-row-arrow","aria-hidden":"true"})]})}function tc({appearance:e,notify:a}){let[t,s]=(0,vo.useState)("lead"),o=gt(an,t),n=o.relatedPresetIds.map(i=>gt(bo,i).name);return(0,E.jsxs)(ss,{page:"team",appearance:e,children:[(0,E.jsx)(os,{eyebrow:"示例团队 · 青柚气泡水上新",title:"团队成员",lede:`共 ${an.length} 位虚构成员，用于展示岗位职责与协作关系。`,action:(0,E.jsx)(W,{className:"operations-btn operations-btn-soft",onClick:()=>a("仅预览：不会邀请成员、创建会话或修改真实团队。"),"aria-label":"邀请成员（仅预览）",icon:(0,E.jsx)(Te,{size:15,"aria-hidden":"true"}),children:"邀请成员（预览）"}),footNote:"成员为虚构示例，不显示在线人数或真实运行状态；实际成员以运行会话为准。",children:(0,E.jsx)("div",{className:"operations-row-list",role:"group","aria-label":"团队成员列表（示例）","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:142:9:div",children:an.map(i=>(0,E.jsx)(rs,{id:i.id,selected:i.id===o.id,onSelect:()=>s(i.id),leading:(0,E.jsx)(He,{person:i.avatar,size:40}),title:i.role,subtitle:`${i.name} · ${i.sub}`},i.id))})}),(0,E.jsxs)(ns,{heading:"岗位资料",label:"成员详情",children:[(0,E.jsx)("div",{className:"operations-detail-status","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:158:9:div",children:(0,E.jsx)(za,{tone:"neutral",children:"示例成员 · 未启动"})}),(0,E.jsx)(At,{rows:[{label:"当前选择",value:(0,E.jsxs)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:163:37:b",children:[o.role," · ",o.name]})},{label:"说明",value:o.duty},{label:"工作范围",value:"按项目分配，可跨团队协作（示例）"},{label:"关联预设",value:n.length?n.join("、"):"暂无关联预设"}]}),(0,E.jsxs)("div",{className:"operations-detail-block","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:169:9:div",children:[(0,E.jsx)("h4",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:170:11:h4",children:"职责要点"}),(0,E.jsx)("ul",{className:"operations-bullets","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:171:11:ul",children:o.responsibilities.map(i=>(0,E.jsx)("li",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:172:52:li",children:i},i))})]}),(0,E.jsxs)("div",{className:"operations-detail-actions","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:175:9:div",children:[(0,E.jsx)(W,{className:"operations-btn operations-btn-primary",onClick:()=>a(`仅预览：不会派出任务、创建会话或启动成员「${o.role}」；当前团队为虚构示例。`),children:"@ 派活（预览）"}),(0,E.jsxs)(ca,{pageId:"group",className:"operations-btn",title:"打开团队沟通（离线示例）",children:[(0,E.jsx)(sa,{size:14,"aria-hidden":"true"}),"团队沟通"]})]}),(0,E.jsx)(Ya,{children:Fl})]})]})}function sc({appearance:e,notify:a}){let[t,s]=(0,vo.useState)("ops"),o=gt(bo,t);return(0,E.jsxs)(ss,{page:"roles",appearance:e,children:[(0,E.jsx)(os,{eyebrow:"可复用工作方法",title:"岗位模板",lede:`预设决定如何执行，派活时再选择项目；共 ${bo.length} 个示例模板。`,action:(0,E.jsx)(W,{className:"operations-btn operations-btn-soft",onClick:()=>a("仅预览：不会新建岗位预设、创建成员或启动会话。"),"aria-label":"新建岗位预设（仅预览）",icon:(0,E.jsx)(Te,{size:15,"aria-hidden":"true"}),children:"新建岗位（预览）"}),footNote:"共享岗位只引用同一份预设配置，不复制；以上模板均为离线示例。",children:(0,E.jsx)("div",{className:"operations-row-list",role:"group","aria-label":"岗位预设模板列表（示例）","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:216:9:div",children:bo.map(n=>(0,E.jsx)(rs,{id:n.id,selected:n.id===o.id,onSelect:()=>s(n.id),leading:(0,E.jsx)(He,{person:n.avatar,size:40}),title:n.name,subtitle:n.summary},n.id))})}),(0,E.jsxs)(ns,{heading:"岗位资料",label:"岗位预设详情",children:[(0,E.jsx)("div",{className:"operations-detail-status","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:232:9:div",children:(0,E.jsx)(za,{tone:"neutral",children:"示例模板 · 未启用"})}),(0,E.jsx)(At,{rows:[{label:"当前选择",value:(0,E.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:237:37:b",children:o.name})},{label:"说明",value:o.summary},{label:"工作范围",value:"按项目分配，可跨团队协作（示例）"},{label:"交付物",value:o.deliverables.join("、")}]}),(0,E.jsxs)("div",{className:"operations-detail-block","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:243:9:div",children:[(0,E.jsx)("h4",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:244:11:h4",children:"职责要点"}),(0,E.jsx)("ul",{className:"operations-bullets","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:245:11:ul",children:o.duties.map(n=>(0,E.jsx)("li",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:246:40:li",children:n},n))})]}),(0,E.jsx)("div",{className:"operations-detail-actions","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:249:9:div",children:(0,E.jsx)(W,{className:"operations-btn operations-btn-primary",onClick:()=>a(`仅预览：不会使用预设「${o.name}」创建成员、预设或运行会话；派活时再选择项目。`),icon:(0,E.jsx)(we,{size:14,"aria-hidden":"true"}),children:"使用此预设（预览）"})}),(0,E.jsx)(Ya,{children:Nl})]})]})}function oc({appearance:e,scope:a,notify:t}){let[s,o]=(0,vo.useState)("qingyou"),n=gt(Jn,s),i=a.workspaceLabel?`${a.workspaceLabel}（示例）`:"尚未选择示例工作区";return(0,E.jsxs)(ss,{page:"projects",appearance:e,children:[(0,E.jsx)(os,{eyebrow:"项目空间",title:"在做的项目",lede:`按项目组织任务、对话和参考资料；当前示例空间：${a.spaceLabel}。`,action:(0,E.jsx)(W,{className:"operations-btn operations-btn-soft",onClick:()=>t("仅预览：不会创建、归档或修改真实项目，也不会关联真实目录。"),"aria-label":"新建项目（仅预览）",icon:(0,E.jsx)(Te,{size:15,"aria-hidden":"true"}),children:"新建项目（预览）"}),footNote:"项目只保存交付范围与关联示例；当前不会读取或写入真实项目数据。",children:(0,E.jsx)("div",{className:"operations-row-list",role:"group","aria-label":"项目列表（示例）","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:289:9:div",children:Jn.map(d=>(0,E.jsx)(rs,{id:d.id,selected:d.id===n.id,onSelect:()=>o(d.id),leading:(0,E.jsx)("span",{className:"operations-row-ico","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:296:24:span",children:(0,E.jsx)(ya,{size:19,"aria-hidden":"true"})}),title:d.name,subtitle:d.subtitle,status:d.statusLabel,tone:sr[d.status]??"neutral"},d.id))})}),(0,E.jsxs)(ns,{heading:"项目详情",label:"项目详情",children:[(0,E.jsx)("div",{className:"operations-detail-status","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:307:9:div",children:(0,E.jsxs)(za,{tone:sr[n.status]??"neutral",children:[n.statusLabel," · 示例项目"]})}),(0,E.jsx)(At,{rows:[{label:"当前选择",value:(0,E.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:312:37:b",children:n.name})},{label:"说明",value:n.description},{label:"当前示例空间",value:a.spaceLabel},{label:"关联工作区",value:i},{label:"下一步（示例）",value:n.nextStep},{label:"关联任务",value:n.relatedTaskIds.length?`${n.relatedTaskIds.length} 项示例任务`:"暂无关联任务"},{label:"参考资料",value:n.materials.join("、")}]}),(0,E.jsxs)("div",{className:"operations-detail-actions","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:321:9:div",children:[(0,E.jsx)(W,{className:"operations-btn operations-btn-primary",onClick:()=>t(`仅预览：不会修改项目「${n.name}」、归档状态或真实工作区关联。`),children:"编辑项目（预览）"}),(0,E.jsxs)(ca,{pageId:"tasks",className:"operations-btn",title:"查看我的任务（离线示例）",children:[(0,E.jsx)(Vt,{size:14,"aria-hidden":"true"}),"我的任务"]}),(0,E.jsxs)(ca,{pageId:"group",className:"operations-btn",title:"打开项目群聊（离线示例）",children:[(0,E.jsx)(sa,{size:14,"aria-hidden":"true"}),"项目群聊"]})]}),(0,E.jsx)(Ya,{children:"项目只跟踪交付范围；岗位预设不是项目成员。示例工作区仅用于布局演示，不读取真实目录。"})]})]})}function nc({appearance:e,notify:a}){let[t,s]=(0,vo.useState)("task-poster"),o=gt(on,t);return(0,E.jsxs)(ss,{page:"tasks",appearance:e,children:[(0,E.jsx)(os,{eyebrow:"任务中心 · 示例",title:er,lede:`${Al} 共 ${on.length} 个示例任务，均不会真实执行。`,action:(0,E.jsx)(za,{tone:"neutral",children:"全部任务 · 示例"}),footNote:"任务状态、交接方向与阶段进度均为离线示例，不代表真实运行或回执。",children:(0,E.jsx)("div",{className:"operations-row-list",role:"group","aria-label":"任务列表（示例）","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:356:9:div",children:on.map(n=>(0,E.jsx)(rs,{id:n.id,selected:n.id===o.id,onSelect:()=>s(n.id),leading:(0,E.jsx)("span",{className:"operations-row-ico","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:363:24:span",children:(0,E.jsx)(Vt,{size:19,"aria-hidden":"true"})}),title:n.title,subtitle:`${n.routeFrom} → ${n.routeTo}`,status:n.statusLabel,tone:tr[n.status]??"neutral"},n.id))})}),(0,E.jsxs)(ns,{heading:"当前进度",label:"任务进度详情",children:[(0,E.jsx)("div",{className:"operations-detail-status","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:374:9:div",children:(0,E.jsxs)(za,{tone:tr[o.status]??"neutral",children:[o.statusLabel," · 示例任务"]})}),(0,E.jsx)(At,{rows:[{label:"当前选择",value:(0,E.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:379:37:b",children:o.title})},{label:"所属项目",value:er},{label:"交接方向",value:`${o.routeFrom} → ${o.routeTo}`},{label:"当前状态",value:o.statusLabel},{label:"说明",value:o.summary}]}),(0,E.jsxs)("div",{className:"operations-detail-block","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:386:9:div",children:[(0,E.jsx)("h4",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:387:11:h4",children:"阶段进度（示例）"}),(0,E.jsx)("ol",{className:"operations-steps","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:388:11:ol",children:o.steps.map((n,i)=>(0,E.jsxs)("li",{className:`is-${n.state}`,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:390:15:li",children:[(0,E.jsx)("i",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:391:17:i",children:n.state==="done"?(0,E.jsx)(Ie,{size:12,"aria-hidden":"true"}):i+1}),(0,E.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:392:17:span",children:n.label}),(0,E.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:393:17:small",children:n.state==="done"?"已完成（示例）":n.state==="active"?"当前阶段（示例）":"未开始（示例）"})]},n.label))})]}),(0,E.jsxs)("div",{className:"operations-detail-actions","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/LibraryPages.tsx:398:9:div",children:[(0,E.jsx)(W,{className:"operations-btn operations-btn-primary",onClick:()=>a(`仅预览：不会修改任务「${o.title}」的状态、阶段或负责人，也不会通知任何成员。`),children:"更新任务状态（预览）"}),(0,E.jsxs)(ca,{pageId:"review",className:"operations-btn",title:"查看待我审核（离线示例）",onClick:()=>a("仅预览：正在前往「待我审核」查看示例稿件，不改变真实审核状态。"),children:[(0,E.jsx)(Ga,{size:14,"aria-hidden":"true"}),"查看待我审核"]})]}),(0,E.jsxs)(Ya,{children:[o.note," 所有阶段仅为示例，不会创建真实运行记录或回执。"]})]})]})}var rc=require("react");var ke=require("react/jsx-runtime");function ic({appearance:e,notify:a}){let[t,s]=(0,rc.useState)("copy-2"),o=gt(nn,t);return(0,ke.jsxs)(ss,{page:"review",appearance:e,children:[(0,ke.jsxs)(os,{eyebrow:"业务复核 · 青柚气泡水上新",title:"内容审核",lede:Tl,action:(0,ke.jsxs)(za,{tone:"warn",children:[nn.length," 项待复核 · 示例"]}),footNote:"业务审核只针对内容成果，区别于工具权限审批；示例稿件与审核意见均为虚构数据。",children:[(0,ke.jsxs)("div",{className:"operations-review-passage","aria-label":"当前稿件摘录（示例）","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ReviewPage.tsx:27:9:div",children:[(0,ke.jsxs)("div",{className:"operations-review-passage-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ReviewPage.tsx:28:11:div",children:[(0,ke.jsxs)("span",{className:"operations-tag","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ReviewPage.tsx:29:13:span",children:[o.kind," · ",o.version]}),(0,ke.jsxs)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ReviewPage.tsx:30:13:small",children:["来源：",o.source]})]}),(0,ke.jsxs)("p",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ReviewPage.tsx:32:11:p",children:["“",o.excerptBefore,(0,ke.jsx)("mark",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ReviewPage.tsx:32:35:mark",children:o.flagged}),o.excerptAfter,"”"]}),(0,ke.jsx)("small",{className:"operations-review-passage-note","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ReviewPage.tsx:33:11:small",children:"划线处为示例规则提示的待核实表述，是否修改由人工判断。"})]}),(0,ke.jsx)("div",{className:"operations-row-list",role:"group","aria-label":"待我审核的示例稿件","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ReviewPage.tsx:36:9:div",children:nn.map(n=>(0,ke.jsx)(rs,{id:n.id,selected:n.id===o.id,onSelect:()=>s(n.id),leading:(0,ke.jsx)(He,{person:n.avatar,size:38}),title:`${n.title} · ${n.version}`,subtitle:`${n.fromRole} · ${n.statusLabel}`,status:n.id===o.id?"当前查看":n.statusLabel,tone:n.id===o.id?"accent":"warn"},n.id))})]}),(0,ke.jsxs)(ns,{heading:"审核意见",label:"当前审核稿件意见",children:[(0,ke.jsx)("div",{className:"operations-detail-status","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ReviewPage.tsx:54:9:div",children:(0,ke.jsxs)(za,{tone:"warn",children:[o.statusLabel," · 业务审核"]})}),(0,ke.jsx)(At,{rows:[{label:"当前选择",value:(0,ke.jsxs)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ReviewPage.tsx:59:37:b",children:[o.title," · ",o.version]})},{label:"送审岗位",value:o.fromRole},{label:"来源",value:o.source}]}),(0,ke.jsxs)("div",{className:"operations-detail-block","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ReviewPage.tsx:64:9:div",children:[(0,ke.jsx)("h4",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ReviewPage.tsx:65:11:h4",children:"问题说明"}),(0,ke.jsx)("p",{className:"operations-review-note","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ReviewPage.tsx:66:11:p",children:o.note})]}),(0,ke.jsxs)("div",{className:"operations-detail-block","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ReviewPage.tsx:68:9:div",children:[(0,ke.jsx)("h4",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ReviewPage.tsx:69:11:h4",children:"修改建议"}),(0,ke.jsx)("p",{className:"operations-review-suggestion","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ReviewPage.tsx:70:11:p",children:o.suggestion})]}),(0,ke.jsxs)("div",{className:"operations-detail-block","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ReviewPage.tsx:72:9:div",children:[(0,ke.jsx)("h4",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ReviewPage.tsx:73:11:h4",children:"流转记录（示例）"}),(0,ke.jsx)("ol",{className:"operations-history","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ReviewPage.tsx:74:11:ol",children:o.history.map(n=>(0,ke.jsx)("li",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ReviewPage.tsx:75:42:li",children:n},n))})]}),(0,ke.jsxs)("div",{className:"operations-detail-actions","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/ReviewPage.tsx:78:9:div",children:[(0,ke.jsx)(W,{className:"operations-btn operations-btn-danger",onClick:()=>a(`仅预览：仅记录对「${o.title}」的退回修改意见（示例），不会写回原稿、通知成员或改变真实审核状态。`),icon:(0,ke.jsx)(no,{size:14,"aria-hidden":"true"}),children:"退回修改"}),(0,ke.jsx)(W,{className:"operations-btn operations-btn-primary",onClick:()=>a(`仅预览：「${o.title}」不会真正通过或存档，也未写入任何审核记录。`),icon:(0,ke.jsx)(Ie,{size:15,"aria-hidden":"true"}),children:"通过并存档"})]}),(0,ke.jsx)(Ya,{children:El})]})]})}var nr=require("react");var _=require("react/jsx-runtime"),bn=[{id:"lead",person:"lead",label:"AI总管",sub:"乔木 · 总指挥台",mention:"AI总管",x:50,y:30},{id:"product",person:"product",label:"产品营销策划专家",sub:"林夏 · 卖点与场景",mention:"产品营销策划专家",x:26,y:44},{id:"designer",person:"designer",label:"视觉设计",sub:"小满 · 主视觉",mention:"视觉设计",x:62,y:43},{id:"writer",person:"writer",label:"内容创作",sub:"阿言 · 文案与脚本",mention:"内容创作",x:41,y:50},{id:"commerce",person:"commerce",label:"电商转化",sub:"陆川 · 详情页",mention:"电商转化",x:76,y:52},{id:"sales",person:"sales",label:"私域销售",sub:"苏禾 · 社群问答",mention:"私域销售",x:26,y:63},{id:"reviewer",person:"reviewer",label:"内容合规审核",sub:"方舟 · 事实与用语",mention:"内容合规审核",x:63,y:64},{id:"me",person:"me",label:"我的工位",sub:"汇总与确认",mention:"我",x:47,y:74}],Hp=[.2,.4,.6,.8],qp=Hp.flatMap(e=>[`${Qe(0,e).x.toFixed(1)},${Qe(0,e).y.toFixed(1)} ${Qe(1,e).x.toFixed(1)},${Qe(1,e).y.toFixed(1)}`,`${Qe(e,0).x.toFixed(1)},${Qe(e,0).y.toFixed(1)} ${Qe(e,1).x.toFixed(1)},${Qe(e,1).y.toFixed(1)}`]),$p=[Qe(.2,.46),Qe(.58,.46),Qe(.58,.8),Qe(.2,.8)].map(e=>`${e.x.toFixed(1)},${e.y.toFixed(1)}`).join(" "),Gp=[Qe(.46,.2),Qe(.84,.2),Qe(.84,.54),Qe(.46,.54)].map(e=>`${e.x.toFixed(1)},${e.y.toFixed(1)}`).join(" ");function Qe(e,a){return{x:480+(e-a)*380,y:300+(e+a-1)*186}}function Tt({x:e,y:a,tone:t}){return(0,_.jsxs)("g",{className:`operations-iso-desk is-${t}`,transform:`translate(${e} ${a})`,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:44:5:g",children:[(0,_.jsx)("ellipse",{cx:"0",cy:"34",rx:"64",ry:"18",className:"operations-iso-desk-shadow","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:45:7:ellipse"}),(0,_.jsx)("polygon",{points:"-60,0 0,30 0,41 -60,11",className:"operations-iso-desk-side","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:46:7:polygon"}),(0,_.jsx)("polygon",{points:"0,30 60,0 60,11 0,41",className:"operations-iso-desk-side is-dark","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:47:7:polygon"}),(0,_.jsx)("polygon",{points:"0,-30 60,0 0,30 -60,0",className:"operations-iso-desk-top","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:48:7:polygon"}),(0,_.jsx)("polygon",{points:"-22,-18 2,-6 26,-18 2,-30",className:"operations-iso-screen","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:49:7:polygon"}),(0,_.jsx)("polygon",{points:"-12,-15 2,-8 16,-15 2,-22",className:"operations-iso-key","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:50:7:polygon"}),(0,_.jsx)("ellipse",{cx:"38",cy:"6",rx:"7",ry:"4",className:"operations-iso-mug","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:51:7:ellipse"})]})}function or({x:e,y:a,scale:t=1}){return(0,_.jsxs)("g",{className:"operations-iso-plant",transform:`translate(${e} ${a}) scale(${t})`,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:58:5:g",children:[(0,_.jsx)("ellipse",{cx:"0",cy:"22",rx:"26",ry:"9",className:"operations-iso-plant-shadow","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:59:7:ellipse"}),(0,_.jsx)("polygon",{points:"-14,-4 14,-4 10,24 -10,24",className:"operations-iso-pot","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:60:7:polygon"}),(0,_.jsx)("ellipse",{cx:"0",cy:"-4",rx:"15",ry:"5",className:"operations-iso-pot-rim","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:61:7:ellipse"}),(0,_.jsx)("path",{d:"M0 -8 C-6 -28 -24 -30 -28 -18 C-18 -12 -8 -6 0 -8 Z",className:"operations-iso-leaf","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:62:7:path"}),(0,_.jsx)("path",{d:"M0 -8 C6 -34 26 -36 30 -20 C20 -12 8 -6 0 -8 Z",className:"operations-iso-leaf","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:63:7:path"}),(0,_.jsx)("path",{d:"M0 -8 C-2 -32 4 -52 12 -48 C16 -34 10 -16 0 -8 Z",className:"operations-iso-leaf is-deep","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:64:7:path"})]})}function dc({appearance:e,draft:a,setDraft:t,notify:s}){let[o,n]=(0,nr.useState)("scene"),[i,d]=(0,nr.useState)("lead"),v=bn.find(h=>h.id===i)??bn[0];function y(){let h=es(a,v.mention);h.value!==a&&(t(h.value),s(`仅预览：已把 @${v.mention} 填入共享草稿（未发送，也不会启动 3D 工位、成员或会话）。`))}return(0,_.jsxs)("div",{className:"operations operations-space","data-operations-page":"space","data-operations-dark":String(e.dark),"data-operations-glow":e.glow?"on":"off","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:86:5:div",children:[(0,_.jsxs)(ts,{active:"space",children:[(0,_.jsxs)("div",{className:"operations-segment",role:"group","aria-label":"空间展示方式","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:93:9:div",children:[(0,_.jsx)(R,{className:o==="scene"?"is-active":"","aria-pressed":o==="scene",onClick:()=>n("scene"),children:"示例场景"}),(0,_.jsx)(R,{className:o==="list"?"is-active":"","aria-pressed":o==="list",onClick:()=>n("list"),children:"工位列表"})]}),(0,_.jsxs)("span",{className:"operations-offline-tag","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:97:9:span",children:[(0,_.jsx)(ea,{size:13,"aria-hidden":"true"}),"离线占位"]})]}),o==="scene"?(0,_.jsx)("section",{className:"operations-diorama-card","aria-label":"3D 空间示例场景（离线占位）","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:101:9:section",children:(0,_.jsx)("div",{className:"operations-diorama-wrap","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:102:11:div",children:(0,_.jsxs)("div",{className:"operations-diorama","data-operations-scene":"sample",role:"group","aria-label":"内容工作室 3D 空间示例场景：等距平台、工位、绿植与八个岗位占位（离线示例）","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:103:13:div",children:[(0,_.jsx)("span",{className:"operations-scene-sun","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:109:15:span"}),(0,_.jsx)("span",{className:"operations-cloud is-one","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:110:15:span"}),(0,_.jsx)("span",{className:"operations-cloud is-two","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:111:15:span"}),(0,_.jsxs)("div",{className:"operations-scene-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:112:15:div",children:[(0,_.jsxs)("span",{className:"operations-scene-chip","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:113:17:span",children:[(0,_.jsx)(Cs,{size:14,"aria-hidden":"true"}),"3D 空间 · 工位示意"]}),(0,_.jsxs)("span",{className:"operations-offline-tag","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:114:17:span",children:[(0,_.jsx)(ea,{size:13,"aria-hidden":"true"}),"示例场景 · 无真实 3D 引擎"]})]}),(0,_.jsxs)("svg",{className:"operations-iso",viewBox:"0 0 960 560","aria-hidden":"true",focusable:"false","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:117:15:svg",children:[(0,_.jsx)("ellipse",{cx:"480",cy:"524",rx:"350",ry:"20",className:"operations-iso-shadow","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:118:17:ellipse"}),(0,_.jsx)("polygon",{points:"100,300 480,486 480,508 100,322",className:"operations-iso-side-left","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:119:17:polygon"}),(0,_.jsx)("polygon",{points:"860,300 480,486 480,508 860,322",className:"operations-iso-side-right","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:120:17:polygon"}),(0,_.jsx)("polygon",{points:"480,114 860,300 480,486 100,300",className:"operations-iso-top","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:121:17:polygon"}),qp.map((h,k)=>(0,_.jsx)("polyline",{points:h,className:"operations-iso-tile","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:123:19:polyline"},k)),(0,_.jsx)("polygon",{points:"480,132 830,300 480,469 130,300",className:"operations-iso-border","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:125:17:polygon"}),(0,_.jsx)("polygon",{points:$p,className:"operations-iso-rug is-a","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:126:17:polygon"}),(0,_.jsx)("polygon",{points:Gp,className:"operations-iso-rug is-b","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:127:17:polygon"}),(0,_.jsx)("ellipse",{cx:"470",cy:"390",rx:"134",ry:"44",className:"operations-iso-rug is-c","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:128:17:ellipse"}),(0,_.jsx)("ellipse",{cx:"480",cy:"188",rx:"112",ry:"46",className:"operations-iso-dais-ring","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:129:17:ellipse"}),(0,_.jsx)("ellipse",{cx:"480",cy:"182",rx:"88",ry:"35",className:"operations-iso-dais","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:130:17:ellipse"}),(0,_.jsx)("ellipse",{cx:"480",cy:"178",rx:"60",ry:"23",className:"operations-iso-dais-inner","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:131:17:ellipse"}),(0,_.jsx)(Tt,{x:250,y:228,tone:"teal"}),(0,_.jsx)(Tt,{x:445,y:300,tone:"cool"}),(0,_.jsx)(Tt,{x:595,y:224,tone:"warm"}),(0,_.jsx)(Tt,{x:730,y:272,tone:"warm"}),(0,_.jsx)(Tt,{x:250,y:334,tone:"teal"}),(0,_.jsx)(Tt,{x:604,y:342,tone:"cool"}),(0,_.jsx)(Tt,{x:452,y:402,tone:"warm"}),(0,_.jsx)(or,{x:156,y:326}),(0,_.jsx)(or,{x:814,y:336,scale:.86}),(0,_.jsx)(or,{x:702,y:430,scale:.72}),(0,_.jsxs)("g",{className:"operations-iso-sign",transform:"translate(182 242)","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:145:17:g",children:[(0,_.jsx)("ellipse",{cx:"0",cy:"40",rx:"34",ry:"10",className:"operations-iso-plant-shadow","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:146:19:ellipse"}),(0,_.jsx)("polygon",{points:"-30,0 0,15 0,36 -30,21",className:"operations-iso-board-side","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:147:19:polygon"}),(0,_.jsx)("polygon",{points:"0,15 30,0 30,21 0,36",className:"operations-iso-board-side is-dark","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:148:19:polygon"}),(0,_.jsx)("polygon",{points:"0,-15 30,0 0,15 -30,0",className:"operations-iso-board-top","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:149:19:polygon"})]}),(0,_.jsxs)("g",{className:"operations-iso-sign",transform:"translate(776 408)","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:151:17:g",children:[(0,_.jsx)("ellipse",{cx:"0",cy:"40",rx:"34",ry:"10",className:"operations-iso-plant-shadow","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:152:19:ellipse"}),(0,_.jsx)("polygon",{points:"-30,0 0,15 0,36 -30,21",className:"operations-iso-board-side","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:153:19:polygon"}),(0,_.jsx)("polygon",{points:"0,15 30,0 30,21 0,36",className:"operations-iso-board-side is-dark","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:154:19:polygon"}),(0,_.jsx)("polygon",{points:"0,-15 30,0 0,15 -30,0",className:"operations-iso-board-top","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:155:19:polygon"})]})]}),bn.map(h=>{let k=h.id===v.id;return(0,_.jsxs)(R,{className:`operations-seat${k?" is-selected":""}`,style:{left:`${h.x}%`,top:`${h.y}%`},"aria-label":`选择示例工位「${h.label}」（${h.sub}，离线占位）`,"aria-pressed":k,"data-operations-seat":h.id,onClick:()=>d(h.id),children:[(0,_.jsx)(He,{person:h.person,size:30}),(0,_.jsxs)("span",{className:"operations-seat-copy","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:172:21:span",children:[(0,_.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:173:23:b",children:h.label}),(0,_.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:174:23:small",children:h.sub})]})]},h.id)}),(0,_.jsx)("span",{className:"operations-scene-foot","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:180:15:span",children:"静态 SVG / CSS 等距示例场景 · 不加载真实 3D 引擎、模型或成员数据"})]})})}):(0,_.jsxs)("section",{className:"operations-space-list-card","aria-label":"示例工位列表","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:185:9:section",children:[(0,_.jsx)("div",{className:"operations-list-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:186:11:div",children:(0,_.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:187:13:div",children:[(0,_.jsx)("span",{className:"operations-eyebrow","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:188:15:span",children:"工位列表 · 离线示例"}),(0,_.jsx)("h2",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:189:15:h2",children:"内容工作室 · 8 个示例工位"}),(0,_.jsx)("p",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:190:15:p",children:"与示例场景一一对应；所有工位均为占位状态，不代表真实成员在线或已分配。"})]})}),(0,_.jsx)("div",{className:"operations-seat-list","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:193:11:div",children:bn.map(h=>{let k=h.id===v.id;return(0,_.jsxs)(R,{className:`operations-row${k?" is-selected":""}`,"aria-pressed":k,"data-operations-seat":h.id,onClick:()=>d(h.id),children:[(0,_.jsx)(He,{person:h.person,size:38}),(0,_.jsxs)("span",{className:"operations-row-copy","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:205:19:span",children:[(0,_.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:206:21:b",children:h.label}),(0,_.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:207:21:small",children:h.sub})]}),(0,_.jsx)("span",{className:"operations-pill operations-tone-neutral","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:209:19:span",children:"示例占位 · 未启动"})]},h.id)})})]}),(0,_.jsxs)("section",{className:"operations-seat-detail","aria-label":"当前工位说明","data-operations-seat-detail":v.id,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:217:7:section",children:[(0,_.jsxs)("div",{className:"operations-seat-detail-main","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:218:9:div",children:[(0,_.jsx)(He,{person:v.person,size:42}),(0,_.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:220:11:div",children:[(0,_.jsx)("span",{className:"operations-tag","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:221:13:span",children:"示例工位 · 未启动"}),(0,_.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:222:13:b",children:v.label}),(0,_.jsxs)("p",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:223:13:p",children:[v.sub,"；此工位是静态示例占位，不代表真实成员在线、已分配或已就座。"]})]})]}),(0,_.jsxs)("div",{className:"operations-seat-detail-actions","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/operations/SpacePage.tsx:226:9:div",children:[(0,_.jsx)(W,{className:"operations-btn operations-btn-primary",onClick:y,"aria-label":`把 @${v.mention} 填入共享草稿（仅预览）`,icon:(0,_.jsx)(Ls,{size:15,"aria-hidden":"true"}),children:"填入 @岗位 到草稿"}),(0,_.jsx)(W,{className:"operations-btn operations-btn-ghost",onClick:()=>s("仅预览：3D 空间是静态 CSS/SVG 示例场景，不会移动真实视角、创建工位、启动成员或加载 3D 模型。"),children:"场景说明（预览）"})]})]})]})}var lc=Zt({pageId:"control",component:ec},{pageId:"space",component:dc},{pageId:"group",component:ac},{pageId:"team",component:tc},{pageId:"roles",component:sc},{pageId:"architecture",component:Jl},{pageId:"projects",component:oc},{pageId:"tasks",component:nc},{pageId:"review",component:ic});var So=require("react");function cc(e,a){let t=a.trim();if(!t)return{next:e,added:!1};let s=e.replace(/\r\n/g,`
`);return s.includes(t)?{next:e,added:!1}:s.trim()?{next:`${s.trimEnd()}

${t}`,added:!0}:{next:t,added:!0}}function ka(e){return Array.from(e.replace(/\s+/g,"")).length}function uc(e){return Array.from(e).length}function ce(e,a){let t=a.trim();return`${e}：${t||"（待补充）"}`}var wn=[{id:"neighbor",label:"邻家分享",summary:"像给隔壁工位的同事递一杯茶，先讲自己的真实感受。",keywords:"松弛 · 具体 · 有同理心",sample:"说真的，我第一次泡它，只是为了少喝一口奶茶。"},{id:"consultant",label:"克制顾问",summary:"先给判断，再拆依据；少用形容词，多讲条件与取舍。",keywords:"冷静 · 有条理 · 留余地",sample:"如果你只在意三件事——不甜、不苦、不用烧水，那它值得试。"},{id:"host",label:"热忱主理人",summary:"从原料与工艺讲起，把做产品的认真讲成看得见的细节。",keywords:"有温度 · 细节控 · 有主张",sample:"这袋茶我们改了四次配比，才把青柑香留在现在这个位置。"},{id:"sharp",label:"犀利拆解",summary:"先指出常见误区，再用对比把结论说清楚，不绕弯子。",keywords:"直接 · 对照 · 有锋芒",sample:"别急着用热水冲。青柑乌龙用冷水泡，反而更清甜。"}];function ko(e){return wn.find(a=>a.id===e)??wn[0]}var rr={account:"阿澄的工位茶单",tagline:"把工位下午三点，泡成一杯不费劲的好茶。",audience:"22–35 岁、久坐办公室、想喝点有味道又怕糖的上班族",voice:"先给结论，再讲体感；常用「说真的」「简单说」",pillars:"周一工位茶单 · 周三配料表拆解 · 周五冷泡实测",boundaries:"不承诺疗效或减脂；不制造身材焦虑；不贬低竞品；不编造检测数据。",styleId:"neighbor"};function pc(e){let a=ko(e.styleId);return["【人设账号卡 · 示例】",ce("账号",e.account),ce("一句话定位",e.tagline),ce("目标读者",e.audience),`表达风格：${a.label}（${a.keywords}）`,ce("语气关键词",e.voice),ce("内容支柱",e.pillars),ce("写作边界",e.boundaries)].join(`
`)}var ir={account:"阿澄的工位茶单",identity:"山野冷萃联合主理人 · 前快消品牌内容策划（示例身份）",tagline:"不劝你戒奶茶，只帮你把下午那杯泡得更好喝。",audience:"22–35 岁、每天在工位坐满 8 小时的上班族，以及刚入职场、想低成本改善下午茶的新人。",painPoints:"想喝有味道的饮品又怕糖；想自己泡茶但嫌烧水洗杯麻烦；看了很多配料表术语，还是不知道怎么选。",brandStory:"我在办公室喝了五年下午茶，最常做的动作是：在奶茶软件里加入购物车，再默默删掉。后来开始自己带茶，又发现烧水、洗杯、等降温，每一步都在劝退。山野冷萃想做的，是把「认真喝一杯好茶」的门槛降到一只手就能完成。",catchphrases:"先别急着烧水。 / 好喝这件事，可以省事一点。 / 配料表不会骗人，但口味要自己试。",columns:"周一工位茶单（场景种草） / 周三配料表拆解（知识科普） / 周五冷泡实测（对比测评）",sample:"第一次冷泡青柑乌龙，我只用了半瓶常温矿泉水，放进冰箱就去开会了。回来的时候茶汤是浅浅的金色，入口先是青柑的清香，咽下去才慢慢返出乌龙的回甘。那一刻我确认：省事的茶，也可以是好喝的茶。",boundaries:"不承诺疗效或减脂；不制造身材焦虑；不贬低竞品；不编造检测数据；商务合作单独标注，不与日常推荐混写。",styleId:"consultant"};function fc(e){let a=ko(e.styleId);return["【人设档案 · 示例】",ce("账号",e.account),ce("身份背景",e.identity),ce("一句话定位",e.tagline),ce("目标读者",e.audience),ce("受众痛点",e.painPoints),`表达风格：${a.label}（${a.keywords}）`,ce("品牌故事",e.brandStory),ce("口头禅",e.catchphrases),ce("内容栏目",e.columns),ce("代表样例",e.sample),ce("写作边界",e.boundaries)].join(`
`)}var dr={name:"山野冷萃 · 青柑乌龙",category:"无糖冷泡茶（袋泡）",spec:"8g × 12 袋 / 盒；单袋独立铝箔包装",price:"49 元 / 盒（建议零售价）",ingredients:"乌龙茶、青柑皮、柑橘果皮提取物；0 糖、0 脂肪配方。",craft:"整叶乌龙轻度焙火，青柑皮低温干燥；支持冷水直接浸泡，冷藏 4 小时风味最佳。",audience:"办公室久坐人群、控糖人群、出差与通勤时想喝有味道饮品的人。",sellingPoints:["冷水也能出香：不用烧水，一瓶常温水即可冷泡。","青柑配乌龙：果香在前、茶韵在后，不靠甜味撑口感。","独立小袋：8g 一袋，放进口袋或抽屉，办公室随取随泡。"],caution:"避免使用「刮油、降糖、治疗」等功效化表述；冲泡时间与风味描述需与真实检测保持一致。",masterDoc:`【产品一页纸 · 示例母文档】
一、它是什么
山野冷萃·青柑乌龙是一款面向办公室人群的无糖冷泡茶。把「烧水、洗杯、等茶凉」压缩成三步：撕袋、放进随行杯、加常温水。

二、为什么做它
下午三点，很多人想要的不是第二杯咖啡，而是一口有味道、又不甜腻的水。瓶装茶饮方便但口味单一，传统热泡茶又需要设备与时间。

三、怎么泡
8g 茶袋 + 500ml 常温水，室温静置 2 小时或冷藏 4 小时。风味最清甜的时间窗是 4–6 小时，不建议隔夜。

四、怎么讲
先说场景，再说「不用烧水、0 糖、独立小袋」三个理由；口感上诚实描述青柑果香与乌龙回甘，不夸大。

五、不能说什么
不承诺疗效、减脂、降糖；不把「0 糖」延伸成「随便喝」。价格、规格与保质期以正式产品资料为准。`};function mc(e){let a=[e.name,e.category,e.spec,e.price,e.ingredients,e.craft,e.audience,e.sellingPoints,e.caution,e.masterDoc];return{filled:a.filter(s=>typeof s=="string"?s.trim().length>0:s.some(o=>o.trim().length>0)).length,total:a.length}}function hc(e){let a=e.sellingPoints.filter(t=>t.trim()).map((t,s)=>`${s+1}. ${t.trim()}`);return["【产品中心 · 资料卡（示例）】",ce("产品名",e.name),ce("品类",e.category),ce("规格",e.spec),ce("建议零售价",e.price),ce("配方与成分",e.ingredients),ce("工艺与冲泡",e.craft),ce("适用人群",e.audience),`核心卖点：
${a.length>0?a.join(`
`):"（待补充）"}`,ce("表达注意",e.caution),`母文档：
${e.masterDoc.trim()||"（待补充）"}`].join(`
`)}var lr={coreAudience:"22–35 岁、每天在工位坐 6 小时以上、下午想喝有味道饮品又在意糖分的上班族；也包括经常出差、住酒店不方便烧水的人。",painPoints:"奶茶和含糖饮料喝完有负担；热泡茶要烧水、洗杯、等降温；无糖瓶装茶选择少，常被评价为「像喝水」。",scenes:"下午三点的工位、连续开会后的间隙、通勤地铁上提前泡好、出差住酒店用矿泉水冷泡。",alternatives:"含糖瓶装茶饮与现制奶茶、便利店热泡茶、咖啡、自己买散茶配茶具。",differences:"与含糖茶饮比，0 糖且果香来自青柑皮；与热泡茶比，冷泡不苦、无需热水；与普通无糖茶比，青柑香气更有辨识度，独立小袋更适合随行。",proof:"计划用三组真实测评支撑：4 小时冷泡风味记录、与 3 款无糖瓶装茶的盲测偏好、办公室 30 人一周复泡意愿。当前均未执行，仅作方案示例。",claim:"给办公室下午三点的一杯无糖冷泡青柑乌龙：不用烧水，拧开一瓶常温矿泉水就能泡。",guardrail:"对外不使用「减脂、刮油、降糖、提神抗疲劳」等功效词；「不苦」「果香」以真实评测记录为准；价格与规格发布前二次校验。"},Vp=[{id:"coreAudience",label:"核心人群具体到生活状态"},{id:"scenes",label:"至少写清两个消费场景"},{id:"differences",label:"差异点有明确参照对象"},{id:"proof",label:"支撑证据注明是否已执行"},{id:"claim",label:"一句话主张包含人群与利益"},{id:"guardrail",label:"写出对外表达的合规边界"}];function gc(e){return Vp.map(a=>{let t=e[a.id].trim().length,s=a.id==="claim"?t>0&&t<=60:t>=8;return{id:a.id,label:a.label,ok:s,detail:a.id==="claim"?`主张 ${t}/60 字`:t>0?`已写 ${t} 字`:"尚未填写"}})}function bc(e){return["【产品定位 · 一页纸（示例）】",ce("核心人群",e.coreAudience),ce("人群痛点",e.painPoints),ce("典型场景",e.scenes),ce("现有替代方案",e.alternatives),ce("差异点",e.differences),ce("支撑证据",e.proof),ce("一句话定位",e.claim),ce("表达边界",e.guardrail)].join(`
`)}var cr="山野冷萃青柑乌龙新品上市：0 糖、不用烧水、青柑配乌龙，面向办公室下午三点想喝点有味道的人。",ur=[{id:"curiosity",label:"好奇"},{id:"scene",label:"场景"},{id:"benefit",label:"利益"},{id:"contrarian",label:"反常识"},{id:"list",label:"清单"}];function is(e){return e==="all"?"全部":e==="custom"?"我的草稿":ur.find(a=>a.id===e)?.label??"其他"}var wc=[{id:"t01",angle:"curiosity",title:"办公室下午三点，为什么同事都在泡一袋青柑？",why:"用「同事都在做」制造轻微从众好奇，不点名品牌，留出点开理由。",placement:"封面大字 · 信息流首行"},{id:"t02",angle:"scene",title:"开会前 3 分钟，我把奶茶换成了这杯青柑乌龙",why:"具体时间点加可复制的替代动作，让读者立刻想到自己的下午。",placement:"小红书标题 · 短视频开场"},{id:"t03",angle:"benefit",title:"0 糖也能有果香？这杯冷泡茶把下午的嘴馋接住了",why:"把「0 糖」与「有果香」的疑问摆出来，再用「嘴馋」贴近真实动机。",placement:"信息流投放 · 商品卡"},{id:"t04",angle:"contrarian",title:"冷泡茶不苦，可能不是茶叶的功劳",why:"反常识句式让人想看解释，正文可以自然带出青柑皮与冷泡工艺。",placement:"公众号次条 · 视频封面"},{id:"t05",angle:"list",title:"工位抽屉里常备的 5 样东西，第 4 样救了我的下午",why:"清单加悬念数字，信息密度高，适合收藏型笔记。",placement:"小红书收藏向 · 微信次条"},{id:"t06",angle:"scene",title:"只有一瓶矿泉水，也能泡出一杯像样的乌龙茶",why:"把「不用烧水」的条件限制变成画面，适合出差与办公室场景。",placement:"短视频口播开头 · 朋友圈"},{id:"t07",angle:"curiosity",title:"第一口像橘子皮，第二口才懂它的好",why:"用真实、略带反差的口感描述勾起好奇，同时管理预期。",placement:"测评笔记 · 评论区置顶"},{id:"t08",angle:"benefit",title:"不用烧水、不用洗杯子，打工人下午茶可以这么省事",why:"连续两个「不用」直接说清省事利益，目标人群一眼能懂。",placement:"职场号转载 · 信息流"},{id:"t09",angle:"contrarian",title:"别急着用热水泡青柑乌龙，冷着喝反而更清甜",why:"以纠错口吻给出行动指令，能激发「我是不是泡错了」的点击。",placement:"公众号主标题 · 短视频钩子"},{id:"t10",angle:"list",title:"三分钟能做完的工位下午茶，我只留了这一个办法",why:"「三分钟」降低行动门槛，「只留一个」强化推荐感。",placement:"收藏向笔记 · 社群分享"}];function xc(e,a){return a==="all"?[...e]:e.filter(t=>t.angle===a)}function xn(e,a){return a==="all"?e.length:e.filter(t=>t.angle===a).length}function vc(e){return[`【标题引用 · ${is(e.angle)}】`,`标题：${e.title}`,`切入角度：${is(e.angle)}`,`适用位置：${e.placement}`,`为什么可能有效：${e.why}`].join(`
`)}function kc(e,a){let t=a.trim();return{id:`custom-${e}`,angle:"custom",title:t,why:"由你在本页补充的标题草稿，未经过外部数据验证。",placement:"自定义候选 · 待人工评估"}}var pr={title:"三十秒讲清：办公室下午三点，怎么泡一杯青柑乌龙",goal:"新品上市种草｜让办公室人群记住「不用烧水、0 糖、青柑乌龙」三个关键词。",shots:[{id:"v1",title:"开场钩子",duration:3,visual:"办公室下午三点，主角盯着电脑，手边是一杯没喝完的奶茶。屏幕大字：下午三点，别再硬扛。",line:"下午三点，你是不是又想点一杯奶茶？先别急，给我三十秒。",subtitle:"下午三点，先别点奶茶"},{id:"v2",title:"痛点共鸣",duration:6,visual:"快速切三个画面：打哈欠、看配料表皱眉、外卖软件里奶茶加入购物车又删掉。",line:"想喝点有味道的，又怕太甜；想自己泡茶，又懒得烧水洗杯子。",subtitle:"有味道 / 又怕甜 / 懒得烧水"},{id:"v3",title:"产品亮相",duration:6,visual:"桌面推近：一盒山野冷萃青柑乌龙，抽出独立茶袋，青柑皮与乌龙茶叶特写。",line:"我最近换成了这个——山野冷萃青柑乌龙，独立小袋，撕开就能泡。",subtitle:"青柑乌龙 · 独立小袋"},{id:"v4",title:"冷泡演示",duration:8,visual:"分屏演示：撕袋、放进随行杯、倒入一瓶常温矿泉水；时间字幕跳到冷藏 4 小时。",line:"不用烧水。一袋茶、一瓶常温水，放进冰箱四个小时，就有一杯带果香的乌龙。",subtitle:"一袋 + 一瓶常温水 + 4 小时"},{id:"v5",title:"口感与信任",duration:8,visual:"倒茶入杯，青柑香气与茶汤特写；屏幕角标：0 糖配方。主角真实试喝，点头。",line:"第一口是青柑的清香，后面是乌龙的茶韵，不甜也不苦。最打动我的是，它真的省事。",subtitle:"青柑清香 · 乌龙回韵 · 0 糖"},{id:"v6",title:"收尾行动",duration:5,visual:"主角把茶盒放进工位抽屉，对镜头举杯；屏幕出现「工位茶单 · 04」收藏提示，不出现购买二维码。",line:"想换掉下午那杯甜饮的，先收藏这期工位茶单；下期我们测冷泡 6 小时和 8 小时的区别。",subtitle:"收藏工位茶单 · 下期见"}]},Dc=["小红书视频","抖音","视频号"],fr=[{id:"9:16",label:"9:16 竖屏"},{id:"3:4",label:"3:4 幕布"},{id:"16:9",label:"16:9 横屏"}];function vn(e,a=600){return Number.isFinite(e)?Math.min(a,Math.max(0,Math.round(e))):0}function Do(e){let a=0;return e.map((t,s)=>{let o=vn(t),n=a;return a+=o,{index:s+1,start:n,end:a,duration:o}})}function qe(e){let a=Number.isFinite(e)?Math.max(0,Math.round(e)):0,t=Math.floor(a/60),s=a%60;return`${String(t).padStart(2,"0")}:${String(s).padStart(2,"0")}`}function na(e){return String(e+1).padStart(2,"0")}function Pc(e,a){let t=Do(e.shots.map(i=>i.duration)),s=t.length>0?t[t.length-1].end:0,o=["【视频脚本 · 初稿（示例）】",ce("标题",e.title),ce("目标",e.goal),`平台 / 画幅：${a.platform} · ${a.ratio}`,`总时长：${qe(s)}`].join(`
`),n=e.shots.map((i,d)=>{let v=t[d]??{start:0,end:0,duration:0,index:d+1};return[`${qe(v.start)}–${qe(v.end)}｜镜头 ${na(d)} ${i.title.trim()||"未命名镜头"}`,ce("画面",i.visual),ce("口播",i.line),ce("字幕",i.subtitle)].join(`
`)});return[o,...n].join(`

`)}var mr={title:"新品首发直播｜山野冷萃青柑乌龙 · 晚间场",goal:"让新观众在 40 分钟内记住「不用烧水、0 糖、青柑乌龙」，完成一次冷泡演示与集中答疑。",segments:[{id:"l1",name:"暖场与今日主题",minutes:5,visual:"主播在桌前展示随行杯与一瓶常温水，背景屏显示直播主题，助播在评论区置顶今日流程。",talk:"晚上好，欢迎来到山野冷萃的新品尝鲜场。今晚只做一件事：把青柑乌龙怎么泡、适合谁、喝起来是什么味道，用四十分钟讲清楚。",interaction:"评论区扣「工位」，看看今晚有多少人和我们一样，下午三点总想喝点有味道的。"},{id:"l2",name:"下午三点的难题",minutes:7,visual:"镜头切到三张手卡：奶茶、热泡茶、无糖瓶装茶，分别对应「怕甜」「嫌麻烦」「不够香」。",talk:"先说个熟悉的场景：下午三点，想喝点什么，但奶茶太甜，自己泡茶又要烧水洗杯，最后只好灌两口白水。",interaction:"你是哪一种？扣 1 怕甜，扣 2 嫌麻烦，扣 3 觉得无糖茶没味道。"},{id:"l3",name:"新品亮相与三个理由",minutes:10,visual:"产品盒与青柑皮、乌龙茶叶特写，屏幕依次出现三个关键词：不用烧水、青柑加乌龙、独立小袋。",talk:"所以我们带来了山野冷萃青柑乌龙。第一个理由，不用烧水；第二个理由，青柑的果香配乌龙的茶韵；第三个理由，8 克独立小袋，抽屉里放两袋就能出门。",interaction:"喜欢青柑香气的扣「柑」，更在意茶味的扣「茶」，我看看今晚哪边的朋友多。"},{id:"l4",name:"冷泡演示与口感描述",minutes:8,visual:"主播撕袋、把茶袋放进透明随行杯、倒入常温矿泉水，展示提前冷藏 4 小时的成品；倒出一小杯试喝。",talk:"看，撕开、放进杯子、倒常温水，就这么三步。这杯是提前泡了四个小时的。倒出来颜色是清亮的浅金，闻起来先是青柑的清香，喝下去后面有乌龙的回甘，不甜，也不涩。",interaction:"家里没有冰箱也能做吗？能的，常温放两小时，记得别放隔夜。想试冷泡的扣「泡」。"},{id:"l5",name:"答疑与下单提醒",minutes:10,visual:"主播回到桌前，屏幕滚动展示高频问题：多少钱、多少袋、保质期、能不能热泡；旁边展示购物车序号。",talk:"最后集中回答几个问题：一盒 12 袋，每袋 8 克，建议零售价 49 元；保质期和具体批次以包装标注为准。想喝热的也可以，但用 85 度左右的水快速出汤，别闷太久。",interaction:"还有问题打在评论区，助播会逐条记下。喜欢的家人可以点开购物车 1 号链接看看，不着急下单，先去评论区告诉我们你最想先试冷泡还是热泡。"}]},yc=["视频号","抖音","小红书直播"];function Ic(e,a){let t=Do(e.segments.map(i=>i.minutes)),s=t.length>0?t[t.length-1].end:0,o=["【直播脚本 · 初稿（示例）】",ce("主题",e.title),ce("目标",e.goal),`平台：${a.platform}`,`总时长：${s} 分钟（${t.length} 个段落）`].join(`
`),n=e.segments.map((i,d)=>{let v=t[d]??{start:0,end:0,duration:0,index:d+1};return[`${qe(v.start*60)}–${qe(v.end*60)}｜第 ${v.index} 段 ${i.name.trim()||"未命名段落"}（${v.duration} 分钟）`,ce("画面 / 动作",i.visual),ce("讲解",i.talk),ce("互动",i.interaction)].join(`
`)});return[o,...n].join(`

`)}var hr={title:"工位下午茶｜青柑乌龙冷泡，真的不苦吗？",cover:"下午三点，泡一袋青柑",body:`下午三点，我又开始在工位上翻零食了。

以前我的解决办法是点奶茶，但连续喝一周，最先腻的是钱包，第二是舌头——甜味过去以后，嘴里反而更干。

这周换成冷泡茶：一袋青柑乌龙 + 一瓶常温水，出门前放进冰箱，到公司刚好能喝。

先说味道。
第一口是青柑皮那种清清爽爽的柑橘香，不冲；咽下去之后才有乌龙的回甘。它不甜，所以如果你平时只喝全糖奶茶，第一口可能会觉得淡。

再说三个我觉得值得的理由：
1. 不用烧水。办公室里只要有饮水机或常温矿泉水就行。
2. 独立小袋。抽屉里放两个，临时开会也能带上。
3. 0 糖。下午想喝点有味道的东西，不用再靠甜饮料撑过去。

要注意的是：冷泡放冰箱 4 小时更好喝，别放到隔夜；如果你喜欢浓一点的茶味，可以少加一点水。

你们下午三点最想喝什么？评论区告诉我，下周我继续测同系列另一款。`,tags:["办公室下午茶","冷泡茶","无糖茶饮","工位好物","青柑乌龙"]},Po=[{id:"warm",label:"青柑暖橙",hint:"用主色做暖调封面"},{id:"ink",label:"墨色书签",hint:"深色底、浅色字"},{id:"paper",label:"素纸留白",hint:"浅底、细描边"}],yo=[{id:"journal",label:"日记体",hint:"自然分段，保留叙述感"},{id:"checklist",label:"清单体",hint:"每段前加序号标记，突出条理"}];function gr(e){return e.replace(/^[#＃\s]+/g,"").replace(/\s+/g,"").trim()}function Sc(e,a){let t=gr(a);return t?e.includes(t)?{tags:[...e],added:!1,reason:"duplicate"}:t.length>16?{tags:[...e],added:!1,reason:"too-long"}:e.length>=10?{tags:[...e],added:!1,reason:"limit"}:{tags:[...e,t],added:!0}:{tags:[...e],added:!1,reason:"empty"}}function Lc(e,a){return e.filter(t=>t!==a)}function br(e){let a=e.body.split(/\n+/).map(t=>t.trim()).filter(Boolean);return{titleLength:ka(e.title),bodyLength:ka(e.body),paragraphCount:a.length,tagCount:e.tags.length,coverLength:ka(e.cover)}}function Cc(e){let a=br(e);return[{id:"title",label:"标题在 20 字以内",ok:a.titleLength>0&&a.titleLength<=20,detail:`${a.titleLength}/20 字`},{id:"body",label:"正文不超过 1000 字",ok:a.bodyLength>0&&a.bodyLength<=1e3,detail:`${a.bodyLength}/1000 字`},{id:"paragraph",label:"正文至少 3 段短段",ok:a.paragraphCount>=3,detail:`当前 ${a.paragraphCount} 段`},{id:"tags",label:"话题 3–10 个",ok:a.tagCount>=3&&a.tagCount<=10,detail:`当前 ${a.tagCount} 个`},{id:"question",label:"结尾有互动提问",ok:/[？?]/.test(e.body),detail:/[？?]/.test(e.body)?"检测到问句":"暂未检测到问句"},{id:"cover",label:"封面文案 16 字以内",ok:a.coverLength>0&&a.coverLength<=16,detail:`${a.coverLength}/16 字`}]}function Fc(e){let a=e.tags.map(t=>`#${t}`).join(" ");return["【小红书笔记 · 初稿（示例）】",ce("标题",e.title),ce("封面文案",e.cover),"",e.body.trim()||"（正文待补充）","",`话题：${a||"（未添加话题）"}`].join(`
`)}var wr={title:"把下午三点还给自己：一杯无糖冷泡茶的工位实践",digest:"不烧水、不加糖。一只随行杯和一瓶常温水，如何在工位上泡出一杯带果香的乌龙？",body:`下午三点，是工位上最容易破功的时刻。

手头的方案还没收尾，脑子已经开始找甜的。以前我靠奶茶撑过去，直到发现，真正想要的不是「甜」，而是「有味道的一杯东西」。

## 先解决麻烦，再谈风味
很多办公室茶饮败在第一步：要烧水。饮水机的水温不够，烧水壶要等，泡开了还要等它凉。等这一切做完，想喝的那点兴致也没了。

冷泡把顺序倒了过来。撕开一袋青柑乌龙，丢进随行杯，倒一瓶常温水，剩下的交给时间。

> 好喝这件事，不必先买一套茶具。

## 一杯冷泡的三步
第一步，选水。常温矿泉水或直饮水都可以，500 毫升左右最稳妥。

第二步，控时。室温放两小时，或者出门前放进冰箱冷藏四小时。四到六小时是青柑香气最清楚的窗口，不建议放到隔夜。

第三步，喝之前轻晃两下，让茶汤上下均匀。第一口先闻香，青柑皮的气息会先到；咽下去之后，乌龙的回甘才慢慢返上来。

## 它适合谁，也不适合谁
如果你下午想喝点有味道的、又不想摄入糖分，或者经常出差、酒店里没有烧水壶，冷泡茶是一个省事的选择。

但如果你只爱全糖奶茶的浓甜，第一口可能会觉得淡；如果你追求滚烫的茶气，它也给不了。它解决的是「方便地喝到一杯有果香的茶」，不是所有人的所有时刻。

## 把下午三点还给自己
现在我每天出门前只多做一步：往杯子里放一袋茶。到公司打开冰箱，下午三点就有了一杯清亮的浅金色。

不用排队，不用等外卖，也不用为了一杯甜饮和自己较劲。

明天下午三点，不妨也给自己泡一杯。`},Io=[{id:"magazine",label:"留白杂志",hint:"大留白、细线分隔，适合品牌观察"},{id:"scroll",label:"书卷夜读",hint:"衬线正文，适合随笔与故事"},{id:"brief",label:"清爽简报",hint:"小标题更醒目，适合方法清单"}];function xr(e){let a=[];for(let t of e.replace(/\r\n/g,`
`).split(`
`)){let s=t.trim();if(s)if(s.startsWith("## ")){let o=s.slice(3).trim();o&&a.push({kind:"heading",text:o})}else if(s.startsWith("> ")){let o=s.slice(2).trim();o&&a.push({kind:"quote",text:o})}else a.push({kind:"paragraph",text:s})}return a}function vr(e){let a=xr(e.body);return{titleLength:ka(e.title),digestLength:ka(e.digest),bodyLength:ka(e.body),readingMinutes:Math.max(1,Math.ceil(ka(e.body)/400)),headingCount:a.filter(t=>t.kind==="heading").length,paragraphCount:a.filter(t=>t.kind==="paragraph").length,blockCount:a.length}}function Nc(e){let a=vr(e);return[{id:"title",label:"标题在 64 字以内",ok:a.titleLength>0&&a.titleLength<=64,detail:`${a.titleLength}/64 字`},{id:"digest",label:"摘要不超过 120 字",ok:a.digestLength>0&&a.digestLength<=120,detail:`${a.digestLength}/120 字`},{id:"headings",label:"至少 2 个小标题",ok:a.headingCount>=2,detail:`当前 ${a.headingCount} 个`},{id:"length",label:"正文不少于 200 字",ok:a.bodyLength>=200,detail:`当前 ${a.bodyLength} 字`},{id:"paragraph",label:"至少 3 个正文段落",ok:a.paragraphCount>=3,detail:`当前 ${a.paragraphCount} 段`}]}function Mc(e){return["【公众号文章 · 初稿（示例）】",ce("标题",e.title),ce("摘要",e.digest),"",e.body.trim()||"（正文待补充）"].join(`
`)}var ua={persona:[{label:"表达偏好：先给结论，再讲体感",source:"人设与写作风格 / 风格卡（示例）"},{label:"禁用词：最、第一、绝对",source:"品牌规范 / 广告用语（示例）"}],archive:[{label:"受众洞察：下午三点嘴馋但怕甜",source:"项目资料 / 消费者访谈摘要（示例）"},{label:"代表样例：冷泡实测笔记 3 篇",source:"知识库 / 风格范例（示例）"}],"product-hub":[{label:"规格与价格以正式产品卡为准",source:"知识库 / 产品与规则（示例）"},{label:"冷泡 4 小时风味最佳",source:"产品手册 / 冲泡说明（示例）"}],position:[{label:"核心人群：办公室久坐、怕甜怕麻烦",source:"项目资料 / 上市简报（示例）"},{label:"禁用功效词：刮油、降糖、减脂",source:"品牌规范 / 合规清单（示例）"}],titles:[{label:"高收藏标题多用具体时间点与清单",source:"知识库 / 爆款标题样例（示例）"},{label:"口吻：像同事分享，不像广告",source:"人设与写作风格（示例）"}],"video-script":[{label:"前三秒必须出现具体场景或问题",source:"方法卡 / 短视频脚本（示例）"},{label:"不出现功效承诺与夸张对比",source:"品牌规范 / 合规清单（示例）"}],"live-script":[{label:"价格与规格口径以正式产品卡为准",source:"知识库 / 产品与规则（示例）"},{label:"互动优先用二选一或数字回复",source:"方法卡 / 直播话术（示例）"}],xiaohongshu:[{label:"正文短段，一段不超过三行",source:"人设与写作风格（示例）"},{label:"不承诺疗效，不写「喝了就瘦」",source:"品牌规范 / 合规清单（示例）"}],"wechat-article":[{label:"长文结构：场景切入 → 拆解 → 边界 → 收束",source:"方法卡 / 公众号写作（示例）"},{label:"引用数据必须标注来源与时间",source:"品牌规范 / 内容审核（示例）"}]};var ds=require("react");var Y=require("react/jsx-runtime");function pa(e){let[a,t]=(0,ds.useState)("所有修改只保留在当前页面内存中，刷新后恢复示例内容。");function s(o){t(o),e(`UI 预览 · ${o}`)}return{feedback:a,announce:s}}function fa(e,a,t,s){let o=cc(e.draft,t);if(!o.added){a(`${s}已在共享草稿中，没有重复写入。`);return}e.setDraft(o.next),a(`${s}已引用到共享草稿（仅本页内存，不发送给模型）。`)}function ma({pageId:e,variant:a,eyebrow:t,icon:s,title:o,description:n,actions:i,feedback:d,asideLabel:v,aside:y,children:h}){let[k,L]=(0,ds.useState)(!0),j=(0,ds.useId)(),C=`${j}-heading`,B=`${j}-aside`;return(0,Y.jsxs)("div",{className:"content-studios","data-content-studios-page":e,"data-content-studios-variant":a,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:96:5:div",children:[(0,Y.jsxs)("section",{className:"content-studios-brief","aria-labelledby":C,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:97:7:section",children:[(0,Y.jsxs)("div",{className:"content-studios-brief-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:98:9:div",children:[(0,Y.jsx)("span",{className:"content-studios-brief-icon","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:99:11:span",children:(0,Y.jsx)(s,{size:18,strokeWidth:1.75})}),(0,Y.jsxs)("div",{className:"content-studios-brief-copy","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:100:11:div",children:[(0,Y.jsx)("span",{className:"content-studios-eyebrow","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:101:13:span",children:t}),(0,Y.jsx)("h2",{id:C,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:102:13:h2",children:o}),(0,Y.jsx)("p",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:103:13:p",children:n})]})]}),i?(0,Y.jsx)("div",{className:"content-studios-brief-actions","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:106:20:div",children:i}):null]}),(0,Y.jsxs)("div",{className:"content-studios-statusline","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:109:7:div",children:[(0,Y.jsxs)("span",{className:"content-studios-local-tag","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:110:9:span",children:[(0,Y.jsx)(Ms,{size:12,strokeWidth:1.9,"aria-hidden":"true"})," 离线样例 · 仅内存"]}),(0,Y.jsxs)("span",{className:"content-studios-feedback",role:"status","aria-live":"polite","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:113:9:span",children:[(0,Y.jsx)(Me,{size:13,strokeWidth:1.75,"aria-hidden":"true"}),(0,Y.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:114:67:span",children:d})]}),(0,Y.jsx)(W,{className:"content-studios-btn content-studios-btn-ghost content-studios-aside-toggle","aria-expanded":k,"aria-controls":B,onClick:()=>L(g=>!g),icon:k?(0,Y.jsx)(Ys,{size:15,strokeWidth:1.75,"aria-hidden":"true"}):(0,Y.jsx)(Zs,{size:15,strokeWidth:1.75,"aria-hidden":"true"}),children:k?"收起条件栏":"展开条件栏"})]}),(0,Y.jsxs)("div",{className:"content-studios-grid","data-aside":k?"open":"closed","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:129:7:div",children:[(0,Y.jsx)("div",{className:"content-studios-main","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:130:9:div",children:h}),(0,Y.jsx)("aside",{id:B,className:"content-studios-aside",hidden:!k,"aria-label":v??"条件栏与记忆引用","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:131:9:aside",children:y})]})]})}function We({title:e,hint:a,badge:t,children:s}){return(0,Y.jsxs)("section",{className:"content-studios-aside-card","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:157:5:section",children:[(0,Y.jsxs)("header",{className:"content-studios-aside-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:158:7:header",children:[(0,Y.jsx)("h3",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:159:9:h3",children:e}),t?(0,Y.jsx)("span",{className:"content-studios-mini-badge","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:160:18:span",children:t}):null]}),a?(0,Y.jsx)("p",{className:"content-studios-aside-hint","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:162:15:p",children:a}):null,(0,Y.jsx)("div",{className:"content-studios-aside-body","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:163:7:div",children:s})]})}function ra({children:e,confirmLabel:a,className:t,icon:s,onArm:o,onConfirm:n}){let[i,d]=(0,ds.useState)(!1);return(0,Y.jsx)(W,{className:`${t??"content-studios-btn content-studios-btn-ghost"} ${i?"is-armed":""}`.trim(),"data-armed":i?"true":"false","aria-live":"polite",icon:i?void 0:s,onClick:()=>{if(!i){d(!0),o?.();return}d(!1),n()},onBlur:()=>d(!1),children:i?a:e})}function ha({draft:e,setDraft:a,assistant:t,announce:s}){let o=e.trim();return(0,Y.jsxs)(We,{title:"共享草稿",badge:`${uc(e)} 字符`,hint:"与右侧 AI 对话共用同一份草稿；这里只改动本页内存，不发送给模型。",children:[o?(0,Y.jsx)("blockquote",{className:"content-studios-draft-snippet","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:221:9:blockquote",children:o}):(0,Y.jsxs)("p",{className:"content-studios-draft-empty","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:223:9:p",children:[(0,Y.jsx)(da,{size:15,strokeWidth:1.75,"aria-hidden":"true"}),(0,Y.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:225:11:span",children:"草稿为空。点击页面里的「引用到草稿」，把当前内容放进这里，右侧助手会看到同一份文字。"})]}),(0,Y.jsxs)("div",{className:"content-studios-aside-actions","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:228:7:div",children:[(0,Y.jsx)(W,{className:"content-studios-btn content-studios-btn-primary content-studios-btn-block",icon:(0,Y.jsx)(sa,{size:15,strokeWidth:1.75,"aria-hidden":"true"}),onClick:()=>{t.openPanel(),s("右侧 AI 对话与当前页面共用草稿；不会创建新会话，也不会自动发送。")},children:"打开 AI 助手看草稿"}),o?(0,Y.jsx)(ra,{className:"content-studios-btn content-studios-btn-ghost content-studios-btn-block",confirmLabel:"再点一次清空草稿",onArm:()=>s("再次点击将清空共享草稿，只影响本地内存。"),onConfirm:()=>{a(""),s("共享草稿已清空（仅本页内存）。")},children:"清空共享草稿"}):null]})]})}function ga({items:e}){return(0,Y.jsxs)(We,{title:"记忆引用（示例）",badge:"只读样例",hint:"以下为界面演示用的只读引用，未连接 MyBrain / Memory Engine，不会注入真实会话或写回记忆库。",children:[(0,Y.jsx)("ul",{className:"content-studios-memory-list","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:264:7:ul",children:e.map(a=>(0,Y.jsxs)("li",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:266:11:li",children:[(0,Y.jsx)("span",{className:"content-studios-memory-icon","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:267:13:span",children:(0,Y.jsx)(ao,{size:13,strokeWidth:1.75})}),(0,Y.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:268:13:div",children:[(0,Y.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:269:15:b",children:a.label}),(0,Y.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:270:15:small",children:a.source})]})]},`${a.label}-${a.source}`))}),(0,Y.jsxs)("p",{className:"content-studios-aside-foot","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:275:7:p",children:[(0,Y.jsx)(Ve,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," 示例引用仅供写作时对照，不代表已授权召回。"]})]})}function ls({items:e}){return(0,Y.jsx)("ul",{className:"content-studios-checklist","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:282:5:ul",children:e.map(a=>(0,Y.jsxs)("li",{"data-ok":a.ok?"true":"false","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:284:9:li",children:[(0,Y.jsx)("span",{className:"content-studios-check-icon","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:285:11:span",children:a.ok?(0,Y.jsx)(Ie,{size:12,strokeWidth:2.2}):(0,Y.jsx)(Ws,{size:12,strokeWidth:2.2})}),(0,Y.jsxs)("span",{className:"content-studios-check-copy","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:290:11:span",children:[(0,Y.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:291:13:b",children:a.label}),(0,Y.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:292:13:small",children:a.detail})]}),(0,Y.jsx)("em",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:294:11:em",children:a.ok?"通过":"待调整"})]},a.id))})}function cs({ariaLabel:e,value:a,onChange:t,options:s}){return(0,Y.jsx)("div",{className:"content-studios-choices",role:"group","aria-label":e,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:326:5:div",children:s.map(o=>{let n=o.value===a;return(0,Y.jsxs)(R,{className:`content-studios-choice ${n?"is-active":""}`.trim(),"aria-pressed":n,"data-choice":o.value,onClick:()=>{n||t(o.value)},children:[(0,Y.jsxs)("span",{className:"content-studios-choice-top","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:339:13:span",children:[(0,Y.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:340:15:b",children:o.label}),n?(0,Y.jsx)(Ie,{size:13,strokeWidth:2.1,"aria-hidden":"true"}):null]}),o.description?(0,Y.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:343:35:small",children:o.description}):null,o.hint?(0,Y.jsx)("em",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:344:28:em",children:o.hint}):null]},o.value)})})}function us({children:e}){return(0,Y.jsxs)("p",{className:"content-studios-action-note","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:362:5:p",children:[(0,Y.jsx)(Me,{size:13,strokeWidth:1.75,"aria-hidden":"true"}),(0,Y.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/shared.tsx:363:63:span",children:e})]})}var T=require("react/jsx-runtime");function kr(e){let a=e.variant==="archive",[t,s]=(0,So.useState)(rr),[o,n]=(0,So.useState)(ir),{feedback:i,announce:d}=pa(e.notify),v=(0,So.useId)(),y=a?o.styleId:t.styleId,h=ko(y);function k(S){let g=ko(S).label;a?n(w=>({...w,styleId:S})):s(w=>({...w,styleId:S})),d(`表达风格已切换为「${g}」，预览中的风格关键词、示范句与引用草稿会同步使用该风格。`)}function L(){a?n(ir):s(rr),d("已恢复示例内容，本页手动修改被清除。")}function j(){let S=a?fc(o):pc(t);fa(e,d,S,a?"人设档案":"人设账号卡")}let C=(0,T.jsxs)(T.Fragment,{children:[(0,T.jsx)(ra,{className:"content-studios-btn content-studios-btn-ghost",confirmLabel:"再点一次确认重置",icon:(0,T.jsx)(Le,{size:15,strokeWidth:1.75,"aria-hidden":"true"}),onArm:()=>d("再次点击将恢复示例内容，本页手动修改会被清除。"),onConfirm:L,children:"重置示例"}),(0,T.jsx)(W,{className:"content-studios-btn content-studios-btn-primary",icon:(0,T.jsx)(Re,{size:15,strokeWidth:1.75,"aria-hidden":"true"}),onClick:j,children:"引用到草稿"})]}),B=(0,T.jsxs)(T.Fragment,{children:[(0,T.jsxs)(We,{title:"表达风格",badge:"条件",hint:"选择后立即更新预览里的风格关键词与示范句，引用草稿时也会写入所选风格。",children:[(0,T.jsx)(cs,{ariaLabel:"表达风格",value:y,onChange:k,options:wn.map(S=>({value:S.id,label:S.label,description:S.summary}))}),(0,T.jsxs)("div",{className:"content-studios-style-sample","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:98:9:div",children:[(0,T.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:99:11:span",children:"风格示范"}),(0,T.jsx)("q",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:100:11:q",children:h.sample})]})]}),(0,T.jsx)(ha,{draft:e.draft,setDraft:e.setDraft,assistant:e.assistant,announce:d}),(0,T.jsx)(ga,{items:ua[a?"archive":"persona"]})]});return(0,T.jsx)(ma,{pageId:a?"archive":"persona",variant:e.variant,eyebrow:a?"内容创作 · 人设底稿":"内容创作 · 人设与风格",icon:a?Is:oa,title:a?"一份随时能翻的完整人设底稿":"把口吻定下来，再去写第一句",description:a?"把身份、受众痛点、品牌故事与代表样例收进同一页。修改任意字段，上方封面与风格示范会立即更新。":"先决定「谁在说、对谁说、说到哪为止」。修改字段或切换表达风格，预览名片会实时变化；所有改动只留在本页内存。",actions:C,feedback:i,aside:B,asideLabel:"人设条件栏与记忆引用",children:a?(0,T.jsxs)(T.Fragment,{children:[(0,T.jsxs)("section",{className:"content-studios-card content-studios-archive-preview","aria-labelledby":v,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:132:11:section",children:[(0,T.jsxs)("div",{className:"content-studios-card-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:133:13:div",children:[(0,T.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:134:15:div",children:[(0,T.jsx)("span",{className:"content-studios-kicker","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:135:17:span",children:"实时预览"}),(0,T.jsx)("h3",{id:v,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:136:17:h3",children:"人设档案封面"})]}),(0,T.jsxs)("span",{className:"content-studios-pill","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:138:15:span",children:[h.label," · 示例"]})]}),(0,T.jsxs)("div",{className:"content-studios-archive-hero","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:140:13:div",children:[(0,T.jsx)("span",{className:"content-studios-avatar","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:141:15:span",children:"澄"}),(0,T.jsxs)("div",{className:"content-studios-profile-copy","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:142:15:div",children:[(0,T.jsx)("span",{className:"content-studios-kicker","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:143:17:span",children:o.identity.trim()||"身份背景待补充"}),(0,T.jsx)("h4",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:144:17:h4",children:o.account.trim()||"未命名账号"}),(0,T.jsx)("p",{className:"content-studios-profile-tagline","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:145:17:p",children:o.tagline.trim()||"写一句让人记住你的定位。"})]})]}),(0,T.jsxs)("dl",{className:"content-studios-profile-grid","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:148:13:dl",children:[(0,T.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:149:15:div",children:[(0,T.jsx)("dt",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:150:17:dt",children:"目标读者"}),(0,T.jsx)("dd",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:151:17:dd",children:o.audience.trim()||"待补充"})]}),(0,T.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:153:15:div",children:[(0,T.jsx)("dt",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:154:17:dt",children:"受众痛点"}),(0,T.jsx)("dd",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:155:17:dd",children:o.painPoints.trim()||"待补充"})]}),(0,T.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:157:15:div",children:[(0,T.jsx)("dt",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:158:17:dt",children:"内容栏目"}),(0,T.jsx)("dd",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:159:17:dd",children:o.columns.trim()||"待补充"})]}),(0,T.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:161:15:div",children:[(0,T.jsx)("dt",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:162:17:dt",children:"口头禅 / 风格关键词"}),(0,T.jsxs)("dd",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:163:17:dd",children:[o.catchphrases.trim()||"待补充"," ",(0,T.jsxs)("span",{className:"content-studios-inline-style","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:163:60:span",children:["· ",h.keywords]})]})]})]}),(0,T.jsxs)("blockquote",{className:"content-studios-style-quote","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:166:13:blockquote",children:[(0,T.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:167:15:span",children:"代表样例"}),(0,T.jsxs)("p",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:168:15:p",children:["“",o.sample.trim()||"尚未填写代表样例。","”"]})]})]}),(0,T.jsxs)("section",{className:"content-studios-card","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:172:11:section",children:[(0,T.jsxs)("div",{className:"content-studios-card-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:173:13:div",children:[(0,T.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:174:15:div",children:[(0,T.jsx)("span",{className:"content-studios-kicker","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:175:17:span",children:"可编辑字段"}),(0,T.jsx)("h3",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:176:17:h3",children:"身份、故事与表达"})]}),(0,T.jsx)("span",{className:"content-studios-pill","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:178:15:span",children:"本地草稿 · 未保存"})]}),(0,T.jsxs)("div",{className:"content-studios-form-grid","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:180:13:div",children:[(0,T.jsx)(se,{containerClassName:"content-studios-field",label:"账号名",className:"content-studios-input",value:o.account,onChange:S=>n(g=>({...g,account:S.target.value})),placeholder:"例如：阿澄的工位茶单"}),(0,T.jsx)(se,{containerClassName:"content-studios-field",label:"身份背景",className:"content-studios-input",value:o.identity,onChange:S=>n(g=>({...g,identity:S.target.value})),placeholder:"用一句话说清你是谁、凭什么由你来说"}),(0,T.jsx)(se,{containerClassName:"content-studios-field content-studios-field-wide",label:"一句话定位",className:"content-studios-input",value:o.tagline,onChange:S=>n(g=>({...g,tagline:S.target.value})),placeholder:"读者记住你的那句话"}),(0,T.jsx)(se,{containerClassName:"content-studios-field content-studios-field-wide",label:"目标读者",className:"content-studios-input",value:o.audience,onChange:S=>n(g=>({...g,audience:S.target.value})),placeholder:"年龄、处境与正在面对的问题"}),(0,T.jsx)(ne,{containerClassName:"content-studios-field content-studios-field-wide",label:"受众痛点",className:"content-studios-textarea",value:o.painPoints,onChange:S=>n(g=>({...g,painPoints:S.target.value})),rows:2,placeholder:"他们嘴上在抱怨什么，真正想要什么"}),(0,T.jsx)(ne,{containerClassName:"content-studios-field content-studios-field-wide",label:"品牌故事 / 经历",className:"content-studios-textarea",value:o.brandStory,onChange:S=>n(g=>({...g,brandStory:S.target.value})),rows:4,placeholder:"为什么由你来做这件事"}),(0,T.jsx)(ne,{containerClassName:"content-studios-field content-studios-field-wide",label:"口头禅",className:"content-studios-textarea",value:o.catchphrases,onChange:S=>n(g=>({...g,catchphrases:S.target.value})),rows:2,placeholder:"用 / 分隔，最多留三句真正会说的话"}),(0,T.jsx)(ne,{containerClassName:"content-studios-field content-studios-field-wide",label:"内容栏目",className:"content-studios-textarea",value:o.columns,onChange:S=>n(g=>({...g,columns:S.target.value})),rows:2,placeholder:"固定栏目名 + 一句话说明"}),(0,T.jsx)(ne,{containerClassName:"content-studios-field content-studios-field-wide",label:"代表样例",className:"content-studios-textarea",value:o.sample,onChange:S=>n(g=>({...g,sample:S.target.value})),rows:4,hint:"选一段最能代表口吻的原文，作为后续写作的风格锚点。",placeholder:"粘贴或写下 100 字左右的代表段落"}),(0,T.jsx)(ne,{containerClassName:"content-studios-field content-studios-field-wide",label:"写作边界 / 不说什么",className:"content-studios-textarea",value:o.boundaries,onChange:S=>n(g=>({...g,boundaries:S.target.value})),rows:3,placeholder:"禁用词、不能承诺的事、必须标注的信息"})]})]})]}):(0,T.jsxs)(T.Fragment,{children:[(0,T.jsxs)("section",{className:"content-studios-card content-studios-persona-preview","aria-labelledby":v,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:273:11:section",children:[(0,T.jsxs)("div",{className:"content-studios-card-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:274:13:div",children:[(0,T.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:275:15:div",children:[(0,T.jsx)("span",{className:"content-studios-kicker","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:276:17:span",children:"实时预览"}),(0,T.jsx)("h3",{id:v,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:277:17:h3",children:"账号名片"})]}),(0,T.jsx)("span",{className:"content-studios-pill","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:279:15:span",children:"修改即更新 · 示例"})]}),(0,T.jsxs)("div",{className:"content-studios-profile","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:281:13:div",children:[(0,T.jsx)("span",{className:"content-studios-avatar","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:282:15:span",children:"澄"}),(0,T.jsxs)("div",{className:"content-studios-profile-copy","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:283:15:div",children:[(0,T.jsxs)("span",{className:"content-studios-kicker","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:284:17:span",children:[h.label," · 人设样例"]}),(0,T.jsx)("h4",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:285:17:h4",children:t.account.trim()||"未命名账号"}),(0,T.jsx)("p",{className:"content-studios-profile-tagline","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:286:17:p",children:t.tagline.trim()||"写一句让人记住你的定位。"}),(0,T.jsx)("div",{className:"content-studios-tag-row","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:287:17:div",children:h.keywords.split(" · ").map(S=>(0,T.jsx)("span",{className:"content-studios-tag content-studios-tag-accent","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:289:21:span",children:S},S))})]})]}),(0,T.jsxs)("dl",{className:"content-studios-profile-grid","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:294:13:dl",children:[(0,T.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:295:15:div",children:[(0,T.jsx)("dt",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:296:17:dt",children:"目标读者"}),(0,T.jsx)("dd",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:297:17:dd",children:t.audience.trim()||"待补充"})]}),(0,T.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:299:15:div",children:[(0,T.jsx)("dt",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:300:17:dt",children:"内容支柱"}),(0,T.jsx)("dd",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:301:17:dd",children:t.pillars.trim()||"待补充"})]}),(0,T.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:303:15:div",children:[(0,T.jsx)("dt",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:304:17:dt",children:"语气关键词"}),(0,T.jsx)("dd",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:305:17:dd",children:t.voice.trim()||"待补充"})]}),(0,T.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:307:15:div",children:[(0,T.jsx)("dt",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:308:17:dt",children:"写作边界"}),(0,T.jsx)("dd",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:309:17:dd",children:t.boundaries.trim()||"待补充"})]})]}),(0,T.jsxs)("blockquote",{className:"content-studios-style-quote","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:312:13:blockquote",children:[(0,T.jsxs)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:313:15:span",children:["风格示范 · ",h.label]}),(0,T.jsxs)("p",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:314:15:p",children:["“",h.sample,"”"]})]})]}),(0,T.jsxs)("section",{className:"content-studios-card","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:318:11:section",children:[(0,T.jsxs)("div",{className:"content-studios-card-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:319:13:div",children:[(0,T.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:320:15:div",children:[(0,T.jsx)("span",{className:"content-studios-kicker","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:321:17:span",children:"可编辑字段"}),(0,T.jsx)("h3",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:322:17:h3",children:"这张名片写给谁看"})]}),(0,T.jsx)("span",{className:"content-studios-pill","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:324:15:span",children:"本地草稿 · 未保存"})]}),(0,T.jsxs)("div",{className:"content-studios-form-grid","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/PersonaStudio.tsx:326:13:div",children:[(0,T.jsx)(se,{containerClassName:"content-studios-field",label:"账号名",className:"content-studios-input",value:t.account,onChange:S=>s(g=>({...g,account:S.target.value})),placeholder:"例如：阿澄的工位茶单"}),(0,T.jsx)(se,{containerClassName:"content-studios-field",label:"语气关键词",className:"content-studios-input",value:t.voice,onChange:S=>s(g=>({...g,voice:S.target.value})),placeholder:"例如：先给结论，再讲体感"}),(0,T.jsx)(se,{containerClassName:"content-studios-field content-studios-field-wide",label:"一句话定位",className:"content-studios-input",value:t.tagline,onChange:S=>s(g=>({...g,tagline:S.target.value})),placeholder:"读者记住你的那句话"}),(0,T.jsx)(se,{containerClassName:"content-studios-field content-studios-field-wide",label:"目标读者",className:"content-studios-input",value:t.audience,onChange:S=>s(g=>({...g,audience:S.target.value})),placeholder:"你为哪一群人的哪个时刻写作"}),(0,T.jsx)(se,{containerClassName:"content-studios-field content-studios-field-wide",label:"内容支柱",className:"content-studios-input",value:t.pillars,onChange:S=>s(g=>({...g,pillars:S.target.value})),placeholder:"用 · 分隔固定栏目，例如：周一工位茶单 · 周三配料表拆解"}),(0,T.jsx)(ne,{containerClassName:"content-studios-field content-studios-field-wide",label:"写作边界 / 不说什么",className:"content-studios-textarea",value:t.boundaries,onChange:S=>s(g=>({...g,boundaries:S.target.value})),rows:3,placeholder:"禁用词、不能承诺的事、必须标注的信息"})]})]})]})})}var Ra=require("react");var D=require("react/jsx-runtime"),kn=[{id:"basics",label:"基础资料",hint:"名称、规格、价格口径、配方与冲泡方式，所有内容都可直接修改。"},{id:"selling",label:"卖点与受众",hint:"把「对谁有用」和「为什么值得」写成可以进脚本与详情页的短句。"},{id:"master",label:"母文档",hint:"供团队引用的产品一页纸。建议按「是什么 / 为什么 / 怎么用 / 怎么讲 / 不能说什么」组织。"}];function Wp(e){let a=e.sellingPoints.filter(t=>t.trim().length>0).length;return[{id:"basics",label:"产品名、品类与规格已填写",ok:e.name.trim().length>0&&e.category.trim().length>0&&e.spec.trim().length>0,detail:e.name.trim()||"产品名待补充"},{id:"price",label:"建议零售价口径已写明",ok:e.price.trim().length>0,detail:e.price.trim()||"待补充"},{id:"points",label:"至少 2 条核心卖点",ok:a>=2,detail:`当前 ${a} 条`},{id:"master",label:"母文档不少于 120 字",ok:ka(e.masterDoc)>=120,detail:`${ka(e.masterDoc)} 字`},{id:"caution",label:"写明表达注意与禁用词",ok:e.caution.trim().length>=8,detail:e.caution.trim()?"已填写表达注意":"待补充"}]}function jc(e){let[a,t]=(0,Ra.useState)(dr),[s,o]=(0,Ra.useState)("basics"),{feedback:n,announce:i}=pa(e.notify),d=(0,Ra.useId)(),v=(0,Ra.useId)(),y=a.sellingPoints.filter(c=>c.trim().length>0),h=mc(a),k=kn.find(c=>c.id===s)??kn[0];function L(c){t(q=>({...q,...c}))}function j(c){let q=kn.find(de=>de.id===c);o(c),i(`已切换到「${q?.label??"资料"}」字段，其他分组里已填写的内容会保留。`)}function C(c,q){t(de=>({...de,sellingPoints:de.sellingPoints.map((ue,N)=>N===c?q:ue)}))}function B(){if(a.sellingPoints.length>=6){i("本页样例最多保留 6 条卖点，请先合并或移除不用的条目。");return}t(c=>({...c,sellingPoints:[...c.sellingPoints,""]})),i("已添加一条空白卖点，请填写后再引用到草稿。")}function S(c){a.sellingPoints.length<=1||(t(q=>({...q,sellingPoints:q.sellingPoints.filter((de,ue)=>ue!==c)})),i("已移除一条卖点（只影响本页内存）。"))}function g(){t(dr),o("basics"),i("已恢复产品中心示例资料，本页手动修改被清除。")}function w(){fa(e,i,hc(a),"产品资料卡")}let U=(0,D.jsxs)(D.Fragment,{children:[(0,D.jsx)(ra,{className:"content-studios-btn content-studios-btn-ghost",confirmLabel:"再点一次确认重置",icon:(0,D.jsx)(Le,{size:15,strokeWidth:1.75,"aria-hidden":"true"}),onArm:()=>i("再次点击将恢复示例内容，本页手动修改会被清除。"),onConfirm:g,children:"重置示例"}),(0,D.jsx)(W,{className:"content-studios-btn content-studios-btn-primary",icon:(0,D.jsx)(Re,{size:15,strokeWidth:1.75,"aria-hidden":"true"}),onClick:w,children:"引用到草稿"})]}),F=(0,D.jsxs)(D.Fragment,{children:[(0,D.jsx)(We,{title:"资料检查",badge:"实时",hint:"随字段实时更新，只提示本页资料是否齐全，不代表真实业务审核或合规通过。",children:(0,D.jsx)(ls,{items:Wp(a)})}),(0,D.jsx)(ha,{draft:e.draft,setDraft:e.setDraft,assistant:e.assistant,announce:i}),(0,D.jsx)(ga,{items:ua["product-hub"]})]});return(0,D.jsxs)(ma,{pageId:"product-hub",variant:"hub",eyebrow:"内容创作 · 产品资料",icon:Lt,title:"先把产品讲清楚，再交给每个渠道",description:"基础资料、卖点与母文档分组维护；切换字段不会丢内容，摘要卡实时预览。所有内容均为离线样例，不代表正式定价或检测结论。",actions:U,feedback:n,aside:F,asideLabel:"产品资料条件栏与记忆引用",children:[(0,D.jsxs)("section",{className:"content-studios-card content-studios-product-preview","aria-labelledby":v,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:193:7:section",children:[(0,D.jsxs)("div",{className:"content-studios-card-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:194:9:div",children:[(0,D.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:195:11:div",children:[(0,D.jsx)("span",{className:"content-studios-kicker","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:196:13:span",children:"实时预览"}),(0,D.jsx)("h3",{id:v,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:197:13:h3",children:"产品摘要卡"})]}),(0,D.jsxs)("span",{className:"content-studios-pill","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:199:11:span",children:["已填写 ",h.filled,"/",h.total," 项"]})]}),(0,D.jsxs)("div",{className:"content-studios-product-hero","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:202:9:div",children:[(0,D.jsx)("span",{className:"content-studios-product-mark","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:203:11:span",children:"柑"}),(0,D.jsxs)("div",{className:"content-studios-profile-copy","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:204:11:div",children:[(0,D.jsx)("span",{className:"content-studios-kicker","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:205:13:span",children:a.category.trim()||"品类待补充"}),(0,D.jsx)("h4",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:206:13:h4",children:a.name.trim()||"未命名产品"}),(0,D.jsx)("p",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:207:13:p",children:a.audience.trim()||"适用人群待补充"})]})]}),(0,D.jsxs)("div",{className:"content-studios-spec-row","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:211:9:div",children:[(0,D.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:212:11:div",children:[(0,D.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:213:13:span",children:"规格"}),(0,D.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:214:13:b",children:a.spec.trim()||"待补充"})]}),(0,D.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:216:11:div",children:[(0,D.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:217:13:span",children:"建议零售价"}),(0,D.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:218:13:b",children:a.price.trim()||"待补充"})]})]}),(0,D.jsxs)("div",{className:"content-studios-points-block","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:222:9:div",children:[(0,D.jsxs)("span",{className:"content-studios-kicker","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:223:11:span",children:["核心卖点预览 · ",y.length," 条"]}),y.length>0?(0,D.jsx)("ol",{className:"content-studios-points-list","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:225:13:ol",children:y.map((c,q)=>(0,D.jsxs)("li",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:227:17:li",children:[(0,D.jsx)("span",{"aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:228:19:span",children:String(q+1).padStart(2,"0")}),(0,D.jsx)("p",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:229:19:p",children:c})]},`${q}-${c}`))}):(0,D.jsx)("p",{className:"content-studios-muted-line","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:234:13:p",children:"还没有已填写的卖点，切换到「卖点与受众」补充。"})]}),(0,D.jsxs)("p",{className:"content-studios-caution","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:238:9:p",children:[(0,D.jsx)(Ve,{size:14,strokeWidth:1.75,"aria-hidden":"true"}),(0,D.jsxs)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:240:11:span",children:[(0,D.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:240:17:b",children:"表达注意："}),a.caution.trim()||"待补充。"]})]})]}),(0,D.jsxs)("section",{className:"content-studios-card","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:244:7:section",children:[(0,D.jsxs)("div",{className:"content-studios-card-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:245:9:div",children:[(0,D.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:246:11:div",children:[(0,D.jsx)("span",{className:"content-studios-kicker","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:247:13:span",children:"可编辑字段"}),(0,D.jsx)("h3",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:248:13:h3",children:"分组编辑"})]}),(0,D.jsx)("span",{className:"content-studios-pill","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:250:11:span",children:"本地草稿 · 未保存"})]}),(0,D.jsx)("div",{className:"content-studios-tabs",role:"tablist","aria-label":"产品中心字段分组","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:253:9:div",children:kn.map(c=>(0,D.jsx)(R,{role:"tab",id:`${d}-${c.id}`,className:s===c.id?"is-active":"","aria-selected":s===c.id,"aria-controls":`${d}-panel`,tabIndex:s===c.id?0:-1,onClick:()=>j(c.id),children:c.label},c.id))}),(0,D.jsxs)("div",{className:"content-studios-tabpanel",role:"tabpanel",id:`${d}-panel`,"aria-labelledby":`${d}-${s}`,tabIndex:0,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:270:9:div",children:[(0,D.jsx)("p",{className:"content-studios-tab-hint","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:277:11:p",children:k.hint}),s==="basics"?(0,D.jsxs)("div",{className:"content-studios-form-grid","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:280:13:div",children:[(0,D.jsx)(se,{containerClassName:"content-studios-field",label:"产品名",className:"content-studios-input",value:a.name,onChange:c=>L({name:c.target.value}),placeholder:"产品全名"}),(0,D.jsx)(se,{containerClassName:"content-studios-field",label:"品类",className:"content-studios-input",value:a.category,onChange:c=>L({category:c.target.value}),placeholder:"例如：无糖冷泡茶（袋泡）"}),(0,D.jsx)(se,{containerClassName:"content-studios-field",label:"规格",className:"content-studios-input",value:a.spec,onChange:c=>L({spec:c.target.value}),placeholder:"净含量、包装方式与每盒数量"}),(0,D.jsx)(se,{containerClassName:"content-studios-field",label:"建议零售价",className:"content-studios-input",value:a.price,onChange:c=>L({price:c.target.value}),placeholder:"写清价格口径；正式定价以真实资料为准"}),(0,D.jsx)(ne,{containerClassName:"content-studios-field content-studios-field-wide",label:"配方与成分",className:"content-studios-textarea",value:a.ingredients,onChange:c=>L({ingredients:c.target.value}),rows:2,placeholder:"主要原料、是否含糖与过敏原提示"}),(0,D.jsx)(ne,{containerClassName:"content-studios-field content-studios-field-wide",label:"工艺与冲泡",className:"content-studios-textarea",value:a.craft,onChange:c=>L({craft:c.target.value}),rows:2,placeholder:"工艺特点、推荐水量、浸泡时间与温度"})]}):null,s==="selling"?(0,D.jsxs)("div",{className:"content-studios-form-grid","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:335:13:div",children:[(0,D.jsx)(ne,{containerClassName:"content-studios-field content-studios-field-wide",label:"适用人群",className:"content-studios-textarea",value:a.audience,onChange:c=>L({audience:c.target.value}),rows:2,placeholder:"谁在什么时刻最需要它"}),(0,D.jsxs)("div",{className:"content-studios-field content-studios-field-wide","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:346:15:div",children:[(0,D.jsxs)("div",{className:"content-studios-field-label","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:347:17:div",children:[(0,D.jsxs)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:348:19:span",children:["核心卖点 · ",a.sellingPoints.length,"/6 条"]}),(0,D.jsx)("em",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:349:19:em",children:"建议每条不超过 40 字，写具体利益"})]}),(0,D.jsx)("ol",{className:"content-studios-point-editor","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:351:17:ol",children:a.sellingPoints.map((c,q)=>(0,D.jsxs)("li",{className:"content-studios-point-row","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:353:21:li",children:[(0,D.jsx)("span",{className:"content-studios-point-index","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:354:23:span",children:String(q+1).padStart(2,"0")}),(0,D.jsx)(se,{className:"content-studios-input",type:"text",value:c,"aria-label":`核心卖点 ${q+1}`,placeholder:"一个具体、可验证的卖点",onChange:de=>C(q,de.target.value)}),(0,D.jsx)(Qa,{className:"content-studios-icon-btn",label:`移除卖点 ${q+1}`,icon:(0,D.jsx)(Ta,{size:15,strokeWidth:1.75,"aria-hidden":"true"}),disabled:a.sellingPoints.length<=1,onClick:()=>S(q)})]},q))}),(0,D.jsxs)("div",{className:"content-studios-point-tools","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:373:17:div",children:[(0,D.jsx)(W,{className:"content-studios-btn content-studios-btn-soft",icon:(0,D.jsx)(Te,{size:15,strokeWidth:1.75,"aria-hidden":"true"}),onClick:B,children:"添加卖点"}),(0,D.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:381:19:small",children:"只改动本页列表；空行不会写入引用草稿。"})]})]}),(0,D.jsx)(ne,{containerClassName:"content-studios-field content-studios-field-wide",label:"表达注意 / 禁用词",className:"content-studios-textarea",value:a.caution,onChange:c=>L({caution:c.target.value}),rows:3,placeholder:"不能承诺的功效、需要核实的数据、必须标注的信息"})]}):null,s==="master"?(0,D.jsx)("div",{className:"content-studios-form-grid","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:398:13:div",children:(0,D.jsx)(ne,{containerClassName:"content-studios-field content-studios-field-wide",label:"产品母文档",className:"content-studios-textarea",value:a.masterDoc,onChange:c=>L({masterDoc:c.target.value}),rows:13,hint:"母文档是团队引用产品信息的唯一入口示例；这里只保存本页内存，不写入知识库。",placeholder:"按「是什么 / 为什么 / 怎么用 / 怎么讲 / 不能说什么」组织产品一页纸"})}):null]})]})]})}var Dn=[{id:"audience",label:"人群与痛点",hint:"先写清楚「谁最需要它」，以及他们现在正在忍受什么。"},{id:"scene",label:"场景与替代",hint:"在什么具体时刻会想到它？现在他们用什么办法解决？"},{id:"difference",label:"差异与支撑",hint:"与替代方案相比不同在哪，凭什么让人相信。证据未执行时只能写计划。"},{id:"statement",label:"定位主张",hint:"压成一句话，同时写清对外表达的边界，避免功效化承诺。"}];function Ac(e){let[a,t]=(0,Ra.useState)(lr),[s,o]=(0,Ra.useState)("audience"),{feedback:n,announce:i}=pa(e.notify),d=(0,Ra.useId)(),v=(0,Ra.useId)(),y=Dn.find(g=>g.id===s)??Dn[0],h=gc(a);function k(g){t(w=>({...w,...g}))}function L(g){let w=Dn.find(U=>U.id===g);o(g),i(`已切换到「${w?.label??"定位"}」字段，其他分组里已填写的内容会保留。`)}function j(){t(lr),o("audience"),i("已恢复产品定位示例内容，本页手动修改被清除。")}function C(){fa(e,i,bc(a),"产品定位一页纸")}let B=(0,D.jsxs)(D.Fragment,{children:[(0,D.jsx)(ra,{className:"content-studios-btn content-studios-btn-ghost",confirmLabel:"再点一次确认重置",icon:(0,D.jsx)(Le,{size:15,strokeWidth:1.75,"aria-hidden":"true"}),onArm:()=>i("再次点击将恢复示例内容，本页手动修改会被清除。"),onConfirm:j,children:"重置示例"}),(0,D.jsx)(W,{className:"content-studios-btn content-studios-btn-primary",icon:(0,D.jsx)(Re,{size:15,strokeWidth:1.75,"aria-hidden":"true"}),onClick:C,children:"引用到草稿"})]}),S=(0,D.jsxs)(D.Fragment,{children:[(0,D.jsx)(We,{title:"定位检查",badge:"实时",hint:"随字段实时更新，用于提醒定位是否写完整，不代表真实市场验证或合规审核。",children:(0,D.jsx)(ls,{items:h})}),(0,D.jsx)(ha,{draft:e.draft,setDraft:e.setDraft,assistant:e.assistant,announce:i}),(0,D.jsx)(ga,{items:ua.position})]});return(0,D.jsxs)(ma,{pageId:"position",variant:"position",eyebrow:"内容创作 · 产品定位",icon:js,title:"一句话说清：为谁，在什么时候，解决什么",description:"从人群、场景、差异到一句话主张，四个字段分组可以来回切换而不丢内容。页面里的证据均为计划示例，不代表已经验证。",actions:B,feedback:n,aside:S,asideLabel:"产品定位条件栏与记忆引用",children:[(0,D.jsxs)("section",{className:"content-studios-card content-studios-position-preview","aria-labelledby":v,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:512:7:section",children:[(0,D.jsxs)("div",{className:"content-studios-card-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:513:9:div",children:[(0,D.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:514:11:div",children:[(0,D.jsx)("span",{className:"content-studios-kicker","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:515:13:span",children:"实时预览"}),(0,D.jsx)("h3",{id:v,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:516:13:h3",children:"定位一页纸"})]}),(0,D.jsx)("span",{className:"content-studios-pill","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:518:11:span",children:"本地工作稿 · 示例"})]}),(0,D.jsxs)("blockquote",{className:"content-studios-claim","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:521:9:blockquote",children:[(0,D.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:522:11:span",children:"一句话定位"}),(0,D.jsx)("p",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:523:11:p",children:a.claim.trim()||"还没写主张：用一句话说清「为谁、在什么时刻、提供什么独特利益」。"})]}),(0,D.jsxs)("div",{className:"content-studios-position-cells","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:526:9:div",children:[(0,D.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:527:11:div",children:[(0,D.jsx)("span",{className:"content-studios-kicker","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:528:13:span",children:"核心人群"}),(0,D.jsx)("p",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:529:13:p",children:a.coreAudience.trim()||"待补充"})]}),(0,D.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:531:11:div",children:[(0,D.jsx)("span",{className:"content-studios-kicker","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:532:13:span",children:"典型场景"}),(0,D.jsx)("p",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:533:13:p",children:a.scenes.trim()||"待补充"})]}),(0,D.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:535:11:div",children:[(0,D.jsx)("span",{className:"content-studios-kicker","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:536:13:span",children:"差异点"}),(0,D.jsx)("p",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:537:13:p",children:a.differences.trim()||"待补充"})]})]}),(0,D.jsxs)("p",{className:"content-studios-caution","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:541:9:p",children:[(0,D.jsx)(Ve,{size:14,strokeWidth:1.75,"aria-hidden":"true"}),(0,D.jsxs)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:543:11:span",children:[(0,D.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:543:17:b",children:"表达边界："}),a.guardrail.trim()||"待补充。"]})]})]}),(0,D.jsxs)("section",{className:"content-studios-card","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:547:7:section",children:[(0,D.jsxs)("div",{className:"content-studios-card-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:548:9:div",children:[(0,D.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:549:11:div",children:[(0,D.jsx)("span",{className:"content-studios-kicker","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:550:13:span",children:"可编辑字段"}),(0,D.jsx)("h3",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:551:13:h3",children:"定位四问"})]}),(0,D.jsx)("span",{className:"content-studios-pill","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:553:11:span",children:"本地草稿 · 未保存"})]}),(0,D.jsx)("div",{className:"content-studios-tabs",role:"tablist","aria-label":"产品定位字段分组","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:556:9:div",children:Dn.map(g=>(0,D.jsx)(R,{role:"tab",id:`${d}-${g.id}`,className:s===g.id?"is-active":"","aria-selected":s===g.id,"aria-controls":`${d}-panel`,tabIndex:s===g.id?0:-1,onClick:()=>L(g.id),children:g.label},g.id))}),(0,D.jsxs)("div",{className:"content-studios-tabpanel",role:"tabpanel",id:`${d}-panel`,"aria-labelledby":`${d}-${s}`,tabIndex:0,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:573:9:div",children:[(0,D.jsx)("p",{className:"content-studios-tab-hint","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:580:11:p",children:y.hint}),s==="audience"?(0,D.jsxs)("div",{className:"content-studios-form-grid","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:583:13:div",children:[(0,D.jsx)(ne,{containerClassName:"content-studios-field content-studios-field-wide",label:"核心人群",className:"content-studios-textarea",value:a.coreAudience,onChange:g=>k({coreAudience:g.target.value}),rows:3,placeholder:"不要只写年龄，写下他们的生活状态与处境"}),(0,D.jsx)(ne,{containerClassName:"content-studios-field content-studios-field-wide",label:"人群痛点",className:"content-studios-textarea",value:a.painPoints,onChange:g=>k({painPoints:g.target.value}),rows:3,placeholder:"他们嘴上在抱怨什么，真正没被满足的是什么"})]}):null,s==="scene"?(0,D.jsxs)("div",{className:"content-studios-form-grid","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:606:13:div",children:[(0,D.jsx)(ne,{containerClassName:"content-studios-field content-studios-field-wide",label:"典型场景",className:"content-studios-textarea",value:a.scenes,onChange:g=>k({scenes:g.target.value}),rows:3,hint:"写具体的时间、地点与动作，至少两个场景，方便后续直接改写成脚本或笔记开头。",placeholder:"例如：下午三点的工位、出差酒店、通勤地铁上"}),(0,D.jsx)(ne,{containerClassName:"content-studios-field content-studios-field-wide",label:"现有替代方案",className:"content-studios-textarea",value:a.alternatives,onChange:g=>k({alternatives:g.target.value}),rows:3,placeholder:"消费者现在用什么解决？写得越具体，差异点越清楚"})]}):null,s==="difference"?(0,D.jsxs)("div",{className:"content-studios-form-grid","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:630:13:div",children:[(0,D.jsx)(ne,{containerClassName:"content-studios-field content-studios-field-wide",label:"差异点",className:"content-studios-textarea",value:a.differences,onChange:g=>k({differences:g.target.value}),rows:4,hint:"每条差异最好都带上参照对象：与谁比、不同在哪。",placeholder:"与含糖茶饮比…；与热泡茶比…；与普通无糖茶比…"}),(0,D.jsx)(ne,{containerClassName:"content-studios-field content-studios-field-wide",label:"支撑证据",className:"content-studios-textarea",value:a.proof,onChange:g=>k({proof:g.target.value}),rows:4,hint:"尚未执行的检测或测评只能写成计划，不能写成真实结论。",placeholder:"已完成的证据 + 待执行的验证计划"})]}):null,s==="statement"?(0,D.jsxs)("div",{className:"content-studios-form-grid","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:655:13:div",children:[(0,D.jsx)(ne,{containerClassName:"content-studios-field content-studios-field-wide",label:(0,D.jsxs)(D.Fragment,{children:[(0,D.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:658:26:span",children:"一句话定位"}),(0,D.jsxs)("em",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ProductStudio.tsx:658:44:em",children:[a.claim.length,"/60"]})]}),className:"content-studios-textarea",value:a.claim,onChange:g=>k({claim:g.target.value}),rows:3,maxLength:60,hint:"建议 40 字以内，同时出现人群或场景与核心利益，避免堆砌形容词。",placeholder:"给谁，在什么时刻，一杯什么样的东西，省掉什么麻烦"}),(0,D.jsx)(ne,{containerClassName:"content-studios-field content-studios-field-wide",label:"表达边界 / 合规提醒",className:"content-studios-textarea",value:a.guardrail,onChange:g=>k({guardrail:g.target.value}),rows:3,placeholder:"对外不使用的功效词，以及需要真实证据支撑的说法"})]}):null]})]})]})}var Ba=require("react");var Z=require("react/jsx-runtime");function Tc(e){let[a,t]=(0,Ba.useState)(cr),[s,o]=(0,Ba.useState)([]),[n,i]=(0,Ba.useState)(""),[d,v]=(0,Ba.useState)(1),[y,h]=(0,Ba.useState)(null),[k,L]=(0,Ba.useState)([]),[j,C]=(0,Ba.useState)("all"),{feedback:B,announce:S}=pa(e.notify),g=(0,Ba.useId)(),w=[...s,...wc],U=xc(w,j),F=w.find($=>$.id===y)??null,c=k.map($=>w.find(le=>le.id===$)).filter($=>!!$),q=[{value:"all",label:`全部 ${xn(w,"all")}`},...ur.map($=>({value:$.id,label:`${$.label} ${xn(w,$.id)}`}))];function de($){C($),S(`已按「${is($)}」筛选，当前显示 ${xn(w,$)} 张候选卡；不会改动已选与已引用内容。`)}function ue($){h($.id),S(`已选中「${$.title}」，尚未写入草稿；可在下方或卡片上确认引用。`)}function N($){L(le=>le.includes($)?le:[...le,$])}function u($){h($.id),fa(e,S,vc($),"所选标题"),N($.id)}function I($){$.preventDefault();let le=n.trim();if(!le){S("先写一条自己的标题，再加入候选。");return}if(s.some(me=>me.title===le)){S("这条标题已经在「我的草稿」候选里，没有重复添加。");return}let H=kc(d,le);o(me=>[H,...me]),v(me=>me+1),i(""),h(H.id),C("all"),S(`已把「${le}」加入「我的草稿」候选并选中，仅保存在本页内存。`)}function G(){t(cr),o([]),i(""),h(null),L([]),C("all"),S("已重置标题练习的选题、筛选与引用记录；共享草稿里的已有文字不会被清除。")}function te(){L([]),S("已清空本页的引用清单记录，不会改动共享草稿。")}let m=(0,Z.jsxs)(Z.Fragment,{children:[(0,Z.jsx)(ra,{className:"content-studios-btn content-studios-btn-ghost",confirmLabel:"再点一次确认重置",icon:(0,Z.jsx)(Le,{size:15,strokeWidth:1.75,"aria-hidden":"true"}),onArm:()=>S("再次点击将清空本页自定义标题、选中与引用记录（不改动共享草稿）。"),onConfirm:G,children:"重置练习"}),(0,Z.jsx)(W,{className:"content-studios-btn content-studios-btn-primary",disabled:!F,icon:(0,Z.jsx)(Re,{size:15,strokeWidth:1.75,"aria-hidden":"true"}),onClick:()=>{F&&u(F)},children:"引用所选到草稿"})]}),ee=(0,Z.jsxs)(Z.Fragment,{children:[(0,Z.jsxs)(We,{title:"引用清单",badge:`${c.length} 条`,hint:"记录本页引用过的标题，方便对比不同切入角度；清空记录不会改动共享草稿里的文字。",children:[c.length>0?(0,Z.jsx)("ul",{className:"content-studios-ref-list","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/TitlesView.tsx:155:11:ul",children:c.map($=>(0,Z.jsxs)("li",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/TitlesView.tsx:157:15:li",children:[(0,Z.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/TitlesView.tsx:158:17:span",children:is($.angle)}),(0,Z.jsx)("p",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/TitlesView.tsx:159:17:p",children:$.title})]},$.id))}):(0,Z.jsx)("p",{className:"content-studios-muted-line","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/TitlesView.tsx:164:11:p",children:"还没有引用。点击候选卡选中后「引用到草稿」，或在卡片右下角直接引用。"}),c.length>0?(0,Z.jsx)(W,{className:"content-studios-btn content-studios-btn-ghost content-studios-btn-block",onClick:te,children:"清空引用清单记录"}):null,(0,Z.jsx)("p",{className:"content-studios-aside-foot","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/TitlesView.tsx:171:9:p",children:"标题均为离线示例候选，没有调用模型，也不代表平台真实点击率。"})]}),(0,Z.jsx)(ha,{draft:e.draft,setDraft:e.setDraft,assistant:e.assistant,announce:S}),(0,Z.jsx)(ga,{items:ua.titles})]});return(0,Z.jsxs)(ma,{pageId:"titles",variant:"titles",eyebrow:"内容创作 · 爆款标题",icon:Bs,title:"先选一个切入角度，再决定标题怎么说",description:"十张离线候选取自好奇、场景、利益、反常识与清单五个角度。点击卡片选中、筛角度看差异，确认后才会把标题引用进共享草稿。",actions:m,feedback:B,aside:ee,asideLabel:"标题条件栏与记忆引用",children:[(0,Z.jsxs)("section",{className:"content-studios-card","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/TitlesView.tsx:196:7:section",children:[(0,Z.jsxs)("div",{className:"content-studios-card-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/TitlesView.tsx:197:9:div",children:[(0,Z.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/TitlesView.tsx:198:11:div",children:[(0,Z.jsx)("span",{className:"content-studios-kicker","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/TitlesView.tsx:199:13:span",children:"选题条件"}),(0,Z.jsx)("h3",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/TitlesView.tsx:200:13:h3",children:"这次围绕什么写"})]}),(0,Z.jsx)("span",{className:"content-studios-pill","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/TitlesView.tsx:202:11:span",children:"本地样例 · 不联网生成"})]}),(0,Z.jsx)(ne,{containerClassName:"content-studios-field content-studios-field-wide",label:(0,Z.jsxs)(Z.Fragment,{children:[(0,Z.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/TitlesView.tsx:206:20:span",children:"主题与背景"}),(0,Z.jsxs)("em",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/TitlesView.tsx:206:38:em",children:[a.length,"/120"]})]}),className:"content-studios-textarea",value:a,onChange:$=>t($.target.value),rows:2,maxLength:120,hint:"这里只保存选题描述，页面不会根据主题调用模型或生成新标题；可以手动把自己的想法加入下方候选。",placeholder:"写清产品、卖点与想影响的人"})]}),(0,Z.jsxs)("div",{className:"content-studios-filterbar","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/TitlesView.tsx:217:7:div",children:[(0,Z.jsxs)("div",{className:"content-studios-filter-copy","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/TitlesView.tsx:218:9:div",children:[(0,Z.jsx)("h3",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/TitlesView.tsx:219:11:h3",children:"候选标题"}),(0,Z.jsxs)("span",{className:"content-studios-muted-line","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/TitlesView.tsx:220:11:span",children:["共 ",w.length," 张 · 当前显示 ",U.length," 张"]})]}),(0,Z.jsx)(je,{ariaLabel:"按切入角度筛选候选标题",value:j,onChange:de,options:q,size:"sm",className:"content-studios-segmented content-studios-segmented-sm"})]}),(0,Z.jsxs)("form",{className:"content-studios-custom-form",onSubmit:I,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/TitlesView.tsx:232:7:form",children:[(0,Z.jsx)("label",{className:"content-studios-sr-only",htmlFor:g,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/TitlesView.tsx:233:9:label",children:"补充一条自己的标题"}),(0,Z.jsx)(se,{id:g,className:"content-studios-input",type:"text",value:n,maxLength:40,placeholder:"自己写一条标题，加入「我的草稿」候选…",onChange:$=>i($.target.value)}),(0,Z.jsx)(W,{type:"submit",className:"content-studios-btn content-studios-btn-soft",icon:(0,Z.jsx)(Te,{size:15,strokeWidth:1.75,"aria-hidden":"true"}),children:"加入候选"})]}),(0,Z.jsx)("div",{className:"content-studios-title-grid","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/TitlesView.tsx:252:7:div",children:U.map($=>{let le=y===$.id,H=k.includes($.id);return(0,Z.jsxs)("article",{className:`content-studios-title-card ${le?"is-selected":""}`.trim(),"data-angle":$.angle,"data-referenced":H?"true":"false","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/TitlesView.tsx:257:13:article",children:[(0,Z.jsxs)(R,{className:"content-studios-title-select","aria-pressed":le,onClick:()=>ue($),children:[(0,Z.jsxs)("span",{className:"content-studios-title-meta","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/TitlesView.tsx:268:17:span",children:[(0,Z.jsx)("span",{className:"content-studios-angle-tag","data-angle":$.angle,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/TitlesView.tsx:269:19:span",children:is($.angle)}),(0,Z.jsx)("span",{className:"content-studios-title-id","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/TitlesView.tsx:270:19:span",children:$.id.startsWith("custom-")?"我的草稿":$.id.toUpperCase()}),le?(0,Z.jsxs)("span",{className:"content-studios-selected-mark","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/TitlesView.tsx:271:29:span",children:[(0,Z.jsx)(Ie,{size:12,strokeWidth:2.1,"aria-hidden":"true"})," 已选"]}):null]}),(0,Z.jsx)("strong",{className:"content-studios-title-text","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/TitlesView.tsx:273:17:strong",children:$.title}),(0,Z.jsx)("span",{className:"content-studios-title-why","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/TitlesView.tsx:274:17:span",children:$.why}),(0,Z.jsxs)("span",{className:"content-studios-title-place","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/TitlesView.tsx:275:17:span",children:[(0,Z.jsx)($s,{size:12,strokeWidth:1.75,"aria-hidden":"true"})," ",$.placement]})]}),(0,Z.jsxs)("footer",{className:"content-studios-title-foot","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/TitlesView.tsx:277:15:footer",children:[(0,Z.jsx)("span",{className:`content-studios-ref-state ${H?"is-done":""}`,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/TitlesView.tsx:278:17:span",children:H?"已引用到草稿":"尚未引用"}),(0,Z.jsx)(W,{className:"content-studios-btn content-studios-btn-soft content-studios-btn-small",onClick:()=>u($),children:H?"再次引用":"引用到草稿"})]})]},$.id)})}),(0,Z.jsxs)("div",{className:"content-studios-pickbar","data-empty":F?"false":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/TitlesView.tsx:293:7:div",children:[(0,Z.jsxs)("div",{className:"content-studios-pick-copy","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/TitlesView.tsx:294:9:div",children:[(0,Z.jsx)("span",{className:"content-studios-kicker","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/TitlesView.tsx:295:11:span",children:"当前选中"}),F?(0,Z.jsx)("p",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/TitlesView.tsx:297:15:p",children:F.title}):(0,Z.jsx)("p",{className:"content-studios-muted-line","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/TitlesView.tsx:298:15:p",children:"点击任意候选卡选中，再确认引用到共享草稿；只选中不会改动草稿。"})]}),(0,Z.jsxs)("div",{className:"content-studios-pick-actions","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/TitlesView.tsx:300:9:div",children:[F?(0,Z.jsx)(W,{className:"content-studios-btn content-studios-btn-ghost",onClick:()=>{h(null),S("已取消选中，已引用的内容不会从共享草稿中移除。")},children:"取消选择"}):null,(0,Z.jsx)(W,{className:"content-studios-btn content-studios-btn-primary",disabled:!F,icon:(0,Z.jsx)(Re,{size:15,strokeWidth:1.75,"aria-hidden":"true"}),onClick:()=>{F&&u(F)},children:"引用所选到草稿"})]})]})]})}var Da=require("react");var p=require("react/jsx-runtime");function Ec(e){let[a,t]=(0,Da.useState)(pr),[s,o]=(0,Da.useState)("小红书视频"),[n,i]=(0,Da.useState)("9:16"),[d,v]=(0,Da.useState)(0),{feedback:y,announce:h}=pa(e.notify),k=(0,Da.useId)(),L=Do(a.shots.map(u=>u.duration)),j=L.length>0?L[L.length-1].end:0,C=Math.min(d,Math.max(0,a.shots.length-1)),B=a.shots[C],S=L[C]??{index:1,start:0,end:0,duration:0},g=j>0?Math.round(S.start/j*100):0;function w(u,I){t(G=>({...G,shots:G.shots.map(te=>te.id===u?{...te,...I}:te)}))}function U(u){let I=Math.min(Math.max(u,0),a.shots.length-1);v(I);let G=a.shots[I];G&&h(`预览已切到镜头 ${na(I)}「${G.title.trim()||"未命名镜头"}」，只显示稿纸文字，不生成视频。`)}function F(u){o(u),h(`平台条件已设为「${u}」，只影响引用草稿里的平台标注与预览说明，不会发布到任何平台。`)}function c(u){i(u),h(`预览画幅已切换为 ${u}，只改变预览框比例；不会渲染、下载或上传真实视频。`)}function q(){t(pr),o("小红书视频"),i("9:16"),v(0),h("已恢复视频脚本示例内容与成片条件，本页手动修改被清除。")}function de(){fa(e,h,Pc(a,{platform:s,ratio:n}),"视频脚本")}let ue=(0,p.jsxs)(p.Fragment,{children:[(0,p.jsx)(ra,{className:"content-studios-btn content-studios-btn-ghost",confirmLabel:"再点一次确认重置",icon:(0,p.jsx)(Le,{size:15,strokeWidth:1.75,"aria-hidden":"true"}),onArm:()=>h("再次点击将恢复示例脚本与成片条件，本页手动修改会被清除。"),onConfirm:q,children:"重置示例"}),(0,p.jsx)(W,{className:"content-studios-btn content-studios-btn-primary",icon:(0,p.jsx)(Re,{size:15,strokeWidth:1.75,"aria-hidden":"true"}),onClick:de,children:"引用到草稿"})]}),N=(0,p.jsxs)(p.Fragment,{children:[(0,p.jsxs)(We,{title:"成片条件",badge:"条件",hint:"用于标注方案与切换预览框比例；不连接真实剪辑、配音、字幕或发布服务。",children:[(0,p.jsxs)("div",{className:"content-studios-aside-field","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:139:9:div",children:[(0,p.jsxs)("span",{className:"content-studios-field-label","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:140:11:span",children:[(0,p.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:140:57:span",children:"发布平台"}),(0,p.jsx)("em",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:140:74:em",children:"标注用"})]}),(0,p.jsx)(je,{ariaLabel:"发布平台",value:s,onChange:F,options:Dc.map(u=>({value:u,label:u})),size:"sm",className:"content-studios-segmented content-studios-segmented-sm"})]}),(0,p.jsxs)("div",{className:"content-studios-aside-field","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:150:9:div",children:[(0,p.jsxs)("span",{className:"content-studios-field-label","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:151:11:span",children:[(0,p.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:151:57:span",children:"预览画幅"}),(0,p.jsx)("em",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:151:74:em",children:"改变预览框比例"})]}),(0,p.jsx)(je,{ariaLabel:"预览画幅",value:n,onChange:c,options:fr.map(u=>({value:u.id,label:u.id})),size:"sm",className:"content-studios-segmented content-studios-segmented-sm"}),(0,p.jsxs)("small",{className:"content-studios-field-hint","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:160:11:small",children:["当前：",fr.find(u=>u.id===n)?.label]})]}),(0,p.jsxs)("p",{className:"content-studios-aside-foot","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:162:9:p",children:[(0,p.jsx)(Pa,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," 总时长 ",qe(j)," · 共 ",a.shots.length," 个镜头"]})]}),(0,p.jsx)(ha,{draft:e.draft,setDraft:e.setDraft,assistant:e.assistant,announce:h}),(0,p.jsx)(ga,{items:ua["video-script"]})]});return(0,p.jsxs)(ma,{pageId:"video-script",variant:"video",eyebrow:"内容创作 · 短视频脚本",icon:$a,title:"把每一秒拍什么、说什么，先落在稿纸上",description:"六个镜头都能改名称、时长、画面、口播与字幕；时间码和右侧预览随输入实时更新。这里只做离线稿纸，不生成真实视频或配音。",actions:ue,feedback:y,aside:N,asideLabel:"视频脚本条件栏与记忆引用",children:[(0,p.jsx)("section",{className:"content-studios-card content-studios-script-meta","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:187:7:section",children:(0,p.jsxs)("div",{className:"content-studios-form-grid","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:188:9:div",children:[(0,p.jsx)(se,{containerClassName:"content-studios-field content-studios-field-wide",label:"脚本标题",className:"content-studios-input",value:a.title,onChange:u=>t(I=>({...I,title:u.target.value})),placeholder:"这支视频想让谁记住什么"}),(0,p.jsx)(ne,{containerClassName:"content-studios-field content-studios-field-wide",label:"本条目标",className:"content-studios-textarea",value:a.goal,onChange:u=>t(I=>({...I,goal:u.target.value})),rows:2,placeholder:"一句话写清目标人群与要记住的关键词"})]})}),(0,p.jsxs)("div",{className:"content-studios-script-grid","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:209:7:div",children:[(0,p.jsxs)("div",{className:"content-studios-script-col","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:210:9:div",children:[(0,p.jsxs)("div",{className:"content-studios-col-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:211:11:div",children:[(0,p.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:212:13:div",children:[(0,p.jsx)("span",{className:"content-studios-kicker","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:213:15:span",children:"分镜稿纸"}),(0,p.jsx)("h3",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:214:15:h3",children:"逐镜编辑"})]}),(0,p.jsxs)("span",{className:"content-studios-pill","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:216:13:span",children:[a.shots.length," 镜 · ",qe(j)]})]}),(0,p.jsx)("div",{className:"content-studios-shot-list","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:219:11:div",children:a.shots.map((u,I)=>{let G=L[I]??{index:I+1,start:0,end:0,duration:0},te=I===C;return(0,p.jsxs)("article",{className:`content-studios-card content-studios-shot-card ${te?"is-active":""}`.trim(),onFocusCapture:()=>{te||v(I)},onClick:()=>{te||v(I)},"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:224:17:article",children:[(0,p.jsxs)("header",{className:"content-studios-shot-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:234:19:header",children:[(0,p.jsxs)(R,{className:"content-studios-shot-badge","aria-label":`预览镜头 ${na(I)}`,"aria-pressed":te,onClick:m=>{m.stopPropagation(),U(I)},children:["镜头 ",na(I)]}),(0,p.jsxs)("span",{className:"content-studios-shot-time","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:246:21:span",children:[qe(G.start),"–",qe(G.end)]}),(0,p.jsxs)("span",{className:"content-studios-pill content-studios-pill-soft","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:247:21:span",children:[G.duration," 秒"]})]}),(0,p.jsxs)("div",{className:"content-studios-form-grid","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:250:19:div",children:[(0,p.jsx)(se,{containerClassName:"content-studios-field",label:"镜头名称",className:"content-studios-input",value:u.title,onChange:m=>w(u.id,{title:m.target.value}),placeholder:"这一镜承担什么任务"}),(0,p.jsxs)("div",{className:"content-studios-field","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:259:21:div",children:[(0,p.jsxs)("label",{className:"content-studios-field-label",htmlFor:`${k}-${u.id}-duration`,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:260:23:label",children:[(0,p.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:261:25:span",children:"时长"}),(0,p.jsx)("em",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:261:40:em",children:"秒"})]}),(0,p.jsxs)("div",{className:"content-studios-number-wrap","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:263:23:div",children:[(0,p.jsx)(se,{id:`${k}-${u.id}-duration`,className:"content-studios-input content-studios-number-input",type:"number",inputMode:"numeric",min:0,max:600,step:1,value:u.duration,onChange:m=>w(u.id,{duration:vn(Number(m.target.value))})}),(0,p.jsx)("span",{"aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:275:25:span",children:"秒"})]}),(0,p.jsx)("small",{className:"content-studios-field-hint","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:277:23:small",children:"改时长会重排后续镜头时间码"})]}),(0,p.jsx)(ne,{containerClassName:"content-studios-field content-studios-field-wide",label:"画面 / 动作",className:"content-studios-textarea",value:u.visual,onChange:m=>w(u.id,{visual:m.target.value}),rows:2,placeholder:"镜头里看到什么、人物做什么、屏幕出现什么字"}),(0,p.jsx)(ne,{containerClassName:"content-studios-field content-studios-field-wide",label:"口播文案",className:"content-studios-textarea",value:u.line,onChange:m=>w(u.id,{line:m.target.value}),rows:3,placeholder:"这一镜真正说出口的话"}),(0,p.jsx)(se,{containerClassName:"content-studios-field content-studios-field-wide",label:"字幕关键词",className:"content-studios-input",value:u.subtitle,onChange:m=>w(u.id,{subtitle:m.target.value}),placeholder:"画面底部出现的短字幕"})]})]},u.id)})})]}),(0,p.jsxs)("div",{className:"content-studios-script-col content-studios-script-preview-col","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:312:9:div",children:[(0,p.jsxs)("div",{className:"content-studios-col-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:313:11:div",children:[(0,p.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:314:13:div",children:[(0,p.jsx)("span",{className:"content-studios-kicker","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:315:15:span",children:"稿纸预览"}),(0,p.jsxs)("h3",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:316:15:h3",children:["镜头 ",na(C)," / ",na(a.shots.length-1)]})]}),(0,p.jsxs)("div",{className:"content-studios-preview-nav","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:318:13:div",children:[(0,p.jsx)(Qa,{className:"content-studios-icon-btn",label:"上一镜",icon:(0,p.jsx)(ia,{size:16,strokeWidth:1.75,"aria-hidden":"true"}),disabled:C<=0,onClick:()=>U(C-1)}),(0,p.jsx)(Qa,{className:"content-studios-icon-btn",label:"下一镜",icon:(0,p.jsx)(Ke,{size:16,strokeWidth:1.75,"aria-hidden":"true"}),disabled:C>=a.shots.length-1,onClick:()=>U(C+1)})]})]}),(0,p.jsx)("div",{className:"content-studios-video-stage","data-ratio":n,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:336:11:div",children:(0,p.jsxs)("div",{className:"content-studios-video-frame","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:337:13:div",children:[(0,p.jsxs)("div",{className:"content-studios-video-top","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:338:15:div",children:[(0,p.jsxs)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:339:17:span",children:["镜头 ",na(C)," · ",B.title.trim()||"未命名镜头"]}),(0,p.jsxs)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:340:17:span",children:[qe(S.start),"–",qe(S.end)]})]}),(0,p.jsxs)("div",{className:"content-studios-video-visual","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:342:15:div",children:[(0,p.jsx)("span",{className:"content-studios-kicker","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:343:17:span",children:"画面 / 动作"}),(0,p.jsx)("p",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:344:17:p",children:B.visual.trim()||"画面描述待补充"})]}),(0,p.jsx)("div",{className:"content-studios-video-subtitle","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:346:15:div",children:B.subtitle.trim()||"字幕关键词"}),(0,p.jsx)("div",{className:"content-studios-video-progress","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:347:15:div",children:(0,p.jsx)("span",{style:{width:`${g}%`},"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:348:17:span"})})]})}),(0,p.jsxs)("div",{className:"content-studios-teleprompter","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:353:11:div",children:[(0,p.jsxs)("span",{className:"content-studios-kicker","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:354:13:span",children:["口播提词 · ",B.title.trim()||"未命名镜头"]}),(0,p.jsx)("p",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:355:13:p",children:B.line.trim()||"口播文案待补充"})]}),(0,p.jsxs)("div",{className:"content-studios-preview-meta","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:358:11:div",children:[(0,p.jsxs)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:359:13:span",children:[(0,p.jsx)(Es,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," ",s]}),(0,p.jsxs)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:360:13:span",children:[(0,p.jsx)(Xs,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," ",n]}),(0,p.jsxs)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:361:13:span",children:[(0,p.jsx)(Pa,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," 总时长 ",qe(j)]})]}),(0,p.jsx)(us,{children:"这是稿纸与镜头文字预览：不会生成真实视频、配音或字幕文件，也不会上传或发布到任何平台。"})]})]})]})}var Dr=[{value:"sm",label:"小号"},{value:"md",label:"中号"},{value:"lg",label:"大号"}];function zc(e){let[a,t]=(0,Da.useState)(mr),[s,o]=(0,Da.useState)("视频号"),[n,i]=(0,Da.useState)("md"),[d,v]=(0,Da.useState)(0),{feedback:y,announce:h}=pa(e.notify),k=(0,Da.useId)(),L=Do(a.segments.map(u=>u.minutes)),j=L.length>0?L[L.length-1].end:0,C=Math.min(d,Math.max(0,a.segments.length-1)),B=a.segments[C],S=L[C]??{index:1,start:0,end:0,duration:0},g=j>0?Math.round(S.start/j*100):0;function w(u,I){t(G=>({...G,segments:G.segments.map(te=>te.id===u?{...te,...I}:te)}))}function U(u){let I=Math.min(Math.max(u,0),a.segments.length-1);v(I);let G=a.segments[I];G&&h(`提词已切到第 ${na(I)} 段「${G.name.trim()||"未命名段落"}」，只显示稿纸文字，不会开播。`)}function F(u){o(u),h(`直播平台条件已设为「${u}」，只影响参考标注，不会创建直播间或推流。`)}function c(u){i(u);let I=Dr.find(G=>G.value===u)?.label??"中号";h(`提词预览字号已切换为「${I}」，只改变本页预览排版。`)}function q(){t(mr),o("视频号"),i("md"),v(0),h("已恢复直播脚本示例内容与提词条件，本页手动修改被清除。")}function de(){fa(e,h,Ic(a,{platform:s}),"直播脚本")}let ue=(0,p.jsxs)(p.Fragment,{children:[(0,p.jsx)(ra,{className:"content-studios-btn content-studios-btn-ghost",confirmLabel:"再点一次确认重置",icon:(0,p.jsx)(Le,{size:15,strokeWidth:1.75,"aria-hidden":"true"}),onArm:()=>h("再次点击将恢复示例直播稿与提词条件，本页手动修改会被清除。"),onConfirm:q,children:"重置示例"}),(0,p.jsx)(W,{className:"content-studios-btn content-studios-btn-primary",icon:(0,p.jsx)(Re,{size:15,strokeWidth:1.75,"aria-hidden":"true"}),onClick:de,children:"引用到草稿"})]}),N=(0,p.jsxs)(p.Fragment,{children:[(0,p.jsxs)(We,{title:"提词与平台",badge:"条件",hint:"平台仅作方案标注；提词字号只改变预览排版。不连接真实直播、推流、商品链接或互动后台。",children:[(0,p.jsxs)("div",{className:"content-studios-aside-field","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:465:9:div",children:[(0,p.jsxs)("span",{className:"content-studios-field-label","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:466:11:span",children:[(0,p.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:466:57:span",children:"直播平台"}),(0,p.jsx)("em",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:466:74:em",children:"标注用"})]}),(0,p.jsx)(je,{ariaLabel:"直播平台",value:s,onChange:F,options:yc.map(u=>({value:u,label:u})),size:"sm",className:"content-studios-segmented content-studios-segmented-sm"})]}),(0,p.jsxs)("div",{className:"content-studios-aside-field","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:476:9:div",children:[(0,p.jsxs)("span",{className:"content-studios-field-label","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:477:11:span",children:[(0,p.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:477:57:span",children:"提词字号"}),(0,p.jsx)("em",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:477:74:em",children:"改变预览字号"})]}),(0,p.jsx)(je,{ariaLabel:"提词字号",value:n,onChange:c,options:Dr.map(u=>({value:u.value,label:u.label})),size:"sm",className:"content-studios-segmented content-studios-segmented-sm"})]}),(0,p.jsxs)("p",{className:"content-studios-aside-foot","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:487:9:p",children:[(0,p.jsx)(Pa,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," 总时长 ",j," 分钟 · 共 ",a.segments.length," 个段落"]})]}),(0,p.jsx)(ha,{draft:e.draft,setDraft:e.setDraft,assistant:e.assistant,announce:h}),(0,p.jsx)(ga,{items:ua["live-script"]})]});return(0,p.jsxs)(ma,{pageId:"live-script",variant:"live",eyebrow:"内容创作 · 直播脚本",icon:Kt,title:"把四十分钟的直播，拆成一段段能执行的话",description:"按时间线编排暖场、讲解、演示与答疑，每段的讲解文案、互动提示与时长都可修改；右侧提词预览随输入实时更新。仅作离线稿纸，不会开播。",actions:ue,feedback:y,aside:N,asideLabel:"直播脚本条件栏与记忆引用",children:[(0,p.jsx)("section",{className:"content-studios-card content-studios-script-meta","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:512:7:section",children:(0,p.jsxs)("div",{className:"content-studios-form-grid","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:513:9:div",children:[(0,p.jsx)(se,{containerClassName:"content-studios-field content-studios-field-wide",label:"直播主题",className:"content-studios-input",value:a.title,onChange:u=>t(I=>({...I,title:u.target.value})),placeholder:"这场直播叫什么、主要讲什么"}),(0,p.jsx)(ne,{containerClassName:"content-studios-field content-studios-field-wide",label:"本场目标",className:"content-studios-textarea",value:a.goal,onChange:u=>t(I=>({...I,goal:u.target.value})),rows:2,placeholder:"观众看完要记住什么、愿意做什么"})]})}),(0,p.jsxs)("div",{className:"content-studios-script-grid","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:534:7:div",children:[(0,p.jsxs)("div",{className:"content-studios-script-col","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:535:9:div",children:[(0,p.jsxs)("div",{className:"content-studios-col-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:536:11:div",children:[(0,p.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:537:13:div",children:[(0,p.jsx)("span",{className:"content-studios-kicker","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:538:15:span",children:"直播流程稿纸"}),(0,p.jsx)("h3",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:539:15:h3",children:"逐段编辑"})]}),(0,p.jsxs)("span",{className:"content-studios-pill","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:541:13:span",children:[a.segments.length," 段 · ",j," 分钟"]})]}),(0,p.jsx)("div",{className:"content-studios-shot-list","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:544:11:div",children:a.segments.map((u,I)=>{let G=L[I]??{index:I+1,start:0,end:0,duration:0},te=I===C;return(0,p.jsxs)("article",{className:`content-studios-card content-studios-shot-card ${te?"is-active":""}`.trim(),onFocusCapture:()=>{te||v(I)},onClick:()=>{te||v(I)},"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:549:17:article",children:[(0,p.jsxs)("header",{className:"content-studios-shot-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:559:19:header",children:[(0,p.jsxs)(R,{className:"content-studios-shot-badge","aria-label":`提词预览第 ${na(I)} 段`,"aria-pressed":te,onClick:m=>{m.stopPropagation(),U(I)},children:["第 ",na(I)," 段"]}),(0,p.jsxs)("span",{className:"content-studios-shot-time","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:571:21:span",children:[qe(G.start*60),"–",qe(G.end*60)]}),(0,p.jsxs)("span",{className:"content-studios-pill content-studios-pill-soft","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:572:21:span",children:[G.duration," 分钟"]})]}),(0,p.jsxs)("div",{className:"content-studios-form-grid","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:575:19:div",children:[(0,p.jsx)(se,{containerClassName:"content-studios-field",label:"段落名称",className:"content-studios-input",value:u.name,onChange:m=>w(u.id,{name:m.target.value}),placeholder:"这一段要完成什么"}),(0,p.jsxs)("div",{className:"content-studios-field","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:584:21:div",children:[(0,p.jsxs)("label",{className:"content-studios-field-label",htmlFor:`${k}-${u.id}-minutes`,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:585:23:label",children:[(0,p.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:586:25:span",children:"时长"}),(0,p.jsx)("em",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:586:40:em",children:"分钟"})]}),(0,p.jsxs)("div",{className:"content-studios-number-wrap","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:588:23:div",children:[(0,p.jsx)(se,{id:`${k}-${u.id}-minutes`,className:"content-studios-input content-studios-number-input",type:"number",inputMode:"numeric",min:0,max:240,step:1,value:u.minutes,onChange:m=>w(u.id,{minutes:vn(Number(m.target.value),240)})}),(0,p.jsx)("span",{"aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:600:25:span",children:"分钟"})]}),(0,p.jsx)("small",{className:"content-studios-field-hint","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:602:23:small",children:"改时长会重排后续时段"})]}),(0,p.jsx)(ne,{containerClassName:"content-studios-field content-studios-field-wide",label:"画面 / 动作",className:"content-studios-textarea",value:u.visual,onChange:m=>w(u.id,{visual:m.target.value}),rows:2,placeholder:"主播在做什么、镜头给到什么、画面出现什么字"}),(0,p.jsx)(ne,{containerClassName:"content-studios-field content-studios-field-wide",label:"讲解文案",className:"content-studios-textarea",value:u.talk,onChange:m=>w(u.id,{talk:m.target.value}),rows:4,hint:"按口语写，短句优先；这里只作提词稿，不会自动播报。",placeholder:"主播这一段真正说出口的话"}),(0,p.jsx)(ne,{containerClassName:"content-studios-field content-studios-field-wide",label:"互动提示",className:"content-studios-textarea",value:u.interaction,onChange:m=>w(u.id,{interaction:m.target.value}),rows:2,placeholder:"让观众回复数字或二选一的问题；不连接真实评论区"})]})]},u.id)})})]}),(0,p.jsxs)("div",{className:"content-studios-script-col content-studios-script-preview-col","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:639:9:div",children:[(0,p.jsxs)("div",{className:"content-studios-col-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:640:11:div",children:[(0,p.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:641:13:div",children:[(0,p.jsx)("span",{className:"content-studios-kicker","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:642:15:span",children:"提词预览"}),(0,p.jsxs)("h3",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:643:15:h3",children:["第 ",na(C)," 段 / ",na(a.segments.length-1)]})]}),(0,p.jsxs)("div",{className:"content-studios-preview-nav","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:645:13:div",children:[(0,p.jsx)(Qa,{className:"content-studios-icon-btn",label:"上一段",icon:(0,p.jsx)(ia,{size:16,strokeWidth:1.75,"aria-hidden":"true"}),disabled:C<=0,onClick:()=>U(C-1)}),(0,p.jsx)(Qa,{className:"content-studios-icon-btn",label:"下一段",icon:(0,p.jsx)(Ke,{size:16,strokeWidth:1.75,"aria-hidden":"true"}),disabled:C>=a.segments.length-1,onClick:()=>U(C+1)})]})]}),(0,p.jsxs)("div",{className:"content-studios-prompter","data-size":n,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:663:11:div",children:[(0,p.jsxs)("div",{className:"content-studios-prompter-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:664:13:div",children:[(0,p.jsxs)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:665:15:span",children:["第 ",na(C)," 段 · ",qe(S.start*60),"–",qe(S.end*60)]}),(0,p.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:666:15:span",children:B.name.trim()||"未命名段落"})]}),(0,p.jsx)("div",{className:"content-studios-video-progress","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:668:13:div",children:(0,p.jsx)("span",{style:{width:`${g}%`},"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:669:15:span"})}),(0,p.jsxs)("span",{className:"content-studios-kicker","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:671:13:span",children:[(0,p.jsx)(Va,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," 提词 · 讲解文案"]}),(0,p.jsx)("p",{className:"content-studios-prompter-talk","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:672:13:p",children:B.talk.trim()||"讲解文案待补充"}),(0,p.jsxs)("div",{className:"content-studios-prompter-interact","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:673:13:div",children:[(0,p.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:674:15:span",children:"互动提示"}),(0,p.jsx)("p",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:675:15:p",children:B.interaction.trim()||"互动提示待补充"})]})]}),(0,p.jsx)("ol",{className:"content-studios-rundown","aria-label":"直播流程时间线","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:679:11:ol",children:a.segments.map((u,I)=>{let G=L[I]??{index:I+1,start:0,end:0,duration:0},te=I===C;return(0,p.jsx)("li",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:684:17:li",children:(0,p.jsxs)(R,{className:te?"is-active":"","aria-pressed":te,onClick:()=>U(I),children:[(0,p.jsxs)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:690:21:span",children:[qe(G.start*60),"–",qe(G.end*60)]}),(0,p.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:691:21:b",children:u.name.trim()||"未命名段落"}),(0,p.jsxs)("em",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:692:21:em",children:[G.duration," 分钟"]})]})},u.id)})}),(0,p.jsxs)("div",{className:"content-studios-preview-meta","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:699:11:div",children:[(0,p.jsxs)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:700:13:span",children:[(0,p.jsx)(Kt,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," ",s]}),(0,p.jsxs)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:701:13:span",children:[(0,p.jsx)(Pa,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," 总时长 ",j," 分钟"]}),(0,p.jsxs)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/ScriptStudio.tsx:702:13:span",children:[(0,p.jsx)(Va,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," 字号 ",Dr.find(u=>u.value===n)?.label]})]}),(0,p.jsx)(us,{children:"这是直播提词与流程的稿纸预览：不会开播、不录音、不向观众推送互动提示，也不会创建真实直播间或商品链接。"})]})]})]})}var Sa=require("react");var r=require("react/jsx-runtime");function Rc(e){let[a,t]=(0,Sa.useState)(hr),[s,o]=(0,Sa.useState)("edit"),[n,i]=(0,Sa.useState)("warm"),[d,v]=(0,Sa.useState)("journal"),[y,h]=(0,Sa.useState)(""),{feedback:k,announce:L}=pa(e.notify),j=(0,Sa.useId)(),C=br(a),B=Cc(a),S=a.body.replace(/\r\n/g,`
`).split(/\n+/).map(m=>m.trim()).filter(Boolean),g=B.filter(m=>m.ok).length,w=Po.find(m=>m.id===n)??Po[0],U=yo.find(m=>m.id===d)??yo[0];function F(m){t(ee=>({...ee,...m}))}function c(m){o(m),L(m==="preview"?"已切换到小红书笔记预览视图（离线排版示意），不会发布、上传或同步到真实平台。":"已切回编辑视图；刚才的正文、话题与条件仍保留在本页内存中。")}function q(m){let ee=Po.find($=>$.id===m)?.label??"暖橙";i(m),L(`封面配色已切换为「${ee}」，只改变离线预览的配色，不生成或上传真实封面图。`)}function de(m){let ee=yo.find($=>$.id===m)?.label??"日记体";v(m),L(`正文预览排版已切换为「${ee}」，不会改写原始正文。`)}function ue(m){m.preventDefault();let ee=Sc(a.tags,y);if(!ee.added){let le=ee.reason==="duplicate"?"这个话题已经在列表里。":ee.reason==="limit"?"本页样例最多 10 个话题，请先移除一个。":ee.reason==="too-long"?"单个话题请控制在 16 字以内。":"先输入一个话题词，再加入话题。";L(le);return}let $=gr(y);t(le=>({...le,tags:ee.tags})),h(""),L(`已添加话题 #${$}（仅本页内存）。`)}function N(m){t(ee=>({...ee,tags:Lc(ee.tags,m)})),L(`已移除话题 #${m}（仅本页内存）。`)}function u(){t(hr),i("warm"),v("journal"),o("edit"),h(""),L("已恢复小红书笔记示例，封面配色、排版与编辑状态一并重置；共享草稿不受影响。")}function I(){fa(e,L,Fc(a),"小红书笔记全文")}let G=(0,r.jsxs)(r.Fragment,{children:[(0,r.jsx)(je,{ariaLabel:"小红书笔记视图：编辑或预览",value:s,onChange:c,options:[{value:"edit",label:(0,r.jsxs)(r.Fragment,{children:[(0,r.jsx)(Wa,{size:14,strokeWidth:1.75,"aria-hidden":"true"}),(0,r.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:154:84:span",children:"编辑"})]})},{value:"preview",label:(0,r.jsxs)(r.Fragment,{children:[(0,r.jsx)($t,{size:14,strokeWidth:1.75,"aria-hidden":"true"}),(0,r.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:158:77:span",children:"预览"})]})}],className:"content-studios-segmented content-studios-segmented-md"}),(0,r.jsx)(ra,{className:"content-studios-btn content-studios-btn-ghost",confirmLabel:"再点一次确认重置",icon:(0,r.jsx)(Le,{size:15,strokeWidth:1.75,"aria-hidden":"true"}),onArm:()=>L("再次点击将恢复示例笔记与封面/排版条件，本页手动修改被清除。"),onConfirm:u,children:"重置示例"}),(0,r.jsx)(W,{className:"content-studios-btn content-studios-btn-primary",icon:(0,r.jsx)(Re,{size:15,strokeWidth:1.75,"aria-hidden":"true"}),onClick:I,children:"引用全文到草稿"})]}),te=(0,r.jsxs)(r.Fragment,{children:[(0,r.jsxs)(We,{title:"封面与排版",badge:"条件",hint:"只改变离线预览的配色与段落样式，不会生成图片，也不会改写原始正文。",children:[(0,r.jsxs)("div",{className:"content-studios-aside-field","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:189:9:div",children:[(0,r.jsxs)("span",{className:"content-studios-field-label","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:190:11:span",children:[(0,r.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:190:57:span",children:"封面配色"}),(0,r.jsx)("em",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:190:74:em",children:w.label})]}),(0,r.jsx)(cs,{ariaLabel:"封面配色",value:n,onChange:q,options:Po.map(m=>({value:m.id,label:m.label,description:m.hint}))})]}),(0,r.jsxs)("div",{className:"content-studios-aside-field","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:198:9:div",children:[(0,r.jsxs)("span",{className:"content-studios-field-label","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:199:11:span",children:[(0,r.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:199:57:span",children:"正文排版"}),(0,r.jsx)("em",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:199:74:em",children:U.label})]}),(0,r.jsx)(cs,{ariaLabel:"正文排版",value:d,onChange:de,options:yo.map(m=>({value:m.id,label:m.label,description:m.hint}))})]})]}),(0,r.jsx)(We,{title:"发布前检查",badge:"实时",hint:"随标题、正文与话题实时更新，仅用于写作自查，不代表平台审核结果。",children:(0,r.jsx)(ls,{items:B})}),(0,r.jsx)(ha,{draft:e.draft,setDraft:e.setDraft,assistant:e.assistant,announce:L}),(0,r.jsx)(ga,{items:ua.xiaohongshu})]});return(0,r.jsx)(ma,{pageId:"xiaohongshu",variant:"xiaohongshu",eyebrow:"内容创作 · 小红书图文",icon:It,title:"像给同事分享一样，把一篇笔记写清楚",description:"标题、封面文案、正文与话题都可编辑；在「编辑」与「预览」之间来回切换不会丢内容。预览只做本地排版示意，不会上传或发布。",actions:G,feedback:k,aside:te,asideLabel:"小红书条件栏与记忆引用",children:s==="edit"?(0,r.jsxs)(r.Fragment,{children:[(0,r.jsxs)("div",{className:"content-studios-stat-strip","aria-label":"当前笔记统计","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:240:11:div",children:[(0,r.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:241:13:div",children:[(0,r.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:241:18:span",children:"标题"}),(0,r.jsxs)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:241:33:b",children:[C.titleLength,(0,r.jsx)("em",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:241:55:em",children:"/20 字"})]})]}),(0,r.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:242:13:div",children:[(0,r.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:242:18:span",children:"正文"}),(0,r.jsxs)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:242:33:b",children:[C.bodyLength,(0,r.jsx)("em",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:242:54:em",children:"/1000 字"})]})]}),(0,r.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:243:13:div",children:[(0,r.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:243:18:span",children:"段落"}),(0,r.jsxs)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:243:33:b",children:[C.paragraphCount,(0,r.jsx)("em",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:243:58:em",children:" 段"})]})]}),(0,r.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:244:13:div",children:[(0,r.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:244:18:span",children:"话题"}),(0,r.jsxs)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:244:33:b",children:[C.tagCount,(0,r.jsx)("em",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:244:52:em",children:"/10 个"})]})]}),(0,r.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:245:13:div",children:[(0,r.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:245:18:span",children:"自查"}),(0,r.jsxs)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:245:33:b",children:[g,(0,r.jsxs)("em",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:245:47:em",children:["/",B.length," 通过"]})]})]})]}),(0,r.jsxs)("section",{className:"content-studios-card","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:248:11:section",children:[(0,r.jsxs)("div",{className:"content-studios-card-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:249:13:div",children:[(0,r.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:250:15:div",children:[(0,r.jsx)("span",{className:"content-studios-kicker","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:251:17:span",children:"笔记正文"}),(0,r.jsx)("h3",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:252:17:h3",children:"编辑图文内容"})]}),(0,r.jsx)("span",{className:"content-studios-pill","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:254:15:span",children:"本地草稿 · 未保存"})]}),(0,r.jsxs)("div",{className:"content-studios-form-grid","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:256:13:div",children:[(0,r.jsx)(se,{containerClassName:"content-studios-field",label:(0,r.jsxs)(r.Fragment,{children:[(0,r.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:259:26:span",children:"封面文案"}),(0,r.jsxs)("em",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:259:43:em",children:[a.cover.length,"/24"]})]}),className:"content-studios-input",value:a.cover,onChange:m=>F({cover:m.target.value}),maxLength:24,hint:"显示在预览封面的主标题；自查建议 16 字以内，上限 24 字仅为编辑限制。",placeholder:"一句话让人想点开"}),(0,r.jsx)(se,{containerClassName:"content-studios-field",label:(0,r.jsxs)(r.Fragment,{children:[(0,r.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:269:26:span",children:"笔记标题"}),(0,r.jsxs)("em",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:269:43:em",children:[a.title.length,"/30"]})]}),className:"content-studios-input",value:a.title,onChange:m=>F({title:m.target.value}),maxLength:30,hint:"建议 20 字以内；上限 30 字仅为编辑限制。",placeholder:"场景 + 人群 + 疑问或结果"}),(0,r.jsx)(ne,{containerClassName:"content-studios-field content-studios-field-wide",label:"正文",className:"content-studios-textarea",value:a.body,onChange:m=>F({body:m.target.value}),rows:16,maxLength:1200,hint:"空行会在预览里分段；数字清单可直接写在行首。「清单体」预览会给每段加序号标记。",placeholder:"像跟朋友讲清楚一件事那样写"}),(0,r.jsxs)("div",{className:"content-studios-field content-studios-field-wide","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:289:15:div",children:[(0,r.jsxs)("div",{className:"content-studios-field-label","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:290:17:div",children:[(0,r.jsxs)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:291:19:span",children:["话题标签 · ",a.tags.length,"/10"]}),(0,r.jsx)("em",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:292:19:em",children:"不含 # 号，最多 16 字"})]}),(0,r.jsxs)("div",{className:"content-studios-tag-editor","aria-label":"已添加的话题标签","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:294:17:div",children:[a.tags.map(m=>(0,r.jsxs)("span",{className:"content-studios-tag-chip","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:296:21:span",children:["#",m,(0,r.jsx)(Qa,{label:`移除话题 ${m}`,icon:(0,r.jsx)(la,{size:12,strokeWidth:2.1,"aria-hidden":"true"}),onClick:()=>N(m)})]},m)),a.tags.length===0?(0,r.jsx)("span",{className:"content-studios-muted-line","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:305:45:span",children:"还没有话题标签。"}):null]}),(0,r.jsxs)("form",{className:"content-studios-inline-form",onSubmit:ue,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:307:17:form",children:[(0,r.jsx)("label",{className:"content-studios-sr-only",htmlFor:j,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:308:19:label",children:"添加话题标签"}),(0,r.jsx)(se,{id:j,className:"content-studios-input",type:"text",value:y,maxLength:24,placeholder:"输入话题词，例如：冷泡茶",onChange:m=>h(m.target.value)}),(0,r.jsx)(W,{type:"submit",className:"content-studios-btn content-studios-btn-soft",icon:(0,r.jsx)(Te,{size:15,strokeWidth:1.75,"aria-hidden":"true"}),children:"添加话题"})]})]})]})]}),(0,r.jsx)(us,{children:"切到「预览」查看手机端排版示意；右侧检查清单会随输入实时更新。所有内容只留在本页内存，刷新即恢复样例。"})]}):(0,r.jsxs)("section",{className:"content-studios-card content-studios-social-stage","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:333:9:section",children:[(0,r.jsxs)("div",{className:"content-studios-card-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:334:11:div",children:[(0,r.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:335:13:div",children:[(0,r.jsx)("span",{className:"content-studios-kicker","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:336:15:span",children:"笔记预览 · 离线排版示意"}),(0,r.jsx)("h3",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:337:15:h3",children:"读者会看到的笔记"})]}),(0,r.jsx)("span",{className:"content-studios-pill","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:339:13:span",children:"不会发布 · 示例数据"})]}),(0,r.jsxs)("div",{className:"content-studios-xhs-layout","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:342:11:div",children:[(0,r.jsxs)("article",{className:`content-studios-xhs-phone ${d==="checklist"?"is-checklist":""}`.trim(),"data-cover":n,"data-layout":d,"aria-label":"小红书笔记预览样例","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:343:13:article",children:[(0,r.jsxs)("header",{className:"content-studios-xhs-bar","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:349:15:header",children:[(0,r.jsx)("span",{className:"content-studios-xhs-brand","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:350:17:span",children:"小红书 · 笔记预览"}),(0,r.jsx)("span",{"aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:351:17:span",children:"···"})]}),(0,r.jsxs)("div",{className:"content-studios-xhs-cover","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:353:15:div",children:[(0,r.jsx)("span",{className:"content-studios-xhs-cover-kicker","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:354:17:span",children:"工位茶单 · 04（示例）"}),(0,r.jsx)("p",{className:"content-studios-xhs-cover-text","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:355:17:p",children:a.cover.trim()||"封面文案待补充"}),(0,r.jsx)("span",{className:"content-studios-xhs-cover-foot","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:356:17:span",children:"阿澄的工位茶单"})]}),(0,r.jsxs)("div",{className:"content-studios-xhs-content","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:358:15:div",children:[(0,r.jsx)("h4",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:359:17:h4",children:a.title.trim()||"标题待补充"}),(0,r.jsx)("div",{className:"content-studios-note-body","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:360:17:div",children:S.length>0?S.map((m,ee)=>(0,r.jsx)("p",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:362:60:p",children:m},`${ee}-${m}`)):(0,r.jsx)("p",{className:"content-studios-muted-line","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:363:23:p",children:"正文为空，切回编辑开始写。"})}),(0,r.jsx)("div",{className:"content-studios-xhs-tags","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:365:17:div",children:a.tags.map(m=>(0,r.jsxs)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:366:43:span",children:["#",m]},m))}),(0,r.jsxs)("div",{className:"content-studios-xhs-foot","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:368:17:div",children:[(0,r.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:369:19:span",children:"作者：阿澄的工位茶单（示例）"}),(0,r.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:370:19:span",children:"编辑于今天"})]}),(0,r.jsxs)("div",{className:"content-studios-xhs-actions","aria-label":"示例互动数据","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:372:17:div",children:[(0,r.jsxs)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:373:19:span",children:[(0,r.jsx)(It,{size:14,strokeWidth:1.75,"aria-hidden":"true"})," 128"]}),(0,r.jsxs)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:374:19:span",children:[(0,r.jsx)(to,{size:14,strokeWidth:1.75,"aria-hidden":"true"})," 96"]}),(0,r.jsxs)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:375:19:span",children:[(0,r.jsx)(sa,{size:14,strokeWidth:1.75,"aria-hidden":"true"})," 12"]}),(0,r.jsx)("em",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:376:19:em",children:"示例数据"})]})]})]}),(0,r.jsxs)("aside",{className:"content-studios-preview-side","aria-label":"预览说明","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:381:13:aside",children:[(0,r.jsxs)("div",{className:"content-studios-preview-note","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:382:15:div",children:[(0,r.jsx)("span",{className:"content-studios-kicker","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:383:17:span",children:"预览说明"}),(0,r.jsx)("h4",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:384:17:h4",children:"这是排版示意，不是已发布笔记"}),(0,r.jsx)("p",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:385:17:p",children:"正文与封面只在本地排版，不会上传图片、不会生成真实封面、不会同步账号或发布。互动数字均为固定示例。"})]}),(0,r.jsxs)("ul",{className:"content-studios-preview-tips","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:387:15:ul",children:[(0,r.jsxs)("li",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:388:17:li",children:[(0,r.jsx)(Ie,{size:13,strokeWidth:2,"aria-hidden":"true"}),(0,r.jsxs)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:388:75:span",children:["右侧检查清单随编辑实时更新，当前 ",g,"/",B.length," 项通过。"]})]}),(0,r.jsxs)("li",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:389:17:li",children:[(0,r.jsx)(Ie,{size:13,strokeWidth:2,"aria-hidden":"true"}),(0,r.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:389:75:span",children:"点「引用全文到草稿」会把当前标题、正文与话题放进共享草稿。"})]}),(0,r.jsxs)("li",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:390:17:li",children:[(0,r.jsx)(Ie,{size:13,strokeWidth:2,"aria-hidden":"true"}),(0,r.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:390:75:span",children:"切回「编辑」不会丢失刚才的修改；刷新页面则恢复示例。"})]})]}),(0,r.jsxs)("div",{className:"content-studios-preview-meta","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:392:15:div",children:[(0,r.jsxs)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:393:17:span",children:[(0,r.jsx)(It,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," 封面配色：",w.label]}),(0,r.jsxs)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:394:17:span",children:[(0,r.jsx)(Wa,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," 正文排版：",U.label]}),(0,r.jsxs)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:395:17:span",children:[(0,r.jsx)(Pa,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," 预计阅读：约 ",Math.max(1,Math.ceil(C.bodyLength/300))," 分钟"]})]})]})]})]})})}function Bc(e){let[a,t]=(0,Sa.useState)(wr),[s,o]=(0,Sa.useState)("edit"),[n,i]=(0,Sa.useState)("magazine"),{feedback:d,announce:v}=pa(e.notify),y=vr(a),h=Nc(a),k=xr(a.body),L=h.filter(c=>c.ok).length,j=Io.find(c=>c.id===n)??Io[0];function C(c){t(q=>({...q,...c}))}function B(c){o(c),v(c==="preview"?"已切换到公众号文章预览视图（离线排版示意），不会发布、群发、上传或同步到真实公众号后台。":"已切回编辑视图；刚才的标题、摘要、正文与排版条件仍保留在本页内存中。")}function S(c){let q=Io.find(de=>de.id===c)?.label??"留白杂志";i(c),v(`排版主题已切换为「${q}」，只改变离线预览样式，不修改正文。`)}function g(){t(wr),i("magazine"),o("edit"),v("已恢复公众号文章示例，排版主题与编辑状态一并重置；共享草稿不受影响。")}function w(){fa(e,v,Mc(a),"公众号文章全文")}let U=(0,r.jsxs)(r.Fragment,{children:[(0,r.jsx)(je,{ariaLabel:"公众号文章视图：编辑或预览",value:s,onChange:B,options:[{value:"edit",label:(0,r.jsxs)(r.Fragment,{children:[(0,r.jsx)(Wa,{size:14,strokeWidth:1.75,"aria-hidden":"true"}),(0,r.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:460:84:span",children:"编辑"})]})},{value:"preview",label:(0,r.jsxs)(r.Fragment,{children:[(0,r.jsx)($t,{size:14,strokeWidth:1.75,"aria-hidden":"true"}),(0,r.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:464:77:span",children:"预览"})]})}],className:"content-studios-segmented content-studios-segmented-md"}),(0,r.jsx)(ra,{className:"content-studios-btn content-studios-btn-ghost",confirmLabel:"再点一次确认重置",icon:(0,r.jsx)(Le,{size:15,strokeWidth:1.75,"aria-hidden":"true"}),onArm:()=>v("再次点击将恢复示例文章与排版主题，本页手动修改被清除。"),onConfirm:g,children:"重置示例"}),(0,r.jsx)(W,{className:"content-studios-btn content-studios-btn-primary",icon:(0,r.jsx)(Re,{size:15,strokeWidth:1.75,"aria-hidden":"true"}),onClick:w,children:"引用全文到草稿"})]}),F=(0,r.jsxs)(r.Fragment,{children:[(0,r.jsx)(We,{title:"排版主题",badge:"条件",hint:"只改变离线预览的字体、留白与小标题样式，不修改正文，也不会生成真实文章或封图。",children:(0,r.jsxs)("div",{className:"content-studios-aside-field","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:495:9:div",children:[(0,r.jsxs)("span",{className:"content-studios-field-label","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:496:11:span",children:[(0,r.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:496:57:span",children:"文章版式"}),(0,r.jsx)("em",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:496:74:em",children:j.label})]}),(0,r.jsx)(cs,{ariaLabel:"公众号排版主题",value:n,onChange:S,options:Io.map(c=>({value:c.id,label:c.label,description:c.hint}))})]})}),(0,r.jsx)(We,{title:"发布前检查",badge:"实时",hint:"随标题、摘要与正文实时更新，仅用于写作自查，不代表平台审核结果。",children:(0,r.jsx)(ls,{items:h})}),(0,r.jsx)(ha,{draft:e.draft,setDraft:e.setDraft,assistant:e.assistant,announce:v}),(0,r.jsx)(ga,{items:ua["wechat-article"]})]});return(0,r.jsx)(ma,{pageId:"wechat-article",variant:"wechat",eyebrow:"内容创作 · 公众号长文",icon:Wa,title:"给长文一点呼吸：先写顺，再调版式",description:"标题、摘要与正文均可编辑，用「## 」写小标题、「> 」写引用。切到「预览」查看杂志式排版；这只是离线预览，不会保存或群发。",actions:U,feedback:d,aside:F,asideLabel:"公众号条件栏与记忆引用",children:s==="edit"?(0,r.jsxs)(r.Fragment,{children:[(0,r.jsxs)("div",{className:"content-studios-stat-strip","aria-label":"当前文章统计","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:537:11:div",children:[(0,r.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:538:13:div",children:[(0,r.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:538:18:span",children:"标题"}),(0,r.jsxs)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:538:33:b",children:[y.titleLength,(0,r.jsx)("em",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:538:55:em",children:"/64 字"})]})]}),(0,r.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:539:13:div",children:[(0,r.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:539:18:span",children:"摘要"}),(0,r.jsxs)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:539:33:b",children:[y.digestLength,(0,r.jsx)("em",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:539:56:em",children:"/120 字"})]})]}),(0,r.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:540:13:div",children:[(0,r.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:540:18:span",children:"正文"}),(0,r.jsxs)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:540:33:b",children:[y.bodyLength,(0,r.jsx)("em",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:540:54:em",children:" 字"})]})]}),(0,r.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:541:13:div",children:[(0,r.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:541:18:span",children:"小标题"}),(0,r.jsxs)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:541:34:b",children:[y.headingCount,(0,r.jsx)("em",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:541:57:em",children:" 个"})]})]}),(0,r.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:542:13:div",children:[(0,r.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:542:18:span",children:"预计阅读"}),(0,r.jsxs)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:542:35:b",children:[y.readingMinutes,(0,r.jsx)("em",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:542:60:em",children:" 分钟"})]})]})]}),(0,r.jsxs)("section",{className:"content-studios-card","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:545:11:section",children:[(0,r.jsxs)("div",{className:"content-studios-card-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:546:13:div",children:[(0,r.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:547:15:div",children:[(0,r.jsx)("span",{className:"content-studios-kicker","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:548:17:span",children:"长文正文"}),(0,r.jsx)("h3",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:549:17:h3",children:"编辑文章内容"})]}),(0,r.jsx)("span",{className:"content-studios-pill","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:551:15:span",children:"本地草稿 · 未保存"})]}),(0,r.jsxs)("div",{className:"content-studios-form-grid","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:553:13:div",children:[(0,r.jsx)(se,{containerClassName:"content-studios-field",label:(0,r.jsxs)(r.Fragment,{children:[(0,r.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:556:26:span",children:"文章标题"}),(0,r.jsxs)("em",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:556:43:em",children:[a.title.length,"/64"]})]}),className:"content-studios-input",value:a.title,onChange:c=>C({title:c.target.value}),maxLength:64,hint:"建议把核心观点放进标题前半句；64 字为编辑上限。",placeholder:"一个具体场景 + 一个想讲清的观点"}),(0,r.jsx)(ne,{containerClassName:"content-studios-field content-studios-field-wide",label:"摘要 / 导语",className:"content-studios-textarea",value:a.digest,onChange:c=>C({digest:c.target.value}),rows:2,maxLength:120,hint:"出现在标题下方，承担「为什么值得读完」的理由。",placeholder:"用一到两句话概括文章价值"}),(0,r.jsx)(ne,{containerClassName:"content-studios-field content-studios-field-wide",label:"正文",className:"content-studios-textarea",value:a.body,onChange:c=>C({body:c.target.value}),rows:20,maxLength:2e4,hint:"轻量排版标记：以「## 」开头的行为小标题，「> 」开头的行为引用，空行分段；预览会即时呈现对应版式。",placeholder:"从读者的一个具体场景写起"})]})]}),(0,r.jsx)(us,{children:"右侧检查清单随标题、摘要、正文实时更新；切到「预览」查看排版。所有内容只存在本页内存，不保存到知识库或公众号后台。"})]}):(0,r.jsxs)("section",{className:"content-studios-card content-studios-social-stage","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:592:9:section",children:[(0,r.jsxs)("div",{className:"content-studios-card-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:593:11:div",children:[(0,r.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:594:13:div",children:[(0,r.jsx)("span",{className:"content-studios-kicker","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:595:15:span",children:"文章预览 · 离线排版示意"}),(0,r.jsx)("h3",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:596:15:h3",children:"读者会看到的版式"})]}),(0,r.jsx)("span",{className:"content-studios-pill","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:598:13:span",children:"不会发布 · 不会群发"})]}),(0,r.jsxs)("div",{className:"content-studios-wechat-wrap","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:601:11:div",children:[(0,r.jsxs)("article",{className:`content-studios-wechat-sheet content-studios-wechat-${n}`.trim(),"data-theme":n,"aria-label":"公众号文章排版预览样例","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:602:13:article",children:[(0,r.jsxs)("header",{className:"content-studios-wechat-header","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:607:15:header",children:[(0,r.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:608:17:span",children:"公众号文章 · 排版预览"}),(0,r.jsxs)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:609:17:span",children:[j.label," · 示意"]})]}),(0,r.jsx)("h2",{className:"content-studios-wechat-title","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:611:15:h2",children:a.title.trim()||"标题待补充"}),(0,r.jsxs)("p",{className:"content-studios-wechat-byline","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:612:15:p",children:["阿澄的工位茶单 · 预计阅读 ",y.readingMinutes," 分钟 · 示例作者"]}),(0,r.jsx)("p",{className:"content-studios-wechat-digest","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:615:15:p",children:a.digest.trim()||"摘要待补充"}),(0,r.jsx)("div",{className:"content-studios-wechat-body","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:616:15:div",children:k.length>0?k.map((c,q)=>c.kind==="heading"?(0,r.jsx)("h3",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:618:56:h3",children:c.text},`${q}-${c.text}`):c.kind==="quote"?(0,r.jsx)("blockquote",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:619:54:blockquote",children:c.text},`${q}-${c.text}`):(0,r.jsx)("p",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:620:26:p",children:c.text},`${q}-${c.text}`)):(0,r.jsx)("p",{className:"content-studios-muted-line","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:621:22:p",children:"正文为空，切回编辑开始写。"})}),(0,r.jsx)("footer",{className:"content-studios-wechat-footer","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:623:15:footer",children:"— 示例排版 · 不生成真实阅读数 —"})]}),(0,r.jsxs)("aside",{className:"content-studios-preview-side","aria-label":"预览说明","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:626:13:aside",children:[(0,r.jsxs)("div",{className:"content-studios-preview-note","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:627:15:div",children:[(0,r.jsx)("span",{className:"content-studios-kicker","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:628:17:span",children:"预览说明"}),(0,r.jsx)("h4",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:629:17:h4",children:"这是离线排版，不是已发布文章"}),(0,r.jsx)("p",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:630:17:p",children:"不会上传、不会保存到公众号后台、不会群发或生成分享链接。阅读时长仅按正文字数估算，不代表真实阅读数据。"})]}),(0,r.jsxs)("ul",{className:"content-studios-preview-tips","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:632:15:ul",children:[(0,r.jsxs)("li",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:633:17:li",children:[(0,r.jsx)(Ie,{size:13,strokeWidth:2,"aria-hidden":"true"}),(0,r.jsxs)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:633:75:span",children:["当前排版主题：",j.label,"，切换只改变预览样式。"]})]}),(0,r.jsxs)("li",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:634:17:li",children:[(0,r.jsx)(Ie,{size:13,strokeWidth:2,"aria-hidden":"true"}),(0,r.jsxs)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:634:75:span",children:["正文含 ",y.headingCount," 个小标题、",y.paragraphCount," 个段落，检查清单显示 ",L,"/",h.length," 项通过。"]})]}),(0,r.jsxs)("li",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:635:17:li",children:[(0,r.jsx)(Ie,{size:13,strokeWidth:2,"aria-hidden":"true"}),(0,r.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:635:75:span",children:"点「引用全文到草稿」把标题、摘要与正文一起放进共享草稿，交给右侧助手继续看。"})]})]}),(0,r.jsxs)("div",{className:"content-studios-preview-meta","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:637:15:div",children:[(0,r.jsxs)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:638:17:span",children:[(0,r.jsx)(Pa,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," 预计阅读：",y.readingMinutes," 分钟"]}),(0,r.jsxs)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/content-studios/SocialStudio.tsx:639:17:span",children:[(0,r.jsx)(Wa,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," 正文字数：",ka(a.body)," 字"]})]})]})]})]})})}var Pr=require("react/jsx-runtime");function Xp(e){return(0,Pr.jsx)(kr,{...e,variant:"persona"})}function Kp(e){return(0,Pr.jsx)(kr,{...e,variant:"archive"})}var Oc=Zt({pageId:"persona",component:Xp},{pageId:"archive",component:Kp},{pageId:"product-hub",component:jc},{pageId:"position",component:Ac},{pageId:"titles",component:Tc},{pageId:"video-script",component:Ec},{pageId:"live-script",component:zc},{pageId:"xiaohongshu",component:Rc},{pageId:"wechat-article",component:Bc});var ws=require("react");var Pn={all:"全部",commerce:"电商",content:"内容",review:"审核"},_c=["all","commerce","content","review"],Lo=[{value:"editable-doc",label:"可编辑文档"},{value:"checklist",label:"检查清单"},{value:"handoff",label:"分工说明"}],Ja=[{id:"launch-check",name:"商品上新检查表",summary:"产品、目标人群、渠道逐项核对，避免漏掉上架前的关键信息。",fields:["产品","目标人群","渠道"],category:"commerce",defaultProject:"青柚气泡水上新",defaultRequirement:"列出执行步骤及审核岗位",steps:[{title:"核对产品资料",detail:"确认规格、口径与可对外使用的卖点，不夸大功效。"},{title:"对齐人群与场景",detail:"写明核心人群与典型饮用场景，避免泛泛而谈。"},{title:"检查渠道物料",detail:"按渠道列出主图、详情页与社媒笔记的缺口。"},{title:"列出待确认项",detail:"把价格、有效期与规格等敏感信息交回人工确认。"}]},{id:"social-outline",name:"社媒笔记提纲",summary:"从一个选题切角出发，组织卖点顺序并匹配账号表达风格。",fields:["选题","卖点","风格"],category:"content",defaultProject:"青柚气泡水 · 夏日笔记",defaultRequirement:"给出三个不同切入角度，并标注配图建议",steps:[{title:"确定选题切角",detail:"从场景、口感或提问中挑一个主切角，不同时铺开三条线。"},{title:"组织卖点顺序",detail:"第一段先写真实体验，再补充规格与饮用建议。"},{title:"匹配账号语气",detail:"沿用已确认的人设风格，避免夸张词与绝对化表述。"}]},{id:"poster-review",name:"海报审稿清单",summary:"从构图、用词到价格信息，按检查项回看海报样张。",fields:["构图","用词","价格"],category:"review",defaultProject:"青柚一夏 · 夏日海报",defaultRequirement:"逐项给出通过 / 待修改，并写明修改理由",steps:[{title:"检查构图层级",detail:"主标题、产品与角标是否一眼能分清，留白是否充足。"},{title:"核对用词边界",detail:"去掉绝对化、功效化用语，品牌名与规格逐字核对。"},{title:"比对价格规格",detail:"价格与规格属于敏感信息，只核对人工提供的版本，不自动改写。"}]},{id:"short-video-beats",name:"短视频脚本拆解",summary:"把一条 30 秒短视频拆成开场、镜头与收口，方便逐镜确认。",fields:["开场","镜头","收口"],category:"content",defaultProject:"一杯夏天 · 30 秒短视频",defaultRequirement:"按时间轴列出镜头、画面与口播，控制在 30 秒内",steps:[{title:"三秒开场钩子",detail:"用画面动作或一句提问留住注意力，不提前透支卖点。"},{title:"镜头与口播对应",detail:"每个时间段只安排一个画面重点，口播短句为主。"},{title:"结尾行动提示",detail:"收口回到产品名与饮用建议，避免虚构促销信息。"}]},{id:"live-runbook",name:"直播间流程单",summary:"安排暖场、产品演示与答疑节奏，确保直播段落不遗漏。",fields:["开场","演示","答疑"],category:"commerce",defaultProject:"夏日新品直播间",defaultRequirement:"按分钟列出段落目标与互动问题",steps:[{title:"暖场与主题",detail:"开场说明本场主题，用一个小问题收集观众口味偏好。"},{title:"产品演示节奏",detail:"先展示原味，再演示加冰与搭配，每一步说明观察点。"},{title:"集中答疑与回顾",detail:"汇总口感、规格与饮用方式问题，提醒查看商品说明。"}]},{id:"detail-copy-skeleton",name:"详情页文案骨架",summary:"拆出首屏、卖点分屏与规格说明，适合先写草稿再排版。",fields:["首屏","卖点","规格"],category:"content",defaultProject:"青柚气泡水 · 电商详情页",defaultRequirement:"每一段写成可直接排版的短文案",steps:[{title:"首屏主视觉文案",detail:"一句主标题 + 一句副标题，说清产品与第一感受。"},{title:"卖点分屏文案",detail:"每个分屏只讲一个卖点，正文控制在两到三句。"},{title:"规格与温馨提示",detail:"规格、类型与饮用建议按实际包装信息核对后再放行。"}]}],et=[{id:"hero",name:"白底主图",hint:"干净留白，突出罐身与品牌名",variant:"citrus",badge:"01 · 白底主图",defaultTitle:"青柚一夏",defaultSubtitle:"清爽微苦 · 330 ml",defaultDetails:{ice:!1,bubbles:!1,mint:!0}},{id:"texture",name:"口感细节",hint:"放大果肉与气泡，强调清爽口感",variant:"apricot",badge:"02 · 口感细节",defaultTitle:"一口微苦",defaultSubtitle:"细密气泡 · 青柚回甘",defaultDetails:{ice:!1,bubbles:!0,mint:!0}},{id:"scene",name:"午后场景",hint:"加冰与窗边光线，带出午后休息感",variant:"aqua",badge:"03 · 午后场景",defaultTitle:"午后加冰",defaultSubtitle:"给忙碌留一点轻松",defaultDetails:{ice:!0,bubbles:!0,mint:!1}}],yr=[{id:"ice",label:"加冰"},{id:"bubbles",label:"气泡"},{id:"mint",label:"青柚叶"}],Oa=[{value:"portrait",label:"3 : 4 竖版",hint:"适合主图与详情首屏"},{value:"square",label:"1 : 1 方图",hint:"适合信息流与朋友圈"},{value:"story",label:"9 : 16 故事",hint:"适合竖屏故事与短片封面"}],ps=[{id:"fresh",name:"清新上新",layoutHint:"留白 · 居中构图",variant:"citrus",defaultTitle:"青柚一夏",defaultSubtitle:"清爽微苦 · 冰镇更好喝",defaultBadge:"夏日上新"},{id:"closeup",name:"夏日特写",layoutHint:"大字 · 特写构图",variant:"apricot",defaultTitle:"一口青柚",defaultSubtitle:"细密气泡在舌尖散开",defaultBadge:"口感特写"},{id:"picnic",name:"周末野餐",layoutHint:"场景 · 轻松氛围",variant:"aqua",defaultTitle:"去野餐吧",defaultSubtitle:"把青柚气泡水装进野餐篮",defaultBadge:"周末限定"}],fs=[{id:"center",label:"居中聚焦",hint:"标题居中，产品在下方"},{id:"split",label:"左文右图",hint:"左侧文案，右侧产品"},{id:"stack",label:"上下分栏",hint:"上方标题，下方场景"}],yn=[{id:"citrus",label:"清新绿",swatch:"#c7da95"},{id:"apricot",label:"奶油杏",swatch:"#f1c98e"},{id:"aqua",label:"海盐蓝",swatch:"#a7d7d9"}],at=[{id:"handoff",label:"资料交接",hint:"确认可用资料"},{id:"frame",label:"内容框架",hint:"选择展示段落"},{id:"copy",label:"文案",hint:"调整标题正文"},{id:"layout",label:"分屏",hint:"选择卖点与色调"},{id:"preview",label:"预览",hint:"检查整页样例"}],Ir=[{id:"product",label:"产品资料",detail:"青柚气泡水 · 330 ml · 青柚风味气泡饮料",tag:"示例资料"},{id:"selling",label:"卖点清单",detail:"清新柚香 / 细密气泡 / 微苦回甘",tag:"示例卖点"},{id:"brand",label:"品牌表达规范",detail:"自然、克制，不夸大功效，不写绝对化用语",tag:"示例规范"},{id:"art",label:"画面样张",detail:"页内 CSS / SVG 自绘，不读取本地上传文件",tag:"页内自绘"}],In=[{id:"hero",label:"首屏主视觉",detail:"主标题 + 副标题 + 产品样张"},{id:"texture",label:"卖点分屏",detail:"青柚与气泡的短文案与图标"},{id:"spec",label:"规格说明",detail:"品名、净含量、类型与饮用建议"}],Sr=[{id:"citrus",label:"青柚清香"},{id:"bubble",label:"细密气泡"},{id:"ice",label:"冰镇更佳"}],Sn=[{id:"citrus",label:"清新绿"},{id:"aqua",label:"海盐蓝"},{id:"apricot",label:"奶油杏"}],Uc=[{label:"品名",value:"青柚气泡水（示例）"},{label:"净含量",value:"330 ml"},{label:"产品类型",value:"青柚风味气泡饮料"},{label:"饮用建议",value:"冰镇后饮用，开罐后请尽快饮用"}],Hc={heroTitle:"青柚一夏",heroSubtitle:"第一口微苦，第二口全是青柚香",textureTitle:"青柚与气泡",textureBody:"细密气泡沿着杯壁往上走，青柚的清香慢慢散开。",specTitle:"规格说明",specBody:"青柚风味气泡饮料 · 330 ml · 建议冰镇饮用"},qc="6 月 15 日至 21 日",Et=[{id:"mon",short:"周一",label:"周一",date:15},{id:"tue",short:"周二",label:"周二",date:16},{id:"wed",short:"周三",label:"周三",date:17},{id:"thu",short:"周四",label:"周四",date:18},{id:"fri",short:"周五",label:"周五",date:19},{id:"sat",short:"周六",label:"周六",date:20},{id:"sun",short:"周日",label:"周日",date:21}],aa=[{id:"mon-warmup",dayId:"mon",time:"09:30",kind:"新品预告",title:"办公桌上的青柚香",defaultCopy:"今天的办公桌多了一点青柚香。下午三点，给自己开一罐清爽。",variant:"citrus"},{id:"wed-scene",dayId:"wed",time:"14:00",kind:"场景分享",title:"午后加冰时刻",defaultCopy:"一杯加冰青柚，配一段午后休息。微苦之后，是细细的气泡和回甘。",variant:"apricot"},{id:"fri-engage",dayId:"fri",time:"17:30",kind:"周末互动",title:"野餐篮里带什么",defaultCopy:"周末去野餐，篮子里一定要带什么？评论区聊聊你的清单。",variant:"aqua"}],ms=[{id:"linwan",label:"林晚 · 品牌内容顾问"},{id:"unselected",label:"未选择人设卡"}],Ln=[{id:"seed",label:"新品种草"},{id:"scene",label:"场景教育"},{id:"engage",label:"互动升温"}],hs=[{id:"three",label:"每周三条",target:3},{id:"five",label:"每周五条",target:5}],$c="主打午后加冰场景，语气轻松克制，不写功效承诺。",Cn=["嗨，欢迎来到今天的运营分享。","","青柚气泡水上市啦！真实青柚汁搭配细密气泡，入口清爽，微苦回甘。","","午后加冰，或者通勤随身带一罐，给忙碌的下午留一点轻松时刻。"].join(`
`),ba={mode:"primary",voiceId:"lingxin",tone:"自然",rate:1,volume:50,pitch:1},Gc=[{id:"primary",name:"初级配音",desc:"整篇直出 · 快速试听"},{id:"advanced",name:"高级配音",desc:"拆段停顿 · 精细调节"}],Co=[{id:"mine",name:"我的主播音",tag:"我的音色 · 示例"},{id:"lingxin",name:"龙安灵心（女声）",tag:"知识分享 · 清晰亲和"},{id:"huan",name:"龙安欢",tag:"教程课程 · 活泼明亮"},{id:"lufeng",name:"龙安陆风（男声）",tag:"商业口播 · 沉稳有力"},{id:"lingxi",name:"龙安灵犀",tag:"故事讲述 · 细腻舒缓"}],Vc=["自然","热情","沉稳","亲切","开心轻松"],Wc=[{id:"autoSplit",label:"AI 自动拆段"},{id:"stress",label:"标注重音"},{id:"pause",label:"插入停顿"}],Ye={rate:{min:.5,max:2,step:.1,unit:"×",label:"语速"},volume:{min:0,max:100,step:1,unit:"",label:"音量"},pitch:{min:.5,max:2,step:.1,unit:"×",label:"音调"}},bt=[{id:"look",label:"选形象",hint:"挑一个口播数字形象",badge:"第 1 步"},{id:"voice",label:"配声音",hint:"选择示例音色与语速",badge:"第 2 步"},{id:"script",label:"写口播",hint:"调整文稿与画面比例",badge:"第 3 步"},{id:"check",label:"查口型",hint:"检查配置后再预览",badge:"第 4 步"}],Fo=[{id:"guide",name:"夏日讲解员",tag:"清爽 · 元气口播",hair:"bob",palette:"citrus",hairColor:"#4b332a",topColor:"#f3f7e6",pinColor:"#f27b2c"},{id:"clerk",name:"清新店员",tag:"亲切 · 产品介绍",hair:"pony",palette:"peach",hairColor:"#6a4230",topColor:"#fff1e6",pinColor:"#d95a4e"},{id:"owner",name:"品牌主理人",tag:"沉稳 · 品牌故事",hair:"short",palette:"aqua",hairColor:"#2f3c44",topColor:"#e7f4f4",pinColor:"#2e7f86"}],No=[{id:"lingxin",name:"龙安灵心（女声）",tag:"自然亲切 · 示例音色"},{id:"lufeng",name:"龙安陆风（男声）",tag:"沉稳清晰 · 示例音色"},{id:"huan",name:"龙安欢",tag:"明快活泼 · 示例音色"},{id:"lingxi",name:"龙安灵犀",tag:"细腻舒缓 · 示例音色"}],Mo=[{id:"portrait",label:"9 : 16 竖屏",hint:"短视频与故事"},{id:"wide",label:"16 : 9 横屏",hint:"课程与直播回放"},{id:"square",label:"1 : 1 方图",hint:"信息流与朋友圈"}],Fn=[{id:"morning",label:"青柚清晨",palette:"citrus"},{id:"cream",label:"奶油午后",palette:"apricot"},{id:"soda",label:"海盐气泡",palette:"aqua"}],Xc=["大家好，今天想跟你分享一杯清爽的夏日饮品。","","青柚气泡水，入口微苦，回甘清爽。","","午后加冰刚刚好，给忙碌的下午留一点轻松时刻。"].join(`
`),jo=[{id:"chrome",label:"Chrome",mark:"C",color:"#4b8bf4",url:"chrome://extensions",folder:"zhiyuan-chrome"},{id:"edge",label:"Edge",mark:"E",color:"#12a594",url:"edge://extensions",folder:"zhiyuan-edge"},{id:"firefox",label:"Firefox",mark:"F",color:"#f97316",url:"about:debugging#/runtime/this-firefox",folder:"zhiyuan-firefox"},{id:"qq",label:"QQ 浏览器",mark:"Q",color:"#2563eb",url:"qqbrowser://extensions",folder:"zhiyuan-qq"}],Lr=[{id:"xiaohongshu",label:"小红书",detail:"图文笔记与视频素材"},{id:"douyin",label:"抖音",detail:"短视频与口播参考"},{id:"bilibili",label:"B 站",detail:"长视频与专栏内容"},{id:"wechat",label:"公众号",detail:"图文正文与配图"}],Kc=["小红书","抖音","B 站","公众号"],Cr=["打开小红书 / 抖音页面","点击工具栏里的「知源」","选素材一键入库"],Qc="本机素材库 / 夏日饮品";function Fr(e){return e==="all"?Ja:Ja.filter(a=>a.category===e)}function Yc(e,a){return e.find(t=>t.id===a)??e[0]??Ja[0]}function Qp(e){return Lo.find(a=>a.value===e)?.label??Lo[0].label}function Yp(e,a,t,s){let o=a.trim()||e.defaultProject,n=s.trim()||e.defaultRequirement;return[`> 引用面板《${e.name}》｜${e.fields.join("、")}`,`- 目标项目：${o}`,`- 交付形式：${Qp(t)}`,`- 本次要求：${n}`].join(`
`)}function Zc(e,a,t,s,o){let n=Yp(a,t,s,o);if(e.includes(n))return{draft:e,added:!1};let i=e.replace(/\s+$/u,"");return{draft:i?`${i}

${n}
`:`${n}
`,added:!0}}function _a(e,a){return{...e,[a]:!e[a]}}function gs(e){return Array.from(String(e??"").replace(/\s+/gu,"")).length}function Ao(e,a){let t=gs(e);if(!t)return 0;let s=Number.isFinite(a)&&a>0?a:1;return Math.max(1,Math.round(t/4.2/s))}function To(e){let a=Math.max(0,Math.round(Number.isFinite(e)?e:0)),t=Math.floor(a/60),s=a%60;return`${t}:${String(s).padStart(2,"0")}`}function bs(e,a,t){return!(t>a)||!Number.isFinite(e)?0:Math.max(0,Math.min(100,Math.round((e-a)/(t-a)*100)))}function Ze(e){return`${(Number.isFinite(e)?e:1).toFixed(1)}×`}function Jc(e){return Co.find(a=>a.id===e)??Co[1]}function eu(e){return String(e??"").replace(/\r\n?/gu,`
`).split(`
`).map(a=>{let t=a.replace(/^[ \t\u3000]+/u,"");return t?a.startsWith("　　")?a:`　　${t}`:""}).join(`
`)}function au(e){return String(e??"").replace(/\r\n?/gu,`
`).split(`
`).map(a=>a.replace(/[ \t\u3000]+$/u,"")).join(`
`).replace(/\n{3,}/gu,`

`).replace(/^\n+/u,"").replace(/\n+$/u,"")}function zt(e){return Et.find(a=>a.id===e)??Et[0]}function Nr(e,a){return a==="all"?e:e.filter(t=>t.dayId===a)}function tu(e){let a={mon:0,tue:0,wed:0,thu:0,fri:0,sat:0,sun:0};for(let t of e)a[t.dayId]+=1;return a}function su(e,a){return e.find(t=>t.id===a)??e[0]??null}function Nn(e){return ms.find(a=>a.id===e)?.label??ms[0].label}function Zp(e,a,t){return[`> 朋友圈排期｜${zt(e.dayId).label} ${e.time} · ${e.kind}`,a.trim()||e.defaultCopy,`- 示例人设：${Nn(t)}`].join(`
`)}function ou(e,a,t,s){let o=Zp(a,t,s);if(e.includes(o))return{draft:e,added:!1};let n=e.replace(/\s+$/u,"");return{draft:n?`${n}

${o}
`:`${o}
`,added:!0}}function nu(e){let a=e.lookId.trim(),t=e.voiceId.trim(),s=gs(e.script),o=To(Ao(e.script,e.rate));return[{id:"look",label:"数字形象",detail:a?`已选示例形象（${a}）`:"尚未选择示例形象",state:a?"ok":"attention"},{id:"voice",label:"示例配音",detail:t?`已选示例音色（${t}），语速 ${Ze(e.rate)}`:"尚未选择示例音色",state:t?"ok":"attention"},{id:"script",label:"口播文稿",detail:s>=12?`${s} 字 · 预计约 ${o}`:"文稿过短，建议至少写满一句口播",state:s>=12?"ok":"attention"},{id:"lip",label:"口型预览",detail:e.checked?"页内检查已完成，未合成视频、未调用模型":"待预览：仅检查配置，不生成画面",state:e.checked?"ok":"pending"}]}function ru(e){return String(e??"").split(/\r?\n/u).map(t=>t.trim()).find(Boolean)??""}function Mn(e){return jo.find(a=>a.id===e)??jo[0]}function iu(e){let a=Mn(e),t=a.id==="firefox";return[{title:"下载并解压知源安装包",badge:"约 20 秒",desc:`点击左侧「获取知源安装包」，选择 ${a.label} 版本下载后，解压到固定的文件夹。`},{title:"打开浏览器扩展管理页",badge:"地址栏输入",desc:t?"在地址栏输入下面的地址并回车，进入临时附加组件调试页。":"在地址栏输入下面的地址并回车，进入扩展程序管理页。"},{title:"开启「开发者模式」",badge:"1 个开关",desc:t?"在调试页顶部确认允许临时载入附加组件；首次使用请勾选已了解提示。":"在扩展管理页的右上角打开「开发者模式」开关，页面会出现加载按钮。"},{title:t?"临时载入附加组件并固定":"加载已解压的扩展程序并固定",badge:"完成示例",desc:t?`点击「临时载入附加组件」，选中 ${a.folder}/manifest.json；再把知源固定到工具栏。重启浏览器后需重新载入。`:`点击「加载已解压的扩展程序」，选中 ${a.folder} 文件夹；再把知源固定到工具栏，打开小红书或抖音就能采集。`}]}function Mr(e){return`zhiyuan-${Mn(e).id}-v3.7.9.zip`}function du(e,a=4){return Number.isFinite(e)?Math.max(0,Math.min(Math.max(0,a-1),Math.round(e))):0}function lu(e,a){let t=e.length,s=e.filter(i=>a[i.id]).length,o=e.filter(i=>a[i.id]).map(i=>i.label),n=s===0?`尚未选择站点（0 / ${t}）`:`已选 ${s} / ${t} 个站点：${o.join("、")}（仅页内示意）`;return{granted:s,total:t,label:n}}var jn=require("react");var Fe=require("react/jsx-runtime");function $e(e,a="本页为离线样例：所有切换只发生在当前页内存中，不发送、不生成、不写入真实数据。"){let[t,s]=(0,jn.useState)({tone:"info",text:a}),o=(0,jn.useCallback)((n,i="info")=>{s({tone:i,text:n}),e(n)},[e]);return{status:t,say:o}}function Ge({pageId:e,label:a,tagline:t,appearance:s,status:o,actions:n,children:i}){return(0,Fe.jsxs)("section",{className:"media-studios","data-media-studios-page":e,"data-media-studios-dark":s.dark?"true":"false","data-media-studios-glow":s.glow?"on":"off","aria-label":`${a} · UI 预览`,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/Shared.tsx:46:5:section",children:[(0,Fe.jsxs)("header",{className:"media-studios-top","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/Shared.tsx:53:7:header",children:[(0,Fe.jsxs)("div",{className:"media-studios-top-copy","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/Shared.tsx:54:9:div",children:[(0,Fe.jsxs)("span",{className:"media-studios-preview-pill","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/Shared.tsx:55:11:span",children:[(0,Fe.jsx)(ea,{size:12,"aria-hidden":"true"})," UI 预览 · 离线示例"]}),(0,Fe.jsx)("p",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/Shared.tsx:56:11:p",children:t})]}),n?(0,Fe.jsx)("div",{className:"media-studios-top-actions","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/Shared.tsx:58:20:div",children:n}):null]}),(0,Fe.jsxs)("div",{className:`media-studios-notice media-studios-notice--${o.tone}`,role:"status","aria-live":"polite","data-media-studios-notice":o.tone,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/Shared.tsx:60:7:div",children:[(0,Fe.jsx)(Me,{size:14,"aria-hidden":"true"}),(0,Fe.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/Shared.tsx:67:9:span",children:o.text})]}),i]})}function De({label:e,hint:a,children:t}){return(0,Fe.jsxs)("label",{className:"media-studios-field","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/Shared.tsx:84:5:label",children:[(0,Fe.jsxs)("span",{className:"media-studios-field-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/Shared.tsx:85:7:span",children:[(0,Fe.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/Shared.tsx:86:9:span",children:e}),a?(0,Fe.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/Shared.tsx:87:17:small",children:a}):null]}),t]})}function ze({icon:e,title:a,sub:t,extra:s}){return(0,Fe.jsxs)("div",{className:"media-studios-card-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/Shared.tsx:106:5:div",children:[(0,Fe.jsxs)("div",{className:"media-studios-card-head-main","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/Shared.tsx:107:7:div",children:[e?(0,Fe.jsx)("span",{className:"media-studios-card-ico","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/Shared.tsx:108:17:span",children:e}):null,(0,Fe.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/Shared.tsx:109:9:div",children:[(0,Fe.jsx)("h2",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/Shared.tsx:110:11:h2",children:a}),t?(0,Fe.jsx)("p",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/Shared.tsx:111:18:p",children:t}):null]})]}),s?(0,Fe.jsx)("div",{className:"media-studios-card-head-extra","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/Shared.tsx:114:16:div",children:s}):null]})}function Ne({children:e}){return(0,Fe.jsxs)("p",{className:"media-studios-guard-note","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/Shared.tsx:121:5:p",children:[(0,Fe.jsx)("span",{"aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/Shared.tsx:122:7:span",children:"✦"}),(0,Fe.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/Shared.tsx:123:7:span",children:e})]})}var re=require("react/jsx-runtime");function cu(e){let{status:a,say:t}=$e(e.notify),[s,o]=(0,ws.useState)("all"),[n,i]=(0,ws.useState)(Ja[0].id),[d,v]=(0,ws.useState)(Ja[0].defaultProject),[y,h]=(0,ws.useState)("editable-doc"),[k,L]=(0,ws.useState)(Ja[0].defaultRequirement),j=Fr(s),C=j.length>0?j:Ja,B=Yc(C,n),S=F=>{i(F.id),v(F.defaultProject),h("editable-doc"),L(F.defaultRequirement)},g=F=>{S(F),t(`已选择模板《${F.name}》，填写项已切换为它的示例默认值（仅页内）。`,"ok")},w=F=>{o(F);let c=Fr(F);t(`模板分类已切换为「${Pn[F]}」，当前共 ${c.length} 个示例模板（筛选仅在本页生效）。`,"info"),c.length>0&&!c.some(q=>q.id===B.id)&&S(c[0])},U=()=>{let F=Zc(e.draft,B,d,y,k);if(!F.added){t("共享草稿里已包含这份模板引用，未重复追加。","info");return}e.setDraft(F.draft),t(`已将《${B.name}》引用追加到共享草稿（仅本地草稿，不会派发任务或执行面板）。`,"ok")};return(0,re.jsx)(Ge,{pageId:"panels",label:"我的面板",tagline:"把常用做事方法收成可复用模板：先选一份模板，填写本次要求，再把引用写进共享草稿。",appearance:e.appearance,status:a,actions:(0,re.jsxs)("span",{className:"media-studios-count-pill","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PanelsPage.tsx:70:16:span",children:[C.length," 个示例模板"]}),children:(0,re.jsxs)("div",{className:"media-studios-layout","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PanelsPage.tsx:72:7:div",children:[(0,re.jsx)("div",{className:"media-studios-main","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PanelsPage.tsx:73:9:div",children:(0,re.jsxs)("section",{className:"media-studios-card","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PanelsPage.tsx:74:11:section",children:[(0,re.jsx)(ze,{icon:(0,re.jsx)(xa,{size:17}),title:"模板库",sub:"按分类筛选，再选择一份模板作为本次草稿的起点",extra:(0,re.jsx)(je,{ariaLabel:"模板分类",className:"media-studios-seg",value:s,options:_c.map(F=>({value:F,label:Pn[F],data:{"data-media-studios-seg":F}})),onChange:w})}),(0,re.jsx)("div",{className:"media-studios-template-grid",role:"group","aria-label":"示例模板列表","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PanelsPage.tsx:93:13:div",children:C.map(F=>{let c=F.id===B.id;return(0,re.jsxs)(R,{type:"button",className:"media-studios-template-card","aria-pressed":c,"data-media-studios-template":F.id,onClick:()=>g(F),children:[(0,re.jsxs)("span",{className:"media-studios-template-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PanelsPage.tsx:105:21:span",children:[(0,re.jsx)("span",{className:"media-studios-template-ico","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PanelsPage.tsx:106:23:span",children:(0,re.jsx)(da,{size:17})}),(0,re.jsx)("span",{className:"media-studios-tag","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PanelsPage.tsx:107:23:span",children:Pn[F.category]}),(0,re.jsx)("span",{className:"media-studios-template-check","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PanelsPage.tsx:108:23:span",children:c?(0,re.jsx)(Pe,{size:17}):(0,re.jsx)(Ae,{size:17})})]}),(0,re.jsx)("strong",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PanelsPage.tsx:112:21:strong",children:F.name}),(0,re.jsx)("span",{className:"media-studios-template-summary","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PanelsPage.tsx:113:21:span",children:F.summary}),(0,re.jsx)("span",{className:"media-studios-template-fields","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PanelsPage.tsx:114:21:span",children:F.fields.map(q=>(0,re.jsx)("em",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PanelsPage.tsx:115:55:em",children:q},q))}),(0,re.jsxs)("span",{className:"media-studios-template-foot","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PanelsPage.tsx:117:21:span",children:[F.steps.length," 个执行步骤 · 点击选择"]})]},F.id)})}),(0,re.jsx)(Ne,{children:"模板只提供思路与检查项，不会自动执行任务，也不会把样例当作已交付成果。"})]})}),(0,re.jsxs)("aside",{className:"media-studios-aside","aria-label":"填写并引用模板","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PanelsPage.tsx:126:9:aside",children:[(0,re.jsxs)("section",{className:"media-studios-card media-studios-card--soft","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PanelsPage.tsx:127:11:section",children:[(0,re.jsx)(ze,{icon:(0,re.jsx)(we,{size:17}),title:"引用这份模板",sub:`当前模板：${B.name}`}),(0,re.jsx)("ol",{className:"media-studios-step-list","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PanelsPage.tsx:133:13:ol",children:B.steps.map((F,c)=>(0,re.jsxs)("li",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PanelsPage.tsx:135:17:li",children:[(0,re.jsx)("span",{className:"media-studios-step-no","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PanelsPage.tsx:136:19:span",children:String(c+1).padStart(2,"0")}),(0,re.jsxs)("span",{className:"media-studios-step-copy","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PanelsPage.tsx:137:19:span",children:[(0,re.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PanelsPage.tsx:137:61:b",children:F.title}),(0,re.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PanelsPage.tsx:137:80:small",children:F.detail})]})]},F.title))}),(0,re.jsx)(De,{label:"目标项目",children:(0,re.jsx)(se,{className:"media-studios-input-shell",inputClassName:"media-studios-input",type:"text",value:d,maxLength:40,"aria-label":"目标项目",onChange:F=>v(F.target.value)})}),(0,re.jsx)(De,{label:"交付形式",hint:"只是草稿里的说明",children:(0,re.jsx)(je,{ariaLabel:"交付形式",className:"media-studios-seg",value:y,options:Lo.map(F=>({value:F.value,label:F.label,data:{"data-media-studios-seg":F.value}})),onChange:h})}),(0,re.jsx)(De,{label:"本次要求",hint:`${k.trim().length} 字`,children:(0,re.jsx)(ne,{className:"media-studios-textarea-shell",textareaClassName:"media-studios-textarea",rows:3,value:k,maxLength:160,"aria-label":"本次要求",onChange:F=>L(F.target.value)})}),(0,re.jsxs)(R,{type:"button",className:"media-studios-primary media-studios-btn-block","data-media-studios-action":"quote-template",onClick:U,children:[(0,re.jsx)(we,{size:15,"aria-hidden":"true"})," 引用模板到草稿"]}),(0,re.jsx)(Ne,{children:"只在共享草稿尾部追加引用，不覆盖已有内容，不发送请求。"})]}),(0,re.jsxs)("section",{className:"media-studios-card media-studios-card--draft","aria-label":"共享草稿预览","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PanelsPage.tsx:182:11:section",children:[(0,re.jsxs)("div",{className:"media-studios-draft-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PanelsPage.tsx:183:13:div",children:[(0,re.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PanelsPage.tsx:184:15:b",children:"共享草稿"}),(0,re.jsxs)("span",{className:"media-studios-muted","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PanelsPage.tsx:185:15:span",children:[e.draft.length," 字符 · 仅本地"]})]}),(0,re.jsx)("div",{className:"media-studios-draft-body","data-media-studios-draft-preview":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PanelsPage.tsx:187:13:div",children:e.draft?e.draft:"（共享草稿为空。点击「引用模板到草稿」后，模板引用会出现在这里，也会同步给右侧助手。）"})]})]})]})})}var Eo=require("react");var X=require("react/jsx-runtime"),Jp=Array.from({length:8},(e,a)=>a);function La({variant:e,title:a,subtitle:t,badge:s,ratio:o="portrait",composition:n="center",details:i,compact:d=!1}){let v=i?.bubbles??e==="aqua",y=i?.ice??(e==="aqua"||e==="peach"),h=i?.mint??(e==="citrus"||e==="berry");return(0,X.jsxs)("div",{className:["media-studios-art",`media-studios-art--${e}`,`media-studios-art--ratio-${o}`,`media-studios-art--comp-${n}`,d?"is-compact":""].filter(Boolean).join(" "),"data-media-studios-art":e,"data-media-studios-art-ratio":o,role:"img","aria-label":`${a||"未命名"} 样张（页内自绘，离线示例）`,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:34:5:div",children:[(0,X.jsx)("span",{className:"media-studios-art-glow","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:47:7:span"}),(0,X.jsx)("span",{className:"media-studios-art-ring","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:48:7:span"}),(0,X.jsxs)("div",{className:"media-studios-art-type","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:49:7:div",children:[s?(0,X.jsx)("span",{className:"media-studios-art-badge","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:50:18:span",children:s}):null,(0,X.jsx)("strong",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:51:9:strong",children:a||"未命名样张"}),t?(0,X.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:52:21:small",children:t}):null]}),(0,X.jsxs)("div",{className:"media-studios-art-stage","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:54:7:div",children:[(0,X.jsx)("span",{className:"media-studios-art-leaf media-studios-art-leaf--a","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:55:9:span"}),(0,X.jsx)("span",{className:"media-studios-art-leaf media-studios-art-leaf--b","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:56:9:span"}),(0,X.jsx)("span",{className:"media-studios-art-fruit","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:57:9:span",children:(0,X.jsxs)("svg",{viewBox:"0 0 200 200",focusable:"false","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:58:11:svg",children:[(0,X.jsx)("circle",{cx:"100",cy:"100",r:"96",fill:"var(--u06-fruit-rind)","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:59:13:circle"}),(0,X.jsx)("circle",{cx:"100",cy:"100",r:"85",fill:"var(--u06-fruit-pith)","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:60:13:circle"}),(0,X.jsx)("circle",{cx:"100",cy:"100",r:"77",fill:"var(--u06-fruit-deep)","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:61:13:circle"}),(0,X.jsx)("g",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:62:13:g",children:Jp.map(k=>(0,X.jsx)("path",{d:"M100 100 L100 34 A66 66 0 0 1 146.7 53.3 Z",fill:"var(--u06-fruit-flesh)",stroke:"var(--u06-fruit-pith)",strokeWidth:"3",strokeLinejoin:"round",transform:`rotate(${k*45} 100 100)`,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:64:17:path"},k))}),(0,X.jsx)("circle",{cx:"100",cy:"100",r:"10",fill:"var(--u06-fruit-pith)","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:75:13:circle"}),(0,X.jsx)("circle",{cx:"100",cy:"100",r:"4",fill:"var(--u06-fruit-deep)","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:76:13:circle"}),(0,X.jsx)("path",{d:"M70 58 A58 58 0 0 1 118 42",fill:"none",stroke:"rgba(255,255,255,.55)",strokeWidth:"5",strokeLinecap:"round","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:77:13:path"}),(0,X.jsx)("circle",{cx:"76",cy:"72",r:"3",fill:"rgba(255,255,255,.65)","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:78:13:circle"}),(0,X.jsx)("circle",{cx:"126",cy:"132",r:"2.4",fill:"rgba(255,255,255,.5)","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:79:13:circle"})]})}),(0,X.jsxs)("span",{className:"media-studios-art-can","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:82:9:span",children:[(0,X.jsx)("span",{className:"media-studios-art-can-lid","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:83:11:span"}),(0,X.jsxs)("span",{className:"media-studios-art-can-label","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:84:11:span",children:[(0,X.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:85:13:b",children:"青柚"}),(0,X.jsx)("i",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:86:13:i",children:"气泡水"}),(0,X.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:87:13:small",children:"330 ml"})]})]}),y?(0,X.jsxs)("span",{className:"media-studios-art-ice","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:91:11:span",children:[(0,X.jsx)("i",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:92:13:i"}),(0,X.jsx)("i",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:92:18:i"}),(0,X.jsx)("i",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:92:23:i"})]}):null,v?(0,X.jsxs)("span",{className:"media-studios-art-bubbles","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:96:11:span",children:[(0,X.jsx)("i",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:97:13:i"}),(0,X.jsx)("i",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:97:18:i"}),(0,X.jsx)("i",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:97:23:i"}),(0,X.jsx)("i",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:97:28:i"}),(0,X.jsx)("i",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:97:33:i"}),(0,X.jsx)("i",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:97:38:i"})]}):null,h?(0,X.jsxs)("span",{className:"media-studios-art-mint","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:101:11:span",children:[(0,X.jsx)("i",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:102:13:i"}),(0,X.jsx)("i",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:102:18:i"})]}):null]}),(0,X.jsx)("span",{className:"media-studios-art-sheen","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:106:7:span"}),(0,X.jsx)("span",{className:"media-studios-art-foot","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:107:7:span",children:"UI 预览 · 页内自绘样张"})]})}function jr({look:e}){let a={"--u06-avatar-hair":e.hairColor,"--u06-avatar-top":e.topColor,"--u06-avatar-pin":e.pinColor};return(0,X.jsxs)("svg",{className:`media-studios-avatar media-studios-avatar--${e.hair} media-studios-avatar--pal-${e.palette}`,style:a,viewBox:"0 0 200 260",role:"img","aria-label":`${e.name} 示例形象（SVG 自绘，非真人照片）`,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:119:5:svg",children:[(0,X.jsx)("circle",{cx:"100",cy:"118",r:"94",fill:"rgba(255,255,255,.22)","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:126:7:circle"}),(0,X.jsx)("circle",{cx:"162",cy:"44",r:"22",fill:"rgba(255,255,255,.2)","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:127:7:circle"}),(0,X.jsx)("circle",{cx:"28",cy:"78",r:"10",fill:"rgba(255,255,255,.18)","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:128:7:circle"}),e.hair==="pony"?(0,X.jsx)("circle",{cx:"100",cy:"48",r:"19",fill:"var(--u06-avatar-hair)","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:129:31:circle"}):null,e.hair==="bob"?(0,X.jsx)("path",{d:"M48 112 C44 58 156 58 152 112 L152 168 C152 186 138 192 130 178 L132 120 C120 104 80 104 68 120 L70 178 C62 192 48 186 48 168 Z",fill:"var(--u06-avatar-hair)","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:131:9:path"}):null,e.hair==="pony"?(0,X.jsx)("path",{d:"M56 112 C52 64 148 64 144 112 L146 154 C140 142 138 124 134 112 C122 102 78 102 66 112 C62 124 60 142 54 154 Z",fill:"var(--u06-avatar-hair)","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:134:9:path"}):null,e.hair==="short"?(0,X.jsx)("path",{d:"M55 110 C50 64 146 58 146 108 C140 94 130 84 114 80 C92 84 70 90 55 110 Z",fill:"var(--u06-avatar-hair)","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:137:9:path"}):null,(0,X.jsx)("path",{d:"M32 260 C34 222 54 202 78 194 L122 194 C146 202 166 222 168 260 Z",fill:"var(--u06-avatar-top)","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:139:7:path"}),(0,X.jsx)("path",{d:"M78 194 L100 224 L122 194 L112 190 L100 208 L88 190 Z",fill:"#fffdf8","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:140:7:path"}),(0,X.jsx)("path",{d:"M100 224 L100 260",stroke:"rgba(45,60,50,.14)",strokeWidth:"2","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:141:7:path"}),(0,X.jsx)("circle",{cx:"100",cy:"240",r:"3.2",fill:"var(--u06-avatar-pin)","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:142:7:circle"}),(0,X.jsx)("rect",{x:"88",y:"160",width:"24",height:"36",rx:"11",fill:"#f2c4a6","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:143:7:rect"}),(0,X.jsx)("ellipse",{cx:"55",cy:"121",rx:"8",ry:"10",fill:"#f7d2ba","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:144:7:ellipse"}),(0,X.jsx)("ellipse",{cx:"145",cy:"121",rx:"8",ry:"10",fill:"#f7d2ba","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:145:7:ellipse"}),(0,X.jsx)("ellipse",{cx:"100",cy:"116",rx:"43",ry:"48",fill:"#ffe2cf","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:146:7:ellipse"}),e.hair==="bob"?(0,X.jsx)("path",{d:"M58 108 C58 66 142 66 142 108 C132 92 116 84 100 90 C84 82 68 90 58 108 Z",fill:"var(--u06-avatar-hair)","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:148:9:path"}):null,e.hair==="pony"?(0,X.jsx)("path",{d:"M57 108 C60 74 136 64 144 106 C132 90 112 86 94 92 C80 88 68 94 57 108 Z",fill:"var(--u06-avatar-hair)","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:151:9:path"}):null,e.hair==="short"?(0,X.jsx)("path",{d:"M57 108 C60 70 142 64 145 106 C130 88 108 82 88 88 C74 90 64 96 57 108 Z",fill:"var(--u06-avatar-hair)","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:154:9:path"}):null,(0,X.jsx)("path",{d:"M77 116 q8 -7 16 0",stroke:"#3c2a23",strokeWidth:"3.4",fill:"none",strokeLinecap:"round","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:156:7:path"}),(0,X.jsx)("path",{d:"M107 116 q8 -7 16 0",stroke:"#3c2a23",strokeWidth:"3.4",fill:"none",strokeLinecap:"round","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:157:7:path"}),(0,X.jsx)("path",{d:"M76 103 q8 -4 16 -1",stroke:"#6b4a3a",strokeWidth:"2",fill:"none",strokeLinecap:"round",opacity:".55","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:158:7:path"}),(0,X.jsx)("path",{d:"M108 102 q8 -3 16 1",stroke:"#6b4a3a",strokeWidth:"2",fill:"none",strokeLinecap:"round",opacity:".55","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:159:7:path"}),(0,X.jsx)("path",{d:"M100 122 q-2 4 1 6",stroke:"#e0a58b",strokeWidth:"2",fill:"none",strokeLinecap:"round","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:160:7:path"}),(0,X.jsx)("path",{d:"M88 140 q12 10 24 0",stroke:"#c25d4d",strokeWidth:"3",fill:"none",strokeLinecap:"round","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:161:7:path"}),(0,X.jsx)("ellipse",{cx:"72",cy:"133",rx:"9",ry:"5",fill:"#ff9f94",opacity:".4","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:162:7:ellipse"}),(0,X.jsx)("ellipse",{cx:"128",cy:"133",rx:"9",ry:"5",fill:"#ff9f94",opacity:".4","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:163:7:ellipse"}),(0,X.jsx)("circle",{cx:"55",cy:"138",r:"3.2",fill:"var(--u06-avatar-pin)","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:164:7:circle"}),(0,X.jsx)("circle",{cx:"145",cy:"138",r:"3.2",fill:"var(--u06-avatar-pin)","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:165:7:circle"}),(0,X.jsxs)("g",{transform:"translate(132 216) rotate(18)","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:166:7:g",children:[(0,X.jsx)("path",{d:"M0 0 C12 -12 26 -10 30 0 C18 10 6 10 0 0 Z",fill:"var(--u06-avatar-pin)","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:167:9:path"}),(0,X.jsx)("path",{d:"M2 0 L24 0",stroke:"rgba(255,255,255,.55)",strokeWidth:"1.6",strokeLinecap:"round","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/art.tsx:168:9:path"})]})]})}var fe=require("react/jsx-runtime");function ef(){return Object.fromEntries(et.map(e=>[e.id,{title:e.defaultTitle,subtitle:e.defaultSubtitle}]))}function af(){return Object.fromEntries(et.map(e=>[e.id,{...e.defaultDetails}]))}function uu(e){let{status:a,say:t}=$e(e.notify),[s,o]=(0,Eo.useState)(et[0].id),[n,i]=(0,Eo.useState)("portrait"),[d,v]=(0,Eo.useState)(ef),[y,h]=(0,Eo.useState)(af),k=et.find(w=>w.id===s)??et[0],L=d[k.id]??{title:k.defaultTitle,subtitle:k.defaultSubtitle},j=y[k.id]??k.defaultDetails,C=w=>{let U=et.find(F=>F.id===w)??et[0];o(U.id),t(`已切换为「${U.name}」样张，画面设置同步为该样例（仅页内切换，不会生成图片）。`,"ok")},B=(w,U)=>{v(F=>({...F,[k.id]:{title:w==="title"?U:L.title,subtitle:w==="subtitle"?U:L.subtitle}}))},S=w=>{let U=!j[w];h(c=>({...c,[k.id]:_a(c[k.id]??k.defaultDetails,w)}));let F=yr.find(c=>c.id===w)?.label??w;t(`已${U?"开启":"关闭"}「${F}」画面细节，样张即时更新（仅页内 CSS/SVG，不生成图片）。`,"info")},g=()=>{t(`UI 预览：正在查看「${k.name}」样张（${Oa.find(w=>w.value===n)?.label??n}）。画面由页内自绘，未调用生图模型、未上传商品图。`,"ok")};return(0,fe.jsx)(Ge,{pageId:"product-images",label:"产品细节图",tagline:"挑选需要的画面，检查标题、画幅与细节；样张全部由 CSS / SVG 在页内自绘，可直接试改文案。",appearance:e.appearance,status:a,actions:(0,fe.jsx)("span",{className:"media-studios-count-pill","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ProductImagesPage.tsx:74:16:span",children:"3 张示例画面"}),children:(0,fe.jsxs)("div",{className:"media-studios-layout","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ProductImagesPage.tsx:76:7:div",children:[(0,fe.jsx)("div",{className:"media-studios-main","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ProductImagesPage.tsx:77:9:div",children:(0,fe.jsxs)("section",{className:"media-studios-card","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ProductImagesPage.tsx:78:11:section",children:[(0,fe.jsx)(ze,{icon:(0,fe.jsx)(Os,{size:17}),title:"选择画面",sub:"点击样张切换当前选择；修改右侧设置后，所有示例画面会即时预览",extra:(0,fe.jsx)("span",{className:"media-studios-tag media-studios-tag--accent","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ProductImagesPage.tsx:83:22:span",children:"页内自绘"})}),(0,fe.jsx)("div",{className:"media-studios-art-grid media-studios-art-grid--3",role:"group","aria-label":"产品细节图样张","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ProductImagesPage.tsx:85:13:div",children:et.map(w=>{let U=w.id===k.id,F=d[w.id]??{title:w.defaultTitle,subtitle:w.defaultSubtitle};return(0,fe.jsxs)("article",{className:`media-studios-art-pick${U?" is-selected":""}`,"data-media-studios-image":w.id,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ProductImagesPage.tsx:90:19:article",children:[(0,fe.jsx)(La,{variant:w.variant,title:F.title,subtitle:F.subtitle,badge:w.badge,ratio:n,details:y[w.id]??w.defaultDetails}),(0,fe.jsx)(R,{type:"button",className:"media-studios-hit","aria-pressed":U,"aria-label":`选择${w.name}样张：${w.hint}`,onClick:()=>C(w.id)}),(0,fe.jsxs)("div",{className:"media-studios-art-pick-meta","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ProductImagesPage.tsx:110:21:div",children:[(0,fe.jsxs)("span",{className:"media-studios-art-pick-name","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ProductImagesPage.tsx:111:23:span",children:[U?(0,fe.jsx)(Pe,{size:15,"aria-hidden":"true"}):(0,fe.jsx)(Ae,{size:15,"aria-hidden":"true"}),(0,fe.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ProductImagesPage.tsx:113:25:b",children:w.name})]}),(0,fe.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ProductImagesPage.tsx:115:23:small",children:w.hint})]})]},w.id)})}),(0,fe.jsx)(Ne,{children:"示例排版：点击画面切换当前选择。样张不使用旧整页截图，也不读取或上传本机图片。"})]})}),(0,fe.jsx)("aside",{className:"media-studios-aside","aria-label":"画面设置","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ProductImagesPage.tsx:125:9:aside",children:(0,fe.jsxs)("section",{className:"media-studios-card media-studios-card--soft","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ProductImagesPage.tsx:126:11:section",children:[(0,fe.jsx)(ze,{icon:(0,fe.jsx)(we,{size:17}),title:"画面设置",sub:`当前选择：${k.name}`}),(0,fe.jsxs)("div",{className:"media-studios-summary-row","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ProductImagesPage.tsx:128:13:div",children:[(0,fe.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ProductImagesPage.tsx:129:15:span",children:"产品"}),(0,fe.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ProductImagesPage.tsx:130:15:b",children:"青柚气泡水（示例）"})]}),(0,fe.jsxs)("div",{className:"media-studios-summary-row","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ProductImagesPage.tsx:132:13:div",children:[(0,fe.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ProductImagesPage.tsx:133:15:span",children:"当前画面"}),(0,fe.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ProductImagesPage.tsx:134:15:b",children:k.name})]}),(0,fe.jsx)(De,{label:"画幅比例",hint:Oa.find(w=>w.value===n)?.hint,children:(0,fe.jsx)(je,{ariaLabel:"画幅比例",className:"media-studios-seg",value:n,options:Oa.map(w=>({value:w.value,label:w.label,data:{"data-media-studios-seg":w.value}})),onChange:w=>{i(w),t(`画幅已切换为「${Oa.find(U=>U.value===w)?.label}」，样张即时缩放（仅页内预览）。`,"info")}})}),(0,fe.jsx)(De,{label:"主标题",hint:`${L.title.length} / 14`,children:(0,fe.jsx)(se,{className:"media-studios-input-shell",inputClassName:"media-studios-input",type:"text",value:L.title,maxLength:14,"aria-label":"主标题",onChange:w=>B("title",w.target.value)})}),(0,fe.jsx)(De,{label:"副标题",hint:`${L.subtitle.length} / 22`,children:(0,fe.jsx)(se,{className:"media-studios-input-shell",inputClassName:"media-studios-input",type:"text",value:L.subtitle,maxLength:22,"aria-label":"副标题",onChange:w=>B("subtitle",w.target.value)})}),(0,fe.jsx)(De,{label:"画面细节",hint:"可多选，仅影响页内样张",children:(0,fe.jsx)("div",{className:"media-studios-chip-row",role:"group","aria-label":"画面细节","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ProductImagesPage.tsx:175:15:div",children:yr.map(w=>(0,fe.jsx)(R,{type:"button",className:"media-studios-chip","aria-pressed":!!j[w.id],"data-media-studios-detail":w.id,onClick:()=>S(w.id),children:w.label},w.id))})}),(0,fe.jsxs)(R,{type:"button",className:"media-studios-primary media-studios-btn-block",onClick:g,children:[(0,fe.jsx)(we,{size:15,"aria-hidden":"true"})," 预览当前画面"]}),(0,fe.jsx)(Ne,{children:"仅作构图与文案示例，不调用图片模型、不上传商品图、不标注为真实生成结果。"})]})})]})})}var zo=require("react");var pe=require("react/jsx-runtime");function tf(){return Object.fromEntries(ps.map(e=>[e.id,{title:e.defaultTitle,subtitle:e.defaultSubtitle,badge:e.defaultBadge}]))}function sf(e){return ps.find(a=>a.id===e)??ps[0]}function pu(e){let{status:a,say:t}=$e(e.notify),[s,o]=(0,zo.useState)(ps[0].id),[n,i]=(0,zo.useState)("portrait"),[d,v]=(0,zo.useState)(!0),[y,h]=(0,zo.useState)(tf),k=sf(s),L=y[k.id]??{title:k.defaultTitle,subtitle:k.defaultSubtitle,badge:k.defaultBadge},j=g=>{o(g.id),t(`已切换海报模板为「${g.name}」，主视觉与版式随之切换（仅页内预览）。`,"ok")},C=(g,w)=>{h(U=>({...U,[k.id]:{title:g==="title"?w:L.title,subtitle:g==="subtitle"?w:L.subtitle,badge:g==="badge"?w:L.badge}}))},B=()=>{h(g=>({...g,[k.id]:{title:k.defaultTitle,subtitle:k.defaultSubtitle,badge:k.defaultBadge}})),v(!0),t(`已恢复「${k.name}」的示例标题、副标题与角标（仅当前页）。`,"ok")},S=()=>{t(`UI 预览：已按「${k.name}」模板查看排版示例（${Oa.find(g=>g.value===n)?.label}）。不会导出图片或调用生图模型。`,"ok")};return(0,pe.jsx)(Ge,{pageId:"posters",label:"模板海报",tagline:"挑一个版式，再调整标题、角标和尺寸；每张海报样张都由页内 CSS / SVG 实时绘制。",appearance:e.appearance,status:a,actions:(0,pe.jsxs)(R,{type:"button",className:"media-studios-ghost-btn",onClick:B,children:[(0,pe.jsx)(Le,{size:14,"aria-hidden":"true"})," 恢复模板文案"]}),children:(0,pe.jsxs)("div",{className:"media-studios-layout","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PostersPage.tsx:85:7:div",children:[(0,pe.jsx)("div",{className:"media-studios-main","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PostersPage.tsx:86:9:div",children:(0,pe.jsxs)("section",{className:"media-studios-card media-studios-stage-card","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PostersPage.tsx:87:11:section",children:[(0,pe.jsx)(ze,{icon:(0,pe.jsx)(Qs,{size:17}),title:"海报预览",sub:`${k.name} · ${k.layoutHint}`,extra:(0,pe.jsx)("span",{className:"media-studios-tag media-studios-tag--accent","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PostersPage.tsx:92:22:span",children:"示例样张 · 非真实生成"})}),(0,pe.jsx)("div",{className:"media-studios-poster-stage","data-media-studios-poster-stage":k.id,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PostersPage.tsx:94:13:div",children:(0,pe.jsx)(La,{variant:k.variant,title:L.title,subtitle:L.subtitle,badge:d?L.badge:void 0,ratio:n})}),(0,pe.jsx)("div",{className:"media-studios-poster-thumbs",role:"group","aria-label":"选择海报模板","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PostersPage.tsx:103:13:div",children:ps.map(g=>{let w=g.id===k.id,U=y[g.id]??{title:g.defaultTitle,subtitle:g.defaultSubtitle,badge:g.defaultBadge};return(0,pe.jsxs)("article",{className:`media-studios-poster-thumb${w?" is-selected":""}`,"data-media-studios-poster-template":g.id,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PostersPage.tsx:112:19:article",children:[(0,pe.jsx)("div",{className:"media-studios-poster-thumb-art","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PostersPage.tsx:117:21:div",children:(0,pe.jsx)(La,{variant:g.variant,title:U.title,subtitle:U.subtitle,badge:U.badge,ratio:"portrait",compact:!0})}),(0,pe.jsxs)("span",{className:"media-studios-poster-thumb-label","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PostersPage.tsx:127:21:span",children:[w?(0,pe.jsx)(Pe,{size:14,"aria-hidden":"true"}):(0,pe.jsx)(Ae,{size:14,"aria-hidden":"true"}),(0,pe.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PostersPage.tsx:129:23:b",children:g.name})]}),(0,pe.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PostersPage.tsx:131:21:small",children:g.layoutHint}),(0,pe.jsx)(R,{type:"button",className:"media-studios-hit","aria-pressed":w,"aria-label":`选择海报模板：${g.name}`,onClick:()=>j(g)})]},g.id)})}),(0,pe.jsx)(Ne,{children:"示例排版：点击缩略图切换模板，修改右侧内容后大图即时更新。样张不使用旧截图。"})]})}),(0,pe.jsx)("aside",{className:"media-studios-aside","aria-label":"海报设置","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PostersPage.tsx:147:9:aside",children:(0,pe.jsxs)("section",{className:"media-studios-card media-studios-card--soft","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PostersPage.tsx:148:11:section",children:[(0,pe.jsx)(ze,{icon:(0,pe.jsx)(we,{size:17}),title:"海报设置",sub:"所有修改仅保存在当前页状态"}),(0,pe.jsxs)("div",{className:"media-studios-summary-row","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PostersPage.tsx:150:13:div",children:[(0,pe.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PostersPage.tsx:151:15:span",children:"当前模板"}),(0,pe.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PostersPage.tsx:152:15:b",children:k.name})]}),(0,pe.jsx)(De,{label:"主标题",hint:`${L.title.length} / 12`,children:(0,pe.jsx)(se,{className:"media-studios-input-shell",inputClassName:"media-studios-input",type:"text",value:L.title,maxLength:12,"aria-label":"海报主标题",onChange:g=>C("title",g.target.value)})}),(0,pe.jsx)(De,{label:"副标题",hint:`${L.subtitle.length} / 20`,children:(0,pe.jsx)(se,{className:"media-studios-input-shell",inputClassName:"media-studios-input",type:"text",value:L.subtitle,maxLength:20,"aria-label":"海报副标题",onChange:g=>C("subtitle",g.target.value)})}),(0,pe.jsx)(De,{label:"角标文案",hint:"可关闭显示",children:(0,pe.jsxs)("div",{className:"media-studios-inline-field","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PostersPage.tsx:177:15:div",children:[(0,pe.jsx)(se,{className:"media-studios-input-shell",inputClassName:"media-studios-input",type:"text",value:L.badge,maxLength:10,"aria-label":"角标文案",onChange:g=>C("badge",g.target.value)}),(0,pe.jsx)(R,{type:"button",className:"media-studios-chip","aria-pressed":d,onClick:()=>v(g=>!g),children:d?"显示中":"已隐藏"})]})}),(0,pe.jsx)(De,{label:"画幅尺寸",hint:Oa.find(g=>g.value===n)?.hint,children:(0,pe.jsx)(je,{ariaLabel:"海报画幅",className:"media-studios-seg",value:n,options:Oa.map(g=>({value:g.value,label:g.label,data:{"data-media-studios-seg":g.value}})),onChange:g=>{i(g),t(`海报画幅已切换为「${Oa.find(w=>w.value===g)?.label}」，仅改变页内预览比例。`,"info")}})}),(0,pe.jsxs)(R,{type:"button",className:"media-studios-primary media-studios-btn-block",onClick:S,children:[(0,pe.jsx)(we,{size:15,"aria-hidden":"true"})," 预览排版"]}),(0,pe.jsx)(Ne,{children:"示例文案与自绘样张仅供排版预览，不调用生图、不导出、不发布。"})]})})]})})}var xs=require("react");var oe=require("react/jsx-runtime");function of({layout:e}){let a=fs.find(t=>t.id===e)?.label??e;return(0,oe.jsxs)("div",{className:`media-studios-wire media-studios-wire--${e}`,role:"img","aria-label":`参考构图线框：${a}（仅布局示意，不含第三方原图）`,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PosterRemakePage.tsx:17:5:div",children:[(0,oe.jsx)("span",{className:"media-studios-wire-tag","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PosterRemakePage.tsx:22:7:span",children:"参考线框 · 仅示意"}),(0,oe.jsxs)("div",{className:"media-studios-wire-title","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PosterRemakePage.tsx:23:7:div",children:[(0,oe.jsx)("i",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PosterRemakePage.tsx:24:9:i"}),(0,oe.jsx)("i",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PosterRemakePage.tsx:24:14:i"})]}),(0,oe.jsxs)("div",{className:"media-studios-wire-visual","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PosterRemakePage.tsx:26:7:div",children:[(0,oe.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PosterRemakePage.tsx:27:9:span"}),(0,oe.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PosterRemakePage.tsx:27:17:span"}),(0,oe.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PosterRemakePage.tsx:27:25:span"})]}),(0,oe.jsxs)("div",{className:"media-studios-wire-lines","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PosterRemakePage.tsx:29:7:div",children:[(0,oe.jsx)("i",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PosterRemakePage.tsx:30:9:i"}),(0,oe.jsx)("i",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PosterRemakePage.tsx:30:14:i"}),(0,oe.jsx)("i",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PosterRemakePage.tsx:30:19:i"})]})]})}function fu(e){let{status:a,say:t}=$e(e.notify),[s,o]=(0,xs.useState)("center"),[n,i]=(0,xs.useState)("citrus"),[d,v]=(0,xs.useState)("青柚一夏"),[y,h]=(0,xs.useState)("清爽微苦 · 冰镇更好喝"),[k,L]=(0,xs.useState)("青柚气泡水"),j=fs.find(w=>w.id===s)??fs[0],C=yn.find(w=>w.id===n)??yn[0],B=()=>{o("center"),i("citrus"),v("青柚一夏"),h("清爽微苦 · 冰镇更好喝"),L("青柚气泡水"),t("已恢复示例参考构图与替换文案；参考线框由页内自绘，不读取本地文件。","ok")},S=()=>{t(`UI 预览：已按「${j.label}」构图和「${C.label}」色调查看换稿样张。仅换稿排版，不生成新图、不声称复刻真实海报。`,"ok")},g=()=>{o("center"),t("UI 预览：已选用页内示例参考构图（居中聚焦）。不打开文件选择器、不上传图片。","info")};return(0,oe.jsx)(Ge,{pageId:"poster-remake",label:"海报复刻",tagline:"对照参考构图，替换成自己的产品与文案；参考线框与换稿样张均在页内绘制，不导入真实第三方海报。",appearance:e.appearance,status:a,actions:(0,oe.jsxs)(oe.Fragment,{children:[(0,oe.jsxs)(R,{type:"button",className:"media-studios-ghost-btn",onClick:g,children:[(0,oe.jsx)(yt,{size:14,"aria-hidden":"true"})," 使用示例参考"]}),(0,oe.jsxs)(R,{type:"button",className:"media-studios-ghost-btn",onClick:B,children:[(0,oe.jsx)(Le,{size:14,"aria-hidden":"true"})," 恢复示例"]})]}),children:(0,oe.jsxs)("div",{className:"media-studios-layout","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PosterRemakePage.tsx:83:7:div",children:[(0,oe.jsx)("div",{className:"media-studios-main","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PosterRemakePage.tsx:84:9:div",children:(0,oe.jsxs)("section",{className:"media-studios-card","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PosterRemakePage.tsx:85:11:section",children:[(0,oe.jsx)(ze,{icon:(0,oe.jsx)(zs,{size:17}),title:"构图对照",sub:`参考线框：${j.label} · ${j.hint}`,extra:(0,oe.jsx)("span",{className:"media-studios-tag media-studios-tag--accent","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PosterRemakePage.tsx:90:22:span",children:"仅授权参考 · 不导入原图"})}),(0,oe.jsxs)("div",{className:"media-studios-remake-panels","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PosterRemakePage.tsx:92:13:div",children:[(0,oe.jsxs)("div",{className:"media-studios-remake-panel","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PosterRemakePage.tsx:93:15:div",children:[(0,oe.jsx)("span",{className:"media-studios-panel-label","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PosterRemakePage.tsx:94:17:span",children:"参考构图（示例线框）"}),(0,oe.jsx)("div",{className:"media-studios-remake-frame","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PosterRemakePage.tsx:95:17:div",children:(0,oe.jsx)(of,{layout:s})}),(0,oe.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PosterRemakePage.tsx:98:17:small",children:"只表达标题、画面与说明文字的位置关系，不含第三方原图。"})]}),(0,oe.jsxs)("div",{className:"media-studios-remake-panel","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PosterRemakePage.tsx:100:15:div",children:[(0,oe.jsx)("span",{className:"media-studios-panel-label","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PosterRemakePage.tsx:101:17:span",children:"换稿预览（页内自绘）"}),(0,oe.jsx)("div",{className:"media-studios-remake-frame","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PosterRemakePage.tsx:102:17:div",children:(0,oe.jsx)(La,{variant:n,title:d,subtitle:y,badge:k||"未命名产品",composition:s,ratio:"portrait"})}),(0,oe.jsxs)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PosterRemakePage.tsx:112:17:small",children:["替换为「",k||"未命名产品","」与当前标题，仅供构图对照预览。"]})]})]}),(0,oe.jsx)(Ne,{children:"请只使用已获得授权的参考图与产品素材；本页不提供真实上传、复刻或生成能力。"})]})}),(0,oe.jsx)("aside",{className:"media-studios-aside","aria-label":"换稿设置","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PosterRemakePage.tsx:119:9:aside",children:(0,oe.jsxs)("section",{className:"media-studios-card media-studios-card--soft","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PosterRemakePage.tsx:120:11:section",children:[(0,oe.jsx)(ze,{icon:(0,oe.jsx)(we,{size:17}),title:"换稿设置",sub:"调整后左右两侧即时联动"}),(0,oe.jsx)(De,{label:"参考构图",hint:j.hint,children:(0,oe.jsx)(je,{ariaLabel:"参考构图布局",className:"media-studios-seg",value:s,options:fs.map(w=>({value:w.id,label:w.label,data:{"data-media-studios-seg":w.id}})),onChange:w=>{o(w);let U=fs.find(F=>F.id===w);t(`参考构图已切换为「${U?.label}」：${U?.hint}（仅线框与页内样张联动）。`,"info")}})}),(0,oe.jsx)(De,{label:"色调",hint:`当前：${C.label}`,children:(0,oe.jsx)("div",{className:"media-studios-swatch-row",role:"group","aria-label":"换稿色调","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PosterRemakePage.tsx:140:15:div",children:yn.map(w=>(0,oe.jsxs)(R,{type:"button",className:"media-studios-swatch-btn","aria-pressed":n===w.id,"data-media-studios-palette":w.id,onClick:()=>{i(w.id),t(`换稿色调已切换为「${w.label}」（仅页内样张）。`,"info")},children:[(0,oe.jsx)("span",{className:"media-studios-swatch",style:{background:w.swatch},"aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/PosterRemakePage.tsx:153:21:span"}),w.label]},w.id))})}),(0,oe.jsx)(De,{label:"主标题",hint:`${d.length} / 12`,children:(0,oe.jsx)(se,{className:"media-studios-input-shell",inputClassName:"media-studios-input",type:"text",value:d,maxLength:12,"aria-label":"换稿主标题",onChange:w=>v(w.target.value)})}),(0,oe.jsx)(De,{label:"副标题",hint:`${y.length} / 22`,children:(0,oe.jsx)(se,{className:"media-studios-input-shell",inputClassName:"media-studios-input",type:"text",value:y,maxLength:22,"aria-label":"换稿副标题",onChange:w=>h(w.target.value)})}),(0,oe.jsx)(De,{label:"产品名",hint:"显示在样张角标",children:(0,oe.jsx)(se,{className:"media-studios-input-shell",inputClassName:"media-studios-input",type:"text",value:k,maxLength:10,"aria-label":"换稿产品名",onChange:w=>L(w.target.value)})}),(0,oe.jsxs)(R,{type:"button",className:"media-studios-primary media-studios-btn-block",onClick:S,children:[(0,oe.jsx)(we,{size:15,"aria-hidden":"true"})," 预览换稿"]}),(0,oe.jsx)(Ne,{children:"不读取本地上传，不调用生图模型，换稿样张仅作排版示意。"})]})})]})})}var Rt=require("react");var P=require("react/jsx-runtime");function nf(){return{product:!0,selling:!0,brand:!0,art:!0}}function rf(){return{hero:!0,texture:!0,spec:!0}}function df(){return{citrus:!0,bubble:!0,ice:!1}}function mu(e){let{status:a,say:t}=$e(e.notify),[s,o]=(0,Rt.useState)(0),[n,i]=(0,Rt.useState)(nf),[d,v]=(0,Rt.useState)(rf),[y,h]=(0,Rt.useState)(df),[k,L]=(0,Rt.useState)("citrus"),[j,C]=(0,Rt.useState)(()=>({...Hc})),B=at[s]??at[0],S=In.filter(N=>d[N.id]),g=Sn.find(N=>N.id===k)??Sn[0],w=Sr.filter(N=>y[N.id]),U=N=>{let u=Math.max(0,Math.min(at.length-1,N)),I=at[u];o(u),t(`已切换到第 ${u+1} 步「${I.label}」：${I.hint}（页内步骤切换，不保存到服务端）。`,"info")},F=(N,u)=>{C(I=>({...I,[N]:u}))},c=(N,u)=>{let I=!n[N];i(G=>_a(G,N)),t(`资料项「${u}」已${I?"加入":"移出"}本次示例范围（仅页内示意，不读取真实知识库）。`,"info")},q=(N,u)=>{let I=!d[N];v(G=>_a(G,N)),t(`内容段落「${u}」已${I?"开启":"关闭"}，右侧预览即时更新（仅页内）。`,"info")},de=()=>{t(`UI 预览：已按当前分屏查看整页样例，共开启 ${S.length} 段。所有画面由页内自绘，不调用模型、不导出图片、不上架。`,"ok")},ue=()=>{if(s>=at.length-1){de();return}U(s+1)};return(0,P.jsxs)(Ge,{pageId:"detail-page",label:"电商详情页",tagline:"资料交接 → 内容框架 → 文案 → 分屏 → 预览：每一步都在页内即时反映到右侧样例预览。",appearance:e.appearance,status:a,actions:(0,P.jsxs)("span",{className:"media-studios-count-pill","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:94:16:span",children:["第 ",s+1," / ",at.length," 步"]}),children:[(0,P.jsx)("ol",{className:"media-studios-stepper","aria-label":"电商详情页制作步骤","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:96:7:ol",children:at.map((N,u)=>(0,P.jsx)("li",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:98:11:li",children:(0,P.jsxs)(R,{type:"button",className:`media-studios-step-btn${u===s?" is-active":""}${u<s?" is-done":""}`,"aria-current":u===s?"step":void 0,"data-media-studios-detail-step":N.id,onClick:()=>U(u),children:[(0,P.jsx)("span",{className:"media-studios-step-num","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:106:15:span",children:u<s?(0,P.jsx)(Pe,{size:15}):u+1}),(0,P.jsxs)("span",{className:"media-studios-step-text","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:107:15:span",children:[(0,P.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:107:57:b",children:N.label}),(0,P.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:107:76:small",children:N.hint})]})]})},N.id))}),(0,P.jsxs)("div",{className:"media-studios-layout","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:113:7:div",children:[(0,P.jsx)("div",{className:"media-studios-main","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:114:9:div",children:(0,P.jsxs)("section",{className:"media-studios-card media-studios-detail-card","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:115:11:section",children:[(0,P.jsx)(ze,{icon:(0,P.jsx)(Us,{size:17}),title:`${String(s+1).padStart(2,"0")} · ${B.label}`,sub:B.hint,extra:(0,P.jsx)("span",{className:"media-studios-tag media-studios-tag--accent","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:120:22:span",children:"示例草稿 · 页内联动"})}),(0,P.jsxs)("div",{className:"media-studios-detail-panel",hidden:s!==0,"data-media-studios-detail-panel":"handoff","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:123:13:div",children:[(0,P.jsx)("p",{className:"media-studios-panel-lede","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:124:15:p",children:"勾选本次示例要带上的资料。它们只是页内示例条目，不读取知识库、不上传文件。"}),(0,P.jsx)("div",{className:"media-studios-source-list",role:"group","aria-label":"资料交接清单","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:125:15:div",children:Ir.map(N=>{let u=!!n[N.id];return(0,P.jsxs)(R,{type:"button",className:"media-studios-source-row","aria-pressed":u,"data-media-studios-source":N.id,onClick:()=>c(N.id,N.label),children:[(0,P.jsx)("span",{className:"media-studios-source-check","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:137:23:span",children:u?(0,P.jsx)(Pe,{size:17}):(0,P.jsx)(Ae,{size:17})}),(0,P.jsxs)("span",{className:"media-studios-source-copy","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:140:23:span",children:[(0,P.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:140:67:b",children:N.label}),(0,P.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:140:88:small",children:N.detail})]}),(0,P.jsx)("em",{className:"media-studios-tag","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:141:23:em",children:N.tag})]},N.id)})})]}),(0,P.jsxs)("div",{className:"media-studios-detail-panel",hidden:s!==1,"data-media-studios-detail-panel":"frame","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:148:13:div",children:[(0,P.jsx)("p",{className:"media-studios-panel-lede","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:149:15:p",children:"选择详情页要展示的段落。关闭的段落在右侧样例预览里会显示为空位，方便检查节奏。"}),(0,P.jsx)("div",{className:"media-studios-section-grid",role:"group","aria-label":"内容框架段落","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:150:15:div",children:In.map(N=>{let u=!!d[N.id];return(0,P.jsxs)(R,{type:"button",className:"media-studios-section-toggle","aria-pressed":u,"data-media-studios-section":N.id,onClick:()=>q(N.id,N.label),children:[(0,P.jsx)("span",{className:"media-studios-source-check","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:162:23:span",children:u?(0,P.jsx)(Pe,{size:17}):(0,P.jsx)(Ae,{size:17})}),(0,P.jsxs)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:165:23:span",children:[(0,P.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:165:29:b",children:N.label}),(0,P.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:165:51:small",children:N.detail})]})]},N.id)})}),(0,P.jsxs)("p",{className:"media-studios-panel-meta","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:170:15:p",children:["已开启 ",S.length," / ",In.length," 段 · 仅影响当前页预览"]})]}),(0,P.jsxs)("div",{className:"media-studios-detail-panel",hidden:s!==2,"data-media-studios-detail-panel":"copy","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:173:13:div",children:[(0,P.jsx)("p",{className:"media-studios-panel-lede","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:174:15:p",children:"调整标题与正文，右侧样例会即时更新。修改只保存在当前页，不会写入真实商品或稿件。"}),(0,P.jsxs)("div",{className:"media-studios-form-grid","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:175:15:div",children:[(0,P.jsxs)("label",{className:"media-studios-field","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:176:17:label",children:[(0,P.jsxs)("span",{className:"media-studios-field-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:177:19:span",children:[(0,P.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:177:62:span",children:"首屏主标题"}),(0,P.jsxs)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:177:80:small",children:[j.heroTitle.length," / 12"]})]}),(0,P.jsx)(se,{className:"media-studios-input-shell",inputClassName:"media-studios-input",type:"text",value:j.heroTitle,maxLength:12,"aria-label":"首屏主标题",onChange:N=>F("heroTitle",N.target.value)})]}),(0,P.jsxs)("label",{className:"media-studios-field","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:180:17:label",children:[(0,P.jsxs)("span",{className:"media-studios-field-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:181:19:span",children:[(0,P.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:181:62:span",children:"首屏副标题"}),(0,P.jsxs)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:181:80:small",children:[j.heroSubtitle.length," / 24"]})]}),(0,P.jsx)(se,{className:"media-studios-input-shell",inputClassName:"media-studios-input",type:"text",value:j.heroSubtitle,maxLength:24,"aria-label":"首屏副标题",onChange:N=>F("heroSubtitle",N.target.value)})]}),(0,P.jsxs)("label",{className:"media-studios-field","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:184:17:label",children:[(0,P.jsxs)("span",{className:"media-studios-field-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:185:19:span",children:[(0,P.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:185:62:span",children:"卖点分屏标题"}),(0,P.jsxs)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:185:81:small",children:[j.textureTitle.length," / 12"]})]}),(0,P.jsx)(se,{className:"media-studios-input-shell",inputClassName:"media-studios-input",type:"text",value:j.textureTitle,maxLength:12,"aria-label":"卖点分屏标题",onChange:N=>F("textureTitle",N.target.value)})]}),(0,P.jsxs)("label",{className:"media-studios-field","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:188:17:label",children:[(0,P.jsxs)("span",{className:"media-studios-field-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:189:19:span",children:[(0,P.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:189:62:span",children:"规格说明标题"}),(0,P.jsxs)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:189:81:small",children:[j.specTitle.length," / 12"]})]}),(0,P.jsx)(se,{className:"media-studios-input-shell",inputClassName:"media-studios-input",type:"text",value:j.specTitle,maxLength:12,"aria-label":"规格说明标题",onChange:N=>F("specTitle",N.target.value)})]}),(0,P.jsxs)("label",{className:"media-studios-field media-studios-field--wide","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:192:17:label",children:[(0,P.jsxs)("span",{className:"media-studios-field-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:193:19:span",children:[(0,P.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:193:62:span",children:"卖点分屏正文"}),(0,P.jsxs)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:193:81:small",children:[j.textureBody.length," / 60"]})]}),(0,P.jsx)(ne,{className:"media-studios-textarea-shell",textareaClassName:"media-studios-textarea",rows:2,value:j.textureBody,maxLength:60,"aria-label":"卖点分屏正文",onChange:N=>F("textureBody",N.target.value)})]}),(0,P.jsxs)("label",{className:"media-studios-field media-studios-field--wide","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:196:17:label",children:[(0,P.jsxs)("span",{className:"media-studios-field-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:197:19:span",children:[(0,P.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:197:62:span",children:"规格说明正文"}),(0,P.jsxs)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:197:81:small",children:[j.specBody.length," / 60"]})]}),(0,P.jsx)(ne,{className:"media-studios-textarea-shell",textareaClassName:"media-studios-textarea",rows:2,value:j.specBody,maxLength:60,"aria-label":"规格说明正文",onChange:N=>F("specBody",N.target.value)})]})]})]}),(0,P.jsxs)("div",{className:"media-studios-detail-panel",hidden:s!==3,"data-media-studios-detail-panel":"layout","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:203:13:div",children:[(0,P.jsx)("p",{className:"media-studios-panel-lede","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:204:15:p",children:"选择卖点图标与首屏色调，预览不同分屏气质。只是页内样式切换，不生成图片。"}),(0,P.jsxs)("div",{className:"media-studios-field","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:205:15:div",children:[(0,P.jsxs)("span",{className:"media-studios-field-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:206:17:span",children:[(0,P.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:206:60:span",children:"首屏色调"}),(0,P.jsxs)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:206:77:small",children:["当前：",g.label]})]}),(0,P.jsx)("div",{className:"media-studios-swatch-row",role:"group","aria-label":"详情页首屏色调","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:207:17:div",children:Sn.map(N=>(0,P.jsxs)(R,{type:"button",className:"media-studios-swatch-btn","aria-pressed":k===N.id,onClick:()=>{L(N.id),t(`详情页首屏色调已切换为「${N.label}」（仅页内预览）。`,"info")},children:[(0,P.jsx)("span",{className:"media-studios-swatch",style:{background:N.id==="citrus"?"#c7da95":N.id==="aqua"?"#a7d7d9":"#f1c98e"},"aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:219:23:span"}),N.label]},N.id))})]}),(0,P.jsxs)("div",{className:"media-studios-field","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:225:15:div",children:[(0,P.jsxs)("span",{className:"media-studios-field-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:226:17:span",children:[(0,P.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:226:60:span",children:"卖点分屏图标"}),(0,P.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:226:79:small",children:"可多选，仅作标签示意"})]}),(0,P.jsx)("div",{className:"media-studios-chip-row",role:"group","aria-label":"卖点分屏图标","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:227:17:div",children:Sr.map(N=>(0,P.jsx)(R,{type:"button",className:"media-studios-chip","aria-pressed":!!y[N.id],onClick:()=>{let u=!y[N.id];h(I=>_a(I,N.id)),t(`卖点标签「${N.label}」已${u?"显示":"隐藏"}在样例预览中（仅页内）。`,"info")},children:N.label},N.id))})]})]}),(0,P.jsxs)("div",{className:"media-studios-detail-panel",hidden:s!==4,"data-media-studios-detail-panel":"preview","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:247:13:div",children:[(0,P.jsx)("p",{className:"media-studios-panel-lede","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:248:15:p",children:"先核对本页配置，再查看右侧整页样例。该样例不是设计成稿，更不会上传或发布。"}),(0,P.jsxs)("ul",{className:"media-studios-detail-summary","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:249:15:ul",children:[(0,P.jsxs)("li",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:250:17:li",children:[(0,P.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:250:21:span",children:"内容段落"}),(0,P.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:250:38:b",children:S.length>0?S.map(N=>N.label).join("、"):"未开启任何段落"})]}),(0,P.jsxs)("li",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:251:17:li",children:[(0,P.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:251:21:span",children:"资料范围"}),(0,P.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:251:38:b",children:Ir.filter(N=>n[N.id]).map(N=>N.label).join("、")||"未选择任何资料"})]}),(0,P.jsxs)("li",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:252:17:li",children:[(0,P.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:252:21:span",children:"卖点标签"}),(0,P.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:252:38:b",children:w.length>0?w.map(N=>N.label).join("、"):"未选择卖点标签"})]}),(0,P.jsxs)("li",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:253:17:li",children:[(0,P.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:253:21:span",children:"首屏色调"}),(0,P.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:253:38:b",children:g.label})]}),(0,P.jsxs)("li",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:254:17:li",children:[(0,P.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:254:21:span",children:"当前状态"}),(0,P.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:254:38:b",children:"待预览（示例）"})]})]}),(0,P.jsxs)("div",{className:"media-studios-detail-actions","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:256:15:div",children:[(0,P.jsxs)(R,{type:"button",className:"media-studios-ghost-btn",onClick:()=>U(3),children:[(0,P.jsx)(ia,{size:14,"aria-hidden":"true"})," 回到分屏调整"]}),(0,P.jsxs)(R,{type:"button",className:"media-studios-primary",onClick:de,children:[(0,P.jsx)(we,{size:15,"aria-hidden":"true"})," 预览整页（仅提示）"]})]})]}),(0,P.jsxs)("div",{className:"media-studios-step-foot","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:266:13:div",children:[(0,P.jsxs)(R,{type:"button",className:"media-studios-ghost-btn",disabled:s===0,onClick:()=>U(s-1),children:[(0,P.jsx)(ia,{size:15,"aria-hidden":"true"})," 上一步"]}),(0,P.jsxs)(R,{type:"button",className:"media-studios-primary",onClick:ue,children:[s===at.length-1?"预览整页（仅提示）":"下一步"," ",(0,P.jsx)(Ke,{size:15,"aria-hidden":"true"})]})]}),(0,P.jsx)(Ne,{children:"全程仅页内预览：不接真实知识库、不上传商品图、不调用模型、不生成或上架详情页。"})]})}),(0,P.jsx)("aside",{className:"media-studios-aside","aria-label":"详情页实时样例预览","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:278:9:aside",children:(0,P.jsxs)("section",{className:"media-studios-card media-studios-card--soft","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:279:11:section",children:[(0,P.jsx)(ze,{icon:(0,P.jsx)(we,{size:17}),title:"实时样例预览",sub:"750 px 详情页 · 页内自绘",extra:(0,P.jsx)("span",{className:"media-studios-tag","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:284:22:span",children:"未定稿"})}),(0,P.jsxs)("div",{className:"media-studios-detail-preview","data-media-studios-detail-preview":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:286:13:div",children:[S.length===0?(0,P.jsx)("div",{className:"media-studios-empty","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:288:17:div",children:"全部段落已关闭。请在「内容框架」里至少开启一段，预览才会出现内容。"}):null,d.hero?(0,P.jsx)("div",{className:"media-studios-detail-hero","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:291:17:div",children:(0,P.jsx)(La,{variant:k,title:j.heroTitle,subtitle:j.heroSubtitle,badge:"首屏主视觉 · 样张",ratio:"banner",composition:"split"})}):null,d.texture?(0,P.jsxs)("section",{className:"media-studios-detail-block","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:303:17:section",children:[(0,P.jsx)("span",{className:"media-studios-detail-kicker","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:304:19:span",children:"02 · 卖点分屏"}),(0,P.jsx)("h3",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:305:19:h3",children:j.textureTitle}),(0,P.jsx)("p",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:306:19:p",children:j.textureBody}),w.length>0?(0,P.jsx)("div",{className:"media-studios-selling-row","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:308:21:div",children:w.map(N=>(0,P.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:309:52:span",children:N.label},N.id))}):(0,P.jsx)("p",{className:"media-studios-muted","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:312:21:p",children:"未选择卖点标签"})]}):null,d.spec?(0,P.jsxs)("section",{className:"media-studios-detail-block","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:317:17:section",children:[(0,P.jsx)("span",{className:"media-studios-detail-kicker","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:318:19:span",children:"03 · 规格说明"}),(0,P.jsx)("h3",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:319:19:h3",children:j.specTitle}),(0,P.jsx)("p",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:320:19:p",children:j.specBody}),(0,P.jsx)("dl",{className:"media-studios-spec-list","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:321:19:dl",children:Uc.map(N=>(0,P.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:323:23:div",children:[(0,P.jsx)("dt",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:323:44:dt",children:N.label}),(0,P.jsx)("dd",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DetailPage.tsx:323:64:dd",children:N.value})]},N.label))})]}):null]}),(0,P.jsx)(Ne,{children:"预览与配置均为示例，不导出图片、不生成页面、不上架。"})]})})]})]})}var wt=require("react");var Q=require("react/jsx-runtime");function lf(){return Object.fromEntries(aa.map(e=>[e.id,e.defaultCopy]))}function hu(e){let{status:a,say:t}=$e(e.notify),[s,o]=(0,wt.useState)("all"),[n,i]=(0,wt.useState)(aa[0].id),[d,v]=(0,wt.useState)(lf),[y,h]=(0,wt.useState)(ms[0].id),[k,L]=(0,wt.useState)("scene"),[j,C]=(0,wt.useState)("three"),[B,S]=(0,wt.useState)($c),g=Nr(aa,s),w=tu(aa),U=su(g,n),F=U?d[U.id]??U.defaultCopy:"",c=hs.find(m=>m.id===j)??hs[0],q=c.target-aa.length,de=Nn(y),ue=m=>{o(m);let ee=Nr(aa,m);if(ee.length>0&&i(ee[0].id),m==="all"){t(`已回到整周视图：本周共有 ${aa.length} 条示例排期。`,"info");return}let $=zt(m);ee.length===0?t(`${$.label}（6 月 ${$.date} 日）为留白日：暂无示例排期，可在右侧按节奏补充或查看整周。`,"info"):t(`已筛选${$.label}（6 月 ${$.date} 日）：${ee.length} 条示例排期，点击卡片可修改文案。`,"info")},N=m=>{let ee=aa.find(le=>le.id===m);if(!ee)return;i(ee.id);let $=zt(ee.dayId);t(`已选中${$.label} ${ee.time}「${ee.kind}」，可在右侧编辑示例文案。`,"info")},u=m=>{L(m),t(`本周目标已切换为「${Ln.find(ee=>ee.id===m)?.label}」（仅页内示例）。`,"info")},I=m=>{C(m);let ee=hs.find(le=>le.id===m)??hs[0],$=ee.target-aa.length;t($>0?`排期节奏已切换为「${ee.label}」：当前 ${aa.length} 条示例，还差 ${$} 条留白。`:`排期节奏已切换为「${ee.label}」：与当前示例条数一致（仅页内示意）。`,"info")},G=()=>{if(!U)return;let m=ou(e.draft,U,F,y);if(!m.added){t("共享草稿里已包含这条朋友圈排期引用，未重复追加。","info");return}e.setDraft(m.draft),t(`已将${zt(U.dayId).label} ${U.time} 的示例文案引用追加到共享草稿（仅本地草稿，不会发布）。`,"ok")},te=()=>{t(`UI 预览：本周（${qc}）共 ${aa.length} 条示例排期；节奏「${c.label}」，目标「${Ln.find(m=>m.id===k)?.label}」，人设「${de}」。不会发布到朋友圈或写入真实排期。`,"ok")};return(0,Q.jsx)(Ge,{pageId:"moments",label:"朋友圈运营",tagline:"用周日历安排一周的朋友圈主题与草稿：按天筛选、调整文案，再把选中的排期引用到共享草稿。",appearance:e.appearance,status:a,actions:(0,Q.jsxs)("span",{className:"media-studios-count-pill","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/MomentsPage.tsx:118:16:span",children:["本周示例 ",aa.length," 条"]}),children:(0,Q.jsxs)("div",{className:"media-studios-layout","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/MomentsPage.tsx:120:7:div",children:[(0,Q.jsx)("div",{className:"media-studios-main","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/MomentsPage.tsx:121:9:div",children:(0,Q.jsxs)("section",{className:"media-studios-card","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/MomentsPage.tsx:122:11:section",children:[(0,Q.jsx)(ze,{icon:(0,Q.jsx)(Fs,{size:17}),title:"本周发布计划",sub:`6 月 15 日至 21 日 · ${Et[0].label}到${Et[6].label} · 示例排期`,extra:(0,Q.jsx)(R,{type:"button",className:"media-studios-chip","aria-pressed":s==="all","data-media-studios-day":"all",onClick:()=>ue("all"),children:"查看整周"})}),(0,Q.jsx)("div",{className:"media-studios-week",role:"group","aria-label":"本周周日历（6 月 15 日至 21 日）","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/MomentsPage.tsx:139:13:div",children:Et.map(m=>{let ee=w[m.id]??0,$=s===m.id;return(0,Q.jsxs)(R,{type:"button",className:"media-studios-day","aria-pressed":$,"aria-label":`${m.label} 6 月 ${m.date} 日，${ee>0?`${ee} 条示例排期`:"留白"}`,"data-media-studios-day":m.id,onClick:()=>ue(m.id),children:[(0,Q.jsx)("span",{className:"media-studios-day-name","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/MomentsPage.tsx:153:21:span",children:m.short}),(0,Q.jsx)("span",{className:"media-studios-day-date","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/MomentsPage.tsx:154:21:span",children:m.date}),(0,Q.jsx)("span",{className:"media-studios-day-dots","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/MomentsPage.tsx:155:21:span",children:ee>0?Array.from({length:ee},(le,H)=>(0,Q.jsx)("i",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/MomentsPage.tsx:157:71:i"},H)):(0,Q.jsx)("i",{className:"is-empty","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/MomentsPage.tsx:158:27:i"})}),(0,Q.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/MomentsPage.tsx:160:21:small",children:ee>0?`${ee} 条`:"留白"})]},m.id)})}),(0,Q.jsx)("div",{className:"media-studios-post-list",role:"group","aria-label":"本周朋友圈排期列表","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/MomentsPage.tsx:166:13:div",children:g.length===0?(0,Q.jsx)("div",{className:"media-studios-empty","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/MomentsPage.tsx:168:17:div",children:"这一天留白：暂无示例排期。可以点击「查看整周」回到全周，或切换其它日期。"}):g.map(m=>{let ee=zt(m.dayId),$=U?.id===m.id,le=d[m.id]??m.defaultCopy;return(0,Q.jsxs)("article",{className:`media-studios-post${$?" is-selected":""}`,"data-media-studios-post":m.id,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/MomentsPage.tsx:177:21:article",children:[(0,Q.jsx)("div",{className:"media-studios-post-thumb","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/MomentsPage.tsx:178:23:div",children:(0,Q.jsx)(La,{variant:m.variant,title:m.kind,subtitle:`${ee.short} ${m.time}`,compact:!0})}),(0,Q.jsxs)("div",{className:"media-studios-post-body","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/MomentsPage.tsx:181:23:div",children:[(0,Q.jsxs)("span",{className:"media-studios-post-meta","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/MomentsPage.tsx:182:25:span",children:[(0,Q.jsxs)("em",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/MomentsPage.tsx:183:27:em",children:[ee.label," ",m.time]}),(0,Q.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/MomentsPage.tsx:184:27:b",children:m.kind})]}),(0,Q.jsx)("strong",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/MomentsPage.tsx:186:25:strong",children:m.title}),(0,Q.jsx)("p",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/MomentsPage.tsx:187:25:p",children:le})]}),(0,Q.jsx)("span",{className:"media-studios-post-check","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/MomentsPage.tsx:189:23:span",children:$?(0,Q.jsx)(Pe,{size:17}):(0,Q.jsx)(Ae,{size:17})}),(0,Q.jsx)(R,{type:"button",className:"media-studios-hit","aria-pressed":$,"aria-label":`选择并编辑${ee.label} ${m.time} ${m.kind}：${m.title}`,onClick:()=>N(m.id)})]},m.id)})}),(0,Q.jsxs)("div",{className:"media-studios-week-foot","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/MomentsPage.tsx:204:13:div",children:[(0,Q.jsxs)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/MomentsPage.tsx:205:15:span",children:["已排 ",aa.length," 条示例"]}),(0,Q.jsx)("span",{className:"media-studios-dot","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/MomentsPage.tsx:206:15:span"}),(0,Q.jsxs)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/MomentsPage.tsx:207:15:span",children:["目标节奏：",c.label]}),(0,Q.jsx)("span",{className:"media-studios-dot","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/MomentsPage.tsx:208:15:span"}),(0,Q.jsx)("strong",{className:q>0?"media-studios-warn-text":"","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/MomentsPage.tsx:209:15:strong",children:q>0?`还差 ${q} 条留白`:"已与示例节奏一致"})]}),(0,Q.jsx)(Ne,{children:"日历日期、文案与节奏均为虚构示例；不读取真实朋友圈、不自动发布或定时发送。"})]})}),(0,Q.jsxs)("aside",{className:"media-studios-aside","aria-label":"排期与文案设置","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/MomentsPage.tsx:217:9:aside",children:[(0,Q.jsxs)("section",{className:"media-studios-card media-studios-card--soft","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/MomentsPage.tsx:218:11:section",children:[(0,Q.jsx)(ze,{icon:(0,Q.jsx)(we,{size:17}),title:"排期与文案",sub:"所选内容即时同步到左侧卡片"}),(0,Q.jsx)(De,{label:"人设账号",children:(0,Q.jsx)(jt,{value:y,options:ms.map(m=>({value:m.id,label:m.label})),onChange:m=>{h(m),t(`示例人设已切换为「${Nn(m)}」（仅页内示范，不读取真实账号）。`,"info")},ariaLabel:"人设账号",variant:"field",triggerClassName:"media-studios-select"})}),(0,Q.jsx)(De,{label:"本周目标",children:(0,Q.jsx)(je,{ariaLabel:"本周目标",className:"media-studios-seg",value:k,options:Ln.map(m=>({value:m.id,label:m.label,data:{"data-media-studios-seg":m.id}})),onChange:u})}),(0,Q.jsx)(De,{label:"排期节奏",hint:`${aa.length} / ${c.target} 条示例`,children:(0,Q.jsx)(je,{ariaLabel:"排期节奏",className:"media-studios-seg",value:j,options:hs.map(m=>({value:m.id,label:m.label,data:{"data-media-studios-seg":m.id}})),onChange:I})}),(0,Q.jsx)(De,{label:"本周备注",hint:`${B.trim().length} 字 · 仅页内`,children:(0,Q.jsx)(ne,{className:"media-studios-textarea-shell",textareaClassName:"media-studios-textarea",rows:2,value:B,maxLength:120,"aria-label":"本周备注",onChange:m=>S(m.target.value)})}),(0,Q.jsxs)("div",{className:"media-studios-editor-box","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/MomentsPage.tsx:271:13:div",children:[(0,Q.jsxs)("div",{className:"media-studios-draft-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/MomentsPage.tsx:272:15:div",children:[(0,Q.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/MomentsPage.tsx:273:17:b",children:U?`选中排期 · ${zt(U.dayId).label} ${U.time}`:"未选中排期"}),U?(0,Q.jsx)("span",{className:"media-studios-tag","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/MomentsPage.tsx:274:33:span",children:U.kind}):null]}),U?(0,Q.jsxs)(Q.Fragment,{children:[(0,Q.jsx)(De,{label:"朋友圈文案",hint:`${F.trim().length} / 80`,children:(0,Q.jsx)(ne,{className:"media-studios-textarea-shell",textareaClassName:"media-studios-textarea",rows:3,value:F,maxLength:80,"aria-label":"朋友圈示例文案",onChange:m=>{let ee=m.target.value;v($=>({...$,[U.id]:ee}))}})}),(0,Q.jsx)(R,{type:"button",className:"media-studios-ghost-btn media-studios-btn-block","data-media-studios-action":"quote-moment",onClick:G,children:"引用这条排期到共享草稿"})]}):(0,Q.jsx)("p",{className:"media-studios-muted","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/MomentsPage.tsx:297:17:p",children:"留白日没有可编辑的排期文案；可切换其它日期或查看整周。"})]}),(0,Q.jsxs)(R,{type:"button",className:"media-studios-primary media-studios-btn-block",onClick:te,children:[(0,Q.jsx)(we,{size:15,"aria-hidden":"true"})," 预览本周排期"]}),(0,Q.jsx)(Ne,{children:"仅作内容排期预览，不会发布到朋友圈或写入真实排期数据。"})]}),e.draft?(0,Q.jsxs)("section",{className:"media-studios-card media-studios-card--draft","aria-label":"共享草稿预览","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/MomentsPage.tsx:308:13:section",children:[(0,Q.jsxs)("div",{className:"media-studios-draft-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/MomentsPage.tsx:309:15:div",children:[(0,Q.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/MomentsPage.tsx:310:17:b",children:"共享草稿"}),(0,Q.jsxs)("span",{className:"media-studios-muted","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/MomentsPage.tsx:311:17:span",children:[e.draft.length," 字符"]})]}),(0,Q.jsx)("div",{className:"media-studios-draft-body media-studios-draft-body--sm","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/MomentsPage.tsx:313:15:div",children:e.draft})]}):null]})]})})}var Ua=require("react");var M=require("react/jsx-runtime");function gu(){return{autoSplit:!0,stress:!1,pause:!1}}function bu(e){let{status:a,say:t}=$e(e.notify,"配音工坊为离线样例：左侧稿纸编辑、右侧音色与参数切换只在本页生效；试听只提示，不调用语音合成。"),[s,o]=(0,Ua.useState)(!1),[n,i]=(0,Ua.useState)(ba.mode),[d,v]=(0,Ua.useState)(ba.voiceId),[y,h]=(0,Ua.useState)(ba.tone),[k,L]=(0,Ua.useState)(ba.rate),[j,C]=(0,Ua.useState)(ba.volume),[B,S]=(0,Ua.useState)(ba.pitch),[g,w]=(0,Ua.useState)(gu),[U,F]=(0,Ua.useState)(!1),c=s?e.draft:e.draft||Cn,q=Jc(d),de=gs(c),ue=Ao(c,k),N=To(ue),u=bs(k,Ye.rate.min,Ye.rate.max),I=bs(j,Ye.volume.min,Ye.volume.max),G=bs(B,Ye.pitch.min,Ye.pitch.max),te=ae=>{o(!0),e.setDraft(ae)},m=(ae,O)=>{o(!0),e.setDraft(ae),t(O,"ok")},ee=()=>{m(Cn,"已恢复为示例文稿（仅替换当前共享草稿，不会合成音频）。")},$=()=>{i(ba.mode),v(ba.voiceId),h(ba.tone),L(ba.rate),C(ba.volume),S(ba.pitch),w(gu()),F(!1),o(!0),e.setDraft(Cn),t("已恢复示例文稿与默认配音设置（仅当前页与共享草稿，不合成音频）。","ok")},le=ae=>{i(ae),t(ae==="advanced"?"已切换到高级配音：拆段、重音与停顿选项仅在页内展示，不会处理真实音频。":"已切换到初级配音：整篇直出为示例说明，不会合成真实语音。","info")},H=ae=>{v(ae.id),t(`已选择示例音色「${ae.name}」，左侧预计时长与音色标注即时更新（仅页内参数）。`,"ok")},me=ae=>{h(ae),t(`语气已切换为「${ae}」（仅页内示例，不调整真实合成音色）。`,"info")},Xe=(ae,O)=>{let he=!g[ae];w(Fa=>_a(Fa,ae)),t(`高级选项「${O}」已${he?"开启":"关闭"}；仅页内示意，不会处理真实音频。`,"info")},Ca=ae=>{t(`UI 预览：试听「${ae.name}」仅作提示，不会播放真实音频或调用语音合成。`,"info")},Se=()=>{F(!0),t(`UI 预览：已记录试听意图（${q.name} · ${y} · 语速 ${Ze(k)} · 预计 ${N}），不会调用真实语音合成、不会播放音频或产生费用。`,"ok")},ta=(ae,O)=>{t(`${ae}已调整为 ${O}，预计时长与参数显示即时更新（仅页内参数，不合成音频）。`,"info")};return(0,M.jsxs)(Ge,{pageId:"voice",label:"配音工坊",tagline:"左侧横线稿纸直接编辑共享草稿，右侧选择音色、语气与参数；所有数值真实联动，但试听与配音只给提示。",appearance:e.appearance,status:a,actions:(0,M.jsxs)("div",{className:"media-studios-top-tools","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:149:9:div",children:[(0,M.jsxs)("div",{className:"media-studios-tabs",role:"group","aria-label":"配音工坊视图（示例）","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:150:11:div",children:[(0,M.jsx)(R,{type:"button",className:"media-studios-tab","aria-pressed":!0,onClick:()=>t("当前已在「创作」视图，稿纸与参数都在本页。","info"),children:"创作"}),(0,M.jsxs)(R,{type:"button",className:"media-studios-tab","aria-pressed":!1,onClick:()=>t("UI 预览：历史记录为另一视图（4 条示例），本页不读取真实历史。","info"),children:["历史 ",(0,M.jsx)("span",{className:"media-studios-count","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:153:18:span",children:"4"})]}),(0,M.jsx)(R,{type:"button",className:"media-studios-tab","aria-pressed":!1,onClick:()=>t("UI 预览：音色管理为另一视图（示例），本页仅提供 5 个示例音色选择。","info"),children:"音色管理"})]}),(0,M.jsxs)(R,{type:"button",className:"media-studios-ghost-btn",onClick:$,children:[(0,M.jsx)(pt,{size:14,"aria-hidden":"true"})," 恢复示例"]})]}),children:[(0,M.jsxs)("div",{className:"media-studios-voice-grid","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:163:7:div",children:[(0,M.jsxs)("section",{className:"media-studios-paper-card","aria-label":"文稿编辑器","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:164:9:section",children:[(0,M.jsxs)("div",{className:"media-studios-paper-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:165:11:div",children:[(0,M.jsxs)("div",{className:"media-studios-card-head-main","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:166:13:div",children:[(0,M.jsx)("span",{className:"media-studios-card-ico","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:167:15:span",children:(0,M.jsx)(da,{size:17})}),(0,M.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:168:15:div",children:[(0,M.jsx)("h2",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:169:17:h2",children:"文稿编辑器"}),(0,M.jsx)("p",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:170:17:p",children:"横线稿纸 · 与共享草稿同步"})]})]}),(0,M.jsxs)("div",{className:"media-studios-paper-tools","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:173:13:div",children:[(0,M.jsxs)("span",{className:"media-studios-soft-pill","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:174:15:span",children:[(0,M.jsx)(Me,{size:12,"aria-hidden":"true"})," 仅页内输入"]}),(0,M.jsx)(R,{type:"button",className:"media-studios-mini-btn",title:"给每段首行加两个全角空格",onClick:()=>m(eu(c),"已为每段添加首行缩进（仅当前共享草稿）。"),children:"首行缩进"}),(0,M.jsxs)(R,{type:"button",className:"media-studios-mini-btn",title:"合并多余空行并去掉行尾空白",onClick:()=>m(au(c),"已整理空行与行尾空白（仅当前共享草稿）。"),children:[(0,M.jsx)(Ts,{size:12,"aria-hidden":"true"})," 整理空行"]}),(0,M.jsxs)(R,{type:"button",className:"media-studios-mini-btn",title:"恢复示例文稿",onClick:ee,children:[(0,M.jsx)(pt,{size:12,"aria-hidden":"true"})," 示例"]})]})]}),(0,M.jsx)("div",{className:"media-studios-paper-wrap","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:187:11:div",children:(0,M.jsx)("div",{className:"media-studios-paper","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:188:13:div",children:(0,M.jsx)(ne,{id:"media-studios-voice-text",className:"media-studios-paper-shell",textareaClassName:"media-studios-paper-input",value:c,spellCheck:!1,"aria-label":"配音文稿（可编辑，与共享草稿同步）",placeholder:"把想说的写在这里，换行即可分段…",onChange:ae=>te(ae.target.value)})})}),(0,M.jsxs)("div",{className:"media-studios-paper-stats","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:202:11:div",children:[(0,M.jsxs)("span",{"data-media-studios-voice-chars":!0,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:203:13:span",children:[de," 字"]}),(0,M.jsx)("span",{className:"media-studios-dot","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:204:13:span"}),(0,M.jsxs)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:205:13:span",children:["约 ",N]}),(0,M.jsx)("span",{className:"media-studios-dot","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:206:13:span"}),(0,M.jsxs)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:207:13:span",children:["示例音色：",(0,M.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:207:24:b",children:q.name})]})]}),(0,M.jsx)("div",{className:`media-studios-voice-result${U?" is-hinted":""}`,role:"status","aria-live":"polite","data-media-studios-voice-result":U?"hinted":"idle","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:210:11:div",children:U?(0,M.jsxs)(M.Fragment,{children:[(0,M.jsx)(R,{type:"button",className:"media-studios-result-play","aria-label":"试听仅提示，不会播放音频",onClick:Se,children:(0,M.jsx)(Xa,{size:13,"aria-hidden":"true"})}),(0,M.jsxs)("span",{className:"media-studios-result-copy","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:221:17:span",children:[(0,M.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:222:19:b",children:"试听提示 · 未合成"}),(0,M.jsxs)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:223:19:small",children:[q.name," · ",y," · 约 ",N,"（仅页内估算，未调用语音合成）"]})]}),(0,M.jsx)("span",{className:"media-studios-wave","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:225:17:span",children:Array.from({length:12},(ae,O)=>(0,M.jsx)("i",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:226:61:i"},O))})]}):(0,M.jsxs)(M.Fragment,{children:[(0,M.jsx)(dt,{size:16,"aria-hidden":"true"}),(0,M.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:232:17:span",children:"试听只提示：点击右侧「开始配音」或音色旁按钮不会合成或播放真实音频。"})]})})]}),(0,M.jsxs)("aside",{className:"media-studios-voice-panel","aria-label":"音色与参数","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:238:9:aside",children:[(0,M.jsx)("div",{className:"media-studios-mode-switch",role:"group","aria-label":"配音模式","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:239:11:div",children:Gc.map(ae=>(0,M.jsxs)(R,{type:"button",className:"media-studios-mode-btn","aria-pressed":n===ae.id,"data-media-studios-voice-mode":ae.id,onClick:()=>le(ae.id),children:[(0,M.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:249:17:b",children:ae.name}),(0,M.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:250:17:small",children:ae.desc})]},ae.id))}),(0,M.jsxs)("div",{className:"media-studios-voice-panel-body","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:255:11:div",children:[(0,M.jsxs)("div",{className:"media-studios-sec-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:256:13:div",children:[(0,M.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:257:15:b",children:"音色选择"}),(0,M.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:258:15:small",children:"5 个示例音色 · 试听只提示"}),(0,M.jsx)("span",{className:"media-studios-tag","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:259:15:span",children:"离线"})]}),(0,M.jsx)("div",{className:"media-studios-voice-list",role:"group","aria-label":"示例音色列表","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:261:13:div",children:Co.map(ae=>{let O=ae.id===d;return(0,M.jsxs)("div",{className:`media-studios-voice-row${O?" is-active":""}`,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:265:19:div",children:[(0,M.jsxs)(R,{type:"button",className:"media-studios-voice-main","aria-pressed":O,title:`选择 ${ae.name}`,"data-media-studios-voice":ae.id,onClick:()=>H(ae),children:[(0,M.jsx)("span",{className:"media-studios-voice-ico","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:274:23:span",children:(0,M.jsx)(dt,{size:15})}),(0,M.jsxs)("span",{className:"media-studios-voice-txt","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:275:23:span",children:[(0,M.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:276:25:b",children:ae.name}),(0,M.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:277:25:small",children:ae.tag})]}),(0,M.jsx)("span",{className:"media-studios-voice-check","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:279:23:span",children:O?(0,M.jsx)(Ie,{size:12}):null})]}),(0,M.jsx)(R,{type:"button",className:"media-studios-voice-play","aria-label":`试听 ${ae.name}（仅提示，不播放音频）`,title:"试听仅提示",onClick:()=>Ca(ae),children:(0,M.jsx)(Xa,{size:12,"aria-hidden":"true"})})]},ae.id)})}),n==="advanced"?(0,M.jsxs)("div",{className:"media-studios-adv-box","data-media-studios-voice-advanced":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:296:15:div",children:[(0,M.jsxs)("div",{className:"media-studios-sec-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:297:17:div",children:[(0,M.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:298:19:b",children:"高级设置"}),(0,M.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:299:19:small",children:"分段与重音 · 页内示意"})]}),(0,M.jsx)("div",{className:"media-studios-chip-row",role:"group","aria-label":"高级配音选项","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:301:17:div",children:Wc.map(ae=>(0,M.jsx)(R,{type:"button",className:"media-studios-chip","aria-pressed":!!g[ae.id],onClick:()=>Xe(ae.id,ae.label),children:ae.label},ae.id))})]}):null,(0,M.jsxs)("div",{className:"media-studios-sec-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:317:13:div",children:[(0,M.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:318:15:b",children:"语气与参数"}),(0,M.jsxs)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:319:15:small",children:["当前语气：",y]})]}),(0,M.jsx)("div",{className:"media-studios-tone-row",role:"group","aria-label":"语气底色","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:321:13:div",children:Vc.map(ae=>(0,M.jsx)(R,{type:"button",className:"media-studios-tone-btn","aria-pressed":y===ae,"data-media-studios-tone":ae,onClick:()=>me(ae),children:ae},ae))}),(0,M.jsxs)("label",{className:"media-studios-range-row",htmlFor:"media-studios-voice-rate","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:336:13:label",children:[(0,M.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:337:15:span",children:"语速"}),(0,M.jsx)(se,{id:"media-studios-voice-rate",type:"range",className:"media-studios-range-shell",min:Ye.rate.min,max:Ye.rate.max,step:Ye.rate.step,value:k,"aria-label":"语速",style:{"--p":`${u}%`},onChange:ae=>L(Number(ae.target.value)),onPointerUp:()=>ta("语速",Ze(k)),onKeyUp:()=>ta("语速",Ze(k))}),(0,M.jsx)("output",{htmlFor:"media-studios-voice-rate","data-media-studios-rate-value":!0,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:352:15:output",children:Ze(k)})]}),(0,M.jsxs)("label",{className:"media-studios-range-row",htmlFor:"media-studios-voice-volume","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:354:13:label",children:[(0,M.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:355:15:span",children:"音量"}),(0,M.jsx)(se,{id:"media-studios-voice-volume",type:"range",className:"media-studios-range-shell",min:Ye.volume.min,max:Ye.volume.max,step:Ye.volume.step,value:j,"aria-label":"音量",style:{"--p":`${I}%`},onChange:ae=>C(Number(ae.target.value)),onPointerUp:()=>ta("音量",`${Math.round(j)}`),onKeyUp:()=>ta("音量",`${Math.round(j)}`)}),(0,M.jsx)("output",{htmlFor:"media-studios-voice-volume","data-media-studios-volume-value":!0,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:370:15:output",children:Math.round(j)})]}),(0,M.jsxs)("label",{className:"media-studios-range-row",htmlFor:"media-studios-voice-pitch","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:372:13:label",children:[(0,M.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:373:15:span",children:"音调"}),(0,M.jsx)(se,{id:"media-studios-voice-pitch",type:"range",className:"media-studios-range-shell",min:Ye.pitch.min,max:Ye.pitch.max,step:Ye.pitch.step,value:B,"aria-label":"音调",style:{"--p":`${G}%`},onChange:ae=>S(Number(ae.target.value)),onPointerUp:()=>ta("音调",Ze(B)),onKeyUp:()=>ta("音调",Ze(B))}),(0,M.jsx)("output",{htmlFor:"media-studios-voice-pitch","data-media-studios-pitch-value":!0,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:388:15:output",children:Ze(B)})]}),(0,M.jsxs)("div",{className:"media-studios-voice-tip","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:391:13:div",children:[(0,M.jsx)(we,{size:15,"aria-hidden":"true"}),(0,M.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:393:15:div",children:[(0,M.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:394:17:b",children:"让声音更有画面感"}),(0,M.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:395:17:small",children:"短句加一点停顿会更自然；品牌名、规格与数字请逐字核对。预计时长按当前语速估算，仅供预览。"})]})]})]}),(0,M.jsxs)("div",{className:"media-studios-voice-panel-foot","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:400:11:div",children:[(0,M.jsxs)("div",{className:"media-studios-est-row","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:401:13:div",children:[(0,M.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:402:15:span",children:"预计时长"}),(0,M.jsxs)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:403:15:b",children:["约 ",N]}),(0,M.jsx)("span",{className:"media-studios-dot","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:404:15:span"}),(0,M.jsxs)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:405:15:span",children:["示例音色：",(0,M.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:405:26:b",children:q.name})]})]}),(0,M.jsxs)(R,{type:"button",className:"media-studios-primary media-studios-btn-block",onClick:Se,children:[(0,M.jsx)(we,{size:15,"aria-hidden":"true"})," 开始配音（仅提示）"]}),(0,M.jsxs)("p",{className:"media-studios-panel-note","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/VoicePage.tsx:410:13:p",children:[(0,M.jsx)(Ve,{size:13,"aria-hidden":"true"})," UI 预览，不会调用真实语音合成、播放音频或产生费用"]})]})]})]}),(0,M.jsx)(Ne,{children:"稿纸、音色与滑块都会真实改变页内状态与预计时长；这不是真实试听，也不会生成音频文件。品牌名与规格请以人工确认版本为准。"})]})}var tt=require("react");var A=require("react/jsx-runtime"),cf={look:(0,A.jsx)(oa,{size:15,"aria-hidden":"true"}),voice:(0,A.jsx)(Va,{size:15,"aria-hidden":"true"}),script:(0,A.jsx)(da,{size:15,"aria-hidden":"true"}),check:(0,A.jsx)(Pe,{size:15,"aria-hidden":"true"})},wu=.8,xu=1.5;function vu(e){let{status:a,say:t}=$e(e.notify),[s,o]=(0,tt.useState)(0),[n,i]=(0,tt.useState)(Fo[0].id),[d,v]=(0,tt.useState)(No[0].id),[y,h]=(0,tt.useState)(1),[k,L]=(0,tt.useState)(Xc),[j,C]=(0,tt.useState)("portrait"),[B,S]=(0,tt.useState)("morning"),[g,w]=(0,tt.useState)(!1),U=bt[s]??bt[0],F=Fo.find(H=>H.id===n)??Fo[0],c=No.find(H=>H.id===d)??No[0],q=Mo.find(H=>H.id===j)??Mo[0],de=Fn.find(H=>H.id===B)??Fn[0],ue=gs(k),N=To(Ao(k,y)),u=ru(k),I=nu({lookId:n,voiceId:d,script:k,rate:y,checked:g}),G=I.filter(H=>H.state==="ok").length,te=H=>{let me=Math.max(0,Math.min(bt.length-1,H)),Xe=bt[me];o(me),t(`已切换到第 ${me+1} 步「${Xe.label}」：${Xe.hint}（仅页内步骤切换）。`,"info")},m=(H,me)=>{i(H),w(!1),t(`示例数字形象已切换为「${me}」，右侧画面即时更新（SVG 自绘，不使用真人照片）。`,"ok")},ee=(H,me)=>{v(H),w(!1),t(`示例配音已切换为「${me}」，仅作为页内标注，不合成或播放音频。`,"ok")},$=()=>{t(`UI 预览：不会播放真实数字人口播或合成视频；当前仅展示页内示例画面（${F.name} · ${c.name} · 语速 ${Ze(y)} · ${q.label}）。`,"info")},le=()=>{w(!0),t(`UI 预览：页内配置检查已标记完成（${ue} 字 · 约 ${N}），未调用模型、未生成视频或音频。`,"ok")};return(0,A.jsxs)(Ge,{pageId:"digital-human",label:"数字人",tagline:"分四步准备一段口播示例：选形象、配声音、写口播、查配置；右侧示例画面随选择即时变化，不合成真实视频。",appearance:e.appearance,status:a,actions:(0,A.jsxs)("span",{className:"media-studios-count-pill","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:111:16:span",children:["第 ",s+1," / ",bt.length," 步"]}),children:[(0,A.jsx)("ol",{className:"media-studios-dh-steps","aria-label":"数字人口播制作步骤","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:113:7:ol",children:bt.map((H,me)=>(0,A.jsx)("li",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:115:11:li",children:(0,A.jsxs)(R,{type:"button",className:`media-studios-dh-step${me===s?" is-active":""}${me<s?" is-done":""}`,"aria-current":me===s?"step":void 0,"data-media-studios-dh-step":H.id,onClick:()=>te(me),children:[(0,A.jsx)("span",{className:"media-studios-dh-step-num","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:123:15:span",children:me<s?(0,A.jsx)(Pe,{size:16}):cf[H.id]??me+1}),(0,A.jsxs)("span",{className:"media-studios-dh-step-text","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:126:15:span",children:[(0,A.jsxs)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:127:17:b",children:[me+1,". ",H.label]}),(0,A.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:128:17:small",children:H.hint})]})]})},H.id))}),(0,A.jsxs)("div",{className:"media-studios-layout","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:135:7:div",children:[(0,A.jsx)("div",{className:"media-studios-main","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:136:9:div",children:(0,A.jsxs)("section",{className:"media-studios-card media-studios-dh-card","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:137:11:section",children:[(0,A.jsx)(ze,{icon:(0,A.jsx)(we,{size:17}),title:`${U.badge} · ${U.label}`,sub:U.hint,extra:(0,A.jsx)("span",{className:"media-studios-tag media-studios-tag--accent","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:142:22:span",children:"口播示例 · 未合成"})}),(0,A.jsxs)("div",{className:"media-studios-dh-panel",hidden:s!==0,"data-media-studios-dh-panel":"look","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:145:13:div",children:[(0,A.jsx)("p",{className:"media-studios-panel-lede","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:146:15:p",children:"挑一个页内自绘的示例形象。形象只用于预览气质与构图，不使用真人照片、不做真人克隆。"}),(0,A.jsx)("div",{className:"media-studios-look-grid",role:"group","aria-label":"选择数字人示例形象","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:147:15:div",children:Fo.map(H=>{let me=H.id===F.id;return(0,A.jsxs)(R,{type:"button",className:"media-studios-look-card","aria-pressed":me,"data-media-studios-look":H.id,onClick:()=>m(H.id,H.name),children:[(0,A.jsx)("span",{className:`media-studios-look-art media-studios-dh-backdrop--${H.palette}`,"aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:159:23:span",children:(0,A.jsx)(jr,{look:H})}),(0,A.jsxs)("span",{className:"media-studios-look-meta","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:162:23:span",children:[(0,A.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:163:25:b",children:H.name}),(0,A.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:164:25:small",children:H.tag})]}),(0,A.jsx)("span",{className:"media-studios-look-check","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:166:23:span",children:me?(0,A.jsx)(Pe,{size:16}):(0,A.jsx)(Ae,{size:16})})]},H.id)})})]}),(0,A.jsxs)("div",{className:"media-studios-dh-panel",hidden:s!==1,"data-media-studios-dh-panel":"voice","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:175:13:div",children:[(0,A.jsx)("p",{className:"media-studios-panel-lede","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:176:15:p",children:"选择一个示例音色并调整语速；这些只改变右侧标注和预计时长，不合成、不播放真实音频。"}),(0,A.jsx)("div",{className:"media-studios-choice-grid",role:"group","aria-label":"选择数字人示例配音","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:177:15:div",children:No.map(H=>{let me=H.id===c.id;return(0,A.jsxs)(R,{type:"button",className:"media-studios-choice-card","aria-pressed":me,"data-media-studios-dh-voice":H.id,onClick:()=>ee(H.id,H.name),children:[(0,A.jsx)("span",{className:"media-studios-choice-ico","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:189:23:span",children:(0,A.jsx)(Va,{size:15})}),(0,A.jsxs)("span",{className:"media-studios-choice-copy","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:190:23:span",children:[(0,A.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:190:67:b",children:H.name}),(0,A.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:190:85:small",children:H.tag})]}),(0,A.jsx)("span",{className:"media-studios-choice-check","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:191:23:span",children:me?(0,A.jsx)(Pe,{size:16}):(0,A.jsx)(Ae,{size:16})})]},H.id)})}),(0,A.jsxs)("label",{className:"media-studios-range-row media-studios-range-row--wide",htmlFor:"media-studios-dh-rate","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:196:15:label",children:[(0,A.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:197:17:span",children:"语速"}),(0,A.jsx)(se,{id:"media-studios-dh-rate",type:"range",className:"media-studios-range-shell",min:wu,max:xu,step:"0.1",value:y,"aria-label":"数字人示例语速",style:{"--p":`${bs(y,wu,xu)}%`},onChange:H=>{h(Number(H.target.value)),w(!1)},onPointerUp:()=>t(`数字人示例语速已调整为 ${Ze(y)}，预计时长随之更新（仅页内参数，不合成音频）。`,"info"),onKeyUp:()=>t(`数字人示例语速已调整为 ${Ze(y)}，预计时长随之更新（仅页内参数，不合成音频）。`,"info")}),(0,A.jsx)("output",{htmlFor:"media-studios-dh-rate","data-media-studios-dh-rate-value":!0,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:215:17:output",children:Ze(y)})]}),(0,A.jsxs)("p",{className:"media-studios-panel-meta","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:217:15:p",children:["预计口播时长：约 ",N,"（按 ",Ze(y)," 语速与当前文稿估算，仅供预览）"]})]}),(0,A.jsxs)("div",{className:"media-studios-dh-panel",hidden:s!==2,"data-media-studios-dh-panel":"script","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:220:13:div",children:[(0,A.jsx)("p",{className:"media-studios-panel-lede","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:221:15:p",children:"写下这段示例口播，再选择画面比例与背景色调；右侧预览会即时使用第一句作为字幕。"}),(0,A.jsx)(De,{label:"口播文稿",hint:`${ue} / 160 字 · 约 ${N}`,children:(0,A.jsx)(ne,{className:"media-studios-textarea-shell",textareaClassName:"media-studios-textarea",rows:5,value:k,maxLength:160,"aria-label":"数字人口播文稿",onChange:H=>{L(H.target.value),w(!1)}})}),(0,A.jsx)(De,{label:"画面比例",hint:q.hint,children:(0,A.jsx)(je,{ariaLabel:"数字人画面比例",className:"media-studios-seg",value:j,options:Mo.map(H=>({value:H.id,label:H.label,data:{"data-media-studios-seg":H.id}})),onChange:H=>{C(H),w(!1);let me=Mo.find(Xe=>Xe.id===H);t(`示例画面比例已切换为「${me?.label}」，右侧预览即时缩放（仅页内样式）。`,"info")}})}),(0,A.jsx)(De,{label:"背景色调",hint:"页内渐变示意",children:(0,A.jsx)("div",{className:"media-studios-chip-row",role:"group","aria-label":"数字人背景色调","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:255:17:div",children:Fn.map(H=>(0,A.jsx)(R,{type:"button",className:"media-studios-chip","aria-pressed":de.id===H.id,"data-media-studios-dh-backdrop":H.id,onClick:()=>{S(H.id),w(!1),t(`示例背景已切换为「${H.label}」（仅页内渐变，不生成或替换视频背景）。`,"info")},children:H.label},H.id))})})]}),(0,A.jsxs)("div",{className:"media-studios-dh-panel",hidden:s!==3,"data-media-studios-dh-panel":"check","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:276:13:div",children:[(0,A.jsx)("p",{className:"media-studios-panel-lede","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:277:15:p",children:"核对本页配置。检查只读取页内状态，不调用口型模型、不合成视频；文稿与参数直到最后都还可以回到前面调整。"}),(0,A.jsx)("ul",{className:"media-studios-dh-checks","data-media-studios-dh-checks":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:278:15:ul",children:I.map(H=>(0,A.jsxs)("li",{className:`media-studios-dh-check is-${H.state}`,"data-media-studios-dh-check":H.id,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:280:19:li",children:[(0,A.jsx)("span",{className:"media-studios-dh-check-ico","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:281:21:span",children:H.state==="ok"?(0,A.jsx)(Pe,{size:17}):(0,A.jsx)(Ae,{size:17})}),(0,A.jsxs)("span",{className:"media-studios-dh-check-copy","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:284:21:span",children:[(0,A.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:284:67:b",children:H.label}),(0,A.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:284:86:small",children:H.detail})]}),(0,A.jsx)("em",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:285:21:em",children:H.state==="ok"?"通过（示例）":H.state==="attention"?"需补全":"待预览"})]},H.id))}),(0,A.jsxs)("div",{className:"media-studios-detail-actions","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:289:15:div",children:[(0,A.jsxs)(R,{type:"button",className:"media-studios-ghost-btn",onClick:le,children:[(0,A.jsx)(Pe,{size:15,"aria-hidden":"true"})," 运行页内检查（仅提示）"]}),(0,A.jsxs)("span",{className:"media-studios-panel-meta","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:293:17:span",children:["已完成 ",G," / ",I.length," 项页内检查"]})]})]}),(0,A.jsxs)("div",{className:"media-studios-step-foot","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:297:13:div",children:[(0,A.jsxs)(R,{type:"button",className:"media-studios-ghost-btn",disabled:s===0,onClick:()=>te(s-1),children:[(0,A.jsx)(ia,{size:15,"aria-hidden":"true"})," 上一步"]}),s<bt.length-1?(0,A.jsxs)(R,{type:"button",className:"media-studios-primary",onClick:()=>te(s+1),children:["下一步 ",(0,A.jsx)(Ke,{size:15,"aria-hidden":"true"})]}):(0,A.jsxs)(R,{type:"button",className:"media-studios-primary",onClick:$,children:[(0,A.jsx)(Xa,{size:14,"aria-hidden":"true"})," 预览合成（仅提示）"]})]}),(0,A.jsx)(Ne,{children:"形象、配音、文稿与口型检查全部是离线 UI 示例，不调用模型、不生成视频或音频。"})]})}),(0,A.jsx)("aside",{className:"media-studios-aside","aria-label":"数字人示例画面预览","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:315:9:aside",children:(0,A.jsxs)("section",{className:"media-studios-card media-studios-card--soft media-studios-dh-preview-card","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:316:11:section",children:[(0,A.jsx)(ze,{icon:(0,A.jsx)(ro,{size:17}),title:"示例画面预览",sub:"页内 SVG 自绘 · 未合成",extra:(0,A.jsx)("span",{className:"media-studios-tag","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:321:22:span",children:"实时联动"})}),(0,A.jsx)("div",{className:"media-studios-dh-stage-wrap","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:323:13:div",children:(0,A.jsxs)("div",{className:`media-studios-dh-stage media-studios-dh-backdrop--${de.palette} media-studios-dh-ratio--${j}`,"data-media-studios-dh-ratio":j,"data-media-studios-dh-backdrop":de.id,role:"img","aria-label":`数字人口播示例画面：${F.name}，${de.label}背景，${q.label}。未合成视频。`,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:324:15:div",children:[(0,A.jsxs)("span",{className:"media-studios-dh-stage-deco","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:331:17:span",children:[(0,A.jsx)("i",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:331:82:i"}),(0,A.jsx)("i",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:331:87:i"})]}),(0,A.jsx)(jr,{look:F}),(0,A.jsx)("span",{className:"media-studios-dh-stage-tag","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:333:17:span",children:"示例画面 · 未合成"}),(0,A.jsxs)(R,{type:"button",className:"media-studios-dh-preview-btn",onClick:$,children:[(0,A.jsx)(Xa,{size:12,"aria-hidden":"true"})," 预览口播（仅提示）"]}),(0,A.jsxs)("div",{className:"media-studios-dh-caption","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:337:17:div",children:[(0,A.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:338:19:b",children:u||"（尚未填写口播稿）"}),(0,A.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:339:19:small",children:"字幕示例 · 第 1 句"})]})]})}),(0,A.jsxs)("dl",{className:"media-studios-dh-facts","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:343:13:dl",children:[(0,A.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:344:15:div",children:[(0,A.jsx)("dt",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:344:20:dt",children:"数字形象"}),(0,A.jsx)("dd",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:344:33:dd",children:F.name})]}),(0,A.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:345:15:div",children:[(0,A.jsx)("dt",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:345:20:dt",children:"示例配音"}),(0,A.jsxs)("dd",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:345:33:dd",children:[c.name," · ",Ze(y)]})]}),(0,A.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:346:15:div",children:[(0,A.jsx)("dt",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:346:20:dt",children:"口播文稿"}),(0,A.jsxs)("dd",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:346:33:dd",children:[ue," 字 · 约 ",N]})]}),(0,A.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:347:15:div",children:[(0,A.jsx)("dt",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:347:20:dt",children:"画面设置"}),(0,A.jsxs)("dd",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/DigitalHumanPage.tsx:347:33:dd",children:[q.label," · ",de.label]})]})]}),(0,A.jsx)(Ne,{children:"示例角色由 SVG 自绘，不生成真人视频；所有更改仅保存在当前页。"})]})})]})]})}var Bt=require("react");var x=require("react/jsx-runtime");function uf(){return{xiaohongshu:!1,douyin:!1,bilibili:!1,wechat:!1}}function ku(e){let{status:a,say:t}=$e(e.notify,"采集与素材为离线说明页：浏览器切换、安装教程步骤、安装包示例状态与授权站点勾选都只在本页生效。"),[s,o]=(0,Bt.useState)("chrome"),[n,i]=(0,Bt.useState)(0),[d,v]=(0,Bt.useState)(!1),[y,h]=(0,Bt.useState)(!1),[k,L]=(0,Bt.useState)(uf),[j,C]=(0,Bt.useState)(Qc),B=Mn(s),S=iu(s),g=S[n]??S[0],w=lu(Lr,k),U=(I,G)=>{if(I===s){t(`当前已在 ${G} 安装教程（示例）。`,"info");return}o(I),i(0),t(`已切换为 ${G} 安装教程（示例）：步骤回到第 1 步，地址栏与文件夹名同步更新。`,"ok")},F=(I,G=!0)=>{let te=du(I,S.length);te!==n&&(i(te),G&&t(`第 ${te+1} / ${S.length} 步：${S[te].title}（页内教程切换，不读取浏览器）。`,"info"))},c=()=>{n<=0||F(n-1)},q=()=>{if(n>=S.length-1){t("教程已看完：装好并固定知源后，打开小红书或抖音页面即可采集（示例）。本页不会下载或安装任何扩展。","info");return}F(n+1)},de=()=>{v(!0),t(`UI 预览：${d?"再次":""}记录「获取知源安装包」意图（${Mr(s)}，${B.label} 示例）。未下载文件、未安装扩展、未读取 Cookie。`,"ok")},ue=()=>{h(!0),t("UI 预览：已把页内状态切换为「检测完成 · 示例」；未读取真实浏览器、扩展列表或本地采集通道。","ok")},N=()=>{t(`示例地址：${B.url}（请手动复制；本页未写入剪贴板、未跳转浏览器）。`,"info")},u=I=>{let G=!k[I.id];L(te=>_a(te,I.id)),t(`站点「${I.label}」已${G?"勾选为示例授权":"取消示例授权"}；仅页内状态变化，不改动真实浏览器权限、不读取 Cookie。`,"info")};return(0,x.jsxs)(Ge,{pageId:"extension",label:"采集与素材",tagline:"左侧是知源采集扩展的离线安装卡与权限说明，右侧按浏览器切换 4 步安装教程；不下载、不安装、不读取真实浏览器。",appearance:e.appearance,status:a,actions:(0,x.jsx)("span",{className:"media-studios-count-pill","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:119:16:span",children:"知源 v3.7.9 · 示例"}),children:[(0,x.jsxs)("div",{className:"media-studios-ext-grid","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:121:7:div",children:[(0,x.jsxs)("section",{className:"media-studios-install-card","aria-label":"知源安装卡","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:122:9:section",children:[(0,x.jsxs)("div",{className:"media-studios-install-top","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:123:11:div",children:[(0,x.jsx)("span",{className:"media-studios-zhi-tile","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:124:13:span",children:(0,x.jsxs)("svg",{viewBox:"0 0 40 40",focusable:"false","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:125:15:svg",children:[(0,x.jsx)("path",{d:"M20 6 C30 10 33 21 29 30 C20 30 10 25 11 13 C14 9 17 7 20 6 Z",fill:"#fff","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:126:17:path"}),(0,x.jsx)("path",{d:"M19 29 C19 21 22 15 28 10",stroke:"#e85d12",strokeWidth:"2.2",fill:"none",strokeLinecap:"round","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:127:17:path"})]})}),(0,x.jsxs)("div",{className:"media-studios-zhi-name","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:130:13:div",children:[(0,x.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:131:15:div",children:[(0,x.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:131:20:b",children:"知源"}),(0,x.jsx)("span",{className:"media-studios-ver","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:131:29:span",children:"v3.7.9"})]}),(0,x.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:132:15:small",children:"浏览器采集扩展 · 本地示例"})]}),(0,x.jsxs)("span",{className:`media-studios-ext-status${d?" is-ready":""}`,"data-media-studios-ext-status":d?"obtained":"idle","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:134:13:span",children:[(0,x.jsx)("i",{"aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:138:15:i"})," ",d?"安装包已就绪 · 示例":"待获取 · 离线示例"]})]}),(0,x.jsx)("p",{className:"media-studios-install-desc","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:141:11:p",children:"连接知源扩展，把浏览中的好内容沉淀成创作素材。以下为离线安装说明与状态示例，不会改动真实浏览器。"}),(0,x.jsx)("div",{className:"media-studios-browser-row",role:"group","aria-label":"选择浏览器","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:145:11:div",children:jo.map(I=>{let G=I.id===s;return(0,x.jsxs)(R,{type:"button",className:"media-studios-browser-btn","aria-pressed":G,title:`${I.label} 安装教程（示例）`,"data-media-studios-browser":I.id,onClick:()=>U(I.id,I.label),children:[(0,x.jsx)("i",{style:{background:I.color},"aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:158:19:i",children:I.mark}),I.label]},I.id)})}),(0,x.jsxs)("div",{className:"media-studios-platform-row","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:165:11:div",children:[(0,x.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:166:13:span",children:"支持平台（示例）"}),Kc.map(I=>(0,x.jsx)("em",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:167:55:em",children:I},I))]}),(0,x.jsx)(De,{label:"素材归档文件夹",hint:"仅页内文本，不创建真实目录",children:(0,x.jsx)(se,{className:"media-studios-input-shell",inputClassName:"media-studios-input",type:"text",value:j,maxLength:40,placeholder:"给示例素材库起个名字","aria-label":"素材归档文件夹（仅页内示例）",onChange:I=>C(I.target.value)})}),(0,x.jsxs)("p",{className:"media-studios-panel-meta","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:182:11:p",children:["当前归档位置：",(0,x.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:183:20:b",children:j.trim()||"未命名文件夹（仅页内示意）"})]}),(0,x.jsxs)("div",{className:"media-studios-check-card","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:186:11:div",children:[(0,x.jsxs)("div",{className:"media-studios-check-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:187:13:div",children:[(0,x.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:188:15:b",children:"安装与连接状态"}),(0,x.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:189:15:small",children:"页内示例 · 不读取真实浏览器"})]}),(0,x.jsxs)("div",{className:"media-studios-check-row","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:191:13:div",children:[(0,x.jsx)("span",{className:`media-studios-check-ico${d?" is-ok":" is-wait"}`,"aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:192:15:span",children:d?(0,x.jsx)(Ie,{size:14}):(0,x.jsx)(Ae,{size:13})}),(0,x.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:195:15:div",children:[(0,x.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:196:17:b",children:d?"安装包已就绪（示例）":"安装包尚未获取（示例）"}),(0,x.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:197:17:small",children:d?"仅在页内记录，未下载真实文件，也未安装扩展":"点击「获取知源安装包」只切换页内示例状态"})]}),(0,x.jsx)("span",{className:`media-studios-check-tag${d?"":" is-soft"}`,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:199:15:span",children:d?"示例就绪":"待获取"})]}),(0,x.jsxs)("div",{className:"media-studios-check-row","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:201:13:div",children:[(0,x.jsx)("span",{className:`media-studios-check-ico${y?" is-ok":" is-wait"}`,"aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:202:15:span",children:y?(0,x.jsx)(Ie,{size:14}):(0,x.jsx)(Ae,{size:13})}),(0,x.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:205:15:div",children:[(0,x.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:206:17:b",children:y?"页内检测已完成（示例）":"尚未检测真实浏览器"}),(0,x.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:207:17:small",children:y?"仅页内状态切换，未访问浏览器扩展或通讯接口":"点击「重新检测」只切换页内示例状态"})]}),(0,x.jsx)("span",{className:`media-studios-check-tag${y?"":" is-soft"}`,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:209:15:span",children:y?"示例检测":"未检测"})]}),(0,x.jsxs)("div",{className:"media-studios-check-row","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:211:13:div",children:[(0,x.jsx)("span",{className:"media-studios-check-ico is-wait","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:212:15:span",children:(0,x.jsx)(Ve,{size:14})}),(0,x.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:213:15:div",children:[(0,x.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:214:17:b",children:"登录态按需授权"}),(0,x.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:215:17:small",children:"仅在实际采集时复用当前站点登录；本页不读取 Cookie 或登录态原文"})]}),(0,x.jsx)("span",{className:"media-studios-check-tag is-soft","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:217:15:span",children:"按需（示例）"})]})]}),(0,x.jsxs)("div",{className:"media-studios-perm-box",role:"group","aria-label":"采集授权范围（仅页内示意）","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:221:11:div",children:[(0,x.jsxs)("div",{className:"media-studios-sec-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:222:13:div",children:[(0,x.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:223:15:b",children:"采集授权范围"}),(0,x.jsx)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:224:15:small",children:w.label})]}),(0,x.jsx)("div",{className:"media-studios-chip-row","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:226:13:div",children:Lr.map(I=>(0,x.jsx)(R,{type:"button",className:"media-studios-chip","aria-pressed":!!k[I.id],title:I.detail,"data-media-studios-site":I.id,onClick:()=>u(I),children:I.label},I.id))}),(0,x.jsxs)("p",{className:"media-studios-panel-meta","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:241:13:p",children:["已勾选 ",(0,x.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:242:19:b",children:w.granted})," / ",w.total," 个站点；只作为页内权限示意，不写入真实浏览器授权。"]})]}),(0,x.jsxs)("div",{className:"media-studios-install-actions","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:246:11:div",children:[(0,x.jsxs)(R,{type:"button",className:"media-studios-primary","data-media-studios-ext-obtain":"true",onClick:de,children:[(0,x.jsx)(As,{size:15,"aria-hidden":"true"})," ",d?"重新获取安装包（仅提示）":"获取知源安装包（仅提示）"]}),(0,x.jsxs)(R,{type:"button",className:"media-studios-ghost-btn",onClick:ue,children:[(0,x.jsx)(pt,{size:14,"aria-hidden":"true"})," ",y?"再次检测（仅提示）":"重新检测（仅提示）"]})]}),(0,x.jsxs)("p",{className:"media-studios-panel-note","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:254:11:p",children:[(0,x.jsx)(Ve,{size:13,"aria-hidden":"true"})," 安装包为离线示例，不会真实下载、安装或读取 Cookie 原文"]}),(0,x.jsxs)("div",{className:"media-studios-perks","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:258:11:div",children:[(0,x.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:259:13:b",children:"装好之后可以做什么"}),(0,x.jsxs)("div",{className:"media-studios-perk","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:260:13:div",children:[(0,x.jsx)("i",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:260:49:i",children:"1"}),(0,x.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:260:57:span",children:"一键采集小红书、抖音的爆款图文与视频（示例）"})]}),(0,x.jsxs)("div",{className:"media-studios-perk","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:261:13:div",children:[(0,x.jsx)("i",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:261:49:i",children:"2"}),(0,x.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:261:57:span",children:"素材按任务归档到本机素材库，可继续二次创作"})]}),(0,x.jsxs)("div",{className:"media-studios-perk","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:262:13:div",children:[(0,x.jsx)("i",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:262:49:i",children:"3"}),(0,x.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:262:57:span",children:"把选中素材带入创作工坊，保留来源备注"})]})]}),(0,x.jsxs)("div",{className:"media-studios-update-badge","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:264:11:div",children:[(0,x.jsx)(we,{size:13,"aria-hidden":"true"}),(0,x.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:266:13:span",children:"v3.7.9 更新：支持小红书笔记与抖音视频一键入库（示例）"})]})]}),(0,x.jsxs)("section",{className:"media-studios-tutorial-card","aria-label":"分步安装教程","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:270:9:section",children:[(0,x.jsxs)("div",{className:"media-studios-tutorial-head","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:271:11:div",children:[(0,x.jsxs)("div",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:272:13:div",children:[(0,x.jsxs)("div",{className:"media-studios-tut-title","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:273:15:div",children:[(0,x.jsx)("h2",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:274:17:h2",children:"分步安装教程"}),(0,x.jsx)("span",{className:"media-studios-tag","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:275:17:span",children:"4 步完成 · 示例"})]}),(0,x.jsxs)("small",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:277:15:small",children:["以 ",B.label," 为例 · 大约需要 2 分钟"]})]}),(0,x.jsxs)("div",{className:"media-studios-tut-progress","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:279:13:div",children:[(0,x.jsxs)("span",{"data-media-studios-ext-progress":!0,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:280:15:span",children:["第 ",n+1," / ",S.length," 步"]}),(0,x.jsx)("div",{className:"media-studios-progress-dots","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:281:15:div",children:S.map((I,G)=>(0,x.jsx)("i",{className:G<n?"is-done":G===n?"is-on":"","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:283:19:i"},G))})]})]}),(0,x.jsx)("ol",{className:"media-studios-ext-steps","data-media-studios-browser-active":s,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:289:11:ol",children:S.map((I,G)=>{let te=G===n,m=G<n;return(0,x.jsxs)("li",{className:`media-studios-ext-step${te?" is-active":""}${m?" is-done":""}`,"data-media-studios-ext-step-item":G,"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:294:17:li",children:[(0,x.jsxs)(R,{type:"button",className:"media-studios-ext-step-head","aria-current":te?"step":void 0,"aria-expanded":te,"data-media-studios-ext-step":G,onClick:()=>F(G),children:[(0,x.jsx)("span",{className:"media-studios-ext-step-no","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:307:21:span",children:m?(0,x.jsx)(Ie,{size:13}):`0${G+1}`}),(0,x.jsxs)("span",{className:"media-studios-ext-step-title","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:308:21:span",children:[(0,x.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:308:68:b",children:I.title}),(0,x.jsx)("em",{className:"media-studios-tag","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:308:87:em",children:I.badge})]}),(0,x.jsx)("span",{className:"media-studios-ext-step-state","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:309:21:span",children:m?(0,x.jsx)(Ie,{size:14}):te?(0,x.jsx)(Ke,{size:15}):(0,x.jsx)(Ae,{size:13})})]}),(0,x.jsxs)("div",{className:"media-studios-ext-step-body","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:313:19:div",children:[(0,x.jsx)("p",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:314:21:p",children:I.desc}),(0,x.jsxs)("div",{className:"media-studios-ext-demo","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:315:21:div",children:[G===0?(0,x.jsxs)(x.Fragment,{children:[(0,x.jsxs)("span",{className:"media-studios-demo-chip","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:318:27:span",children:[(0,x.jsx)(Lt,{size:14,"aria-hidden":"true"}),(0,x.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:318:109:b",children:Mr(s)}),(0,x.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:318:145:span",children:"2.4 MB · 示例"})]}),(0,x.jsxs)("span",{className:"media-studios-demo-chip","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:319:27:span",children:[(0,x.jsx)(Gt,{size:14,"aria-hidden":"true"}),(0,x.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:319:112:span",children:"解压到"}),(0,x.jsxs)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:319:128:b",children:[B.folder,"/"]})]})]}):null,G===1?(0,x.jsxs)("div",{className:"media-studios-addrbar","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:323:25:div",children:[(0,x.jsx)(lt,{size:14,"aria-hidden":"true"}),(0,x.jsx)("code",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:325:27:code",children:B.url}),(0,x.jsxs)(R,{type:"button",className:"media-studios-mini-btn",onClick:N,children:[(0,x.jsx)(yt,{size:12,"aria-hidden":"true"})," 复制地址（仅提示）"]})]}):null,G===2?(0,x.jsxs)("span",{className:"media-studios-toggle-mock","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:332:25:span",children:[(0,x.jsx)("i",{"aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:333:27:i"}),B.id==="firefox"?"允许临时载入附加组件（示意）":"开发者模式 · 已开启（示意）"]}):null,G===3?(0,x.jsxs)(x.Fragment,{children:[(0,x.jsxs)("span",{className:"media-studios-demo-chip","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:339:27:span",children:[(0,x.jsx)(Gt,{size:14,"aria-hidden":"true"}),(0,x.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:339:112:span",children:"选中目录"}),(0,x.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:339:129:b",children:B.folder})]}),(0,x.jsxs)("span",{className:"media-studios-demo-chip","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:340:27:span",children:[(0,x.jsx)(Js,{size:14,"aria-hidden":"true"}),(0,x.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:340:105:span",children:"固定到工具栏"}),(0,x.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:340:124:b",children:"知源 v3.7.9（示例）"})]})]}):null]})]})]},`${s}-${G}`)})}),(0,x.jsxs)("div",{className:"media-studios-after-box","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:350:11:div",children:[(0,x.jsxs)("div",{className:"media-studios-after-title","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:351:13:div",children:[(0,x.jsx)(we,{size:14,"aria-hidden":"true"})," 装好之后 · 3 步开始采集（示例）"]}),(0,x.jsx)("div",{className:"media-studios-after-flow","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:352:13:div",children:Cr.map((I,G)=>(0,x.jsxs)("span",{className:"media-studios-after-item","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:354:17:span",children:[(0,x.jsxs)("span",{className:"media-studios-after-node","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:355:19:span",children:[(0,x.jsx)("i",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:355:62:i",children:G+1}),I]}),G<Cr.length-1?(0,x.jsx)(Ke,{size:14,"aria-hidden":"true"}):null]},I))})]}),(0,x.jsxs)("div",{className:"media-studios-tut-foot","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:362:11:div",children:[(0,x.jsxs)("p",{className:"media-studios-tut-tip","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:363:13:p",children:[(0,x.jsx)(Me,{size:14,"aria-hidden":"true"}),(0,x.jsxs)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:365:15:span",children:["当前展开：",(0,x.jsx)("b",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:365:26:b",children:g.title}),"。装好后打开小红书或抖音页面，点击工具栏里的知源图标即可采集；本页所有状态仅作页内演示。"]})]}),(0,x.jsxs)("div",{className:"media-studios-tut-btns","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/src/features/super-workbench-pages/media-studios/ExtensionPage.tsx:367:13:div",children:[(0,x.jsxs)(R,{type:"button",className:"media-studios-ghost-btn",disabled:n===0,onClick:c,children:[(0,x.jsx)(ia,{size:15,"aria-hidden":"true"})," 上一步"]}),(0,x.jsxs)(R,{type:"button",className:"media-studios-primary","data-media-studios-ext-next":"true",onClick:q,children:[n===S.length-1?"完成（仅提示）":"下一步"," ",(0,x.jsx)(Ke,{size:15,"aria-hidden":"true"})]})]})]})]})]}),(0,x.jsx)(Ne,{children:"全程离线说明：不打开浏览器、不下载或安装扩展、不读取 Cookie / 登录态、不建立本地采集通道，也不会把示例状态展示为真实安装结果。"})]})}var Du=Zt({pageId:"panels",component:cu},{pageId:"product-images",component:uu},{pageId:"posters",component:pu},{pageId:"poster-remake",component:fu},{pageId:"detail-page",component:mu},{pageId:"moments",component:hu},{pageId:"voice",component:bu},{pageId:"digital-human",component:vu},{pageId:"extension",component:ku});var Ar={operations:{default:lc},"content-studios":{default:Oc},"media-studios":{default:Du}},xD=Ko(Ar);var Tn=20;function Pu(){let e=mt.spaces.map((a,t)=>({...a,mounted:!0,runningTasks:t===0?1:0,failOnce:!1,failure:null}));return{spaces:e,activeId:e[0].id,pendingSwitchTo:null,pendingUnmountId:null,nextNumber:1}}function yu(e,a){let t=e.trim();return t.length===0?"请输入空间名称。":t.length>Tn?`空间名称最多 ${Tn} 个字符。`:/[\u0000-\u001f\u007f]/u.test(t)?"空间名称不能包含控制字符。":a.some(s=>s.label===t)?"已有同名示例空间，请换一个名称。":null}function En(e){return e.spaces.find(a=>a.id===e.activeId)??e.spaces[0]}function Ha(e,a){return e.spaces.find(t=>t.id===a)}function xt(e,a){let t=Ha(e,a);return t===void 0||!t.mounted?"这个空间已经解除挂载。":e.spaces.filter(s=>s.mounted).length<=1?"至少保留一个已挂载的示例空间；当前工作台不能没有活动空间。":null}function An(e,a,t){let s=!1,o=e.spaces.map(n=>{if(n.id!==a)return n;let i=t(n);return i!==n&&(s=!0),i});return s?{...e,spaces:o}:e}function pf(e,a){let t=e.spaces.filter(s=>s.mounted&&s.id!==a);return(t.find(s=>s.state==="ready")??t[0])?.id??null}function Tr(e,a){switch(a.type){case"REQUEST_SWITCH":{let t=Ha(e,a.to);return t===void 0||t.id===e.activeId||!t.mounted?e:En(e).runningTasks>0?{...e,pendingSwitchTo:a.to,pendingUnmountId:null}:{...e,activeId:t.id,pendingSwitchTo:null,pendingUnmountId:null}}case"CANCEL_SWITCH":return e.pendingSwitchTo===null?e:{...e,pendingSwitchTo:null};case"SWITCH_NOW":{let t=Ha(e,a.to);return t===void 0||t.id===e.activeId||!t.mounted?e:{...e,activeId:t.id,pendingSwitchTo:null,pendingUnmountId:null}}case"ADD_SPACE":{let t=e.nextNumber,s=`sample-preview-${t}`;for(;e.spaces.some(n=>n.id===s);)t+=1,s=`sample-preview-${t}`;let o={id:s,label:a.label.trim(),state:"starting",sample:!0,mounted:!0,runningTasks:0,failOnce:a.failFirst,failure:null};return{spaces:[...e.spaces,o],activeId:s,pendingSwitchTo:null,pendingUnmountId:null,nextNumber:t+1}}case"START_BEGIN":return An(e,a.id,t=>!t.mounted||t.state!=="error"?t:{...t,state:"starting",failure:null});case"START_RESULT":return An(e,a.id,t=>t.state!=="starting"||!t.mounted?t:a.ok?{...t,state:"ready",failure:null,failOnce:!1}:{...t,state:"error",failOnce:!1,failure:"示例启动失败：未创建真实实例，也没有留下未关闭进程。可重试。"});case"MOUNT_SPACE":{if(e.pendingUnmountId!==null)return e;let t=Ha(e,a.id);return t===void 0||t.mounted?e:{...An(e,a.id,s=>({...s,mounted:!0,state:"starting",runningTasks:0,failure:null})),activeId:a.id,pendingSwitchTo:null}}case"REQUEST_UNMOUNT":return xt(e,a.id)!==null?e:{...e,pendingUnmountId:a.id,pendingSwitchTo:null};case"CANCEL_UNMOUNT":return e.pendingUnmountId===null?e:{...e,pendingUnmountId:null};case"CONFIRM_UNMOUNT":{let t=e.pendingUnmountId;if(t===null||xt(e,t)!==null)return e;let s={...An(e,t,n=>({...n,mounted:!1,state:"stopped",runningTasks:0,failure:null})),pendingUnmountId:null};if(e.activeId!==t)return s;let o=pf(s,t);return o===null?s:{...s,activeId:o}}default:return e}}var l=require("react/jsx-runtime"),hf={home:ct,agents:qt,tools:xa,projects:ya},Iu={control:Wt,space:we,group:ut,team:Ea,roles:Ga,architecture:Wt,projects:ya,tasks:Hs,review:Ga,persona:qt,archive:Ea,"product-hub":xa,position:oo,titles:ja,"video-script":$a,"live-script":$a,xiaohongshu:ja,"wechat-article":ja,panels:xa,"product-images":St,posters:St,"poster-remake":St,"detail-page":$a,moments:sa,voice:io,"digital-human":dt,extension:eo};function zr(e){return Vn.find(a=>a.id===e)}var Rr=class extends ie.Component{state={failed:!1};static getDerivedStateFromError(){return{failed:!0}}componentDidCatch(){}render(){return this.state.failed?(0,l.jsxs)("div",{className:"swb-placeholder","data-swb-view-error":!0,children:[(0,l.jsx)("span",{className:"swb-eyebrow",children:"预览边界"}),(0,l.jsx)("div",{className:"swb-placeholder-icon",children:(0,l.jsx)(Aa,{size:28,strokeWidth:1.6})}),(0,l.jsx)("h2",{children:this.props.label}),(0,l.jsx)("p",{children:"这个页面组件在离线预览中运行失败，外壳与导航仍然可用。"}),(0,l.jsxs)("div",{className:"swb-empty",children:[(0,l.jsx)("b",{children:"页面视图运行失败"}),(0,l.jsx)("p",{children:"没有发起真实任务或写入；请页面负责人在自己的预览中排查该组件。"})]})]}):this.props.children}};function Br(){let e=Vd(),a=lo(),{dark:t,setMode:s}=Jd(),o=el(e.search)??"control",n=co(o),i=(0,ie.useMemo)(()=>Ko(Ar),[]),[d,v]=(0,ie.useState)(n.group),[y,h]=(0,ie.useState)(()=>sl(n.group)),[k,L]=(0,ie.useState)(211),[j,C]=(0,ie.useState)(!1),[B,S]=(0,ie.useState)(!1),[g,w]=(0,ie.useState)(!0),[U,F]=(0,ie.useState)(!1),[c,q]=(0,ie.useReducer)(Tr,void 0,Pu),[de,ue]=(0,ie.useState)(!1),[N,u]=(0,ie.useState)(""),[I,G]=(0,ie.useState)(!1),[te,m]=(0,ie.useState)(null),[ee,$]=(0,ie.useState)(!1),[le,H]=(0,ie.useState)(mt.workspaces[0].ref),[me,Xe]=(0,ie.useState)({}),[Ca,Se]=(0,ie.useState)("当前为离线布局预览：仅界面示例，不连接执行服务、不创建会话。"),[ta,ae]=(0,ie.useState)([o]),[O,he]=(0,ie.useState)(null),Fa=(0,ie.useRef)(null),Ot=(0,ie.useRef)(null),vt=(0,ie.useRef)(null),nt=(0,ie.useRef)(null),ve=(0,ie.useRef)(new Map),ge=(0,ie.useRef)(null),Je=(0,ie.useRef)(c.activeId),ye=En(c),wa=ye.id;Je.current=wa;let kt=Xo(ye.state),_t=c.pendingSwitchTo===null?null:Ha(c,c.pendingSwitchTo)??null,qa=c.pendingUnmountId===null?null:Ha(c,c.pendingUnmountId)??null,Rn=qa===null?null:xt(c,qa.id),qr=mt.workspaces.filter(b=>b.spaceId===wa),Ro=qr.find(b=>b.ref===le)??null,vs=me[wa]??"",Ut=zr(d),$r=Wn(d),Bn=`${wa}::${le}`,Gr=b=>`${Bn}::${b}`;(0,ie.useEffect)(()=>{ae(b=>b.includes(o)?b:[...b,o])},[o]),(0,ie.useEffect)(()=>{v(n.group)},[n.group]),(0,ie.useLayoutEffect)(()=>{let b=vt.current;b&&(b.scrollTop=ve.current.get(Gr(o))??0)},[o,Bn]),(0,ie.useEffect)(()=>{if(!U)return;function b(be){Fa.current?.contains(be.target)||F(!1)}function V(be){be.key==="Escape"&&(F(!1),Ot.current?.focus())}return document.addEventListener("pointerdown",b),document.addEventListener("keydown",V),()=>{document.removeEventListener("pointerdown",b),document.removeEventListener("keydown",V)}},[U]);let Vr=c.spaces.filter(b=>b.state==="starting"&&b.mounted).map(b=>`${b.id}:${b.failOnce?"fail-once":"ok"}`).join("|");(0,ie.useEffect)(()=>{if(Vr.length===0)return;let b=c.spaces.filter(V=>V.state==="starting"&&V.mounted).map(V=>window.setTimeout(()=>{let be=!V.failOnce;q({type:"START_RESULT",id:V.id,ok:be}),V.id===Je.current&&Se(be?`示例空间「${V.label}」已就绪（界面演示）：空工作区、无历史会话、无草稿；未启动真实实例。`:`示例空间「${V.label}」启动失败（界面演示）：未创建真实实例，可重新尝试启动。`)},560));return()=>{for(let V of b)window.clearTimeout(V)}},[Vr]),(0,ie.useEffect)(()=>{if(_t===null&&qa===null)return;function b(V){V.key==="Escape"&&q(_t!==null?{type:"CANCEL_SWITCH"}:{type:"CANCEL_UNMOUNT"})}return document.addEventListener("keydown",b),()=>document.removeEventListener("keydown",b)},[_t,qa]);let Fu=(0,ie.useCallback)(b=>Se(b),[]),Bo=(0,ie.useCallback)(b=>{let V=co(b);v(V.group),F(!1),a({pathname:Nt,search:Qt(b)},{replace:!0})},[a]);function ks(){ae([o]),ve.current.clear()}function Nu(b){if(F(!1),ue(!1),b===wa)return;let V=Ha(c,b);if(V!==void 0){if(!V.mounted){H(""),$(!1),ks(),q({type:"MOUNT_SPACE",id:b}),Se(`正在重新挂载示例空间「${V.label}」：仅演示启动状态，不创建真实实例、不读取旧数据。`);return}if(ye.runningTasks>0){q({type:"REQUEST_SWITCH",to:b}),Se(`当前空间有 ${ye.runningTasks} 个任务运行中（示例）：请确认是否只切换界面视图；本预览不会停止、迁移或启动真实任务。`);return}Wr(b)}}function Wr(b){let V=Ha(c,b);V===void 0||!V.mounted||(q({type:"SWITCH_NOW",to:b}),H(mt.workspaces.find(be=>be.spaceId===b)?.ref??""),$(!1),ks(),Se(`已切换到「${V.label}」（${Xo(V.state).label}）：临时视图已切换，各空间草稿分开保存，不会带入上一空间内容。`))}function Mu(){ue(!0),u(""),G(!1),m(null)}function ju(b){b.preventDefault();let V=yu(N,c.spaces);if(V!==null){m(V);return}let be=N.trim(),rt=`sample-preview-${c.nextNumber}`;q({type:"ADD_SPACE",label:be,failFirst:I}),ue(!1),F(!1),m(null),H(""),Xe(Ds=>({...Ds,[rt]:""})),$(!1),ks(),Se(`正在准备示例空间「${be}」（界面演示）：尚未创建真实实例；成功后仍为空工作区、无历史会话。`)}function Au(b){let V=Ha(c,b);V===void 0||V.state!=="error"||(F(!1),q({type:"START_BEGIN",id:b}),Se(`正在重试启动示例空间「${V.label}」（界面演示）：未创建真实实例。`))}function Tu(b){let V=xt(c,b);if(V!==null){Se(V);return}F(!1),ue(!1),q({type:"REQUEST_UNMOUNT",id:b}),Se("解除挂载前请确认：不会删除示例目录、历史或草稿，也不会执行真实运行实例的关闭操作。")}function Eu(){let b=qa;if(b===null||xt(c,b.id)!==null)return;let V=b.id===wa,be=Tr(c,{type:"CONFIRM_UNMOUNT"});if(q({type:"CONFIRM_UNMOUNT"}),V){let rt=En(be);H(mt.workspaces.find(Ds=>Ds.spaceId===rt.id)?.ref??""),$(!1),ks(),Se(`已解除挂载「${b.label}」（界面演示），仅为示例元数据变更；已切换到「${rt.label}」，各空间草稿未迁移。`)}else Se(`已解除挂载「${b.label}」（界面演示）；未删除任何真实或示例数据。`)}function zu(b){if(b===le)return;H(b),ks();let V=mt.workspaces.find(be=>be.spaceId===wa&&be.ref===b);Se(V?`示例工作区已切换为「${V.label}」：不读取或写入真实文件，当前空间草稿保留。`:"已清除工作区选择：当前空间尚未选择工作区（示例），不会回落到个人目录。")}let Oo=(0,ie.useCallback)(b=>{Xe(V=>{let be=V[wa]??"",rt=typeof b=="function"?b(be):b;return rt===be?V:{...V,[wa]:rt}})},[wa]);function Ru(b){Oo(V=>{let be=V.replace(/\s+$/,"");return be?`${be} @${b} `:`@${b} `}),$(!0),Se(`已把 @${b} 填入共享草稿（未发送，不创建会话）。确认内容后可继续编辑。`)}function Bu(){if(!vs.trim()){Se("先写一条草稿也可以；目前尚未连接执行服务。");return}if(ye.state!=="ready"){Se("当前空间尚未启动（示例）：草稿保留在本地，未发送，也不会创建会话。");return}Se("草稿仍停留在界面：尚未连接 SDK，不能显示已发送。")}let Xr=(0,ie.useCallback)(()=>$(!0),[]),_o=(0,ie.useCallback)(()=>{$(!1)},[]);function Ou(b){let V=Wn(b);if(b===d){if(y){h(!1);return}h(!0),V.length>0&&n.group!==b&&Bo(V[0].id);return}v(b),h(!0),V.length>0&&n.group!==b&&Bo(V[0].id)}function _u(b){b.button===0&&(b.preventDefault(),ge.current={pointerId:b.pointerId,startX:b.clientX,startWidth:k},b.currentTarget.setPointerCapture?.(b.pointerId),C(!0))}function Uu(b){let V=ge.current;!V||V.pointerId!==b.pointerId||L(Wo(V.startWidth+(b.clientX-V.startX)))}function Kr(b){ge.current&&(ge.current=null,b.currentTarget.hasPointerCapture?.(b.pointerId)&&b.currentTarget.releasePointerCapture(b.pointerId),C(!1))}function Hu(b){if(b.key==="Enter"){b.preventDefault(),L(211);return}let V=tl(k,b.key);V!==null&&(b.preventDefault(),L(V))}function qu(b){ve.current.set(Gr(o),b.currentTarget.scrollTop)}let $u=(0,ie.useMemo)(()=>({open:ee,openPanel:Xr,closePanel:_o}),[ee,Xr,_o]),Gu={scope:{spaceId:ye.id,spaceLabel:ye.label,spaceState:ye.state,workspaceRef:Ro?.ref??null,workspaceLabel:Ro?.label??null,sessionRef:null},appearance:{dark:t,glow:g},capabilities:Yt,draft:vs,setDraft:Oo,assistant:$u,notify:Fu,overlayContainer:O,preview:!0};function Vu(b){let V=Iu[b.id];return(0,l.jsxs)("div",{className:"swb-placeholder","data-swb-placeholder":b.id,children:[(0,l.jsxs)("span",{className:"swb-eyebrow",children:[zr(b.group).label," · 页面占位"]}),(0,l.jsx)("div",{className:"swb-placeholder-icon",children:(0,l.jsx)(V,{size:28,strokeWidth:1.6})}),(0,l.jsx)("h2",{children:"这一页的内容还没有迁入"}),(0,l.jsxs)("p",{children:[b.label," · ",b.description]}),(0,l.jsxs)("div",{className:"swb-empty",children:[(0,l.jsxs)("b",{children:[b.label," · 内容待接入"]}),(0,l.jsx)("p",{children:b.previewNotice}),(0,l.jsx)("p",{className:"swb-empty-note",children:"当前仅验证外壳与导航；页面 owner 可在自己的 register.tsx 中接入组件，接入前一直保留此占位。"})]})]})}function Wu(b){let V=co(b),be=ol(V,i);if(be.kind==="placeholder")return Vu(V);if(be.kind==="missing-capabilities")return(0,l.jsxs)("div",{className:"swb-placeholder","data-swb-missing-capabilities":V.id,children:[(0,l.jsx)("span",{className:"swb-eyebrow",children:"离线预览 · 缺少能力"}),(0,l.jsx)("div",{className:"swb-placeholder-icon",children:(0,l.jsx)(Aa,{size:28,strokeWidth:1.6})}),(0,l.jsx)("h2",{children:V.label}),(0,l.jsx)("p",{children:"这个视图需要当前预览环境没有授予的能力，因此不会渲染，也不会模拟成功。"}),(0,l.jsxs)("div",{className:"swb-empty",children:[(0,l.jsxs)("b",{children:["缺少能力：",be.missing.join("、")]}),(0,l.jsx)("p",{children:V.previewNotice})]})]});let Ds=be.registration.component,Qu={...Gu,page:V,missingCapabilities:[]};return(0,l.jsx)(Rr,{label:V.label,children:(0,l.jsx)(ie.Suspense,{fallback:(0,l.jsxs)("div",{className:"swb-view-loading",role:"status",children:["正在载入「",V.label,"」视图…"]}),children:(0,l.jsx)(Ds,{...Qu})})})}function Xu(){let b=[{value:"",label:"尚未选择工作区"},...qr.map(V=>({value:V.ref,label:V.label}))];return(0,l.jsx)("div",{className:"swb-workspace-picker",children:(0,l.jsx)(jt,{id:"swb-workspace-select",variant:"field",label:"工作区",ariaLabel:"工作区",value:Ro?.ref??"",options:b,onChange:zu,hint:"仅改变示例范围，不读取或写入真实目录；与空间、项目分别命名。"})})}function Ku(){return(0,l.jsx)("aside",{className:"swb-assistant","aria-label":"AI 对话侧栏","data-swb-assistant-state":"open",children:(0,l.jsxs)("div",{className:"swb-assistant-inner",children:[(0,l.jsxs)("div",{className:"swb-assistant-heading",children:[(0,l.jsxs)("div",{children:[(0,l.jsx)("span",{className:"swb-eyebrow",children:"全局助手 · 离线草稿"}),(0,l.jsx)("b",{children:"AI 对话"})]}),(0,l.jsx)("div",{className:"swb-assistant-controls",children:(0,l.jsx)(W,{variant:"ghost",className:"swb-icon-button",onClick:_o,"aria-label":"关闭助手",title:"关闭助手",icon:(0,l.jsx)(la,{size:17,"aria-hidden":"true"})})})]}),(0,l.jsxs)("div",{className:"swb-assistant-context",children:[(0,l.jsxs)("span",{className:"swb-assistant-scope",children:[(0,l.jsx)("span",{className:`swb-status-dot swb-tone-${kt.tone}`,"aria-hidden":"true"}),ye.label," · ",kt.label]}),(0,l.jsxs)("span",{className:"swb-assistant-scope",children:[(0,l.jsx)(ya,{size:13})," ",Ro?.label??"尚未选择工作区"]})]}),ye.state!=="ready"&&(0,l.jsxs)("div",{className:"swb-assistant-offline",role:"status",children:[(0,l.jsx)(Me,{size:15})," 当前空间「",kt.label,"」：只能保留本地草稿，不能开启或发送会话。"]}),(0,l.jsxs)("div",{className:"swb-assistant-empty",children:[(0,l.jsx)("span",{className:"swb-orb",children:(0,l.jsx)(sa,{size:23})}),(0,l.jsx)("b",{children:"没有历史会话"}),(0,l.jsx)("p",{children:"先把想法写在草稿里。主会话与右侧助手共用同一条草稿，切换页面、放大或还原都不会清空。"}),(0,l.jsx)("small",{children:"当前没有可用的发送端口，输入只保存在本页内存，刷新即清空。"})]}),(0,l.jsxs)("div",{className:"swb-compose",children:[(0,l.jsx)(ne,{ref:nt,value:vs,onChange:b=>Oo(b.target.value),"aria-label":"助手草稿",placeholder:"交给总指挥，或 @ 指定岗位…（草稿不会发送）",rows:2,containerClassName:"swb-compose-field",className:"swb-compose-input"}),(0,l.jsxs)("div",{className:"swb-compose-foot",children:[(0,l.jsx)(W,{variant:"ghost",className:"swb-plus",onClick:()=>{Oo(b=>b.endsWith("@")?b:`${b}${b&&!/\s$/.test(b)?" ":""}@`),nt.current?.focus()},"aria-label":"插入提及",title:"插入 @ 提及",icon:(0,l.jsx)(Te,{size:17,"aria-hidden":"true"})}),(0,l.jsx)("span",{className:"swb-compose-hint",children:vs?`${vs.length} 字 · 草稿未发送`:"草稿只保存在本页"}),(0,l.jsx)("div",{className:"swb-toolbar-spacer"}),(0,l.jsx)("span",{className:"swb-compose-offline",children:"未连接 SDK"}),(0,l.jsx)(W,{variant:"primary",className:"swb-send",onClick:Bu,"aria-label":"发送（未接入）",title:"未连接发送通道，只能保留草稿",icon:(0,l.jsx)(Ft,{size:15,"aria-hidden":"true"})})]})]})]})})}return(0,l.jsxs)("div",{className:["swb","wb-ui",y&&!B?"swb-menu-open":"swb-menu-closed",B?"swb-focused":"",j?"swb-resizing":""].filter(Boolean).join(" "),"data-super-workbench-preview":!0,"data-swb-glow":g?"on":"off","data-swb-theme":t?"dark":"light","data-swb-space-state":ye.state,"data-swb-page":o,children:[(0,l.jsxs)("header",{className:"swb-topbar",children:[(0,l.jsxs)(qn,{to:{pathname:Nt,search:Qt("control")},className:"swb-brand","aria-label":"不加班超级工作台 · 返回平面指挥",children:[(0,l.jsx)("img",{src:_d,alt:""}),(0,l.jsx)("b",{children:"不加班超级工作台"})]}),(0,l.jsx)("span",{className:"swb-badge",children:"UI 预览 · 布局"}),(0,l.jsxs)("div",{className:"swb-space-switcher",ref:Fa,children:[(0,l.jsxs)(W,{ref:Ot,variant:"ghost",className:`swb-space-button ${U?"swb-open":""}`.trim(),onClick:()=>F(b=>!b),"aria-expanded":U,"aria-label":`工作空间：${ye.label}，${kt.label}`,title:"切换工作空间（示例）",children:[(0,l.jsx)("span",{className:`swb-status-dot swb-tone-${kt.tone}`,"aria-hidden":"true"}),(0,l.jsx)("span",{className:"swb-space-label",children:ye.label}),(0,l.jsx)("span",{className:"swb-space-state swb-space-state-full",children:kt.label}),(0,l.jsx)("span",{className:"swb-space-state swb-space-state-short",children:kt.shortLabel}),(0,l.jsx)(Ns,{size:15,className:U?"swb-rotate":""})]}),U&&(0,l.jsxs)("div",{className:"swb-popover",role:"dialog","aria-label":"切换工作空间",children:[(0,l.jsx)("small",{children:"工作空间 · 各空间数据相互隔离（示例）"}),c.spaces.map(b=>{let V=Xo(b.state),be=b.id===ye.id;return(0,l.jsxs)(W,{variant:"ghost",className:`${be?"swb-picked":""}${b.mounted?"":" swb-unmounted"}`.trim(),"aria-pressed":be,onClick:()=>Nu(b.id),children:[(0,l.jsxs)("span",{className:"swb-popover-row",children:[(0,l.jsx)("span",{className:`swb-status-dot swb-tone-${b.mounted?V.tone:"idle"}`,"aria-hidden":"true"}),(0,l.jsx)("b",{children:b.label}),b.runningTasks>0&&(0,l.jsxs)("span",{className:"swb-space-task-count",children:[b.runningTasks," 任务·示例"]})]}),(0,l.jsxs)("small",{children:[b.mounted?V.label:"已解除挂载 · 示例（点击重新挂载）",be?" · 当前空间":""]})]},b.id)}),ye.state==="error"&&(0,l.jsxs)("div",{className:"swb-space-error",role:"alert",children:[(0,l.jsx)(Aa,{size:15,"aria-hidden":"true"}),(0,l.jsxs)("div",{children:[(0,l.jsx)("b",{children:"示例空间未能就绪"}),(0,l.jsx)("small",{children:ye.failure??"没有可用的示例实例。"}),(0,l.jsx)(W,{variant:"ghost",onClick:()=>Au(ye.id),children:"重试启动（示例）"})]})]}),de?(0,l.jsxs)("form",{className:"swb-space-create",onSubmit:ju,children:[(0,l.jsx)("b",{children:"新建空空间（设计预览）"}),(0,l.jsx)("small",{children:"只新增此页内存中的示例；不会创建目录、启动实例或读取旧数据。"}),(0,l.jsx)(se,{id:"swb-new-space-name",label:"空间名称",value:N,maxLength:Tn+8,placeholder:"例如：新品筹备",autoComplete:"off","aria-invalid":te!==null,"aria-describedby":te===null?void 0:"swb-new-space-error",onChange:b=>{u(b.target.value),te!==null&&m(null)}}),te!==null&&(0,l.jsx)("span",{id:"swb-new-space-error",className:"swb-space-form-error",role:"alert",children:te}),(0,l.jsx)(en,{checked:I,onChange:G,label:"首次启动失败，演示重试（可选）",className:"swb-space-check",containerClassName:"swb-space-check-field"}),(0,l.jsxs)("div",{className:"swb-space-form-actions",children:[(0,l.jsx)(W,{variant:"ghost",onClick:()=>{ue(!1),m(null)},children:"取消"}),(0,l.jsx)(W,{type:"submit",variant:"ghost",className:"swb-space-create-submit",icon:(0,l.jsx)(Te,{size:14,"aria-hidden":"true"}),children:"创建示例空间"})]})]}):(0,l.jsx)(W,{variant:"ghost",className:"swb-popover-action",onClick:Mu,icon:(0,l.jsx)(Te,{size:16,"aria-hidden":"true"}),children:"新建空空间（设计预览）"}),(0,l.jsxs)("div",{className:"swb-space-admin",role:"group","aria-label":"当前空间管理（设计预览）",children:[(0,l.jsx)(W,{variant:"ghost",disabled:xt(c,ye.id)!==null,title:xt(c,ye.id)??"解除当前空间的界面挂载，不删除数据",onClick:()=>Tu(ye.id),icon:(0,l.jsx)(Aa,{size:14,"aria-hidden":"true"}),children:"解除挂载当前空间（示例）"}),(0,l.jsx)("small",{children:"仅改变此页的演示挂载关系；不停止任务、不删文件或草稿。"})]}),(0,l.jsx)("small",{className:"swb-popover-foot",children:"仅切换界面示例，不启动真实实例，不读取个人目录或旧工作台数据。"})]})]}),(0,l.jsx)("div",{className:"swb-toolbar-spacer"}),(0,l.jsxs)("div",{className:"swb-topbar-actions",children:[(0,l.jsx)(W,{variant:"ghost",className:"swb-chip-button",onClick:()=>Bo("review"),"aria-label":"待我审核",title:"待我审核（离线示例）",icon:(0,l.jsx)(Ga,{size:17,"aria-hidden":"true"}),children:(0,l.jsx)("span",{className:"swb-chip-text",children:"待我审核"})}),(0,l.jsx)(W,{variant:"ghost",className:`swb-chip-button ${g?"swb-active":""}`.trim(),onClick:()=>w(b=>!b),"aria-pressed":g,"aria-label":g?"关闭炫光":"开启炫光",title:g?"关闭炫光背景":"开启炫光背景",icon:(0,l.jsx)(we,{size:17,"aria-hidden":"true"}),children:(0,l.jsx)("span",{className:"swb-chip-text",children:"炫光"})}),(0,l.jsx)(W,{variant:"ghost",className:"swb-icon-button",onClick:()=>s(t?"light":"dark"),"aria-label":t?"切换浅色主题":"切换深色主题",title:t?"切换浅色主题":"切换深色主题",icon:t?(0,l.jsx)(so,{size:18,"aria-hidden":"true"}):(0,l.jsx)(Ks,{size:18,"aria-hidden":"true"})}),(0,l.jsx)(W,{variant:"ghost",className:`swb-chip-button ${ee?"swb-active":""}`.trim(),onClick:()=>{ee?_o():$(!0)},"aria-label":"AI 对话","aria-pressed":ee,title:"AI 对话（本地草稿预览）",icon:(0,l.jsx)(sa,{size:17,"aria-hidden":"true"}),children:(0,l.jsx)("span",{className:"swb-chip-text",children:"AI 对话"})}),(0,l.jsx)(W,{variant:"ghost",className:"swb-icon-button",onClick:()=>S(b=>!b),"aria-label":B?"退出专注视图":"专注视图","aria-pressed":B,title:B?"退出专注视图":"专注视图（收起左侧导航）",icon:B?(0,l.jsx)(Vs,{size:18,"aria-hidden":"true"}):(0,l.jsx)(Gs,{size:18,"aria-hidden":"true"})})]})]}),(0,l.jsxs)("div",{className:"swb-body",children:[!B&&(0,l.jsx)("nav",{className:"swb-rail","aria-label":"一级导航",children:Vn.map(b=>{let V=hf[b.id],be=b.id===d;return(0,l.jsxs)(W,{variant:"ghost",onClick:()=>Ou(b.id),className:be?"swb-selected":"","aria-current":be?"page":void 0,title:b.description,children:[(0,l.jsx)(V,{size:21,strokeWidth:1.7}),(0,l.jsx)("span",{children:al[b.id]})]},b.id)})}),!B&&y&&(0,l.jsxs)("div",{className:`swb-sidebar ${j?"swb-sidebar-resizing":""}`,style:{"--swb-menu-w":`${k}px`},"data-swb-secondary-width":k,children:[(0,l.jsxs)("aside",{className:"swb-menu","aria-label":`${Ut.label}二级导航`,children:[(0,l.jsxs)("div",{className:"swb-menu-heading",children:[(0,l.jsxs)("div",{children:[(0,l.jsx)("b",{children:Ut.label}),(0,l.jsx)("small",{children:Ut.description})]}),(0,l.jsx)(W,{variant:"ghost",className:"swb-menu-collapse",onClick:()=>h(!1),"aria-label":"收起二级导航",title:"收起二级导航",icon:(0,l.jsx)(Na,{size:18,"aria-hidden":"true"})})]}),Ut.id==="projects"&&Xu(),$r.length>0&&(0,l.jsx)("div",{className:"swb-menu-list",children:$r.map(b=>{let V=Iu[b.id],be=b.id===o;return(0,l.jsxs)(W,{variant:"ghost",className:`swb-menu-item ${be?"swb-selected":""}`.trim(),onClick:()=>Bo(b.id),"aria-current":be?"page":void 0,children:[(0,l.jsx)(V,{size:17,strokeWidth:1.7}),(0,l.jsx)("span",{children:b.label})]},b.id)})}),(Ut.id==="home"||Ut.id==="agents")&&(0,l.jsxs)(l.Fragment,{children:[(0,l.jsx)("small",{className:"swb-menu-label",children:"岗位快捷入口"}),(0,l.jsx)("p",{className:"swb-menu-note",children:"点击岗位把 @岗位 填入共享草稿，不会直接发出任务或创建会话。"}),(0,l.jsx)("div",{className:"swb-role-chips",children:["运营策划","视觉设计","视频制作","数据分析"].map(b=>(0,l.jsxs)(W,{variant:"ghost",className:"swb-role-chip",onClick:()=>Ru(b),children:["@ ",b]},b))})]}),(0,l.jsxs)("div",{className:"swb-menu-foot",children:[(0,l.jsx)("span",{children:"示例仅保存在本页 · 刷新即清空"}),(0,l.jsx)("span",{children:"拖动右缘调宽 · 双击/Enter 复位"})]})]}),(0,l.jsxs)("div",{className:"swb-resizer",role:"separator","aria-orientation":"vertical","aria-label":"调整二级导航宽度","aria-valuemin":174,"aria-valuemax":315,"aria-valuenow":k,title:"拖动调整二级导航宽度 · 双击复位 · 方向键微调",tabIndex:0,onPointerDown:_u,onPointerMove:Uu,onPointerUp:Kr,onPointerCancel:Kr,onDoubleClick:()=>L(211),onKeyDown:Hu,children:[(0,l.jsx)("span",{className:"swb-resizer-grip","aria-hidden":"true"}),j&&(0,l.jsxs)("span",{className:"swb-resizer-value","aria-hidden":"true",children:[k,"px"]})]})]}),(0,l.jsxs)("div",{className:"swb-workspace",children:[!B&&!y&&(0,l.jsx)(W,{variant:"ghost",className:"swb-reopen-menu",onClick:()=>h(!0),"aria-label":"展开二级导航",title:"展开二级导航",icon:(0,l.jsx)(Ma,{size:17,"aria-hidden":"true"})}),(0,l.jsxs)("main",{className:"swb-main",children:[(0,l.jsxs)("div",{className:"swb-main-heading",children:[(0,l.jsxs)("div",{className:"swb-heading-copy",children:[(0,l.jsxs)("span",{className:"swb-eyebrow",children:[n.group==="home"?"总控台":zr(n.group).label," · 离线预览"]}),(0,l.jsx)("h1",{children:n.label})]}),(0,l.jsx)("div",{className:"swb-heading-actions",children:(0,l.jsxs)("span",{className:"swb-connection",title:"当前预览不连接任何执行服务",children:[(0,l.jsx)(ea,{size:14})," 离线预览 · 未连接执行服务"]})})]}),(0,l.jsxs)("div",{className:"swb-notice",role:"status","aria-live":"polite",children:[(0,l.jsx)(Me,{size:15}),(0,l.jsx)("span",{children:Ca})]}),(0,l.jsx)("div",{className:"swb-viewport",ref:vt,onScroll:qu,children:ta.map(b=>{let V=co(b);return(0,l.jsx)("section",{className:"swb-view-pane","data-swb-page-pane":b,hidden:b!==o,"aria-label":V.label,children:Wu(b)},`${Bn}::${b}`)})})]}),ee&&Ku(),_t!==null&&(0,l.jsx)("div",{className:"swb-space-confirm-layer",role:"presentation",onMouseDown:b=>{b.target===b.currentTarget&&q({type:"CANCEL_SWITCH"})},children:(0,l.jsxs)("div",{className:"swb-space-confirm",role:"alertdialog","aria-modal":"true","aria-labelledby":"swb-switch-task-title","aria-describedby":"swb-switch-task-desc",children:[(0,l.jsx)("span",{className:"swb-confirm-icon","aria-hidden":"true",children:(0,l.jsx)(Aa,{size:20})}),(0,l.jsxs)("div",{children:[(0,l.jsx)("h2",{id:"swb-switch-task-title",children:"当前空间有任务运行中（示例）"}),(0,l.jsxs)("p",{id:"swb-switch-task-desc",children:["「",ye.label,"」显示 ",ye.runningTasks," 个运行中任务。切换到「",_t.label,"」只改变界面视图， 不会停止、迁移或重新启动任务；两个空间的草稿继续分开保存。这里没有真实执行。"]}),(0,l.jsxs)("div",{className:"swb-confirm-actions",children:[(0,l.jsx)(W,{variant:"ghost",autoFocus:!0,onClick:()=>q({type:"CANCEL_SWITCH"}),children:"留在当前空间"}),(0,l.jsx)(W,{variant:"ghost",className:"swb-confirm-primary",onClick:()=>Wr(_t.id),children:"仅切换视图（演示）"})]})]})]})}),qa!==null&&(0,l.jsx)("div",{className:"swb-space-confirm-layer",role:"presentation",onMouseDown:b=>{b.target===b.currentTarget&&q({type:"CANCEL_UNMOUNT"})},children:(0,l.jsxs)("div",{className:"swb-space-confirm",role:"alertdialog","aria-modal":"true","aria-labelledby":"swb-unmount-title","aria-describedby":"swb-unmount-desc",children:[(0,l.jsx)("span",{className:"swb-confirm-icon","aria-hidden":"true",children:(0,l.jsx)(Aa,{size:20})}),(0,l.jsxs)("div",{children:[(0,l.jsxs)("h2",{id:"swb-unmount-title",children:["解除挂载「",qa.label,"」？（示例）"]}),(0,l.jsxs)("p",{id:"swb-unmount-desc",children:[qa.runningTasks>0?`此空间显示 ${qa.runningTasks} 个运行中任务。解除挂载仅改变当前工作台的界面挂载关系，本预览不会停止任务、关闭进程或删除文件；真实环境需先确认任务去向。`:"解除挂载仅取消当前工作台与该空间的界面关联，不删除空间目录、历史或草稿，也不会关闭真实运行实例。",Rn!==null?` ${Rn}`:" 确认后会自动切换到另一个已挂载示例空间。"]}),(0,l.jsxs)("div",{className:"swb-confirm-actions",children:[(0,l.jsx)(W,{variant:"ghost",autoFocus:!0,onClick:()=>q({type:"CANCEL_UNMOUNT"}),children:"不解除，保留挂载"}),(0,l.jsx)(W,{variant:"ghost",className:"swb-confirm-primary",disabled:Rn!==null,onClick:Eu,children:"确认解除挂载（演示）"})]})]})]})}),(0,l.jsx)("div",{className:"swb-overlay-host",ref:he})]})]}),(0,l.jsxs)("footer",{className:"swb-preview-footer",children:[(0,l.jsxs)("span",{className:"swb-footer-copy",children:[(0,l.jsx)(ea,{size:13})," 设计预览 · 纯离线 · 不创建会话、不发送任务、不写入真实数据"]}),(0,l.jsxs)("span",{className:"swb-footer-right",children:[(0,l.jsxs)("span",{className:"swb-footer-meta",children:["二级栏 ",!B&&y?`${k}px`:"已收起"," · ",Ia.length," 视图"]}),(0,l.jsx)(qn,{to:Nt,children:"退出预览，回到现有工作台"})]})]})]})}var Su=`/* 圆角版超级工作台壳。所有选择器限定在 .swb 内，不覆盖经典工作台与全局令牌。 */
[data-no996-views] .swb,
[data-no996-views] .swb *,
[data-no996-views] .swb *::before,
[data-no996-views] .swb *::after { box-sizing: border-box; }

[data-no996-views] .swb {
  --swb-ink: var(--foreground);
  --swb-muted: var(--muted-foreground);
  --swb-line: var(--border);
  --swb-line-strong: var(--input);
  --swb-accent: var(--primary);
  --swb-tone: color-mix(in srgb, var(--primary) 72%, var(--foreground));
  --swb-accent-soft: color-mix(in srgb, var(--primary) 10%, transparent);
  --swb-hover: color-mix(in srgb, var(--foreground) 5%, transparent);
  --swb-base: #e9ebef;
  --swb-surface: #fcfcfd;
  --swb-surface-soft: #f0f1f4;
  --swb-menu-bg: #f4f5f7;
  --swb-popover-bg: #ffffff;
  --swb-shadow-main: 0 24px 60px -38px rgba(28, 42, 61, .34), 0 1px 0 rgba(255, 255, 255, .8) inset;
  --swb-shadow-panel: 0 18px 40px -30px rgba(20, 30, 45, .3);
  --swb-shadow-pop: 0 22px 60px -20px rgba(15, 23, 42, .3);
  position: relative;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100dvh;
  max-width: 100vw;
  overflow: hidden;
  color: var(--swb-ink);
  font-family: 'Alibaba PuHuiTi', 'Microsoft YaHei', system-ui, sans-serif;
  font-size: 14px;
  line-height: 1.5;
  background: var(--swb-base);
}
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .swb {
  --swb-tone: color-mix(in srgb, #ff9a52 88%, #ffffff);
  --swb-accent-soft: color-mix(in srgb, var(--primary) 16%, transparent);
  --swb-hover: color-mix(in srgb, #ffffff 6%, transparent);
  --swb-base: #111214;
  --swb-surface: #1b1c1f;
  --swb-surface-soft: #24262a;
  --swb-menu-bg: #18191c;
  --swb-popover-bg: #222428;
  --swb-line: rgba(255, 255, 255, .075);
  --swb-line-strong: rgba(255, 255, 255, .13);
  --swb-shadow-main: 0 24px 60px -30px rgba(0, 0, 0, .8), 0 1px 0 rgba(255, 255, 255, .045) inset;
  --swb-shadow-panel: 0 18px 40px -26px rgba(0, 0, 0, .7);
  --swb-shadow-pop: 0 24px 64px -20px rgba(0, 0, 0, .85);
}
[data-no996-views] .swb[data-swb-glow="on"] {
  background:
    radial-gradient(58vw 42vh at 52% -10%, rgba(255, 214, 176, .86), transparent 72%),
    radial-gradient(38vw 40vh at 100% 104%, rgba(186, 228, 240, .55), transparent 74%),
    radial-gradient(32vw 34vh at 0% 100%, rgba(232, 212, 244, .5), transparent 76%),
    var(--swb-base);
}
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .swb[data-swb-glow="on"] {
  background:
    radial-gradient(58vw 46vh at 52% -12%, rgba(255, 100, 0, .16), transparent 72%),
    radial-gradient(46vw 46vh at 100% 106%, rgba(12, 58, 69, .62), transparent 76%),
    radial-gradient(40vw 40vh at 0% 100%, rgba(42, 31, 78, .62), transparent 78%),
    var(--swb-base);
}
[data-no996-views] .swb[data-swb-glow="off"] { background: var(--swb-base); }

[data-no996-views] .swb button,
[data-no996-views] .swb a,
[data-no996-views] .swb select,
[data-no996-views] .swb textarea { font: inherit; color: inherit; }
[data-no996-views] .swb button { cursor: pointer; }
[data-no996-views] .swb button:focus-visible,
[data-no996-views] .swb a:focus-visible,
[data-no996-views] .swb select:focus-visible,
[data-no996-views] .swb textarea:focus-visible,
[data-no996-views] .swb [tabindex]:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
[data-no996-views] .swb svg { flex: none; }
/* 共享 Button 的标签壳用 display:contents 让子内容继续参与旧壳的 flex 布局。 */
[data-no996-views] .swb .wb-btn__label { display: contents; }
[data-no996-views] .swb h1,
[data-no996-views] .swb h2,
[data-no996-views] .swb h3,
[data-no996-views] .swb p { margin: 0; }

/* 顶栏 58px */
[data-no996-views] .swb-topbar {
  position: relative;
  z-index: 30;
  flex: none;
  display: flex;
  align-items: center;
  gap: 10px;
  height: 58px;
  min-width: 0;
  padding: 0 18px 0 16px;
}
[data-no996-views] .swb-brand {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  flex: none;
  padding: 4px 2px;
  border-radius: 12px;
  text-decoration: none;
  white-space: nowrap;
}
[data-no996-views] .swb-brand img { width: 32px; height: 32px; object-fit: contain; }
[data-no996-views] .swb-brand b { font-size: 18px; font-weight: 700; letter-spacing: -.02em; }
[data-no996-views] .swb-badge {
  flex: none;
  padding: 3px 9px;
  border-radius: 99px;
  border: 1px solid var(--swb-line);
  background: color-mix(in srgb, var(--swb-surface) 58%, transparent);
  color: var(--swb-muted);
  font-size: 11px;
  white-space: nowrap;
}
[data-no996-views] .swb-icon-button,
[data-no996-views] .swb-chip-button,
[data-no996-views] .swb-space-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 36px;
  padding: 8px 11px;
  border: 0;
  border-radius: 12px;
  background: transparent;
  color: var(--swb-ink); font-size: 13px; font-weight: 400; line-height: 1.5;
  white-space: nowrap;
  transition: background .16s ease, color .16s ease, border-color .16s ease, transform .16s ease;
}
[data-no996-views] .swb-icon-button:hover,
[data-no996-views] .swb-chip-button:hover,
[data-no996-views] .swb-space-button:hover { background: color-mix(in srgb, var(--swb-surface) 82%, transparent); color: var(--swb-ink); }
[data-no996-views] .swb-icon-button { flex: none; width: 36px; padding: 0; }
[data-no996-views] .swb-chip-button { flex: none; }
[data-no996-views] .swb-chip-button.swb-active { background: var(--swb-accent-soft); color: var(--swb-tone); }
[data-no996-views] .swb button:active { transform: scale(.98); }
[data-no996-views] .swb-toolbar-spacer { flex: 1 1 auto; min-width: 0; }
[data-no996-views] .swb-topbar-actions { display: flex; align-items: center; gap: 4px; flex: none; }

/* 空间选择器 */
[data-no996-views] .swb-space-switcher { position: relative; flex: 0 1 auto; min-width: 0; }
[data-no996-views] .swb-space-button {
  max-width: 100%;
  min-width: 0;
  gap: 7px;
  padding: 7px 10px;
  border: 1px solid var(--swb-line);
  background: color-mix(in srgb, var(--swb-surface) 72%, transparent);
}
[data-no996-views] .swb-space-button.swb-open { border-color: var(--swb-line-strong); background: var(--swb-surface); }
[data-no996-views] .swb-space-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; font-size: 13px; font-weight: 600; }
[data-no996-views] .swb-space-state { flex: none; color: var(--swb-muted); font-size: 11px; }
[data-no996-views] .swb-space-state-short { display: none; }
[data-no996-views] .swb-status-dot {
  display: inline-block;
  flex: none;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #8b929c;
  box-shadow: 0 0 0 3px color-mix(in srgb, #8b929c 16%, transparent);
}
[data-no996-views] .swb-tone-ok { background: #2fa273; box-shadow: 0 0 0 3px color-mix(in srgb, #2fa273 16%, transparent); }
[data-no996-views] .swb-tone-idle { background: #8b929c; box-shadow: 0 0 0 3px color-mix(in srgb, #8b929c 16%, transparent); }
[data-no996-views] .swb-tone-busy { background: #d98a1f; box-shadow: 0 0 0 3px color-mix(in srgb, #d98a1f 18%, transparent); }
[data-no996-views] .swb-tone-error { background: #dc2626; box-shadow: 0 0 0 3px color-mix(in srgb, #dc2626 18%, transparent); }
[data-no996-views] .swb-rotate { transform: rotate(180deg); }
[data-no996-views] .swb-popover {
  position: absolute;
  z-index: 40;
  top: 46px;
  left: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
  width: min(324px, calc(100vw - 28px));
  padding: 10px;
  border-radius: 18px;
  border: 1px solid var(--swb-line-strong);
  background: var(--swb-popover-bg);
  box-shadow: var(--swb-shadow-pop);
}
[data-no996-views] .swb-popover > small { padding: 8px 10px 5px; color: var(--swb-muted); font-size: 11px; line-height: 1.6; }
[data-no996-views] .swb-popover > button {
  display: flex; flex-direction: column; align-items: stretch; justify-content: flex-start;
  gap: 3px; width: 100%; height: auto; padding: 9px 11px; border: 0; border-radius: 12px;
  background: transparent; color: var(--swb-ink); font-size: 14px; font-weight: 400; line-height: 1.5;
  text-align: left; white-space: normal; transition: background .15s ease;
}
[data-no996-views] .swb-popover > button:hover { background: var(--swb-hover); color: var(--swb-ink); }
[data-no996-views] .swb-popover > button.swb-picked { background: var(--swb-accent-soft); }
[data-no996-views] .swb-popover-row { display: flex; align-items: center; gap: 8px; min-width: 0; }
[data-no996-views] .swb-popover-row b { font-size: 13px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
[data-no996-views] .swb-popover > button small { color: var(--swb-muted); font-size: 11px; }
[data-no996-views] .swb-popover .swb-popover-action {
  flex-direction: row;
  align-items: center;
  gap: 7px;
  margin-top: 5px;
  padding-top: 12px;
  border-top: 1px solid var(--swb-line);
  border-radius: 0 0 12px 12px;
  color: var(--swb-tone);
  font-size: 12.5px;
}
[data-no996-views] .swb-popover .swb-popover-action:hover { background: var(--swb-accent-soft); }
[data-no996-views] .swb-popover .swb-popover-foot { padding: 6px 10px 4px; font-size: 10.5px; }
[data-no996-views] .swb-popover > button:disabled { opacity: .52; cursor: not-allowed; background: transparent; }
[data-no996-views] .swb-popover > button.swb-unmounted { opacity: .68; }
[data-no996-views] .swb-popover > button.swb-unmounted:hover { opacity: 1; }
[data-no996-views] .swb-space-task-count {
  margin-left: auto;
  flex: none;
  border-radius: 99px;
  padding: 2px 6px;
  background: color-mix(in srgb, #d98a1f 13%, transparent);
  color: #9a5a0b;
  font-size: 9.5px;
  line-height: 1.4;
}
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .swb-space-task-count { color: #f2bd71; }
[data-no996-views] .swb-space-error {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin: 4px 0;
  padding: 10px 11px;
  border-radius: 13px;
  background: color-mix(in srgb, #dc2626 9%, var(--swb-surface));
  color: var(--swb-ink);
  font-size: 11.5px;
  line-height: 1.65;
}
[data-no996-views] .swb-space-error > svg { flex: none; margin-top: 2px; color: #c53a32; }
[data-no996-views] .swb-space-error b, [data-no996-views] .swb-space-error small { display: block; }
[data-no996-views] .swb-space-error b { font-size: 12px; }
[data-no996-views] .swb-space-error small { color: var(--swb-muted); }
[data-no996-views] .swb-space-error button {
  margin-top: 6px; height: auto; border: 1px solid var(--swb-line-strong);
  border-radius: 9px; padding: 4px 9px; background: var(--swb-surface);
  color: var(--swb-tone); font-size: 11px; font-weight: 600; line-height: 1.5;
}
[data-no996-views] .swb-space-error button:hover:not(:disabled) { background: var(--swb-surface); color: var(--swb-tone); }
[data-no996-views] .swb-space-create {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 4px 0;
  padding: 12px;
  border-radius: 14px;
  background: var(--swb-hover);
  border: 1px solid var(--swb-line);
}
[data-no996-views] .swb-space-create > b { font-size: 12.5px; }
[data-no996-views] .swb-space-create > small { color: var(--swb-muted); font-size: 10.5px; line-height: 1.6; }
[data-no996-views] .swb-space-create > .wb-field { gap: 6px; }
[data-no996-views] .swb-space-create .wb-field__label { margin-top: 3px; color: var(--swb-muted); font-size: 10.5px; font-weight: 600; line-height: 1.5; }
[data-no996-views] .swb-space-create .wb-input {
  width: 100%; height: auto; border: 1px solid var(--swb-line-strong); border-radius: 10px;
  padding: 0 10px; background: var(--swb-surface); color: var(--swb-ink); font-size: 12.5px;
}
[data-no996-views] .swb-space-create .wb-input:focus-within { border-color: var(--swb-tone); box-shadow: 0 0 0 2px var(--swb-accent-soft); }
[data-no996-views] .swb-space-create .wb-input:has(.wb-input__el[aria-invalid="true"]) { border-color: #c53a32; }
[data-no996-views] .swb-space-create .wb-input__el { height: auto; padding: 8px 0; color: var(--swb-ink); font-size: 12.5px; line-height: 1.5; }
[data-no996-views] .swb-space-check { display: flex; align-items: flex-start; gap: 6px; color: var(--swb-muted); font-size: 10.5px; line-height: 1.5; cursor: pointer; }
[data-no996-views] .swb-space-check input { margin: 1px 0 0; accent-color: var(--swb-tone); }
[data-no996-views] .swb-space-check .wb-checkbox__label { color: inherit; font-size: inherit; line-height: inherit; }
[data-no996-views] .swb-space-form-error { color: #c53a32; font-size: 10.5px; line-height: 1.5; }
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .swb-space-form-error { color: #ff9c93; }
[data-no996-views] .swb-space-form-actions { display: flex; justify-content: flex-end; gap: 6px; margin-top: 5px; }
[data-no996-views] .swb-space-form-actions > button {
  display: inline-flex; align-items: center; gap: 4px; height: auto;
  border: 1px solid var(--swb-line-strong); border-radius: 9px; padding: 6px 10px;
  background: var(--swb-surface); color: var(--swb-ink); font-size: 11px; font-weight: 550; line-height: 1.5;
}
[data-no996-views] .swb-space-form-actions > .swb-space-create-submit { border-color: transparent; background: var(--swb-tone); color: #fff; }
[data-no996-views] .swb-space-form-actions > button:hover:not(:disabled) { background: var(--swb-surface); color: var(--swb-ink); }
[data-no996-views] .swb-space-form-actions > .swb-space-create-submit:hover:not(:disabled) { background: var(--swb-tone); color: #fff; }
[data-no996-views] .swb-space-admin {
  display: flex;
  flex-direction: column;
  gap: 5px;
  margin-top: 3px;
  padding: 9px 3px 2px;
  border-top: 1px solid var(--swb-line);
}
[data-no996-views] .swb-space-admin button {
  display: inline-flex; align-items: center; align-self: flex-start; gap: 6px; height: auto;
  border: 0; border-radius: 9px; padding: 5px 7px; background: transparent;
  color: var(--swb-muted); font-size: 11px; font-weight: 400; line-height: 1.5; text-align: left;
}
[data-no996-views] .swb-space-admin button:hover:not(:disabled) { background: var(--swb-accent-soft); color: var(--swb-tone); }
[data-no996-views] .swb-space-admin button:disabled { opacity: .48; cursor: not-allowed; }
[data-no996-views] .swb-space-admin small { padding: 0 7px; color: var(--swb-muted); font-size: 10px; line-height: 1.55; }
[data-no996-views] .swb-space-confirm-layer {
  position: absolute;
  z-index: 70;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 22px;
  border-radius: inherit;
  background: color-mix(in srgb, #16181d 34%, transparent);
  backdrop-filter: blur(4px);
}
[data-no996-views] .swb-space-confirm {
  display: flex;
  align-items: flex-start;
  gap: 13px;
  width: min(455px, 100%);
  padding: 22px;
  border-radius: 22px;
  border: 1px solid var(--swb-line-strong);
  background: var(--swb-popover-bg);
  color: var(--swb-ink);
  box-shadow: var(--swb-shadow-pop);
}
[data-no996-views] .swb-confirm-icon {
  display: grid;
  place-items: center;
  flex: none;
  width: 38px;
  height: 38px;
  border-radius: 13px;
  background: color-mix(in srgb, #d98a1f 14%, transparent);
  color: #b46f16;
}
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .swb-confirm-icon { color: #f2bd71; }
[data-no996-views] .swb-space-confirm > div { min-width: 0; }
[data-no996-views] .swb-space-confirm h2 { margin: 2px 0 7px; font-size: 16px; line-height: 1.45; letter-spacing: -.01em; }
[data-no996-views] .swb-space-confirm p { margin: 0; color: var(--swb-muted); font-size: 12px; line-height: 1.8; overflow-wrap: anywhere; }
[data-no996-views] .swb-confirm-actions { display: flex; justify-content: flex-end; flex-wrap: wrap; gap: 7px; margin-top: 16px; }
[data-no996-views] .swb-confirm-actions button {
  min-height: 34px; height: auto; border: 1px solid var(--swb-line-strong); border-radius: 11px;
  padding: 7px 12px; background: var(--swb-surface); color: var(--swb-ink); font-size: 12px; font-weight: 550; line-height: 1.5;
}
[data-no996-views] .swb-confirm-actions .swb-confirm-primary { border-color: transparent; background: var(--swb-tone); color: #fff; }
[data-no996-views] .swb-confirm-actions button:disabled { opacity: .48; cursor: not-allowed; }
[data-no996-views] .swb-confirm-actions button:focus-visible { outline: 2px solid var(--swb-tone); outline-offset: 2px; }
[data-no996-views] .swb-confirm-actions button:hover:not(:disabled) { background: var(--swb-surface); color: var(--swb-ink); }
[data-no996-views] .swb-confirm-actions .swb-confirm-primary:hover:not(:disabled) { background: var(--swb-tone); color: #fff; }

/* 主体与一级栏 74px */
[data-no996-views] .swb-body {
  position: relative;
  flex: 1;
  display: flex;
  gap: 10px;
  min-height: 0;
  min-width: 0;
  padding: 0 14px 6px 10px;
}
[data-no996-views] .swb-rail {
  flex: none;
  display: flex;
  flex-direction: column;
  gap: 4px;
  width: 74px;
  padding: 8px 3px 6px;
  overflow-y: auto;
  scrollbar-width: none;
}
[data-no996-views] .swb-rail::-webkit-scrollbar { display: none; }
[data-no996-views] .swb-rail button {
  position: relative;
  display: flex;
  flex: none;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  width: 100%;
  height: auto;
  padding: 10px 2px;
  border: 0;
  border-radius: 16px;
  background: transparent;
  color: var(--swb-muted);
  font-size: 12px;
  font-weight: 400;
  line-height: 1.2;
  transition: background .16s ease, color .16s ease;
}
[data-no996-views] .swb-rail button:hover { background: var(--swb-hover); color: var(--swb-ink); }
[data-no996-views] .swb-rail button.swb-selected { background: color-mix(in srgb, var(--swb-surface) 86%, transparent); color: var(--swb-tone); font-weight: 600; box-shadow: 0 10px 22px -18px rgba(20, 30, 45, .4), 0 1px 0 rgba(255, 255, 255, .6) inset; }
[data-no996-views] .swb-rail button.swb-selected::before {
  content: '';
  position: absolute;
  left: -3px;
  top: 50%;
  width: 3px;
  height: 22px;
  margin-top: -11px;
  border-radius: 99px;
  background: var(--primary);
}
/* 二级导航 174–315px，默认 211px */
[data-no996-views] .swb-sidebar {
  position: relative;
  flex: none;
  display: flex;
  width: calc(var(--swb-menu-w, 211px) + 9px);
  min-width: 0;
}
[data-no996-views] .swb-menu {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  padding: 14px 10px 12px;
  overflow-y: auto;
  overflow-x: hidden;
  border-radius: 22px;
  border: 1px solid var(--swb-line);
  background: var(--swb-menu-bg);
  box-shadow: var(--swb-shadow-panel);
  scrollbar-width: thin;
}
[data-no996-views] .swb-menu-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  flex: none;
  padding: 2px 6px 12px;
}
[data-no996-views] .swb-menu-heading b { display: block; font-size: 19px; font-weight: 700; letter-spacing: -.02em; line-height: 1.3; }
[data-no996-views] .swb-menu-heading small { display: block; margin-top: 3px; color: var(--swb-muted); font-size: 11px; line-height: 1.5; }
[data-no996-views] .swb-menu-collapse {
  display: grid;
  place-items: center;
  flex: none;
  width: 30px;
  height: 30px;
  padding: 0;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: var(--swb-muted);
  transition: background .15s ease, color .15s ease;
}
[data-no996-views] .swb-menu-collapse:hover { background: var(--swb-hover); color: var(--swb-ink); }
[data-no996-views] .swb-menu-list { display: flex; flex-direction: column; gap: 2px; flex: none; }
[data-no996-views] .swb-menu-item {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 10px;
  flex: none;
  width: 100%;
  min-height: 40px;
  height: auto;
  padding: 9px 11px;
  border: 0;
  border-radius: 12px;
  background: transparent;
  color: var(--swb-ink);
  text-align: left;
  font-size: 13.5px;
  font-weight: 400;
  line-height: 1.5;
  transition: background .15s ease, color .15s ease;
}
[data-no996-views] .swb-menu-item svg { opacity: .8; }
[data-no996-views] .swb-menu-item:hover { background: var(--swb-hover); }
[data-no996-views] .swb-menu-item.swb-selected {
  background: color-mix(in srgb, var(--primary) 13%, var(--swb-surface));
  color: var(--swb-tone);
  font-weight: 600;
}
[data-no996-views] .swb-menu-item.swb-selected svg { opacity: 1; }
[data-no996-views] .swb-item-arrow { margin-left: auto; opacity: .5 !important; }
[data-no996-views] .swb-menu-label {
  display: block;
  flex: none;
  margin: 16px 11px 7px;
  padding-top: 14px;
  border-top: 1px solid var(--swb-line);
  color: var(--swb-muted);
  font-size: 11px;
  letter-spacing: .02em;
}
[data-no996-views] .swb-menu-note {
  flex: none;
  padding: 0 11px 8px;
  color: var(--swb-muted);
  font-size: 11px;
  line-height: 1.7;
}
[data-no996-views] .swb-role-chips { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; flex: none; padding: 0 7px; }
[data-no996-views] .swb-role-chip {
  min-width: 0;
  height: auto;
  padding: 7px 4px;
  border: 0;
  border-radius: 10px;
  background: var(--swb-surface);
  color: var(--swb-ink);
  font-size: 12px;
  font-weight: 400;
  line-height: 1.5;
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  box-shadow: 0 0 0 1px var(--swb-line);
  transition: background .15s ease, color .15s ease, box-shadow .15s ease;
}
[data-no996-views] .swb-role-chip:hover { background: var(--swb-accent-soft); color: var(--swb-tone); box-shadow: 0 0 0 1px color-mix(in srgb, var(--primary) 24%, transparent); }
[data-no996-views] .swb-menu-foot {
  display: flex;
  flex-direction: column;
  gap: 3px;
  flex: none;
  margin-top: auto;
  padding: 20px 8px 0;
  color: var(--swb-muted);
  font-size: 10px;
  line-height: 1.6;
  opacity: .86;
}
[data-no996-views] .swb-workspace-picker {
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex: none;
  margin: 0 2px 12px;
  padding: 10px 10px 11px;
  border-radius: 14px;
  border: 1px solid var(--swb-line);
  background: var(--swb-surface);
}
[data-no996-views] .swb-workspace-picker .wb-field { gap: 6px; }
[data-no996-views] .swb-workspace-picker .wb-field__label { color: var(--swb-muted); font-size: 11px; font-weight: 400; line-height: 1.5; }
[data-no996-views] .swb-workspace-picker .wb-select {
  width: 100%;
  height: auto;
  min-width: 0;
  justify-content: space-between;
  gap: 6px;
  padding: 6px 8px;
  border-radius: 10px;
  border: 1px solid var(--swb-line-strong);
  background: var(--swb-surface-soft);
  color: var(--swb-ink);
  font-size: 12.5px;
  line-height: 1.4;
}
[data-no996-views] .swb-workspace-picker .wb-select:hover:not(:disabled),
[data-no996-views] .swb-workspace-picker .wb-select[aria-expanded="true"] { border-color: var(--swb-line-strong); background: var(--swb-surface-soft); }
[data-no996-views] .swb-workspace-picker .wb-field__hint { margin: 0; color: var(--swb-muted); font-size: 10.5px; line-height: 1.55; }
/* 右侧拖柄：可鼠标拖动、方向键微调、双击/Enter 复位 */
[data-no996-views] .swb-resizer {
  position: relative;
  display: grid;
  place-items: center;
  flex: none;
  width: 9px;
  cursor: col-resize;
  touch-action: none;
  border-radius: 8px;
}
[data-no996-views] .swb-resizer-grip { width: 3px; height: 30px; border-radius: 99px; background: transparent; transition: background .15s ease, height .15s ease; }
[data-no996-views] .swb-resizer:hover .swb-resizer-grip,
[data-no996-views] .swb-resizer:focus-visible .swb-resizer-grip,
[data-no996-views] .swb-sidebar-resizing .swb-resizer-grip { height: 44px; background: var(--primary); }
[data-no996-views] .swb-resizer:focus-visible { outline-offset: -2px; }
[data-no996-views] .swb-resizer-value {
  position: absolute;
  left: 12px;
  top: 22px;
  z-index: 15;
  padding: 2px 6px;
  border-radius: 6px;
  background: var(--swb-ink);
  color: var(--swb-surface);
  font-size: 10px;
  white-space: nowrap;
  pointer-events: none;
}
[data-no996-views] .swb-resizing { cursor: col-resize; }
[data-no996-views] .swb-resizing .swb-menu,
[data-no996-views] .swb-resizing .swb-main { pointer-events: none; }

/* 工作区与主面板 */
[data-no996-views] .swb-workspace {
  position: relative;
  flex: 1;
  display: flex;
  gap: 10px;
  align-items: stretch;
  min-width: 0;
  min-height: 0;
}
[data-no996-views] .swb-main {
  position: relative;
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 26px clamp(20px, 2.6vw, 36px) 0;
  border-radius: 26px;
  border: 1px solid var(--swb-line);
  background: var(--swb-surface);
  box-shadow: var(--swb-shadow-main);
  transition: background .3s ease, border-color .3s ease;
}
[data-no996-views] .swb-menu-closed:not(.swb-focused) .swb-main { padding-left: 68px; }
[data-no996-views] .swb-reopen-menu {
  position: absolute;
  left: 16px;
  top: 26px;
  z-index: 3;
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border: 0;
  border-radius: 12px;
  background: var(--swb-surface-soft);
  color: var(--swb-ink);
  box-shadow: 0 0 0 1px var(--swb-line);
  transition: background .16s ease, color .16s ease;
}
[data-no996-views] .swb-reopen-menu:hover { background: var(--swb-accent-soft); color: var(--swb-tone); }
[data-no996-views] .swb-main-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  flex: none;
  min-width: 0;
  margin-bottom: 14px;
}
[data-no996-views] .swb-heading-copy { min-width: 0; }
[data-no996-views] .swb-eyebrow { display: block; margin-bottom: 4px; color: var(--swb-muted); font-size: 11px; letter-spacing: .06em; line-height: 1.5; }
[data-no996-views] .swb-main h1 { margin: 0; color: var(--swb-ink); font-size: clamp(24px, 2.1vw, 32px); font-weight: 700; letter-spacing: -.03em; line-height: 1.2; }
[data-no996-views] .swb-heading-actions { display: flex; align-items: center; gap: 8px; flex: none; padding-top: 4px; }
[data-no996-views] .swb-connection {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 11px;
  border-radius: 99px;
  border: 1px solid var(--swb-line);
  background: var(--swb-surface-soft);
  color: var(--swb-muted);
  font-size: 11px;
  white-space: nowrap;
}
[data-no996-views] .swb-notice {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  flex: none;
  width: fit-content;
  max-width: 100%;
  margin-bottom: 16px;
  padding: 8px 12px;
  border-radius: 12px;
  border: 1px solid color-mix(in srgb, var(--primary) 16%, transparent);
  background: var(--swb-accent-soft);
  color: var(--swb-tone);
  font-size: 12px;
  line-height: 1.6;
}
[data-no996-views] .swb-notice svg { margin-top: 2px; }
[data-no996-views] .swb-notice span { min-width: 0; overflow-wrap: anywhere; }
[data-no996-views] .swb-viewport {
  position: relative;
  flex: 1;
  min-height: 0;
  min-width: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 0 2px 26px 0;
  scrollbar-width: thin;
}
[data-no996-views] .swb-view-pane { display: flex; flex-direction: column; min-width: 0; min-height: 100%; }
[data-no996-views] .swb-view-pane[hidden] { display: none !important; }
[data-no996-views] .swb-view-loading { padding: 48px 20px; color: var(--swb-muted); font-size: 13px; text-align: center; }

/* 页面占位与空态 */
[data-no996-views] .swb-placeholder {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100%;
  padding: 22px 12px 40px;
  text-align: center;
}
[data-no996-views] .swb-placeholder-icon {
  display: grid;
  place-items: center;
  width: 66px;
  height: 66px;
  border-radius: 21px;
  background: var(--swb-accent-soft);
  color: var(--swb-tone);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--primary) 20%, transparent);
}
[data-no996-views] .swb-placeholder h2 { margin: 14px 0 8px; color: var(--swb-ink); font-size: clamp(24px, 2.2vw, 30px); font-weight: 700; letter-spacing: -.02em; }
[data-no996-views] .swb-placeholder > p { max-width: 460px; margin: 0 0 22px; color: var(--swb-muted); font-size: 14px; line-height: 1.8; }
[data-no996-views] .swb-empty {
  width: 100%;
  max-width: 520px;
  margin-top: 4px;
  padding: 24px;
  border-radius: 22px;
  border: 1px solid var(--swb-line);
  background: var(--swb-surface-soft);
}
[data-no996-views] .swb-empty b { display: block; margin-bottom: 8px; color: var(--swb-ink); font-size: 15px; }
[data-no996-views] .swb-empty p { margin: 0 0 12px; color: var(--swb-muted); font-size: 13px; line-height: 1.8; }
[data-no996-views] .swb-empty .swb-empty-note { padding-top: 2px; font-size: 12px; opacity: .9; }
[data-no996-views] .swb-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-height: 37px;
  padding: 9px 15px;
  border: 0;
  border-radius: 12px;
  background: var(--swb-surface);
  color: var(--swb-ink);
  font-size: 13px;
  font-weight: 600;
  box-shadow: 0 0 0 1px var(--swb-line-strong);
  transition: background .16s ease, color .16s ease, transform .16s ease;
}
[data-no996-views] .swb-button:hover { background: var(--swb-accent-soft); color: var(--swb-tone); }
[data-no996-views] .swb-button-primary { background: var(--primary); color: #ffffff; box-shadow: none; }
[data-no996-views] .swb-button-primary:hover { background: color-mix(in srgb, var(--primary) 86%, #000000); color: #ffffff; }

/* 右侧共享草稿助手 312–520px */
[data-no996-views] .swb-assistant {
  position: relative;
  z-index: 2;
  display: flex;
  flex: none;
  flex-direction: column;
  width: clamp(312px, 23vw, 520px);
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  border-radius: 26px;
  border: 1px solid var(--swb-line);
  background: var(--swb-menu-bg);
  box-shadow: var(--swb-shadow-panel);
}
[data-no996-views] .swb-assistant-inner {
  display: flex;
  flex: 1;
  flex-direction: column;
  width: 100%;
  min-height: 0;
  padding: 20px 16px 16px;
  overflow-y: auto;
  scrollbar-width: thin;
}
[data-no996-views] .swb-assistant-heading { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; flex: none; }
[data-no996-views] .swb-assistant-heading b { display: block; color: var(--swb-ink); font-size: 18px; font-weight: 700; letter-spacing: -.02em; line-height: 1.3; }
[data-no996-views] .swb-assistant-controls { display: flex; gap: 4px; flex: none; }
[data-no996-views] .swb-assistant-context {
  display: flex;
  flex-direction: column;
  gap: 5px;
  flex: none;
  margin-top: 12px;
  padding: 10px 12px;
  border-radius: 14px;
  border: 1px solid var(--swb-line);
  background: color-mix(in srgb, var(--swb-surface) 76%, transparent);
  color: var(--swb-muted);
  font-size: 11px;
  line-height: 1.5;
}
[data-no996-views] .swb-assistant-scope { display: flex; align-items: center; gap: 6px; min-width: 0; overflow-wrap: anywhere; }
[data-no996-views] .swb-assistant-offline {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  flex: none;
  margin-top: 10px;
  padding: 9px 11px;
  border-radius: 12px;
  background: var(--swb-accent-soft);
  color: var(--swb-tone);
  font-size: 11.5px;
  line-height: 1.6;
}
[data-no996-views] .swb-assistant-offline svg { margin-top: 1px; }
[data-no996-views] .swb-assistant-empty {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 140px;
  padding: 20px 8px;
  text-align: center;
}
[data-no996-views] .swb-orb {
  display: grid;
  place-items: center;
  width: 52px;
  height: 52px;
  margin-bottom: 14px;
  border-radius: 18px;
  background: var(--swb-accent-soft);
  color: var(--swb-tone);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--primary) 18%, transparent);
}
[data-no996-views] .swb-assistant-empty b { margin-bottom: 7px; color: var(--swb-ink); font-size: 15px; }
[data-no996-views] .swb-assistant-empty p { max-width: 320px; color: var(--swb-muted); font-size: 12px; line-height: 1.8; }
[data-no996-views] .swb-assistant-empty small { max-width: 300px; margin-top: 12px; color: var(--swb-muted); font-size: 11px; line-height: 1.6; opacity: .9; }
[data-no996-views] .swb-compose {
  flex: none;
  padding: 11px 13px;
  border-radius: 18px;
  border: 1px solid var(--swb-line-strong);
  background: var(--swb-surface);
  transition: border-color .16s ease, box-shadow .16s ease;
}
[data-no996-views] .swb-compose:focus-within { border-color: color-mix(in srgb, var(--primary) 55%, var(--swb-line-strong)); box-shadow: 0 0 0 2px color-mix(in srgb, var(--primary) 15%, transparent); }
[data-no996-views] .swb-compose .wb-field { gap: 0; }
[data-no996-views] .swb-compose .wb-textarea { border: 0; border-radius: 0; background: transparent; }
[data-no996-views] .swb-compose textarea {
  display: block;
  width: 100%;
  min-height: 52px;
  max-height: 220px;
  padding: 0;
  border: 0;
  outline: none;
  resize: none;
  background: transparent;
  color: var(--swb-ink);
  font-size: 13px;
  line-height: 1.7;
}
[data-no996-views] .swb-compose textarea::placeholder { color: var(--swb-muted); opacity: .78; }
[data-no996-views] .swb-compose textarea:focus-visible { outline: none; }
[data-no996-views] .swb-compose-foot { display: flex; align-items: center; gap: 8px; min-width: 0; margin-top: 6px; }
[data-no996-views] .swb-plus {
  display: inline-grid;
  place-items: center;
  flex: none;
  width: 29px;
  height: 29px;
  padding: 0;
  border: 0;
  border-radius: 10px;
  background: var(--swb-surface-soft);
  color: var(--swb-ink);
  transition: background .15s ease, color .15s ease;
}
[data-no996-views] .swb-plus:hover { background: var(--swb-accent-soft); color: var(--swb-tone); }
[data-no996-views] .swb-compose-hint { min-width: 0; overflow: hidden; color: var(--swb-muted); font-size: 11px; text-overflow: ellipsis; white-space: nowrap; }
[data-no996-views] .swb-compose-offline { flex: none; color: var(--swb-muted); font-size: 10.5px; white-space: nowrap; }
[data-no996-views] .swb-send {
  display: inline-grid;
  place-items: center;
  flex: none;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 0;
  border-radius: 11px;
  background: var(--primary);
  color: #ffffff;
  opacity: .94;
  transition: background .16s ease, opacity .16s ease, transform .16s ease;
}
[data-no996-views] .swb-send:hover:not(:disabled) { background: color-mix(in srgb, var(--primary) 86%, #000000); color: #ffffff; opacity: 1; }
[data-no996-views] .swb-overlay-host { position: absolute; inset: 0; z-index: 35; pointer-events: none; }
[data-no996-views] .swb-overlay-host > * { pointer-events: auto; }

/* 开发预览页脚 */
[data-no996-views] .swb-preview-footer {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  min-height: 26px;
  padding: 0 22px 8px 94px;
  overflow: hidden;
  color: var(--swb-muted);
  font-size: 11px;
  line-height: 1.4;
  white-space: nowrap;
}
[data-no996-views] .swb-footer-copy { display: inline-flex; align-items: center; gap: 6px; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
[data-no996-views] .swb-footer-right { display: inline-flex; align-items: center; flex: none; gap: 12px; }
[data-no996-views] .swb-footer-meta { opacity: .82; }
[data-no996-views] .swb-preview-footer a { color: var(--swb-tone); text-decoration: none; }
[data-no996-views] .swb-preview-footer a:hover { text-decoration: underline; }

@media (max-width: 1080px) {
  [data-no996-views] .swb-badge { display: none; }
  [data-no996-views] .swb-chip-text { display: none; }
  [data-no996-views] .swb-chip-button { width: 36px; padding: 0; }
  [data-no996-views] .swb-space-state-full { display: none; }
  [data-no996-views] .swb-space-state-short { display: inline; }
  [data-no996-views] .swb-space-label { max-width: 150px; }
  [data-no996-views] .swb-footer-meta { display: none; }
}
@media (max-width: 960px) {
  [data-no996-views] .swb-assistant {
    position: absolute;
    z-index: 12;
    top: 0;
    right: 0;
    bottom: 0;
    width: min(360px, 100%);
    box-shadow: var(--swb-shadow-pop);
  }
}
@media (max-width: 860px) {
  [data-no996-views] .swb-topbar { gap: 6px; padding: 0 12px; }
  [data-no996-views] .swb-brand { gap: 7px; }
  [data-no996-views] .swb-brand img { width: 28px; height: 28px; }
  [data-no996-views] .swb-brand b { font-size: 16px; }
  [data-no996-views] .swb-space-button { gap: 6px; padding: 7px 8px; }
  [data-no996-views] .swb-space-label { max-width: 132px; font-size: 12px; }
  [data-no996-views] .swb-chip-button { width: 34px; }
  [data-no996-views] .swb-icon-button { width: 34px; }
  [data-no996-views] .swb-body { gap: 6px; padding: 0 8px 6px 6px; }
  [data-no996-views] .swb-rail { width: 66px; padding: 6px 2px; }
  [data-no996-views] .swb-rail button { padding: 9px 0; font-size: 11px; }
  [data-no996-views] .swb-main { padding: 22px 18px 0; border-radius: 22px; }
  [data-no996-views] .swb-menu-closed:not(.swb-focused) .swb-main { padding-left: 62px; }
  [data-no996-views] .swb-reopen-menu { left: 14px; top: 22px; }
  [data-no996-views] .swb-main-heading { margin-bottom: 12px; }
  [data-no996-views] .swb-connection { padding: 5px 9px; font-size: 10.5px; }
  [data-no996-views] .swb-notice { margin-bottom: 12px; }
  [data-no996-views] .swb-preview-footer { padding: 0 12px 6px; gap: 8px; }
  [data-no996-views] .swb-footer-copy { font-size: 10px; }
  [data-no996-views] .swb-assistant { border-radius: 22px; }
}
@media (max-width: 640px) {
  [data-no996-views] .swb-brand b { display: none; }
  [data-no996-views] .swb-sidebar { position: absolute; z-index: 16; left: 72px; top: 0; bottom: 0; }
  [data-no996-views] .swb-menu { box-shadow: var(--swb-shadow-pop); }
  [data-no996-views] .swb-footer-copy { display: none; }
  [data-no996-views] .swb-preview-footer { justify-content: flex-end; }
}
@media (prefers-reduced-motion: reduce) {
  [data-no996-views] .swb *,
  [data-no996-views] .swb *::before,
  [data-no996-views] .swb *::after { transition: none !important; animation: none !important; }
}

/*
 * operations 九视图局部样式。
 * 所有选择器限定在 .operations 作用域内，只消费圆角外壳与全局语义令牌（--swb-* / --primary /
 * --foreground 等），浅色、深色与炫光开关由外层令牌继承；不改全局 CSS，不使用外网资源。
 */

[data-no996-views] .operations {
  --operations-ink: var(--swb-ink, var(--foreground, #0a0b0d));
  --operations-muted: var(--swb-muted, var(--muted-foreground, #63666e));
  --operations-line: var(--swb-line, var(--border, rgba(9, 9, 11, .07)));
  --operations-line-strong: var(--swb-line-strong, var(--input, rgba(5, 29, 67, .13)));
  --operations-surface: var(--swb-surface, #fcfcfd);
  --operations-surface-soft: var(--swb-surface-soft, #f0f1f4);
  --operations-accent: var(--swb-accent, var(--primary, #ff6400));
  --operations-tone: var(--swb-tone, var(--primary, #ff6400));
  --operations-accent-soft: var(--swb-accent-soft, rgba(255, 100, 0, .1));
  --operations-hover: var(--swb-hover, rgba(5, 29, 67, .05));
  --operations-on-accent: #ffffff;
  --operations-radius-xl: 24px;
  --operations-radius-lg: 18px;
  --operations-radius-md: 14px;
  --operations-radius-sm: 12px;
  --operations-shadow: 0 22px 46px -34px rgba(24, 35, 52, .36), 0 1px 0 rgba(255, 255, 255, .72) inset;
  --operations-shadow-soft: 0 12px 28px -22px rgba(24, 35, 52, .32), 0 1px 0 rgba(255, 255, 255, .6) inset;
  --operations-sheen: rgba(255, 255, 255, .72);
  --operations-ok: #1f8f67;
  --operations-ok-soft: color-mix(in srgb, #1f8f67 12%, transparent);
  --operations-warn: #a8640d;
  --operations-warn-soft: color-mix(in srgb, #d98a1f 17%, transparent);
  --operations-danger: #bf3b2f;
  --operations-danger-soft: color-mix(in srgb, #dc2626 10%, transparent);
  --operations-info: #3567b0;
  --operations-info-soft: color-mix(in srgb, #4b7bc4 12%, transparent);
  --operations-neutral-soft: var(--operations-surface-soft);
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 14px;
  width: 100%;
  min-width: 0;
  padding-bottom: 4px;
  color: var(--operations-ink);
  font-size: 14px;
  line-height: 1.5;
  text-align: left;
}

:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .operations {
  --operations-tone: var(--swb-tone, #ff9a52);
  --operations-shadow: 0 26px 52px -34px rgba(0, 0, 0, .8), 0 1px 0 rgba(255, 255, 255, .045) inset;
  --operations-shadow-soft: 0 14px 32px -24px rgba(0, 0, 0, .7), 0 1px 0 rgba(255, 255, 255, .04) inset;
  --operations-sheen: rgba(255, 255, 255, .05);
  --operations-ok: #4cc79a;
  --operations-ok-soft: color-mix(in srgb, #4cc79a 14%, transparent);
  --operations-warn: #f0ad4e;
  --operations-warn-soft: color-mix(in srgb, #f0ad4e 15%, transparent);
  --operations-danger: #f08a7c;
  --operations-danger-soft: color-mix(in srgb, #f08a7c 13%, transparent);
  --operations-info: #7fb0f0;
  --operations-info-soft: color-mix(in srgb, #7fb0f0 14%, transparent);
  --operations-neutral-soft: rgba(255, 255, 255, .07);
}

[data-no996-views] .operations *,
[data-no996-views] .operations *::before,
[data-no996-views] .operations *::after { box-sizing: border-box; }
[data-no996-views] .operations h2,
[data-no996-views] .operations h3,
[data-no996-views] .operations h4,
[data-no996-views] .operations p { margin: 0; }
[data-no996-views] .operations button,
[data-no996-views] .operations a,
[data-no996-views] .operations select,
[data-no996-views] .operations input,
[data-no996-views] .operations textarea { font: inherit; color: inherit; }
[data-no996-views] .operations button { cursor: pointer; -webkit-tap-highlight-color: transparent; }
[data-no996-views] .operations button:disabled { cursor: not-allowed; opacity: .48; }
[data-no996-views] .operations a { text-decoration: none; -webkit-tap-highlight-color: transparent; }
[data-no996-views] .operations :where(button, a, input, select, textarea, [tabindex]):focus-visible { outline: 2px solid var(--operations-accent); outline-offset: 2px; }
[data-no996-views] .operations svg { flex: none; }
[data-no996-views] .operations ::-webkit-scrollbar { width: 8px; height: 8px; }
[data-no996-views] .operations ::-webkit-scrollbar-thumb { border-radius: 99px; background: color-mix(in srgb, var(--operations-ink) 16%, transparent); border: 2px solid transparent; background-clip: padding-box; }
[data-no996-views] .operations * { scrollbar-width: thin; scrollbar-color: color-mix(in srgb, var(--operations-ink) 20%, transparent) transparent; }

/* ---------------------------- 通用控件 ---------------------------- */
[data-no996-views] .operations-eyebrow { display: block; margin-bottom: 3px; color: var(--operations-muted); font-size: 10.5px; font-weight: 600; letter-spacing: .04em; line-height: 1.5; }
[data-no996-views] .operations-tag { display: inline-flex; align-items: center; width: fit-content; padding: 2px 7px; border-radius: 99px; background: var(--operations-accent-soft); color: var(--operations-tone); font-size: 10px; font-weight: 700; line-height: 1.5; white-space: nowrap; }
[data-no996-views] .operations-offline-tag { display: inline-flex; align-items: center; gap: 5px; padding: 4px 9px; border-radius: 99px; border: 1px solid color-mix(in srgb, var(--operations-accent) 18%, transparent); background: var(--operations-accent-soft); color: var(--operations-tone); font-size: 10.5px; font-weight: 600; line-height: 1.5; white-space: nowrap; }

[data-no996-views] .operations .operations-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: auto;
  min-height: 34px;
  padding: 0 13px;
  border-radius: var(--operations-radius-sm);
  border: 1px solid var(--operations-line);
  background: var(--operations-surface);
  color: var(--operations-ink);
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.2;
  white-space: nowrap;
  box-shadow: 0 1px 0 var(--operations-sheen) inset;
  transition: background .16s ease, border-color .16s ease, color .16s ease, transform .16s ease;
}
[data-no996-views] .operations .operations-btn:hover:not(:disabled) { border-color: color-mix(in srgb, var(--operations-accent) 32%, var(--operations-line)); background: var(--operations-accent-soft); color: var(--operations-tone); }
[data-no996-views] .operations .operations-btn:active:not(:disabled) { transform: translateY(1px); }
[data-no996-views] .operations .operations-btn-primary { border-color: transparent; background: linear-gradient(135deg, color-mix(in srgb, var(--operations-accent) 84%, #ffb066), var(--operations-accent)); color: var(--operations-on-accent); box-shadow: 0 10px 20px -12px color-mix(in srgb, var(--operations-accent) 72%, transparent); }
[data-no996-views] .operations .operations-btn-primary:hover:not(:disabled) { border-color: transparent; background: linear-gradient(135deg, color-mix(in srgb, var(--operations-accent) 78%, #ffb066), color-mix(in srgb, var(--operations-accent) 88%, #000000)); color: var(--operations-on-accent); }
[data-no996-views] .operations .operations-btn-soft { background: var(--operations-accent-soft); border-color: color-mix(in srgb, var(--operations-accent) 20%, transparent); color: var(--operations-tone); }
[data-no996-views] .operations .operations-btn-ghost { background: transparent; box-shadow: none; }
[data-no996-views] .operations .operations-btn-danger { background: var(--operations-danger-soft); border-color: color-mix(in srgb, var(--operations-danger) 26%, transparent); color: var(--operations-danger); }
[data-no996-views] .operations .operations-btn-danger:hover:not(:disabled) { background: color-mix(in srgb, var(--operations-danger) 18%, transparent); border-color: color-mix(in srgb, var(--operations-danger) 42%, transparent); color: var(--operations-danger); }
[data-no996-views] .operations .operations-icon-btn { display: inline-grid; place-items: center; width: 32px; height: 32px; flex: none; padding: 0; border-radius: 10px; border: 1px solid transparent; background: transparent; color: var(--operations-muted); transition: background .16s ease, color .16s ease; }
[data-no996-views] .operations .operations-icon-btn:hover { background: var(--operations-hover); color: var(--operations-ink); }
[data-no996-views] .operations .operations-mini-btn { height: 23px; padding: 0 7px; border: 1px solid var(--operations-line); border-radius: 8px; background: var(--operations-surface); color: var(--operations-muted); font-size: 9.5px; font-weight: 600; white-space: nowrap; }
[data-no996-views] .operations .operations-mini-btn:hover { border-color: color-mix(in srgb, var(--operations-accent) 32%, transparent); background: var(--operations-accent-soft); color: var(--operations-tone); }
[data-no996-views] .operations .operations-mini-icon { display: inline-grid; place-items: center; width: 24px; height: 24px; flex: none; padding: 0; border: 0; border-radius: 8px; background: transparent; color: var(--operations-muted); }
[data-no996-views] .operations .operations-mini-icon:hover { background: var(--operations-hover); color: var(--operations-ink); }
[data-no996-views] .operations .operations-chip-btn { height: 26px; padding: 0 9px; border-radius: 99px; border: 1px solid var(--operations-line); background: var(--operations-surface); color: var(--operations-muted); font-size: 10.5px; font-weight: 600; white-space: nowrap; transition: background .16s ease, border-color .16s ease, color .16s ease; }
[data-no996-views] .operations .operations-chip-btn:hover { border-color: color-mix(in srgb, var(--operations-accent) 26%, transparent); background: var(--operations-accent-soft); color: var(--operations-tone); }
[data-no996-views] .operations .operations-chipbtn { display: inline-flex; align-items: center; gap: 4px; height: 30px; padding: 0 10px; border-radius: 99px; border: 1px solid transparent; background: transparent; color: var(--operations-muted); font-size: 11.5px; font-weight: 600; white-space: nowrap; transition: background .16s ease, border-color .16s ease, color .16s ease; }
[data-no996-views] .operations .operations-chipbtn:hover { background: var(--operations-hover); color: var(--operations-ink); }
[data-no996-views] .operations .operations-chipbtn.is-active { border-color: color-mix(in srgb, var(--operations-accent) 22%, transparent); background: var(--operations-accent-soft); color: var(--operations-tone); }

[data-no996-views] .operations .operations-pill { display: inline-flex; align-items: center; gap: 4px; flex: none; padding: 3px 9px; border-radius: 99px; font-size: 10.5px; font-weight: 700; line-height: 1.5; white-space: nowrap; }
[data-no996-views] .operations .operations-tone-ok { background: var(--operations-ok-soft); color: var(--operations-ok); }
[data-no996-views] .operations .operations-tone-warn { background: var(--operations-warn-soft); color: var(--operations-warn); }
[data-no996-views] .operations .operations-tone-danger { background: var(--operations-danger-soft); color: var(--operations-danger); }
[data-no996-views] .operations .operations-tone-info { background: var(--operations-info-soft); color: var(--operations-info); }
[data-no996-views] .operations .operations-tone-neutral { background: var(--operations-neutral-soft); color: var(--operations-muted); }
[data-no996-views] .operations .operations-tone-accent { background: var(--operations-accent-soft); color: var(--operations-tone); }

[data-no996-views] .operations .operations-hint { display: flex; align-items: flex-start; gap: 6px; margin-top: 2px; padding: 9px 10px; border-radius: 12px; border: 1px solid var(--operations-line); background: color-mix(in srgb, var(--operations-surface) 58%, transparent); color: var(--operations-muted); font-size: 10.5px; line-height: 1.65; }
[data-no996-views] .operations .operations-hint svg { margin-top: 2px; color: var(--operations-tone); }

[data-no996-views] .operations .operations-ava { display: inline-grid; place-items: center; flex: none; border-radius: 12px; overflow: hidden; background: linear-gradient(145deg, color-mix(in srgb, var(--operations-ava, #e8783a) 24%, var(--operations-surface)), color-mix(in srgb, var(--operations-ava, #e8783a) 9%, var(--operations-surface-soft))); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--operations-ava, #e8783a) 24%, transparent), 0 4px 10px -7px color-mix(in srgb, var(--operations-ava, #e8783a) 65%, transparent); }
[data-no996-views] .operations .operations-ava svg { display: block; filter: drop-shadow(0 1px 1px rgba(30, 18, 10, .16)); }

/* ---------------------------- 顶栏页签 ---------------------------- */
[data-no996-views] .operations .operations-bar { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; min-width: 0; }
[data-no996-views] .operations .operations-bar-title { display: flex; flex-direction: column; min-width: 0; }
[data-no996-views] .operations .operations-bar-title b { font-size: 14px; font-weight: 700; }
[data-no996-views] .operations .operations-bar-title small { margin-top: 2px; color: var(--operations-muted); font-size: 11px; }
[data-no996-views] .operations .operations-bar-side { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; min-width: 0; }
[data-no996-views] .operations .operations-tabs { display: inline-flex; align-items: center; gap: 2px; max-width: 100%; padding: 3px; overflow-x: auto; border-radius: 15px; border: 1px solid var(--operations-line); background: color-mix(in srgb, var(--operations-surface-soft) 78%, transparent); }
[data-no996-views] .operations .operations-tab { display: inline-flex; align-items: center; justify-content: center; min-height: 32px; padding: 0 13px; border-radius: 11px; color: var(--operations-muted); font-size: 12.5px; font-weight: 600; white-space: nowrap; transition: background .16s ease, color .16s ease, box-shadow .16s ease; }
[data-no996-views] .operations .operations-tab:hover { background: var(--operations-hover); color: var(--operations-ink); }
[data-no996-views] .operations .operations-tab.is-active { color: var(--operations-tone); font-weight: 700; background: linear-gradient(180deg, var(--operations-surface), color-mix(in srgb, var(--operations-accent) 10%, var(--operations-surface))); box-shadow: 0 6px 14px -10px color-mix(in srgb, var(--operations-accent) 55%, transparent), 0 0 0 1px color-mix(in srgb, var(--operations-accent) 22%, transparent); }
[data-no996-views] .operations .operations-segment { display: inline-flex; align-items: center; gap: 2px; padding: 3px; border-radius: 11px; border: 1px solid var(--operations-line); background: var(--operations-surface-soft); }
[data-no996-views] .operations .operations-segment button { height: 26px; padding: 0 9px; border: 0; border-radius: 8px; background: transparent; color: var(--operations-muted); font-size: 11px; font-weight: 600; white-space: nowrap; }
[data-no996-views] .operations .operations-segment button.is-active { background: var(--operations-surface); color: var(--operations-tone); box-shadow: 0 4px 10px -8px rgba(24, 35, 52, .45), 0 0 0 1px var(--operations-line); }
[data-no996-views] .operations .operations-project-pill { display: inline-flex; align-items: center; gap: 7px; padding: 4px 11px 4px 9px; border-radius: 12px; border: 1px solid var(--operations-line); background: var(--operations-surface); color: var(--operations-tone); }
[data-no996-views] .operations .operations-project-pill > span { display: flex; flex-direction: column; line-height: 1.25; }
[data-no996-views] .operations .operations-project-pill small { color: var(--operations-muted); font-size: 9px; }
[data-no996-views] .operations .operations-project-pill b { color: var(--operations-ink); font-size: 11.5px; }

/* ---------------------------- 协作图 ---------------------------- */
[data-no996-views] .operations .operations-board-card { min-width: 0; padding: 15px 16px 12px; border-radius: var(--operations-radius-xl); border: 1px solid var(--operations-line); background: radial-gradient(80% 90% at 50% 0%, color-mix(in srgb, var(--operations-accent) 5%, transparent), transparent 62%), linear-gradient(165deg, var(--operations-surface) 0%, color-mix(in srgb, var(--operations-surface) 86%, var(--operations-surface-soft)) 100%); box-shadow: var(--operations-shadow); }
[data-no996-views] .operations .operations-board-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; padding: 2px 4px 5px; }
[data-no996-views] .operations .operations-board-title { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
[data-no996-views] .operations .operations-board-title b { font-size: 13px; font-weight: 700; }
[data-no996-views] .operations .operations-board-title small { color: var(--operations-muted); font-size: 10.5px; }
[data-no996-views] .operations .operations-board-actions { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
[data-no996-views] .operations .operations-canvas-scroll { margin: 0 -2px; padding: 2px; overflow-x: auto; overflow-y: hidden; }
[data-no996-views] .operations .operations-board { position: relative; width: 100%; min-width: 740px; height: clamp(440px, 55vh, 540px); margin: 0 auto; }
[data-no996-views] .operations .operations-edges { position: absolute; inset: 0; z-index: 1; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
[data-no996-views] .operations .operations-edge { fill: none; stroke: color-mix(in srgb, var(--operations-muted) 46%, transparent); stroke-width: 1.5; stroke-linecap: round; transition: stroke .16s ease, stroke-width .16s ease; }
[data-no996-views] .operations .operations-edge.is-return { stroke: var(--operations-accent); stroke-width: 1.7; stroke-dasharray: 6 5; }
[data-no996-views] .operations .operations-edge.is-active { stroke: color-mix(in srgb, var(--operations-accent) 76%, var(--operations-ink)); stroke-width: 2; }
[data-no996-views] .operations .operations-edge.is-return.is-active { stroke: var(--operations-accent); }
[data-no996-views] .operations .operations-edge-label { fill: var(--operations-tone); font-size: 12px; font-weight: 700; paint-order: stroke; stroke: var(--operations-surface); stroke-width: 4px; stroke-linejoin: round; }

[data-no996-views] .operations .operations-node { position: absolute; z-index: 2; display: inline-flex; align-items: center; gap: 8px; padding: 7px 11px; transform: translate(-50%, -50%); border-radius: 15px; border: 1px solid var(--operations-line); background: color-mix(in srgb, var(--operations-surface) 94%, #ffffff); color: var(--operations-ink); white-space: nowrap; box-shadow: 0 8px 18px -14px rgba(24, 35, 52, .4), 0 1px 0 var(--operations-sheen) inset; transition: transform .16s ease, box-shadow .16s ease, border-color .16s ease, background .16s ease; }
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .operations .operations-node { background: color-mix(in srgb, var(--operations-surface) 90%, #000000); }
[data-no996-views] .operations .operations-node:hover { z-index: 4; transform: translate(-50%, calc(-50% - 2px)); border-color: color-mix(in srgb, var(--operations-accent) 35%, var(--operations-line)); }
[data-no996-views] .operations .operations-node.is-selected { z-index: 5; border-color: color-mix(in srgb, var(--operations-accent) 72%, transparent); box-shadow: 0 0 0 3px var(--operations-accent-soft), 0 14px 26px -16px color-mix(in srgb, var(--operations-accent) 55%, transparent); }
[data-no996-views] .operations .operations-node:focus-visible { z-index: 6; }
[data-no996-views] .operations .operations-node-commander { padding: 8px 16px 8px 9px; border-radius: 999px; border-color: color-mix(in srgb, var(--operations-accent) 46%, transparent); background: linear-gradient(140deg, color-mix(in srgb, var(--operations-accent) 12%, var(--operations-surface)), var(--operations-surface)); }
[data-no996-views] .operations .operations-node-commander b { color: var(--operations-tone); font-size: 13.5px; }
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .operations .operations-node-commander { background: linear-gradient(140deg, color-mix(in srgb, var(--operations-accent) 18%, var(--operations-surface)), var(--operations-surface)); }
[data-no996-views] .operations .operations-node-lead { padding: 7px 13px 7px 10px; border-radius: 14px; }
[data-no996-views] .operations .operations-node-role { padding: 6px 12px 6px 8px; border-radius: 16px; }
[data-no996-views] .operations .operations-node-audit { padding: 7px 12px 7px 9px; border-radius: 13px; background: color-mix(in srgb, var(--operations-accent) 5%, var(--operations-surface)); }
[data-no996-views] .operations .operations-node-audit .operations-node-ico.is-audit { color: var(--operations-accent); }
[data-no996-views] .operations .operations-node-delivery { padding: 8px 15px 8px 10px; border-radius: 999px; border-color: color-mix(in srgb, var(--operations-accent) 30%, var(--operations-line)); }
[data-no996-views] .operations .operations-node-delivery .operations-node-ico.is-delivery { color: var(--operations-accent); }
[data-no996-views] .operations .operations-node.is-custom { border-style: dashed; border-color: color-mix(in srgb, var(--operations-info) 48%, var(--operations-line)); }
[data-no996-views] .operations .operations-node-txt { display: flex; flex-direction: column; align-items: flex-start; min-width: 0; line-height: 1.25; text-align: left; }
[data-no996-views] .operations .operations-node-txt b { font-size: 12.5px; font-weight: 700; }
[data-no996-views] .operations .operations-node-txt small { margin-top: 2px; color: var(--operations-tone); font-size: 10px; font-weight: 600; }
[data-no996-views] .operations .operations-node-new { position: absolute; top: -8px; right: -6px; padding: 1px 6px; border-radius: 99px; background: var(--operations-info); color: #ffffff; font-size: 9px; font-style: normal; font-weight: 700; line-height: 1.5; box-shadow: 0 4px 8px -4px rgba(0, 0, 0, .35); }
[data-no996-views] .operations .operations-node-ico { display: inline-grid; place-items: center; width: 28px; height: 28px; flex: none; border-radius: 10px; background: var(--operations-surface-soft); color: var(--operations-muted); }
[data-no996-views] .operations .operations-node-ico.is-commander { border-radius: 50%; background: var(--operations-accent-soft); color: var(--operations-accent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--operations-accent) 22%, transparent); }
[data-no996-views] .operations .operations-node-ico.is-audit { background: var(--operations-accent-soft); }
[data-no996-views] .operations .operations-node-ico.is-hint { background: var(--operations-accent-soft); color: var(--operations-tone); }

[data-no996-views] .operations .operations-legend { display: flex; align-items: center; flex-wrap: wrap; gap: 5px 12px; padding: 7px 4px 0; color: var(--operations-muted); font-size: 10.5px; line-height: 1.5; }
[data-no996-views] .operations .operations-legend span { display: inline-flex; align-items: center; gap: 5px; }
[data-no996-views] .operations .operations-legend em { margin-left: auto; font-style: normal; opacity: .82; }
[data-no996-views] .operations .operations-lg-dot { display: inline-block; width: 9px; height: 9px; border-radius: 4px; }
[data-no996-views] .operations .operations-lg-dot.is-commander { border-radius: 50%; background: var(--operations-accent); }
[data-no996-views] .operations .operations-lg-dot.is-lead { background: var(--operations-muted); }
[data-no996-views] .operations .operations-lg-dot.is-role { background: #5476bd; }
[data-no996-views] .operations .operations-lg-dot.is-audit { background: var(--operations-accent-soft); border: 1px solid var(--operations-accent); }
[data-no996-views] .operations .operations-lg-line { display: inline-block; width: 18px; height: 0; border-top: 1.5px solid color-mix(in srgb, var(--operations-muted) 65%, transparent); }
[data-no996-views] .operations .operations-lg-dash { display: inline-block; width: 18px; height: 0; border-top: 1.5px dashed var(--operations-accent); }

/* 节点说明与指令草稿 */
[data-no996-views] .operations .operations-inspector { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; padding: 12px 15px; border-radius: var(--operations-radius-lg); border: 1px solid var(--operations-line); background: linear-gradient(140deg, color-mix(in srgb, var(--operations-surface) 92%, var(--operations-accent-soft)), var(--operations-surface)); box-shadow: var(--operations-shadow-soft); }
[data-no996-views] .operations .operations-inspector.is-empty { color: var(--operations-muted); }
[data-no996-views] .operations .operations-inspector-main { display: flex; align-items: flex-start; gap: 10px; flex: 1 1 320px; min-width: 0; }
[data-no996-views] .operations .operations-inspector-copy { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
[data-no996-views] .operations .operations-inspector-copy b { font-size: 13px; font-weight: 700; }
[data-no996-views] .operations .operations-inspector-copy p { color: var(--operations-muted); font-size: 11.5px; line-height: 1.65; }
[data-no996-views] .operations .operations-inspector-copy small { color: var(--operations-muted); font-size: 10.5px; line-height: 1.55; }
[data-no996-views] .operations .operations-inspector-actions { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }

[data-no996-views] .operations .operations-command-bar { display: flex; flex-direction: column; gap: 7px; padding: 13px 16px 12px; border-radius: 22px; border: 1px solid var(--operations-line-strong); background: linear-gradient(160deg, var(--operations-surface), color-mix(in srgb, var(--operations-surface-soft) 62%, var(--operations-surface))); box-shadow: var(--operations-shadow-soft); transition: border-color .16s ease, box-shadow .16s ease; }
[data-no996-views] .operations .operations-command-bar:focus-within { border-color: color-mix(in srgb, var(--operations-accent) 46%, var(--operations-line-strong)); box-shadow: 0 0 0 3px var(--operations-accent-soft), var(--operations-shadow-soft); }
[data-no996-views] .operations .operations-command-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
[data-no996-views] .operations .operations-command-title { color: var(--operations-muted); font-size: 12px; font-weight: 600; }
[data-no996-views] .operations .operations-command-shell { border: 0; border-radius: 0; background: transparent; }
[data-no996-views] .operations .operations-command-input { width: 100%; min-height: 46px; padding: 2px; border: 0; outline: none; background: transparent; color: var(--operations-ink); font-size: 13.5px; line-height: 1.65; resize: vertical; }
[data-no996-views] .operations .operations-command-input::placeholder { color: var(--operations-muted); opacity: .82; }
[data-no996-views] .operations .operations-command-foot { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
[data-no996-views] .operations .operations-command-chips { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }
[data-no996-views] .operations .operations-command-count { margin-left: auto; color: var(--operations-muted); font-size: 10.5px; white-space: nowrap; }

/* ---------------------------- 编辑架构 ---------------------------- */
[data-no996-views] .operations .operations-arch-banner { display: flex; align-items: flex-start; gap: 7px; padding: 9px 12px; border-radius: 13px; border: 1px solid color-mix(in srgb, var(--operations-accent) 20%, transparent); background: var(--operations-accent-soft); color: var(--operations-tone); font-size: 11px; line-height: 1.65; }
[data-no996-views] .operations .operations-arch-banner svg { margin-top: 2px; }
[data-no996-views] .operations .operations-arch-grid { display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 14px; align-items: start; }
[data-no996-views] .operations .operations-arch-panel { display: flex; flex-direction: column; gap: 10px; min-width: 0; padding: 15px 15px 16px; border-radius: 22px; border: 1px solid var(--operations-line); background: linear-gradient(168deg, var(--operations-surface), color-mix(in srgb, var(--operations-surface-soft) 72%, var(--operations-surface))); box-shadow: var(--operations-shadow-soft); }
[data-no996-views] .operations .operations-panel-section { display: flex; flex-direction: column; gap: 8px; }
[data-no996-views] .operations .operations-panel-section + .operations-panel-section { padding-top: 11px; border-top: 1px dashed var(--operations-line); }
[data-no996-views] .operations .operations-panel-section h2 { margin: 0; font-size: 12.5px; font-weight: 700; }
[data-no996-views] .operations .operations-arch-current { display: flex; align-items: center; gap: 9px; }
[data-no996-views] .operations .operations-arch-current > div { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
[data-no996-views] .operations .operations-arch-current b { font-size: 13px; font-weight: 700; overflow-wrap: anywhere; }
[data-no996-views] .operations .operations-panel-note { color: var(--operations-muted); font-size: 10.5px; line-height: 1.65; }
[data-no996-views] .operations .operations-panel-note.is-fixed { padding: 8px 9px; border-radius: 10px; background: var(--operations-surface-soft); }
[data-no996-views] .operations .operations-field { display: flex; flex-direction: column; gap: 4px; flex: 1; min-width: 0; }
[data-no996-views] .operations .operations-field > .wb-field__label { color: var(--operations-muted); font-size: 10.5px; font-weight: 600; line-height: 1.5; }
[data-no996-views] .operations .operations-field .wb-input {
  width: 100%;
  height: 34px;
  padding: 0 9px;
  border-radius: 10px;
  border: 1px solid var(--operations-line-strong);
  background: var(--operations-surface);
  color: var(--operations-ink);
  font-size: 12px;
}
[data-no996-views] .operations .operations-field .wb-input__el {
  width: 100%;
  height: 100%;
  padding: 0;
  border: 0;
  border-radius: 0;
  outline: none;
  background: transparent;
  color: var(--operations-ink);
  font-size: 12px;
  box-shadow: none;
}
[data-no996-views] .operations .operations-field .wb-select {
  width: 100%;
  height: 34px;
  padding: 0 9px;
  gap: 6px;
  border-radius: 10px;
  border: 1px solid var(--operations-line-strong);
  background: var(--operations-surface);
  color: var(--operations-ink);
  font-size: 12px;
  outline: none;
}
[data-no996-views] .operations .operations-field .wb-select:hover:not(:disabled):not([aria-expanded="true"]):not(:focus-visible) { border-color: var(--operations-line-strong); }
[data-no996-views] .operations .operations-field .wb-select__value { color: var(--operations-ink); }
[data-no996-views] .operations .operations-field .wb-select__chevron { color: var(--operations-muted); }
[data-no996-views] .operations .operations-field .wb-input:focus-within,
[data-no996-views] .operations .operations-field .wb-select:focus-visible,
[data-no996-views] .operations .operations-field .wb-select[aria-expanded="true"] {
  border-color: color-mix(in srgb, var(--operations-accent) 52%, var(--operations-line-strong));
  box-shadow: 0 0 0 3px var(--operations-accent-soft);
}
[data-no996-views] .operations .operations-field-row { display: flex; align-items: flex-end; gap: 7px; width: 100%; }
[data-no996-views] .operations .operations-check { display: flex; align-items: center; gap: 6px; min-height: 0; padding: 0; color: var(--operations-muted); font-size: 11px; line-height: 1.5; cursor: pointer; }
[data-no996-views] .operations .operations-check input { width: 14px; height: 14px; margin: 0; accent-color: var(--operations-accent); }
[data-no996-views] .operations .operations-edge-form { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; }
[data-no996-views] .operations .operations-edge-list { display: flex; flex-direction: column; gap: 4px; max-height: 220px; margin: 0; padding: 0 2px 0 0; overflow-y: auto; list-style: none; }
[data-no996-views] .operations .operations-edge-item { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; padding: 6px 8px; border-radius: 10px; border: 1px solid var(--operations-line); background: color-mix(in srgb, var(--operations-surface) 70%, transparent); font-size: 10.5px; }
[data-no996-views] .operations .operations-edge-item.is-return { border-color: color-mix(in srgb, var(--operations-accent) 30%, transparent); background: color-mix(in srgb, var(--operations-accent) 6%, var(--operations-surface)); }
[data-no996-views] .operations .operations-edge-route { display: inline-flex; align-items: center; gap: 4px; flex: 1 1 120px; min-width: 0; }
[data-no996-views] .operations .operations-edge-route b { font-weight: 600; overflow-wrap: anywhere; }
[data-no996-views] .operations .operations-edge-route svg { color: var(--operations-muted); }
[data-no996-views] .operations .operations-edge-kind { padding: 1px 6px; border-radius: 99px; background: var(--operations-surface-soft); color: var(--operations-muted); font-size: 9.5px; font-weight: 700; white-space: nowrap; }
[data-no996-views] .operations .operations-edge-kind.is-return { background: var(--operations-accent-soft); color: var(--operations-tone); }
[data-no996-views] .operations .operations-edge-tools { display: inline-flex; align-items: center; gap: 3px; margin-left: auto; }

/* ---------------------------- 3D 空间（离线示例场景） ---------------------------- */
[data-no996-views] .operations .operations-diorama-card { padding: 10px; border-radius: var(--operations-radius-xl); border: 1px solid var(--operations-line); background: linear-gradient(160deg, var(--operations-surface), var(--operations-surface-soft)); box-shadow: var(--operations-shadow); }
[data-no996-views] .operations .operations-diorama-wrap { container-type: inline-size; }
[data-no996-views] .operations .operations-diorama { position: relative; isolation: isolate; width: 100%; aspect-ratio: 960 / 560; min-height: 360px; overflow: hidden; border-radius: var(--operations-radius-lg); background: radial-gradient(90% 70% at 78% 8%, color-mix(in srgb, #ffd9a8 68%, transparent), transparent 64%), radial-gradient(90% 70% at 10% 96%, color-mix(in srgb, #bfe9ee 58%, transparent), transparent 64%), linear-gradient(160deg, #fbf1e4 0%, #eef5f6 58%, #e7eef3 100%); }
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .operations .operations-diorama { background: radial-gradient(80% 70% at 78% 6%, rgba(255, 138, 60, .22), transparent 62%), radial-gradient(80% 70% at 8% 96%, rgba(74, 158, 190, .26), transparent 62%), linear-gradient(160deg, #1c1a1d 0%, #161b21 58%, #12151a 100%); }
[data-no996-views] .operations .operations-scene-sun { position: absolute; top: 9%; right: 11%; width: 58px; height: 58px; border-radius: 50%; background: radial-gradient(circle at 36% 34%, #fff6dc, #ffd27f 62%, #ffb65c); box-shadow: 0 0 0 12px rgba(255, 210, 127, .2), 0 0 48px 18px rgba(255, 196, 110, .35); pointer-events: none; }
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .operations .operations-scene-sun { background: radial-gradient(circle at 36% 34%, #ffd9a8, #ff9a52 64%, #e8702a); box-shadow: 0 0 0 12px rgba(255, 154, 82, .1), 0 0 48px 18px rgba(255, 138, 60, .2); }
[data-no996-views] .operations .operations-cloud { position: absolute; height: 18px; border-radius: 99px; background: rgba(255, 255, 255, .72); pointer-events: none; }
[data-no996-views] .operations .operations-cloud::before,
[data-no996-views] .operations .operations-cloud::after { content: ''; position: absolute; border-radius: 50%; background: inherit; }
[data-no996-views] .operations .operations-cloud::before { top: -13px; left: 14px; width: 28px; height: 28px; }
[data-no996-views] .operations .operations-cloud::after { top: -9px; right: 16px; width: 20px; height: 20px; }
[data-no996-views] .operations .operations-cloud.is-one { top: 13%; left: 9%; width: 84px; }
[data-no996-views] .operations .operations-cloud.is-two { top: 24%; right: 7%; width: 68px; opacity: .72; transform: scale(.86); }
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .operations .operations-cloud { background: rgba(255, 255, 255, .12); }
[data-no996-views] .operations .operations-scene-head { position: absolute; inset: 12px 14px auto 14px; z-index: 3; display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; pointer-events: none; }
[data-no996-views] .operations .operations-scene-chip { display: inline-flex; align-items: center; gap: 6px; padding: 5px 10px; border-radius: 99px; border: 1px solid color-mix(in srgb, var(--operations-ink) 10%, transparent); background: color-mix(in srgb, var(--operations-surface) 82%, transparent); color: var(--operations-ink); font-size: 11.5px; font-weight: 700; backdrop-filter: blur(8px); box-shadow: 0 8px 18px -14px rgba(24, 35, 52, .35); }
[data-no996-views] .operations .operations-iso { position: absolute; inset: 0; display: block; width: 100%; height: 100%; }
[data-no996-views] .operations .operations-iso-shadow { fill: rgba(30, 52, 66, .12); }
[data-no996-views] .operations .operations-iso-side-left { fill: #e6d3bd; }
[data-no996-views] .operations .operations-iso-side-right { fill: #d4bca2; }
[data-no996-views] .operations .operations-iso-top { fill: #fbf4ea; stroke: #e4d2bd; stroke-width: 1.5; }
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .operations .operations-iso-shadow { fill: rgba(0, 0, 0, .42); }
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .operations .operations-iso-side-left { fill: #1d2026; }
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .operations .operations-iso-side-right { fill: #16181d; }
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .operations .operations-iso-top { fill: #2a2d34; stroke: #3d4450; }
[data-no996-views] .operations .operations-iso-tile { fill: none; stroke: rgba(120, 92, 62, .18); stroke-width: 1; }
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .operations .operations-iso-tile { stroke: rgba(255, 255, 255, .07); }
[data-no996-views] .operations .operations-iso-border { fill: none; stroke: rgba(255, 255, 255, .72); stroke-width: 2; opacity: .8; }
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .operations .operations-iso-border { stroke: rgba(255, 255, 255, .08); }
[data-no996-views] .operations .operations-iso-rug { stroke-width: 1.2; }
[data-no996-views] .operations .operations-iso-rug.is-a { fill: rgba(112, 190, 184, .22); stroke: rgba(77, 155, 150, .34); }
[data-no996-views] .operations .operations-iso-rug.is-b { fill: rgba(255, 166, 96, .2); stroke: rgba(235, 128, 55, .36); }
[data-no996-views] .operations .operations-iso-rug.is-c { fill: rgba(142, 165, 214, .2); stroke: rgba(98, 126, 188, .34); }
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .operations .operations-iso-rug.is-a { fill: rgba(84, 190, 178, .12); stroke: rgba(84, 190, 178, .22); }
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .operations .operations-iso-rug.is-b { fill: rgba(255, 166, 96, .1); stroke: rgba(255, 166, 96, .22); }
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .operations .operations-iso-rug.is-c { fill: rgba(142, 165, 214, .1); stroke: rgba(142, 165, 214, .22); }
[data-no996-views] .operations .operations-iso-dais-ring { fill: rgba(255, 140, 70, .1); stroke: rgba(255, 111, 38, .5); stroke-width: 1.5; stroke-dasharray: 7 6; }
[data-no996-views] .operations .operations-iso-dais { fill: #ffe3cb; stroke: #ffb078; stroke-width: 1.4; }
[data-no996-views] .operations .operations-iso-dais-inner { fill: #fff2e5; }
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .operations .operations-iso-dais-ring { fill: rgba(255, 125, 56, .08); stroke: rgba(255, 145, 82, .4); }
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .operations .operations-iso-dais { fill: #4a2c1d; stroke: #b35e2c; }
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .operations .operations-iso-dais-inner { fill: #5b3521; }
[data-no996-views] .operations .operations-iso-desk-shadow,
[data-no996-views] .operations .operations-iso-plant-shadow { fill: rgba(48, 36, 24, .12); }
[data-no996-views] .operations .operations-iso-desk-top { fill: #fffaf4; stroke: #e6d4c2; stroke-width: 1; }
[data-no996-views] .operations .operations-iso-desk-side { fill: #d8c2ab; }
[data-no996-views] .operations .operations-iso-desk-side.is-dark { fill: #c4a98d; }
[data-no996-views] .operations .operations-iso-desk.is-teal .operations-iso-desk-top { fill: #eef8f5; stroke: #b9dfd5; }
[data-no996-views] .operations .operations-iso-desk.is-teal .operations-iso-desk-side { fill: #b5d8cf; }
[data-no996-views] .operations .operations-iso-desk.is-teal .operations-iso-desk-side.is-dark { fill: #94c1b7; }
[data-no996-views] .operations .operations-iso-desk.is-warm .operations-iso-desk-top { fill: #fff5e8; stroke: #f0cfae; }
[data-no996-views] .operations .operations-iso-desk.is-warm .operations-iso-desk-side { fill: #eac7a2; }
[data-no996-views] .operations .operations-iso-desk.is-warm .operations-iso-desk-side.is-dark { fill: #d8ae82; }
[data-no996-views] .operations .operations-iso-desk.is-cool .operations-iso-desk-top { fill: #eef3fb; stroke: #c3d3ee; }
[data-no996-views] .operations .operations-iso-desk.is-cool .operations-iso-desk-side { fill: #b9c9e4; }
[data-no996-views] .operations .operations-iso-desk.is-cool .operations-iso-desk-side.is-dark { fill: #9eb3d5; }
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .operations .operations-iso-desk,
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .operations .operations-iso-plant,
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .operations .operations-iso-sign { filter: brightness(.68) saturate(.82); }
[data-no996-views] .operations .operations-iso-screen { fill: #6f86a8; stroke: #4c6282; stroke-width: .8; }
[data-no996-views] .operations .operations-iso-key { fill: #efe4d6; }
[data-no996-views] .operations .operations-iso-mug { fill: #ff9a62; }
[data-no996-views] .operations .operations-iso-pot { fill: #e8b892; stroke: #c68e65; stroke-width: 1; }
[data-no996-views] .operations .operations-iso-pot-rim { fill: #f4cba9; }
[data-no996-views] .operations .operations-iso-leaf { fill: #7fbf9b; }
[data-no996-views] .operations .operations-iso-leaf.is-deep { fill: #5aa985; }
[data-no996-views] .operations .operations-iso-board-top { fill: #fff7ee; stroke: #e6cfb8; }
[data-no996-views] .operations .operations-iso-board-side { fill: #dfc5ab; }
[data-no996-views] .operations .operations-iso-board-side.is-dark { fill: #c9aa8c; }

[data-no996-views] .operations .operations-seat { position: absolute; z-index: 2; display: inline-flex; align-items: center; gap: 6px; width: 114px; padding: 5px 8px 5px 6px; transform: translate(-50%, -50%); border-radius: 14px; border: 1px solid color-mix(in srgb, var(--operations-ink) 11%, transparent); background: color-mix(in srgb, var(--operations-surface) 92%, transparent); color: var(--operations-ink); text-align: left; backdrop-filter: blur(6px); box-shadow: 0 10px 20px -16px rgba(24, 35, 52, .45), 0 1px 0 var(--operations-sheen) inset; transition: transform .16s ease, border-color .16s ease, box-shadow .16s ease, background .16s ease; }
[data-no996-views] .operations .operations-seat:hover { z-index: 4; transform: translate(-50%, calc(-50% - 2px)); border-color: color-mix(in srgb, var(--operations-accent) 40%, transparent); }
[data-no996-views] .operations .operations-seat.is-selected { z-index: 5; border-color: color-mix(in srgb, var(--operations-accent) 72%, transparent); background: color-mix(in srgb, var(--operations-accent) 10%, var(--operations-surface)); box-shadow: 0 0 0 3px var(--operations-accent-soft), 0 12px 24px -14px color-mix(in srgb, var(--operations-accent) 55%, transparent); }
[data-no996-views] .operations .operations-seat[data-operations-seat="lead"] { width: 128px; border-color: color-mix(in srgb, var(--operations-accent) 40%, transparent); background: linear-gradient(140deg, color-mix(in srgb, var(--operations-accent) 16%, var(--operations-surface)), var(--operations-surface)); }
[data-no996-views] .operations .operations-seat-copy { display: flex; flex-direction: column; min-width: 0; line-height: 1.3; }
[data-no996-views] .operations .operations-seat-copy b { font-size: 10.5px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
[data-no996-views] .operations .operations-seat-copy small { color: var(--operations-muted); font-size: 9.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
[data-no996-views] .operations .operations-scene-foot { position: absolute; left: 14px; bottom: 10px; z-index: 3; display: inline-flex; align-items: center; gap: 5px; padding: 4px 9px; border-radius: 99px; background: color-mix(in srgb, var(--operations-surface) 78%, transparent); color: var(--operations-muted); font-size: 10px; backdrop-filter: blur(6px); }
[data-no996-views] .operations .operations-space-list-card { padding: 20px 22px; border-radius: var(--operations-radius-xl); border: 1px solid var(--operations-line); background: linear-gradient(160deg, var(--operations-surface), var(--operations-surface-soft)); box-shadow: var(--operations-shadow); }
[data-no996-views] .operations .operations-seat-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 8px; margin-top: 14px; }
[data-no996-views] .operations .operations-seat-detail { display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; padding: 14px 18px; border-radius: 20px; border: 1px solid var(--operations-line); background: linear-gradient(150deg, var(--operations-surface), var(--operations-surface-soft)); box-shadow: var(--operations-shadow-soft); }
[data-no996-views] .operations .operations-seat-detail-main { display: flex; align-items: center; gap: 11px; min-width: 0; }
[data-no996-views] .operations .operations-seat-detail-main > div { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
[data-no996-views] .operations .operations-seat-detail-main b { font-size: 14px; font-weight: 700; }
[data-no996-views] .operations .operations-seat-detail-main p { color: var(--operations-muted); font-size: 11.5px; line-height: 1.6; }
[data-no996-views] .operations .operations-seat-detail-actions { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }

@container (max-width: 760px) {
  [data-no996-views] .operations .operations-seat { width: auto; gap: 0; padding: 3px; border-radius: 12px; }
  [data-no996-views] .operations .operations-seat[data-operations-seat="lead"] { width: auto; }
  [data-no996-views] .operations .operations-seat-copy { display: none; }
  [data-no996-views] .operations .operations-scene-foot { display: none; }
}

/* ---------------------------- 团队沟通 ---------------------------- */
[data-no996-views] .operations .operations-group-card { padding: 10px; border-radius: var(--operations-radius-xl); border: 1px solid var(--operations-line); background: linear-gradient(160deg, color-mix(in srgb, var(--operations-surface) 96%, transparent), var(--operations-surface-soft)); box-shadow: var(--operations-shadow); }
[data-no996-views] .operations .operations-group-layout { display: grid; grid-template-columns: var(--operations-group-side, 256px) minmax(0, 1fr); gap: 10px; align-items: stretch; height: clamp(460px, calc(100dvh - 326px), 720px); min-height: 440px; transition: grid-template-column .18s ease; }
[data-no996-views] .operations .operations-group-layout.is-dragging { cursor: col-resize; user-select: none; transition: none; }
[data-no996-views] .operations .operations-channels { position: relative; display: flex; flex-direction: column; min-width: 0; min-height: 0; padding: 12px 8px 10px; border-radius: var(--operations-radius-lg); border: 1px solid var(--operations-line); background: color-mix(in srgb, var(--operations-surface-soft) 78%, transparent); }
[data-no996-views] .operations .operations-channels-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 6px; flex: none; padding: 2px 6px 8px; }
[data-no996-views] .operations .operations-channels-title { display: flex; flex-direction: column; min-width: 0; line-height: 1.35; }
[data-no996-views] .operations .operations-channels-title b { font-size: 13px; font-weight: 700; }
[data-no996-views] .operations .operations-channels-title small { color: var(--operations-muted); font-size: 10.5px; }
[data-no996-views] .operations .operations-channel-list { display: flex; flex: 1; flex-direction: column; gap: 3px; min-height: 0; padding: 2px; overflow-y: auto; }
[data-no996-views] .operations .operations-channel { position: relative; display: flex; align-items: center; gap: 9px; width: 100%; padding: 7px 8px; border: 1px solid transparent; border-radius: 14px; background: transparent; text-align: left; transition: background .16s ease, border-color .16s ease; }
[data-no996-views] .operations .operations-channel:hover { background: var(--operations-hover); }
[data-no996-views] .operations .operations-channel.is-active { border-color: color-mix(in srgb, var(--operations-accent) 18%, transparent); background: linear-gradient(120deg, var(--operations-accent-soft), color-mix(in srgb, var(--operations-accent) 4%, var(--operations-surface))); box-shadow: 0 8px 18px -16px color-mix(in srgb, var(--operations-accent) 65%, transparent); }
[data-no996-views] .operations .operations-channel.is-active::before { content: ''; position: absolute; top: 10px; bottom: 10px; left: -1px; width: 3px; border-radius: 99px; background: var(--operations-accent); }
[data-no996-views] .operations .operations-channel.is-compact { justify-content: center; padding: 7px 4px; }
[data-no996-views] .operations .operations-channel-copy { display: flex; flex: 1; flex-direction: column; min-width: 0; line-height: 1.3; }
[data-no996-views] .operations .operations-channel-copy b { font-size: 12.5px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
[data-no996-views] .operations .operations-channel-copy small { color: var(--operations-muted); font-size: 10.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
[data-no996-views] .operations .operations-channel.is-active .operations-channel-copy b { color: var(--operations-tone); font-weight: 700; }
[data-no996-views] .operations .operations-channel-count { display: inline-grid; place-items: center; min-width: 20px; height: 20px; padding: 0 5px; border-radius: 99px; background: var(--operations-accent); color: #ffffff; font-size: 10px; font-weight: 800; }
[data-no996-views] .operations .operations-group-ava { display: inline-grid; place-items: center; flex: none; width: 34px; height: 34px; border-radius: 12px; color: #ffffff; background: linear-gradient(145deg, color-mix(in srgb, var(--operations-accent) 78%, #ffb066), var(--operations-accent)); box-shadow: 0 8px 16px -10px color-mix(in srgb, var(--operations-accent) 72%, transparent), inset 0 1px 0 rgba(255, 255, 255, .32); }
[data-no996-views] .operations .operations-group-ava.is-large { width: 38px; height: 38px; border-radius: 13px; }
[data-no996-views] .operations .operations-channels-foot { display: grid; grid-template-columns: auto 1fr; gap: 5px 6px; flex: none; margin-top: 6px; padding: 8px 6px 2px; border-top: 1px dashed var(--operations-line); color: var(--operations-muted); font-size: 10.5px; line-height: 1.5; }
[data-no996-views] .operations .operations-channels-foot svg { margin-top: 2px; }
[data-no996-views] .operations .operations-channels-foot small { grid-column: 1 / -1; opacity: .82; }
[data-no996-views] .operations .operations-group-layout.is-collapsed .operations-channels-head { justify-content: center; padding: 2px 0 8px; }
[data-no996-views] .operations .operations-group-layout.is-collapsed .operations-channels-title { display: none; }
[data-no996-views] .operations .operations-group-layout.is-collapsed .operations-channel { justify-content: center; padding: 7px 0; }
[data-no996-views] .operations .operations-group-layout.is-collapsed .operations-channels-foot { display: flex; justify-content: center; padding: 8px 2px 2px; }
[data-no996-views] .operations .operations-group-layout.is-collapsed .operations-channels-foot span,
[data-no996-views] .operations .operations-group-layout.is-collapsed .operations-channels-foot small { display: none; }
[data-no996-views] .operations .operations-channels-resizer { position: absolute; top: 12px; right: -6px; bottom: 12px; z-index: 3; display: grid; place-items: center; width: 12px; cursor: col-resize; touch-action: none; border-radius: 8px; }
[data-no996-views] .operations .operations-resizer-grip { width: 3px; height: 30px; border-radius: 99px; background: color-mix(in srgb, var(--operations-ink) 16%, transparent); transition: height .15s ease, background .15s ease; }
[data-no996-views] .operations .operations-channels-resizer:hover .operations-resizer-grip,
[data-no996-views] .operations .operations-channels-resizer:focus-visible .operations-resizer-grip,
[data-no996-views] .operations .operations-group-layout.is-dragging .operations-resizer-grip { height: 46px; background: var(--operations-accent); }
[data-no996-views] .operations .operations-group-layout.is-collapsed .operations-channels-resizer { display: none; }

[data-no996-views] .operations .operations-chat { display: flex; flex-direction: column; min-width: 0; min-height: 0; overflow: hidden; border-radius: var(--operations-radius-lg); border: 1px solid var(--operations-line); background: var(--operations-surface); }
[data-no996-views] .operations .operations-chat-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex: none; flex-wrap: wrap; padding: 12px 14px 10px; border-bottom: 1px solid var(--operations-line); background: color-mix(in srgb, var(--operations-surface) 86%, var(--operations-surface-soft)); }
[data-no996-views] .operations .operations-chat-title { display: flex; align-items: center; gap: 9px; min-width: 0; }
[data-no996-views] .operations .operations-chat-title > div { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
[data-no996-views] .operations .operations-chat-name { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
[data-no996-views] .operations .operations-chat-name b { font-size: 13.5px; font-weight: 700; }
[data-no996-views] .operations .operations-chat-title small { color: var(--operations-muted); font-size: 10.5px; overflow-wrap: anywhere; }
[data-no996-views] .operations .operations-chat-tools { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }
[data-no996-views] .operations .operations-flow-strip { display: flex; flex: none; flex-direction: column; gap: 6px; padding: 9px 14px; border-bottom: 1px solid var(--operations-line); background: color-mix(in srgb, var(--operations-accent) 5%, var(--operations-surface)); }
[data-no996-views] .operations .operations-flow-strip > b { color: var(--operations-tone); font-size: 10.5px; letter-spacing: .03em; }
[data-no996-views] .operations .operations-flow-strip ol { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 0; padding: 0; list-style: none; }
[data-no996-views] .operations .operations-flow-strip li { display: inline-flex; align-items: center; gap: 5px; color: var(--operations-muted); font-size: 11px; }
[data-no996-views] .operations .operations-flow-strip li:not(:last-child)::after { content: '→'; margin-left: 4px; opacity: .55; }
[data-no996-views] .operations .operations-flow-strip li i { display: inline-grid; place-items: center; width: 17px; height: 17px; border-radius: 50%; background: var(--operations-accent-soft); color: var(--operations-tone); font-size: 9.5px; font-style: normal; font-weight: 800; }

[data-no996-views] .operations .operations-feed { display: flex; flex: 1; flex-direction: column; gap: 13px; min-height: 0; padding: 14px 16px 8px; overflow-y: auto; background: radial-gradient(120% 70% at 100% 0%, color-mix(in srgb, var(--operations-accent) 4%, transparent), transparent 62%); scroll-behavior: smooth; }
[data-no996-views] .operations .operations-feed-empty { display: flex; flex-direction: column; align-items: center; gap: 5px; margin: auto; padding: 24px 16px; color: var(--operations-muted); text-align: center; }
[data-no996-views] .operations .operations-feed-empty b { color: var(--operations-ink); font-size: 13px; }
[data-no996-views] .operations .operations-feed-empty p { max-width: 300px; font-size: 11.5px; line-height: 1.65; }
[data-no996-views] .operations .operations-msg { display: flex; align-items: flex-start; gap: 9px; max-width: 100%; }
[data-no996-views] .operations .operations-msg.is-mine { flex-direction: row-reverse; }
[data-no996-views] .operations .operations-msg-body { display: flex; flex-direction: column; align-items: flex-start; gap: 5px; min-width: 0; max-width: min(86%, 620px); }
[data-no996-views] .operations .operations-msg.is-mine .operations-msg-body { align-items: flex-end; }
[data-no996-views] .operations .operations-msg-head { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 8px; color: var(--operations-muted); font-size: 11px; }
[data-no996-views] .operations .operations-route { display: inline-flex; align-items: center; flex-wrap: wrap; gap: 4px; }
[data-no996-views] .operations .operations-route b { color: var(--operations-ink); font-size: 11.5px; font-weight: 700; }
[data-no996-views] .operations .operations-route b.operations-route-to { color: var(--operations-tone); }
[data-no996-views] .operations .operations-route small { color: var(--operations-muted); font-size: 10.5px; }
[data-no996-views] .operations .operations-route svg { margin: 0 1px; color: var(--operations-muted); opacity: .8; }
[data-no996-views] .operations .operations-msg-head time { color: var(--operations-muted); font-size: 10px; opacity: .82; }
[data-no996-views] .operations .operations-bubble { padding: 9px 12px; border-radius: 4px 14px 14px 14px; border: 1px solid var(--operations-line); background: var(--operations-surface-soft); color: var(--operations-ink); font-size: 12.5px; line-height: 1.65; overflow-wrap: anywhere; }
[data-no996-views] .operations .operations-msg.is-mine .operations-bubble { border-radius: 14px 4px 14px 14px; border-color: color-mix(in srgb, var(--operations-accent) 24%, transparent); background: color-mix(in srgb, var(--operations-accent) 8%, var(--operations-surface)); }
[data-no996-views] .operations .operations-file { display: inline-flex; align-items: center; gap: 7px; max-width: 100%; padding: 7px 10px; border-radius: 12px; border: 1px solid var(--operations-line); background: var(--operations-surface); color: var(--operations-ink); text-align: left; transition: border-color .16s ease, background .16s ease; }
[data-no996-views] .operations .operations-file:hover { border-color: color-mix(in srgb, var(--operations-accent) 32%, transparent); background: var(--operations-accent-soft); }
[data-no996-views] .operations .operations-file > svg:first-child { color: var(--operations-tone); }
[data-no996-views] .operations .operations-file span { display: flex; flex-direction: column; min-width: 0; line-height: 1.35; }
[data-no996-views] .operations .operations-file b { font-size: 11.5px; font-weight: 600; overflow-wrap: anywhere; }
[data-no996-views] .operations .operations-file small { color: var(--operations-muted); font-size: 10px; }
[data-no996-views] .operations .operations-file > svg:last-child { color: var(--operations-muted); opacity: .7; }

[data-no996-views] .operations .operations-dock { display: flex; flex: none; flex-direction: column; gap: 6px; padding: 10px 12px 9px; border-top: 1px solid var(--operations-line); background: color-mix(in srgb, var(--operations-surface) 92%, var(--operations-surface-soft)); }
[data-no996-views] .operations .operations-composer { display: flex; flex-direction: column; gap: 7px; padding: 9px 10px 8px; border-radius: 16px; border: 1px solid var(--operations-line-strong); background: var(--operations-surface); box-shadow: 0 10px 22px -20px rgba(24, 35, 52, .4); transition: border-color .16s ease, box-shadow .16s ease; }
[data-no996-views] .operations .operations-composer:focus-within { border-color: color-mix(in srgb, var(--operations-accent) 46%, var(--operations-line-strong)); box-shadow: 0 0 0 3px var(--operations-accent-soft); }
[data-no996-views] .operations .operations-composer-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
[data-no996-views] .operations .operations-sendto { color: var(--operations-muted); font-size: 11px; white-space: nowrap; }
[data-no996-views] .operations .operations-sendto b { color: var(--operations-tone); font-weight: 700; }
[data-no996-views] .operations .operations-mentions { display: flex; flex: 1; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 4px; min-width: 0; }
[data-no996-views] .operations .operations-mention { padding: 3px 7px; border: 0; border-radius: 99px; background: var(--operations-surface-soft); color: var(--operations-muted); font-size: 10px; font-weight: 600; white-space: nowrap; }
[data-no996-views] .operations .operations-mention:hover { background: var(--operations-accent-soft); color: var(--operations-tone); }
[data-no996-views] .operations .operations-composer-row { display: flex; align-items: flex-end; gap: 7px; }
[data-no996-views] .operations .operations-composer-field { flex: 1; min-width: 0; }
[data-no996-views] .operations .operations-composer-shell { border: 0; border-radius: 0; background: transparent; }
[data-no996-views] .operations .operations-composer-row textarea { flex: 1; min-width: 0; min-height: 36px; max-height: 108px; padding: 8px 4px; border: 0; outline: none; background: transparent; color: var(--operations-ink); font-size: 12.5px; line-height: 1.55; resize: none; }
[data-no996-views] .operations .operations-composer-row textarea::placeholder { color: var(--operations-muted); opacity: .82; }
[data-no996-views] .operations .operations-attach-btn { display: inline-grid; place-items: center; flex: none; width: 34px; height: 34px; padding: 0; border-radius: 11px; border: 1px solid var(--operations-line); background: var(--operations-surface-soft); color: var(--operations-muted); transition: background .16s ease, border-color .16s ease, color .16s ease; }
[data-no996-views] .operations .operations-attach-btn:hover,
[data-no996-views] .operations .operations-attach-btn.is-on { border-color: color-mix(in srgb, var(--operations-accent) 26%, transparent); background: var(--operations-accent-soft); color: var(--operations-tone); }
[data-no996-views] .operations .operations-send-btn { display: inline-flex; align-items: center; justify-content: center; flex: none; gap: 5px; height: 34px; padding: 0 13px; border: 0; border-radius: 11px; background: linear-gradient(135deg, color-mix(in srgb, var(--operations-accent) 84%, #ffb066), var(--operations-accent)); color: #ffffff; font-size: 12px; font-weight: 700; box-shadow: 0 10px 18px -12px color-mix(in srgb, var(--operations-accent) 72%, transparent); transition: transform .16s ease, filter .16s ease; }
[data-no996-views] .operations .operations-send-btn:hover { filter: brightness(1.04); transform: translateY(-1px); }
[data-no996-views] .operations .operations-draft-attach { display: flex; align-items: center; justify-content: space-between; gap: 6px; padding-top: 6px; border-top: 1px dashed var(--operations-line); }
[data-no996-views] .operations .operations-attach-chip { display: inline-flex; align-items: center; gap: 6px; min-width: 0; padding: 4px 8px; border-radius: 9px; background: var(--operations-accent-soft); color: var(--operations-tone); font-size: 11px; font-weight: 600; }
[data-no996-views] .operations .operations-attach-chip span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
[data-no996-views] .operations .operations-attach-chip small { color: var(--operations-muted); font-size: 10px; font-weight: 500; white-space: nowrap; }
[data-no996-views] .operations .operations-group-note { display: flex; align-items: flex-start; gap: 5px; color: var(--operations-muted); font-size: 10.5px; line-height: 1.55; }
[data-no996-views] .operations .operations-group-note svg { margin-top: 2px; }

/* ---------------------------- 列表 + 详情页 ---------------------------- */
[data-no996-views] .operations .operations-library { display: grid; grid-template-columns: minmax(0, 1.55fr) minmax(250px, .86fr); gap: 14px; align-items: start; }
[data-no996-views] .operations .operations-list-card { display: flex; flex-direction: column; min-width: 0; min-height: 520px; padding: 20px 22px; border-radius: var(--operations-radius-xl); border: 1px solid var(--operations-line); background: linear-gradient(158deg, var(--operations-surface) 0%, color-mix(in srgb, var(--operations-surface) 86%, var(--operations-surface-soft)) 100%); box-shadow: var(--operations-shadow); }
[data-no996-views] .operations .operations-list-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 14px; }
[data-no996-views] .operations .operations-list-head h2 { margin: 0 0 4px; color: var(--operations-ink); font-size: clamp(19px, 1.6vw, 24px); font-weight: 750; letter-spacing: -.02em; line-height: 1.25; }
[data-no996-views] .operations .operations-list-head p { max-width: 560px; color: var(--operations-muted); font-size: 12px; line-height: 1.7; }
[data-no996-views] .operations .operations-list-action { flex: none; }
[data-no996-views] .operations .operations-list-foot { display: flex; align-items: flex-start; gap: 5px; margin-top: auto; padding-top: 14px; color: var(--operations-muted); font-size: 10.5px; line-height: 1.6; }
[data-no996-views] .operations .operations-list-foot svg { margin-top: 2px; }

[data-no996-views] .operations .operations-row-list { display: flex; flex-direction: column; gap: 7px; }
[data-no996-views] .operations .operations-row { position: relative; display: flex; align-items: center; gap: 11px; width: 100%; min-width: 0; padding: 10px 12px; border-radius: 16px; border: 1px solid var(--operations-line); background: color-mix(in srgb, var(--operations-surface) 74%, transparent); color: var(--operations-ink); text-align: left; transition: background .16s ease, border-color .16s ease, box-shadow .16s ease, transform .16s ease; }
[data-no996-views] .operations .operations-row:hover { border-color: color-mix(in srgb, var(--operations-accent) 26%, var(--operations-line)); background: color-mix(in srgb, var(--operations-accent) 4%, var(--operations-surface)); transform: translateY(-1px); }
[data-no996-views] .operations .operations-row.is-selected { border-color: color-mix(in srgb, var(--operations-accent) 32%, transparent); background: linear-gradient(120deg, color-mix(in srgb, var(--operations-accent) 11%, var(--operations-surface)), color-mix(in srgb, var(--operations-accent) 4%, var(--operations-surface))); box-shadow: 0 10px 22px -20px color-mix(in srgb, var(--operations-accent) 70%, transparent); }
[data-no996-views] .operations .operations-row.is-selected::before { content: ''; position: absolute; top: 12px; bottom: 12px; left: -1px; width: 3px; border-radius: 99px; background: var(--operations-accent); }
[data-no996-views] .operations .operations-row-lead { display: inline-flex; align-items: center; justify-content: center; flex: none; }
[data-no996-views] .operations .operations-row-ico { display: inline-grid; place-items: center; width: 40px; height: 40px; border-radius: 13px; background: var(--operations-accent-soft); color: var(--operations-tone); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--operations-accent) 18%, transparent); }
[data-no996-views] .operations .operations-row-copy { display: flex; flex: 1; flex-direction: column; gap: 2px; min-width: 0; line-height: 1.4; }
[data-no996-views] .operations .operations-row-copy b { font-size: 13px; font-weight: 700; overflow-wrap: anywhere; }
[data-no996-views] .operations .operations-row.is-selected .operations-row-copy b { color: var(--operations-tone); }
[data-no996-views] .operations .operations-row-copy small { color: var(--operations-muted); font-size: 11px; overflow-wrap: anywhere; }
[data-no996-views] .operations .operations-row-arrow { flex: none; color: var(--operations-muted); opacity: .55; }
[data-no996-views] .operations .operations-row.is-selected .operations-row-arrow { color: var(--operations-tone); opacity: .9; }

[data-no996-views] .operations .operations-detail-card { display: flex; flex-direction: column; gap: 11px; min-width: 0; padding: 18px 18px 20px; border-radius: 22px; border: 1px solid var(--operations-line); background: linear-gradient(168deg, color-mix(in srgb, var(--operations-surface-soft) 76%, var(--operations-surface)), color-mix(in srgb, var(--operations-surface-soft) 92%, var(--operations-accent) 4%)); box-shadow: var(--operations-shadow-soft); }
[data-no996-views] .operations .operations-detail-card > h3 { font-size: 14px; font-weight: 750; letter-spacing: -.01em; }
[data-no996-views] .operations .operations-detail-status { display: flex; flex-wrap: wrap; gap: 6px; }
[data-no996-views] .operations .operations-meta { display: flex; flex-direction: column; gap: 9px; margin: 0; padding: 0; }
[data-no996-views] .operations .operations-meta-row { display: flex; flex-direction: column; gap: 2px; }
[data-no996-views] .operations .operations-meta-row dt { color: var(--operations-muted); font-size: 10.5px; letter-spacing: .03em; }
[data-no996-views] .operations .operations-meta-row dd { margin: 0; color: var(--operations-ink); font-size: 12px; line-height: 1.65; overflow-wrap: anywhere; }
[data-no996-views] .operations .operations-meta-row dd b { font-weight: 700; }
[data-no996-views] .operations .operations-detail-block { display: flex; flex-direction: column; gap: 5px; padding-top: 10px; border-top: 1px dashed var(--operations-line); }
[data-no996-views] .operations .operations-detail-block h4 { margin: 0; color: var(--operations-ink); font-size: 11.5px; font-weight: 700; }
[data-no996-views] .operations .operations-bullets { display: flex; flex-direction: column; gap: 4px; margin: 0; padding-left: 16px; color: var(--operations-muted); font-size: 11.5px; line-height: 1.6; }
[data-no996-views] .operations .operations-bullets li::marker { color: var(--operations-accent); }
[data-no996-views] .operations .operations-detail-actions { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 3px; }

/* 审核摘录与阶段进度 */
[data-no996-views] .operations .operations-review-passage { display: flex; flex-direction: column; gap: 7px; margin-bottom: 13px; padding: 12px 14px; border-radius: 16px; border: 1px solid var(--operations-line); background: linear-gradient(140deg, color-mix(in srgb, var(--operations-accent) 5%, var(--operations-surface)), var(--operations-surface)); }
[data-no996-views] .operations .operations-review-passage-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
[data-no996-views] .operations .operations-review-passage-head small { color: var(--operations-muted); font-size: 10px; }
[data-no996-views] .operations .operations-review-passage p { color: var(--operations-ink); font-size: 14px; line-height: 1.85; }
[data-no996-views] .operations .operations-review-passage mark { padding: 1px 4px; border-radius: 6px; background: color-mix(in srgb, var(--operations-accent) 20%, transparent); color: var(--operations-tone); font-weight: 700; }
[data-no996-views] .operations .operations-review-passage-note { color: var(--operations-muted); font-size: 10px; line-height: 1.55; }
[data-no996-views] .operations .operations-review-note,
[data-no996-views] .operations .operations-review-suggestion { color: var(--operations-ink); font-size: 11.5px; line-height: 1.7; overflow-wrap: anywhere; }
[data-no996-views] .operations .operations-review-suggestion { padding: 8px 10px; border-radius: 11px; background: var(--operations-accent-soft); color: var(--operations-tone); }
[data-no996-views] .operations .operations-history { display: flex; flex-direction: column; gap: 4px; margin: 0; padding-left: 16px; color: var(--operations-muted); font-size: 10.5px; line-height: 1.6; }
[data-no996-views] .operations .operations-steps { display: flex; flex-direction: column; gap: 7px; margin: 2px 0 0; padding: 0; list-style: none; }
[data-no996-views] .operations .operations-steps li { display: flex; align-items: center; gap: 7px; color: var(--operations-muted); font-size: 11.5px; }
[data-no996-views] .operations .operations-steps li i { display: inline-grid; place-items: center; flex: none; width: 20px; height: 20px; border-radius: 50%; border: 1px solid var(--operations-line-strong); background: var(--operations-surface); color: var(--operations-muted); font-size: 10px; font-style: normal; font-weight: 700; }
[data-no996-views] .operations .operations-steps li span { color: var(--operations-ink); font-weight: 600; }
[data-no996-views] .operations .operations-steps li small { margin-left: auto; font-size: 10px; white-space: nowrap; }
[data-no996-views] .operations .operations-steps li.is-done i { border-color: transparent; background: var(--operations-ok-soft); color: var(--operations-ok); }
[data-no996-views] .operations .operations-steps li.is-done small { color: var(--operations-ok); }
[data-no996-views] .operations .operations-steps li.is-active i { border-color: transparent; background: var(--operations-accent); color: #ffffff; box-shadow: 0 0 0 3px var(--operations-accent-soft); }
[data-no996-views] .operations .operations-steps li.is-active small { color: var(--operations-tone); }

/* ---------------------------- 响应式与减少动效 ---------------------------- */
@media (max-width: 1180px) {
  [data-no996-views] .operations .operations-library { grid-template-columns: minmax(0, 1.35fr) minmax(232px, .85fr); }
  [data-no996-views] .operations .operations-arch-grid { grid-template-columns: minmax(0, 1fr) 272px; }
}
@media (max-width: 1020px) {
  [data-no996-views] .operations .operations-library { grid-template-columns: 1fr; }
  [data-no996-views] .operations .operations-list-card { min-height: 0; }
  [data-no996-views] .operations .operations-arch-grid { grid-template-columns: 1fr; }
}
@media (max-width: 900px) {
  [data-no996-views] .operations .operations-group-layout { display: flex; flex-direction: column; height: auto; min-height: 0; }
  [data-no996-views] .operations .operations-channels { flex: none; padding: 8px; }
  [data-no996-views] .operations .operations-channels-head { align-items: center; }
  [data-no996-views] .operations .operations-channel-list { flex-direction: row; gap: 4px; overflow-x: auto; overflow-y: hidden; }
  [data-no996-views] .operations .operations-channel { flex: none; width: auto; }
  [data-no996-views] .operations .operations-channel-copy small { display: none; }
  [data-no996-views] .operations .operations-channels-foot,
  [data-no996-views] .operations .operations-channels-resizer { display: none; }
  [data-no996-views] .operations .operations-chat { height: clamp(440px, 68dvh, 640px); }
  [data-no996-views] .operations .operations-mentions { flex-wrap: nowrap; justify-content: flex-start; padding-bottom: 2px; overflow-x: auto; }
}
@media (max-width: 720px) {
  [data-no996-views] .operations .operations-list-card,
  [data-no996-views] .operations .operations-detail-card,
  [data-no996-views] .operations .operations-board-card { padding: 14px; border-radius: 20px; }
  [data-no996-views] .operations .operations-bar-side { width: 100%; justify-content: flex-start; }
  [data-no996-views] .operations .operations-legend em { width: 100%; margin-left: 0; }
  [data-no996-views] .operations .operations-list-head h2 { font-size: 19px; }
  [data-no996-views] .operations .operations-command-count { margin-left: 0; }
  [data-no996-views] .operations .operations-seat-detail { padding: 12px 14px; }
  [data-no996-views] .operations .operations-steps li small { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  [data-no996-views] .operations *,
  [data-no996-views] .operations *::before,
  [data-no996-views] .operations *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; scroll-behavior: auto !important; }
}

/* content-studios · 内容创作与社媒九视图。全部选择器限定在 .content-studios 根作用域，复用语义令牌。 */

[data-no996-views] .content-studios,
[data-no996-views] .content-studios *,
[data-no996-views] .content-studios *::before,
[data-no996-views] .content-studios *::after { box-sizing: border-box; }

[data-no996-views] .content-studios {
  --u-ink: var(--foreground);
  --u-muted: var(--muted-foreground);
  --u-surface: var(--swb-surface, var(--background));
  --u-panel: var(--swb-surface-soft, var(--muted));
  --u-raised: var(--swb-popover-bg, var(--popover));
  --u-line: var(--swb-line, var(--border));
  --u-line-strong: var(--swb-line-strong, var(--input));
  --u-accent: var(--primary);
  --u-accent-ink: var(--primary-foreground);
  --u-accent-tone: var(--swb-tone, var(--primary));
  --u-accent-soft: var(--swb-accent-soft, var(--accent));
  --u-danger: var(--destructive);
  --u-shadow: var(--swb-shadow-panel, none);
  --u-shadow-soft: 0 14px 34px -30px color-mix(in srgb, var(--u-ink) 24%, transparent);

  container: content-studios-root / inline-size;
  display: flex;
  flex-direction: column;
  gap: 13px;
  width: 100%;
  min-width: 0;
  padding-bottom: 8px;
  color: var(--u-ink);
  font-size: 13px;
  line-height: 1.55;
  text-align: left;
}

[data-no996-views] .content-studios h2,
[data-no996-views] .content-studios h3,
[data-no996-views] .content-studios h4,
[data-no996-views] .content-studios p,
[data-no996-views] .content-studios ul,
[data-no996-views] .content-studios ol,
[data-no996-views] .content-studios dl,
[data-no996-views] .content-studios dd,
[data-no996-views] .content-studios blockquote { margin: 0; }

[data-no996-views] .content-studios button,
[data-no996-views] .content-studios input,
[data-no996-views] .content-studios textarea { font: inherit; color: inherit; }
[data-no996-views] .content-studios button { cursor: pointer; }
[data-no996-views] .content-studios button:disabled { cursor: not-allowed; }
[data-no996-views] .content-studios img,
[data-no996-views] .content-studios svg { flex: none; }
[data-no996-views] .content-studios a { color: var(--u-accent-tone); }

[data-no996-views] .content-studios :is(button, input, textarea, [tabindex]):focus-visible {
  outline: 2px solid color-mix(in srgb, var(--u-accent) 72%, transparent);
  outline-offset: 2px;
}

[data-no996-views] .content-studios-sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

/* ---------- 顶部说明卡 ---------- */

[data-no996-views] .content-studios-brief {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px 18px;
  min-width: 0;
  padding: 15px 17px;
  border-radius: 22px;
  border: 1px solid var(--u-line);
  background:
    radial-gradient(110% 170% at 100% 0%, var(--u-accent-soft), transparent 56%),
    var(--u-raised);
  box-shadow: var(--u-shadow-soft);
}

[data-no996-views] .content-studios-brief-head {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  flex: 1 1 330px;
  min-width: 0;
}

[data-no996-views] .content-studios-brief-icon {
  flex: none;
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border-radius: 13px;
  background: var(--u-accent-soft);
  color: var(--u-accent-tone);
  border: 1px solid color-mix(in srgb, var(--u-accent) 16%, transparent);
}

[data-no996-views] .content-studios-brief-copy { min-width: 0; }

[data-no996-views] .content-studios-eyebrow {
  display: block;
  margin-bottom: 3px;
  color: var(--u-muted);
  font-size: 10.5px;
  letter-spacing: .07em;
  line-height: 1.5;
}

[data-no996-views] .content-studios-brief h2 {
  color: var(--u-ink);
  font-size: clamp(17px, 1.5vw, 21px);
  font-weight: 700;
  line-height: 1.35;
  letter-spacing: -.02em;
  overflow-wrap: anywhere;
}

[data-no996-views] .content-studios-brief-copy p {
  margin-top: 5px;
  max-width: 64ch;
  color: var(--u-muted);
  font-size: 12px;
  line-height: 1.7;
  overflow-wrap: anywhere;
}

[data-no996-views] .content-studios-brief-actions {
  display: flex;
  flex: 0 1 auto;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  min-width: 0;
}

/* ---------- 状态行 ---------- */

[data-no996-views] .content-studios-statusline {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px 10px;
  min-width: 0;
  padding: 0 2px;
}

[data-no996-views] .content-studios-local-tag {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex: none;
  padding: 4px 9px;
  border-radius: 99px;
  background: var(--u-panel);
  color: var(--u-muted);
  font-size: 10.5px;
  line-height: 1.5;
  white-space: nowrap;
}

[data-no996-views] .content-studios-feedback {
  display: flex;
  align-items: flex-start;
  flex: 1 1 200px;
  gap: 5px;
  min-width: 0;
  color: var(--u-muted);
  font-size: 11.5px;
  line-height: 1.55;
  overflow-wrap: anywhere;
}
[data-no996-views] .content-studios-feedback svg { margin-top: 2px; }

[data-no996-views] .content-studios-aside-toggle { flex: none; min-height: 30px; margin-left: auto; padding: 5px 10px; border-radius: 10px; font-size: 11.5px; }

/* ---------- 两栏布局 ---------- */

[data-no996-views] .content-studios-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(236px, 282px);
  gap: 14px;
  align-items: start;
  min-width: 0;
}
[data-no996-views] .content-studios-grid[data-aside="closed"] { grid-template-columns: minmax(0, 1fr); }

[data-no996-views] .content-studios-main {
  container: content-studios-main / inline-size;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

[data-no996-views] .content-studios-aside {
  container: content-studios-aside / inline-size;
  display: flex;
  flex-direction: column;
  gap: 11px;
  min-width: 0;
}
[data-no996-views] .content-studios-aside[hidden] { display: none; }

/* ---------- 按钮 ---------- */

[data-no996-views] .content-studios-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  height: auto; min-height: 36px; padding: 8px 13px;
  border: 1px solid transparent; border-radius: 12px;
  font-size: 12.5px; font-weight: 600; line-height: 1.2; white-space: nowrap;
  transition: background .16s ease, color .16s ease, border-color .16s ease, box-shadow .16s ease, transform .16s ease;
}
[data-no996-views] .content-studios-btn:active:not(:disabled) { transform: translateY(1px); }
[data-no996-views] .content-studios-btn:disabled { opacity: .45; }

[data-no996-views] .content-studios-btn-primary {
  color: var(--u-accent-ink); background: var(--u-accent);
  box-shadow: 0 10px 20px -14px color-mix(in srgb, var(--u-accent) 70%, transparent);
}
[data-no996-views] .content-studios-btn-primary:hover:not(:disabled) {
  color: var(--u-accent-ink); background: var(--u-accent);
  box-shadow: 0 12px 24px -12px color-mix(in srgb, var(--u-accent) 62%, transparent);
  filter: saturate(1.04);
}

[data-no996-views] .content-studios-btn-ghost { color: var(--u-ink); background: color-mix(in srgb, var(--u-raised) 55%, transparent); border-color: var(--u-line); }
[data-no996-views] .content-studios-btn-ghost:hover:not(:disabled),
[data-no996-views] .content-studios-btn-soft:hover:not(:disabled) {
  color: var(--u-accent-tone);
  background: var(--u-accent-soft);
  border-color: color-mix(in srgb, var(--u-accent) 22%, var(--u-line));
}

[data-no996-views] .content-studios-btn-soft { color: var(--u-accent-tone); background: var(--u-accent-soft); border-color: color-mix(in srgb, var(--u-accent) 14%, transparent); }

[data-no996-views] .content-studios-btn.is-armed,
[data-no996-views] .content-studios-btn.is-armed:hover:not(:disabled) {
  color: var(--u-danger);
  background: color-mix(in srgb, var(--u-danger) 10%, var(--u-raised));
  border-color: color-mix(in srgb, var(--u-danger) 36%, var(--u-line));
}

[data-no996-views] .content-studios-btn-block { width: 100%; }
[data-no996-views] .content-studios-btn-small { min-height: 30px; padding: 5px 10px; border-radius: 10px; font-size: 11.5px; }

[data-no996-views] .content-studios-icon-btn {
  display: inline-grid; place-items: center; flex: none; width: 32px; height: 32px; padding: 0;
  border: 1px solid var(--u-line); border-radius: 10px; background: var(--u-raised); color: var(--u-ink);
  transition: background .16s ease, color .16s ease, border-color .16s ease;
}
[data-no996-views] .content-studios-icon-btn:hover:not(:disabled) {
  color: var(--u-accent-tone);
  background: var(--u-accent-soft);
  border-color: color-mix(in srgb, var(--u-accent) 22%, var(--u-line));
}
[data-no996-views] .content-studios-icon-btn:disabled { opacity: .38; }

/* ---------- 卡片头与通用小件 ---------- */

[data-no996-views] .content-studios-card {
  min-width: 0;
  padding: 15px 16px 16px;
  border-radius: 20px;
  border: 1px solid var(--u-line);
  background: color-mix(in srgb, var(--u-raised) 80%, var(--u-panel));
  box-shadow: var(--u-shadow-soft);
}

[data-no996-views] .content-studios-card-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 6px 12px;
  min-width: 0;
  margin-bottom: 12px;
}
[data-no996-views] .content-studios-card-head > div { min-width: 0; }
[data-no996-views] .content-studios-card-head h3 {
  color: var(--u-ink);
  font-size: 15px;
  font-weight: 700;
  line-height: 1.45;
  letter-spacing: -.01em;
  overflow-wrap: anywhere;
}

[data-no996-views] .content-studios-kicker {
  display: block;
  margin-bottom: 2px;
  color: var(--u-muted);
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: .07em;
  line-height: 1.5;
}

[data-no996-views] .content-studios-pill {
  display: inline-flex;
  align-items: center;
  flex: none;
  padding: 3px 9px;
  border-radius: 99px;
  border: 1px solid var(--u-line);
  background: var(--u-panel);
  color: var(--u-muted);
  font-size: 10.5px;
  line-height: 1.5;
  white-space: nowrap;
}
[data-no996-views] .content-studios-pill-soft { background: var(--u-raised); }

[data-no996-views] .content-studios-muted-line {
  margin: 0;
  color: var(--u-muted);
  font-size: 11.5px;
  line-height: 1.6;
  overflow-wrap: anywhere;
}

[data-no996-views] .content-studios-action-note {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  min-width: 0;
  padding: 0 2px;
  color: var(--u-muted);
  font-size: 11px;
  line-height: 1.65;
  overflow-wrap: anywhere;
}
[data-no996-views] .content-studios-action-note svg { margin-top: 2px; }

[data-no996-views] .content-studios-source-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 8px;
  border-radius: 99px;
  background: var(--u-panel);
  color: var(--u-muted);
  font-size: 10.5px;
  white-space: nowrap;
}

/* ---------- 表单 ---------- */

[data-no996-views] .content-studios-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px 14px;
  align-items: start;
  min-width: 0;
}
[data-no996-views] .content-studios-field { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
[data-no996-views] .content-studios-field-wide { grid-column: 1 / -1; }

[data-no996-views] .content-studios-field-label {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 4px 8px;
  min-width: 0;
  color: var(--u-ink);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.5;
}
[data-no996-views] .content-studios-field-label > span { min-width: 0; overflow-wrap: anywhere; }
[data-no996-views] .content-studios-field-label em {
  flex: none;
  color: var(--u-muted);
  font-size: 10.5px;
  font-style: normal;
  font-weight: 500;
  line-height: 1.5;
  text-align: right;
}

/* 共享 Input / TextArea：className 落在共享外壳上，内层原生控件透明无边框；label/hint 沿用旧排版。 */
[data-no996-views] .content-studios-field > .wb-field__label { display: flex; align-items: baseline; justify-content: space-between; gap: 4px 8px; min-width: 0; color: var(--u-ink); font-size: 12px; font-weight: 600; line-height: 1.5; overflow-wrap: anywhere; }
[data-no996-views] .content-studios-field > .wb-field__label > span { min-width: 0; overflow-wrap: anywhere; }
[data-no996-views] .content-studios-field > .wb-field__label > em { flex: none; color: var(--u-muted); font-size: 10.5px; font-style: normal; font-weight: 500; line-height: 1.5; text-align: right; }
[data-no996-views] .content-studios-field > .wb-field__hint { margin: 0; color: var(--u-muted); font-size: 10.8px; line-height: 1.6; overflow-wrap: anywhere; }
[data-no996-views] .content-studios .wb-input.content-studios-input,
[data-no996-views] .content-studios .wb-textarea.content-studios-textarea {
  display: block; width: 100%; height: auto; min-width: 0; padding: 9px 11px;
  border: 1px solid var(--u-line-strong); border-radius: 12px;
  background: var(--u-raised); color: var(--u-ink); font-size: 13px; line-height: 1.65;
  transition: border-color .16s ease, box-shadow .16s ease, background .16s ease;
}
[data-no996-views] .content-studios .wb-textarea.content-studios-textarea { min-height: 62px; resize: none; }
[data-no996-views] .content-studios .wb-input.content-studios-input:hover,
[data-no996-views] .content-studios .wb-textarea.content-studios-textarea:hover { border-color: color-mix(in srgb, var(--u-line-strong) 55%, var(--u-ink)); }
[data-no996-views] .content-studios .wb-input.content-studios-input:focus-within,
[data-no996-views] .content-studios .wb-textarea.content-studios-textarea:focus-within {
  border-color: color-mix(in srgb, var(--u-accent) 55%, var(--u-line-strong));
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--u-accent) 16%, transparent);
}
[data-no996-views] .content-studios .wb-input.content-studios-input .wb-input__el {
  display: block; width: 100%; height: auto; min-width: 0; padding: 0; border: 0; border-radius: 0; outline: none;
  background: transparent; color: inherit; font: inherit; line-height: inherit;
}
[data-no996-views] .content-studios .wb-textarea.content-studios-textarea > textarea {
  display: block; width: 100%; min-width: 0; min-height: 0; padding: 0; border: 0; border-radius: 0; outline: none;
  background: transparent; color: inherit; font: inherit; line-height: inherit; resize: vertical;
}
[data-no996-views] .content-studios .wb-input.content-studios-input .wb-input__el::placeholder,
[data-no996-views] .content-studios .wb-textarea.content-studios-textarea > textarea::placeholder { color: var(--u-muted); opacity: .72; }
[data-no996-views] .content-studios .wb-field > .wb-input.content-studios-input,
[data-no996-views] .content-studios .wb-field > .wb-textarea.content-studios-textarea { flex: none; width: 100%; min-width: 0; }

[data-no996-views] .content-studios-field-hint {
  color: var(--u-muted);
  font-size: 10.8px;
  line-height: 1.6;
  overflow-wrap: anywhere;
}

[data-no996-views] .content-studios-number-wrap { display: flex; align-items: center; gap: 7px; min-width: 0; }
[data-no996-views] .content-studios-number-wrap .content-studios-number-input { flex: 1 1 auto; min-width: 0; font-variant-numeric: tabular-nums; }
[data-no996-views] .content-studios-number-wrap > span { flex: none; color: var(--u-muted); font-size: 11.5px; }

/* ---------- 分段控件与选项卡（共享 Segmented 适配） ---------- */

[data-no996-views] .content-studios-segmented {
  display: inline-flex; flex-wrap: wrap; align-items: center; gap: 2px; height: auto; max-width: 100%; min-width: 0;
  padding: 3px; border: 1px solid var(--u-line); border-radius: 12px; background: var(--u-panel);
}
[data-no996-views] .content-studios .content-studios-segmented .wb-seg__item,
[data-no996-views] .content-studios-segmented button {
  display: inline-flex; align-items: center; justify-content: center; gap: 5px; height: auto; min-height: 30px;
  padding: 5px 10px; border: 0; border-radius: 9px; background: transparent; color: var(--u-muted);
  font-size: 12px; font-weight: 600; line-height: 1.25; white-space: nowrap;
  transition: background .16s ease, color .16s ease, box-shadow .16s ease;
}
[data-no996-views] .content-studios-segmented button:hover,
[data-no996-views] .content-studios .content-studios-segmented .wb-seg__item:hover:not(:disabled) { color: var(--u-ink); }
[data-no996-views] .content-studios-segmented button.is-active,
[data-no996-views] .content-studios .content-studios-segmented .wb-seg__item.is-active {
  background: var(--u-raised); color: var(--u-accent-tone);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--u-accent) 24%, transparent);
}
[data-no996-views] .content-studios .content-studios-segmented-sm .wb-seg__item,
[data-no996-views] .content-studios-segmented-sm button { height: auto; min-height: 27px; padding: 4px 8px; border-radius: 9px; font-size: 11.5px; }
[data-no996-views] .content-studios-aside-field .content-studios-segmented { display: flex; width: 100%; }
[data-no996-views] .content-studios-aside-field .content-studios-segmented button,
[data-no996-views] .content-studios-aside-field .content-studios-segmented .wb-seg__item { flex: 1 1 auto; }

[data-no996-views] .content-studios-choices { display: grid; gap: 8px; min-width: 0; }
[data-no996-views] .content-studios-choice {
  display: flex;
  flex-direction: column;
  gap: 3px;
  width: 100%;
  min-width: 0;
  padding: 9px 11px;
  border: 1px solid var(--u-line);
  border-radius: 12px;
  background: var(--u-raised);
  color: var(--u-ink);
  text-align: left;
  transition: background .16s ease, border-color .16s ease, box-shadow .16s ease;
}
[data-no996-views] .content-studios-choice:hover {
  border-color: color-mix(in srgb, var(--u-accent) 26%, var(--u-line));
  background: var(--u-accent-soft);
}
[data-no996-views] .content-studios-choice.is-active {
  border-color: color-mix(in srgb, var(--u-accent) 48%, var(--u-line));
  background: var(--u-accent-soft);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--u-accent) 18%, transparent);
}
[data-no996-views] .content-studios-choice-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%; }
[data-no996-views] .content-studios-choice-top b { font-size: 12.5px; font-weight: 650; line-height: 1.5; overflow-wrap: anywhere; }
[data-no996-views] .content-studios-choice-top svg { color: var(--u-accent-tone); }
[data-no996-views] .content-studios-choice small { color: var(--u-muted); font-size: 11.3px; line-height: 1.58; overflow-wrap: anywhere; }
[data-no996-views] .content-studios-choice em { color: var(--u-muted); font-size: 11px; font-style: normal; line-height: 1.5; }
[data-no996-views] .content-studios-choice.is-active .content-studios-choice-top b { color: var(--u-accent-tone); }

[data-no996-views] .content-studios-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  padding: 4px;
  margin-bottom: 12px;
  border: 1px solid var(--u-line);
  border-radius: 14px;
  background: var(--u-panel);
}
[data-no996-views] .content-studios-tabs button {
  flex: 1 1 auto;
  min-height: 34px;
  padding: 6px 12px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: var(--u-muted);
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.25;
  white-space: nowrap;
  transition: background .16s ease, color .16s ease, box-shadow .16s ease;
}
[data-no996-views] .content-studios-tabs button:hover { color: var(--u-ink); }
[data-no996-views] .content-studios-tabs button.is-active {
  background: var(--u-raised);
  color: var(--u-accent-tone);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--u-accent) 22%, transparent);
}
[data-no996-views] .content-studios-tabpanel { min-width: 0; border-radius: 14px; }
[data-no996-views] .content-studios-tabpanel:focus-visible { outline: 2px solid color-mix(in srgb, var(--u-accent) 68%, transparent); outline-offset: 2px; }
[data-no996-views] .content-studios-tab-hint {
  margin-bottom: 12px;
  padding: 9px 11px;
  border: 1px solid var(--u-line);
  border-radius: 12px;
  background: color-mix(in srgb, var(--u-panel) 46%, transparent);
  color: var(--u-muted);
  font-size: 11.8px;
  line-height: 1.7;
  overflow-wrap: anywhere;
}

/* ---------- 条件栏 ---------- */

[data-no996-views] .content-studios-aside-card {
  min-width: 0;
  padding: 13px 13px 14px;
  border: 1px solid var(--u-line);
  border-radius: 18px;
  background: color-mix(in srgb, var(--u-panel) 62%, var(--u-raised));
  box-shadow: inset 0 1px 0 color-mix(in srgb, var(--u-raised) 55%, transparent);
}
[data-no996-views] .content-studios-aside-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;
}
[data-no996-views] .content-studios-aside-head h3 { color: var(--u-ink); font-size: 13px; font-weight: 700; line-height: 1.45; letter-spacing: .01em; }
[data-no996-views] .content-studios-mini-badge {
  flex: none;
  padding: 2px 7px;
  border: 1px solid var(--u-line);
  border-radius: 99px;
  background: var(--u-raised);
  color: var(--u-muted);
  font-size: 10.5px;
  line-height: 1.5;
  white-space: nowrap;
}
[data-no996-views] .content-studios-aside-hint {
  margin-bottom: 10px;
  color: var(--u-muted);
  font-size: 11.5px;
  line-height: 1.65;
  overflow-wrap: anywhere;
}
[data-no996-views] .content-studios-aside-body { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
[data-no996-views] .content-studios-aside-field { display: flex; flex-direction: column; gap: 7px; min-width: 0; }
[data-no996-views] .content-studios-aside-actions { display: flex; flex-direction: column; gap: 7px; margin-top: 10px; }
[data-no996-views] .content-studios-aside-foot {
  display: flex;
  align-items: flex-start;
  gap: 5px;
  margin: 0;
  color: var(--u-muted);
  font-size: 11px;
  line-height: 1.6;
  overflow-wrap: anywhere;
}
[data-no996-views] .content-studios-aside-foot svg { margin-top: 2px; }

[data-no996-views] .content-studios-draft-snippet {
  max-height: 164px;
  margin: 0;
  padding: 10px 11px;
  overflow-y: auto;
  border: 1px solid var(--u-line);
  border-radius: 12px;
  background: var(--u-raised);
  color: var(--u-ink);
  font-size: 11.8px;
  line-height: 1.7;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  scrollbar-width: thin;
}
[data-no996-views] .content-studios-draft-empty {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  padding: 10px 11px;
  border: 1px dashed var(--u-line-strong);
  border-radius: 12px;
  color: var(--u-muted);
  font-size: 11.8px;
  line-height: 1.68;
  overflow-wrap: anywhere;
}
[data-no996-views] .content-studios-draft-empty svg { margin-top: 2px; }

[data-no996-views] .content-studios-memory-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
[data-no996-views] .content-studios-memory-list li { display: flex; align-items: flex-start; gap: 8px; min-width: 0; }
[data-no996-views] .content-studios-memory-icon {
  flex: none;
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border: 1px solid var(--u-line);
  border-radius: 8px;
  background: var(--u-raised);
  color: var(--u-accent-tone);
}
[data-no996-views] .content-studios-memory-list li > div { min-width: 0; }
[data-no996-views] .content-studios-memory-list b { display: block; font-size: 12px; font-weight: 600; line-height: 1.55; overflow-wrap: anywhere; }
[data-no996-views] .content-studios-memory-list small { display: block; margin-top: 2px; color: var(--u-muted); font-size: 10.5px; line-height: 1.5; overflow-wrap: anywhere; }

/* ---------- 检查清单 / 风格示范 ---------- */

[data-no996-views] .content-studios-checklist { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 7px; }
[data-no996-views] .content-studios-checklist li {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
  padding: 8px 9px;
  border: 1px solid var(--u-line);
  border-radius: 11px;
  background: color-mix(in srgb, var(--u-raised) 72%, transparent);
}
[data-no996-views] .content-studios-check-icon {
  flex: none;
  display: grid;
  place-items: center;
  width: 19px;
  height: 19px;
  margin-top: 1px;
  border-radius: 7px;
  background: var(--u-panel);
  color: var(--u-muted);
}
[data-no996-views] .content-studios-checklist li[data-ok="true"] .content-studios-check-icon { background: var(--u-accent-soft); color: var(--u-accent-tone); }
[data-no996-views] .content-studios-check-copy { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
[data-no996-views] .content-studios-check-copy b { font-size: 12px; font-weight: 600; line-height: 1.5; overflow-wrap: anywhere; }
[data-no996-views] .content-studios-check-copy small { color: var(--u-muted); font-size: 11px; line-height: 1.5; overflow-wrap: anywhere; }
[data-no996-views] .content-studios-checklist li > em { flex: none; padding-top: 1px; color: var(--u-muted); font-size: 10.5px; font-style: normal; line-height: 1.5; white-space: nowrap; }
[data-no996-views] .content-studios-checklist li[data-ok="true"] > em { color: var(--u-accent-tone); font-weight: 600; }

[data-no996-views] .content-studios-style-sample {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 10px 11px;
  border: 1px solid color-mix(in srgb, var(--u-accent) 13%, transparent);
  border-radius: 12px;
  background: var(--u-accent-soft);
}
[data-no996-views] .content-studios-style-sample span { color: var(--u-accent-tone); font-size: 10.5px; font-weight: 650; letter-spacing: .05em; }
[data-no996-views] .content-studios-style-sample q { color: var(--u-ink); font-size: 12px; line-height: 1.72; quotes: "“" "”"; overflow-wrap: anywhere; }

/* ---------- 人设 ---------- */

[data-no996-views] .content-studios-profile,
[data-no996-views] .content-studios-archive-hero { display: flex; align-items: flex-start; gap: 14px; min-width: 0; }

[data-no996-views] .content-studios-avatar {
  flex: none;
  display: grid;
  place-items: center;
  width: 54px;
  height: 54px;
  border: 1px solid color-mix(in srgb, var(--u-accent) 18%, var(--u-line));
  border-radius: 18px;
  background: linear-gradient(145deg, color-mix(in srgb, var(--u-accent) 28%, var(--u-raised)), color-mix(in srgb, var(--u-accent) 9%, var(--u-panel)));
  color: var(--u-accent-tone);
  font-size: 22px;
  font-weight: 700;
  line-height: 1;
}

[data-no996-views] .content-studios-profile-copy { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
[data-no996-views] .content-studios-profile-copy h4 { color: var(--u-ink); font-size: 18px; font-weight: 700; line-height: 1.4; letter-spacing: -.015em; overflow-wrap: anywhere; }
[data-no996-views] .content-studios-profile-tagline { color: var(--u-ink); font-size: 13px; line-height: 1.72; overflow-wrap: anywhere; }

[data-no996-views] .content-studios-tag-row { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 5px; }
[data-no996-views] .content-studios-tag {
  display: inline-flex;
  align-items: center;
  padding: 3px 8px;
  border: 1px solid var(--u-line);
  border-radius: 99px;
  background: var(--u-raised);
  color: var(--u-muted);
  font-size: 10.5px;
  line-height: 1.5;
  white-space: nowrap;
}
[data-no996-views] .content-studios-tag-accent {
  border-color: color-mix(in srgb, var(--u-accent) 14%, transparent);
  background: var(--u-accent-soft);
  color: var(--u-accent-tone);
  font-weight: 600;
}

[data-no996-views] .content-studios-profile-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px 16px;
  margin-top: 13px;
  padding-top: 12px;
  border-top: 1px solid var(--u-line);
}
[data-no996-views] .content-studios-profile-grid > div { min-width: 0; }
[data-no996-views] .content-studios-profile-grid dt { margin-bottom: 3px; color: var(--u-muted); font-size: 10.5px; letter-spacing: .04em; line-height: 1.5; }
[data-no996-views] .content-studios-profile-grid dd { color: var(--u-ink); font-size: 12px; line-height: 1.7; overflow-wrap: anywhere; }
[data-no996-views] .content-studios-inline-style { color: var(--u-accent-tone); font-weight: 600; white-space: nowrap; }

[data-no996-views] .content-studios-style-quote {
  margin-top: 13px;
  padding: 10px 13px;
  border: 1px solid color-mix(in srgb, var(--u-accent) 12%, transparent);
  border-radius: 14px;
  background: var(--u-accent-soft);
}
[data-no996-views] .content-studios-style-quote span { display: block; margin-bottom: 3px; color: var(--u-accent-tone); font-size: 10.5px; font-weight: 650; letter-spacing: .04em; }
[data-no996-views] .content-studios-style-quote p { color: var(--u-ink); font-size: 12.5px; line-height: 1.75; overflow-wrap: anywhere; }

/* ---------- 产品中心 / 产品定位 ---------- */

[data-no996-views] .content-studios-product-hero { display: flex; align-items: flex-start; gap: 13px; min-width: 0; }
[data-no996-views] .content-studios-product-mark {
  flex: none;
  display: grid;
  place-items: center;
  width: 54px;
  height: 54px;
  border: 1px solid color-mix(in srgb, var(--u-accent) 18%, var(--u-line));
  border-radius: 18px;
  background: radial-gradient(100% 100% at 20% 10%, color-mix(in srgb, var(--u-accent) 30%, var(--u-raised)), color-mix(in srgb, var(--u-accent) 8%, var(--u-panel)));
  color: var(--u-accent-tone);
  font-size: 22px;
  font-weight: 700;
  line-height: 1;
}
[data-no996-views] .content-studios-product-hero p { margin-top: 3px; color: var(--u-muted); font-size: 12px; line-height: 1.7; overflow-wrap: anywhere; }

[data-no996-views] .content-studios-spec-row { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-top: 13px; }
[data-no996-views] .content-studios-spec-row > div {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  padding: 9px 12px;
  border: 1px solid var(--u-line);
  border-radius: 13px;
  background: color-mix(in srgb, var(--u-panel) 55%, transparent);
}
[data-no996-views] .content-studios-spec-row span { color: var(--u-muted); font-size: 10.5px; line-height: 1.5; }
[data-no996-views] .content-studios-spec-row b { color: var(--u-ink); font-size: 12.5px; font-weight: 600; line-height: 1.6; overflow-wrap: anywhere; }

[data-no996-views] .content-studios-points-block { margin-top: 13px; min-width: 0; }
[data-no996-views] .content-studios-points-list { list-style: none; margin: 8px 0 0; padding: 0; display: flex; flex-direction: column; gap: 7px; }
[data-no996-views] .content-studios-points-list li {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  min-width: 0;
  padding: 9px 11px;
  border: 1px solid var(--u-line);
  border-radius: 13px;
  background: var(--u-raised);
}
[data-no996-views] .content-studios-points-list li > span {
  flex: none;
  display: grid;
  place-items: center;
  min-width: 26px;
  height: 22px;
  border-radius: 8px;
  background: var(--u-accent-soft);
  color: var(--u-accent-tone);
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: .03em;
}
[data-no996-views] .content-studios-points-list p { color: var(--u-ink); font-size: 12.5px; line-height: 1.65; overflow-wrap: anywhere; }

[data-no996-views] .content-studios-caution {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  margin-top: 13px;
  padding: 10px 12px;
  border: 1px dashed var(--u-line-strong);
  border-radius: 13px;
  background: color-mix(in srgb, var(--u-panel) 64%, transparent);
  color: var(--u-muted);
  font-size: 11.5px;
  line-height: 1.7;
  overflow-wrap: anywhere;
}
[data-no996-views] .content-studios-caution > svg { margin-top: 2px; color: var(--u-accent-tone); }
[data-no996-views] .content-studios-caution b { color: var(--u-ink); font-weight: 600; }

[data-no996-views] .content-studios-point-editor { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
[data-no996-views] .content-studios-point-row { display: flex; align-items: center; gap: 8px; min-width: 0; }
[data-no996-views] .content-studios-point-index {
  flex: none;
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 9px;
  background: var(--u-accent-soft);
  color: var(--u-accent-tone);
  font-size: 10.5px;
  font-weight: 700;
}
[data-no996-views] .content-studios-point-row .content-studios-input { flex: 1 1 auto; min-width: 0; }
[data-no996-views] .content-studios-point-tools { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; margin-top: 9px; }
[data-no996-views] .content-studios-point-tools small { color: var(--u-muted); font-size: 11px; line-height: 1.5; }

[data-no996-views] .content-studios-claim {
  padding: 14px 15px;
  border: 1px solid color-mix(in srgb, var(--u-accent) 16%, transparent);
  border-radius: 16px;
  background: var(--u-accent-soft);
}
[data-no996-views] .content-studios-claim span { display: block; margin-bottom: 5px; color: var(--u-accent-tone); font-size: 10.5px; font-weight: 650; letter-spacing: .05em; }
[data-no996-views] .content-studios-claim p { color: var(--u-ink); font-size: clamp(15px, 1vw + 8px, 18px); font-weight: 650; line-height: 1.65; overflow-wrap: anywhere; }

[data-no996-views] .content-studios-position-cells { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 9px; margin-top: 12px; }
[data-no996-views] .content-studios-position-cells > div {
  min-width: 0;
  padding: 10px 11px;
  border: 1px solid var(--u-line);
  border-radius: 13px;
  background: color-mix(in srgb, var(--u-panel) 52%, var(--u-raised));
}
[data-no996-views] .content-studios-position-cells p { margin-top: 4px; color: var(--u-ink); font-size: 11.8px; line-height: 1.68; overflow-wrap: anywhere; }

/* ---------- 爆款标题 ---------- */

[data-no996-views] .content-studios-filterbar {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 9px 14px;
  min-width: 0;
  padding: 2px 2px 0;
}
[data-no996-views] .content-studios-filter-copy { display: flex; flex-wrap: wrap; align-items: baseline; gap: 5px 10px; min-width: 0; }
[data-no996-views] .content-studios-filter-copy h3 { color: var(--u-ink); font-size: 14px; font-weight: 700; line-height: 1.45; letter-spacing: -.01em; }

[data-no996-views] .content-studios-custom-form { display: flex; align-items: center; gap: 8px; min-width: 0; }
[data-no996-views] .content-studios-custom-form .content-studios-input { flex: 1 1 auto; min-width: 0; }

[data-no996-views] .content-studios-title-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 236px), 1fr));
  gap: 11px;
  align-items: stretch;
  min-width: 0;
}

[data-no996-views] .content-studios-title-card {
  display: flex;
  flex-direction: column;
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--u-line);
  border-radius: 18px;
  background: color-mix(in srgb, var(--u-raised) 82%, var(--u-panel));
  box-shadow: var(--u-shadow-soft);
  transition: transform .16s ease, border-color .16s ease, box-shadow .16s ease, background .16s ease;
}
[data-no996-views] .content-studios-title-card:hover {
  transform: translateY(-2px);
  border-color: color-mix(in srgb, var(--u-accent) 26%, var(--u-line));
}
[data-no996-views] .content-studios-title-card.is-selected {
  border-color: color-mix(in srgb, var(--u-accent) 55%, var(--u-line));
  background: color-mix(in srgb, var(--u-accent-soft) 50%, var(--u-raised));
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--u-accent) 12%, transparent), var(--u-shadow-soft);
}
[data-no996-views] .content-studios-title-select {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  width: 100%;
  min-width: 0;
  padding: 13px 13px 10px;
  border: 0;
  border-radius: 17px 17px 0 0;
  background: transparent;
  color: var(--u-ink);
  text-align: left;
}
[data-no996-views] .content-studios-title-meta { display: flex; align-items: center; flex-wrap: wrap; gap: 5px 7px; width: 100%; min-width: 0; }
[data-no996-views] .content-studios-angle-tag {
  display: inline-flex;
  align-items: center;
  padding: 3px 8px;
  border: 1px solid color-mix(in srgb, var(--u-accent) 14%, transparent);
  border-radius: 99px;
  background: var(--u-accent-soft);
  color: var(--u-accent-tone);
  font-size: 10.5px;
  font-weight: 650;
  line-height: 1.5;
  letter-spacing: .04em;
  white-space: nowrap;
}
[data-no996-views] .content-studios-angle-tag[data-angle="custom"] { border-color: var(--u-line); background: var(--u-panel); color: var(--u-ink); }
[data-no996-views] .content-studios-title-id { color: var(--u-muted); font-size: 10.5px; letter-spacing: .07em; line-height: 1.5; }
[data-no996-views] .content-studios-selected-mark { display: inline-flex; align-items: center; gap: 3px; margin-left: auto; color: var(--u-accent-tone); font-size: 11px; font-weight: 650; white-space: nowrap; }
[data-no996-views] .content-studios-title-text { color: var(--u-ink); font-size: 15px; font-weight: 700; line-height: 1.55; letter-spacing: -.01em; overflow-wrap: anywhere; }
[data-no996-views] .content-studios-title-why { color: var(--u-muted); font-size: 12px; line-height: 1.65; overflow-wrap: anywhere; }
[data-no996-views] .content-studios-title-place { display: inline-flex; align-items: center; gap: 4px; margin-top: auto; color: var(--u-muted); font-size: 11px; line-height: 1.55; }
[data-no996-views] .content-studios-title-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 11px;
  border-top: 1px solid var(--u-line);
  background: color-mix(in srgb, var(--u-panel) 34%, transparent);
}
[data-no996-views] .content-studios-ref-state { color: var(--u-muted); font-size: 11px; line-height: 1.5; }
[data-no996-views] .content-studios-ref-state.is-done { color: var(--u-accent-tone); font-weight: 600; }

[data-no996-views] .content-studios-pickbar {
  position: sticky;
  bottom: 0;
  z-index: 3;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 9px 14px;
  padding: 11px 14px;
  border: 1px solid color-mix(in srgb, var(--u-accent) 20%, var(--u-line));
  border-radius: 18px;
  background: color-mix(in srgb, var(--u-raised) 92%, var(--u-accent-soft));
  box-shadow: var(--u-shadow);
}
[data-no996-views] .content-studios-pick-copy { display: flex; flex-direction: column; gap: 2px; flex: 1 1 210px; min-width: 0; }
[data-no996-views] .content-studios-pick-copy p {
  display: -webkit-box;
  margin: 0;
  overflow: hidden;
  color: var(--u-ink);
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.6;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}
[data-no996-views] .content-studios-pick-copy .content-studios-muted-line { display: block; color: var(--u-muted); font-weight: 500; }
[data-no996-views] .content-studios-pick-actions { display: flex; flex: none; flex-wrap: wrap; justify-content: flex-end; gap: 8px; }

[data-no996-views] .content-studios-ref-list { list-style: none; margin: 0; padding: 0 2px 0 0; display: flex; flex-direction: column; gap: 7px; max-height: 200px; overflow-y: auto; scrollbar-width: thin; }
[data-no996-views] .content-studios-ref-list li {
  min-width: 0;
  padding: 8px 10px;
  border: 1px solid var(--u-line);
  border-radius: 11px;
  background: color-mix(in srgb, var(--u-raised) 72%, transparent);
}
[data-no996-views] .content-studios-ref-list span {
  display: inline-block;
  margin-bottom: 2px;
  padding: 1px 6px;
  border-radius: 99px;
  background: var(--u-accent-soft);
  color: var(--u-accent-tone);
  font-size: 10px;
  font-weight: 600;
  line-height: 1.5;
}
[data-no996-views] .content-studios-ref-list p { color: var(--u-ink); font-size: 11.8px; line-height: 1.6; overflow-wrap: anywhere; }

/* ---------- 视频脚本 / 直播脚本 ---------- */

[data-no996-views] .content-studios-script-meta { padding: 13px 15px 14px; }
[data-no996-views] .content-studios-script-grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; align-items: start; min-width: 0; }
[data-no996-views] .content-studios-script-col { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
[data-no996-views] .content-studios-script-preview-col {
  padding: 12px 12px 13px;
  border: 1px solid var(--u-line);
  border-radius: 20px;
  background: color-mix(in srgb, var(--u-panel) 40%, transparent);
}
[data-no996-views] .content-studios-col-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 7px 10px; min-width: 0; padding: 0 2px; }
[data-no996-views] .content-studios-col-head > div { min-width: 0; }
[data-no996-views] .content-studios-col-head h3 { color: var(--u-ink); font-size: 14.5px; font-weight: 700; line-height: 1.45; letter-spacing: -.01em; overflow-wrap: anywhere; }
[data-no996-views] .content-studios-preview-nav { display: flex; gap: 6px; }
[data-no996-views] .content-studios-shot-list { display: flex; flex-direction: column; gap: 11px; min-width: 0; }

[data-no996-views] .content-studios-shot-card {
  padding: 12px 13px 13px;
  transition: border-color .16s ease, box-shadow .16s ease;
}
[data-no996-views] .content-studios-shot-card.is-active {
  border-color: color-mix(in srgb, var(--u-accent) 40%, var(--u-line));
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--u-accent) 10%, transparent), var(--u-shadow-soft);
}
[data-no996-views] .content-studios-shot-head { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 7px; margin-bottom: 10px; }
[data-no996-views] .content-studios-shot-badge {
  display: inline-flex;
  align-items: center;
  min-height: 28px;
  padding: 4px 10px;
  border: 1px solid color-mix(in srgb, var(--u-accent) 16%, transparent);
  border-radius: 10px;
  background: var(--u-accent-soft);
  color: var(--u-accent-tone);
  font-size: 11.5px;
  font-weight: 700;
  line-height: 1.3;
  letter-spacing: .02em;
  white-space: nowrap;
  transition: background .16s ease, color .16s ease, border-color .16s ease;
}
[data-no996-views] .content-studios-shot-badge[aria-pressed="true"] {
  border-color: transparent;
  background: var(--u-accent);
  color: var(--u-accent-ink);
}
[data-no996-views] .content-studios-shot-time { margin-left: auto; color: var(--u-muted); font-size: 11px; line-height: 1.5; letter-spacing: .02em; font-variant-numeric: tabular-nums; white-space: nowrap; }

/* 视频预览框 */

[data-no996-views] .content-studios-video-stage { display: flex; justify-content: center; min-width: 0; padding-top: 2px; }
[data-no996-views] .content-studios-video-frame {
  display: flex;
  flex-direction: column;
  gap: 9px;
  width: 100%;
  min-width: 0;
  padding: 11px 12px 13px;
  overflow: hidden;
  border: 1px solid var(--u-line-strong);
  border-radius: 22px;
  background:
    radial-gradient(120% 100% at 90% 0%, var(--u-accent-soft), transparent 55%),
    var(--u-panel);
  box-shadow: var(--u-shadow);
}
[data-no996-views] .content-studios-video-stage[data-ratio="9:16"] .content-studios-video-frame { width: min(100%, 234px); min-height: 374px; }
[data-no996-views] .content-studios-video-stage[data-ratio="3:4"] .content-studios-video-frame { width: min(100%, 276px); min-height: 332px; }
[data-no996-views] .content-studios-video-stage[data-ratio="16:9"] .content-studios-video-frame { width: 100%; min-height: 228px; }

[data-no996-views] .content-studios-video-top {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  color: var(--u-muted);
  font-size: 10.5px;
  line-height: 1.5;
  font-variant-numeric: tabular-nums;
}
[data-no996-views] .content-studios-video-top span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
[data-no996-views] .content-studios-video-top span:last-child { flex: none; }
[data-no996-views] .content-studios-video-visual {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-height: 0;
  padding: 11px 11px;
  border: 1px solid var(--u-line);
  border-radius: 14px;
  background: color-mix(in srgb, var(--u-raised) 76%, transparent);
}
[data-no996-views] .content-studios-video-visual p { color: var(--u-ink); font-size: 12px; line-height: 1.72; overflow-wrap: anywhere; }
[data-no996-views] .content-studios-video-subtitle {
  padding: 8px 10px;
  border-radius: 11px;
  background: color-mix(in srgb, var(--u-ink) 88%, var(--u-accent));
  color: var(--u-surface);
  font-size: 11.8px;
  font-weight: 600;
  line-height: 1.55;
  text-align: center;
  overflow-wrap: anywhere;
}
[data-no996-views] .content-studios-video-progress { height: 4px; overflow: hidden; border-radius: 99px; background: color-mix(in srgb, var(--u-ink) 10%, transparent); }
[data-no996-views] .content-studios-video-progress > span { display: block; height: 100%; border-radius: inherit; background: var(--u-accent); transition: width .2s ease; }

[data-no996-views] .content-studios-teleprompter {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
  padding: 12px 13px;
  border: 1px solid var(--u-line);
  border-radius: 16px;
  background: color-mix(in srgb, var(--u-panel) 50%, var(--u-raised));
}
[data-no996-views] .content-studios-teleprompter p { color: var(--u-ink); font-size: 13.5px; line-height: 1.85; overflow-wrap: anywhere; }

[data-no996-views] .content-studios-preview-meta { display: flex; flex-wrap: wrap; gap: 6px 7px; min-width: 0; }
[data-no996-views] .content-studios-preview-meta > span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  max-width: 100%;
  padding: 4px 9px;
  border: 1px solid var(--u-line);
  border-radius: 99px;
  background: var(--u-panel);
  color: var(--u-muted);
  font-size: 10.8px;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

/* 直播提词 */

[data-no996-views] .content-studios-prompter {
  display: flex;
  flex-direction: column;
  gap: 9px;
  min-width: 0;
  padding: 13px 14px;
  border: 1px solid var(--u-line-strong);
  border-radius: 20px;
  background:
    radial-gradient(120% 110% at 0% 0%, var(--u-accent-soft), transparent 58%),
    var(--u-raised);
  box-shadow: var(--u-shadow);
}
[data-no996-views] .content-studios-prompter-head { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 4px 10px; color: var(--u-muted); font-size: 11px; font-weight: 600; line-height: 1.5; }
[data-no996-views] .content-studios-prompter > .content-studios-kicker { display: inline-flex; align-items: center; gap: 5px; margin: 1px 0 0; }
[data-no996-views] .content-studios-prompter-talk {
  color: var(--u-ink);
  font-weight: 600;
  line-height: 1.9;
  letter-spacing: .005em;
  overflow-wrap: anywhere;
}
[data-no996-views] .content-studios-prompter[data-size="sm"] .content-studios-prompter-talk { font-size: 14px; }
[data-no996-views] .content-studios-prompter[data-size="md"] .content-studios-prompter-talk { font-size: 17.5px; }
[data-no996-views] .content-studios-prompter[data-size="lg"] .content-studios-prompter-talk { font-size: 21px; line-height: 1.85; }
[data-no996-views] .content-studios-prompter-interact {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 10px 11px;
  border: 1px solid color-mix(in srgb, var(--u-accent) 13%, transparent);
  border-radius: 13px;
  background: var(--u-accent-soft);
}
[data-no996-views] .content-studios-prompter-interact span { color: var(--u-accent-tone); font-size: 10.5px; font-weight: 650; letter-spacing: .05em; }
[data-no996-views] .content-studios-prompter-interact p { color: var(--u-ink); font-size: 12px; line-height: 1.72; overflow-wrap: anywhere; }

[data-no996-views] .content-studios-rundown { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; min-width: 0; }
[data-no996-views] .content-studios-rundown button {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-width: 0;
  padding: 8px 10px;
  border: 1px solid var(--u-line);
  border-radius: 11px;
  background: color-mix(in srgb, var(--u-raised) 72%, transparent);
  color: var(--u-ink);
  text-align: left;
  transition: background .16s ease, border-color .16s ease;
}
[data-no996-views] .content-studios-rundown button:hover { border-color: color-mix(in srgb, var(--u-accent) 24%, var(--u-line)); background: var(--u-accent-soft); }
[data-no996-views] .content-studios-rundown button.is-active { border-color: color-mix(in srgb, var(--u-accent) 46%, var(--u-line)); background: var(--u-accent-soft); }
[data-no996-views] .content-studios-rundown span { color: var(--u-muted); font-size: 10.5px; line-height: 1.5; font-variant-numeric: tabular-nums; white-space: nowrap; }
[data-no996-views] .content-studios-rundown b { min-width: 0; color: var(--u-ink); font-size: 11.8px; font-weight: 600; line-height: 1.5; overflow-wrap: anywhere; }
[data-no996-views] .content-studios-rundown button.is-active b { color: var(--u-accent-tone); }
[data-no996-views] .content-studios-rundown em { color: var(--u-muted); font-size: 10.5px; font-style: normal; line-height: 1.5; white-space: nowrap; }

/* ---------- 小红书 / 公众号共用 ---------- */

[data-no996-views] .content-studios-stat-strip { display: grid; grid-template-columns: repeat(auto-fit, minmax(96px, 1fr)); gap: 8px; min-width: 0; }
[data-no996-views] .content-studios-stat-strip > div {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  padding: 9px 11px;
  border: 1px solid var(--u-line);
  border-radius: 14px;
  background: color-mix(in srgb, var(--u-panel) 54%, var(--u-raised));
}
[data-no996-views] .content-studios-stat-strip span { color: var(--u-muted); font-size: 10.5px; letter-spacing: .04em; line-height: 1.5; }
[data-no996-views] .content-studios-stat-strip b { color: var(--u-ink); font-size: 15.5px; font-weight: 700; line-height: 1.3; letter-spacing: -.01em; overflow-wrap: anywhere; }
[data-no996-views] .content-studios-stat-strip b em { margin-left: 1px; color: var(--u-muted); font-size: 10.5px; font-style: normal; font-weight: 500; letter-spacing: 0; }

[data-no996-views] .content-studios-tag-editor {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  min-width: 0;
  padding: 7px 8px;
  border: 1px solid var(--u-line);
  border-radius: 13px;
  background: color-mix(in srgb, var(--u-panel) 45%, transparent);
}
[data-no996-views] .content-studios-tag-chip {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  max-width: 100%;
  padding: 4px 4px 4px 9px;
  border: 1px solid color-mix(in srgb, var(--u-accent) 18%, var(--u-line));
  border-radius: 99px;
  background: var(--u-raised);
  color: var(--u-accent-tone);
  font-size: 11px;
  font-weight: 600;
  line-height: 1.4;
  overflow-wrap: anywhere;
}
[data-no996-views] .content-studios-tag-chip button {
  flex: none;
  display: grid;
  place-items: center;
  width: 19px;
  height: 19px;
  padding: 0;
  border: 0;
  border-radius: 99px;
  background: transparent;
  color: var(--u-muted);
}
[data-no996-views] .content-studios .content-studios-tag-chip button:hover,
[data-no996-views] .content-studios .content-studios-tag-chip .wb-btn:hover:not(:disabled) { background: var(--u-accent-soft); color: var(--u-accent-tone); }
[data-no996-views] .content-studios-inline-form { display: flex; align-items: center; gap: 8px; min-width: 0; }
[data-no996-views] .content-studios-inline-form .content-studios-input { flex: 1 1 auto; min-width: 0; }

[data-no996-views] .content-studios-social-stage { padding-bottom: 14px; }
[data-no996-views] .content-studios-preview-side { display: flex; flex-direction: column; gap: 11px; min-width: 0; }
[data-no996-views] .content-studios-preview-note {
  padding: 13px 14px;
  border: 1px solid var(--u-line);
  border-radius: 16px;
  background: color-mix(in srgb, var(--u-panel) 50%, var(--u-raised));
}
[data-no996-views] .content-studios-preview-note h4 { margin: 4px 0 6px; color: var(--u-ink); font-size: 14px; font-weight: 700; line-height: 1.5; letter-spacing: -.01em; overflow-wrap: anywhere; }
[data-no996-views] .content-studios-preview-note p { color: var(--u-muted); font-size: 12px; line-height: 1.75; overflow-wrap: anywhere; }
[data-no996-views] .content-studios-preview-tips { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
[data-no996-views] .content-studios-preview-tips li { display: flex; align-items: flex-start; gap: 7px; color: var(--u-ink); font-size: 11.8px; line-height: 1.7; overflow-wrap: anywhere; }
[data-no996-views] .content-studios-preview-tips svg { flex: none; margin-top: 4px; color: var(--u-accent-tone); }

/* 小红书预览 */

[data-no996-views] .content-studios-xhs-layout { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; align-items: start; min-width: 0; }
[data-no996-views] .content-studios-xhs-phone {
  width: 100%;
  max-width: 392px;
  margin-inline: auto;
  overflow: hidden;
  border: 1px solid var(--u-line-strong);
  border-radius: 26px;
  background: var(--u-raised);
  color: var(--u-ink);
  box-shadow: var(--u-shadow);
}
[data-no996-views] .content-studios-xhs-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 15px;
  border-bottom: 1px solid var(--u-line);
  color: var(--u-muted);
  font-size: 10.5px;
  line-height: 1.5;
}
[data-no996-views] .content-studios-xhs-brand { font-weight: 650; letter-spacing: .04em; }
[data-no996-views] .content-studios-xhs-cover {
  position: relative;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 18px;
  min-height: 180px;
  padding: 20px 18px 18px;
  overflow: hidden;
}
[data-no996-views] .content-studios-xhs-cover::after {
  content: "";
  position: absolute;
  right: -42px;
  bottom: -54px;
  z-index: -1;
  width: 168px;
  height: 168px;
  border: 22px solid color-mix(in srgb, var(--u-accent) 10%, transparent);
  border-radius: 50%;
}
[data-no996-views] .content-studios-xhs-cover-kicker { font-size: 10.5px; font-weight: 650; letter-spacing: .08em; line-height: 1.5; opacity: .68; }
[data-no996-views] .content-studios-xhs-cover-text { margin: 0; font-size: clamp(22px, 2.2vw, 28px); font-weight: 800; line-height: 1.3; letter-spacing: -.025em; overflow-wrap: anywhere; }
[data-no996-views] .content-studios-xhs-cover-foot { font-size: 11.5px; font-weight: 600; letter-spacing: .02em; line-height: 1.5; opacity: .8; }

[data-no996-views] .content-studios-xhs-phone[data-cover="warm"] .content-studios-xhs-cover {
  color: var(--u-ink);
  background:
    radial-gradient(120% 120% at 94% 0%, color-mix(in srgb, var(--u-accent) 34%, transparent), transparent 58%),
    linear-gradient(145deg, color-mix(in srgb, var(--u-accent) 17%, var(--u-raised)), color-mix(in srgb, var(--u-accent) 5%, var(--u-panel)));
}
[data-no996-views] .content-studios-xhs-phone[data-cover="ink"] .content-studios-xhs-cover {
  color: var(--u-surface);
  background: linear-gradient(150deg, color-mix(in srgb, var(--u-ink) 88%, var(--u-accent)), color-mix(in srgb, var(--u-ink) 78%, var(--u-accent)));
}
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .content-studios-xhs-phone[data-cover="ink"] .content-studios-xhs-cover,
[data-no996-views] .swb[data-swb-theme="dark"] .content-studios-xhs-phone[data-cover="ink"] .content-studios-xhs-cover {
  color: var(--u-ink);
  background: linear-gradient(150deg, color-mix(in srgb, var(--u-accent) 22%, var(--u-panel)), var(--u-panel));
}
[data-no996-views] .content-studios-xhs-phone[data-cover="paper"] .content-studios-xhs-cover {
  color: var(--u-ink);
  background: linear-gradient(160deg, var(--u-raised), color-mix(in srgb, var(--u-panel) 82%, var(--u-raised)));
  border-bottom: 1px solid var(--u-line);
}

[data-no996-views] .content-studios-xhs-content { display: flex; flex-direction: column; gap: 11px; min-width: 0; padding: 16px 16px 12px; }
[data-no996-views] .content-studios-xhs-content h4 { margin: 0; color: var(--u-ink); font-size: 17px; font-weight: 700; line-height: 1.5; letter-spacing: -.01em; overflow-wrap: anywhere; }
[data-no996-views] .content-studios-note-body { display: flex; flex-direction: column; gap: 9px; min-width: 0; }
[data-no996-views] .content-studios-note-body p {
  margin: 0;
  color: color-mix(in srgb, var(--u-ink) 88%, var(--u-muted));
  font-size: 13px;
  line-height: 1.86;
  overflow-wrap: anywhere;
}
[data-no996-views] .content-studios-xhs-phone[data-layout="journal"] .content-studios-note-body > p:first-child::first-letter {
  float: left;
  margin: 3px 4px 0 0;
  color: var(--u-accent-tone);
  font-size: 32px;
  font-weight: 700;
  line-height: 1;
}
[data-no996-views] .content-studios-xhs-phone.is-checklist .content-studios-note-body { counter-reset: xhs-note; gap: 8px; }
[data-no996-views] .content-studios-xhs-phone.is-checklist .content-studios-note-body p { position: relative; padding-left: 28px; }
[data-no996-views] .content-studios-xhs-phone.is-checklist .content-studios-note-body p::before {
  position: absolute;
  top: 4px;
  left: 0;
  display: grid;
  place-items: center;
  width: 20px;
  height: 18px;
  border-radius: 6px;
  background: var(--u-accent-soft);
  color: var(--u-accent-tone);
  font-size: 9.5px;
  font-weight: 700;
  line-height: 1;
  counter-increment: xhs-note;
  content: counter(xhs-note, decimal-leading-zero);
}
[data-no996-views] .content-studios-xhs-tags { display: flex; flex-wrap: wrap; gap: 5px 8px; }
[data-no996-views] .content-studios-xhs-tags span { color: var(--u-accent-tone); font-size: 11.5px; font-weight: 600; line-height: 1.5; overflow-wrap: anywhere; }
[data-no996-views] .content-studios-xhs-foot {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 3px 8px;
  padding-top: 10px;
  border-top: 1px solid var(--u-line);
  color: var(--u-muted);
  font-size: 10.5px;
  line-height: 1.5;
}
[data-no996-views] .content-studios-xhs-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 12px; color: var(--u-muted); font-size: 11px; line-height: 1.5; }
[data-no996-views] .content-studios-xhs-actions span { display: inline-flex; align-items: center; gap: 4px; }
[data-no996-views] .content-studios-xhs-actions em {
  margin-left: auto;
  padding: 2px 7px;
  border-radius: 99px;
  background: var(--u-panel);
  font-size: 10px;
  font-style: normal;
  white-space: nowrap;
}

/* 公众号预览 */

[data-no996-views] .content-studios-wechat-wrap { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; align-items: start; min-width: 0; }
[data-no996-views] .content-studios-wechat-sheet {
  width: 100%;
  max-width: 720px;
  min-width: 0;
  margin-inline: auto;
  padding: clamp(18px, 3cqi + 8px, 34px);
  overflow-wrap: anywhere;
  border: 1px solid var(--u-line);
  border-radius: 20px;
  background: var(--u-raised);
  color: var(--u-ink);
  box-shadow: var(--u-shadow);
}
[data-no996-views] .content-studios-wechat-header {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 6px 8px;
  margin-bottom: 16px;
  padding-bottom: 11px;
  border-bottom: 1px solid var(--u-line);
  color: var(--u-muted);
  font-size: 10.5px;
  letter-spacing: .05em;
  line-height: 1.5;
}
[data-no996-views] .content-studios-wechat-title {
  margin: 0 0 9px;
  color: var(--u-ink);
  font-size: clamp(21px, 2.4cqi + 10px, 28px);
  font-weight: 700;
  line-height: 1.42;
  letter-spacing: -.02em;
  overflow-wrap: anywhere;
}
[data-no996-views] .content-studios-wechat-byline { margin: 0 0 13px; color: var(--u-muted); font-size: 11.5px; line-height: 1.6; }
[data-no996-views] .content-studios-wechat-digest {
  margin: 0 0 18px;
  padding: 11px 13px;
  border-left: 3px solid var(--u-accent);
  border-radius: 4px 13px 13px 4px;
  background: color-mix(in srgb, var(--u-panel) 55%, transparent);
  color: var(--u-muted);
  font-size: 12.5px;
  line-height: 1.75;
  overflow-wrap: anywhere;
}
[data-no996-views] .content-studios-wechat-body { display: flex; flex-direction: column; gap: 13px; min-width: 0; }
[data-no996-views] .content-studios-wechat-body h3 { margin: 7px 0 0; color: var(--u-ink); font-size: 16px; font-weight: 700; line-height: 1.55; letter-spacing: -.005em; overflow-wrap: anywhere; }
[data-no996-views] .content-studios-wechat-body p {
  color: color-mix(in srgb, var(--u-ink) 90%, var(--u-muted));
  font-size: 13.8px;
  line-height: 2;
  overflow-wrap: anywhere;
}
[data-no996-views] .content-studios-wechat-body blockquote {
  margin: 2px 0;
  padding: 11px 14px;
  border-left: 3px solid var(--u-accent);
  border-radius: 4px 12px 12px 4px;
  background: var(--u-accent-soft);
  color: var(--u-ink);
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.85;
  overflow-wrap: anywhere;
}
[data-no996-views] .content-studios-wechat-footer {
  margin-top: 24px;
  padding-top: 13px;
  border-top: 1px solid var(--u-line);
  color: var(--u-muted);
  font-size: 10.5px;
  letter-spacing: .04em;
  line-height: 1.5;
  text-align: center;
}

/* 公众号三种版式：留白杂志（默认）/ 书卷夜读 / 清爽简报 */

[data-no996-views] .content-studios-wechat-magazine .content-studios-wechat-body h3 { display: flex; align-items: baseline; gap: 8px; }
[data-no996-views] .content-studios-wechat-magazine .content-studios-wechat-body h3::before {
  content: "";
  flex: none;
  width: 14px;
  height: 3px;
  border-radius: 99px;
  background: var(--u-accent);
  transform: translateY(-3px);
}
[data-no996-views] .content-studios-wechat-magazine .content-studios-wechat-body > p:first-of-type { color: var(--u-ink); font-size: 15px; line-height: 1.95; }

[data-no996-views] .content-studios-wechat-scroll {
  font-family: "Songti SC", "STSong", "SimSun", "Noto Serif SC", serif;
  background: color-mix(in srgb, var(--u-panel) 32%, var(--u-raised));
}
[data-no996-views] .content-studios-wechat-scroll .content-studios-wechat-title { font-weight: 700; letter-spacing: .01em; }
[data-no996-views] .content-studios-wechat-scroll .content-studios-wechat-body { gap: 11px; }
[data-no996-views] .content-studios-wechat-scroll .content-studios-wechat-body p { font-size: 15px; line-height: 2.05; text-indent: 2em; }
[data-no996-views] .content-studios-wechat-scroll .content-studios-wechat-body h3 { text-align: center; }
[data-no996-views] .content-studios-wechat-scroll .content-studios-wechat-body h3::before { content: "· "; color: var(--u-accent-tone); }
[data-no996-views] .content-studios-wechat-scroll .content-studios-wechat-body h3::after { content: " ·"; color: var(--u-accent-tone); }
[data-no996-views] .content-studios-wechat-scroll .content-studios-wechat-body blockquote {
  padding: 12px 6px;
  border: 0;
  border-top: 1px solid var(--u-line-strong);
  border-bottom: 1px solid var(--u-line-strong);
  border-radius: 0;
  background: transparent;
  font-weight: 500;
  text-align: center;
}

[data-no996-views] .content-studios-wechat-brief .content-studios-wechat-body { gap: 10px; }
[data-no996-views] .content-studios-wechat-brief .content-studios-wechat-body h3 {
  align-self: flex-start;
  max-width: 100%;
  padding: 4px 10px;
  border-radius: 9px;
  background: var(--u-accent-soft);
  color: var(--u-accent-tone);
  font-size: 14.5px;
  line-height: 1.6;
}
[data-no996-views] .content-studios-wechat-brief .content-studios-wechat-body p { font-size: 13.5px; line-height: 1.9; }
[data-no996-views] .content-studios-wechat-brief .content-studios-wechat-body blockquote {
  border: 1px dashed color-mix(in srgb, var(--u-accent) 28%, var(--u-line));
  background: color-mix(in srgb, var(--u-accent-soft) 55%, transparent);
}

/* ---------- 容器响应式：按主区 / 条件栏 / 整体实际宽度收缩 ---------- */

@container content-studios-root (max-width: 840px) {
  [data-no996-views] .content-studios-grid { grid-template-columns: minmax(0, 1fr); }
  [data-no996-views] .content-studios-aside { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr)); align-items: start; }
  [data-no996-views] .content-studios-aside[hidden] { display: none; }
  [data-no996-views] .content-studios-brief-actions { justify-content: flex-start; }
}

@container content-studios-root (max-width: 620px) {
  [data-no996-views] .content-studios-brief { padding: 13px 14px; border-radius: 18px; }
  [data-no996-views] .content-studios-brief h2 { font-size: 17px; }
  [data-no996-views] .content-studios-brief-head { flex-basis: 100%; }
  [data-no996-views] .content-studios-brief-actions { width: 100%; }
  [data-no996-views] .content-studios-brief-actions > .content-studios-btn { flex: 1 1 auto; }
  [data-no996-views] .content-studios-statusline { gap: 6px 8px; }
  [data-no996-views] .content-studios-aside-toggle { margin-left: 0; }
  [data-no996-views] .content-studios-card { padding: 13px 13px 14px; border-radius: 18px; }
}

@container content-studios-main (max-width: 800px) {
  [data-no996-views] .content-studios-xhs-layout { grid-template-columns: minmax(0, 1fr); }
}

@container content-studios-main (max-width: 720px) {
  [data-no996-views] .content-studios-position-cells { grid-template-columns: minmax(0, 1fr); }
  [data-no996-views] .content-studios-script-preview-col { padding: 11px; }
}

@container content-studios-main (max-width: 560px) {
  [data-no996-views] .content-studios-profile-grid { grid-template-columns: minmax(0, 1fr); gap: 9px; }
  [data-no996-views] .content-studios-claim p { font-size: 15px; }
}

@container content-studios-main (max-width: 500px) {
  [data-no996-views] .content-studios-form-grid { grid-template-columns: minmax(0, 1fr); gap: 11px; }
  [data-no996-views] .content-studios-spec-row { grid-template-columns: minmax(0, 1fr); }
  [data-no996-views] .content-studios-profile { gap: 11px; }
  [data-no996-views] .content-studios-avatar,
  [data-no996-views] .content-studios-product-mark { width: 46px; height: 46px; border-radius: 15px; font-size: 19px; }
  [data-no996-views] .content-studios-custom-form,
  [data-no996-views] .content-studios-inline-form { flex-wrap: wrap; }
  [data-no996-views] .content-studios-custom-form .content-studios-input,
  [data-no996-views] .content-studios-inline-form .content-studios-input { flex-basis: 180px; }
  [data-no996-views] .content-studios-pick-actions { width: 100%; justify-content: flex-start; }
  [data-no996-views] .content-studios-wechat-sheet { padding: 18px 15px 20px; border-radius: 18px; }
}

@container content-studios-main (min-width: 801px) {
  [data-no996-views] .content-studios-script-grid { grid-template-columns: minmax(0, 1.06fr) minmax(0, 0.94fr); }
  [data-no996-views] .content-studios-xhs-layout { grid-template-columns: minmax(0, 372px) minmax(0, 1fr); }
}

@container content-studios-main (min-width: 940px) {
  [data-no996-views] .content-studios-wechat-wrap { grid-template-columns: minmax(0, 1fr) minmax(210px, 232px); }
}

@container content-studios-aside (max-width: 230px) {
  [data-no996-views] .content-studios-aside-card { padding: 12px 11px 13px; }
  [data-no996-views] .content-studios-checklist li { padding: 7px 8px; }
}

@media (prefers-reduced-motion: reduce) {
  [data-no996-views] .content-studios *,
  [data-no996-views] .content-studios *::before,
  [data-no996-views] .content-studios *::after {
    scroll-behavior: auto !important;
    animation: none !important;
    transition: none !important;
  }
  [data-no996-views] .content-studios-title-card:hover { transform: none; }
}

/* 行内表单与数字输入：共享 .wb-field 外壳负责伸缩，避免旧选择器误作用到内层 .wb-input。 */
[data-no996-views] .content-studios-custom-form > .wb-field,
[data-no996-views] .content-studios-inline-form > .wb-field,
[data-no996-views] .content-studios-point-row > .wb-field,
[data-no996-views] .content-studios-number-wrap > .wb-field { flex: 1 1 auto; min-width: 0; }

@container content-studios-main (max-width: 500px) {
  [data-no996-views] .content-studios-custom-form > .wb-field,
  [data-no996-views] .content-studios-inline-form > .wb-field { flex-basis: 180px; }
}

/* media-studios · 圆角、同色阶的离线页面样式。作用域仅 .media-studios，不触碰壳或全局令牌。 */
[data-no996-views] .media-studios {
  --media-studios-surface: var(--card, rgba(255,255,255,.72));
  --media-studios-solid: var(--background, #fbfbfc);
  --media-studios-soft: var(--muted, rgba(5,29,67,.04));
  --media-studios-line: var(--border, rgba(9,9,11,.07));
  --media-studios-ink: var(--foreground, #16191d);
  --media-studios-dim: var(--muted-foreground, #696d74);
  --media-studios-tone: var(--primary, #ff6400);
  --media-studios-acc: var(--accent, rgba(255,100,0,.08));
  --media-studios-r: 22px;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 100%;
  min-width: 0;
  color: var(--media-studios-ink);
  padding-bottom: 8px;
}
[data-no996-views] .media-studios *, [data-no996-views] .media-studios *::before, [data-no996-views] .media-studios *::after { box-sizing: border-box; }
[data-no996-views] .media-studios h2, [data-no996-views] .media-studios h3, [data-no996-views] .media-studios h4, [data-no996-views] .media-studios p { margin: 0; }
[data-no996-views] .media-studios button, [data-no996-views] .media-studios input, [data-no996-views] .media-studios textarea, [data-no996-views] .media-studios select { font: inherit; color: inherit; }
[data-no996-views] .media-studios button { cursor: pointer; transition: background .16s, border-color .16s, transform .16s; }
[data-no996-views] .media-studios button:active { transform: scale(.985); }
[data-no996-views] .media-studios button:focus-visible, [data-no996-views] .media-studios input:focus-visible, [data-no996-views] .media-studios textarea:focus-visible, [data-no996-views] .media-studios select:focus-visible { outline: 2px solid var(--media-studios-tone); outline-offset: 2px; }
[data-no996-views] .media-studios-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 18px; flex-wrap: wrap; }
[data-no996-views] .media-studios-top-copy { min-width: 0; max-width: 760px; }
[data-no996-views] .media-studios-top-copy p { color: var(--media-studios-dim); font-size: 13px; line-height: 1.75; margin-top: 5px; }
[data-no996-views] .media-studios-top-actions, [data-no996-views] .media-studios-top-tools, [data-no996-views] .media-studios-chip-row, [data-no996-views] .media-studios-tone-row, [data-no996-views] .media-studios-swatch-row { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
[data-no996-views] .media-studios-preview-pill, [data-no996-views] .media-studios-count-pill, [data-no996-views] .media-studios-tag, [data-no996-views] .media-studios-soft-pill, [data-no996-views] .media-studios-demo-chip, [data-no996-views] .media-studios-panel-label, [data-no996-views] .media-studios-chip {
  display: inline-flex; align-items: center; gap: 5px; border-radius: 99px; padding: 5px 10px; font-size: 11px; font-weight: 500; line-height: 1.4; white-space: nowrap;
  background: var(--media-studios-acc); color: color-mix(in srgb, var(--media-studios-tone) 78%, var(--media-studios-ink));
}
[data-no996-views] .media-studios-soft-pill, [data-no996-views] .media-studios-panel-label, [data-no996-views] .media-studios-chip, [data-no996-views] .media-studios-count-pill { background: var(--media-studios-soft); color: var(--media-studios-dim); }
[data-no996-views] .media-studios-chip { border: 1px solid transparent; padding: 6px 11px; font-size: 12px; text-align: center; }
[data-no996-views] .media-studios-chip.is-active, [data-no996-views] .media-studios-chip[aria-pressed="true"], [data-no996-views] .media-studios-tag--accent { background: var(--media-studios-acc); color: var(--media-studios-tone); border-color: transparent; }
[data-no996-views] .media-studios-notice { display: flex; align-items: flex-start; gap: 8px; padding: 11px 15px; background: var(--media-studios-soft); border-radius: 15px; font-size: 12px; line-height: 1.7; color: var(--media-studios-dim); }
[data-no996-views] .media-studios-notice--ok { background: color-mix(in srgb, #16825d 10%, var(--media-studios-soft)); }
[data-no996-views] .media-studios-notice--warn { background: color-mix(in srgb, var(--media-studios-tone) 12%, var(--media-studios-soft)); color: color-mix(in srgb, var(--media-studios-tone) 70%, var(--media-studios-ink)); }
[data-no996-views] .media-studios-layout, [data-no996-views] .media-studios-ext-grid, [data-no996-views] .media-studios-voice-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(240px, 31%); gap: 16px; align-items: start; }
[data-no996-views] .media-studios-ext-grid { grid-template-columns: minmax(230px, .75fr) minmax(0, 1.4fr); }
[data-no996-views] .media-studios-voice-grid { grid-template-columns: minmax(0, 1.6fr) minmax(260px, .8fr); }
[data-no996-views] .media-studios-main, [data-no996-views] .media-studios-aside { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
[data-no996-views] .media-studios-card, [data-no996-views] .media-studios-paper-card, [data-no996-views] .media-studios-install-card, [data-no996-views] .media-studios-tutorial-card, [data-no996-views] .media-studios-voice-panel, [data-no996-views] .media-studios-detail-card, [data-no996-views] .media-studios-detail-panel, [data-no996-views] .media-studios-dh-card, [data-no996-views] .media-studios-dh-panel, [data-no996-views] .media-studios-stage-card {
  min-width: 0; padding: clamp(15px, 1.7vw, 23px); border-radius: var(--media-studios-r); background: var(--media-studios-surface); border: 1px solid var(--media-studios-line);
}
[data-no996-views] .media-studios-card--soft, [data-no996-views] .media-studios-check-card { background: var(--media-studios-soft); border-color: transparent; }
[data-no996-views] .media-studios-card--draft { border-color: color-mix(in srgb, var(--media-studios-tone) 22%, var(--media-studios-line)); background: color-mix(in srgb, var(--media-studios-tone) 4%, var(--media-studios-surface)); }
[data-no996-views] .media-studios-card-head, [data-no996-views] .media-studios-tutorial-head, [data-no996-views] .media-studios-paper-head, [data-no996-views] .media-studios-card-head-main, [data-no996-views] .media-studios-check-head { display: flex; align-items: center; gap: 10px; min-width: 0; }
[data-no996-views] .media-studios-card-head { justify-content: space-between; flex-wrap: wrap; margin-bottom: 17px; }
[data-no996-views] .media-studios-card-head-main { flex: 1; }
[data-no996-views] .media-studios-card-ico, [data-no996-views] .media-studios-check-ico, [data-no996-views] .media-studios-template-ico, [data-no996-views] .media-studios-choice-ico, [data-no996-views] .media-studios-voice-ico {
  display: grid; place-items: center; flex: none; width: 36px; height: 36px; border-radius: 12px; background: var(--media-studios-acc); color: var(--media-studios-tone);
}
[data-no996-views] .media-studios-card-head b, [data-no996-views] .media-studios-tutorial-head b { display: block; font-size: 15px; }
[data-no996-views] .media-studios-card-head small, [data-no996-views] .media-studios-tutorial-head small { display: block; color: var(--media-studios-dim); font-size: 12px; line-height: 1.6; margin-top: 2px; }
[data-no996-views] .media-studios-card-head-extra { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
[data-no996-views] .media-studios-field { display: flex; flex-direction: column; gap: 7px; margin-top: 15px; min-width: 0; }
[data-no996-views] .media-studios-field-head { display: flex; justify-content: space-between; gap: 10px; font-size: 12px; font-weight: 600; }
[data-no996-views] .media-studios-field-head small { color: var(--media-studios-dim); font-weight: 400; }
[data-no996-views] .media-studios-field--wide { grid-column: 1 / -1; }
[data-no996-views] .media-studios-input, [data-no996-views] .media-studios-textarea, [data-no996-views] .media-studios-select, [data-no996-views] .media-studios-inline-field input, [data-no996-views] .media-studios-inline-field select {
  width: 100%; border: 1px solid var(--media-studios-line); border-radius: 13px; background: var(--media-studios-solid); padding: 10px 13px; font-size: 13px; line-height: 1.65; min-width: 0;
}
[data-no996-views] .media-studios-textarea { resize: vertical; min-height: 82px; }
[data-no996-views] .media-studios-input:hover, [data-no996-views] .media-studios-textarea:hover, [data-no996-views] .media-studios-select:hover { border-color: color-mix(in srgb, var(--media-studios-tone) 30%, var(--media-studios-line)); }
[data-no996-views] .media-studios-form-grid, [data-no996-views] .media-studios-template-grid, [data-no996-views] .media-studios-poster-thumbs, [data-no996-views] .media-studios-choice-grid, [data-no996-views] .media-studios-look-grid, [data-no996-views] .media-studios-section-grid, [data-no996-views] .media-studios-dh-steps, [data-no996-views] .media-studios-dh-checks, [data-no996-views] .media-studios-art-grid, [data-no996-views] .media-studios-week { display: grid; gap: 12px; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); }
[data-no996-views] .media-studios-inline-field { display: flex; flex-direction: column; gap: 6px; font-size: 12px; color: var(--media-studios-dim); min-width: 0; }
[data-no996-views] .media-studios-inline-field input, [data-no996-views] .media-studios-inline-field select { color: var(--media-studios-ink); margin-top: 2px; }
[data-no996-views] .media-studios-primary, [data-no996-views] .media-studios-ghost-btn, [data-no996-views] .media-studios-mini-btn, [data-no996-views] .media-studios-step-btn, [data-no996-views] .media-studios-mode-btn, [data-no996-views] .media-studios-tab, [data-no996-views] .media-studios-browser-btn, [data-no996-views] .media-studios-tone-btn, [data-no996-views] .media-studios-swatch-btn, [data-no996-views] .media-studios-voice-play, [data-no996-views] .media-studios-dh-preview-btn, [data-no996-views] .media-studios-result-play {
  border: 1px solid transparent; border-radius: 12px; background: var(--media-studios-soft); padding: 9px 14px; font-size: 13px; line-height: 1.4; font-weight: 500; text-align: center;
}
[data-no996-views] .media-studios-primary { background: var(--media-studios-tone); color: #fff; display: inline-flex; align-items: center; justify-content: center; gap: 6px; box-shadow: 0 8px 18px -12px color-mix(in srgb, var(--media-studios-tone) 80%, transparent); }
[data-no996-views] .media-studios-primary:hover { filter: brightness(1.06); }
[data-no996-views] .media-studios-ghost-btn, [data-no996-views] .media-studios-mini-btn { background: transparent; border-color: var(--media-studios-line); }
[data-no996-views] .media-studios-mini-btn { padding: 6px 10px; font-size: 12px; }
[data-no996-views] .media-studios-ghost-btn:hover, [data-no996-views] .media-studios-mini-btn:hover, [data-no996-views] .media-studios-step-btn:hover, [data-no996-views] .media-studios-mode-btn:hover, [data-no996-views] .media-studios-tab:hover, [data-no996-views] .media-studios-tone-btn:hover, [data-no996-views] .media-studios-swatch-btn:hover { background: var(--media-studios-acc); color: var(--media-studios-tone); }
[data-no996-views] .media-studios-btn-block { width: 100%; justify-content: center; }
[data-no996-views] .media-studios-primary:disabled, [data-no996-views] .media-studios-btn-block:disabled, [data-no996-views] .media-studios-ghost-btn:disabled { opacity: .5; cursor: not-allowed; }
[data-no996-views] .media-studios .wb-seg.media-studios-seg { display: inline-flex; flex-wrap: wrap; gap: 3px; height: auto; padding: 3px; border: 0; border-radius: 13px; background: var(--media-studios-soft); }
[data-no996-views] .media-studios .wb-seg.media-studios-seg .wb-seg__item { height: auto; background: transparent; border-radius: 10px; padding: 7px 11px; font-size: 12px; line-height: 1.4; color: var(--media-studios-dim); }
[data-no996-views] .media-studios .wb-seg.media-studios-seg .wb-seg__item.is-active, [data-no996-views] .media-studios .wb-seg.media-studios-seg .wb-seg__item[aria-selected="true"], [data-no996-views] .media-studios-tab.is-active, [data-no996-views] .media-studios-tab[aria-selected="true"], [data-no996-views] .media-studios-mode-btn[aria-pressed="true"], [data-no996-views] .media-studios-tone-btn[aria-pressed="true"], [data-no996-views] .media-studios-browser-btn[aria-pressed="true"], [data-no996-views] .media-studios-swatch-btn[aria-pressed="true"] { background: var(--media-studios-solid); color: var(--media-studios-tone); box-shadow: 0 2px 8px #1d182e0a; font-weight: 600; }
[data-no996-views] .media-studios-muted, [data-no996-views] .media-studios-panel-note, [data-no996-views] .media-studios-tut-tip, [data-no996-views] .media-studios-voice-tip, [data-no996-views] .media-studios-install-desc, [data-no996-views] .media-studios-guard-note, [data-no996-views] .media-studios-panel-lede { color: var(--media-studios-dim); font-size: 12px; line-height: 1.8; }
[data-no996-views] .media-studios-guard-note { display: flex; align-items: flex-start; gap: 7px; margin-top: 14px; padding: 11px 13px; border-radius: 13px; background: var(--media-studios-soft); }
[data-no996-views] .media-studios-guard-note svg, [data-no996-views] .media-studios-notice svg { flex: none; margin-top: 2px; }
[data-no996-views] .media-studios-template-grid { grid-template-columns: repeat(auto-fit, minmax(175px, 1fr)); }
[data-no996-views] .media-studios-template-card, [data-no996-views] .media-studios-choice-card, [data-no996-views] .media-studios-look-card, [data-no996-views] .media-studios-post, [data-no996-views] .media-studios-dh-step, [data-no996-views] .media-studios-dh-check, [data-no996-views] .media-studios-source-row, [data-no996-views] .media-studios-remake-panel {
  position: relative; min-width: 0; display: flex; flex-direction: column; gap: 7px; padding: 14px; border-radius: 17px; background: var(--media-studios-soft); border: 1px solid transparent; text-align: left;
}
[data-no996-views] .media-studios-template-card:hover, [data-no996-views] .media-studios-choice-card:hover, [data-no996-views] .media-studios-look-card:hover { background: var(--media-studios-acc); }
[data-no996-views] .media-studios-template-card.is-active, [data-no996-views] .media-studios-template-card[aria-pressed="true"], [data-no996-views] .media-studios-template-card[data-active="true"], [data-no996-views] .media-studios-choice-card[aria-pressed="true"], [data-no996-views] .media-studios-look-card[aria-pressed="true"], [data-no996-views] .media-studios-dh-step.is-active, [data-no996-views] .media-studios-dh-step[aria-current="step"] { border-color: color-mix(in srgb, var(--media-studios-tone) 45%, transparent); background: var(--media-studios-acc); }
[data-no996-views] .media-studios-template-card b, [data-no996-views] .media-studios-choice-card b, [data-no996-views] .media-studios-look-card b { font-size: 14px; }
[data-no996-views] .media-studios-template-card small, [data-no996-views] .media-studios-choice-card small, [data-no996-views] .media-studios-look-card small, [data-no996-views] .media-studios-template-head small { display: block; color: var(--media-studios-dim); font-size: 11px; line-height: 1.7; }
[data-no996-views] .media-studios-template-head { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
[data-no996-views] .media-studios-template-check, [data-no996-views] .media-studios-choice-check, [data-no996-views] .media-studios-look-check { margin-left: auto; color: var(--media-studios-tone); }
[data-no996-views] .media-studios-template-fields, [data-no996-views] .media-studios-template-summary, [data-no996-views] .media-studios-template-foot, [data-no996-views] .media-studios-detail-summary, [data-no996-views] .media-studios-summary-row, [data-no996-views] .media-studios-spec-list, [data-no996-views] .media-studios-source-list, [data-no996-views] .media-studios-post-list, [data-no996-views] .media-studios-voice-list, [data-no996-views] .media-studios-check-row, [data-no996-views] .media-studios-route-list, [data-no996-views] .media-studios-perks, [data-no996-views] .media-studios-tickets { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
[data-no996-views] .media-studios-template-fields { font-size: 12px; color: var(--media-studios-dim); }
[data-no996-views] .media-studios-template-summary, [data-no996-views] .media-studios-draft-body, [data-no996-views] .media-studios-draft-body--sm, [data-no996-views] .media-studios-summary-row { padding: 13px 15px; border-radius: 15px; background: var(--media-studios-soft); font-size: 12px; line-height: 1.85; white-space: pre-wrap; overflow-wrap: anywhere; }
[data-no996-views] .media-studios-draft-head { display: flex; align-items: center; gap: 7px; font-size: 12px; font-weight: 600; margin-bottom: 5px; }
[data-no996-views] .media-studios-step-list { list-style: none; padding: 0; margin: 12px 0; display: flex; flex-direction: column; gap: 7px; }
[data-no996-views] .media-studios-step-list li { display: flex; gap: 10px; align-items: flex-start; padding: 10px 12px; border-radius: 13px; background: var(--media-studios-soft); }
[data-no996-views] .media-studios-step-no { flex: none; font-size: 11px; font-weight: 700; color: var(--media-studios-tone); background: var(--media-studios-acc); border-radius: 8px; padding: 3px 6px; }
[data-no996-views] .media-studios-step-copy b, [data-no996-views] .media-studios-step-text { display: block; font-size: 13px; }
[data-no996-views] .media-studios-step-copy small { display: block; color: var(--media-studios-dim); font-size: 12px; line-height: 1.7; margin-top: 3px; }
[data-no996-views] .media-studios-post-list { margin-top: 4px; }
[data-no996-views] .media-studios-post { background: var(--media-studios-soft); }
[data-no996-views] .media-studios-post[aria-pressed="true"], [data-no996-views] .media-studios-post.is-active { background: var(--media-studios-acc); border-color: color-mix(in srgb, var(--media-studios-tone) 20%, transparent); }
[data-no996-views] .media-studios-post-meta, [data-no996-views] .media-studios-post-check, [data-no996-views] .media-studios-est-row, [data-no996-views] .media-studios-dh-step-text, [data-no996-views] .media-studios-tut-foot, [data-no996-views] .media-studios-tut-btns, [data-no996-views] .media-studios-install-actions, [data-no996-views] .media-studios-step-foot, [data-no996-views] .media-studios-detail-actions, [data-no996-views] .media-studios-section-toggle, [data-no996-views] .media-studios-selling-row, [data-no996-views] .media-studios-summary-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
[data-no996-views] .media-studios-post-meta, [data-no996-views] .media-studios-est-row, [data-no996-views] .media-studios-tut-foot, [data-no996-views] .media-studios-section-toggle, [data-no996-views] .media-studios-selling-row, [data-no996-views] .media-studios-summary-row { justify-content: space-between; }
[data-no996-views] .media-studios-post-body, [data-no996-views] .media-studios-panel-lede { font-size: 13px; line-height: 1.8; }
[data-no996-views] .media-studios-post-thumb { width: 44px; height: 44px; border-radius: 12px; background: linear-gradient(140deg, #f4f9cf, #b6d7a1); display: grid; place-items: center; font-size: 20px; }
[data-no996-views] .media-studios-week { grid-template-columns: repeat(auto-fit, minmax(142px, 1fr)); }
[data-no996-views] .media-studios-day { display: flex; flex-direction: column; gap: 8px; min-width: 0; border-radius: 17px; padding: 14px; background: var(--media-studios-soft); text-align: center; }
[data-no996-views] .media-studios-day-name, [data-no996-views] .media-studios-day-date { font-size: 12px; color: var(--media-studios-dim); }
[data-no996-views] .media-studios-day-dots { display: flex; flex-direction: column; gap: 5px; }
[data-no996-views] .media-studios-dot { width: 7px; height: 7px; border-radius: 9px; display: inline-block; flex: none; background: var(--media-studios-tone); }
[data-no996-views] .media-studios-plus, [data-no996-views] .media-studios-week-foot { font-size: 12px; color: var(--media-studios-dim); }
[data-no996-views] .media-studios-week-foot { display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-top: 12px; }
[data-no996-views] .media-studios-voice-grid { align-items: stretch; }
[data-no996-views] .media-studios-paper-card { display: flex; flex-direction: column; min-height: 560px; }
[data-no996-views] .media-studios-paper-tools { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-left: auto; }
[data-no996-views] .media-studios-paper-wrap { flex: 1; min-height: 360px; border-radius: 18px; overflow: hidden; margin: 14px 0; background: repeating-linear-gradient(to bottom, transparent 0, transparent 37px, var(--media-studios-line) 37px, var(--media-studios-line) 38px), var(--media-studios-solid); border: 1px solid var(--media-studios-line); }
[data-no996-views] .media-studios-paper-input { display: block; width: 100%; height: 100%; min-height: 390px; padding: 22px 25px 22px 45px; border: 0; outline: 0; resize: vertical; background: transparent; font-family: KaiTi, 'Microsoft YaHei', serif; font-size: 21px; line-height: 38px; color: var(--media-studios-ink); }
[data-no996-views] .media-studios-paper-input::placeholder { color: var(--media-studios-dim); }
[data-no996-views] .media-studios-paper-stats { display: flex; align-items: center; gap: 7px; font-size: 12px; color: var(--media-studios-dim); }
[data-no996-views] .media-studios-paper-foot { display: flex; gap: 10px; align-items: center; justify-content: space-between; flex-wrap: wrap; }
[data-no996-views] .media-studios-voice-panel { display: flex; flex-direction: column; gap: 13px; }
[data-no996-views] .media-studios-voice-panel-body { display: flex; flex-direction: column; gap: 12px; min-height: 0; }
[data-no996-views] .media-studios-voice-panel-foot { margin-top: auto; padding-top: 13px; display: flex; flex-direction: column; gap: 10px; }
[data-no996-views] .media-studios-mode-switch, [data-no996-views] .media-studios-tabs { display: inline-flex; gap: 4px; padding: 4px; border-radius: 14px; background: var(--media-studios-soft); align-self: flex-start; }
[data-no996-views] .media-studios-voice-row { display: flex; align-items: center; gap: 9px; width: 100%; padding: 10px 12px; border-radius: 14px; border: 1px solid transparent; background: var(--media-studios-soft); text-align: left; }
[data-no996-views] .media-studios-voice-row[aria-pressed="true"], [data-no996-views] .media-studios-voice-row.is-active { background: var(--media-studios-acc); border-color: color-mix(in srgb, var(--media-studios-tone) 28%, transparent); }
[data-no996-views] .media-studios-voice-txt { flex: 1; min-width: 0; }
[data-no996-views] .media-studios-voice-txt b { display: block; font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
[data-no996-views] .media-studios-voice-txt small { display: block; color: var(--media-studios-dim); font-size: 11px; margin-top: 2px; }
[data-no996-views] .media-studios-voice-play { padding: 7px; border-radius: 50%; width: 31px; height: 31px; display: grid; place-items: center; flex: none; background: var(--media-studios-solid); }
[data-no996-views] .media-studios-range-row { display: flex; flex-direction: column; gap: 5px; margin: 9px 0; }
[data-no996-views] .media-studios-range-row > span, [data-no996-views] .media-studios-range-row label { display: flex; justify-content: space-between; gap: 10px; font-size: 12px; color: var(--media-studios-dim); }
[data-no996-views] .media-studios-range-row input[type="range"] { width: 100%; accent-color: var(--media-studios-tone); }
[data-no996-views] .media-studios-adv-box, [data-no996-views] .media-studios-after-box, [data-no996-views] .media-studios-voice-result, [data-no996-views] .media-studios-dh-preview-card, [data-no996-views] .media-studios-dh-stage, [data-no996-views] .media-studios-detail-preview, [data-no996-views] .media-studios-remake-panel { border-radius: 17px; background: var(--media-studios-soft); padding: 13px; }
[data-no996-views] .media-studios-wave { display: flex; align-items: center; gap: 3px; height: 22px; }
[data-no996-views] .media-studios-wave i { display: block; width: 3px; height: 40%; border-radius: 4px; background: var(--media-studios-tone); }
[data-no996-views] .media-studios-voice-check, [data-no996-views] .media-studios-perk, [data-no996-views] .media-studios-check-row { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: var(--media-studios-dim); }
[data-no996-views] .media-studios-install-card { text-align: center; display: flex; flex-direction: column; gap: 12px; align-items: center; }
[data-no996-views] .media-studios-install-top { display: flex; flex-direction: column; align-items: center; gap: 8px; }
[data-no996-views] .media-studios-zhi-tile { width: 62px; height: 62px; display: grid; place-items: center; border-radius: 22px; background: radial-gradient(circle at 30% 25%, #ffe7ba, #ff9b3c 65%, #e9581f); color: #512600; box-shadow: 0 11px 24px -14px #d54e23; }
[data-no996-views] .media-studios-zhi-name { font-size: 20px; font-weight: 700; }
[data-no996-views] .media-studios-ver, [data-no996-views] .media-studios-update-badge { font-size: 11px; color: var(--media-studios-dim); }
[data-no996-views] .media-studios-platform-row, [data-no996-views] .media-studios-browser-row { display: flex; flex-wrap: wrap; gap: 5px; justify-content: center; }
[data-no996-views] .media-studios-browser-row { align-items: center; padding: 7px; border-radius: 13px; background: var(--media-studios-soft); }
[data-no996-views] .media-studios-browser-btn { padding: 6px 10px; font-size: 12px; background: transparent; }
[data-no996-views] .media-studios-perk svg { color: #36a879; }
[data-no996-views] .media-studios-perks { align-items: center; }
[data-no996-views] .media-studios-install-actions { justify-content: center; width: 100%; }
[data-no996-views] .media-studios-install-actions .media-studios-primary { flex: 1; min-width: 150px; }
[data-no996-views] .media-studios-tutorial-card { display: flex; flex-direction: column; gap: 13px; }
[data-no996-views] .media-studios-ext-step { display: flex; flex-direction: column; gap: 10px; border-radius: 17px; padding: 16px; background: var(--media-studios-soft); border: 1px solid transparent; }
[data-no996-views] .media-studios-ext-step.is-active, [data-no996-views] .media-studios-ext-step[aria-current="step"] { background: var(--media-studios-solid); border-color: color-mix(in srgb, var(--media-studios-tone) 25%, var(--media-studios-line)); }
[data-no996-views] .media-studios-ext-step-head { display: flex; align-items: center; gap: 9px; }
[data-no996-views] .media-studios-ext-step-no { font-size: 17px; font-weight: 700; color: var(--media-studios-tone); }
[data-no996-views] .media-studios-ext-step-title { flex: 1; font-size: 14px; font-weight: 600; }
[data-no996-views] .media-studios-ext-step-state { font-size: 11px; color: var(--media-studios-dim); }
[data-no996-views] .media-studios-ext-step-body { color: var(--media-studios-dim); font-size: 12px; line-height: 1.85; }
[data-no996-views] .media-studios-addrbar { display: flex; align-items: center; gap: 8px; padding: 9px 13px; border-radius: 12px; background: var(--media-studios-solid); font-family: ui-monospace, Consolas, monospace; font-size: 12px; overflow-wrap: anywhere; }
[data-no996-views] .media-studios-tut-progress { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
[data-no996-views] .media-studios-progress-dots { display: inline-flex; align-items: center; gap: 6px; }
[data-no996-views] .media-studios-progress-dots i { width: 24px; height: 4px; border-radius: 99px; background: var(--media-studios-line); }
[data-no996-views] .media-studios-progress-dots i.is-active { background: var(--media-studios-tone); }
[data-no996-views] .media-studios-tut-title { font-size: 17px; font-weight: 600; }
[data-no996-views] .media-studios-tut-btns { justify-content: space-between; padding-top: 4px; }
[data-no996-views] .media-studios-after-flow { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 9px; }
[data-no996-views] .media-studios-after-item, [data-no996-views] .media-studios-after-node { border-radius: 13px; padding: 11px; background: var(--media-studios-soft); font-size: 12px; line-height: 1.6; }
[data-no996-views] .media-studios-after-node { color: var(--media-studios-tone); font-weight: 600; }
[data-no996-views] .media-studios-art { --u06-fruit-rind:#aacb5b;--u06-fruit-pith:#f8ffda;--u06-fruit-deep:#98b743;--u06-fruit-flesh:#d7eb82; position: relative; overflow: hidden; width: 100%; aspect-ratio: 3 / 4; border-radius: 19px; isolation: isolate; display: flex; flex-direction: column; padding: 17px; color: #24361e; background: radial-gradient(ellipse at 15% 5%, #eaf6c4, transparent 65%), linear-gradient(145deg, #fcfce7, #c7dda1); }
[data-no996-views] .media-studios-art--apricot, [data-no996-views] .media-studios-art--peach { background: radial-gradient(ellipse at 20% 5%, #fff0d7, transparent 65%), linear-gradient(150deg, #ffe8c6, #eab58c); color: #4f311d; }
[data-no996-views] .media-studios-art--apricot, [data-no996-views] .media-studios-art--peach { --u06-fruit-rind:#f4a65a;--u06-fruit-pith:#fff3d9;--u06-fruit-deep:#e58c43;--u06-fruit-flesh:#ffd18b; }
[data-no996-views] .media-studios-art--aqua { background: radial-gradient(ellipse at 15% 5%, #e0fcf9, transparent 65%), linear-gradient(150deg, #d0f2ef, #8fc9c3); color: #164143; }
[data-no996-views] .media-studios-art--aqua { --u06-fruit-rind:#55b9b1;--u06-fruit-pith:#e8fffb;--u06-fruit-deep:#3b9f9c;--u06-fruit-flesh:#92ddd4; }
[data-no996-views] .media-studios-art--berry { background: radial-gradient(ellipse at 20% 5%, #fbe7e9, transparent 65%), linear-gradient(150deg, #f3d5d7, #cd9ba6); color: #482832; }
[data-no996-views] .media-studios-art--berry { --u06-fruit-rind:#b8658e;--u06-fruit-pith:#ffe9f2;--u06-fruit-deep:#9b4a76;--u06-fruit-flesh:#d893b7; }
[data-no996-views] .media-studios-art--ratio-square { aspect-ratio: 1; }
[data-no996-views] .media-studios-art--ratio-story { aspect-ratio: 9 / 16; }
[data-no996-views] .media-studios-art--ratio-banner { aspect-ratio: 2 / 1; }
[data-no996-views] .media-studios-art-glow { position: absolute; z-index: -1; left: -10%; bottom: 10%; width: 75%; aspect-ratio: 1; border-radius: 50%; background: #f9e7557d; filter: blur(38px); }
[data-no996-views] .media-studios-art-ring { position: absolute; z-index: -1; right: -14%; top: 25%; width: 78%; aspect-ratio: 1; border: 1px solid #ffffff70; border-radius: 50%; }
[data-no996-views] .media-studios-art-type { position: relative; z-index: 2; display: flex; flex-direction: column; align-items: flex-start; gap: 5px; }
[data-no996-views] .media-studios-art-type strong { max-width: 72%; font-family: SimSun, serif; font-size: clamp(21px, 2.1vw, 33px); line-height: 1.2; letter-spacing: .02em; }
[data-no996-views] .media-studios-art-type small { max-width: 62%; font-size: 11px; line-height: 1.7; opacity: .8; }
[data-no996-views] .media-studios-art-badge { background: #ffffff8c; border-radius: 99px; padding: 4px 9px; font-size: 10px; line-height: 1.4; }
[data-no996-views] .media-studios-art-stage { position: absolute; inset: 13% 5% 9% 23%; display: grid; place-items: center; }
[data-no996-views] .media-studios-art-fruit { position: absolute; right: -9%; bottom: -9%; width: 88%; opacity: .95; filter: drop-shadow(0 12px 12px #25350f26); }
[data-no996-views] .media-studios-art-fruit svg { display: block; width: 100%; height: auto; }
[data-no996-views] .media-studios-art-can { position: relative; z-index: 2; width: 31%; height: 54%; min-height: 130px; margin-top: 12%; margin-right: 24%; display: flex; flex-direction: column; align-items: center; overflow: hidden; border-radius: 14px 14px 18px 18px / 18px 18px 22px 22px; background: linear-gradient(90deg, #a5b895, #f8f9e2 24%, #fffdf4 46%, #dfe1c8 86%, #95a280); border: 1px solid #ffffff9c; box-shadow: 7px 18px 25px #27381d33, inset 0 4px 0 #ffffff80; transform: rotate(-8deg); }
[data-no996-views] .media-studios-art-can-lid { width: 100%; height: 9%; min-height: 8px; background: linear-gradient(#e8dfbf, #a79e7d); flex: none; }
[data-no996-views] .media-studios-art-can-label { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; color: #334720; font-family: SimSun, serif; }
[data-no996-views] .media-studios-art-can-label b { font-size: clamp(13px, 1.5vw, 21px); line-height: 1.2; }
[data-no996-views] .media-studios-art-can-label i { font-style: normal; font-size: 10px; letter-spacing: .1em; }
[data-no996-views] .media-studios-art-can-label small { font-size: 8px; opacity: .6; }
[data-no996-views] .media-studios-art--comp-stack .media-studios-art-can { margin-top: 5%; margin-right: 0; }
[data-no996-views] .media-studios-art--comp-split .media-studios-art-type strong { font-size: clamp(18px, 1.6vw, 26px); }
[data-no996-views] .media-studios-art--comp-center .media-studios-art-stage { inset: 34% 6% 8% 16%; }
[data-no996-views] .media-studios-art-ice { position: absolute; right: 0; bottom: 6%; width: 42%; height: 30%; display: flex; gap: 5%; align-items: center; justify-content: center; }
[data-no996-views] .media-studios-art-ice i { display: block; width: 38%; aspect-ratio: 1; border-radius: 9px; background: linear-gradient(135deg, #ffffffb5, #d4f2f86b); border: 1px solid #ffffffc7; box-shadow: inset 0 0 10px white; transform: rotate(14deg); }
[data-no996-views] .media-studios-art-bubbles { position: absolute; inset: 25% 5% 10% 40%; pointer-events: none; }
[data-no996-views] .media-studios-art-bubbles i { position: absolute; display: block; width: 6px; height: 6px; border-radius: 50%; border: 1px solid #fff9; background: #ffffff40; }
[data-no996-views] .media-studios-art-bubbles i:nth-child(2) { left: 22%; top: 40%; width: 4px; height: 4px; }
[data-no996-views] .media-studios-art-bubbles i:nth-child(3) { left: 50%; top: 12%; width: 9px; height: 9px; }
[data-no996-views] .media-studios-art-bubbles i:nth-child(4) { left: 69%; top: 48%; }
[data-no996-views] .media-studios-art-bubbles i:nth-child(5) { left: 32%; top: 70%; width: 3px; height: 3px; }
[data-no996-views] .media-studios-art-bubbles i:nth-child(6) { left: 78%; top: 20%; width: 5px; height: 5px; }
[data-no996-views] .media-studios-art-leaf { position: absolute; width: 23%; height: 15%; border-radius: 100% 0 100% 0; background: linear-gradient(135deg, #a4c46e, #567944); opacity: .9; }
[data-no996-views] .media-studios-art-leaf--a { top: 8%; right: 3%; transform: rotate(-25deg); }
[data-no996-views] .media-studios-art-leaf--b { top: 5%; right: 18%; transform: rotate(20deg) scale(.7); opacity: .65; }
[data-no996-views] .media-studios-art-mint { position: absolute; left: 28%; bottom: 2%; display: flex; gap: 2px; transform: rotate(-22deg); }
[data-no996-views] .media-studios-art-mint i { width: 19px; height: 31px; background: #4e9b56; border-radius: 100% 0 100% 0; opacity: .85; transform: rotate(17deg); }
[data-no996-views] .media-studios-art-sheen { position: absolute; inset: 0; border-radius: inherit; background: linear-gradient(125deg, #ffffff45, transparent 30%); pointer-events: none; box-shadow: inset 0 0 0 1px #ffffff65; }
[data-no996-views] .media-studios-art-foot { position: absolute; left: 15px; bottom: 11px; font-size: 9px; opacity: .55; }
[data-no996-views] .media-studios-art-grid { grid-template-columns: repeat(auto-fit, minmax(165px, 1fr)); align-items: start; }
[data-no996-views] .media-studios-art--ratio-story { max-width: 220px; }
[data-no996-views] .media-studios-art--ratio-banner { max-height: 230px; }
[data-no996-views] .media-studios-art-pick { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
[data-no996-views] .media-studios-art-pick-meta { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 12px; }
[data-no996-views] .media-studios-art-pick-name { font-weight: 600; font-size: 13px; }
[data-no996-views] .media-studios-poster-thumbs { grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); }
[data-no996-views] .media-studios-poster-thumb { padding: 5px; border-radius: 18px; background: var(--media-studios-soft); border: 1px solid transparent; display: flex; flex-direction: column; gap: 6px; min-width: 0; }
[data-no996-views] .media-studios-poster-thumb[aria-pressed="true"], [data-no996-views] .media-studios-poster-thumb.is-active { border-color: var(--media-studios-tone); }
[data-no996-views] .media-studios-poster-thumb-art { width: 100%; overflow: hidden; border-radius: 13px; }
[data-no996-views] .media-studios-poster-thumb-art .media-studios-art { border-radius: inherit; padding: 10px; font-size: 9px; min-height: 125px; }
[data-no996-views] .media-studios-poster-thumb-art .media-studios-art-type strong { font-size: 15px; }
[data-no996-views] .media-studios-poster-thumb-art .media-studios-art-can { min-height: 80px; border-radius: 7px; }
[data-no996-views] .media-studios-poster-thumb-label { font-size: 12px; padding: 2px 7px 5px; text-align: center; overflow-wrap: anywhere; }
[data-no996-views] .media-studios-poster-stage, [data-no996-views] .media-studios-remake-frame, [data-no996-views] .media-studios-detail-preview { display: grid; place-items: center; min-height: 240px; padding: 14px; border-radius: 19px; background: var(--media-studios-soft); }
[data-no996-views] .media-studios-poster-stage .media-studios-art { max-width: 330px; }
[data-no996-views] .media-studios-remake-panels { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 12px; }
[data-no996-views] .media-studios-remake-panel .media-studios-art { max-width: 300px; margin: auto; }
[data-no996-views] .media-studios-wire { display: flex; flex-direction: column; gap: 5px; padding: 12px; border-radius: 15px; background: var(--media-studios-soft); border: 1px solid transparent; }
[data-no996-views] .media-studios-wire.is-active, [data-no996-views] .media-studios-wire[data-selected="true"] { border-color: color-mix(in srgb, var(--media-studios-tone) 30%, transparent); background: var(--media-studios-acc); }
[data-no996-views] .media-studios-wire-lines { display: flex; flex-direction: column; gap: 5px; margin: 8px 0; }
[data-no996-views] .media-studios-wire-lines i { display: block; height: 5px; border-radius: 8px; background: color-mix(in srgb, var(--media-studios-ink) 10%, transparent); }
[data-no996-views] .media-studios-wire-lines i:nth-child(2) { width: 77%; }
[data-no996-views] .media-studios-wire-lines i:nth-child(3) { width: 56%; }
[data-no996-views] .media-studios-wire-title { font-size: 13px; font-weight: 600; }
[data-no996-views] .media-studios-wire-tag { align-self: flex-start; font-size: 10px; color: var(--media-studios-tone); }
[data-no996-views] .media-studios-wire-visual { height: 60px; border-radius: 10px; background: linear-gradient(140deg, #d9edbe, #f3efc6); margin: 5px 0; }
[data-no996-views] .media-studios-selling-row, [data-no996-views] .media-studios-source-row, [data-no996-views] .media-studios-source-check, [data-no996-views] .media-studios-section-toggle { padding: 10px 12px; border-radius: 13px; background: var(--media-studios-soft); font-size: 12px; }
[data-no996-views] .media-studios-source-row, [data-no996-views] .media-studios-source-check { display: flex; align-items: center; gap: 8px; cursor: pointer; }
[data-no996-views] .media-studios-source-copy { flex: 1; min-width: 0; }
[data-no996-views] .media-studios-source-copy small { display: block; color: var(--media-studios-dim); margin-top: 2px; }
[data-no996-views] .media-studios-source-row input, [data-no996-views] .media-studios-source-check input, [data-no996-views] .media-studios-section-toggle input, [data-no996-views] .media-studios-selling-row input { accent-color: var(--media-studios-tone); }
[data-no996-views] .media-studios-spec-list { margin-top: 12px; }
[data-no996-views] .media-studios-spec-list > div { display: flex; justify-content: space-between; gap: 10px; padding: 8px 0; border-bottom: 1px solid var(--media-studios-line); font-size: 12px; }
[data-no996-views] .media-studios-spec-list dt { color: var(--media-studios-dim); }
[data-no996-views] .media-studios-spec-list dd { margin: 0; text-align: right; }
[data-no996-views] .media-studios-stepper { display: flex; gap: 5px; overflow-x: auto; padding-bottom: 2px; }
[data-no996-views] .media-studios-step-btn { display: inline-flex; align-items: center; gap: 6px; background: var(--media-studios-soft); color: var(--media-studios-dim); white-space: nowrap; padding: 8px 11px; }
[data-no996-views] .media-studios-step-btn.is-active, [data-no996-views] .media-studios-step-btn[aria-current="step"], [data-no996-views] .media-studios-step-btn[aria-selected="true"] { background: var(--media-studios-acc); color: var(--media-studios-tone); font-weight: 600; }
[data-no996-views] .media-studios-step-num { display: grid; place-items: center; width: 20px; height: 20px; border-radius: 7px; background: var(--media-studios-solid); font-size: 10px; }
[data-no996-views] .media-studios-detail-hero { display: flex; align-items: center; gap: 15px; flex-wrap: wrap; }
[data-no996-views] .media-studios-detail-kicker { font-size: 11px; color: var(--media-studios-tone); display: flex; align-items: center; gap: 5px; }
[data-no996-views] .media-studios-detail-block { margin-top: 14px; }
[data-no996-views] .media-studios-detail-card h3, [data-no996-views] .media-studios-detail-card h4 { font-size: 14px; margin-bottom: 6px; }
[data-no996-views] .media-studios-detail-actions { justify-content: space-between; }
[data-no996-views] .media-studios-section-toggle { gap: 9px; text-align: center; }
[data-no996-views] .media-studios-detail-summary { font-size: 13px; line-height: 1.9; }
[data-no996-views] .media-studios-dh-steps { grid-template-columns: repeat(4, minmax(0, 1fr)); }
[data-no996-views] .media-studios-dh-step { cursor: pointer; gap: 6px; }
[data-no996-views] .media-studios-dh-step-num { display: inline-grid; place-items: center; width: 22px; height: 22px; border-radius: 8px; background: var(--media-studios-acc); color: var(--media-studios-tone); font-size: 11px; font-weight: 600; }
[data-no996-views] .media-studios-dh-step-text { justify-content: space-between; font-size: 12px; flex-wrap: nowrap; }
[data-no996-views] .media-studios-dh-step-text b { font-size: 13px; }
[data-no996-views] .media-studios-dh-stage-wrap { border-radius: 18px; background: var(--media-studios-soft); overflow: hidden; }
[data-no996-views] .media-studios-dh-stage { position: relative; width: 100%; aspect-ratio: 16 / 10; display: flex; align-items: center; justify-content: center; overflow: hidden; background: radial-gradient(ellipse at 30% 15%, #fff5de, #e7d3b6); }
[data-no996-views] .media-studios-dh-stage.is-portrait, [data-no996-views] .media-studios-dh-stage[data-ratio="portrait"] { aspect-ratio: 9 / 12; }
[data-no996-views] .media-studios-dh-stage.is-square, [data-no996-views] .media-studios-dh-stage[data-ratio="square"] { aspect-ratio: 1; }
[data-no996-views] .media-studios-avatar { width: min(64%, 310px); height: auto; max-height: 92%; object-fit: contain; }
[data-no996-views] .media-studios-dh-stage-tag { position: absolute; left: 12px; top: 12px; border-radius: 99px; padding: 5px 10px; background: #ffffffe0; color: #364052; font-size: 11px; }
[data-no996-views] .media-studios-dh-stage-deco { position: absolute; inset: auto -10% -30% -10%; height: 55%; background: radial-gradient(ellipse, #fff8e880, transparent 70%); }
[data-no996-views] .media-studios-dh-facts { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
[data-no996-views] .media-studios-dh-caption { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 10px 13px; font-size: 12px; color: var(--media-studios-dim); }
[data-no996-views] .media-studios-dh-checks { margin: 13px 0; }
[data-no996-views] .media-studios-dh-check { flex-direction: row; align-items: flex-start; gap: 9px; background: var(--media-studios-soft); }
[data-no996-views] .media-studios-dh-check-ico { flex: none; display: grid; place-items: center; width: 23px; height: 23px; border-radius: 8px; background: var(--media-studios-acc); color: var(--media-studios-tone); }
[data-no996-views] .media-studios-dh-check-copy b { display: block; font-size: 13px; }
[data-no996-views] .media-studios-dh-check-copy small { display: block; color: var(--media-studios-dim); font-size: 12px; line-height: 1.7; margin-top: 2px; }
[data-no996-views] .media-studios-dh-preview-card { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 8px; padding: 25px 16px; }
[data-no996-views] .media-studios-dh-preview-card .media-studios-avatar { width: 125px; }
[data-no996-views] .media-studios-voice-ico { border-radius: 11px; width: 30px; height: 30px; }
[data-no996-views] .media-studios-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; gap: 6px; min-height: 150px; padding: 22px; border-radius: 16px; background: var(--media-studios-soft); color: var(--media-studios-dim); font-size: 12px; line-height: 1.7; }
[data-no996-views] .media-studios-empty b { color: var(--media-studios-ink); font-size: 13px; }
[data-no996-views] .media-studios-check-card { display: flex; flex-direction: column; gap: 11px; }
[data-no996-views] .media-studios-check-tag { font-size: 11px; padding: 4px 8px; border-radius: 9px; background: var(--media-studios-soft); color: var(--media-studios-dim); }
[data-no996-views] .media-studios-toggle-mock { width: 36px; height: 21px; border-radius: 99px; background: var(--media-studios-line); position: relative; display: inline-block; flex: none; }
[data-no996-views] .media-studios-toggle-mock::after { content: ''; position: absolute; top: 3px; left: 3px; width: 15px; height: 15px; border-radius: 50%; background: var(--media-studios-solid); box-shadow: 0 1px 3px #0002; }
[data-no996-views] .media-studios-toggle-mock[data-on="true"], [data-no996-views] .media-studios-toggle-mock.is-on { background: var(--media-studios-tone); }
[data-no996-views] .media-studios-toggle-mock[data-on="true"]::after, [data-no996-views] .media-studios-toggle-mock.is-on::after { left: 18px; }
[data-no996-views] .media-studios-remake-panel .media-studios-panel-label { margin-bottom: 8px; }
[data-no996-views] .media-studios-guard-note, [data-no996-views] .media-studios-panel-note { overflow-wrap: anywhere; }
[data-no996-views] .media-studios-paper { min-height: 100%; display: flex; }
[data-no996-views] .media-studios-voice-row { display: flex; align-items: center; gap: 8px; padding: 7px 10px; min-height: 56px; }
[data-no996-views] .media-studios-voice-main { flex: 1; min-width: 0; min-height: 0; display: flex; flex-direction: row; align-items: center; gap: 9px; padding: 5px 2px; border: 0; border-radius: 10px; background: transparent; text-align: left; }
[data-no996-views] .media-studios-voice-main:hover { background: color-mix(in srgb, var(--media-studios-tone) 6%, transparent); }
[data-no996-views] .media-studios-voice-row.is-active, [data-no996-views] .media-studios-voice-row:has(.media-studios-voice-main[aria-pressed="true"]) { background: var(--media-studios-acc); border-color: color-mix(in srgb, var(--media-studios-tone) 28%, transparent); }
[data-no996-views] .media-studios-voice-check { display: grid; place-items: center; width: 18px; flex: none; color: var(--media-studios-tone); }
[data-no996-views] .media-studios-sec-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; min-width: 0; }
[data-no996-views] .media-studios-sec-head > b { font-size: 13px; }
[data-no996-views] .media-studios-sec-head > small, [data-no996-views] .media-studios-sec-head > .media-studios-soft-pill, [data-no996-views] .media-studios-sec-head > .media-studios-tag { margin-left: auto; }
[data-no996-views] .media-studios-result-copy { flex: 1; min-width: 0; }
[data-no996-views] .media-studios-result-copy b, [data-no996-views] .media-studios-result-copy small { display: block; }
[data-no996-views] .media-studios-result-copy small { margin-top: 3px; color: var(--media-studios-dim); font-size: 11px; line-height: 1.6; }
[data-no996-views] .media-studios-voice-result { display: flex; align-items: center; gap: 9px; font-size: 12px; color: var(--media-studios-dim); line-height: 1.7; }
[data-no996-views] .media-studios-choice-copy { display: flex; flex-direction: column; gap: 2px; min-width: 0; text-align: left; }
[data-no996-views] .media-studios-look-art { width: 100%; aspect-ratio: 1.55; border-radius: 12px; background: radial-gradient(ellipse at 50% 100%, #d8ecbe, #f7eedb); display: grid; place-items: center; overflow: hidden; }
[data-no996-views] .media-studios-look-art .media-studios-avatar { width: 52%; height: 92%; margin-top: 13%; }
[data-no996-views] .media-studios-look-meta { display: flex; align-items: center; justify-content: space-between; gap: 6px; font-size: 12px; flex-wrap: wrap; }
[data-no996-views] .media-studios-look-meta small { color: var(--media-studios-dim); }
[data-no996-views] .media-studios-panel-meta { color: var(--media-studios-dim); font-size: 11px; line-height: 1.75; }
[data-no996-views] .media-studios-perm-box { display: flex; flex-direction: column; gap: 9px; padding: 12px; border-radius: 16px; background: var(--media-studios-soft); }
[data-no996-views] .media-studios-ext-steps { display: flex; flex-direction: column; gap: 10px; padding: 0; margin: 0; list-style: none; }
[data-no996-views] .media-studios-ext-step-head { display: flex; align-items: center; gap: 9px; width: 100%; padding: 0; border: 0; border-radius: 9px; background: transparent; text-align: left; }
[data-no996-views] .media-studios-ext-step-title { display: flex; align-items: center; flex: 1; gap: 6px; flex-wrap: wrap; font-size: 13px; font-weight: 600; }
[data-no996-views] .media-studios-ext-step-title .media-studios-tag { padding: 2px 6px; font-size: 9px; }
[data-no996-views] .media-studios-ext-step-state { display: grid; place-items: center; color: var(--media-studios-dim); }
[data-no996-views] .media-studios-ext-step.is-done .media-studios-ext-step-state { color: #36a879; }
[data-no996-views] .media-studios-ext-demo { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
[data-no996-views] .media-studios-addrbar { width: 100%; flex-wrap: wrap; border: 1px solid var(--media-studios-line); }
[data-no996-views] .media-studios-ext-status { display: inline-flex; align-items: center; gap: 5px; border-radius: 99px; padding: 4px 9px; font-size: 11px; background: var(--media-studios-soft); color: var(--media-studios-dim); }
[data-no996-views] .media-studios-ext-status.is-ready { color: #237957; background: color-mix(in srgb, #36a879 12%, transparent); }
[data-no996-views] .media-studios-after-title { display: flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 600; }
[data-no996-views] .media-studios-hit { position: absolute; inset: 0; z-index: 3; width: 100%; height: 100%; opacity: 0; border: 0; border-radius: inherit; cursor: pointer; }
[data-no996-views] .media-studios-art-pick, [data-no996-views] .media-studios-poster-thumb { position: relative; }
[data-no996-views] .media-studios-editor-box { display: flex; flex-direction: column; gap: 10px; }
[data-no996-views] .media-studios-count { display: inline-grid; place-items: center; min-width: 18px; height: 18px; border-radius: 99px; background: var(--media-studios-acc); color: var(--media-studios-tone); font-size: 10px; }
[data-no996-views] .media-studios-swatch { display: inline-block; width: 15px; height: 15px; border-radius: 50%; box-shadow: inset 0 0 0 1px #0000000d; flex: none; }
[data-no996-views] .media-studios-range-row--wide { width: 100%; }
[data-no996-views] .media-studios-wire--center { align-items: center; text-align: center; }
[data-no996-views] .media-studios-art--apricot { color: #4c321e; }
[data-no996-views] .media-studios-dh-backdrop--citrus { background: radial-gradient(ellipse at 30% 10%, #f7fbe4, #dce9b7); }
[data-no996-views] .media-studios-dh-backdrop--peach { background: radial-gradient(ellipse at 30% 10%, #fff2e2, #efccb0); }
[data-no996-views] .media-studios-dh-backdrop--aqua { background: radial-gradient(ellipse at 30% 10%, #e8fcfa, #b0d9d7); }
[data-no996-views] .media-studios-panel-meta, [data-no996-views] .media-studios-art-pick-meta small { overflow-wrap: anywhere; }
[data-no996-views] .media-studios p { overflow-wrap: anywhere; }
/* Shared workbench-ui shells: keep media-studios controls visually unchanged. */
[data-no996-views] .media-studios .wb-input.media-studios-input-shell,
[data-no996-views] .media-studios .wb-input.media-studios-range-shell {
  display: block; height: auto; padding: 0; border: 0; border-radius: 0; background: transparent; color: var(--media-studios-ink); transition: none;
}
[data-no996-views] .media-studios .wb-input.media-studios-input-shell > .wb-input__el,
[data-no996-views] .media-studios .wb-input.media-studios-range-shell > .wb-input__el { height: auto; }
[data-no996-views] .media-studios .wb-textarea.media-studios-textarea-shell,
[data-no996-views] .media-studios .wb-textarea.media-studios-paper-shell {
  display: block; border: 0; border-radius: 0; background: transparent; transition: none;
}
[data-no996-views] .media-studios .wb-textarea.media-studios-paper-shell { width: 100%; height: 100%; flex: 1; min-width: 0; }
[data-no996-views] .media-studios .media-studios-paper > .wb-field { flex: 1; min-width: 0; }
[data-no996-views] .media-studios .wb-select.media-studios-select { height: auto; }
[data-no996-views] .media-studios .wb-select.media-studios-select .wb-select__value { color: var(--media-studios-ink); font-weight: 400; }
@media (max-width: 1080px) {
  [data-no996-views] .media-studios-layout, [data-no996-views] .media-studios-ext-grid, [data-no996-views] .media-studios-voice-grid { grid-template-columns: minmax(0, 1fr); }
  [data-no996-views] .media-studios-aside { order: -1; }
  [data-no996-views] .media-studios-paper-card { min-height: 380px; }
  [data-no996-views] .media-studios-paper-wrap { min-height: 280px; }
  [data-no996-views] .media-studios-paper-input { min-height: 300px; }
  [data-no996-views] .media-studios-dh-steps { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 620px) {
  [data-no996-views] .media-studios { gap: 12px; }
  [data-no996-views] .media-studios-card, [data-no996-views] .media-studios-paper-card, [data-no996-views] .media-studios-install-card, [data-no996-views] .media-studios-tutorial-card, [data-no996-views] .media-studios-voice-panel, [data-no996-views] .media-studios-detail-card { padding: 13px; border-radius: 18px; }
  [data-no996-views] .media-studios-dh-steps, [data-no996-views] .media-studios-form-grid, [data-no996-views] .media-studios-section-grid { grid-template-columns: minmax(0, 1fr); }
  [data-no996-views] .media-studios-card-head { gap: 8px; }
  [data-no996-views] .media-studios-card-head-extra { width: 100%; }
  [data-no996-views] .media-studios-tab, [data-no996-views] .media-studios .wb-seg.media-studios-seg .wb-seg__item { flex: 1; text-align: center; }
  [data-no996-views] .media-studios-primary, [data-no996-views] .media-studios-ghost-btn, [data-no996-views] .media-studios-mini-btn { min-height: 38px; }
  [data-no996-views] .media-studios-dh-stage { aspect-ratio: 1; }
  [data-no996-views] .media-studios-paper-input { padding: 15px 18px 15px 25px; font-size: 18px; }
}
@media (prefers-reduced-motion: reduce) { [data-no996-views] .media-studios button { transition: none; } }

/*
 * No996 workbench views bridge (already explicitly scoped; appended by the
 * build after the source CSS is scoped under [data-no996-views]).
 *
 * The legacy rounded preview consumes its own repository tokens. Map them to
 * the official DSH alias tokens inside our root only, so native sidebar,
 * settings and conversation styling is never rewritten.
 */
[data-no996-views] {
  --foreground: var(--dsw-alias-label-primary, #0a0b0d);
  --muted-foreground: var(--dsw-alias-label-secondary, #63666e);
  --border: var(--dsw-alias-border-l1, rgba(9, 9, 11, .07));
  --input: var(--dsw-alias-border-l2, rgba(5, 29, 67, .13));
  --primary: var(--dsw-alias-brand-primary, #ff6400);
  --primary-foreground: var(--dsw-alias-label-primary-foreground, #ffffff);
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  background: var(--dsw-alias-bg-base, #ffffff);
  color: var(--dsw-alias-label-primary, #0a0b0d);
}

/* The legacy shell was a standalone page at 100dvh; inside the official main
 * panel it fills the exact area reserved for our portal host. */
[data-no996-views] .swb {
  height: 100%;
  min-height: 0;
  max-width: none;
}

/* The portal host is positioned over the anchor rendered by our \`main\` slot
 * occupant. z-index 12 stays below official overlays (20), drawer masking and
 * sidebar rails (30/70+) while remaining above the main column content. */
.no996-views-portal-host {
  position: fixed;
  z-index: 12;
  display: none;
  overflow: hidden;
  pointer-events: auto;
  background: var(--dsw-alias-bg-base, #ffffff);
}

.no996-views-anchor {
  flex: 1 1 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  min-height: 0;
  color: var(--dsw-alias-label-secondary, #63666e);
  font-size: 13px;
}

/* Optional compact entry beside the official composer. It only selects our
 * registered main panel on click; it never touches the session or composer. */
.no996-views-open-button {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 28px;
  padding: 0 9px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #63666e);
  font: inherit;
  font-size: 12px;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
}
.no996-views-open-button:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover, rgba(0, 0, 0, .05));
  color: var(--dsw-alias-label-primary, #0a0b0d);
}
.no996-views-open-button:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary, #ff6400);
  outline-offset: 2px;
}

`;var st=require("react/jsx-runtime"),gf="no996-workbench-views-client",bf=["slots","theme","layout"],zn="no996.workbench.views",wf="no996.workbench.views.open",xf="data-no996-views",Or=Ia.length,_r=null,Ur=new Set;function vf(){for(let e of[...Ur])e()}function Hr(e){_r!==e&&(_r=e,vf())}function kf(e){return Ur.add(e),()=>{Ur.delete(e)}}function Lu(){return _r}function Df(){let e=(0,ot.useRef)(null);return(0,ot.useLayoutEffect)(()=>{let a=e.current;return Hr(a),()=>{Hr(null)}},[]),(0,st.jsx)("div",{ref:e,className:"no996-views-anchor","data-no996-views-anchor":"","aria-hidden":"true","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/plugins/workbench-views/src/client/index.tsx:87:5:div",children:"正在载入不加班工作台视图…"})}function Pf({usePanelInfo:e}){let a=e(n=>n.activePanelId===zn),t=(0,ot.useSyncExternalStore)(kf,Lu,Lu),s=(0,ot.useRef)(null);if(s.current===null){let n=document.createElement("div");n.className="no996-views-portal-host",n.setAttribute("data-no996-views-portal",""),n.style.display="none",s.current=n}let o=s.current;return(0,ot.useLayoutEffect)(()=>{let n=s.current;if(n!==null)return document.body.appendChild(n),()=>{n.remove()}},[]),(0,ot.useLayoutEffect)(()=>{if(!a||t===null){o.style.display="none";return}let n=0,i=()=>{let y=t.getBoundingClientRect();if(y.width<=0||y.height<=0){o.style.display="none";return}o.style.display="block",o.style.left=`${Math.round(y.left)}px`,o.style.top=`${Math.round(y.top)}px`,o.style.width=`${Math.round(y.width)}px`,o.style.height=`${Math.round(y.height)}px`},d=()=>{n===0&&(n=requestAnimationFrame(()=>{n=0,i()}))};i();let v=typeof ResizeObserver=="function"?new ResizeObserver(d):null;return v?.observe(t),window.addEventListener("resize",d),()=>{n!==0&&cancelAnimationFrame(n),v?.disconnect(),window.removeEventListener("resize",d),o.style.display="none"}},[a,t,o]),(0,Cu.createPortal)((0,st.jsx)("div",{className:"no996-views-root wb-ui","data-no996-views":"","data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/plugins/workbench-views/src/client/index.tsx:159:5:div",children:(0,st.jsx)(Br,{})}),o)}function yf({size:e}){return(0,st.jsx)(xa,{size:e??18,strokeWidth:1.7,"aria-hidden":"true"})}function If({onClick:e}){return(0,st.jsx)(W,{variant:"ghost",className:"no996-views-open-button","data-no996-views-open":"",title:`打开不加班 · 预览资产（${Or} 个离线 UI 预览）`,"aria-label":`打开工作台离线预览资产（${Or} 个）`,onClick:e,icon:(0,st.jsx)(xa,{size:15,strokeWidth:1.7,"aria-hidden":"true"}),children:(0,st.jsx)("span",{"data-insp-path":"F:/Dev/Desktop-Projects/不加班工作台-web/plugins/workbench-views/src/client/index.tsx:185:7:span",children:"预览资产"})})}function Sf(e){e.effect(()=>Il(),"no996-views: shared workbench ui styles"),e.effect(()=>{let a=document.createElement("style");return a.setAttribute(xf,""),a.textContent=Su,document.head.appendChild(a),()=>{a.remove()}},"no996-views: scoped styles"),e.effect(()=>{let a=()=>e.theme.getTheme().active.colorScheme==="dark",t=Zd({dark:a(),setMode:s=>{e.theme.setTheme(s)},subscribe:s=>{let o=e.on("theme/change",()=>{Yd(a())});return()=>{o()}}});return()=>{t()}},"no996-views: theme bridge"),e.effect(()=>(Hn(()=>{e.layout.selectPanel(null)}),()=>{Hn(null)}),"no996-views: exit link"),e.effect(()=>()=>{Hr(null),Gd()},"no996-views: in-memory route"),e.effect(()=>e.slots.inject("main",()=>e.slots.register({name:"main",key:zn},Df)),"no996-views: main panel"),e.effect(()=>e.slots.inject("sidebar.panellist",()=>e.slots.register({name:"sidebar.panellist",id:zn,order:45,label:()=>`不加班 · 预览资产（${Or}）`},yf)),"no996-views: sidebar entry"),e.effect(()=>e.slots.inject("conversation.input.right",()=>e.slots.register({name:"conversation.input.right",id:wf,order:860,label:()=>"打开工作台预览资产"},()=>(0,st.jsx)(If,{onClick:()=>{e.layout.selectPanel(zn)}}))),"no996-views: composer button"),e.effect(()=>e.slots.inject("shell.overlay",()=>e.slots.register({name:"shell.overlay",id:"no996.workbench.views.keeper",order:10},Pf)),"no996-views: keep-alive keeper")}
return module.exports; } });
