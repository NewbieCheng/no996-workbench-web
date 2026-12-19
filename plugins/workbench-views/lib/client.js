window.__ModuleLoader__.load({ id: "@no996/workbench-views", factory: (require) => {
var module = { exports: {} }; var exports = module.exports;
"use strict";var wn=Object.defineProperty;var dc=Object.getOwnPropertyDescriptor;var uc=Object.getOwnPropertyNames;var cc=Object.prototype.hasOwnProperty;var fc=(e,a)=>{for(var t in a)wn(e,t,{get:a[t],enumerable:!0})},pc=(e,a,t,i)=>{if(a&&typeof a=="object"||typeof a=="function")for(let o of uc(a))!cc.call(e,o)&&o!==t&&wn(e,o,{get:()=>a[o],enumerable:!(i=dc(a,o))||i.enumerable});return e};var mc=e=>pc(wn({},"__esModule",{value:!0}),e);var If={};fc(If,{apply:()=>yf,inject:()=>ff,name:()=>cf});module.exports=mc(If);var ja=require("react"),qu=require("react-dom");var No=require("react");var Dr=e=>e?.replace(/([a-z0-9])([A-Z])/g,"$1-$2").toLowerCase();function Ar(e,a,t=[]){if(a==null)throw new Error("[lucide]: iconNode is required when icon name is used");return{name:Dr(e),size:24,node:a,...t.length>0?{aliases:t}:{}}}var Tr=e=>{let a="",t=!1;for(let i of e){if(i==="-"||i==="_"||i<=" "){t=a.length>0;continue}a.length===0?a+=i.toLowerCase():a+=t?i.toUpperCase():i,t=!1}return a};var zr=e=>{let a=Tr(e);return a.charAt(0).toUpperCase()+a.slice(1)};var ci=require("react");var ui=(...e)=>e.filter((a,t,i)=>!!a&&a.trim()!==""&&i.indexOf(a)===t).join(" ").trim();var Ka={xmlns:"http://www.w3.org/2000/svg",width:24,height:24,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor","stroke-width":2,"stroke-linecap":"round","stroke-linejoin":"round"};function yn(e){return e!=null}function Rr(e,a={}){let t=a.attributeNames??{},i=N=>t[N]??N,o=e.size??e.width??Ka.width,n=e.size??e.height??Ka.height,l=e.aliases?.filter(N=>typeof N=="string"&&N.trim()!=="").map(N=>`lucide-${N}`)??[],u=[...e.name?[`lucide-${e.name}`]:[],...l],w=a.className?.split(" ").filter(Boolean)??[],C=a.includeDefaultClasses===!1?ui(...w):ui("lucide",...u,...w),b=a.absoluteStrokeWidth?Number(a.strokeWidth??Ka["stroke-width"])*Number(e.size??e.width??Ka.width)/Number(a.size??a.width??Ka.width):a.strokeWidth??Ka["stroke-width"];return["svg",{...Object.entries(Ka).reduce((N,[B,M])=>(N[i(B)]=M,N),{}),..."color"in a&&a.color&&{[i("stroke")]:a.color},..."size"in a&&yn(a.size)&&{[i("width")]:a.size,[i("height")]:a.size},..."width"in a&&yn(a.width)&&{[i("width")]:a.width},..."height"in a&&yn(a.height)&&{[i("height")]:a.height},[i("stroke-width")]:b,...C&&{[i("class")]:C},[i("viewBox")]:`0 0 ${o} ${n}`,...a.hasA11yProp===!1?{[i("aria-hidden")]:"true"}:{},..."attributes"in a&&a.attributes},e.node.map(N=>{let[B,M,F]=N,P=a.nonScalingStroke?{[i("vector-effect")]:"non-scaling-stroke",...M}:M;return F?[B,P,F]:[B,P]})]}function Er(e,a={}){return Rr(e,{...a,attributeNames:{...a.attributeNames,class:"className","stroke-width":"strokeWidth","stroke-linecap":"strokeLinecap","stroke-linejoin":"strokeLinejoin","vector-effect":"vectorEffect"}})}var Br=e=>{for(let a in e)if(a.startsWith("aria-")||a==="role"||a==="title")return!0;return!1};var Dt=require("react");var gc=(0,Dt.createContext)({});var Or=()=>(0,Dt.useContext)(gc);var Fr=(0,ci.forwardRef)(({color:e,size:a,width:t,height:i,strokeWidth:o,absoluteStrokeWidth:n,nonScalingStroke:l,className:u="",children:w,iconNode:C=[],icon:b={node:C,aliases:[],size:24},...k},N)=>{let{size:B=24,strokeWidth:M=2,absoluteStrokeWidth:F=!1,nonScalingStroke:P=!1,color:x="currentColor",className:v=""}=Or()??{},q=!!w||Br(k),[T,f,_=[]]=Er(b,{color:e??x,width:t??a??B,height:i??a??B,strokeWidth:o??M,absoluteStrokeWidth:n??F,nonScalingStroke:l??P,className:ui(v,u),hasA11yProp:q,attributes:k});return(0,ci.createElement)(T,{ref:N,...f},[..._.map(([re,le])=>(0,ci.createElement)(re,le)),...Array.isArray(w)?w:[w]])});function c(e,a=[],t=[]){let i=typeof e=="string"?Ar(e,a,t):e,o=(0,No.forwardRef)(({className:n,...l},u)=>(0,No.createElement)(Fr,{ref:u,icon:i,className:n,...l}));return i.name&&(o.displayName=zr(i.name)),o}var Ur={name:"archive",size:24,node:[["rect",{width:"20",height:"5",x:"2",y:"3",rx:"1",key:"1wp1u1"}],["path",{d:"M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8",key:"1s80jp"}],["path",{d:"M10 12h4",key:"a56b0p"}]]};Ur.node;var fi=c(Ur);var qr={name:"arrow-right",size:24,node:[["path",{d:"M5 12h14",key:"1ays0h"}],["path",{d:"m12 5 7 7-7 7",key:"xquz4c"}]]};qr.node;var ct=c(qr);var _r={name:"arrow-up",size:24,node:[["path",{d:"m5 12 7-7 7 7",key:"hav0vg"}],["path",{d:"M12 19V5",key:"x0mq9r"}]]};_r.node;var pi=c(_r);var $r={name:"at-sign",size:24,node:[["circle",{cx:"12",cy:"12",r:"4",key:"4exip2"}],["path",{d:"M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8",key:"7n84p3"}]]};$r.node;var mi=c($r);var Hr={name:"audio-lines",size:24,node:[["path",{d:"M2 10v3",key:"1fnikh"}],["path",{d:"M6 6v11",key:"11sgs0"}],["path",{d:"M10 3v18",key:"yhl04a"}],["path",{d:"M14 8v7",key:"3a1oy3"}],["path",{d:"M18 5v13",key:"123xd1"}],["path",{d:"M22 10v3",key:"154ddg"}]]};Hr.node;var Qa=c(Hr);var Gr={name:"bot",size:24,node:[["path",{d:"M12 8V4H8",key:"hb8ula"}],["rect",{width:"16",height:"12",x:"4",y:"8",rx:"2",key:"enze0r"}],["path",{d:"M2 14h2",key:"vft8re"}],["path",{d:"M20 14h2",key:"4cs60a"}],["path",{d:"M15 13v2",key:"1xurst"}],["path",{d:"M9 13v2",key:"rq6x2g"}]]};Gr.node;var At=c(Gr);var Wr={name:"box",size:24,node:[["path",{d:"M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z",key:"hh9hay"}],["path",{d:"m3.3 7 8.7 5 8.7-5",key:"g66t2b"}],["path",{d:"M12 22V12",key:"d0xqtd"}]]};Wr.node;var gi=c(Wr);var Vr={name:"brain",size:24,node:[["path",{d:"M12 18V5",key:"adv99a"}],["path",{d:"M15 13a4.17 4.17 0 0 1-3-4 4.17 4.17 0 0 1-3 4",key:"1e3is1"}],["path",{d:"M17.598 6.5A3 3 0 1 0 12 5a3 3 0 1 0-5.598 1.5",key:"1gqd8o"}],["path",{d:"M17.997 5.125a4 4 0 0 1 2.526 5.77",key:"iwvgf7"}],["path",{d:"M18 18a4 4 0 0 0 2-7.464",key:"efp6ie"}],["path",{d:"M19.967 17.483A4 4 0 1 1 12 18a4 4 0 1 1-7.967-.517",key:"1gq6am"}],["path",{d:"M6 18a4 4 0 0 1-2-7.464",key:"k1g0md"}],["path",{d:"M6.003 5.125a4 4 0 0 0-2.526 5.77",key:"q97ue3"}]]};Vr.node;var ft=c(Vr);var jr={name:"calendar-days",size:24,node:[["path",{d:"M8 2v3",key:"1ioesn"}],["path",{d:"M16 2v3",key:"otl347"}],["rect",{x:"3",y:"3",width:"18",height:"18",rx:"2",key:"h1oib"}],["path",{d:"M3 9h18",key:"1pudct"}],["path",{d:"M8 13h.01",key:"1sbv64"}],["path",{d:"M12 13h.01",key:"y0uutt"}],["path",{d:"M16 13h.01",key:"wip0gl"}],["path",{d:"M8 17h.01",key:"p3bg7i"}],["path",{d:"M12 17h.01",key:"p32p05"}],["path",{d:"M16 17h.01",key:"ql8jdd"}]]};jr.node;var xi=c(jr);var Xr={name:"check",size:24,node:[["path",{d:"M20 6 9 17l-5-5",key:"1gmf2c"}]]};Xr.node;var ve=c(Xr);var Kr={name:"chevron-down",size:24,node:[["path",{d:"m6 9 6 6 6-6",key:"qrunsl"}]]};Kr.node;var hi=c(Kr);var Qr={name:"chevron-left",size:24,node:[["path",{d:"m15 18-6-6 6-6",key:"1wnfg3"}]]};Qr.node;var Ye=c(Qr);var Yr={name:"chevron-right",size:24,node:[["path",{d:"m9 18 6-6-6-6",key:"mthhwq"}]]};Yr.node;var qe=c(Yr);var Zr={name:"circle-check",size:24,node:[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"m16 9-5.5 5.5L8 12",key:"xofnsj"}]],aliases:["check-circle-2"]};Zr.node;var be=c(Zr);var Jr={name:"circle-dot",size:24,node:[["circle",{cx:"12",cy:"12",r:"1",key:"41hilf"}],["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}]]};Jr.node;var bi=c(Jr);var es={name:"circle",size:24,node:[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}]]};es.node;var Se=c(es);var as={name:"clapperboard",size:24,node:[["path",{d:"m12.296 3.464 3.02 3.956",key:"qash78"}],["path",{d:"M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3z",key:"1h7j8b"}],["path",{d:"M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",key:"4lm6w1"}],["path",{d:"m6.18 5.276 3.1 3.899",key:"zjj9t3"}]]};as.node;var Ea=c(as);var ts={name:"clipboard-check",size:24,node:[["rect",{width:"8",height:"4",x:"8",y:"2",rx:"1",ry:"1",key:"tgr4d6"}],["path",{d:"M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2",key:"116196"}],["path",{d:"m9 14 2 2 4-4",key:"df797q"}]]};ts.node;var Ba=c(ts);var is={name:"clock-3",size:24,node:[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"M12 6v6h4",key:"135r8i"}]]};is.node;var fa=c(is);var os={name:"cloud-off",size:24,node:[["path",{d:"M10.94 5.274A7 7 0 0 1 15.71 10h1.79a4.5 4.5 0 0 1 4.222 6.057",key:"1uxyv8"}],["path",{d:"M18.796 18.81A4.5 4.5 0 0 1 17.5 19H9A7 7 0 0 1 5.79 5.78",key:"99tcn7"}],["path",{d:"m2 2 20 20",key:"1ooewy"}]]};os.node;var Ge=c(os);var ns={name:"copy",size:24,node:[["rect",{width:"14",height:"14",x:"8",y:"8",rx:"2",ry:"2",key:"17jyea"}],["path",{d:"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2",key:"zix9uf"}]]};ns.node;var pt=c(ns);var rs={name:"crosshair",size:24,node:[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["line",{x1:"22",x2:"18",y1:"12",y2:"12",key:"l9bcsi"}],["line",{x1:"6",x2:"2",y1:"12",y2:"12",key:"13hhkx"}],["line",{x1:"12",x2:"12",y1:"6",y2:"2",key:"10w3f3"}],["line",{x1:"12",x2:"12",y1:"22",y2:"18",key:"15g9kq"}]]};rs.node;var vi=c(rs);var ss={name:"download",size:24,node:[["path",{d:"M12 15V3",key:"m9g1x1"}],["path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4",key:"ih7n3h"}],["path",{d:"m7 10 5 5 5-5",key:"brsn70"}]]};ss.node;var wi=c(ss);var ls={name:"earth",size:24,node:[["path",{d:"M21.54 15H17a2 2 0 0 0-2 2v4.54",key:"1djwo0"}],["path",{d:"M7 3.34V5a3 3 0 0 0 3 3a2 2 0 0 1 2 2c0 1.1.9 2 2 2a2 2 0 0 0 2-2c0-1.1.9-2 2-2h3.17",key:"1tzkfa"}],["path",{d:"M11 21.95V18a2 2 0 0 0-2-2a2 2 0 0 1-2-2v-1a2 2 0 0 0-2-2H2.05",key:"14pb5j"}],["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}]],aliases:["globe-2"]};ls.node;var Ya=c(ls);var ds={name:"eraser",size:24,node:[["path",{d:"M21 21H8a2 2 0 0 1-1.42-.587l-3.994-3.999a2 2 0 0 1 0-2.828l10-10a2 2 0 0 1 2.829 0l5.999 6a2 2 0 0 1 0 2.828L12.834 21",key:"g5wo59"}],["path",{d:"m5.082 11.09 8.828 8.828",key:"1wx5vj"}]]};ds.node;var yi=c(ds);var us={name:"eye",size:24,node:[["path",{d:"M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0",key:"1nclc0"}],["circle",{cx:"12",cy:"12",r:"3",key:"1v7zrd"}]]};us.node;var Tt=c(us);var cs={name:"file-pen-line",size:24,node:[["path",{d:"M14.364 13.634a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506l4.013-4.009a1 1 0 0 0-3.004-3.004z",key:"ukzhwg"}],["path",{d:"M14.487 7.858A1 1 0 0 1 14 7V2",key:"1klhew"}],["path",{d:"M20 19.645V20a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l2.516 2.516",key:"rxaxab"}],["path",{d:"M8 18h1",key:"13wk12"}]],aliases:["file-signature"]};cs.node;var De=c(cs);var fs={name:"file-text",size:24,node:[["path",{d:"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z",key:"1oefj6"}],["path",{d:"M14 2v5a1 1 0 0 0 1 1h5",key:"wfsgrz"}],["path",{d:"M10 9H8",key:"b1mrlr"}],["path",{d:"M16 13H8",key:"t4e002"}],["path",{d:"M16 17H8",key:"z1uh3a"}]]};fs.node;var Ze=c(fs);var ps={name:"film",size:24,node:[["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2",key:"afitv7"}],["path",{d:"M7 3v18",key:"bbkbws"}],["path",{d:"M3 7.5h4",key:"zfgn84"}],["path",{d:"M3 12h18",key:"1i2n21"}],["path",{d:"M3 16.5h4",key:"1230mu"}],["path",{d:"M17 3v18",key:"in4fa5"}],["path",{d:"M17 7.5h4",key:"myr1c1"}],["path",{d:"M17 16.5h4",key:"go4c1d"}]]};ps.node;var Ii=c(ps);var ms={name:"folder-kanban",size:24,node:[["path",{d:"M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z",key:"1fr9dc"}],["path",{d:"M8 10v4",key:"tgpxqk"}],["path",{d:"M12 10v2",key:"hh53o1"}],["path",{d:"M16 10v6",key:"1d6xys"}]]};ms.node;var pa=c(ms);var gs={name:"folder-open",size:24,node:[["path",{d:"m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2",key:"usdka0"}]]};gs.node;var zt=c(gs);var xs={name:"frame",size:24,node:[["line",{x1:"22",x2:"2",y1:"6",y2:"6",key:"15w7dq"}],["line",{x1:"22",x2:"2",y1:"18",y2:"18",key:"1ip48p"}],["line",{x1:"6",x2:"6",y1:"2",y2:"22",key:"a2lnyx"}],["line",{x1:"18",x2:"18",y1:"2",y2:"22",key:"8vb6jd"}]]};xs.node;var Li=c(xs);var hs={name:"git-branch",size:24,node:[["path",{d:"M15 6a9 9 0 0 0-9 9V3",key:"1cii5b"}],["circle",{cx:"18",cy:"6",r:"3",key:"1h7g24"}],["circle",{cx:"6",cy:"18",r:"3",key:"fqmcym"}]]};hs.node;var ki=c(hs);var bs={name:"heading",size:24,node:[["path",{d:"M6 12h12",key:"8npq4p"}],["path",{d:"M6 20V4",key:"1w1bmo"}],["path",{d:"M18 20V4",key:"o2hl4u"}]]};bs.node;var Ci=c(bs);var vs={name:"heart",size:24,node:[["path",{d:"M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5",key:"mvr1a0"}]]};vs.node;var mt=c(vs);var ws={name:"house",size:24,node:[["path",{d:"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8",key:"5wwlr5"}],["path",{d:"M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",key:"r6nss1"}]],aliases:["home"]};ws.node;var Za=c(ws);var ys={name:"image",size:24,node:[["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2",ry:"2",key:"1m3agn"}],["circle",{cx:"9",cy:"9",r:"2",key:"af1f0g"}],["path",{d:"m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21",key:"1xmnt7"}]]};ys.node;var Si=c(ys);var Is={name:"images",size:24,node:[["path",{d:"m22 11-1.296-1.296a2.4 2.4 0 0 0-3.408 0L11 16",key:"9kzy35"}],["path",{d:"M4 8a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2",key:"1t0f0t"}],["circle",{cx:"13",cy:"7",r:"1",fill:"currentColor",key:"1obus6"}],["rect",{x:"8",y:"2",width:"14",height:"14",rx:"2",key:"1gvhby"}]]};Is.node;var gt=c(Is);var Ls={name:"inbox",size:24,node:[["polyline",{points:"22 12 16 12 14 15 10 15 8 12 2 12",key:"o97t9d"}],["path",{d:"M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z",key:"oot6mr"}]]};Ls.node;var Ni=c(Ls);var ks={name:"info",size:24,node:[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"M12 16v-4",key:"1dtifu"}],["path",{d:"M12 8h.01",key:"e9boi3"}]]};ks.node;var ke=c(ks);var Cs={name:"layout-grid",size:24,node:[["rect",{width:"7",height:"7",x:"3",y:"3",rx:"1",key:"1g98yp"}],["rect",{width:"7",height:"7",x:"14",y:"3",rx:"1",key:"6d4xhi"}],["rect",{width:"7",height:"7",x:"14",y:"14",rx:"1",key:"nxv5o0"}],["rect",{width:"7",height:"7",x:"3",y:"14",rx:"1",key:"1bb6yr"}]]};Cs.node;var la=c(Cs);var Ss={name:"layout-template",size:24,node:[["rect",{width:"18",height:"7",x:"3",y:"3",rx:"1",key:"f1a2em"}],["rect",{width:"9",height:"7",x:"3",y:"14",rx:"1",key:"jqznyg"}],["rect",{width:"5",height:"7",x:"16",y:"14",rx:"1",key:"q5h2i8"}]]};Ss.node;var Pi=c(Ss);var Ns={name:"list-checks",size:24,node:[["path",{d:"M13 5h8",key:"a7qcls"}],["path",{d:"M13 12h8",key:"h98zly"}],["path",{d:"M13 19h8",key:"c3s6r1"}],["path",{d:"m3 17 2 2 4-4",key:"1jhpwq"}],["path",{d:"m3 7 2 2 4-4",key:"1obspn"}]]};Ns.node;var Mi=c(Ns);var Ps={name:"list-todo",size:24,node:[["path",{d:"M13 5h8",key:"a7qcls"}],["path",{d:"M13 12h8",key:"h98zly"}],["path",{d:"M13 19h8",key:"c3s6r1"}],["path",{d:"m3 17 2 2 4-4",key:"1jhpwq"}],["rect",{x:"3",y:"4",width:"6",height:"6",rx:"1",key:"cif1o7"}]]};Ps.node;var Rt=c(Ps);var Ms={name:"list-tree",size:24,node:[["path",{d:"M8 5h13",key:"1pao27"}],["path",{d:"M13 12h8",key:"h98zly"}],["path",{d:"M13 19h8",key:"c3s6r1"}],["path",{d:"M3 10a2 2 0 0 0 2 2h3",key:"1npucw"}],["path",{d:"M3 5v12a2 2 0 0 0 2 2h3",key:"x1gjn2"}]]};Ms.node;var Di=c(Ms);var Ds={name:"map-pin",size:24,node:[["path",{d:"M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0",key:"1r0f0z"}],["circle",{cx:"12",cy:"10",r:"3",key:"ilqhr7"}]]};Ds.node;var Ai=c(Ds);var As={name:"maximize-2",size:24,node:[["path",{d:"M15 3h6v6",key:"1q9fwt"}],["path",{d:"m21 3-7 7",key:"1l2asr"}],["path",{d:"m3 21 7-7",key:"tjx5ai"}],["path",{d:"M9 21H3v-6",key:"wtvkvv"}]]};As.node;var Ti=c(As);var Ts={name:"message-circle",size:24,node:[["path",{d:"M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719",key:"1sd12s"}]]};Ts.node;var Ve=c(Ts);var zs={name:"messages-square",size:24,node:[["path",{d:"M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z",key:"1n2ejm"}],["path",{d:"M20 9a2 2 0 0 1 2 2v10.286a.71.71 0 0 1-1.212.502l-2.202-2.202A2 2 0 0 0 17.172 19H10a2 2 0 0 1-2-2v-1",key:"1qfcsi"}]]};zs.node;var Ja=c(zs);var Rs={name:"mic",size:24,node:[["path",{d:"M12 19v3",key:"npa21l"}],["path",{d:"M19 10v2a7 7 0 0 1-14 0v-2",key:"1vc78b"}],["rect",{x:"9",y:"2",width:"6",height:"13",rx:"3",key:"s6n7sd"}]]};Rs.node;var Oa=c(Rs);var Es={name:"minimize-2",size:24,node:[["path",{d:"m14 10 7-7",key:"oa77jy"}],["path",{d:"M20 10h-6V4",key:"mjg0md"}],["path",{d:"m3 21 7-7",key:"tjx5ai"}],["path",{d:"M4 14h6v6",key:"rmj7iw"}]]};Es.node;var zi=c(Es);var Bs={name:"minus",size:24,node:[["path",{d:"M5 12h14",key:"1ays0h"}]]};Bs.node;var Ri=c(Bs);var Os={name:"monitor",size:24,node:[["rect",{width:"20",height:"14",x:"2",y:"3",rx:"2",key:"48i651"}],["line",{x1:"8",x2:"16",y1:"21",y2:"21",key:"1svkeh"}],["line",{x1:"12",x2:"12",y1:"17",y2:"21",key:"vw1qmm"}]]};Os.node;var Ei=c(Os);var Fs={name:"moon",size:24,node:[["path",{d:"M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401",key:"kfwtm"}]]};Fs.node;var Bi=c(Fs);var Us={name:"network",size:24,node:[["rect",{x:"16",y:"16",width:"6",height:"6",rx:"1",key:"4q2zg0"}],["rect",{x:"2",y:"16",width:"6",height:"6",rx:"1",key:"8cvhb9"}],["rect",{x:"9",y:"2",width:"6",height:"6",rx:"1",key:"1egb70"}],["path",{d:"M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3",key:"1jsf9p"}],["path",{d:"M12 12V8",key:"2874zd"}]]};Us.node;var Et=c(Us);var qs={name:"package",size:24,node:[["path",{d:"M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z",key:"1a0edw"}],["path",{d:"M12 22V12",key:"d0xqtd"}],["polyline",{points:"3.29 7 12 12 20.71 7",key:"ousv84"}],["path",{d:"m7.5 4.27 9 5.15",key:"1c824w"}]]};qs.node;var xt=c(qs);var _s={name:"palette",size:24,node:[["path",{d:"M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z",key:"e79jfc"}],["circle",{cx:"13.5",cy:"6.5",r:".5",fill:"currentColor",key:"1okk4w"}],["circle",{cx:"17.5",cy:"10.5",r:".5",fill:"currentColor",key:"f64h9f"}],["circle",{cx:"6.5",cy:"12.5",r:".5",fill:"currentColor",key:"qy21gx"}],["circle",{cx:"8.5",cy:"7.5",r:".5",fill:"currentColor",key:"fotxhn"}]]};_s.node;var Oi=c(_s);var $s={name:"panel-left-close",size:24,node:[["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2",key:"afitv7"}],["path",{d:"M9 3v18",key:"fh3hqa"}],["path",{d:"m16 15-3-3 3-3",key:"14y99z"}]],aliases:["sidebar-close"]};$s.node;var va=c($s);var Hs={name:"panel-left-open",size:24,node:[["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2",key:"afitv7"}],["path",{d:"M9 3v18",key:"fh3hqa"}],["path",{d:"m14 9 3 3-3 3",key:"8010ee"}]],aliases:["sidebar-open"]};Hs.node;var wa=c(Hs);var Gs={name:"panel-right-close",size:24,node:[["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2",key:"afitv7"}],["path",{d:"M15 3v18",key:"14nvp0"}],["path",{d:"m8 9 3 3-3 3",key:"12hl5m"}]]};Gs.node;var Fi=c(Gs);var Ws={name:"panel-right-open",size:24,node:[["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2",key:"afitv7"}],["path",{d:"M15 3v18",key:"14nvp0"}],["path",{d:"m10 15-3-3 3-3",key:"1pgupc"}]]};Ws.node;var Ui=c(Ws);var Vs={name:"paperclip",size:24,node:[["path",{d:"m16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586a4 4 0 1 0-5.657-5.657l-8.379 8.551a6 6 0 1 0 8.485 8.485l8.379-8.551",key:"1miecu"}]]};Vs.node;var ht=c(Vs);var js={name:"pen-line",size:24,node:[["path",{d:"M13 21h8",key:"1jsn5i"}],["path",{d:"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z",key:"1a8usu"}]],aliases:["edit-3"]};js.node;var ya=c(js);var Xs={name:"pencil-line",size:24,node:[["path",{d:"M13 21h8",key:"1jsn5i"}],["path",{d:"m15 5 4 4",key:"1mk7zo"}],["path",{d:"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z",key:"1a8usu"}]]};Xs.node;var Fa=c(Xs);var Ks={name:"pencil",size:24,node:[["path",{d:"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z",key:"1a8usu"}],["path",{d:"m15 5 4 4",key:"1mk7zo"}]]};Ks.node;var Bt=c(Ks);var Qs={name:"pin",size:24,node:[["path",{d:"M12 17v5",key:"bb1du9"}],["path",{d:"M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z",key:"1nkz8b"}]]};Qs.node;var qi=c(Qs);var Ys={name:"play",size:24,node:[["path",{d:"M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z",key:"10ikf1"}]]};Ys.node;var Ua=c(Ys);var Zs={name:"plus",size:24,node:[["path",{d:"M5 12h14",key:"1ays0h"}],["path",{d:"M12 5v14",key:"s699le"}]]};Zs.node;var Pe=c(Zs);var Js={name:"puzzle",size:24,node:[["path",{d:"M15.39 4.39a1 1 0 0 0 1.68-.474 2.5 2.5 0 1 1 3.014 3.015 1 1 0 0 0-.474 1.68l1.683 1.682a2.414 2.414 0 0 1 0 3.414L19.61 15.39a1 1 0 0 1-1.68-.474 2.5 2.5 0 1 0-3.014 3.015 1 1 0 0 1 .474 1.68l-1.683 1.682a2.414 2.414 0 0 1-3.414 0L8.61 19.61a1 1 0 0 0-1.68.474 2.5 2.5 0 1 1-3.014-3.015 1 1 0 0 0 .474-1.68l-1.683-1.682a2.414 2.414 0 0 1 0-3.414L4.39 8.61a1 1 0 0 1 1.68.474 2.5 2.5 0 1 0 3.014-3.015 1 1 0 0 1-.474-1.68l1.683-1.682a2.414 2.414 0 0 1 3.414 0z",key:"w46dr5"}]]};Js.node;var _i=c(Js);var el={name:"quote",size:24,node:[["path",{d:"M16 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z",key:"rib7q0"}],["path",{d:"M5 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z",key:"1ymkrd"}]]};el.node;var $i=c(el);var al={name:"radio",size:24,node:[["path",{d:"M16.247 7.761a6 6 0 0 1 0 8.478",key:"1fwjs5"}],["path",{d:"M19.075 4.933a10 10 0 0 1 0 14.134",key:"ehdyv1"}],["path",{d:"M4.925 19.067a10 10 0 0 1 0-14.134",key:"1q22gi"}],["path",{d:"M7.753 16.239a6 6 0 0 1 0-8.478",key:"r2q7qm"}],["circle",{cx:"12",cy:"12",r:"2",key:"1c9p78"}]]};al.node;var Ot=c(al);var tl={name:"refresh-cw",size:24,node:[["path",{d:"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8",key:"v9h5vc"}],["path",{d:"M21 3v5h-5",key:"1q7to0"}],["path",{d:"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16",key:"3uifl3"}],["path",{d:"M8 16H3v5",key:"1cv678"}]]};tl.node;var et=c(tl);var il={name:"rotate-ccw",size:24,node:[["path",{d:"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8",key:"1357e3"}],["path",{d:"M3 3v5h5",key:"1xhq8a"}]]};il.node;var ye=c(il);var ol={name:"send",size:24,node:[["path",{d:"M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z",key:"1ffxy3"}],["path",{d:"m21.854 2.147-10.94 10.939",key:"12cjpa"}]]};ol.node;var bt=c(ol);var nl={name:"shield-alert",size:24,node:[["path",{d:"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",key:"oel41y"}],["path",{d:"M12 8v4",key:"1got3b"}],["path",{d:"M12 16h.01",key:"1drbdi"}]]};nl.node;var Ia=c(nl);var rl={name:"shield-check",size:24,node:[["path",{d:"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",key:"oel41y"}],["path",{d:"m9 12 2 2 4-4",key:"dzmm74"}]]};rl.node;var Fe=c(rl);var sl={name:"shield-plus",size:24,node:[["path",{d:"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",key:"oel41y"}],["path",{d:"M9 12h6",key:"1c52cq"}],["path",{d:"M12 9v6",key:"199k2o"}]]};sl.node;var at=c(sl);var ll={name:"sparkles",size:24,node:[["path",{d:"M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z",key:"1s2grr"}],["path",{d:"M20 2v4",key:"1rf3ol"}],["path",{d:"M22 4h-4",key:"gwowj6"}],["circle",{cx:"4",cy:"20",r:"2",key:"6kqj1y"}]],aliases:["stars"]};ll.node;var ce=c(ll);var dl={name:"star",size:24,node:[["path",{d:"M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z",key:"r04s7s"}]]};dl.node;var Hi=c(dl);var ul={name:"sun",size:24,node:[["circle",{cx:"12",cy:"12",r:"4",key:"4exip2"}],["path",{d:"M12 2v2",key:"tus03m"}],["path",{d:"M12 20v2",key:"1lh1kg"}],["path",{d:"m4.93 4.93 1.41 1.41",key:"149t6j"}],["path",{d:"m17.66 17.66 1.41 1.41",key:"ptbguv"}],["path",{d:"M2 12h2",key:"1t8f8n"}],["path",{d:"M20 12h2",key:"1q8mjw"}],["path",{d:"m6.34 17.66-1.41 1.41",key:"1m8zz5"}],["path",{d:"m19.07 4.93-1.41 1.41",key:"1shlcs"}]]};ul.node;var Gi=c(ul);var cl={name:"target",size:24,node:[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["circle",{cx:"12",cy:"12",r:"6",key:"1vlfrh"}],["circle",{cx:"12",cy:"12",r:"2",key:"1c9p78"}]]};cl.node;var Wi=c(cl);var fl={name:"trash",size:24,node:[["path",{d:"M10 11v6",key:"nco0om"}],["path",{d:"M14 11v6",key:"outv1u"}],["path",{d:"M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6",key:"miytrc"}],["path",{d:"M3 6h18",key:"d0wm0j"}],["path",{d:"M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2",key:"e791ji"}]],aliases:["trash-2"]};fl.node;var La=c(fl);var pl={name:"undo-2",size:24,node:[["path",{d:"M9 14 4 9l5-5",key:"102s5s"}],["path",{d:"M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11",key:"f3b9sd"}]]};pl.node;var Vi=c(pl);var ml={name:"user-round",size:24,node:[["circle",{cx:"12",cy:"8",r:"5",key:"1hypcn"}],["path",{d:"M20 21a8 8 0 0 0-16 0",key:"rfgkzh"}]],aliases:["user-2"]};ml.node;var je=c(ml);var gl={name:"users",size:24,node:[["path",{d:"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2",key:"1yyitq"}],["path",{d:"M16 3.128a4 4 0 0 1 0 7.744",key:"16gr8j"}],["path",{d:"M22 21v-2a4 4 0 0 0-3-3.87",key:"kshegd"}],["circle",{cx:"9",cy:"7",r:"4",key:"nufk8"}]]};gl.node;var ka=c(gl);var xl={name:"video",size:24,node:[["path",{d:"m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5",key:"ftymec"}],["rect",{x:"2",y:"6",width:"14",height:"12",rx:"2",key:"158x01"}]]};xl.node;var ji=c(xl);var hl={name:"volume-2",size:24,node:[["path",{d:"M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z",key:"uqj9uw"}],["path",{d:"M16 9a5 5 0 0 1 0 6",key:"1q6k2b"}],["path",{d:"M19.364 18.364a9 9 0 0 0 0-12.728",key:"ijwkga"}]]};hl.node;var Xi=c(hl);var bl={name:"x",size:24,node:[["path",{d:"M18 6 6 18",key:"1bl5f8"}],["path",{d:"m6 6 12 12",key:"d8bk6v"}]]};bl.node;var Je=c(bl);var vl="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA4ODQgODM2IiByb2xlPSJpbWciIGFyaWEtbGFiZWxsZWRieT0idGl0bGUgZGVzYyI+Cjx0aXRsZSBpZD0idGl0bGUiPuS7iuWkqeS4jeWKoOePrUFJIOagh+W/l++8iOW9qeiJsu+8iTwvdGl0bGU+CjxkZXNjIGlkPSJkZXNjIj7mt7Hmtbflhpvok53lnIbnjq/kuI7igJzkuI3igJ3lrZfvvIzlj6DliqDmqZnoibLkuIrljYfnrq3lpLTjgII8L2Rlc2M+CjxwYXRoIGQ9Ik0gMjAxIDIxNiBMIDIwMSAyODAgTCAyMDIgMjgxIEwgMzcyIDI4MSBMIDM3MyAyODMgTCAzNTIgMzEyIEwgMzM2IDMzMiBMIDI4MiAzOTIgTCAyODAgMzkzIEwgMjYxIDQxNCBMIDI1OSA0MTUgTCAyMjYgNDQ5IEwgMTg1IDQ4OCBMIDE0NyA1MjIgTCAyNDkgNTIyIEwgMjc2IDUwMCBMIDMwMyA0NzUgTCAzMzYgNDQyIEwgMzc2IDM5OSBMIDM3NyA0MDAgTCAzNzcgNjEwIEwgMzc4IDYxMSBMIDQ0OCA2MTEgTCA0NDggMzk0IEwgNDQ5IDM5MyBMIDQ3NyA0MTkgTCA1MzUgNDc4IEwgNTgzIDUzNCBMIDU4NiA1MzMgTCA2MjEgNTA0IEwgNjQ1IDQ4NiBMIDU4NCA0MjEgTCA1MjggMzY3IEwgNTI3IDM2NSBMIDUwMSAzNDEgTCA0OTYgMzM4IEwgNDM5IDMzNyBMIDQzOCAzMzYgTCA0MzAgMzM2IEwgNDI5IDMzNSBMIDQ2OSAyODEgTCA2MzUgMjgxIEwgNjM1IDIxNSBMIDIwMiAyMTUgWiBNIDQ5MiA5IEwgNDg1IDkgTCA0ODQgOCBMIDQ3MCA3IEwgNDY5IDYgTCA0NTggNiBMIDQ1NyA1IEwgNDE1IDQgTCA0MTQgNSBMIDM5MyA1IEwgMzkyIDYgTCAzNzIgNyBMIDM3MSA4IEwgMzU5IDkgTCAzNTggMTAgTCAzNTMgMTAgTCAzNTIgMTEgTCAzNDcgMTEgTCAzNDYgMTIgTCAzMzIgMTQgTCAzMzEgMTUgTCAzMDggMjAgTCAzMDEgMjMgTCAyOTggMjMgTCAyODAgMjkgTCAyNzcgMzEgTCAyNzIgMzIgTCAyNTIgNDEgTCAyNTAgNDEgTCAyMTYgNTggTCAyMDkgNjMgTCAxOTkgNjggTCAxNzcgODMgTCAxNDggMTA2IEwgMTE0IDEzOSBMIDg4IDE3MCBMIDY0IDIwNSBMIDU0IDIyNCBMIDUyIDIyNiBMIDQwIDI1MCBMIDQwIDI1MiBMIDMyIDI2OSBMIDE5IDMwOCBMIDE5IDMxMSBMIDE0IDMyOCBMIDExIDM0NyBMIDEwIDM0OCBMIDggMzY4IEwgNyAzNjkgTCA3IDM3NyBMIDYgMzc4IEwgNiAzODggTCA1IDM4OSBMIDUgNDA1IEwgNCA0MDYgTCA0IDQzMiBMIDUgNDMzIEwgNCA0MzUgTCA1IDQzNiBMIDUgNDUzIEwgNiA0NTQgTCA3IDQ3NSBMIDggNDc2IEwgOCA0ODIgTCA5IDQ4MyBMIDkgNDg5IEwgMTAgNDkwIEwgMTIgNTA1IEwgMTQgNTEwIEwgMTYgNTIyIEwgMjAgNTMzIEwgMjAgNTM2IEwgMjcgNTU3IEwgMzYgNTc3IEwgMzYgNTc5IEwgNDggNjAzIEwgNzUgNjQ2IEwgOTkgNjc3IEwgMTI3IDcwNyBMIDE1NSA3MzIgTCAxOTcgNzYyIEwgMjM1IDc4MyBMIDIzNyA3ODMgTCAyNDYgNzg4IEwgMjQ4IDc4OCBMIDI1NSA3OTIgTCAyNTcgNzkyIEwgMjcwIDc5OCBMIDMwNCA4MDkgTCAzMTEgODEwIEwgMzIzIDgxNCBMIDM0MiA4MTcgTCAzNDMgODE4IEwgMzU1IDgxOSBMIDM2MiA4MjEgTCAzNzcgODIyIEwgMzM5IDc5MSBMIDMyMCA3NzMgTCAyNjIgNzEyIEwgMjQxIDcwMSBMIDIxMyA2ODIgTCAxODkgNjYyIEwgMTYyIDYzNCBMIDEzOSA2MDUgTCAxMTggNTcxIEwgOTkgNTI5IEwgOTYgNTE4IEwgOTQgNTE1IEwgOTQgNTEyIEwgOTIgNTA4IEwgOTIgNTA1IEwgOTAgNTAxIEwgOTAgNDk4IEwgODYgNDg1IEwgODQgNDcwIEwgODMgNDY5IEwgODMgNDY0IEwgODIgNDYzIEwgODEgNDQ2IEwgODAgNDQ1IEwgODAgNDMyIEwgNzkgNDMxIEwgODAgMzkwIEwgODEgMzg5IEwgODEgMzgxIEwgODIgMzgwIEwgODMgMzY3IEwgODQgMzY2IEwgODYgMzUyIEwgODggMzQ3IEwgODggMzQzIEwgOTAgMzM5IEwgOTEgMzMyIEwgMTAwIDMwNCBMIDEwOCAyODcgTCAxMDggMjg1IEwgMTIyIDI1NyBMIDEzNiAyMzQgTCAxNTEgMjEzIEwgMTY1IDE5NiBMIDE5NCAxNjcgTCAyMjYgMTQyIEwgMjU3IDEyMyBMIDI5OSAxMDQgTCAzMTMgMTAwIEwgMzE2IDk4IEwgMzE5IDk4IEwgMzI2IDk1IEwgMzI5IDk1IEwgMzMzIDkzIEwgMzM2IDkzIEwgMzQ5IDg5IEwgMzY0IDg3IEwgMzY1IDg2IEwgMzcwIDg2IEwgMzcxIDg1IEwgMzc2IDg1IEwgMzc3IDg0IEwgMzk0IDgzIEwgMzk1IDgyIEwgNDM1IDgxIEwgNDM2IDgyIEwgNDUzIDgyIEwgNDU0IDgzIEwgNDYzIDgzIEwgNDY0IDg0IEwgNDc4IDg1IEwgNDc5IDg2IEwgNDg0IDg2IEwgNDg1IDg3IEwgNDg5IDg3IEwgNDkwIDg4IEwgNDk0IDg4IEwgNDk1IDg5IEwgNDk5IDg5IEwgNTAwIDkwIEwgNTE1IDkzIEwgNTQzIDEwMiBMIDU0NiAxMDQgTCA1NjMgMTEwIEwgNjA1IDEzMiBMIDYxNiAxNDAgTCA2MjIgMTQzIEwgNjQyIDE1OCBMIDY1NyAxNzEgTCA2ODIgMTk2IEwgNjk0IDIxMCBMIDcxNCAyMzggTCA3MjMgMjUzIEwgNzI2IDI2MCBMIDcyOCAyNjIgTCA3MzYgMjc4IEwgNzM2IDI4MCBMIDc0MCAyODcgTCA3NDAgMjg5IEwgNzQ2IDMwMiBMIDc0NyAzMDcgTCA3NDkgMzEwIEwgNzQ5IDMxMyBMIDc1OCAzNDAgTCA3NTggMzQzIEwgNzYyIDM1NiBMIDc2MiAzNjAgTCA3OTQgMzUwIEwgNzk3IDM0OCBMIDgwMCAzNDggTCA4MjQgMzM5IEwgODMwIDMzOCBMIDgzNiAzMzUgTCA4MzUgMzM0IEwgODM1IDMzMCBMIDgzNCAzMjkgTCA4MzEgMzE0IEwgODI3IDMwMyBMIDgyNyAzMDAgTCA4MTcgMjcxIEwgODA4IDI1MSBMIDgwOCAyNDkgTCA3ODggMjEwIEwgNzc4IDE5NSBMIDc3NyAxOTIgTCA3NzQgMTg5IEwgNzczIDE4NiBMIDc1MSAxNTcgTCA3MzggMTQyIEwgNzExIDExNSBMIDY5NSAxMDEgTCA2NjkgODEgTCA2NDAgNjIgTCA2MDAgNDEgTCA1OTggNDEgTCA1NzYgMzEgTCA1NjggMjkgTCA1NjUgMjcgTCA1NTMgMjMgTCA1NTAgMjMgTCA1NDYgMjEgTCA1NDMgMjEgTCA1MzkgMTkgTCA1MzYgMTkgTCA1MjMgMTUgTCA1MTkgMTUgTCA1MTggMTQgTCA1MTQgMTQgTCA1MTMgMTMgTCA1MDkgMTMgTCA1MDMgMTEgTCA0OTggMTEgWiIgZmlsbD0iIzA1MUQ0MyIgZmlsbC1ydWxlPSJldmVub2RkIi8+CjxwYXRoIGQ9Ik0gODc5IDM4NCBMIDg3NyAzODIgTCA4NzMgMzg0IEwgODY5IDM4NCBMIDg1NiAzODggTCA4NDMgMzkwIEwgODM5IDM5MiBMIDgzNSAzOTIgTCA4MjIgMzk2IEwgODE4IDM5NiBMIDgxNCAzOTggTCA4MDkgMzk4IEwgODA1IDQwMCBMIDc5MiA0MDIgTCA3ODggNDA0IEwgNzg0IDQwNCBMIDc3MiA0MDggTCA3NjcgNDA4IEwgNzYzIDQxMCBMIDc1MCA0MTIgTCA3NDYgNDE0IEwgNzMzIDQxNiBMIDcyOSA0MTggTCA3MjUgNDE4IEwgNzI0IDQxOSBMIDY5MyA0MjYgTCA2OTIgNDI3IEwgNjkzIDQzMCBMIDcwNiA0MzcgTCA3MTEgNDQxIEwgNzE2IDQ0MyBMIDcyMSA0NDcgTCA3MjYgNDQ5IEwgNzMxIDQ1MyBMIDczNiA0NTUgTCA3NDEgNDU5IEwgNzM1IDQ2NCBMIDczMiA0NjggTCA3MTUgNDgyIEwgNzA4IDQ5MCBMIDY5MyA1MDIgTCA2ODggNTA4IEwgNjgxIDUxMyBMIDY3MSA1MjIgTCA2NjggNTI2IEwgNjYyIDUzMCBMIDY2MSA1MzIgTCA2NTEgNTQwIEwgNjQ4IDU0NCBMIDYxMSA1NzYgTCA2MDYgNTgyIEwgNTkxIDU5NCBMIDU4NiA2MDAgTCA1NjkgNjE0IEwgNTY2IDYxOCBMIDU0NyA2MzQgTCA1NDQgNjM4IEwgNTA1IDY3MiBMIDUwMiA2NzYgTCA0OTQgNjgyIEwgNDgzIDY5MiBMIDQ3OCA2OTggTCA0NzAgNzA0IEwgNDUwIDcyMyBMIDQ0NSA3MjAgTCA0NDIgNzE2IEwgNDIzIDcwMCBMIDQyMiA2OTggTCA0MDEgNjgwIEwgMzk2IDY3NCBMIDM3NyA2NTggTCAzNzYgNjU2IEwgMzU4IDY0MCBMIDM1MyA2NDMgTCAzNDUgNjUwIEwgMzQyIDY1NCBMIDMyNyA2NjYgTCAzMjQgNjcwIEwgMzA5IDY4MiBMIDMwOSA2ODMgTCAzMDMgNjg4IEwgMzA0IDY5MSBMIDM3OCA3NjEgTCAzOTUgNzc5IEwgNDQyIDgyMyBMIDQ0OSA4MzEgTCA0NTEgODMxIEwgNDU4IDgyNSBMIDQ1OSA4MjMgTCA0NzYgODA5IEwgNDc5IDgwNSBMIDUxNCA3NzUgTCA1MTcgNzcxIEwgNTMyIDc1OSBMIDUzNSA3NTUgTCA1NzAgNzI1IEwgNTczIDcyMSBMIDU4MCA3MTYgTCA2MDkgNjg5IEwgNjI2IDY3NSBMIDYyOSA2NzEgTCA2NDQgNjU5IEwgNjQ0IDY1OCBMIDY1NiA2NDcgTCA2NjQgNjQxIEwgNjY3IDYzNyBMIDY3NCA2MzIgTCA2ODQgNjIzIEwgNjg1IDYyMSBMIDY5MyA2MTUgTCA3MDMgNjA1IEwgNzM4IDU3NSBMIDc0MSA1NzEgTCA3NzQgNTQzIEwgNzc5IDUzNyBMIDc4NSA1MzMgTCA4MDQgNTE1IEwgODIzIDU0MCBMIDgyNSA1NDQgTCA4MjkgNTQ4IEwgODMxIDU1MiBMIDgzNSA1NTYgTCA4MzcgNTYwIEwgODQwIDU2MyBMIDg0MiA1NjMgTCA4NDQgNTU4IEwgODQ0IDU1MiBMIDg0NiA1NDcgTCA4NDYgNTQyIEwgODQ4IDUzNyBMIDg0OCA1MzIgTCA4NTAgNTI3IEwgODUwIDUyMiBMIDg1MiA1MTcgTCA4NTIgNTEyIEwgODU0IDUwNyBMIDg1NiA0OTIgTCA4NTggNDg4IEwgODU4IDQ4MyBMIDg2MCA0NzggTCA4NjIgNDY0IEwgODY0IDQ1OSBMIDg2NCA0NTQgTCA4NjYgNDQ5IEwgODY2IDQ0NCBMIDg2OCA0MzkgTCA4NjggNDM0IEwgODcwIDQyOSBMIDg3MCA0MjQgTCA4NzIgNDE5IEwgODcyIDQxNCBMIDg3NCA0MTAgTCA4NzQgNDA1IEwgODc2IDQwMCBMIDg3NiAzOTYgTCA4NzcgMzk1IEwgODc3IDM5MSBaIiBmaWxsPSIjRkY2NDAwIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiLz4KPC9zdmc+";var ie=require("react");var yl=require("react"),Nl=require("react/jsx-runtime"),Il={pathname:"/workbench/control",search:"",hash:"",state:null,key:"initial"},qa=Il,Po=0,In=new Set,Ln=null;function Ll(){for(let e of[...In])e()}function xc(e){return In.add(e),()=>{In.delete(e)}}function wl(){return qa}function kn(e){Ln=e}function kl(){qa=Il,Ln=null,Po=0,Ll()}function hc(e){if(typeof e=="string"){let a=e.indexOf("#"),t=a>=0?e.slice(a):"",i=a>=0?e.slice(0,a):e,o=i.indexOf("?"),n=o>=0?i.slice(0,o):i,l=o>=0?i.slice(o):"";return{pathname:n||qa.pathname,search:l,hash:t,state:null,key:`route-${++Po}`}}if(e!==null&&typeof e=="object"){let a=e;return{pathname:a.pathname??qa.pathname,search:a.search??"",hash:a.hash??"",state:a.state??null,key:`route-${++Po}`}}return{...qa,key:`route-${++Po}`}}function Cl(){return(0,yl.useSyncExternalStore)(xc,wl,wl)}function Sl(){return!0}function Ki(){return(e,a)=>{let t=hc(e);t.pathname===qa.pathname&&t.search===qa.search&&t.hash===qa.hash||(qa=t,Ll())}}function Cn({to:e,replace:a,children:t,onClick:i,...o}){let n=Ki(),u=e!==null&&typeof e=="object"?e:null,w=u?.search??(typeof e=="string"&&e.includes("?")?e.slice(e.indexOf("?")):""),C=typeof e=="string"&&w==="",b=C?"#no996-workbench":`${u?.pathname??(typeof e=="string"?e.split("?")[0]:"/workbench/control")}${w}`;function k(N){if(i?.(N),!(N.defaultPrevented||N.button!==0||N.metaKey||N.ctrlKey||N.shiftKey||N.altKey)){if(N.preventDefault(),C){Ln?.();return}n(e)}}return(0,Nl.jsx)("a",{...o,href:b,onClick:k,children:t})}var Ml=require("react"),Ao=!1,Sn=null,Mo=null,Nn=new Set;function Do(){for(let e of[...Nn])e()}function bc(e){return Nn.add(e),()=>{Nn.delete(e)}}function Pl(){return Ao}function Dl(e){Ao!==e&&(Ao=e,Do())}function Al(e){return Mo?.(),Ao=e.dark,Sn=e.setMode,Mo=e.subscribe(Do),Do(),()=>{Mo?.(),Mo=null,Sn=null,Do()}}function Tl(){return{dark:(0,Ml.useSyncExternalStore)(bc,Pl,Pl),setMode:a=>{Sn?.(a)}}}var vc="control",vt="/workbench/control",Pn=[{id:"home",label:"总控台",description:"指挥、任务与复核"},{id:"agents",label:"智能体",description:"岗位与团队协作"},{id:"tools",label:"工具",description:"内容、电商与音视频"},{id:"projects",label:"项目",description:"任务、交付与审核"}],wc=[["control","home","平面指挥","组织协作、任务分配、复核和退回。"],["space","home","3D 空间","按工作空间查看场景与岗位占位。"],["group","agents","团队沟通","项目群聊、岗位交接、附件与人工复核。"],["team","agents","我的团队","团队与成员信息；岗位预设和实际成员分开。"],["roles","agents","岗位预设","复用工作方法，不自动创建运行会话。"],["architecture","agents","编辑架构","示例协作图支持新增和调整岗位关系。"],["projects","projects","我的项目","项目关联工作区、任务、交付与参考资料。"],["tasks","projects","我的任务","当前空间的任务列表与阶段摘要。"],["review","home","待我审核","业务成果复核，区别于原生工具授权审批。"],["persona","tools","人设账号卡","填写创作者定位、表达风格与边界。"],["archive","tools","人设档案","查看和编辑一份人设的完整内容。"],["product-hub","tools","产品中心","维护产品基础信息、卖点和母文档。"],["position","tools","产品定位","梳理核心人群、场景和差异点。"],["titles","tools","爆款标题","围绕主题探索不同标题切入角度。"],["video-script","tools","视频脚本","按镜头整理短视频脚本与节奏。"],["live-script","tools","直播脚本","编排直播段落、要点与互动提示。"],["xiaohongshu","tools","小红书工坊","图文笔记的正文、图片和发布前检查。"],["wechat-article","tools","公众号工坊","长文编辑、排版与审稿。"],["panels","tools","我的面板","把做事方法保存成可复用的工作模板。"],["product-images","tools","产品细节图","规划白底主图、口感细节与场景图。"],["posters","tools","模板海报","调整海报模板、标题、尺寸和主视觉。"],["poster-remake","tools","海报复刻","参考已授权构图，替换产品与文案。"],["detail-page","tools","电商详情页","从资料到分屏内容和视觉预览。"],["moments","tools","朋友圈运营","安排一周发圈主题与内容草稿。"],["voice","tools","配音工坊","稿纸编辑、音色选择与参数试听。"],["digital-human","tools","数字人","组织口播形象、声音与分段画面。"],["extension","tools","采集与素材","查看采集插件状态、权限与安装说明。"]];function yc(e){let[a,t,i,o]=e;return{id:a,group:t,label:i,description:o,migrated:!1,requiredCapabilities:["page.read","reference.preview","draft.local"],previewNotice:"布局已接入，业务组件尚未迁移；此处不提交任务或调用模型。"}}var ma=wc.map(yc);if(ma.length!==27||new Set(ma.map(e=>e.id)).size!==27)throw new Error("超级工作台预览资产必须包含 27 个唯一视图");function Qi(e){let a=ma.find(t=>t.id===e);if(!a)throw new Error(`未知的超级工作台页面：${e}`);return a}function Mn(e){return ma.filter(a=>a.group===e)}function zl(e){let t=new URLSearchParams(e.startsWith("?")?e:`?${e}`).get("swb");return t===null?null:!t||t==="1"?vc:ma.some(i=>i.id===t)?t:null}function Ft(e){return`?${new URLSearchParams({swb:e}).toString()}`}var tt={spaces:[{id:"sample-space-a",label:"内容工作室（示例空间）",state:"ready",sample:!0},{id:"sample-space-b",label:"新店铺（示例空间）",state:"stopped",sample:!0}],workspaces:[{ref:"sample-workspace-a",spaceId:"sample-space-a",label:"新品上市（示例工作区）",sample:!0},{ref:"sample-workspace-b",spaceId:"sample-space-b",label:"店铺筹备（示例工作区）",sample:!0}],sessions:[]};var Rl={home:"首页",agents:"智能体",tools:"工具",projects:"项目"};function To(e){return Number.isFinite(e)?Math.round(Math.min(315,Math.max(174,e))):211}function El(e,a,t=12){switch(a){case"ArrowLeft":return To(e-t);case"ArrowRight":return To(e+t);case"Home":return 174;case"End":return 315;default:return null}}function Bl(e){return e!=="home"}var Ic={ready:{tone:"ok",label:"就绪 · 示例",shortLabel:"就绪"},stopped:{tone:"idle",label:"未启动 · 示例",shortLabel:"未启动"},starting:{tone:"busy",label:"启动中 · 示例",shortLabel:"启动中"},draining:{tone:"busy",label:"收尾中 · 示例",shortLabel:"收尾中"},error:{tone:"error",label:"启动失败 · 示例",shortLabel:"启动失败"}};function zo(e){return Ic[e]}var Ut=["page.read","reference.preview","draft.local","space.read","workspace.read"];function qt(...e){return e}function Lc(e){let a=e.superPages??e.default;return a?Array.isArray(a)?a:[a]:[]}function Ro(e){let a=new Set(ma.map(o=>o.id)),t=new Map,i=[];for(let[o,n]of Object.entries(e)){if(!n||typeof n!="object"){i.push(`${o}: 注册模块必须导出页面数组`);continue}let l=Lc(n);if(l.length===0){i.push(`${o}: 未导出 superPages 或默认页面数组`);continue}for(let u of l){if(!u||typeof u!="object"||typeof u.pageId!="string"){i.push(`${o}: 页面注册缺少 pageId`);continue}if(!a.has(u.pageId)){i.push(`${o}: 未知页面 ${u.pageId}`);continue}let w=u.component;if(!(typeof w=="function"||typeof w=="object"&&w!==null)){i.push(`${o}: 页面 ${u.pageId} 缺少可渲染的 component`);continue}if(t.has(u.pageId)){i.push(`${o}: 页面 ${u.pageId} 被重复注册，已忽略后一项`);continue}t.set(u.pageId,u)}}return{byPageId:t,issues:i}}function kc(e,a,t=Ut){let i=new Set(t);return[...new Set([...e.requiredCapabilities,...a?.requiredCapabilities??[]])].filter(n=>!i.has(n))}function Ol(e,a,t=Ut){let i=a.byPageId.get(e.id)??null;if(!i)return{kind:"placeholder"};let o=kc(e,i,t);return o.length>0?{kind:"missing-capabilities",registration:i,missing:o}:{kind:"registered",registration:i}}var $a=require("react");var Fl=[{id:"control",label:"平面指挥"},{id:"space",label:"3D 空间"},{id:"group",label:"团队沟通"},{id:"team",label:"我的团队"}],Yi={lead:{id:"lead",color:"#d5682c",role:"AI总管",name:"乔木",sub:"调度与交办",pal:{h:"#593827",s:"#ffd6ae",e:"#33211a",m:"#c9785e",c:"#d5682c",w:"#fff1e2",a:"#ffd27d"},rows:["....hhhh....","..hhhhhhhh..",".hhhhhhhhhh.",".hhhssssshh.",".hhsssssshh.","..ssessess..","..sssmmsss..","...ssssss...","....ssss....","..cccccccc..",".cccwwwwccc.",".ccwwaawwcc."]},product:{id:"product",color:"#21867d",role:"产品营销策划专家",name:"林夏",sub:"卖点与场景",pal:{h:"#493326",g:"#2f5350",s:"#ffd6ae",e:"#33211a",m:"#c9785e",c:"#21867d",w:"#eafff8"},rows:["....hhhh....","..hhhhhhhh..",".hhhhhhhhhh.",".hhhhssshhh.",".hhsssssshh.",".hggeggeggh.",".hhsssssshh.",".hhssmmsshh.",".hh.ssss.hh.","..cccccccc..",".cccccccccc.",".ccccwwcccc."]},writer:{id:"writer",color:"#5476bd",role:"内容创作",name:"阿言",sub:"文案与脚本",pal:{a:"#8fb8f5",h:"#352d42",s:"#ffd6ae",e:"#2c2438",m:"#c9785e",c:"#5476bd"},rows:["...aaaaaa...","..aaaaaaaa..",".aaaaaaaaaa.",".aaahhhhhhh.",".hhsssssshh.","..ssessess..","..sssmmsss..","...ssssss...","....ssss....","..cccccccc..",".cccccccccc.",".cccaaaaccc."]},designer:{id:"designer",color:"#ae5788",role:"视觉设计",name:"小满",sub:"海报与主视觉",pal:{a:"#d982b6",h:"#5c3047",s:"#ffd6ae",e:"#3a2233",m:"#c9785e",c:"#ae5788",w:"#ffe2f0"},rows:["....aaaa....","..aaaaaaa...",".aaaaaaaaa..",".hhhsssshh..",".hhsssssshh.","..ssessess..","..sssmmsss..","..hssssssh..","..hssssssh..","..cccccccc..",".cccccccccc.",".ccccwwcccc."]},commerce:{id:"commerce",color:"#ac7225",role:"电商转化",name:"陆川",sub:"详情页与分屏",pal:{h:"#4a3222",H:"#77533a",s:"#ffd6ae",e:"#33231a",m:"#c9785e",c:"#ac7225",a:"#ffd27d",w:"#fff0da"},rows:["...hhhhhh...","..hhhhhhhh..",".hhhHhhhhhh.",".hhhssssshh.",".hhsssssshh.","..ssessess..","..sssmmsss..","...ssssss...","....ssss....","..cccaaccc..",".cccccccccc.",".ccccwaawcc."]},sales:{id:"sales",color:"#23839d",role:"私域销售",name:"苏禾",sub:"社群问答",pal:{h:"#2c3f50",s:"#ffd9b5",e:"#22313e",m:"#c9785e",c:"#23839d",a:"#ffd27d"},rows:["...hhhhhh...","..hhhhhhhh..",".hhhhhhhhhh.",".hhhssssshh.",".hhsssssshhh","a.ssessess.h","a.sssmmsss.h","..sssssssshh","...ssssss.hh","..cccccccchh",".ccccccccchh",".cccccccccc."]},reviewer:{id:"reviewer",color:"#8064b9",role:"内容合规审核",name:"方舟",sub:"事实与用语",pal:{h:"#bdb2d8",g:"#3c2e5b",s:"#ffe0c4",e:"#2f2545",m:"#c9785e",c:"#8064b9",a:"#ffd27d"},rows:[".....hh.....","....hhhh....","..hhhhhhhh..",".hhhhhhhhhh.",".hhsssssshh.",".hggeggeggh.",".hhssmmsshh.","..hssssssh..","...ssssss...","..cccccccc..",".ccccaacccc.",".cccccccccc."]},me:{id:"me",color:"#e0713a",role:"我",name:"我",sub:"本人",pal:{h:"#5b3a2a",s:"#ffd6ae",e:"#33221a",m:"#c9785e",c:"#c9673a",w:"#ffe9d9"},rows:["....hhhh....","..hhhhhhhh..",".hhhhhhhhhh.",".hhhhssshhh.",".hhsssssshh.","..ssessess..","..sssmmsss..","...ssssss...","....ssss....","..cccccccc..",".cccccccccc.",".cccwwwwccc."]},ops:{id:"ops",color:"#d5682c",role:"运营策划",name:"周予",sub:"选题与投放节奏",pal:{h:"#2f3a4a",s:"#ffd6ae",e:"#1f2630",m:"#c9785e",c:"#d5682c",w:"#fff1e2",a:"#ffd27d"},rows:["....hhhh....","..hhhhhhhh..",".hhhhhhhhhh.",".hhhssssshh.",".hhsssssshh.","..ssessess..","..sssmmsss..","...ssssss...","....ssss....","..cccccccc..",".cccwwwwccc.",".ccwwaawwcc."]},data:{id:"data",color:"#3f6fb5",role:"数据分析",name:"沈知",sub:"复盘与转化",pal:{h:"#493326",g:"#3b6a9c",s:"#ffd6ae",e:"#33211a",m:"#c9785e",c:"#3f6fb5",w:"#eaf4ff"},rows:["....hhhh....","..hhhhhhhh..",".hhhhhhhhhh.",".hhhhssshhh.",".hhsssssshh.",".hggeggeggh.",".hhsssssshh.",".hhssmmsshh.",".hh.ssss.hh.","..cccccccc..",".cccccccccc.",".ccccwwcccc."]}};function it(e){return Yi[e]??Yi.me}var Zi=[{id:"group",label:"项目群聊",sub:"全员接活 · 8 人",avatar:"group"},{id:"lead",label:"AI总管",sub:"乔木 · 调度与交办",avatar:"lead"},{id:"product",label:"产品营销策划专家",sub:"林夏 · 卖点与场景",avatar:"product"},{id:"writer",label:"内容创作",sub:"阿言 · 文案与脚本",avatar:"writer"},{id:"designer",label:"视觉设计",sub:"小满 · 海报与主视觉",avatar:"designer"},{id:"commerce",label:"电商转化",sub:"陆川 · 详情页与分屏",avatar:"commerce"},{id:"sales",label:"私域销售",sub:"苏禾 · 社群问答",avatar:"sales"},{id:"reviewer",label:"内容合规审核",sub:"方舟 · 事实与用语",avatar:"reviewer"}],Ul=[{id:"g-01",from:"lead",to:"me",time:"09:56",text:"今天青柚气泡水上新的物料由你汇总，请在 17:00 前对照清单确认。",file:{name:"上新物料清单.md",meta:"示例附件 · 6 KB"}},{id:"g-02",from:"lead",to:"product",time:"10:02",text:"请结合产品母文档、目标用户和消费场景提炼卖点，给四条业务线共用。"},{id:"g-03",from:"product",to:"writer",time:"10:08",text:"卖点整理好了。请围绕午后、通勤、朋友聚会，各写一条朋友圈。",file:{name:"产品卖点清单.md",meta:"示例附件 · 18 KB"}},{id:"g-04",from:"product",to:"designer",time:"10:09",text:"这份清单也给你一份，海报重点突出青柚和细密气泡。",file:{name:"产品卖点清单.md",meta:"示例附件 · 18 KB"}},{id:"g-05",from:"writer",to:"reviewer",time:"10:24",text:"三条朋友圈文案已经写好，请帮我审核。",file:{name:"朋友圈文案 · 3 条.md",meta:"示例附件 · 4 KB"}},{id:"g-06",from:"reviewer",to:"writer",time:"10:31",text:"第二条「消除所有疲劳」缺乏依据，建议改成具体的口感描述。",file:{name:"文案审核意见.md",meta:"示例附件 · 3 KB"}},{id:"g-07",from:"designer",to:"reviewer",time:"10:38",text:"上新海报排版稿已完成，请核对主视觉和标题。",file:{name:"新品上市海报.png",meta:"示例附件 · 2.8 MB"}},{id:"g-08",from:"commerce",to:"reviewer",time:"10:40",text:"详情页已拆成三屏，请核对产品规格与描述。",file:{name:"商品详情页 · 三屏稿.md",meta:"示例附件 · 12 KB"}},{id:"g-09",from:"sales",to:"reviewer",time:"10:45",text:"社群问答已整理，请检查有没有不当承诺。",file:{name:"私域产品问答.md",meta:"示例附件 · 9 KB"}},{id:"g-10",from:"reviewer",to:"me",time:"10:52",text:"合规复核已完成：第 2、4 条已退回修改，其余可进入汇总确认。"}],ql=["总管派活","策划提炼卖点","四条业务线产出","合规逐项复核","总管汇总交付"],Dn=[{label:"@总管",mention:"AI总管"},{label:"@产品策划",mention:"产品营销策划专家"},{label:"@内容创作",mention:"内容创作"},{label:"@视觉设计",mention:"视觉设计"},{label:"@电商转化",mention:"电商转化"},{label:"@私域销售",mention:"私域销售"},{label:"@合规审核",mention:"内容合规审核"}],An="青柚气泡水上新_项目简报.pdf",Eo=[{id:"lead",avatar:"lead",role:"AI总管",name:"乔木",sub:"调度与交办",duty:"任务拆分、指派与进度复核",responsibilities:["把需求拆成可交付的任务","按岗位分派并跟进每一次交接","汇总成果并提示待人工确认的事项"],relatedPresetIds:[]},{id:"product",avatar:"product",role:"产品营销策划专家",name:"林夏",sub:"卖点与场景",duty:"产品定位与选题",responsibilities:["阅读产品资料与用户场景","提炼有依据的卖点","为内容和设计准备卖点清单"],relatedPresetIds:["ops"]},{id:"writer",avatar:"writer",role:"内容创作",name:"阿言",sub:"文案与脚本",duty:"小红书笔记、公众号与脚本",responsibilities:["按渠道撰写文案与脚本","保留资料来源与用词边界","送审前自检并附带修改说明"],relatedPresetIds:["ops","video"]},{id:"designer",avatar:"designer",role:"视觉设计",name:"小满",sub:"海报与主视觉",duty:"商品主图和上市海报",responsibilities:["把卖点转成主视觉","输出海报与主图版式","配合品牌与商品审核回改"],relatedPresetIds:["visual"]},{id:"commerce",avatar:"commerce",role:"电商转化",name:"陆川",sub:"详情页与分屏",duty:"商品详情与卖点梳理",responsibilities:["组织详情页的信息层级","校对规格与卖点表达","跟进审核意见并回改"],relatedPresetIds:["visual","goodsAudit"]},{id:"sales",avatar:"sales",role:"私域销售",name:"苏禾",sub:"社群问答",duty:"社群问答和朋友圈运营",responsibilities:["整理高频问题与参考回答","按人设口吻运营朋友圈","避免绝对化承诺并主动送审"],relatedPresetIds:["ops"]},{id:"reviewer",avatar:"reviewer",role:"内容合规审核",name:"方舟",sub:"事实与用语",duty:"文案与产品信息复核",responsibilities:["核对事实依据与表述边界","区分业务审核与工具权限","退回时写明原因与可执行建议"],relatedPresetIds:["brandAudit","goodsAudit"]}],_l="岗位预设用于选择工作方法，实际成员以运行会话为准；当前成员均为离线示例，未启动任何会话。",Ji=[{id:"ops",name:"运营策划",avatar:"ops",summary:"制定选题方向与投放节奏",duties:["拆解新品上市节奏与选题方向","安排内容投放与复盘节点","把需求对应到合适的执行岗位"],deliverables:["选题清单","投放节奏表"]},{id:"visual",name:"视觉设计",avatar:"designer",summary:"规划商品主图与场景",duties:["确定主图与海报的视觉方向","把卖点转成版式与场景提示","整理可复用的视觉规范"],deliverables:["主视觉稿","版式规范"]},{id:"video",name:"视频制作",avatar:"writer",summary:"脚本与分镜设计",duties:["拆分短视频结构与镜头","标注画面、字幕与节奏点","输出可拍摄或可生成的分镜"],deliverables:["分镜脚本","镜头清单"]},{id:"data",name:"数据分析",avatar:"data",summary:"复盘转化与销售表现",duties:["整理指标口径与对比周期","定位转化异常并给出假设","输出复盘建议与待验证项"],deliverables:["复盘摘要","指标看板"]},{id:"brandAudit",name:"品牌审核",avatar:"reviewer",summary:"校对品牌风格",duties:["检查用词与品牌口吻是否一致","核对版式、颜色与标识使用","给出可执行的修改意见"],deliverables:["品牌审核意见"]},{id:"goodsAudit",name:"商品审核",avatar:"commerce",summary:"核实产品事实",duties:["核对规格、成分与卖点依据","排查绝对化或未经证实的表述","标记需要回原岗位修改的条目"],deliverables:["商品审核意见"]}],$l="预设只决定工作方法，派活时再选择项目；不会自动创建成员、预设或会话（当前为离线示例）。",Hl=["role","audit"],Bo={width:1e3,height:560},Oo={commander:"总指挥",lead:"负责人",role:"岗位",audit:"业务审核",delivery:"交付确认"},_t={nodes:[{id:"commander",kind:"commander",label:"总大脑 · 总指挥",sub:"交办与汇总",hint:"点击发起指令，或把需求交给总管拆解；所有内容均为示例，不会发送或派出成员。",x:50,y:9},{id:"lead-content",kind:"lead",label:"内容负责人",sub:"内容方向与复核",hint:"统筹内容方向，连接策划、设计与品牌审核；示例负责人，不是已启动成员。",x:30,y:28},{id:"lead-commerce",kind:"lead",label:"电商负责人",sub:"转化与上架",hint:"统筹电商转化，连接视频、数据与商品审核；示例负责人，不是已启动成员。",x:70,y:28},{id:"role-ops",kind:"role",label:"运营策划",sub:"选题与投放节奏",hint:"制定选题方向与投放节奏；当前为岗位占位，未派出任务。",x:14,y:52,avatar:"ops"},{id:"role-visual",kind:"role",label:"视觉设计",sub:"商品主图与场景",hint:"规划商品主图与场景；当前为岗位占位，未派出任务。",x:38,y:52,avatar:"designer"},{id:"role-video",kind:"role",label:"视频制作",sub:"脚本与分镜设计",hint:"负责脚本与分镜设计；当前为岗位占位，未派出任务。",x:62,y:52,avatar:"writer"},{id:"role-data",kind:"role",label:"数据分析",sub:"复盘转化与销售表现",hint:"复盘转化与销售表现；当前为岗位占位，未派出任务。",x:86,y:52,avatar:"data"},{id:"audit-brand",kind:"audit",label:"品牌审核",sub:"校对品牌风格",hint:"业务审核：校对品牌风格与用词，区别于工具权限审批；当前不会改变真实审核状态。",x:30,y:73},{id:"audit-goods",kind:"audit",label:"商品审核",sub:"核实产品事实",hint:"业务审核：核实产品事实与规格，区别于工具权限审批；当前不会改变真实审核状态。",x:70,y:73},{id:"delivery",kind:"delivery",label:"确认交付",sub:"人工确认后归档",hint:"人工确认后才允许交付归档；当前仅示例，不会改变任何真实状态。",x:50,y:91}],edges:[{id:"e-01",from:"commander",to:"lead-content",kind:"report"},{id:"e-02",from:"commander",to:"lead-commerce",kind:"report"},{id:"e-03",from:"lead-content",to:"role-ops",kind:"report"},{id:"e-04",from:"lead-content",to:"role-visual",kind:"report"},{id:"e-05",from:"lead-commerce",to:"role-video",kind:"report"},{id:"e-06",from:"lead-commerce",to:"role-data",kind:"report"},{id:"e-07",from:"role-ops",to:"audit-brand",kind:"handoff"},{id:"e-08",from:"role-visual",to:"audit-brand",kind:"handoff"},{id:"e-09",from:"role-visual",to:"audit-goods",kind:"handoff"},{id:"e-10",from:"role-video",to:"audit-goods",kind:"handoff"},{id:"e-11",from:"role-data",to:"audit-goods",kind:"handoff"},{id:"e-12",from:"audit-brand",to:"delivery",kind:"handoff"},{id:"e-13",from:"audit-goods",to:"delivery",kind:"handoff"},{id:"e-14",from:"audit-goods",to:"role-data",kind:"return",label:"退回修改"}]},Gl="此页修改只保留在本页内存中，用于预览编辑交互；不会写入正式架构、不创建成员，返回平面指挥后恢复默认示例。",Tn=[{id:"qingyou",name:"青柚气泡水上新",subtitle:"上市海报和商品详情待审核",status:"review",statusLabel:"待审核",description:"新品上市物料进入人工复核阶段，海报与详情页分别由品牌审核、商品审核跟进。",nextStep:"等待人工确认第 2 版商品文案与海报主视觉。",materials:["产品卖点清单.md","品牌表达规范","新品审核清单"],relatedTaskIds:["task-poster","task-detail","task-qa","task-review"]},{id:"summer",name:"夏季社媒选题",subtitle:"备选主题整理中",status:"active",statusLabel:"整理中",description:"围绕午后、通勤与朋友聚会整理选题，尚未进入派发。",nextStep:"补齐三个场景的人群与内容切入点。",materials:["夏季选题池","人设与写作风格"],relatedTaskIds:[]},{id:"live",name:"直播间脚本梳理",subtitle:"已归档",status:"archived",statusLabel:"已归档",description:"直播分段、互动提示与口播要点已归档为示例资料。",nextStep:"归档只读，不参与当前任务列表。",materials:["直播间脚本 v2"],relatedTaskIds:[]}],zn="青柚气泡水上新",Wl="任务可以由多个岗位共同推进。",Fo=[{id:"task-poster",title:"核对新品上市海报",routeFrom:"视觉设计",routeTo:"品牌审核",status:"review",statusLabel:"待审核",summary:"核对主视觉用词、品牌色和标题信息，审核通过后再进入汇总交付。",note:"审核中仅展示示例状态，不会催促成员或发送真实提醒。",steps:[{label:"提交海报稿",state:"done"},{label:"品牌审核",state:"active"},{label:"汇总交付",state:"todo"}]},{id:"task-detail",title:"校对商品详情页",routeFrom:"电商转化",routeTo:"商品审核",status:"review",statusLabel:"待复核",summary:"按三屏结构核对规格、卖点依据与描述用词。",note:"复核意见只存在于示例数据中，不会写回原稿。",steps:[{label:"详情拆屏",state:"done"},{label:"商品审核",state:"active"},{label:"归档详情页",state:"todo"}]},{id:"task-qa",title:"修改私域产品问答",routeFrom:"内容合规审核",routeTo:"私域销售",status:"revise",statusLabel:"待修改",summary:"按审核意见修改绝对化表述后重新提交，重新提交会保留新版本。",note:"已退回原岗位；当前只展示退回示例，不会真的派发修改任务。",steps:[{label:"提交问答初稿",state:"done"},{label:"合规退回",state:"done"},{label:"原岗位回改中",state:"active"}]},{id:"task-review",title:"整理复盘数据",routeFrom:"数据分析",routeTo:"总指挥",status:"deliver",statusLabel:"待交付",summary:"汇总上市首周的转化与互动指标，准备交付给总指挥确认。",note:"等待交付只是示例阶段，不会创建真实运行记录或回执。",steps:[{label:"整理指标",state:"done"},{label:"等待交付",state:"active"},{label:"汇总归档",state:"todo"}]}],Vl="青柚气泡水上新 · 以下 3 项为待我复核的离线示例稿件。",Uo=[{id:"copy-2",title:"商品文案",kind:"文案",version:"文案第 2 版",fromRole:"内容创作",avatar:"writer",statusLabel:"待复核",excerptBefore:"青柚的微苦混着细密气泡。喝一口，",flagged:"消除所有疲劳",excerptAfter:"。",source:"团队沟通 · 文案审核意见.md（示例）",note:"「消除所有疲劳」缺乏依据，建议改成具体的口感描述。",suggestion:"改为「入口清爽，微苦回甘」，只描述可验证的口感。",history:["10:24 内容创作提交初稿","10:31 内容合规审核退回第二条","刚刚 修改后重新提交，等待确认"]},{id:"poster-1",title:"新品上市海报",kind:"海报",version:"主视觉第 1 版",fromRole:"视觉设计",avatar:"designer",statusLabel:"待复核",excerptBefore:"青柚气泡水上新，",flagged:"轻卡零负担",excerptAfter:"，午后给自己一点清爽。",source:"团队沟通 · 新品上市海报.png（示例）",note:"主视觉未标注「图片示意」，且「轻卡零负担」缺少检测依据。",suggestion:"补充「图片示意」说明，删除未经证实的负担描述，保留口感与场景表达。",history:["10:38 视觉设计提交排版稿","10:42 自动规则提示：疑似绝对化用语","等待人工复核"]},{id:"qa-3",title:"私域产品问答",kind:"问答",version:"问答第 3 版",fromRole:"私域销售",avatar:"sales",statusLabel:"待复核",excerptBefore:"关于饮用建议：青柚气泡水口感清爽，",flagged:"所有人都能喝",excerptAfter:"，请放心推荐。",source:"团队沟通 · 私域产品问答.md（示例）",note:"绝对化表述，未提醒特殊人群按产品标签选择。",suggestion:"改为「多数人可日常饮用，特殊人群请按产品标签选择」。",history:["10:45 私域销售提交问答稿","10:47 送审来源：社群问答整理","等待人工复核"]}],jl="业务审核只针对内容成果，区别于工具权限审批；当前仅离线示例，退回或通过都不会写回原稿、通知成员或改变真实审核状态。";function Kl(e){let a=it(e),t=[];for(let i=0;i<a.rows.length;i++){let o=a.rows[i]??"",n=0;for(;n<o.length;){let l=o[n];if(l==="."||l===" "){n++;continue}let u=1;for(;n+u<o.length&&o[n+u]===l;)u++;t.push({x:n,y:i,w:u,h:1,fill:a.pal[l]??a.color}),n+=u}}return t}function $t(e,a,t=e.length,i=t){let o=typeof e=="string"?e:"",n=String(a??"").trim().replace(/^@+/,"").trim(),l=M=>{let F=Number.isFinite(M)?Math.trunc(M):o.length;return Math.min(o.length,Math.max(0,F))},u=l(t),w=l(i);if(u>w&&([u,w]=[w,u]),!n)return{value:o,caret:u};let C=o.slice(0,u),b=o.slice(w),k=C.length>0&&!/\s$/.test(C)?" ":"",N=b.length===0||!/^\s/.test(b)?" ":"",B=`${k}@${n}${N}`;return{value:`${C}${B}${b}`,caret:C.length+B.length}}var $o=176,Ho=340,eo=256,Ql=76,Cc=12;function qo(e){return Number.isFinite(e)?Math.round(Math.min(Ho,Math.max($o,e))):eo}function Yl(e,a,t=Cc){switch(a){case"ArrowLeft":return qo(e-t);case"ArrowRight":return qo(e+t);case"Home":return $o;case"End":return Ho;default:return null}}function Go(e){return Zi.find(a=>a.id===e)??Zi[0]}function Zl(e){return Go(e).label}function Jl(e,a,t="all"){let i=a==="group"?e:e.filter(o=>o.from===a||o.to===a);return t==="all"?i:i.filter(o=>o.to==="me"||o.text.includes("@我"))}function ed(e){let a=e.from==="me"?{role:"我",name:""}:Yi[e.from]?{role:it(e.from).role,name:it(e.from).name}:{role:"项目群聊",name:""},t=e.to==="group"?{role:"项目群聊",name:""}:e.to==="me"?{role:"我",name:""}:Yi[e.to]?{role:it(e.to).role,name:it(e.to).name}:{role:"项目群聊",name:""};return{fromRole:a.role,fromName:a.name,toRole:t.role,toName:t.name}}function Sc(e){let a=e.text.trim(),t=e.attach?.trim()??"";return!a&&!t?{ok:!1,reason:"先写一条消息，或点回形针添加示例附件。"}:{ok:!0,message:{id:`local-${e.sequence}`,from:"me",to:Go(e.pick).id,time:"刚刚",text:a||"请查收附件。",...t?{file:{name:t,meta:"示例附件 · 仅本页"}}:{}}}}function ad(e,a){let t=Sc({...a,sequence:e.length+1});return{sent:t.ok?[...e,t.message]:e,result:t}}function Ae(e,a){return a?e.nodes.find(t=>t.id===a)??null:null}function _o(e){return{x:e.x*(Bo.width/100),y:e.y*(Bo.height/100)}}function td(e,a,t){let i=_o(e),o=_o(a);if(t==="return"){let l=Math.min(Bo.width-18,Math.max(i.x,o.x)+72);return`M ${i.x} ${i.y} C ${l} ${i.y}, ${l} ${o.y}, ${o.x} ${o.y}`}if(Math.abs(o.y-i.y)>=Math.abs(o.x-i.x)){let l=(i.y+o.y)/2;return`M ${i.x} ${i.y} C ${i.x} ${l}, ${o.x} ${l}, ${o.x} ${o.y}`}let n=(i.x+o.x)/2;return`M ${i.x} ${i.y} C ${n} ${i.y}, ${n} ${o.y}, ${o.x} ${o.y}`}function id(e,a){let t=_o(e),i=_o(a);return{x:(t.x+i.x)/2+(i.x>=t.x?24:-24),y:(t.y+i.y)/2-6}}function od(e,a){let t=(i,o)=>{let n=new Set,l=[];for(let u of e.edges){if(!i(u))continue;let w=Ae(e,o(u));!w||n.has(w.id)||(n.add(w.id),l.push(w))}return l};return{upstream:t(i=>i.to===a&&i.kind!=="return",i=>i.from),downstream:t(i=>i.from===a&&i.kind!=="return",i=>i.to),returnsToUpstream:t(i=>i.to===a&&i.kind==="return",i=>i.from),returnsToDownstream:t(i=>i.from===a&&i.kind==="return",i=>i.to)}}function nd(e){return e==="return"?"退回修改":e==="report"?"汇报":"交接"}function Rn(e){return Hl.includes(e)}function Ht(){return{nodes:[..._t.nodes],edges:[..._t.edges]}}function rd(e,a){let t=1;for(let i of e.nodes){let o=new RegExp(`^${a}-(\\d+)$`).exec(i.id);o&&(t=Math.max(t,Number(o[1])+1))}for(let i of e.edges){let o=new RegExp(`^${a}-(\\d+)$`).exec(i.id);o&&(t=Math.max(t,Number(o[1])+1))}return t}var Nc=[{x:15,y:18},{x:85,y:18},{x:50,y:33},{x:10,y:69},{x:90,y:69},{x:20,y:88},{x:80,y:88},{x:36,y:88},{x:64,y:88},{x:50,y:64},{x:24,y:13},{x:76,y:13}];function Pc(e){let a=t=>e.nodes.some(i=>Math.abs(i.x-t.x)<9&&Math.abs(i.y-t.y)<9);for(let t of Nc)if(!a(t))return{...t};for(let t=14;t<=90;t+=8)for(let i=10;i<=90;i+=10)if(!a({x:i,y:t}))return{x:i,y:t};return{x:50,y:40}}var Xl=["ops","designer","writer","data"];function Wo(e,a,t){let i=a==="role"?"role-custom":"audit-custom",o=rd(e,i),n=Pc(e),l=e.nodes.filter(C=>C.kind==="role"&&C.custom).length,u=a==="role"?`新岗位 ${o}`:`新审核 ${o}`,w={id:`${i}-${o}`,kind:a,label:(t?.trim()||u).slice(0,24),sub:a==="role"?"新增示例岗位":"新增示例审核",hint:"本页新增的示例节点，仅存在于当前页内存；不会写入正式架构，也不会创建成员。",x:n.x,y:n.y,...a==="role"?{avatar:Xl[l%Xl.length]}:{},custom:!0};return{graph:{nodes:[...e.nodes,w],edges:e.edges},node:w}}function Vo(e,a){let t=Ae(e,a);if(!t||!Rn(t.kind))return{graph:e,removed:!1,removedEdges:0};let i=e.edges.filter(o=>o.from!==a&&o.to!==a);return{graph:{nodes:e.nodes.filter(o=>o.id!==a),edges:i},removed:!0,removedEdges:e.edges.length-i.length}}function sd(e,a,t){let i=Ae(e,a);if(!i)return e;let o=t.trim().replace(/\s+/g," ").slice(0,24);return!o||o===i.label?e:{nodes:e.nodes.map(n=>n.id===a?{...n,label:o}:n),edges:e.edges}}function ld(e,a,t,i="handoff"){if(!Ae(e,a)||!Ae(e,t))return{graph:e,edge:null,reason:"请选择两个存在的节点。"};if(a===t)return{graph:e,edge:null,reason:"不能把节点连接到它自己。"};if(e.edges.some(l=>l.from===a&&l.to===t))return{graph:e,edge:null,reason:"这两个节点之间已经有连线。"};let n={id:`edge-custom-${rd(e,"edge-custom")}`,from:a,to:t,kind:i,...i==="return"?{label:"退回修改"}:{}};return{graph:{nodes:e.nodes,edges:[...e.edges,n]},edge:n,reason:null}}function dd(e,a){return e.edges.some(t=>t.id===a)?{graph:{nodes:e.nodes,edges:e.edges.filter(t=>t.id!==a)},removed:!0}:{graph:e,removed:!1}}function ud(e,a){let t=!1,i=e.edges.map(o=>o.id!==a?o:(t=!0,o.kind==="return"?{id:o.id,from:o.from,to:o.to,kind:"handoff"}:{id:o.id,from:o.from,to:o.to,kind:"return",label:"退回修改"}));return t?{nodes:e.nodes,edges:i}:e}function jo(e){return{nodes:e.nodes.length,edges:e.edges.length,roles:e.nodes.filter(a=>a.kind==="role").length,audits:e.nodes.filter(a=>a.kind==="audit").length,returns:e.edges.filter(a=>a.kind==="return").length,custom:e.nodes.filter(a=>a.custom).length}}function ot(e,a){return e.find(t=>t.id===a)??e[0]}var En={review:"warn",revise:"danger",deliver:"info",done:"ok"},Bn={review:"warn",active:"info",archived:"neutral"};var Te=require("react/jsx-runtime");function Re({person:e,size:a=36,className:t=""}){let i=it(e),o=Kl(e),n=Math.max(22,a-10);return(0,Te.jsx)("span",{className:`ui02-ava ${t}`.trim(),style:{"--ui02-ava":i.color,width:`${a}px`,height:`${a}px`},"aria-hidden":"true",children:(0,Te.jsx)("svg",{viewBox:"0 0 12 12",width:n,height:n,shapeRendering:"crispEdges",focusable:"false",children:o.map((l,u)=>(0,Te.jsx)("rect",{x:l.x,y:l.y,width:l.w,height:l.h,fill:l.fill},`${l.x}-${l.y}-${u}`))})})}function Mc(e){return`${vt}${Ft(e)}`}function Dc({pageId:e,href:a,className:t,title:i,ariaLabel:o,ariaCurrent:n,onClick:l,children:u}){let w=Ki();function C(b){l?.(),!(b.defaultPrevented||b.button!==0||b.metaKey||b.ctrlKey||b.shiftKey||b.altKey)&&(b.preventDefault(),w({pathname:vt,search:Ft(e)}))}return(0,Te.jsx)("a",{href:a,className:t,title:i,"aria-label":o,"aria-current":n,onClick:C,children:u})}function ea(e){let a=Sl(),t=Mc(e.pageId);if(!a){let{className:i,title:o,ariaLabel:n,ariaCurrent:l,onClick:u,children:w}=e;return(0,Te.jsx)("a",{href:t,className:i,title:o,"aria-label":n,"aria-current":l,onClick:u,children:w})}return(0,Te.jsx)(Dc,{...e,href:t})}function Gt({active:e,children:a}){return(0,Te.jsxs)("div",{className:"ui02-bar",children:[(0,Te.jsx)("nav",{className:"ui02-tabs","aria-label":"总控台视图",children:Fl.map(t=>{let i=t.id===e;return(0,Te.jsx)(ea,{pageId:t.id,className:`ui02-tab ${i?"is-active":""}`,ariaCurrent:i?"page":void 0,children:t.label},t.id)})}),a?(0,Te.jsx)("div",{className:"ui02-bar-side",children:a}):null]})}function Ca({tone:e="neutral",children:a}){return(0,Te.jsx)("span",{className:`ui02-pill ui02-tone-${e}`,children:a})}function _a({children:e}){return(0,Te.jsxs)("p",{className:"ui02-hint",children:[(0,Te.jsx)(ke,{size:14,"aria-hidden":"true"}),(0,Te.jsx)("span",{children:e})]})}function wt({rows:e}){return(0,Te.jsx)("dl",{className:"ui02-meta",children:e.map((a,t)=>(0,Te.jsxs)("div",{className:"ui02-meta-row",children:[(0,Te.jsx)("dt",{children:a.label}),(0,Te.jsx)("dd",{children:a.value})]},`${a.label}-${t}`))})}var fe=require("react/jsx-runtime");function Ac({node:e}){return e.kind==="commander"?(0,fe.jsx)("span",{className:"ui02-node-ico is-commander",children:(0,fe.jsx)(ft,{size:18,"aria-hidden":"true"})}):e.kind==="lead"?(0,fe.jsx)("span",{className:"ui02-node-ico is-lead",children:(0,fe.jsx)(je,{size:15,"aria-hidden":"true"})}):e.kind==="audit"?(0,fe.jsx)("span",{className:"ui02-node-ico is-audit",children:(0,fe.jsx)(Fe,{size:15,"aria-hidden":"true"})}):e.kind==="delivery"?(0,fe.jsx)("span",{className:"ui02-node-ico is-delivery",children:(0,fe.jsx)(be,{size:16,"aria-hidden":"true"})}):(0,fe.jsx)(Re,{person:e.avatar??"ops",size:28})}function Tc(e){return e.kind==="commander"?"查看总大脑 · 总指挥（离线示例）":e.kind==="role"?`查看岗位「${e.label}」并 @ 派活（离线示例）`:e.kind==="audit"?`查看业务审核「${e.label}」（离线示例）`:e.kind==="lead"?`查看负责人「${e.label}」（离线示例）`:`查看「${e.label}」（离线示例）`}function Xo({graph:e,selectedId:a,onSelect:t,label:i="公司协作图（离线示例，多对多交接）"}){let o=e.edges.flatMap(n=>{let l=Ae(e,n.from),u=Ae(e,n.to);return!l||!u?[]:[{edge:n,from:l,to:u}]});return(0,fe.jsx)("div",{className:"ui02-canvas-scroll",children:(0,fe.jsxs)("div",{className:"ui02-board",role:"group","aria-label":i,"data-ui02-org":"true","data-ui02-node-count":e.nodes.length,"data-ui02-edge-count":e.edges.length,children:[(0,fe.jsxs)("svg",{className:"ui02-edges",viewBox:"0 0 1000 560",preserveAspectRatio:"none","aria-hidden":"true",focusable:"false",children:[o.map(({edge:n,from:l,to:u})=>{let w=a!==null&&(n.from===a||n.to===a);return(0,fe.jsx)("path",{d:td(l,u,n.kind),className:`ui02-edge${n.kind==="return"?" is-return":""}${w?" is-active":""}`,vectorEffect:"non-scaling-stroke","data-ui02-edge":n.id,"data-ui02-edge-kind":n.kind,"data-ui02-edge-active":w?"true":"false"},n.id)}),o.filter(({edge:n})=>n.kind==="return"&&n.label).map(({edge:n,from:l,to:u})=>{let w=id(l,u);return(0,fe.jsx)("text",{x:w.x,y:w.y,textAnchor:"middle",className:"ui02-edge-label",children:n.label},`${n.id}-label`)})]}),e.nodes.map(n=>{let l=n.id===a;return(0,fe.jsxs)("button",{type:"button",className:`ui02-node ui02-node-${n.kind}${l?" is-selected":""}${n.custom?" is-custom":""}`,style:{left:`${n.x}%`,top:`${n.y}%`},"aria-label":Tc(n),"aria-pressed":l,"data-ui02-node":n.id,"data-ui02-node-kind":n.kind,"data-ui02-custom":n.custom?"true":"false",onClick:()=>t(n.id),children:[(0,fe.jsx)(Ac,{node:n}),(0,fe.jsxs)("span",{className:"ui02-node-txt",children:[(0,fe.jsx)("b",{children:n.label}),n.kind==="role"?(0,fe.jsx)("small",{children:"@ 派活"}):null,n.kind==="audit"?(0,fe.jsx)("small",{children:"业务审核"}):null]}),n.custom?(0,fe.jsx)("i",{className:"ui02-node-new","aria-hidden":"true",children:"新增"}):null]},n.id)})]})})}function Ko(){return(0,fe.jsxs)("div",{className:"ui02-legend","aria-label":"协作图图例",children:[(0,fe.jsxs)("span",{children:[(0,fe.jsx)("i",{className:"ui02-lg-dot is-commander","aria-hidden":"true"}),"总指挥"]}),(0,fe.jsxs)("span",{children:[(0,fe.jsx)("i",{className:"ui02-lg-dot is-lead","aria-hidden":"true"}),"负责人"]}),(0,fe.jsxs)("span",{children:[(0,fe.jsx)("i",{className:"ui02-lg-dot is-role","aria-hidden":"true"}),"岗位（像素头像）"]}),(0,fe.jsxs)("span",{children:[(0,fe.jsx)("i",{className:"ui02-lg-dot is-audit","aria-hidden":"true"}),"业务审核"]}),(0,fe.jsxs)("span",{children:[(0,fe.jsx)("i",{className:"ui02-lg-line","aria-hidden":"true"}),"交接 / 汇报"]}),(0,fe.jsxs)("span",{children:[(0,fe.jsx)("i",{className:"ui02-lg-dash","aria-hidden":"true"}),"退回修改"]}),(0,fe.jsx)("em",{children:"连线为示例关系，不代表真实任务或执行路径"})]})}var W=require("react/jsx-runtime");function zc({node:e}){return e.kind==="role"?(0,W.jsx)(Re,{person:e.avatar??"ops",size:36}):e.kind==="commander"?(0,W.jsx)("span",{className:"ui02-node-ico is-commander",children:(0,W.jsx)(ft,{size:17,"aria-hidden":"true"})}):e.kind==="lead"?(0,W.jsx)("span",{className:"ui02-node-ico is-lead",children:(0,W.jsx)(je,{size:15,"aria-hidden":"true"})}):e.kind==="audit"?(0,W.jsx)("span",{className:"ui02-node-ico is-audit",children:(0,W.jsx)(Fe,{size:15,"aria-hidden":"true"})}):(0,W.jsx)("span",{className:"ui02-node-ico is-delivery",children:(0,W.jsx)(be,{size:16,"aria-hidden":"true"})})}function cd({appearance:e,notify:a}){let[t,i]=(0,$a.useState)(()=>Ht()),[o,n]=(0,$a.useState)("role-visual"),[l,u]=(0,$a.useState)("视觉设计"),[w,C]=(0,$a.useState)("role-ops"),[b,k]=(0,$a.useState)("audit-goods"),[N,B]=(0,$a.useState)(!1),M=Ae(t,o),F=jo(t),P=Ae(t,w)?w:t.nodes[0]?.id??"",x=Ae(t,b)?b:t.nodes[1]?.id??t.nodes[0]?.id??"";(0,$a.useEffect)(()=>{u(Ae(t,o)?.label??"")},[o]);function v(m){let I=Wo(t,m);i(I.graph),n(I.node.id),a(`仅本页预览：已添加${m==="role"?"岗位":"审核"}节点「${I.node.label}」，尚未连线；不会写入正式架构。`)}function q(){if(!M)return;let m=Vo(t,M.id);if(!m.removed){a(`仅预览：「${M.label}」是固定示例节点，不能移除。`);return}i(m.graph),n(null),a(`仅本页预览：已移除「${M.label}」及其 ${m.removedEdges} 条连线；未写入正式架构，也未改变任何真实任务。`)}function T(){if(!M)return;let m=sd(t,M.id,l);if(m===t){u(M.label),l.trim()===""&&a("节点名称不能为空，已保留原名称（仅本页预览）。");return}let I=Ae(m,M.id)?.label??M.label;i(m),u(I),a(`仅本页预览：节点已重命名为「${I}」，未写入正式架构。`)}function f(){i(Ht()),n("role-visual"),u("视觉设计"),C("role-ops"),k("audit-goods"),B(!1),a("已恢复默认示例架构；本页所有新增、删除、重命名与连线改动均已丢弃。")}function _(m){m.preventDefault();let S=ld(t,P,x,N?"return":"handoff");if(!S.edge){a(`仅本页预览：无法添加连线——${S.reason??"请检查所选节点。"}`);return}let V=Ae(S.graph,P),ae=Ae(S.graph,x);i(S.graph),a(`仅本页预览：已连接「${V?.label??"起点"} → ${ae?.label??"终点"}」${N?"，标记为退回修改":""}；不会改变真实流程，也不会通知成员。`)}function re(m){let I=ud(t,m);if(I===t)return;let S=I.edges.find(V=>V.id===m)?.kind==="return";i(I),a(S?"仅本页预览：该连线已改为「退回修改」（橙色虚线）；不会真的退回任何稿件或通知成员。":"仅本页预览：该连线已取消「退回修改」，恢复为普通交接；不会改变真实流程。")}function le(m){let I=dd(t,m);I.removed&&(i(I.graph),a("仅本页预览：已移除该连线；未写入正式架构，也不会改变真实流程。"))}return(0,W.jsxs)("div",{className:"ui02 ui02-arch","data-ui02-page":"architecture","data-ui02-dark":String(e.dark),"data-ui02-glow":e.glow?"on":"off",children:[(0,W.jsxs)("div",{className:"ui02-bar ui02-bar-wrap",children:[(0,W.jsxs)("div",{className:"ui02-bar-title",children:[(0,W.jsx)("span",{className:"ui02-eyebrow",children:"架构编辑 · 仅本页离线预览"}),(0,W.jsx)("b",{children:"示例协作图"}),(0,W.jsxs)("small",{"data-ui02-arch-stats":`${F.nodes}/${F.edges}/${F.returns}`,children:[F.nodes," 个节点 · ",F.edges," 条连线 · ",F.returns," 条退回修改"]})]}),(0,W.jsxs)("div",{className:"ui02-bar-side",children:[(0,W.jsxs)("button",{type:"button",className:"ui02-btn ui02-btn-ghost",onClick:()=>v("role"),"aria-label":"添加示例岗位节点（仅本页预览）",children:[(0,W.jsx)(Pe,{size:15,"aria-hidden":"true"}),"添加岗位"]}),(0,W.jsxs)("button",{type:"button",className:"ui02-btn ui02-btn-ghost",onClick:()=>v("audit"),"aria-label":"添加示例审核节点（仅本页预览）",children:[(0,W.jsx)(at,{size:15,"aria-hidden":"true"}),"添加审核"]}),(0,W.jsxs)("button",{type:"button",className:"ui02-btn ui02-btn-ghost",onClick:f,"aria-label":"恢复默认示例架构",children:[(0,W.jsx)(ye,{size:14,"aria-hidden":"true"}),"恢复默认"]}),(0,W.jsxs)(ea,{pageId:"control",className:"ui02-btn ui02-btn-primary",onClick:()=>a("已返回平面指挥；编辑架构的改动仅保留在本页，返回后恢复默认示例，不会写入正式架构。"),children:[(0,W.jsx)(ve,{size:15,"aria-hidden":"true"}),"返回平面指挥"]})]})]}),(0,W.jsxs)("p",{className:"ui02-arch-banner",role:"note",children:[(0,W.jsx)(ke,{size:14,"aria-hidden":"true"}),(0,W.jsx)("span",{children:Gl})]}),(0,W.jsxs)("div",{className:"ui02-arch-grid",children:[(0,W.jsxs)("section",{className:"ui02-board-card","aria-label":"可编辑协作图（离线示例）",children:[(0,W.jsx)("div",{className:"ui02-board-head",children:(0,W.jsxs)("div",{className:"ui02-board-title",children:[(0,W.jsx)("span",{className:"ui02-eyebrow",children:"编辑模式 · 离线示例"}),(0,W.jsx)("b",{children:"点击节点后可重命名或移除；连线在右侧面板设置"})]})}),(0,W.jsx)(Xo,{graph:t,selectedId:o,onSelect:n,label:"编辑架构（离线示例，可增删节点与连线）"}),(0,W.jsx)(Ko,{})]}),(0,W.jsxs)("aside",{className:"ui02-arch-panel","aria-label":"架构编辑面板",children:[(0,W.jsxs)("section",{className:"ui02-panel-section","aria-label":"节点编辑",children:[(0,W.jsx)("h2",{children:"节点"}),M?(0,W.jsxs)(W.Fragment,{children:[(0,W.jsxs)("div",{className:"ui02-arch-current",children:[(0,W.jsx)(zc,{node:M}),(0,W.jsxs)("div",{children:[(0,W.jsxs)("span",{className:"ui02-tag",children:[Oo[M.kind],M.custom?" · 本页新增":""]}),(0,W.jsx)("b",{children:M.label})]})]}),(0,W.jsxs)("label",{className:"ui02-field",children:[(0,W.jsx)("span",{children:"节点名称"}),(0,W.jsx)("input",{type:"text",value:l,maxLength:24,onChange:m=>u(m.target.value),onBlur:T,onKeyDown:m=>{m.key==="Enter"&&(m.preventDefault(),m.currentTarget.blur())},"aria-label":"节点名称（仅本页预览）",placeholder:"输入节点名称"})]}),(0,W.jsx)("p",{className:"ui02-panel-note",children:M.hint}),Rn(M.kind)?(0,W.jsxs)("button",{type:"button",className:"ui02-btn ui02-btn-danger",onClick:q,"aria-label":`移除节点「${M.label}」及其连线（仅本页预览）`,children:[(0,W.jsx)(La,{size:14,"aria-hidden":"true"}),"移除节点及其连线"]}):(0,W.jsx)("p",{className:"ui02-panel-note is-fixed",children:"总指挥、负责人与交付确认为固定示例节点，不可移除；可移除自己新增的岗位与审核。"})]}):(0,W.jsx)("p",{className:"ui02-panel-note",children:"先点击左侧协作图中的一个岗位或审核节点，即可重命名或移除它。"})]}),(0,W.jsxs)("section",{className:"ui02-panel-section","aria-label":"连线编辑",children:[(0,W.jsx)("h2",{children:"连线"}),(0,W.jsxs)("form",{className:"ui02-edge-form",onSubmit:_,children:[(0,W.jsxs)("div",{className:"ui02-field-row",children:[(0,W.jsxs)("label",{className:"ui02-field",children:[(0,W.jsx)("span",{children:"起点"}),(0,W.jsx)("select",{value:P,onChange:m=>C(m.target.value),"aria-label":"连线起点节点",children:t.nodes.map(m=>(0,W.jsx)("option",{value:m.id,children:m.label},m.id))})]}),(0,W.jsxs)("label",{className:"ui02-field",children:[(0,W.jsx)("span",{children:"终点"}),(0,W.jsx)("select",{value:x,onChange:m=>k(m.target.value),"aria-label":"连线终点节点",children:t.nodes.map(m=>(0,W.jsx)("option",{value:m.id,children:m.label},m.id))})]})]}),(0,W.jsxs)("label",{className:"ui02-check",children:[(0,W.jsx)("input",{type:"checkbox",checked:N,onChange:m=>B(m.target.checked)}),(0,W.jsx)("span",{children:"设为「退回修改」（橙色虚线）"})]}),(0,W.jsxs)("button",{type:"submit",className:"ui02-btn ui02-btn-soft","aria-label":"添加连线（仅本页预览）",children:[(0,W.jsx)(ki,{size:14,"aria-hidden":"true"}),"添加连线"]})]}),(0,W.jsx)("ul",{className:"ui02-edge-list","aria-label":"当前连线（仅本页预览）",children:t.edges.map(m=>{let I=Ae(t,m.from),S=Ae(t,m.to),V=m.kind==="return";return(0,W.jsxs)("li",{className:`ui02-edge-item${V?" is-return":""}`,"data-ui02-edge-item":m.id,children:[(0,W.jsxs)("span",{className:"ui02-edge-route",children:[(0,W.jsx)("b",{children:I?.label??"已移除"}),(0,W.jsx)(ct,{size:12,"aria-hidden":"true"}),(0,W.jsx)("b",{children:S?.label??"已移除"})]}),(0,W.jsx)("span",{className:`ui02-edge-kind${V?" is-return":""}`,children:nd(m.kind)}),(0,W.jsxs)("span",{className:"ui02-edge-tools",children:[(0,W.jsx)("button",{type:"button",className:"ui02-mini-btn",onClick:()=>re(m.id),"aria-label":V?"取消该连线的退回修改标记":"把该连线设为退回修改",children:V?"取消退回":"设为退回"}),(0,W.jsx)("button",{type:"button",className:"ui02-mini-icon",onClick:()=>le(m.id),"aria-label":`移除连线「${I?.label??""} → ${S?.label??""}」`,title:"移除连线",children:(0,W.jsx)(Je,{size:13,"aria-hidden":"true"})})]})]},m.id)})})]})]})]})]})}var ao=require("react");var Q=require("react/jsx-runtime"),Rc=["运营策划","视觉设计","视频制作","数据分析"];function Ec(e,a){let t=od(e,a.id),i=[];return t.upstream.length&&i.push(`上游：${t.upstream.map(o=>o.label).join("、")}`),t.downstream.length&&i.push(`下游：${t.downstream.map(o=>o.label).join("、")}`),t.returnsToUpstream.length&&i.push(`退回自：${t.returnsToUpstream.map(o=>o.label).join("、")}`),t.returnsToDownstream.length&&i.push(`退回至：${t.returnsToDownstream.map(o=>o.label).join("、")}`),i.join("；")||"暂未连接其他节点，可到「编辑架构」补充连线。"}function Bc({node:e}){return e.kind==="role"?(0,Q.jsx)(Re,{person:e.avatar??"ops",size:34}):e.kind==="audit"?(0,Q.jsx)("span",{className:"ui02-node-ico is-audit",children:(0,Q.jsx)(at,{size:16,"aria-hidden":"true"})}):e.kind==="commander"?(0,Q.jsx)("span",{className:"ui02-node-ico is-commander",children:(0,Q.jsx)(ka,{size:16,"aria-hidden":"true"})}):(0,Q.jsx)("span",{className:"ui02-node-ico is-lead",children:(0,Q.jsx)(ka,{size:16,"aria-hidden":"true"})})}function fd({appearance:e,draft:a,setDraft:t,assistant:i,notify:o}){let[n,l]=(0,ao.useState)(()=>Ht()),[u,w]=(0,ao.useState)(null),C=(0,ao.useRef)(null),b=Ae(n,u),k=jo(n),N=n.nodes.length!==_t.nodes.length||n.edges.length!==_t.edges.length;function B(){C.current?.focus({preventScroll:!0})}function M(f){w(_=>_===f?null:f)}function F(f){let _=Wo(n,f);l(_.graph),w(_.node.id),o(`仅本页预览：已新增${f==="role"?"岗位":"审核"}节点「${_.node.label}」，不会写入正式架构，也不会创建成员或派出任务。`)}function P(){l(Ht()),w(null),o("已恢复默认示例架构；本页新增的节点和连线已清除，未影响任何真实数据。")}function x(){if(!b||!b.custom)return;let f=Vo(n,b.id);f.removed&&(l(f.graph),w(null),o(`仅本页预览：已移除新增节点「${b.label}」及其 ${f.removedEdges} 条连线，未写入正式架构。`))}function v(f){let _=$t(a,f);_.value!==a&&(t(_.value),B(),o(`仅预览：已把 @${f} 填入共享草稿（未发送、未创建会话，也不会派出成员）。`))}function q(){if(b){if(b.kind==="commander"){B(),o("仅预览：已定位共享草稿输入框；写下要求后只会保存在草稿，不会发送或启动成员。");return}b.kind==="role"&&v(b.label)}}function T(){if(!a.trim()){B(),o("先写下要交办的要求，或点击岗位节点把 @岗位 填入共享草稿。");return}o("仅预览：共享草稿已带到 AI 对话面板；未发送、未创建会话，也不会派出成员。"),i.openPanel()}return(0,Q.jsxs)("div",{className:"ui02 ui02-control","data-ui02-page":"control","data-ui02-dark":String(e.dark),"data-ui02-glow":e.glow?"on":"off",children:[(0,Q.jsxs)(Gt,{active:"control",children:[(0,Q.jsxs)(ea,{pageId:"team",className:"ui02-btn ui02-btn-soft",title:"查看我的团队（离线示例）",children:[(0,Q.jsx)(ka,{size:15,"aria-hidden":"true"}),"新品上市团队"]}),(0,Q.jsxs)(ea,{pageId:"architecture",className:"ui02-btn ui02-btn-soft",title:"进入编辑架构（仅本页离线预览）",children:[(0,Q.jsx)(Bt,{size:15,"aria-hidden":"true"}),"编辑架构"]})]}),(0,Q.jsxs)("section",{className:"ui02-board-card","aria-label":"平面指挥协作图",children:[(0,Q.jsxs)("div",{className:"ui02-board-head",children:[(0,Q.jsxs)("div",{className:"ui02-board-title",children:[(0,Q.jsx)("span",{className:"ui02-eyebrow",children:"公司协作图 · 仅离线示例"}),(0,Q.jsx)("b",{children:"新品上市团队"}),(0,Q.jsxs)("small",{"data-ui02-org-stats":`${k.nodes}/${k.edges}/${k.returns}`,children:[k.nodes," 个节点 · ",k.edges," 条连线 · ",k.audits," 项业务审核 · ",k.returns," 条退回修改"]})]}),(0,Q.jsxs)("div",{className:"ui02-board-actions",children:[(0,Q.jsxs)("button",{type:"button",className:"ui02-btn ui02-btn-ghost",onClick:()=>F("role"),"aria-label":"新增示例岗位（仅本页预览）",children:[(0,Q.jsx)(Pe,{size:15,"aria-hidden":"true"}),"新增岗位"]}),(0,Q.jsxs)("button",{type:"button",className:"ui02-btn ui02-btn-ghost",onClick:()=>F("audit"),"aria-label":"新增示例审核（仅本页预览）",children:[(0,Q.jsx)(at,{size:15,"aria-hidden":"true"}),"新增审核"]}),(0,Q.jsxs)("button",{type:"button",className:"ui02-btn ui02-btn-ghost",onClick:P,disabled:!N,"aria-label":"恢复默认示例架构",children:[(0,Q.jsx)(ye,{size:14,"aria-hidden":"true"}),"重置"]})]})]}),(0,Q.jsx)(Xo,{graph:n,selectedId:u,onSelect:M}),(0,Q.jsx)(Ko,{})]}),b?(0,Q.jsxs)("section",{className:"ui02-inspector","aria-label":"节点说明","data-ui02-inspector":b.id,children:[(0,Q.jsxs)("div",{className:"ui02-inspector-main",children:[(0,Q.jsx)(Bc,{node:b}),(0,Q.jsxs)("div",{className:"ui02-inspector-copy",children:[(0,Q.jsxs)("span",{className:"ui02-tag",children:[Oo[b.kind],b.custom?" · 本页新增（仅预览）":" · 离线示例"]}),(0,Q.jsx)("b",{children:b.label}),(0,Q.jsx)("p",{children:b.hint}),(0,Q.jsx)("small",{children:Ec(n,b)})]})]}),(0,Q.jsxs)("div",{className:"ui02-inspector-actions",children:[b.kind==="commander"||b.kind==="role"?(0,Q.jsx)("button",{type:"button",className:"ui02-btn ui02-btn-primary",onClick:q,children:b.kind==="commander"?"起草给总指挥的指令":"@ 派活 · 填入草稿"}):null,b.kind==="lead"?(0,Q.jsx)("button",{type:"button",className:"ui02-btn",onClick:()=>o(`仅预览：「${b.label}」是示例负责人，仅用于展示汇报关系，不会派出任务或启动成员。`),children:"负责人说明（预览）"}):null,b.kind==="audit"?(0,Q.jsx)(ea,{pageId:"review",className:"ui02-btn ui02-btn-primary",onClick:()=>o(`仅预览：正在前往「待我审核」查看「${b.label}」相关示例，不改变真实审核状态。`),children:"查看待我审核"}):null,b.kind==="delivery"?(0,Q.jsx)(ea,{pageId:"tasks",className:"ui02-btn ui02-btn-primary",onClick:()=>o("仅预览：正在前往「我的任务」查看示例进度，不改变真实交付状态。"),children:"查看我的任务"}):null,b.custom&&(b.kind==="role"||b.kind==="audit")?(0,Q.jsx)("button",{type:"button",className:"ui02-btn ui02-btn-ghost",onClick:x,children:"移除新增节点"}):null,(0,Q.jsx)("button",{type:"button",className:"ui02-icon-btn",onClick:()=>w(null),"aria-label":"关闭节点说明",title:"关闭节点说明",children:(0,Q.jsx)(Je,{size:16,"aria-hidden":"true"})})]})]}):(0,Q.jsx)("div",{className:"ui02-inspector is-empty","data-ui02-inspector":"none",children:(0,Q.jsxs)("div",{className:"ui02-inspector-main",children:[(0,Q.jsx)("span",{className:"ui02-node-ico is-hint",children:(0,Q.jsx)(Bt,{size:15,"aria-hidden":"true"})}),(0,Q.jsxs)("div",{className:"ui02-inspector-copy",children:[(0,Q.jsx)("b",{children:"点击图中的总指挥、岗位或审核节点"}),(0,Q.jsx)("p",{children:"可查看连接关系并把 @岗位 填入指令草稿；虚线表示「退回修改」示例。新增节点只在本页内存生效，明确为离线预览。"})]})]})}),(0,Q.jsxs)("section",{className:"ui02-command-bar","aria-label":"指令草稿（仅本地预览）","data-ui02-command":"true",children:[(0,Q.jsxs)("div",{className:"ui02-command-head",children:[(0,Q.jsx)("span",{className:"ui02-command-title",children:"交给总指挥，或 @ 指定岗位…"}),(0,Q.jsxs)("span",{className:"ui02-offline-tag",children:[(0,Q.jsx)(Ge,{size:13,"aria-hidden":"true"}),"共享草稿 · 未发送"]})]}),(0,Q.jsx)("textarea",{ref:C,className:"ui02-command-input",rows:2,value:a,onChange:f=>t(f.target.value),placeholder:"写下要交办的要求，例如：@运营策划 先整理三周选题节奏…（仅本地共享草稿）","aria-label":"给总指挥或岗位的指令草稿（与右侧助手共享，仅本地预览）","data-ui02-draft-count":a.length}),(0,Q.jsxs)("div",{className:"ui02-command-foot",children:[(0,Q.jsx)("div",{className:"ui02-command-chips","aria-label":"快捷填入 @岗位",children:Rc.map(f=>(0,Q.jsxs)("button",{type:"button",className:"ui02-chip-btn",onClick:()=>v(f),children:["@",f]},f))}),(0,Q.jsxs)("span",{className:"ui02-command-count",children:[a.length," 字 · 共享草稿，未发送"]}),(0,Q.jsxs)("button",{type:"button",className:"ui02-btn ui02-btn-primary ui02-send-btn",onClick:T,"aria-label":"交给总指挥（仅预览：打开 AI 对话面板，不发送）",children:[(0,Q.jsx)(bt,{size:15,"aria-hidden":"true"}),"交给总指挥"]})]})]}),(0,Q.jsx)(_a,{children:"所有节点、连线与审核均为虚构示例；新增节点、@岗位 与指令只在本页或共享草稿中生效，不会发送消息、创建会话、派出成员或改变真实审核状态。"})]})}var ze=require("react");var E=require("react/jsx-runtime");function pd({appearance:e,notify:a}){let[t,i]=(0,ze.useState)("group"),[o,n]=(0,ze.useState)("all"),[l,u]=(0,ze.useState)(""),[w,C]=(0,ze.useState)(null),[b,k]=(0,ze.useState)([]),[N,B]=(0,ze.useState)(eo),[M,F]=(0,ze.useState)(!1),[P,x]=(0,ze.useState)(!1),[v,q]=(0,ze.useState)(!1),T=(0,ze.useRef)(null),f=(0,ze.useRef)(null),_=(0,ze.useRef)(null),re=(0,ze.useRef)(null),le=Go(t),m=(0,ze.useMemo)(()=>Jl([...Ul,...b],t,o),[t,o,b]),I=Zl(t),S=M?Ql:N;(0,ze.useEffect)(()=>{let U=T.current;U&&(U.scrollTop=U.scrollHeight)},[m.length,t,o]),(0,ze.useEffect)(()=>{let U=_.current,de=f.current;if(!(U===null||!de)){_.current=null,de.focus({preventScroll:!0});try{de.setSelectionRange(U,U)}catch{}}},[l]);function V(U){i(U),n("all")}function ae(){let U=!M;F(U),a(U?"仅本地 UI：已把成员栏收起为 76px 头像列；不改变外壳导航或偏好设置。":"仅本地 UI：已展开成员栏；宽度只保存在本页，不写入偏好设置。")}function g(){B(eo),F(!1),a(`已恢复成员栏默认宽度 ${eo}px（仅本地 UI，不保存到偏好设置）。`)}function J(U){if(!(U.button!==0||M)){re.current={pointerId:U.pointerId,startX:U.clientX,startWidth:N};try{U.currentTarget.setPointerCapture(U.pointerId)}catch{}x(!0)}}function $(U){let de=re.current;!de||de.pointerId!==U.pointerId||B(qo(de.startWidth+U.clientX-de.startX))}function pe(U){re.current?.pointerId===U.pointerId&&(re.current=null,x(!1))}function H(U){if(U.key==="Enter"){U.preventDefault(),g();return}let de=Yl(N,U.key);de!==null&&(U.preventDefault(),M&&F(!1),B(de),a(`仅本地 UI：成员栏宽度 ${de}px（方向键可调，Home/End 到边界，双击或 Enter 复位；不写入偏好设置）。`))}function xe(U){let de=f.current,dt=de!==null&&document.activeElement===de,wo=dt?de.selectionStart:l.length,yo=dt?de.selectionEnd:l.length,Nt=$t(l,U,wo,yo);Nt.value!==l&&(_.current=Nt.caret,u(Nt.value))}function ca(){if(w){C(null),a("已移除草稿中的示例附件（未读取或删除任何真实文件）。");return}C(An),a(`仅预览：已添加示例附件「${An}」到草稿，未读取真实文件，也不会真的上传。`)}function St(){let{sent:U,result:de}=ad(b,{pick:t,text:l,attach:w});if(!de.ok){a(`仅本地 UI 预览：${de.reason??"先写一条消息，或点回形针添加示例附件。"}`),f.current?.focus();return}k(U),u(""),C(null),n("all"),a("仅本地 UI 预览：消息已显示在本页消息区，不会发送到真实群聊，也不代表成员已收到或已接活。"),f.current?.focus()}function Ne(U){U.key==="Enter"&&!U.shiftKey&&!U.nativeEvent.isComposing&&(U.preventDefault(),St())}function ha(){k([]),u(""),C(null),n("all"),a("已恢复为离线示例消息（仅本页），不会影响任何真实群聊记录。")}function Z(U){a(`仅预览：「${U.name}」是虚构示例附件（${U.meta}），不会打开或下载真实文件，也不代表已交付。`)}return(0,E.jsxs)("div",{className:"ui02 ui02-group","data-ui02-page":"group","data-ui02-dark":String(e.dark),"data-ui02-glow":e.glow?"on":"off","data-ui02-group-pick":t,"data-ui02-group-filter":o,"data-ui02-group-side":M?"collapsed":"expanded",children:[(0,E.jsxs)(Gt,{active:"group",children:[(0,E.jsxs)("span",{className:"ui02-project-pill",title:"示例项目，不读取真实项目数据",children:[(0,E.jsx)(pa,{size:14,"aria-hidden":"true"}),(0,E.jsxs)("span",{children:[(0,E.jsx)("small",{children:"示例项目"}),(0,E.jsx)("b",{children:"青柚气泡水上新"})]})]}),(0,E.jsxs)("span",{className:"ui02-offline-tag",children:[(0,E.jsx)(Ge,{size:13,"aria-hidden":"true"}),"仅本地 UI · 示例消息"]})]}),(0,E.jsx)("section",{className:"ui02-group-card","aria-label":"团队沟通（离线示例，仅本地 UI）",children:(0,E.jsxs)("div",{className:`ui02-group-layout${M?" is-collapsed":""}${P?" is-dragging":""}`,style:{"--ui02-group-side":`${S}px`},"data-ui02-group-side-width":S,children:[(0,E.jsxs)("aside",{className:"ui02-channels","aria-label":"成员与频道（示例）",children:[(0,E.jsxs)("div",{className:"ui02-channels-head",children:[(0,E.jsxs)("div",{className:"ui02-channels-title",children:[(0,E.jsx)("b",{children:"成员与频道"}),(0,E.jsx)("small",{children:"8 位成员 · 示例团队"})]}),(0,E.jsx)("button",{type:"button",className:"ui02-icon-btn",onClick:ae,"aria-expanded":!M,"aria-label":M?"展开成员栏":"收起成员栏",title:M?"展开成员栏":"收起成员栏",children:M?(0,E.jsx)(wa,{size:16,"aria-hidden":"true"}):(0,E.jsx)(va,{size:16,"aria-hidden":"true"})})]}),(0,E.jsx)("div",{className:"ui02-channel-list",role:"navigation","aria-label":"选择沟通频道",children:Zi.map(U=>{let de=U.id===t;return(0,E.jsxs)("button",{type:"button",className:`ui02-channel${de?" is-active":""}${M?" is-compact":""}`,"aria-pressed":de,"aria-label":`${U.label}：${U.sub}`,title:`${U.label} · ${U.sub}`,onClick:()=>V(U.id),"data-ui02-channel":U.id,children:[U.avatar==="group"?(0,E.jsx)("span",{className:"ui02-group-ava",children:(0,E.jsx)(Ja,{size:17,"aria-hidden":"true"})}):(0,E.jsx)(Re,{person:U.avatar,size:34}),M?null:(0,E.jsxs)("span",{className:"ui02-channel-copy",children:[(0,E.jsx)("b",{children:U.label}),(0,E.jsx)("small",{children:U.sub})]}),!M&&U.id==="group"?(0,E.jsx)("span",{className:"ui02-channel-count","aria-label":"8 位示例成员",children:"8"}):null]},U.id)})}),(0,E.jsxs)("div",{className:"ui02-channels-foot",children:[(0,E.jsx)(ke,{size:13,"aria-hidden":"true"}),(0,E.jsx)("span",{children:M?"已收起为头像列；仍可点选成员频道。":"成员、消息与附件均为离线示例；发送只追加到本页。"}),M?null:(0,E.jsx)("small",{children:"拖动右缘可调宽 / 双击复位"})]}),(0,E.jsx)("div",{className:"ui02-channels-resizer",role:"separator","aria-orientation":"vertical","aria-label":"拖动或用方向键调整成员栏宽度（仅本地 UI）","aria-valuemin":$o,"aria-valuemax":Ho,"aria-valuenow":S,tabIndex:0,title:"拖动调宽，方向键微调，双击或 Enter 复位",onPointerDown:J,onPointerMove:$,onPointerUp:pe,onPointerCancel:pe,onDoubleClick:g,onKeyDown:H,children:(0,E.jsx)("span",{className:"ui02-resizer-grip","aria-hidden":"true"})})]}),(0,E.jsxs)("section",{className:"ui02-chat","aria-label":"群聊消息与本地输入",children:[(0,E.jsxs)("div",{className:"ui02-chat-head",children:[(0,E.jsxs)("div",{className:"ui02-chat-title",children:[le.avatar==="group"?(0,E.jsx)("span",{className:"ui02-group-ava is-large",children:(0,E.jsx)(Ja,{size:19,"aria-hidden":"true"})}):(0,E.jsx)(Re,{person:le.avatar,size:38}),(0,E.jsxs)("div",{children:[(0,E.jsxs)("div",{className:"ui02-chat-name",children:[(0,E.jsx)("b",{children:le.label}),(0,E.jsx)("span",{className:"ui02-tag",children:"示例记录"})]}),(0,E.jsx)("small",{children:t==="group"?"青柚气泡水上新 · 8 位示例成员":`青柚气泡水上新 · 与 ${le.sub.split(" · ")[0]??"成员"} 的交接记录（示例）`})]})]}),(0,E.jsxs)("div",{className:"ui02-chat-tools",role:"group","aria-label":"消息筛选与交接流程",children:[(0,E.jsx)("button",{type:"button",className:`ui02-chipbtn${o==="all"?" is-active":""}`,"aria-pressed":o==="all",onClick:()=>n("all"),children:"全部消息"}),(0,E.jsx)("button",{type:"button",className:`ui02-chipbtn${o==="mentions"?" is-active":""}`,"aria-pressed":o==="mentions",onClick:()=>n("mentions"),children:"@我"}),(0,E.jsxs)("button",{type:"button",className:`ui02-chipbtn${v?" is-active":""}`,"aria-pressed":v,onClick:()=>q(U=>!U),children:[(0,E.jsx)(Di,{size:13,"aria-hidden":"true"}),"交接流程"]}),(0,E.jsx)("button",{type:"button",className:"ui02-icon-btn",onClick:ha,"aria-label":"恢复离线示例消息",title:"恢复离线示例消息",children:(0,E.jsx)(ye,{size:15,"aria-hidden":"true"})})]})]}),v?(0,E.jsxs)("div",{className:"ui02-flow-strip",role:"note","aria-label":"演示流程（离线示例，不代表已执行）",children:[(0,E.jsx)("b",{children:"演示流程 · 示例，不代表已执行"}),(0,E.jsx)("ol",{children:ql.map((U,de)=>(0,E.jsxs)("li",{children:[(0,E.jsx)("i",{children:de+1}),(0,E.jsx)("span",{children:U})]},U))})]}):null,(0,E.jsx)("div",{className:"ui02-feed",ref:T,role:"log","aria-live":"polite","aria-label":"示例交接消息","data-ui02-message-count":m.length,children:m.length===0?(0,E.jsxs)("div",{className:"ui02-feed-empty",children:[(0,E.jsx)(Ni,{size:22,"aria-hidden":"true"}),(0,E.jsx)("b",{children:"当前筛选下没有交接消息"}),(0,E.jsx)("p",{children:"切换到「全部消息」或选择其他成员频道查看离线示例；这里不会请求真实消息记录。"})]}):m.map(U=>{let de=ed(U);return(0,E.jsxs)("article",{className:`ui02-msg${U.from==="me"?" is-mine":""}`,"data-ui02-message-id":U.id,children:[(0,E.jsx)(Re,{person:U.from==="group"?"lead":U.from,size:36}),(0,E.jsxs)("div",{className:"ui02-msg-body",children:[(0,E.jsxs)("div",{className:"ui02-msg-head",children:[(0,E.jsxs)("span",{className:"ui02-route","aria-label":`${de.fromRole}交给${de.toRole}（示例交接方向）`,children:[(0,E.jsx)("b",{children:de.fromRole}),de.fromName?(0,E.jsx)("small",{children:de.fromName}):null,(0,E.jsx)(ct,{size:12,"aria-hidden":"true"}),(0,E.jsx)("b",{className:"ui02-route-to",children:de.toRole}),de.toName?(0,E.jsx)("small",{children:de.toName}):null]}),(0,E.jsx)("time",{children:U.time})]}),(0,E.jsx)("p",{className:"ui02-bubble",children:U.text}),U.file?(0,E.jsxs)("button",{type:"button",className:"ui02-file",onClick:()=>Z(U.file),"aria-label":`查看示例附件「${U.file.name}」（不会打开真实文件）`,children:[(0,E.jsx)(Ze,{size:15,"aria-hidden":"true"}),(0,E.jsxs)("span",{children:[(0,E.jsx)("b",{children:U.file.name}),(0,E.jsx)("small",{children:U.file.meta})]}),(0,E.jsx)(ht,{size:13,"aria-hidden":"true"})]}):null]})]},U.id)})}),(0,E.jsxs)("div",{className:"ui02-dock",children:[(0,E.jsxs)("div",{className:"ui02-composer",children:[(0,E.jsxs)("div",{className:"ui02-composer-head",children:[(0,E.jsxs)("span",{className:"ui02-sendto",children:["发送到 ",(0,E.jsx)("b",{children:I})]}),(0,E.jsx)("div",{className:"ui02-mentions","aria-label":"插入 @ 岗位",children:Dn.map(U=>(0,E.jsx)("button",{type:"button",className:"ui02-mention",onClick:()=>xe(U.mention),"aria-label":`插入 ${U.label} 提及`,children:U.label},U.label))})]}),(0,E.jsxs)("div",{className:"ui02-composer-row",children:[(0,E.jsx)("button",{type:"button",className:`ui02-attach-btn${w?" is-on":""}`,onClick:ca,"aria-label":w?"移除示例附件":"添加示例附件（不会读取真实文件）","aria-pressed":!!w,title:"添加或移除示例附件（不读取真实文件）",children:(0,E.jsx)(ht,{size:17,"aria-hidden":"true"})}),(0,E.jsx)("textarea",{ref:f,rows:1,value:l,onChange:U=>u(U.target.value),onKeyDown:Ne,placeholder:"说点什么，@ 成员交办任务…（仅本地 UI 预览）","aria-label":"群聊输入框（仅本地 UI，不发送真实消息）","data-ui02-group-draft":l.length}),(0,E.jsxs)("button",{type:"button",className:"ui02-send-btn",onClick:St,"aria-label":"发送到本地预览消息区（不会发送真实消息）",children:[(0,E.jsx)(pi,{size:15,"aria-hidden":"true"}),(0,E.jsx)("span",{children:"发送"})]})]}),w?(0,E.jsxs)("div",{className:"ui02-draft-attach",children:[(0,E.jsxs)("span",{className:"ui02-attach-chip",children:[(0,E.jsx)(ht,{size:13,"aria-hidden":"true"}),(0,E.jsx)("span",{children:w}),(0,E.jsx)("small",{children:"示例附件 · 未上传"})]}),(0,E.jsx)("button",{type:"button",className:"ui02-mini-icon",onClick:()=>C(null),"aria-label":"移除草稿附件",children:(0,E.jsx)(Je,{size:13,"aria-hidden":"true"})})]}):null]}),(0,E.jsxs)("p",{className:"ui02-group-note",children:[(0,E.jsx)(ke,{size:13,"aria-hidden":"true"}),(0,E.jsx)("span",{children:"仅本地 UI 预览：输入、@ 提及、附件与发送只作用于本页；不写库、不发送真实消息、不通知成员，也不代表已接活。"})]})]})]})]})})]})}var to=require("react");var R=require("react/jsx-runtime");function Wt({page:e,appearance:a,children:t}){return(0,R.jsx)("div",{className:`ui02 ui02-library-page ui02-${e}-page`,"data-ui02-page":e,"data-ui02-dark":String(a.dark),"data-ui02-glow":a.glow?"on":"off",children:(0,R.jsx)("div",{className:"ui02-library",children:t})})}function Vt({eyebrow:e,title:a,lede:t,action:i,footNote:o,children:n}){return(0,R.jsxs)("section",{className:"ui02-list-card",children:[(0,R.jsxs)("div",{className:"ui02-list-head",children:[(0,R.jsxs)("div",{children:[(0,R.jsx)("span",{className:"ui02-eyebrow",children:e}),(0,R.jsx)("h2",{children:a}),(0,R.jsx)("p",{children:t})]}),i?(0,R.jsx)("div",{className:"ui02-list-action",children:i}):null]}),n,o?(0,R.jsxs)("p",{className:"ui02-list-foot",children:[(0,R.jsx)(ke,{size:13,"aria-hidden":"true"}),(0,R.jsx)("span",{children:o})]}):null]})}function jt({heading:e,label:a,children:t}){return(0,R.jsxs)("aside",{className:"ui02-detail-card","aria-label":a??e,children:[(0,R.jsx)("h3",{children:e}),t]})}function Xt({id:e,selected:a,leading:t,title:i,subtitle:o,status:n,tone:l="neutral",onSelect:u}){return(0,R.jsxs)("button",{type:"button",className:`ui02-row${a?" is-selected":""}`,"aria-pressed":a,"data-ui02-row":e,onClick:u,children:[(0,R.jsx)("span",{className:"ui02-row-lead",children:t}),(0,R.jsxs)("span",{className:"ui02-row-copy",children:[(0,R.jsx)("b",{children:i}),(0,R.jsx)("small",{children:o})]}),n?(0,R.jsx)(Ca,{tone:l,children:n}):null,(0,R.jsx)(qe,{size:16,className:"ui02-row-arrow","aria-hidden":"true"})]})}function md({appearance:e,notify:a}){let[t,i]=(0,to.useState)("lead"),o=ot(Eo,t),n=o.relatedPresetIds.map(l=>ot(Ji,l).name);return(0,R.jsxs)(Wt,{page:"team",appearance:e,children:[(0,R.jsx)(Vt,{eyebrow:"示例团队 · 青柚气泡水上新",title:"团队成员",lede:`共 ${Eo.length} 位虚构成员，用于展示岗位职责与协作关系。`,action:(0,R.jsxs)("button",{type:"button",className:"ui02-btn ui02-btn-soft",onClick:()=>a("仅预览：不会邀请成员、创建会话或修改真实团队。"),"aria-label":"邀请成员（仅预览）",children:[(0,R.jsx)(Pe,{size:15,"aria-hidden":"true"}),"邀请成员（预览）"]}),footNote:"成员为虚构示例，不显示在线人数或真实运行状态；实际成员以运行会话为准。",children:(0,R.jsx)("div",{className:"ui02-row-list",role:"group","aria-label":"团队成员列表（示例）",children:Eo.map(l=>(0,R.jsx)(Xt,{id:l.id,selected:l.id===o.id,onSelect:()=>i(l.id),leading:(0,R.jsx)(Re,{person:l.avatar,size:40}),title:l.role,subtitle:`${l.name} · ${l.sub}`},l.id))})}),(0,R.jsxs)(jt,{heading:"岗位资料",label:"成员详情",children:[(0,R.jsx)("div",{className:"ui02-detail-status",children:(0,R.jsx)(Ca,{tone:"neutral",children:"示例成员 · 未启动"})}),(0,R.jsx)(wt,{rows:[{label:"当前选择",value:(0,R.jsxs)("b",{children:[o.role," · ",o.name]})},{label:"说明",value:o.duty},{label:"工作范围",value:"按项目分配，可跨团队协作（示例）"},{label:"关联预设",value:n.length?n.join("、"):"暂无关联预设"}]}),(0,R.jsxs)("div",{className:"ui02-detail-block",children:[(0,R.jsx)("h4",{children:"职责要点"}),(0,R.jsx)("ul",{className:"ui02-bullets",children:o.responsibilities.map(l=>(0,R.jsx)("li",{children:l},l))})]}),(0,R.jsxs)("div",{className:"ui02-detail-actions",children:[(0,R.jsx)("button",{type:"button",className:"ui02-btn ui02-btn-primary",onClick:()=>a(`仅预览：不会派出任务、创建会话或启动成员「${o.role}」；当前团队为虚构示例。`),children:"@ 派活（预览）"}),(0,R.jsxs)(ea,{pageId:"group",className:"ui02-btn",title:"打开团队沟通（离线示例）",children:[(0,R.jsx)(Ve,{size:14,"aria-hidden":"true"}),"团队沟通"]})]}),(0,R.jsx)(_a,{children:_l})]})]})}function gd({appearance:e,notify:a}){let[t,i]=(0,to.useState)("ops"),o=ot(Ji,t);return(0,R.jsxs)(Wt,{page:"roles",appearance:e,children:[(0,R.jsx)(Vt,{eyebrow:"可复用工作方法",title:"岗位模板",lede:`预设决定如何执行，派活时再选择项目；共 ${Ji.length} 个示例模板。`,action:(0,R.jsxs)("button",{type:"button",className:"ui02-btn ui02-btn-soft",onClick:()=>a("仅预览：不会新建岗位预设、创建成员或启动会话。"),"aria-label":"新建岗位预设（仅预览）",children:[(0,R.jsx)(Pe,{size:15,"aria-hidden":"true"}),"新建岗位（预览）"]}),footNote:"共享岗位只引用同一份预设配置，不复制；以上模板均为离线示例。",children:(0,R.jsx)("div",{className:"ui02-row-list",role:"group","aria-label":"岗位预设模板列表（示例）",children:Ji.map(n=>(0,R.jsx)(Xt,{id:n.id,selected:n.id===o.id,onSelect:()=>i(n.id),leading:(0,R.jsx)(Re,{person:n.avatar,size:40}),title:n.name,subtitle:n.summary},n.id))})}),(0,R.jsxs)(jt,{heading:"岗位资料",label:"岗位预设详情",children:[(0,R.jsx)("div",{className:"ui02-detail-status",children:(0,R.jsx)(Ca,{tone:"neutral",children:"示例模板 · 未启用"})}),(0,R.jsx)(wt,{rows:[{label:"当前选择",value:(0,R.jsx)("b",{children:o.name})},{label:"说明",value:o.summary},{label:"工作范围",value:"按项目分配，可跨团队协作（示例）"},{label:"交付物",value:o.deliverables.join("、")}]}),(0,R.jsxs)("div",{className:"ui02-detail-block",children:[(0,R.jsx)("h4",{children:"职责要点"}),(0,R.jsx)("ul",{className:"ui02-bullets",children:o.duties.map(n=>(0,R.jsx)("li",{children:n},n))})]}),(0,R.jsx)("div",{className:"ui02-detail-actions",children:(0,R.jsxs)("button",{type:"button",className:"ui02-btn ui02-btn-primary",onClick:()=>a(`仅预览：不会使用预设「${o.name}」创建成员、预设或运行会话；派活时再选择项目。`),children:[(0,R.jsx)(ce,{size:14,"aria-hidden":"true"}),"使用此预设（预览）"]})}),(0,R.jsx)(_a,{children:$l})]})]})}function xd({appearance:e,scope:a,notify:t}){let[i,o]=(0,to.useState)("qingyou"),n=ot(Tn,i),l=a.workspaceLabel?`${a.workspaceLabel}（示例）`:"尚未选择示例工作区";return(0,R.jsxs)(Wt,{page:"projects",appearance:e,children:[(0,R.jsx)(Vt,{eyebrow:"项目空间",title:"在做的项目",lede:`按项目组织任务、对话和参考资料；当前示例空间：${a.spaceLabel}。`,action:(0,R.jsxs)("button",{type:"button",className:"ui02-btn ui02-btn-soft",onClick:()=>t("仅预览：不会创建、归档或修改真实项目，也不会关联真实目录。"),"aria-label":"新建项目（仅预览）",children:[(0,R.jsx)(Pe,{size:15,"aria-hidden":"true"}),"新建项目（预览）"]}),footNote:"项目只保存交付范围与关联示例；当前不会读取或写入真实项目数据。",children:(0,R.jsx)("div",{className:"ui02-row-list",role:"group","aria-label":"项目列表（示例）",children:Tn.map(u=>(0,R.jsx)(Xt,{id:u.id,selected:u.id===n.id,onSelect:()=>o(u.id),leading:(0,R.jsx)("span",{className:"ui02-row-ico",children:(0,R.jsx)(pa,{size:19,"aria-hidden":"true"})}),title:u.name,subtitle:u.subtitle,status:u.statusLabel,tone:Bn[u.status]??"neutral"},u.id))})}),(0,R.jsxs)(jt,{heading:"项目详情",label:"项目详情",children:[(0,R.jsx)("div",{className:"ui02-detail-status",children:(0,R.jsxs)(Ca,{tone:Bn[n.status]??"neutral",children:[n.statusLabel," · 示例项目"]})}),(0,R.jsx)(wt,{rows:[{label:"当前选择",value:(0,R.jsx)("b",{children:n.name})},{label:"说明",value:n.description},{label:"当前示例空间",value:a.spaceLabel},{label:"关联工作区",value:l},{label:"下一步（示例）",value:n.nextStep},{label:"关联任务",value:n.relatedTaskIds.length?`${n.relatedTaskIds.length} 项示例任务`:"暂无关联任务"},{label:"参考资料",value:n.materials.join("、")}]}),(0,R.jsxs)("div",{className:"ui02-detail-actions",children:[(0,R.jsx)("button",{type:"button",className:"ui02-btn ui02-btn-primary",onClick:()=>t(`仅预览：不会修改项目「${n.name}」、归档状态或真实工作区关联。`),children:"编辑项目（预览）"}),(0,R.jsxs)(ea,{pageId:"tasks",className:"ui02-btn",title:"查看我的任务（离线示例）",children:[(0,R.jsx)(Rt,{size:14,"aria-hidden":"true"}),"我的任务"]}),(0,R.jsxs)(ea,{pageId:"group",className:"ui02-btn",title:"打开项目群聊（离线示例）",children:[(0,R.jsx)(Ve,{size:14,"aria-hidden":"true"}),"项目群聊"]})]}),(0,R.jsx)(_a,{children:"项目只跟踪交付范围；岗位预设不是项目成员。示例工作区仅用于布局演示，不读取真实目录。"})]})]})}function hd({appearance:e,notify:a}){let[t,i]=(0,to.useState)("task-poster"),o=ot(Fo,t);return(0,R.jsxs)(Wt,{page:"tasks",appearance:e,children:[(0,R.jsx)(Vt,{eyebrow:"任务中心 · 示例",title:zn,lede:`${Wl} 共 ${Fo.length} 个示例任务，均不会真实执行。`,action:(0,R.jsx)(Ca,{tone:"neutral",children:"全部任务 · 示例"}),footNote:"任务状态、交接方向与阶段进度均为离线示例，不代表真实运行或回执。",children:(0,R.jsx)("div",{className:"ui02-row-list",role:"group","aria-label":"任务列表（示例）",children:Fo.map(n=>(0,R.jsx)(Xt,{id:n.id,selected:n.id===o.id,onSelect:()=>i(n.id),leading:(0,R.jsx)("span",{className:"ui02-row-ico",children:(0,R.jsx)(Rt,{size:19,"aria-hidden":"true"})}),title:n.title,subtitle:`${n.routeFrom} → ${n.routeTo}`,status:n.statusLabel,tone:En[n.status]??"neutral"},n.id))})}),(0,R.jsxs)(jt,{heading:"当前进度",label:"任务进度详情",children:[(0,R.jsx)("div",{className:"ui02-detail-status",children:(0,R.jsxs)(Ca,{tone:En[o.status]??"neutral",children:[o.statusLabel," · 示例任务"]})}),(0,R.jsx)(wt,{rows:[{label:"当前选择",value:(0,R.jsx)("b",{children:o.title})},{label:"所属项目",value:zn},{label:"交接方向",value:`${o.routeFrom} → ${o.routeTo}`},{label:"当前状态",value:o.statusLabel},{label:"说明",value:o.summary}]}),(0,R.jsxs)("div",{className:"ui02-detail-block",children:[(0,R.jsx)("h4",{children:"阶段进度（示例）"}),(0,R.jsx)("ol",{className:"ui02-steps",children:o.steps.map((n,l)=>(0,R.jsxs)("li",{className:`is-${n.state}`,children:[(0,R.jsx)("i",{children:n.state==="done"?(0,R.jsx)(ve,{size:12,"aria-hidden":"true"}):l+1}),(0,R.jsx)("span",{children:n.label}),(0,R.jsx)("small",{children:n.state==="done"?"已完成（示例）":n.state==="active"?"当前阶段（示例）":"未开始（示例）"})]},n.label))})]}),(0,R.jsxs)("div",{className:"ui02-detail-actions",children:[(0,R.jsx)("button",{type:"button",className:"ui02-btn ui02-btn-primary",onClick:()=>a(`仅预览：不会修改任务「${o.title}」的状态、阶段或负责人，也不会通知任何成员。`),children:"更新任务状态（预览）"}),(0,R.jsxs)(ea,{pageId:"review",className:"ui02-btn",title:"查看待我审核（离线示例）",onClick:()=>a("仅预览：正在前往「待我审核」查看示例稿件，不改变真实审核状态。"),children:[(0,R.jsx)(Ba,{size:14,"aria-hidden":"true"}),"查看待我审核"]})]}),(0,R.jsxs)(_a,{children:[o.note," 所有阶段仅为示例，不会创建真实运行记录或回执。"]})]})]})}var bd=require("react");var me=require("react/jsx-runtime");function vd({appearance:e,notify:a}){let[t,i]=(0,bd.useState)("copy-2"),o=ot(Uo,t);return(0,me.jsxs)(Wt,{page:"review",appearance:e,children:[(0,me.jsxs)(Vt,{eyebrow:"业务复核 · 青柚气泡水上新",title:"内容审核",lede:Vl,action:(0,me.jsxs)(Ca,{tone:"warn",children:[Uo.length," 项待复核 · 示例"]}),footNote:"业务审核只针对内容成果，区别于工具权限审批；示例稿件与审核意见均为虚构数据。",children:[(0,me.jsxs)("div",{className:"ui02-review-passage","aria-label":"当前稿件摘录（示例）",children:[(0,me.jsxs)("div",{className:"ui02-review-passage-head",children:[(0,me.jsxs)("span",{className:"ui02-tag",children:[o.kind," · ",o.version]}),(0,me.jsxs)("small",{children:["来源：",o.source]})]}),(0,me.jsxs)("p",{children:["“",o.excerptBefore,(0,me.jsx)("mark",{children:o.flagged}),o.excerptAfter,"”"]}),(0,me.jsx)("small",{className:"ui02-review-passage-note",children:"划线处为示例规则提示的待核实表述，是否修改由人工判断。"})]}),(0,me.jsx)("div",{className:"ui02-row-list",role:"group","aria-label":"待我审核的示例稿件",children:Uo.map(n=>(0,me.jsx)(Xt,{id:n.id,selected:n.id===o.id,onSelect:()=>i(n.id),leading:(0,me.jsx)(Re,{person:n.avatar,size:38}),title:`${n.title} · ${n.version}`,subtitle:`${n.fromRole} · ${n.statusLabel}`,status:n.id===o.id?"当前查看":n.statusLabel,tone:n.id===o.id?"accent":"warn"},n.id))})]}),(0,me.jsxs)(jt,{heading:"审核意见",label:"当前审核稿件意见",children:[(0,me.jsx)("div",{className:"ui02-detail-status",children:(0,me.jsxs)(Ca,{tone:"warn",children:[o.statusLabel," · 业务审核"]})}),(0,me.jsx)(wt,{rows:[{label:"当前选择",value:(0,me.jsxs)("b",{children:[o.title," · ",o.version]})},{label:"送审岗位",value:o.fromRole},{label:"来源",value:o.source}]}),(0,me.jsxs)("div",{className:"ui02-detail-block",children:[(0,me.jsx)("h4",{children:"问题说明"}),(0,me.jsx)("p",{className:"ui02-review-note",children:o.note})]}),(0,me.jsxs)("div",{className:"ui02-detail-block",children:[(0,me.jsx)("h4",{children:"修改建议"}),(0,me.jsx)("p",{className:"ui02-review-suggestion",children:o.suggestion})]}),(0,me.jsxs)("div",{className:"ui02-detail-block",children:[(0,me.jsx)("h4",{children:"流转记录（示例）"}),(0,me.jsx)("ol",{className:"ui02-history",children:o.history.map(n=>(0,me.jsx)("li",{children:n},n))})]}),(0,me.jsxs)("div",{className:"ui02-detail-actions",children:[(0,me.jsxs)("button",{type:"button",className:"ui02-btn ui02-btn-danger",onClick:()=>a(`仅预览：仅记录对「${o.title}」的退回修改意见（示例），不会写回原稿、通知成员或改变真实审核状态。`),children:[(0,me.jsx)(Vi,{size:14,"aria-hidden":"true"}),"退回修改"]}),(0,me.jsxs)("button",{type:"button",className:"ui02-btn ui02-btn-primary",onClick:()=>a(`仅预览：「${o.title}」不会真正通过或存档，也未写入任何审核记录。`),children:[(0,me.jsx)(ve,{size:15,"aria-hidden":"true"}),"通过并存档"]})]}),(0,me.jsx)(_a,{children:jl})]})]})}var Fn=require("react");var O=require("react/jsx-runtime"),Qo=[{id:"lead",person:"lead",label:"AI总管",sub:"乔木 · 总指挥台",mention:"AI总管",x:50,y:30},{id:"product",person:"product",label:"产品营销策划专家",sub:"林夏 · 卖点与场景",mention:"产品营销策划专家",x:26,y:44},{id:"designer",person:"designer",label:"视觉设计",sub:"小满 · 主视觉",mention:"视觉设计",x:62,y:43},{id:"writer",person:"writer",label:"内容创作",sub:"阿言 · 文案与脚本",mention:"内容创作",x:41,y:50},{id:"commerce",person:"commerce",label:"电商转化",sub:"陆川 · 详情页",mention:"电商转化",x:76,y:52},{id:"sales",person:"sales",label:"私域销售",sub:"苏禾 · 社群问答",mention:"私域销售",x:26,y:63},{id:"reviewer",person:"reviewer",label:"内容合规审核",sub:"方舟 · 事实与用语",mention:"内容合规审核",x:63,y:64},{id:"me",person:"me",label:"我的工位",sub:"汇总与确认",mention:"我",x:47,y:74}],Oc=[.2,.4,.6,.8],Fc=Oc.flatMap(e=>[`${_e(0,e).x.toFixed(1)},${_e(0,e).y.toFixed(1)} ${_e(1,e).x.toFixed(1)},${_e(1,e).y.toFixed(1)}`,`${_e(e,0).x.toFixed(1)},${_e(e,0).y.toFixed(1)} ${_e(e,1).x.toFixed(1)},${_e(e,1).y.toFixed(1)}`]),Uc=[_e(.2,.46),_e(.58,.46),_e(.58,.8),_e(.2,.8)].map(e=>`${e.x.toFixed(1)},${e.y.toFixed(1)}`).join(" "),qc=[_e(.46,.2),_e(.84,.2),_e(.84,.54),_e(.46,.54)].map(e=>`${e.x.toFixed(1)},${e.y.toFixed(1)}`).join(" ");function _e(e,a){return{x:480+(e-a)*380,y:300+(e+a-1)*186}}function yt({x:e,y:a,tone:t}){return(0,O.jsxs)("g",{className:`ui02-iso-desk is-${t}`,transform:`translate(${e} ${a})`,children:[(0,O.jsx)("ellipse",{cx:"0",cy:"34",rx:"64",ry:"18",className:"ui02-iso-desk-shadow"}),(0,O.jsx)("polygon",{points:"-60,0 0,30 0,41 -60,11",className:"ui02-iso-desk-side"}),(0,O.jsx)("polygon",{points:"0,30 60,0 60,11 0,41",className:"ui02-iso-desk-side is-dark"}),(0,O.jsx)("polygon",{points:"0,-30 60,0 0,30 -60,0",className:"ui02-iso-desk-top"}),(0,O.jsx)("polygon",{points:"-22,-18 2,-6 26,-18 2,-30",className:"ui02-iso-screen"}),(0,O.jsx)("polygon",{points:"-12,-15 2,-8 16,-15 2,-22",className:"ui02-iso-key"}),(0,O.jsx)("ellipse",{cx:"38",cy:"6",rx:"7",ry:"4",className:"ui02-iso-mug"})]})}function On({x:e,y:a,scale:t=1}){return(0,O.jsxs)("g",{className:"ui02-iso-plant",transform:`translate(${e} ${a}) scale(${t})`,children:[(0,O.jsx)("ellipse",{cx:"0",cy:"22",rx:"26",ry:"9",className:"ui02-iso-plant-shadow"}),(0,O.jsx)("polygon",{points:"-14,-4 14,-4 10,24 -10,24",className:"ui02-iso-pot"}),(0,O.jsx)("ellipse",{cx:"0",cy:"-4",rx:"15",ry:"5",className:"ui02-iso-pot-rim"}),(0,O.jsx)("path",{d:"M0 -8 C-6 -28 -24 -30 -28 -18 C-18 -12 -8 -6 0 -8 Z",className:"ui02-iso-leaf"}),(0,O.jsx)("path",{d:"M0 -8 C6 -34 26 -36 30 -20 C20 -12 8 -6 0 -8 Z",className:"ui02-iso-leaf"}),(0,O.jsx)("path",{d:"M0 -8 C-2 -32 4 -52 12 -48 C16 -34 10 -16 0 -8 Z",className:"ui02-iso-leaf is-deep"})]})}function wd({appearance:e,draft:a,setDraft:t,notify:i}){let[o,n]=(0,Fn.useState)("scene"),[l,u]=(0,Fn.useState)("lead"),w=Qo.find(b=>b.id===l)??Qo[0];function C(){let b=$t(a,w.mention);b.value!==a&&(t(b.value),i(`仅预览：已把 @${w.mention} 填入共享草稿（未发送，也不会启动 3D 工位、成员或会话）。`))}return(0,O.jsxs)("div",{className:"ui02 ui02-space","data-ui02-page":"space","data-ui02-dark":String(e.dark),"data-ui02-glow":e.glow?"on":"off",children:[(0,O.jsxs)(Gt,{active:"space",children:[(0,O.jsxs)("div",{className:"ui02-segment",role:"group","aria-label":"空间展示方式",children:[(0,O.jsx)("button",{type:"button",className:o==="scene"?"is-active":"","aria-pressed":o==="scene",onClick:()=>n("scene"),children:"示例场景"}),(0,O.jsx)("button",{type:"button",className:o==="list"?"is-active":"","aria-pressed":o==="list",onClick:()=>n("list"),children:"工位列表"})]}),(0,O.jsxs)("span",{className:"ui02-offline-tag",children:[(0,O.jsx)(Ge,{size:13,"aria-hidden":"true"}),"离线占位"]})]}),o==="scene"?(0,O.jsx)("section",{className:"ui02-diorama-card","aria-label":"3D 空间示例场景（离线占位）",children:(0,O.jsx)("div",{className:"ui02-diorama-wrap",children:(0,O.jsxs)("div",{className:"ui02-diorama","data-ui02-scene":"sample",role:"group","aria-label":"内容工作室 3D 空间示例场景：等距平台、工位、绿植与八个岗位占位（离线示例）",children:[(0,O.jsx)("span",{className:"ui02-scene-sun","aria-hidden":"true"}),(0,O.jsx)("span",{className:"ui02-cloud is-one","aria-hidden":"true"}),(0,O.jsx)("span",{className:"ui02-cloud is-two","aria-hidden":"true"}),(0,O.jsxs)("div",{className:"ui02-scene-head",children:[(0,O.jsxs)("span",{className:"ui02-scene-chip",children:[(0,O.jsx)(gi,{size:14,"aria-hidden":"true"}),"3D 空间 · 工位示意"]}),(0,O.jsxs)("span",{className:"ui02-offline-tag",children:[(0,O.jsx)(Ge,{size:13,"aria-hidden":"true"}),"示例场景 · 无真实 3D 引擎"]})]}),(0,O.jsxs)("svg",{className:"ui02-iso",viewBox:"0 0 960 560","aria-hidden":"true",focusable:"false",children:[(0,O.jsx)("ellipse",{cx:"480",cy:"524",rx:"350",ry:"20",className:"ui02-iso-shadow"}),(0,O.jsx)("polygon",{points:"100,300 480,486 480,508 100,322",className:"ui02-iso-side-left"}),(0,O.jsx)("polygon",{points:"860,300 480,486 480,508 860,322",className:"ui02-iso-side-right"}),(0,O.jsx)("polygon",{points:"480,114 860,300 480,486 100,300",className:"ui02-iso-top"}),Fc.map((b,k)=>(0,O.jsx)("polyline",{points:b,className:"ui02-iso-tile"},k)),(0,O.jsx)("polygon",{points:"480,132 830,300 480,469 130,300",className:"ui02-iso-border"}),(0,O.jsx)("polygon",{points:Uc,className:"ui02-iso-rug is-a"}),(0,O.jsx)("polygon",{points:qc,className:"ui02-iso-rug is-b"}),(0,O.jsx)("ellipse",{cx:"470",cy:"390",rx:"134",ry:"44",className:"ui02-iso-rug is-c"}),(0,O.jsx)("ellipse",{cx:"480",cy:"188",rx:"112",ry:"46",className:"ui02-iso-dais-ring"}),(0,O.jsx)("ellipse",{cx:"480",cy:"182",rx:"88",ry:"35",className:"ui02-iso-dais"}),(0,O.jsx)("ellipse",{cx:"480",cy:"178",rx:"60",ry:"23",className:"ui02-iso-dais-inner"}),(0,O.jsx)(yt,{x:250,y:228,tone:"teal"}),(0,O.jsx)(yt,{x:445,y:300,tone:"cool"}),(0,O.jsx)(yt,{x:595,y:224,tone:"warm"}),(0,O.jsx)(yt,{x:730,y:272,tone:"warm"}),(0,O.jsx)(yt,{x:250,y:334,tone:"teal"}),(0,O.jsx)(yt,{x:604,y:342,tone:"cool"}),(0,O.jsx)(yt,{x:452,y:402,tone:"warm"}),(0,O.jsx)(On,{x:156,y:326}),(0,O.jsx)(On,{x:814,y:336,scale:.86}),(0,O.jsx)(On,{x:702,y:430,scale:.72}),(0,O.jsxs)("g",{className:"ui02-iso-sign",transform:"translate(182 242)",children:[(0,O.jsx)("ellipse",{cx:"0",cy:"40",rx:"34",ry:"10",className:"ui02-iso-plant-shadow"}),(0,O.jsx)("polygon",{points:"-30,0 0,15 0,36 -30,21",className:"ui02-iso-board-side"}),(0,O.jsx)("polygon",{points:"0,15 30,0 30,21 0,36",className:"ui02-iso-board-side is-dark"}),(0,O.jsx)("polygon",{points:"0,-15 30,0 0,15 -30,0",className:"ui02-iso-board-top"})]}),(0,O.jsxs)("g",{className:"ui02-iso-sign",transform:"translate(776 408)",children:[(0,O.jsx)("ellipse",{cx:"0",cy:"40",rx:"34",ry:"10",className:"ui02-iso-plant-shadow"}),(0,O.jsx)("polygon",{points:"-30,0 0,15 0,36 -30,21",className:"ui02-iso-board-side"}),(0,O.jsx)("polygon",{points:"0,15 30,0 30,21 0,36",className:"ui02-iso-board-side is-dark"}),(0,O.jsx)("polygon",{points:"0,-15 30,0 0,15 -30,0",className:"ui02-iso-board-top"})]})]}),Qo.map(b=>{let k=b.id===w.id;return(0,O.jsxs)("button",{type:"button",className:`ui02-seat${k?" is-selected":""}`,style:{left:`${b.x}%`,top:`${b.y}%`},"aria-label":`选择示例工位「${b.label}」（${b.sub}，离线占位）`,"aria-pressed":k,"data-ui02-seat":b.id,onClick:()=>u(b.id),children:[(0,O.jsx)(Re,{person:b.person,size:30}),(0,O.jsxs)("span",{className:"ui02-seat-copy",children:[(0,O.jsx)("b",{children:b.label}),(0,O.jsx)("small",{children:b.sub})]})]},b.id)}),(0,O.jsx)("span",{className:"ui02-scene-foot",children:"静态 SVG / CSS 等距示例场景 · 不加载真实 3D 引擎、模型或成员数据"})]})})}):(0,O.jsxs)("section",{className:"ui02-space-list-card","aria-label":"示例工位列表",children:[(0,O.jsx)("div",{className:"ui02-list-head",children:(0,O.jsxs)("div",{children:[(0,O.jsx)("span",{className:"ui02-eyebrow",children:"工位列表 · 离线示例"}),(0,O.jsx)("h2",{children:"内容工作室 · 8 个示例工位"}),(0,O.jsx)("p",{children:"与示例场景一一对应；所有工位均为占位状态，不代表真实成员在线或已分配。"})]})}),(0,O.jsx)("div",{className:"ui02-seat-list",children:Qo.map(b=>{let k=b.id===w.id;return(0,O.jsxs)("button",{type:"button",className:`ui02-row${k?" is-selected":""}`,"aria-pressed":k,"data-ui02-seat":b.id,onClick:()=>u(b.id),children:[(0,O.jsx)(Re,{person:b.person,size:38}),(0,O.jsxs)("span",{className:"ui02-row-copy",children:[(0,O.jsx)("b",{children:b.label}),(0,O.jsx)("small",{children:b.sub})]}),(0,O.jsx)("span",{className:"ui02-pill ui02-tone-neutral",children:"示例占位 · 未启动"})]},b.id)})})]}),(0,O.jsxs)("section",{className:"ui02-seat-detail","aria-label":"当前工位说明","data-ui02-seat-detail":w.id,children:[(0,O.jsxs)("div",{className:"ui02-seat-detail-main",children:[(0,O.jsx)(Re,{person:w.person,size:42}),(0,O.jsxs)("div",{children:[(0,O.jsx)("span",{className:"ui02-tag",children:"示例工位 · 未启动"}),(0,O.jsx)("b",{children:w.label}),(0,O.jsxs)("p",{children:[w.sub,"；此工位是静态示例占位，不代表真实成员在线、已分配或已就座。"]})]})]}),(0,O.jsxs)("div",{className:"ui02-seat-detail-actions",children:[(0,O.jsxs)("button",{type:"button",className:"ui02-btn ui02-btn-primary",onClick:C,"aria-label":`把 @${w.mention} 填入共享草稿（仅预览）`,children:[(0,O.jsx)(mi,{size:15,"aria-hidden":"true"}),"填入 @岗位 到草稿"]}),(0,O.jsx)("button",{type:"button",className:"ui02-btn ui02-btn-ghost",onClick:()=>i("仅预览：3D 空间是静态 CSS/SVG 示例场景，不会移动真实视角、创建工位、启动成员或加载 3D 模型。"),children:"场景说明（预览）"})]})]})]})}var yd=qt({pageId:"control",component:fd},{pageId:"space",component:wd},{pageId:"group",component:pd},{pageId:"team",component:md},{pageId:"roles",component:gd},{pageId:"architecture",component:cd},{pageId:"projects",component:xd},{pageId:"tasks",component:hd},{pageId:"review",component:vd});var lo=require("react");function Id(e,a){let t=a.trim();if(!t)return{next:e,added:!1};let i=e.replace(/\r\n/g,`
`);return i.includes(t)?{next:e,added:!1}:i.trim()?{next:`${i.trimEnd()}

${t}`,added:!0}:{next:t,added:!0}}function da(e){return Array.from(e.replace(/\s+/g,"")).length}function Ld(e){return Array.from(e).length}function oe(e,a){let t=a.trim();return`${e}：${t||"（待补充）"}`}var Yo=[{id:"neighbor",label:"邻家分享",summary:"像给隔壁工位的同事递一杯茶，先讲自己的真实感受。",keywords:"松弛 · 具体 · 有同理心",sample:"说真的，我第一次泡它，只是为了少喝一口奶茶。"},{id:"consultant",label:"克制顾问",summary:"先给判断，再拆依据；少用形容词，多讲条件与取舍。",keywords:"冷静 · 有条理 · 留余地",sample:"如果你只在意三件事——不甜、不苦、不用烧水，那它值得试。"},{id:"host",label:"热忱主理人",summary:"从原料与工艺讲起，把做产品的认真讲成看得见的细节。",keywords:"有温度 · 细节控 · 有主张",sample:"这袋茶我们改了四次配比，才把青柑香留在现在这个位置。"},{id:"sharp",label:"犀利拆解",summary:"先指出常见误区，再用对比把结论说清楚，不绕弯子。",keywords:"直接 · 对照 · 有锋芒",sample:"别急着用热水冲。青柑乌龙用冷水泡，反而更清甜。"}];function io(e){return Yo.find(a=>a.id===e)??Yo[0]}var Un={account:"阿澄的工位茶单",tagline:"把工位下午三点，泡成一杯不费劲的好茶。",audience:"22–35 岁、久坐办公室、想喝点有味道又怕糖的上班族",voice:"先给结论，再讲体感；常用「说真的」「简单说」",pillars:"周一工位茶单 · 周三配料表拆解 · 周五冷泡实测",boundaries:"不承诺疗效或减脂；不制造身材焦虑；不贬低竞品；不编造检测数据。",styleId:"neighbor"};function kd(e){let a=io(e.styleId);return["【人设账号卡 · 示例】",oe("账号",e.account),oe("一句话定位",e.tagline),oe("目标读者",e.audience),`表达风格：${a.label}（${a.keywords}）`,oe("语气关键词",e.voice),oe("内容支柱",e.pillars),oe("写作边界",e.boundaries)].join(`
`)}var qn={account:"阿澄的工位茶单",identity:"山野冷萃联合主理人 · 前快消品牌内容策划（示例身份）",tagline:"不劝你戒奶茶，只帮你把下午那杯泡得更好喝。",audience:"22–35 岁、每天在工位坐满 8 小时的上班族，以及刚入职场、想低成本改善下午茶的新人。",painPoints:"想喝有味道的饮品又怕糖；想自己泡茶但嫌烧水洗杯麻烦；看了很多配料表术语，还是不知道怎么选。",brandStory:"我在办公室喝了五年下午茶，最常做的动作是：在奶茶软件里加入购物车，再默默删掉。后来开始自己带茶，又发现烧水、洗杯、等降温，每一步都在劝退。山野冷萃想做的，是把「认真喝一杯好茶」的门槛降到一只手就能完成。",catchphrases:"先别急着烧水。 / 好喝这件事，可以省事一点。 / 配料表不会骗人，但口味要自己试。",columns:"周一工位茶单（场景种草） / 周三配料表拆解（知识科普） / 周五冷泡实测（对比测评）",sample:"第一次冷泡青柑乌龙，我只用了半瓶常温矿泉水，放进冰箱就去开会了。回来的时候茶汤是浅浅的金色，入口先是青柑的清香，咽下去才慢慢返出乌龙的回甘。那一刻我确认：省事的茶，也可以是好喝的茶。",boundaries:"不承诺疗效或减脂；不制造身材焦虑；不贬低竞品；不编造检测数据；商务合作单独标注，不与日常推荐混写。",styleId:"consultant"};function Cd(e){let a=io(e.styleId);return["【人设档案 · 示例】",oe("账号",e.account),oe("身份背景",e.identity),oe("一句话定位",e.tagline),oe("目标读者",e.audience),oe("受众痛点",e.painPoints),`表达风格：${a.label}（${a.keywords}）`,oe("品牌故事",e.brandStory),oe("口头禅",e.catchphrases),oe("内容栏目",e.columns),oe("代表样例",e.sample),oe("写作边界",e.boundaries)].join(`
`)}var _n={name:"山野冷萃 · 青柑乌龙",category:"无糖冷泡茶（袋泡）",spec:"8g × 12 袋 / 盒；单袋独立铝箔包装",price:"49 元 / 盒（建议零售价）",ingredients:"乌龙茶、青柑皮、柑橘果皮提取物；0 糖、0 脂肪配方。",craft:"整叶乌龙轻度焙火，青柑皮低温干燥；支持冷水直接浸泡，冷藏 4 小时风味最佳。",audience:"办公室久坐人群、控糖人群、出差与通勤时想喝有味道饮品的人。",sellingPoints:["冷水也能出香：不用烧水，一瓶常温水即可冷泡。","青柑配乌龙：果香在前、茶韵在后，不靠甜味撑口感。","独立小袋：8g 一袋，放进口袋或抽屉，办公室随取随泡。"],caution:"避免使用「刮油、降糖、治疗」等功效化表述；冲泡时间与风味描述需与真实检测保持一致。",masterDoc:`【产品一页纸 · 示例母文档】
一、它是什么
山野冷萃·青柑乌龙是一款面向办公室人群的无糖冷泡茶。把「烧水、洗杯、等茶凉」压缩成三步：撕袋、放进随行杯、加常温水。

二、为什么做它
下午三点，很多人想要的不是第二杯咖啡，而是一口有味道、又不甜腻的水。瓶装茶饮方便但口味单一，传统热泡茶又需要设备与时间。

三、怎么泡
8g 茶袋 + 500ml 常温水，室温静置 2 小时或冷藏 4 小时。风味最清甜的时间窗是 4–6 小时，不建议隔夜。

四、怎么讲
先说场景，再说「不用烧水、0 糖、独立小袋」三个理由；口感上诚实描述青柑果香与乌龙回甘，不夸大。

五、不能说什么
不承诺疗效、减脂、降糖；不把「0 糖」延伸成「随便喝」。价格、规格与保质期以正式产品资料为准。`};function Sd(e){let a=[e.name,e.category,e.spec,e.price,e.ingredients,e.craft,e.audience,e.sellingPoints,e.caution,e.masterDoc];return{filled:a.filter(i=>typeof i=="string"?i.trim().length>0:i.some(o=>o.trim().length>0)).length,total:a.length}}function Nd(e){let a=e.sellingPoints.filter(t=>t.trim()).map((t,i)=>`${i+1}. ${t.trim()}`);return["【产品中心 · 资料卡（示例）】",oe("产品名",e.name),oe("品类",e.category),oe("规格",e.spec),oe("建议零售价",e.price),oe("配方与成分",e.ingredients),oe("工艺与冲泡",e.craft),oe("适用人群",e.audience),`核心卖点：
${a.length>0?a.join(`
`):"（待补充）"}`,oe("表达注意",e.caution),`母文档：
${e.masterDoc.trim()||"（待补充）"}`].join(`
`)}var $n={coreAudience:"22–35 岁、每天在工位坐 6 小时以上、下午想喝有味道饮品又在意糖分的上班族；也包括经常出差、住酒店不方便烧水的人。",painPoints:"奶茶和含糖饮料喝完有负担；热泡茶要烧水、洗杯、等降温；无糖瓶装茶选择少，常被评价为「像喝水」。",scenes:"下午三点的工位、连续开会后的间隙、通勤地铁上提前泡好、出差住酒店用矿泉水冷泡。",alternatives:"含糖瓶装茶饮与现制奶茶、便利店热泡茶、咖啡、自己买散茶配茶具。",differences:"与含糖茶饮比，0 糖且果香来自青柑皮；与热泡茶比，冷泡不苦、无需热水；与普通无糖茶比，青柑香气更有辨识度，独立小袋更适合随行。",proof:"计划用三组真实测评支撑：4 小时冷泡风味记录、与 3 款无糖瓶装茶的盲测偏好、办公室 30 人一周复泡意愿。当前均未执行，仅作方案示例。",claim:"给办公室下午三点的一杯无糖冷泡青柑乌龙：不用烧水，拧开一瓶常温矿泉水就能泡。",guardrail:"对外不使用「减脂、刮油、降糖、提神抗疲劳」等功效词；「不苦」「果香」以真实评测记录为准；价格与规格发布前二次校验。"},_c=[{id:"coreAudience",label:"核心人群具体到生活状态"},{id:"scenes",label:"至少写清两个消费场景"},{id:"differences",label:"差异点有明确参照对象"},{id:"proof",label:"支撑证据注明是否已执行"},{id:"claim",label:"一句话主张包含人群与利益"},{id:"guardrail",label:"写出对外表达的合规边界"}];function Pd(e){return _c.map(a=>{let t=e[a.id].trim().length,i=a.id==="claim"?t>0&&t<=60:t>=8;return{id:a.id,label:a.label,ok:i,detail:a.id==="claim"?`主张 ${t}/60 字`:t>0?`已写 ${t} 字`:"尚未填写"}})}function Md(e){return["【产品定位 · 一页纸（示例）】",oe("核心人群",e.coreAudience),oe("人群痛点",e.painPoints),oe("典型场景",e.scenes),oe("现有替代方案",e.alternatives),oe("差异点",e.differences),oe("支撑证据",e.proof),oe("一句话定位",e.claim),oe("表达边界",e.guardrail)].join(`
`)}var Hn="山野冷萃青柑乌龙新品上市：0 糖、不用烧水、青柑配乌龙，面向办公室下午三点想喝点有味道的人。",Gn=[{id:"curiosity",label:"好奇"},{id:"scene",label:"场景"},{id:"benefit",label:"利益"},{id:"contrarian",label:"反常识"},{id:"list",label:"清单"}];function Kt(e){return e==="all"?"全部":e==="custom"?"我的草稿":Gn.find(a=>a.id===e)?.label??"其他"}var Dd=[{id:"t01",angle:"curiosity",title:"办公室下午三点，为什么同事都在泡一袋青柑？",why:"用「同事都在做」制造轻微从众好奇，不点名品牌，留出点开理由。",placement:"封面大字 · 信息流首行"},{id:"t02",angle:"scene",title:"开会前 3 分钟，我把奶茶换成了这杯青柑乌龙",why:"具体时间点加可复制的替代动作，让读者立刻想到自己的下午。",placement:"小红书标题 · 短视频开场"},{id:"t03",angle:"benefit",title:"0 糖也能有果香？这杯冷泡茶把下午的嘴馋接住了",why:"把「0 糖」与「有果香」的疑问摆出来，再用「嘴馋」贴近真实动机。",placement:"信息流投放 · 商品卡"},{id:"t04",angle:"contrarian",title:"冷泡茶不苦，可能不是茶叶的功劳",why:"反常识句式让人想看解释，正文可以自然带出青柑皮与冷泡工艺。",placement:"公众号次条 · 视频封面"},{id:"t05",angle:"list",title:"工位抽屉里常备的 5 样东西，第 4 样救了我的下午",why:"清单加悬念数字，信息密度高，适合收藏型笔记。",placement:"小红书收藏向 · 微信次条"},{id:"t06",angle:"scene",title:"只有一瓶矿泉水，也能泡出一杯像样的乌龙茶",why:"把「不用烧水」的条件限制变成画面，适合出差与办公室场景。",placement:"短视频口播开头 · 朋友圈"},{id:"t07",angle:"curiosity",title:"第一口像橘子皮，第二口才懂它的好",why:"用真实、略带反差的口感描述勾起好奇，同时管理预期。",placement:"测评笔记 · 评论区置顶"},{id:"t08",angle:"benefit",title:"不用烧水、不用洗杯子，打工人下午茶可以这么省事",why:"连续两个「不用」直接说清省事利益，目标人群一眼能懂。",placement:"职场号转载 · 信息流"},{id:"t09",angle:"contrarian",title:"别急着用热水泡青柑乌龙，冷着喝反而更清甜",why:"以纠错口吻给出行动指令，能激发「我是不是泡错了」的点击。",placement:"公众号主标题 · 短视频钩子"},{id:"t10",angle:"list",title:"三分钟能做完的工位下午茶，我只留了这一个办法",why:"「三分钟」降低行动门槛，「只留一个」强化推荐感。",placement:"收藏向笔记 · 社群分享"}];function Ad(e,a){return a==="all"?[...e]:e.filter(t=>t.angle===a)}function Zo(e,a){return a==="all"?e.length:e.filter(t=>t.angle===a).length}function Td(e){return[`【标题引用 · ${Kt(e.angle)}】`,`标题：${e.title}`,`切入角度：${Kt(e.angle)}`,`适用位置：${e.placement}`,`为什么可能有效：${e.why}`].join(`
`)}function zd(e,a){let t=a.trim();return{id:`custom-${e}`,angle:"custom",title:t,why:"由你在本页补充的标题草稿，未经过外部数据验证。",placement:"自定义候选 · 待人工评估"}}var Wn={title:"三十秒讲清：办公室下午三点，怎么泡一杯青柑乌龙",goal:"新品上市种草｜让办公室人群记住「不用烧水、0 糖、青柑乌龙」三个关键词。",shots:[{id:"v1",title:"开场钩子",duration:3,visual:"办公室下午三点，主角盯着电脑，手边是一杯没喝完的奶茶。屏幕大字：下午三点，别再硬扛。",line:"下午三点，你是不是又想点一杯奶茶？先别急，给我三十秒。",subtitle:"下午三点，先别点奶茶"},{id:"v2",title:"痛点共鸣",duration:6,visual:"快速切三个画面：打哈欠、看配料表皱眉、外卖软件里奶茶加入购物车又删掉。",line:"想喝点有味道的，又怕太甜；想自己泡茶，又懒得烧水洗杯子。",subtitle:"有味道 / 又怕甜 / 懒得烧水"},{id:"v3",title:"产品亮相",duration:6,visual:"桌面推近：一盒山野冷萃青柑乌龙，抽出独立茶袋，青柑皮与乌龙茶叶特写。",line:"我最近换成了这个——山野冷萃青柑乌龙，独立小袋，撕开就能泡。",subtitle:"青柑乌龙 · 独立小袋"},{id:"v4",title:"冷泡演示",duration:8,visual:"分屏演示：撕袋、放进随行杯、倒入一瓶常温矿泉水；时间字幕跳到冷藏 4 小时。",line:"不用烧水。一袋茶、一瓶常温水，放进冰箱四个小时，就有一杯带果香的乌龙。",subtitle:"一袋 + 一瓶常温水 + 4 小时"},{id:"v5",title:"口感与信任",duration:8,visual:"倒茶入杯，青柑香气与茶汤特写；屏幕角标：0 糖配方。主角真实试喝，点头。",line:"第一口是青柑的清香，后面是乌龙的茶韵，不甜也不苦。最打动我的是，它真的省事。",subtitle:"青柑清香 · 乌龙回韵 · 0 糖"},{id:"v6",title:"收尾行动",duration:5,visual:"主角把茶盒放进工位抽屉，对镜头举杯；屏幕出现「工位茶单 · 04」收藏提示，不出现购买二维码。",line:"想换掉下午那杯甜饮的，先收藏这期工位茶单；下期我们测冷泡 6 小时和 8 小时的区别。",subtitle:"收藏工位茶单 · 下期见"}]},Rd=["小红书视频","抖音","视频号"],Vn=[{id:"9:16",label:"9:16 竖屏"},{id:"3:4",label:"3:4 幕布"},{id:"16:9",label:"16:9 横屏"}];function Jo(e,a=600){return Number.isFinite(e)?Math.min(a,Math.max(0,Math.round(e))):0}function oo(e){let a=0;return e.map((t,i)=>{let o=Jo(t),n=a;return a+=o,{index:i+1,start:n,end:a,duration:o}})}function Ee(e){let a=Number.isFinite(e)?Math.max(0,Math.round(e)):0,t=Math.floor(a/60),i=a%60;return`${String(t).padStart(2,"0")}:${String(i).padStart(2,"0")}`}function Xe(e){return String(e+1).padStart(2,"0")}function Ed(e,a){let t=oo(e.shots.map(l=>l.duration)),i=t.length>0?t[t.length-1].end:0,o=["【视频脚本 · 初稿（示例）】",oe("标题",e.title),oe("目标",e.goal),`平台 / 画幅：${a.platform} · ${a.ratio}`,`总时长：${Ee(i)}`].join(`
`),n=e.shots.map((l,u)=>{let w=t[u]??{start:0,end:0,duration:0,index:u+1};return[`${Ee(w.start)}–${Ee(w.end)}｜镜头 ${Xe(u)} ${l.title.trim()||"未命名镜头"}`,oe("画面",l.visual),oe("口播",l.line),oe("字幕",l.subtitle)].join(`
`)});return[o,...n].join(`

`)}var jn={title:"新品首发直播｜山野冷萃青柑乌龙 · 晚间场",goal:"让新观众在 40 分钟内记住「不用烧水、0 糖、青柑乌龙」，完成一次冷泡演示与集中答疑。",segments:[{id:"l1",name:"暖场与今日主题",minutes:5,visual:"主播在桌前展示随行杯与一瓶常温水，背景屏显示直播主题，助播在评论区置顶今日流程。",talk:"晚上好，欢迎来到山野冷萃的新品尝鲜场。今晚只做一件事：把青柑乌龙怎么泡、适合谁、喝起来是什么味道，用四十分钟讲清楚。",interaction:"评论区扣「工位」，看看今晚有多少人和我们一样，下午三点总想喝点有味道的。"},{id:"l2",name:"下午三点的难题",minutes:7,visual:"镜头切到三张手卡：奶茶、热泡茶、无糖瓶装茶，分别对应「怕甜」「嫌麻烦」「不够香」。",talk:"先说个熟悉的场景：下午三点，想喝点什么，但奶茶太甜，自己泡茶又要烧水洗杯，最后只好灌两口白水。",interaction:"你是哪一种？扣 1 怕甜，扣 2 嫌麻烦，扣 3 觉得无糖茶没味道。"},{id:"l3",name:"新品亮相与三个理由",minutes:10,visual:"产品盒与青柑皮、乌龙茶叶特写，屏幕依次出现三个关键词：不用烧水、青柑加乌龙、独立小袋。",talk:"所以我们带来了山野冷萃青柑乌龙。第一个理由，不用烧水；第二个理由，青柑的果香配乌龙的茶韵；第三个理由，8 克独立小袋，抽屉里放两袋就能出门。",interaction:"喜欢青柑香气的扣「柑」，更在意茶味的扣「茶」，我看看今晚哪边的朋友多。"},{id:"l4",name:"冷泡演示与口感描述",minutes:8,visual:"主播撕袋、把茶袋放进透明随行杯、倒入常温矿泉水，展示提前冷藏 4 小时的成品；倒出一小杯试喝。",talk:"看，撕开、放进杯子、倒常温水，就这么三步。这杯是提前泡了四个小时的。倒出来颜色是清亮的浅金，闻起来先是青柑的清香，喝下去后面有乌龙的回甘，不甜，也不涩。",interaction:"家里没有冰箱也能做吗？能的，常温放两小时，记得别放隔夜。想试冷泡的扣「泡」。"},{id:"l5",name:"答疑与下单提醒",minutes:10,visual:"主播回到桌前，屏幕滚动展示高频问题：多少钱、多少袋、保质期、能不能热泡；旁边展示购物车序号。",talk:"最后集中回答几个问题：一盒 12 袋，每袋 8 克，建议零售价 49 元；保质期和具体批次以包装标注为准。想喝热的也可以，但用 85 度左右的水快速出汤，别闷太久。",interaction:"还有问题打在评论区，助播会逐条记下。喜欢的家人可以点开购物车 1 号链接看看，不着急下单，先去评论区告诉我们你最想先试冷泡还是热泡。"}]},Bd=["视频号","抖音","小红书直播"];function Od(e,a){let t=oo(e.segments.map(l=>l.minutes)),i=t.length>0?t[t.length-1].end:0,o=["【直播脚本 · 初稿（示例）】",oe("主题",e.title),oe("目标",e.goal),`平台：${a.platform}`,`总时长：${i} 分钟（${t.length} 个段落）`].join(`
`),n=e.segments.map((l,u)=>{let w=t[u]??{start:0,end:0,duration:0,index:u+1};return[`${Ee(w.start*60)}–${Ee(w.end*60)}｜第 ${w.index} 段 ${l.name.trim()||"未命名段落"}（${w.duration} 分钟）`,oe("画面 / 动作",l.visual),oe("讲解",l.talk),oe("互动",l.interaction)].join(`
`)});return[o,...n].join(`

`)}var Xn={title:"工位下午茶｜青柑乌龙冷泡，真的不苦吗？",cover:"下午三点，泡一袋青柑",body:`下午三点，我又开始在工位上翻零食了。

以前我的解决办法是点奶茶，但连续喝一周，最先腻的是钱包，第二是舌头——甜味过去以后，嘴里反而更干。

这周换成冷泡茶：一袋青柑乌龙 + 一瓶常温水，出门前放进冰箱，到公司刚好能喝。

先说味道。
第一口是青柑皮那种清清爽爽的柑橘香，不冲；咽下去之后才有乌龙的回甘。它不甜，所以如果你平时只喝全糖奶茶，第一口可能会觉得淡。

再说三个我觉得值得的理由：
1. 不用烧水。办公室里只要有饮水机或常温矿泉水就行。
2. 独立小袋。抽屉里放两个，临时开会也能带上。
3. 0 糖。下午想喝点有味道的东西，不用再靠甜饮料撑过去。

要注意的是：冷泡放冰箱 4 小时更好喝，别放到隔夜；如果你喜欢浓一点的茶味，可以少加一点水。

你们下午三点最想喝什么？评论区告诉我，下周我继续测同系列另一款。`,tags:["办公室下午茶","冷泡茶","无糖茶饮","工位好物","青柑乌龙"]},no=[{id:"warm",label:"青柑暖橙",hint:"用主色做暖调封面"},{id:"ink",label:"墨色书签",hint:"深色底、浅色字"},{id:"paper",label:"素纸留白",hint:"浅底、细描边"}],ro=[{id:"journal",label:"日记体",hint:"自然分段，保留叙述感"},{id:"checklist",label:"清单体",hint:"每段前加序号标记，突出条理"}];function Kn(e){return e.replace(/^[#＃\s]+/g,"").replace(/\s+/g,"").trim()}function Fd(e,a){let t=Kn(a);return t?e.includes(t)?{tags:[...e],added:!1,reason:"duplicate"}:t.length>16?{tags:[...e],added:!1,reason:"too-long"}:e.length>=10?{tags:[...e],added:!1,reason:"limit"}:{tags:[...e,t],added:!0}:{tags:[...e],added:!1,reason:"empty"}}function Ud(e,a){return e.filter(t=>t!==a)}function Qn(e){let a=e.body.split(/\n+/).map(t=>t.trim()).filter(Boolean);return{titleLength:da(e.title),bodyLength:da(e.body),paragraphCount:a.length,tagCount:e.tags.length,coverLength:da(e.cover)}}function qd(e){let a=Qn(e);return[{id:"title",label:"标题在 20 字以内",ok:a.titleLength>0&&a.titleLength<=20,detail:`${a.titleLength}/20 字`},{id:"body",label:"正文不超过 1000 字",ok:a.bodyLength>0&&a.bodyLength<=1e3,detail:`${a.bodyLength}/1000 字`},{id:"paragraph",label:"正文至少 3 段短段",ok:a.paragraphCount>=3,detail:`当前 ${a.paragraphCount} 段`},{id:"tags",label:"话题 3–10 个",ok:a.tagCount>=3&&a.tagCount<=10,detail:`当前 ${a.tagCount} 个`},{id:"question",label:"结尾有互动提问",ok:/[？?]/.test(e.body),detail:/[？?]/.test(e.body)?"检测到问句":"暂未检测到问句"},{id:"cover",label:"封面文案 16 字以内",ok:a.coverLength>0&&a.coverLength<=16,detail:`${a.coverLength}/16 字`}]}function _d(e){let a=e.tags.map(t=>`#${t}`).join(" ");return["【小红书笔记 · 初稿（示例）】",oe("标题",e.title),oe("封面文案",e.cover),"",e.body.trim()||"（正文待补充）","",`话题：${a||"（未添加话题）"}`].join(`
`)}var Yn={title:"把下午三点还给自己：一杯无糖冷泡茶的工位实践",digest:"不烧水、不加糖。一只随行杯和一瓶常温水，如何在工位上泡出一杯带果香的乌龙？",body:`下午三点，是工位上最容易破功的时刻。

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

明天下午三点，不妨也给自己泡一杯。`},so=[{id:"magazine",label:"留白杂志",hint:"大留白、细线分隔，适合品牌观察"},{id:"scroll",label:"书卷夜读",hint:"衬线正文，适合随笔与故事"},{id:"brief",label:"清爽简报",hint:"小标题更醒目，适合方法清单"}];function Zn(e){let a=[];for(let t of e.replace(/\r\n/g,`
`).split(`
`)){let i=t.trim();if(i)if(i.startsWith("## ")){let o=i.slice(3).trim();o&&a.push({kind:"heading",text:o})}else if(i.startsWith("> ")){let o=i.slice(2).trim();o&&a.push({kind:"quote",text:o})}else a.push({kind:"paragraph",text:i})}return a}function Jn(e){let a=Zn(e.body);return{titleLength:da(e.title),digestLength:da(e.digest),bodyLength:da(e.body),readingMinutes:Math.max(1,Math.ceil(da(e.body)/400)),headingCount:a.filter(t=>t.kind==="heading").length,paragraphCount:a.filter(t=>t.kind==="paragraph").length,blockCount:a.length}}function $d(e){let a=Jn(e);return[{id:"title",label:"标题在 64 字以内",ok:a.titleLength>0&&a.titleLength<=64,detail:`${a.titleLength}/64 字`},{id:"digest",label:"摘要不超过 120 字",ok:a.digestLength>0&&a.digestLength<=120,detail:`${a.digestLength}/120 字`},{id:"headings",label:"至少 2 个小标题",ok:a.headingCount>=2,detail:`当前 ${a.headingCount} 个`},{id:"length",label:"正文不少于 200 字",ok:a.bodyLength>=200,detail:`当前 ${a.bodyLength} 字`},{id:"paragraph",label:"至少 3 个正文段落",ok:a.paragraphCount>=3,detail:`当前 ${a.paragraphCount} 段`}]}function Hd(e){return["【公众号文章 · 初稿（示例）】",oe("标题",e.title),oe("摘要",e.digest),"",e.body.trim()||"（正文待补充）"].join(`
`)}var aa={persona:[{label:"表达偏好：先给结论，再讲体感",source:"人设与写作风格 / 风格卡（示例）"},{label:"禁用词：最、第一、绝对",source:"品牌规范 / 广告用语（示例）"}],archive:[{label:"受众洞察：下午三点嘴馋但怕甜",source:"项目资料 / 消费者访谈摘要（示例）"},{label:"代表样例：冷泡实测笔记 3 篇",source:"知识库 / 风格范例（示例）"}],"product-hub":[{label:"规格与价格以正式产品卡为准",source:"知识库 / 产品与规则（示例）"},{label:"冷泡 4 小时风味最佳",source:"产品手册 / 冲泡说明（示例）"}],position:[{label:"核心人群：办公室久坐、怕甜怕麻烦",source:"项目资料 / 上市简报（示例）"},{label:"禁用功效词：刮油、降糖、减脂",source:"品牌规范 / 合规清单（示例）"}],titles:[{label:"高收藏标题多用具体时间点与清单",source:"知识库 / 爆款标题样例（示例）"},{label:"口吻：像同事分享，不像广告",source:"人设与写作风格（示例）"}],"video-script":[{label:"前三秒必须出现具体场景或问题",source:"方法卡 / 短视频脚本（示例）"},{label:"不出现功效承诺与夸张对比",source:"品牌规范 / 合规清单（示例）"}],"live-script":[{label:"价格与规格口径以正式产品卡为准",source:"知识库 / 产品与规则（示例）"},{label:"互动优先用二选一或数字回复",source:"方法卡 / 直播话术（示例）"}],xiaohongshu:[{label:"正文短段，一段不超过三行",source:"人设与写作风格（示例）"},{label:"不承诺疗效，不写「喝了就瘦」",source:"品牌规范 / 合规清单（示例）"}],"wechat-article":[{label:"长文结构：场景切入 → 拆解 → 边界 → 收束",source:"方法卡 / 公众号写作（示例）"},{label:"引用数据必须标注来源与时间",source:"品牌规范 / 内容审核（示例）"}]};var nt=require("react");var G=require("react/jsx-runtime");function ta(e){let[a,t]=(0,nt.useState)("所有修改只保留在当前页面内存中，刷新后恢复示例内容。");function i(o){t(o),e(`UI 预览 · ${o}`)}return{feedback:a,announce:i}}function ia(e,a,t,i){let o=Id(e.draft,t);if(!o.added){a(`${i}已在共享草稿中，没有重复写入。`);return}e.setDraft(o.next),a(`${i}已引用到共享草稿（仅本页内存，不发送给模型）。`)}function oa({pageId:e,variant:a,eyebrow:t,icon:i,title:o,description:n,actions:l,feedback:u,asideLabel:w,aside:C,children:b}){let[k,N]=(0,nt.useState)(!0),B=(0,nt.useId)(),M=`${B}-heading`,F=`${B}-aside`;return(0,G.jsxs)("div",{className:"ui05","data-ui05-page":e,"data-ui05-variant":a,children:[(0,G.jsxs)("section",{className:"ui05-brief","aria-labelledby":M,children:[(0,G.jsxs)("div",{className:"ui05-brief-head",children:[(0,G.jsx)("span",{className:"ui05-brief-icon","aria-hidden":"true",children:(0,G.jsx)(i,{size:18,strokeWidth:1.75})}),(0,G.jsxs)("div",{className:"ui05-brief-copy",children:[(0,G.jsx)("span",{className:"ui05-eyebrow",children:t}),(0,G.jsx)("h2",{id:M,children:o}),(0,G.jsx)("p",{children:n})]})]}),l?(0,G.jsx)("div",{className:"ui05-brief-actions",children:l}):null]}),(0,G.jsxs)("div",{className:"ui05-statusline",children:[(0,G.jsxs)("span",{className:"ui05-local-tag",children:[(0,G.jsx)(bi,{size:12,strokeWidth:1.9,"aria-hidden":"true"})," 离线样例 · 仅内存"]}),(0,G.jsxs)("span",{className:"ui05-feedback",role:"status","aria-live":"polite",children:[(0,G.jsx)(ke,{size:13,strokeWidth:1.75,"aria-hidden":"true"}),(0,G.jsx)("span",{children:u})]}),(0,G.jsxs)("button",{type:"button",className:"ui05-btn ui05-btn-ghost ui05-aside-toggle","aria-expanded":k,"aria-controls":F,onClick:()=>N(x=>!x),children:[k?(0,G.jsx)(Fi,{size:15,strokeWidth:1.75,"aria-hidden":"true"}):(0,G.jsx)(Ui,{size:15,strokeWidth:1.75,"aria-hidden":"true"}),k?"收起条件栏":"展开条件栏"]})]}),(0,G.jsxs)("div",{className:"ui05-grid","data-aside":k?"open":"closed",children:[(0,G.jsx)("div",{className:"ui05-main",children:b}),(0,G.jsx)("aside",{id:F,className:"ui05-aside",hidden:!k,"aria-label":w??"条件栏与记忆引用",children:C})]})]})}function Ue({title:e,hint:a,badge:t,children:i}){return(0,G.jsxs)("section",{className:"ui05-aside-card",children:[(0,G.jsxs)("header",{className:"ui05-aside-head",children:[(0,G.jsx)("h3",{children:e}),t?(0,G.jsx)("span",{className:"ui05-mini-badge",children:t}):null]}),a?(0,G.jsx)("p",{className:"ui05-aside-hint",children:a}):null,(0,G.jsx)("div",{className:"ui05-aside-body",children:i})]})}function Ke({children:e,confirmLabel:a,className:t,onArm:i,onConfirm:o}){let[n,l]=(0,nt.useState)(!1);return(0,G.jsx)("button",{type:"button",className:`${t??"ui05-btn ui05-btn-ghost"} ${n?"is-armed":""}`.trim(),"data-armed":n?"true":"false","aria-live":"polite",onClick:()=>{if(!n){l(!0),i?.();return}l(!1),o()},onBlur:()=>l(!1),children:n?a:e})}function na({draft:e,setDraft:a,assistant:t,announce:i}){let o=e.trim();return(0,G.jsxs)(Ue,{title:"共享草稿",badge:`${Ld(e)} 字符`,hint:"与右侧 AI 对话共用同一份草稿；这里只改动本页内存，不发送给模型。",children:[o?(0,G.jsx)("blockquote",{className:"ui05-draft-snippet",children:o}):(0,G.jsxs)("p",{className:"ui05-draft-empty",children:[(0,G.jsx)(Ze,{size:15,strokeWidth:1.75,"aria-hidden":"true"}),(0,G.jsx)("span",{children:"草稿为空。点击页面里的「引用到草稿」，把当前内容放进这里，右侧助手会看到同一份文字。"})]}),(0,G.jsxs)("div",{className:"ui05-aside-actions",children:[(0,G.jsxs)("button",{type:"button",className:"ui05-btn ui05-btn-primary ui05-btn-block",onClick:()=>{t.openPanel(),i("右侧 AI 对话与当前页面共用草稿；不会创建新会话，也不会自动发送。")},children:[(0,G.jsx)(Ve,{size:15,strokeWidth:1.75,"aria-hidden":"true"})," 打开 AI 助手看草稿"]}),o?(0,G.jsx)(Ke,{className:"ui05-btn ui05-btn-ghost ui05-btn-block",confirmLabel:"再点一次清空草稿",onArm:()=>i("再次点击将清空共享草稿，只影响本地内存。"),onConfirm:()=>{a(""),i("共享草稿已清空（仅本页内存）。")},children:"清空共享草稿"}):null]})]})}function ra({items:e}){return(0,G.jsxs)(Ue,{title:"记忆引用（示例）",badge:"只读样例",hint:"以下为界面演示用的只读引用，未连接 MyBrain / Memory Engine，不会注入真实会话或写回记忆库。",children:[(0,G.jsx)("ul",{className:"ui05-memory-list",children:e.map(a=>(0,G.jsxs)("li",{children:[(0,G.jsx)("span",{className:"ui05-memory-icon","aria-hidden":"true",children:(0,G.jsx)($i,{size:13,strokeWidth:1.75})}),(0,G.jsxs)("div",{children:[(0,G.jsx)("b",{children:a.label}),(0,G.jsx)("small",{children:a.source})]})]},`${a.label}-${a.source}`))}),(0,G.jsxs)("p",{className:"ui05-aside-foot",children:[(0,G.jsx)(Fe,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," 示例引用仅供写作时对照，不代表已授权召回。"]})]})}function Qt({items:e}){return(0,G.jsx)("ul",{className:"ui05-checklist",children:e.map(a=>(0,G.jsxs)("li",{"data-ok":a.ok?"true":"false",children:[(0,G.jsx)("span",{className:"ui05-check-icon","aria-hidden":"true",children:a.ok?(0,G.jsx)(ve,{size:12,strokeWidth:2.2}):(0,G.jsx)(Ri,{size:12,strokeWidth:2.2})}),(0,G.jsxs)("span",{className:"ui05-check-copy",children:[(0,G.jsx)("b",{children:a.label}),(0,G.jsx)("small",{children:a.detail})]}),(0,G.jsx)("em",{children:a.ok?"通过":"待调整"})]},a.id))})}function Ie({label:e,value:a,onChange:t,placeholder:i,hint:o,maxLength:n,wide:l}){let u=(0,nt.useId)();return(0,G.jsxs)("div",{className:`ui05-field ${l?"ui05-field-wide":""}`.trim(),children:[(0,G.jsxs)("label",{className:"ui05-field-label",htmlFor:u,children:[(0,G.jsx)("span",{children:e}),n?(0,G.jsxs)("em",{children:[a.length,"/",n]}):null]}),(0,G.jsx)("input",{id:u,className:"ui05-input",type:"text",value:a,placeholder:i,maxLength:n,onChange:w=>t(w.target.value)}),o?(0,G.jsx)("small",{className:"ui05-field-hint",children:o}):null]})}function ge({label:e,value:a,onChange:t,placeholder:i,hint:o,maxLength:n,rows:l=4,wide:u=!0}){let w=(0,nt.useId)();return(0,G.jsxs)("div",{className:`ui05-field ${u?"ui05-field-wide":""}`.trim(),children:[(0,G.jsxs)("label",{className:"ui05-field-label",htmlFor:w,children:[(0,G.jsx)("span",{children:e}),n?(0,G.jsxs)("em",{children:[a.length,"/",n]}):null]}),(0,G.jsx)("textarea",{id:w,className:"ui05-textarea",value:a,placeholder:i,rows:l,maxLength:n,onChange:C=>t(C.target.value)}),o?(0,G.jsx)("small",{className:"ui05-field-hint",children:o}):null]})}function Sa({ariaLabel:e,value:a,onChange:t,options:i,size:o="md"}){return(0,G.jsx)("div",{className:`ui05-segmented ui05-segmented-${o}`,role:"group","aria-label":e,children:i.map(n=>{let l=n.value===a,u=n.icon;return(0,G.jsxs)("button",{type:"button",className:l?"is-active":"","aria-pressed":l,onClick:()=>{l||t(n.value)},children:[u?(0,G.jsx)(u,{size:14,strokeWidth:1.75,"aria-hidden":"true"}):null,(0,G.jsx)("span",{children:n.label})]},n.value)})})}function Yt({ariaLabel:e,value:a,onChange:t,options:i}){return(0,G.jsx)("div",{className:"ui05-choices",role:"group","aria-label":e,children:i.map(o=>{let n=o.value===a;return(0,G.jsxs)("button",{type:"button",className:`ui05-choice ${n?"is-active":""}`.trim(),"aria-pressed":n,"data-choice":o.value,onClick:()=>{n||t(o.value)},children:[(0,G.jsxs)("span",{className:"ui05-choice-top",children:[(0,G.jsx)("b",{children:o.label}),n?(0,G.jsx)(ve,{size:13,strokeWidth:2.1,"aria-hidden":"true"}):null]}),o.description?(0,G.jsx)("small",{children:o.description}):null,o.hint?(0,G.jsx)("em",{children:o.hint}):null]},o.value)})})}function Zt({children:e}){return(0,G.jsxs)("p",{className:"ui05-action-note",children:[(0,G.jsx)(ke,{size:13,strokeWidth:1.75,"aria-hidden":"true"}),(0,G.jsx)("span",{children:e})]})}var z=require("react/jsx-runtime");function er(e){let a=e.variant==="archive",[t,i]=(0,lo.useState)(Un),[o,n]=(0,lo.useState)(qn),{feedback:l,announce:u}=ta(e.notify),w=(0,lo.useId)(),C=a?o.styleId:t.styleId,b=io(C);function k(P){let x=io(P).label;a?n(v=>({...v,styleId:P})):i(v=>({...v,styleId:P})),u(`表达风格已切换为「${x}」，预览中的风格关键词、示范句与引用草稿会同步使用该风格。`)}function N(){a?n(qn):i(Un),u("已恢复示例内容，本页手动修改被清除。")}function B(){let P=a?Cd(o):kd(t);ia(e,u,P,a?"人设档案":"人设账号卡")}let M=(0,z.jsxs)(z.Fragment,{children:[(0,z.jsxs)(Ke,{className:"ui05-btn ui05-btn-ghost",confirmLabel:"再点一次确认重置",onArm:()=>u("再次点击将恢复示例内容，本页手动修改会被清除。"),onConfirm:N,children:[(0,z.jsx)(ye,{size:15,strokeWidth:1.75,"aria-hidden":"true"})," 重置示例"]}),(0,z.jsxs)("button",{type:"button",className:"ui05-btn ui05-btn-primary",onClick:B,children:[(0,z.jsx)(De,{size:15,strokeWidth:1.75,"aria-hidden":"true"})," 引用到草稿"]})]}),F=(0,z.jsxs)(z.Fragment,{children:[(0,z.jsxs)(Ue,{title:"表达风格",badge:"条件",hint:"选择后立即更新预览里的风格关键词与示范句，引用草稿时也会写入所选风格。",children:[(0,z.jsx)(Yt,{ariaLabel:"表达风格",value:C,onChange:k,options:Yo.map(P=>({value:P.id,label:P.label,description:P.summary}))}),(0,z.jsxs)("div",{className:"ui05-style-sample",children:[(0,z.jsx)("span",{children:"风格示范"}),(0,z.jsx)("q",{children:b.sample})]})]}),(0,z.jsx)(na,{draft:e.draft,setDraft:e.setDraft,assistant:e.assistant,announce:u}),(0,z.jsx)(ra,{items:aa[a?"archive":"persona"]})]});return(0,z.jsx)(oa,{pageId:a?"archive":"persona",variant:e.variant,eyebrow:a?"内容创作 · 人设底稿":"内容创作 · 人设与风格",icon:a?fi:je,title:a?"一份随时能翻的完整人设底稿":"把口吻定下来，再去写第一句",description:a?"把身份、受众痛点、品牌故事与代表样例收进同一页。修改任意字段，上方封面与风格示范会立即更新。":"先决定「谁在说、对谁说、说到哪为止」。修改字段或切换表达风格，预览名片会实时变化；所有改动只留在本页内存。",actions:M,feedback:l,aside:F,asideLabel:"人设条件栏与记忆引用",children:a?(0,z.jsxs)(z.Fragment,{children:[(0,z.jsxs)("section",{className:"ui05-card ui05-archive-preview","aria-labelledby":w,children:[(0,z.jsxs)("div",{className:"ui05-card-head",children:[(0,z.jsxs)("div",{children:[(0,z.jsx)("span",{className:"ui05-kicker",children:"实时预览"}),(0,z.jsx)("h3",{id:w,children:"人设档案封面"})]}),(0,z.jsxs)("span",{className:"ui05-pill",children:[b.label," · 示例"]})]}),(0,z.jsxs)("div",{className:"ui05-archive-hero",children:[(0,z.jsx)("span",{className:"ui05-avatar","aria-hidden":"true",children:"澄"}),(0,z.jsxs)("div",{className:"ui05-profile-copy",children:[(0,z.jsx)("span",{className:"ui05-kicker",children:o.identity.trim()||"身份背景待补充"}),(0,z.jsx)("h4",{children:o.account.trim()||"未命名账号"}),(0,z.jsx)("p",{className:"ui05-profile-tagline",children:o.tagline.trim()||"写一句让人记住你的定位。"})]})]}),(0,z.jsxs)("dl",{className:"ui05-profile-grid",children:[(0,z.jsxs)("div",{children:[(0,z.jsx)("dt",{children:"目标读者"}),(0,z.jsx)("dd",{children:o.audience.trim()||"待补充"})]}),(0,z.jsxs)("div",{children:[(0,z.jsx)("dt",{children:"受众痛点"}),(0,z.jsx)("dd",{children:o.painPoints.trim()||"待补充"})]}),(0,z.jsxs)("div",{children:[(0,z.jsx)("dt",{children:"内容栏目"}),(0,z.jsx)("dd",{children:o.columns.trim()||"待补充"})]}),(0,z.jsxs)("div",{children:[(0,z.jsx)("dt",{children:"口头禅 / 风格关键词"}),(0,z.jsxs)("dd",{children:[o.catchphrases.trim()||"待补充"," ",(0,z.jsxs)("span",{className:"ui05-inline-style",children:["· ",b.keywords]})]})]})]}),(0,z.jsxs)("blockquote",{className:"ui05-style-quote",children:[(0,z.jsx)("span",{children:"代表样例"}),(0,z.jsxs)("p",{children:["“",o.sample.trim()||"尚未填写代表样例。","”"]})]})]}),(0,z.jsxs)("section",{className:"ui05-card",children:[(0,z.jsxs)("div",{className:"ui05-card-head",children:[(0,z.jsxs)("div",{children:[(0,z.jsx)("span",{className:"ui05-kicker",children:"可编辑字段"}),(0,z.jsx)("h3",{children:"身份、故事与表达"})]}),(0,z.jsx)("span",{className:"ui05-pill",children:"本地草稿 · 未保存"})]}),(0,z.jsxs)("div",{className:"ui05-form-grid",children:[(0,z.jsx)(Ie,{label:"账号名",value:o.account,onChange:P=>n(x=>({...x,account:P})),placeholder:"例如：阿澄的工位茶单"}),(0,z.jsx)(Ie,{label:"身份背景",value:o.identity,onChange:P=>n(x=>({...x,identity:P})),placeholder:"用一句话说清你是谁、凭什么由你来说"}),(0,z.jsx)(Ie,{label:"一句话定位",value:o.tagline,onChange:P=>n(x=>({...x,tagline:P})),placeholder:"读者记住你的那句话",wide:!0}),(0,z.jsx)(Ie,{label:"目标读者",value:o.audience,onChange:P=>n(x=>({...x,audience:P})),placeholder:"年龄、处境与正在面对的问题",wide:!0}),(0,z.jsx)(ge,{label:"受众痛点",value:o.painPoints,onChange:P=>n(x=>({...x,painPoints:P})),rows:2,placeholder:"他们嘴上在抱怨什么，真正想要什么"}),(0,z.jsx)(ge,{label:"品牌故事 / 经历",value:o.brandStory,onChange:P=>n(x=>({...x,brandStory:P})),rows:4,placeholder:"为什么由你来做这件事"}),(0,z.jsx)(ge,{label:"口头禅",value:o.catchphrases,onChange:P=>n(x=>({...x,catchphrases:P})),rows:2,placeholder:"用 / 分隔，最多留三句真正会说的话"}),(0,z.jsx)(ge,{label:"内容栏目",value:o.columns,onChange:P=>n(x=>({...x,columns:P})),rows:2,placeholder:"固定栏目名 + 一句话说明"}),(0,z.jsx)(ge,{label:"代表样例",value:o.sample,onChange:P=>n(x=>({...x,sample:P})),rows:4,hint:"选一段最能代表口吻的原文，作为后续写作的风格锚点。",placeholder:"粘贴或写下 100 字左右的代表段落"}),(0,z.jsx)(ge,{label:"写作边界 / 不说什么",value:o.boundaries,onChange:P=>n(x=>({...x,boundaries:P})),rows:3,placeholder:"禁用词、不能承诺的事、必须标注的信息"})]})]})]}):(0,z.jsxs)(z.Fragment,{children:[(0,z.jsxs)("section",{className:"ui05-card ui05-persona-preview","aria-labelledby":w,children:[(0,z.jsxs)("div",{className:"ui05-card-head",children:[(0,z.jsxs)("div",{children:[(0,z.jsx)("span",{className:"ui05-kicker",children:"实时预览"}),(0,z.jsx)("h3",{id:w,children:"账号名片"})]}),(0,z.jsx)("span",{className:"ui05-pill",children:"修改即更新 · 示例"})]}),(0,z.jsxs)("div",{className:"ui05-profile",children:[(0,z.jsx)("span",{className:"ui05-avatar","aria-hidden":"true",children:"澄"}),(0,z.jsxs)("div",{className:"ui05-profile-copy",children:[(0,z.jsxs)("span",{className:"ui05-kicker",children:[b.label," · 人设样例"]}),(0,z.jsx)("h4",{children:t.account.trim()||"未命名账号"}),(0,z.jsx)("p",{className:"ui05-profile-tagline",children:t.tagline.trim()||"写一句让人记住你的定位。"}),(0,z.jsx)("div",{className:"ui05-tag-row",children:b.keywords.split(" · ").map(P=>(0,z.jsx)("span",{className:"ui05-tag ui05-tag-accent",children:P},P))})]})]}),(0,z.jsxs)("dl",{className:"ui05-profile-grid",children:[(0,z.jsxs)("div",{children:[(0,z.jsx)("dt",{children:"目标读者"}),(0,z.jsx)("dd",{children:t.audience.trim()||"待补充"})]}),(0,z.jsxs)("div",{children:[(0,z.jsx)("dt",{children:"内容支柱"}),(0,z.jsx)("dd",{children:t.pillars.trim()||"待补充"})]}),(0,z.jsxs)("div",{children:[(0,z.jsx)("dt",{children:"语气关键词"}),(0,z.jsx)("dd",{children:t.voice.trim()||"待补充"})]}),(0,z.jsxs)("div",{children:[(0,z.jsx)("dt",{children:"写作边界"}),(0,z.jsx)("dd",{children:t.boundaries.trim()||"待补充"})]})]}),(0,z.jsxs)("blockquote",{className:"ui05-style-quote",children:[(0,z.jsxs)("span",{children:["风格示范 · ",b.label]}),(0,z.jsxs)("p",{children:["“",b.sample,"”"]})]})]}),(0,z.jsxs)("section",{className:"ui05-card",children:[(0,z.jsxs)("div",{className:"ui05-card-head",children:[(0,z.jsxs)("div",{children:[(0,z.jsx)("span",{className:"ui05-kicker",children:"可编辑字段"}),(0,z.jsx)("h3",{children:"这张名片写给谁看"})]}),(0,z.jsx)("span",{className:"ui05-pill",children:"本地草稿 · 未保存"})]}),(0,z.jsxs)("div",{className:"ui05-form-grid",children:[(0,z.jsx)(Ie,{label:"账号名",value:t.account,onChange:P=>i(x=>({...x,account:P})),placeholder:"例如：阿澄的工位茶单"}),(0,z.jsx)(Ie,{label:"语气关键词",value:t.voice,onChange:P=>i(x=>({...x,voice:P})),placeholder:"例如：先给结论，再讲体感"}),(0,z.jsx)(Ie,{label:"一句话定位",value:t.tagline,onChange:P=>i(x=>({...x,tagline:P})),placeholder:"读者记住你的那句话",wide:!0}),(0,z.jsx)(Ie,{label:"目标读者",value:t.audience,onChange:P=>i(x=>({...x,audience:P})),placeholder:"你为哪一群人的哪个时刻写作",wide:!0}),(0,z.jsx)(Ie,{label:"内容支柱",value:t.pillars,onChange:P=>i(x=>({...x,pillars:P})),placeholder:"用 · 分隔固定栏目，例如：周一工位茶单 · 周三配料表拆解",wide:!0}),(0,z.jsx)(ge,{label:"写作边界 / 不说什么",value:t.boundaries,onChange:P=>i(x=>({...x,boundaries:P})),rows:3,placeholder:"禁用词、不能承诺的事、必须标注的信息"})]})]})]})})}var Na=require("react");var L=require("react/jsx-runtime"),en=[{id:"basics",label:"基础资料",hint:"名称、规格、价格口径、配方与冲泡方式，所有内容都可直接修改。"},{id:"selling",label:"卖点与受众",hint:"把「对谁有用」和「为什么值得」写成可以进脚本与详情页的短句。"},{id:"master",label:"母文档",hint:"供团队引用的产品一页纸。建议按「是什么 / 为什么 / 怎么用 / 怎么讲 / 不能说什么」组织。"}];function $c(e){let a=e.sellingPoints.filter(t=>t.trim().length>0).length;return[{id:"basics",label:"产品名、品类与规格已填写",ok:e.name.trim().length>0&&e.category.trim().length>0&&e.spec.trim().length>0,detail:e.name.trim()||"产品名待补充"},{id:"price",label:"建议零售价口径已写明",ok:e.price.trim().length>0,detail:e.price.trim()||"待补充"},{id:"points",label:"至少 2 条核心卖点",ok:a>=2,detail:`当前 ${a} 条`},{id:"master",label:"母文档不少于 120 字",ok:da(e.masterDoc)>=120,detail:`${da(e.masterDoc)} 字`},{id:"caution",label:"写明表达注意与禁用词",ok:e.caution.trim().length>=8,detail:e.caution.trim()?"已填写表达注意":"待补充"}]}function Gd(e){let[a,t]=(0,Na.useState)(_n),[i,o]=(0,Na.useState)("basics"),{feedback:n,announce:l}=ta(e.notify),u=(0,Na.useId)(),w=(0,Na.useId)(),C=a.sellingPoints.filter(f=>f.trim().length>0),b=Sd(a),k=en.find(f=>f.id===i)??en[0];function N(f){t(_=>({..._,...f}))}function B(f){let _=en.find(re=>re.id===f);o(f),l(`已切换到「${_?.label??"资料"}」字段，其他分组里已填写的内容会保留。`)}function M(f,_){t(re=>({...re,sellingPoints:re.sellingPoints.map((le,m)=>m===f?_:le)}))}function F(){if(a.sellingPoints.length>=6){l("本页样例最多保留 6 条卖点，请先合并或移除不用的条目。");return}t(f=>({...f,sellingPoints:[...f.sellingPoints,""]})),l("已添加一条空白卖点，请填写后再引用到草稿。")}function P(f){a.sellingPoints.length<=1||(t(_=>({..._,sellingPoints:_.sellingPoints.filter((re,le)=>le!==f)})),l("已移除一条卖点（只影响本页内存）。"))}function x(){t(_n),o("basics"),l("已恢复产品中心示例资料，本页手动修改被清除。")}function v(){ia(e,l,Nd(a),"产品资料卡")}let q=(0,L.jsxs)(L.Fragment,{children:[(0,L.jsxs)(Ke,{className:"ui05-btn ui05-btn-ghost",confirmLabel:"再点一次确认重置",onArm:()=>l("再次点击将恢复示例内容，本页手动修改会被清除。"),onConfirm:x,children:[(0,L.jsx)(ye,{size:15,strokeWidth:1.75,"aria-hidden":"true"})," 重置示例"]}),(0,L.jsxs)("button",{type:"button",className:"ui05-btn ui05-btn-primary",onClick:v,children:[(0,L.jsx)(De,{size:15,strokeWidth:1.75,"aria-hidden":"true"})," 引用到草稿"]})]}),T=(0,L.jsxs)(L.Fragment,{children:[(0,L.jsx)(Ue,{title:"资料检查",badge:"实时",hint:"随字段实时更新，只提示本页资料是否齐全，不代表真实业务审核或合规通过。",children:(0,L.jsx)(Qt,{items:$c(a)})}),(0,L.jsx)(na,{draft:e.draft,setDraft:e.setDraft,assistant:e.assistant,announce:l}),(0,L.jsx)(ra,{items:aa["product-hub"]})]});return(0,L.jsxs)(oa,{pageId:"product-hub",variant:"hub",eyebrow:"内容创作 · 产品资料",icon:xt,title:"先把产品讲清楚，再交给每个渠道",description:"基础资料、卖点与母文档分组维护；切换字段不会丢内容，摘要卡实时预览。所有内容均为离线样例，不代表正式定价或检测结论。",actions:q,feedback:n,aside:T,asideLabel:"产品资料条件栏与记忆引用",children:[(0,L.jsxs)("section",{className:"ui05-card ui05-product-preview","aria-labelledby":w,children:[(0,L.jsxs)("div",{className:"ui05-card-head",children:[(0,L.jsxs)("div",{children:[(0,L.jsx)("span",{className:"ui05-kicker",children:"实时预览"}),(0,L.jsx)("h3",{id:w,children:"产品摘要卡"})]}),(0,L.jsxs)("span",{className:"ui05-pill",children:["已填写 ",b.filled,"/",b.total," 项"]})]}),(0,L.jsxs)("div",{className:"ui05-product-hero",children:[(0,L.jsx)("span",{className:"ui05-product-mark","aria-hidden":"true",children:"柑"}),(0,L.jsxs)("div",{className:"ui05-profile-copy",children:[(0,L.jsx)("span",{className:"ui05-kicker",children:a.category.trim()||"品类待补充"}),(0,L.jsx)("h4",{children:a.name.trim()||"未命名产品"}),(0,L.jsx)("p",{children:a.audience.trim()||"适用人群待补充"})]})]}),(0,L.jsxs)("div",{className:"ui05-spec-row",children:[(0,L.jsxs)("div",{children:[(0,L.jsx)("span",{children:"规格"}),(0,L.jsx)("b",{children:a.spec.trim()||"待补充"})]}),(0,L.jsxs)("div",{children:[(0,L.jsx)("span",{children:"建议零售价"}),(0,L.jsx)("b",{children:a.price.trim()||"待补充"})]})]}),(0,L.jsxs)("div",{className:"ui05-points-block",children:[(0,L.jsxs)("span",{className:"ui05-kicker",children:["核心卖点预览 · ",C.length," 条"]}),C.length>0?(0,L.jsx)("ol",{className:"ui05-points-list",children:C.map((f,_)=>(0,L.jsxs)("li",{children:[(0,L.jsx)("span",{"aria-hidden":"true",children:String(_+1).padStart(2,"0")}),(0,L.jsx)("p",{children:f})]},`${_}-${f}`))}):(0,L.jsx)("p",{className:"ui05-muted-line",children:"还没有已填写的卖点，切换到「卖点与受众」补充。"})]}),(0,L.jsxs)("p",{className:"ui05-caution",children:[(0,L.jsx)(Fe,{size:14,strokeWidth:1.75,"aria-hidden":"true"}),(0,L.jsxs)("span",{children:[(0,L.jsx)("b",{children:"表达注意："}),a.caution.trim()||"待补充。"]})]})]}),(0,L.jsxs)("section",{className:"ui05-card",children:[(0,L.jsxs)("div",{className:"ui05-card-head",children:[(0,L.jsxs)("div",{children:[(0,L.jsx)("span",{className:"ui05-kicker",children:"可编辑字段"}),(0,L.jsx)("h3",{children:"分组编辑"})]}),(0,L.jsx)("span",{className:"ui05-pill",children:"本地草稿 · 未保存"})]}),(0,L.jsx)("div",{className:"ui05-tabs",role:"tablist","aria-label":"产品中心字段分组",children:en.map(f=>(0,L.jsx)("button",{type:"button",role:"tab",id:`${u}-${f.id}`,className:i===f.id?"is-active":"","aria-selected":i===f.id,"aria-controls":`${u}-panel`,tabIndex:i===f.id?0:-1,onClick:()=>B(f.id),children:f.label},f.id))}),(0,L.jsxs)("div",{className:"ui05-tabpanel",role:"tabpanel",id:`${u}-panel`,"aria-labelledby":`${u}-${i}`,tabIndex:0,children:[(0,L.jsx)("p",{className:"ui05-tab-hint",children:k.hint}),i==="basics"?(0,L.jsxs)("div",{className:"ui05-form-grid",children:[(0,L.jsx)(Ie,{label:"产品名",value:a.name,onChange:f=>N({name:f}),placeholder:"产品全名"}),(0,L.jsx)(Ie,{label:"品类",value:a.category,onChange:f=>N({category:f}),placeholder:"例如：无糖冷泡茶（袋泡）"}),(0,L.jsx)(Ie,{label:"规格",value:a.spec,onChange:f=>N({spec:f}),placeholder:"净含量、包装方式与每盒数量"}),(0,L.jsx)(Ie,{label:"建议零售价",value:a.price,onChange:f=>N({price:f}),placeholder:"写清价格口径；正式定价以真实资料为准"}),(0,L.jsx)(ge,{label:"配方与成分",value:a.ingredients,onChange:f=>N({ingredients:f}),rows:2,placeholder:"主要原料、是否含糖与过敏原提示"}),(0,L.jsx)(ge,{label:"工艺与冲泡",value:a.craft,onChange:f=>N({craft:f}),rows:2,placeholder:"工艺特点、推荐水量、浸泡时间与温度"})]}):null,i==="selling"?(0,L.jsxs)("div",{className:"ui05-form-grid",children:[(0,L.jsx)(ge,{label:"适用人群",value:a.audience,onChange:f=>N({audience:f}),rows:2,placeholder:"谁在什么时刻最需要它"}),(0,L.jsxs)("div",{className:"ui05-field ui05-field-wide",children:[(0,L.jsxs)("div",{className:"ui05-field-label",children:[(0,L.jsxs)("span",{children:["核心卖点 · ",a.sellingPoints.length,"/6 条"]}),(0,L.jsx)("em",{children:"建议每条不超过 40 字，写具体利益"})]}),(0,L.jsx)("ol",{className:"ui05-point-editor",children:a.sellingPoints.map((f,_)=>(0,L.jsxs)("li",{className:"ui05-point-row",children:[(0,L.jsx)("span",{className:"ui05-point-index","aria-hidden":"true",children:String(_+1).padStart(2,"0")}),(0,L.jsx)("input",{className:"ui05-input",type:"text",value:f,"aria-label":`核心卖点 ${_+1}`,placeholder:"一个具体、可验证的卖点",onChange:re=>M(_,re.target.value)}),(0,L.jsx)("button",{type:"button",className:"ui05-icon-btn","aria-label":`移除卖点 ${_+1}`,disabled:a.sellingPoints.length<=1,onClick:()=>P(_),children:(0,L.jsx)(La,{size:15,strokeWidth:1.75,"aria-hidden":"true"})})]},_))}),(0,L.jsxs)("div",{className:"ui05-point-tools",children:[(0,L.jsxs)("button",{type:"button",className:"ui05-btn ui05-btn-soft",onClick:F,children:[(0,L.jsx)(Pe,{size:15,strokeWidth:1.75,"aria-hidden":"true"})," 添加卖点"]}),(0,L.jsx)("small",{children:"只改动本页列表；空行不会写入引用草稿。"})]})]}),(0,L.jsx)(ge,{label:"表达注意 / 禁用词",value:a.caution,onChange:f=>N({caution:f}),rows:3,placeholder:"不能承诺的功效、需要核实的数据、必须标注的信息"})]}):null,i==="master"?(0,L.jsx)("div",{className:"ui05-form-grid",children:(0,L.jsx)(ge,{label:"产品母文档",value:a.masterDoc,onChange:f=>N({masterDoc:f}),rows:13,hint:"母文档是团队引用产品信息的唯一入口示例；这里只保存本页内存，不写入知识库。",placeholder:"按「是什么 / 为什么 / 怎么用 / 怎么讲 / 不能说什么」组织产品一页纸"})}):null]})]})]})}var an=[{id:"audience",label:"人群与痛点",hint:"先写清楚「谁最需要它」，以及他们现在正在忍受什么。"},{id:"scene",label:"场景与替代",hint:"在什么具体时刻会想到它？现在他们用什么办法解决？"},{id:"difference",label:"差异与支撑",hint:"与替代方案相比不同在哪，凭什么让人相信。证据未执行时只能写计划。"},{id:"statement",label:"定位主张",hint:"压成一句话，同时写清对外表达的边界，避免功效化承诺。"}];function Wd(e){let[a,t]=(0,Na.useState)($n),[i,o]=(0,Na.useState)("audience"),{feedback:n,announce:l}=ta(e.notify),u=(0,Na.useId)(),w=(0,Na.useId)(),C=an.find(x=>x.id===i)??an[0],b=Pd(a);function k(x){t(v=>({...v,...x}))}function N(x){let v=an.find(q=>q.id===x);o(x),l(`已切换到「${v?.label??"定位"}」字段，其他分组里已填写的内容会保留。`)}function B(){t($n),o("audience"),l("已恢复产品定位示例内容，本页手动修改被清除。")}function M(){ia(e,l,Md(a),"产品定位一页纸")}let F=(0,L.jsxs)(L.Fragment,{children:[(0,L.jsxs)(Ke,{className:"ui05-btn ui05-btn-ghost",confirmLabel:"再点一次确认重置",onArm:()=>l("再次点击将恢复示例内容，本页手动修改会被清除。"),onConfirm:B,children:[(0,L.jsx)(ye,{size:15,strokeWidth:1.75,"aria-hidden":"true"})," 重置示例"]}),(0,L.jsxs)("button",{type:"button",className:"ui05-btn ui05-btn-primary",onClick:M,children:[(0,L.jsx)(De,{size:15,strokeWidth:1.75,"aria-hidden":"true"})," 引用到草稿"]})]}),P=(0,L.jsxs)(L.Fragment,{children:[(0,L.jsx)(Ue,{title:"定位检查",badge:"实时",hint:"随字段实时更新，用于提醒定位是否写完整，不代表真实市场验证或合规审核。",children:(0,L.jsx)(Qt,{items:b})}),(0,L.jsx)(na,{draft:e.draft,setDraft:e.setDraft,assistant:e.assistant,announce:l}),(0,L.jsx)(ra,{items:aa.position})]});return(0,L.jsxs)(oa,{pageId:"position",variant:"position",eyebrow:"内容创作 · 产品定位",icon:vi,title:"一句话说清：为谁，在什么时候，解决什么",description:"从人群、场景、差异到一句话主张，四个字段分组可以来回切换而不丢内容。页面里的证据均为计划示例，不代表已经验证。",actions:F,feedback:n,aside:P,asideLabel:"产品定位条件栏与记忆引用",children:[(0,L.jsxs)("section",{className:"ui05-card ui05-position-preview","aria-labelledby":w,children:[(0,L.jsxs)("div",{className:"ui05-card-head",children:[(0,L.jsxs)("div",{children:[(0,L.jsx)("span",{className:"ui05-kicker",children:"实时预览"}),(0,L.jsx)("h3",{id:w,children:"定位一页纸"})]}),(0,L.jsx)("span",{className:"ui05-pill",children:"本地工作稿 · 示例"})]}),(0,L.jsxs)("blockquote",{className:"ui05-claim",children:[(0,L.jsx)("span",{children:"一句话定位"}),(0,L.jsx)("p",{children:a.claim.trim()||"还没写主张：用一句话说清「为谁、在什么时刻、提供什么独特利益」。"})]}),(0,L.jsxs)("div",{className:"ui05-position-cells",children:[(0,L.jsxs)("div",{children:[(0,L.jsx)("span",{className:"ui05-kicker",children:"核心人群"}),(0,L.jsx)("p",{children:a.coreAudience.trim()||"待补充"})]}),(0,L.jsxs)("div",{children:[(0,L.jsx)("span",{className:"ui05-kicker",children:"典型场景"}),(0,L.jsx)("p",{children:a.scenes.trim()||"待补充"})]}),(0,L.jsxs)("div",{children:[(0,L.jsx)("span",{className:"ui05-kicker",children:"差异点"}),(0,L.jsx)("p",{children:a.differences.trim()||"待补充"})]})]}),(0,L.jsxs)("p",{className:"ui05-caution",children:[(0,L.jsx)(Fe,{size:14,strokeWidth:1.75,"aria-hidden":"true"}),(0,L.jsxs)("span",{children:[(0,L.jsx)("b",{children:"表达边界："}),a.guardrail.trim()||"待补充。"]})]})]}),(0,L.jsxs)("section",{className:"ui05-card",children:[(0,L.jsxs)("div",{className:"ui05-card-head",children:[(0,L.jsxs)("div",{children:[(0,L.jsx)("span",{className:"ui05-kicker",children:"可编辑字段"}),(0,L.jsx)("h3",{children:"定位四问"})]}),(0,L.jsx)("span",{className:"ui05-pill",children:"本地草稿 · 未保存"})]}),(0,L.jsx)("div",{className:"ui05-tabs",role:"tablist","aria-label":"产品定位字段分组",children:an.map(x=>(0,L.jsx)("button",{type:"button",role:"tab",id:`${u}-${x.id}`,className:i===x.id?"is-active":"","aria-selected":i===x.id,"aria-controls":`${u}-panel`,tabIndex:i===x.id?0:-1,onClick:()=>N(x.id),children:x.label},x.id))}),(0,L.jsxs)("div",{className:"ui05-tabpanel",role:"tabpanel",id:`${u}-panel`,"aria-labelledby":`${u}-${i}`,tabIndex:0,children:[(0,L.jsx)("p",{className:"ui05-tab-hint",children:C.hint}),i==="audience"?(0,L.jsxs)("div",{className:"ui05-form-grid",children:[(0,L.jsx)(ge,{label:"核心人群",value:a.coreAudience,onChange:x=>k({coreAudience:x}),rows:3,placeholder:"不要只写年龄，写下他们的生活状态与处境"}),(0,L.jsx)(ge,{label:"人群痛点",value:a.painPoints,onChange:x=>k({painPoints:x}),rows:3,placeholder:"他们嘴上在抱怨什么，真正没被满足的是什么"})]}):null,i==="scene"?(0,L.jsxs)("div",{className:"ui05-form-grid",children:[(0,L.jsx)(ge,{label:"典型场景",value:a.scenes,onChange:x=>k({scenes:x}),rows:3,hint:"写具体的时间、地点与动作，至少两个场景，方便后续直接改写成脚本或笔记开头。",placeholder:"例如：下午三点的工位、出差酒店、通勤地铁上"}),(0,L.jsx)(ge,{label:"现有替代方案",value:a.alternatives,onChange:x=>k({alternatives:x}),rows:3,placeholder:"消费者现在用什么解决？写得越具体，差异点越清楚"})]}):null,i==="difference"?(0,L.jsxs)("div",{className:"ui05-form-grid",children:[(0,L.jsx)(ge,{label:"差异点",value:a.differences,onChange:x=>k({differences:x}),rows:4,hint:"每条差异最好都带上参照对象：与谁比、不同在哪。",placeholder:"与含糖茶饮比…；与热泡茶比…；与普通无糖茶比…"}),(0,L.jsx)(ge,{label:"支撑证据",value:a.proof,onChange:x=>k({proof:x}),rows:4,hint:"尚未执行的检测或测评只能写成计划，不能写成真实结论。",placeholder:"已完成的证据 + 待执行的验证计划"})]}):null,i==="statement"?(0,L.jsxs)("div",{className:"ui05-form-grid",children:[(0,L.jsx)(ge,{label:"一句话定位",value:a.claim,onChange:x=>k({claim:x}),rows:3,maxLength:60,hint:"建议 40 字以内，同时出现人群或场景与核心利益，避免堆砌形容词。",placeholder:"给谁，在什么时刻，一杯什么样的东西，省掉什么麻烦"}),(0,L.jsx)(ge,{label:"表达边界 / 合规提醒",value:a.guardrail,onChange:x=>k({guardrail:x}),rows:3,placeholder:"对外不使用的功效词，以及需要真实证据支撑的说法"})]}):null]})]})]})}var Pa=require("react");var Y=require("react/jsx-runtime");function Vd(e){let[a,t]=(0,Pa.useState)(Hn),[i,o]=(0,Pa.useState)([]),[n,l]=(0,Pa.useState)(""),[u,w]=(0,Pa.useState)(1),[C,b]=(0,Pa.useState)(null),[k,N]=(0,Pa.useState)([]),[B,M]=(0,Pa.useState)("all"),{feedback:F,announce:P}=ta(e.notify),x=(0,Pa.useId)(),v=[...i,...Dd],q=Ad(v,B),T=v.find($=>$.id===C)??null,f=k.map($=>v.find(pe=>pe.id===$)).filter($=>!!$),_=[{value:"all",label:`全部 ${Zo(v,"all")}`},...Gn.map($=>({value:$.id,label:`${$.label} ${Zo(v,$.id)}`}))];function re($){M($),P(`已按「${Kt($)}」筛选，当前显示 ${Zo(v,$)} 张候选卡；不会改动已选与已引用内容。`)}function le($){b($.id),P(`已选中「${$.title}」，尚未写入草稿；可在下方或卡片上确认引用。`)}function m($){N(pe=>pe.includes($)?pe:[...pe,$])}function I($){b($.id),ia(e,P,Td($),"所选标题"),m($.id)}function S($){$.preventDefault();let pe=n.trim();if(!pe){P("先写一条自己的标题，再加入候选。");return}if(i.some(xe=>xe.title===pe)){P("这条标题已经在「我的草稿」候选里，没有重复添加。");return}let H=zd(u,pe);o(xe=>[H,...xe]),w(xe=>xe+1),l(""),b(H.id),M("all"),P(`已把「${pe}」加入「我的草稿」候选并选中，仅保存在本页内存。`)}function V(){t(Hn),o([]),l(""),b(null),N([]),M("all"),P("已重置标题练习的选题、筛选与引用记录；共享草稿里的已有文字不会被清除。")}function ae(){N([]),P("已清空本页的引用清单记录，不会改动共享草稿。")}let g=(0,Y.jsxs)(Y.Fragment,{children:[(0,Y.jsxs)(Ke,{className:"ui05-btn ui05-btn-ghost",confirmLabel:"再点一次确认重置",onArm:()=>P("再次点击将清空本页自定义标题、选中与引用记录（不改动共享草稿）。"),onConfirm:V,children:[(0,Y.jsx)(ye,{size:15,strokeWidth:1.75,"aria-hidden":"true"})," 重置练习"]}),(0,Y.jsxs)("button",{type:"button",className:"ui05-btn ui05-btn-primary",disabled:!T,onClick:()=>{T&&I(T)},children:[(0,Y.jsx)(De,{size:15,strokeWidth:1.75,"aria-hidden":"true"})," 引用所选到草稿"]})]}),J=(0,Y.jsxs)(Y.Fragment,{children:[(0,Y.jsxs)(Ue,{title:"引用清单",badge:`${f.length} 条`,hint:"记录本页引用过的标题，方便对比不同切入角度；清空记录不会改动共享草稿里的文字。",children:[f.length>0?(0,Y.jsx)("ul",{className:"ui05-ref-list",children:f.map($=>(0,Y.jsxs)("li",{children:[(0,Y.jsx)("span",{children:Kt($.angle)}),(0,Y.jsx)("p",{children:$.title})]},$.id))}):(0,Y.jsx)("p",{className:"ui05-muted-line",children:"还没有引用。点击候选卡选中后「引用到草稿」，或在卡片右下角直接引用。"}),f.length>0?(0,Y.jsx)("button",{type:"button",className:"ui05-btn ui05-btn-ghost ui05-btn-block",onClick:ae,children:"清空引用清单记录"}):null,(0,Y.jsx)("p",{className:"ui05-aside-foot",children:"标题均为离线示例候选，没有调用模型，也不代表平台真实点击率。"})]}),(0,Y.jsx)(na,{draft:e.draft,setDraft:e.setDraft,assistant:e.assistant,announce:P}),(0,Y.jsx)(ra,{items:aa.titles})]});return(0,Y.jsxs)(oa,{pageId:"titles",variant:"titles",eyebrow:"内容创作 · 爆款标题",icon:Ci,title:"先选一个切入角度，再决定标题怎么说",description:"十张离线候选取自好奇、场景、利益、反常识与清单五个角度。点击卡片选中、筛角度看差异，确认后才会把标题引用进共享草稿。",actions:g,feedback:F,aside:J,asideLabel:"标题条件栏与记忆引用",children:[(0,Y.jsxs)("section",{className:"ui05-card",children:[(0,Y.jsxs)("div",{className:"ui05-card-head",children:[(0,Y.jsxs)("div",{children:[(0,Y.jsx)("span",{className:"ui05-kicker",children:"选题条件"}),(0,Y.jsx)("h3",{children:"这次围绕什么写"})]}),(0,Y.jsx)("span",{className:"ui05-pill",children:"本地样例 · 不联网生成"})]}),(0,Y.jsx)(ge,{label:"主题与背景",value:a,onChange:t,rows:2,maxLength:120,hint:"这里只保存选题描述，页面不会根据主题调用模型或生成新标题；可以手动把自己的想法加入下方候选。",placeholder:"写清产品、卖点与想影响的人"})]}),(0,Y.jsxs)("div",{className:"ui05-filterbar",children:[(0,Y.jsxs)("div",{className:"ui05-filter-copy",children:[(0,Y.jsx)("h3",{children:"候选标题"}),(0,Y.jsxs)("span",{className:"ui05-muted-line",children:["共 ",v.length," 张 · 当前显示 ",q.length," 张"]})]}),(0,Y.jsx)(Sa,{ariaLabel:"按切入角度筛选候选标题",value:B,onChange:re,options:_,size:"sm"})]}),(0,Y.jsxs)("form",{className:"ui05-custom-form",onSubmit:S,children:[(0,Y.jsx)("label",{className:"ui05-sr-only",htmlFor:x,children:"补充一条自己的标题"}),(0,Y.jsx)("input",{id:x,className:"ui05-input",type:"text",value:n,maxLength:40,placeholder:"自己写一条标题，加入「我的草稿」候选…",onChange:$=>l($.target.value)}),(0,Y.jsxs)("button",{type:"submit",className:"ui05-btn ui05-btn-soft",children:[(0,Y.jsx)(Pe,{size:15,strokeWidth:1.75,"aria-hidden":"true"})," 加入候选"]})]}),(0,Y.jsx)("div",{className:"ui05-title-grid",children:q.map($=>{let pe=C===$.id,H=k.includes($.id);return(0,Y.jsxs)("article",{className:`ui05-title-card ${pe?"is-selected":""}`.trim(),"data-angle":$.angle,"data-referenced":H?"true":"false",children:[(0,Y.jsxs)("button",{type:"button",className:"ui05-title-select","aria-pressed":pe,onClick:()=>le($),children:[(0,Y.jsxs)("span",{className:"ui05-title-meta",children:[(0,Y.jsx)("span",{className:"ui05-angle-tag","data-angle":$.angle,children:Kt($.angle)}),(0,Y.jsx)("span",{className:"ui05-title-id",children:$.id.startsWith("custom-")?"我的草稿":$.id.toUpperCase()}),pe?(0,Y.jsxs)("span",{className:"ui05-selected-mark",children:[(0,Y.jsx)(ve,{size:12,strokeWidth:2.1,"aria-hidden":"true"})," 已选"]}):null]}),(0,Y.jsx)("strong",{className:"ui05-title-text",children:$.title}),(0,Y.jsx)("span",{className:"ui05-title-why",children:$.why}),(0,Y.jsxs)("span",{className:"ui05-title-place",children:[(0,Y.jsx)(Ai,{size:12,strokeWidth:1.75,"aria-hidden":"true"})," ",$.placement]})]}),(0,Y.jsxs)("footer",{className:"ui05-title-foot",children:[(0,Y.jsx)("span",{className:`ui05-ref-state ${H?"is-done":""}`,children:H?"已引用到草稿":"尚未引用"}),(0,Y.jsx)("button",{type:"button",className:"ui05-btn ui05-btn-soft ui05-btn-small",onClick:()=>I($),children:H?"再次引用":"引用到草稿"})]})]},$.id)})}),(0,Y.jsxs)("div",{className:"ui05-pickbar","data-empty":T?"false":"true",children:[(0,Y.jsxs)("div",{className:"ui05-pick-copy",children:[(0,Y.jsx)("span",{className:"ui05-kicker",children:"当前选中"}),T?(0,Y.jsx)("p",{children:T.title}):(0,Y.jsx)("p",{className:"ui05-muted-line",children:"点击任意候选卡选中，再确认引用到共享草稿；只选中不会改动草稿。"})]}),(0,Y.jsxs)("div",{className:"ui05-pick-actions",children:[T?(0,Y.jsx)("button",{type:"button",className:"ui05-btn ui05-btn-ghost",onClick:()=>{b(null),P("已取消选中，已引用的内容不会从共享草稿中移除。")},children:"取消选择"}):null,(0,Y.jsxs)("button",{type:"button",className:"ui05-btn ui05-btn-primary",disabled:!T,onClick:()=>{T&&I(T)},children:[(0,Y.jsx)(De,{size:15,strokeWidth:1.75,"aria-hidden":"true"})," 引用所选到草稿"]})]})]})]})}var ua=require("react");var d=require("react/jsx-runtime");function jd(e){let[a,t]=(0,ua.useState)(Wn),[i,o]=(0,ua.useState)("小红书视频"),[n,l]=(0,ua.useState)("9:16"),[u,w]=(0,ua.useState)(0),{feedback:C,announce:b}=ta(e.notify),k=(0,ua.useId)(),N=oo(a.shots.map(I=>I.duration)),B=N.length>0?N[N.length-1].end:0,M=Math.min(u,Math.max(0,a.shots.length-1)),F=a.shots[M],P=N[M]??{index:1,start:0,end:0,duration:0},x=B>0?Math.round(P.start/B*100):0;function v(I,S){t(V=>({...V,shots:V.shots.map(ae=>ae.id===I?{...ae,...S}:ae)}))}function q(I){let S=Math.min(Math.max(I,0),a.shots.length-1);w(S);let V=a.shots[S];V&&b(`预览已切到镜头 ${Xe(S)}「${V.title.trim()||"未命名镜头"}」，只显示稿纸文字，不生成视频。`)}function T(I){o(I),b(`平台条件已设为「${I}」，只影响引用草稿里的平台标注与预览说明，不会发布到任何平台。`)}function f(I){l(I),b(`预览画幅已切换为 ${I}，只改变预览框比例；不会渲染、下载或上传真实视频。`)}function _(){t(Wn),o("小红书视频"),l("9:16"),w(0),b("已恢复视频脚本示例内容与成片条件，本页手动修改被清除。")}function re(){ia(e,b,Ed(a,{platform:i,ratio:n}),"视频脚本")}let le=(0,d.jsxs)(d.Fragment,{children:[(0,d.jsxs)(Ke,{className:"ui05-btn ui05-btn-ghost",confirmLabel:"再点一次确认重置",onArm:()=>b("再次点击将恢复示例脚本与成片条件，本页手动修改会被清除。"),onConfirm:_,children:[(0,d.jsx)(ye,{size:15,strokeWidth:1.75,"aria-hidden":"true"})," 重置示例"]}),(0,d.jsxs)("button",{type:"button",className:"ui05-btn ui05-btn-primary",onClick:re,children:[(0,d.jsx)(De,{size:15,strokeWidth:1.75,"aria-hidden":"true"})," 引用到草稿"]})]}),m=(0,d.jsxs)(d.Fragment,{children:[(0,d.jsxs)(Ue,{title:"成片条件",badge:"条件",hint:"用于标注方案与切换预览框比例；不连接真实剪辑、配音、字幕或发布服务。",children:[(0,d.jsxs)("div",{className:"ui05-aside-field",children:[(0,d.jsxs)("span",{className:"ui05-field-label",children:[(0,d.jsx)("span",{children:"发布平台"}),(0,d.jsx)("em",{children:"标注用"})]}),(0,d.jsx)(Sa,{ariaLabel:"发布平台",value:i,onChange:T,options:Rd.map(I=>({value:I,label:I})),size:"sm"})]}),(0,d.jsxs)("div",{className:"ui05-aside-field",children:[(0,d.jsxs)("span",{className:"ui05-field-label",children:[(0,d.jsx)("span",{children:"预览画幅"}),(0,d.jsx)("em",{children:"改变预览框比例"})]}),(0,d.jsx)(Sa,{ariaLabel:"预览画幅",value:n,onChange:f,options:Vn.map(I=>({value:I.id,label:I.id})),size:"sm"}),(0,d.jsxs)("small",{className:"ui05-field-hint",children:["当前：",Vn.find(I=>I.id===n)?.label]})]}),(0,d.jsxs)("p",{className:"ui05-aside-foot",children:[(0,d.jsx)(fa,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," 总时长 ",Ee(B)," · 共 ",a.shots.length," 个镜头"]})]}),(0,d.jsx)(na,{draft:e.draft,setDraft:e.setDraft,assistant:e.assistant,announce:b}),(0,d.jsx)(ra,{items:aa["video-script"]})]});return(0,d.jsxs)(oa,{pageId:"video-script",variant:"video",eyebrow:"内容创作 · 短视频脚本",icon:Ea,title:"把每一秒拍什么、说什么，先落在稿纸上",description:"六个镜头都能改名称、时长、画面、口播与字幕；时间码和右侧预览随输入实时更新。这里只做离线稿纸，不生成真实视频或配音。",actions:le,feedback:C,aside:m,asideLabel:"视频脚本条件栏与记忆引用",children:[(0,d.jsx)("section",{className:"ui05-card ui05-script-meta",children:(0,d.jsxs)("div",{className:"ui05-form-grid",children:[(0,d.jsx)(Ie,{label:"脚本标题",value:a.title,onChange:I=>t(S=>({...S,title:I})),placeholder:"这支视频想让谁记住什么",wide:!0}),(0,d.jsx)(ge,{label:"本条目标",value:a.goal,onChange:I=>t(S=>({...S,goal:I})),rows:2,placeholder:"一句话写清目标人群与要记住的关键词"})]})}),(0,d.jsxs)("div",{className:"ui05-script-grid",children:[(0,d.jsxs)("div",{className:"ui05-script-col",children:[(0,d.jsxs)("div",{className:"ui05-col-head",children:[(0,d.jsxs)("div",{children:[(0,d.jsx)("span",{className:"ui05-kicker",children:"分镜稿纸"}),(0,d.jsx)("h3",{children:"逐镜编辑"})]}),(0,d.jsxs)("span",{className:"ui05-pill",children:[a.shots.length," 镜 · ",Ee(B)]})]}),(0,d.jsx)("div",{className:"ui05-shot-list",children:a.shots.map((I,S)=>{let V=N[S]??{index:S+1,start:0,end:0,duration:0},ae=S===M;return(0,d.jsxs)("article",{className:`ui05-card ui05-shot-card ${ae?"is-active":""}`.trim(),onFocusCapture:()=>{ae||w(S)},onClick:()=>{ae||w(S)},children:[(0,d.jsxs)("header",{className:"ui05-shot-head",children:[(0,d.jsxs)("button",{type:"button",className:"ui05-shot-badge","aria-label":`预览镜头 ${Xe(S)}`,"aria-pressed":ae,onClick:g=>{g.stopPropagation(),q(S)},children:["镜头 ",Xe(S)]}),(0,d.jsxs)("span",{className:"ui05-shot-time",children:[Ee(V.start),"–",Ee(V.end)]}),(0,d.jsxs)("span",{className:"ui05-pill ui05-pill-soft",children:[V.duration," 秒"]})]}),(0,d.jsxs)("div",{className:"ui05-form-grid",children:[(0,d.jsx)(Ie,{label:"镜头名称",value:I.title,onChange:g=>v(I.id,{title:g}),placeholder:"这一镜承担什么任务"}),(0,d.jsxs)("div",{className:"ui05-field",children:[(0,d.jsxs)("label",{className:"ui05-field-label",htmlFor:`${k}-${I.id}-duration`,children:[(0,d.jsx)("span",{children:"时长"}),(0,d.jsx)("em",{children:"秒"})]}),(0,d.jsxs)("div",{className:"ui05-number-wrap",children:[(0,d.jsx)("input",{id:`${k}-${I.id}-duration`,className:"ui05-input ui05-number-input",type:"number",inputMode:"numeric",min:0,max:600,step:1,value:I.duration,onChange:g=>v(I.id,{duration:Jo(Number(g.target.value))})}),(0,d.jsx)("span",{"aria-hidden":"true",children:"秒"})]}),(0,d.jsx)("small",{className:"ui05-field-hint",children:"改时长会重排后续镜头时间码"})]}),(0,d.jsx)(ge,{label:"画面 / 动作",value:I.visual,onChange:g=>v(I.id,{visual:g}),rows:2,placeholder:"镜头里看到什么、人物做什么、屏幕出现什么字"}),(0,d.jsx)(ge,{label:"口播文案",value:I.line,onChange:g=>v(I.id,{line:g}),rows:3,placeholder:"这一镜真正说出口的话"}),(0,d.jsx)(Ie,{label:"字幕关键词",value:I.subtitle,onChange:g=>v(I.id,{subtitle:g}),placeholder:"画面底部出现的短字幕",wide:!0})]})]},I.id)})})]}),(0,d.jsxs)("div",{className:"ui05-script-col ui05-script-preview-col",children:[(0,d.jsxs)("div",{className:"ui05-col-head",children:[(0,d.jsxs)("div",{children:[(0,d.jsx)("span",{className:"ui05-kicker",children:"稿纸预览"}),(0,d.jsxs)("h3",{children:["镜头 ",Xe(M)," / ",Xe(a.shots.length-1)]})]}),(0,d.jsxs)("div",{className:"ui05-preview-nav",children:[(0,d.jsx)("button",{type:"button",className:"ui05-icon-btn","aria-label":"上一镜",disabled:M<=0,onClick:()=>q(M-1),children:(0,d.jsx)(Ye,{size:16,strokeWidth:1.75,"aria-hidden":"true"})}),(0,d.jsx)("button",{type:"button",className:"ui05-icon-btn","aria-label":"下一镜",disabled:M>=a.shots.length-1,onClick:()=>q(M+1),children:(0,d.jsx)(qe,{size:16,strokeWidth:1.75,"aria-hidden":"true"})})]})]}),(0,d.jsx)("div",{className:"ui05-video-stage","data-ratio":n,children:(0,d.jsxs)("div",{className:"ui05-video-frame",children:[(0,d.jsxs)("div",{className:"ui05-video-top",children:[(0,d.jsxs)("span",{children:["镜头 ",Xe(M)," · ",F.title.trim()||"未命名镜头"]}),(0,d.jsxs)("span",{children:[Ee(P.start),"–",Ee(P.end)]})]}),(0,d.jsxs)("div",{className:"ui05-video-visual",children:[(0,d.jsx)("span",{className:"ui05-kicker",children:"画面 / 动作"}),(0,d.jsx)("p",{children:F.visual.trim()||"画面描述待补充"})]}),(0,d.jsx)("div",{className:"ui05-video-subtitle",children:F.subtitle.trim()||"字幕关键词"}),(0,d.jsx)("div",{className:"ui05-video-progress","aria-hidden":"true",children:(0,d.jsx)("span",{style:{width:`${x}%`}})})]})}),(0,d.jsxs)("div",{className:"ui05-teleprompter",children:[(0,d.jsxs)("span",{className:"ui05-kicker",children:["口播提词 · ",F.title.trim()||"未命名镜头"]}),(0,d.jsx)("p",{children:F.line.trim()||"口播文案待补充"})]}),(0,d.jsxs)("div",{className:"ui05-preview-meta",children:[(0,d.jsxs)("span",{children:[(0,d.jsx)(Ii,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," ",i]}),(0,d.jsxs)("span",{children:[(0,d.jsx)(Ei,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," ",n]}),(0,d.jsxs)("span",{children:[(0,d.jsx)(fa,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," 总时长 ",Ee(B)]})]}),(0,d.jsx)(Zt,{children:"这是稿纸与镜头文字预览：不会生成真实视频、配音或字幕文件，也不会上传或发布到任何平台。"})]})]})]})}var ar=[{value:"sm",label:"小号"},{value:"md",label:"中号"},{value:"lg",label:"大号"}];function Xd(e){let[a,t]=(0,ua.useState)(jn),[i,o]=(0,ua.useState)("视频号"),[n,l]=(0,ua.useState)("md"),[u,w]=(0,ua.useState)(0),{feedback:C,announce:b}=ta(e.notify),k=(0,ua.useId)(),N=oo(a.segments.map(I=>I.minutes)),B=N.length>0?N[N.length-1].end:0,M=Math.min(u,Math.max(0,a.segments.length-1)),F=a.segments[M],P=N[M]??{index:1,start:0,end:0,duration:0},x=B>0?Math.round(P.start/B*100):0;function v(I,S){t(V=>({...V,segments:V.segments.map(ae=>ae.id===I?{...ae,...S}:ae)}))}function q(I){let S=Math.min(Math.max(I,0),a.segments.length-1);w(S);let V=a.segments[S];V&&b(`提词已切到第 ${Xe(S)} 段「${V.name.trim()||"未命名段落"}」，只显示稿纸文字，不会开播。`)}function T(I){o(I),b(`直播平台条件已设为「${I}」，只影响参考标注，不会创建直播间或推流。`)}function f(I){l(I);let S=ar.find(V=>V.value===I)?.label??"中号";b(`提词预览字号已切换为「${S}」，只改变本页预览排版。`)}function _(){t(jn),o("视频号"),l("md"),w(0),b("已恢复直播脚本示例内容与提词条件，本页手动修改被清除。")}function re(){ia(e,b,Od(a,{platform:i}),"直播脚本")}let le=(0,d.jsxs)(d.Fragment,{children:[(0,d.jsxs)(Ke,{className:"ui05-btn ui05-btn-ghost",confirmLabel:"再点一次确认重置",onArm:()=>b("再次点击将恢复示例直播稿与提词条件，本页手动修改会被清除。"),onConfirm:_,children:[(0,d.jsx)(ye,{size:15,strokeWidth:1.75,"aria-hidden":"true"})," 重置示例"]}),(0,d.jsxs)("button",{type:"button",className:"ui05-btn ui05-btn-primary",onClick:re,children:[(0,d.jsx)(De,{size:15,strokeWidth:1.75,"aria-hidden":"true"})," 引用到草稿"]})]}),m=(0,d.jsxs)(d.Fragment,{children:[(0,d.jsxs)(Ue,{title:"提词与平台",badge:"条件",hint:"平台仅作方案标注；提词字号只改变预览排版。不连接真实直播、推流、商品链接或互动后台。",children:[(0,d.jsxs)("div",{className:"ui05-aside-field",children:[(0,d.jsxs)("span",{className:"ui05-field-label",children:[(0,d.jsx)("span",{children:"直播平台"}),(0,d.jsx)("em",{children:"标注用"})]}),(0,d.jsx)(Sa,{ariaLabel:"直播平台",value:i,onChange:T,options:Bd.map(I=>({value:I,label:I})),size:"sm"})]}),(0,d.jsxs)("div",{className:"ui05-aside-field",children:[(0,d.jsxs)("span",{className:"ui05-field-label",children:[(0,d.jsx)("span",{children:"提词字号"}),(0,d.jsx)("em",{children:"改变预览字号"})]}),(0,d.jsx)(Sa,{ariaLabel:"提词字号",value:n,onChange:f,options:ar.map(I=>({value:I.value,label:I.label})),size:"sm"})]}),(0,d.jsxs)("p",{className:"ui05-aside-foot",children:[(0,d.jsx)(fa,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," 总时长 ",B," 分钟 · 共 ",a.segments.length," 个段落"]})]}),(0,d.jsx)(na,{draft:e.draft,setDraft:e.setDraft,assistant:e.assistant,announce:b}),(0,d.jsx)(ra,{items:aa["live-script"]})]});return(0,d.jsxs)(oa,{pageId:"live-script",variant:"live",eyebrow:"内容创作 · 直播脚本",icon:Ot,title:"把四十分钟的直播，拆成一段段能执行的话",description:"按时间线编排暖场、讲解、演示与答疑，每段的讲解文案、互动提示与时长都可修改；右侧提词预览随输入实时更新。仅作离线稿纸，不会开播。",actions:le,feedback:C,aside:m,asideLabel:"直播脚本条件栏与记忆引用",children:[(0,d.jsx)("section",{className:"ui05-card ui05-script-meta",children:(0,d.jsxs)("div",{className:"ui05-form-grid",children:[(0,d.jsx)(Ie,{label:"直播主题",value:a.title,onChange:I=>t(S=>({...S,title:I})),placeholder:"这场直播叫什么、主要讲什么",wide:!0}),(0,d.jsx)(ge,{label:"本场目标",value:a.goal,onChange:I=>t(S=>({...S,goal:I})),rows:2,placeholder:"观众看完要记住什么、愿意做什么"})]})}),(0,d.jsxs)("div",{className:"ui05-script-grid",children:[(0,d.jsxs)("div",{className:"ui05-script-col",children:[(0,d.jsxs)("div",{className:"ui05-col-head",children:[(0,d.jsxs)("div",{children:[(0,d.jsx)("span",{className:"ui05-kicker",children:"直播流程稿纸"}),(0,d.jsx)("h3",{children:"逐段编辑"})]}),(0,d.jsxs)("span",{className:"ui05-pill",children:[a.segments.length," 段 · ",B," 分钟"]})]}),(0,d.jsx)("div",{className:"ui05-shot-list",children:a.segments.map((I,S)=>{let V=N[S]??{index:S+1,start:0,end:0,duration:0},ae=S===M;return(0,d.jsxs)("article",{className:`ui05-card ui05-shot-card ${ae?"is-active":""}`.trim(),onFocusCapture:()=>{ae||w(S)},onClick:()=>{ae||w(S)},children:[(0,d.jsxs)("header",{className:"ui05-shot-head",children:[(0,d.jsxs)("button",{type:"button",className:"ui05-shot-badge","aria-label":`提词预览第 ${Xe(S)} 段`,"aria-pressed":ae,onClick:g=>{g.stopPropagation(),q(S)},children:["第 ",Xe(S)," 段"]}),(0,d.jsxs)("span",{className:"ui05-shot-time",children:[Ee(V.start*60),"–",Ee(V.end*60)]}),(0,d.jsxs)("span",{className:"ui05-pill ui05-pill-soft",children:[V.duration," 分钟"]})]}),(0,d.jsxs)("div",{className:"ui05-form-grid",children:[(0,d.jsx)(Ie,{label:"段落名称",value:I.name,onChange:g=>v(I.id,{name:g}),placeholder:"这一段要完成什么"}),(0,d.jsxs)("div",{className:"ui05-field",children:[(0,d.jsxs)("label",{className:"ui05-field-label",htmlFor:`${k}-${I.id}-minutes`,children:[(0,d.jsx)("span",{children:"时长"}),(0,d.jsx)("em",{children:"分钟"})]}),(0,d.jsxs)("div",{className:"ui05-number-wrap",children:[(0,d.jsx)("input",{id:`${k}-${I.id}-minutes`,className:"ui05-input ui05-number-input",type:"number",inputMode:"numeric",min:0,max:240,step:1,value:I.minutes,onChange:g=>v(I.id,{minutes:Jo(Number(g.target.value),240)})}),(0,d.jsx)("span",{"aria-hidden":"true",children:"分钟"})]}),(0,d.jsx)("small",{className:"ui05-field-hint",children:"改时长会重排后续时段"})]}),(0,d.jsx)(ge,{label:"画面 / 动作",value:I.visual,onChange:g=>v(I.id,{visual:g}),rows:2,placeholder:"主播在做什么、镜头给到什么、画面出现什么字"}),(0,d.jsx)(ge,{label:"讲解文案",value:I.talk,onChange:g=>v(I.id,{talk:g}),rows:4,hint:"按口语写，短句优先；这里只作提词稿，不会自动播报。",placeholder:"主播这一段真正说出口的话"}),(0,d.jsx)(ge,{label:"互动提示",value:I.interaction,onChange:g=>v(I.id,{interaction:g}),rows:2,placeholder:"让观众回复数字或二选一的问题；不连接真实评论区"})]})]},I.id)})})]}),(0,d.jsxs)("div",{className:"ui05-script-col ui05-script-preview-col",children:[(0,d.jsxs)("div",{className:"ui05-col-head",children:[(0,d.jsxs)("div",{children:[(0,d.jsx)("span",{className:"ui05-kicker",children:"提词预览"}),(0,d.jsxs)("h3",{children:["第 ",Xe(M)," 段 / ",Xe(a.segments.length-1)]})]}),(0,d.jsxs)("div",{className:"ui05-preview-nav",children:[(0,d.jsx)("button",{type:"button",className:"ui05-icon-btn","aria-label":"上一段",disabled:M<=0,onClick:()=>q(M-1),children:(0,d.jsx)(Ye,{size:16,strokeWidth:1.75,"aria-hidden":"true"})}),(0,d.jsx)("button",{type:"button",className:"ui05-icon-btn","aria-label":"下一段",disabled:M>=a.segments.length-1,onClick:()=>q(M+1),children:(0,d.jsx)(qe,{size:16,strokeWidth:1.75,"aria-hidden":"true"})})]})]}),(0,d.jsxs)("div",{className:"ui05-prompter","data-size":n,children:[(0,d.jsxs)("div",{className:"ui05-prompter-head",children:[(0,d.jsxs)("span",{children:["第 ",Xe(M)," 段 · ",Ee(P.start*60),"–",Ee(P.end*60)]}),(0,d.jsx)("span",{children:F.name.trim()||"未命名段落"})]}),(0,d.jsx)("div",{className:"ui05-video-progress","aria-hidden":"true",children:(0,d.jsx)("span",{style:{width:`${x}%`}})}),(0,d.jsxs)("span",{className:"ui05-kicker",children:[(0,d.jsx)(Oa,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," 提词 · 讲解文案"]}),(0,d.jsx)("p",{className:"ui05-prompter-talk",children:F.talk.trim()||"讲解文案待补充"}),(0,d.jsxs)("div",{className:"ui05-prompter-interact",children:[(0,d.jsx)("span",{children:"互动提示"}),(0,d.jsx)("p",{children:F.interaction.trim()||"互动提示待补充"})]})]}),(0,d.jsx)("ol",{className:"ui05-rundown","aria-label":"直播流程时间线",children:a.segments.map((I,S)=>{let V=N[S]??{index:S+1,start:0,end:0,duration:0},ae=S===M;return(0,d.jsx)("li",{children:(0,d.jsxs)("button",{type:"button",className:ae?"is-active":"","aria-pressed":ae,onClick:()=>q(S),children:[(0,d.jsxs)("span",{children:[Ee(V.start*60),"–",Ee(V.end*60)]}),(0,d.jsx)("b",{children:I.name.trim()||"未命名段落"}),(0,d.jsxs)("em",{children:[V.duration," 分钟"]})]})},I.id)})}),(0,d.jsxs)("div",{className:"ui05-preview-meta",children:[(0,d.jsxs)("span",{children:[(0,d.jsx)(Ot,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," ",i]}),(0,d.jsxs)("span",{children:[(0,d.jsx)(fa,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," 总时长 ",B," 分钟"]}),(0,d.jsxs)("span",{children:[(0,d.jsx)(Oa,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," 字号 ",ar.find(I=>I.value===n)?.label]})]}),(0,d.jsx)(Zt,{children:"这是直播提词与流程的稿纸预览：不会开播、不录音、不向观众推送互动提示，也不会创建真实直播间或商品链接。"})]})]})]})}var ga=require("react");var r=require("react/jsx-runtime");function Kd(e){let[a,t]=(0,ga.useState)(Xn),[i,o]=(0,ga.useState)("edit"),[n,l]=(0,ga.useState)("warm"),[u,w]=(0,ga.useState)("journal"),[C,b]=(0,ga.useState)(""),{feedback:k,announce:N}=ta(e.notify),B=(0,ga.useId)(),M=Qn(a),F=qd(a),P=a.body.replace(/\r\n/g,`
`).split(/\n+/).map(g=>g.trim()).filter(Boolean),x=F.filter(g=>g.ok).length,v=no.find(g=>g.id===n)??no[0],q=ro.find(g=>g.id===u)??ro[0];function T(g){t(J=>({...J,...g}))}function f(g){o(g),N(g==="preview"?"已切换到小红书笔记预览视图（离线排版示意），不会发布、上传或同步到真实平台。":"已切回编辑视图；刚才的正文、话题与条件仍保留在本页内存中。")}function _(g){let J=no.find($=>$.id===g)?.label??"暖橙";l(g),N(`封面配色已切换为「${J}」，只改变离线预览的配色，不生成或上传真实封面图。`)}function re(g){let J=ro.find($=>$.id===g)?.label??"日记体";w(g),N(`正文预览排版已切换为「${J}」，不会改写原始正文。`)}function le(g){g.preventDefault();let J=Fd(a.tags,C);if(!J.added){let pe=J.reason==="duplicate"?"这个话题已经在列表里。":J.reason==="limit"?"本页样例最多 10 个话题，请先移除一个。":J.reason==="too-long"?"单个话题请控制在 16 字以内。":"先输入一个话题词，再加入话题。";N(pe);return}let $=Kn(C);t(pe=>({...pe,tags:J.tags})),b(""),N(`已添加话题 #${$}（仅本页内存）。`)}function m(g){t(J=>({...J,tags:Ud(J.tags,g)})),N(`已移除话题 #${g}（仅本页内存）。`)}function I(){t(Xn),l("warm"),w("journal"),o("edit"),b(""),N("已恢复小红书笔记示例，封面配色、排版与编辑状态一并重置；共享草稿不受影响。")}function S(){ia(e,N,_d(a),"小红书笔记全文")}let V=(0,r.jsxs)(r.Fragment,{children:[(0,r.jsx)(Sa,{ariaLabel:"小红书笔记视图：编辑或预览",value:i,onChange:f,options:[{value:"edit",label:"编辑",icon:Fa},{value:"preview",label:"预览",icon:Tt}]}),(0,r.jsxs)(Ke,{className:"ui05-btn ui05-btn-ghost",confirmLabel:"再点一次确认重置",onArm:()=>N("再次点击将恢复示例笔记与封面/排版条件，本页手动修改被清除。"),onConfirm:I,children:[(0,r.jsx)(ye,{size:15,strokeWidth:1.75,"aria-hidden":"true"})," 重置示例"]}),(0,r.jsxs)("button",{type:"button",className:"ui05-btn ui05-btn-primary",onClick:S,children:[(0,r.jsx)(De,{size:15,strokeWidth:1.75,"aria-hidden":"true"})," 引用全文到草稿"]})]}),ae=(0,r.jsxs)(r.Fragment,{children:[(0,r.jsxs)(Ue,{title:"封面与排版",badge:"条件",hint:"只改变离线预览的配色与段落样式，不会生成图片，也不会改写原始正文。",children:[(0,r.jsxs)("div",{className:"ui05-aside-field",children:[(0,r.jsxs)("span",{className:"ui05-field-label",children:[(0,r.jsx)("span",{children:"封面配色"}),(0,r.jsx)("em",{children:v.label})]}),(0,r.jsx)(Yt,{ariaLabel:"封面配色",value:n,onChange:_,options:no.map(g=>({value:g.id,label:g.label,description:g.hint}))})]}),(0,r.jsxs)("div",{className:"ui05-aside-field",children:[(0,r.jsxs)("span",{className:"ui05-field-label",children:[(0,r.jsx)("span",{children:"正文排版"}),(0,r.jsx)("em",{children:q.label})]}),(0,r.jsx)(Yt,{ariaLabel:"正文排版",value:u,onChange:re,options:ro.map(g=>({value:g.id,label:g.label,description:g.hint}))})]})]}),(0,r.jsx)(Ue,{title:"发布前检查",badge:"实时",hint:"随标题、正文与话题实时更新，仅用于写作自查，不代表平台审核结果。",children:(0,r.jsx)(Qt,{items:F})}),(0,r.jsx)(na,{draft:e.draft,setDraft:e.setDraft,assistant:e.assistant,announce:N}),(0,r.jsx)(ra,{items:aa.xiaohongshu})]});return(0,r.jsx)(oa,{pageId:"xiaohongshu",variant:"xiaohongshu",eyebrow:"内容创作 · 小红书图文",icon:mt,title:"像给同事分享一样，把一篇笔记写清楚",description:"标题、封面文案、正文与话题都可编辑；在「编辑」与「预览」之间来回切换不会丢内容。预览只做本地排版示意，不会上传或发布。",actions:V,feedback:k,aside:ae,asideLabel:"小红书条件栏与记忆引用",children:i==="edit"?(0,r.jsxs)(r.Fragment,{children:[(0,r.jsxs)("div",{className:"ui05-stat-strip","aria-label":"当前笔记统计",children:[(0,r.jsxs)("div",{children:[(0,r.jsx)("span",{children:"标题"}),(0,r.jsxs)("b",{children:[M.titleLength,(0,r.jsx)("em",{children:"/20 字"})]})]}),(0,r.jsxs)("div",{children:[(0,r.jsx)("span",{children:"正文"}),(0,r.jsxs)("b",{children:[M.bodyLength,(0,r.jsx)("em",{children:"/1000 字"})]})]}),(0,r.jsxs)("div",{children:[(0,r.jsx)("span",{children:"段落"}),(0,r.jsxs)("b",{children:[M.paragraphCount,(0,r.jsx)("em",{children:" 段"})]})]}),(0,r.jsxs)("div",{children:[(0,r.jsx)("span",{children:"话题"}),(0,r.jsxs)("b",{children:[M.tagCount,(0,r.jsx)("em",{children:"/10 个"})]})]}),(0,r.jsxs)("div",{children:[(0,r.jsx)("span",{children:"自查"}),(0,r.jsxs)("b",{children:[x,(0,r.jsxs)("em",{children:["/",F.length," 通过"]})]})]})]}),(0,r.jsxs)("section",{className:"ui05-card",children:[(0,r.jsxs)("div",{className:"ui05-card-head",children:[(0,r.jsxs)("div",{children:[(0,r.jsx)("span",{className:"ui05-kicker",children:"笔记正文"}),(0,r.jsx)("h3",{children:"编辑图文内容"})]}),(0,r.jsx)("span",{className:"ui05-pill",children:"本地草稿 · 未保存"})]}),(0,r.jsxs)("div",{className:"ui05-form-grid",children:[(0,r.jsx)(Ie,{label:"封面文案",value:a.cover,onChange:g=>T({cover:g}),maxLength:24,hint:"显示在预览封面的主标题；自查建议 16 字以内，上限 24 字仅为编辑限制。",placeholder:"一句话让人想点开"}),(0,r.jsx)(Ie,{label:"笔记标题",value:a.title,onChange:g=>T({title:g}),maxLength:30,hint:"建议 20 字以内；上限 30 字仅为编辑限制。",placeholder:"场景 + 人群 + 疑问或结果"}),(0,r.jsx)(ge,{label:"正文",value:a.body,onChange:g=>T({body:g}),rows:16,maxLength:1200,hint:"空行会在预览里分段；数字清单可直接写在行首。「清单体」预览会给每段加序号标记。",placeholder:"像跟朋友讲清楚一件事那样写"}),(0,r.jsxs)("div",{className:"ui05-field ui05-field-wide",children:[(0,r.jsxs)("div",{className:"ui05-field-label",children:[(0,r.jsxs)("span",{children:["话题标签 · ",a.tags.length,"/10"]}),(0,r.jsx)("em",{children:"不含 # 号，最多 16 字"})]}),(0,r.jsxs)("div",{className:"ui05-tag-editor","aria-label":"已添加的话题标签",children:[a.tags.map(g=>(0,r.jsxs)("span",{className:"ui05-tag-chip",children:["#",g,(0,r.jsx)("button",{type:"button","aria-label":`移除话题 ${g}`,onClick:()=>m(g),children:(0,r.jsx)(Je,{size:12,strokeWidth:2.1,"aria-hidden":"true"})})]},g)),a.tags.length===0?(0,r.jsx)("span",{className:"ui05-muted-line",children:"还没有话题标签。"}):null]}),(0,r.jsxs)("form",{className:"ui05-inline-form",onSubmit:le,children:[(0,r.jsx)("label",{className:"ui05-sr-only",htmlFor:B,children:"添加话题标签"}),(0,r.jsx)("input",{id:B,className:"ui05-input",type:"text",value:C,maxLength:24,placeholder:"输入话题词，例如：冷泡茶",onChange:g=>b(g.target.value)}),(0,r.jsxs)("button",{type:"submit",className:"ui05-btn ui05-btn-soft",children:[(0,r.jsx)(Pe,{size:15,strokeWidth:1.75,"aria-hidden":"true"})," 添加话题"]})]})]})]})]}),(0,r.jsx)(Zt,{children:"切到「预览」查看手机端排版示意；右侧检查清单会随输入实时更新。所有内容只留在本页内存，刷新即恢复样例。"})]}):(0,r.jsxs)("section",{className:"ui05-card ui05-social-stage",children:[(0,r.jsxs)("div",{className:"ui05-card-head",children:[(0,r.jsxs)("div",{children:[(0,r.jsx)("span",{className:"ui05-kicker",children:"笔记预览 · 离线排版示意"}),(0,r.jsx)("h3",{children:"读者会看到的笔记"})]}),(0,r.jsx)("span",{className:"ui05-pill",children:"不会发布 · 示例数据"})]}),(0,r.jsxs)("div",{className:"ui05-xhs-layout",children:[(0,r.jsxs)("article",{className:`ui05-xhs-phone ${u==="checklist"?"is-checklist":""}`.trim(),"data-cover":n,"data-layout":u,"aria-label":"小红书笔记预览样例",children:[(0,r.jsxs)("header",{className:"ui05-xhs-bar",children:[(0,r.jsx)("span",{className:"ui05-xhs-brand",children:"小红书 · 笔记预览"}),(0,r.jsx)("span",{"aria-hidden":"true",children:"···"})]}),(0,r.jsxs)("div",{className:"ui05-xhs-cover",children:[(0,r.jsx)("span",{className:"ui05-xhs-cover-kicker",children:"工位茶单 · 04（示例）"}),(0,r.jsx)("p",{className:"ui05-xhs-cover-text",children:a.cover.trim()||"封面文案待补充"}),(0,r.jsx)("span",{className:"ui05-xhs-cover-foot",children:"阿澄的工位茶单"})]}),(0,r.jsxs)("div",{className:"ui05-xhs-content",children:[(0,r.jsx)("h4",{children:a.title.trim()||"标题待补充"}),(0,r.jsx)("div",{className:"ui05-note-body",children:P.length>0?P.map((g,J)=>(0,r.jsx)("p",{children:g},`${J}-${g}`)):(0,r.jsx)("p",{className:"ui05-muted-line",children:"正文为空，切回编辑开始写。"})}),(0,r.jsx)("div",{className:"ui05-xhs-tags",children:a.tags.map(g=>(0,r.jsxs)("span",{children:["#",g]},g))}),(0,r.jsxs)("div",{className:"ui05-xhs-foot",children:[(0,r.jsx)("span",{children:"作者：阿澄的工位茶单（示例）"}),(0,r.jsx)("span",{children:"编辑于今天"})]}),(0,r.jsxs)("div",{className:"ui05-xhs-actions","aria-label":"示例互动数据",children:[(0,r.jsxs)("span",{children:[(0,r.jsx)(mt,{size:14,strokeWidth:1.75,"aria-hidden":"true"})," 128"]}),(0,r.jsxs)("span",{children:[(0,r.jsx)(Hi,{size:14,strokeWidth:1.75,"aria-hidden":"true"})," 96"]}),(0,r.jsxs)("span",{children:[(0,r.jsx)(Ve,{size:14,strokeWidth:1.75,"aria-hidden":"true"})," 12"]}),(0,r.jsx)("em",{children:"示例数据"})]})]})]}),(0,r.jsxs)("aside",{className:"ui05-preview-side","aria-label":"预览说明",children:[(0,r.jsxs)("div",{className:"ui05-preview-note",children:[(0,r.jsx)("span",{className:"ui05-kicker",children:"预览说明"}),(0,r.jsx)("h4",{children:"这是排版示意，不是已发布笔记"}),(0,r.jsx)("p",{children:"正文与封面只在本地排版，不会上传图片、不会生成真实封面、不会同步账号或发布。互动数字均为固定示例。"})]}),(0,r.jsxs)("ul",{className:"ui05-preview-tips",children:[(0,r.jsxs)("li",{children:[(0,r.jsx)(ve,{size:13,strokeWidth:2,"aria-hidden":"true"}),(0,r.jsxs)("span",{children:["右侧检查清单随编辑实时更新，当前 ",x,"/",F.length," 项通过。"]})]}),(0,r.jsxs)("li",{children:[(0,r.jsx)(ve,{size:13,strokeWidth:2,"aria-hidden":"true"}),(0,r.jsx)("span",{children:"点「引用全文到草稿」会把当前标题、正文与话题放进共享草稿。"})]}),(0,r.jsxs)("li",{children:[(0,r.jsx)(ve,{size:13,strokeWidth:2,"aria-hidden":"true"}),(0,r.jsx)("span",{children:"切回「编辑」不会丢失刚才的修改；刷新页面则恢复示例。"})]})]}),(0,r.jsxs)("div",{className:"ui05-preview-meta",children:[(0,r.jsxs)("span",{children:[(0,r.jsx)(mt,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," 封面配色：",v.label]}),(0,r.jsxs)("span",{children:[(0,r.jsx)(Fa,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," 正文排版：",q.label]}),(0,r.jsxs)("span",{children:[(0,r.jsx)(fa,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," 预计阅读：约 ",Math.max(1,Math.ceil(M.bodyLength/300))," 分钟"]})]})]})]})]})})}function Qd(e){let[a,t]=(0,ga.useState)(Yn),[i,o]=(0,ga.useState)("edit"),[n,l]=(0,ga.useState)("magazine"),{feedback:u,announce:w}=ta(e.notify),C=Jn(a),b=$d(a),k=Zn(a.body),N=b.filter(f=>f.ok).length,B=so.find(f=>f.id===n)??so[0];function M(f){t(_=>({..._,...f}))}function F(f){o(f),w(f==="preview"?"已切换到公众号文章预览视图（离线排版示意），不会发布、群发、上传或同步到真实公众号后台。":"已切回编辑视图；刚才的标题、摘要、正文与排版条件仍保留在本页内存中。")}function P(f){let _=so.find(re=>re.id===f)?.label??"留白杂志";l(f),w(`排版主题已切换为「${_}」，只改变离线预览样式，不修改正文。`)}function x(){t(Yn),l("magazine"),o("edit"),w("已恢复公众号文章示例，排版主题与编辑状态一并重置；共享草稿不受影响。")}function v(){ia(e,w,Hd(a),"公众号文章全文")}let q=(0,r.jsxs)(r.Fragment,{children:[(0,r.jsx)(Sa,{ariaLabel:"公众号文章视图：编辑或预览",value:i,onChange:F,options:[{value:"edit",label:"编辑",icon:Fa},{value:"preview",label:"预览",icon:Tt}]}),(0,r.jsxs)(Ke,{className:"ui05-btn ui05-btn-ghost",confirmLabel:"再点一次确认重置",onArm:()=>w("再次点击将恢复示例文章与排版主题，本页手动修改被清除。"),onConfirm:x,children:[(0,r.jsx)(ye,{size:15,strokeWidth:1.75,"aria-hidden":"true"})," 重置示例"]}),(0,r.jsxs)("button",{type:"button",className:"ui05-btn ui05-btn-primary",onClick:v,children:[(0,r.jsx)(De,{size:15,strokeWidth:1.75,"aria-hidden":"true"})," 引用全文到草稿"]})]}),T=(0,r.jsxs)(r.Fragment,{children:[(0,r.jsx)(Ue,{title:"排版主题",badge:"条件",hint:"只改变离线预览的字体、留白与小标题样式，不修改正文，也不会生成真实文章或封图。",children:(0,r.jsxs)("div",{className:"ui05-aside-field",children:[(0,r.jsxs)("span",{className:"ui05-field-label",children:[(0,r.jsx)("span",{children:"文章版式"}),(0,r.jsx)("em",{children:B.label})]}),(0,r.jsx)(Yt,{ariaLabel:"公众号排版主题",value:n,onChange:P,options:so.map(f=>({value:f.id,label:f.label,description:f.hint}))})]})}),(0,r.jsx)(Ue,{title:"发布前检查",badge:"实时",hint:"随标题、摘要与正文实时更新，仅用于写作自查，不代表平台审核结果。",children:(0,r.jsx)(Qt,{items:b})}),(0,r.jsx)(na,{draft:e.draft,setDraft:e.setDraft,assistant:e.assistant,announce:w}),(0,r.jsx)(ra,{items:aa["wechat-article"]})]});return(0,r.jsx)(oa,{pageId:"wechat-article",variant:"wechat",eyebrow:"内容创作 · 公众号长文",icon:Fa,title:"给长文一点呼吸：先写顺，再调版式",description:"标题、摘要与正文均可编辑，用「## 」写小标题、「> 」写引用。切到「预览」查看杂志式排版；这只是离线预览，不会保存或群发。",actions:q,feedback:u,aside:T,asideLabel:"公众号条件栏与记忆引用",children:i==="edit"?(0,r.jsxs)(r.Fragment,{children:[(0,r.jsxs)("div",{className:"ui05-stat-strip","aria-label":"当前文章统计",children:[(0,r.jsxs)("div",{children:[(0,r.jsx)("span",{children:"标题"}),(0,r.jsxs)("b",{children:[C.titleLength,(0,r.jsx)("em",{children:"/64 字"})]})]}),(0,r.jsxs)("div",{children:[(0,r.jsx)("span",{children:"摘要"}),(0,r.jsxs)("b",{children:[C.digestLength,(0,r.jsx)("em",{children:"/120 字"})]})]}),(0,r.jsxs)("div",{children:[(0,r.jsx)("span",{children:"正文"}),(0,r.jsxs)("b",{children:[C.bodyLength,(0,r.jsx)("em",{children:" 字"})]})]}),(0,r.jsxs)("div",{children:[(0,r.jsx)("span",{children:"小标题"}),(0,r.jsxs)("b",{children:[C.headingCount,(0,r.jsx)("em",{children:" 个"})]})]}),(0,r.jsxs)("div",{children:[(0,r.jsx)("span",{children:"预计阅读"}),(0,r.jsxs)("b",{children:[C.readingMinutes,(0,r.jsx)("em",{children:" 分钟"})]})]})]}),(0,r.jsxs)("section",{className:"ui05-card",children:[(0,r.jsxs)("div",{className:"ui05-card-head",children:[(0,r.jsxs)("div",{children:[(0,r.jsx)("span",{className:"ui05-kicker",children:"长文正文"}),(0,r.jsx)("h3",{children:"编辑文章内容"})]}),(0,r.jsx)("span",{className:"ui05-pill",children:"本地草稿 · 未保存"})]}),(0,r.jsxs)("div",{className:"ui05-form-grid",children:[(0,r.jsx)(Ie,{label:"文章标题",value:a.title,onChange:f=>M({title:f}),maxLength:64,hint:"建议把核心观点放进标题前半句；64 字为编辑上限。",placeholder:"一个具体场景 + 一个想讲清的观点"}),(0,r.jsx)(ge,{label:"摘要 / 导语",value:a.digest,onChange:f=>M({digest:f}),rows:2,maxLength:120,hint:"出现在标题下方，承担「为什么值得读完」的理由。",placeholder:"用一到两句话概括文章价值"}),(0,r.jsx)(ge,{label:"正文",value:a.body,onChange:f=>M({body:f}),rows:20,maxLength:2e4,hint:"轻量排版标记：以「## 」开头的行为小标题，「> 」开头的行为引用，空行分段；预览会即时呈现对应版式。",placeholder:"从读者的一个具体场景写起"})]})]}),(0,r.jsx)(Zt,{children:"右侧检查清单随标题、摘要、正文实时更新；切到「预览」查看排版。所有内容只存在本页内存，不保存到知识库或公众号后台。"})]}):(0,r.jsxs)("section",{className:"ui05-card ui05-social-stage",children:[(0,r.jsxs)("div",{className:"ui05-card-head",children:[(0,r.jsxs)("div",{children:[(0,r.jsx)("span",{className:"ui05-kicker",children:"文章预览 · 离线排版示意"}),(0,r.jsx)("h3",{children:"读者会看到的版式"})]}),(0,r.jsx)("span",{className:"ui05-pill",children:"不会发布 · 不会群发"})]}),(0,r.jsxs)("div",{className:"ui05-wechat-wrap",children:[(0,r.jsxs)("article",{className:`ui05-wechat-sheet ui05-wechat-${n}`.trim(),"data-theme":n,"aria-label":"公众号文章排版预览样例",children:[(0,r.jsxs)("header",{className:"ui05-wechat-header",children:[(0,r.jsx)("span",{children:"公众号文章 · 排版预览"}),(0,r.jsxs)("span",{children:[B.label," · 示意"]})]}),(0,r.jsx)("h2",{className:"ui05-wechat-title",children:a.title.trim()||"标题待补充"}),(0,r.jsxs)("p",{className:"ui05-wechat-byline",children:["阿澄的工位茶单 · 预计阅读 ",C.readingMinutes," 分钟 · 示例作者"]}),(0,r.jsx)("p",{className:"ui05-wechat-digest",children:a.digest.trim()||"摘要待补充"}),(0,r.jsx)("div",{className:"ui05-wechat-body",children:k.length>0?k.map((f,_)=>f.kind==="heading"?(0,r.jsx)("h3",{children:f.text},`${_}-${f.text}`):f.kind==="quote"?(0,r.jsx)("blockquote",{children:f.text},`${_}-${f.text}`):(0,r.jsx)("p",{children:f.text},`${_}-${f.text}`)):(0,r.jsx)("p",{className:"ui05-muted-line",children:"正文为空，切回编辑开始写。"})}),(0,r.jsx)("footer",{className:"ui05-wechat-footer",children:"— 示例排版 · 不生成真实阅读数 —"})]}),(0,r.jsxs)("aside",{className:"ui05-preview-side","aria-label":"预览说明",children:[(0,r.jsxs)("div",{className:"ui05-preview-note",children:[(0,r.jsx)("span",{className:"ui05-kicker",children:"预览说明"}),(0,r.jsx)("h4",{children:"这是离线排版，不是已发布文章"}),(0,r.jsx)("p",{children:"不会上传、不会保存到公众号后台、不会群发或生成分享链接。阅读时长仅按正文字数估算，不代表真实阅读数据。"})]}),(0,r.jsxs)("ul",{className:"ui05-preview-tips",children:[(0,r.jsxs)("li",{children:[(0,r.jsx)(ve,{size:13,strokeWidth:2,"aria-hidden":"true"}),(0,r.jsxs)("span",{children:["当前排版主题：",B.label,"，切换只改变预览样式。"]})]}),(0,r.jsxs)("li",{children:[(0,r.jsx)(ve,{size:13,strokeWidth:2,"aria-hidden":"true"}),(0,r.jsxs)("span",{children:["正文含 ",C.headingCount," 个小标题、",C.paragraphCount," 个段落，检查清单显示 ",N,"/",b.length," 项通过。"]})]}),(0,r.jsxs)("li",{children:[(0,r.jsx)(ve,{size:13,strokeWidth:2,"aria-hidden":"true"}),(0,r.jsx)("span",{children:"点「引用全文到草稿」把标题、摘要与正文一起放进共享草稿，交给右侧助手继续看。"})]})]}),(0,r.jsxs)("div",{className:"ui05-preview-meta",children:[(0,r.jsxs)("span",{children:[(0,r.jsx)(fa,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," 预计阅读：",C.readingMinutes," 分钟"]}),(0,r.jsxs)("span",{children:[(0,r.jsx)(Fa,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," 正文字数：",da(a.body)," 字"]})]})]})]})]})})}var tr=require("react/jsx-runtime");function Hc(e){return(0,tr.jsx)(er,{...e,variant:"persona"})}function Gc(e){return(0,tr.jsx)(er,{...e,variant:"archive"})}var Yd=qt({pageId:"persona",component:Hc},{pageId:"archive",component:Gc},{pageId:"product-hub",component:Gd},{pageId:"position",component:Wd},{pageId:"titles",component:Vd},{pageId:"video-script",component:jd},{pageId:"live-script",component:Xd},{pageId:"xiaohongshu",component:Kd},{pageId:"wechat-article",component:Qd});var ni=require("react");var tn={all:"全部",commerce:"电商",content:"内容",review:"审核"},Zd=["all","commerce","content","review"],uo=[{value:"editable-doc",label:"可编辑文档"},{value:"checklist",label:"检查清单"},{value:"handoff",label:"分工说明"}],Ha=[{id:"launch-check",name:"商品上新检查表",summary:"产品、目标人群、渠道逐项核对，避免漏掉上架前的关键信息。",fields:["产品","目标人群","渠道"],category:"commerce",defaultProject:"青柚气泡水上新",defaultRequirement:"列出执行步骤及审核岗位",steps:[{title:"核对产品资料",detail:"确认规格、口径与可对外使用的卖点，不夸大功效。"},{title:"对齐人群与场景",detail:"写明核心人群与典型饮用场景，避免泛泛而谈。"},{title:"检查渠道物料",detail:"按渠道列出主图、详情页与社媒笔记的缺口。"},{title:"列出待确认项",detail:"把价格、有效期与规格等敏感信息交回人工确认。"}]},{id:"social-outline",name:"社媒笔记提纲",summary:"从一个选题切角出发，组织卖点顺序并匹配账号表达风格。",fields:["选题","卖点","风格"],category:"content",defaultProject:"青柚气泡水 · 夏日笔记",defaultRequirement:"给出三个不同切入角度，并标注配图建议",steps:[{title:"确定选题切角",detail:"从场景、口感或提问中挑一个主切角，不同时铺开三条线。"},{title:"组织卖点顺序",detail:"第一段先写真实体验，再补充规格与饮用建议。"},{title:"匹配账号语气",detail:"沿用已确认的人设风格，避免夸张词与绝对化表述。"}]},{id:"poster-review",name:"海报审稿清单",summary:"从构图、用词到价格信息，按检查项回看海报样张。",fields:["构图","用词","价格"],category:"review",defaultProject:"青柚一夏 · 夏日海报",defaultRequirement:"逐项给出通过 / 待修改，并写明修改理由",steps:[{title:"检查构图层级",detail:"主标题、产品与角标是否一眼能分清，留白是否充足。"},{title:"核对用词边界",detail:"去掉绝对化、功效化用语，品牌名与规格逐字核对。"},{title:"比对价格规格",detail:"价格与规格属于敏感信息，只核对人工提供的版本，不自动改写。"}]},{id:"short-video-beats",name:"短视频脚本拆解",summary:"把一条 30 秒短视频拆成开场、镜头与收口，方便逐镜确认。",fields:["开场","镜头","收口"],category:"content",defaultProject:"一杯夏天 · 30 秒短视频",defaultRequirement:"按时间轴列出镜头、画面与口播，控制在 30 秒内",steps:[{title:"三秒开场钩子",detail:"用画面动作或一句提问留住注意力，不提前透支卖点。"},{title:"镜头与口播对应",detail:"每个时间段只安排一个画面重点，口播短句为主。"},{title:"结尾行动提示",detail:"收口回到产品名与饮用建议，避免虚构促销信息。"}]},{id:"live-runbook",name:"直播间流程单",summary:"安排暖场、产品演示与答疑节奏，确保直播段落不遗漏。",fields:["开场","演示","答疑"],category:"commerce",defaultProject:"夏日新品直播间",defaultRequirement:"按分钟列出段落目标与互动问题",steps:[{title:"暖场与主题",detail:"开场说明本场主题，用一个小问题收集观众口味偏好。"},{title:"产品演示节奏",detail:"先展示原味，再演示加冰与搭配，每一步说明观察点。"},{title:"集中答疑与回顾",detail:"汇总口感、规格与饮用方式问题，提醒查看商品说明。"}]},{id:"detail-copy-skeleton",name:"详情页文案骨架",summary:"拆出首屏、卖点分屏与规格说明，适合先写草稿再排版。",fields:["首屏","卖点","规格"],category:"content",defaultProject:"青柚气泡水 · 电商详情页",defaultRequirement:"每一段写成可直接排版的短文案",steps:[{title:"首屏主视觉文案",detail:"一句主标题 + 一句副标题，说清产品与第一感受。"},{title:"卖点分屏文案",detail:"每个分屏只讲一个卖点，正文控制在两到三句。"},{title:"规格与温馨提示",detail:"规格、类型与饮用建议按实际包装信息核对后再放行。"}]}],Ga=[{id:"hero",name:"白底主图",hint:"干净留白，突出罐身与品牌名",variant:"citrus",badge:"01 · 白底主图",defaultTitle:"青柚一夏",defaultSubtitle:"清爽微苦 · 330 ml",defaultDetails:{ice:!1,bubbles:!1,mint:!0}},{id:"texture",name:"口感细节",hint:"放大果肉与气泡，强调清爽口感",variant:"apricot",badge:"02 · 口感细节",defaultTitle:"一口微苦",defaultSubtitle:"细密气泡 · 青柚回甘",defaultDetails:{ice:!1,bubbles:!0,mint:!0}},{id:"scene",name:"午后场景",hint:"加冰与窗边光线，带出午后休息感",variant:"aqua",badge:"03 · 午后场景",defaultTitle:"午后加冰",defaultSubtitle:"给忙碌留一点轻松",defaultDetails:{ice:!0,bubbles:!0,mint:!1}}],ir=[{id:"ice",label:"加冰"},{id:"bubbles",label:"气泡"},{id:"mint",label:"青柚叶"}],Ma=[{value:"portrait",label:"3 : 4 竖版",hint:"适合主图与详情首屏"},{value:"square",label:"1 : 1 方图",hint:"适合信息流与朋友圈"},{value:"story",label:"9 : 16 故事",hint:"适合竖屏故事与短片封面"}],Jt=[{id:"fresh",name:"清新上新",layoutHint:"留白 · 居中构图",variant:"citrus",defaultTitle:"青柚一夏",defaultSubtitle:"清爽微苦 · 冰镇更好喝",defaultBadge:"夏日上新"},{id:"closeup",name:"夏日特写",layoutHint:"大字 · 特写构图",variant:"apricot",defaultTitle:"一口青柚",defaultSubtitle:"细密气泡在舌尖散开",defaultBadge:"口感特写"},{id:"picnic",name:"周末野餐",layoutHint:"场景 · 轻松氛围",variant:"aqua",defaultTitle:"去野餐吧",defaultSubtitle:"把青柚气泡水装进野餐篮",defaultBadge:"周末限定"}],ei=[{id:"center",label:"居中聚焦",hint:"标题居中，产品在下方"},{id:"split",label:"左文右图",hint:"左侧文案，右侧产品"},{id:"stack",label:"上下分栏",hint:"上方标题，下方场景"}],on=[{id:"citrus",label:"清新绿",swatch:"#c7da95"},{id:"apricot",label:"奶油杏",swatch:"#f1c98e"},{id:"aqua",label:"海盐蓝",swatch:"#a7d7d9"}],Wa=[{id:"handoff",label:"资料交接",hint:"确认可用资料"},{id:"frame",label:"内容框架",hint:"选择展示段落"},{id:"copy",label:"文案",hint:"调整标题正文"},{id:"layout",label:"分屏",hint:"选择卖点与色调"},{id:"preview",label:"预览",hint:"检查整页样例"}],or=[{id:"product",label:"产品资料",detail:"青柚气泡水 · 330 ml · 青柚风味气泡饮料",tag:"示例资料"},{id:"selling",label:"卖点清单",detail:"清新柚香 / 细密气泡 / 微苦回甘",tag:"示例卖点"},{id:"brand",label:"品牌表达规范",detail:"自然、克制，不夸大功效，不写绝对化用语",tag:"示例规范"},{id:"art",label:"画面样张",detail:"页内 CSS / SVG 自绘，不读取本地上传文件",tag:"页内自绘"}],nn=[{id:"hero",label:"首屏主视觉",detail:"主标题 + 副标题 + 产品样张"},{id:"texture",label:"卖点分屏",detail:"青柚与气泡的短文案与图标"},{id:"spec",label:"规格说明",detail:"品名、净含量、类型与饮用建议"}],nr=[{id:"citrus",label:"青柚清香"},{id:"bubble",label:"细密气泡"},{id:"ice",label:"冰镇更佳"}],rn=[{id:"citrus",label:"清新绿"},{id:"aqua",label:"海盐蓝"},{id:"apricot",label:"奶油杏"}],Jd=[{label:"品名",value:"青柚气泡水（示例）"},{label:"净含量",value:"330 ml"},{label:"产品类型",value:"青柚风味气泡饮料"},{label:"饮用建议",value:"冰镇后饮用，开罐后请尽快饮用"}],eu={heroTitle:"青柚一夏",heroSubtitle:"第一口微苦，第二口全是青柚香",textureTitle:"青柚与气泡",textureBody:"细密气泡沿着杯壁往上走，青柚的清香慢慢散开。",specTitle:"规格说明",specBody:"青柚风味气泡饮料 · 330 ml · 建议冰镇饮用"},au="6 月 15 日至 21 日",It=[{id:"mon",short:"周一",label:"周一",date:15},{id:"tue",short:"周二",label:"周二",date:16},{id:"wed",short:"周三",label:"周三",date:17},{id:"thu",short:"周四",label:"周四",date:18},{id:"fri",short:"周五",label:"周五",date:19},{id:"sat",short:"周六",label:"周六",date:20},{id:"sun",short:"周日",label:"周日",date:21}],We=[{id:"mon-warmup",dayId:"mon",time:"09:30",kind:"新品预告",title:"办公桌上的青柚香",defaultCopy:"今天的办公桌多了一点青柚香。下午三点，给自己开一罐清爽。",variant:"citrus"},{id:"wed-scene",dayId:"wed",time:"14:00",kind:"场景分享",title:"午后加冰时刻",defaultCopy:"一杯加冰青柚，配一段午后休息。微苦之后，是细细的气泡和回甘。",variant:"apricot"},{id:"fri-engage",dayId:"fri",time:"17:30",kind:"周末互动",title:"野餐篮里带什么",defaultCopy:"周末去野餐，篮子里一定要带什么？评论区聊聊你的清单。",variant:"aqua"}],ai=[{id:"linwan",label:"林晚 · 品牌内容顾问"},{id:"unselected",label:"未选择人设卡"}],sn=[{id:"seed",label:"新品种草"},{id:"scene",label:"场景教育"},{id:"engage",label:"互动升温"}],ti=[{id:"three",label:"每周三条",target:3},{id:"five",label:"每周五条",target:5}],tu="主打午后加冰场景，语气轻松克制，不写功效承诺。",ln=["嗨，欢迎来到今天的运营分享。","","青柚气泡水上市啦！真实青柚汁搭配细密气泡，入口清爽，微苦回甘。","","午后加冰，或者通勤随身带一罐，给忙碌的下午留一点轻松时刻。"].join(`
`),sa={mode:"primary",voiceId:"lingxin",tone:"自然",rate:1,volume:50,pitch:1},iu=[{id:"primary",name:"初级配音",desc:"整篇直出 · 快速试听"},{id:"advanced",name:"高级配音",desc:"拆段停顿 · 精细调节"}],co=[{id:"mine",name:"我的主播音",tag:"我的音色 · 示例"},{id:"lingxin",name:"龙安灵心（女声）",tag:"知识分享 · 清晰亲和"},{id:"huan",name:"龙安欢",tag:"教程课程 · 活泼明亮"},{id:"lufeng",name:"龙安陆风（男声）",tag:"商业口播 · 沉稳有力"},{id:"lingxi",name:"龙安灵犀",tag:"故事讲述 · 细腻舒缓"}],ou=["自然","热情","沉稳","亲切","开心轻松"],nu=[{id:"autoSplit",label:"AI 自动拆段"},{id:"stress",label:"标注重音"},{id:"pause",label:"插入停顿"}],$e={rate:{min:.5,max:2,step:.1,unit:"×",label:"语速"},volume:{min:0,max:100,step:1,unit:"",label:"音量"},pitch:{min:.5,max:2,step:.1,unit:"×",label:"音调"}},rt=[{id:"look",label:"选形象",hint:"挑一个口播数字形象",badge:"第 1 步"},{id:"voice",label:"配声音",hint:"选择示例音色与语速",badge:"第 2 步"},{id:"script",label:"写口播",hint:"调整文稿与画面比例",badge:"第 3 步"},{id:"check",label:"查口型",hint:"检查配置后再预览",badge:"第 4 步"}],fo=[{id:"guide",name:"夏日讲解员",tag:"清爽 · 元气口播",hair:"bob",palette:"citrus",hairColor:"#4b332a",topColor:"#f3f7e6",pinColor:"#f27b2c"},{id:"clerk",name:"清新店员",tag:"亲切 · 产品介绍",hair:"pony",palette:"peach",hairColor:"#6a4230",topColor:"#fff1e6",pinColor:"#d95a4e"},{id:"owner",name:"品牌主理人",tag:"沉稳 · 品牌故事",hair:"short",palette:"aqua",hairColor:"#2f3c44",topColor:"#e7f4f4",pinColor:"#2e7f86"}],po=[{id:"lingxin",name:"龙安灵心（女声）",tag:"自然亲切 · 示例音色"},{id:"lufeng",name:"龙安陆风（男声）",tag:"沉稳清晰 · 示例音色"},{id:"huan",name:"龙安欢",tag:"明快活泼 · 示例音色"},{id:"lingxi",name:"龙安灵犀",tag:"细腻舒缓 · 示例音色"}],mo=[{id:"portrait",label:"9 : 16 竖屏",hint:"短视频与故事"},{id:"wide",label:"16 : 9 横屏",hint:"课程与直播回放"},{id:"square",label:"1 : 1 方图",hint:"信息流与朋友圈"}],dn=[{id:"morning",label:"青柚清晨",palette:"citrus"},{id:"cream",label:"奶油午后",palette:"apricot"},{id:"soda",label:"海盐气泡",palette:"aqua"}],ru=["大家好，今天想跟你分享一杯清爽的夏日饮品。","","青柚气泡水，入口微苦，回甘清爽。","","午后加冰刚刚好，给忙碌的下午留一点轻松时刻。"].join(`
`),go=[{id:"chrome",label:"Chrome",mark:"C",color:"#4b8bf4",url:"chrome://extensions",folder:"zhiyuan-chrome"},{id:"edge",label:"Edge",mark:"E",color:"#12a594",url:"edge://extensions",folder:"zhiyuan-edge"},{id:"firefox",label:"Firefox",mark:"F",color:"#f97316",url:"about:debugging#/runtime/this-firefox",folder:"zhiyuan-firefox"},{id:"qq",label:"QQ 浏览器",mark:"Q",color:"#2563eb",url:"qqbrowser://extensions",folder:"zhiyuan-qq"}],rr=[{id:"xiaohongshu",label:"小红书",detail:"图文笔记与视频素材"},{id:"douyin",label:"抖音",detail:"短视频与口播参考"},{id:"bilibili",label:"B 站",detail:"长视频与专栏内容"},{id:"wechat",label:"公众号",detail:"图文正文与配图"}],su=["小红书","抖音","B 站","公众号"],sr=["打开小红书 / 抖音页面","点击工具栏里的「知源」","选素材一键入库"],lu="本机素材库 / 夏日饮品";function lr(e){return e==="all"?Ha:Ha.filter(a=>a.category===e)}function du(e,a){return e.find(t=>t.id===a)??e[0]??Ha[0]}function Wc(e){return uo.find(a=>a.value===e)?.label??uo[0].label}function Vc(e,a,t,i){let o=a.trim()||e.defaultProject,n=i.trim()||e.defaultRequirement;return[`> 引用面板《${e.name}》｜${e.fields.join("、")}`,`- 目标项目：${o}`,`- 交付形式：${Wc(t)}`,`- 本次要求：${n}`].join(`
`)}function uu(e,a,t,i,o){let n=Vc(a,t,i,o);if(e.includes(n))return{draft:e,added:!1};let l=e.replace(/\s+$/u,"");return{draft:l?`${l}

${n}
`:`${n}
`,added:!0}}function Da(e,a){return{...e,[a]:!e[a]}}function ii(e){return Array.from(String(e??"").replace(/\s+/gu,"")).length}function xo(e,a){let t=ii(e);if(!t)return 0;let i=Number.isFinite(a)&&a>0?a:1;return Math.max(1,Math.round(t/4.2/i))}function ho(e){let a=Math.max(0,Math.round(Number.isFinite(e)?e:0)),t=Math.floor(a/60),i=a%60;return`${t}:${String(i).padStart(2,"0")}`}function oi(e,a,t){return!(t>a)||!Number.isFinite(e)?0:Math.max(0,Math.min(100,Math.round((e-a)/(t-a)*100)))}function He(e){return`${(Number.isFinite(e)?e:1).toFixed(1)}×`}function cu(e){return co.find(a=>a.id===e)??co[1]}function fu(e){return String(e??"").replace(/\r\n?/gu,`
`).split(`
`).map(a=>{let t=a.replace(/^[ \t\u3000]+/u,"");return t?a.startsWith("　　")?a:`　　${t}`:""}).join(`
`)}function pu(e){return String(e??"").replace(/\r\n?/gu,`
`).split(`
`).map(a=>a.replace(/[ \t\u3000]+$/u,"")).join(`
`).replace(/\n{3,}/gu,`

`).replace(/^\n+/u,"").replace(/\n+$/u,"")}function Lt(e){return It.find(a=>a.id===e)??It[0]}function dr(e,a){return a==="all"?e:e.filter(t=>t.dayId===a)}function mu(e){let a={mon:0,tue:0,wed:0,thu:0,fri:0,sat:0,sun:0};for(let t of e)a[t.dayId]+=1;return a}function gu(e,a){return e.find(t=>t.id===a)??e[0]??null}function un(e){return ai.find(a=>a.id===e)?.label??ai[0].label}function jc(e,a,t){return[`> 朋友圈排期｜${Lt(e.dayId).label} ${e.time} · ${e.kind}`,a.trim()||e.defaultCopy,`- 示例人设：${un(t)}`].join(`
`)}function xu(e,a,t,i){let o=jc(a,t,i);if(e.includes(o))return{draft:e,added:!1};let n=e.replace(/\s+$/u,"");return{draft:n?`${n}

${o}
`:`${o}
`,added:!0}}function hu(e){let a=e.lookId.trim(),t=e.voiceId.trim(),i=ii(e.script),o=ho(xo(e.script,e.rate));return[{id:"look",label:"数字形象",detail:a?`已选示例形象（${a}）`:"尚未选择示例形象",state:a?"ok":"attention"},{id:"voice",label:"示例配音",detail:t?`已选示例音色（${t}），语速 ${He(e.rate)}`:"尚未选择示例音色",state:t?"ok":"attention"},{id:"script",label:"口播文稿",detail:i>=12?`${i} 字 · 预计约 ${o}`:"文稿过短，建议至少写满一句口播",state:i>=12?"ok":"attention"},{id:"lip",label:"口型预览",detail:e.checked?"页内检查已完成，未合成视频、未调用模型":"待预览：仅检查配置，不生成画面",state:e.checked?"ok":"pending"}]}function bu(e){return String(e??"").split(/\r?\n/u).map(t=>t.trim()).find(Boolean)??""}function cn(e){return go.find(a=>a.id===e)??go[0]}function vu(e){let a=cn(e),t=a.id==="firefox";return[{title:"下载并解压知源安装包",badge:"约 20 秒",desc:`点击左侧「获取知源安装包」，选择 ${a.label} 版本下载后，解压到固定的文件夹。`},{title:"打开浏览器扩展管理页",badge:"地址栏输入",desc:t?"在地址栏输入下面的地址并回车，进入临时附加组件调试页。":"在地址栏输入下面的地址并回车，进入扩展程序管理页。"},{title:"开启「开发者模式」",badge:"1 个开关",desc:t?"在调试页顶部确认允许临时载入附加组件；首次使用请勾选已了解提示。":"在扩展管理页的右上角打开「开发者模式」开关，页面会出现加载按钮。"},{title:t?"临时载入附加组件并固定":"加载已解压的扩展程序并固定",badge:"完成示例",desc:t?`点击「临时载入附加组件」，选中 ${a.folder}/manifest.json；再把知源固定到工具栏。重启浏览器后需重新载入。`:`点击「加载已解压的扩展程序」，选中 ${a.folder} 文件夹；再把知源固定到工具栏，打开小红书或抖音就能采集。`}]}function ur(e){return`zhiyuan-${cn(e).id}-v3.7.9.zip`}function wu(e,a=4){return Number.isFinite(e)?Math.max(0,Math.min(Math.max(0,a-1),Math.round(e))):0}function yu(e,a){let t=e.length,i=e.filter(l=>a[l.id]).length,o=e.filter(l=>a[l.id]).map(l=>l.label),n=i===0?`尚未选择站点（0 / ${t}）`:`已选 ${i} / ${t} 个站点：${o.join("、")}（仅页内示意）`;return{granted:i,total:t,label:n}}var fn=require("react");var we=require("react/jsx-runtime");function Be(e,a="本页为离线样例：所有切换只发生在当前页内存中，不发送、不生成、不写入真实数据。"){let[t,i]=(0,fn.useState)({tone:"info",text:a}),o=(0,fn.useCallback)((n,l="info")=>{i({tone:l,text:n}),e(n)},[e]);return{status:t,say:o}}function Oe({pageId:e,label:a,tagline:t,appearance:i,status:o,actions:n,children:l}){return(0,we.jsxs)("section",{className:"ui06","data-ui06-page":e,"data-ui06-dark":i.dark?"true":"false","data-ui06-glow":i.glow?"on":"off","aria-label":`${a} · UI 预览`,children:[(0,we.jsxs)("header",{className:"ui06-top",children:[(0,we.jsxs)("div",{className:"ui06-top-copy",children:[(0,we.jsxs)("span",{className:"ui06-preview-pill",children:[(0,we.jsx)(Ge,{size:12,"aria-hidden":"true"})," UI 预览 · 离线示例"]}),(0,we.jsx)("p",{children:t})]}),n?(0,we.jsx)("div",{className:"ui06-top-actions",children:n}):null]}),(0,we.jsxs)("div",{className:`ui06-notice ui06-notice--${o.tone}`,role:"status","aria-live":"polite","data-ui06-notice":o.tone,children:[(0,we.jsx)(ke,{size:14,"aria-hidden":"true"}),(0,we.jsx)("span",{children:o.text})]}),l]})}function Qe({label:e,value:a,options:t,onChange:i}){return(0,we.jsx)("div",{className:"ui06-seg",role:"group","aria-label":e,children:t.map(o=>(0,we.jsx)("button",{type:"button",className:"ui06-seg-btn","aria-pressed":a===o.value,"data-ui06-seg":o.value,onClick:()=>i(o.value),children:o.label},o.value))})}function he({label:e,hint:a,children:t}){return(0,we.jsxs)("label",{className:"ui06-field",children:[(0,we.jsxs)("span",{className:"ui06-field-head",children:[(0,we.jsx)("span",{children:e}),a?(0,we.jsx)("small",{children:a}):null]}),t]})}function Me({icon:e,title:a,sub:t,extra:i}){return(0,we.jsxs)("div",{className:"ui06-card-head",children:[(0,we.jsxs)("div",{className:"ui06-card-head-main",children:[e?(0,we.jsx)("span",{className:"ui06-card-ico","aria-hidden":"true",children:e}):null,(0,we.jsxs)("div",{children:[(0,we.jsx)("h2",{children:a}),t?(0,we.jsx)("p",{children:t}):null]})]}),i?(0,we.jsx)("div",{className:"ui06-card-head-extra",children:i}):null]})}function Le({children:e}){return(0,we.jsxs)("p",{className:"ui06-guard-note",children:[(0,we.jsx)("span",{"aria-hidden":"true",children:"✦"}),(0,we.jsx)("span",{children:e})]})}var te=require("react/jsx-runtime");function Iu(e){let{status:a,say:t}=Be(e.notify),[i,o]=(0,ni.useState)("all"),[n,l]=(0,ni.useState)(Ha[0].id),[u,w]=(0,ni.useState)(Ha[0].defaultProject),[C,b]=(0,ni.useState)("editable-doc"),[k,N]=(0,ni.useState)(Ha[0].defaultRequirement),B=lr(i),M=B.length>0?B:Ha,F=du(M,n),P=T=>{l(T.id),w(T.defaultProject),b("editable-doc"),N(T.defaultRequirement)},x=T=>{P(T),t(`已选择模板《${T.name}》，填写项已切换为它的示例默认值（仅页内）。`,"ok")},v=T=>{o(T);let f=lr(T);t(`模板分类已切换为「${tn[T]}」，当前共 ${f.length} 个示例模板（筛选仅在本页生效）。`,"info"),f.length>0&&!f.some(_=>_.id===F.id)&&P(f[0])},q=()=>{let T=uu(e.draft,F,u,C,k);if(!T.added){t("共享草稿里已包含这份模板引用，未重复追加。","info");return}e.setDraft(T.draft),t(`已将《${F.name}》引用追加到共享草稿（仅本地草稿，不会派发任务或执行面板）。`,"ok")};return(0,te.jsx)(Oe,{pageId:"panels",label:"我的面板",tagline:"把常用做事方法收成可复用模板：先选一份模板，填写本次要求，再把引用写进共享草稿。",appearance:e.appearance,status:a,actions:(0,te.jsxs)("span",{className:"ui06-count-pill",children:[M.length," 个示例模板"]}),children:(0,te.jsxs)("div",{className:"ui06-layout",children:[(0,te.jsx)("div",{className:"ui06-main",children:(0,te.jsxs)("section",{className:"ui06-card",children:[(0,te.jsx)(Me,{icon:(0,te.jsx)(la,{size:17}),title:"模板库",sub:"按分类筛选，再选择一份模板作为本次草稿的起点",extra:(0,te.jsx)(Qe,{label:"模板分类",value:i,options:Zd.map(T=>({value:T,label:tn[T]})),onChange:v})}),(0,te.jsx)("div",{className:"ui06-template-grid",role:"group","aria-label":"示例模板列表",children:M.map(T=>{let f=T.id===F.id;return(0,te.jsxs)("button",{type:"button",className:"ui06-template-card","aria-pressed":f,"data-ui06-template":T.id,onClick:()=>x(T),children:[(0,te.jsxs)("span",{className:"ui06-template-head",children:[(0,te.jsx)("span",{className:"ui06-template-ico","aria-hidden":"true",children:(0,te.jsx)(Ze,{size:17})}),(0,te.jsx)("span",{className:"ui06-tag",children:tn[T.category]}),(0,te.jsx)("span",{className:"ui06-template-check","aria-hidden":"true",children:f?(0,te.jsx)(be,{size:17}):(0,te.jsx)(Se,{size:17})})]}),(0,te.jsx)("strong",{children:T.name}),(0,te.jsx)("span",{className:"ui06-template-summary",children:T.summary}),(0,te.jsx)("span",{className:"ui06-template-fields",children:T.fields.map(_=>(0,te.jsx)("em",{children:_},_))}),(0,te.jsxs)("span",{className:"ui06-template-foot",children:[T.steps.length," 个执行步骤 · 点击选择"]})]},T.id)})}),(0,te.jsx)(Le,{children:"模板只提供思路与检查项，不会自动执行任务，也不会把样例当作已交付成果。"})]})}),(0,te.jsxs)("aside",{className:"ui06-aside","aria-label":"填写并引用模板",children:[(0,te.jsxs)("section",{className:"ui06-card ui06-card--soft",children:[(0,te.jsx)(Me,{icon:(0,te.jsx)(ce,{size:17}),title:"引用这份模板",sub:`当前模板：${F.name}`}),(0,te.jsx)("ol",{className:"ui06-step-list",children:F.steps.map((T,f)=>(0,te.jsxs)("li",{children:[(0,te.jsx)("span",{className:"ui06-step-no","aria-hidden":"true",children:String(f+1).padStart(2,"0")}),(0,te.jsxs)("span",{className:"ui06-step-copy",children:[(0,te.jsx)("b",{children:T.title}),(0,te.jsx)("small",{children:T.detail})]})]},T.title))}),(0,te.jsx)(he,{label:"目标项目",children:(0,te.jsx)("input",{className:"ui06-input",type:"text",value:u,maxLength:40,"aria-label":"目标项目",onChange:T=>w(T.target.value)})}),(0,te.jsx)(he,{label:"交付形式",hint:"只是草稿里的说明",children:(0,te.jsx)(Qe,{label:"交付形式",value:C,options:uo.map(T=>({value:T.value,label:T.label})),onChange:b})}),(0,te.jsx)(he,{label:"本次要求",hint:`${k.trim().length} 字`,children:(0,te.jsx)("textarea",{className:"ui06-textarea",rows:3,value:k,maxLength:160,"aria-label":"本次要求",onChange:T=>N(T.target.value)})}),(0,te.jsxs)("button",{type:"button",className:"ui06-primary ui06-btn-block","data-ui06-action":"quote-template",onClick:q,children:[(0,te.jsx)(ce,{size:15,"aria-hidden":"true"})," 引用模板到草稿"]}),(0,te.jsx)(Le,{children:"只在共享草稿尾部追加引用，不覆盖已有内容，不发送请求。"})]}),(0,te.jsxs)("section",{className:"ui06-card ui06-card--draft","aria-label":"共享草稿预览",children:[(0,te.jsxs)("div",{className:"ui06-draft-head",children:[(0,te.jsx)("b",{children:"共享草稿"}),(0,te.jsxs)("span",{className:"ui06-muted",children:[e.draft.length," 字符 · 仅本地"]})]}),(0,te.jsx)("div",{className:"ui06-draft-body","data-ui06-draft-preview":"true",children:e.draft?e.draft:"（共享草稿为空。点击「引用模板到草稿」后，模板引用会出现在这里，也会同步给右侧助手。）"})]})]})]})})}var bo=require("react");var X=require("react/jsx-runtime"),Xc=Array.from({length:8},(e,a)=>a);function xa({variant:e,title:a,subtitle:t,badge:i,ratio:o="portrait",composition:n="center",details:l,compact:u=!1}){let w=l?.bubbles??e==="aqua",C=l?.ice??(e==="aqua"||e==="peach"),b=l?.mint??(e==="citrus"||e==="berry");return(0,X.jsxs)("div",{className:["ui06-art",`ui06-art--${e}`,`ui06-art--ratio-${o}`,`ui06-art--comp-${n}`,u?"is-compact":""].filter(Boolean).join(" "),"data-ui06-art":e,"data-ui06-art-ratio":o,role:"img","aria-label":`${a||"未命名"} 样张（页内自绘，离线示例）`,children:[(0,X.jsx)("span",{className:"ui06-art-glow","aria-hidden":"true"}),(0,X.jsx)("span",{className:"ui06-art-ring","aria-hidden":"true"}),(0,X.jsxs)("div",{className:"ui06-art-type",children:[i?(0,X.jsx)("span",{className:"ui06-art-badge",children:i}):null,(0,X.jsx)("strong",{children:a||"未命名样张"}),t?(0,X.jsx)("small",{children:t}):null]}),(0,X.jsxs)("div",{className:"ui06-art-stage","aria-hidden":"true",children:[(0,X.jsx)("span",{className:"ui06-art-leaf ui06-art-leaf--a"}),(0,X.jsx)("span",{className:"ui06-art-leaf ui06-art-leaf--b"}),(0,X.jsx)("span",{className:"ui06-art-fruit",children:(0,X.jsxs)("svg",{viewBox:"0 0 200 200",focusable:"false",children:[(0,X.jsx)("circle",{cx:"100",cy:"100",r:"96",fill:"var(--u06-fruit-rind)"}),(0,X.jsx)("circle",{cx:"100",cy:"100",r:"85",fill:"var(--u06-fruit-pith)"}),(0,X.jsx)("circle",{cx:"100",cy:"100",r:"77",fill:"var(--u06-fruit-deep)"}),(0,X.jsx)("g",{children:Xc.map(k=>(0,X.jsx)("path",{d:"M100 100 L100 34 A66 66 0 0 1 146.7 53.3 Z",fill:"var(--u06-fruit-flesh)",stroke:"var(--u06-fruit-pith)",strokeWidth:"3",strokeLinejoin:"round",transform:`rotate(${k*45} 100 100)`},k))}),(0,X.jsx)("circle",{cx:"100",cy:"100",r:"10",fill:"var(--u06-fruit-pith)"}),(0,X.jsx)("circle",{cx:"100",cy:"100",r:"4",fill:"var(--u06-fruit-deep)"}),(0,X.jsx)("path",{d:"M70 58 A58 58 0 0 1 118 42",fill:"none",stroke:"rgba(255,255,255,.55)",strokeWidth:"5",strokeLinecap:"round"}),(0,X.jsx)("circle",{cx:"76",cy:"72",r:"3",fill:"rgba(255,255,255,.65)"}),(0,X.jsx)("circle",{cx:"126",cy:"132",r:"2.4",fill:"rgba(255,255,255,.5)"})]})}),(0,X.jsxs)("span",{className:"ui06-art-can",children:[(0,X.jsx)("span",{className:"ui06-art-can-lid"}),(0,X.jsxs)("span",{className:"ui06-art-can-label",children:[(0,X.jsx)("b",{children:"青柚"}),(0,X.jsx)("i",{children:"气泡水"}),(0,X.jsx)("small",{children:"330 ml"})]})]}),C?(0,X.jsxs)("span",{className:"ui06-art-ice",children:[(0,X.jsx)("i",{}),(0,X.jsx)("i",{}),(0,X.jsx)("i",{})]}):null,w?(0,X.jsxs)("span",{className:"ui06-art-bubbles",children:[(0,X.jsx)("i",{}),(0,X.jsx)("i",{}),(0,X.jsx)("i",{}),(0,X.jsx)("i",{}),(0,X.jsx)("i",{}),(0,X.jsx)("i",{})]}):null,b?(0,X.jsxs)("span",{className:"ui06-art-mint",children:[(0,X.jsx)("i",{}),(0,X.jsx)("i",{})]}):null]}),(0,X.jsx)("span",{className:"ui06-art-sheen","aria-hidden":"true"}),(0,X.jsx)("span",{className:"ui06-art-foot","aria-hidden":"true",children:"UI 预览 · 页内自绘样张"})]})}function cr({look:e}){let a={"--u06-avatar-hair":e.hairColor,"--u06-avatar-top":e.topColor,"--u06-avatar-pin":e.pinColor};return(0,X.jsxs)("svg",{className:`ui06-avatar ui06-avatar--${e.hair} ui06-avatar--pal-${e.palette}`,style:a,viewBox:"0 0 200 260",role:"img","aria-label":`${e.name} 示例形象（SVG 自绘，非真人照片）`,children:[(0,X.jsx)("circle",{cx:"100",cy:"118",r:"94",fill:"rgba(255,255,255,.22)"}),(0,X.jsx)("circle",{cx:"162",cy:"44",r:"22",fill:"rgba(255,255,255,.2)"}),(0,X.jsx)("circle",{cx:"28",cy:"78",r:"10",fill:"rgba(255,255,255,.18)"}),e.hair==="pony"?(0,X.jsx)("circle",{cx:"100",cy:"48",r:"19",fill:"var(--u06-avatar-hair)"}):null,e.hair==="bob"?(0,X.jsx)("path",{d:"M48 112 C44 58 156 58 152 112 L152 168 C152 186 138 192 130 178 L132 120 C120 104 80 104 68 120 L70 178 C62 192 48 186 48 168 Z",fill:"var(--u06-avatar-hair)"}):null,e.hair==="pony"?(0,X.jsx)("path",{d:"M56 112 C52 64 148 64 144 112 L146 154 C140 142 138 124 134 112 C122 102 78 102 66 112 C62 124 60 142 54 154 Z",fill:"var(--u06-avatar-hair)"}):null,e.hair==="short"?(0,X.jsx)("path",{d:"M55 110 C50 64 146 58 146 108 C140 94 130 84 114 80 C92 84 70 90 55 110 Z",fill:"var(--u06-avatar-hair)"}):null,(0,X.jsx)("path",{d:"M32 260 C34 222 54 202 78 194 L122 194 C146 202 166 222 168 260 Z",fill:"var(--u06-avatar-top)"}),(0,X.jsx)("path",{d:"M78 194 L100 224 L122 194 L112 190 L100 208 L88 190 Z",fill:"#fffdf8"}),(0,X.jsx)("path",{d:"M100 224 L100 260",stroke:"rgba(45,60,50,.14)",strokeWidth:"2"}),(0,X.jsx)("circle",{cx:"100",cy:"240",r:"3.2",fill:"var(--u06-avatar-pin)"}),(0,X.jsx)("rect",{x:"88",y:"160",width:"24",height:"36",rx:"11",fill:"#f2c4a6"}),(0,X.jsx)("ellipse",{cx:"55",cy:"121",rx:"8",ry:"10",fill:"#f7d2ba"}),(0,X.jsx)("ellipse",{cx:"145",cy:"121",rx:"8",ry:"10",fill:"#f7d2ba"}),(0,X.jsx)("ellipse",{cx:"100",cy:"116",rx:"43",ry:"48",fill:"#ffe2cf"}),e.hair==="bob"?(0,X.jsx)("path",{d:"M58 108 C58 66 142 66 142 108 C132 92 116 84 100 90 C84 82 68 90 58 108 Z",fill:"var(--u06-avatar-hair)"}):null,e.hair==="pony"?(0,X.jsx)("path",{d:"M57 108 C60 74 136 64 144 106 C132 90 112 86 94 92 C80 88 68 94 57 108 Z",fill:"var(--u06-avatar-hair)"}):null,e.hair==="short"?(0,X.jsx)("path",{d:"M57 108 C60 70 142 64 145 106 C130 88 108 82 88 88 C74 90 64 96 57 108 Z",fill:"var(--u06-avatar-hair)"}):null,(0,X.jsx)("path",{d:"M77 116 q8 -7 16 0",stroke:"#3c2a23",strokeWidth:"3.4",fill:"none",strokeLinecap:"round"}),(0,X.jsx)("path",{d:"M107 116 q8 -7 16 0",stroke:"#3c2a23",strokeWidth:"3.4",fill:"none",strokeLinecap:"round"}),(0,X.jsx)("path",{d:"M76 103 q8 -4 16 -1",stroke:"#6b4a3a",strokeWidth:"2",fill:"none",strokeLinecap:"round",opacity:".55"}),(0,X.jsx)("path",{d:"M108 102 q8 -3 16 1",stroke:"#6b4a3a",strokeWidth:"2",fill:"none",strokeLinecap:"round",opacity:".55"}),(0,X.jsx)("path",{d:"M100 122 q-2 4 1 6",stroke:"#e0a58b",strokeWidth:"2",fill:"none",strokeLinecap:"round"}),(0,X.jsx)("path",{d:"M88 140 q12 10 24 0",stroke:"#c25d4d",strokeWidth:"3",fill:"none",strokeLinecap:"round"}),(0,X.jsx)("ellipse",{cx:"72",cy:"133",rx:"9",ry:"5",fill:"#ff9f94",opacity:".4"}),(0,X.jsx)("ellipse",{cx:"128",cy:"133",rx:"9",ry:"5",fill:"#ff9f94",opacity:".4"}),(0,X.jsx)("circle",{cx:"55",cy:"138",r:"3.2",fill:"var(--u06-avatar-pin)"}),(0,X.jsx)("circle",{cx:"145",cy:"138",r:"3.2",fill:"var(--u06-avatar-pin)"}),(0,X.jsxs)("g",{transform:"translate(132 216) rotate(18)",children:[(0,X.jsx)("path",{d:"M0 0 C12 -12 26 -10 30 0 C18 10 6 10 0 0 Z",fill:"var(--u06-avatar-pin)"}),(0,X.jsx)("path",{d:"M2 0 L24 0",stroke:"rgba(255,255,255,.55)",strokeWidth:"1.6",strokeLinecap:"round"})]})]})}var se=require("react/jsx-runtime");function Kc(){return Object.fromEntries(Ga.map(e=>[e.id,{title:e.defaultTitle,subtitle:e.defaultSubtitle}]))}function Qc(){return Object.fromEntries(Ga.map(e=>[e.id,{...e.defaultDetails}]))}function Lu(e){let{status:a,say:t}=Be(e.notify),[i,o]=(0,bo.useState)(Ga[0].id),[n,l]=(0,bo.useState)("portrait"),[u,w]=(0,bo.useState)(Kc),[C,b]=(0,bo.useState)(Qc),k=Ga.find(v=>v.id===i)??Ga[0],N=u[k.id]??{title:k.defaultTitle,subtitle:k.defaultSubtitle},B=C[k.id]??k.defaultDetails,M=v=>{let q=Ga.find(T=>T.id===v)??Ga[0];o(q.id),t(`已切换为「${q.name}」样张，画面设置同步为该样例（仅页内切换，不会生成图片）。`,"ok")},F=(v,q)=>{w(T=>({...T,[k.id]:{title:v==="title"?q:N.title,subtitle:v==="subtitle"?q:N.subtitle}}))},P=v=>{let q=!B[v];b(f=>({...f,[k.id]:Da(f[k.id]??k.defaultDetails,v)}));let T=ir.find(f=>f.id===v)?.label??v;t(`已${q?"开启":"关闭"}「${T}」画面细节，样张即时更新（仅页内 CSS/SVG，不生成图片）。`,"info")},x=()=>{t(`UI 预览：正在查看「${k.name}」样张（${Ma.find(v=>v.value===n)?.label??n}）。画面由页内自绘，未调用生图模型、未上传商品图。`,"ok")};return(0,se.jsx)(Oe,{pageId:"product-images",label:"产品细节图",tagline:"挑选需要的画面，检查标题、画幅与细节；样张全部由 CSS / SVG 在页内自绘，可直接试改文案。",appearance:e.appearance,status:a,actions:(0,se.jsx)("span",{className:"ui06-count-pill",children:"3 张示例画面"}),children:(0,se.jsxs)("div",{className:"ui06-layout",children:[(0,se.jsx)("div",{className:"ui06-main",children:(0,se.jsxs)("section",{className:"ui06-card",children:[(0,se.jsx)(Me,{icon:(0,se.jsx)(Si,{size:17}),title:"选择画面",sub:"点击样张切换当前选择；修改右侧设置后，所有示例画面会即时预览",extra:(0,se.jsx)("span",{className:"ui06-tag ui06-tag--accent",children:"页内自绘"})}),(0,se.jsx)("div",{className:"ui06-art-grid ui06-art-grid--3",role:"group","aria-label":"产品细节图样张",children:Ga.map(v=>{let q=v.id===k.id,T=u[v.id]??{title:v.defaultTitle,subtitle:v.defaultSubtitle};return(0,se.jsxs)("article",{className:`ui06-art-pick${q?" is-selected":""}`,"data-ui06-image":v.id,children:[(0,se.jsx)(xa,{variant:v.variant,title:T.title,subtitle:T.subtitle,badge:v.badge,ratio:n,details:C[v.id]??v.defaultDetails}),(0,se.jsx)("button",{type:"button",className:"ui06-hit","aria-pressed":q,"aria-label":`选择${v.name}样张：${v.hint}`,onClick:()=>M(v.id)}),(0,se.jsxs)("div",{className:"ui06-art-pick-meta",children:[(0,se.jsxs)("span",{className:"ui06-art-pick-name",children:[q?(0,se.jsx)(be,{size:15,"aria-hidden":"true"}):(0,se.jsx)(Se,{size:15,"aria-hidden":"true"}),(0,se.jsx)("b",{children:v.name})]}),(0,se.jsx)("small",{children:v.hint})]})]},v.id)})}),(0,se.jsx)(Le,{children:"示例排版：点击画面切换当前选择。样张不使用旧整页截图，也不读取或上传本机图片。"})]})}),(0,se.jsx)("aside",{className:"ui06-aside","aria-label":"画面设置",children:(0,se.jsxs)("section",{className:"ui06-card ui06-card--soft",children:[(0,se.jsx)(Me,{icon:(0,se.jsx)(ce,{size:17}),title:"画面设置",sub:`当前选择：${k.name}`}),(0,se.jsxs)("div",{className:"ui06-summary-row",children:[(0,se.jsx)("span",{children:"产品"}),(0,se.jsx)("b",{children:"青柚气泡水（示例）"})]}),(0,se.jsxs)("div",{className:"ui06-summary-row",children:[(0,se.jsx)("span",{children:"当前画面"}),(0,se.jsx)("b",{children:k.name})]}),(0,se.jsx)(he,{label:"画幅比例",hint:Ma.find(v=>v.value===n)?.hint,children:(0,se.jsx)(Qe,{label:"画幅比例",value:n,options:Ma.map(v=>({value:v.value,label:v.label})),onChange:v=>{l(v),t(`画幅已切换为「${Ma.find(q=>q.value===v)?.label}」，样张即时缩放（仅页内预览）。`,"info")}})}),(0,se.jsx)(he,{label:"主标题",hint:`${N.title.length} / 14`,children:(0,se.jsx)("input",{className:"ui06-input",type:"text",value:N.title,maxLength:14,"aria-label":"主标题",onChange:v=>F("title",v.target.value)})}),(0,se.jsx)(he,{label:"副标题",hint:`${N.subtitle.length} / 22`,children:(0,se.jsx)("input",{className:"ui06-input",type:"text",value:N.subtitle,maxLength:22,"aria-label":"副标题",onChange:v=>F("subtitle",v.target.value)})}),(0,se.jsx)(he,{label:"画面细节",hint:"可多选，仅影响页内样张",children:(0,se.jsx)("div",{className:"ui06-chip-row",role:"group","aria-label":"画面细节",children:ir.map(v=>(0,se.jsx)("button",{type:"button",className:"ui06-chip","aria-pressed":!!B[v.id],"data-ui06-detail":v.id,onClick:()=>P(v.id),children:v.label},v.id))})}),(0,se.jsxs)("button",{type:"button",className:"ui06-primary ui06-btn-block",onClick:x,children:[(0,se.jsx)(ce,{size:15,"aria-hidden":"true"})," 预览当前画面"]}),(0,se.jsx)(Le,{children:"仅作构图与文案示例，不调用图片模型、不上传商品图、不标注为真实生成结果。"})]})})]})})}var vo=require("react");var ne=require("react/jsx-runtime");function Yc(){return Object.fromEntries(Jt.map(e=>[e.id,{title:e.defaultTitle,subtitle:e.defaultSubtitle,badge:e.defaultBadge}]))}function Zc(e){return Jt.find(a=>a.id===e)??Jt[0]}function ku(e){let{status:a,say:t}=Be(e.notify),[i,o]=(0,vo.useState)(Jt[0].id),[n,l]=(0,vo.useState)("portrait"),[u,w]=(0,vo.useState)(!0),[C,b]=(0,vo.useState)(Yc),k=Zc(i),N=C[k.id]??{title:k.defaultTitle,subtitle:k.defaultSubtitle,badge:k.defaultBadge},B=x=>{o(x.id),t(`已切换海报模板为「${x.name}」，主视觉与版式随之切换（仅页内预览）。`,"ok")},M=(x,v)=>{b(q=>({...q,[k.id]:{title:x==="title"?v:N.title,subtitle:x==="subtitle"?v:N.subtitle,badge:x==="badge"?v:N.badge}}))},F=()=>{b(x=>({...x,[k.id]:{title:k.defaultTitle,subtitle:k.defaultSubtitle,badge:k.defaultBadge}})),w(!0),t(`已恢复「${k.name}」的示例标题、副标题与角标（仅当前页）。`,"ok")},P=()=>{t(`UI 预览：已按「${k.name}」模板查看排版示例（${Ma.find(x=>x.value===n)?.label}）。不会导出图片或调用生图模型。`,"ok")};return(0,ne.jsx)(Oe,{pageId:"posters",label:"模板海报",tagline:"挑一个版式，再调整标题、角标和尺寸；每张海报样张都由页内 CSS / SVG 实时绘制。",appearance:e.appearance,status:a,actions:(0,ne.jsxs)("button",{type:"button",className:"ui06-ghost-btn",onClick:F,children:[(0,ne.jsx)(ye,{size:14,"aria-hidden":"true"})," 恢复模板文案"]}),children:(0,ne.jsxs)("div",{className:"ui06-layout",children:[(0,ne.jsx)("div",{className:"ui06-main",children:(0,ne.jsxs)("section",{className:"ui06-card ui06-stage-card",children:[(0,ne.jsx)(Me,{icon:(0,ne.jsx)(Oi,{size:17}),title:"海报预览",sub:`${k.name} · ${k.layoutHint}`,extra:(0,ne.jsx)("span",{className:"ui06-tag ui06-tag--accent",children:"示例样张 · 非真实生成"})}),(0,ne.jsx)("div",{className:"ui06-poster-stage","data-ui06-poster-stage":k.id,children:(0,ne.jsx)(xa,{variant:k.variant,title:N.title,subtitle:N.subtitle,badge:u?N.badge:void 0,ratio:n})}),(0,ne.jsx)("div",{className:"ui06-poster-thumbs",role:"group","aria-label":"选择海报模板",children:Jt.map(x=>{let v=x.id===k.id,q=C[x.id]??{title:x.defaultTitle,subtitle:x.defaultSubtitle,badge:x.defaultBadge};return(0,ne.jsxs)("article",{className:`ui06-poster-thumb${v?" is-selected":""}`,"data-ui06-poster-template":x.id,children:[(0,ne.jsx)("div",{className:"ui06-poster-thumb-art","aria-hidden":"true",children:(0,ne.jsx)(xa,{variant:x.variant,title:q.title,subtitle:q.subtitle,badge:q.badge,ratio:"portrait",compact:!0})}),(0,ne.jsxs)("span",{className:"ui06-poster-thumb-label",children:[v?(0,ne.jsx)(be,{size:14,"aria-hidden":"true"}):(0,ne.jsx)(Se,{size:14,"aria-hidden":"true"}),(0,ne.jsx)("b",{children:x.name})]}),(0,ne.jsx)("small",{children:x.layoutHint}),(0,ne.jsx)("button",{type:"button",className:"ui06-hit","aria-pressed":v,"aria-label":`选择海报模板：${x.name}`,onClick:()=>B(x)})]},x.id)})}),(0,ne.jsx)(Le,{children:"示例排版：点击缩略图切换模板，修改右侧内容后大图即时更新。样张不使用旧截图。"})]})}),(0,ne.jsx)("aside",{className:"ui06-aside","aria-label":"海报设置",children:(0,ne.jsxs)("section",{className:"ui06-card ui06-card--soft",children:[(0,ne.jsx)(Me,{icon:(0,ne.jsx)(ce,{size:17}),title:"海报设置",sub:"所有修改仅保存在当前页状态"}),(0,ne.jsxs)("div",{className:"ui06-summary-row",children:[(0,ne.jsx)("span",{children:"当前模板"}),(0,ne.jsx)("b",{children:k.name})]}),(0,ne.jsx)(he,{label:"主标题",hint:`${N.title.length} / 12`,children:(0,ne.jsx)("input",{className:"ui06-input",type:"text",value:N.title,maxLength:12,"aria-label":"海报主标题",onChange:x=>M("title",x.target.value)})}),(0,ne.jsx)(he,{label:"副标题",hint:`${N.subtitle.length} / 20`,children:(0,ne.jsx)("input",{className:"ui06-input",type:"text",value:N.subtitle,maxLength:20,"aria-label":"海报副标题",onChange:x=>M("subtitle",x.target.value)})}),(0,ne.jsx)(he,{label:"角标文案",hint:"可关闭显示",children:(0,ne.jsxs)("div",{className:"ui06-inline-field",children:[(0,ne.jsx)("input",{className:"ui06-input",type:"text",value:N.badge,maxLength:10,"aria-label":"角标文案",onChange:x=>M("badge",x.target.value)}),(0,ne.jsx)("button",{type:"button",className:"ui06-chip","aria-pressed":u,onClick:()=>w(x=>!x),children:u?"显示中":"已隐藏"})]})}),(0,ne.jsx)(he,{label:"画幅尺寸",hint:Ma.find(x=>x.value===n)?.hint,children:(0,ne.jsx)(Qe,{label:"海报画幅",value:n,options:Ma.map(x=>({value:x.value,label:x.label})),onChange:x=>{l(x),t(`海报画幅已切换为「${Ma.find(v=>v.value===x)?.label}」，仅改变页内预览比例。`,"info")}})}),(0,ne.jsxs)("button",{type:"button",className:"ui06-primary ui06-btn-block",onClick:P,children:[(0,ne.jsx)(ce,{size:15,"aria-hidden":"true"})," 预览排版"]}),(0,ne.jsx)(Le,{children:"示例文案与自绘样张仅供排版预览，不调用生图、不导出、不发布。"})]})})]})})}var ri=require("react");var ee=require("react/jsx-runtime");function Jc({layout:e}){let a=ei.find(t=>t.id===e)?.label??e;return(0,ee.jsxs)("div",{className:`ui06-wire ui06-wire--${e}`,role:"img","aria-label":`参考构图线框：${a}（仅布局示意，不含第三方原图）`,children:[(0,ee.jsx)("span",{className:"ui06-wire-tag",children:"参考线框 · 仅示意"}),(0,ee.jsxs)("div",{className:"ui06-wire-title",children:[(0,ee.jsx)("i",{}),(0,ee.jsx)("i",{})]}),(0,ee.jsxs)("div",{className:"ui06-wire-visual",children:[(0,ee.jsx)("span",{}),(0,ee.jsx)("span",{}),(0,ee.jsx)("span",{})]}),(0,ee.jsxs)("div",{className:"ui06-wire-lines",children:[(0,ee.jsx)("i",{}),(0,ee.jsx)("i",{}),(0,ee.jsx)("i",{})]})]})}function Cu(e){let{status:a,say:t}=Be(e.notify),[i,o]=(0,ri.useState)("center"),[n,l]=(0,ri.useState)("citrus"),[u,w]=(0,ri.useState)("青柚一夏"),[C,b]=(0,ri.useState)("清爽微苦 · 冰镇更好喝"),[k,N]=(0,ri.useState)("青柚气泡水"),B=ei.find(v=>v.id===i)??ei[0],M=on.find(v=>v.id===n)??on[0],F=()=>{o("center"),l("citrus"),w("青柚一夏"),b("清爽微苦 · 冰镇更好喝"),N("青柚气泡水"),t("已恢复示例参考构图与替换文案；参考线框由页内自绘，不读取本地文件。","ok")},P=()=>{t(`UI 预览：已按「${B.label}」构图和「${M.label}」色调查看换稿样张。仅换稿排版，不生成新图、不声称复刻真实海报。`,"ok")},x=()=>{o("center"),t("UI 预览：已选用页内示例参考构图（居中聚焦）。不打开文件选择器、不上传图片。","info")};return(0,ee.jsx)(Oe,{pageId:"poster-remake",label:"海报复刻",tagline:"对照参考构图，替换成自己的产品与文案；参考线框与换稿样张均在页内绘制，不导入真实第三方海报。",appearance:e.appearance,status:a,actions:(0,ee.jsxs)(ee.Fragment,{children:[(0,ee.jsxs)("button",{type:"button",className:"ui06-ghost-btn",onClick:x,children:[(0,ee.jsx)(pt,{size:14,"aria-hidden":"true"})," 使用示例参考"]}),(0,ee.jsxs)("button",{type:"button",className:"ui06-ghost-btn",onClick:F,children:[(0,ee.jsx)(ye,{size:14,"aria-hidden":"true"})," 恢复示例"]})]}),children:(0,ee.jsxs)("div",{className:"ui06-layout",children:[(0,ee.jsx)("div",{className:"ui06-main",children:(0,ee.jsxs)("section",{className:"ui06-card",children:[(0,ee.jsx)(Me,{icon:(0,ee.jsx)(Li,{size:17}),title:"构图对照",sub:`参考线框：${B.label} · ${B.hint}`,extra:(0,ee.jsx)("span",{className:"ui06-tag ui06-tag--accent",children:"仅授权参考 · 不导入原图"})}),(0,ee.jsxs)("div",{className:"ui06-remake-panels",children:[(0,ee.jsxs)("div",{className:"ui06-remake-panel",children:[(0,ee.jsx)("span",{className:"ui06-panel-label",children:"参考构图（示例线框）"}),(0,ee.jsx)("div",{className:"ui06-remake-frame",children:(0,ee.jsx)(Jc,{layout:i})}),(0,ee.jsx)("small",{children:"只表达标题、画面与说明文字的位置关系，不含第三方原图。"})]}),(0,ee.jsxs)("div",{className:"ui06-remake-panel",children:[(0,ee.jsx)("span",{className:"ui06-panel-label",children:"换稿预览（页内自绘）"}),(0,ee.jsx)("div",{className:"ui06-remake-frame",children:(0,ee.jsx)(xa,{variant:n,title:u,subtitle:C,badge:k||"未命名产品",composition:i,ratio:"portrait"})}),(0,ee.jsxs)("small",{children:["替换为「",k||"未命名产品","」与当前标题，仅供构图对照预览。"]})]})]}),(0,ee.jsx)(Le,{children:"请只使用已获得授权的参考图与产品素材；本页不提供真实上传、复刻或生成能力。"})]})}),(0,ee.jsx)("aside",{className:"ui06-aside","aria-label":"换稿设置",children:(0,ee.jsxs)("section",{className:"ui06-card ui06-card--soft",children:[(0,ee.jsx)(Me,{icon:(0,ee.jsx)(ce,{size:17}),title:"换稿设置",sub:"调整后左右两侧即时联动"}),(0,ee.jsx)(he,{label:"参考构图",hint:B.hint,children:(0,ee.jsx)(Qe,{label:"参考构图布局",value:i,options:ei.map(v=>({value:v.id,label:v.label})),onChange:v=>{o(v);let q=ei.find(T=>T.id===v);t(`参考构图已切换为「${q?.label}」：${q?.hint}（仅线框与页内样张联动）。`,"info")}})}),(0,ee.jsx)(he,{label:"色调",hint:`当前：${M.label}`,children:(0,ee.jsx)("div",{className:"ui06-swatch-row",role:"group","aria-label":"换稿色调",children:on.map(v=>(0,ee.jsxs)("button",{type:"button",className:"ui06-swatch-btn","aria-pressed":n===v.id,"data-ui06-palette":v.id,onClick:()=>{l(v.id),t(`换稿色调已切换为「${v.label}」（仅页内样张）。`,"info")},children:[(0,ee.jsx)("span",{className:"ui06-swatch",style:{background:v.swatch},"aria-hidden":"true"}),v.label]},v.id))})}),(0,ee.jsx)(he,{label:"主标题",hint:`${u.length} / 12`,children:(0,ee.jsx)("input",{className:"ui06-input",type:"text",value:u,maxLength:12,"aria-label":"换稿主标题",onChange:v=>w(v.target.value)})}),(0,ee.jsx)(he,{label:"副标题",hint:`${C.length} / 22`,children:(0,ee.jsx)("input",{className:"ui06-input",type:"text",value:C,maxLength:22,"aria-label":"换稿副标题",onChange:v=>b(v.target.value)})}),(0,ee.jsx)(he,{label:"产品名",hint:"显示在样张角标",children:(0,ee.jsx)("input",{className:"ui06-input",type:"text",value:k,maxLength:10,"aria-label":"换稿产品名",onChange:v=>N(v.target.value)})}),(0,ee.jsxs)("button",{type:"button",className:"ui06-primary ui06-btn-block",onClick:P,children:[(0,ee.jsx)(ce,{size:15,"aria-hidden":"true"})," 预览换稿"]}),(0,ee.jsx)(Le,{children:"不读取本地上传，不调用生图模型，换稿样张仅作排版示意。"})]})})]})})}var kt=require("react");var y=require("react/jsx-runtime");function ef(){return{product:!0,selling:!0,brand:!0,art:!0}}function af(){return{hero:!0,texture:!0,spec:!0}}function tf(){return{citrus:!0,bubble:!0,ice:!1}}function Su(e){let{status:a,say:t}=Be(e.notify),[i,o]=(0,kt.useState)(0),[n,l]=(0,kt.useState)(ef),[u,w]=(0,kt.useState)(af),[C,b]=(0,kt.useState)(tf),[k,N]=(0,kt.useState)("citrus"),[B,M]=(0,kt.useState)(()=>({...eu})),F=Wa[i]??Wa[0],P=nn.filter(m=>u[m.id]),x=rn.find(m=>m.id===k)??rn[0],v=nr.filter(m=>C[m.id]),q=m=>{let I=Math.max(0,Math.min(Wa.length-1,m)),S=Wa[I];o(I),t(`已切换到第 ${I+1} 步「${S.label}」：${S.hint}（页内步骤切换，不保存到服务端）。`,"info")},T=(m,I)=>{M(S=>({...S,[m]:I}))},f=(m,I)=>{let S=!n[m];l(V=>Da(V,m)),t(`资料项「${I}」已${S?"加入":"移出"}本次示例范围（仅页内示意，不读取真实知识库）。`,"info")},_=(m,I)=>{let S=!u[m];w(V=>Da(V,m)),t(`内容段落「${I}」已${S?"开启":"关闭"}，右侧预览即时更新（仅页内）。`,"info")},re=()=>{t(`UI 预览：已按当前分屏查看整页样例，共开启 ${P.length} 段。所有画面由页内自绘，不调用模型、不导出图片、不上架。`,"ok")},le=()=>{if(i>=Wa.length-1){re();return}q(i+1)};return(0,y.jsxs)(Oe,{pageId:"detail-page",label:"电商详情页",tagline:"资料交接 → 内容框架 → 文案 → 分屏 → 预览：每一步都在页内即时反映到右侧样例预览。",appearance:e.appearance,status:a,actions:(0,y.jsxs)("span",{className:"ui06-count-pill",children:["第 ",i+1," / ",Wa.length," 步"]}),children:[(0,y.jsx)("ol",{className:"ui06-stepper","aria-label":"电商详情页制作步骤",children:Wa.map((m,I)=>(0,y.jsx)("li",{children:(0,y.jsxs)("button",{type:"button",className:`ui06-step-btn${I===i?" is-active":""}${I<i?" is-done":""}`,"aria-current":I===i?"step":void 0,"data-ui06-detail-step":m.id,onClick:()=>q(I),children:[(0,y.jsx)("span",{className:"ui06-step-num","aria-hidden":"true",children:I<i?(0,y.jsx)(be,{size:15}):I+1}),(0,y.jsxs)("span",{className:"ui06-step-text",children:[(0,y.jsx)("b",{children:m.label}),(0,y.jsx)("small",{children:m.hint})]})]})},m.id))}),(0,y.jsxs)("div",{className:"ui06-layout",children:[(0,y.jsx)("div",{className:"ui06-main",children:(0,y.jsxs)("section",{className:"ui06-card ui06-detail-card",children:[(0,y.jsx)(Me,{icon:(0,y.jsx)(Pi,{size:17}),title:`${String(i+1).padStart(2,"0")} · ${F.label}`,sub:F.hint,extra:(0,y.jsx)("span",{className:"ui06-tag ui06-tag--accent",children:"示例草稿 · 页内联动"})}),(0,y.jsxs)("div",{className:"ui06-detail-panel",hidden:i!==0,"data-ui06-detail-panel":"handoff",children:[(0,y.jsx)("p",{className:"ui06-panel-lede",children:"勾选本次示例要带上的资料。它们只是页内示例条目，不读取知识库、不上传文件。"}),(0,y.jsx)("div",{className:"ui06-source-list",role:"group","aria-label":"资料交接清单",children:or.map(m=>{let I=!!n[m.id];return(0,y.jsxs)("button",{type:"button",className:"ui06-source-row","aria-pressed":I,"data-ui06-source":m.id,onClick:()=>f(m.id,m.label),children:[(0,y.jsx)("span",{className:"ui06-source-check","aria-hidden":"true",children:I?(0,y.jsx)(be,{size:17}):(0,y.jsx)(Se,{size:17})}),(0,y.jsxs)("span",{className:"ui06-source-copy",children:[(0,y.jsx)("b",{children:m.label}),(0,y.jsx)("small",{children:m.detail})]}),(0,y.jsx)("em",{className:"ui06-tag",children:m.tag})]},m.id)})})]}),(0,y.jsxs)("div",{className:"ui06-detail-panel",hidden:i!==1,"data-ui06-detail-panel":"frame",children:[(0,y.jsx)("p",{className:"ui06-panel-lede",children:"选择详情页要展示的段落。关闭的段落在右侧样例预览里会显示为空位，方便检查节奏。"}),(0,y.jsx)("div",{className:"ui06-section-grid",role:"group","aria-label":"内容框架段落",children:nn.map(m=>{let I=!!u[m.id];return(0,y.jsxs)("button",{type:"button",className:"ui06-section-toggle","aria-pressed":I,"data-ui06-section":m.id,onClick:()=>_(m.id,m.label),children:[(0,y.jsx)("span",{className:"ui06-source-check","aria-hidden":"true",children:I?(0,y.jsx)(be,{size:17}):(0,y.jsx)(Se,{size:17})}),(0,y.jsxs)("span",{children:[(0,y.jsx)("b",{children:m.label}),(0,y.jsx)("small",{children:m.detail})]})]},m.id)})}),(0,y.jsxs)("p",{className:"ui06-panel-meta",children:["已开启 ",P.length," / ",nn.length," 段 · 仅影响当前页预览"]})]}),(0,y.jsxs)("div",{className:"ui06-detail-panel",hidden:i!==2,"data-ui06-detail-panel":"copy",children:[(0,y.jsx)("p",{className:"ui06-panel-lede",children:"调整标题与正文，右侧样例会即时更新。修改只保存在当前页，不会写入真实商品或稿件。"}),(0,y.jsxs)("div",{className:"ui06-form-grid",children:[(0,y.jsxs)("label",{className:"ui06-field",children:[(0,y.jsxs)("span",{className:"ui06-field-head",children:[(0,y.jsx)("span",{children:"首屏主标题"}),(0,y.jsxs)("small",{children:[B.heroTitle.length," / 12"]})]}),(0,y.jsx)("input",{className:"ui06-input",type:"text",value:B.heroTitle,maxLength:12,"aria-label":"首屏主标题",onChange:m=>T("heroTitle",m.target.value)})]}),(0,y.jsxs)("label",{className:"ui06-field",children:[(0,y.jsxs)("span",{className:"ui06-field-head",children:[(0,y.jsx)("span",{children:"首屏副标题"}),(0,y.jsxs)("small",{children:[B.heroSubtitle.length," / 24"]})]}),(0,y.jsx)("input",{className:"ui06-input",type:"text",value:B.heroSubtitle,maxLength:24,"aria-label":"首屏副标题",onChange:m=>T("heroSubtitle",m.target.value)})]}),(0,y.jsxs)("label",{className:"ui06-field",children:[(0,y.jsxs)("span",{className:"ui06-field-head",children:[(0,y.jsx)("span",{children:"卖点分屏标题"}),(0,y.jsxs)("small",{children:[B.textureTitle.length," / 12"]})]}),(0,y.jsx)("input",{className:"ui06-input",type:"text",value:B.textureTitle,maxLength:12,"aria-label":"卖点分屏标题",onChange:m=>T("textureTitle",m.target.value)})]}),(0,y.jsxs)("label",{className:"ui06-field",children:[(0,y.jsxs)("span",{className:"ui06-field-head",children:[(0,y.jsx)("span",{children:"规格说明标题"}),(0,y.jsxs)("small",{children:[B.specTitle.length," / 12"]})]}),(0,y.jsx)("input",{className:"ui06-input",type:"text",value:B.specTitle,maxLength:12,"aria-label":"规格说明标题",onChange:m=>T("specTitle",m.target.value)})]}),(0,y.jsxs)("label",{className:"ui06-field ui06-field--wide",children:[(0,y.jsxs)("span",{className:"ui06-field-head",children:[(0,y.jsx)("span",{children:"卖点分屏正文"}),(0,y.jsxs)("small",{children:[B.textureBody.length," / 60"]})]}),(0,y.jsx)("textarea",{className:"ui06-textarea",rows:2,value:B.textureBody,maxLength:60,"aria-label":"卖点分屏正文",onChange:m=>T("textureBody",m.target.value)})]}),(0,y.jsxs)("label",{className:"ui06-field ui06-field--wide",children:[(0,y.jsxs)("span",{className:"ui06-field-head",children:[(0,y.jsx)("span",{children:"规格说明正文"}),(0,y.jsxs)("small",{children:[B.specBody.length," / 60"]})]}),(0,y.jsx)("textarea",{className:"ui06-textarea",rows:2,value:B.specBody,maxLength:60,"aria-label":"规格说明正文",onChange:m=>T("specBody",m.target.value)})]})]})]}),(0,y.jsxs)("div",{className:"ui06-detail-panel",hidden:i!==3,"data-ui06-detail-panel":"layout",children:[(0,y.jsx)("p",{className:"ui06-panel-lede",children:"选择卖点图标与首屏色调，预览不同分屏气质。只是页内样式切换，不生成图片。"}),(0,y.jsxs)("div",{className:"ui06-field",children:[(0,y.jsxs)("span",{className:"ui06-field-head",children:[(0,y.jsx)("span",{children:"首屏色调"}),(0,y.jsxs)("small",{children:["当前：",x.label]})]}),(0,y.jsx)("div",{className:"ui06-swatch-row",role:"group","aria-label":"详情页首屏色调",children:rn.map(m=>(0,y.jsxs)("button",{type:"button",className:"ui06-swatch-btn","aria-pressed":k===m.id,onClick:()=>{N(m.id),t(`详情页首屏色调已切换为「${m.label}」（仅页内预览）。`,"info")},children:[(0,y.jsx)("span",{className:"ui06-swatch",style:{background:m.id==="citrus"?"#c7da95":m.id==="aqua"?"#a7d7d9":"#f1c98e"},"aria-hidden":"true"}),m.label]},m.id))})]}),(0,y.jsxs)("div",{className:"ui06-field",children:[(0,y.jsxs)("span",{className:"ui06-field-head",children:[(0,y.jsx)("span",{children:"卖点分屏图标"}),(0,y.jsx)("small",{children:"可多选，仅作标签示意"})]}),(0,y.jsx)("div",{className:"ui06-chip-row",role:"group","aria-label":"卖点分屏图标",children:nr.map(m=>(0,y.jsx)("button",{type:"button",className:"ui06-chip","aria-pressed":!!C[m.id],onClick:()=>{let I=!C[m.id];b(S=>Da(S,m.id)),t(`卖点标签「${m.label}」已${I?"显示":"隐藏"}在样例预览中（仅页内）。`,"info")},children:m.label},m.id))})]})]}),(0,y.jsxs)("div",{className:"ui06-detail-panel",hidden:i!==4,"data-ui06-detail-panel":"preview",children:[(0,y.jsx)("p",{className:"ui06-panel-lede",children:"先核对本页配置，再查看右侧整页样例。该样例不是设计成稿，更不会上传或发布。"}),(0,y.jsxs)("ul",{className:"ui06-detail-summary",children:[(0,y.jsxs)("li",{children:[(0,y.jsx)("span",{children:"内容段落"}),(0,y.jsx)("b",{children:P.length>0?P.map(m=>m.label).join("、"):"未开启任何段落"})]}),(0,y.jsxs)("li",{children:[(0,y.jsx)("span",{children:"资料范围"}),(0,y.jsx)("b",{children:or.filter(m=>n[m.id]).map(m=>m.label).join("、")||"未选择任何资料"})]}),(0,y.jsxs)("li",{children:[(0,y.jsx)("span",{children:"卖点标签"}),(0,y.jsx)("b",{children:v.length>0?v.map(m=>m.label).join("、"):"未选择卖点标签"})]}),(0,y.jsxs)("li",{children:[(0,y.jsx)("span",{children:"首屏色调"}),(0,y.jsx)("b",{children:x.label})]}),(0,y.jsxs)("li",{children:[(0,y.jsx)("span",{children:"当前状态"}),(0,y.jsx)("b",{children:"待预览（示例）"})]})]}),(0,y.jsxs)("div",{className:"ui06-detail-actions",children:[(0,y.jsxs)("button",{type:"button",className:"ui06-ghost-btn",onClick:()=>q(3),children:[(0,y.jsx)(Ye,{size:14,"aria-hidden":"true"})," 回到分屏调整"]}),(0,y.jsxs)("button",{type:"button",className:"ui06-primary",onClick:re,children:[(0,y.jsx)(ce,{size:15,"aria-hidden":"true"})," 预览整页（仅提示）"]})]})]}),(0,y.jsxs)("div",{className:"ui06-step-foot",children:[(0,y.jsxs)("button",{type:"button",className:"ui06-ghost-btn",disabled:i===0,onClick:()=>q(i-1),children:[(0,y.jsx)(Ye,{size:15,"aria-hidden":"true"})," 上一步"]}),(0,y.jsxs)("button",{type:"button",className:"ui06-primary",onClick:le,children:[i===Wa.length-1?"预览整页（仅提示）":"下一步"," ",(0,y.jsx)(qe,{size:15,"aria-hidden":"true"})]})]}),(0,y.jsx)(Le,{children:"全程仅页内预览：不接真实知识库、不上传商品图、不调用模型、不生成或上架详情页。"})]})}),(0,y.jsx)("aside",{className:"ui06-aside","aria-label":"详情页实时样例预览",children:(0,y.jsxs)("section",{className:"ui06-card ui06-card--soft",children:[(0,y.jsx)(Me,{icon:(0,y.jsx)(ce,{size:17}),title:"实时样例预览",sub:"750 px 详情页 · 页内自绘",extra:(0,y.jsx)("span",{className:"ui06-tag",children:"未定稿"})}),(0,y.jsxs)("div",{className:"ui06-detail-preview","data-ui06-detail-preview":"true",children:[P.length===0?(0,y.jsx)("div",{className:"ui06-empty",children:"全部段落已关闭。请在「内容框架」里至少开启一段，预览才会出现内容。"}):null,u.hero?(0,y.jsx)("div",{className:"ui06-detail-hero",children:(0,y.jsx)(xa,{variant:k,title:B.heroTitle,subtitle:B.heroSubtitle,badge:"首屏主视觉 · 样张",ratio:"banner",composition:"split"})}):null,u.texture?(0,y.jsxs)("section",{className:"ui06-detail-block",children:[(0,y.jsx)("span",{className:"ui06-detail-kicker",children:"02 · 卖点分屏"}),(0,y.jsx)("h3",{children:B.textureTitle}),(0,y.jsx)("p",{children:B.textureBody}),v.length>0?(0,y.jsx)("div",{className:"ui06-selling-row",children:v.map(m=>(0,y.jsx)("span",{children:m.label},m.id))}):(0,y.jsx)("p",{className:"ui06-muted",children:"未选择卖点标签"})]}):null,u.spec?(0,y.jsxs)("section",{className:"ui06-detail-block",children:[(0,y.jsx)("span",{className:"ui06-detail-kicker",children:"03 · 规格说明"}),(0,y.jsx)("h3",{children:B.specTitle}),(0,y.jsx)("p",{children:B.specBody}),(0,y.jsx)("dl",{className:"ui06-spec-list",children:Jd.map(m=>(0,y.jsxs)("div",{children:[(0,y.jsx)("dt",{children:m.label}),(0,y.jsx)("dd",{children:m.value})]},m.label))})]}):null]}),(0,y.jsx)(Le,{children:"预览与配置均为示例，不导出图片、不生成页面、不上架。"})]})})]})]})}var st=require("react");var K=require("react/jsx-runtime");function of(){return Object.fromEntries(We.map(e=>[e.id,e.defaultCopy]))}function Nu(e){let{status:a,say:t}=Be(e.notify),[i,o]=(0,st.useState)("all"),[n,l]=(0,st.useState)(We[0].id),[u,w]=(0,st.useState)(of),[C,b]=(0,st.useState)(ai[0].id),[k,N]=(0,st.useState)("scene"),[B,M]=(0,st.useState)("three"),[F,P]=(0,st.useState)(tu),x=dr(We,i),v=mu(We),q=gu(x,n),T=q?u[q.id]??q.defaultCopy:"",f=ti.find(g=>g.id===B)??ti[0],_=f.target-We.length,re=un(C),le=g=>{o(g);let J=dr(We,g);if(J.length>0&&l(J[0].id),g==="all"){t(`已回到整周视图：本周共有 ${We.length} 条示例排期。`,"info");return}let $=Lt(g);J.length===0?t(`${$.label}（6 月 ${$.date} 日）为留白日：暂无示例排期，可在右侧按节奏补充或查看整周。`,"info"):t(`已筛选${$.label}（6 月 ${$.date} 日）：${J.length} 条示例排期，点击卡片可修改文案。`,"info")},m=g=>{let J=We.find(pe=>pe.id===g);if(!J)return;l(J.id);let $=Lt(J.dayId);t(`已选中${$.label} ${J.time}「${J.kind}」，可在右侧编辑示例文案。`,"info")},I=g=>{N(g),t(`本周目标已切换为「${sn.find(J=>J.id===g)?.label}」（仅页内示例）。`,"info")},S=g=>{M(g);let J=ti.find(pe=>pe.id===g)??ti[0],$=J.target-We.length;t($>0?`排期节奏已切换为「${J.label}」：当前 ${We.length} 条示例，还差 ${$} 条留白。`:`排期节奏已切换为「${J.label}」：与当前示例条数一致（仅页内示意）。`,"info")},V=()=>{if(!q)return;let g=xu(e.draft,q,T,C);if(!g.added){t("共享草稿里已包含这条朋友圈排期引用，未重复追加。","info");return}e.setDraft(g.draft),t(`已将${Lt(q.dayId).label} ${q.time} 的示例文案引用追加到共享草稿（仅本地草稿，不会发布）。`,"ok")},ae=()=>{t(`UI 预览：本周（${au}）共 ${We.length} 条示例排期；节奏「${f.label}」，目标「${sn.find(g=>g.id===k)?.label}」，人设「${re}」。不会发布到朋友圈或写入真实排期。`,"ok")};return(0,K.jsx)(Oe,{pageId:"moments",label:"朋友圈运营",tagline:"用周日历安排一周的朋友圈主题与草稿：按天筛选、调整文案，再把选中的排期引用到共享草稿。",appearance:e.appearance,status:a,actions:(0,K.jsxs)("span",{className:"ui06-count-pill",children:["本周示例 ",We.length," 条"]}),children:(0,K.jsxs)("div",{className:"ui06-layout",children:[(0,K.jsx)("div",{className:"ui06-main",children:(0,K.jsxs)("section",{className:"ui06-card",children:[(0,K.jsx)(Me,{icon:(0,K.jsx)(xi,{size:17}),title:"本周发布计划",sub:`6 月 15 日至 21 日 · ${It[0].label}到${It[6].label} · 示例排期`,extra:(0,K.jsx)("button",{type:"button",className:"ui06-chip","aria-pressed":i==="all","data-ui06-day":"all",onClick:()=>le("all"),children:"查看整周"})}),(0,K.jsx)("div",{className:"ui06-week",role:"group","aria-label":"本周周日历（6 月 15 日至 21 日）",children:It.map(g=>{let J=v[g.id]??0,$=i===g.id;return(0,K.jsxs)("button",{type:"button",className:"ui06-day","aria-pressed":$,"aria-label":`${g.label} 6 月 ${g.date} 日，${J>0?`${J} 条示例排期`:"留白"}`,"data-ui06-day":g.id,onClick:()=>le(g.id),children:[(0,K.jsx)("span",{className:"ui06-day-name",children:g.short}),(0,K.jsx)("span",{className:"ui06-day-date",children:g.date}),(0,K.jsx)("span",{className:"ui06-day-dots","aria-hidden":"true",children:J>0?Array.from({length:J},(pe,H)=>(0,K.jsx)("i",{},H)):(0,K.jsx)("i",{className:"is-empty"})}),(0,K.jsx)("small",{children:J>0?`${J} 条`:"留白"})]},g.id)})}),(0,K.jsx)("div",{className:"ui06-post-list",role:"group","aria-label":"本周朋友圈排期列表",children:x.length===0?(0,K.jsx)("div",{className:"ui06-empty",children:"这一天留白：暂无示例排期。可以点击「查看整周」回到全周，或切换其它日期。"}):x.map(g=>{let J=Lt(g.dayId),$=q?.id===g.id,pe=u[g.id]??g.defaultCopy;return(0,K.jsxs)("article",{className:`ui06-post${$?" is-selected":""}`,"data-ui06-post":g.id,children:[(0,K.jsx)("div",{className:"ui06-post-thumb","aria-hidden":"true",children:(0,K.jsx)(xa,{variant:g.variant,title:g.kind,subtitle:`${J.short} ${g.time}`,compact:!0})}),(0,K.jsxs)("div",{className:"ui06-post-body",children:[(0,K.jsxs)("span",{className:"ui06-post-meta",children:[(0,K.jsxs)("em",{children:[J.label," ",g.time]}),(0,K.jsx)("b",{children:g.kind})]}),(0,K.jsx)("strong",{children:g.title}),(0,K.jsx)("p",{children:pe})]}),(0,K.jsx)("span",{className:"ui06-post-check","aria-hidden":"true",children:$?(0,K.jsx)(be,{size:17}):(0,K.jsx)(Se,{size:17})}),(0,K.jsx)("button",{type:"button",className:"ui06-hit","aria-pressed":$,"aria-label":`选择并编辑${J.label} ${g.time} ${g.kind}：${g.title}`,onClick:()=>m(g.id)})]},g.id)})}),(0,K.jsxs)("div",{className:"ui06-week-foot",children:[(0,K.jsxs)("span",{children:["已排 ",We.length," 条示例"]}),(0,K.jsx)("span",{className:"ui06-dot","aria-hidden":"true"}),(0,K.jsxs)("span",{children:["目标节奏：",f.label]}),(0,K.jsx)("span",{className:"ui06-dot","aria-hidden":"true"}),(0,K.jsx)("strong",{className:_>0?"ui06-warn-text":"",children:_>0?`还差 ${_} 条留白`:"已与示例节奏一致"})]}),(0,K.jsx)(Le,{children:"日历日期、文案与节奏均为虚构示例；不读取真实朋友圈、不自动发布或定时发送。"})]})}),(0,K.jsxs)("aside",{className:"ui06-aside","aria-label":"排期与文案设置",children:[(0,K.jsxs)("section",{className:"ui06-card ui06-card--soft",children:[(0,K.jsx)(Me,{icon:(0,K.jsx)(ce,{size:17}),title:"排期与文案",sub:"所选内容即时同步到左侧卡片"}),(0,K.jsx)(he,{label:"人设账号",children:(0,K.jsx)("select",{className:"ui06-input ui06-select",value:C,"aria-label":"人设账号",onChange:g=>{b(g.target.value),t(`示例人设已切换为「${un(g.target.value)}」（仅页内示范，不读取真实账号）。`,"info")},children:ai.map(g=>(0,K.jsx)("option",{value:g.id,children:g.label},g.id))})}),(0,K.jsx)(he,{label:"本周目标",children:(0,K.jsx)(Qe,{label:"本周目标",value:k,options:sn.map(g=>({value:g.id,label:g.label})),onChange:I})}),(0,K.jsx)(he,{label:"排期节奏",hint:`${We.length} / ${f.target} 条示例`,children:(0,K.jsx)(Qe,{label:"排期节奏",value:B,options:ti.map(g=>({value:g.id,label:g.label})),onChange:S})}),(0,K.jsx)(he,{label:"本周备注",hint:`${F.trim().length} 字 · 仅页内`,children:(0,K.jsx)("textarea",{className:"ui06-textarea",rows:2,value:F,maxLength:120,"aria-label":"本周备注",onChange:g=>P(g.target.value)})}),(0,K.jsxs)("div",{className:"ui06-editor-box",children:[(0,K.jsxs)("div",{className:"ui06-draft-head",children:[(0,K.jsx)("b",{children:q?`选中排期 · ${Lt(q.dayId).label} ${q.time}`:"未选中排期"}),q?(0,K.jsx)("span",{className:"ui06-tag",children:q.kind}):null]}),q?(0,K.jsxs)(K.Fragment,{children:[(0,K.jsx)(he,{label:"朋友圈文案",hint:`${T.trim().length} / 80`,children:(0,K.jsx)("textarea",{className:"ui06-textarea",rows:3,value:T,maxLength:80,"aria-label":"朋友圈示例文案",onChange:g=>{let J=g.target.value;w($=>({...$,[q.id]:J}))}})}),(0,K.jsx)("button",{type:"button",className:"ui06-ghost-btn ui06-btn-block","data-ui06-action":"quote-moment",onClick:V,children:"引用这条排期到共享草稿"})]}):(0,K.jsx)("p",{className:"ui06-muted",children:"留白日没有可编辑的排期文案；可切换其它日期或查看整周。"})]}),(0,K.jsxs)("button",{type:"button",className:"ui06-primary ui06-btn-block",onClick:ae,children:[(0,K.jsx)(ce,{size:15,"aria-hidden":"true"})," 预览本周排期"]}),(0,K.jsx)(Le,{children:"仅作内容排期预览，不会发布到朋友圈或写入真实排期数据。"})]}),e.draft?(0,K.jsxs)("section",{className:"ui06-card ui06-card--draft","aria-label":"共享草稿预览",children:[(0,K.jsxs)("div",{className:"ui06-draft-head",children:[(0,K.jsx)("b",{children:"共享草稿"}),(0,K.jsxs)("span",{className:"ui06-muted",children:[e.draft.length," 字符"]})]}),(0,K.jsx)("div",{className:"ui06-draft-body ui06-draft-body--sm",children:e.draft})]}):null]})]})})}var Aa=require("react");var D=require("react/jsx-runtime");function Pu(){return{autoSplit:!0,stress:!1,pause:!1}}function Mu(e){let{status:a,say:t}=Be(e.notify,"配音工坊为离线样例：左侧稿纸编辑、右侧音色与参数切换只在本页生效；试听只提示，不调用语音合成。"),[i,o]=(0,Aa.useState)(!1),[n,l]=(0,Aa.useState)(sa.mode),[u,w]=(0,Aa.useState)(sa.voiceId),[C,b]=(0,Aa.useState)(sa.tone),[k,N]=(0,Aa.useState)(sa.rate),[B,M]=(0,Aa.useState)(sa.volume),[F,P]=(0,Aa.useState)(sa.pitch),[x,v]=(0,Aa.useState)(Pu),[q,T]=(0,Aa.useState)(!1),f=i?e.draft:e.draft||ln,_=cu(u),re=ii(f),le=xo(f,k),m=ho(le),I=oi(k,$e.rate.min,$e.rate.max),S=oi(B,$e.volume.min,$e.volume.max),V=oi(F,$e.pitch.min,$e.pitch.max),ae=Z=>{o(!0),e.setDraft(Z)},g=(Z,U)=>{o(!0),e.setDraft(Z),t(U,"ok")},J=()=>{g(ln,"已恢复为示例文稿（仅替换当前共享草稿，不会合成音频）。")},$=()=>{l(sa.mode),w(sa.voiceId),b(sa.tone),N(sa.rate),M(sa.volume),P(sa.pitch),v(Pu()),T(!1),o(!0),e.setDraft(ln),t("已恢复示例文稿与默认配音设置（仅当前页与共享草稿，不合成音频）。","ok")},pe=Z=>{l(Z),t(Z==="advanced"?"已切换到高级配音：拆段、重音与停顿选项仅在页内展示，不会处理真实音频。":"已切换到初级配音：整篇直出为示例说明，不会合成真实语音。","info")},H=Z=>{w(Z.id),t(`已选择示例音色「${Z.name}」，左侧预计时长与音色标注即时更新（仅页内参数）。`,"ok")},xe=Z=>{b(Z),t(`语气已切换为「${Z}」（仅页内示例，不调整真实合成音色）。`,"info")},ca=(Z,U)=>{let de=!x[Z];v(dt=>Da(dt,Z)),t(`高级选项「${U}」已${de?"开启":"关闭"}；仅页内示意，不会处理真实音频。`,"info")},St=Z=>{t(`UI 预览：试听「${Z.name}」仅作提示，不会播放真实音频或调用语音合成。`,"info")},Ne=()=>{T(!0),t(`UI 预览：已记录试听意图（${_.name} · ${C} · 语速 ${He(k)} · 预计 ${m}），不会调用真实语音合成、不会播放音频或产生费用。`,"ok")},ha=(Z,U)=>{t(`${Z}已调整为 ${U}，预计时长与参数显示即时更新（仅页内参数，不合成音频）。`,"info")};return(0,D.jsxs)(Oe,{pageId:"voice",label:"配音工坊",tagline:"左侧横线稿纸直接编辑共享草稿，右侧选择音色、语气与参数；所有数值真实联动，但试听与配音只给提示。",appearance:e.appearance,status:a,actions:(0,D.jsxs)("div",{className:"ui06-top-tools",children:[(0,D.jsxs)("div",{className:"ui06-tabs",role:"group","aria-label":"配音工坊视图（示例）",children:[(0,D.jsx)("button",{type:"button",className:"ui06-tab","aria-pressed":!0,onClick:()=>t("当前已在「创作」视图，稿纸与参数都在本页。","info"),children:"创作"}),(0,D.jsxs)("button",{type:"button",className:"ui06-tab","aria-pressed":!1,onClick:()=>t("UI 预览：历史记录为另一视图（4 条示例），本页不读取真实历史。","info"),children:["历史 ",(0,D.jsx)("span",{className:"ui06-count",children:"4"})]}),(0,D.jsx)("button",{type:"button",className:"ui06-tab","aria-pressed":!1,onClick:()=>t("UI 预览：音色管理为另一视图（示例），本页仅提供 5 个示例音色选择。","info"),children:"音色管理"})]}),(0,D.jsxs)("button",{type:"button",className:"ui06-ghost-btn",onClick:$,children:[(0,D.jsx)(et,{size:14,"aria-hidden":"true"})," 恢复示例"]})]}),children:[(0,D.jsxs)("div",{className:"ui06-voice-grid",children:[(0,D.jsxs)("section",{className:"ui06-paper-card","aria-label":"文稿编辑器",children:[(0,D.jsxs)("div",{className:"ui06-paper-head",children:[(0,D.jsxs)("div",{className:"ui06-card-head-main",children:[(0,D.jsx)("span",{className:"ui06-card-ico","aria-hidden":"true",children:(0,D.jsx)(Ze,{size:17})}),(0,D.jsxs)("div",{children:[(0,D.jsx)("h2",{children:"文稿编辑器"}),(0,D.jsx)("p",{children:"横线稿纸 · 与共享草稿同步"})]})]}),(0,D.jsxs)("div",{className:"ui06-paper-tools",children:[(0,D.jsxs)("span",{className:"ui06-soft-pill",children:[(0,D.jsx)(ke,{size:12,"aria-hidden":"true"})," 仅页内输入"]}),(0,D.jsx)("button",{type:"button",className:"ui06-mini-btn",title:"给每段首行加两个全角空格",onClick:()=>g(fu(f),"已为每段添加首行缩进（仅当前共享草稿）。"),children:"首行缩进"}),(0,D.jsxs)("button",{type:"button",className:"ui06-mini-btn",title:"合并多余空行并去掉行尾空白",onClick:()=>g(pu(f),"已整理空行与行尾空白（仅当前共享草稿）。"),children:[(0,D.jsx)(yi,{size:12,"aria-hidden":"true"})," 整理空行"]}),(0,D.jsxs)("button",{type:"button",className:"ui06-mini-btn",title:"恢复示例文稿",onClick:J,children:[(0,D.jsx)(et,{size:12,"aria-hidden":"true"})," 示例"]})]})]}),(0,D.jsx)("div",{className:"ui06-paper-wrap",children:(0,D.jsx)("div",{className:"ui06-paper",children:(0,D.jsx)("textarea",{id:"ui06-voice-text",className:"ui06-paper-input",value:f,spellCheck:!1,"aria-label":"配音文稿（可编辑，与共享草稿同步）",placeholder:"把想说的写在这里，换行即可分段…",onChange:Z=>ae(Z.target.value)})})}),(0,D.jsxs)("div",{className:"ui06-paper-stats",children:[(0,D.jsxs)("span",{"data-ui06-voice-chars":!0,children:[re," 字"]}),(0,D.jsx)("span",{className:"ui06-dot","aria-hidden":"true"}),(0,D.jsxs)("span",{children:["约 ",m]}),(0,D.jsx)("span",{className:"ui06-dot","aria-hidden":"true"}),(0,D.jsxs)("span",{children:["示例音色：",(0,D.jsx)("b",{children:_.name})]})]}),(0,D.jsx)("div",{className:`ui06-voice-result${q?" is-hinted":""}`,role:"status","aria-live":"polite","data-ui06-voice-result":q?"hinted":"idle",children:q?(0,D.jsxs)(D.Fragment,{children:[(0,D.jsx)("button",{type:"button",className:"ui06-result-play","aria-label":"试听仅提示，不会播放音频",onClick:Ne,children:(0,D.jsx)(Ua,{size:13,"aria-hidden":"true"})}),(0,D.jsxs)("span",{className:"ui06-result-copy",children:[(0,D.jsx)("b",{children:"试听提示 · 未合成"}),(0,D.jsxs)("small",{children:[_.name," · ",C," · 约 ",m,"（仅页内估算，未调用语音合成）"]})]}),(0,D.jsx)("span",{className:"ui06-wave","aria-hidden":"true",children:Array.from({length:12},(Z,U)=>(0,D.jsx)("i",{},U))})]}):(0,D.jsxs)(D.Fragment,{children:[(0,D.jsx)(Qa,{size:16,"aria-hidden":"true"}),(0,D.jsx)("span",{children:"试听只提示：点击右侧「开始配音」或音色旁按钮不会合成或播放真实音频。"})]})})]}),(0,D.jsxs)("aside",{className:"ui06-voice-panel","aria-label":"音色与参数",children:[(0,D.jsx)("div",{className:"ui06-mode-switch",role:"group","aria-label":"配音模式",children:iu.map(Z=>(0,D.jsxs)("button",{type:"button",className:"ui06-mode-btn","aria-pressed":n===Z.id,"data-ui06-voice-mode":Z.id,onClick:()=>pe(Z.id),children:[(0,D.jsx)("b",{children:Z.name}),(0,D.jsx)("small",{children:Z.desc})]},Z.id))}),(0,D.jsxs)("div",{className:"ui06-voice-panel-body",children:[(0,D.jsxs)("div",{className:"ui06-sec-head",children:[(0,D.jsx)("b",{children:"音色选择"}),(0,D.jsx)("small",{children:"5 个示例音色 · 试听只提示"}),(0,D.jsx)("span",{className:"ui06-tag",children:"离线"})]}),(0,D.jsx)("div",{className:"ui06-voice-list",role:"group","aria-label":"示例音色列表",children:co.map(Z=>{let U=Z.id===u;return(0,D.jsxs)("div",{className:`ui06-voice-row${U?" is-active":""}`,children:[(0,D.jsxs)("button",{type:"button",className:"ui06-voice-main","aria-pressed":U,title:`选择 ${Z.name}`,"data-ui06-voice":Z.id,onClick:()=>H(Z),children:[(0,D.jsx)("span",{className:"ui06-voice-ico","aria-hidden":"true",children:(0,D.jsx)(Qa,{size:15})}),(0,D.jsxs)("span",{className:"ui06-voice-txt",children:[(0,D.jsx)("b",{children:Z.name}),(0,D.jsx)("small",{children:Z.tag})]}),(0,D.jsx)("span",{className:"ui06-voice-check","aria-hidden":"true",children:U?(0,D.jsx)(ve,{size:12}):null})]}),(0,D.jsx)("button",{type:"button",className:"ui06-voice-play","aria-label":`试听 ${Z.name}（仅提示，不播放音频）`,title:"试听仅提示",onClick:()=>St(Z),children:(0,D.jsx)(Ua,{size:12,"aria-hidden":"true"})})]},Z.id)})}),n==="advanced"?(0,D.jsxs)("div",{className:"ui06-adv-box","data-ui06-voice-advanced":"true",children:[(0,D.jsxs)("div",{className:"ui06-sec-head",children:[(0,D.jsx)("b",{children:"高级设置"}),(0,D.jsx)("small",{children:"分段与重音 · 页内示意"})]}),(0,D.jsx)("div",{className:"ui06-chip-row",role:"group","aria-label":"高级配音选项",children:nu.map(Z=>(0,D.jsx)("button",{type:"button",className:"ui06-chip","aria-pressed":!!x[Z.id],onClick:()=>ca(Z.id,Z.label),children:Z.label},Z.id))})]}):null,(0,D.jsxs)("div",{className:"ui06-sec-head",children:[(0,D.jsx)("b",{children:"语气与参数"}),(0,D.jsxs)("small",{children:["当前语气：",C]})]}),(0,D.jsx)("div",{className:"ui06-tone-row",role:"group","aria-label":"语气底色",children:ou.map(Z=>(0,D.jsx)("button",{type:"button",className:"ui06-tone-btn","aria-pressed":C===Z,"data-ui06-tone":Z,onClick:()=>xe(Z),children:Z},Z))}),(0,D.jsxs)("label",{className:"ui06-range-row",htmlFor:"ui06-voice-rate",children:[(0,D.jsx)("span",{children:"语速"}),(0,D.jsx)("input",{id:"ui06-voice-rate",type:"range",min:$e.rate.min,max:$e.rate.max,step:$e.rate.step,value:k,"aria-label":"语速",style:{"--p":`${I}%`},onChange:Z=>N(Number(Z.target.value)),onPointerUp:()=>ha("语速",He(k)),onKeyUp:()=>ha("语速",He(k))}),(0,D.jsx)("output",{htmlFor:"ui06-voice-rate","data-ui06-rate-value":!0,children:He(k)})]}),(0,D.jsxs)("label",{className:"ui06-range-row",htmlFor:"ui06-voice-volume",children:[(0,D.jsx)("span",{children:"音量"}),(0,D.jsx)("input",{id:"ui06-voice-volume",type:"range",min:$e.volume.min,max:$e.volume.max,step:$e.volume.step,value:B,"aria-label":"音量",style:{"--p":`${S}%`},onChange:Z=>M(Number(Z.target.value)),onPointerUp:()=>ha("音量",`${Math.round(B)}`),onKeyUp:()=>ha("音量",`${Math.round(B)}`)}),(0,D.jsx)("output",{htmlFor:"ui06-voice-volume","data-ui06-volume-value":!0,children:Math.round(B)})]}),(0,D.jsxs)("label",{className:"ui06-range-row",htmlFor:"ui06-voice-pitch",children:[(0,D.jsx)("span",{children:"音调"}),(0,D.jsx)("input",{id:"ui06-voice-pitch",type:"range",min:$e.pitch.min,max:$e.pitch.max,step:$e.pitch.step,value:F,"aria-label":"音调",style:{"--p":`${V}%`},onChange:Z=>P(Number(Z.target.value)),onPointerUp:()=>ha("音调",He(F)),onKeyUp:()=>ha("音调",He(F))}),(0,D.jsx)("output",{htmlFor:"ui06-voice-pitch","data-ui06-pitch-value":!0,children:He(F)})]}),(0,D.jsxs)("div",{className:"ui06-voice-tip",children:[(0,D.jsx)(ce,{size:15,"aria-hidden":"true"}),(0,D.jsxs)("div",{children:[(0,D.jsx)("b",{children:"让声音更有画面感"}),(0,D.jsx)("small",{children:"短句加一点停顿会更自然；品牌名、规格与数字请逐字核对。预计时长按当前语速估算，仅供预览。"})]})]})]}),(0,D.jsxs)("div",{className:"ui06-voice-panel-foot",children:[(0,D.jsxs)("div",{className:"ui06-est-row",children:[(0,D.jsx)("span",{children:"预计时长"}),(0,D.jsxs)("b",{children:["约 ",m]}),(0,D.jsx)("span",{className:"ui06-dot","aria-hidden":"true"}),(0,D.jsxs)("span",{children:["示例音色：",(0,D.jsx)("b",{children:_.name})]})]}),(0,D.jsxs)("button",{type:"button",className:"ui06-primary ui06-btn-block",onClick:Ne,children:[(0,D.jsx)(ce,{size:15,"aria-hidden":"true"})," 开始配音（仅提示）"]}),(0,D.jsxs)("p",{className:"ui06-panel-note",children:[(0,D.jsx)(Fe,{size:13,"aria-hidden":"true"})," UI 预览，不会调用真实语音合成、播放音频或产生费用"]})]})]})]}),(0,D.jsx)(Le,{children:"稿纸、音色与滑块都会真实改变页内状态与预计时长；这不是真实试听，也不会生成音频文件。品牌名与规格请以人工确认版本为准。"})]})}var Va=require("react");var A=require("react/jsx-runtime"),nf={look:(0,A.jsx)(je,{size:15,"aria-hidden":"true"}),voice:(0,A.jsx)(Oa,{size:15,"aria-hidden":"true"}),script:(0,A.jsx)(Ze,{size:15,"aria-hidden":"true"}),check:(0,A.jsx)(be,{size:15,"aria-hidden":"true"})},Du=.8,Au=1.5;function Tu(e){let{status:a,say:t}=Be(e.notify),[i,o]=(0,Va.useState)(0),[n,l]=(0,Va.useState)(fo[0].id),[u,w]=(0,Va.useState)(po[0].id),[C,b]=(0,Va.useState)(1),[k,N]=(0,Va.useState)(ru),[B,M]=(0,Va.useState)("portrait"),[F,P]=(0,Va.useState)("morning"),[x,v]=(0,Va.useState)(!1),q=rt[i]??rt[0],T=fo.find(H=>H.id===n)??fo[0],f=po.find(H=>H.id===u)??po[0],_=mo.find(H=>H.id===B)??mo[0],re=dn.find(H=>H.id===F)??dn[0],le=ii(k),m=ho(xo(k,C)),I=bu(k),S=hu({lookId:n,voiceId:u,script:k,rate:C,checked:x}),V=S.filter(H=>H.state==="ok").length,ae=H=>{let xe=Math.max(0,Math.min(rt.length-1,H)),ca=rt[xe];o(xe),t(`已切换到第 ${xe+1} 步「${ca.label}」：${ca.hint}（仅页内步骤切换）。`,"info")},g=(H,xe)=>{l(H),v(!1),t(`示例数字形象已切换为「${xe}」，右侧画面即时更新（SVG 自绘，不使用真人照片）。`,"ok")},J=(H,xe)=>{w(H),v(!1),t(`示例配音已切换为「${xe}」，仅作为页内标注，不合成或播放音频。`,"ok")},$=()=>{t(`UI 预览：不会播放真实数字人口播或合成视频；当前仅展示页内示例画面（${T.name} · ${f.name} · 语速 ${He(C)} · ${_.label}）。`,"info")},pe=()=>{v(!0),t(`UI 预览：页内配置检查已标记完成（${le} 字 · 约 ${m}），未调用模型、未生成视频或音频。`,"ok")};return(0,A.jsxs)(Oe,{pageId:"digital-human",label:"数字人",tagline:"分四步准备一段口播示例：选形象、配声音、写口播、查配置；右侧示例画面随选择即时变化，不合成真实视频。",appearance:e.appearance,status:a,actions:(0,A.jsxs)("span",{className:"ui06-count-pill",children:["第 ",i+1," / ",rt.length," 步"]}),children:[(0,A.jsx)("ol",{className:"ui06-dh-steps","aria-label":"数字人口播制作步骤",children:rt.map((H,xe)=>(0,A.jsx)("li",{children:(0,A.jsxs)("button",{type:"button",className:`ui06-dh-step${xe===i?" is-active":""}${xe<i?" is-done":""}`,"aria-current":xe===i?"step":void 0,"data-ui06-dh-step":H.id,onClick:()=>ae(xe),children:[(0,A.jsx)("span",{className:"ui06-dh-step-num","aria-hidden":"true",children:xe<i?(0,A.jsx)(be,{size:16}):nf[H.id]??xe+1}),(0,A.jsxs)("span",{className:"ui06-dh-step-text",children:[(0,A.jsxs)("b",{children:[xe+1,". ",H.label]}),(0,A.jsx)("small",{children:H.hint})]})]})},H.id))}),(0,A.jsxs)("div",{className:"ui06-layout",children:[(0,A.jsx)("div",{className:"ui06-main",children:(0,A.jsxs)("section",{className:"ui06-card ui06-dh-card",children:[(0,A.jsx)(Me,{icon:(0,A.jsx)(ce,{size:17}),title:`${q.badge} · ${q.label}`,sub:q.hint,extra:(0,A.jsx)("span",{className:"ui06-tag ui06-tag--accent",children:"口播示例 · 未合成"})}),(0,A.jsxs)("div",{className:"ui06-dh-panel",hidden:i!==0,"data-ui06-dh-panel":"look",children:[(0,A.jsx)("p",{className:"ui06-panel-lede",children:"挑一个页内自绘的示例形象。形象只用于预览气质与构图，不使用真人照片、不做真人克隆。"}),(0,A.jsx)("div",{className:"ui06-look-grid",role:"group","aria-label":"选择数字人示例形象",children:fo.map(H=>{let xe=H.id===T.id;return(0,A.jsxs)("button",{type:"button",className:"ui06-look-card","aria-pressed":xe,"data-ui06-look":H.id,onClick:()=>g(H.id,H.name),children:[(0,A.jsx)("span",{className:`ui06-look-art ui06-dh-backdrop--${H.palette}`,"aria-hidden":"true",children:(0,A.jsx)(cr,{look:H})}),(0,A.jsxs)("span",{className:"ui06-look-meta",children:[(0,A.jsx)("b",{children:H.name}),(0,A.jsx)("small",{children:H.tag})]}),(0,A.jsx)("span",{className:"ui06-look-check","aria-hidden":"true",children:xe?(0,A.jsx)(be,{size:16}):(0,A.jsx)(Se,{size:16})})]},H.id)})})]}),(0,A.jsxs)("div",{className:"ui06-dh-panel",hidden:i!==1,"data-ui06-dh-panel":"voice",children:[(0,A.jsx)("p",{className:"ui06-panel-lede",children:"选择一个示例音色并调整语速；这些只改变右侧标注和预计时长，不合成、不播放真实音频。"}),(0,A.jsx)("div",{className:"ui06-choice-grid",role:"group","aria-label":"选择数字人示例配音",children:po.map(H=>{let xe=H.id===f.id;return(0,A.jsxs)("button",{type:"button",className:"ui06-choice-card","aria-pressed":xe,"data-ui06-dh-voice":H.id,onClick:()=>J(H.id,H.name),children:[(0,A.jsx)("span",{className:"ui06-choice-ico","aria-hidden":"true",children:(0,A.jsx)(Oa,{size:15})}),(0,A.jsxs)("span",{className:"ui06-choice-copy",children:[(0,A.jsx)("b",{children:H.name}),(0,A.jsx)("small",{children:H.tag})]}),(0,A.jsx)("span",{className:"ui06-choice-check","aria-hidden":"true",children:xe?(0,A.jsx)(be,{size:16}):(0,A.jsx)(Se,{size:16})})]},H.id)})}),(0,A.jsxs)("label",{className:"ui06-range-row ui06-range-row--wide",htmlFor:"ui06-dh-rate",children:[(0,A.jsx)("span",{children:"语速"}),(0,A.jsx)("input",{id:"ui06-dh-rate",type:"range",min:Du,max:Au,step:"0.1",value:C,"aria-label":"数字人示例语速",style:{"--p":`${oi(C,Du,Au)}%`},onChange:H=>{b(Number(H.target.value)),v(!1)},onPointerUp:()=>t(`数字人示例语速已调整为 ${He(C)}，预计时长随之更新（仅页内参数，不合成音频）。`,"info"),onKeyUp:()=>t(`数字人示例语速已调整为 ${He(C)}，预计时长随之更新（仅页内参数，不合成音频）。`,"info")}),(0,A.jsx)("output",{htmlFor:"ui06-dh-rate","data-ui06-dh-rate-value":!0,children:He(C)})]}),(0,A.jsxs)("p",{className:"ui06-panel-meta",children:["预计口播时长：约 ",m,"（按 ",He(C)," 语速与当前文稿估算，仅供预览）"]})]}),(0,A.jsxs)("div",{className:"ui06-dh-panel",hidden:i!==2,"data-ui06-dh-panel":"script",children:[(0,A.jsx)("p",{className:"ui06-panel-lede",children:"写下这段示例口播，再选择画面比例与背景色调；右侧预览会即时使用第一句作为字幕。"}),(0,A.jsx)(he,{label:"口播文稿",hint:`${le} / 160 字 · 约 ${m}`,children:(0,A.jsx)("textarea",{className:"ui06-textarea",rows:5,value:k,maxLength:160,"aria-label":"数字人口播文稿",onChange:H=>{N(H.target.value),v(!1)}})}),(0,A.jsx)(he,{label:"画面比例",hint:_.hint,children:(0,A.jsx)(Qe,{label:"数字人画面比例",value:B,options:mo.map(H=>({value:H.id,label:H.label})),onChange:H=>{M(H),v(!1);let xe=mo.find(ca=>ca.id===H);t(`示例画面比例已切换为「${xe?.label}」，右侧预览即时缩放（仅页内样式）。`,"info")}})}),(0,A.jsx)(he,{label:"背景色调",hint:"页内渐变示意",children:(0,A.jsx)("div",{className:"ui06-chip-row",role:"group","aria-label":"数字人背景色调",children:dn.map(H=>(0,A.jsx)("button",{type:"button",className:"ui06-chip","aria-pressed":re.id===H.id,"data-ui06-dh-backdrop":H.id,onClick:()=>{P(H.id),v(!1),t(`示例背景已切换为「${H.label}」（仅页内渐变，不生成或替换视频背景）。`,"info")},children:H.label},H.id))})})]}),(0,A.jsxs)("div",{className:"ui06-dh-panel",hidden:i!==3,"data-ui06-dh-panel":"check",children:[(0,A.jsx)("p",{className:"ui06-panel-lede",children:"核对本页配置。检查只读取页内状态，不调用口型模型、不合成视频；文稿与参数直到最后都还可以回到前面调整。"}),(0,A.jsx)("ul",{className:"ui06-dh-checks","data-ui06-dh-checks":"true",children:S.map(H=>(0,A.jsxs)("li",{className:`ui06-dh-check is-${H.state}`,"data-ui06-dh-check":H.id,children:[(0,A.jsx)("span",{className:"ui06-dh-check-ico","aria-hidden":"true",children:H.state==="ok"?(0,A.jsx)(be,{size:17}):(0,A.jsx)(Se,{size:17})}),(0,A.jsxs)("span",{className:"ui06-dh-check-copy",children:[(0,A.jsx)("b",{children:H.label}),(0,A.jsx)("small",{children:H.detail})]}),(0,A.jsx)("em",{children:H.state==="ok"?"通过（示例）":H.state==="attention"?"需补全":"待预览"})]},H.id))}),(0,A.jsxs)("div",{className:"ui06-detail-actions",children:[(0,A.jsxs)("button",{type:"button",className:"ui06-ghost-btn",onClick:pe,children:[(0,A.jsx)(be,{size:15,"aria-hidden":"true"})," 运行页内检查（仅提示）"]}),(0,A.jsxs)("span",{className:"ui06-panel-meta",children:["已完成 ",V," / ",S.length," 项页内检查"]})]})]}),(0,A.jsxs)("div",{className:"ui06-step-foot",children:[(0,A.jsxs)("button",{type:"button",className:"ui06-ghost-btn",disabled:i===0,onClick:()=>ae(i-1),children:[(0,A.jsx)(Ye,{size:15,"aria-hidden":"true"})," 上一步"]}),i<rt.length-1?(0,A.jsxs)("button",{type:"button",className:"ui06-primary",onClick:()=>ae(i+1),children:["下一步 ",(0,A.jsx)(qe,{size:15,"aria-hidden":"true"})]}):(0,A.jsxs)("button",{type:"button",className:"ui06-primary",onClick:$,children:[(0,A.jsx)(Ua,{size:14,"aria-hidden":"true"})," 预览合成（仅提示）"]})]}),(0,A.jsx)(Le,{children:"形象、配音、文稿与口型检查全部是离线 UI 示例，不调用模型、不生成视频或音频。"})]})}),(0,A.jsx)("aside",{className:"ui06-aside","aria-label":"数字人示例画面预览",children:(0,A.jsxs)("section",{className:"ui06-card ui06-card--soft ui06-dh-preview-card",children:[(0,A.jsx)(Me,{icon:(0,A.jsx)(ji,{size:17}),title:"示例画面预览",sub:"页内 SVG 自绘 · 未合成",extra:(0,A.jsx)("span",{className:"ui06-tag",children:"实时联动"})}),(0,A.jsx)("div",{className:"ui06-dh-stage-wrap",children:(0,A.jsxs)("div",{className:`ui06-dh-stage ui06-dh-backdrop--${re.palette} ui06-dh-ratio--${B}`,"data-ui06-dh-ratio":B,"data-ui06-dh-backdrop":re.id,role:"img","aria-label":`数字人口播示例画面：${T.name}，${re.label}背景，${_.label}。未合成视频。`,children:[(0,A.jsxs)("span",{className:"ui06-dh-stage-deco","aria-hidden":"true",children:[(0,A.jsx)("i",{}),(0,A.jsx)("i",{})]}),(0,A.jsx)(cr,{look:T}),(0,A.jsx)("span",{className:"ui06-dh-stage-tag",children:"示例画面 · 未合成"}),(0,A.jsxs)("button",{type:"button",className:"ui06-dh-preview-btn",onClick:$,children:[(0,A.jsx)(Ua,{size:12,"aria-hidden":"true"})," 预览口播（仅提示）"]}),(0,A.jsxs)("div",{className:"ui06-dh-caption",children:[(0,A.jsx)("b",{children:I||"（尚未填写口播稿）"}),(0,A.jsx)("small",{children:"字幕示例 · 第 1 句"})]})]})}),(0,A.jsxs)("dl",{className:"ui06-dh-facts",children:[(0,A.jsxs)("div",{children:[(0,A.jsx)("dt",{children:"数字形象"}),(0,A.jsx)("dd",{children:T.name})]}),(0,A.jsxs)("div",{children:[(0,A.jsx)("dt",{children:"示例配音"}),(0,A.jsxs)("dd",{children:[f.name," · ",He(C)]})]}),(0,A.jsxs)("div",{children:[(0,A.jsx)("dt",{children:"口播文稿"}),(0,A.jsxs)("dd",{children:[le," 字 · 约 ",m]})]}),(0,A.jsxs)("div",{children:[(0,A.jsx)("dt",{children:"画面设置"}),(0,A.jsxs)("dd",{children:[_.label," · ",re.label]})]})]}),(0,A.jsx)(Le,{children:"示例角色由 SVG 自绘，不生成真人视频；所有更改仅保存在当前页。"})]})})]})]})}var Ct=require("react");var h=require("react/jsx-runtime");function rf(){return{xiaohongshu:!1,douyin:!1,bilibili:!1,wechat:!1}}function zu(e){let{status:a,say:t}=Be(e.notify,"采集与素材为离线说明页：浏览器切换、安装教程步骤、安装包示例状态与授权站点勾选都只在本页生效。"),[i,o]=(0,Ct.useState)("chrome"),[n,l]=(0,Ct.useState)(0),[u,w]=(0,Ct.useState)(!1),[C,b]=(0,Ct.useState)(!1),[k,N]=(0,Ct.useState)(rf),[B,M]=(0,Ct.useState)(lu),F=cn(i),P=vu(i),x=P[n]??P[0],v=yu(rr,k),q=(S,V)=>{if(S===i){t(`当前已在 ${V} 安装教程（示例）。`,"info");return}o(S),l(0),t(`已切换为 ${V} 安装教程（示例）：步骤回到第 1 步，地址栏与文件夹名同步更新。`,"ok")},T=(S,V=!0)=>{let ae=wu(S,P.length);ae!==n&&(l(ae),V&&t(`第 ${ae+1} / ${P.length} 步：${P[ae].title}（页内教程切换，不读取浏览器）。`,"info"))},f=()=>{n<=0||T(n-1)},_=()=>{if(n>=P.length-1){t("教程已看完：装好并固定知源后，打开小红书或抖音页面即可采集（示例）。本页不会下载或安装任何扩展。","info");return}T(n+1)},re=()=>{w(!0),t(`UI 预览：${u?"再次":""}记录「获取知源安装包」意图（${ur(i)}，${F.label} 示例）。未下载文件、未安装扩展、未读取 Cookie。`,"ok")},le=()=>{b(!0),t("UI 预览：已把页内状态切换为「检测完成 · 示例」；未读取真实浏览器、扩展列表或本地采集通道。","ok")},m=()=>{t(`示例地址：${F.url}（请手动复制；本页未写入剪贴板、未跳转浏览器）。`,"info")},I=S=>{let V=!k[S.id];N(ae=>Da(ae,S.id)),t(`站点「${S.label}」已${V?"勾选为示例授权":"取消示例授权"}；仅页内状态变化，不改动真实浏览器权限、不读取 Cookie。`,"info")};return(0,h.jsxs)(Oe,{pageId:"extension",label:"采集与素材",tagline:"左侧是知源采集扩展的离线安装卡与权限说明，右侧按浏览器切换 4 步安装教程；不下载、不安装、不读取真实浏览器。",appearance:e.appearance,status:a,actions:(0,h.jsx)("span",{className:"ui06-count-pill",children:"知源 v3.7.9 · 示例"}),children:[(0,h.jsxs)("div",{className:"ui06-ext-grid",children:[(0,h.jsxs)("section",{className:"ui06-install-card","aria-label":"知源安装卡",children:[(0,h.jsxs)("div",{className:"ui06-install-top",children:[(0,h.jsx)("span",{className:"ui06-zhi-tile","aria-hidden":"true",children:(0,h.jsxs)("svg",{viewBox:"0 0 40 40",focusable:"false",children:[(0,h.jsx)("path",{d:"M20 6 C30 10 33 21 29 30 C20 30 10 25 11 13 C14 9 17 7 20 6 Z",fill:"#fff"}),(0,h.jsx)("path",{d:"M19 29 C19 21 22 15 28 10",stroke:"#e85d12",strokeWidth:"2.2",fill:"none",strokeLinecap:"round"})]})}),(0,h.jsxs)("div",{className:"ui06-zhi-name",children:[(0,h.jsxs)("div",{children:[(0,h.jsx)("b",{children:"知源"}),(0,h.jsx)("span",{className:"ui06-ver",children:"v3.7.9"})]}),(0,h.jsx)("small",{children:"浏览器采集扩展 · 本地示例"})]}),(0,h.jsxs)("span",{className:`ui06-ext-status${u?" is-ready":""}`,"data-ui06-ext-status":u?"obtained":"idle",children:[(0,h.jsx)("i",{"aria-hidden":"true"})," ",u?"安装包已就绪 · 示例":"待获取 · 离线示例"]})]}),(0,h.jsx)("p",{className:"ui06-install-desc",children:"连接知源扩展，把浏览中的好内容沉淀成创作素材。以下为离线安装说明与状态示例，不会改动真实浏览器。"}),(0,h.jsx)("div",{className:"ui06-browser-row",role:"group","aria-label":"选择浏览器",children:go.map(S=>{let V=S.id===i;return(0,h.jsxs)("button",{type:"button",className:"ui06-browser-btn","aria-pressed":V,title:`${S.label} 安装教程（示例）`,"data-ui06-browser":S.id,onClick:()=>q(S.id,S.label),children:[(0,h.jsx)("i",{style:{background:S.color},"aria-hidden":"true",children:S.mark}),S.label]},S.id)})}),(0,h.jsxs)("div",{className:"ui06-platform-row",children:[(0,h.jsx)("span",{children:"支持平台（示例）"}),su.map(S=>(0,h.jsx)("em",{children:S},S))]}),(0,h.jsx)(he,{label:"素材归档文件夹",hint:"仅页内文本，不创建真实目录",children:(0,h.jsx)("input",{className:"ui06-input",type:"text",value:B,maxLength:40,placeholder:"给示例素材库起个名字","aria-label":"素材归档文件夹（仅页内示例）",onChange:S=>M(S.target.value)})}),(0,h.jsxs)("p",{className:"ui06-panel-meta",children:["当前归档位置：",(0,h.jsx)("b",{children:B.trim()||"未命名文件夹（仅页内示意）"})]}),(0,h.jsxs)("div",{className:"ui06-check-card",children:[(0,h.jsxs)("div",{className:"ui06-check-head",children:[(0,h.jsx)("b",{children:"安装与连接状态"}),(0,h.jsx)("small",{children:"页内示例 · 不读取真实浏览器"})]}),(0,h.jsxs)("div",{className:"ui06-check-row",children:[(0,h.jsx)("span",{className:`ui06-check-ico${u?" is-ok":" is-wait"}`,"aria-hidden":"true",children:u?(0,h.jsx)(ve,{size:14}):(0,h.jsx)(Se,{size:13})}),(0,h.jsxs)("div",{children:[(0,h.jsx)("b",{children:u?"安装包已就绪（示例）":"安装包尚未获取（示例）"}),(0,h.jsx)("small",{children:u?"仅在页内记录，未下载真实文件，也未安装扩展":"点击「获取知源安装包」只切换页内示例状态"})]}),(0,h.jsx)("span",{className:`ui06-check-tag${u?"":" is-soft"}`,children:u?"示例就绪":"待获取"})]}),(0,h.jsxs)("div",{className:"ui06-check-row",children:[(0,h.jsx)("span",{className:`ui06-check-ico${C?" is-ok":" is-wait"}`,"aria-hidden":"true",children:C?(0,h.jsx)(ve,{size:14}):(0,h.jsx)(Se,{size:13})}),(0,h.jsxs)("div",{children:[(0,h.jsx)("b",{children:C?"页内检测已完成（示例）":"尚未检测真实浏览器"}),(0,h.jsx)("small",{children:C?"仅页内状态切换，未访问浏览器扩展或通讯接口":"点击「重新检测」只切换页内示例状态"})]}),(0,h.jsx)("span",{className:`ui06-check-tag${C?"":" is-soft"}`,children:C?"示例检测":"未检测"})]}),(0,h.jsxs)("div",{className:"ui06-check-row",children:[(0,h.jsx)("span",{className:"ui06-check-ico is-wait","aria-hidden":"true",children:(0,h.jsx)(Fe,{size:14})}),(0,h.jsxs)("div",{children:[(0,h.jsx)("b",{children:"登录态按需授权"}),(0,h.jsx)("small",{children:"仅在实际采集时复用当前站点登录；本页不读取 Cookie 或登录态原文"})]}),(0,h.jsx)("span",{className:"ui06-check-tag is-soft",children:"按需（示例）"})]})]}),(0,h.jsxs)("div",{className:"ui06-perm-box",role:"group","aria-label":"采集授权范围（仅页内示意）",children:[(0,h.jsxs)("div",{className:"ui06-sec-head",children:[(0,h.jsx)("b",{children:"采集授权范围"}),(0,h.jsx)("small",{children:v.label})]}),(0,h.jsx)("div",{className:"ui06-chip-row",children:rr.map(S=>(0,h.jsx)("button",{type:"button",className:"ui06-chip","aria-pressed":!!k[S.id],title:S.detail,"data-ui06-site":S.id,onClick:()=>I(S),children:S.label},S.id))}),(0,h.jsxs)("p",{className:"ui06-panel-meta",children:["已勾选 ",(0,h.jsx)("b",{children:v.granted})," / ",v.total," 个站点；只作为页内权限示意，不写入真实浏览器授权。"]})]}),(0,h.jsxs)("div",{className:"ui06-install-actions",children:[(0,h.jsxs)("button",{type:"button",className:"ui06-primary","data-ui06-ext-obtain":"true",onClick:re,children:[(0,h.jsx)(wi,{size:15,"aria-hidden":"true"})," ",u?"重新获取安装包（仅提示）":"获取知源安装包（仅提示）"]}),(0,h.jsxs)("button",{type:"button",className:"ui06-ghost-btn",onClick:le,children:[(0,h.jsx)(et,{size:14,"aria-hidden":"true"})," ",C?"再次检测（仅提示）":"重新检测（仅提示）"]})]}),(0,h.jsxs)("p",{className:"ui06-panel-note",children:[(0,h.jsx)(Fe,{size:13,"aria-hidden":"true"})," 安装包为离线示例，不会真实下载、安装或读取 Cookie 原文"]}),(0,h.jsxs)("div",{className:"ui06-perks",children:[(0,h.jsx)("b",{children:"装好之后可以做什么"}),(0,h.jsxs)("div",{className:"ui06-perk",children:[(0,h.jsx)("i",{children:"1"}),(0,h.jsx)("span",{children:"一键采集小红书、抖音的爆款图文与视频（示例）"})]}),(0,h.jsxs)("div",{className:"ui06-perk",children:[(0,h.jsx)("i",{children:"2"}),(0,h.jsx)("span",{children:"素材按任务归档到本机素材库，可继续二次创作"})]}),(0,h.jsxs)("div",{className:"ui06-perk",children:[(0,h.jsx)("i",{children:"3"}),(0,h.jsx)("span",{children:"把选中素材带入创作工坊，保留来源备注"})]})]}),(0,h.jsxs)("div",{className:"ui06-update-badge",children:[(0,h.jsx)(ce,{size:13,"aria-hidden":"true"}),(0,h.jsx)("span",{children:"v3.7.9 更新：支持小红书笔记与抖音视频一键入库（示例）"})]})]}),(0,h.jsxs)("section",{className:"ui06-tutorial-card","aria-label":"分步安装教程",children:[(0,h.jsxs)("div",{className:"ui06-tutorial-head",children:[(0,h.jsxs)("div",{children:[(0,h.jsxs)("div",{className:"ui06-tut-title",children:[(0,h.jsx)("h2",{children:"分步安装教程"}),(0,h.jsx)("span",{className:"ui06-tag",children:"4 步完成 · 示例"})]}),(0,h.jsxs)("small",{children:["以 ",F.label," 为例 · 大约需要 2 分钟"]})]}),(0,h.jsxs)("div",{className:"ui06-tut-progress",children:[(0,h.jsxs)("span",{"data-ui06-ext-progress":!0,children:["第 ",n+1," / ",P.length," 步"]}),(0,h.jsx)("div",{className:"ui06-progress-dots","aria-hidden":"true",children:P.map((S,V)=>(0,h.jsx)("i",{className:V<n?"is-done":V===n?"is-on":""},V))})]})]}),(0,h.jsx)("ol",{className:"ui06-ext-steps","data-ui06-browser-active":i,children:P.map((S,V)=>{let ae=V===n,g=V<n;return(0,h.jsxs)("li",{className:`ui06-ext-step${ae?" is-active":""}${g?" is-done":""}`,"data-ui06-ext-step-item":V,children:[(0,h.jsxs)("button",{type:"button",className:"ui06-ext-step-head","aria-current":ae?"step":void 0,"aria-expanded":ae,"data-ui06-ext-step":V,onClick:()=>T(V),children:[(0,h.jsx)("span",{className:"ui06-ext-step-no","aria-hidden":"true",children:g?(0,h.jsx)(ve,{size:13}):`0${V+1}`}),(0,h.jsxs)("span",{className:"ui06-ext-step-title",children:[(0,h.jsx)("b",{children:S.title}),(0,h.jsx)("em",{className:"ui06-tag",children:S.badge})]}),(0,h.jsx)("span",{className:"ui06-ext-step-state","aria-hidden":"true",children:g?(0,h.jsx)(ve,{size:14}):ae?(0,h.jsx)(qe,{size:15}):(0,h.jsx)(Se,{size:13})})]}),(0,h.jsxs)("div",{className:"ui06-ext-step-body",children:[(0,h.jsx)("p",{children:S.desc}),(0,h.jsxs)("div",{className:"ui06-ext-demo",children:[V===0?(0,h.jsxs)(h.Fragment,{children:[(0,h.jsxs)("span",{className:"ui06-demo-chip",children:[(0,h.jsx)(xt,{size:14,"aria-hidden":"true"}),(0,h.jsx)("b",{children:ur(i)}),(0,h.jsx)("span",{children:"2.4 MB · 示例"})]}),(0,h.jsxs)("span",{className:"ui06-demo-chip",children:[(0,h.jsx)(zt,{size:14,"aria-hidden":"true"}),(0,h.jsx)("span",{children:"解压到"}),(0,h.jsxs)("b",{children:[F.folder,"/"]})]})]}):null,V===1?(0,h.jsxs)("div",{className:"ui06-addrbar",children:[(0,h.jsx)(Ya,{size:14,"aria-hidden":"true"}),(0,h.jsx)("code",{children:F.url}),(0,h.jsxs)("button",{type:"button",className:"ui06-mini-btn",onClick:m,children:[(0,h.jsx)(pt,{size:12,"aria-hidden":"true"})," 复制地址（仅提示）"]})]}):null,V===2?(0,h.jsxs)("span",{className:"ui06-toggle-mock",children:[(0,h.jsx)("i",{"aria-hidden":"true"}),F.id==="firefox"?"允许临时载入附加组件（示意）":"开发者模式 · 已开启（示意）"]}):null,V===3?(0,h.jsxs)(h.Fragment,{children:[(0,h.jsxs)("span",{className:"ui06-demo-chip",children:[(0,h.jsx)(zt,{size:14,"aria-hidden":"true"}),(0,h.jsx)("span",{children:"选中目录"}),(0,h.jsx)("b",{children:F.folder})]}),(0,h.jsxs)("span",{className:"ui06-demo-chip",children:[(0,h.jsx)(qi,{size:14,"aria-hidden":"true"}),(0,h.jsx)("span",{children:"固定到工具栏"}),(0,h.jsx)("b",{children:"知源 v3.7.9（示例）"})]})]}):null]})]})]},`${i}-${V}`)})}),(0,h.jsxs)("div",{className:"ui06-after-box",children:[(0,h.jsxs)("div",{className:"ui06-after-title",children:[(0,h.jsx)(ce,{size:14,"aria-hidden":"true"})," 装好之后 · 3 步开始采集（示例）"]}),(0,h.jsx)("div",{className:"ui06-after-flow",children:sr.map((S,V)=>(0,h.jsxs)("span",{className:"ui06-after-item",children:[(0,h.jsxs)("span",{className:"ui06-after-node",children:[(0,h.jsx)("i",{children:V+1}),S]}),V<sr.length-1?(0,h.jsx)(qe,{size:14,"aria-hidden":"true"}):null]},S))})]}),(0,h.jsxs)("div",{className:"ui06-tut-foot",children:[(0,h.jsxs)("p",{className:"ui06-tut-tip",children:[(0,h.jsx)(ke,{size:14,"aria-hidden":"true"}),(0,h.jsxs)("span",{children:["当前展开：",(0,h.jsx)("b",{children:x.title}),"。装好后打开小红书或抖音页面，点击工具栏里的知源图标即可采集；本页所有状态仅作页内演示。"]})]}),(0,h.jsxs)("div",{className:"ui06-tut-btns",children:[(0,h.jsxs)("button",{type:"button",className:"ui06-ghost-btn",disabled:n===0,onClick:f,children:[(0,h.jsx)(Ye,{size:15,"aria-hidden":"true"})," 上一步"]}),(0,h.jsxs)("button",{type:"button",className:"ui06-primary","data-ui06-ext-next":"true",onClick:_,children:[n===P.length-1?"完成（仅提示）":"下一步"," ",(0,h.jsx)(qe,{size:15,"aria-hidden":"true"})]})]})]})]})]}),(0,h.jsx)(Le,{children:"全程离线说明：不打开浏览器、不下载或安装扩展、不读取 Cookie / 登录态、不建立本地采集通道，也不会把示例状态展示为真实安装结果。"})]})}var Ru=qt({pageId:"panels",component:Iu},{pageId:"product-images",component:Lu},{pageId:"posters",component:ku},{pageId:"poster-remake",component:Cu},{pageId:"detail-page",component:Su},{pageId:"moments",component:Nu},{pageId:"voice",component:Mu},{pageId:"digital-human",component:Tu},{pageId:"extension",component:zu});var fr={ui02:{default:yd},ui05:{default:Yd},ui06:{default:Ru}},jv=Ro(fr);var mn=20;function Eu(){let e=tt.spaces.map((a,t)=>({...a,mounted:!0,runningTasks:t===0?1:0,failOnce:!1,failure:null}));return{spaces:e,activeId:e[0].id,pendingSwitchTo:null,pendingUnmountId:null,nextNumber:1}}function Bu(e,a){let t=e.trim();return t.length===0?"请输入空间名称。":t.length>mn?`空间名称最多 ${mn} 个字符。`:/[\u0000-\u001f\u007f]/u.test(t)?"空间名称不能包含控制字符。":a.some(i=>i.label===t)?"已有同名示例空间，请换一个名称。":null}function gn(e){return e.spaces.find(a=>a.id===e.activeId)??e.spaces[0]}function Ta(e,a){return e.spaces.find(t=>t.id===a)}function lt(e,a){let t=Ta(e,a);return t===void 0||!t.mounted?"这个空间已经解除挂载。":e.spaces.filter(i=>i.mounted).length<=1?"至少保留一个已挂载的示例空间；当前工作台不能没有活动空间。":null}function pn(e,a,t){let i=!1,o=e.spaces.map(n=>{if(n.id!==a)return n;let l=t(n);return l!==n&&(i=!0),l});return i?{...e,spaces:o}:e}function sf(e,a){let t=e.spaces.filter(i=>i.mounted&&i.id!==a);return(t.find(i=>i.state==="ready")??t[0])?.id??null}function pr(e,a){switch(a.type){case"REQUEST_SWITCH":{let t=Ta(e,a.to);return t===void 0||t.id===e.activeId||!t.mounted?e:gn(e).runningTasks>0?{...e,pendingSwitchTo:a.to,pendingUnmountId:null}:{...e,activeId:t.id,pendingSwitchTo:null,pendingUnmountId:null}}case"CANCEL_SWITCH":return e.pendingSwitchTo===null?e:{...e,pendingSwitchTo:null};case"SWITCH_NOW":{let t=Ta(e,a.to);return t===void 0||t.id===e.activeId||!t.mounted?e:{...e,activeId:t.id,pendingSwitchTo:null,pendingUnmountId:null}}case"ADD_SPACE":{let t=e.nextNumber,i=`sample-preview-${t}`;for(;e.spaces.some(n=>n.id===i);)t+=1,i=`sample-preview-${t}`;let o={id:i,label:a.label.trim(),state:"starting",sample:!0,mounted:!0,runningTasks:0,failOnce:a.failFirst,failure:null};return{spaces:[...e.spaces,o],activeId:i,pendingSwitchTo:null,pendingUnmountId:null,nextNumber:t+1}}case"START_BEGIN":return pn(e,a.id,t=>!t.mounted||t.state!=="error"?t:{...t,state:"starting",failure:null});case"START_RESULT":return pn(e,a.id,t=>t.state!=="starting"||!t.mounted?t:a.ok?{...t,state:"ready",failure:null,failOnce:!1}:{...t,state:"error",failOnce:!1,failure:"示例启动失败：未创建真实实例，也没有留下未关闭进程。可重试。"});case"MOUNT_SPACE":{if(e.pendingUnmountId!==null)return e;let t=Ta(e,a.id);return t===void 0||t.mounted?e:{...pn(e,a.id,i=>({...i,mounted:!0,state:"starting",runningTasks:0,failure:null})),activeId:a.id,pendingSwitchTo:null}}case"REQUEST_UNMOUNT":return lt(e,a.id)!==null?e:{...e,pendingUnmountId:a.id,pendingSwitchTo:null};case"CANCEL_UNMOUNT":return e.pendingUnmountId===null?e:{...e,pendingUnmountId:null};case"CONFIRM_UNMOUNT":{let t=e.pendingUnmountId;if(t===null||lt(e,t)!==null)return e;let i={...pn(e,t,n=>({...n,mounted:!1,state:"stopped",runningTasks:0,failure:null})),pendingUnmountId:null};if(e.activeId!==t)return i;let o=sf(i,t);return o===null?i:{...i,activeId:o}}default:return e}}var s=require("react/jsx-runtime"),uf={home:Za,agents:At,tools:la,projects:pa},Ou={control:Et,space:ce,group:Ja,team:ka,roles:Ba,architecture:Et,projects:pa,tasks:Mi,review:Ba,persona:At,archive:ka,"product-hub":la,position:Wi,titles:ya,"video-script":Ea,"live-script":Ea,xiaohongshu:ya,"wechat-article":ya,panels:la,"product-images":gt,posters:gt,"poster-remake":gt,"detail-page":Ea,moments:Ve,voice:Xi,"digital-human":Qa,extension:_i};function gr(e){return Pn.find(a=>a.id===e)}var xr=class extends ie.Component{state={failed:!1};static getDerivedStateFromError(){return{failed:!0}}componentDidCatch(){}render(){return this.state.failed?(0,s.jsxs)("div",{className:"swb-placeholder","data-swb-view-error":!0,children:[(0,s.jsx)("span",{className:"swb-eyebrow",children:"预览边界"}),(0,s.jsx)("div",{className:"swb-placeholder-icon",children:(0,s.jsx)(Ia,{size:28,strokeWidth:1.6})}),(0,s.jsx)("h2",{children:this.props.label}),(0,s.jsx)("p",{children:"这个页面组件在离线预览中运行失败，外壳与导航仍然可用。"}),(0,s.jsxs)("div",{className:"swb-empty",children:[(0,s.jsx)("b",{children:"页面视图运行失败"}),(0,s.jsx)("p",{children:"没有发起真实任务或写入；请页面负责人在自己的预览中排查该组件。"})]})]}):this.props.children}};function hr(){let e=Cl(),a=Ki(),{dark:t,setMode:i}=Tl(),o=zl(e.search)??"control",n=Qi(o),l=(0,ie.useMemo)(()=>Ro(fr),[]),[u,w]=(0,ie.useState)(n.group),[C,b]=(0,ie.useState)(()=>Bl(n.group)),[k,N]=(0,ie.useState)(211),[B,M]=(0,ie.useState)(!1),[F,P]=(0,ie.useState)(!1),[x,v]=(0,ie.useState)(!0),[q,T]=(0,ie.useState)(!1),[f,_]=(0,ie.useReducer)(pr,void 0,Eu),[re,le]=(0,ie.useState)(!1),[m,I]=(0,ie.useState)(""),[S,V]=(0,ie.useState)(!1),[ae,g]=(0,ie.useState)(null),[J,$]=(0,ie.useState)(!1),[pe,H]=(0,ie.useState)(tt.workspaces[0].ref),[xe,ca]=(0,ie.useState)({}),[St,Ne]=(0,ie.useState)("当前为离线布局预览：仅界面示例，不连接执行服务、不创建会话。"),[ha,Z]=(0,ie.useState)([o]),[U,de]=(0,ie.useState)(null),dt=(0,ie.useRef)(null),wo=(0,ie.useRef)(null),yo=(0,ie.useRef)(null),Nt=(0,ie.useRef)(null),hn=(0,ie.useRef)(new Map),Io=(0,ie.useRef)(null),Ir=(0,ie.useRef)(f.activeId),Ce=gn(f),ba=Ce.id;Ir.current=ba;let ut=zo(Ce.state),Pt=f.pendingSwitchTo===null?null:Ta(f,f.pendingSwitchTo)??null,Ra=f.pendingUnmountId===null?null:Ta(f,f.pendingUnmountId)??null,bn=Ra===null?null:lt(f,Ra.id),Lr=tt.workspaces.filter(p=>p.spaceId===ba),Lo=Lr.find(p=>p.ref===pe)??null,si=xe[ba]??"",Mt=gr(u),kr=Mn(u),vn=`${ba}::${pe}`,Cr=p=>`${vn}::${p}`;(0,ie.useEffect)(()=>{Z(p=>p.includes(o)?p:[...p,o])},[o]),(0,ie.useEffect)(()=>{w(n.group)},[n.group]),(0,ie.useLayoutEffect)(()=>{let p=yo.current;p&&(p.scrollTop=hn.current.get(Cr(o))??0)},[o,vn]),(0,ie.useEffect)(()=>{if(!q)return;function p(ue){dt.current?.contains(ue.target)||T(!1)}function j(ue){ue.key==="Escape"&&(T(!1),wo.current?.focus())}return document.addEventListener("pointerdown",p),document.addEventListener("keydown",j),()=>{document.removeEventListener("pointerdown",p),document.removeEventListener("keydown",j)}},[q]);let Sr=f.spaces.filter(p=>p.state==="starting"&&p.mounted).map(p=>`${p.id}:${p.failOnce?"fail-once":"ok"}`).join("|");(0,ie.useEffect)(()=>{if(Sr.length===0)return;let p=f.spaces.filter(j=>j.state==="starting"&&j.mounted).map(j=>window.setTimeout(()=>{let ue=!j.failOnce;_({type:"START_RESULT",id:j.id,ok:ue}),j.id===Ir.current&&Ne(ue?`示例空间「${j.label}」已就绪（界面演示）：空工作区、无历史会话、无草稿；未启动真实实例。`:`示例空间「${j.label}」启动失败（界面演示）：未创建真实实例，可重新尝试启动。`)},560));return()=>{for(let j of p)window.clearTimeout(j)}},[Sr]),(0,ie.useEffect)(()=>{if(Pt===null&&Ra===null)return;function p(j){j.key==="Escape"&&_(Pt!==null?{type:"CANCEL_SWITCH"}:{type:"CANCEL_UNMOUNT"})}return document.addEventListener("keydown",p),()=>document.removeEventListener("keydown",p)},[Pt,Ra]);let _u=(0,ie.useCallback)(p=>Ne(p),[]),ko=(0,ie.useCallback)(p=>{let j=Qi(p);w(j.group),T(!1),a({pathname:vt,search:Ft(p)},{replace:!0})},[a]);function li(){Z([o]),hn.current.clear()}function $u(p){if(T(!1),le(!1),p===ba)return;let j=Ta(f,p);if(j!==void 0){if(!j.mounted){H(""),$(!1),li(),_({type:"MOUNT_SPACE",id:p}),Ne(`正在重新挂载示例空间「${j.label}」：仅演示启动状态，不创建真实实例、不读取旧数据。`);return}if(Ce.runningTasks>0){_({type:"REQUEST_SWITCH",to:p}),Ne(`当前空间有 ${Ce.runningTasks} 个任务运行中（示例）：请确认是否只切换界面视图；本预览不会停止、迁移或启动真实任务。`);return}Nr(p)}}function Nr(p){let j=Ta(f,p);j===void 0||!j.mounted||(_({type:"SWITCH_NOW",to:p}),H(tt.workspaces.find(ue=>ue.spaceId===p)?.ref??""),$(!1),li(),Ne(`已切换到「${j.label}」（${zo(j.state).label}）：临时视图已切换，各空间草稿分开保存，不会带入上一空间内容。`))}function Hu(){le(!0),I(""),V(!1),g(null)}function Gu(p){p.preventDefault();let j=Bu(m,f.spaces);if(j!==null){g(j);return}let ue=m.trim(),Xa=`sample-preview-${f.nextNumber}`;_({type:"ADD_SPACE",label:ue,failFirst:S}),le(!1),T(!1),g(null),H(""),ca(di=>({...di,[Xa]:""})),$(!1),li(),Ne(`正在准备示例空间「${ue}」（界面演示）：尚未创建真实实例；成功后仍为空工作区、无历史会话。`)}function Wu(p){let j=Ta(f,p);j===void 0||j.state!=="error"||(T(!1),_({type:"START_BEGIN",id:p}),Ne(`正在重试启动示例空间「${j.label}」（界面演示）：未创建真实实例。`))}function Vu(p){let j=lt(f,p);if(j!==null){Ne(j);return}T(!1),le(!1),_({type:"REQUEST_UNMOUNT",id:p}),Ne("解除挂载前请确认：不会删除示例目录、历史或草稿，也不会执行真实运行实例的关闭操作。")}function ju(){let p=Ra;if(p===null||lt(f,p.id)!==null)return;let j=p.id===ba,ue=pr(f,{type:"CONFIRM_UNMOUNT"});if(_({type:"CONFIRM_UNMOUNT"}),j){let Xa=gn(ue);H(tt.workspaces.find(di=>di.spaceId===Xa.id)?.ref??""),$(!1),li(),Ne(`已解除挂载「${p.label}」（界面演示），仅为示例元数据变更；已切换到「${Xa.label}」，各空间草稿未迁移。`)}else Ne(`已解除挂载「${p.label}」（界面演示）；未删除任何真实或示例数据。`)}function Xu(p){if(p===pe)return;H(p),li();let j=tt.workspaces.find(ue=>ue.spaceId===ba&&ue.ref===p);Ne(j?`示例工作区已切换为「${j.label}」：不读取或写入真实文件，当前空间草稿保留。`:"已清除工作区选择：当前空间尚未选择工作区（示例），不会回落到个人目录。")}let Co=(0,ie.useCallback)(p=>{ca(j=>{let ue=j[ba]??"",Xa=typeof p=="function"?p(ue):p;return Xa===ue?j:{...j,[ba]:Xa}})},[ba]);function Ku(p){Co(j=>{let ue=j.replace(/\s+$/,"");return ue?`${ue} @${p} `:`@${p} `}),$(!0),Ne(`已把 @${p} 填入共享草稿（未发送，不创建会话）。确认内容后可继续编辑。`)}function Qu(){if(!si.trim()){Ne("先写一条草稿也可以；目前尚未连接执行服务。");return}if(Ce.state!=="ready"){Ne("当前空间尚未启动（示例）：草稿保留在本地，未发送，也不会创建会话。");return}Ne("草稿仍停留在界面：尚未连接 SDK，不能显示已发送。")}let Pr=(0,ie.useCallback)(()=>$(!0),[]),So=(0,ie.useCallback)(()=>{$(!1)},[]);function Yu(p){let j=Mn(p);if(p===u){if(C){b(!1);return}b(!0),j.length>0&&n.group!==p&&ko(j[0].id);return}w(p),b(!0),j.length>0&&n.group!==p&&ko(j[0].id)}function Zu(p){p.button===0&&(p.preventDefault(),Io.current={pointerId:p.pointerId,startX:p.clientX,startWidth:k},p.currentTarget.setPointerCapture?.(p.pointerId),M(!0))}function Ju(p){let j=Io.current;!j||j.pointerId!==p.pointerId||N(To(j.startWidth+(p.clientX-j.startX)))}function Mr(p){Io.current&&(Io.current=null,p.currentTarget.hasPointerCapture?.(p.pointerId)&&p.currentTarget.releasePointerCapture(p.pointerId),M(!1))}function ec(p){if(p.key==="Enter"){p.preventDefault(),N(211);return}let j=El(k,p.key);j!==null&&(p.preventDefault(),N(j))}function ac(p){hn.current.set(Cr(o),p.currentTarget.scrollTop)}let tc=(0,ie.useMemo)(()=>({open:J,openPanel:Pr,closePanel:So}),[J,Pr,So]),ic={scope:{spaceId:Ce.id,spaceLabel:Ce.label,spaceState:Ce.state,workspaceRef:Lo?.ref??null,workspaceLabel:Lo?.label??null,sessionRef:null},appearance:{dark:t,glow:x},capabilities:Ut,draft:si,setDraft:Co,assistant:tc,notify:_u,overlayContainer:U,preview:!0};function oc(p){let j=Ou[p.id];return(0,s.jsxs)("div",{className:"swb-placeholder","data-swb-placeholder":p.id,children:[(0,s.jsxs)("span",{className:"swb-eyebrow",children:[gr(p.group).label," · 页面占位"]}),(0,s.jsx)("div",{className:"swb-placeholder-icon",children:(0,s.jsx)(j,{size:28,strokeWidth:1.6})}),(0,s.jsx)("h2",{children:"这一页的内容还没有迁入"}),(0,s.jsxs)("p",{children:[p.label," · ",p.description]}),(0,s.jsxs)("div",{className:"swb-empty",children:[(0,s.jsxs)("b",{children:[p.label," · 内容待接入"]}),(0,s.jsx)("p",{children:p.previewNotice}),(0,s.jsx)("p",{className:"swb-empty-note",children:"当前仅验证外壳与导航；页面 owner 可在自己的 register.tsx 中接入组件，接入前一直保留此占位。"})]})]})}function nc(p){let j=Qi(p),ue=Ol(j,l);if(ue.kind==="placeholder")return oc(j);if(ue.kind==="missing-capabilities")return(0,s.jsxs)("div",{className:"swb-placeholder","data-swb-missing-capabilities":j.id,children:[(0,s.jsx)("span",{className:"swb-eyebrow",children:"离线预览 · 缺少能力"}),(0,s.jsx)("div",{className:"swb-placeholder-icon",children:(0,s.jsx)(Ia,{size:28,strokeWidth:1.6})}),(0,s.jsx)("h2",{children:j.label}),(0,s.jsx)("p",{children:"这个视图需要当前预览环境没有授予的能力，因此不会渲染，也不会模拟成功。"}),(0,s.jsxs)("div",{className:"swb-empty",children:[(0,s.jsxs)("b",{children:["缺少能力：",ue.missing.join("、")]}),(0,s.jsx)("p",{children:j.previewNotice})]})]});let di=ue.registration.component,lc={...ic,page:j,missingCapabilities:[]};return(0,s.jsx)(xr,{label:j.label,children:(0,s.jsx)(ie.Suspense,{fallback:(0,s.jsxs)("div",{className:"swb-view-loading",role:"status",children:["正在载入「",j.label,"」视图…"]}),children:(0,s.jsx)(di,{...lc})})})}function rc(){return(0,s.jsxs)("div",{className:"swb-workspace-picker",children:[(0,s.jsx)("label",{htmlFor:"swb-workspace-select",children:"工作区"}),(0,s.jsxs)("select",{id:"swb-workspace-select",value:Lo?.ref??"",onChange:p=>Xu(p.target.value),children:[(0,s.jsx)("option",{value:"",children:"尚未选择工作区"}),Lr.map(p=>(0,s.jsx)("option",{value:p.ref,children:p.label},p.ref))]}),(0,s.jsx)("small",{children:"仅改变示例范围，不读取或写入真实目录；与空间、项目分别命名。"})]})}function sc(){return(0,s.jsx)("aside",{className:"swb-assistant","aria-label":"AI 对话侧栏","data-swb-assistant-state":"open",children:(0,s.jsxs)("div",{className:"swb-assistant-inner",children:[(0,s.jsxs)("div",{className:"swb-assistant-heading",children:[(0,s.jsxs)("div",{children:[(0,s.jsx)("span",{className:"swb-eyebrow",children:"全局助手 · 离线草稿"}),(0,s.jsx)("b",{children:"AI 对话"})]}),(0,s.jsx)("div",{className:"swb-assistant-controls",children:(0,s.jsx)("button",{type:"button",className:"swb-icon-button",onClick:So,"aria-label":"关闭助手",title:"关闭助手",children:(0,s.jsx)(Je,{size:17})})})]}),(0,s.jsxs)("div",{className:"swb-assistant-context",children:[(0,s.jsxs)("span",{className:"swb-assistant-scope",children:[(0,s.jsx)("span",{className:`swb-status-dot swb-tone-${ut.tone}`,"aria-hidden":"true"}),Ce.label," · ",ut.label]}),(0,s.jsxs)("span",{className:"swb-assistant-scope",children:[(0,s.jsx)(pa,{size:13})," ",Lo?.label??"尚未选择工作区"]})]}),Ce.state!=="ready"&&(0,s.jsxs)("div",{className:"swb-assistant-offline",role:"status",children:[(0,s.jsx)(ke,{size:15})," 当前空间「",ut.label,"」：只能保留本地草稿，不能开启或发送会话。"]}),(0,s.jsxs)("div",{className:"swb-assistant-empty",children:[(0,s.jsx)("span",{className:"swb-orb",children:(0,s.jsx)(Ve,{size:23})}),(0,s.jsx)("b",{children:"没有历史会话"}),(0,s.jsx)("p",{children:"先把想法写在草稿里。主会话与右侧助手共用同一条草稿，切换页面、放大或还原都不会清空。"}),(0,s.jsx)("small",{children:"当前没有可用的发送端口，输入只保存在本页内存，刷新即清空。"})]}),(0,s.jsxs)("div",{className:"swb-compose",children:[(0,s.jsx)("textarea",{ref:Nt,value:si,onChange:p=>Co(p.target.value),"aria-label":"助手草稿",placeholder:"交给总指挥，或 @ 指定岗位…（草稿不会发送）",rows:2}),(0,s.jsxs)("div",{className:"swb-compose-foot",children:[(0,s.jsx)("button",{type:"button",className:"swb-plus",onClick:()=>{Co(p=>p.endsWith("@")?p:`${p}${p&&!/\s$/.test(p)?" ":""}@`),Nt.current?.focus()},"aria-label":"插入提及",title:"插入 @ 提及",children:(0,s.jsx)(Pe,{size:17})}),(0,s.jsx)("span",{className:"swb-compose-hint",children:si?`${si.length} 字 · 草稿未发送`:"草稿只保存在本页"}),(0,s.jsx)("div",{className:"swb-toolbar-spacer"}),(0,s.jsx)("span",{className:"swb-compose-offline",children:"未连接 SDK"}),(0,s.jsx)("button",{type:"button",className:"swb-send",onClick:Qu,"aria-label":"发送（未接入）",title:"未连接发送通道，只能保留草稿",children:(0,s.jsx)(bt,{size:15})})]})]})]})})}return(0,s.jsxs)("div",{className:["swb",C&&!F?"swb-menu-open":"swb-menu-closed",F?"swb-focused":"",B?"swb-resizing":""].filter(Boolean).join(" "),"data-super-workbench-preview":!0,"data-swb-glow":x?"on":"off","data-swb-theme":t?"dark":"light","data-swb-space-state":Ce.state,"data-swb-page":o,children:[(0,s.jsxs)("header",{className:"swb-topbar",children:[(0,s.jsxs)(Cn,{to:{pathname:vt,search:Ft("control")},className:"swb-brand","aria-label":"不加班超级工作台 · 返回平面指挥",children:[(0,s.jsx)("img",{src:vl,alt:""}),(0,s.jsx)("b",{children:"不加班超级工作台"})]}),(0,s.jsx)("span",{className:"swb-badge",children:"UI 预览 · 布局"}),(0,s.jsxs)("div",{className:"swb-space-switcher",ref:dt,children:[(0,s.jsxs)("button",{ref:wo,type:"button",className:`swb-space-button ${q?"swb-open":""}`,onClick:()=>T(p=>!p),"aria-expanded":q,"aria-label":`工作空间：${Ce.label}，${ut.label}`,title:"切换工作空间（示例）",children:[(0,s.jsx)("span",{className:`swb-status-dot swb-tone-${ut.tone}`,"aria-hidden":"true"}),(0,s.jsx)("span",{className:"swb-space-label",children:Ce.label}),(0,s.jsx)("span",{className:"swb-space-state swb-space-state-full",children:ut.label}),(0,s.jsx)("span",{className:"swb-space-state swb-space-state-short",children:ut.shortLabel}),(0,s.jsx)(hi,{size:15,className:q?"swb-rotate":""})]}),q&&(0,s.jsxs)("div",{className:"swb-popover",role:"dialog","aria-label":"切换工作空间",children:[(0,s.jsx)("small",{children:"工作空间 · 各空间数据相互隔离（示例）"}),f.spaces.map(p=>{let j=zo(p.state),ue=p.id===Ce.id;return(0,s.jsxs)("button",{type:"button",className:`${ue?"swb-picked":""}${p.mounted?"":" swb-unmounted"}`.trim(),"aria-pressed":ue,onClick:()=>$u(p.id),children:[(0,s.jsxs)("span",{className:"swb-popover-row",children:[(0,s.jsx)("span",{className:`swb-status-dot swb-tone-${p.mounted?j.tone:"idle"}`,"aria-hidden":"true"}),(0,s.jsx)("b",{children:p.label}),p.runningTasks>0&&(0,s.jsxs)("span",{className:"swb-space-task-count",children:[p.runningTasks," 任务·示例"]})]}),(0,s.jsxs)("small",{children:[p.mounted?j.label:"已解除挂载 · 示例（点击重新挂载）",ue?" · 当前空间":""]})]},p.id)}),Ce.state==="error"&&(0,s.jsxs)("div",{className:"swb-space-error",role:"alert",children:[(0,s.jsx)(Ia,{size:15,"aria-hidden":"true"}),(0,s.jsxs)("div",{children:[(0,s.jsx)("b",{children:"示例空间未能就绪"}),(0,s.jsx)("small",{children:Ce.failure??"没有可用的示例实例。"}),(0,s.jsx)("button",{type:"button",onClick:()=>Wu(Ce.id),children:"重试启动（示例）"})]})]}),re?(0,s.jsxs)("form",{className:"swb-space-create",onSubmit:Gu,children:[(0,s.jsx)("b",{children:"新建空空间（设计预览）"}),(0,s.jsx)("small",{children:"只新增此页内存中的示例；不会创建目录、启动实例或读取旧数据。"}),(0,s.jsx)("label",{htmlFor:"swb-new-space-name",children:"空间名称"}),(0,s.jsx)("input",{id:"swb-new-space-name",value:m,maxLength:mn+8,placeholder:"例如：新品筹备",autoComplete:"off","aria-invalid":ae!==null,"aria-describedby":ae===null?void 0:"swb-new-space-error",onChange:p=>{I(p.target.value),ae!==null&&g(null)}}),ae!==null&&(0,s.jsx)("span",{id:"swb-new-space-error",className:"swb-space-form-error",role:"alert",children:ae}),(0,s.jsxs)("label",{className:"swb-space-check",children:[(0,s.jsx)("input",{type:"checkbox",checked:S,onChange:p=>V(p.target.checked)}),(0,s.jsx)("span",{children:"首次启动失败，演示重试（可选）"})]}),(0,s.jsxs)("div",{className:"swb-space-form-actions",children:[(0,s.jsx)("button",{type:"button",onClick:()=>{le(!1),g(null)},children:"取消"}),(0,s.jsxs)("button",{type:"submit",className:"swb-space-create-submit",children:[(0,s.jsx)(Pe,{size:14,"aria-hidden":"true"}),"创建示例空间"]})]})]}):(0,s.jsxs)("button",{type:"button",className:"swb-popover-action",onClick:Hu,children:[(0,s.jsx)(Pe,{size:16})," 新建空空间（设计预览）"]}),(0,s.jsxs)("div",{className:"swb-space-admin",role:"group","aria-label":"当前空间管理（设计预览）",children:[(0,s.jsxs)("button",{type:"button",disabled:lt(f,Ce.id)!==null,title:lt(f,Ce.id)??"解除当前空间的界面挂载，不删除数据",onClick:()=>Vu(Ce.id),children:[(0,s.jsx)(Ia,{size:14,"aria-hidden":"true"}),"解除挂载当前空间（示例）"]}),(0,s.jsx)("small",{children:"仅改变此页的演示挂载关系；不停止任务、不删文件或草稿。"})]}),(0,s.jsx)("small",{className:"swb-popover-foot",children:"仅切换界面示例，不启动真实实例，不读取个人目录或旧工作台数据。"})]})]}),(0,s.jsx)("div",{className:"swb-toolbar-spacer"}),(0,s.jsxs)("div",{className:"swb-topbar-actions",children:[(0,s.jsxs)("button",{type:"button",className:"swb-chip-button",onClick:()=>ko("review"),"aria-label":"待我审核",title:"待我审核（离线示例）",children:[(0,s.jsx)(Ba,{size:17}),(0,s.jsx)("span",{className:"swb-chip-text",children:"待我审核"})]}),(0,s.jsxs)("button",{type:"button",className:`swb-chip-button ${x?"swb-active":""}`,onClick:()=>v(p=>!p),"aria-pressed":x,"aria-label":x?"关闭炫光":"开启炫光",title:x?"关闭炫光背景":"开启炫光背景",children:[(0,s.jsx)(ce,{size:17}),(0,s.jsx)("span",{className:"swb-chip-text",children:"炫光"})]}),(0,s.jsx)("button",{type:"button",className:"swb-icon-button",onClick:()=>i(t?"light":"dark"),"aria-label":t?"切换浅色主题":"切换深色主题",title:t?"切换浅色主题":"切换深色主题",children:t?(0,s.jsx)(Gi,{size:18}):(0,s.jsx)(Bi,{size:18})}),(0,s.jsxs)("button",{type:"button",className:`swb-chip-button ${J?"swb-active":""}`,onClick:()=>{J?So():$(!0)},"aria-label":"AI 对话","aria-pressed":J,title:"AI 对话（本地草稿预览）",children:[(0,s.jsx)(Ve,{size:17}),(0,s.jsx)("span",{className:"swb-chip-text",children:"AI 对话"})]}),(0,s.jsx)("button",{type:"button",className:"swb-icon-button",onClick:()=>P(p=>!p),"aria-label":F?"退出专注视图":"专注视图","aria-pressed":F,title:F?"退出专注视图":"专注视图（收起左侧导航）",children:F?(0,s.jsx)(zi,{size:18}):(0,s.jsx)(Ti,{size:18})})]})]}),(0,s.jsxs)("div",{className:"swb-body",children:[!F&&(0,s.jsx)("nav",{className:"swb-rail","aria-label":"一级导航",children:Pn.map(p=>{let j=uf[p.id],ue=p.id===u;return(0,s.jsxs)("button",{type:"button",onClick:()=>Yu(p.id),className:ue?"swb-selected":"","aria-current":ue?"page":void 0,title:p.description,children:[(0,s.jsx)(j,{size:21,strokeWidth:1.7}),(0,s.jsx)("span",{children:Rl[p.id]})]},p.id)})}),!F&&C&&(0,s.jsxs)("div",{className:`swb-sidebar ${B?"swb-sidebar-resizing":""}`,style:{"--swb-menu-w":`${k}px`},"data-swb-secondary-width":k,children:[(0,s.jsxs)("aside",{className:"swb-menu","aria-label":`${Mt.label}二级导航`,children:[(0,s.jsxs)("div",{className:"swb-menu-heading",children:[(0,s.jsxs)("div",{children:[(0,s.jsx)("b",{children:Mt.label}),(0,s.jsx)("small",{children:Mt.description})]}),(0,s.jsx)("button",{type:"button",className:"swb-menu-collapse",onClick:()=>b(!1),"aria-label":"收起二级导航",title:"收起二级导航",children:(0,s.jsx)(va,{size:18})})]}),Mt.id==="projects"&&rc(),kr.length>0&&(0,s.jsx)("div",{className:"swb-menu-list",children:kr.map(p=>{let j=Ou[p.id],ue=p.id===o;return(0,s.jsxs)("button",{type:"button",className:`swb-menu-item ${ue?"swb-selected":""}`,onClick:()=>ko(p.id),"aria-current":ue?"page":void 0,children:[(0,s.jsx)(j,{size:17,strokeWidth:1.7}),(0,s.jsx)("span",{children:p.label})]},p.id)})}),(Mt.id==="home"||Mt.id==="agents")&&(0,s.jsxs)(s.Fragment,{children:[(0,s.jsx)("small",{className:"swb-menu-label",children:"岗位快捷入口"}),(0,s.jsx)("p",{className:"swb-menu-note",children:"点击岗位把 @岗位 填入共享草稿，不会直接发出任务或创建会话。"}),(0,s.jsx)("div",{className:"swb-role-chips",children:["运营策划","视觉设计","视频制作","数据分析"].map(p=>(0,s.jsxs)("button",{type:"button",className:"swb-role-chip",onClick:()=>Ku(p),children:["@ ",p]},p))})]}),(0,s.jsxs)("div",{className:"swb-menu-foot",children:[(0,s.jsx)("span",{children:"示例仅保存在本页 · 刷新即清空"}),(0,s.jsx)("span",{children:"拖动右缘调宽 · 双击/Enter 复位"})]})]}),(0,s.jsxs)("div",{className:"swb-resizer",role:"separator","aria-orientation":"vertical","aria-label":"调整二级导航宽度","aria-valuemin":174,"aria-valuemax":315,"aria-valuenow":k,title:"拖动调整二级导航宽度 · 双击复位 · 方向键微调",tabIndex:0,onPointerDown:Zu,onPointerMove:Ju,onPointerUp:Mr,onPointerCancel:Mr,onDoubleClick:()=>N(211),onKeyDown:ec,children:[(0,s.jsx)("span",{className:"swb-resizer-grip","aria-hidden":"true"}),B&&(0,s.jsxs)("span",{className:"swb-resizer-value","aria-hidden":"true",children:[k,"px"]})]})]}),(0,s.jsxs)("div",{className:"swb-workspace",children:[!F&&!C&&(0,s.jsx)("button",{type:"button",className:"swb-reopen-menu",onClick:()=>b(!0),"aria-label":"展开二级导航",title:"展开二级导航",children:(0,s.jsx)(wa,{size:17})}),(0,s.jsxs)("main",{className:"swb-main",children:[(0,s.jsxs)("div",{className:"swb-main-heading",children:[(0,s.jsxs)("div",{className:"swb-heading-copy",children:[(0,s.jsxs)("span",{className:"swb-eyebrow",children:[n.group==="home"?"总控台":gr(n.group).label," · 离线预览"]}),(0,s.jsx)("h1",{children:n.label})]}),(0,s.jsx)("div",{className:"swb-heading-actions",children:(0,s.jsxs)("span",{className:"swb-connection",title:"当前预览不连接任何执行服务",children:[(0,s.jsx)(Ge,{size:14})," 离线预览 · 未连接执行服务"]})})]}),(0,s.jsxs)("div",{className:"swb-notice",role:"status","aria-live":"polite",children:[(0,s.jsx)(ke,{size:15}),(0,s.jsx)("span",{children:St})]}),(0,s.jsx)("div",{className:"swb-viewport",ref:yo,onScroll:ac,children:ha.map(p=>{let j=Qi(p);return(0,s.jsx)("section",{className:"swb-view-pane","data-swb-page-pane":p,hidden:p!==o,"aria-label":j.label,children:nc(p)},`${vn}::${p}`)})})]}),J&&sc(),Pt!==null&&(0,s.jsx)("div",{className:"swb-space-confirm-layer",role:"presentation",onMouseDown:p=>{p.target===p.currentTarget&&_({type:"CANCEL_SWITCH"})},children:(0,s.jsxs)("div",{className:"swb-space-confirm",role:"alertdialog","aria-modal":"true","aria-labelledby":"swb-switch-task-title","aria-describedby":"swb-switch-task-desc",children:[(0,s.jsx)("span",{className:"swb-confirm-icon","aria-hidden":"true",children:(0,s.jsx)(Ia,{size:20})}),(0,s.jsxs)("div",{children:[(0,s.jsx)("h2",{id:"swb-switch-task-title",children:"当前空间有任务运行中（示例）"}),(0,s.jsxs)("p",{id:"swb-switch-task-desc",children:["「",Ce.label,"」显示 ",Ce.runningTasks," 个运行中任务。切换到「",Pt.label,"」只改变界面视图， 不会停止、迁移或重新启动任务；两个空间的草稿继续分开保存。这里没有真实执行。"]}),(0,s.jsxs)("div",{className:"swb-confirm-actions",children:[(0,s.jsx)("button",{type:"button",autoFocus:!0,onClick:()=>_({type:"CANCEL_SWITCH"}),children:"留在当前空间"}),(0,s.jsx)("button",{type:"button",className:"swb-confirm-primary",onClick:()=>Nr(Pt.id),children:"仅切换视图（演示）"})]})]})]})}),Ra!==null&&(0,s.jsx)("div",{className:"swb-space-confirm-layer",role:"presentation",onMouseDown:p=>{p.target===p.currentTarget&&_({type:"CANCEL_UNMOUNT"})},children:(0,s.jsxs)("div",{className:"swb-space-confirm",role:"alertdialog","aria-modal":"true","aria-labelledby":"swb-unmount-title","aria-describedby":"swb-unmount-desc",children:[(0,s.jsx)("span",{className:"swb-confirm-icon","aria-hidden":"true",children:(0,s.jsx)(Ia,{size:20})}),(0,s.jsxs)("div",{children:[(0,s.jsxs)("h2",{id:"swb-unmount-title",children:["解除挂载「",Ra.label,"」？（示例）"]}),(0,s.jsxs)("p",{id:"swb-unmount-desc",children:[Ra.runningTasks>0?`此空间显示 ${Ra.runningTasks} 个运行中任务。解除挂载仅改变当前工作台的界面挂载关系，本预览不会停止任务、关闭进程或删除文件；真实环境需先确认任务去向。`:"解除挂载仅取消当前工作台与该空间的界面关联，不删除空间目录、历史或草稿，也不会关闭真实运行实例。",bn!==null?` ${bn}`:" 确认后会自动切换到另一个已挂载示例空间。"]}),(0,s.jsxs)("div",{className:"swb-confirm-actions",children:[(0,s.jsx)("button",{type:"button",autoFocus:!0,onClick:()=>_({type:"CANCEL_UNMOUNT"}),children:"不解除，保留挂载"}),(0,s.jsx)("button",{type:"button",className:"swb-confirm-primary",disabled:bn!==null,onClick:ju,children:"确认解除挂载（演示）"})]})]})]})}),(0,s.jsx)("div",{className:"swb-overlay-host",ref:de})]})]}),(0,s.jsxs)("footer",{className:"swb-preview-footer",children:[(0,s.jsxs)("span",{className:"swb-footer-copy",children:[(0,s.jsx)(Ge,{size:13})," 设计预览 · 纯离线 · 不创建会话、不发送任务、不写入真实数据"]}),(0,s.jsxs)("span",{className:"swb-footer-right",children:[(0,s.jsxs)("span",{className:"swb-footer-meta",children:["二级栏 ",!F&&C?`${k}px`:"已收起"," · ",ma.length," 视图"]}),(0,s.jsx)(Cn,{to:vt,children:"退出预览，回到现有工作台"})]})]})]})}var Fu=`/* 圆角版超级工作台壳。所有选择器限定在 .swb 内，不覆盖经典工作台与全局令牌。 */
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
  color: var(--swb-ink);
  font-size: 13px;
  white-space: nowrap;
  transition: background .16s ease, color .16s ease, border-color .16s ease, transform .16s ease;
}
[data-no996-views] .swb-icon-button:hover,
[data-no996-views] .swb-chip-button:hover,
[data-no996-views] .swb-space-button:hover { background: color-mix(in srgb, var(--swb-surface) 82%, transparent); }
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
  display: flex;
  flex-direction: column;
  gap: 3px;
  width: 100%;
  padding: 9px 11px;
  border: 0;
  border-radius: 12px;
  background: transparent;
  text-align: left;
  transition: background .15s ease;
}
[data-no996-views] .swb-popover > button:hover { background: var(--swb-hover); }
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
  color: var(--swb-text);
  font-size: 11.5px;
  line-height: 1.65;
}
[data-no996-views] .swb-space-error > svg { flex: none; margin-top: 2px; color: #c53a32; }
[data-no996-views] .swb-space-error b, [data-no996-views] .swb-space-error small { display: block; }
[data-no996-views] .swb-space-error b { font-size: 12px; }
[data-no996-views] .swb-space-error small { color: var(--swb-muted); }
[data-no996-views] .swb-space-error button {
  margin-top: 6px;
  border: 1px solid var(--swb-line-strong);
  border-radius: 9px;
  padding: 4px 9px;
  background: var(--swb-surface);
  color: var(--swb-tone);
  font-size: 11px;
  font-weight: 600;
}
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
[data-no996-views] .swb-space-create > label:not(.swb-space-check) { margin-top: 3px; color: var(--swb-muted); font-size: 10.5px; font-weight: 600; }
[data-no996-views] .swb-space-create > input {
  width: 100%;
  border: 1px solid var(--swb-line-strong);
  border-radius: 10px;
  padding: 8px 10px;
  background: var(--swb-surface);
  color: var(--swb-text);
  font-size: 12.5px;
  outline: none;
}
[data-no996-views] .swb-space-create > input:focus-visible { border-color: var(--swb-tone); box-shadow: 0 0 0 2px var(--swb-accent-soft); }
[data-no996-views] .swb-space-create > input[aria-invalid="true"] { border-color: #c53a32; }
[data-no996-views] .swb-space-check { display: flex; align-items: flex-start; gap: 6px; color: var(--swb-muted); font-size: 10.5px; line-height: 1.5; cursor: pointer; }
[data-no996-views] .swb-space-check input { margin: 1px 0 0; accent-color: var(--swb-tone); }
[data-no996-views] .swb-space-form-error { color: #c53a32; font-size: 10.5px; line-height: 1.5; }
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .swb-space-form-error { color: #ff9c93; }
[data-no996-views] .swb-space-form-actions { display: flex; justify-content: flex-end; gap: 6px; margin-top: 5px; }
[data-no996-views] .swb-space-form-actions > button {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: 1px solid var(--swb-line-strong);
  border-radius: 9px;
  padding: 6px 10px;
  background: var(--swb-surface);
  color: var(--swb-text);
  font-size: 11px;
  font-weight: 550;
}
[data-no996-views] .swb-space-form-actions > .swb-space-create-submit { border-color: transparent; background: var(--swb-tone); color: #fff; }
[data-no996-views] .swb-space-admin {
  display: flex;
  flex-direction: column;
  gap: 5px;
  margin-top: 3px;
  padding: 9px 3px 2px;
  border-top: 1px solid var(--swb-line);
}
[data-no996-views] .swb-space-admin button {
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  gap: 6px;
  border: 0;
  border-radius: 9px;
  padding: 5px 7px;
  background: transparent;
  color: var(--swb-muted);
  font-size: 11px;
  line-height: 1.5;
  text-align: left;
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
  color: var(--swb-text);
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
  min-height: 34px;
  border: 1px solid var(--swb-line-strong);
  border-radius: 11px;
  padding: 7px 12px;
  background: var(--swb-surface);
  color: var(--swb-text);
  font-size: 12px;
  font-weight: 550;
}
[data-no996-views] .swb-confirm-actions .swb-confirm-primary { border-color: transparent; background: var(--swb-tone); color: #fff; }
[data-no996-views] .swb-confirm-actions button:disabled { opacity: .48; cursor: not-allowed; }
[data-no996-views] .swb-confirm-actions button:focus-visible { outline: 2px solid var(--swb-tone); outline-offset: 2px; }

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
  padding: 10px 2px;
  border: 0;
  border-radius: 16px;
  background: transparent;
  color: var(--swb-muted);
  font-size: 12px;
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
  gap: 10px;
  flex: none;
  width: 100%;
  min-height: 40px;
  padding: 9px 11px;
  border: 0;
  border-radius: 12px;
  background: transparent;
  color: var(--swb-ink);
  text-align: left;
  font-size: 13.5px;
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
  padding: 7px 4px;
  border: 0;
  border-radius: 10px;
  background: var(--swb-surface);
  color: var(--swb-ink);
  font-size: 12px;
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
[data-no996-views] .swb-workspace-picker label { color: var(--swb-muted); font-size: 11px; }
[data-no996-views] .swb-workspace-picker select {
  width: 100%;
  min-width: 0;
  padding: 6px 8px;
  border-radius: 10px;
  border: 1px solid var(--swb-line-strong);
  background: var(--swb-surface-soft);
  color: var(--swb-ink);
  font-size: 12.5px;
}
[data-no996-views] .swb-workspace-picker small { color: var(--swb-muted); font-size: 10.5px; line-height: 1.55; }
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
[data-no996-views] .swb-send:hover { background: color-mix(in srgb, var(--primary) 86%, #000000); opacity: 1; }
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
 * UI-02 九视图局部样式。
 * 所有选择器限定在 .ui02 作用域内，只消费圆角外壳与全局语义令牌（--swb-* / --primary /
 * --foreground 等），浅色、深色与炫光开关由外层令牌继承；不改全局 CSS，不使用外网资源。
 */

[data-no996-views] .ui02 {
  --ui02-ink: var(--swb-ink, var(--foreground, #0a0b0d));
  --ui02-muted: var(--swb-muted, var(--muted-foreground, #63666e));
  --ui02-line: var(--swb-line, var(--border, rgba(9, 9, 11, .07)));
  --ui02-line-strong: var(--swb-line-strong, var(--input, rgba(5, 29, 67, .13)));
  --ui02-surface: var(--swb-surface, #fcfcfd);
  --ui02-surface-soft: var(--swb-surface-soft, #f0f1f4);
  --ui02-accent: var(--swb-accent, var(--primary, #ff6400));
  --ui02-tone: var(--swb-tone, var(--primary, #ff6400));
  --ui02-accent-soft: var(--swb-accent-soft, rgba(255, 100, 0, .1));
  --ui02-hover: var(--swb-hover, rgba(5, 29, 67, .05));
  --ui02-on-accent: #ffffff;
  --ui02-radius-xl: 24px;
  --ui02-radius-lg: 18px;
  --ui02-radius-md: 14px;
  --ui02-radius-sm: 12px;
  --ui02-shadow: 0 22px 46px -34px rgba(24, 35, 52, .36), 0 1px 0 rgba(255, 255, 255, .72) inset;
  --ui02-shadow-soft: 0 12px 28px -22px rgba(24, 35, 52, .32), 0 1px 0 rgba(255, 255, 255, .6) inset;
  --ui02-sheen: rgba(255, 255, 255, .72);
  --ui02-ok: #1f8f67;
  --ui02-ok-soft: color-mix(in srgb, #1f8f67 12%, transparent);
  --ui02-warn: #a8640d;
  --ui02-warn-soft: color-mix(in srgb, #d98a1f 17%, transparent);
  --ui02-danger: #bf3b2f;
  --ui02-danger-soft: color-mix(in srgb, #dc2626 10%, transparent);
  --ui02-info: #3567b0;
  --ui02-info-soft: color-mix(in srgb, #4b7bc4 12%, transparent);
  --ui02-neutral-soft: var(--ui02-surface-soft);
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 14px;
  width: 100%;
  min-width: 0;
  padding-bottom: 4px;
  color: var(--ui02-ink);
  font-size: 14px;
  line-height: 1.5;
  text-align: left;
}

:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .ui02 {
  --ui02-tone: var(--swb-tone, #ff9a52);
  --ui02-shadow: 0 26px 52px -34px rgba(0, 0, 0, .8), 0 1px 0 rgba(255, 255, 255, .045) inset;
  --ui02-shadow-soft: 0 14px 32px -24px rgba(0, 0, 0, .7), 0 1px 0 rgba(255, 255, 255, .04) inset;
  --ui02-sheen: rgba(255, 255, 255, .05);
  --ui02-ok: #4cc79a;
  --ui02-ok-soft: color-mix(in srgb, #4cc79a 14%, transparent);
  --ui02-warn: #f0ad4e;
  --ui02-warn-soft: color-mix(in srgb, #f0ad4e 15%, transparent);
  --ui02-danger: #f08a7c;
  --ui02-danger-soft: color-mix(in srgb, #f08a7c 13%, transparent);
  --ui02-info: #7fb0f0;
  --ui02-info-soft: color-mix(in srgb, #7fb0f0 14%, transparent);
  --ui02-neutral-soft: rgba(255, 255, 255, .07);
}

[data-no996-views] .ui02 *,
[data-no996-views] .ui02 *::before,
[data-no996-views] .ui02 *::after { box-sizing: border-box; }
[data-no996-views] .ui02 h2,
[data-no996-views] .ui02 h3,
[data-no996-views] .ui02 h4,
[data-no996-views] .ui02 p { margin: 0; }
[data-no996-views] .ui02 button,
[data-no996-views] .ui02 a,
[data-no996-views] .ui02 select,
[data-no996-views] .ui02 input,
[data-no996-views] .ui02 textarea { font: inherit; color: inherit; }
[data-no996-views] .ui02 button { cursor: pointer; -webkit-tap-highlight-color: transparent; }
[data-no996-views] .ui02 button:disabled { cursor: not-allowed; opacity: .48; }
[data-no996-views] .ui02 a { text-decoration: none; -webkit-tap-highlight-color: transparent; }
[data-no996-views] .ui02 :where(button, a, input, select, textarea, [tabindex]):focus-visible { outline: 2px solid var(--ui02-accent); outline-offset: 2px; }
[data-no996-views] .ui02 svg { flex: none; }
[data-no996-views] .ui02 ::-webkit-scrollbar { width: 8px; height: 8px; }
[data-no996-views] .ui02 ::-webkit-scrollbar-thumb { border-radius: 99px; background: color-mix(in srgb, var(--ui02-ink) 16%, transparent); border: 2px solid transparent; background-clip: padding-box; }
[data-no996-views] .ui02 * { scrollbar-width: thin; scrollbar-color: color-mix(in srgb, var(--ui02-ink) 20%, transparent) transparent; }

/* ---------------------------- 通用控件 ---------------------------- */
[data-no996-views] .ui02-eyebrow { display: block; margin-bottom: 3px; color: var(--ui02-muted); font-size: 10.5px; font-weight: 600; letter-spacing: .04em; line-height: 1.5; }
[data-no996-views] .ui02-tag { display: inline-flex; align-items: center; width: fit-content; padding: 2px 7px; border-radius: 99px; background: var(--ui02-accent-soft); color: var(--ui02-tone); font-size: 10px; font-weight: 700; line-height: 1.5; white-space: nowrap; }
[data-no996-views] .ui02-offline-tag { display: inline-flex; align-items: center; gap: 5px; padding: 4px 9px; border-radius: 99px; border: 1px solid color-mix(in srgb, var(--ui02-accent) 18%, transparent); background: var(--ui02-accent-soft); color: var(--ui02-tone); font-size: 10.5px; font-weight: 600; line-height: 1.5; white-space: nowrap; }

[data-no996-views] .ui02 .ui02-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 34px;
  padding: 0 13px;
  border-radius: var(--ui02-radius-sm);
  border: 1px solid var(--ui02-line);
  background: var(--ui02-surface);
  color: var(--ui02-ink);
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.2;
  white-space: nowrap;
  box-shadow: 0 1px 0 var(--ui02-sheen) inset;
  transition: background .16s ease, border-color .16s ease, color .16s ease, transform .16s ease;
}
[data-no996-views] .ui02 .ui02-btn:hover:not(:disabled) { border-color: color-mix(in srgb, var(--ui02-accent) 32%, var(--ui02-line)); background: var(--ui02-accent-soft); color: var(--ui02-tone); }
[data-no996-views] .ui02 .ui02-btn:active:not(:disabled) { transform: translateY(1px); }
[data-no996-views] .ui02 .ui02-btn-primary { border-color: transparent; background: linear-gradient(135deg, color-mix(in srgb, var(--ui02-accent) 84%, #ffb066), var(--ui02-accent)); color: var(--ui02-on-accent); box-shadow: 0 10px 20px -12px color-mix(in srgb, var(--ui02-accent) 72%, transparent); }
[data-no996-views] .ui02 .ui02-btn-primary:hover:not(:disabled) { border-color: transparent; background: linear-gradient(135deg, color-mix(in srgb, var(--ui02-accent) 78%, #ffb066), color-mix(in srgb, var(--ui02-accent) 88%, #000000)); color: var(--ui02-on-accent); }
[data-no996-views] .ui02 .ui02-btn-soft { background: var(--ui02-accent-soft); border-color: color-mix(in srgb, var(--ui02-accent) 20%, transparent); color: var(--ui02-tone); }
[data-no996-views] .ui02 .ui02-btn-ghost { background: transparent; box-shadow: none; }
[data-no996-views] .ui02 .ui02-btn-danger { background: var(--ui02-danger-soft); border-color: color-mix(in srgb, var(--ui02-danger) 26%, transparent); color: var(--ui02-danger); }
[data-no996-views] .ui02 .ui02-btn-danger:hover:not(:disabled) { background: color-mix(in srgb, var(--ui02-danger) 18%, transparent); border-color: color-mix(in srgb, var(--ui02-danger) 42%, transparent); color: var(--ui02-danger); }
[data-no996-views] .ui02 .ui02-icon-btn { display: inline-grid; place-items: center; width: 32px; height: 32px; flex: none; padding: 0; border-radius: 10px; border: 1px solid transparent; background: transparent; color: var(--ui02-muted); transition: background .16s ease, color .16s ease; }
[data-no996-views] .ui02 .ui02-icon-btn:hover { background: var(--ui02-hover); color: var(--ui02-ink); }
[data-no996-views] .ui02 .ui02-mini-btn { height: 23px; padding: 0 7px; border: 1px solid var(--ui02-line); border-radius: 8px; background: var(--ui02-surface); color: var(--ui02-muted); font-size: 9.5px; font-weight: 600; white-space: nowrap; }
[data-no996-views] .ui02 .ui02-mini-btn:hover { border-color: color-mix(in srgb, var(--ui02-accent) 32%, transparent); background: var(--ui02-accent-soft); color: var(--ui02-tone); }
[data-no996-views] .ui02 .ui02-mini-icon { display: inline-grid; place-items: center; width: 24px; height: 24px; flex: none; padding: 0; border: 0; border-radius: 8px; background: transparent; color: var(--ui02-muted); }
[data-no996-views] .ui02 .ui02-mini-icon:hover { background: var(--ui02-hover); color: var(--ui02-ink); }
[data-no996-views] .ui02 .ui02-chip-btn { height: 26px; padding: 0 9px; border-radius: 99px; border: 1px solid var(--ui02-line); background: var(--ui02-surface); color: var(--ui02-muted); font-size: 10.5px; font-weight: 600; white-space: nowrap; transition: background .16s ease, border-color .16s ease, color .16s ease; }
[data-no996-views] .ui02 .ui02-chip-btn:hover { border-color: color-mix(in srgb, var(--ui02-accent) 26%, transparent); background: var(--ui02-accent-soft); color: var(--ui02-tone); }
[data-no996-views] .ui02 .ui02-chipbtn { display: inline-flex; align-items: center; gap: 4px; height: 30px; padding: 0 10px; border-radius: 99px; border: 1px solid transparent; background: transparent; color: var(--ui02-muted); font-size: 11.5px; font-weight: 600; white-space: nowrap; transition: background .16s ease, border-color .16s ease, color .16s ease; }
[data-no996-views] .ui02 .ui02-chipbtn:hover { background: var(--ui02-hover); color: var(--ui02-ink); }
[data-no996-views] .ui02 .ui02-chipbtn.is-active { border-color: color-mix(in srgb, var(--ui02-accent) 22%, transparent); background: var(--ui02-accent-soft); color: var(--ui02-tone); }

[data-no996-views] .ui02 .ui02-pill { display: inline-flex; align-items: center; gap: 4px; flex: none; padding: 3px 9px; border-radius: 99px; font-size: 10.5px; font-weight: 700; line-height: 1.5; white-space: nowrap; }
[data-no996-views] .ui02 .ui02-tone-ok { background: var(--ui02-ok-soft); color: var(--ui02-ok); }
[data-no996-views] .ui02 .ui02-tone-warn { background: var(--ui02-warn-soft); color: var(--ui02-warn); }
[data-no996-views] .ui02 .ui02-tone-danger { background: var(--ui02-danger-soft); color: var(--ui02-danger); }
[data-no996-views] .ui02 .ui02-tone-info { background: var(--ui02-info-soft); color: var(--ui02-info); }
[data-no996-views] .ui02 .ui02-tone-neutral { background: var(--ui02-neutral-soft); color: var(--ui02-muted); }
[data-no996-views] .ui02 .ui02-tone-accent { background: var(--ui02-accent-soft); color: var(--ui02-tone); }

[data-no996-views] .ui02 .ui02-hint { display: flex; align-items: flex-start; gap: 6px; margin-top: 2px; padding: 9px 10px; border-radius: 12px; border: 1px solid var(--ui02-line); background: color-mix(in srgb, var(--ui02-surface) 58%, transparent); color: var(--ui02-muted); font-size: 10.5px; line-height: 1.65; }
[data-no996-views] .ui02 .ui02-hint svg { margin-top: 2px; color: var(--ui02-tone); }

[data-no996-views] .ui02 .ui02-ava { display: inline-grid; place-items: center; flex: none; border-radius: 12px; overflow: hidden; background: linear-gradient(145deg, color-mix(in srgb, var(--ui02-ava, #e8783a) 24%, var(--ui02-surface)), color-mix(in srgb, var(--ui02-ava, #e8783a) 9%, var(--ui02-surface-soft))); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui02-ava, #e8783a) 24%, transparent), 0 4px 10px -7px color-mix(in srgb, var(--ui02-ava, #e8783a) 65%, transparent); }
[data-no996-views] .ui02 .ui02-ava svg { display: block; filter: drop-shadow(0 1px 1px rgba(30, 18, 10, .16)); }

/* ---------------------------- 顶栏页签 ---------------------------- */
[data-no996-views] .ui02 .ui02-bar { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; min-width: 0; }
[data-no996-views] .ui02 .ui02-bar-title { display: flex; flex-direction: column; min-width: 0; }
[data-no996-views] .ui02 .ui02-bar-title b { font-size: 14px; font-weight: 700; }
[data-no996-views] .ui02 .ui02-bar-title small { margin-top: 2px; color: var(--ui02-muted); font-size: 11px; }
[data-no996-views] .ui02 .ui02-bar-side { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; min-width: 0; }
[data-no996-views] .ui02 .ui02-tabs { display: inline-flex; align-items: center; gap: 2px; max-width: 100%; padding: 3px; overflow-x: auto; border-radius: 15px; border: 1px solid var(--ui02-line); background: color-mix(in srgb, var(--ui02-surface-soft) 78%, transparent); }
[data-no996-views] .ui02 .ui02-tab { display: inline-flex; align-items: center; justify-content: center; min-height: 32px; padding: 0 13px; border-radius: 11px; color: var(--ui02-muted); font-size: 12.5px; font-weight: 600; white-space: nowrap; transition: background .16s ease, color .16s ease, box-shadow .16s ease; }
[data-no996-views] .ui02 .ui02-tab:hover { background: var(--ui02-hover); color: var(--ui02-ink); }
[data-no996-views] .ui02 .ui02-tab.is-active { color: var(--ui02-tone); font-weight: 700; background: linear-gradient(180deg, var(--ui02-surface), color-mix(in srgb, var(--ui02-accent) 10%, var(--ui02-surface))); box-shadow: 0 6px 14px -10px color-mix(in srgb, var(--ui02-accent) 55%, transparent), 0 0 0 1px color-mix(in srgb, var(--ui02-accent) 22%, transparent); }
[data-no996-views] .ui02 .ui02-segment { display: inline-flex; align-items: center; gap: 2px; padding: 3px; border-radius: 11px; border: 1px solid var(--ui02-line); background: var(--ui02-surface-soft); }
[data-no996-views] .ui02 .ui02-segment button { height: 26px; padding: 0 9px; border: 0; border-radius: 8px; background: transparent; color: var(--ui02-muted); font-size: 11px; font-weight: 600; white-space: nowrap; }
[data-no996-views] .ui02 .ui02-segment button.is-active { background: var(--ui02-surface); color: var(--ui02-tone); box-shadow: 0 4px 10px -8px rgba(24, 35, 52, .45), 0 0 0 1px var(--ui02-line); }
[data-no996-views] .ui02 .ui02-project-pill { display: inline-flex; align-items: center; gap: 7px; padding: 4px 11px 4px 9px; border-radius: 12px; border: 1px solid var(--ui02-line); background: var(--ui02-surface); color: var(--ui02-tone); }
[data-no996-views] .ui02 .ui02-project-pill > span { display: flex; flex-direction: column; line-height: 1.25; }
[data-no996-views] .ui02 .ui02-project-pill small { color: var(--ui02-muted); font-size: 9px; }
[data-no996-views] .ui02 .ui02-project-pill b { color: var(--ui02-ink); font-size: 11.5px; }

/* ---------------------------- 协作图 ---------------------------- */
[data-no996-views] .ui02 .ui02-board-card { min-width: 0; padding: 15px 16px 12px; border-radius: var(--ui02-radius-xl); border: 1px solid var(--ui02-line); background: radial-gradient(80% 90% at 50% 0%, color-mix(in srgb, var(--ui02-accent) 5%, transparent), transparent 62%), linear-gradient(165deg, var(--ui02-surface) 0%, color-mix(in srgb, var(--ui02-surface) 86%, var(--ui02-surface-soft)) 100%); box-shadow: var(--ui02-shadow); }
[data-no996-views] .ui02 .ui02-board-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; padding: 2px 4px 5px; }
[data-no996-views] .ui02 .ui02-board-title { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
[data-no996-views] .ui02 .ui02-board-title b { font-size: 13px; font-weight: 700; }
[data-no996-views] .ui02 .ui02-board-title small { color: var(--ui02-muted); font-size: 10.5px; }
[data-no996-views] .ui02 .ui02-board-actions { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
[data-no996-views] .ui02 .ui02-canvas-scroll { margin: 0 -2px; padding: 2px; overflow-x: auto; overflow-y: hidden; }
[data-no996-views] .ui02 .ui02-board { position: relative; width: 100%; min-width: 740px; height: clamp(440px, 55vh, 540px); margin: 0 auto; }
[data-no996-views] .ui02 .ui02-edges { position: absolute; inset: 0; z-index: 1; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
[data-no996-views] .ui02 .ui02-edge { fill: none; stroke: color-mix(in srgb, var(--ui02-muted) 46%, transparent); stroke-width: 1.5; stroke-linecap: round; transition: stroke .16s ease, stroke-width .16s ease; }
[data-no996-views] .ui02 .ui02-edge.is-return { stroke: var(--ui02-accent); stroke-width: 1.7; stroke-dasharray: 6 5; }
[data-no996-views] .ui02 .ui02-edge.is-active { stroke: color-mix(in srgb, var(--ui02-accent) 76%, var(--ui02-ink)); stroke-width: 2; }
[data-no996-views] .ui02 .ui02-edge.is-return.is-active { stroke: var(--ui02-accent); }
[data-no996-views] .ui02 .ui02-edge-label { fill: var(--ui02-tone); font-size: 12px; font-weight: 700; paint-order: stroke; stroke: var(--ui02-surface); stroke-width: 4px; stroke-linejoin: round; }

[data-no996-views] .ui02 .ui02-node { position: absolute; z-index: 2; display: inline-flex; align-items: center; gap: 8px; padding: 7px 11px; transform: translate(-50%, -50%); border-radius: 15px; border: 1px solid var(--ui02-line); background: color-mix(in srgb, var(--ui02-surface) 94%, #ffffff); color: var(--ui02-ink); white-space: nowrap; box-shadow: 0 8px 18px -14px rgba(24, 35, 52, .4), 0 1px 0 var(--ui02-sheen) inset; transition: transform .16s ease, box-shadow .16s ease, border-color .16s ease, background .16s ease; }
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .ui02 .ui02-node { background: color-mix(in srgb, var(--ui02-surface) 90%, #000000); }
[data-no996-views] .ui02 .ui02-node:hover { z-index: 4; transform: translate(-50%, calc(-50% - 2px)); border-color: color-mix(in srgb, var(--ui02-accent) 35%, var(--ui02-line)); }
[data-no996-views] .ui02 .ui02-node.is-selected { z-index: 5; border-color: color-mix(in srgb, var(--ui02-accent) 72%, transparent); box-shadow: 0 0 0 3px var(--ui02-accent-soft), 0 14px 26px -16px color-mix(in srgb, var(--ui02-accent) 55%, transparent); }
[data-no996-views] .ui02 .ui02-node:focus-visible { z-index: 6; }
[data-no996-views] .ui02 .ui02-node-commander { padding: 8px 16px 8px 9px; border-radius: 999px; border-color: color-mix(in srgb, var(--ui02-accent) 46%, transparent); background: linear-gradient(140deg, color-mix(in srgb, var(--ui02-accent) 12%, var(--ui02-surface)), var(--ui02-surface)); }
[data-no996-views] .ui02 .ui02-node-commander b { color: var(--ui02-tone); font-size: 13.5px; }
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .ui02 .ui02-node-commander { background: linear-gradient(140deg, color-mix(in srgb, var(--ui02-accent) 18%, var(--ui02-surface)), var(--ui02-surface)); }
[data-no996-views] .ui02 .ui02-node-lead { padding: 7px 13px 7px 10px; border-radius: 14px; }
[data-no996-views] .ui02 .ui02-node-role { padding: 6px 12px 6px 8px; border-radius: 16px; }
[data-no996-views] .ui02 .ui02-node-audit { padding: 7px 12px 7px 9px; border-radius: 13px; background: color-mix(in srgb, var(--ui02-accent) 5%, var(--ui02-surface)); }
[data-no996-views] .ui02 .ui02-node-audit .ui02-node-ico.is-audit { color: var(--ui02-accent); }
[data-no996-views] .ui02 .ui02-node-delivery { padding: 8px 15px 8px 10px; border-radius: 999px; border-color: color-mix(in srgb, var(--ui02-accent) 30%, var(--ui02-line)); }
[data-no996-views] .ui02 .ui02-node-delivery .ui02-node-ico.is-delivery { color: var(--ui02-accent); }
[data-no996-views] .ui02 .ui02-node.is-custom { border-style: dashed; border-color: color-mix(in srgb, var(--ui02-info) 48%, var(--ui02-line)); }
[data-no996-views] .ui02 .ui02-node-txt { display: flex; flex-direction: column; align-items: flex-start; min-width: 0; line-height: 1.25; text-align: left; }
[data-no996-views] .ui02 .ui02-node-txt b { font-size: 12.5px; font-weight: 700; }
[data-no996-views] .ui02 .ui02-node-txt small { margin-top: 2px; color: var(--ui02-tone); font-size: 10px; font-weight: 600; }
[data-no996-views] .ui02 .ui02-node-new { position: absolute; top: -8px; right: -6px; padding: 1px 6px; border-radius: 99px; background: var(--ui02-info); color: #ffffff; font-size: 9px; font-style: normal; font-weight: 700; line-height: 1.5; box-shadow: 0 4px 8px -4px rgba(0, 0, 0, .35); }
[data-no996-views] .ui02 .ui02-node-ico { display: inline-grid; place-items: center; width: 28px; height: 28px; flex: none; border-radius: 10px; background: var(--ui02-surface-soft); color: var(--ui02-muted); }
[data-no996-views] .ui02 .ui02-node-ico.is-commander { border-radius: 50%; background: var(--ui02-accent-soft); color: var(--ui02-accent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui02-accent) 22%, transparent); }
[data-no996-views] .ui02 .ui02-node-ico.is-audit { background: var(--ui02-accent-soft); }
[data-no996-views] .ui02 .ui02-node-ico.is-hint { background: var(--ui02-accent-soft); color: var(--ui02-tone); }

[data-no996-views] .ui02 .ui02-legend { display: flex; align-items: center; flex-wrap: wrap; gap: 5px 12px; padding: 7px 4px 0; color: var(--ui02-muted); font-size: 10.5px; line-height: 1.5; }
[data-no996-views] .ui02 .ui02-legend span { display: inline-flex; align-items: center; gap: 5px; }
[data-no996-views] .ui02 .ui02-legend em { margin-left: auto; font-style: normal; opacity: .82; }
[data-no996-views] .ui02 .ui02-lg-dot { display: inline-block; width: 9px; height: 9px; border-radius: 4px; }
[data-no996-views] .ui02 .ui02-lg-dot.is-commander { border-radius: 50%; background: var(--ui02-accent); }
[data-no996-views] .ui02 .ui02-lg-dot.is-lead { background: var(--ui02-muted); }
[data-no996-views] .ui02 .ui02-lg-dot.is-role { background: #5476bd; }
[data-no996-views] .ui02 .ui02-lg-dot.is-audit { background: var(--ui02-accent-soft); border: 1px solid var(--ui02-accent); }
[data-no996-views] .ui02 .ui02-lg-line { display: inline-block; width: 18px; height: 0; border-top: 1.5px solid color-mix(in srgb, var(--ui02-muted) 65%, transparent); }
[data-no996-views] .ui02 .ui02-lg-dash { display: inline-block; width: 18px; height: 0; border-top: 1.5px dashed var(--ui02-accent); }

/* 节点说明与指令草稿 */
[data-no996-views] .ui02 .ui02-inspector { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; padding: 12px 15px; border-radius: var(--ui02-radius-lg); border: 1px solid var(--ui02-line); background: linear-gradient(140deg, color-mix(in srgb, var(--ui02-surface) 92%, var(--ui02-accent-soft)), var(--ui02-surface)); box-shadow: var(--ui02-shadow-soft); }
[data-no996-views] .ui02 .ui02-inspector.is-empty { color: var(--ui02-muted); }
[data-no996-views] .ui02 .ui02-inspector-main { display: flex; align-items: flex-start; gap: 10px; flex: 1 1 320px; min-width: 0; }
[data-no996-views] .ui02 .ui02-inspector-copy { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
[data-no996-views] .ui02 .ui02-inspector-copy b { font-size: 13px; font-weight: 700; }
[data-no996-views] .ui02 .ui02-inspector-copy p { color: var(--ui02-muted); font-size: 11.5px; line-height: 1.65; }
[data-no996-views] .ui02 .ui02-inspector-copy small { color: var(--ui02-muted); font-size: 10.5px; line-height: 1.55; }
[data-no996-views] .ui02 .ui02-inspector-actions { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }

[data-no996-views] .ui02 .ui02-command-bar { display: flex; flex-direction: column; gap: 7px; padding: 13px 16px 12px; border-radius: 22px; border: 1px solid var(--ui02-line-strong); background: linear-gradient(160deg, var(--ui02-surface), color-mix(in srgb, var(--ui02-surface-soft) 62%, var(--ui02-surface))); box-shadow: var(--ui02-shadow-soft); transition: border-color .16s ease, box-shadow .16s ease; }
[data-no996-views] .ui02 .ui02-command-bar:focus-within { border-color: color-mix(in srgb, var(--ui02-accent) 46%, var(--ui02-line-strong)); box-shadow: 0 0 0 3px var(--ui02-accent-soft), var(--ui02-shadow-soft); }
[data-no996-views] .ui02 .ui02-command-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
[data-no996-views] .ui02 .ui02-command-title { color: var(--ui02-muted); font-size: 12px; font-weight: 600; }
[data-no996-views] .ui02 .ui02-command-input { width: 100%; min-height: 46px; padding: 2px; border: 0; outline: none; background: transparent; color: var(--ui02-ink); font-size: 13.5px; line-height: 1.65; resize: vertical; }
[data-no996-views] .ui02 .ui02-command-input::placeholder { color: var(--ui02-muted); opacity: .82; }
[data-no996-views] .ui02 .ui02-command-foot { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
[data-no996-views] .ui02 .ui02-command-chips { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }
[data-no996-views] .ui02 .ui02-command-count { margin-left: auto; color: var(--ui02-muted); font-size: 10.5px; white-space: nowrap; }

/* ---------------------------- 编辑架构 ---------------------------- */
[data-no996-views] .ui02 .ui02-arch-banner { display: flex; align-items: flex-start; gap: 7px; padding: 9px 12px; border-radius: 13px; border: 1px solid color-mix(in srgb, var(--ui02-accent) 20%, transparent); background: var(--ui02-accent-soft); color: var(--ui02-tone); font-size: 11px; line-height: 1.65; }
[data-no996-views] .ui02 .ui02-arch-banner svg { margin-top: 2px; }
[data-no996-views] .ui02 .ui02-arch-grid { display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 14px; align-items: start; }
[data-no996-views] .ui02 .ui02-arch-panel { display: flex; flex-direction: column; gap: 10px; min-width: 0; padding: 15px 15px 16px; border-radius: 22px; border: 1px solid var(--ui02-line); background: linear-gradient(168deg, var(--ui02-surface), color-mix(in srgb, var(--ui02-surface-soft) 72%, var(--ui02-surface))); box-shadow: var(--ui02-shadow-soft); }
[data-no996-views] .ui02 .ui02-panel-section { display: flex; flex-direction: column; gap: 8px; }
[data-no996-views] .ui02 .ui02-panel-section + .ui02-panel-section { padding-top: 11px; border-top: 1px dashed var(--ui02-line); }
[data-no996-views] .ui02 .ui02-panel-section h2 { margin: 0; font-size: 12.5px; font-weight: 700; }
[data-no996-views] .ui02 .ui02-arch-current { display: flex; align-items: center; gap: 9px; }
[data-no996-views] .ui02 .ui02-arch-current > div { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
[data-no996-views] .ui02 .ui02-arch-current b { font-size: 13px; font-weight: 700; overflow-wrap: anywhere; }
[data-no996-views] .ui02 .ui02-panel-note { color: var(--ui02-muted); font-size: 10.5px; line-height: 1.65; }
[data-no996-views] .ui02 .ui02-panel-note.is-fixed { padding: 8px 9px; border-radius: 10px; background: var(--ui02-surface-soft); }
[data-no996-views] .ui02 .ui02-field { display: flex; flex-direction: column; gap: 4px; flex: 1; min-width: 0; }
[data-no996-views] .ui02 .ui02-field > span { color: var(--ui02-muted); font-size: 10.5px; font-weight: 600; }
[data-no996-views] .ui02 .ui02-field input,
[data-no996-views] .ui02 .ui02-field select { width: 100%; height: 34px; padding: 0 9px; border-radius: 10px; border: 1px solid var(--ui02-line-strong); background: var(--ui02-surface); color: var(--ui02-ink); font-size: 12px; outline: none; }
[data-no996-views] .ui02 .ui02-field input:focus,
[data-no996-views] .ui02 .ui02-field select:focus { border-color: color-mix(in srgb, var(--ui02-accent) 52%, var(--ui02-line-strong)); box-shadow: 0 0 0 3px var(--ui02-accent-soft); }
[data-no996-views] .ui02 .ui02-field-row { display: flex; align-items: flex-end; gap: 7px; width: 100%; }
[data-no996-views] .ui02 .ui02-check { display: flex; align-items: center; gap: 6px; color: var(--ui02-muted); font-size: 11px; line-height: 1.5; cursor: pointer; }
[data-no996-views] .ui02 .ui02-check input { width: 14px; height: 14px; margin: 0; accent-color: var(--ui02-accent); }
[data-no996-views] .ui02 .ui02-edge-form { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; }
[data-no996-views] .ui02 .ui02-edge-list { display: flex; flex-direction: column; gap: 4px; max-height: 220px; margin: 0; padding: 0 2px 0 0; overflow-y: auto; list-style: none; }
[data-no996-views] .ui02 .ui02-edge-item { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; padding: 6px 8px; border-radius: 10px; border: 1px solid var(--ui02-line); background: color-mix(in srgb, var(--ui02-surface) 70%, transparent); font-size: 10.5px; }
[data-no996-views] .ui02 .ui02-edge-item.is-return { border-color: color-mix(in srgb, var(--ui02-accent) 30%, transparent); background: color-mix(in srgb, var(--ui02-accent) 6%, var(--ui02-surface)); }
[data-no996-views] .ui02 .ui02-edge-route { display: inline-flex; align-items: center; gap: 4px; flex: 1 1 120px; min-width: 0; }
[data-no996-views] .ui02 .ui02-edge-route b { font-weight: 600; overflow-wrap: anywhere; }
[data-no996-views] .ui02 .ui02-edge-route svg { color: var(--ui02-muted); }
[data-no996-views] .ui02 .ui02-edge-kind { padding: 1px 6px; border-radius: 99px; background: var(--ui02-surface-soft); color: var(--ui02-muted); font-size: 9.5px; font-weight: 700; white-space: nowrap; }
[data-no996-views] .ui02 .ui02-edge-kind.is-return { background: var(--ui02-accent-soft); color: var(--ui02-tone); }
[data-no996-views] .ui02 .ui02-edge-tools { display: inline-flex; align-items: center; gap: 3px; margin-left: auto; }

/* ---------------------------- 3D 空间（离线示例场景） ---------------------------- */
[data-no996-views] .ui02 .ui02-diorama-card { padding: 10px; border-radius: var(--ui02-radius-xl); border: 1px solid var(--ui02-line); background: linear-gradient(160deg, var(--ui02-surface), var(--ui02-surface-soft)); box-shadow: var(--ui02-shadow); }
[data-no996-views] .ui02 .ui02-diorama-wrap { container-type: inline-size; }
[data-no996-views] .ui02 .ui02-diorama { position: relative; isolation: isolate; width: 100%; aspect-ratio: 960 / 560; min-height: 360px; overflow: hidden; border-radius: var(--ui02-radius-lg); background: radial-gradient(90% 70% at 78% 8%, color-mix(in srgb, #ffd9a8 68%, transparent), transparent 64%), radial-gradient(90% 70% at 10% 96%, color-mix(in srgb, #bfe9ee 58%, transparent), transparent 64%), linear-gradient(160deg, #fbf1e4 0%, #eef5f6 58%, #e7eef3 100%); }
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .ui02 .ui02-diorama { background: radial-gradient(80% 70% at 78% 6%, rgba(255, 138, 60, .22), transparent 62%), radial-gradient(80% 70% at 8% 96%, rgba(74, 158, 190, .26), transparent 62%), linear-gradient(160deg, #1c1a1d 0%, #161b21 58%, #12151a 100%); }
[data-no996-views] .ui02 .ui02-scene-sun { position: absolute; top: 9%; right: 11%; width: 58px; height: 58px; border-radius: 50%; background: radial-gradient(circle at 36% 34%, #fff6dc, #ffd27f 62%, #ffb65c); box-shadow: 0 0 0 12px rgba(255, 210, 127, .2), 0 0 48px 18px rgba(255, 196, 110, .35); pointer-events: none; }
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .ui02 .ui02-scene-sun { background: radial-gradient(circle at 36% 34%, #ffd9a8, #ff9a52 64%, #e8702a); box-shadow: 0 0 0 12px rgba(255, 154, 82, .1), 0 0 48px 18px rgba(255, 138, 60, .2); }
[data-no996-views] .ui02 .ui02-cloud { position: absolute; height: 18px; border-radius: 99px; background: rgba(255, 255, 255, .72); pointer-events: none; }
[data-no996-views] .ui02 .ui02-cloud::before,
[data-no996-views] .ui02 .ui02-cloud::after { content: ''; position: absolute; border-radius: 50%; background: inherit; }
[data-no996-views] .ui02 .ui02-cloud::before { top: -13px; left: 14px; width: 28px; height: 28px; }
[data-no996-views] .ui02 .ui02-cloud::after { top: -9px; right: 16px; width: 20px; height: 20px; }
[data-no996-views] .ui02 .ui02-cloud.is-one { top: 13%; left: 9%; width: 84px; }
[data-no996-views] .ui02 .ui02-cloud.is-two { top: 24%; right: 7%; width: 68px; opacity: .72; transform: scale(.86); }
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .ui02 .ui02-cloud { background: rgba(255, 255, 255, .12); }
[data-no996-views] .ui02 .ui02-scene-head { position: absolute; inset: 12px 14px auto 14px; z-index: 3; display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; pointer-events: none; }
[data-no996-views] .ui02 .ui02-scene-chip { display: inline-flex; align-items: center; gap: 6px; padding: 5px 10px; border-radius: 99px; border: 1px solid color-mix(in srgb, var(--ui02-ink) 10%, transparent); background: color-mix(in srgb, var(--ui02-surface) 82%, transparent); color: var(--ui02-ink); font-size: 11.5px; font-weight: 700; backdrop-filter: blur(8px); box-shadow: 0 8px 18px -14px rgba(24, 35, 52, .35); }
[data-no996-views] .ui02 .ui02-iso { position: absolute; inset: 0; display: block; width: 100%; height: 100%; }
[data-no996-views] .ui02 .ui02-iso-shadow { fill: rgba(30, 52, 66, .12); }
[data-no996-views] .ui02 .ui02-iso-side-left { fill: #e6d3bd; }
[data-no996-views] .ui02 .ui02-iso-side-right { fill: #d4bca2; }
[data-no996-views] .ui02 .ui02-iso-top { fill: #fbf4ea; stroke: #e4d2bd; stroke-width: 1.5; }
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .ui02 .ui02-iso-shadow { fill: rgba(0, 0, 0, .42); }
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .ui02 .ui02-iso-side-left { fill: #1d2026; }
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .ui02 .ui02-iso-side-right { fill: #16181d; }
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .ui02 .ui02-iso-top { fill: #2a2d34; stroke: #3d4450; }
[data-no996-views] .ui02 .ui02-iso-tile { fill: none; stroke: rgba(120, 92, 62, .18); stroke-width: 1; }
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .ui02 .ui02-iso-tile { stroke: rgba(255, 255, 255, .07); }
[data-no996-views] .ui02 .ui02-iso-border { fill: none; stroke: rgba(255, 255, 255, .72); stroke-width: 2; opacity: .8; }
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .ui02 .ui02-iso-border { stroke: rgba(255, 255, 255, .08); }
[data-no996-views] .ui02 .ui02-iso-rug { stroke-width: 1.2; }
[data-no996-views] .ui02 .ui02-iso-rug.is-a { fill: rgba(112, 190, 184, .22); stroke: rgba(77, 155, 150, .34); }
[data-no996-views] .ui02 .ui02-iso-rug.is-b { fill: rgba(255, 166, 96, .2); stroke: rgba(235, 128, 55, .36); }
[data-no996-views] .ui02 .ui02-iso-rug.is-c { fill: rgba(142, 165, 214, .2); stroke: rgba(98, 126, 188, .34); }
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .ui02 .ui02-iso-rug.is-a { fill: rgba(84, 190, 178, .12); stroke: rgba(84, 190, 178, .22); }
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .ui02 .ui02-iso-rug.is-b { fill: rgba(255, 166, 96, .1); stroke: rgba(255, 166, 96, .22); }
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .ui02 .ui02-iso-rug.is-c { fill: rgba(142, 165, 214, .1); stroke: rgba(142, 165, 214, .22); }
[data-no996-views] .ui02 .ui02-iso-dais-ring { fill: rgba(255, 140, 70, .1); stroke: rgba(255, 111, 38, .5); stroke-width: 1.5; stroke-dasharray: 7 6; }
[data-no996-views] .ui02 .ui02-iso-dais { fill: #ffe3cb; stroke: #ffb078; stroke-width: 1.4; }
[data-no996-views] .ui02 .ui02-iso-dais-inner { fill: #fff2e5; }
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .ui02 .ui02-iso-dais-ring { fill: rgba(255, 125, 56, .08); stroke: rgba(255, 145, 82, .4); }
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .ui02 .ui02-iso-dais { fill: #4a2c1d; stroke: #b35e2c; }
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .ui02 .ui02-iso-dais-inner { fill: #5b3521; }
[data-no996-views] .ui02 .ui02-iso-desk-shadow,
[data-no996-views] .ui02 .ui02-iso-plant-shadow { fill: rgba(48, 36, 24, .12); }
[data-no996-views] .ui02 .ui02-iso-desk-top { fill: #fffaf4; stroke: #e6d4c2; stroke-width: 1; }
[data-no996-views] .ui02 .ui02-iso-desk-side { fill: #d8c2ab; }
[data-no996-views] .ui02 .ui02-iso-desk-side.is-dark { fill: #c4a98d; }
[data-no996-views] .ui02 .ui02-iso-desk.is-teal .ui02-iso-desk-top { fill: #eef8f5; stroke: #b9dfd5; }
[data-no996-views] .ui02 .ui02-iso-desk.is-teal .ui02-iso-desk-side { fill: #b5d8cf; }
[data-no996-views] .ui02 .ui02-iso-desk.is-teal .ui02-iso-desk-side.is-dark { fill: #94c1b7; }
[data-no996-views] .ui02 .ui02-iso-desk.is-warm .ui02-iso-desk-top { fill: #fff5e8; stroke: #f0cfae; }
[data-no996-views] .ui02 .ui02-iso-desk.is-warm .ui02-iso-desk-side { fill: #eac7a2; }
[data-no996-views] .ui02 .ui02-iso-desk.is-warm .ui02-iso-desk-side.is-dark { fill: #d8ae82; }
[data-no996-views] .ui02 .ui02-iso-desk.is-cool .ui02-iso-desk-top { fill: #eef3fb; stroke: #c3d3ee; }
[data-no996-views] .ui02 .ui02-iso-desk.is-cool .ui02-iso-desk-side { fill: #b9c9e4; }
[data-no996-views] .ui02 .ui02-iso-desk.is-cool .ui02-iso-desk-side.is-dark { fill: #9eb3d5; }
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .ui02 .ui02-iso-desk,
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .ui02 .ui02-iso-plant,
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .ui02 .ui02-iso-sign { filter: brightness(.68) saturate(.82); }
[data-no996-views] .ui02 .ui02-iso-screen { fill: #6f86a8; stroke: #4c6282; stroke-width: .8; }
[data-no996-views] .ui02 .ui02-iso-key { fill: #efe4d6; }
[data-no996-views] .ui02 .ui02-iso-mug { fill: #ff9a62; }
[data-no996-views] .ui02 .ui02-iso-pot { fill: #e8b892; stroke: #c68e65; stroke-width: 1; }
[data-no996-views] .ui02 .ui02-iso-pot-rim { fill: #f4cba9; }
[data-no996-views] .ui02 .ui02-iso-leaf { fill: #7fbf9b; }
[data-no996-views] .ui02 .ui02-iso-leaf.is-deep { fill: #5aa985; }
[data-no996-views] .ui02 .ui02-iso-board-top { fill: #fff7ee; stroke: #e6cfb8; }
[data-no996-views] .ui02 .ui02-iso-board-side { fill: #dfc5ab; }
[data-no996-views] .ui02 .ui02-iso-board-side.is-dark { fill: #c9aa8c; }

[data-no996-views] .ui02 .ui02-seat { position: absolute; z-index: 2; display: inline-flex; align-items: center; gap: 6px; width: 114px; padding: 5px 8px 5px 6px; transform: translate(-50%, -50%); border-radius: 14px; border: 1px solid color-mix(in srgb, var(--ui02-ink) 11%, transparent); background: color-mix(in srgb, var(--ui02-surface) 92%, transparent); color: var(--ui02-ink); text-align: left; backdrop-filter: blur(6px); box-shadow: 0 10px 20px -16px rgba(24, 35, 52, .45), 0 1px 0 var(--ui02-sheen) inset; transition: transform .16s ease, border-color .16s ease, box-shadow .16s ease, background .16s ease; }
[data-no996-views] .ui02 .ui02-seat:hover { z-index: 4; transform: translate(-50%, calc(-50% - 2px)); border-color: color-mix(in srgb, var(--ui02-accent) 40%, transparent); }
[data-no996-views] .ui02 .ui02-seat.is-selected { z-index: 5; border-color: color-mix(in srgb, var(--ui02-accent) 72%, transparent); background: color-mix(in srgb, var(--ui02-accent) 10%, var(--ui02-surface)); box-shadow: 0 0 0 3px var(--ui02-accent-soft), 0 12px 24px -14px color-mix(in srgb, var(--ui02-accent) 55%, transparent); }
[data-no996-views] .ui02 .ui02-seat[data-ui02-seat="lead"] { width: 128px; border-color: color-mix(in srgb, var(--ui02-accent) 40%, transparent); background: linear-gradient(140deg, color-mix(in srgb, var(--ui02-accent) 16%, var(--ui02-surface)), var(--ui02-surface)); }
[data-no996-views] .ui02 .ui02-seat-copy { display: flex; flex-direction: column; min-width: 0; line-height: 1.3; }
[data-no996-views] .ui02 .ui02-seat-copy b { font-size: 10.5px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
[data-no996-views] .ui02 .ui02-seat-copy small { color: var(--ui02-muted); font-size: 9.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
[data-no996-views] .ui02 .ui02-scene-foot { position: absolute; left: 14px; bottom: 10px; z-index: 3; display: inline-flex; align-items: center; gap: 5px; padding: 4px 9px; border-radius: 99px; background: color-mix(in srgb, var(--ui02-surface) 78%, transparent); color: var(--ui02-muted); font-size: 10px; backdrop-filter: blur(6px); }
[data-no996-views] .ui02 .ui02-space-list-card { padding: 20px 22px; border-radius: var(--ui02-radius-xl); border: 1px solid var(--ui02-line); background: linear-gradient(160deg, var(--ui02-surface), var(--ui02-surface-soft)); box-shadow: var(--ui02-shadow); }
[data-no996-views] .ui02 .ui02-seat-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 8px; margin-top: 14px; }
[data-no996-views] .ui02 .ui02-seat-detail { display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; padding: 14px 18px; border-radius: 20px; border: 1px solid var(--ui02-line); background: linear-gradient(150deg, var(--ui02-surface), var(--ui02-surface-soft)); box-shadow: var(--ui02-shadow-soft); }
[data-no996-views] .ui02 .ui02-seat-detail-main { display: flex; align-items: center; gap: 11px; min-width: 0; }
[data-no996-views] .ui02 .ui02-seat-detail-main > div { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
[data-no996-views] .ui02 .ui02-seat-detail-main b { font-size: 14px; font-weight: 700; }
[data-no996-views] .ui02 .ui02-seat-detail-main p { color: var(--ui02-muted); font-size: 11.5px; line-height: 1.6; }
[data-no996-views] .ui02 .ui02-seat-detail-actions { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }

@container (max-width: 760px) {
  [data-no996-views] .ui02 .ui02-seat { width: auto; gap: 0; padding: 3px; border-radius: 12px; }
  [data-no996-views] .ui02 .ui02-seat[data-ui02-seat="lead"] { width: auto; }
  [data-no996-views] .ui02 .ui02-seat-copy { display: none; }
  [data-no996-views] .ui02 .ui02-scene-foot { display: none; }
}

/* ---------------------------- 团队沟通 ---------------------------- */
[data-no996-views] .ui02 .ui02-group-card { padding: 10px; border-radius: var(--ui02-radius-xl); border: 1px solid var(--ui02-line); background: linear-gradient(160deg, color-mix(in srgb, var(--ui02-surface) 96%, transparent), var(--ui02-surface-soft)); box-shadow: var(--ui02-shadow); }
[data-no996-views] .ui02 .ui02-group-layout { display: grid; grid-template-columns: var(--ui02-group-side, 256px) minmax(0, 1fr); gap: 10px; align-items: stretch; height: clamp(460px, calc(100dvh - 326px), 720px); min-height: 440px; transition: grid-template-column .18s ease; }
[data-no996-views] .ui02 .ui02-group-layout.is-dragging { cursor: col-resize; user-select: none; transition: none; }
[data-no996-views] .ui02 .ui02-channels { position: relative; display: flex; flex-direction: column; min-width: 0; min-height: 0; padding: 12px 8px 10px; border-radius: var(--ui02-radius-lg); border: 1px solid var(--ui02-line); background: color-mix(in srgb, var(--ui02-surface-soft) 78%, transparent); }
[data-no996-views] .ui02 .ui02-channels-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 6px; flex: none; padding: 2px 6px 8px; }
[data-no996-views] .ui02 .ui02-channels-title { display: flex; flex-direction: column; min-width: 0; line-height: 1.35; }
[data-no996-views] .ui02 .ui02-channels-title b { font-size: 13px; font-weight: 700; }
[data-no996-views] .ui02 .ui02-channels-title small { color: var(--ui02-muted); font-size: 10.5px; }
[data-no996-views] .ui02 .ui02-channel-list { display: flex; flex: 1; flex-direction: column; gap: 3px; min-height: 0; padding: 2px; overflow-y: auto; }
[data-no996-views] .ui02 .ui02-channel { position: relative; display: flex; align-items: center; gap: 9px; width: 100%; padding: 7px 8px; border: 1px solid transparent; border-radius: 14px; background: transparent; text-align: left; transition: background .16s ease, border-color .16s ease; }
[data-no996-views] .ui02 .ui02-channel:hover { background: var(--ui02-hover); }
[data-no996-views] .ui02 .ui02-channel.is-active { border-color: color-mix(in srgb, var(--ui02-accent) 18%, transparent); background: linear-gradient(120deg, var(--ui02-accent-soft), color-mix(in srgb, var(--ui02-accent) 4%, var(--ui02-surface))); box-shadow: 0 8px 18px -16px color-mix(in srgb, var(--ui02-accent) 65%, transparent); }
[data-no996-views] .ui02 .ui02-channel.is-active::before { content: ''; position: absolute; top: 10px; bottom: 10px; left: -1px; width: 3px; border-radius: 99px; background: var(--ui02-accent); }
[data-no996-views] .ui02 .ui02-channel.is-compact { justify-content: center; padding: 7px 4px; }
[data-no996-views] .ui02 .ui02-channel-copy { display: flex; flex: 1; flex-direction: column; min-width: 0; line-height: 1.3; }
[data-no996-views] .ui02 .ui02-channel-copy b { font-size: 12.5px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
[data-no996-views] .ui02 .ui02-channel-copy small { color: var(--ui02-muted); font-size: 10.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
[data-no996-views] .ui02 .ui02-channel.is-active .ui02-channel-copy b { color: var(--ui02-tone); font-weight: 700; }
[data-no996-views] .ui02 .ui02-channel-count { display: inline-grid; place-items: center; min-width: 20px; height: 20px; padding: 0 5px; border-radius: 99px; background: var(--ui02-accent); color: #ffffff; font-size: 10px; font-weight: 800; }
[data-no996-views] .ui02 .ui02-group-ava { display: inline-grid; place-items: center; flex: none; width: 34px; height: 34px; border-radius: 12px; color: #ffffff; background: linear-gradient(145deg, color-mix(in srgb, var(--ui02-accent) 78%, #ffb066), var(--ui02-accent)); box-shadow: 0 8px 16px -10px color-mix(in srgb, var(--ui02-accent) 72%, transparent), inset 0 1px 0 rgba(255, 255, 255, .32); }
[data-no996-views] .ui02 .ui02-group-ava.is-large { width: 38px; height: 38px; border-radius: 13px; }
[data-no996-views] .ui02 .ui02-channels-foot { display: grid; grid-template-columns: auto 1fr; gap: 5px 6px; flex: none; margin-top: 6px; padding: 8px 6px 2px; border-top: 1px dashed var(--ui02-line); color: var(--ui02-muted); font-size: 10.5px; line-height: 1.5; }
[data-no996-views] .ui02 .ui02-channels-foot svg { margin-top: 2px; }
[data-no996-views] .ui02 .ui02-channels-foot small { grid-column: 1 / -1; opacity: .82; }
[data-no996-views] .ui02 .ui02-group-layout.is-collapsed .ui02-channels-head { justify-content: center; padding: 2px 0 8px; }
[data-no996-views] .ui02 .ui02-group-layout.is-collapsed .ui02-channels-title { display: none; }
[data-no996-views] .ui02 .ui02-group-layout.is-collapsed .ui02-channel { justify-content: center; padding: 7px 0; }
[data-no996-views] .ui02 .ui02-group-layout.is-collapsed .ui02-channels-foot { display: flex; justify-content: center; padding: 8px 2px 2px; }
[data-no996-views] .ui02 .ui02-group-layout.is-collapsed .ui02-channels-foot span,
[data-no996-views] .ui02 .ui02-group-layout.is-collapsed .ui02-channels-foot small { display: none; }
[data-no996-views] .ui02 .ui02-channels-resizer { position: absolute; top: 12px; right: -6px; bottom: 12px; z-index: 3; display: grid; place-items: center; width: 12px; cursor: col-resize; touch-action: none; border-radius: 8px; }
[data-no996-views] .ui02 .ui02-resizer-grip { width: 3px; height: 30px; border-radius: 99px; background: color-mix(in srgb, var(--ui02-ink) 16%, transparent); transition: height .15s ease, background .15s ease; }
[data-no996-views] .ui02 .ui02-channels-resizer:hover .ui02-resizer-grip,
[data-no996-views] .ui02 .ui02-channels-resizer:focus-visible .ui02-resizer-grip,
[data-no996-views] .ui02 .ui02-group-layout.is-dragging .ui02-resizer-grip { height: 46px; background: var(--ui02-accent); }
[data-no996-views] .ui02 .ui02-group-layout.is-collapsed .ui02-channels-resizer { display: none; }

[data-no996-views] .ui02 .ui02-chat { display: flex; flex-direction: column; min-width: 0; min-height: 0; overflow: hidden; border-radius: var(--ui02-radius-lg); border: 1px solid var(--ui02-line); background: var(--ui02-surface); }
[data-no996-views] .ui02 .ui02-chat-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex: none; flex-wrap: wrap; padding: 12px 14px 10px; border-bottom: 1px solid var(--ui02-line); background: color-mix(in srgb, var(--ui02-surface) 86%, var(--ui02-surface-soft)); }
[data-no996-views] .ui02 .ui02-chat-title { display: flex; align-items: center; gap: 9px; min-width: 0; }
[data-no996-views] .ui02 .ui02-chat-title > div { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
[data-no996-views] .ui02 .ui02-chat-name { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
[data-no996-views] .ui02 .ui02-chat-name b { font-size: 13.5px; font-weight: 700; }
[data-no996-views] .ui02 .ui02-chat-title small { color: var(--ui02-muted); font-size: 10.5px; overflow-wrap: anywhere; }
[data-no996-views] .ui02 .ui02-chat-tools { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }
[data-no996-views] .ui02 .ui02-flow-strip { display: flex; flex: none; flex-direction: column; gap: 6px; padding: 9px 14px; border-bottom: 1px solid var(--ui02-line); background: color-mix(in srgb, var(--ui02-accent) 5%, var(--ui02-surface)); }
[data-no996-views] .ui02 .ui02-flow-strip > b { color: var(--ui02-tone); font-size: 10.5px; letter-spacing: .03em; }
[data-no996-views] .ui02 .ui02-flow-strip ol { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 0; padding: 0; list-style: none; }
[data-no996-views] .ui02 .ui02-flow-strip li { display: inline-flex; align-items: center; gap: 5px; color: var(--ui02-muted); font-size: 11px; }
[data-no996-views] .ui02 .ui02-flow-strip li:not(:last-child)::after { content: '→'; margin-left: 4px; opacity: .55; }
[data-no996-views] .ui02 .ui02-flow-strip li i { display: inline-grid; place-items: center; width: 17px; height: 17px; border-radius: 50%; background: var(--ui02-accent-soft); color: var(--ui02-tone); font-size: 9.5px; font-style: normal; font-weight: 800; }

[data-no996-views] .ui02 .ui02-feed { display: flex; flex: 1; flex-direction: column; gap: 13px; min-height: 0; padding: 14px 16px 8px; overflow-y: auto; background: radial-gradient(120% 70% at 100% 0%, color-mix(in srgb, var(--ui02-accent) 4%, transparent), transparent 62%); scroll-behavior: smooth; }
[data-no996-views] .ui02 .ui02-feed-empty { display: flex; flex-direction: column; align-items: center; gap: 5px; margin: auto; padding: 24px 16px; color: var(--ui02-muted); text-align: center; }
[data-no996-views] .ui02 .ui02-feed-empty b { color: var(--ui02-ink); font-size: 13px; }
[data-no996-views] .ui02 .ui02-feed-empty p { max-width: 300px; font-size: 11.5px; line-height: 1.65; }
[data-no996-views] .ui02 .ui02-msg { display: flex; align-items: flex-start; gap: 9px; max-width: 100%; }
[data-no996-views] .ui02 .ui02-msg.is-mine { flex-direction: row-reverse; }
[data-no996-views] .ui02 .ui02-msg-body { display: flex; flex-direction: column; align-items: flex-start; gap: 5px; min-width: 0; max-width: min(86%, 620px); }
[data-no996-views] .ui02 .ui02-msg.is-mine .ui02-msg-body { align-items: flex-end; }
[data-no996-views] .ui02 .ui02-msg-head { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 8px; color: var(--ui02-muted); font-size: 11px; }
[data-no996-views] .ui02 .ui02-route { display: inline-flex; align-items: center; flex-wrap: wrap; gap: 4px; }
[data-no996-views] .ui02 .ui02-route b { color: var(--ui02-ink); font-size: 11.5px; font-weight: 700; }
[data-no996-views] .ui02 .ui02-route b.ui02-route-to { color: var(--ui02-tone); }
[data-no996-views] .ui02 .ui02-route small { color: var(--ui02-muted); font-size: 10.5px; }
[data-no996-views] .ui02 .ui02-route svg { margin: 0 1px; color: var(--ui02-muted); opacity: .8; }
[data-no996-views] .ui02 .ui02-msg-head time { color: var(--ui02-muted); font-size: 10px; opacity: .82; }
[data-no996-views] .ui02 .ui02-bubble { padding: 9px 12px; border-radius: 4px 14px 14px 14px; border: 1px solid var(--ui02-line); background: var(--ui02-surface-soft); color: var(--ui02-ink); font-size: 12.5px; line-height: 1.65; overflow-wrap: anywhere; }
[data-no996-views] .ui02 .ui02-msg.is-mine .ui02-bubble { border-radius: 14px 4px 14px 14px; border-color: color-mix(in srgb, var(--ui02-accent) 24%, transparent); background: color-mix(in srgb, var(--ui02-accent) 8%, var(--ui02-surface)); }
[data-no996-views] .ui02 .ui02-file { display: inline-flex; align-items: center; gap: 7px; max-width: 100%; padding: 7px 10px; border-radius: 12px; border: 1px solid var(--ui02-line); background: var(--ui02-surface); color: var(--ui02-ink); text-align: left; transition: border-color .16s ease, background .16s ease; }
[data-no996-views] .ui02 .ui02-file:hover { border-color: color-mix(in srgb, var(--ui02-accent) 32%, transparent); background: var(--ui02-accent-soft); }
[data-no996-views] .ui02 .ui02-file > svg:first-child { color: var(--ui02-tone); }
[data-no996-views] .ui02 .ui02-file span { display: flex; flex-direction: column; min-width: 0; line-height: 1.35; }
[data-no996-views] .ui02 .ui02-file b { font-size: 11.5px; font-weight: 600; overflow-wrap: anywhere; }
[data-no996-views] .ui02 .ui02-file small { color: var(--ui02-muted); font-size: 10px; }
[data-no996-views] .ui02 .ui02-file > svg:last-child { color: var(--ui02-muted); opacity: .7; }

[data-no996-views] .ui02 .ui02-dock { display: flex; flex: none; flex-direction: column; gap: 6px; padding: 10px 12px 9px; border-top: 1px solid var(--ui02-line); background: color-mix(in srgb, var(--ui02-surface) 92%, var(--ui02-surface-soft)); }
[data-no996-views] .ui02 .ui02-composer { display: flex; flex-direction: column; gap: 7px; padding: 9px 10px 8px; border-radius: 16px; border: 1px solid var(--ui02-line-strong); background: var(--ui02-surface); box-shadow: 0 10px 22px -20px rgba(24, 35, 52, .4); transition: border-color .16s ease, box-shadow .16s ease; }
[data-no996-views] .ui02 .ui02-composer:focus-within { border-color: color-mix(in srgb, var(--ui02-accent) 46%, var(--ui02-line-strong)); box-shadow: 0 0 0 3px var(--ui02-accent-soft); }
[data-no996-views] .ui02 .ui02-composer-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
[data-no996-views] .ui02 .ui02-sendto { color: var(--ui02-muted); font-size: 11px; white-space: nowrap; }
[data-no996-views] .ui02 .ui02-sendto b { color: var(--ui02-tone); font-weight: 700; }
[data-no996-views] .ui02 .ui02-mentions { display: flex; flex: 1; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 4px; min-width: 0; }
[data-no996-views] .ui02 .ui02-mention { padding: 3px 7px; border: 0; border-radius: 99px; background: var(--ui02-surface-soft); color: var(--ui02-muted); font-size: 10px; font-weight: 600; white-space: nowrap; }
[data-no996-views] .ui02 .ui02-mention:hover { background: var(--ui02-accent-soft); color: var(--ui02-tone); }
[data-no996-views] .ui02 .ui02-composer-row { display: flex; align-items: flex-end; gap: 7px; }
[data-no996-views] .ui02 .ui02-composer-row textarea { flex: 1; min-width: 0; min-height: 36px; max-height: 108px; padding: 8px 4px; border: 0; outline: none; background: transparent; color: var(--ui02-ink); font-size: 12.5px; line-height: 1.55; resize: none; }
[data-no996-views] .ui02 .ui02-composer-row textarea::placeholder { color: var(--ui02-muted); opacity: .82; }
[data-no996-views] .ui02 .ui02-attach-btn { display: inline-grid; place-items: center; flex: none; width: 34px; height: 34px; padding: 0; border-radius: 11px; border: 1px solid var(--ui02-line); background: var(--ui02-surface-soft); color: var(--ui02-muted); transition: background .16s ease, border-color .16s ease, color .16s ease; }
[data-no996-views] .ui02 .ui02-attach-btn:hover,
[data-no996-views] .ui02 .ui02-attach-btn.is-on { border-color: color-mix(in srgb, var(--ui02-accent) 26%, transparent); background: var(--ui02-accent-soft); color: var(--ui02-tone); }
[data-no996-views] .ui02 .ui02-send-btn { display: inline-flex; align-items: center; justify-content: center; flex: none; gap: 5px; height: 34px; padding: 0 13px; border: 0; border-radius: 11px; background: linear-gradient(135deg, color-mix(in srgb, var(--ui02-accent) 84%, #ffb066), var(--ui02-accent)); color: #ffffff; font-size: 12px; font-weight: 700; box-shadow: 0 10px 18px -12px color-mix(in srgb, var(--ui02-accent) 72%, transparent); transition: transform .16s ease, filter .16s ease; }
[data-no996-views] .ui02 .ui02-send-btn:hover { filter: brightness(1.04); transform: translateY(-1px); }
[data-no996-views] .ui02 .ui02-draft-attach { display: flex; align-items: center; justify-content: space-between; gap: 6px; padding-top: 6px; border-top: 1px dashed var(--ui02-line); }
[data-no996-views] .ui02 .ui02-attach-chip { display: inline-flex; align-items: center; gap: 6px; min-width: 0; padding: 4px 8px; border-radius: 9px; background: var(--ui02-accent-soft); color: var(--ui02-tone); font-size: 11px; font-weight: 600; }
[data-no996-views] .ui02 .ui02-attach-chip span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
[data-no996-views] .ui02 .ui02-attach-chip small { color: var(--ui02-muted); font-size: 10px; font-weight: 500; white-space: nowrap; }
[data-no996-views] .ui02 .ui02-group-note { display: flex; align-items: flex-start; gap: 5px; color: var(--ui02-muted); font-size: 10.5px; line-height: 1.55; }
[data-no996-views] .ui02 .ui02-group-note svg { margin-top: 2px; }

/* ---------------------------- 列表 + 详情页 ---------------------------- */
[data-no996-views] .ui02 .ui02-library { display: grid; grid-template-columns: minmax(0, 1.55fr) minmax(250px, .86fr); gap: 14px; align-items: start; }
[data-no996-views] .ui02 .ui02-list-card { display: flex; flex-direction: column; min-width: 0; min-height: 520px; padding: 20px 22px; border-radius: var(--ui02-radius-xl); border: 1px solid var(--ui02-line); background: linear-gradient(158deg, var(--ui02-surface) 0%, color-mix(in srgb, var(--ui02-surface) 86%, var(--ui02-surface-soft)) 100%); box-shadow: var(--ui02-shadow); }
[data-no996-views] .ui02 .ui02-list-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 14px; }
[data-no996-views] .ui02 .ui02-list-head h2 { margin: 0 0 4px; color: var(--ui02-ink); font-size: clamp(19px, 1.6vw, 24px); font-weight: 750; letter-spacing: -.02em; line-height: 1.25; }
[data-no996-views] .ui02 .ui02-list-head p { max-width: 560px; color: var(--ui02-muted); font-size: 12px; line-height: 1.7; }
[data-no996-views] .ui02 .ui02-list-action { flex: none; }
[data-no996-views] .ui02 .ui02-list-foot { display: flex; align-items: flex-start; gap: 5px; margin-top: auto; padding-top: 14px; color: var(--ui02-muted); font-size: 10.5px; line-height: 1.6; }
[data-no996-views] .ui02 .ui02-list-foot svg { margin-top: 2px; }

[data-no996-views] .ui02 .ui02-row-list { display: flex; flex-direction: column; gap: 7px; }
[data-no996-views] .ui02 .ui02-row { position: relative; display: flex; align-items: center; gap: 11px; width: 100%; min-width: 0; padding: 10px 12px; border-radius: 16px; border: 1px solid var(--ui02-line); background: color-mix(in srgb, var(--ui02-surface) 74%, transparent); color: var(--ui02-ink); text-align: left; transition: background .16s ease, border-color .16s ease, box-shadow .16s ease, transform .16s ease; }
[data-no996-views] .ui02 .ui02-row:hover { border-color: color-mix(in srgb, var(--ui02-accent) 26%, var(--ui02-line)); background: color-mix(in srgb, var(--ui02-accent) 4%, var(--ui02-surface)); transform: translateY(-1px); }
[data-no996-views] .ui02 .ui02-row.is-selected { border-color: color-mix(in srgb, var(--ui02-accent) 32%, transparent); background: linear-gradient(120deg, color-mix(in srgb, var(--ui02-accent) 11%, var(--ui02-surface)), color-mix(in srgb, var(--ui02-accent) 4%, var(--ui02-surface))); box-shadow: 0 10px 22px -20px color-mix(in srgb, var(--ui02-accent) 70%, transparent); }
[data-no996-views] .ui02 .ui02-row.is-selected::before { content: ''; position: absolute; top: 12px; bottom: 12px; left: -1px; width: 3px; border-radius: 99px; background: var(--ui02-accent); }
[data-no996-views] .ui02 .ui02-row-lead { display: inline-flex; align-items: center; justify-content: center; flex: none; }
[data-no996-views] .ui02 .ui02-row-ico { display: inline-grid; place-items: center; width: 40px; height: 40px; border-radius: 13px; background: var(--ui02-accent-soft); color: var(--ui02-tone); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui02-accent) 18%, transparent); }
[data-no996-views] .ui02 .ui02-row-copy { display: flex; flex: 1; flex-direction: column; gap: 2px; min-width: 0; line-height: 1.4; }
[data-no996-views] .ui02 .ui02-row-copy b { font-size: 13px; font-weight: 700; overflow-wrap: anywhere; }
[data-no996-views] .ui02 .ui02-row.is-selected .ui02-row-copy b { color: var(--ui02-tone); }
[data-no996-views] .ui02 .ui02-row-copy small { color: var(--ui02-muted); font-size: 11px; overflow-wrap: anywhere; }
[data-no996-views] .ui02 .ui02-row-arrow { flex: none; color: var(--ui02-muted); opacity: .55; }
[data-no996-views] .ui02 .ui02-row.is-selected .ui02-row-arrow { color: var(--ui02-tone); opacity: .9; }

[data-no996-views] .ui02 .ui02-detail-card { display: flex; flex-direction: column; gap: 11px; min-width: 0; padding: 18px 18px 20px; border-radius: 22px; border: 1px solid var(--ui02-line); background: linear-gradient(168deg, color-mix(in srgb, var(--ui02-surface-soft) 76%, var(--ui02-surface)), color-mix(in srgb, var(--ui02-surface-soft) 92%, var(--ui02-accent) 4%)); box-shadow: var(--ui02-shadow-soft); }
[data-no996-views] .ui02 .ui02-detail-card > h3 { font-size: 14px; font-weight: 750; letter-spacing: -.01em; }
[data-no996-views] .ui02 .ui02-detail-status { display: flex; flex-wrap: wrap; gap: 6px; }
[data-no996-views] .ui02 .ui02-meta { display: flex; flex-direction: column; gap: 9px; margin: 0; padding: 0; }
[data-no996-views] .ui02 .ui02-meta-row { display: flex; flex-direction: column; gap: 2px; }
[data-no996-views] .ui02 .ui02-meta-row dt { color: var(--ui02-muted); font-size: 10.5px; letter-spacing: .03em; }
[data-no996-views] .ui02 .ui02-meta-row dd { margin: 0; color: var(--ui02-ink); font-size: 12px; line-height: 1.65; overflow-wrap: anywhere; }
[data-no996-views] .ui02 .ui02-meta-row dd b { font-weight: 700; }
[data-no996-views] .ui02 .ui02-detail-block { display: flex; flex-direction: column; gap: 5px; padding-top: 10px; border-top: 1px dashed var(--ui02-line); }
[data-no996-views] .ui02 .ui02-detail-block h4 { margin: 0; color: var(--ui02-ink); font-size: 11.5px; font-weight: 700; }
[data-no996-views] .ui02 .ui02-bullets { display: flex; flex-direction: column; gap: 4px; margin: 0; padding-left: 16px; color: var(--ui02-muted); font-size: 11.5px; line-height: 1.6; }
[data-no996-views] .ui02 .ui02-bullets li::marker { color: var(--ui02-accent); }
[data-no996-views] .ui02 .ui02-detail-actions { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 3px; }

/* 审核摘录与阶段进度 */
[data-no996-views] .ui02 .ui02-review-passage { display: flex; flex-direction: column; gap: 7px; margin-bottom: 13px; padding: 12px 14px; border-radius: 16px; border: 1px solid var(--ui02-line); background: linear-gradient(140deg, color-mix(in srgb, var(--ui02-accent) 5%, var(--ui02-surface)), var(--ui02-surface)); }
[data-no996-views] .ui02 .ui02-review-passage-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
[data-no996-views] .ui02 .ui02-review-passage-head small { color: var(--ui02-muted); font-size: 10px; }
[data-no996-views] .ui02 .ui02-review-passage p { color: var(--ui02-ink); font-size: 14px; line-height: 1.85; }
[data-no996-views] .ui02 .ui02-review-passage mark { padding: 1px 4px; border-radius: 6px; background: color-mix(in srgb, var(--ui02-accent) 20%, transparent); color: var(--ui02-tone); font-weight: 700; }
[data-no996-views] .ui02 .ui02-review-passage-note { color: var(--ui02-muted); font-size: 10px; line-height: 1.55; }
[data-no996-views] .ui02 .ui02-review-note,
[data-no996-views] .ui02 .ui02-review-suggestion { color: var(--ui02-ink); font-size: 11.5px; line-height: 1.7; overflow-wrap: anywhere; }
[data-no996-views] .ui02 .ui02-review-suggestion { padding: 8px 10px; border-radius: 11px; background: var(--ui02-accent-soft); color: var(--ui02-tone); }
[data-no996-views] .ui02 .ui02-history { display: flex; flex-direction: column; gap: 4px; margin: 0; padding-left: 16px; color: var(--ui02-muted); font-size: 10.5px; line-height: 1.6; }
[data-no996-views] .ui02 .ui02-steps { display: flex; flex-direction: column; gap: 7px; margin: 2px 0 0; padding: 0; list-style: none; }
[data-no996-views] .ui02 .ui02-steps li { display: flex; align-items: center; gap: 7px; color: var(--ui02-muted); font-size: 11.5px; }
[data-no996-views] .ui02 .ui02-steps li i { display: inline-grid; place-items: center; flex: none; width: 20px; height: 20px; border-radius: 50%; border: 1px solid var(--ui02-line-strong); background: var(--ui02-surface); color: var(--ui02-muted); font-size: 10px; font-style: normal; font-weight: 700; }
[data-no996-views] .ui02 .ui02-steps li span { color: var(--ui02-ink); font-weight: 600; }
[data-no996-views] .ui02 .ui02-steps li small { margin-left: auto; font-size: 10px; white-space: nowrap; }
[data-no996-views] .ui02 .ui02-steps li.is-done i { border-color: transparent; background: var(--ui02-ok-soft); color: var(--ui02-ok); }
[data-no996-views] .ui02 .ui02-steps li.is-done small { color: var(--ui02-ok); }
[data-no996-views] .ui02 .ui02-steps li.is-active i { border-color: transparent; background: var(--ui02-accent); color: #ffffff; box-shadow: 0 0 0 3px var(--ui02-accent-soft); }
[data-no996-views] .ui02 .ui02-steps li.is-active small { color: var(--ui02-tone); }

/* ---------------------------- 响应式与减少动效 ---------------------------- */
@media (max-width: 1180px) {
  [data-no996-views] .ui02 .ui02-library { grid-template-columns: minmax(0, 1.35fr) minmax(232px, .85fr); }
  [data-no996-views] .ui02 .ui02-arch-grid { grid-template-columns: minmax(0, 1fr) 272px; }
}
@media (max-width: 1020px) {
  [data-no996-views] .ui02 .ui02-library { grid-template-columns: 1fr; }
  [data-no996-views] .ui02 .ui02-list-card { min-height: 0; }
  [data-no996-views] .ui02 .ui02-arch-grid { grid-template-columns: 1fr; }
}
@media (max-width: 900px) {
  [data-no996-views] .ui02 .ui02-group-layout { display: flex; flex-direction: column; height: auto; min-height: 0; }
  [data-no996-views] .ui02 .ui02-channels { flex: none; padding: 8px; }
  [data-no996-views] .ui02 .ui02-channels-head { align-items: center; }
  [data-no996-views] .ui02 .ui02-channel-list { flex-direction: row; gap: 4px; overflow-x: auto; overflow-y: hidden; }
  [data-no996-views] .ui02 .ui02-channel { flex: none; width: auto; }
  [data-no996-views] .ui02 .ui02-channel-copy small { display: none; }
  [data-no996-views] .ui02 .ui02-channels-foot,
  [data-no996-views] .ui02 .ui02-channels-resizer { display: none; }
  [data-no996-views] .ui02 .ui02-chat { height: clamp(440px, 68dvh, 640px); }
  [data-no996-views] .ui02 .ui02-mentions { flex-wrap: nowrap; justify-content: flex-start; padding-bottom: 2px; overflow-x: auto; }
}
@media (max-width: 720px) {
  [data-no996-views] .ui02 .ui02-list-card,
  [data-no996-views] .ui02 .ui02-detail-card,
  [data-no996-views] .ui02 .ui02-board-card { padding: 14px; border-radius: 20px; }
  [data-no996-views] .ui02 .ui02-bar-side { width: 100%; justify-content: flex-start; }
  [data-no996-views] .ui02 .ui02-legend em { width: 100%; margin-left: 0; }
  [data-no996-views] .ui02 .ui02-list-head h2 { font-size: 19px; }
  [data-no996-views] .ui02 .ui02-command-count { margin-left: 0; }
  [data-no996-views] .ui02 .ui02-seat-detail { padding: 12px 14px; }
  [data-no996-views] .ui02 .ui02-steps li small { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  [data-no996-views] .ui02 *,
  [data-no996-views] .ui02 *::before,
  [data-no996-views] .ui02 *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; scroll-behavior: auto !important; }
}

/* UI-05 · 内容创作与社媒九视图。全部选择器限定在 .ui05 根作用域，复用语义令牌。 */

[data-no996-views] .ui05,
[data-no996-views] .ui05 *,
[data-no996-views] .ui05 *::before,
[data-no996-views] .ui05 *::after { box-sizing: border-box; }

[data-no996-views] .ui05 {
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

  container: ui05-root / inline-size;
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

[data-no996-views] .ui05 h2,
[data-no996-views] .ui05 h3,
[data-no996-views] .ui05 h4,
[data-no996-views] .ui05 p,
[data-no996-views] .ui05 ul,
[data-no996-views] .ui05 ol,
[data-no996-views] .ui05 dl,
[data-no996-views] .ui05 dd,
[data-no996-views] .ui05 blockquote { margin: 0; }

[data-no996-views] .ui05 button,
[data-no996-views] .ui05 input,
[data-no996-views] .ui05 textarea { font: inherit; color: inherit; }
[data-no996-views] .ui05 button { cursor: pointer; }
[data-no996-views] .ui05 button:disabled { cursor: not-allowed; }
[data-no996-views] .ui05 img,
[data-no996-views] .ui05 svg { flex: none; }
[data-no996-views] .ui05 a { color: var(--u-accent-tone); }

[data-no996-views] .ui05 :is(button, input, textarea, [tabindex]):focus-visible {
  outline: 2px solid color-mix(in srgb, var(--u-accent) 72%, transparent);
  outline-offset: 2px;
}

[data-no996-views] .ui05-sr-only {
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

[data-no996-views] .ui05-brief {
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

[data-no996-views] .ui05-brief-head {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  flex: 1 1 330px;
  min-width: 0;
}

[data-no996-views] .ui05-brief-icon {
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

[data-no996-views] .ui05-brief-copy { min-width: 0; }

[data-no996-views] .ui05-eyebrow {
  display: block;
  margin-bottom: 3px;
  color: var(--u-muted);
  font-size: 10.5px;
  letter-spacing: .07em;
  line-height: 1.5;
}

[data-no996-views] .ui05-brief h2 {
  color: var(--u-ink);
  font-size: clamp(17px, 1.5vw, 21px);
  font-weight: 700;
  line-height: 1.35;
  letter-spacing: -.02em;
  overflow-wrap: anywhere;
}

[data-no996-views] .ui05-brief-copy p {
  margin-top: 5px;
  max-width: 64ch;
  color: var(--u-muted);
  font-size: 12px;
  line-height: 1.7;
  overflow-wrap: anywhere;
}

[data-no996-views] .ui05-brief-actions {
  display: flex;
  flex: 0 1 auto;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  min-width: 0;
}

/* ---------- 状态行 ---------- */

[data-no996-views] .ui05-statusline {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px 10px;
  min-width: 0;
  padding: 0 2px;
}

[data-no996-views] .ui05-local-tag {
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

[data-no996-views] .ui05-feedback {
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
[data-no996-views] .ui05-feedback svg { margin-top: 2px; }

[data-no996-views] .ui05-aside-toggle { flex: none; min-height: 30px; margin-left: auto; padding: 5px 10px; border-radius: 10px; font-size: 11.5px; }

/* ---------- 两栏布局 ---------- */

[data-no996-views] .ui05-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(236px, 282px);
  gap: 14px;
  align-items: start;
  min-width: 0;
}
[data-no996-views] .ui05-grid[data-aside="closed"] { grid-template-columns: minmax(0, 1fr); }

[data-no996-views] .ui05-main {
  container: ui05-main / inline-size;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

[data-no996-views] .ui05-aside {
  container: ui05-aside / inline-size;
  display: flex;
  flex-direction: column;
  gap: 11px;
  min-width: 0;
}
[data-no996-views] .ui05-aside[hidden] { display: none; }

/* ---------- 按钮 ---------- */

[data-no996-views] .ui05-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 36px;
  padding: 8px 13px;
  border: 1px solid transparent;
  border-radius: 12px;
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.2;
  white-space: nowrap;
  transition: background .16s ease, color .16s ease, border-color .16s ease, box-shadow .16s ease, transform .16s ease;
}
[data-no996-views] .ui05-btn:active:not(:disabled) { transform: translateY(1px); }
[data-no996-views] .ui05-btn:disabled { opacity: .45; }

[data-no996-views] .ui05-btn-primary {
  color: var(--u-accent-ink);
  background: var(--u-accent);
  box-shadow: 0 10px 20px -14px color-mix(in srgb, var(--u-accent) 70%, transparent);
}
[data-no996-views] .ui05-btn-primary:hover:not(:disabled) {
  box-shadow: 0 12px 24px -12px color-mix(in srgb, var(--u-accent) 62%, transparent);
  filter: saturate(1.04);
}

[data-no996-views] .ui05-btn-ghost {
  color: var(--u-ink);
  background: color-mix(in srgb, var(--u-raised) 55%, transparent);
  border-color: var(--u-line);
}
[data-no996-views] .ui05-btn-ghost:hover:not(:disabled),
[data-no996-views] .ui05-btn-soft:hover:not(:disabled) {
  color: var(--u-accent-tone);
  background: var(--u-accent-soft);
  border-color: color-mix(in srgb, var(--u-accent) 22%, var(--u-line));
}

[data-no996-views] .ui05-btn-soft {
  color: var(--u-accent-tone);
  background: var(--u-accent-soft);
  border-color: color-mix(in srgb, var(--u-accent) 14%, transparent);
}

[data-no996-views] .ui05-btn.is-armed {
  color: var(--u-danger);
  background: color-mix(in srgb, var(--u-danger) 10%, var(--u-raised));
  border-color: color-mix(in srgb, var(--u-danger) 36%, var(--u-line));
}

[data-no996-views] .ui05-btn-block { width: 100%; }
[data-no996-views] .ui05-btn-small { min-height: 30px; padding: 5px 10px; border-radius: 10px; font-size: 11.5px; }

[data-no996-views] .ui05-icon-btn {
  display: inline-grid;
  place-items: center;
  flex: none;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 1px solid var(--u-line);
  border-radius: 10px;
  background: var(--u-raised);
  color: var(--u-ink);
  transition: background .16s ease, color .16s ease, border-color .16s ease;
}
[data-no996-views] .ui05-icon-btn:hover:not(:disabled) {
  color: var(--u-accent-tone);
  background: var(--u-accent-soft);
  border-color: color-mix(in srgb, var(--u-accent) 22%, var(--u-line));
}
[data-no996-views] .ui05-icon-btn:disabled { opacity: .38; }

/* ---------- 卡片头与通用小件 ---------- */

[data-no996-views] .ui05-card {
  min-width: 0;
  padding: 15px 16px 16px;
  border-radius: 20px;
  border: 1px solid var(--u-line);
  background: color-mix(in srgb, var(--u-raised) 80%, var(--u-panel));
  box-shadow: var(--u-shadow-soft);
}

[data-no996-views] .ui05-card-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 6px 12px;
  min-width: 0;
  margin-bottom: 12px;
}
[data-no996-views] .ui05-card-head > div { min-width: 0; }
[data-no996-views] .ui05-card-head h3 {
  color: var(--u-ink);
  font-size: 15px;
  font-weight: 700;
  line-height: 1.45;
  letter-spacing: -.01em;
  overflow-wrap: anywhere;
}

[data-no996-views] .ui05-kicker {
  display: block;
  margin-bottom: 2px;
  color: var(--u-muted);
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: .07em;
  line-height: 1.5;
}

[data-no996-views] .ui05-pill {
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
[data-no996-views] .ui05-pill-soft { background: var(--u-raised); }

[data-no996-views] .ui05-muted-line {
  margin: 0;
  color: var(--u-muted);
  font-size: 11.5px;
  line-height: 1.6;
  overflow-wrap: anywhere;
}

[data-no996-views] .ui05-action-note {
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
[data-no996-views] .ui05-action-note svg { margin-top: 2px; }

[data-no996-views] .ui05-source-badge {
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

[data-no996-views] .ui05-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px 14px;
  align-items: start;
  min-width: 0;
}
[data-no996-views] .ui05-field { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
[data-no996-views] .ui05-field-wide { grid-column: 1 / -1; }

[data-no996-views] .ui05-field-label {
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
[data-no996-views] .ui05-field-label > span { min-width: 0; overflow-wrap: anywhere; }
[data-no996-views] .ui05-field-label em {
  flex: none;
  color: var(--u-muted);
  font-size: 10.5px;
  font-style: normal;
  font-weight: 500;
  line-height: 1.5;
  text-align: right;
}

[data-no996-views] .ui05-input,
[data-no996-views] .ui05-textarea {
  display: block;
  width: 100%;
  min-width: 0;
  padding: 9px 11px;
  border: 1px solid var(--u-line-strong);
  border-radius: 12px;
  background: var(--u-raised);
  color: var(--u-ink);
  font-size: 13px;
  line-height: 1.65;
  transition: border-color .16s ease, box-shadow .16s ease, background .16s ease;
}
[data-no996-views] .ui05-textarea { min-height: 62px; resize: vertical; }
[data-no996-views] .ui05-input::placeholder,
[data-no996-views] .ui05-textarea::placeholder { color: var(--u-muted); opacity: .72; }
[data-no996-views] .ui05-input:hover,
[data-no996-views] .ui05-textarea:hover { border-color: color-mix(in srgb, var(--u-line-strong) 55%, var(--u-ink)); }
[data-no996-views] .ui05 input.ui05-input:focus-visible,
[data-no996-views] .ui05 textarea.ui05-textarea:focus-visible {
  border-color: color-mix(in srgb, var(--u-accent) 55%, var(--u-line-strong));
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--u-accent) 16%, transparent);
}

[data-no996-views] .ui05-field-hint {
  color: var(--u-muted);
  font-size: 10.8px;
  line-height: 1.6;
  overflow-wrap: anywhere;
}

[data-no996-views] .ui05-number-wrap { display: flex; align-items: center; gap: 7px; min-width: 0; }
[data-no996-views] .ui05-number-wrap .ui05-number-input { flex: 1 1 auto; min-width: 0; font-variant-numeric: tabular-nums; }
[data-no996-views] .ui05-number-wrap > span { flex: none; color: var(--u-muted); font-size: 11.5px; }

/* ---------- 分段控件与选项卡 ---------- */

[data-no996-views] .ui05-segmented {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px;
  max-width: 100%;
  min-width: 0;
  padding: 3px;
  border: 1px solid var(--u-line);
  border-radius: 12px;
  background: var(--u-panel);
}
[data-no996-views] .ui05-segmented button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-height: 30px;
  padding: 5px 10px;
  border: 0;
  border-radius: 9px;
  background: transparent;
  color: var(--u-muted);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.25;
  white-space: nowrap;
  transition: background .16s ease, color .16s ease, box-shadow .16s ease;
}
[data-no996-views] .ui05-segmented button:hover { color: var(--u-ink); }
[data-no996-views] .ui05-segmented button.is-active {
  background: var(--u-raised);
  color: var(--u-accent-tone);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--u-accent) 24%, transparent);
}
[data-no996-views] .ui05-segmented-sm button { min-height: 27px; padding: 4px 8px; font-size: 11.5px; }
[data-no996-views] .ui05-aside-field .ui05-segmented { display: flex; width: 100%; }
[data-no996-views] .ui05-aside-field .ui05-segmented button { flex: 1 1 auto; }

[data-no996-views] .ui05-choices { display: grid; gap: 8px; min-width: 0; }
[data-no996-views] .ui05-choice {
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
[data-no996-views] .ui05-choice:hover {
  border-color: color-mix(in srgb, var(--u-accent) 26%, var(--u-line));
  background: var(--u-accent-soft);
}
[data-no996-views] .ui05-choice.is-active {
  border-color: color-mix(in srgb, var(--u-accent) 48%, var(--u-line));
  background: var(--u-accent-soft);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--u-accent) 18%, transparent);
}
[data-no996-views] .ui05-choice-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%; }
[data-no996-views] .ui05-choice-top b { font-size: 12.5px; font-weight: 650; line-height: 1.5; overflow-wrap: anywhere; }
[data-no996-views] .ui05-choice-top svg { color: var(--u-accent-tone); }
[data-no996-views] .ui05-choice small { color: var(--u-muted); font-size: 11.3px; line-height: 1.58; overflow-wrap: anywhere; }
[data-no996-views] .ui05-choice em { color: var(--u-muted); font-size: 11px; font-style: normal; line-height: 1.5; }
[data-no996-views] .ui05-choice.is-active .ui05-choice-top b { color: var(--u-accent-tone); }

[data-no996-views] .ui05-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  padding: 4px;
  margin-bottom: 12px;
  border: 1px solid var(--u-line);
  border-radius: 14px;
  background: var(--u-panel);
}
[data-no996-views] .ui05-tabs button {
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
[data-no996-views] .ui05-tabs button:hover { color: var(--u-ink); }
[data-no996-views] .ui05-tabs button.is-active {
  background: var(--u-raised);
  color: var(--u-accent-tone);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--u-accent) 22%, transparent);
}
[data-no996-views] .ui05-tabpanel { min-width: 0; border-radius: 14px; }
[data-no996-views] .ui05-tabpanel:focus-visible { outline: 2px solid color-mix(in srgb, var(--u-accent) 68%, transparent); outline-offset: 2px; }
[data-no996-views] .ui05-tab-hint {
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

[data-no996-views] .ui05-aside-card {
  min-width: 0;
  padding: 13px 13px 14px;
  border: 1px solid var(--u-line);
  border-radius: 18px;
  background: color-mix(in srgb, var(--u-panel) 62%, var(--u-raised));
  box-shadow: inset 0 1px 0 color-mix(in srgb, var(--u-raised) 55%, transparent);
}
[data-no996-views] .ui05-aside-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;
}
[data-no996-views] .ui05-aside-head h3 { color: var(--u-ink); font-size: 13px; font-weight: 700; line-height: 1.45; letter-spacing: .01em; }
[data-no996-views] .ui05-mini-badge {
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
[data-no996-views] .ui05-aside-hint {
  margin-bottom: 10px;
  color: var(--u-muted);
  font-size: 11.5px;
  line-height: 1.65;
  overflow-wrap: anywhere;
}
[data-no996-views] .ui05-aside-body { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
[data-no996-views] .ui05-aside-field { display: flex; flex-direction: column; gap: 7px; min-width: 0; }
[data-no996-views] .ui05-aside-actions { display: flex; flex-direction: column; gap: 7px; margin-top: 10px; }
[data-no996-views] .ui05-aside-foot {
  display: flex;
  align-items: flex-start;
  gap: 5px;
  margin: 0;
  color: var(--u-muted);
  font-size: 11px;
  line-height: 1.6;
  overflow-wrap: anywhere;
}
[data-no996-views] .ui05-aside-foot svg { margin-top: 2px; }

[data-no996-views] .ui05-draft-snippet {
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
[data-no996-views] .ui05-draft-empty {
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
[data-no996-views] .ui05-draft-empty svg { margin-top: 2px; }

[data-no996-views] .ui05-memory-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
[data-no996-views] .ui05-memory-list li { display: flex; align-items: flex-start; gap: 8px; min-width: 0; }
[data-no996-views] .ui05-memory-icon {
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
[data-no996-views] .ui05-memory-list li > div { min-width: 0; }
[data-no996-views] .ui05-memory-list b { display: block; font-size: 12px; font-weight: 600; line-height: 1.55; overflow-wrap: anywhere; }
[data-no996-views] .ui05-memory-list small { display: block; margin-top: 2px; color: var(--u-muted); font-size: 10.5px; line-height: 1.5; overflow-wrap: anywhere; }

/* ---------- 检查清单 / 风格示范 ---------- */

[data-no996-views] .ui05-checklist { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 7px; }
[data-no996-views] .ui05-checklist li {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
  padding: 8px 9px;
  border: 1px solid var(--u-line);
  border-radius: 11px;
  background: color-mix(in srgb, var(--u-raised) 72%, transparent);
}
[data-no996-views] .ui05-check-icon {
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
[data-no996-views] .ui05-checklist li[data-ok="true"] .ui05-check-icon { background: var(--u-accent-soft); color: var(--u-accent-tone); }
[data-no996-views] .ui05-check-copy { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
[data-no996-views] .ui05-check-copy b { font-size: 12px; font-weight: 600; line-height: 1.5; overflow-wrap: anywhere; }
[data-no996-views] .ui05-check-copy small { color: var(--u-muted); font-size: 11px; line-height: 1.5; overflow-wrap: anywhere; }
[data-no996-views] .ui05-checklist li > em { flex: none; padding-top: 1px; color: var(--u-muted); font-size: 10.5px; font-style: normal; line-height: 1.5; white-space: nowrap; }
[data-no996-views] .ui05-checklist li[data-ok="true"] > em { color: var(--u-accent-tone); font-weight: 600; }

[data-no996-views] .ui05-style-sample {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 10px 11px;
  border: 1px solid color-mix(in srgb, var(--u-accent) 13%, transparent);
  border-radius: 12px;
  background: var(--u-accent-soft);
}
[data-no996-views] .ui05-style-sample span { color: var(--u-accent-tone); font-size: 10.5px; font-weight: 650; letter-spacing: .05em; }
[data-no996-views] .ui05-style-sample q { color: var(--u-ink); font-size: 12px; line-height: 1.72; quotes: "“" "”"; overflow-wrap: anywhere; }

/* ---------- 人设 ---------- */

[data-no996-views] .ui05-profile,
[data-no996-views] .ui05-archive-hero { display: flex; align-items: flex-start; gap: 14px; min-width: 0; }

[data-no996-views] .ui05-avatar {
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

[data-no996-views] .ui05-profile-copy { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
[data-no996-views] .ui05-profile-copy h4 { color: var(--u-ink); font-size: 18px; font-weight: 700; line-height: 1.4; letter-spacing: -.015em; overflow-wrap: anywhere; }
[data-no996-views] .ui05-profile-tagline { color: var(--u-ink); font-size: 13px; line-height: 1.72; overflow-wrap: anywhere; }

[data-no996-views] .ui05-tag-row { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 5px; }
[data-no996-views] .ui05-tag {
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
[data-no996-views] .ui05-tag-accent {
  border-color: color-mix(in srgb, var(--u-accent) 14%, transparent);
  background: var(--u-accent-soft);
  color: var(--u-accent-tone);
  font-weight: 600;
}

[data-no996-views] .ui05-profile-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px 16px;
  margin-top: 13px;
  padding-top: 12px;
  border-top: 1px solid var(--u-line);
}
[data-no996-views] .ui05-profile-grid > div { min-width: 0; }
[data-no996-views] .ui05-profile-grid dt { margin-bottom: 3px; color: var(--u-muted); font-size: 10.5px; letter-spacing: .04em; line-height: 1.5; }
[data-no996-views] .ui05-profile-grid dd { color: var(--u-ink); font-size: 12px; line-height: 1.7; overflow-wrap: anywhere; }
[data-no996-views] .ui05-inline-style { color: var(--u-accent-tone); font-weight: 600; white-space: nowrap; }

[data-no996-views] .ui05-style-quote {
  margin-top: 13px;
  padding: 10px 13px;
  border: 1px solid color-mix(in srgb, var(--u-accent) 12%, transparent);
  border-radius: 14px;
  background: var(--u-accent-soft);
}
[data-no996-views] .ui05-style-quote span { display: block; margin-bottom: 3px; color: var(--u-accent-tone); font-size: 10.5px; font-weight: 650; letter-spacing: .04em; }
[data-no996-views] .ui05-style-quote p { color: var(--u-ink); font-size: 12.5px; line-height: 1.75; overflow-wrap: anywhere; }

/* ---------- 产品中心 / 产品定位 ---------- */

[data-no996-views] .ui05-product-hero { display: flex; align-items: flex-start; gap: 13px; min-width: 0; }
[data-no996-views] .ui05-product-mark {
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
[data-no996-views] .ui05-product-hero p { margin-top: 3px; color: var(--u-muted); font-size: 12px; line-height: 1.7; overflow-wrap: anywhere; }

[data-no996-views] .ui05-spec-row { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-top: 13px; }
[data-no996-views] .ui05-spec-row > div {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  padding: 9px 12px;
  border: 1px solid var(--u-line);
  border-radius: 13px;
  background: color-mix(in srgb, var(--u-panel) 55%, transparent);
}
[data-no996-views] .ui05-spec-row span { color: var(--u-muted); font-size: 10.5px; line-height: 1.5; }
[data-no996-views] .ui05-spec-row b { color: var(--u-ink); font-size: 12.5px; font-weight: 600; line-height: 1.6; overflow-wrap: anywhere; }

[data-no996-views] .ui05-points-block { margin-top: 13px; min-width: 0; }
[data-no996-views] .ui05-points-list { list-style: none; margin: 8px 0 0; padding: 0; display: flex; flex-direction: column; gap: 7px; }
[data-no996-views] .ui05-points-list li {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  min-width: 0;
  padding: 9px 11px;
  border: 1px solid var(--u-line);
  border-radius: 13px;
  background: var(--u-raised);
}
[data-no996-views] .ui05-points-list li > span {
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
[data-no996-views] .ui05-points-list p { color: var(--u-ink); font-size: 12.5px; line-height: 1.65; overflow-wrap: anywhere; }

[data-no996-views] .ui05-caution {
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
[data-no996-views] .ui05-caution > svg { margin-top: 2px; color: var(--u-accent-tone); }
[data-no996-views] .ui05-caution b { color: var(--u-ink); font-weight: 600; }

[data-no996-views] .ui05-point-editor { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
[data-no996-views] .ui05-point-row { display: flex; align-items: center; gap: 8px; min-width: 0; }
[data-no996-views] .ui05-point-index {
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
[data-no996-views] .ui05-point-row .ui05-input { flex: 1 1 auto; min-width: 0; }
[data-no996-views] .ui05-point-tools { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; margin-top: 9px; }
[data-no996-views] .ui05-point-tools small { color: var(--u-muted); font-size: 11px; line-height: 1.5; }

[data-no996-views] .ui05-claim {
  padding: 14px 15px;
  border: 1px solid color-mix(in srgb, var(--u-accent) 16%, transparent);
  border-radius: 16px;
  background: var(--u-accent-soft);
}
[data-no996-views] .ui05-claim span { display: block; margin-bottom: 5px; color: var(--u-accent-tone); font-size: 10.5px; font-weight: 650; letter-spacing: .05em; }
[data-no996-views] .ui05-claim p { color: var(--u-ink); font-size: clamp(15px, 1vw + 8px, 18px); font-weight: 650; line-height: 1.65; overflow-wrap: anywhere; }

[data-no996-views] .ui05-position-cells { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 9px; margin-top: 12px; }
[data-no996-views] .ui05-position-cells > div {
  min-width: 0;
  padding: 10px 11px;
  border: 1px solid var(--u-line);
  border-radius: 13px;
  background: color-mix(in srgb, var(--u-panel) 52%, var(--u-raised));
}
[data-no996-views] .ui05-position-cells p { margin-top: 4px; color: var(--u-ink); font-size: 11.8px; line-height: 1.68; overflow-wrap: anywhere; }

/* ---------- 爆款标题 ---------- */

[data-no996-views] .ui05-filterbar {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 9px 14px;
  min-width: 0;
  padding: 2px 2px 0;
}
[data-no996-views] .ui05-filter-copy { display: flex; flex-wrap: wrap; align-items: baseline; gap: 5px 10px; min-width: 0; }
[data-no996-views] .ui05-filter-copy h3 { color: var(--u-ink); font-size: 14px; font-weight: 700; line-height: 1.45; letter-spacing: -.01em; }

[data-no996-views] .ui05-custom-form { display: flex; align-items: center; gap: 8px; min-width: 0; }
[data-no996-views] .ui05-custom-form .ui05-input { flex: 1 1 auto; min-width: 0; }

[data-no996-views] .ui05-title-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 236px), 1fr));
  gap: 11px;
  align-items: stretch;
  min-width: 0;
}

[data-no996-views] .ui05-title-card {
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
[data-no996-views] .ui05-title-card:hover {
  transform: translateY(-2px);
  border-color: color-mix(in srgb, var(--u-accent) 26%, var(--u-line));
}
[data-no996-views] .ui05-title-card.is-selected {
  border-color: color-mix(in srgb, var(--u-accent) 55%, var(--u-line));
  background: color-mix(in srgb, var(--u-accent-soft) 50%, var(--u-raised));
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--u-accent) 12%, transparent), var(--u-shadow-soft);
}
[data-no996-views] .ui05-title-select {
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
[data-no996-views] .ui05-title-meta { display: flex; align-items: center; flex-wrap: wrap; gap: 5px 7px; width: 100%; min-width: 0; }
[data-no996-views] .ui05-angle-tag {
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
[data-no996-views] .ui05-angle-tag[data-angle="custom"] { border-color: var(--u-line); background: var(--u-panel); color: var(--u-ink); }
[data-no996-views] .ui05-title-id { color: var(--u-muted); font-size: 10.5px; letter-spacing: .07em; line-height: 1.5; }
[data-no996-views] .ui05-selected-mark { display: inline-flex; align-items: center; gap: 3px; margin-left: auto; color: var(--u-accent-tone); font-size: 11px; font-weight: 650; white-space: nowrap; }
[data-no996-views] .ui05-title-text { color: var(--u-ink); font-size: 15px; font-weight: 700; line-height: 1.55; letter-spacing: -.01em; overflow-wrap: anywhere; }
[data-no996-views] .ui05-title-why { color: var(--u-muted); font-size: 12px; line-height: 1.65; overflow-wrap: anywhere; }
[data-no996-views] .ui05-title-place { display: inline-flex; align-items: center; gap: 4px; margin-top: auto; color: var(--u-muted); font-size: 11px; line-height: 1.55; }
[data-no996-views] .ui05-title-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 11px;
  border-top: 1px solid var(--u-line);
  background: color-mix(in srgb, var(--u-panel) 34%, transparent);
}
[data-no996-views] .ui05-ref-state { color: var(--u-muted); font-size: 11px; line-height: 1.5; }
[data-no996-views] .ui05-ref-state.is-done { color: var(--u-accent-tone); font-weight: 600; }

[data-no996-views] .ui05-pickbar {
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
[data-no996-views] .ui05-pick-copy { display: flex; flex-direction: column; gap: 2px; flex: 1 1 210px; min-width: 0; }
[data-no996-views] .ui05-pick-copy p {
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
[data-no996-views] .ui05-pick-copy .ui05-muted-line { display: block; color: var(--u-muted); font-weight: 500; }
[data-no996-views] .ui05-pick-actions { display: flex; flex: none; flex-wrap: wrap; justify-content: flex-end; gap: 8px; }

[data-no996-views] .ui05-ref-list { list-style: none; margin: 0; padding: 0 2px 0 0; display: flex; flex-direction: column; gap: 7px; max-height: 200px; overflow-y: auto; scrollbar-width: thin; }
[data-no996-views] .ui05-ref-list li {
  min-width: 0;
  padding: 8px 10px;
  border: 1px solid var(--u-line);
  border-radius: 11px;
  background: color-mix(in srgb, var(--u-raised) 72%, transparent);
}
[data-no996-views] .ui05-ref-list span {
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
[data-no996-views] .ui05-ref-list p { color: var(--u-ink); font-size: 11.8px; line-height: 1.6; overflow-wrap: anywhere; }

/* ---------- 视频脚本 / 直播脚本 ---------- */

[data-no996-views] .ui05-script-meta { padding: 13px 15px 14px; }
[data-no996-views] .ui05-script-grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; align-items: start; min-width: 0; }
[data-no996-views] .ui05-script-col { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
[data-no996-views] .ui05-script-preview-col {
  padding: 12px 12px 13px;
  border: 1px solid var(--u-line);
  border-radius: 20px;
  background: color-mix(in srgb, var(--u-panel) 40%, transparent);
}
[data-no996-views] .ui05-col-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 7px 10px; min-width: 0; padding: 0 2px; }
[data-no996-views] .ui05-col-head > div { min-width: 0; }
[data-no996-views] .ui05-col-head h3 { color: var(--u-ink); font-size: 14.5px; font-weight: 700; line-height: 1.45; letter-spacing: -.01em; overflow-wrap: anywhere; }
[data-no996-views] .ui05-preview-nav { display: flex; gap: 6px; }
[data-no996-views] .ui05-shot-list { display: flex; flex-direction: column; gap: 11px; min-width: 0; }

[data-no996-views] .ui05-shot-card {
  padding: 12px 13px 13px;
  transition: border-color .16s ease, box-shadow .16s ease;
}
[data-no996-views] .ui05-shot-card.is-active {
  border-color: color-mix(in srgb, var(--u-accent) 40%, var(--u-line));
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--u-accent) 10%, transparent), var(--u-shadow-soft);
}
[data-no996-views] .ui05-shot-head { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 7px; margin-bottom: 10px; }
[data-no996-views] .ui05-shot-badge {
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
[data-no996-views] .ui05-shot-badge[aria-pressed="true"] {
  border-color: transparent;
  background: var(--u-accent);
  color: var(--u-accent-ink);
}
[data-no996-views] .ui05-shot-time { margin-left: auto; color: var(--u-muted); font-size: 11px; line-height: 1.5; letter-spacing: .02em; font-variant-numeric: tabular-nums; white-space: nowrap; }

/* 视频预览框 */

[data-no996-views] .ui05-video-stage { display: flex; justify-content: center; min-width: 0; padding-top: 2px; }
[data-no996-views] .ui05-video-frame {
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
[data-no996-views] .ui05-video-stage[data-ratio="9:16"] .ui05-video-frame { width: min(100%, 234px); min-height: 374px; }
[data-no996-views] .ui05-video-stage[data-ratio="3:4"] .ui05-video-frame { width: min(100%, 276px); min-height: 332px; }
[data-no996-views] .ui05-video-stage[data-ratio="16:9"] .ui05-video-frame { width: 100%; min-height: 228px; }

[data-no996-views] .ui05-video-top {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  color: var(--u-muted);
  font-size: 10.5px;
  line-height: 1.5;
  font-variant-numeric: tabular-nums;
}
[data-no996-views] .ui05-video-top span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
[data-no996-views] .ui05-video-top span:last-child { flex: none; }
[data-no996-views] .ui05-video-visual {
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
[data-no996-views] .ui05-video-visual p { color: var(--u-ink); font-size: 12px; line-height: 1.72; overflow-wrap: anywhere; }
[data-no996-views] .ui05-video-subtitle {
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
[data-no996-views] .ui05-video-progress { height: 4px; overflow: hidden; border-radius: 99px; background: color-mix(in srgb, var(--u-ink) 10%, transparent); }
[data-no996-views] .ui05-video-progress > span { display: block; height: 100%; border-radius: inherit; background: var(--u-accent); transition: width .2s ease; }

[data-no996-views] .ui05-teleprompter {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
  padding: 12px 13px;
  border: 1px solid var(--u-line);
  border-radius: 16px;
  background: color-mix(in srgb, var(--u-panel) 50%, var(--u-raised));
}
[data-no996-views] .ui05-teleprompter p { color: var(--u-ink); font-size: 13.5px; line-height: 1.85; overflow-wrap: anywhere; }

[data-no996-views] .ui05-preview-meta { display: flex; flex-wrap: wrap; gap: 6px 7px; min-width: 0; }
[data-no996-views] .ui05-preview-meta > span {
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

[data-no996-views] .ui05-prompter {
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
[data-no996-views] .ui05-prompter-head { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 4px 10px; color: var(--u-muted); font-size: 11px; font-weight: 600; line-height: 1.5; }
[data-no996-views] .ui05-prompter > .ui05-kicker { display: inline-flex; align-items: center; gap: 5px; margin: 1px 0 0; }
[data-no996-views] .ui05-prompter-talk {
  color: var(--u-ink);
  font-weight: 600;
  line-height: 1.9;
  letter-spacing: .005em;
  overflow-wrap: anywhere;
}
[data-no996-views] .ui05-prompter[data-size="sm"] .ui05-prompter-talk { font-size: 14px; }
[data-no996-views] .ui05-prompter[data-size="md"] .ui05-prompter-talk { font-size: 17.5px; }
[data-no996-views] .ui05-prompter[data-size="lg"] .ui05-prompter-talk { font-size: 21px; line-height: 1.85; }
[data-no996-views] .ui05-prompter-interact {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 10px 11px;
  border: 1px solid color-mix(in srgb, var(--u-accent) 13%, transparent);
  border-radius: 13px;
  background: var(--u-accent-soft);
}
[data-no996-views] .ui05-prompter-interact span { color: var(--u-accent-tone); font-size: 10.5px; font-weight: 650; letter-spacing: .05em; }
[data-no996-views] .ui05-prompter-interact p { color: var(--u-ink); font-size: 12px; line-height: 1.72; overflow-wrap: anywhere; }

[data-no996-views] .ui05-rundown { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; min-width: 0; }
[data-no996-views] .ui05-rundown button {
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
[data-no996-views] .ui05-rundown button:hover { border-color: color-mix(in srgb, var(--u-accent) 24%, var(--u-line)); background: var(--u-accent-soft); }
[data-no996-views] .ui05-rundown button.is-active { border-color: color-mix(in srgb, var(--u-accent) 46%, var(--u-line)); background: var(--u-accent-soft); }
[data-no996-views] .ui05-rundown span { color: var(--u-muted); font-size: 10.5px; line-height: 1.5; font-variant-numeric: tabular-nums; white-space: nowrap; }
[data-no996-views] .ui05-rundown b { min-width: 0; color: var(--u-ink); font-size: 11.8px; font-weight: 600; line-height: 1.5; overflow-wrap: anywhere; }
[data-no996-views] .ui05-rundown button.is-active b { color: var(--u-accent-tone); }
[data-no996-views] .ui05-rundown em { color: var(--u-muted); font-size: 10.5px; font-style: normal; line-height: 1.5; white-space: nowrap; }

/* ---------- 小红书 / 公众号共用 ---------- */

[data-no996-views] .ui05-stat-strip { display: grid; grid-template-columns: repeat(auto-fit, minmax(96px, 1fr)); gap: 8px; min-width: 0; }
[data-no996-views] .ui05-stat-strip > div {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  padding: 9px 11px;
  border: 1px solid var(--u-line);
  border-radius: 14px;
  background: color-mix(in srgb, var(--u-panel) 54%, var(--u-raised));
}
[data-no996-views] .ui05-stat-strip span { color: var(--u-muted); font-size: 10.5px; letter-spacing: .04em; line-height: 1.5; }
[data-no996-views] .ui05-stat-strip b { color: var(--u-ink); font-size: 15.5px; font-weight: 700; line-height: 1.3; letter-spacing: -.01em; overflow-wrap: anywhere; }
[data-no996-views] .ui05-stat-strip b em { margin-left: 1px; color: var(--u-muted); font-size: 10.5px; font-style: normal; font-weight: 500; letter-spacing: 0; }

[data-no996-views] .ui05-tag-editor {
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
[data-no996-views] .ui05-tag-chip {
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
[data-no996-views] .ui05-tag-chip button {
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
[data-no996-views] .ui05-tag-chip button:hover { background: var(--u-accent-soft); color: var(--u-accent-tone); }
[data-no996-views] .ui05-inline-form { display: flex; align-items: center; gap: 8px; min-width: 0; }
[data-no996-views] .ui05-inline-form .ui05-input { flex: 1 1 auto; min-width: 0; }

[data-no996-views] .ui05-social-stage { padding-bottom: 14px; }
[data-no996-views] .ui05-preview-side { display: flex; flex-direction: column; gap: 11px; min-width: 0; }
[data-no996-views] .ui05-preview-note {
  padding: 13px 14px;
  border: 1px solid var(--u-line);
  border-radius: 16px;
  background: color-mix(in srgb, var(--u-panel) 50%, var(--u-raised));
}
[data-no996-views] .ui05-preview-note h4 { margin: 4px 0 6px; color: var(--u-ink); font-size: 14px; font-weight: 700; line-height: 1.5; letter-spacing: -.01em; overflow-wrap: anywhere; }
[data-no996-views] .ui05-preview-note p { color: var(--u-muted); font-size: 12px; line-height: 1.75; overflow-wrap: anywhere; }
[data-no996-views] .ui05-preview-tips { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
[data-no996-views] .ui05-preview-tips li { display: flex; align-items: flex-start; gap: 7px; color: var(--u-ink); font-size: 11.8px; line-height: 1.7; overflow-wrap: anywhere; }
[data-no996-views] .ui05-preview-tips svg { flex: none; margin-top: 4px; color: var(--u-accent-tone); }

/* 小红书预览 */

[data-no996-views] .ui05-xhs-layout { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; align-items: start; min-width: 0; }
[data-no996-views] .ui05-xhs-phone {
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
[data-no996-views] .ui05-xhs-bar {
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
[data-no996-views] .ui05-xhs-brand { font-weight: 650; letter-spacing: .04em; }
[data-no996-views] .ui05-xhs-cover {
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
[data-no996-views] .ui05-xhs-cover::after {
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
[data-no996-views] .ui05-xhs-cover-kicker { font-size: 10.5px; font-weight: 650; letter-spacing: .08em; line-height: 1.5; opacity: .68; }
[data-no996-views] .ui05-xhs-cover-text { margin: 0; font-size: clamp(22px, 2.2vw, 28px); font-weight: 800; line-height: 1.3; letter-spacing: -.025em; overflow-wrap: anywhere; }
[data-no996-views] .ui05-xhs-cover-foot { font-size: 11.5px; font-weight: 600; letter-spacing: .02em; line-height: 1.5; opacity: .8; }

[data-no996-views] .ui05-xhs-phone[data-cover="warm"] .ui05-xhs-cover {
  color: var(--u-ink);
  background:
    radial-gradient(120% 120% at 94% 0%, color-mix(in srgb, var(--u-accent) 34%, transparent), transparent 58%),
    linear-gradient(145deg, color-mix(in srgb, var(--u-accent) 17%, var(--u-raised)), color-mix(in srgb, var(--u-accent) 5%, var(--u-panel)));
}
[data-no996-views] .ui05-xhs-phone[data-cover="ink"] .ui05-xhs-cover {
  color: var(--u-surface);
  background: linear-gradient(150deg, color-mix(in srgb, var(--u-ink) 88%, var(--u-accent)), color-mix(in srgb, var(--u-ink) 78%, var(--u-accent)));
}
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .ui05-xhs-phone[data-cover="ink"] .ui05-xhs-cover,
[data-no996-views] .swb[data-swb-theme="dark"] .ui05-xhs-phone[data-cover="ink"] .ui05-xhs-cover {
  color: var(--u-ink);
  background: linear-gradient(150deg, color-mix(in srgb, var(--u-accent) 22%, var(--u-panel)), var(--u-panel));
}
[data-no996-views] .ui05-xhs-phone[data-cover="paper"] .ui05-xhs-cover {
  color: var(--u-ink);
  background: linear-gradient(160deg, var(--u-raised), color-mix(in srgb, var(--u-panel) 82%, var(--u-raised)));
  border-bottom: 1px solid var(--u-line);
}

[data-no996-views] .ui05-xhs-content { display: flex; flex-direction: column; gap: 11px; min-width: 0; padding: 16px 16px 12px; }
[data-no996-views] .ui05-xhs-content h4 { margin: 0; color: var(--u-ink); font-size: 17px; font-weight: 700; line-height: 1.5; letter-spacing: -.01em; overflow-wrap: anywhere; }
[data-no996-views] .ui05-note-body { display: flex; flex-direction: column; gap: 9px; min-width: 0; }
[data-no996-views] .ui05-note-body p {
  margin: 0;
  color: color-mix(in srgb, var(--u-ink) 88%, var(--u-muted));
  font-size: 13px;
  line-height: 1.86;
  overflow-wrap: anywhere;
}
[data-no996-views] .ui05-xhs-phone[data-layout="journal"] .ui05-note-body > p:first-child::first-letter {
  float: left;
  margin: 3px 4px 0 0;
  color: var(--u-accent-tone);
  font-size: 32px;
  font-weight: 700;
  line-height: 1;
}
[data-no996-views] .ui05-xhs-phone.is-checklist .ui05-note-body { counter-reset: xhs-note; gap: 8px; }
[data-no996-views] .ui05-xhs-phone.is-checklist .ui05-note-body p { position: relative; padding-left: 28px; }
[data-no996-views] .ui05-xhs-phone.is-checklist .ui05-note-body p::before {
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
[data-no996-views] .ui05-xhs-tags { display: flex; flex-wrap: wrap; gap: 5px 8px; }
[data-no996-views] .ui05-xhs-tags span { color: var(--u-accent-tone); font-size: 11.5px; font-weight: 600; line-height: 1.5; overflow-wrap: anywhere; }
[data-no996-views] .ui05-xhs-foot {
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
[data-no996-views] .ui05-xhs-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 12px; color: var(--u-muted); font-size: 11px; line-height: 1.5; }
[data-no996-views] .ui05-xhs-actions span { display: inline-flex; align-items: center; gap: 4px; }
[data-no996-views] .ui05-xhs-actions em {
  margin-left: auto;
  padding: 2px 7px;
  border-radius: 99px;
  background: var(--u-panel);
  font-size: 10px;
  font-style: normal;
  white-space: nowrap;
}

/* 公众号预览 */

[data-no996-views] .ui05-wechat-wrap { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; align-items: start; min-width: 0; }
[data-no996-views] .ui05-wechat-sheet {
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
[data-no996-views] .ui05-wechat-header {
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
[data-no996-views] .ui05-wechat-title {
  margin: 0 0 9px;
  color: var(--u-ink);
  font-size: clamp(21px, 2.4cqi + 10px, 28px);
  font-weight: 700;
  line-height: 1.42;
  letter-spacing: -.02em;
  overflow-wrap: anywhere;
}
[data-no996-views] .ui05-wechat-byline { margin: 0 0 13px; color: var(--u-muted); font-size: 11.5px; line-height: 1.6; }
[data-no996-views] .ui05-wechat-digest {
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
[data-no996-views] .ui05-wechat-body { display: flex; flex-direction: column; gap: 13px; min-width: 0; }
[data-no996-views] .ui05-wechat-body h3 { margin: 7px 0 0; color: var(--u-ink); font-size: 16px; font-weight: 700; line-height: 1.55; letter-spacing: -.005em; overflow-wrap: anywhere; }
[data-no996-views] .ui05-wechat-body p {
  color: color-mix(in srgb, var(--u-ink) 90%, var(--u-muted));
  font-size: 13.8px;
  line-height: 2;
  overflow-wrap: anywhere;
}
[data-no996-views] .ui05-wechat-body blockquote {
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
[data-no996-views] .ui05-wechat-footer {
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

[data-no996-views] .ui05-wechat-magazine .ui05-wechat-body h3 { display: flex; align-items: baseline; gap: 8px; }
[data-no996-views] .ui05-wechat-magazine .ui05-wechat-body h3::before {
  content: "";
  flex: none;
  width: 14px;
  height: 3px;
  border-radius: 99px;
  background: var(--u-accent);
  transform: translateY(-3px);
}
[data-no996-views] .ui05-wechat-magazine .ui05-wechat-body > p:first-of-type { color: var(--u-ink); font-size: 15px; line-height: 1.95; }

[data-no996-views] .ui05-wechat-scroll {
  font-family: "Songti SC", "STSong", "SimSun", "Noto Serif SC", serif;
  background: color-mix(in srgb, var(--u-panel) 32%, var(--u-raised));
}
[data-no996-views] .ui05-wechat-scroll .ui05-wechat-title { font-weight: 700; letter-spacing: .01em; }
[data-no996-views] .ui05-wechat-scroll .ui05-wechat-body { gap: 11px; }
[data-no996-views] .ui05-wechat-scroll .ui05-wechat-body p { font-size: 15px; line-height: 2.05; text-indent: 2em; }
[data-no996-views] .ui05-wechat-scroll .ui05-wechat-body h3 { text-align: center; }
[data-no996-views] .ui05-wechat-scroll .ui05-wechat-body h3::before { content: "· "; color: var(--u-accent-tone); }
[data-no996-views] .ui05-wechat-scroll .ui05-wechat-body h3::after { content: " ·"; color: var(--u-accent-tone); }
[data-no996-views] .ui05-wechat-scroll .ui05-wechat-body blockquote {
  padding: 12px 6px;
  border: 0;
  border-top: 1px solid var(--u-line-strong);
  border-bottom: 1px solid var(--u-line-strong);
  border-radius: 0;
  background: transparent;
  font-weight: 500;
  text-align: center;
}

[data-no996-views] .ui05-wechat-brief .ui05-wechat-body { gap: 10px; }
[data-no996-views] .ui05-wechat-brief .ui05-wechat-body h3 {
  align-self: flex-start;
  max-width: 100%;
  padding: 4px 10px;
  border-radius: 9px;
  background: var(--u-accent-soft);
  color: var(--u-accent-tone);
  font-size: 14.5px;
  line-height: 1.6;
}
[data-no996-views] .ui05-wechat-brief .ui05-wechat-body p { font-size: 13.5px; line-height: 1.9; }
[data-no996-views] .ui05-wechat-brief .ui05-wechat-body blockquote {
  border: 1px dashed color-mix(in srgb, var(--u-accent) 28%, var(--u-line));
  background: color-mix(in srgb, var(--u-accent-soft) 55%, transparent);
}

/* ---------- 容器响应式：按主区 / 条件栏 / 整体实际宽度收缩 ---------- */

@container ui05-root (max-width: 840px) {
  [data-no996-views] .ui05-grid { grid-template-columns: minmax(0, 1fr); }
  [data-no996-views] .ui05-aside { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr)); align-items: start; }
  [data-no996-views] .ui05-aside[hidden] { display: none; }
  [data-no996-views] .ui05-brief-actions { justify-content: flex-start; }
}

@container ui05-root (max-width: 620px) {
  [data-no996-views] .ui05-brief { padding: 13px 14px; border-radius: 18px; }
  [data-no996-views] .ui05-brief h2 { font-size: 17px; }
  [data-no996-views] .ui05-brief-head { flex-basis: 100%; }
  [data-no996-views] .ui05-brief-actions { width: 100%; }
  [data-no996-views] .ui05-brief-actions > .ui05-btn { flex: 1 1 auto; }
  [data-no996-views] .ui05-statusline { gap: 6px 8px; }
  [data-no996-views] .ui05-aside-toggle { margin-left: 0; }
  [data-no996-views] .ui05-card { padding: 13px 13px 14px; border-radius: 18px; }
}

@container ui05-main (max-width: 800px) {
  [data-no996-views] .ui05-xhs-layout { grid-template-columns: minmax(0, 1fr); }
}

@container ui05-main (max-width: 720px) {
  [data-no996-views] .ui05-position-cells { grid-template-columns: minmax(0, 1fr); }
  [data-no996-views] .ui05-script-preview-col { padding: 11px; }
}

@container ui05-main (max-width: 560px) {
  [data-no996-views] .ui05-profile-grid { grid-template-columns: minmax(0, 1fr); gap: 9px; }
  [data-no996-views] .ui05-claim p { font-size: 15px; }
}

@container ui05-main (max-width: 500px) {
  [data-no996-views] .ui05-form-grid { grid-template-columns: minmax(0, 1fr); gap: 11px; }
  [data-no996-views] .ui05-spec-row { grid-template-columns: minmax(0, 1fr); }
  [data-no996-views] .ui05-profile { gap: 11px; }
  [data-no996-views] .ui05-avatar,
  [data-no996-views] .ui05-product-mark { width: 46px; height: 46px; border-radius: 15px; font-size: 19px; }
  [data-no996-views] .ui05-custom-form,
  [data-no996-views] .ui05-inline-form { flex-wrap: wrap; }
  [data-no996-views] .ui05-custom-form .ui05-input,
  [data-no996-views] .ui05-inline-form .ui05-input { flex-basis: 180px; }
  [data-no996-views] .ui05-pick-actions { width: 100%; justify-content: flex-start; }
  [data-no996-views] .ui05-wechat-sheet { padding: 18px 15px 20px; border-radius: 18px; }
}

@container ui05-main (min-width: 801px) {
  [data-no996-views] .ui05-script-grid { grid-template-columns: minmax(0, 1.06fr) minmax(0, 0.94fr); }
  [data-no996-views] .ui05-xhs-layout { grid-template-columns: minmax(0, 372px) minmax(0, 1fr); }
}

@container ui05-main (min-width: 940px) {
  [data-no996-views] .ui05-wechat-wrap { grid-template-columns: minmax(0, 1fr) minmax(210px, 232px); }
}

@container ui05-aside (max-width: 230px) {
  [data-no996-views] .ui05-aside-card { padding: 12px 11px 13px; }
  [data-no996-views] .ui05-checklist li { padding: 7px 8px; }
}

@media (prefers-reduced-motion: reduce) {
  [data-no996-views] .ui05 *,
  [data-no996-views] .ui05 *::before,
  [data-no996-views] .ui05 *::after {
    scroll-behavior: auto !important;
    animation: none !important;
    transition: none !important;
  }
  [data-no996-views] .ui05-title-card:hover { transform: none; }
}

/* UI-06 · 圆角、同色阶的离线页面样式。作用域仅 .ui06，不触碰壳或全局令牌。 */
[data-no996-views] .ui06 {
  --ui06-surface: var(--card, rgba(255,255,255,.72));
  --ui06-solid: var(--background, #fbfbfc);
  --ui06-soft: var(--muted, rgba(5,29,67,.04));
  --ui06-line: var(--border, rgba(9,9,11,.07));
  --ui06-ink: var(--foreground, #16191d);
  --ui06-dim: var(--muted-foreground, #696d74);
  --ui06-tone: var(--primary, #ff6400);
  --ui06-acc: var(--accent, rgba(255,100,0,.08));
  --ui06-r: 22px;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 100%;
  min-width: 0;
  color: var(--ui06-ink);
  padding-bottom: 8px;
}
[data-no996-views] .ui06 *, [data-no996-views] .ui06 *::before, [data-no996-views] .ui06 *::after { box-sizing: border-box; }
[data-no996-views] .ui06 h2, [data-no996-views] .ui06 h3, [data-no996-views] .ui06 h4, [data-no996-views] .ui06 p { margin: 0; }
[data-no996-views] .ui06 button, [data-no996-views] .ui06 input, [data-no996-views] .ui06 textarea, [data-no996-views] .ui06 select { font: inherit; color: inherit; }
[data-no996-views] .ui06 button { cursor: pointer; transition: background .16s, border-color .16s, transform .16s; }
[data-no996-views] .ui06 button:active { transform: scale(.985); }
[data-no996-views] .ui06 button:focus-visible, [data-no996-views] .ui06 input:focus-visible, [data-no996-views] .ui06 textarea:focus-visible, [data-no996-views] .ui06 select:focus-visible { outline: 2px solid var(--ui06-tone); outline-offset: 2px; }
[data-no996-views] .ui06-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 18px; flex-wrap: wrap; }
[data-no996-views] .ui06-top-copy { min-width: 0; max-width: 760px; }
[data-no996-views] .ui06-top-copy p { color: var(--ui06-dim); font-size: 13px; line-height: 1.75; margin-top: 5px; }
[data-no996-views] .ui06-top-actions, [data-no996-views] .ui06-top-tools, [data-no996-views] .ui06-chip-row, [data-no996-views] .ui06-tone-row, [data-no996-views] .ui06-swatch-row { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
[data-no996-views] .ui06-preview-pill, [data-no996-views] .ui06-count-pill, [data-no996-views] .ui06-tag, [data-no996-views] .ui06-soft-pill, [data-no996-views] .ui06-demo-chip, [data-no996-views] .ui06-panel-label, [data-no996-views] .ui06-chip {
  display: inline-flex; align-items: center; gap: 5px; border-radius: 99px; padding: 5px 10px; font-size: 11px; font-weight: 500; line-height: 1.4; white-space: nowrap;
  background: var(--ui06-acc); color: color-mix(in srgb, var(--ui06-tone) 78%, var(--ui06-ink));
}
[data-no996-views] .ui06-soft-pill, [data-no996-views] .ui06-panel-label, [data-no996-views] .ui06-chip, [data-no996-views] .ui06-count-pill { background: var(--ui06-soft); color: var(--ui06-dim); }
[data-no996-views] .ui06-chip { border: 1px solid transparent; padding: 6px 11px; font-size: 12px; }
[data-no996-views] .ui06-chip.is-active, [data-no996-views] .ui06-chip[aria-pressed="true"], [data-no996-views] .ui06-tag--accent { background: var(--ui06-acc); color: var(--ui06-tone); border-color: transparent; }
[data-no996-views] .ui06-notice { display: flex; align-items: flex-start; gap: 8px; padding: 11px 15px; background: var(--ui06-soft); border-radius: 15px; font-size: 12px; line-height: 1.7; color: var(--ui06-dim); }
[data-no996-views] .ui06-notice--ok { background: color-mix(in srgb, #16825d 10%, var(--ui06-soft)); }
[data-no996-views] .ui06-notice--warn { background: color-mix(in srgb, var(--ui06-tone) 12%, var(--ui06-soft)); color: color-mix(in srgb, var(--ui06-tone) 70%, var(--ui06-ink)); }
[data-no996-views] .ui06-layout, [data-no996-views] .ui06-ext-grid, [data-no996-views] .ui06-voice-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(240px, 31%); gap: 16px; align-items: start; }
[data-no996-views] .ui06-ext-grid { grid-template-columns: minmax(230px, .75fr) minmax(0, 1.4fr); }
[data-no996-views] .ui06-voice-grid { grid-template-columns: minmax(0, 1.6fr) minmax(260px, .8fr); }
[data-no996-views] .ui06-main, [data-no996-views] .ui06-aside { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
[data-no996-views] .ui06-card, [data-no996-views] .ui06-paper-card, [data-no996-views] .ui06-install-card, [data-no996-views] .ui06-tutorial-card, [data-no996-views] .ui06-voice-panel, [data-no996-views] .ui06-detail-card, [data-no996-views] .ui06-detail-panel, [data-no996-views] .ui06-dh-card, [data-no996-views] .ui06-dh-panel, [data-no996-views] .ui06-stage-card {
  min-width: 0; padding: clamp(15px, 1.7vw, 23px); border-radius: var(--ui06-r); background: var(--ui06-surface); border: 1px solid var(--ui06-line);
}
[data-no996-views] .ui06-card--soft, [data-no996-views] .ui06-check-card { background: var(--ui06-soft); border-color: transparent; }
[data-no996-views] .ui06-card--draft { border-color: color-mix(in srgb, var(--ui06-tone) 22%, var(--ui06-line)); background: color-mix(in srgb, var(--ui06-tone) 4%, var(--ui06-surface)); }
[data-no996-views] .ui06-card-head, [data-no996-views] .ui06-tutorial-head, [data-no996-views] .ui06-paper-head, [data-no996-views] .ui06-card-head-main, [data-no996-views] .ui06-check-head { display: flex; align-items: center; gap: 10px; min-width: 0; }
[data-no996-views] .ui06-card-head { justify-content: space-between; flex-wrap: wrap; margin-bottom: 17px; }
[data-no996-views] .ui06-card-head-main { flex: 1; }
[data-no996-views] .ui06-card-ico, [data-no996-views] .ui06-check-ico, [data-no996-views] .ui06-template-ico, [data-no996-views] .ui06-choice-ico, [data-no996-views] .ui06-voice-ico {
  display: grid; place-items: center; flex: none; width: 36px; height: 36px; border-radius: 12px; background: var(--ui06-acc); color: var(--ui06-tone);
}
[data-no996-views] .ui06-card-head b, [data-no996-views] .ui06-tutorial-head b { display: block; font-size: 15px; }
[data-no996-views] .ui06-card-head small, [data-no996-views] .ui06-tutorial-head small { display: block; color: var(--ui06-dim); font-size: 12px; line-height: 1.6; margin-top: 2px; }
[data-no996-views] .ui06-card-head-extra { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
[data-no996-views] .ui06-field { display: flex; flex-direction: column; gap: 7px; margin-top: 15px; min-width: 0; }
[data-no996-views] .ui06-field-head { display: flex; justify-content: space-between; gap: 10px; font-size: 12px; font-weight: 600; }
[data-no996-views] .ui06-field-head small { color: var(--ui06-dim); font-weight: 400; }
[data-no996-views] .ui06-field--wide { grid-column: 1 / -1; }
[data-no996-views] .ui06-input, [data-no996-views] .ui06-textarea, [data-no996-views] .ui06-select, [data-no996-views] .ui06-inline-field input, [data-no996-views] .ui06-inline-field select {
  width: 100%; border: 1px solid var(--ui06-line); border-radius: 13px; background: var(--ui06-solid); padding: 10px 13px; font-size: 13px; line-height: 1.65; min-width: 0;
}
[data-no996-views] .ui06-textarea { resize: vertical; min-height: 82px; }
[data-no996-views] .ui06-input:hover, [data-no996-views] .ui06-textarea:hover, [data-no996-views] .ui06-select:hover { border-color: color-mix(in srgb, var(--ui06-tone) 30%, var(--ui06-line)); }
[data-no996-views] .ui06-form-grid, [data-no996-views] .ui06-template-grid, [data-no996-views] .ui06-poster-thumbs, [data-no996-views] .ui06-choice-grid, [data-no996-views] .ui06-look-grid, [data-no996-views] .ui06-section-grid, [data-no996-views] .ui06-dh-steps, [data-no996-views] .ui06-dh-checks, [data-no996-views] .ui06-art-grid, [data-no996-views] .ui06-week { display: grid; gap: 12px; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); }
[data-no996-views] .ui06-inline-field { display: flex; flex-direction: column; gap: 6px; font-size: 12px; color: var(--ui06-dim); min-width: 0; }
[data-no996-views] .ui06-inline-field input, [data-no996-views] .ui06-inline-field select { color: var(--ui06-ink); margin-top: 2px; }
[data-no996-views] .ui06-primary, [data-no996-views] .ui06-ghost-btn, [data-no996-views] .ui06-mini-btn, [data-no996-views] .ui06-step-btn, [data-no996-views] .ui06-mode-btn, [data-no996-views] .ui06-tab, [data-no996-views] .ui06-seg-btn, [data-no996-views] .ui06-browser-btn, [data-no996-views] .ui06-tone-btn, [data-no996-views] .ui06-swatch-btn, [data-no996-views] .ui06-voice-play, [data-no996-views] .ui06-dh-preview-btn, [data-no996-views] .ui06-result-play {
  border: 1px solid transparent; border-radius: 12px; background: var(--ui06-soft); padding: 9px 14px; font-size: 13px; line-height: 1.4; font-weight: 500;
}
[data-no996-views] .ui06-primary { background: var(--ui06-tone); color: #fff; display: inline-flex; align-items: center; justify-content: center; gap: 6px; box-shadow: 0 8px 18px -12px color-mix(in srgb, var(--ui06-tone) 80%, transparent); }
[data-no996-views] .ui06-primary:hover { filter: brightness(1.06); }
[data-no996-views] .ui06-ghost-btn, [data-no996-views] .ui06-mini-btn { background: transparent; border-color: var(--ui06-line); }
[data-no996-views] .ui06-mini-btn { padding: 6px 10px; font-size: 12px; }
[data-no996-views] .ui06-ghost-btn:hover, [data-no996-views] .ui06-mini-btn:hover, [data-no996-views] .ui06-step-btn:hover, [data-no996-views] .ui06-mode-btn:hover, [data-no996-views] .ui06-tab:hover, [data-no996-views] .ui06-tone-btn:hover, [data-no996-views] .ui06-swatch-btn:hover { background: var(--ui06-acc); color: var(--ui06-tone); }
[data-no996-views] .ui06-btn-block { width: 100%; justify-content: center; }
[data-no996-views] .ui06-primary:disabled, [data-no996-views] .ui06-btn-block:disabled, [data-no996-views] .ui06-ghost-btn:disabled { opacity: .5; cursor: not-allowed; }
[data-no996-views] .ui06-seg { display: inline-flex; flex-wrap: wrap; gap: 3px; padding: 3px; border-radius: 13px; background: var(--ui06-soft); }
[data-no996-views] .ui06-seg-btn { background: transparent; border-radius: 10px; padding: 7px 11px; font-size: 12px; color: var(--ui06-dim); }
[data-no996-views] .ui06-seg-btn[aria-pressed="true"], [data-no996-views] .ui06-tab.is-active, [data-no996-views] .ui06-tab[aria-selected="true"], [data-no996-views] .ui06-mode-btn[aria-pressed="true"], [data-no996-views] .ui06-tone-btn[aria-pressed="true"], [data-no996-views] .ui06-browser-btn[aria-pressed="true"], [data-no996-views] .ui06-swatch-btn[aria-pressed="true"] { background: var(--ui06-solid); color: var(--ui06-tone); box-shadow: 0 2px 8px #1d182e0a; font-weight: 600; }
[data-no996-views] .ui06-muted, [data-no996-views] .ui06-panel-note, [data-no996-views] .ui06-tut-tip, [data-no996-views] .ui06-voice-tip, [data-no996-views] .ui06-install-desc, [data-no996-views] .ui06-guard-note, [data-no996-views] .ui06-panel-lede { color: var(--ui06-dim); font-size: 12px; line-height: 1.8; }
[data-no996-views] .ui06-guard-note { display: flex; align-items: flex-start; gap: 7px; margin-top: 14px; padding: 11px 13px; border-radius: 13px; background: var(--ui06-soft); }
[data-no996-views] .ui06-guard-note svg, [data-no996-views] .ui06-notice svg { flex: none; margin-top: 2px; }
[data-no996-views] .ui06-template-grid { grid-template-columns: repeat(auto-fit, minmax(175px, 1fr)); }
[data-no996-views] .ui06-template-card, [data-no996-views] .ui06-choice-card, [data-no996-views] .ui06-look-card, [data-no996-views] .ui06-post, [data-no996-views] .ui06-dh-step, [data-no996-views] .ui06-dh-check, [data-no996-views] .ui06-source-row, [data-no996-views] .ui06-remake-panel {
  position: relative; min-width: 0; display: flex; flex-direction: column; gap: 7px; padding: 14px; border-radius: 17px; background: var(--ui06-soft); border: 1px solid transparent; text-align: left;
}
[data-no996-views] .ui06-template-card:hover, [data-no996-views] .ui06-choice-card:hover, [data-no996-views] .ui06-look-card:hover { background: var(--ui06-acc); }
[data-no996-views] .ui06-template-card.is-active, [data-no996-views] .ui06-template-card[aria-pressed="true"], [data-no996-views] .ui06-template-card[data-active="true"], [data-no996-views] .ui06-choice-card[aria-pressed="true"], [data-no996-views] .ui06-look-card[aria-pressed="true"], [data-no996-views] .ui06-dh-step.is-active, [data-no996-views] .ui06-dh-step[aria-current="step"] { border-color: color-mix(in srgb, var(--ui06-tone) 45%, transparent); background: var(--ui06-acc); }
[data-no996-views] .ui06-template-card b, [data-no996-views] .ui06-choice-card b, [data-no996-views] .ui06-look-card b { font-size: 14px; }
[data-no996-views] .ui06-template-card small, [data-no996-views] .ui06-choice-card small, [data-no996-views] .ui06-look-card small, [data-no996-views] .ui06-template-head small { display: block; color: var(--ui06-dim); font-size: 11px; line-height: 1.7; }
[data-no996-views] .ui06-template-head { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
[data-no996-views] .ui06-template-check, [data-no996-views] .ui06-choice-check, [data-no996-views] .ui06-look-check { margin-left: auto; color: var(--ui06-tone); }
[data-no996-views] .ui06-template-fields, [data-no996-views] .ui06-template-summary, [data-no996-views] .ui06-template-foot, [data-no996-views] .ui06-detail-summary, [data-no996-views] .ui06-summary-row, [data-no996-views] .ui06-spec-list, [data-no996-views] .ui06-source-list, [data-no996-views] .ui06-post-list, [data-no996-views] .ui06-voice-list, [data-no996-views] .ui06-check-row, [data-no996-views] .ui06-route-list, [data-no996-views] .ui06-perks, [data-no996-views] .ui06-tickets { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
[data-no996-views] .ui06-template-fields { font-size: 12px; color: var(--ui06-dim); }
[data-no996-views] .ui06-template-summary, [data-no996-views] .ui06-draft-body, [data-no996-views] .ui06-draft-body--sm, [data-no996-views] .ui06-summary-row { padding: 13px 15px; border-radius: 15px; background: var(--ui06-soft); font-size: 12px; line-height: 1.85; white-space: pre-wrap; overflow-wrap: anywhere; }
[data-no996-views] .ui06-draft-head { display: flex; align-items: center; gap: 7px; font-size: 12px; font-weight: 600; margin-bottom: 5px; }
[data-no996-views] .ui06-step-list { list-style: none; padding: 0; margin: 12px 0; display: flex; flex-direction: column; gap: 7px; }
[data-no996-views] .ui06-step-list li { display: flex; gap: 10px; align-items: flex-start; padding: 10px 12px; border-radius: 13px; background: var(--ui06-soft); }
[data-no996-views] .ui06-step-no { flex: none; font-size: 11px; font-weight: 700; color: var(--ui06-tone); background: var(--ui06-acc); border-radius: 8px; padding: 3px 6px; }
[data-no996-views] .ui06-step-copy b, [data-no996-views] .ui06-step-text { display: block; font-size: 13px; }
[data-no996-views] .ui06-step-copy small { display: block; color: var(--ui06-dim); font-size: 12px; line-height: 1.7; margin-top: 3px; }
[data-no996-views] .ui06-post-list { margin-top: 4px; }
[data-no996-views] .ui06-post { background: var(--ui06-soft); }
[data-no996-views] .ui06-post[aria-pressed="true"], [data-no996-views] .ui06-post.is-active { background: var(--ui06-acc); border-color: color-mix(in srgb, var(--ui06-tone) 20%, transparent); }
[data-no996-views] .ui06-post-meta, [data-no996-views] .ui06-post-check, [data-no996-views] .ui06-est-row, [data-no996-views] .ui06-dh-step-text, [data-no996-views] .ui06-tut-foot, [data-no996-views] .ui06-tut-btns, [data-no996-views] .ui06-install-actions, [data-no996-views] .ui06-step-foot, [data-no996-views] .ui06-detail-actions, [data-no996-views] .ui06-section-toggle, [data-no996-views] .ui06-selling-row, [data-no996-views] .ui06-summary-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
[data-no996-views] .ui06-post-meta, [data-no996-views] .ui06-est-row, [data-no996-views] .ui06-tut-foot, [data-no996-views] .ui06-section-toggle, [data-no996-views] .ui06-selling-row, [data-no996-views] .ui06-summary-row { justify-content: space-between; }
[data-no996-views] .ui06-post-body, [data-no996-views] .ui06-panel-lede { font-size: 13px; line-height: 1.8; }
[data-no996-views] .ui06-post-thumb { width: 44px; height: 44px; border-radius: 12px; background: linear-gradient(140deg, #f4f9cf, #b6d7a1); display: grid; place-items: center; font-size: 20px; }
[data-no996-views] .ui06-week { grid-template-columns: repeat(auto-fit, minmax(142px, 1fr)); }
[data-no996-views] .ui06-day { display: flex; flex-direction: column; gap: 8px; min-width: 0; border-radius: 17px; padding: 14px; background: var(--ui06-soft); }
[data-no996-views] .ui06-day-name, [data-no996-views] .ui06-day-date { font-size: 12px; color: var(--ui06-dim); }
[data-no996-views] .ui06-day-dots { display: flex; flex-direction: column; gap: 5px; }
[data-no996-views] .ui06-dot { width: 7px; height: 7px; border-radius: 9px; display: inline-block; flex: none; background: var(--ui06-tone); }
[data-no996-views] .ui06-plus, [data-no996-views] .ui06-week-foot { font-size: 12px; color: var(--ui06-dim); }
[data-no996-views] .ui06-week-foot { display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-top: 12px; }
[data-no996-views] .ui06-voice-grid { align-items: stretch; }
[data-no996-views] .ui06-paper-card { display: flex; flex-direction: column; min-height: 560px; }
[data-no996-views] .ui06-paper-tools { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-left: auto; }
[data-no996-views] .ui06-paper-wrap { flex: 1; min-height: 360px; border-radius: 18px; overflow: hidden; margin: 14px 0; background: repeating-linear-gradient(to bottom, transparent 0, transparent 37px, var(--ui06-line) 37px, var(--ui06-line) 38px), var(--ui06-solid); border: 1px solid var(--ui06-line); }
[data-no996-views] .ui06-paper-input { display: block; width: 100%; height: 100%; min-height: 390px; padding: 22px 25px 22px 45px; border: 0; outline: 0; resize: vertical; background: transparent; font-family: KaiTi, 'Microsoft YaHei', serif; font-size: 21px; line-height: 38px; color: var(--ui06-ink); }
[data-no996-views] .ui06-paper-input::placeholder { color: var(--ui06-dim); }
[data-no996-views] .ui06-paper-stats { display: flex; align-items: center; gap: 7px; font-size: 12px; color: var(--ui06-dim); }
[data-no996-views] .ui06-paper-foot { display: flex; gap: 10px; align-items: center; justify-content: space-between; flex-wrap: wrap; }
[data-no996-views] .ui06-voice-panel { display: flex; flex-direction: column; gap: 13px; }
[data-no996-views] .ui06-voice-panel-body { display: flex; flex-direction: column; gap: 12px; min-height: 0; }
[data-no996-views] .ui06-voice-panel-foot { margin-top: auto; padding-top: 13px; display: flex; flex-direction: column; gap: 10px; }
[data-no996-views] .ui06-mode-switch, [data-no996-views] .ui06-tabs { display: inline-flex; gap: 4px; padding: 4px; border-radius: 14px; background: var(--ui06-soft); align-self: flex-start; }
[data-no996-views] .ui06-voice-row { display: flex; align-items: center; gap: 9px; width: 100%; padding: 10px 12px; border-radius: 14px; border: 1px solid transparent; background: var(--ui06-soft); text-align: left; }
[data-no996-views] .ui06-voice-row[aria-pressed="true"], [data-no996-views] .ui06-voice-row.is-active { background: var(--ui06-acc); border-color: color-mix(in srgb, var(--ui06-tone) 28%, transparent); }
[data-no996-views] .ui06-voice-txt { flex: 1; min-width: 0; }
[data-no996-views] .ui06-voice-txt b { display: block; font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
[data-no996-views] .ui06-voice-txt small { display: block; color: var(--ui06-dim); font-size: 11px; margin-top: 2px; }
[data-no996-views] .ui06-voice-play { padding: 7px; border-radius: 50%; width: 31px; height: 31px; display: grid; place-items: center; flex: none; background: var(--ui06-solid); }
[data-no996-views] .ui06-range-row { display: flex; flex-direction: column; gap: 5px; margin: 9px 0; }
[data-no996-views] .ui06-range-row > span, [data-no996-views] .ui06-range-row label { display: flex; justify-content: space-between; gap: 10px; font-size: 12px; color: var(--ui06-dim); }
[data-no996-views] .ui06-range-row input[type="range"] { width: 100%; accent-color: var(--ui06-tone); }
[data-no996-views] .ui06-adv-box, [data-no996-views] .ui06-after-box, [data-no996-views] .ui06-voice-result, [data-no996-views] .ui06-dh-preview-card, [data-no996-views] .ui06-dh-stage, [data-no996-views] .ui06-detail-preview, [data-no996-views] .ui06-remake-panel { border-radius: 17px; background: var(--ui06-soft); padding: 13px; }
[data-no996-views] .ui06-wave { display: flex; align-items: center; gap: 3px; height: 22px; }
[data-no996-views] .ui06-wave i { display: block; width: 3px; height: 40%; border-radius: 4px; background: var(--ui06-tone); }
[data-no996-views] .ui06-voice-check, [data-no996-views] .ui06-perk, [data-no996-views] .ui06-check-row { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: var(--ui06-dim); }
[data-no996-views] .ui06-install-card { text-align: center; display: flex; flex-direction: column; gap: 12px; align-items: center; }
[data-no996-views] .ui06-install-top { display: flex; flex-direction: column; align-items: center; gap: 8px; }
[data-no996-views] .ui06-zhi-tile { width: 62px; height: 62px; display: grid; place-items: center; border-radius: 22px; background: radial-gradient(circle at 30% 25%, #ffe7ba, #ff9b3c 65%, #e9581f); color: #512600; box-shadow: 0 11px 24px -14px #d54e23; }
[data-no996-views] .ui06-zhi-name { font-size: 20px; font-weight: 700; }
[data-no996-views] .ui06-ver, [data-no996-views] .ui06-update-badge { font-size: 11px; color: var(--ui06-dim); }
[data-no996-views] .ui06-platform-row, [data-no996-views] .ui06-browser-row { display: flex; flex-wrap: wrap; gap: 5px; justify-content: center; }
[data-no996-views] .ui06-browser-row { align-items: center; padding: 7px; border-radius: 13px; background: var(--ui06-soft); }
[data-no996-views] .ui06-browser-btn { padding: 6px 10px; font-size: 12px; background: transparent; }
[data-no996-views] .ui06-perk svg { color: #36a879; }
[data-no996-views] .ui06-perks { align-items: center; }
[data-no996-views] .ui06-install-actions { justify-content: center; width: 100%; }
[data-no996-views] .ui06-install-actions .ui06-primary { flex: 1; min-width: 150px; }
[data-no996-views] .ui06-tutorial-card { display: flex; flex-direction: column; gap: 13px; }
[data-no996-views] .ui06-ext-step { display: flex; flex-direction: column; gap: 10px; border-radius: 17px; padding: 16px; background: var(--ui06-soft); border: 1px solid transparent; }
[data-no996-views] .ui06-ext-step.is-active, [data-no996-views] .ui06-ext-step[aria-current="step"] { background: var(--ui06-solid); border-color: color-mix(in srgb, var(--ui06-tone) 25%, var(--ui06-line)); }
[data-no996-views] .ui06-ext-step-head { display: flex; align-items: center; gap: 9px; }
[data-no996-views] .ui06-ext-step-no { font-size: 17px; font-weight: 700; color: var(--ui06-tone); }
[data-no996-views] .ui06-ext-step-title { flex: 1; font-size: 14px; font-weight: 600; }
[data-no996-views] .ui06-ext-step-state { font-size: 11px; color: var(--ui06-dim); }
[data-no996-views] .ui06-ext-step-body { color: var(--ui06-dim); font-size: 12px; line-height: 1.85; }
[data-no996-views] .ui06-addrbar { display: flex; align-items: center; gap: 8px; padding: 9px 13px; border-radius: 12px; background: var(--ui06-solid); font-family: ui-monospace, Consolas, monospace; font-size: 12px; overflow-wrap: anywhere; }
[data-no996-views] .ui06-tut-progress { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
[data-no996-views] .ui06-progress-dots { display: inline-flex; align-items: center; gap: 6px; }
[data-no996-views] .ui06-progress-dots i { width: 24px; height: 4px; border-radius: 99px; background: var(--ui06-line); }
[data-no996-views] .ui06-progress-dots i.is-active { background: var(--ui06-tone); }
[data-no996-views] .ui06-tut-title { font-size: 17px; font-weight: 600; }
[data-no996-views] .ui06-tut-btns { justify-content: space-between; padding-top: 4px; }
[data-no996-views] .ui06-after-flow { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 9px; }
[data-no996-views] .ui06-after-item, [data-no996-views] .ui06-after-node { border-radius: 13px; padding: 11px; background: var(--ui06-soft); font-size: 12px; line-height: 1.6; }
[data-no996-views] .ui06-after-node { color: var(--ui06-tone); font-weight: 600; }
[data-no996-views] .ui06-art { --u06-fruit-rind:#aacb5b;--u06-fruit-pith:#f8ffda;--u06-fruit-deep:#98b743;--u06-fruit-flesh:#d7eb82; position: relative; overflow: hidden; width: 100%; aspect-ratio: 3 / 4; border-radius: 19px; isolation: isolate; display: flex; flex-direction: column; padding: 17px; color: #24361e; background: radial-gradient(ellipse at 15% 5%, #eaf6c4, transparent 65%), linear-gradient(145deg, #fcfce7, #c7dda1); }
[data-no996-views] .ui06-art--apricot, [data-no996-views] .ui06-art--peach { background: radial-gradient(ellipse at 20% 5%, #fff0d7, transparent 65%), linear-gradient(150deg, #ffe8c6, #eab58c); color: #4f311d; }
[data-no996-views] .ui06-art--apricot, [data-no996-views] .ui06-art--peach { --u06-fruit-rind:#f4a65a;--u06-fruit-pith:#fff3d9;--u06-fruit-deep:#e58c43;--u06-fruit-flesh:#ffd18b; }
[data-no996-views] .ui06-art--aqua { background: radial-gradient(ellipse at 15% 5%, #e0fcf9, transparent 65%), linear-gradient(150deg, #d0f2ef, #8fc9c3); color: #164143; }
[data-no996-views] .ui06-art--aqua { --u06-fruit-rind:#55b9b1;--u06-fruit-pith:#e8fffb;--u06-fruit-deep:#3b9f9c;--u06-fruit-flesh:#92ddd4; }
[data-no996-views] .ui06-art--berry { background: radial-gradient(ellipse at 20% 5%, #fbe7e9, transparent 65%), linear-gradient(150deg, #f3d5d7, #cd9ba6); color: #482832; }
[data-no996-views] .ui06-art--berry { --u06-fruit-rind:#b8658e;--u06-fruit-pith:#ffe9f2;--u06-fruit-deep:#9b4a76;--u06-fruit-flesh:#d893b7; }
[data-no996-views] .ui06-art--ratio-square { aspect-ratio: 1; }
[data-no996-views] .ui06-art--ratio-story { aspect-ratio: 9 / 16; }
[data-no996-views] .ui06-art--ratio-banner { aspect-ratio: 2 / 1; }
[data-no996-views] .ui06-art-glow { position: absolute; z-index: -1; left: -10%; bottom: 10%; width: 75%; aspect-ratio: 1; border-radius: 50%; background: #f9e7557d; filter: blur(38px); }
[data-no996-views] .ui06-art-ring { position: absolute; z-index: -1; right: -14%; top: 25%; width: 78%; aspect-ratio: 1; border: 1px solid #ffffff70; border-radius: 50%; }
[data-no996-views] .ui06-art-type { position: relative; z-index: 2; display: flex; flex-direction: column; align-items: flex-start; gap: 5px; }
[data-no996-views] .ui06-art-type strong { max-width: 72%; font-family: SimSun, serif; font-size: clamp(21px, 2.1vw, 33px); line-height: 1.2; letter-spacing: .02em; }
[data-no996-views] .ui06-art-type small { max-width: 62%; font-size: 11px; line-height: 1.7; opacity: .8; }
[data-no996-views] .ui06-art-badge { background: #ffffff8c; border-radius: 99px; padding: 4px 9px; font-size: 10px; line-height: 1.4; }
[data-no996-views] .ui06-art-stage { position: absolute; inset: 13% 5% 9% 23%; display: grid; place-items: center; }
[data-no996-views] .ui06-art-fruit { position: absolute; right: -9%; bottom: -9%; width: 88%; opacity: .95; filter: drop-shadow(0 12px 12px #25350f26); }
[data-no996-views] .ui06-art-fruit svg { display: block; width: 100%; height: auto; }
[data-no996-views] .ui06-art-can { position: relative; z-index: 2; width: 31%; height: 54%; min-height: 130px; margin-top: 12%; margin-right: 24%; display: flex; flex-direction: column; align-items: center; overflow: hidden; border-radius: 14px 14px 18px 18px / 18px 18px 22px 22px; background: linear-gradient(90deg, #a5b895, #f8f9e2 24%, #fffdf4 46%, #dfe1c8 86%, #95a280); border: 1px solid #ffffff9c; box-shadow: 7px 18px 25px #27381d33, inset 0 4px 0 #ffffff80; transform: rotate(-8deg); }
[data-no996-views] .ui06-art-can-lid { width: 100%; height: 9%; min-height: 8px; background: linear-gradient(#e8dfbf, #a79e7d); flex: none; }
[data-no996-views] .ui06-art-can-label { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; color: #334720; font-family: SimSun, serif; }
[data-no996-views] .ui06-art-can-label b { font-size: clamp(13px, 1.5vw, 21px); line-height: 1.2; }
[data-no996-views] .ui06-art-can-label i { font-style: normal; font-size: 10px; letter-spacing: .1em; }
[data-no996-views] .ui06-art-can-label small { font-size: 8px; opacity: .6; }
[data-no996-views] .ui06-art--comp-stack .ui06-art-can { margin-top: 5%; margin-right: 0; }
[data-no996-views] .ui06-art--comp-split .ui06-art-type strong { font-size: clamp(18px, 1.6vw, 26px); }
[data-no996-views] .ui06-art--comp-center .ui06-art-stage { inset: 34% 6% 8% 16%; }
[data-no996-views] .ui06-art-ice { position: absolute; right: 0; bottom: 6%; width: 42%; height: 30%; display: flex; gap: 5%; align-items: center; justify-content: center; }
[data-no996-views] .ui06-art-ice i { display: block; width: 38%; aspect-ratio: 1; border-radius: 9px; background: linear-gradient(135deg, #ffffffb5, #d4f2f86b); border: 1px solid #ffffffc7; box-shadow: inset 0 0 10px white; transform: rotate(14deg); }
[data-no996-views] .ui06-art-bubbles { position: absolute; inset: 25% 5% 10% 40%; pointer-events: none; }
[data-no996-views] .ui06-art-bubbles i { position: absolute; display: block; width: 6px; height: 6px; border-radius: 50%; border: 1px solid #fff9; background: #ffffff40; }
[data-no996-views] .ui06-art-bubbles i:nth-child(2) { left: 22%; top: 40%; width: 4px; height: 4px; }
[data-no996-views] .ui06-art-bubbles i:nth-child(3) { left: 50%; top: 12%; width: 9px; height: 9px; }
[data-no996-views] .ui06-art-bubbles i:nth-child(4) { left: 69%; top: 48%; }
[data-no996-views] .ui06-art-bubbles i:nth-child(5) { left: 32%; top: 70%; width: 3px; height: 3px; }
[data-no996-views] .ui06-art-bubbles i:nth-child(6) { left: 78%; top: 20%; width: 5px; height: 5px; }
[data-no996-views] .ui06-art-leaf { position: absolute; width: 23%; height: 15%; border-radius: 100% 0 100% 0; background: linear-gradient(135deg, #a4c46e, #567944); opacity: .9; }
[data-no996-views] .ui06-art-leaf--a { top: 8%; right: 3%; transform: rotate(-25deg); }
[data-no996-views] .ui06-art-leaf--b { top: 5%; right: 18%; transform: rotate(20deg) scale(.7); opacity: .65; }
[data-no996-views] .ui06-art-mint { position: absolute; left: 28%; bottom: 2%; display: flex; gap: 2px; transform: rotate(-22deg); }
[data-no996-views] .ui06-art-mint i { width: 19px; height: 31px; background: #4e9b56; border-radius: 100% 0 100% 0; opacity: .85; transform: rotate(17deg); }
[data-no996-views] .ui06-art-sheen { position: absolute; inset: 0; border-radius: inherit; background: linear-gradient(125deg, #ffffff45, transparent 30%); pointer-events: none; box-shadow: inset 0 0 0 1px #ffffff65; }
[data-no996-views] .ui06-art-foot { position: absolute; left: 15px; bottom: 11px; font-size: 9px; opacity: .55; }
[data-no996-views] .ui06-art-grid { grid-template-columns: repeat(auto-fit, minmax(165px, 1fr)); align-items: start; }
[data-no996-views] .ui06-art--ratio-story { max-width: 220px; }
[data-no996-views] .ui06-art--ratio-banner { max-height: 230px; }
[data-no996-views] .ui06-art-pick { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
[data-no996-views] .ui06-art-pick-meta { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 12px; }
[data-no996-views] .ui06-art-pick-name { font-weight: 600; font-size: 13px; }
[data-no996-views] .ui06-poster-thumbs { grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); }
[data-no996-views] .ui06-poster-thumb { padding: 5px; border-radius: 18px; background: var(--ui06-soft); border: 1px solid transparent; display: flex; flex-direction: column; gap: 6px; min-width: 0; }
[data-no996-views] .ui06-poster-thumb[aria-pressed="true"], [data-no996-views] .ui06-poster-thumb.is-active { border-color: var(--ui06-tone); }
[data-no996-views] .ui06-poster-thumb-art { width: 100%; overflow: hidden; border-radius: 13px; }
[data-no996-views] .ui06-poster-thumb-art .ui06-art { border-radius: inherit; padding: 10px; font-size: 9px; min-height: 125px; }
[data-no996-views] .ui06-poster-thumb-art .ui06-art-type strong { font-size: 15px; }
[data-no996-views] .ui06-poster-thumb-art .ui06-art-can { min-height: 80px; border-radius: 7px; }
[data-no996-views] .ui06-poster-thumb-label { font-size: 12px; padding: 2px 7px 5px; text-align: center; overflow-wrap: anywhere; }
[data-no996-views] .ui06-poster-stage, [data-no996-views] .ui06-remake-frame, [data-no996-views] .ui06-detail-preview { display: grid; place-items: center; min-height: 240px; padding: 14px; border-radius: 19px; background: var(--ui06-soft); }
[data-no996-views] .ui06-poster-stage .ui06-art { max-width: 330px; }
[data-no996-views] .ui06-remake-panels { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 12px; }
[data-no996-views] .ui06-remake-panel .ui06-art { max-width: 300px; margin: auto; }
[data-no996-views] .ui06-wire { display: flex; flex-direction: column; gap: 5px; padding: 12px; border-radius: 15px; background: var(--ui06-soft); border: 1px solid transparent; }
[data-no996-views] .ui06-wire.is-active, [data-no996-views] .ui06-wire[data-selected="true"] { border-color: color-mix(in srgb, var(--ui06-tone) 30%, transparent); background: var(--ui06-acc); }
[data-no996-views] .ui06-wire-lines { display: flex; flex-direction: column; gap: 5px; margin: 8px 0; }
[data-no996-views] .ui06-wire-lines i { display: block; height: 5px; border-radius: 8px; background: color-mix(in srgb, var(--ui06-ink) 10%, transparent); }
[data-no996-views] .ui06-wire-lines i:nth-child(2) { width: 77%; }
[data-no996-views] .ui06-wire-lines i:nth-child(3) { width: 56%; }
[data-no996-views] .ui06-wire-title { font-size: 13px; font-weight: 600; }
[data-no996-views] .ui06-wire-tag { align-self: flex-start; font-size: 10px; color: var(--ui06-tone); }
[data-no996-views] .ui06-wire-visual { height: 60px; border-radius: 10px; background: linear-gradient(140deg, #d9edbe, #f3efc6); margin: 5px 0; }
[data-no996-views] .ui06-selling-row, [data-no996-views] .ui06-source-row, [data-no996-views] .ui06-source-check, [data-no996-views] .ui06-section-toggle { padding: 10px 12px; border-radius: 13px; background: var(--ui06-soft); font-size: 12px; }
[data-no996-views] .ui06-source-row, [data-no996-views] .ui06-source-check { display: flex; align-items: center; gap: 8px; cursor: pointer; }
[data-no996-views] .ui06-source-copy { flex: 1; min-width: 0; }
[data-no996-views] .ui06-source-copy small { display: block; color: var(--ui06-dim); margin-top: 2px; }
[data-no996-views] .ui06-source-row input, [data-no996-views] .ui06-source-check input, [data-no996-views] .ui06-section-toggle input, [data-no996-views] .ui06-selling-row input { accent-color: var(--ui06-tone); }
[data-no996-views] .ui06-spec-list { margin-top: 12px; }
[data-no996-views] .ui06-spec-list > div { display: flex; justify-content: space-between; gap: 10px; padding: 8px 0; border-bottom: 1px solid var(--ui06-line); font-size: 12px; }
[data-no996-views] .ui06-spec-list dt { color: var(--ui06-dim); }
[data-no996-views] .ui06-spec-list dd { margin: 0; text-align: right; }
[data-no996-views] .ui06-stepper { display: flex; gap: 5px; overflow-x: auto; padding-bottom: 2px; }
[data-no996-views] .ui06-step-btn { display: inline-flex; align-items: center; gap: 6px; background: var(--ui06-soft); color: var(--ui06-dim); white-space: nowrap; padding: 8px 11px; }
[data-no996-views] .ui06-step-btn.is-active, [data-no996-views] .ui06-step-btn[aria-current="step"], [data-no996-views] .ui06-step-btn[aria-selected="true"] { background: var(--ui06-acc); color: var(--ui06-tone); font-weight: 600; }
[data-no996-views] .ui06-step-num { display: grid; place-items: center; width: 20px; height: 20px; border-radius: 7px; background: var(--ui06-solid); font-size: 10px; }
[data-no996-views] .ui06-detail-hero { display: flex; align-items: center; gap: 15px; flex-wrap: wrap; }
[data-no996-views] .ui06-detail-kicker { font-size: 11px; color: var(--ui06-tone); display: flex; align-items: center; gap: 5px; }
[data-no996-views] .ui06-detail-block { margin-top: 14px; }
[data-no996-views] .ui06-detail-card h3, [data-no996-views] .ui06-detail-card h4 { font-size: 14px; margin-bottom: 6px; }
[data-no996-views] .ui06-detail-actions { justify-content: space-between; }
[data-no996-views] .ui06-section-toggle { gap: 9px; }
[data-no996-views] .ui06-detail-summary { font-size: 13px; line-height: 1.9; }
[data-no996-views] .ui06-dh-steps { grid-template-columns: repeat(4, minmax(0, 1fr)); }
[data-no996-views] .ui06-dh-step { cursor: pointer; gap: 6px; }
[data-no996-views] .ui06-dh-step-num { display: inline-grid; place-items: center; width: 22px; height: 22px; border-radius: 8px; background: var(--ui06-acc); color: var(--ui06-tone); font-size: 11px; font-weight: 600; }
[data-no996-views] .ui06-dh-step-text { justify-content: space-between; font-size: 12px; flex-wrap: nowrap; }
[data-no996-views] .ui06-dh-step-text b { font-size: 13px; }
[data-no996-views] .ui06-dh-stage-wrap { border-radius: 18px; background: var(--ui06-soft); overflow: hidden; }
[data-no996-views] .ui06-dh-stage { position: relative; width: 100%; aspect-ratio: 16 / 10; display: flex; align-items: center; justify-content: center; overflow: hidden; background: radial-gradient(ellipse at 30% 15%, #fff5de, #e7d3b6); }
[data-no996-views] .ui06-dh-stage.is-portrait, [data-no996-views] .ui06-dh-stage[data-ratio="portrait"] { aspect-ratio: 9 / 12; }
[data-no996-views] .ui06-dh-stage.is-square, [data-no996-views] .ui06-dh-stage[data-ratio="square"] { aspect-ratio: 1; }
[data-no996-views] .ui06-avatar { width: min(64%, 310px); height: auto; max-height: 92%; object-fit: contain; }
[data-no996-views] .ui06-dh-stage-tag { position: absolute; left: 12px; top: 12px; border-radius: 99px; padding: 5px 10px; background: #ffffffe0; color: #364052; font-size: 11px; }
[data-no996-views] .ui06-dh-stage-deco { position: absolute; inset: auto -10% -30% -10%; height: 55%; background: radial-gradient(ellipse, #fff8e880, transparent 70%); }
[data-no996-views] .ui06-dh-facts { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
[data-no996-views] .ui06-dh-caption { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 10px 13px; font-size: 12px; color: var(--ui06-dim); }
[data-no996-views] .ui06-dh-checks { margin: 13px 0; }
[data-no996-views] .ui06-dh-check { flex-direction: row; align-items: flex-start; gap: 9px; background: var(--ui06-soft); }
[data-no996-views] .ui06-dh-check-ico { flex: none; display: grid; place-items: center; width: 23px; height: 23px; border-radius: 8px; background: var(--ui06-acc); color: var(--ui06-tone); }
[data-no996-views] .ui06-dh-check-copy b { display: block; font-size: 13px; }
[data-no996-views] .ui06-dh-check-copy small { display: block; color: var(--ui06-dim); font-size: 12px; line-height: 1.7; margin-top: 2px; }
[data-no996-views] .ui06-dh-preview-card { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 8px; padding: 25px 16px; }
[data-no996-views] .ui06-dh-preview-card .ui06-avatar { width: 125px; }
[data-no996-views] .ui06-voice-ico { border-radius: 11px; width: 30px; height: 30px; }
[data-no996-views] .ui06-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; gap: 6px; min-height: 150px; padding: 22px; border-radius: 16px; background: var(--ui06-soft); color: var(--ui06-dim); font-size: 12px; line-height: 1.7; }
[data-no996-views] .ui06-empty b { color: var(--ui06-ink); font-size: 13px; }
[data-no996-views] .ui06-check-card { display: flex; flex-direction: column; gap: 11px; }
[data-no996-views] .ui06-check-tag { font-size: 11px; padding: 4px 8px; border-radius: 9px; background: var(--ui06-soft); color: var(--ui06-dim); }
[data-no996-views] .ui06-toggle-mock { width: 36px; height: 21px; border-radius: 99px; background: var(--ui06-line); position: relative; display: inline-block; flex: none; }
[data-no996-views] .ui06-toggle-mock::after { content: ''; position: absolute; top: 3px; left: 3px; width: 15px; height: 15px; border-radius: 50%; background: var(--ui06-solid); box-shadow: 0 1px 3px #0002; }
[data-no996-views] .ui06-toggle-mock[data-on="true"], [data-no996-views] .ui06-toggle-mock.is-on { background: var(--ui06-tone); }
[data-no996-views] .ui06-toggle-mock[data-on="true"]::after, [data-no996-views] .ui06-toggle-mock.is-on::after { left: 18px; }
[data-no996-views] .ui06-remake-panel .ui06-panel-label { margin-bottom: 8px; }
[data-no996-views] .ui06-guard-note, [data-no996-views] .ui06-panel-note { overflow-wrap: anywhere; }
[data-no996-views] .ui06-paper { min-height: 100%; display: flex; }
[data-no996-views] .ui06-voice-row { display: flex; align-items: center; gap: 8px; padding: 7px 10px; min-height: 56px; }
[data-no996-views] .ui06-voice-main { flex: 1; min-width: 0; min-height: 0; display: flex; flex-direction: row; align-items: center; gap: 9px; padding: 5px 2px; border: 0; border-radius: 10px; background: transparent; text-align: left; }
[data-no996-views] .ui06-voice-main:hover { background: color-mix(in srgb, var(--ui06-tone) 6%, transparent); }
[data-no996-views] .ui06-voice-row.is-active, [data-no996-views] .ui06-voice-row:has(.ui06-voice-main[aria-pressed="true"]) { background: var(--ui06-acc); border-color: color-mix(in srgb, var(--ui06-tone) 28%, transparent); }
[data-no996-views] .ui06-voice-check { display: grid; place-items: center; width: 18px; flex: none; color: var(--ui06-tone); }
[data-no996-views] .ui06-sec-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; min-width: 0; }
[data-no996-views] .ui06-sec-head > b { font-size: 13px; }
[data-no996-views] .ui06-sec-head > small, [data-no996-views] .ui06-sec-head > .ui06-soft-pill, [data-no996-views] .ui06-sec-head > .ui06-tag { margin-left: auto; }
[data-no996-views] .ui06-result-copy { flex: 1; min-width: 0; }
[data-no996-views] .ui06-result-copy b, [data-no996-views] .ui06-result-copy small { display: block; }
[data-no996-views] .ui06-result-copy small { margin-top: 3px; color: var(--ui06-dim); font-size: 11px; line-height: 1.6; }
[data-no996-views] .ui06-voice-result { display: flex; align-items: center; gap: 9px; font-size: 12px; color: var(--ui06-dim); line-height: 1.7; }
[data-no996-views] .ui06-choice-copy { display: flex; flex-direction: column; gap: 2px; min-width: 0; text-align: left; }
[data-no996-views] .ui06-look-art { width: 100%; aspect-ratio: 1.55; border-radius: 12px; background: radial-gradient(ellipse at 50% 100%, #d8ecbe, #f7eedb); display: grid; place-items: center; overflow: hidden; }
[data-no996-views] .ui06-look-art .ui06-avatar { width: 52%; height: 92%; margin-top: 13%; }
[data-no996-views] .ui06-look-meta { display: flex; align-items: center; justify-content: space-between; gap: 6px; font-size: 12px; flex-wrap: wrap; }
[data-no996-views] .ui06-look-meta small { color: var(--ui06-dim); }
[data-no996-views] .ui06-panel-meta { color: var(--ui06-dim); font-size: 11px; line-height: 1.75; }
[data-no996-views] .ui06-perm-box { display: flex; flex-direction: column; gap: 9px; padding: 12px; border-radius: 16px; background: var(--ui06-soft); }
[data-no996-views] .ui06-ext-steps { display: flex; flex-direction: column; gap: 10px; padding: 0; margin: 0; list-style: none; }
[data-no996-views] .ui06-ext-step-head { display: flex; align-items: center; gap: 9px; width: 100%; padding: 0; border: 0; border-radius: 9px; background: transparent; text-align: left; }
[data-no996-views] .ui06-ext-step-title { display: flex; align-items: center; flex: 1; gap: 6px; flex-wrap: wrap; font-size: 13px; font-weight: 600; }
[data-no996-views] .ui06-ext-step-title .ui06-tag { padding: 2px 6px; font-size: 9px; }
[data-no996-views] .ui06-ext-step-state { display: grid; place-items: center; color: var(--ui06-dim); }
[data-no996-views] .ui06-ext-step.is-done .ui06-ext-step-state { color: #36a879; }
[data-no996-views] .ui06-ext-demo { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
[data-no996-views] .ui06-addrbar { width: 100%; flex-wrap: wrap; border: 1px solid var(--ui06-line); }
[data-no996-views] .ui06-ext-status { display: inline-flex; align-items: center; gap: 5px; border-radius: 99px; padding: 4px 9px; font-size: 11px; background: var(--ui06-soft); color: var(--ui06-dim); }
[data-no996-views] .ui06-ext-status.is-ready { color: #237957; background: color-mix(in srgb, #36a879 12%, transparent); }
[data-no996-views] .ui06-after-title { display: flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 600; }
[data-no996-views] .ui06-hit { position: absolute; inset: 0; z-index: 3; width: 100%; height: 100%; opacity: 0; border: 0; border-radius: inherit; cursor: pointer; }
[data-no996-views] .ui06-art-pick, [data-no996-views] .ui06-poster-thumb { position: relative; }
[data-no996-views] .ui06-editor-box { display: flex; flex-direction: column; gap: 10px; }
[data-no996-views] .ui06-count { display: inline-grid; place-items: center; min-width: 18px; height: 18px; border-radius: 99px; background: var(--ui06-acc); color: var(--ui06-tone); font-size: 10px; }
[data-no996-views] .ui06-swatch { display: inline-block; width: 15px; height: 15px; border-radius: 50%; box-shadow: inset 0 0 0 1px #0000000d; flex: none; }
[data-no996-views] .ui06-range-row--wide { width: 100%; }
[data-no996-views] .ui06-wire--center { align-items: center; text-align: center; }
[data-no996-views] .ui06-art--apricot { color: #4c321e; }
[data-no996-views] .ui06-dh-backdrop--citrus { background: radial-gradient(ellipse at 30% 10%, #f7fbe4, #dce9b7); }
[data-no996-views] .ui06-dh-backdrop--peach { background: radial-gradient(ellipse at 30% 10%, #fff2e2, #efccb0); }
[data-no996-views] .ui06-dh-backdrop--aqua { background: radial-gradient(ellipse at 30% 10%, #e8fcfa, #b0d9d7); }
[data-no996-views] .ui06-panel-meta, [data-no996-views] .ui06-art-pick-meta small { overflow-wrap: anywhere; }
[data-no996-views] .ui06 p { overflow-wrap: anywhere; }
@media (max-width: 1080px) {
  [data-no996-views] .ui06-layout, [data-no996-views] .ui06-ext-grid, [data-no996-views] .ui06-voice-grid { grid-template-columns: minmax(0, 1fr); }
  [data-no996-views] .ui06-aside { order: -1; }
  [data-no996-views] .ui06-paper-card { min-height: 380px; }
  [data-no996-views] .ui06-paper-wrap { min-height: 280px; }
  [data-no996-views] .ui06-paper-input { min-height: 300px; }
  [data-no996-views] .ui06-dh-steps { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 620px) {
  [data-no996-views] .ui06 { gap: 12px; }
  [data-no996-views] .ui06-card, [data-no996-views] .ui06-paper-card, [data-no996-views] .ui06-install-card, [data-no996-views] .ui06-tutorial-card, [data-no996-views] .ui06-voice-panel, [data-no996-views] .ui06-detail-card { padding: 13px; border-radius: 18px; }
  [data-no996-views] .ui06-dh-steps, [data-no996-views] .ui06-form-grid, [data-no996-views] .ui06-section-grid { grid-template-columns: minmax(0, 1fr); }
  [data-no996-views] .ui06-card-head { gap: 8px; }
  [data-no996-views] .ui06-card-head-extra { width: 100%; }
  [data-no996-views] .ui06-tab, [data-no996-views] .ui06-seg-btn { flex: 1; text-align: center; }
  [data-no996-views] .ui06-primary, [data-no996-views] .ui06-ghost-btn, [data-no996-views] .ui06-mini-btn { min-height: 38px; }
  [data-no996-views] .ui06-dh-stage { aspect-ratio: 1; }
  [data-no996-views] .ui06-paper-input { padding: 15px 18px 15px 25px; font-size: 18px; }
}
@media (prefers-reduced-motion: reduce) { [data-no996-views] .ui06 button { transition: none; } }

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
.no996-views-open-button:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(0, 0, 0, .05));
  color: var(--dsw-alias-label-primary, #0a0b0d);
}
.no996-views-open-button:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary, #ff6400);
  outline-offset: 2px;
}

`;var za=require("react/jsx-runtime"),cf="no996-workbench-views-client",ff=["slots","theme","layout"],xn="no996.workbench.views",pf="no996.workbench.views.open",mf="data-no996-views",br=ma.length,vr=null,wr=new Set;function gf(){for(let e of[...wr])e()}function yr(e){vr!==e&&(vr=e,gf())}function xf(e){return wr.add(e),()=>{wr.delete(e)}}function Uu(){return vr}function hf(){let e=(0,ja.useRef)(null);return(0,ja.useLayoutEffect)(()=>{let a=e.current;return yr(a),()=>{yr(null)}},[]),(0,za.jsx)("div",{ref:e,className:"no996-views-anchor","data-no996-views-anchor":"","aria-hidden":"true",children:"正在载入不加班工作台视图…"})}function bf({usePanelInfo:e}){let a=e(n=>n.activePanelId===xn),t=(0,ja.useSyncExternalStore)(xf,Uu,Uu),i=(0,ja.useRef)(null);if(i.current===null){let n=document.createElement("div");n.className="no996-views-portal-host",n.setAttribute("data-no996-views-portal",""),n.style.display="none",i.current=n}let o=i.current;return(0,ja.useLayoutEffect)(()=>{let n=i.current;if(n!==null)return document.body.appendChild(n),()=>{n.remove()}},[]),(0,ja.useLayoutEffect)(()=>{if(!a||t===null){o.style.display="none";return}let n=0,l=()=>{let C=t.getBoundingClientRect();if(C.width<=0||C.height<=0){o.style.display="none";return}o.style.display="block",o.style.left=`${Math.round(C.left)}px`,o.style.top=`${Math.round(C.top)}px`,o.style.width=`${Math.round(C.width)}px`,o.style.height=`${Math.round(C.height)}px`},u=()=>{n===0&&(n=requestAnimationFrame(()=>{n=0,l()}))};l();let w=typeof ResizeObserver=="function"?new ResizeObserver(u):null;return w?.observe(t),window.addEventListener("resize",u),()=>{n!==0&&cancelAnimationFrame(n),w?.disconnect(),window.removeEventListener("resize",u),o.style.display="none"}},[a,t,o]),(0,qu.createPortal)((0,za.jsx)("div",{className:"no996-views-root","data-no996-views":"",children:(0,za.jsx)(hr,{})}),o)}function vf({size:e}){return(0,za.jsx)(la,{size:e??18,strokeWidth:1.7,"aria-hidden":"true"})}function wf({onClick:e}){return(0,za.jsxs)("button",{type:"button",className:"no996-views-open-button","data-no996-views-open":"",title:`打开不加班 · 预览资产（${br} 个离线 UI 预览）`,"aria-label":`打开工作台离线预览资产（${br} 个）`,onClick:e,children:[(0,za.jsx)(la,{size:15,strokeWidth:1.7,"aria-hidden":"true"}),(0,za.jsx)("span",{children:"预览资产"})]})}function yf(e){e.effect(()=>{let a=document.createElement("style");return a.setAttribute(mf,""),a.textContent=Fu,document.head.appendChild(a),()=>{a.remove()}},"no996-views: scoped styles"),e.effect(()=>{let a=()=>e.theme.getTheme().active.colorScheme==="dark",t=Al({dark:a(),setMode:i=>{e.theme.setTheme(i)},subscribe:i=>{let o=e.on("theme/change",()=>{Dl(a())});return()=>{o()}}});return()=>{t()}},"no996-views: theme bridge"),e.effect(()=>(kn(()=>{e.layout.selectPanel(null)}),()=>{kn(null)}),"no996-views: exit link"),e.effect(()=>()=>{yr(null),kl()},"no996-views: in-memory route"),e.effect(()=>e.slots.inject("main",()=>e.slots.register({name:"main",key:xn},hf)),"no996-views: main panel"),e.effect(()=>e.slots.inject("sidebar.panellist",()=>e.slots.register({name:"sidebar.panellist",id:xn,order:45,label:()=>`不加班 · 预览资产（${br}）`},vf)),"no996-views: sidebar entry"),e.effect(()=>e.slots.inject("conversation.input.right",()=>e.slots.register({name:"conversation.input.right",id:pf,order:860,label:()=>"打开工作台预览资产"},()=>(0,za.jsx)(wf,{onClick:()=>{e.layout.selectPanel(xn)}}))),"no996-views: composer button"),e.effect(()=>e.slots.inject("shell.overlay",()=>e.slots.register({name:"shell.overlay",id:"no996.workbench.views.keeper",order:10},bf)),"no996-views: keep-alive keeper")}
return module.exports; } });
