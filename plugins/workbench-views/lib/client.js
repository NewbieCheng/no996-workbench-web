window.__ModuleLoader__.load({ id: "@no996/workbench-views", factory: (require) => {
var module = { exports: {} }; var exports = module.exports;
"use strict";var is=Object.defineProperty;var Fm=Object.getOwnPropertyDescriptor;var Um=Object.getOwnPropertyNames;var _m=Object.prototype.hasOwnProperty;var qm=(e,a)=>{for(var t in a)is(e,t,{get:a[t],enumerable:!0})},$m=(e,a,t,n)=>{if(a&&typeof a=="object"||typeof a=="function")for(let i of Um(a))!_m.call(e,i)&&i!==t&&is(e,i,{get:()=>a[i],enumerable:!(n=Fm(a,i))||n.enumerable});return e};var Hm=e=>$m(is({},"__esModule",{value:!0}),e);var fg={};qm(fg,{apply:()=>pg,inject:()=>tg,name:()=>ag});module.exports=Hm(fg);var Kt=require("react"),gm=require("react-dom");var Qo=require("react");var Rl=e=>e?.replace(/([a-z0-9])([A-Z])/g,"$1-$2").toLowerCase();function El(e,a,t=[]){if(a==null)throw new Error("[lucide]: iconNode is required when icon name is used");return{name:Rl(e),size:24,node:a,...t.length>0?{aliases:t}:{}}}var Bl=e=>{let a="",t=!1;for(let n of e){if(n==="-"||n==="_"||n<=" "){t=a.length>0;continue}a.length===0?a+=n.toLowerCase():a+=t?n.toUpperCase():n,t=!1}return a};var Ol=e=>{let a=Bl(e);return a.charAt(0).toUpperCase()+a.slice(1)};var Ei=require("react");var Ri=(...e)=>e.filter((a,t,n)=>!!a&&a.trim()!==""&&n.indexOf(a)===t).join(" ").trim();var Yt={xmlns:"http://www.w3.org/2000/svg",width:24,height:24,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor","stroke-width":2,"stroke-linecap":"round","stroke-linejoin":"round"};function os(e){return e!=null}function Fl(e,a={}){let t=a.attributeNames??{},n=y=>t[y]??y,i=e.size??e.width??Yt.width,o=e.size??e.height??Yt.height,r=e.aliases?.filter(y=>typeof y=="string"&&y.trim()!=="").map(y=>`lucide-${y}`)??[],l=[...e.name?[`lucide-${e.name}`]:[],...r],u=a.className?.split(" ").filter(Boolean)??[],s=a.includeDefaultClasses===!1?Ri(...u):Ri("lucide",...l,...u),d=a.absoluteStrokeWidth?Number(a.strokeWidth??Yt["stroke-width"])*Number(e.size??e.width??Yt.width)/Number(a.size??a.width??Yt.width):a.strokeWidth??Yt["stroke-width"];return["svg",{...Object.entries(Yt).reduce((y,[b,h])=>(y[n(b)]=h,y),{}),..."color"in a&&a.color&&{[n("stroke")]:a.color},..."size"in a&&os(a.size)&&{[n("width")]:a.size,[n("height")]:a.size},..."width"in a&&os(a.width)&&{[n("width")]:a.width},..."height"in a&&os(a.height)&&{[n("height")]:a.height},[n("stroke-width")]:d,...s&&{[n("class")]:s},[n("viewBox")]:`0 0 ${i} ${o}`,...a.hasA11yProp===!1?{[n("aria-hidden")]:"true"}:{},..."attributes"in a&&a.attributes},e.node.map(y=>{let[b,h,z]=y,N=a.nonScalingStroke?{[n("vector-effect")]:"non-scaling-stroke",...h}:h;return z?[b,N,z]:[b,N]})]}function Ul(e,a={}){return Fl(e,{...a,attributeNames:{...a.attributeNames,class:"className","stroke-width":"strokeWidth","stroke-linecap":"strokeLinecap","stroke-linejoin":"strokeLinejoin","vector-effect":"vectorEffect"}})}var _l=e=>{for(let a in e)if(a.startsWith("aria-")||a==="role"||a==="title")return!0;return!1};var Kn=require("react");var Gm=(0,Kn.createContext)({});var ql=()=>(0,Kn.useContext)(Gm);var $l=(0,Ei.forwardRef)(({color:e,size:a,width:t,height:n,strokeWidth:i,absoluteStrokeWidth:o,nonScalingStroke:r,className:l="",children:u,iconNode:s=[],icon:d={node:s,aliases:[],size:24},...p},y)=>{let{size:b=24,strokeWidth:h=2,absoluteStrokeWidth:z=!1,nonScalingStroke:N=!1,color:x="currentColor",className:f=""}=ql()??{},E=!!u||_l(p),[T,I,H=[]]=Ul(d,{color:e??x,width:t??a??b,height:n??a??b,strokeWidth:i??h,absoluteStrokeWidth:o??z,nonScalingStroke:r??N,className:Ri(f,l),hasA11yProp:E,attributes:p});return(0,Ei.createElement)(T,{ref:y,...I},[...H.map(([pe,Te])=>(0,Ei.createElement)(pe,Te)),...Array.isArray(u)?u:[u]])});function g(e,a=[],t=[]){let n=typeof e=="string"?El(e,a,t):e,i=(0,Qo.forwardRef)(({className:o,...r},l)=>(0,Qo.createElement)($l,{ref:l,icon:n,className:o,...r}));return n.name&&(i.displayName=Ol(n.name)),i}var Hl={name:"archive",size:24,node:[["rect",{width:"20",height:"5",x:"2",y:"3",rx:"1",key:"1wp1u1"}],["path",{d:"M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8",key:"1s80jp"}],["path",{d:"M10 12h4",key:"a56b0p"}]]};Hl.node;var xn=g(Hl);var Gl={name:"arrow-right",size:24,node:[["path",{d:"M5 12h14",key:"1ays0h"}],["path",{d:"m12 5 7 7-7 7",key:"xquz4c"}]]};Gl.node;var bn=g(Gl);var Wl={name:"arrow-up-right",size:24,node:[["path",{d:"M7 7h10v10",key:"1tivn9"}],["path",{d:"M7 17 17 7",key:"1vkiza"}]]};Wl.node;var Bi=g(Wl);var Vl={name:"arrow-up",size:24,node:[["path",{d:"m5 12 7-7 7 7",key:"hav0vg"}],["path",{d:"M12 19V5",key:"x0mq9r"}]]};Vl.node;var Oi=g(Vl);var jl={name:"at-sign",size:24,node:[["circle",{cx:"12",cy:"12",r:"4",key:"4exip2"}],["path",{d:"M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8",key:"7n84p3"}]]};jl.node;var vn=g(jl);var Kl={name:"audio-lines",size:24,node:[["path",{d:"M2 10v3",key:"1fnikh"}],["path",{d:"M6 6v11",key:"11sgs0"}],["path",{d:"M10 3v18",key:"yhl04a"}],["path",{d:"M14 8v7",key:"3a1oy3"}],["path",{d:"M18 5v13",key:"123xd1"}],["path",{d:"M22 10v3",key:"154ddg"}]]};Kl.node;var ct=g(Kl);var Xl={name:"book-open-check",size:24,node:[["path",{d:"M12 5v16",key:"1f6ucr"}],["path",{d:"m16 12 2 2 4-4",key:"mdajum"}],["path",{d:"M22 6V5a2 2 0 00-1.999-2L16 3.002A5 5 0 0012 5a5 5 0 00-4-2H4a2 2 0 00-2 2v12a2 2 0 001.999 2H8a5 5 0 014 2 5 5 0 014-2h4.001A2 2 0 0022 17v-1.344",key:"144kbk"}]]};Xl.node;var wn=g(Xl);var Ql={name:"book-open",size:24,node:[["path",{d:"M12 5v16",key:"1f6ucr"}],["path",{d:"M20.001 19A2 2 0 0022 17V5a2 2 0 00-1.999-2L16 3.002A5 5 0 0012 5a5 5 0 00-4-2H4a2 2 0 00-2 2v12a2 2 0 001.999 2H8a5 5 0 014 2 5 5 0 014-2z",key:"1fyvmf"}]]};Ql.node;var Ga=g(Ql);var Yl={name:"bot",size:24,node:[["path",{d:"M12 8V4H8",key:"hb8ula"}],["rect",{width:"16",height:"12",x:"4",y:"8",rx:"2",key:"enze0r"}],["path",{d:"M2 14h2",key:"vft8re"}],["path",{d:"M20 14h2",key:"4cs60a"}],["path",{d:"M15 13v2",key:"1xurst"}],["path",{d:"M9 13v2",key:"rq6x2g"}]]};Yl.node;var yn=g(Yl);var Zl={name:"box",size:24,node:[["path",{d:"M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z",key:"hh9hay"}],["path",{d:"m3.3 7 8.7 5 8.7-5",key:"g66t2b"}],["path",{d:"M12 22V12",key:"d0xqtd"}]]};Zl.node;var Fi=g(Zl);var Jl={name:"brain",size:24,node:[["path",{d:"M12 18V5",key:"adv99a"}],["path",{d:"M15 13a4.17 4.17 0 0 1-3-4 4.17 4.17 0 0 1-3 4",key:"1e3is1"}],["path",{d:"M17.598 6.5A3 3 0 1 0 12 5a3 3 0 1 0-5.598 1.5",key:"1gqd8o"}],["path",{d:"M17.997 5.125a4 4 0 0 1 2.526 5.77",key:"iwvgf7"}],["path",{d:"M18 18a4 4 0 0 0 2-7.464",key:"efp6ie"}],["path",{d:"M19.967 17.483A4 4 0 1 1 12 18a4 4 0 1 1-7.967-.517",key:"1gq6am"}],["path",{d:"M6 18a4 4 0 0 1-2-7.464",key:"k1g0md"}],["path",{d:"M6.003 5.125a4 4 0 0 0-2.526 5.77",key:"q97ue3"}]]};Jl.node;var La=g(Jl);var ed={name:"calendar-days",size:24,node:[["path",{d:"M8 2v3",key:"1ioesn"}],["path",{d:"M16 2v3",key:"otl347"}],["rect",{x:"3",y:"3",width:"18",height:"18",rx:"2",key:"h1oib"}],["path",{d:"M3 9h18",key:"1pudct"}],["path",{d:"M8 13h.01",key:"1sbv64"}],["path",{d:"M12 13h.01",key:"y0uutt"}],["path",{d:"M16 13h.01",key:"wip0gl"}],["path",{d:"M8 17h.01",key:"p3bg7i"}],["path",{d:"M12 17h.01",key:"p32p05"}],["path",{d:"M16 17h.01",key:"ql8jdd"}]]};ed.node;var kn=g(ed);var ad={name:"check",size:24,node:[["path",{d:"M20 6 9 17l-5-5",key:"1gmf2c"}]]};ad.node;var Ce=g(ad);var td={name:"chevron-down",size:24,node:[["path",{d:"m6 9 6 6 6-6",key:"qrunsl"}]]};td.node;var In=g(td);var nd={name:"chevron-left",size:24,node:[["path",{d:"m15 18-6-6 6-6",key:"1wnfg3"}]]};nd.node;var Aa=g(nd);var id={name:"chevron-right",size:24,node:[["path",{d:"m9 18 6-6-6-6",key:"mthhwq"}]]};id.node;var ze=g(id);var od={name:"circle-alert",size:24,node:[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["line",{x1:"12",x2:"12",y1:"8",y2:"12",key:"1pkeuh"}],["line",{x1:"12",x2:"12.01",y1:"16",y2:"16",key:"4dfq90"}]],aliases:["alert-circle"]};od.node;var pt=g(od);var rd={name:"circle-check",size:24,node:[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"m16 9-5.5 5.5L8 12",key:"xofnsj"}]],aliases:["check-circle-2"]};rd.node;var $e=g(rd);var sd={name:"circle-dot",size:24,node:[["circle",{cx:"12",cy:"12",r:"1",key:"41hilf"}],["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}]]};sd.node;var Ui=g(sd);var ld={name:"circle",size:24,node:[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}]]};ld.node;var Ze=g(ld);var dd={name:"clapperboard",size:24,node:[["path",{d:"m12.296 3.464 3.02 3.956",key:"qash78"}],["path",{d:"M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3z",key:"1h7j8b"}],["path",{d:"M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",key:"4lm6w1"}],["path",{d:"m6.18 5.276 3.1 3.899",key:"zjj9t3"}]]};dd.node;var Et=g(dd);var ud={name:"clipboard-check",size:24,node:[["rect",{width:"8",height:"4",x:"8",y:"2",rx:"1",ry:"1",key:"tgr4d6"}],["path",{d:"M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2",key:"116196"}],["path",{d:"m9 14 2 2 4-4",key:"df797q"}]]};ud.node;var Bt=g(ud);var cd={name:"clock-3",size:24,node:[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"M12 6v6h4",key:"135r8i"}]]};cd.node;var Ja=g(cd);var pd={name:"clock",size:24,node:[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"M12 6v6l4 2",key:"mmk7yg"}]]};pd.node;var _i=g(pd);var fd={name:"cloud-off",size:24,node:[["path",{d:"M10.94 5.274A7 7 0 0 1 15.71 10h1.79a4.5 4.5 0 0 1 4.222 6.057",key:"1uxyv8"}],["path",{d:"M18.796 18.81A4.5 4.5 0 0 1 17.5 19H9A7 7 0 0 1 5.79 5.78",key:"99tcn7"}],["path",{d:"m2 2 20 20",key:"1ooewy"}]]};fd.node;var la=g(fd);var md={name:"copy",size:24,node:[["rect",{width:"14",height:"14",x:"8",y:"8",rx:"2",ry:"2",key:"17jyea"}],["path",{d:"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2",key:"zix9uf"}]]};md.node;var Ln=g(md);var gd={name:"cpu",size:24,node:[["path",{d:"M12 20v2",key:"1lh1kg"}],["path",{d:"M12 2v2",key:"tus03m"}],["path",{d:"M17 20v2",key:"1rnc9c"}],["path",{d:"M17 2v2",key:"11trls"}],["path",{d:"M2 12h2",key:"1t8f8n"}],["path",{d:"M2 17h2",key:"7oei6x"}],["path",{d:"M2 7h2",key:"asdhe0"}],["path",{d:"M20 12h2",key:"1q8mjw"}],["path",{d:"M20 17h2",key:"1fpfkl"}],["path",{d:"M20 7h2",key:"1o8tra"}],["path",{d:"M7 20v2",key:"4gnj0m"}],["path",{d:"M7 2v2",key:"1i4yhu"}],["rect",{x:"4",y:"4",width:"16",height:"16",rx:"2",key:"1vbyd7"}],["rect",{x:"8",y:"8",width:"8",height:"8",rx:"1",key:"z9xiuo"}]]};gd.node;var Xn=g(gd);var hd={name:"crosshair",size:24,node:[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["line",{x1:"22",x2:"18",y1:"12",y2:"12",key:"l9bcsi"}],["line",{x1:"6",x2:"2",y1:"12",y2:"12",key:"13hhkx"}],["line",{x1:"12",x2:"12",y1:"6",y2:"2",key:"10w3f3"}],["line",{x1:"12",x2:"12",y1:"22",y2:"18",key:"15g9kq"}]]};hd.node;var qi=g(hd);var xd={name:"download",size:24,node:[["path",{d:"M12 15V3",key:"m9g1x1"}],["path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4",key:"ih7n3h"}],["path",{d:"m7 10 5 5 5-5",key:"brsn70"}]]};xd.node;var et=g(xd);var bd={name:"earth",size:24,node:[["path",{d:"M21.54 15H17a2 2 0 0 0-2 2v4.54",key:"1djwo0"}],["path",{d:"M7 3.34V5a3 3 0 0 0 3 3a2 2 0 0 1 2 2c0 1.1.9 2 2 2a2 2 0 0 0 2-2c0-1.1.9-2 2-2h3.17",key:"1tzkfa"}],["path",{d:"M11 21.95V18a2 2 0 0 0-2-2a2 2 0 0 1-2-2v-1a2 2 0 0 0-2-2H2.05",key:"14pb5j"}],["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}]],aliases:["globe-2"]};bd.node;var Wa=g(bd);var vd={name:"eraser",size:24,node:[["path",{d:"M21 21H8a2 2 0 0 1-1.42-.587l-3.994-3.999a2 2 0 0 1 0-2.828l10-10a2 2 0 0 1 2.829 0l5.999 6a2 2 0 0 1 0 2.828L12.834 21",key:"g5wo59"}],["path",{d:"m5.082 11.09 8.828 8.828",key:"1wx5vj"}]]};vd.node;var Cn=g(vd);var wd={name:"eye",size:24,node:[["path",{d:"M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0",key:"1nclc0"}],["circle",{cx:"12",cy:"12",r:"3",key:"1v7zrd"}]]};wd.node;var Qn=g(wd);var yd={name:"feather",size:24,node:[["path",{d:"M14.086 18.412A2 2 0 0112.67 19H5v-7.672a2 2 0 01.586-1.414L11.75 3.75a6 6 0 118.49 8.49z",key:"1nq9jb"}],["path",{d:"M16 8 2 22",key:"vp34q"}],["path",{d:"M17.488 15H9",key:"16yirz"}]]};yd.node;var Sn=g(yd);var kd={name:"file-pen-line",size:24,node:[["path",{d:"M14.364 13.634a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506l4.013-4.009a1 1 0 0 0-3.004-3.004z",key:"ukzhwg"}],["path",{d:"M14.487 7.858A1 1 0 0 1 14 7V2",key:"1klhew"}],["path",{d:"M20 19.645V20a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l2.516 2.516",key:"rxaxab"}],["path",{d:"M8 18h1",key:"13wk12"}]],aliases:["file-signature"]};kd.node;var aa=g(kd);var Id={name:"file-text",size:24,node:[["path",{d:"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z",key:"1oefj6"}],["path",{d:"M14 2v5a1 1 0 0 0 1 1h5",key:"wfsgrz"}],["path",{d:"M10 9H8",key:"b1mrlr"}],["path",{d:"M16 13H8",key:"t4e002"}],["path",{d:"M16 17H8",key:"z1uh3a"}]]};Id.node;var ga=g(Id);var Ld={name:"film",size:24,node:[["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2",key:"afitv7"}],["path",{d:"M7 3v18",key:"bbkbws"}],["path",{d:"M3 7.5h4",key:"zfgn84"}],["path",{d:"M3 12h18",key:"1i2n21"}],["path",{d:"M3 16.5h4",key:"1230mu"}],["path",{d:"M17 3v18",key:"in4fa5"}],["path",{d:"M17 7.5h4",key:"myr1c1"}],["path",{d:"M17 16.5h4",key:"go4c1d"}]]};Ld.node;var $i=g(Ld);var Cd={name:"folder-kanban",size:24,node:[["path",{d:"M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z",key:"1fr9dc"}],["path",{d:"M8 10v4",key:"tgpxqk"}],["path",{d:"M12 10v2",key:"hh53o1"}],["path",{d:"M16 10v6",key:"1d6xys"}]]};Cd.node;var oa=g(Cd);var Sd={name:"folder-open",size:24,node:[["path",{d:"m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2",key:"usdka0"}]]};Sd.node;var ft=g(Sd);var Nd={name:"frame",size:24,node:[["line",{x1:"22",x2:"2",y1:"6",y2:"6",key:"15w7dq"}],["line",{x1:"22",x2:"2",y1:"18",y2:"18",key:"1ip48p"}],["line",{x1:"6",x2:"6",y1:"2",y2:"22",key:"a2lnyx"}],["line",{x1:"18",x2:"18",y1:"2",y2:"22",key:"8vb6jd"}]]};Nd.node;var Hi=g(Nd);var Pd={name:"git-branch",size:24,node:[["path",{d:"M15 6a9 9 0 0 0-9 9V3",key:"1cii5b"}],["circle",{cx:"18",cy:"6",r:"3",key:"1h7g24"}],["circle",{cx:"6",cy:"18",r:"3",key:"fqmcym"}]]};Pd.node;var Gi=g(Pd);var Md={name:"heading",size:24,node:[["path",{d:"M6 12h12",key:"8npq4p"}],["path",{d:"M6 20V4",key:"1w1bmo"}],["path",{d:"M18 20V4",key:"o2hl4u"}]]};Md.node;var Wi=g(Md);var Dd={name:"heart",size:24,node:[["path",{d:"M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5",key:"mvr1a0"}]]};Dd.node;var Nn=g(Dd);var Ad={name:"house",size:24,node:[["path",{d:"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8",key:"5wwlr5"}],["path",{d:"M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",key:"r6nss1"}]],aliases:["home"]};Ad.node;var Zt=g(Ad);var Td={name:"image",size:24,node:[["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2",ry:"2",key:"1m3agn"}],["circle",{cx:"9",cy:"9",r:"2",key:"af1f0g"}],["path",{d:"m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21",key:"1xmnt7"}]]};Td.node;var Pn=g(Td);var zd={name:"images",size:24,node:[["path",{d:"m22 11-1.296-1.296a2.4 2.4 0 0 0-3.408 0L11 16",key:"9kzy35"}],["path",{d:"M4 8a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2",key:"1t0f0t"}],["circle",{cx:"13",cy:"7",r:"1",fill:"currentColor",key:"1obus6"}],["rect",{x:"8",y:"2",width:"14",height:"14",rx:"2",key:"1gvhby"}]]};zd.node;var Mn=g(zd);var Rd={name:"inbox",size:24,node:[["polyline",{points:"22 12 16 12 14 15 10 15 8 12 2 12",key:"o97t9d"}],["path",{d:"M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z",key:"oot6mr"}]]};Rd.node;var Vi=g(Rd);var Ed={name:"info",size:24,node:[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"M12 16v-4",key:"1dtifu"}],["path",{d:"M12 8h.01",key:"e9boi3"}]]};Ed.node;var ke=g(Ed);var Bd={name:"layers",size:24,node:[["path",{d:"M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z",key:"zw3jo"}],["path",{d:"M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12",key:"1wduqc"}],["path",{d:"M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17",key:"kqbvx6"}]],aliases:["layers-3"]};Bd.node;var Jt=g(Bd);var Od={name:"layout-grid",size:24,node:[["rect",{width:"7",height:"7",x:"3",y:"3",rx:"1",key:"1g98yp"}],["rect",{width:"7",height:"7",x:"14",y:"3",rx:"1",key:"6d4xhi"}],["rect",{width:"7",height:"7",x:"14",y:"14",rx:"1",key:"nxv5o0"}],["rect",{width:"7",height:"7",x:"3",y:"14",rx:"1",key:"1bb6yr"}]]};Od.node;var da=g(Od);var Fd={name:"layout-template",size:24,node:[["rect",{width:"18",height:"7",x:"3",y:"3",rx:"1",key:"f1a2em"}],["rect",{width:"9",height:"7",x:"3",y:"14",rx:"1",key:"jqznyg"}],["rect",{width:"5",height:"7",x:"16",y:"14",rx:"1",key:"q5h2i8"}]]};Fd.node;var ji=g(Fd);var Ud={name:"library-big",size:24,node:[["rect",{width:"8",height:"18",x:"3",y:"3",rx:"1",key:"oynpb5"}],["path",{d:"M7 3v18",key:"bbkbws"}],["path",{d:"M20.4 18.9c.2.5-.1 1.1-.6 1.3l-1.9.7c-.5.2-1.1-.1-1.3-.6L11.1 5.1c-.2-.5.1-1.1.6-1.3l1.9-.7c.5-.2 1.1.1 1.3.6Z",key:"1qboyk"}]]};Ud.node;var en=g(Ud);var _d={name:"lightbulb",size:24,node:[["path",{d:"M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5",key:"1gvzjb"}],["path",{d:"M9 18h6",key:"x1upvd"}],["path",{d:"M10 22h4",key:"ceow96"}]]};_d.node;var Va=g(_d);var qd={name:"list-checks",size:24,node:[["path",{d:"M13 5h8",key:"a7qcls"}],["path",{d:"M13 12h8",key:"h98zly"}],["path",{d:"M13 19h8",key:"c3s6r1"}],["path",{d:"m3 17 2 2 4-4",key:"1jhpwq"}],["path",{d:"m3 7 2 2 4-4",key:"1obspn"}]]};qd.node;var mt=g(qd);var $d={name:"list-filter",size:24,node:[["path",{d:"M2 5h20",key:"1fs1ex"}],["path",{d:"M6 12h12",key:"8npq4p"}],["path",{d:"M9 19h6",key:"456am0"}]]};$d.node;var Ki=g($d);var Hd={name:"list-todo",size:24,node:[["path",{d:"M13 5h8",key:"a7qcls"}],["path",{d:"M13 12h8",key:"h98zly"}],["path",{d:"M13 19h8",key:"c3s6r1"}],["path",{d:"m3 17 2 2 4-4",key:"1jhpwq"}],["rect",{x:"3",y:"4",width:"6",height:"6",rx:"1",key:"cif1o7"}]]};Hd.node;var Yn=g(Hd);var Gd={name:"list-tree",size:24,node:[["path",{d:"M8 5h13",key:"1pao27"}],["path",{d:"M13 12h8",key:"h98zly"}],["path",{d:"M13 19h8",key:"c3s6r1"}],["path",{d:"M3 10a2 2 0 0 0 2 2h3",key:"1npucw"}],["path",{d:"M3 5v12a2 2 0 0 0 2 2h3",key:"x1gjn2"}]]};Gd.node;var Xi=g(Gd);var Wd={name:"lock-keyhole",size:24,node:[["circle",{cx:"12",cy:"16",r:"1",key:"1au0dj"}],["rect",{x:"3",y:"10",width:"18",height:"12",rx:"2",key:"6s8ecr"}],["path",{d:"M7 10V7a5 5 0 0 1 10 0v3",key:"1pqi11"}]]};Wd.node;var Qi=g(Wd);var Vd={name:"map-pin",size:24,node:[["path",{d:"M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0",key:"1r0f0z"}],["circle",{cx:"12",cy:"10",r:"3",key:"ilqhr7"}]]};Vd.node;var Yi=g(Vd);var jd={name:"maximize-2",size:24,node:[["path",{d:"M15 3h6v6",key:"1q9fwt"}],["path",{d:"m21 3-7 7",key:"1l2asr"}],["path",{d:"m3 21 7-7",key:"tjx5ai"}],["path",{d:"M9 21H3v-6",key:"wtvkvv"}]]};jd.node;var Zn=g(jd);var Kd={name:"message-circle",size:24,node:[["path",{d:"M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719",key:"1sd12s"}]]};Kd.node;var ua=g(Kd);var Xd={name:"message-square",size:24,node:[["path",{d:"M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z",key:"18887p"}]]};Xd.node;var Dn=g(Xd);var Qd={name:"messages-square",size:24,node:[["path",{d:"M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z",key:"1n2ejm"}],["path",{d:"M20 9a2 2 0 0 1 2 2v10.286a.71.71 0 0 1-1.212.502l-2.202-2.202A2 2 0 0 0 17.172 19H10a2 2 0 0 1-2-2v-1",key:"1qfcsi"}]]};Qd.node;var at=g(Qd);var Yd={name:"mic",size:24,node:[["path",{d:"M12 19v3",key:"npa21l"}],["path",{d:"M19 10v2a7 7 0 0 1-14 0v-2",key:"1vc78b"}],["rect",{x:"9",y:"2",width:"6",height:"13",rx:"3",key:"s6n7sd"}]]};Yd.node;var Ot=g(Yd);var Zd={name:"minimize-2",size:24,node:[["path",{d:"m14 10 7-7",key:"oa77jy"}],["path",{d:"M20 10h-6V4",key:"mjg0md"}],["path",{d:"m3 21 7-7",key:"tjx5ai"}],["path",{d:"M4 14h6v6",key:"rmj7iw"}]]};Zd.node;var Jn=g(Zd);var Jd={name:"minus",size:24,node:[["path",{d:"M5 12h14",key:"1ays0h"}]]};Jd.node;var Zi=g(Jd);var eu={name:"monitor",size:24,node:[["rect",{width:"20",height:"14",x:"2",y:"3",rx:"2",key:"48i651"}],["line",{x1:"8",x2:"16",y1:"21",y2:"21",key:"1svkeh"}],["line",{x1:"12",x2:"12",y1:"17",y2:"21",key:"vw1qmm"}]]};eu.node;var An=g(eu);var au={name:"moon",size:24,node:[["path",{d:"M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401",key:"kfwtm"}]]};au.node;var an=g(au);var tu={name:"network",size:24,node:[["rect",{x:"16",y:"16",width:"6",height:"6",rx:"1",key:"4q2zg0"}],["rect",{x:"2",y:"16",width:"6",height:"6",rx:"1",key:"8cvhb9"}],["rect",{x:"9",y:"2",width:"6",height:"6",rx:"1",key:"1egb70"}],["path",{d:"M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3",key:"1jsf9p"}],["path",{d:"M12 12V8",key:"2874zd"}]]};tu.node;var ei=g(tu);var nu={name:"package",size:24,node:[["path",{d:"M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z",key:"1a0edw"}],["path",{d:"M12 22V12",key:"d0xqtd"}],["polyline",{points:"3.29 7 12 12 20.71 7",key:"ousv84"}],["path",{d:"m7.5 4.27 9 5.15",key:"1c824w"}]]};nu.node;var Ft=g(nu);var iu={name:"palette",size:24,node:[["path",{d:"M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z",key:"e79jfc"}],["circle",{cx:"13.5",cy:"6.5",r:".5",fill:"currentColor",key:"1okk4w"}],["circle",{cx:"17.5",cy:"10.5",r:".5",fill:"currentColor",key:"f64h9f"}],["circle",{cx:"6.5",cy:"12.5",r:".5",fill:"currentColor",key:"qy21gx"}],["circle",{cx:"8.5",cy:"7.5",r:".5",fill:"currentColor",key:"fotxhn"}]]};iu.node;var Ji=g(iu);var ou={name:"panel-left-close",size:24,node:[["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2",key:"afitv7"}],["path",{d:"M9 3v18",key:"fh3hqa"}],["path",{d:"m16 15-3-3 3-3",key:"14y99z"}]],aliases:["sidebar-close"]};ou.node;var gt=g(ou);var ru={name:"panel-left-open",size:24,node:[["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2",key:"afitv7"}],["path",{d:"M9 3v18",key:"fh3hqa"}],["path",{d:"m14 9 3 3-3 3",key:"8010ee"}]],aliases:["sidebar-open"]};ru.node;var ht=g(ru);var su={name:"panel-right-close",size:24,node:[["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2",key:"afitv7"}],["path",{d:"M15 3v18",key:"14nvp0"}],["path",{d:"m8 9 3 3-3 3",key:"12hl5m"}]]};su.node;var eo=g(su);var lu={name:"panel-right-open",size:24,node:[["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2",key:"afitv7"}],["path",{d:"M15 3v18",key:"14nvp0"}],["path",{d:"m10 15-3-3 3-3",key:"1pgupc"}]]};lu.node;var ao=g(lu);var du={name:"paperclip",size:24,node:[["path",{d:"m16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586a4 4 0 1 0-5.657-5.657l-8.379 8.551a6 6 0 1 0 8.485 8.485l8.379-8.551",key:"1miecu"}]]};du.node;var Tn=g(du);var uu={name:"pen-line",size:24,node:[["path",{d:"M13 21h8",key:"1jsn5i"}],["path",{d:"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z",key:"1a8usu"}]],aliases:["edit-3"]};uu.node;var Ta=g(uu);var cu={name:"pencil-line",size:24,node:[["path",{d:"M13 21h8",key:"1jsn5i"}],["path",{d:"m15 5 4 4",key:"1mk7zo"}],["path",{d:"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z",key:"1a8usu"}]]};cu.node;var Ut=g(cu);var pu={name:"pencil",size:24,node:[["path",{d:"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z",key:"1a8usu"}],["path",{d:"m15 5 4 4",key:"1mk7zo"}]]};pu.node;var xt=g(pu);var fu={name:"pin",size:24,node:[["path",{d:"M12 17v5",key:"bb1du9"}],["path",{d:"M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z",key:"1nkz8b"}]]};fu.node;var to=g(fu);var mu={name:"play",size:24,node:[["path",{d:"M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z",key:"10ikf1"}]]};mu.node;var tt=g(mu);var gu={name:"plus",size:24,node:[["path",{d:"M5 12h14",key:"1ays0h"}],["path",{d:"M12 5v14",key:"s699le"}]]};gu.node;var qe=g(gu);var hu={name:"power",size:24,node:[["path",{d:"M12 2v10",key:"mnfbl"}],["path",{d:"M18.4 6.6a9 9 0 1 1-12.77.04",key:"obofu9"}]]};hu.node;var no=g(hu);var xu={name:"puzzle",size:24,node:[["path",{d:"M15.39 4.39a1 1 0 0 0 1.68-.474 2.5 2.5 0 1 1 3.014 3.015 1 1 0 0 0-.474 1.68l1.683 1.682a2.414 2.414 0 0 1 0 3.414L19.61 15.39a1 1 0 0 1-1.68-.474 2.5 2.5 0 1 0-3.014 3.015 1 1 0 0 1 .474 1.68l-1.683 1.682a2.414 2.414 0 0 1-3.414 0L8.61 19.61a1 1 0 0 0-1.68.474 2.5 2.5 0 1 1-3.014-3.015 1 1 0 0 0 .474-1.68l-1.683-1.682a2.414 2.414 0 0 1 0-3.414L4.39 8.61a1 1 0 0 1 1.68.474 2.5 2.5 0 1 0 3.014-3.015 1 1 0 0 1-.474-1.68l1.683-1.682a2.414 2.414 0 0 1 3.414 0z",key:"w46dr5"}]]};xu.node;var bt=g(xu);var bu={name:"quote",size:24,node:[["path",{d:"M16 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z",key:"rib7q0"}],["path",{d:"M5 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z",key:"1ymkrd"}]]};bu.node;var za=g(bu);var vu={name:"radio",size:24,node:[["path",{d:"M16.247 7.761a6 6 0 0 1 0 8.478",key:"1fwjs5"}],["path",{d:"M19.075 4.933a10 10 0 0 1 0 14.134",key:"ehdyv1"}],["path",{d:"M4.925 19.067a10 10 0 0 1 0-14.134",key:"1q22gi"}],["path",{d:"M7.753 16.239a6 6 0 0 1 0-8.478",key:"r2q7qm"}],["circle",{cx:"12",cy:"12",r:"2",key:"1c9p78"}]]};vu.node;var ai=g(vu);var wu={name:"refresh-cw",size:24,node:[["path",{d:"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8",key:"v9h5vc"}],["path",{d:"M21 3v5h-5",key:"1q7to0"}],["path",{d:"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16",key:"3uifl3"}],["path",{d:"M8 16H3v5",key:"1cv678"}]]};wu.node;var nt=g(wu);var yu={name:"rotate-ccw-clock",size:24,node:[["path",{d:"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8",key:"1357e3"}],["path",{d:"M3 3v5h5",key:"1xhq8a"}],["path",{d:"M12 7v5l4 2",key:"1fdv2h"}]],aliases:["history"]};yu.node;var tn=g(yu);var ku={name:"rotate-ccw",size:24,node:[["path",{d:"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8",key:"1357e3"}],["path",{d:"M3 3v5h5",key:"1xhq8a"}]]};ku.node;var Ee=g(ku);var Iu={name:"save",size:24,node:[["path",{d:"M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z",key:"1c8476"}],["path",{d:"M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7",key:"1ydtos"}],["path",{d:"M7 3v4a1 1 0 0 0 1 1h7",key:"t51u73"}]]};Iu.node;var zn=g(Iu);var Lu={name:"search",size:24,node:[["path",{d:"m21 21-4.34-4.34",key:"14j7rj"}],["circle",{cx:"11",cy:"11",r:"8",key:"4ej97u"}]]};Lu.node;var ti=g(Lu);var Cu={name:"send",size:24,node:[["path",{d:"M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z",key:"1ffxy3"}],["path",{d:"m21.854 2.147-10.94 10.939",key:"12cjpa"}]]};Cu.node;var _t=g(Cu);var Su={name:"settings",size:24,node:[["path",{d:"M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915",key:"1i5ecw"}],["circle",{cx:"12",cy:"12",r:"3",key:"1v7zrd"}]]};Su.node;var ni=g(Su);var Nu={name:"shield-alert",size:24,node:[["path",{d:"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",key:"oel41y"}],["path",{d:"M12 8v4",key:"1got3b"}],["path",{d:"M12 16h.01",key:"1drbdi"}]]};Nu.node;var Ra=g(Nu);var Pu={name:"shield-check",size:24,node:[["path",{d:"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",key:"oel41y"}],["path",{d:"m9 12 2 2 4-4",key:"dzmm74"}]]};Pu.node;var He=g(Pu);var Mu={name:"shield-plus",size:24,node:[["path",{d:"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",key:"oel41y"}],["path",{d:"M9 12h6",key:"1c52cq"}],["path",{d:"M12 9v6",key:"199k2o"}]]};Mu.node;var nn=g(Mu);var Du={name:"sliders-horizontal",size:24,node:[["path",{d:"M10 5H3",key:"1qgfaw"}],["path",{d:"M12 19H3",key:"yhmn1j"}],["path",{d:"M14 3v4",key:"1sua03"}],["path",{d:"M16 17v4",key:"1q0r14"}],["path",{d:"M21 12h-9",key:"1o4lsq"}],["path",{d:"M21 19h-5",key:"1rlt1p"}],["path",{d:"M21 5h-7",key:"1oszz2"}],["path",{d:"M8 10v4",key:"tgpxqk"}],["path",{d:"M8 12H3",key:"a7s4jb"}]]};Du.node;var io=g(Du);var Au={name:"sparkles",size:24,node:[["path",{d:"M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z",key:"1s2grr"}],["path",{d:"M20 2v4",key:"1rf3ol"}],["path",{d:"M22 4h-4",key:"gwowj6"}],["circle",{cx:"4",cy:"20",r:"2",key:"6kqj1y"}]],aliases:["stars"]};Au.node;var ye=g(Au);var Tu={name:"star",size:24,node:[["path",{d:"M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z",key:"r04s7s"}]]};Tu.node;var oo=g(Tu);var zu={name:"sun",size:24,node:[["circle",{cx:"12",cy:"12",r:"4",key:"4exip2"}],["path",{d:"M12 2v2",key:"tus03m"}],["path",{d:"M12 20v2",key:"1lh1kg"}],["path",{d:"m4.93 4.93 1.41 1.41",key:"149t6j"}],["path",{d:"m17.66 17.66 1.41 1.41",key:"ptbguv"}],["path",{d:"M2 12h2",key:"1t8f8n"}],["path",{d:"M20 12h2",key:"1q8mjw"}],["path",{d:"m6.34 17.66-1.41 1.41",key:"1m8zz5"}],["path",{d:"m19.07 4.93-1.41 1.41",key:"1shlcs"}]]};zu.node;var Rn=g(zu);var Ru={name:"target",size:24,node:[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["circle",{cx:"12",cy:"12",r:"6",key:"1vlfrh"}],["circle",{cx:"12",cy:"12",r:"2",key:"1c9p78"}]]};Ru.node;var ii=g(Ru);var Eu={name:"terminal",size:24,node:[["path",{d:"M12 19h8",key:"baeox8"}],["path",{d:"m4 17 6-6-6-6",key:"1yngyt"}]]};Eu.node;var ro=g(Eu);var Bu={name:"trash",size:24,node:[["path",{d:"M10 11v6",key:"nco0om"}],["path",{d:"M14 11v6",key:"outv1u"}],["path",{d:"M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6",key:"miytrc"}],["path",{d:"M3 6h18",key:"d0wm0j"}],["path",{d:"M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2",key:"e791ji"}]],aliases:["trash-2"]};Bu.node;var vt=g(Bu);var Ou={name:"undo-2",size:24,node:[["path",{d:"M9 14 4 9l5-5",key:"102s5s"}],["path",{d:"M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11",key:"f3b9sd"}]]};Ou.node;var En=g(Ou);var Fu={name:"user-round",size:24,node:[["circle",{cx:"12",cy:"8",r:"5",key:"1hypcn"}],["path",{d:"M20 21a8 8 0 0 0-16 0",key:"rfgkzh"}]],aliases:["user-2"]};Fu.node;var Ca=g(Fu);var Uu={name:"users",size:24,node:[["path",{d:"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2",key:"1yyitq"}],["path",{d:"M16 3.128a4 4 0 0 1 0 7.744",key:"16gr8j"}],["path",{d:"M22 21v-2a4 4 0 0 0-3-3.87",key:"kshegd"}],["circle",{cx:"9",cy:"7",r:"4",key:"nufk8"}]]};Uu.node;var ja=g(Uu);var _u={name:"video",size:24,node:[["path",{d:"m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5",key:"ftymec"}],["rect",{x:"2",y:"6",width:"14",height:"12",rx:"2",key:"158x01"}]]};_u.node;var so=g(_u);var qu={name:"volume-2",size:24,node:[["path",{d:"M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z",key:"uqj9uw"}],["path",{d:"M16 9a5 5 0 0 1 0 6",key:"1q6k2b"}],["path",{d:"M19.364 18.364a9 9 0 0 0 0-12.728",key:"ijwkga"}]]};qu.node;var lo=g(qu);var $u={name:"x",size:24,node:[["path",{d:"M18 6 6 18",key:"1bl5f8"}],["path",{d:"m6 6 12 12",key:"d8bk6v"}]]};$u.node;var We=g($u);var Hu="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA4ODQgODM2IiByb2xlPSJpbWciIGFyaWEtbGFiZWxsZWRieT0idGl0bGUgZGVzYyI+Cjx0aXRsZSBpZD0idGl0bGUiPuS7iuWkqeS4jeWKoOePrUFJIOagh+W/l++8iOW9qeiJsu+8iTwvdGl0bGU+CjxkZXNjIGlkPSJkZXNjIj7mt7Hmtbflhpvok53lnIbnjq/kuI7igJzkuI3igJ3lrZfvvIzlj6DliqDmqZnoibLkuIrljYfnrq3lpLTjgII8L2Rlc2M+CjxwYXRoIGQ9Ik0gMjAxIDIxNiBMIDIwMSAyODAgTCAyMDIgMjgxIEwgMzcyIDI4MSBMIDM3MyAyODMgTCAzNTIgMzEyIEwgMzM2IDMzMiBMIDI4MiAzOTIgTCAyODAgMzkzIEwgMjYxIDQxNCBMIDI1OSA0MTUgTCAyMjYgNDQ5IEwgMTg1IDQ4OCBMIDE0NyA1MjIgTCAyNDkgNTIyIEwgMjc2IDUwMCBMIDMwMyA0NzUgTCAzMzYgNDQyIEwgMzc2IDM5OSBMIDM3NyA0MDAgTCAzNzcgNjEwIEwgMzc4IDYxMSBMIDQ0OCA2MTEgTCA0NDggMzk0IEwgNDQ5IDM5MyBMIDQ3NyA0MTkgTCA1MzUgNDc4IEwgNTgzIDUzNCBMIDU4NiA1MzMgTCA2MjEgNTA0IEwgNjQ1IDQ4NiBMIDU4NCA0MjEgTCA1MjggMzY3IEwgNTI3IDM2NSBMIDUwMSAzNDEgTCA0OTYgMzM4IEwgNDM5IDMzNyBMIDQzOCAzMzYgTCA0MzAgMzM2IEwgNDI5IDMzNSBMIDQ2OSAyODEgTCA2MzUgMjgxIEwgNjM1IDIxNSBMIDIwMiAyMTUgWiBNIDQ5MiA5IEwgNDg1IDkgTCA0ODQgOCBMIDQ3MCA3IEwgNDY5IDYgTCA0NTggNiBMIDQ1NyA1IEwgNDE1IDQgTCA0MTQgNSBMIDM5MyA1IEwgMzkyIDYgTCAzNzIgNyBMIDM3MSA4IEwgMzU5IDkgTCAzNTggMTAgTCAzNTMgMTAgTCAzNTIgMTEgTCAzNDcgMTEgTCAzNDYgMTIgTCAzMzIgMTQgTCAzMzEgMTUgTCAzMDggMjAgTCAzMDEgMjMgTCAyOTggMjMgTCAyODAgMjkgTCAyNzcgMzEgTCAyNzIgMzIgTCAyNTIgNDEgTCAyNTAgNDEgTCAyMTYgNTggTCAyMDkgNjMgTCAxOTkgNjggTCAxNzcgODMgTCAxNDggMTA2IEwgMTE0IDEzOSBMIDg4IDE3MCBMIDY0IDIwNSBMIDU0IDIyNCBMIDUyIDIyNiBMIDQwIDI1MCBMIDQwIDI1MiBMIDMyIDI2OSBMIDE5IDMwOCBMIDE5IDMxMSBMIDE0IDMyOCBMIDExIDM0NyBMIDEwIDM0OCBMIDggMzY4IEwgNyAzNjkgTCA3IDM3NyBMIDYgMzc4IEwgNiAzODggTCA1IDM4OSBMIDUgNDA1IEwgNCA0MDYgTCA0IDQzMiBMIDUgNDMzIEwgNCA0MzUgTCA1IDQzNiBMIDUgNDUzIEwgNiA0NTQgTCA3IDQ3NSBMIDggNDc2IEwgOCA0ODIgTCA5IDQ4MyBMIDkgNDg5IEwgMTAgNDkwIEwgMTIgNTA1IEwgMTQgNTEwIEwgMTYgNTIyIEwgMjAgNTMzIEwgMjAgNTM2IEwgMjcgNTU3IEwgMzYgNTc3IEwgMzYgNTc5IEwgNDggNjAzIEwgNzUgNjQ2IEwgOTkgNjc3IEwgMTI3IDcwNyBMIDE1NSA3MzIgTCAxOTcgNzYyIEwgMjM1IDc4MyBMIDIzNyA3ODMgTCAyNDYgNzg4IEwgMjQ4IDc4OCBMIDI1NSA3OTIgTCAyNTcgNzkyIEwgMjcwIDc5OCBMIDMwNCA4MDkgTCAzMTEgODEwIEwgMzIzIDgxNCBMIDM0MiA4MTcgTCAzNDMgODE4IEwgMzU1IDgxOSBMIDM2MiA4MjEgTCAzNzcgODIyIEwgMzM5IDc5MSBMIDMyMCA3NzMgTCAyNjIgNzEyIEwgMjQxIDcwMSBMIDIxMyA2ODIgTCAxODkgNjYyIEwgMTYyIDYzNCBMIDEzOSA2MDUgTCAxMTggNTcxIEwgOTkgNTI5IEwgOTYgNTE4IEwgOTQgNTE1IEwgOTQgNTEyIEwgOTIgNTA4IEwgOTIgNTA1IEwgOTAgNTAxIEwgOTAgNDk4IEwgODYgNDg1IEwgODQgNDcwIEwgODMgNDY5IEwgODMgNDY0IEwgODIgNDYzIEwgODEgNDQ2IEwgODAgNDQ1IEwgODAgNDMyIEwgNzkgNDMxIEwgODAgMzkwIEwgODEgMzg5IEwgODEgMzgxIEwgODIgMzgwIEwgODMgMzY3IEwgODQgMzY2IEwgODYgMzUyIEwgODggMzQ3IEwgODggMzQzIEwgOTAgMzM5IEwgOTEgMzMyIEwgMTAwIDMwNCBMIDEwOCAyODcgTCAxMDggMjg1IEwgMTIyIDI1NyBMIDEzNiAyMzQgTCAxNTEgMjEzIEwgMTY1IDE5NiBMIDE5NCAxNjcgTCAyMjYgMTQyIEwgMjU3IDEyMyBMIDI5OSAxMDQgTCAzMTMgMTAwIEwgMzE2IDk4IEwgMzE5IDk4IEwgMzI2IDk1IEwgMzI5IDk1IEwgMzMzIDkzIEwgMzM2IDkzIEwgMzQ5IDg5IEwgMzY0IDg3IEwgMzY1IDg2IEwgMzcwIDg2IEwgMzcxIDg1IEwgMzc2IDg1IEwgMzc3IDg0IEwgMzk0IDgzIEwgMzk1IDgyIEwgNDM1IDgxIEwgNDM2IDgyIEwgNDUzIDgyIEwgNDU0IDgzIEwgNDYzIDgzIEwgNDY0IDg0IEwgNDc4IDg1IEwgNDc5IDg2IEwgNDg0IDg2IEwgNDg1IDg3IEwgNDg5IDg3IEwgNDkwIDg4IEwgNDk0IDg4IEwgNDk1IDg5IEwgNDk5IDg5IEwgNTAwIDkwIEwgNTE1IDkzIEwgNTQzIDEwMiBMIDU0NiAxMDQgTCA1NjMgMTEwIEwgNjA1IDEzMiBMIDYxNiAxNDAgTCA2MjIgMTQzIEwgNjQyIDE1OCBMIDY1NyAxNzEgTCA2ODIgMTk2IEwgNjk0IDIxMCBMIDcxNCAyMzggTCA3MjMgMjUzIEwgNzI2IDI2MCBMIDcyOCAyNjIgTCA3MzYgMjc4IEwgNzM2IDI4MCBMIDc0MCAyODcgTCA3NDAgMjg5IEwgNzQ2IDMwMiBMIDc0NyAzMDcgTCA3NDkgMzEwIEwgNzQ5IDMxMyBMIDc1OCAzNDAgTCA3NTggMzQzIEwgNzYyIDM1NiBMIDc2MiAzNjAgTCA3OTQgMzUwIEwgNzk3IDM0OCBMIDgwMCAzNDggTCA4MjQgMzM5IEwgODMwIDMzOCBMIDgzNiAzMzUgTCA4MzUgMzM0IEwgODM1IDMzMCBMIDgzNCAzMjkgTCA4MzEgMzE0IEwgODI3IDMwMyBMIDgyNyAzMDAgTCA4MTcgMjcxIEwgODA4IDI1MSBMIDgwOCAyNDkgTCA3ODggMjEwIEwgNzc4IDE5NSBMIDc3NyAxOTIgTCA3NzQgMTg5IEwgNzczIDE4NiBMIDc1MSAxNTcgTCA3MzggMTQyIEwgNzExIDExNSBMIDY5NSAxMDEgTCA2NjkgODEgTCA2NDAgNjIgTCA2MDAgNDEgTCA1OTggNDEgTCA1NzYgMzEgTCA1NjggMjkgTCA1NjUgMjcgTCA1NTMgMjMgTCA1NTAgMjMgTCA1NDYgMjEgTCA1NDMgMjEgTCA1MzkgMTkgTCA1MzYgMTkgTCA1MjMgMTUgTCA1MTkgMTUgTCA1MTggMTQgTCA1MTQgMTQgTCA1MTMgMTMgTCA1MDkgMTMgTCA1MDMgMTEgTCA0OTggMTEgWiIgZmlsbD0iIzA1MUQ0MyIgZmlsbC1ydWxlPSJldmVub2RkIi8+CjxwYXRoIGQ9Ik0gODc5IDM4NCBMIDg3NyAzODIgTCA4NzMgMzg0IEwgODY5IDM4NCBMIDg1NiAzODggTCA4NDMgMzkwIEwgODM5IDM5MiBMIDgzNSAzOTIgTCA4MjIgMzk2IEwgODE4IDM5NiBMIDgxNCAzOTggTCA4MDkgMzk4IEwgODA1IDQwMCBMIDc5MiA0MDIgTCA3ODggNDA0IEwgNzg0IDQwNCBMIDc3MiA0MDggTCA3NjcgNDA4IEwgNzYzIDQxMCBMIDc1MCA0MTIgTCA3NDYgNDE0IEwgNzMzIDQxNiBMIDcyOSA0MTggTCA3MjUgNDE4IEwgNzI0IDQxOSBMIDY5MyA0MjYgTCA2OTIgNDI3IEwgNjkzIDQzMCBMIDcwNiA0MzcgTCA3MTEgNDQxIEwgNzE2IDQ0MyBMIDcyMSA0NDcgTCA3MjYgNDQ5IEwgNzMxIDQ1MyBMIDczNiA0NTUgTCA3NDEgNDU5IEwgNzM1IDQ2NCBMIDczMiA0NjggTCA3MTUgNDgyIEwgNzA4IDQ5MCBMIDY5MyA1MDIgTCA2ODggNTA4IEwgNjgxIDUxMyBMIDY3MSA1MjIgTCA2NjggNTI2IEwgNjYyIDUzMCBMIDY2MSA1MzIgTCA2NTEgNTQwIEwgNjQ4IDU0NCBMIDYxMSA1NzYgTCA2MDYgNTgyIEwgNTkxIDU5NCBMIDU4NiA2MDAgTCA1NjkgNjE0IEwgNTY2IDYxOCBMIDU0NyA2MzQgTCA1NDQgNjM4IEwgNTA1IDY3MiBMIDUwMiA2NzYgTCA0OTQgNjgyIEwgNDgzIDY5MiBMIDQ3OCA2OTggTCA0NzAgNzA0IEwgNDUwIDcyMyBMIDQ0NSA3MjAgTCA0NDIgNzE2IEwgNDIzIDcwMCBMIDQyMiA2OTggTCA0MDEgNjgwIEwgMzk2IDY3NCBMIDM3NyA2NTggTCAzNzYgNjU2IEwgMzU4IDY0MCBMIDM1MyA2NDMgTCAzNDUgNjUwIEwgMzQyIDY1NCBMIDMyNyA2NjYgTCAzMjQgNjcwIEwgMzA5IDY4MiBMIDMwOSA2ODMgTCAzMDMgNjg4IEwgMzA0IDY5MSBMIDM3OCA3NjEgTCAzOTUgNzc5IEwgNDQyIDgyMyBMIDQ0OSA4MzEgTCA0NTEgODMxIEwgNDU4IDgyNSBMIDQ1OSA4MjMgTCA0NzYgODA5IEwgNDc5IDgwNSBMIDUxNCA3NzUgTCA1MTcgNzcxIEwgNTMyIDc1OSBMIDUzNSA3NTUgTCA1NzAgNzI1IEwgNTczIDcyMSBMIDU4MCA3MTYgTCA2MDkgNjg5IEwgNjI2IDY3NSBMIDYyOSA2NzEgTCA2NDQgNjU5IEwgNjQ0IDY1OCBMIDY1NiA2NDcgTCA2NjQgNjQxIEwgNjY3IDYzNyBMIDY3NCA2MzIgTCA2ODQgNjIzIEwgNjg1IDYyMSBMIDY5MyA2MTUgTCA3MDMgNjA1IEwgNzM4IDU3NSBMIDc0MSA1NzEgTCA3NzQgNTQzIEwgNzc5IDUzNyBMIDc4NSA1MzMgTCA4MDQgNTE1IEwgODIzIDU0MCBMIDgyNSA1NDQgTCA4MjkgNTQ4IEwgODMxIDU1MiBMIDgzNSA1NTYgTCA4MzcgNTYwIEwgODQwIDU2MyBMIDg0MiA1NjMgTCA4NDQgNTU4IEwgODQ0IDU1MiBMIDg0NiA1NDcgTCA4NDYgNTQyIEwgODQ4IDUzNyBMIDg0OCA1MzIgTCA4NTAgNTI3IEwgODUwIDUyMiBMIDg1MiA1MTcgTCA4NTIgNTEyIEwgODU0IDUwNyBMIDg1NiA0OTIgTCA4NTggNDg4IEwgODU4IDQ4MyBMIDg2MCA0NzggTCA4NjIgNDY0IEwgODY0IDQ1OSBMIDg2NCA0NTQgTCA4NjYgNDQ5IEwgODY2IDQ0NCBMIDg2OCA0MzkgTCA4NjggNDM0IEwgODcwIDQyOSBMIDg3MCA0MjQgTCA4NzIgNDE5IEwgODcyIDQxNCBMIDg3NCA0MTAgTCA4NzQgNDA1IEwgODc2IDQwMCBMIDg3NiAzOTYgTCA4NzcgMzk1IEwgODc3IDM5MSBaIiBmaWxsPSIjRkY2NDAwIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiLz4KPC9zdmc+";var xe=require("react");var Wu=require("react"),Yu=require("react/jsx-runtime"),Vu={pathname:"/workbench/control",search:"",hash:"",state:null,key:"initial"},qt=Vu,Yo=0,rs=new Set,ss=null;function ju(){for(let e of[...rs])e()}function Wm(e){return rs.add(e),()=>{rs.delete(e)}}function Gu(){return qt}function ls(e){ss=e}function Ku(){qt=Vu,ss=null,Yo=0,ju()}function Vm(e){if(typeof e=="string"){let a=e.indexOf("#"),t=a>=0?e.slice(a):"",n=a>=0?e.slice(0,a):e,i=n.indexOf("?"),o=i>=0?n.slice(0,i):n,r=i>=0?n.slice(i):"";return{pathname:o||qt.pathname,search:r,hash:t,state:null,key:`route-${++Yo}`}}if(e!==null&&typeof e=="object"){let a=e;return{pathname:a.pathname??qt.pathname,search:a.search??"",hash:a.hash??"",state:a.state??null,key:`route-${++Yo}`}}return{...qt,key:`route-${++Yo}`}}function Xu(){return(0,Wu.useSyncExternalStore)(Wm,Gu,Gu)}function Qu(){return!0}function uo(){return(e,a)=>{let t=Vm(e);t.pathname===qt.pathname&&t.search===qt.search&&t.hash===qt.hash||(qt=t,ju())}}function ds({to:e,replace:a,children:t,onClick:n,...i}){let o=uo(),l=e!==null&&typeof e=="object"?e:null,u=l?.search??(typeof e=="string"&&e.includes("?")?e.slice(e.indexOf("?")):""),s=typeof e=="string"&&u==="",d=s?"#no996-workbench":`${l?.pathname??(typeof e=="string"?e.split("?")[0]:"/workbench/control")}${u}`;function p(y){if(n?.(y),!(y.defaultPrevented||y.button!==0||y.metaKey||y.ctrlKey||y.shiftKey||y.altKey)){if(y.preventDefault(),s){ss?.();return}o(e)}}return(0,Yu.jsx)("a",{...i,href:d,onClick:p,children:t})}var Ju=require("react"),er=!1,us=null,Zo=null,cs=new Set;function Jo(){for(let e of[...cs])e()}function jm(e){return cs.add(e),()=>{cs.delete(e)}}function Zu(){return er}function ec(e){er!==e&&(er=e,Jo())}function ac(e){return Zo?.(),er=e.dark,us=e.setMode,Zo=e.subscribe(Jo),Jo(),()=>{Zo?.(),Zo=null,us=null,Jo()}}function tc(){return{dark:(0,Ju.useSyncExternalStore)(jm,Zu,Zu),setMode:a=>{us?.(a)}}}var Km="control",Bn="/workbench/control",ar=[{id:"home",label:"总控台",description:"指挥、任务与复核"},{id:"chat",label:"对话",description:"工作区与会话"},{id:"agents",label:"智能体",description:"岗位与团队协作"},{id:"tools",label:"工具",description:"内容、电商与音视频"},{id:"projects",label:"项目",description:"任务、交付与审核"},{id:"memory",label:"记忆",description:"规则、范围与来源"},{id:"knowledge",label:"知识库",description:"资料、风格与手册"},{id:"settings",label:"设置",description:"模型、权限与插件"}],Xm=[["index","home","全部页面","43 个视图去向与迁移状态；仅预览索引可见。"],["control","home","平面指挥","组织协作、任务分配、复核和退回。"],["space","home","3D 空间","按工作空间查看场景与岗位占位。"],["group","agents","团队沟通","项目群聊、岗位交接、附件与人工复核。"],["team","agents","我的团队","团队与成员信息；岗位预设和实际成员分开。"],["roles","agents","岗位预设","复用工作方法，不自动创建运行会话。"],["architecture","agents","编辑架构","示例协作图支持新增和调整岗位关系。"],["projects","projects","我的项目","项目关联工作区、任务、交付与参考资料。"],["tasks","projects","我的任务","当前空间的任务列表与阶段摘要。"],["review","home","待我审核","业务成果复核，区别于原生工具授权审批。"],["chat","chat","新对话","空会话可以先起草，再显式发送。"],["memory","memory","我的记忆","查看已确认规则、来源与作用范围。"],["scope","memory","作用范围","全局入口不等于全部资料自动注入。"],["proposals","memory","待确认提案","自动捕获的候选内容，确认前不改正式规则。"],["graph","memory","神经记忆图谱","关联记忆节点与项目、人设和规则来源。"],["knowledge","knowledge","全部文档","统一管理产品资料、风格范例与项目手册。"],["corpus","knowledge","产品与规则","工作区正式典藏：产品资料与品牌规范。"],["styles","knowledge","人设与写作风格","账号人设、表达偏好与代表样例。"],["manuals","knowledge","项目资料与手册","指定项目相关的简报、方案与操作清单。"],["shelf","knowledge","3D 书架","按用途分层浏览参考资料。"],["persona","tools","人设账号卡","填写创作者定位、表达风格与边界。"],["archive","tools","人设档案","查看和编辑一份人设的完整内容。"],["product-hub","tools","产品中心","维护产品基础信息、卖点和母文档。"],["position","tools","产品定位","梳理核心人群、场景和差异点。"],["titles","tools","爆款标题","围绕主题探索不同标题切入角度。"],["video-script","tools","视频脚本","按镜头整理短视频脚本与节奏。"],["live-script","tools","直播脚本","编排直播段落、要点与互动提示。"],["xiaohongshu","tools","小红书工坊","图文笔记的正文、图片和发布前检查。"],["wechat-article","tools","公众号工坊","长文编辑、排版与审稿。"],["panels","tools","我的面板","把做事方法保存成可复用的工作模板。"],["product-images","tools","产品细节图","规划白底主图、口感细节与场景图。"],["posters","tools","模板海报","调整海报模板、标题、尺寸和主视觉。"],["poster-remake","tools","海报复刻","参考已授权构图，替换产品与文案。"],["detail-page","tools","电商详情页","从资料到分屏内容和视觉预览。"],["moments","tools","朋友圈运营","安排一周发圈主题与内容草稿。"],["voice","tools","配音工坊","稿纸编辑、音色选择与参数试听。"],["digital-human","tools","数字人","组织口播形象、声音与分段画面。"],["extension","tools","采集与素材","查看采集插件状态、权限与安装说明。"],["settings","settings","偏好设置","外观、导航宽度和通用偏好。"],["models","settings","模型与服务","分别查看文本、图片和音频服务配置。"],["permissions","settings","权限审批","工具执行权限与询问规则。"],["plugins","settings","插件管理","来源、兼容性、权限和启停状态。"],["automations","settings","自动化任务","计划触发规则与示例运行记录。"]];function Qm(e){let[a,t,n,i]=e;return{id:a,group:t,label:n,description:i,migrated:!1,requiredCapabilities:a==="index"?["page.read","reference.preview"]:["page.read","reference.preview","draft.local"],previewNotice:"布局已接入，业务组件尚未迁移；此处不提交任务或调用模型。"}}var xa=Xm.map(Qm);if(xa.length!==43||new Set(xa.map(e=>e.id)).size!==43)throw new Error("超级工作台页面注册必须包含 43 个唯一视图");function co(e){let a=xa.find(t=>t.id===e);if(!a)throw new Error(`未知的超级工作台页面：${e}`);return a}function tr(e){return xa.filter(a=>a.group===e&&a.id!=="index")}function nc(e){let t=new URLSearchParams(e.startsWith("?")?e:`?${e}`).get("swb");return t===null?null:!t||t==="1"?Km:xa.some(n=>n.id===t)?t:null}function oi(e){return`?${new URLSearchParams({swb:e}).toString()}`}var on={spaces:[{id:"sample-space-a",label:"内容工作室（示例空间）",state:"ready",sample:!0},{id:"sample-space-b",label:"新店铺（示例空间）",state:"stopped",sample:!0}],workspaces:[{ref:"sample-workspace-a",spaceId:"sample-space-a",label:"新品上市（示例工作区）",sample:!0},{ref:"sample-workspace-b",spaceId:"sample-space-b",label:"店铺筹备（示例工作区）",sample:!0}],sessions:[]};var ic={home:"首页",chat:"对话",agents:"智能体",tools:"工具",projects:"项目",memory:"记忆",knowledge:"知识库",settings:"设置"};function nr(e){return Number.isFinite(e)?Math.round(Math.min(315,Math.max(174,e))):211}function oc(e,a,t=12){switch(a){case"ArrowLeft":return nr(e-t);case"ArrowRight":return nr(e+t);case"Home":return 174;case"End":return 315;default:return null}}function rc(e){return e!=="home"}var Ym={ready:{tone:"ok",label:"就绪 · 示例",shortLabel:"就绪"},stopped:{tone:"idle",label:"未启动 · 示例",shortLabel:"未启动"},starting:{tone:"busy",label:"启动中 · 示例",shortLabel:"启动中"},draining:{tone:"busy",label:"收尾中 · 示例",shortLabel:"收尾中"},error:{tone:"error",label:"启动失败 · 示例",shortLabel:"启动失败"}};function ir(e){return Ym[e]}var ri=["page.read","reference.preview","draft.local","space.read","workspace.read"];function Ka(...e){return e}function Zm(e){let a=e.superPages??e.default;return a?Array.isArray(a)?a:[a]:[]}function or(e){let a=new Set(xa.map(i=>i.id)),t=new Map,n=[];for(let[i,o]of Object.entries(e)){if(!o||typeof o!="object"){n.push(`${i}: 注册模块必须导出页面数组`);continue}let r=Zm(o);if(r.length===0){n.push(`${i}: 未导出 superPages 或默认页面数组`);continue}for(let l of r){if(!l||typeof l!="object"||typeof l.pageId!="string"){n.push(`${i}: 页面注册缺少 pageId`);continue}if(l.pageId==="index"){n.push(`${i}: index 由外壳自带，页面 owner 不能注册`);continue}if(!a.has(l.pageId)){n.push(`${i}: 未知页面 ${l.pageId}`);continue}let u=l.component;if(!(typeof u=="function"||typeof u=="object"&&u!==null)){n.push(`${i}: 页面 ${l.pageId} 缺少可渲染的 component`);continue}if(t.has(l.pageId)){n.push(`${i}: 页面 ${l.pageId} 被重复注册，已忽略后一项`);continue}t.set(l.pageId,l)}}return{byPageId:t,issues:n}}function Jm(e,a,t=ri){let n=new Set(t);return[...new Set([...e.requiredCapabilities,...a?.requiredCapabilities??[]])].filter(o=>!n.has(o))}function ps(e,a,t=ri){if(e.id==="index")return{kind:"placeholder"};let n=a.byPageId.get(e.id)??null;if(!n)return{kind:"placeholder"};let i=Jm(e,n,t);return i.length>0?{kind:"missing-capabilities",registration:n,missing:i}:{kind:"registered",registration:n}}var Ht=require("react");var sc=[{id:"control",label:"平面指挥"},{id:"space",label:"3D 空间"},{id:"group",label:"团队沟通"},{id:"team",label:"我的团队"}],po={lead:{id:"lead",color:"#d5682c",role:"AI总管",name:"乔木",sub:"调度与交办",pal:{h:"#593827",s:"#ffd6ae",e:"#33211a",m:"#c9785e",c:"#d5682c",w:"#fff1e2",a:"#ffd27d"},rows:["....hhhh....","..hhhhhhhh..",".hhhhhhhhhh.",".hhhssssshh.",".hhsssssshh.","..ssessess..","..sssmmsss..","...ssssss...","....ssss....","..cccccccc..",".cccwwwwccc.",".ccwwaawwcc."]},product:{id:"product",color:"#21867d",role:"产品营销策划专家",name:"林夏",sub:"卖点与场景",pal:{h:"#493326",g:"#2f5350",s:"#ffd6ae",e:"#33211a",m:"#c9785e",c:"#21867d",w:"#eafff8"},rows:["....hhhh....","..hhhhhhhh..",".hhhhhhhhhh.",".hhhhssshhh.",".hhsssssshh.",".hggeggeggh.",".hhsssssshh.",".hhssmmsshh.",".hh.ssss.hh.","..cccccccc..",".cccccccccc.",".ccccwwcccc."]},writer:{id:"writer",color:"#5476bd",role:"内容创作",name:"阿言",sub:"文案与脚本",pal:{a:"#8fb8f5",h:"#352d42",s:"#ffd6ae",e:"#2c2438",m:"#c9785e",c:"#5476bd"},rows:["...aaaaaa...","..aaaaaaaa..",".aaaaaaaaaa.",".aaahhhhhhh.",".hhsssssshh.","..ssessess..","..sssmmsss..","...ssssss...","....ssss....","..cccccccc..",".cccccccccc.",".cccaaaaccc."]},designer:{id:"designer",color:"#ae5788",role:"视觉设计",name:"小满",sub:"海报与主视觉",pal:{a:"#d982b6",h:"#5c3047",s:"#ffd6ae",e:"#3a2233",m:"#c9785e",c:"#ae5788",w:"#ffe2f0"},rows:["....aaaa....","..aaaaaaa...",".aaaaaaaaa..",".hhhsssshh..",".hhsssssshh.","..ssessess..","..sssmmsss..","..hssssssh..","..hssssssh..","..cccccccc..",".cccccccccc.",".ccccwwcccc."]},commerce:{id:"commerce",color:"#ac7225",role:"电商转化",name:"陆川",sub:"详情页与分屏",pal:{h:"#4a3222",H:"#77533a",s:"#ffd6ae",e:"#33231a",m:"#c9785e",c:"#ac7225",a:"#ffd27d",w:"#fff0da"},rows:["...hhhhhh...","..hhhhhhhh..",".hhhHhhhhhh.",".hhhssssshh.",".hhsssssshh.","..ssessess..","..sssmmsss..","...ssssss...","....ssss....","..cccaaccc..",".cccccccccc.",".ccccwaawcc."]},sales:{id:"sales",color:"#23839d",role:"私域销售",name:"苏禾",sub:"社群问答",pal:{h:"#2c3f50",s:"#ffd9b5",e:"#22313e",m:"#c9785e",c:"#23839d",a:"#ffd27d"},rows:["...hhhhhh...","..hhhhhhhh..",".hhhhhhhhhh.",".hhhssssshh.",".hhsssssshhh","a.ssessess.h","a.sssmmsss.h","..sssssssshh","...ssssss.hh","..cccccccchh",".ccccccccchh",".cccccccccc."]},reviewer:{id:"reviewer",color:"#8064b9",role:"内容合规审核",name:"方舟",sub:"事实与用语",pal:{h:"#bdb2d8",g:"#3c2e5b",s:"#ffe0c4",e:"#2f2545",m:"#c9785e",c:"#8064b9",a:"#ffd27d"},rows:[".....hh.....","....hhhh....","..hhhhhhhh..",".hhhhhhhhhh.",".hhsssssshh.",".hggeggeggh.",".hhssmmsshh.","..hssssssh..","...ssssss...","..cccccccc..",".ccccaacccc.",".cccccccccc."]},me:{id:"me",color:"#e0713a",role:"我",name:"我",sub:"本人",pal:{h:"#5b3a2a",s:"#ffd6ae",e:"#33221a",m:"#c9785e",c:"#c9673a",w:"#ffe9d9"},rows:["....hhhh....","..hhhhhhhh..",".hhhhhhhhhh.",".hhhhssshhh.",".hhsssssshh.","..ssessess..","..sssmmsss..","...ssssss...","....ssss....","..cccccccc..",".cccccccccc.",".cccwwwwccc."]},ops:{id:"ops",color:"#d5682c",role:"运营策划",name:"周予",sub:"选题与投放节奏",pal:{h:"#2f3a4a",s:"#ffd6ae",e:"#1f2630",m:"#c9785e",c:"#d5682c",w:"#fff1e2",a:"#ffd27d"},rows:["....hhhh....","..hhhhhhhh..",".hhhhhhhhhh.",".hhhssssshh.",".hhsssssshh.","..ssessess..","..sssmmsss..","...ssssss...","....ssss....","..cccccccc..",".cccwwwwccc.",".ccwwaawwcc."]},data:{id:"data",color:"#3f6fb5",role:"数据分析",name:"沈知",sub:"复盘与转化",pal:{h:"#493326",g:"#3b6a9c",s:"#ffd6ae",e:"#33211a",m:"#c9785e",c:"#3f6fb5",w:"#eaf4ff"},rows:["....hhhh....","..hhhhhhhh..",".hhhhhhhhhh.",".hhhhssshhh.",".hhsssssshh.",".hggeggeggh.",".hhsssssshh.",".hhssmmsshh.",".hh.ssss.hh.","..cccccccc..",".cccccccccc.",".ccccwwcccc."]}};function rn(e){return po[e]??po.me}var fo=[{id:"group",label:"项目群聊",sub:"全员接活 · 8 人",avatar:"group"},{id:"lead",label:"AI总管",sub:"乔木 · 调度与交办",avatar:"lead"},{id:"product",label:"产品营销策划专家",sub:"林夏 · 卖点与场景",avatar:"product"},{id:"writer",label:"内容创作",sub:"阿言 · 文案与脚本",avatar:"writer"},{id:"designer",label:"视觉设计",sub:"小满 · 海报与主视觉",avatar:"designer"},{id:"commerce",label:"电商转化",sub:"陆川 · 详情页与分屏",avatar:"commerce"},{id:"sales",label:"私域销售",sub:"苏禾 · 社群问答",avatar:"sales"},{id:"reviewer",label:"内容合规审核",sub:"方舟 · 事实与用语",avatar:"reviewer"}],lc=[{id:"g-01",from:"lead",to:"me",time:"09:56",text:"今天青柚气泡水上新的物料由你汇总，请在 17:00 前对照清单确认。",file:{name:"上新物料清单.md",meta:"示例附件 · 6 KB"}},{id:"g-02",from:"lead",to:"product",time:"10:02",text:"请结合产品母文档、目标用户和消费场景提炼卖点，给四条业务线共用。"},{id:"g-03",from:"product",to:"writer",time:"10:08",text:"卖点整理好了。请围绕午后、通勤、朋友聚会，各写一条朋友圈。",file:{name:"产品卖点清单.md",meta:"示例附件 · 18 KB"}},{id:"g-04",from:"product",to:"designer",time:"10:09",text:"这份清单也给你一份，海报重点突出青柚和细密气泡。",file:{name:"产品卖点清单.md",meta:"示例附件 · 18 KB"}},{id:"g-05",from:"writer",to:"reviewer",time:"10:24",text:"三条朋友圈文案已经写好，请帮我审核。",file:{name:"朋友圈文案 · 3 条.md",meta:"示例附件 · 4 KB"}},{id:"g-06",from:"reviewer",to:"writer",time:"10:31",text:"第二条「消除所有疲劳」缺乏依据，建议改成具体的口感描述。",file:{name:"文案审核意见.md",meta:"示例附件 · 3 KB"}},{id:"g-07",from:"designer",to:"reviewer",time:"10:38",text:"上新海报排版稿已完成，请核对主视觉和标题。",file:{name:"新品上市海报.png",meta:"示例附件 · 2.8 MB"}},{id:"g-08",from:"commerce",to:"reviewer",time:"10:40",text:"详情页已拆成三屏，请核对产品规格与描述。",file:{name:"商品详情页 · 三屏稿.md",meta:"示例附件 · 12 KB"}},{id:"g-09",from:"sales",to:"reviewer",time:"10:45",text:"社群问答已整理，请检查有没有不当承诺。",file:{name:"私域产品问答.md",meta:"示例附件 · 9 KB"}},{id:"g-10",from:"reviewer",to:"me",time:"10:52",text:"合规复核已完成：第 2、4 条已退回修改，其余可进入汇总确认。"}],dc=["总管派活","策划提炼卖点","四条业务线产出","合规逐项复核","总管汇总交付"],fs=[{label:"@总管",mention:"AI总管"},{label:"@产品策划",mention:"产品营销策划专家"},{label:"@内容创作",mention:"内容创作"},{label:"@视觉设计",mention:"视觉设计"},{label:"@电商转化",mention:"电商转化"},{label:"@私域销售",mention:"私域销售"},{label:"@合规审核",mention:"内容合规审核"}],ms="青柚气泡水上新_项目简报.pdf",rr=[{id:"lead",avatar:"lead",role:"AI总管",name:"乔木",sub:"调度与交办",duty:"任务拆分、指派与进度复核",responsibilities:["把需求拆成可交付的任务","按岗位分派并跟进每一次交接","汇总成果并提示待人工确认的事项"],relatedPresetIds:[]},{id:"product",avatar:"product",role:"产品营销策划专家",name:"林夏",sub:"卖点与场景",duty:"产品定位与选题",responsibilities:["阅读产品资料与用户场景","提炼有依据的卖点","为内容和设计准备卖点清单"],relatedPresetIds:["ops"]},{id:"writer",avatar:"writer",role:"内容创作",name:"阿言",sub:"文案与脚本",duty:"小红书笔记、公众号与脚本",responsibilities:["按渠道撰写文案与脚本","保留资料来源与用词边界","送审前自检并附带修改说明"],relatedPresetIds:["ops","video"]},{id:"designer",avatar:"designer",role:"视觉设计",name:"小满",sub:"海报与主视觉",duty:"商品主图和上市海报",responsibilities:["把卖点转成主视觉","输出海报与主图版式","配合品牌与商品审核回改"],relatedPresetIds:["visual"]},{id:"commerce",avatar:"commerce",role:"电商转化",name:"陆川",sub:"详情页与分屏",duty:"商品详情与卖点梳理",responsibilities:["组织详情页的信息层级","校对规格与卖点表达","跟进审核意见并回改"],relatedPresetIds:["visual","goodsAudit"]},{id:"sales",avatar:"sales",role:"私域销售",name:"苏禾",sub:"社群问答",duty:"社群问答和朋友圈运营",responsibilities:["整理高频问题与参考回答","按人设口吻运营朋友圈","避免绝对化承诺并主动送审"],relatedPresetIds:["ops"]},{id:"reviewer",avatar:"reviewer",role:"内容合规审核",name:"方舟",sub:"事实与用语",duty:"文案与产品信息复核",responsibilities:["核对事实依据与表述边界","区分业务审核与工具权限","退回时写明原因与可执行建议"],relatedPresetIds:["brandAudit","goodsAudit"]}],uc="岗位预设用于选择工作方法，实际成员以运行会话为准；当前成员均为离线示例，未启动任何会话。",mo=[{id:"ops",name:"运营策划",avatar:"ops",summary:"制定选题方向与投放节奏",duties:["拆解新品上市节奏与选题方向","安排内容投放与复盘节点","把需求对应到合适的执行岗位"],deliverables:["选题清单","投放节奏表"]},{id:"visual",name:"视觉设计",avatar:"designer",summary:"规划商品主图与场景",duties:["确定主图与海报的视觉方向","把卖点转成版式与场景提示","整理可复用的视觉规范"],deliverables:["主视觉稿","版式规范"]},{id:"video",name:"视频制作",avatar:"writer",summary:"脚本与分镜设计",duties:["拆分短视频结构与镜头","标注画面、字幕与节奏点","输出可拍摄或可生成的分镜"],deliverables:["分镜脚本","镜头清单"]},{id:"data",name:"数据分析",avatar:"data",summary:"复盘转化与销售表现",duties:["整理指标口径与对比周期","定位转化异常并给出假设","输出复盘建议与待验证项"],deliverables:["复盘摘要","指标看板"]},{id:"brandAudit",name:"品牌审核",avatar:"reviewer",summary:"校对品牌风格",duties:["检查用词与品牌口吻是否一致","核对版式、颜色与标识使用","给出可执行的修改意见"],deliverables:["品牌审核意见"]},{id:"goodsAudit",name:"商品审核",avatar:"commerce",summary:"核实产品事实",duties:["核对规格、成分与卖点依据","排查绝对化或未经证实的表述","标记需要回原岗位修改的条目"],deliverables:["商品审核意见"]}],cc="预设只决定工作方法，派活时再选择项目；不会自动创建成员、预设或会话（当前为离线示例）。",pc=["role","audit"],sr={width:1e3,height:560},lr={commander:"总指挥",lead:"负责人",role:"岗位",audit:"业务审核",delivery:"交付确认"},si={nodes:[{id:"commander",kind:"commander",label:"总大脑 · 总指挥",sub:"交办与汇总",hint:"点击发起指令，或把需求交给总管拆解；所有内容均为示例，不会发送或派出成员。",x:50,y:9},{id:"lead-content",kind:"lead",label:"内容负责人",sub:"内容方向与复核",hint:"统筹内容方向，连接策划、设计与品牌审核；示例负责人，不是已启动成员。",x:30,y:28},{id:"lead-commerce",kind:"lead",label:"电商负责人",sub:"转化与上架",hint:"统筹电商转化，连接视频、数据与商品审核；示例负责人，不是已启动成员。",x:70,y:28},{id:"role-ops",kind:"role",label:"运营策划",sub:"选题与投放节奏",hint:"制定选题方向与投放节奏；当前为岗位占位，未派出任务。",x:14,y:52,avatar:"ops"},{id:"role-visual",kind:"role",label:"视觉设计",sub:"商品主图与场景",hint:"规划商品主图与场景；当前为岗位占位，未派出任务。",x:38,y:52,avatar:"designer"},{id:"role-video",kind:"role",label:"视频制作",sub:"脚本与分镜设计",hint:"负责脚本与分镜设计；当前为岗位占位，未派出任务。",x:62,y:52,avatar:"writer"},{id:"role-data",kind:"role",label:"数据分析",sub:"复盘转化与销售表现",hint:"复盘转化与销售表现；当前为岗位占位，未派出任务。",x:86,y:52,avatar:"data"},{id:"audit-brand",kind:"audit",label:"品牌审核",sub:"校对品牌风格",hint:"业务审核：校对品牌风格与用词，区别于工具权限审批；当前不会改变真实审核状态。",x:30,y:73},{id:"audit-goods",kind:"audit",label:"商品审核",sub:"核实产品事实",hint:"业务审核：核实产品事实与规格，区别于工具权限审批；当前不会改变真实审核状态。",x:70,y:73},{id:"delivery",kind:"delivery",label:"确认交付",sub:"人工确认后归档",hint:"人工确认后才允许交付归档；当前仅示例，不会改变任何真实状态。",x:50,y:91}],edges:[{id:"e-01",from:"commander",to:"lead-content",kind:"report"},{id:"e-02",from:"commander",to:"lead-commerce",kind:"report"},{id:"e-03",from:"lead-content",to:"role-ops",kind:"report"},{id:"e-04",from:"lead-content",to:"role-visual",kind:"report"},{id:"e-05",from:"lead-commerce",to:"role-video",kind:"report"},{id:"e-06",from:"lead-commerce",to:"role-data",kind:"report"},{id:"e-07",from:"role-ops",to:"audit-brand",kind:"handoff"},{id:"e-08",from:"role-visual",to:"audit-brand",kind:"handoff"},{id:"e-09",from:"role-visual",to:"audit-goods",kind:"handoff"},{id:"e-10",from:"role-video",to:"audit-goods",kind:"handoff"},{id:"e-11",from:"role-data",to:"audit-goods",kind:"handoff"},{id:"e-12",from:"audit-brand",to:"delivery",kind:"handoff"},{id:"e-13",from:"audit-goods",to:"delivery",kind:"handoff"},{id:"e-14",from:"audit-goods",to:"role-data",kind:"return",label:"退回修改"}]},fc="此页修改只保留在本页内存中，用于预览编辑交互；不会写入正式架构、不创建成员，返回平面指挥后恢复默认示例。",gs=[{id:"qingyou",name:"青柚气泡水上新",subtitle:"上市海报和商品详情待审核",status:"review",statusLabel:"待审核",description:"新品上市物料进入人工复核阶段，海报与详情页分别由品牌审核、商品审核跟进。",nextStep:"等待人工确认第 2 版商品文案与海报主视觉。",materials:["产品卖点清单.md","品牌表达规范","新品审核清单"],relatedTaskIds:["task-poster","task-detail","task-qa","task-review"]},{id:"summer",name:"夏季社媒选题",subtitle:"备选主题整理中",status:"active",statusLabel:"整理中",description:"围绕午后、通勤与朋友聚会整理选题，尚未进入派发。",nextStep:"补齐三个场景的人群与内容切入点。",materials:["夏季选题池","人设与写作风格"],relatedTaskIds:[]},{id:"live",name:"直播间脚本梳理",subtitle:"已归档",status:"archived",statusLabel:"已归档",description:"直播分段、互动提示与口播要点已归档为示例资料。",nextStep:"归档只读，不参与当前任务列表。",materials:["直播间脚本 v2"],relatedTaskIds:[]}],hs="青柚气泡水上新",mc="任务可以由多个岗位共同推进。",dr=[{id:"task-poster",title:"核对新品上市海报",routeFrom:"视觉设计",routeTo:"品牌审核",status:"review",statusLabel:"待审核",summary:"核对主视觉用词、品牌色和标题信息，审核通过后再进入汇总交付。",note:"审核中仅展示示例状态，不会催促成员或发送真实提醒。",steps:[{label:"提交海报稿",state:"done"},{label:"品牌审核",state:"active"},{label:"汇总交付",state:"todo"}]},{id:"task-detail",title:"校对商品详情页",routeFrom:"电商转化",routeTo:"商品审核",status:"review",statusLabel:"待复核",summary:"按三屏结构核对规格、卖点依据与描述用词。",note:"复核意见只存在于示例数据中，不会写回原稿。",steps:[{label:"详情拆屏",state:"done"},{label:"商品审核",state:"active"},{label:"归档详情页",state:"todo"}]},{id:"task-qa",title:"修改私域产品问答",routeFrom:"内容合规审核",routeTo:"私域销售",status:"revise",statusLabel:"待修改",summary:"按审核意见修改绝对化表述后重新提交，重新提交会保留新版本。",note:"已退回原岗位；当前只展示退回示例，不会真的派发修改任务。",steps:[{label:"提交问答初稿",state:"done"},{label:"合规退回",state:"done"},{label:"原岗位回改中",state:"active"}]},{id:"task-review",title:"整理复盘数据",routeFrom:"数据分析",routeTo:"总指挥",status:"deliver",statusLabel:"待交付",summary:"汇总上市首周的转化与互动指标，准备交付给总指挥确认。",note:"等待交付只是示例阶段，不会创建真实运行记录或回执。",steps:[{label:"整理指标",state:"done"},{label:"等待交付",state:"active"},{label:"汇总归档",state:"todo"}]}],gc="青柚气泡水上新 · 以下 3 项为待我复核的离线示例稿件。",ur=[{id:"copy-2",title:"商品文案",kind:"文案",version:"文案第 2 版",fromRole:"内容创作",avatar:"writer",statusLabel:"待复核",excerptBefore:"青柚的微苦混着细密气泡。喝一口，",flagged:"消除所有疲劳",excerptAfter:"。",source:"团队沟通 · 文案审核意见.md（示例）",note:"「消除所有疲劳」缺乏依据，建议改成具体的口感描述。",suggestion:"改为「入口清爽，微苦回甘」，只描述可验证的口感。",history:["10:24 内容创作提交初稿","10:31 内容合规审核退回第二条","刚刚 修改后重新提交，等待确认"]},{id:"poster-1",title:"新品上市海报",kind:"海报",version:"主视觉第 1 版",fromRole:"视觉设计",avatar:"designer",statusLabel:"待复核",excerptBefore:"青柚气泡水上新，",flagged:"轻卡零负担",excerptAfter:"，午后给自己一点清爽。",source:"团队沟通 · 新品上市海报.png（示例）",note:"主视觉未标注「图片示意」，且「轻卡零负担」缺少检测依据。",suggestion:"补充「图片示意」说明，删除未经证实的负担描述，保留口感与场景表达。",history:["10:38 视觉设计提交排版稿","10:42 自动规则提示：疑似绝对化用语","等待人工复核"]},{id:"qa-3",title:"私域产品问答",kind:"问答",version:"问答第 3 版",fromRole:"私域销售",avatar:"sales",statusLabel:"待复核",excerptBefore:"关于饮用建议：青柚气泡水口感清爽，",flagged:"所有人都能喝",excerptAfter:"，请放心推荐。",source:"团队沟通 · 私域产品问答.md（示例）",note:"绝对化表述，未提醒特殊人群按产品标签选择。",suggestion:"改为「多数人可日常饮用，特殊人群请按产品标签选择」。",history:["10:45 私域销售提交问答稿","10:47 送审来源：社群问答整理","等待人工复核"]}],hc="业务审核只针对内容成果，区别于工具权限审批；当前仅离线示例，退回或通过都不会写回原稿、通知成员或改变真实审核状态。";function bc(e){let a=rn(e),t=[];for(let n=0;n<a.rows.length;n++){let i=a.rows[n]??"",o=0;for(;o<i.length;){let r=i[o];if(r==="."||r===" "){o++;continue}let l=1;for(;o+l<i.length&&i[o+l]===r;)l++;t.push({x:o,y:n,w:l,h:1,fill:a.pal[r]??a.color}),o+=l}}return t}function li(e,a,t=e.length,n=t){let i=typeof e=="string"?e:"",o=String(a??"").trim().replace(/^@+/,"").trim(),r=h=>{let z=Number.isFinite(h)?Math.trunc(h):i.length;return Math.min(i.length,Math.max(0,z))},l=r(t),u=r(n);if(l>u&&([l,u]=[u,l]),!o)return{value:i,caret:l};let s=i.slice(0,l),d=i.slice(u),p=s.length>0&&!/\s$/.test(s)?" ":"",y=d.length===0||!/^\s/.test(d)?" ":"",b=`${p}@${o}${y}`;return{value:`${s}${b}${d}`,caret:s.length+b.length}}var fr=176,mr=340,go=256,vc=76,e0=12;function cr(e){return Number.isFinite(e)?Math.round(Math.min(mr,Math.max(fr,e))):go}function wc(e,a,t=e0){switch(a){case"ArrowLeft":return cr(e-t);case"ArrowRight":return cr(e+t);case"Home":return fr;case"End":return mr;default:return null}}function gr(e){return fo.find(a=>a.id===e)??fo[0]}function yc(e){return gr(e).label}function kc(e,a,t="all"){let n=a==="group"?e:e.filter(i=>i.from===a||i.to===a);return t==="all"?n:n.filter(i=>i.to==="me"||i.text.includes("@我"))}function Ic(e){let a=e.from==="me"?{role:"我",name:""}:po[e.from]?{role:rn(e.from).role,name:rn(e.from).name}:{role:"项目群聊",name:""},t=e.to==="group"?{role:"项目群聊",name:""}:e.to==="me"?{role:"我",name:""}:po[e.to]?{role:rn(e.to).role,name:rn(e.to).name}:{role:"项目群聊",name:""};return{fromRole:a.role,fromName:a.name,toRole:t.role,toName:t.name}}function a0(e){let a=e.text.trim(),t=e.attach?.trim()??"";return!a&&!t?{ok:!1,reason:"先写一条消息，或点回形针添加示例附件。"}:{ok:!0,message:{id:`local-${e.sequence}`,from:"me",to:gr(e.pick).id,time:"刚刚",text:a||"请查收附件。",...t?{file:{name:t,meta:"示例附件 · 仅本页"}}:{}}}}function Lc(e,a){let t=a0({...a,sequence:e.length+1});return{sent:t.ok?[...e,t.message]:e,result:t}}function ta(e,a){return a?e.nodes.find(t=>t.id===a)??null:null}function pr(e){return{x:e.x*(sr.width/100),y:e.y*(sr.height/100)}}function Cc(e,a,t){let n=pr(e),i=pr(a);if(t==="return"){let r=Math.min(sr.width-18,Math.max(n.x,i.x)+72);return`M ${n.x} ${n.y} C ${r} ${n.y}, ${r} ${i.y}, ${i.x} ${i.y}`}if(Math.abs(i.y-n.y)>=Math.abs(i.x-n.x)){let r=(n.y+i.y)/2;return`M ${n.x} ${n.y} C ${n.x} ${r}, ${i.x} ${r}, ${i.x} ${i.y}`}let o=(n.x+i.x)/2;return`M ${n.x} ${n.y} C ${o} ${n.y}, ${o} ${i.y}, ${i.x} ${i.y}`}function Sc(e,a){let t=pr(e),n=pr(a);return{x:(t.x+n.x)/2+(n.x>=t.x?24:-24),y:(t.y+n.y)/2-6}}function Nc(e,a){let t=(n,i)=>{let o=new Set,r=[];for(let l of e.edges){if(!n(l))continue;let u=ta(e,i(l));!u||o.has(u.id)||(o.add(u.id),r.push(u))}return r};return{upstream:t(n=>n.to===a&&n.kind!=="return",n=>n.from),downstream:t(n=>n.from===a&&n.kind!=="return",n=>n.to),returnsToUpstream:t(n=>n.to===a&&n.kind==="return",n=>n.from),returnsToDownstream:t(n=>n.from===a&&n.kind==="return",n=>n.to)}}function Pc(e){return e==="return"?"退回修改":e==="report"?"汇报":"交接"}function xs(e){return pc.includes(e)}function di(){return{nodes:[...si.nodes],edges:[...si.edges]}}function Mc(e,a){let t=1;for(let n of e.nodes){let i=new RegExp(`^${a}-(\\d+)$`).exec(n.id);i&&(t=Math.max(t,Number(i[1])+1))}for(let n of e.edges){let i=new RegExp(`^${a}-(\\d+)$`).exec(n.id);i&&(t=Math.max(t,Number(i[1])+1))}return t}var t0=[{x:15,y:18},{x:85,y:18},{x:50,y:33},{x:10,y:69},{x:90,y:69},{x:20,y:88},{x:80,y:88},{x:36,y:88},{x:64,y:88},{x:50,y:64},{x:24,y:13},{x:76,y:13}];function n0(e){let a=t=>e.nodes.some(n=>Math.abs(n.x-t.x)<9&&Math.abs(n.y-t.y)<9);for(let t of t0)if(!a(t))return{...t};for(let t=14;t<=90;t+=8)for(let n=10;n<=90;n+=10)if(!a({x:n,y:t}))return{x:n,y:t};return{x:50,y:40}}var xc=["ops","designer","writer","data"];function hr(e,a,t){let n=a==="role"?"role-custom":"audit-custom",i=Mc(e,n),o=n0(e),r=e.nodes.filter(s=>s.kind==="role"&&s.custom).length,l=a==="role"?`新岗位 ${i}`:`新审核 ${i}`,u={id:`${n}-${i}`,kind:a,label:(t?.trim()||l).slice(0,24),sub:a==="role"?"新增示例岗位":"新增示例审核",hint:"本页新增的示例节点，仅存在于当前页内存；不会写入正式架构，也不会创建成员。",x:o.x,y:o.y,...a==="role"?{avatar:xc[r%xc.length]}:{},custom:!0};return{graph:{nodes:[...e.nodes,u],edges:e.edges},node:u}}function xr(e,a){let t=ta(e,a);if(!t||!xs(t.kind))return{graph:e,removed:!1,removedEdges:0};let n=e.edges.filter(i=>i.from!==a&&i.to!==a);return{graph:{nodes:e.nodes.filter(i=>i.id!==a),edges:n},removed:!0,removedEdges:e.edges.length-n.length}}function Dc(e,a,t){let n=ta(e,a);if(!n)return e;let i=t.trim().replace(/\s+/g," ").slice(0,24);return!i||i===n.label?e:{nodes:e.nodes.map(o=>o.id===a?{...o,label:i}:o),edges:e.edges}}function Ac(e,a,t,n="handoff"){if(!ta(e,a)||!ta(e,t))return{graph:e,edge:null,reason:"请选择两个存在的节点。"};if(a===t)return{graph:e,edge:null,reason:"不能把节点连接到它自己。"};if(e.edges.some(r=>r.from===a&&r.to===t))return{graph:e,edge:null,reason:"这两个节点之间已经有连线。"};let o={id:`edge-custom-${Mc(e,"edge-custom")}`,from:a,to:t,kind:n,...n==="return"?{label:"退回修改"}:{}};return{graph:{nodes:e.nodes,edges:[...e.edges,o]},edge:o,reason:null}}function Tc(e,a){return e.edges.some(t=>t.id===a)?{graph:{nodes:e.nodes,edges:e.edges.filter(t=>t.id!==a)},removed:!0}:{graph:e,removed:!1}}function zc(e,a){let t=!1,n=e.edges.map(i=>i.id!==a?i:(t=!0,i.kind==="return"?{id:i.id,from:i.from,to:i.to,kind:"handoff"}:{id:i.id,from:i.from,to:i.to,kind:"return",label:"退回修改"}));return t?{nodes:e.nodes,edges:n}:e}function br(e){return{nodes:e.nodes.length,edges:e.edges.length,roles:e.nodes.filter(a=>a.kind==="role").length,audits:e.nodes.filter(a=>a.kind==="audit").length,returns:e.edges.filter(a=>a.kind==="return").length,custom:e.nodes.filter(a=>a.custom).length}}function sn(e,a){return e.find(t=>t.id===a)??e[0]}var bs={review:"warn",revise:"danger",deliver:"info",done:"ok"},vs={review:"warn",active:"info",archived:"neutral"};var na=require("react/jsx-runtime");function ra({person:e,size:a=36,className:t=""}){let n=rn(e),i=bc(e),o=Math.max(22,a-10);return(0,na.jsx)("span",{className:`ui02-ava ${t}`.trim(),style:{"--ui02-ava":n.color,width:`${a}px`,height:`${a}px`},"aria-hidden":"true",children:(0,na.jsx)("svg",{viewBox:"0 0 12 12",width:o,height:o,shapeRendering:"crispEdges",focusable:"false",children:i.map((r,l)=>(0,na.jsx)("rect",{x:r.x,y:r.y,width:r.w,height:r.h,fill:r.fill},`${r.x}-${r.y}-${l}`))})})}function i0(e){return`${Bn}${oi(e)}`}function o0({pageId:e,href:a,className:t,title:n,ariaLabel:i,ariaCurrent:o,onClick:r,children:l}){let u=uo();function s(d){r?.(),!(d.defaultPrevented||d.button!==0||d.metaKey||d.ctrlKey||d.shiftKey||d.altKey)&&(d.preventDefault(),u({pathname:Bn,search:oi(e)}))}return(0,na.jsx)("a",{href:a,className:t,title:n,"aria-label":i,"aria-current":o,onClick:s,children:l})}function Ea(e){let a=Qu(),t=i0(e.pageId);if(!a){let{className:n,title:i,ariaLabel:o,ariaCurrent:r,onClick:l,children:u}=e;return(0,na.jsx)("a",{href:t,className:n,title:i,"aria-label":o,"aria-current":r,onClick:l,children:u})}return(0,na.jsx)(o0,{...e,href:t})}function ui({active:e,children:a}){return(0,na.jsxs)("div",{className:"ui02-bar",children:[(0,na.jsx)("nav",{className:"ui02-tabs","aria-label":"总控台视图",children:sc.map(t=>{let n=t.id===e;return(0,na.jsx)(Ea,{pageId:t.id,className:`ui02-tab ${n?"is-active":""}`,ariaCurrent:n?"page":void 0,children:t.label},t.id)})}),a?(0,na.jsx)("div",{className:"ui02-bar-side",children:a}):null]})}function wt({tone:e="neutral",children:a}){return(0,na.jsx)("span",{className:`ui02-pill ui02-tone-${e}`,children:a})}function $t({children:e}){return(0,na.jsxs)("p",{className:"ui02-hint",children:[(0,na.jsx)(ke,{size:14,"aria-hidden":"true"}),(0,na.jsx)("span",{children:e})]})}function On({rows:e}){return(0,na.jsx)("dl",{className:"ui02-meta",children:e.map((a,t)=>(0,na.jsxs)("div",{className:"ui02-meta-row",children:[(0,na.jsx)("dt",{children:a.label}),(0,na.jsx)("dd",{children:a.value})]},`${a.label}-${t}`))})}var Re=require("react/jsx-runtime");function r0({node:e}){return e.kind==="commander"?(0,Re.jsx)("span",{className:"ui02-node-ico is-commander",children:(0,Re.jsx)(La,{size:18,"aria-hidden":"true"})}):e.kind==="lead"?(0,Re.jsx)("span",{className:"ui02-node-ico is-lead",children:(0,Re.jsx)(Ca,{size:15,"aria-hidden":"true"})}):e.kind==="audit"?(0,Re.jsx)("span",{className:"ui02-node-ico is-audit",children:(0,Re.jsx)(He,{size:15,"aria-hidden":"true"})}):e.kind==="delivery"?(0,Re.jsx)("span",{className:"ui02-node-ico is-delivery",children:(0,Re.jsx)($e,{size:16,"aria-hidden":"true"})}):(0,Re.jsx)(ra,{person:e.avatar??"ops",size:28})}function s0(e){return e.kind==="commander"?"查看总大脑 · 总指挥（离线示例）":e.kind==="role"?`查看岗位「${e.label}」并 @ 派活（离线示例）`:e.kind==="audit"?`查看业务审核「${e.label}」（离线示例）`:e.kind==="lead"?`查看负责人「${e.label}」（离线示例）`:`查看「${e.label}」（离线示例）`}function vr({graph:e,selectedId:a,onSelect:t,label:n="公司协作图（离线示例，多对多交接）"}){let i=e.edges.flatMap(o=>{let r=ta(e,o.from),l=ta(e,o.to);return!r||!l?[]:[{edge:o,from:r,to:l}]});return(0,Re.jsx)("div",{className:"ui02-canvas-scroll",children:(0,Re.jsxs)("div",{className:"ui02-board",role:"group","aria-label":n,"data-ui02-org":"true","data-ui02-node-count":e.nodes.length,"data-ui02-edge-count":e.edges.length,children:[(0,Re.jsxs)("svg",{className:"ui02-edges",viewBox:"0 0 1000 560",preserveAspectRatio:"none","aria-hidden":"true",focusable:"false",children:[i.map(({edge:o,from:r,to:l})=>{let u=a!==null&&(o.from===a||o.to===a);return(0,Re.jsx)("path",{d:Cc(r,l,o.kind),className:`ui02-edge${o.kind==="return"?" is-return":""}${u?" is-active":""}`,vectorEffect:"non-scaling-stroke","data-ui02-edge":o.id,"data-ui02-edge-kind":o.kind,"data-ui02-edge-active":u?"true":"false"},o.id)}),i.filter(({edge:o})=>o.kind==="return"&&o.label).map(({edge:o,from:r,to:l})=>{let u=Sc(r,l);return(0,Re.jsx)("text",{x:u.x,y:u.y,textAnchor:"middle",className:"ui02-edge-label",children:o.label},`${o.id}-label`)})]}),e.nodes.map(o=>{let r=o.id===a;return(0,Re.jsxs)("button",{type:"button",className:`ui02-node ui02-node-${o.kind}${r?" is-selected":""}${o.custom?" is-custom":""}`,style:{left:`${o.x}%`,top:`${o.y}%`},"aria-label":s0(o),"aria-pressed":r,"data-ui02-node":o.id,"data-ui02-node-kind":o.kind,"data-ui02-custom":o.custom?"true":"false",onClick:()=>t(o.id),children:[(0,Re.jsx)(r0,{node:o}),(0,Re.jsxs)("span",{className:"ui02-node-txt",children:[(0,Re.jsx)("b",{children:o.label}),o.kind==="role"?(0,Re.jsx)("small",{children:"@ 派活"}):null,o.kind==="audit"?(0,Re.jsx)("small",{children:"业务审核"}):null]}),o.custom?(0,Re.jsx)("i",{className:"ui02-node-new","aria-hidden":"true",children:"新增"}):null]},o.id)})]})})}function wr(){return(0,Re.jsxs)("div",{className:"ui02-legend","aria-label":"协作图图例",children:[(0,Re.jsxs)("span",{children:[(0,Re.jsx)("i",{className:"ui02-lg-dot is-commander","aria-hidden":"true"}),"总指挥"]}),(0,Re.jsxs)("span",{children:[(0,Re.jsx)("i",{className:"ui02-lg-dot is-lead","aria-hidden":"true"}),"负责人"]}),(0,Re.jsxs)("span",{children:[(0,Re.jsx)("i",{className:"ui02-lg-dot is-role","aria-hidden":"true"}),"岗位（像素头像）"]}),(0,Re.jsxs)("span",{children:[(0,Re.jsx)("i",{className:"ui02-lg-dot is-audit","aria-hidden":"true"}),"业务审核"]}),(0,Re.jsxs)("span",{children:[(0,Re.jsx)("i",{className:"ui02-lg-line","aria-hidden":"true"}),"交接 / 汇报"]}),(0,Re.jsxs)("span",{children:[(0,Re.jsx)("i",{className:"ui02-lg-dash","aria-hidden":"true"}),"退回修改"]}),(0,Re.jsx)("em",{children:"连线为示例关系，不代表真实任务或执行路径"})]})}var Q=require("react/jsx-runtime");function l0({node:e}){return e.kind==="role"?(0,Q.jsx)(ra,{person:e.avatar??"ops",size:36}):e.kind==="commander"?(0,Q.jsx)("span",{className:"ui02-node-ico is-commander",children:(0,Q.jsx)(La,{size:17,"aria-hidden":"true"})}):e.kind==="lead"?(0,Q.jsx)("span",{className:"ui02-node-ico is-lead",children:(0,Q.jsx)(Ca,{size:15,"aria-hidden":"true"})}):e.kind==="audit"?(0,Q.jsx)("span",{className:"ui02-node-ico is-audit",children:(0,Q.jsx)(He,{size:15,"aria-hidden":"true"})}):(0,Q.jsx)("span",{className:"ui02-node-ico is-delivery",children:(0,Q.jsx)($e,{size:16,"aria-hidden":"true"})})}function Rc({appearance:e,notify:a}){let[t,n]=(0,Ht.useState)(()=>di()),[i,o]=(0,Ht.useState)("role-visual"),[r,l]=(0,Ht.useState)("视觉设计"),[u,s]=(0,Ht.useState)("role-ops"),[d,p]=(0,Ht.useState)("audit-goods"),[y,b]=(0,Ht.useState)(!1),h=ta(t,i),z=br(t),N=ta(t,u)?u:t.nodes[0]?.id??"",x=ta(t,d)?d:t.nodes[1]?.id??t.nodes[0]?.id??"";(0,Ht.useEffect)(()=>{l(ta(t,i)?.label??"")},[i]);function f(L){let P=hr(t,L);n(P.graph),o(P.node.id),a(`仅本页预览：已添加${L==="role"?"岗位":"审核"}节点「${P.node.label}」，尚未连线；不会写入正式架构。`)}function E(){if(!h)return;let L=xr(t,h.id);if(!L.removed){a(`仅预览：「${h.label}」是固定示例节点，不能移除。`);return}n(L.graph),o(null),a(`仅本页预览：已移除「${h.label}」及其 ${L.removedEdges} 条连线；未写入正式架构，也未改变任何真实任务。`)}function T(){if(!h)return;let L=Dc(t,h.id,r);if(L===t){l(h.label),r.trim()===""&&a("节点名称不能为空，已保留原名称（仅本页预览）。");return}let P=ta(L,h.id)?.label??h.label;n(L),l(P),a(`仅本页预览：节点已重命名为「${P}」，未写入正式架构。`)}function I(){n(di()),o("role-visual"),l("视觉设计"),s("role-ops"),p("audit-goods"),b(!1),a("已恢复默认示例架构；本页所有新增、删除、重命名与连线改动均已丢弃。")}function H(L){L.preventDefault();let A=Ac(t,N,x,y?"return":"handoff");if(!A.edge){a(`仅本页预览：无法添加连线——${A.reason??"请检查所选节点。"}`);return}let Y=ta(A.graph,N),he=ta(A.graph,x);n(A.graph),a(`仅本页预览：已连接「${Y?.label??"起点"} → ${he?.label??"终点"}」${y?"，标记为退回修改":""}；不会改变真实流程，也不会通知成员。`)}function pe(L){let P=zc(t,L);if(P===t)return;let A=P.edges.find(Y=>Y.id===L)?.kind==="return";n(P),a(A?"仅本页预览：该连线已改为「退回修改」（橙色虚线）；不会真的退回任何稿件或通知成员。":"仅本页预览：该连线已取消「退回修改」，恢复为普通交接；不会改变真实流程。")}function Te(L){let P=Tc(t,L);P.removed&&(n(P.graph),a("仅本页预览：已移除该连线；未写入正式架构，也不会改变真实流程。"))}return(0,Q.jsxs)("div",{className:"ui02 ui02-arch","data-ui02-page":"architecture","data-ui02-dark":String(e.dark),"data-ui02-glow":e.glow?"on":"off",children:[(0,Q.jsxs)("div",{className:"ui02-bar ui02-bar-wrap",children:[(0,Q.jsxs)("div",{className:"ui02-bar-title",children:[(0,Q.jsx)("span",{className:"ui02-eyebrow",children:"架构编辑 · 仅本页离线预览"}),(0,Q.jsx)("b",{children:"示例协作图"}),(0,Q.jsxs)("small",{"data-ui02-arch-stats":`${z.nodes}/${z.edges}/${z.returns}`,children:[z.nodes," 个节点 · ",z.edges," 条连线 · ",z.returns," 条退回修改"]})]}),(0,Q.jsxs)("div",{className:"ui02-bar-side",children:[(0,Q.jsxs)("button",{type:"button",className:"ui02-btn ui02-btn-ghost",onClick:()=>f("role"),"aria-label":"添加示例岗位节点（仅本页预览）",children:[(0,Q.jsx)(qe,{size:15,"aria-hidden":"true"}),"添加岗位"]}),(0,Q.jsxs)("button",{type:"button",className:"ui02-btn ui02-btn-ghost",onClick:()=>f("audit"),"aria-label":"添加示例审核节点（仅本页预览）",children:[(0,Q.jsx)(nn,{size:15,"aria-hidden":"true"}),"添加审核"]}),(0,Q.jsxs)("button",{type:"button",className:"ui02-btn ui02-btn-ghost",onClick:I,"aria-label":"恢复默认示例架构",children:[(0,Q.jsx)(Ee,{size:14,"aria-hidden":"true"}),"恢复默认"]}),(0,Q.jsxs)(Ea,{pageId:"control",className:"ui02-btn ui02-btn-primary",onClick:()=>a("已返回平面指挥；编辑架构的改动仅保留在本页，返回后恢复默认示例，不会写入正式架构。"),children:[(0,Q.jsx)(Ce,{size:15,"aria-hidden":"true"}),"返回平面指挥"]})]})]}),(0,Q.jsxs)("p",{className:"ui02-arch-banner",role:"note",children:[(0,Q.jsx)(ke,{size:14,"aria-hidden":"true"}),(0,Q.jsx)("span",{children:fc})]}),(0,Q.jsxs)("div",{className:"ui02-arch-grid",children:[(0,Q.jsxs)("section",{className:"ui02-board-card","aria-label":"可编辑协作图（离线示例）",children:[(0,Q.jsx)("div",{className:"ui02-board-head",children:(0,Q.jsxs)("div",{className:"ui02-board-title",children:[(0,Q.jsx)("span",{className:"ui02-eyebrow",children:"编辑模式 · 离线示例"}),(0,Q.jsx)("b",{children:"点击节点后可重命名或移除；连线在右侧面板设置"})]})}),(0,Q.jsx)(vr,{graph:t,selectedId:i,onSelect:o,label:"编辑架构（离线示例，可增删节点与连线）"}),(0,Q.jsx)(wr,{})]}),(0,Q.jsxs)("aside",{className:"ui02-arch-panel","aria-label":"架构编辑面板",children:[(0,Q.jsxs)("section",{className:"ui02-panel-section","aria-label":"节点编辑",children:[(0,Q.jsx)("h2",{children:"节点"}),h?(0,Q.jsxs)(Q.Fragment,{children:[(0,Q.jsxs)("div",{className:"ui02-arch-current",children:[(0,Q.jsx)(l0,{node:h}),(0,Q.jsxs)("div",{children:[(0,Q.jsxs)("span",{className:"ui02-tag",children:[lr[h.kind],h.custom?" · 本页新增":""]}),(0,Q.jsx)("b",{children:h.label})]})]}),(0,Q.jsxs)("label",{className:"ui02-field",children:[(0,Q.jsx)("span",{children:"节点名称"}),(0,Q.jsx)("input",{type:"text",value:r,maxLength:24,onChange:L=>l(L.target.value),onBlur:T,onKeyDown:L=>{L.key==="Enter"&&(L.preventDefault(),L.currentTarget.blur())},"aria-label":"节点名称（仅本页预览）",placeholder:"输入节点名称"})]}),(0,Q.jsx)("p",{className:"ui02-panel-note",children:h.hint}),xs(h.kind)?(0,Q.jsxs)("button",{type:"button",className:"ui02-btn ui02-btn-danger",onClick:E,"aria-label":`移除节点「${h.label}」及其连线（仅本页预览）`,children:[(0,Q.jsx)(vt,{size:14,"aria-hidden":"true"}),"移除节点及其连线"]}):(0,Q.jsx)("p",{className:"ui02-panel-note is-fixed",children:"总指挥、负责人与交付确认为固定示例节点，不可移除；可移除自己新增的岗位与审核。"})]}):(0,Q.jsx)("p",{className:"ui02-panel-note",children:"先点击左侧协作图中的一个岗位或审核节点，即可重命名或移除它。"})]}),(0,Q.jsxs)("section",{className:"ui02-panel-section","aria-label":"连线编辑",children:[(0,Q.jsx)("h2",{children:"连线"}),(0,Q.jsxs)("form",{className:"ui02-edge-form",onSubmit:H,children:[(0,Q.jsxs)("div",{className:"ui02-field-row",children:[(0,Q.jsxs)("label",{className:"ui02-field",children:[(0,Q.jsx)("span",{children:"起点"}),(0,Q.jsx)("select",{value:N,onChange:L=>s(L.target.value),"aria-label":"连线起点节点",children:t.nodes.map(L=>(0,Q.jsx)("option",{value:L.id,children:L.label},L.id))})]}),(0,Q.jsxs)("label",{className:"ui02-field",children:[(0,Q.jsx)("span",{children:"终点"}),(0,Q.jsx)("select",{value:x,onChange:L=>p(L.target.value),"aria-label":"连线终点节点",children:t.nodes.map(L=>(0,Q.jsx)("option",{value:L.id,children:L.label},L.id))})]})]}),(0,Q.jsxs)("label",{className:"ui02-check",children:[(0,Q.jsx)("input",{type:"checkbox",checked:y,onChange:L=>b(L.target.checked)}),(0,Q.jsx)("span",{children:"设为「退回修改」（橙色虚线）"})]}),(0,Q.jsxs)("button",{type:"submit",className:"ui02-btn ui02-btn-soft","aria-label":"添加连线（仅本页预览）",children:[(0,Q.jsx)(Gi,{size:14,"aria-hidden":"true"}),"添加连线"]})]}),(0,Q.jsx)("ul",{className:"ui02-edge-list","aria-label":"当前连线（仅本页预览）",children:t.edges.map(L=>{let P=ta(t,L.from),A=ta(t,L.to),Y=L.kind==="return";return(0,Q.jsxs)("li",{className:`ui02-edge-item${Y?" is-return":""}`,"data-ui02-edge-item":L.id,children:[(0,Q.jsxs)("span",{className:"ui02-edge-route",children:[(0,Q.jsx)("b",{children:P?.label??"已移除"}),(0,Q.jsx)(bn,{size:12,"aria-hidden":"true"}),(0,Q.jsx)("b",{children:A?.label??"已移除"})]}),(0,Q.jsx)("span",{className:`ui02-edge-kind${Y?" is-return":""}`,children:Pc(L.kind)}),(0,Q.jsxs)("span",{className:"ui02-edge-tools",children:[(0,Q.jsx)("button",{type:"button",className:"ui02-mini-btn",onClick:()=>pe(L.id),"aria-label":Y?"取消该连线的退回修改标记":"把该连线设为退回修改",children:Y?"取消退回":"设为退回"}),(0,Q.jsx)("button",{type:"button",className:"ui02-mini-icon",onClick:()=>Te(L.id),"aria-label":`移除连线「${P?.label??""} → ${A?.label??""}」`,title:"移除连线",children:(0,Q.jsx)(We,{size:13,"aria-hidden":"true"})})]})]},L.id)})})]})]})]})]})}var ho=require("react");var se=require("react/jsx-runtime"),d0=["运营策划","视觉设计","视频制作","数据分析"];function u0(e,a){let t=Nc(e,a.id),n=[];return t.upstream.length&&n.push(`上游：${t.upstream.map(i=>i.label).join("、")}`),t.downstream.length&&n.push(`下游：${t.downstream.map(i=>i.label).join("、")}`),t.returnsToUpstream.length&&n.push(`退回自：${t.returnsToUpstream.map(i=>i.label).join("、")}`),t.returnsToDownstream.length&&n.push(`退回至：${t.returnsToDownstream.map(i=>i.label).join("、")}`),n.join("；")||"暂未连接其他节点，可到「编辑架构」补充连线。"}function c0({node:e}){return e.kind==="role"?(0,se.jsx)(ra,{person:e.avatar??"ops",size:34}):e.kind==="audit"?(0,se.jsx)("span",{className:"ui02-node-ico is-audit",children:(0,se.jsx)(nn,{size:16,"aria-hidden":"true"})}):e.kind==="commander"?(0,se.jsx)("span",{className:"ui02-node-ico is-commander",children:(0,se.jsx)(ja,{size:16,"aria-hidden":"true"})}):(0,se.jsx)("span",{className:"ui02-node-ico is-lead",children:(0,se.jsx)(ja,{size:16,"aria-hidden":"true"})})}function Ec({appearance:e,draft:a,setDraft:t,assistant:n,notify:i}){let[o,r]=(0,ho.useState)(()=>di()),[l,u]=(0,ho.useState)(null),s=(0,ho.useRef)(null),d=ta(o,l),p=br(o),y=o.nodes.length!==si.nodes.length||o.edges.length!==si.edges.length;function b(){s.current?.focus({preventScroll:!0})}function h(I){u(H=>H===I?null:I)}function z(I){let H=hr(o,I);r(H.graph),u(H.node.id),i(`仅本页预览：已新增${I==="role"?"岗位":"审核"}节点「${H.node.label}」，不会写入正式架构，也不会创建成员或派出任务。`)}function N(){r(di()),u(null),i("已恢复默认示例架构；本页新增的节点和连线已清除，未影响任何真实数据。")}function x(){if(!d||!d.custom)return;let I=xr(o,d.id);I.removed&&(r(I.graph),u(null),i(`仅本页预览：已移除新增节点「${d.label}」及其 ${I.removedEdges} 条连线，未写入正式架构。`))}function f(I){let H=li(a,I);H.value!==a&&(t(H.value),b(),i(`仅预览：已把 @${I} 填入共享草稿（未发送、未创建会话，也不会派出成员）。`))}function E(){if(d){if(d.kind==="commander"){b(),i("仅预览：已定位共享草稿输入框；写下要求后只会保存在草稿，不会发送或启动成员。");return}d.kind==="role"&&f(d.label)}}function T(){if(!a.trim()){b(),i("先写下要交办的要求，或点击岗位节点把 @岗位 填入共享草稿。");return}i("仅预览：共享草稿已带到 AI 对话面板；未发送、未创建会话，也不会派出成员。"),n.openPanel()}return(0,se.jsxs)("div",{className:"ui02 ui02-control","data-ui02-page":"control","data-ui02-dark":String(e.dark),"data-ui02-glow":e.glow?"on":"off",children:[(0,se.jsxs)(ui,{active:"control",children:[(0,se.jsxs)(Ea,{pageId:"team",className:"ui02-btn ui02-btn-soft",title:"查看我的团队（离线示例）",children:[(0,se.jsx)(ja,{size:15,"aria-hidden":"true"}),"新品上市团队"]}),(0,se.jsxs)(Ea,{pageId:"architecture",className:"ui02-btn ui02-btn-soft",title:"进入编辑架构（仅本页离线预览）",children:[(0,se.jsx)(xt,{size:15,"aria-hidden":"true"}),"编辑架构"]})]}),(0,se.jsxs)("section",{className:"ui02-board-card","aria-label":"平面指挥协作图",children:[(0,se.jsxs)("div",{className:"ui02-board-head",children:[(0,se.jsxs)("div",{className:"ui02-board-title",children:[(0,se.jsx)("span",{className:"ui02-eyebrow",children:"公司协作图 · 仅离线示例"}),(0,se.jsx)("b",{children:"新品上市团队"}),(0,se.jsxs)("small",{"data-ui02-org-stats":`${p.nodes}/${p.edges}/${p.returns}`,children:[p.nodes," 个节点 · ",p.edges," 条连线 · ",p.audits," 项业务审核 · ",p.returns," 条退回修改"]})]}),(0,se.jsxs)("div",{className:"ui02-board-actions",children:[(0,se.jsxs)("button",{type:"button",className:"ui02-btn ui02-btn-ghost",onClick:()=>z("role"),"aria-label":"新增示例岗位（仅本页预览）",children:[(0,se.jsx)(qe,{size:15,"aria-hidden":"true"}),"新增岗位"]}),(0,se.jsxs)("button",{type:"button",className:"ui02-btn ui02-btn-ghost",onClick:()=>z("audit"),"aria-label":"新增示例审核（仅本页预览）",children:[(0,se.jsx)(nn,{size:15,"aria-hidden":"true"}),"新增审核"]}),(0,se.jsxs)("button",{type:"button",className:"ui02-btn ui02-btn-ghost",onClick:N,disabled:!y,"aria-label":"恢复默认示例架构",children:[(0,se.jsx)(Ee,{size:14,"aria-hidden":"true"}),"重置"]})]})]}),(0,se.jsx)(vr,{graph:o,selectedId:l,onSelect:h}),(0,se.jsx)(wr,{})]}),d?(0,se.jsxs)("section",{className:"ui02-inspector","aria-label":"节点说明","data-ui02-inspector":d.id,children:[(0,se.jsxs)("div",{className:"ui02-inspector-main",children:[(0,se.jsx)(c0,{node:d}),(0,se.jsxs)("div",{className:"ui02-inspector-copy",children:[(0,se.jsxs)("span",{className:"ui02-tag",children:[lr[d.kind],d.custom?" · 本页新增（仅预览）":" · 离线示例"]}),(0,se.jsx)("b",{children:d.label}),(0,se.jsx)("p",{children:d.hint}),(0,se.jsx)("small",{children:u0(o,d)})]})]}),(0,se.jsxs)("div",{className:"ui02-inspector-actions",children:[d.kind==="commander"||d.kind==="role"?(0,se.jsx)("button",{type:"button",className:"ui02-btn ui02-btn-primary",onClick:E,children:d.kind==="commander"?"起草给总指挥的指令":"@ 派活 · 填入草稿"}):null,d.kind==="lead"?(0,se.jsx)("button",{type:"button",className:"ui02-btn",onClick:()=>i(`仅预览：「${d.label}」是示例负责人，仅用于展示汇报关系，不会派出任务或启动成员。`),children:"负责人说明（预览）"}):null,d.kind==="audit"?(0,se.jsx)(Ea,{pageId:"review",className:"ui02-btn ui02-btn-primary",onClick:()=>i(`仅预览：正在前往「待我审核」查看「${d.label}」相关示例，不改变真实审核状态。`),children:"查看待我审核"}):null,d.kind==="delivery"?(0,se.jsx)(Ea,{pageId:"tasks",className:"ui02-btn ui02-btn-primary",onClick:()=>i("仅预览：正在前往「我的任务」查看示例进度，不改变真实交付状态。"),children:"查看我的任务"}):null,d.custom&&(d.kind==="role"||d.kind==="audit")?(0,se.jsx)("button",{type:"button",className:"ui02-btn ui02-btn-ghost",onClick:x,children:"移除新增节点"}):null,(0,se.jsx)("button",{type:"button",className:"ui02-icon-btn",onClick:()=>u(null),"aria-label":"关闭节点说明",title:"关闭节点说明",children:(0,se.jsx)(We,{size:16,"aria-hidden":"true"})})]})]}):(0,se.jsx)("div",{className:"ui02-inspector is-empty","data-ui02-inspector":"none",children:(0,se.jsxs)("div",{className:"ui02-inspector-main",children:[(0,se.jsx)("span",{className:"ui02-node-ico is-hint",children:(0,se.jsx)(xt,{size:15,"aria-hidden":"true"})}),(0,se.jsxs)("div",{className:"ui02-inspector-copy",children:[(0,se.jsx)("b",{children:"点击图中的总指挥、岗位或审核节点"}),(0,se.jsx)("p",{children:"可查看连接关系并把 @岗位 填入指令草稿；虚线表示「退回修改」示例。新增节点只在本页内存生效，明确为离线预览。"})]})]})}),(0,se.jsxs)("section",{className:"ui02-command-bar","aria-label":"指令草稿（仅本地预览）","data-ui02-command":"true",children:[(0,se.jsxs)("div",{className:"ui02-command-head",children:[(0,se.jsx)("span",{className:"ui02-command-title",children:"交给总指挥，或 @ 指定岗位…"}),(0,se.jsxs)("span",{className:"ui02-offline-tag",children:[(0,se.jsx)(la,{size:13,"aria-hidden":"true"}),"共享草稿 · 未发送"]})]}),(0,se.jsx)("textarea",{ref:s,className:"ui02-command-input",rows:2,value:a,onChange:I=>t(I.target.value),placeholder:"写下要交办的要求，例如：@运营策划 先整理三周选题节奏…（仅本地共享草稿）","aria-label":"给总指挥或岗位的指令草稿（与右侧助手共享，仅本地预览）","data-ui02-draft-count":a.length}),(0,se.jsxs)("div",{className:"ui02-command-foot",children:[(0,se.jsx)("div",{className:"ui02-command-chips","aria-label":"快捷填入 @岗位",children:d0.map(I=>(0,se.jsxs)("button",{type:"button",className:"ui02-chip-btn",onClick:()=>f(I),children:["@",I]},I))}),(0,se.jsxs)("span",{className:"ui02-command-count",children:[a.length," 字 · 共享草稿，未发送"]}),(0,se.jsxs)("button",{type:"button",className:"ui02-btn ui02-btn-primary ui02-send-btn",onClick:T,"aria-label":"交给总指挥（仅预览：打开 AI 对话面板，不发送）",children:[(0,se.jsx)(_t,{size:15,"aria-hidden":"true"}),"交给总指挥"]})]})]}),(0,se.jsx)($t,{children:"所有节点、连线与审核均为虚构示例；新增节点、@岗位 与指令只在本页或共享草稿中生效，不会发送消息、创建会话、派出成员或改变真实审核状态。"})]})}var ia=require("react");var _=require("react/jsx-runtime");function Bc({appearance:e,notify:a}){let[t,n]=(0,ia.useState)("group"),[i,o]=(0,ia.useState)("all"),[r,l]=(0,ia.useState)(""),[u,s]=(0,ia.useState)(null),[d,p]=(0,ia.useState)([]),[y,b]=(0,ia.useState)(go),[h,z]=(0,ia.useState)(!1),[N,x]=(0,ia.useState)(!1),[f,E]=(0,ia.useState)(!1),T=(0,ia.useRef)(null),I=(0,ia.useRef)(null),H=(0,ia.useRef)(null),pe=(0,ia.useRef)(null),Te=gr(t),L=(0,ia.useMemo)(()=>kc([...lc,...d],t,i),[t,i,d]),P=yc(t),A=h?vc:y;(0,ia.useEffect)(()=>{let F=T.current;F&&(F.scrollTop=F.scrollHeight)},[L.length,t,i]),(0,ia.useEffect)(()=>{let F=H.current,Ae=I.current;if(!(F===null||!Ae)){H.current=null,Ae.focus({preventScroll:!0});try{Ae.setSelectionRange(F,F)}catch{}}},[r]);function Y(F){n(F),o("all")}function he(){let F=!h;z(F),a(F?"仅本地 UI：已把成员栏收起为 76px 头像列；不改变外壳导航或偏好设置。":"仅本地 UI：已展开成员栏；宽度只保存在本页，不写入偏好设置。")}function C(){b(go),z(!1),a(`已恢复成员栏默认宽度 ${go}px（仅本地 UI，不保存到偏好设置）。`)}function de(F){if(!(F.button!==0||h)){pe.current={pointerId:F.pointerId,startX:F.clientX,startWidth:y};try{F.currentTarget.setPointerCapture(F.pointerId)}catch{}x(!0)}}function j(F){let Ae=pe.current;!Ae||Ae.pointerId!==F.pointerId||b(cr(Ae.startWidth+F.clientX-Ae.startX))}function Ne(F){pe.current?.pointerId===F.pointerId&&(pe.current=null,x(!1))}function q(F){if(F.key==="Enter"){F.preventDefault(),C();return}let Ae=wc(y,F.key);Ae!==null&&(F.preventDefault(),h&&z(!1),b(Ae),a(`仅本地 UI：成员栏宽度 ${Ae}px（方向键可调，Home/End 到边界，双击或 Enter 复位；不写入偏好设置）。`))}function G(F){let Ae=I.current,gn=Ae!==null&&document.activeElement===Ae,Yr=gn?Ae.selectionStart:r.length,Zr=gn?Ae.selectionEnd:r.length,Vn=li(r,F,Yr,Zr);Vn.value!==r&&(H.current=Vn.caret,l(Vn.value))}function De(){if(u){s(null),a("已移除草稿中的示例附件（未读取或删除任何真实文件）。");return}s(ms),a(`仅预览：已添加示例附件「${ms}」到草稿，未读取真实文件，也不会真的上传。`)}function ea(){let{sent:F,result:Ae}=Lc(d,{pick:t,text:r,attach:u});if(!Ae.ok){a(`仅本地 UI 预览：${Ae.reason??"先写一条消息，或点回形针添加示例附件。"}`),I.current?.focus();return}p(F),l(""),s(null),o("all"),a("仅本地 UI 预览：消息已显示在本页消息区，不会发送到真实群聊，也不代表成员已收到或已接活。"),I.current?.focus()}function Xt(F){F.key==="Enter"&&!F.shiftKey&&!F.nativeEvent.isComposing&&(F.preventDefault(),ea())}function Da(){p([]),l(""),s(null),o("all"),a("已恢复为离线示例消息（仅本页），不会影响任何真实群聊记录。")}function re(F){a(`仅预览：「${F.name}」是虚构示例附件（${F.meta}），不会打开或下载真实文件，也不代表已交付。`)}return(0,_.jsxs)("div",{className:"ui02 ui02-group","data-ui02-page":"group","data-ui02-dark":String(e.dark),"data-ui02-glow":e.glow?"on":"off","data-ui02-group-pick":t,"data-ui02-group-filter":i,"data-ui02-group-side":h?"collapsed":"expanded",children:[(0,_.jsxs)(ui,{active:"group",children:[(0,_.jsxs)("span",{className:"ui02-project-pill",title:"示例项目，不读取真实项目数据",children:[(0,_.jsx)(oa,{size:14,"aria-hidden":"true"}),(0,_.jsxs)("span",{children:[(0,_.jsx)("small",{children:"示例项目"}),(0,_.jsx)("b",{children:"青柚气泡水上新"})]})]}),(0,_.jsxs)("span",{className:"ui02-offline-tag",children:[(0,_.jsx)(la,{size:13,"aria-hidden":"true"}),"仅本地 UI · 示例消息"]})]}),(0,_.jsx)("section",{className:"ui02-group-card","aria-label":"团队沟通（离线示例，仅本地 UI）",children:(0,_.jsxs)("div",{className:`ui02-group-layout${h?" is-collapsed":""}${N?" is-dragging":""}`,style:{"--ui02-group-side":`${A}px`},"data-ui02-group-side-width":A,children:[(0,_.jsxs)("aside",{className:"ui02-channels","aria-label":"成员与频道（示例）",children:[(0,_.jsxs)("div",{className:"ui02-channels-head",children:[(0,_.jsxs)("div",{className:"ui02-channels-title",children:[(0,_.jsx)("b",{children:"成员与频道"}),(0,_.jsx)("small",{children:"8 位成员 · 示例团队"})]}),(0,_.jsx)("button",{type:"button",className:"ui02-icon-btn",onClick:he,"aria-expanded":!h,"aria-label":h?"展开成员栏":"收起成员栏",title:h?"展开成员栏":"收起成员栏",children:h?(0,_.jsx)(ht,{size:16,"aria-hidden":"true"}):(0,_.jsx)(gt,{size:16,"aria-hidden":"true"})})]}),(0,_.jsx)("div",{className:"ui02-channel-list",role:"navigation","aria-label":"选择沟通频道",children:fo.map(F=>{let Ae=F.id===t;return(0,_.jsxs)("button",{type:"button",className:`ui02-channel${Ae?" is-active":""}${h?" is-compact":""}`,"aria-pressed":Ae,"aria-label":`${F.label}：${F.sub}`,title:`${F.label} · ${F.sub}`,onClick:()=>Y(F.id),"data-ui02-channel":F.id,children:[F.avatar==="group"?(0,_.jsx)("span",{className:"ui02-group-ava",children:(0,_.jsx)(at,{size:17,"aria-hidden":"true"})}):(0,_.jsx)(ra,{person:F.avatar,size:34}),h?null:(0,_.jsxs)("span",{className:"ui02-channel-copy",children:[(0,_.jsx)("b",{children:F.label}),(0,_.jsx)("small",{children:F.sub})]}),!h&&F.id==="group"?(0,_.jsx)("span",{className:"ui02-channel-count","aria-label":"8 位示例成员",children:"8"}):null]},F.id)})}),(0,_.jsxs)("div",{className:"ui02-channels-foot",children:[(0,_.jsx)(ke,{size:13,"aria-hidden":"true"}),(0,_.jsx)("span",{children:h?"已收起为头像列；仍可点选成员频道。":"成员、消息与附件均为离线示例；发送只追加到本页。"}),h?null:(0,_.jsx)("small",{children:"拖动右缘可调宽 / 双击复位"})]}),(0,_.jsx)("div",{className:"ui02-channels-resizer",role:"separator","aria-orientation":"vertical","aria-label":"拖动或用方向键调整成员栏宽度（仅本地 UI）","aria-valuemin":fr,"aria-valuemax":mr,"aria-valuenow":A,tabIndex:0,title:"拖动调宽，方向键微调，双击或 Enter 复位",onPointerDown:de,onPointerMove:j,onPointerUp:Ne,onPointerCancel:Ne,onDoubleClick:C,onKeyDown:q,children:(0,_.jsx)("span",{className:"ui02-resizer-grip","aria-hidden":"true"})})]}),(0,_.jsxs)("section",{className:"ui02-chat","aria-label":"群聊消息与本地输入",children:[(0,_.jsxs)("div",{className:"ui02-chat-head",children:[(0,_.jsxs)("div",{className:"ui02-chat-title",children:[Te.avatar==="group"?(0,_.jsx)("span",{className:"ui02-group-ava is-large",children:(0,_.jsx)(at,{size:19,"aria-hidden":"true"})}):(0,_.jsx)(ra,{person:Te.avatar,size:38}),(0,_.jsxs)("div",{children:[(0,_.jsxs)("div",{className:"ui02-chat-name",children:[(0,_.jsx)("b",{children:Te.label}),(0,_.jsx)("span",{className:"ui02-tag",children:"示例记录"})]}),(0,_.jsx)("small",{children:t==="group"?"青柚气泡水上新 · 8 位示例成员":`青柚气泡水上新 · 与 ${Te.sub.split(" · ")[0]??"成员"} 的交接记录（示例）`})]})]}),(0,_.jsxs)("div",{className:"ui02-chat-tools",role:"group","aria-label":"消息筛选与交接流程",children:[(0,_.jsx)("button",{type:"button",className:`ui02-chipbtn${i==="all"?" is-active":""}`,"aria-pressed":i==="all",onClick:()=>o("all"),children:"全部消息"}),(0,_.jsx)("button",{type:"button",className:`ui02-chipbtn${i==="mentions"?" is-active":""}`,"aria-pressed":i==="mentions",onClick:()=>o("mentions"),children:"@我"}),(0,_.jsxs)("button",{type:"button",className:`ui02-chipbtn${f?" is-active":""}`,"aria-pressed":f,onClick:()=>E(F=>!F),children:[(0,_.jsx)(Xi,{size:13,"aria-hidden":"true"}),"交接流程"]}),(0,_.jsx)("button",{type:"button",className:"ui02-icon-btn",onClick:Da,"aria-label":"恢复离线示例消息",title:"恢复离线示例消息",children:(0,_.jsx)(Ee,{size:15,"aria-hidden":"true"})})]})]}),f?(0,_.jsxs)("div",{className:"ui02-flow-strip",role:"note","aria-label":"演示流程（离线示例，不代表已执行）",children:[(0,_.jsx)("b",{children:"演示流程 · 示例，不代表已执行"}),(0,_.jsx)("ol",{children:dc.map((F,Ae)=>(0,_.jsxs)("li",{children:[(0,_.jsx)("i",{children:Ae+1}),(0,_.jsx)("span",{children:F})]},F))})]}):null,(0,_.jsx)("div",{className:"ui02-feed",ref:T,role:"log","aria-live":"polite","aria-label":"示例交接消息","data-ui02-message-count":L.length,children:L.length===0?(0,_.jsxs)("div",{className:"ui02-feed-empty",children:[(0,_.jsx)(Vi,{size:22,"aria-hidden":"true"}),(0,_.jsx)("b",{children:"当前筛选下没有交接消息"}),(0,_.jsx)("p",{children:"切换到「全部消息」或选择其他成员频道查看离线示例；这里不会请求真实消息记录。"})]}):L.map(F=>{let Ae=Ic(F);return(0,_.jsxs)("article",{className:`ui02-msg${F.from==="me"?" is-mine":""}`,"data-ui02-message-id":F.id,children:[(0,_.jsx)(ra,{person:F.from==="group"?"lead":F.from,size:36}),(0,_.jsxs)("div",{className:"ui02-msg-body",children:[(0,_.jsxs)("div",{className:"ui02-msg-head",children:[(0,_.jsxs)("span",{className:"ui02-route","aria-label":`${Ae.fromRole}交给${Ae.toRole}（示例交接方向）`,children:[(0,_.jsx)("b",{children:Ae.fromRole}),Ae.fromName?(0,_.jsx)("small",{children:Ae.fromName}):null,(0,_.jsx)(bn,{size:12,"aria-hidden":"true"}),(0,_.jsx)("b",{className:"ui02-route-to",children:Ae.toRole}),Ae.toName?(0,_.jsx)("small",{children:Ae.toName}):null]}),(0,_.jsx)("time",{children:F.time})]}),(0,_.jsx)("p",{className:"ui02-bubble",children:F.text}),F.file?(0,_.jsxs)("button",{type:"button",className:"ui02-file",onClick:()=>re(F.file),"aria-label":`查看示例附件「${F.file.name}」（不会打开真实文件）`,children:[(0,_.jsx)(ga,{size:15,"aria-hidden":"true"}),(0,_.jsxs)("span",{children:[(0,_.jsx)("b",{children:F.file.name}),(0,_.jsx)("small",{children:F.file.meta})]}),(0,_.jsx)(Tn,{size:13,"aria-hidden":"true"})]}):null]})]},F.id)})}),(0,_.jsxs)("div",{className:"ui02-dock",children:[(0,_.jsxs)("div",{className:"ui02-composer",children:[(0,_.jsxs)("div",{className:"ui02-composer-head",children:[(0,_.jsxs)("span",{className:"ui02-sendto",children:["发送到 ",(0,_.jsx)("b",{children:P})]}),(0,_.jsx)("div",{className:"ui02-mentions","aria-label":"插入 @ 岗位",children:fs.map(F=>(0,_.jsx)("button",{type:"button",className:"ui02-mention",onClick:()=>G(F.mention),"aria-label":`插入 ${F.label} 提及`,children:F.label},F.label))})]}),(0,_.jsxs)("div",{className:"ui02-composer-row",children:[(0,_.jsx)("button",{type:"button",className:`ui02-attach-btn${u?" is-on":""}`,onClick:De,"aria-label":u?"移除示例附件":"添加示例附件（不会读取真实文件）","aria-pressed":!!u,title:"添加或移除示例附件（不读取真实文件）",children:(0,_.jsx)(Tn,{size:17,"aria-hidden":"true"})}),(0,_.jsx)("textarea",{ref:I,rows:1,value:r,onChange:F=>l(F.target.value),onKeyDown:Xt,placeholder:"说点什么，@ 成员交办任务…（仅本地 UI 预览）","aria-label":"群聊输入框（仅本地 UI，不发送真实消息）","data-ui02-group-draft":r.length}),(0,_.jsxs)("button",{type:"button",className:"ui02-send-btn",onClick:ea,"aria-label":"发送到本地预览消息区（不会发送真实消息）",children:[(0,_.jsx)(Oi,{size:15,"aria-hidden":"true"}),(0,_.jsx)("span",{children:"发送"})]})]}),u?(0,_.jsxs)("div",{className:"ui02-draft-attach",children:[(0,_.jsxs)("span",{className:"ui02-attach-chip",children:[(0,_.jsx)(Tn,{size:13,"aria-hidden":"true"}),(0,_.jsx)("span",{children:u}),(0,_.jsx)("small",{children:"示例附件 · 未上传"})]}),(0,_.jsx)("button",{type:"button",className:"ui02-mini-icon",onClick:()=>s(null),"aria-label":"移除草稿附件",children:(0,_.jsx)(We,{size:13,"aria-hidden":"true"})})]}):null]}),(0,_.jsxs)("p",{className:"ui02-group-note",children:[(0,_.jsx)(ke,{size:13,"aria-hidden":"true"}),(0,_.jsx)("span",{children:"仅本地 UI 预览：输入、@ 提及、附件与发送只作用于本页；不写库、不发送真实消息、不通知成员，也不代表已接活。"})]})]})]})]})})]})}var xo=require("react");var U=require("react/jsx-runtime");function ci({page:e,appearance:a,children:t}){return(0,U.jsx)("div",{className:`ui02 ui02-library-page ui02-${e}-page`,"data-ui02-page":e,"data-ui02-dark":String(a.dark),"data-ui02-glow":a.glow?"on":"off",children:(0,U.jsx)("div",{className:"ui02-library",children:t})})}function pi({eyebrow:e,title:a,lede:t,action:n,footNote:i,children:o}){return(0,U.jsxs)("section",{className:"ui02-list-card",children:[(0,U.jsxs)("div",{className:"ui02-list-head",children:[(0,U.jsxs)("div",{children:[(0,U.jsx)("span",{className:"ui02-eyebrow",children:e}),(0,U.jsx)("h2",{children:a}),(0,U.jsx)("p",{children:t})]}),n?(0,U.jsx)("div",{className:"ui02-list-action",children:n}):null]}),o,i?(0,U.jsxs)("p",{className:"ui02-list-foot",children:[(0,U.jsx)(ke,{size:13,"aria-hidden":"true"}),(0,U.jsx)("span",{children:i})]}):null]})}function fi({heading:e,label:a,children:t}){return(0,U.jsxs)("aside",{className:"ui02-detail-card","aria-label":a??e,children:[(0,U.jsx)("h3",{children:e}),t]})}function mi({id:e,selected:a,leading:t,title:n,subtitle:i,status:o,tone:r="neutral",onSelect:l}){return(0,U.jsxs)("button",{type:"button",className:`ui02-row${a?" is-selected":""}`,"aria-pressed":a,"data-ui02-row":e,onClick:l,children:[(0,U.jsx)("span",{className:"ui02-row-lead",children:t}),(0,U.jsxs)("span",{className:"ui02-row-copy",children:[(0,U.jsx)("b",{children:n}),(0,U.jsx)("small",{children:i})]}),o?(0,U.jsx)(wt,{tone:r,children:o}):null,(0,U.jsx)(ze,{size:16,className:"ui02-row-arrow","aria-hidden":"true"})]})}function Oc({appearance:e,notify:a}){let[t,n]=(0,xo.useState)("lead"),i=sn(rr,t),o=i.relatedPresetIds.map(r=>sn(mo,r).name);return(0,U.jsxs)(ci,{page:"team",appearance:e,children:[(0,U.jsx)(pi,{eyebrow:"示例团队 · 青柚气泡水上新",title:"团队成员",lede:`共 ${rr.length} 位虚构成员，用于展示岗位职责与协作关系。`,action:(0,U.jsxs)("button",{type:"button",className:"ui02-btn ui02-btn-soft",onClick:()=>a("仅预览：不会邀请成员、创建会话或修改真实团队。"),"aria-label":"邀请成员（仅预览）",children:[(0,U.jsx)(qe,{size:15,"aria-hidden":"true"}),"邀请成员（预览）"]}),footNote:"成员为虚构示例，不显示在线人数或真实运行状态；实际成员以运行会话为准。",children:(0,U.jsx)("div",{className:"ui02-row-list",role:"group","aria-label":"团队成员列表（示例）",children:rr.map(r=>(0,U.jsx)(mi,{id:r.id,selected:r.id===i.id,onSelect:()=>n(r.id),leading:(0,U.jsx)(ra,{person:r.avatar,size:40}),title:r.role,subtitle:`${r.name} · ${r.sub}`},r.id))})}),(0,U.jsxs)(fi,{heading:"岗位资料",label:"成员详情",children:[(0,U.jsx)("div",{className:"ui02-detail-status",children:(0,U.jsx)(wt,{tone:"neutral",children:"示例成员 · 未启动"})}),(0,U.jsx)(On,{rows:[{label:"当前选择",value:(0,U.jsxs)("b",{children:[i.role," · ",i.name]})},{label:"说明",value:i.duty},{label:"工作范围",value:"按项目分配，可跨团队协作（示例）"},{label:"关联预设",value:o.length?o.join("、"):"暂无关联预设"}]}),(0,U.jsxs)("div",{className:"ui02-detail-block",children:[(0,U.jsx)("h4",{children:"职责要点"}),(0,U.jsx)("ul",{className:"ui02-bullets",children:i.responsibilities.map(r=>(0,U.jsx)("li",{children:r},r))})]}),(0,U.jsxs)("div",{className:"ui02-detail-actions",children:[(0,U.jsx)("button",{type:"button",className:"ui02-btn ui02-btn-primary",onClick:()=>a(`仅预览：不会派出任务、创建会话或启动成员「${i.role}」；当前团队为虚构示例。`),children:"@ 派活（预览）"}),(0,U.jsxs)(Ea,{pageId:"group",className:"ui02-btn",title:"打开团队沟通（离线示例）",children:[(0,U.jsx)(ua,{size:14,"aria-hidden":"true"}),"团队沟通"]})]}),(0,U.jsx)($t,{children:uc})]})]})}function Fc({appearance:e,notify:a}){let[t,n]=(0,xo.useState)("ops"),i=sn(mo,t);return(0,U.jsxs)(ci,{page:"roles",appearance:e,children:[(0,U.jsx)(pi,{eyebrow:"可复用工作方法",title:"岗位模板",lede:`预设决定如何执行，派活时再选择项目；共 ${mo.length} 个示例模板。`,action:(0,U.jsxs)("button",{type:"button",className:"ui02-btn ui02-btn-soft",onClick:()=>a("仅预览：不会新建岗位预设、创建成员或启动会话。"),"aria-label":"新建岗位预设（仅预览）",children:[(0,U.jsx)(qe,{size:15,"aria-hidden":"true"}),"新建岗位（预览）"]}),footNote:"共享岗位只引用同一份预设配置，不复制；以上模板均为离线示例。",children:(0,U.jsx)("div",{className:"ui02-row-list",role:"group","aria-label":"岗位预设模板列表（示例）",children:mo.map(o=>(0,U.jsx)(mi,{id:o.id,selected:o.id===i.id,onSelect:()=>n(o.id),leading:(0,U.jsx)(ra,{person:o.avatar,size:40}),title:o.name,subtitle:o.summary},o.id))})}),(0,U.jsxs)(fi,{heading:"岗位资料",label:"岗位预设详情",children:[(0,U.jsx)("div",{className:"ui02-detail-status",children:(0,U.jsx)(wt,{tone:"neutral",children:"示例模板 · 未启用"})}),(0,U.jsx)(On,{rows:[{label:"当前选择",value:(0,U.jsx)("b",{children:i.name})},{label:"说明",value:i.summary},{label:"工作范围",value:"按项目分配，可跨团队协作（示例）"},{label:"交付物",value:i.deliverables.join("、")}]}),(0,U.jsxs)("div",{className:"ui02-detail-block",children:[(0,U.jsx)("h4",{children:"职责要点"}),(0,U.jsx)("ul",{className:"ui02-bullets",children:i.duties.map(o=>(0,U.jsx)("li",{children:o},o))})]}),(0,U.jsx)("div",{className:"ui02-detail-actions",children:(0,U.jsxs)("button",{type:"button",className:"ui02-btn ui02-btn-primary",onClick:()=>a(`仅预览：不会使用预设「${i.name}」创建成员、预设或运行会话；派活时再选择项目。`),children:[(0,U.jsx)(ye,{size:14,"aria-hidden":"true"}),"使用此预设（预览）"]})}),(0,U.jsx)($t,{children:cc})]})]})}function Uc({appearance:e,scope:a,notify:t}){let[n,i]=(0,xo.useState)("qingyou"),o=sn(gs,n),r=a.workspaceLabel?`${a.workspaceLabel}（示例）`:"尚未选择示例工作区";return(0,U.jsxs)(ci,{page:"projects",appearance:e,children:[(0,U.jsx)(pi,{eyebrow:"项目空间",title:"在做的项目",lede:`按项目组织任务、对话和参考资料；当前示例空间：${a.spaceLabel}。`,action:(0,U.jsxs)("button",{type:"button",className:"ui02-btn ui02-btn-soft",onClick:()=>t("仅预览：不会创建、归档或修改真实项目，也不会关联真实目录。"),"aria-label":"新建项目（仅预览）",children:[(0,U.jsx)(qe,{size:15,"aria-hidden":"true"}),"新建项目（预览）"]}),footNote:"项目只保存交付范围与关联示例；当前不会读取或写入真实项目数据。",children:(0,U.jsx)("div",{className:"ui02-row-list",role:"group","aria-label":"项目列表（示例）",children:gs.map(l=>(0,U.jsx)(mi,{id:l.id,selected:l.id===o.id,onSelect:()=>i(l.id),leading:(0,U.jsx)("span",{className:"ui02-row-ico",children:(0,U.jsx)(oa,{size:19,"aria-hidden":"true"})}),title:l.name,subtitle:l.subtitle,status:l.statusLabel,tone:vs[l.status]??"neutral"},l.id))})}),(0,U.jsxs)(fi,{heading:"项目详情",label:"项目详情",children:[(0,U.jsx)("div",{className:"ui02-detail-status",children:(0,U.jsxs)(wt,{tone:vs[o.status]??"neutral",children:[o.statusLabel," · 示例项目"]})}),(0,U.jsx)(On,{rows:[{label:"当前选择",value:(0,U.jsx)("b",{children:o.name})},{label:"说明",value:o.description},{label:"当前示例空间",value:a.spaceLabel},{label:"关联工作区",value:r},{label:"下一步（示例）",value:o.nextStep},{label:"关联任务",value:o.relatedTaskIds.length?`${o.relatedTaskIds.length} 项示例任务`:"暂无关联任务"},{label:"参考资料",value:o.materials.join("、")}]}),(0,U.jsxs)("div",{className:"ui02-detail-actions",children:[(0,U.jsx)("button",{type:"button",className:"ui02-btn ui02-btn-primary",onClick:()=>t(`仅预览：不会修改项目「${o.name}」、归档状态或真实工作区关联。`),children:"编辑项目（预览）"}),(0,U.jsxs)(Ea,{pageId:"tasks",className:"ui02-btn",title:"查看我的任务（离线示例）",children:[(0,U.jsx)(Yn,{size:14,"aria-hidden":"true"}),"我的任务"]}),(0,U.jsxs)(Ea,{pageId:"group",className:"ui02-btn",title:"打开项目群聊（离线示例）",children:[(0,U.jsx)(ua,{size:14,"aria-hidden":"true"}),"项目群聊"]})]}),(0,U.jsx)($t,{children:"项目只跟踪交付范围；岗位预设不是项目成员。示例工作区仅用于布局演示，不读取真实目录。"})]})]})}function _c({appearance:e,notify:a}){let[t,n]=(0,xo.useState)("task-poster"),i=sn(dr,t);return(0,U.jsxs)(ci,{page:"tasks",appearance:e,children:[(0,U.jsx)(pi,{eyebrow:"任务中心 · 示例",title:hs,lede:`${mc} 共 ${dr.length} 个示例任务，均不会真实执行。`,action:(0,U.jsx)(wt,{tone:"neutral",children:"全部任务 · 示例"}),footNote:"任务状态、交接方向与阶段进度均为离线示例，不代表真实运行或回执。",children:(0,U.jsx)("div",{className:"ui02-row-list",role:"group","aria-label":"任务列表（示例）",children:dr.map(o=>(0,U.jsx)(mi,{id:o.id,selected:o.id===i.id,onSelect:()=>n(o.id),leading:(0,U.jsx)("span",{className:"ui02-row-ico",children:(0,U.jsx)(Yn,{size:19,"aria-hidden":"true"})}),title:o.title,subtitle:`${o.routeFrom} → ${o.routeTo}`,status:o.statusLabel,tone:bs[o.status]??"neutral"},o.id))})}),(0,U.jsxs)(fi,{heading:"当前进度",label:"任务进度详情",children:[(0,U.jsx)("div",{className:"ui02-detail-status",children:(0,U.jsxs)(wt,{tone:bs[i.status]??"neutral",children:[i.statusLabel," · 示例任务"]})}),(0,U.jsx)(On,{rows:[{label:"当前选择",value:(0,U.jsx)("b",{children:i.title})},{label:"所属项目",value:hs},{label:"交接方向",value:`${i.routeFrom} → ${i.routeTo}`},{label:"当前状态",value:i.statusLabel},{label:"说明",value:i.summary}]}),(0,U.jsxs)("div",{className:"ui02-detail-block",children:[(0,U.jsx)("h4",{children:"阶段进度（示例）"}),(0,U.jsx)("ol",{className:"ui02-steps",children:i.steps.map((o,r)=>(0,U.jsxs)("li",{className:`is-${o.state}`,children:[(0,U.jsx)("i",{children:o.state==="done"?(0,U.jsx)(Ce,{size:12,"aria-hidden":"true"}):r+1}),(0,U.jsx)("span",{children:o.label}),(0,U.jsx)("small",{children:o.state==="done"?"已完成（示例）":o.state==="active"?"当前阶段（示例）":"未开始（示例）"})]},o.label))})]}),(0,U.jsxs)("div",{className:"ui02-detail-actions",children:[(0,U.jsx)("button",{type:"button",className:"ui02-btn ui02-btn-primary",onClick:()=>a(`仅预览：不会修改任务「${i.title}」的状态、阶段或负责人，也不会通知任何成员。`),children:"更新任务状态（预览）"}),(0,U.jsxs)(Ea,{pageId:"review",className:"ui02-btn",title:"查看待我审核（离线示例）",onClick:()=>a("仅预览：正在前往「待我审核」查看示例稿件，不改变真实审核状态。"),children:[(0,U.jsx)(Bt,{size:14,"aria-hidden":"true"}),"查看待我审核"]})]}),(0,U.jsxs)($t,{children:[i.note," 所有阶段仅为示例，不会创建真实运行记录或回执。"]})]})]})}var qc=require("react");var Be=require("react/jsx-runtime");function $c({appearance:e,notify:a}){let[t,n]=(0,qc.useState)("copy-2"),i=sn(ur,t);return(0,Be.jsxs)(ci,{page:"review",appearance:e,children:[(0,Be.jsxs)(pi,{eyebrow:"业务复核 · 青柚气泡水上新",title:"内容审核",lede:gc,action:(0,Be.jsxs)(wt,{tone:"warn",children:[ur.length," 项待复核 · 示例"]}),footNote:"业务审核只针对内容成果，区别于工具权限审批；示例稿件与审核意见均为虚构数据。",children:[(0,Be.jsxs)("div",{className:"ui02-review-passage","aria-label":"当前稿件摘录（示例）",children:[(0,Be.jsxs)("div",{className:"ui02-review-passage-head",children:[(0,Be.jsxs)("span",{className:"ui02-tag",children:[i.kind," · ",i.version]}),(0,Be.jsxs)("small",{children:["来源：",i.source]})]}),(0,Be.jsxs)("p",{children:["“",i.excerptBefore,(0,Be.jsx)("mark",{children:i.flagged}),i.excerptAfter,"”"]}),(0,Be.jsx)("small",{className:"ui02-review-passage-note",children:"划线处为示例规则提示的待核实表述，是否修改由人工判断。"})]}),(0,Be.jsx)("div",{className:"ui02-row-list",role:"group","aria-label":"待我审核的示例稿件",children:ur.map(o=>(0,Be.jsx)(mi,{id:o.id,selected:o.id===i.id,onSelect:()=>n(o.id),leading:(0,Be.jsx)(ra,{person:o.avatar,size:38}),title:`${o.title} · ${o.version}`,subtitle:`${o.fromRole} · ${o.statusLabel}`,status:o.id===i.id?"当前查看":o.statusLabel,tone:o.id===i.id?"accent":"warn"},o.id))})]}),(0,Be.jsxs)(fi,{heading:"审核意见",label:"当前审核稿件意见",children:[(0,Be.jsx)("div",{className:"ui02-detail-status",children:(0,Be.jsxs)(wt,{tone:"warn",children:[i.statusLabel," · 业务审核"]})}),(0,Be.jsx)(On,{rows:[{label:"当前选择",value:(0,Be.jsxs)("b",{children:[i.title," · ",i.version]})},{label:"送审岗位",value:i.fromRole},{label:"来源",value:i.source}]}),(0,Be.jsxs)("div",{className:"ui02-detail-block",children:[(0,Be.jsx)("h4",{children:"问题说明"}),(0,Be.jsx)("p",{className:"ui02-review-note",children:i.note})]}),(0,Be.jsxs)("div",{className:"ui02-detail-block",children:[(0,Be.jsx)("h4",{children:"修改建议"}),(0,Be.jsx)("p",{className:"ui02-review-suggestion",children:i.suggestion})]}),(0,Be.jsxs)("div",{className:"ui02-detail-block",children:[(0,Be.jsx)("h4",{children:"流转记录（示例）"}),(0,Be.jsx)("ol",{className:"ui02-history",children:i.history.map(o=>(0,Be.jsx)("li",{children:o},o))})]}),(0,Be.jsxs)("div",{className:"ui02-detail-actions",children:[(0,Be.jsxs)("button",{type:"button",className:"ui02-btn ui02-btn-danger",onClick:()=>a(`仅预览：仅记录对「${i.title}」的退回修改意见（示例），不会写回原稿、通知成员或改变真实审核状态。`),children:[(0,Be.jsx)(En,{size:14,"aria-hidden":"true"}),"退回修改"]}),(0,Be.jsxs)("button",{type:"button",className:"ui02-btn ui02-btn-primary",onClick:()=>a(`仅预览：「${i.title}」不会真正通过或存档，也未写入任何审核记录。`),children:[(0,Be.jsx)(Ce,{size:15,"aria-hidden":"true"}),"通过并存档"]})]}),(0,Be.jsx)($t,{children:hc})]})]})}var ys=require("react");var W=require("react/jsx-runtime"),yr=[{id:"lead",person:"lead",label:"AI总管",sub:"乔木 · 总指挥台",mention:"AI总管",x:50,y:30},{id:"product",person:"product",label:"产品营销策划专家",sub:"林夏 · 卖点与场景",mention:"产品营销策划专家",x:26,y:44},{id:"designer",person:"designer",label:"视觉设计",sub:"小满 · 主视觉",mention:"视觉设计",x:62,y:43},{id:"writer",person:"writer",label:"内容创作",sub:"阿言 · 文案与脚本",mention:"内容创作",x:41,y:50},{id:"commerce",person:"commerce",label:"电商转化",sub:"陆川 · 详情页",mention:"电商转化",x:76,y:52},{id:"sales",person:"sales",label:"私域销售",sub:"苏禾 · 社群问答",mention:"私域销售",x:26,y:63},{id:"reviewer",person:"reviewer",label:"内容合规审核",sub:"方舟 · 事实与用语",mention:"内容合规审核",x:63,y:64},{id:"me",person:"me",label:"我的工位",sub:"汇总与确认",mention:"我",x:47,y:74}],p0=[.2,.4,.6,.8],f0=p0.flatMap(e=>[`${ba(0,e).x.toFixed(1)},${ba(0,e).y.toFixed(1)} ${ba(1,e).x.toFixed(1)},${ba(1,e).y.toFixed(1)}`,`${ba(e,0).x.toFixed(1)},${ba(e,0).y.toFixed(1)} ${ba(e,1).x.toFixed(1)},${ba(e,1).y.toFixed(1)}`]),m0=[ba(.2,.46),ba(.58,.46),ba(.58,.8),ba(.2,.8)].map(e=>`${e.x.toFixed(1)},${e.y.toFixed(1)}`).join(" "),g0=[ba(.46,.2),ba(.84,.2),ba(.84,.54),ba(.46,.54)].map(e=>`${e.x.toFixed(1)},${e.y.toFixed(1)}`).join(" ");function ba(e,a){return{x:480+(e-a)*380,y:300+(e+a-1)*186}}function Fn({x:e,y:a,tone:t}){return(0,W.jsxs)("g",{className:`ui02-iso-desk is-${t}`,transform:`translate(${e} ${a})`,children:[(0,W.jsx)("ellipse",{cx:"0",cy:"34",rx:"64",ry:"18",className:"ui02-iso-desk-shadow"}),(0,W.jsx)("polygon",{points:"-60,0 0,30 0,41 -60,11",className:"ui02-iso-desk-side"}),(0,W.jsx)("polygon",{points:"0,30 60,0 60,11 0,41",className:"ui02-iso-desk-side is-dark"}),(0,W.jsx)("polygon",{points:"0,-30 60,0 0,30 -60,0",className:"ui02-iso-desk-top"}),(0,W.jsx)("polygon",{points:"-22,-18 2,-6 26,-18 2,-30",className:"ui02-iso-screen"}),(0,W.jsx)("polygon",{points:"-12,-15 2,-8 16,-15 2,-22",className:"ui02-iso-key"}),(0,W.jsx)("ellipse",{cx:"38",cy:"6",rx:"7",ry:"4",className:"ui02-iso-mug"})]})}function ws({x:e,y:a,scale:t=1}){return(0,W.jsxs)("g",{className:"ui02-iso-plant",transform:`translate(${e} ${a}) scale(${t})`,children:[(0,W.jsx)("ellipse",{cx:"0",cy:"22",rx:"26",ry:"9",className:"ui02-iso-plant-shadow"}),(0,W.jsx)("polygon",{points:"-14,-4 14,-4 10,24 -10,24",className:"ui02-iso-pot"}),(0,W.jsx)("ellipse",{cx:"0",cy:"-4",rx:"15",ry:"5",className:"ui02-iso-pot-rim"}),(0,W.jsx)("path",{d:"M0 -8 C-6 -28 -24 -30 -28 -18 C-18 -12 -8 -6 0 -8 Z",className:"ui02-iso-leaf"}),(0,W.jsx)("path",{d:"M0 -8 C6 -34 26 -36 30 -20 C20 -12 8 -6 0 -8 Z",className:"ui02-iso-leaf"}),(0,W.jsx)("path",{d:"M0 -8 C-2 -32 4 -52 12 -48 C16 -34 10 -16 0 -8 Z",className:"ui02-iso-leaf is-deep"})]})}function Hc({appearance:e,draft:a,setDraft:t,notify:n}){let[i,o]=(0,ys.useState)("scene"),[r,l]=(0,ys.useState)("lead"),u=yr.find(d=>d.id===r)??yr[0];function s(){let d=li(a,u.mention);d.value!==a&&(t(d.value),n(`仅预览：已把 @${u.mention} 填入共享草稿（未发送，也不会启动 3D 工位、成员或会话）。`))}return(0,W.jsxs)("div",{className:"ui02 ui02-space","data-ui02-page":"space","data-ui02-dark":String(e.dark),"data-ui02-glow":e.glow?"on":"off",children:[(0,W.jsxs)(ui,{active:"space",children:[(0,W.jsxs)("div",{className:"ui02-segment",role:"group","aria-label":"空间展示方式",children:[(0,W.jsx)("button",{type:"button",className:i==="scene"?"is-active":"","aria-pressed":i==="scene",onClick:()=>o("scene"),children:"示例场景"}),(0,W.jsx)("button",{type:"button",className:i==="list"?"is-active":"","aria-pressed":i==="list",onClick:()=>o("list"),children:"工位列表"})]}),(0,W.jsxs)("span",{className:"ui02-offline-tag",children:[(0,W.jsx)(la,{size:13,"aria-hidden":"true"}),"离线占位"]})]}),i==="scene"?(0,W.jsx)("section",{className:"ui02-diorama-card","aria-label":"3D 空间示例场景（离线占位）",children:(0,W.jsx)("div",{className:"ui02-diorama-wrap",children:(0,W.jsxs)("div",{className:"ui02-diorama","data-ui02-scene":"sample",role:"group","aria-label":"内容工作室 3D 空间示例场景：等距平台、工位、绿植与八个岗位占位（离线示例）",children:[(0,W.jsx)("span",{className:"ui02-scene-sun","aria-hidden":"true"}),(0,W.jsx)("span",{className:"ui02-cloud is-one","aria-hidden":"true"}),(0,W.jsx)("span",{className:"ui02-cloud is-two","aria-hidden":"true"}),(0,W.jsxs)("div",{className:"ui02-scene-head",children:[(0,W.jsxs)("span",{className:"ui02-scene-chip",children:[(0,W.jsx)(Fi,{size:14,"aria-hidden":"true"}),"3D 空间 · 工位示意"]}),(0,W.jsxs)("span",{className:"ui02-offline-tag",children:[(0,W.jsx)(la,{size:13,"aria-hidden":"true"}),"示例场景 · 无真实 3D 引擎"]})]}),(0,W.jsxs)("svg",{className:"ui02-iso",viewBox:"0 0 960 560","aria-hidden":"true",focusable:"false",children:[(0,W.jsx)("ellipse",{cx:"480",cy:"524",rx:"350",ry:"20",className:"ui02-iso-shadow"}),(0,W.jsx)("polygon",{points:"100,300 480,486 480,508 100,322",className:"ui02-iso-side-left"}),(0,W.jsx)("polygon",{points:"860,300 480,486 480,508 860,322",className:"ui02-iso-side-right"}),(0,W.jsx)("polygon",{points:"480,114 860,300 480,486 100,300",className:"ui02-iso-top"}),f0.map((d,p)=>(0,W.jsx)("polyline",{points:d,className:"ui02-iso-tile"},p)),(0,W.jsx)("polygon",{points:"480,132 830,300 480,469 130,300",className:"ui02-iso-border"}),(0,W.jsx)("polygon",{points:m0,className:"ui02-iso-rug is-a"}),(0,W.jsx)("polygon",{points:g0,className:"ui02-iso-rug is-b"}),(0,W.jsx)("ellipse",{cx:"470",cy:"390",rx:"134",ry:"44",className:"ui02-iso-rug is-c"}),(0,W.jsx)("ellipse",{cx:"480",cy:"188",rx:"112",ry:"46",className:"ui02-iso-dais-ring"}),(0,W.jsx)("ellipse",{cx:"480",cy:"182",rx:"88",ry:"35",className:"ui02-iso-dais"}),(0,W.jsx)("ellipse",{cx:"480",cy:"178",rx:"60",ry:"23",className:"ui02-iso-dais-inner"}),(0,W.jsx)(Fn,{x:250,y:228,tone:"teal"}),(0,W.jsx)(Fn,{x:445,y:300,tone:"cool"}),(0,W.jsx)(Fn,{x:595,y:224,tone:"warm"}),(0,W.jsx)(Fn,{x:730,y:272,tone:"warm"}),(0,W.jsx)(Fn,{x:250,y:334,tone:"teal"}),(0,W.jsx)(Fn,{x:604,y:342,tone:"cool"}),(0,W.jsx)(Fn,{x:452,y:402,tone:"warm"}),(0,W.jsx)(ws,{x:156,y:326}),(0,W.jsx)(ws,{x:814,y:336,scale:.86}),(0,W.jsx)(ws,{x:702,y:430,scale:.72}),(0,W.jsxs)("g",{className:"ui02-iso-sign",transform:"translate(182 242)",children:[(0,W.jsx)("ellipse",{cx:"0",cy:"40",rx:"34",ry:"10",className:"ui02-iso-plant-shadow"}),(0,W.jsx)("polygon",{points:"-30,0 0,15 0,36 -30,21",className:"ui02-iso-board-side"}),(0,W.jsx)("polygon",{points:"0,15 30,0 30,21 0,36",className:"ui02-iso-board-side is-dark"}),(0,W.jsx)("polygon",{points:"0,-15 30,0 0,15 -30,0",className:"ui02-iso-board-top"})]}),(0,W.jsxs)("g",{className:"ui02-iso-sign",transform:"translate(776 408)",children:[(0,W.jsx)("ellipse",{cx:"0",cy:"40",rx:"34",ry:"10",className:"ui02-iso-plant-shadow"}),(0,W.jsx)("polygon",{points:"-30,0 0,15 0,36 -30,21",className:"ui02-iso-board-side"}),(0,W.jsx)("polygon",{points:"0,15 30,0 30,21 0,36",className:"ui02-iso-board-side is-dark"}),(0,W.jsx)("polygon",{points:"0,-15 30,0 0,15 -30,0",className:"ui02-iso-board-top"})]})]}),yr.map(d=>{let p=d.id===u.id;return(0,W.jsxs)("button",{type:"button",className:`ui02-seat${p?" is-selected":""}`,style:{left:`${d.x}%`,top:`${d.y}%`},"aria-label":`选择示例工位「${d.label}」（${d.sub}，离线占位）`,"aria-pressed":p,"data-ui02-seat":d.id,onClick:()=>l(d.id),children:[(0,W.jsx)(ra,{person:d.person,size:30}),(0,W.jsxs)("span",{className:"ui02-seat-copy",children:[(0,W.jsx)("b",{children:d.label}),(0,W.jsx)("small",{children:d.sub})]})]},d.id)}),(0,W.jsx)("span",{className:"ui02-scene-foot",children:"静态 SVG / CSS 等距示例场景 · 不加载真实 3D 引擎、模型或成员数据"})]})})}):(0,W.jsxs)("section",{className:"ui02-space-list-card","aria-label":"示例工位列表",children:[(0,W.jsx)("div",{className:"ui02-list-head",children:(0,W.jsxs)("div",{children:[(0,W.jsx)("span",{className:"ui02-eyebrow",children:"工位列表 · 离线示例"}),(0,W.jsx)("h2",{children:"内容工作室 · 8 个示例工位"}),(0,W.jsx)("p",{children:"与示例场景一一对应；所有工位均为占位状态，不代表真实成员在线或已分配。"})]})}),(0,W.jsx)("div",{className:"ui02-seat-list",children:yr.map(d=>{let p=d.id===u.id;return(0,W.jsxs)("button",{type:"button",className:`ui02-row${p?" is-selected":""}`,"aria-pressed":p,"data-ui02-seat":d.id,onClick:()=>l(d.id),children:[(0,W.jsx)(ra,{person:d.person,size:38}),(0,W.jsxs)("span",{className:"ui02-row-copy",children:[(0,W.jsx)("b",{children:d.label}),(0,W.jsx)("small",{children:d.sub})]}),(0,W.jsx)("span",{className:"ui02-pill ui02-tone-neutral",children:"示例占位 · 未启动"})]},d.id)})})]}),(0,W.jsxs)("section",{className:"ui02-seat-detail","aria-label":"当前工位说明","data-ui02-seat-detail":u.id,children:[(0,W.jsxs)("div",{className:"ui02-seat-detail-main",children:[(0,W.jsx)(ra,{person:u.person,size:42}),(0,W.jsxs)("div",{children:[(0,W.jsx)("span",{className:"ui02-tag",children:"示例工位 · 未启动"}),(0,W.jsx)("b",{children:u.label}),(0,W.jsxs)("p",{children:[u.sub,"；此工位是静态示例占位，不代表真实成员在线、已分配或已就座。"]})]})]}),(0,W.jsxs)("div",{className:"ui02-seat-detail-actions",children:[(0,W.jsxs)("button",{type:"button",className:"ui02-btn ui02-btn-primary",onClick:s,"aria-label":`把 @${u.mention} 填入共享草稿（仅预览）`,children:[(0,W.jsx)(vn,{size:15,"aria-hidden":"true"}),"填入 @岗位 到草稿"]}),(0,W.jsx)("button",{type:"button",className:"ui02-btn ui02-btn-ghost",onClick:()=>n("仅预览：3D 空间是静态 CSS/SVG 示例场景，不会移动真实视角、创建工位、启动成员或加载 3D 模型。"),children:"场景说明（预览）"})]})]})]})}var Gc=Ka({pageId:"control",component:Ec},{pageId:"space",component:Hc},{pageId:"group",component:Bc},{pageId:"team",component:Oc},{pageId:"roles",component:Fc},{pageId:"architecture",component:Rc},{pageId:"projects",component:Uc},{pageId:"tasks",component:_c},{pageId:"review",component:$c});var ka=require("react");var Wc=[{id:"operations",label:"运营策划",hint:"活动节奏、内容规划与复盘"},{id:"visual",label:"视觉设计",hint:"主图、海报与版式方向"},{id:"video",label:"视频制作",hint:"脚本、镜头与剪辑节奏"},{id:"data",label:"数据分析",hint:"指标口径、趋势与异常"}],Vc=[{id:"plan",label:"拆解计划",text:"帮我拆解新品上市的内容计划，先列出三周节奏。"},{id:"rewrite",label:"改写开头",text:"把这条产品卖点改写成三版小红书笔记开头。"},{id:"topics",label:"列选题",text:"先列一份本周选题清单，并标明各自的目标人群。"}],ks={ready:"就绪",stopped:"未启动",starting:"启动中",draining:"收尾中",error:"启动失败"},Un={buttonLabel:"模型：未接入",eyebrow:"模型选择 · 预览占位",title:"当前不会调用任何模型",status:"尚未连接模型服务",points:["这里只说明未来模型入口的位置：预览页不会请求模型、不会改写设置，也没有可用的真实会话。","接入后由「设置 → 模型与服务」提供可用服务；文本、识图与编排优先使用 dsh-opencode-go · deepseek-v4.1-flash。","图片任务与文本模型分开，按已配置的图片偏好单独选择；当前能力不足时会明确说明替代项，不静默换模型。"]},jc={memory:{kind:"memory",label:"记忆",eyebrow:"引用说明 · 记忆",title:"记忆不会自动全部注入",status:"当前未引用任何记忆",points:["接入后只读取当前空间的已确认记忆：按「当前空间全局规则 → 已关联的项目/人设 → 本次任务」的范围与预算召回，并在回答中标注来源。","MyBrain 仍是唯一正式库与写入者；自动捕获只能生成待确认提案，不会自动修改价格、规格、有效期或正式规则。","本页是离线预览：不读取真实记忆，也不会触发召回、捕获或任何写入。"]},knowledge:{kind:"knowledge",label:"知识库",eyebrow:"引用说明 · 知识库",title:"资料按授权与项目取用",status:"当前未附带任何文档",points:["知识库统一管理产品资料、风格样例与项目手册；全局入口不等于全部资料自动注入。","接入后只在你授权的当前空间范围内，按项目与本次任务取用资料，并标明引用来源。","本页是离线预览：不打开文件、不读取真实知识库，也不会上传或附加任何内容。"]}};function h0(e,a,t){let n=typeof a=="number"&&Number.isFinite(a)?a:e,i=typeof t=="number"&&Number.isFinite(t)?t:n,o=Math.min(e,Math.max(0,Math.round(n))),r=Math.min(e,Math.max(0,Math.round(i)));return r<o&&([o,r]=[r,o]),[o,r]}function Kc(e,a,t,n){let i=a.trim().replace(/^@+/,""),[o,r]=h0(e.length,t,n);if(!i)return{value:e,caret:o};let l=e.slice(0,o),u=e.slice(r),s=l&&!/\s$/.test(l)?" ":"",d=`@${i}`,p=u&&/^\s/.test(u)?"":" ",y=`${s}${d}${p}`;return{value:`${l}${y}${u}`,caret:(l+y).length}}function Xc(e,a){let t=a.trim();if(!t)return{value:e,caret:e.length,changed:!1};if(e.trim()==="")return{value:t,caret:t.length,changed:e!==t};if(e.trimEnd().endsWith(t))return{value:e,caret:e.length,changed:!1};let n=`${e.trimEnd()}
${t}`;return{value:n,caret:n.length,changed:!0}}function Qc(e,a){return e.trim()?a!=="ready"?{kind:"space-not-ready",keepsDraft:!0,message:`当前空间尚未就绪（${ks[a]}）：草稿保留在本页内存，未发送，也不会创建会话。`}:{kind:"sdk-not-connected",keepsDraft:!0,message:"尚未连接 SDK：草稿已保留在共享草稿中（未发送、未创建会话）。切页或放大右侧助手不会丢失，刷新页面后会清空。"}:{kind:"empty",keepsDraft:!0,message:"草稿还是空的：先写下需求，或点选一条示例提示，再试试发送预览。"}}var $=require("react/jsx-runtime");function Yc({scope:e,appearance:a,draft:t,setDraft:n,notify:i}){let[o,r]=(0,ka.useState)(null),[l,u]=(0,ka.useState)(null),s=(0,ka.useRef)(null),d=(0,ka.useRef)(null),p=(0,ka.useRef)(null),y=(0,ka.useRef)(!1),b=(0,ka.useRef)(null),h=(0,ka.useRef)(null),z=(0,ka.useRef)(null),N=(0,ka.useId)(),x=`${N}-draft`,f=`${N}-panel`,E=`${N}-status`,T=`${N}-hint`,I=t.length>0,H=e.spaceState==="ready";(0,ka.useEffect)(()=>{let G=d.current,De=s.current;if(!(G===null||!De)){d.current=null,De.focus({preventScroll:!0});try{De.setSelectionRange(G,G)}catch{}}},[t]);function pe(G,De){u({kind:G,text:De}),i(De)}function Te(G){n(G.target.value),l&&u(null)}function L(G){p.current={start:G.selectionStart,end:G.selectionEnd}}function P(G){let De=s.current,ea=De&&y.current?{start:De.selectionStart,end:De.selectionEnd}:p.current,Xt=ea?ea.start:t.length,Da=ea?ea.end:t.length,re=Kc(t,G,Xt,Da);re.value!==t&&(d.current=re.caret,p.current={start:re.caret,end:re.caret},n(re.value),pe("draft-edit",`已把 @${G} 插入共享草稿（未发送、未创建会话）；右侧助手与这里共用同一份草稿。`))}function A(G){let De=Xc(t,G);if(!De.changed){p.current={start:De.caret,end:De.caret};let ea=s.current;if(ea){ea.focus({preventScroll:!0});try{ea.setSelectionRange(De.caret,De.caret)}catch{}}pe("draft-edit","这条示例提示已经在草稿里了（未发送）。");return}d.current=De.caret,p.current={start:De.caret,end:De.caret},n(De.value),pe("draft-edit","已把示例提示写入共享草稿（未发送）；可以继续修改这段文字。")}function Y(){I&&(d.current=0,p.current={start:0,end:0},n(""),pe("draft-edit","已清空共享草稿（仅本页内存，不影响任何真实数据）。"))}function he(){let G=Qc(t,e.spaceState);pe(G.kind,G.message)}function C(G){r(De=>De===G?null:G)}function de(G){if(!o)return;let De=o;if(r(null),!G)return;(De==="model"?b.current:De==="memory"?h.current:z.current)?.focus()}function j(G){G.key!=="Escape"||!o||(G.stopPropagation(),de(!0))}function Ne(G){G.key!=="Enter"||G.nativeEvent.isComposing||(G.ctrlKey||G.metaKey)&&(G.preventDefault(),he())}let q=o==="memory"||o==="knowledge"?jc[o]:null;return(0,$.jsx)("div",{className:"swb-chat","data-ui03-chat":"true","data-ui03-space-state":e.spaceState,"data-ui03-glow":a.glow?"on":"off","data-ui03-dark":a.dark?"true":"false",onKeyDown:j,children:(0,$.jsxs)("div",{className:"swb-chat-inner",children:[(0,$.jsxs)("header",{className:"swb-chat-hero",children:[(0,$.jsx)("span",{className:"swb-chat-emblem","aria-hidden":"true",children:(0,$.jsx)(ye,{size:25,strokeWidth:1.7})}),(0,$.jsx)("h2",{className:"swb-chat-title",children:"今天想交办什么？"}),(0,$.jsx)("p",{className:"swb-chat-lede",children:"从一条需求开始，或点名一个岗位一起做。先写进草稿，确认后再交给执行服务。"}),(0,$.jsxs)("div",{className:"swb-chat-context",children:[(0,$.jsxs)("span",{children:[(0,$.jsx)(oa,{size:13,"aria-hidden":"true"}),e.workspaceLabel??"尚未选择工作区"]}),(0,$.jsx)("span",{className:"swb-chat-context-sep","aria-hidden":"true",children:"·"}),(0,$.jsxs)("span",{children:[(0,$.jsx)(ua,{size:13,"aria-hidden":"true"}),e.sessionRef?"已绑定会话":"空会话起草 · 尚未创建会话"]}),(0,$.jsx)("span",{className:"swb-chat-context-sep","aria-hidden":"true",children:"·"}),(0,$.jsxs)("span",{children:[(0,$.jsx)(ye,{size:13,"aria-hidden":"true"}),e.spaceLabel]})]})]}),!H&&(0,$.jsxs)("div",{className:"swb-chat-space-alert",role:"note","data-ui03-space-alert":"true",children:[(0,$.jsx)(la,{size:15,"aria-hidden":"true"}),(0,$.jsxs)("span",{children:["当前空间",ks[e.spaceState],"（示例）：仅能编辑共享草稿，不能发送或创建会话。"]})]}),(0,$.jsxs)("section",{className:"swb-chat-composer","aria-label":"新对话草稿",children:[(0,$.jsxs)("div",{className:"swb-chat-composer-top",children:[(0,$.jsxs)("label",{className:"swb-chat-composer-label",htmlFor:x,children:[(0,$.jsx)(Ta,{size:14,"aria-hidden":"true"})," 共享草稿",(0,$.jsx)("span",{className:"swb-chat-draft-state","data-empty":I?"false":"true",children:I?"未发送":"空"})]}),(0,$.jsxs)("div",{className:"swb-chat-composer-meta",children:[(0,$.jsxs)("span",{"data-ui03-draft-count":t.length,children:[t.length," 字符"]}),I&&(0,$.jsxs)("button",{type:"button",className:"swb-chat-text-button","data-ui03-clear":"true",onClick:Y,title:"清空当前共享草稿（仅本页内存）",children:[(0,$.jsx)(Cn,{size:13,"aria-hidden":"true"})," 清空"]})]})]}),(0,$.jsx)("textarea",{id:x,ref:s,className:"swb-chat-textarea",value:t,onChange:Te,onKeyDown:Ne,onSelect:G=>L(G.currentTarget),onFocus:G=>{y.current=!0,L(G.currentTarget)},onBlur:()=>{y.current=!1},placeholder:"交给总指挥，或 @ 指定岗位…",rows:4,"aria-label":"新对话草稿，与右侧助手共享","aria-describedby":`${T} ${E}`,spellCheck:!1}),(0,$.jsxs)("div",{className:"swb-chat-toolbar",role:"group","aria-label":"草稿工具",children:[(0,$.jsxs)("div",{className:"swb-chat-toolbar-main",children:[(0,$.jsxs)("button",{ref:b,type:"button",className:"swb-chat-tool","data-ui03-tool":"model","aria-expanded":o==="model","aria-controls":o==="model"?f:void 0,onClick:()=>C("model"),title:"模型选择（预览占位）",children:[(0,$.jsx)(Xn,{size:15,"aria-hidden":"true"}),(0,$.jsx)("span",{children:Un.buttonLabel}),(0,$.jsx)(In,{size:14,"aria-hidden":"true",className:"swb-chat-tool-chevron"})]}),(0,$.jsxs)("button",{ref:h,type:"button",className:"swb-chat-tool","data-ui03-tool":"memory","aria-expanded":o==="memory","aria-controls":o==="memory"?f:void 0,onClick:()=>C("memory"),title:"打开记忆引用说明（当前未引用）",children:[(0,$.jsx)(La,{size:15,"aria-hidden":"true"}),(0,$.jsx)("span",{children:"记忆"})]}),(0,$.jsxs)("button",{ref:z,type:"button",className:"swb-chat-tool","data-ui03-tool":"knowledge","aria-expanded":o==="knowledge","aria-controls":o==="knowledge"?f:void 0,onClick:()=>C("knowledge"),title:"打开知识库引用说明（当前未附带文档）",children:[(0,$.jsx)(Ga,{size:15,"aria-hidden":"true"}),(0,$.jsx)("span",{children:"知识库"})]})]}),(0,$.jsxs)("div",{className:"swb-chat-toolbar-end",children:[(0,$.jsxs)("span",{className:"swb-chat-offline",title:"当前预览尚未连接执行服务",children:[(0,$.jsx)(la,{size:13,"aria-hidden":"true"})," 未连接 SDK"]}),(0,$.jsxs)("button",{type:"button",className:"swb-chat-send","data-ui03-send":"true",onClick:he,"aria-label":"发送（行为预览，尚未连接 SDK）",title:"行为预览：尚未接 SDK，不会真的发送；草稿会保留",children:[(0,$.jsx)(_t,{size:15,"aria-hidden":"true"}),(0,$.jsx)("span",{children:"发送"}),(0,$.jsx)("span",{className:"swb-chat-send-tag",children:"预览"})]})]})]}),o==="model"&&(0,$.jsxs)("div",{className:"swb-chat-panel",id:f,role:"region","aria-label":Un.eyebrow,"data-ui03-panel":"model",children:[(0,$.jsxs)("div",{className:"swb-chat-panel-head",children:[(0,$.jsx)("span",{className:"swb-chat-panel-icon","aria-hidden":"true",children:(0,$.jsx)(Xn,{size:16})}),(0,$.jsxs)("div",{className:"swb-chat-panel-heading",children:[(0,$.jsx)("span",{className:"swb-chat-panel-eyebrow",children:Un.eyebrow}),(0,$.jsx)("h3",{className:"swb-chat-panel-title",children:Un.title})]}),(0,$.jsx)("button",{type:"button",className:"swb-chat-panel-close",onClick:()=>de(!0),"aria-label":"关闭模型说明",children:(0,$.jsx)(We,{size:15,"aria-hidden":"true"})})]}),(0,$.jsx)("span",{className:"swb-chat-panel-status",children:Un.status}),(0,$.jsx)("ul",{className:"swb-chat-panel-points",children:Un.points.map(G=>(0,$.jsx)("li",{children:G},G))})]}),q&&(0,$.jsxs)("div",{className:"swb-chat-panel",id:f,role:"region","aria-label":q.eyebrow,"data-ui03-panel":q.kind,children:[(0,$.jsxs)("div",{className:"swb-chat-panel-head",children:[(0,$.jsx)("span",{className:"swb-chat-panel-icon","aria-hidden":"true",children:q.kind==="memory"?(0,$.jsx)(La,{size:16}):(0,$.jsx)(Ga,{size:16})}),(0,$.jsxs)("div",{className:"swb-chat-panel-heading",children:[(0,$.jsx)("span",{className:"swb-chat-panel-eyebrow",children:q.eyebrow}),(0,$.jsx)("h3",{className:"swb-chat-panel-title",children:q.title})]}),(0,$.jsx)("button",{type:"button",className:"swb-chat-panel-close",onClick:()=>de(!0),"aria-label":`关闭${q.label}说明`,children:(0,$.jsx)(We,{size:15,"aria-hidden":"true"})})]}),(0,$.jsx)("span",{className:"swb-chat-panel-status",children:q.status}),(0,$.jsx)("ul",{className:"swb-chat-panel-points",children:q.points.map(G=>(0,$.jsx)("li",{children:G},G))})]}),(0,$.jsxs)("p",{id:E,className:"swb-chat-status","data-ui03-status":l?.kind??"idle",role:"status","aria-live":"polite",children:[(0,$.jsx)(ke,{size:14,"aria-hidden":"true"}),(0,$.jsx)("span",{children:l?.text??"尚未连接 SDK：发送只会保留草稿并提示，不会创建会话。Ctrl / ⌘ + Enter 可体验发送预览。"})]})]}),(0,$.jsxs)("section",{className:"swb-chat-roles","aria-label":"点名岗位",children:[(0,$.jsxs)("div",{className:"swb-chat-inline-label",children:[(0,$.jsx)(ja,{size:14,"aria-hidden":"true"}),(0,$.jsx)("span",{children:"点名岗位"}),(0,$.jsx)("span",{className:"swb-chat-inline-note",children:"点一下把 @岗位 插入草稿，不会派出任务"})]}),(0,$.jsx)("div",{className:"swb-chat-role-list",children:Wc.map(G=>(0,$.jsxs)("button",{type:"button",className:"swb-chat-role","data-ui03-role":G.id,onClick:()=>P(G.label),title:`插入 @${G.label} 到草稿：${G.hint}（仅写入草稿，不会派出任务）`,"aria-label":`插入 @${G.label} 到共享草稿`,children:[(0,$.jsx)(vn,{size:13,"aria-hidden":"true"}),(0,$.jsx)("span",{children:G.label})]},G.id))})]}),(0,$.jsxs)("section",{className:"swb-chat-examples","aria-label":"示例提示",children:[(0,$.jsxs)("div",{className:"swb-chat-inline-label",children:[(0,$.jsx)(Va,{size:14,"aria-hidden":"true"}),(0,$.jsx)("span",{children:"示例提示"}),(0,$.jsx)("span",{className:"swb-chat-inline-note",children:"只是示例文本，点一下写进草稿，不是真实回答"})]}),(0,$.jsx)("div",{className:"swb-chat-example-list",children:Vc.map(G=>(0,$.jsxs)("button",{type:"button",className:"swb-chat-example","data-ui03-example":G.id,onClick:()=>A(G.text),"aria-label":`示例提示：${G.label}。${G.text}（点击写入草稿）`,title:"写入共享草稿（不会发送）",children:[(0,$.jsxs)("span",{className:"swb-chat-example-tag",children:["示例 · ",G.label]}),(0,$.jsx)("span",{className:"swb-chat-example-text",children:G.text}),(0,$.jsx)(Bi,{size:14,"aria-hidden":"true",className:"swb-chat-example-arrow"})]},G.id))})]}),(0,$.jsxs)("p",{id:T,className:"swb-chat-footnote",children:[(0,$.jsx)(Qi,{size:13,"aria-hidden":"true"}),(0,$.jsx)("span",{children:"草稿与右侧助手实时共享，切页、放大或收起助手都不会丢失；仅保存在本页内存，刷新即清空。 不会读取文件、发送消息或写入真实数据。"})]})]})})}var Zc=Ka({pageId:"chat",component:Yc});var up=require("react");var Xa=[{id:"rule-tone",title:"表达克制",summary:"未经确认的功效不得写入文案，先写具体感受再补依据。",content:"未经确认的功效不得写入文案。描述产品时先写具体感受，再补充产品资料中的依据；不使用夸张、绝对化或制造焦虑的表述。",scope:"global",category:"表达规范",source:"品牌表达规范 · 人工确认",evidence:"品牌表达规范 · 第 2 版 · 3.2 节",updated:"示例 · 12-16 10:20",tags:["文案","合规"],citation:"我的记忆 / 表达克制 / 全局"},{id:"rule-style",title:"人设与写作偏好",summary:"先写场景，再解释产品特点；克制、具体、不夸张。",content:"先写场景，再解释产品特点。语气克制、具体，不堆砌感叹号；面向城市通勤人群时优先选择轻松、有生活感的细节。",scope:"global",category:"写作风格",source:"内容顾问人设卡 · 人工确认",evidence:"人设与写作风格 / 内容顾问人设卡 / 当前版本",updated:"示例 · 12-15 16:08",tags:["人设","口吻"],citation:"我的记忆 / 人设与写作偏好 / 全局"},{id:"rule-fact",title:"产品事实",summary:"青柚气泡水使用清爽、微苦、细密气泡的口感描述。",content:"青柚气泡水使用“清爽、微苦、细密气泡”的口感描述，不延伸为功效承诺；规格、价格与活动信息必须引用对应版本的正式资料。",scope:"project",category:"产品事实",source:"青柚气泡水产品说明 · 第 3 版",evidence:"产品与规则 / 青柚气泡水产品说明 / 口感段落",updated:"示例 · 12-15 09:42",tags:["产品","口感","规格"],citation:"我的记忆 / 产品事实 / 青柚气泡水上新"},{id:"rule-project",title:"项目约束",summary:"新品海报需完成品牌和商品两项审核后才能发布。",content:"新品海报需完成品牌和商品两项审核后才能进入发布物料。审核失败退回原岗位修改并保留上一版记录；送审时附上引用资料的版本号。",scope:"project",category:"项目约束",source:"新品审核清单 · 第 4 版",evidence:"产品与规则 / 新品审核清单 / 双审核要求",updated:"示例 · 12-13 14:26",tags:["项目","审核"],citation:"我的记忆 / 项目约束 / 青柚气泡水上新"},{id:"rule-review",title:"本次审稿临时要求",summary:"审稿意见按“事实、表达、结构”排序，优先指出缺依据表述。",content:"本轮审稿意见按“事实、表达、结构”的顺序给出，优先指出缺乏依据的功效表述；这是本次会话的临时补充，不写入正式记忆。",scope:"session",category:"临时要求",source:"当前会话 · 用户补充（示例）",evidence:"离线预览未绑定真实会话，此处仅展示临时要求样例",updated:"示例 · 12-16 11:05",tags:["审稿","临时"],citation:"我的记忆 / 本次审稿临时要求 / 当前会话"}],kr=[{id:"global",label:"全局",caption:"通用工作方法与表达规范",description:"对所有工具可见，作为可引用的通用规范；但不会全部自动注入，仍需显式引用，或按项目授权进入召回候选。",useMode:"显式引用，或授权后进入召回候选",visibility:"所有项目与工具（示例）",boundary:"全局入口只代表可被找到，不代表每次对话都会带入。"},{id:"project",label:"项目",caption:"仅「青柚气泡水上新」",description:"只属于指定项目。切换到其他项目时不可见，也不会进入召回候选；项目资料与手册同样按此边界隔离。",useMode:"仅在选中该项目时作为召回候选",visibility:"仅项目参与岗位（示例）",boundary:"作用范围越窄，使用对象越具体；跨项目不会自动共享。"},{id:"session",label:"当前会话",caption:"本次审稿的临时要求",description:"只作用于当前会话的临时补充，不写入正式记忆，新会话不会继承。离线预览不绑定真实会话，这里仅展示样例。",useMode:"当前会话内临时生效，不持久化",visibility:"仅当前会话（预览中未绑定）",boundary:"临时要求随会话结束失效，若要长期生效须走人工确认。"}],Jc={"rule-tone":!0,"rule-style":!1,"rule-fact":!0,"rule-project":!0,"rule-review":!0},_n=[{id:"proposal-taste",title:"口感表达偏好",kind:"表达偏好",source:"团队沟通",sourceDetail:"青柚气泡水上新 · 品牌审核",capturedAt:"示例 · 12-16 15:40",scope:"global",scopeLabel:"全局 · 候选",before:"现行写法：先介绍产品卖点，再补充场景与口感。",after:"候选写法：先写饮用场景与口感感受，再解释产品特点；不使用夸张感叹。",why:"自动捕获在团队沟通中发现“先场景后口感”被反复建议。",evidence:"摘录（虚构示例）：“开头的场景可以再具体一点，先让读者感受到气泡和微苦。”",riskNote:"仅调整表达顺序，不改变产品事实；仍需手动确认后才可写入。",sensitive:!1,tags:["表达","人设"]},{id:"proposal-flow",title:"海报送审流程",kind:"流程规则",source:"项目复盘",sourceDetail:"青柚气泡水上新 · 总指挥",capturedAt:"示例 · 12-15 18:05",scope:"project",scopeLabel:"项目 · 青柚气泡水上新",before:"现行规则：新品海报需完成品牌和商品两项审核后才能进入发布物料。",after:"候选补充：送审前由主责岗位附上引用资料的出处与版本号；退回后保留上一版物料的审核记录。",why:"项目复盘里多次出现“版本对不上、旧稿找不到”的讨论。",evidence:"摘录（虚构示例）：“下次送审前把引用的版本写清楚，退回时就不用来回找旧稿。”",riskNote:"涉及项目流程，仅对参与成员可见，需项目负责人确认。",sensitive:!1,tags:["流程","审核"]},{id:"proposal-price",title:"价格与赠品表述口径",kind:"产品事实",source:"产品资料校对",sourceDetail:"青柚气泡水上新 · 商品审核",capturedAt:"示例 · 12-14 11:20",scope:"project",scopeLabel:"项目 · 青柚气泡水上新",before:"现行资料：常见问答口径暂未规定价格与赠品的表述方式。",after:"候选写法：提及价格或赠品时，应同时标注适用规格与活动有效期，并以正式资料为准。",why:"校对中发现问答示例缺少规格与有效期说明。",evidence:"摘录（虚构示例）：“这个价格要写清楚是几罐装，活动到哪天。”",riskNote:"涉及价格、规格与有效期等高敏感信息，必须人工核对正式资料后才可确认。",sensitive:!0,tags:["事实","高敏感"]}],bo={product:"产品",persona:"人设",rule:"规则",fact:"事实",project:"项目",process:"流程"},yt=[{id:"node-drink",label:"青柚气泡水",kind:"product",x:50,y:28,summary:"示例中心节点：把口感事实、品牌用语与上市海报要求连在一起。",detail:"围绕这款虚构的示例饮品，记忆节点把产品资料、表达规范与项目要求连在一起。选择相邻节点可以查看各自的来源与适用范围。",source:"青柚气泡水产品说明 · 第 3 版",scopeLabel:"工作区正式典藏",updated:"示例 · 12-15",draftTitle:"青柚气泡水产品说明",citation:"产品与规则 / 青柚气泡水产品说明 / 第 3 版",tags:["产品","中心节点"]},{id:"node-tone",label:"内容风格",kind:"persona",x:22,y:12,summary:"先写场景，再解释产品特点；克制、具体、不夸张。",detail:"来自人设档案的表达规范，用于社交文案参考；它会影响表达顺序与口吻，但不会自动改写你的草稿。",source:"内容顾问人设卡 · 当前版本",scopeLabel:"全局 · 人设与写作偏好",updated:"示例 · 12-15",draftTitle:"内容顾问人设卡",citation:"人设与写作风格 / 内容顾问人设卡 / 当前版本",tags:["人设","风格偏好"]},{id:"node-words",label:"品牌用语",kind:"rule",x:78,y:12,summary:"未经确认的功效不得写入文案；用词以品牌表达规范为准。",detail:"已确认的全局表达规范，与“表达克制”规则指向同一来源。属于全局可引用范围，但仍需显式引用或授权后才会进入上下文。",source:"品牌表达规范 · 第 2 版",scopeLabel:"全局 · 通用表达规范",updated:"示例 · 12-12",draftTitle:"品牌表达规范",citation:"产品与规则 / 品牌表达规范 / 第 2 版",tags:["规则","合规"]},{id:"node-poster",label:"上市海报",kind:"project",x:88,y:35,summary:"新品海报需完成品牌与商品两项审核后才能进入发布物料。",detail:"属于“青柚气泡水上新（示例项目）”的项目约束。离开该项目后，相关节点不会被其他项目读取或召回。",source:"新品审核清单 · 第 4 版",scopeLabel:"项目 · 青柚气泡水上新",updated:"示例 · 12-13",draftTitle:"新品审核清单",citation:"产品与规则 / 新品审核清单 / 第 4 版",tags:["项目","约束"]},{id:"node-taste",label:"口感",kind:"fact",x:31,y:48,summary:"清爽、微苦、细密气泡，是可引用的口感描述。",detail:"产品事实节点，只记录可感知的口感描述，不包含功效结论。引用时需保留产品说明的版本出处。",source:"青柚气泡水产品说明 · 第 3 版",scopeLabel:"项目 · 青柚气泡水上新",updated:"示例 · 12-15",draftTitle:"青柚气泡水产品说明",citation:"产品与规则 / 青柚气泡水产品说明 / 第 3 版",tags:["产品事实","口感"]},{id:"node-checklist",label:"审核清单",kind:"process",x:68,y:49,summary:"送审前核对资料出处、版本号与双审核岗位。",detail:"项目流程节点，承接海报送审要求。它描述的是审核步骤，不是工具执行权限；业务审核不能替代原生工具授权。",source:"审核流程手册 · 第 1 版",scopeLabel:"项目 · 项目专项资料",updated:"示例 · 12-09",draftTitle:"审核流程手册",citation:"项目资料与手册 / 审核流程手册 / 第 1 版",tags:["流程","审核"]}],vo=[{from:"node-drink",to:"node-tone",label:"人设表达"},{from:"node-drink",to:"node-words",label:"用语规范"},{from:"node-drink",to:"node-taste",label:"产品事实"},{from:"node-drink",to:"node-poster",label:"项目背景"},{from:"node-drink",to:"node-checklist",label:"审核依据"},{from:"node-tone",to:"node-taste",label:"表达方式"},{from:"node-words",to:"node-taste",label:"描述用词"},{from:"node-poster",to:"node-checklist",label:"送审要求"}],Ba=[{id:"corpus",label:"产品与规则",kicker:"工作区正式典藏",description:"产品说明、规格表与品牌规范"},{id:"styles",label:"人设与写作风格",kicker:"个人人设与写作风格集",description:"账号定位、口吻示例与代表作"},{id:"manuals",label:"项目资料与手册",kicker:"项目专项资料",description:"项目简报、活动方案与交付要求"}],va=[{id:"doc-product",title:"青柚气泡水产品说明",spine:"产品说明",category:"corpus",kind:"产品说明",version:"第 3 版",updated:"示例 · 12-15",owner:"产品组",minutes:3,summary:"记录虚构产品“青柚气泡水”的口感描述、规格与引用边界；功效类表述不在资料范围内。",sections:[{heading:"口感",text:"清爽、微苦，气泡细密。对外只使用这三种可感知描述，不延伸为功效承诺。"},{heading:"规格",text:"净含量 330ml，每箱 12 罐；以上为离线预览虚构样例，不代表真实商品信息。"},{heading:"使用边界",text:"价格、赠品与活动信息需引用对应版本资料；本说明不包含价格与有效期。"}],tags:["产品","规格","口感"],citation:"产品与规则 / 青柚气泡水产品说明 / 第 3 版",rules:["口感只使用“清爽、微苦、细密气泡”三种描述。","不把口感感受延伸为功效承诺。"]},{id:"doc-brand",title:"品牌表达规范",spine:"品牌规范",category:"corpus",kind:"品牌手册",version:"第 2 版",updated:"示例 · 12-12",owner:"品牌审核",minutes:2,summary:"定义品牌语气、用词边界与禁用表述，是“表达克制”等全局规则的来源文档。",sections:[{heading:"语气",text:"克制、具体、有生活感；先描述可感知的细节，再补充产品资料里的依据。"},{heading:"用词边界",text:"不使用绝对化承诺、无资料支持的功效描述，也不用制造焦虑的催促式措辞。"},{heading:"审核方式",text:"文案类内容先由品牌审核确认表达，再由对应业务岗位复核事实引用。"}],tags:["品牌","表达","审核"],citation:"产品与规则 / 品牌表达规范 / 第 2 版",rules:["未经确认的功效不得写入文案。","先写具体感受，再补充产品依据。","审核意见区分事实、表达与结构。"]},{id:"doc-audit",title:"新品审核清单",spine:"审核清单",category:"corpus",kind:"流程文档",version:"第 4 版",updated:"示例 · 12-10",owner:"总指挥",minutes:2,summary:"列出新品海报进入发布物料前的双审核要求，以及退回修改时的版本保留方式。",sections:[{heading:"双审核",text:"新品海报需完成品牌审核与商品审核两项确认，缺一项不得进入发布物料。"},{heading:"退回与原岗",text:"审核失败退回原岗位修改，重新提交时保留上一版记录，便于对照审核意见。"},{heading:"送审材料",text:"送审包附上引用资料的出处与版本号，并说明本版相较上一版的改动。"}],tags:["审核","流程","版本"],citation:"产品与规则 / 新品审核清单 / 第 4 版",rules:["新品海报需完成品牌、商品双审核。","审核失败退回原岗位，并保留上一版记录。"]},{id:"doc-faq",title:"常见问答口径",spine:"问答口径",category:"corpus",kind:"问答卡",version:"第 1 版",updated:"示例 · 12-09",owner:"私域销售",minutes:2,summary:"汇总社群与私域里高频出现的口味、储存与规格问答；价格与活动信息仍需核对正式资料。",sections:[{heading:"口味问答",text:"可以用“清爽、微苦、细密气泡”回答口感问题，不替用户判断是否适合某种身体状况。"},{heading:"储存建议",text:"按产品包装标注的储存方式回答；本示例资料不提供真实保质期结论。"},{heading:"价格与赠品",text:"提及价格或赠品时，应同时标注适用规格与活动有效期，并以正式资料为准。"}],tags:["问答","规格","口径"],citation:"产品与规则 / 常见问答口径 / 第 1 版",rules:["价格与赠品表述须标注规格和有效期（示例口径，待人工核对）。"]},{id:"doc-persona",title:"内容顾问人设卡",spine:"人设卡",category:"styles",kind:"账号档案",version:"当前版本",updated:"示例 · 12-16",owner:"内容创作",minutes:2,summary:"账号定位、面向人群与口吻关键词的单一档案；产品说明与项目手册不在这里维护。",sections:[{heading:"定位",text:"面向关注清爽饮品与轻生活方式的城市通勤人群，用具体的生活场景介绍产品与口味。"},{heading:"口吻关键词",text:"克制、具体、先场景后特点、不夸张。"},{heading:"边界",text:"人设只影响表达方式，不替代产品事实与项目约束；涉及规格与功效时回到对应资料来源。"}],tags:["人设","定位","口吻"],citation:"人设与写作风格 / 内容顾问人设卡 / 当前版本"},{id:"doc-sample",title:"短文写作示例",spine:"写作样例",category:"styles",kind:"代表样例",version:"示例 03",updated:"示例 · 12-11",owner:"内容创作",minutes:2,summary:"一篇从生活场景切入的虚构短文案样例，用来示意“先场景、后口感”的写法。",sections:[{heading:"为什么收录",text:"开头先给出具体场景与感受，没有先列卖点，也没有使用夸张感叹。"},{heading:"可借鉴之处",text:"用“冰箱门打开”的细节让气泡感具体可感，再引出青柚与微苦。"},{heading:"注意事项",text:"样例仅示表达方式，不代表真实发布内容；引用时不要照搬具体承诺。"}],tags:["样例","场景","口吻"],citation:"人设与写作风格 / 短文写作示例 / 示例 03",sampleExcerpt:`冰箱门打开的那一秒，气泡先冒出来。青柚的清爽里带一点微苦，适合下班后慢慢喝。
—— 虚构示例片段，不代表真实发布内容。`},{id:"doc-lexicon",title:"品牌用词规范",spine:"用词规范",category:"styles",kind:"风格指南",version:"第 2 版",updated:"示例 · 12-08",owner:"品牌审核",minutes:1,summary:"推荐词与慎用词的小型对照表，帮助写作时快速找到克制、具体的表达。",sections:[{heading:"推荐词",text:"清爽、微苦、细密、轻松、下班后、慢慢喝。"},{heading:"慎用词",text:"“绝了”“必入”“瞬间解腻”等夸张或带功效暗示的表述。"},{heading:"使用方式",text:"本表只作为风格参考，不覆盖品牌表达规范；正式审核仍以规范文档为准。"}],tags:["用词","规范","风格"],citation:"人设与写作风格 / 品牌用词规范 / 第 2 版"},{id:"doc-voice",title:"口吻对照表",spine:"口吻对照",category:"styles",kind:"风格指南",version:"第 1 版",updated:"示例 · 12-07",owner:"内容创作",minutes:2,summary:"把同一层意思的“更建议写法”与“尽量避免写法”并排对照，供改稿时参考。",sections:[{heading:"更建议",text:"“下班路上来一罐，清爽里有一点微苦。”——具体、克制、有场景。"},{heading:"尽量避免",text:"“全网都在喝！一口惊艳，疲惫瞬间消失！”——夸张、空泛、带功效暗示。"},{heading:"使用说明",text:"对照表只用于改写表达，不新增产品事实；涉及功效的句子直接删除。"}],tags:["口吻","对照","改写"],citation:"人设与写作风格 / 口吻对照表 / 第 1 版"},{id:"doc-brief",title:"夏日上新简报",spine:"上新简报",category:"manuals",kind:"项目简报",version:"示例项目 · 夏季",updated:"示例 · 12-14",owner:"项目负责人",minutes:3,summary:"“青柚气泡水上新（示例项目）”的目标、范围与节奏，仅在当前项目内可见。",sections:[{heading:"项目目标",text:"为虚构的示例新品整理一套一致的上市物料：主图、海报与商品详情说明。"},{heading:"范围与节奏",text:"先完成产品资料与审核清单核对，再进入主图拍摄与海报文案；所有时间为示例占位，不代表真实排期。"},{heading:"交付与审核",text:"海报与详情文案提交前需经过品牌审核与商品审核；退回修改保留上一版记录。"}],tags:["简报","范围","节奏"],citation:"项目资料与手册 / 青柚气泡水上新 / 夏日上新简报"},{id:"doc-audit-manual",title:"审核流程手册",spine:"审核手册",category:"manuals",kind:"流程规范",version:"第 1 版",updated:"示例 · 12-09",owner:"总指挥",minutes:3,summary:"说明送审、退回、重提与版本记录的通用步骤；适用于所有参与项目的岗位。",sections:[{heading:"送审",text:"主责岗位提交物料时附上引用资料、出处与版本号，并写清本版改动。"},{heading:"退回",text:"审核意见区分“必须修改”和“可选建议”；失败内容退回原岗位，不跨岗位转发原始文件。"},{heading:"重提",text:"修改后重新提交，保留上一版，便于对照意见确认是否已处理。"}],tags:["送审","退回","版本"],citation:"项目资料与手册 / 审核流程手册 / 第 1 版",checklist:[{id:"audit-1",label:"整理送审包并标出引用出处",done:!0},{id:"audit-2",label:"确认品牌审核与商品审核岗位",done:!1},{id:"audit-3",label:"记录退回原因与对应版本",done:!1}]},{id:"doc-shotlist",title:"主图拍摄清单",spine:"拍摄清单",category:"manuals",kind:"执行清单",version:"示例清单",updated:"示例 · 12-13",owner:"视觉设计",minutes:2,summary:"主图拍摄所需的画面清单与道具核对项；这里仅展示清单，不发起真实拍摄或上传。",sections:[{heading:"画面要求",text:"白底主图突出瓶身与气泡细节；口感细节用杯壁水珠与气泡表现，不做夸张特效。"},{heading:"道具核对",text:"青柚切片、透明杯、冷藏水珠与浅色桌布；避免出现未授权的品牌标识。"},{heading:"交付命名",text:"按“项目-物料-版本”命名示例文件，并在送审时注明引用资料版本。"}],tags:["主图","拍摄","执行"],citation:"项目资料与手册 / 青柚气泡水上新 / 主图拍摄清单",checklist:[{id:"shot-1",label:"白底主图：瓶身正面 1 张",done:!0},{id:"shot-2",label:"口味细节：杯壁与气泡 2 张",done:!1},{id:"shot-3",label:"使用场景：下班后桌面 1 张",done:!1},{id:"shot-4",label:"道具与杯型核对完成",done:!1}]},{id:"doc-retro",title:"上市复盘纪要",spine:"复盘纪要",category:"manuals",kind:"项目复盘",version:"示例纪要",updated:"示例 · 12-06",owner:"总指挥",minutes:2,summary:"记录示例项目里的有效做法与待改进点；其中流程建议仅为候选提案，确认前不改正式规则。",sections:[{heading:"有效做法",text:"先核对资料版本再写文案，减少了审核阶段的来回确认。"},{heading:"待改进",text:"送审包的版本号记录不统一；旧稿偶尔需要手工对照。"},{heading:"待确认提案",text:"“海报送审流程”已生成待确认提案，只有人工确认后才会写入正式记忆。"}],tags:["复盘","提案","流程"],citation:"项目资料与手册 / 青柚气泡水上新 / 上市复盘纪要"}],ln=[{id:"project-launch",name:"青柚气泡水上新",phase:"上市物料待审核",updated:"示例 · 12-16",note:"项目专属简报、执行清单与通用流程手册都可以在这里查阅。",facts:[{label:"项目阶段",value:"上市物料待审核"},{label:"资料范围",value:"仅参与该项目的岗位可见（示例）"},{label:"更新时间",value:"示例 · 12-16"}],docIds:["doc-brief","doc-audit-manual","doc-shotlist","doc-retro"]},{id:"project-summer",name:"夏季社媒选题",phase:"选题整理中",updated:"示例 · 12-14",note:"该项目暂无专属简报与执行清单（示例空态）；目前只引用通用的审核流程手册，专属资料待补充。",facts:[{label:"项目阶段",value:"选题整理中"},{label:"资料范围",value:"仅参与该项目的岗位可见（示例）"},{label:"更新时间",value:"示例 · 12-14"}],docIds:["doc-audit-manual"]}],gi={monogram:"柚",name:"青柚内容顾问（示例）",role:"内容创作 · 虚构人设",positioning:"面向关注清爽饮品的城市通勤人群，用具体的生活场景介绍产品和口味。",keywords:["克制","具体","先场景后特点","不夸张"]},ep=[{id:"open",scene:"开头",prefer:"用一个具体、有生活感的场景带入",avoid:"空泛地喊“必入”“绝了”"},{id:"taste",scene:"描述口感",prefer:"用清爽、微苦、细密气泡等可感知的表述",avoid:"把口感延伸为功效承诺"},{id:"cta",scene:"行动提示",prefer:"给一个轻量、可执行的小建议",avoid:"催促式、制造焦虑的措辞"}];function ap(e,a){return a==="all"?e:e.filter(t=>t.scope===a)}function tp(e,a){return e.find(t=>t.id===a)??e[0]??null}function kt(e,a){return e.find(t=>t.id===a)??e[0]??null}function hi(e,a){return e.filter(t=>t.category===a)}function np(e,a){let t=a.trim().toLowerCase();return t?e.filter(n=>[n.title,n.summary,n.kind,n.version,n.owner,...n.tags].join(" ").toLowerCase().includes(t)):e}function ip(e,a,t){let n=`> 引用《${a}》（${t}）`,i=e.replace(/\s+$/u,"");return i.trim()?i.endsWith(n)?e:`${i}

${n}
`:`请参考《${a}》（${t}）：
`}function op(e,a){return a==="reset"?"pending":a==="ignore"?"ignored":"staged"}function Is(e){return e==="ignored"?"已忽略 · 本地预览":e==="staged"?"已暂存 · 本地预览":"待确认"}function rp(e,a){let t=0,n=0,i=0;for(let o of e){let r=a[o.id]??"pending";r==="ignored"?n+=1:r==="staged"?i+=1:t+=1}return{pending:t,ignored:n,staged:i}}function sp(e,a){return e.filter(t=>t.from===a||t.to===a)}function lp(e,a){let t=[];for(let n of e){let i=n.from===a?n.to:n.to===a?n.from:null;i&&i!==a&&!t.includes(i)&&t.push(i)}return t}function Ir(e,a){return{...e,[a]:!e[a]}}function Ls(e,a){return e.reduce((t,n)=>t+(a[n]?1:0),0)}var Qe=require("react/jsx-runtime");function ca({eyebrow:e,text:a,children:t}){return(0,Qe.jsxs)("header",{className:"u04-lead",children:[(0,Qe.jsxs)("div",{className:"u04-lead-copy",children:[(0,Qe.jsx)("span",{className:"u04-eyebrow",children:e}),(0,Qe.jsx)("p",{className:"u04-lead-text",children:a})]}),t?(0,Qe.jsx)("div",{className:"u04-lead-actions",children:t}):null]})}function Fe({tone:e="neutral",icon:a,children:t}){return(0,Qe.jsxs)("span",{className:`u04-pill u04-pill-${e}`,children:[a,(0,Qe.jsx)("span",{children:t})]})}var x0={global:(0,Qe.jsx)(Wa,{size:14,"aria-hidden":"true"}),project:(0,Qe.jsx)(oa,{size:14,"aria-hidden":"true"}),session:(0,Qe.jsx)(Dn,{size:14,"aria-hidden":"true"})},Cs={global:"全局",project:"项目",session:"当前会话"},dp={global:"全局",project:"仅青柚气泡水上新",session:"当前会话"};function xi({scope:e,muted:a=!1}){return(0,Qe.jsxs)("span",{className:`u04-scope-tag u04-scope-${e}${a?" is-muted":""}`,children:[x0[e],(0,Qe.jsx)("span",{children:Cs[e]})]})}function Sa({title:e,citation:a,setDraft:t,notify:n,label:i="引用到草稿",variant:o="primary"}){return(0,Qe.jsxs)("button",{type:"button",className:`u04-btn ${o==="primary"?"u04-btn-primary":"u04-btn-ghost"}`,onClick:()=>{t(l=>ip(l,e,a)),n(`UI 预览：已把《${e}》的引用标注追加到当前草稿；仅保存在本地草稿，未发送，也未写入知识库。`)},children:[(0,Qe.jsx)(za,{size:15,"aria-hidden":"true"}),(0,Qe.jsx)("span",{children:i})]})}function dn({doc:e,selected:a,onSelect:t}){return(0,Qe.jsxs)("button",{type:"button",className:"u04-row u04-doc-row","aria-pressed":a,onClick:t,children:[(0,Qe.jsx)("span",{className:"u04-row-glyph","aria-hidden":"true",children:(0,Qe.jsx)(ga,{size:17})}),(0,Qe.jsxs)("span",{className:"u04-row-copy",children:[(0,Qe.jsx)("span",{className:"u04-row-title",children:e.title}),(0,Qe.jsxs)("span",{className:"u04-row-sub",children:[e.kind," · ",e.version," · ",e.updated]})]}),(0,Qe.jsx)(ze,{className:"u04-row-chevron",size:16,"aria-hidden":"true"})]})}var me=require("react/jsx-runtime"),b0=[{id:"product",label:"产品资料",hint:"口感、规格与常见问答",docIds:["doc-product","doc-faq"]},{id:"rules",label:"规范与流程",hint:"品牌表达规范与审核清单",docIds:["doc-brand","doc-audit"]}];function cp({setDraft:e,notify:a}){let[t,n]=(0,up.useState)("doc-product"),i=hi(va,"corpus"),o=kt(i,t)??i[0],r=l=>i.find(u=>u.id===l);return(0,me.jsxs)("div",{className:"u04 u04-corpus",children:[(0,me.jsx)(ca,{eyebrow:"产品与规则 · 工作区正式典藏（示例）",text:"集中查看产品资料、品牌规范与审核流程。资料不会自动变成全局规则，引用时保留出处与版本。",children:(0,me.jsxs)("button",{type:"button",className:"u04-btn u04-btn-soft",onClick:()=>a("UI 预览：新建产品资料需要接入工作区知识库并手动保存；本次不会创建或写入任何文档。"),children:[(0,me.jsx)(qe,{size:15,"aria-hidden":"true"}),(0,me.jsx)("span",{children:"新建文档"})]})}),(0,me.jsxs)("div",{className:"u04-workbench",children:[(0,me.jsxs)("section",{className:"u04-card u04-pane","aria-label":"产品与规则文档",children:[(0,me.jsxs)("div",{className:"u04-pane-head",children:[(0,me.jsxs)("div",{className:"u04-pane-copy",children:[(0,me.jsx)("h2",{children:"正式典藏"}),(0,me.jsx)("p",{children:"按“产品资料”与“规范与流程”两组浏览；选中文档可查看其可引用规则与出处。"})]}),(0,me.jsx)(Fe,{tone:"ok",icon:(0,me.jsx)(He,{size:13,"aria-hidden":"true"}),children:"只读样例"})]}),(0,me.jsx)("div",{className:"u04-cat-list",children:b0.map(l=>(0,me.jsxs)("section",{className:"u04-cat-group","aria-label":l.label,children:[(0,me.jsxs)("div",{className:"u04-group-head",children:[(0,me.jsx)("h3",{className:"u04-group-title",children:l.label}),(0,me.jsx)("span",{className:"u04-group-hint",children:l.hint})]}),(0,me.jsx)("div",{className:"u04-list",children:l.docIds.map(u=>{let s=r(u);return s?(0,me.jsx)(dn,{doc:s,selected:o.id===s.id,onSelect:()=>n(s.id)},s.id):null})})]},l.id))}),(0,me.jsxs)("div",{className:"u04-hint",children:[(0,me.jsx)(ke,{size:15,"aria-hidden":"true"}),(0,me.jsx)("p",{children:"本页只展示虚构的产品与规则样例，不读取真实商品库、品牌文档或 MyBrain 正式库。"})]})]}),(0,me.jsxs)("aside",{className:"u04-card u04-detail","aria-label":"资料详情",children:[(0,me.jsxs)("div",{className:"u04-detail-head",children:[(0,me.jsx)("span",{className:"u04-eyebrow",children:"资料详情"}),(0,me.jsxs)(Fe,{tone:"neutral",children:[o.kind," · ",o.version]})]}),(0,me.jsx)("h3",{className:"u04-detail-title",children:o.title}),(0,me.jsxs)("p",{className:"u04-detail-subline",children:["工作区正式典藏 · 维护 ",o.owner," · ",o.updated]}),(0,me.jsx)("p",{className:"u04-detail-summary",children:o.summary}),o.rules&&o.rules.length>0?(0,me.jsxs)("div",{className:"u04-detail-section u04-rule-box",children:[(0,me.jsxs)("div",{className:"u04-section-head",children:[(0,me.jsxs)("span",{className:"u04-mini-label",children:[(0,me.jsx)(He,{size:14,"aria-hidden":"true"}),"可引用规则"]}),(0,me.jsx)(Fe,{tone:"ok",children:"已确认 · 示例"})]}),(0,me.jsx)("ol",{className:"u04-rule-list",children:o.rules.map(l=>(0,me.jsx)("li",{children:l},l))})]}):null,(0,me.jsx)("div",{className:"u04-summary-list",children:o.sections.map(l=>(0,me.jsxs)("div",{className:"u04-summary-item",children:[(0,me.jsx)("span",{className:"u04-mini-label",children:l.heading}),(0,me.jsx)("p",{children:l.text})]},l.heading))}),(0,me.jsx)("div",{className:"u04-tag-row",children:o.tags.map(l=>(0,me.jsxs)("span",{className:"u04-tag",children:["#",l]},l))}),(0,me.jsxs)("dl",{className:"u04-facts",children:[(0,me.jsxs)("div",{children:[(0,me.jsx)("dt",{children:"引用出处"}),(0,me.jsx)("dd",{children:o.citation})]}),(0,me.jsxs)("div",{children:[(0,me.jsx)("dt",{children:"内容性质"}),(0,me.jsx)("dd",{children:"离线预览样例 · 不来自 MyBrain 正式库"})]})]}),(0,me.jsxs)("div",{className:"u04-hint",children:[(0,me.jsx)(ke,{size:15,"aria-hidden":"true"}),(0,me.jsx)("p",{children:"资料不会自动变成规则；转为正式规则须经人工确认，并由正式记忆库写入。"})]}),(0,me.jsxs)("div",{className:"u04-actions",children:[(0,me.jsx)(Sa,{title:o.title,citation:o.citation,setDraft:e,notify:a}),(0,me.jsxs)("button",{type:"button",className:"u04-btn u04-btn-soft",onClick:()=>a(`UI 预览：把《${o.title}》转为正式规则需要人工确认并接入 MyBrain；本次不会创建或修改规则，也不会自动确认。`),children:[(0,me.jsx)(ye,{size:15,"aria-hidden":"true"}),(0,me.jsx)("span",{children:"转为规则（预览）"})]})]})]})]})]})}var pp=require("react");var ue=require("react/jsx-runtime"),v0=["product","persona","rule","fact","project","process"];function fp({setDraft:e,notify:a}){let[t,n]=(0,pp.useState)(yt[0].id),i=yt.find(s=>s.id===t)??yt[0],o=sp(vo,i.id),r=lp(vo,i.id),l=yt.filter(s=>r.includes(s.id)),u=(s,d)=>{(s.key==="Enter"||s.key===" ")&&(s.preventDefault(),n(d))};return(0,ue.jsxs)("div",{className:"u04 u04-graph",children:[(0,ue.jsx)(ca,{eyebrow:`神经记忆图谱 · ${yt.length} 个节点 / ${vo.length} 条关联（示例）`,text:"选择节点，查看这条记忆的来源和使用范围。连线只表示示例关联，不代表真实召回、自动注入或任何执行结果。",children:(0,ue.jsx)(Fe,{tone:"neutral",children:"离线 SVG 示意"})}),(0,ue.jsxs)("div",{className:"u04-workbench",children:[(0,ue.jsxs)("section",{className:"u04-card u04-pane u04-graph-pane","aria-label":"记忆关联图谱",children:[(0,ue.jsxs)("div",{className:"u04-pane-head",children:[(0,ue.jsxs)("div",{className:"u04-pane-copy",children:[(0,ue.jsx)("h2",{children:"记忆关联"}),(0,ue.jsx)("p",{children:"点击节点，或用 Tab 聚焦后按 Enter / 空格切换选中项；下方也可快速选择。"})]}),(0,ue.jsx)("div",{className:"u04-legend","aria-label":"节点类型图例",children:v0.map(s=>(0,ue.jsxs)("span",{className:`u04-legend-item u04-kind-${s}`,children:[(0,ue.jsx)("i",{"aria-hidden":"true"}),bo[s]]},s))})]}),(0,ue.jsx)("div",{className:"u04-graph-stage",children:(0,ue.jsxs)("svg",{className:"u04-graph-svg",viewBox:"0 0 100 60",role:"group","aria-label":"记忆关联图谱示例：选择节点查看来源与适用范围",children:[vo.map(s=>{let d=yt.find(b=>b.id===s.from),p=yt.find(b=>b.id===s.to);if(!d||!p)return null;let y=s.from===i.id||s.to===i.id;return(0,ue.jsx)("line",{className:`u04-graph-edge${y?" is-active":""}`,x1:d.x,y1:d.y,x2:p.x,y2:p.y},`${s.from}-${s.to}`)}),yt.map(s=>{let d=s.id===i.id;return(0,ue.jsxs)("g",{className:`u04-graph-node u04-kind-${s.kind}${d?" is-selected":""}`,role:"button",tabIndex:0,"aria-pressed":d,"aria-label":`${s.label}，${bo[s.kind]}节点，查看详情`,onClick:()=>n(s.id),onKeyDown:p=>u(p,s.id),children:[(0,ue.jsx)("circle",{className:"u04-node-hit",cx:s.x,cy:s.y,r:7}),(0,ue.jsx)("circle",{className:"u04-node-ring",cx:s.x,cy:s.y,r:4.4}),(0,ue.jsx)("circle",{className:"u04-node-dot",cx:s.x,cy:s.y,r:3}),(0,ue.jsx)("text",{className:"u04-node-label",x:s.x,y:s.y+8.4,textAnchor:"middle",children:s.label})]},s.id)})]})}),(0,ue.jsx)("div",{className:"u04-node-strip",role:"group","aria-label":"节点快捷选择",children:yt.map(s=>(0,ue.jsxs)("button",{type:"button",className:`u04-node-chip u04-kind-${s.kind}`,"aria-pressed":s.id===i.id,onClick:()=>n(s.id),children:[(0,ue.jsx)("i",{"aria-hidden":"true"}),(0,ue.jsx)("span",{children:s.label}),(0,ue.jsx)("em",{children:bo[s.kind]})]},s.id))})]}),(0,ue.jsxs)("aside",{className:"u04-card u04-detail","aria-label":"节点详情",children:[(0,ue.jsxs)("div",{className:"u04-detail-head",children:[(0,ue.jsx)("span",{className:"u04-eyebrow",children:"节点详情"}),(0,ue.jsx)(Fe,{tone:"neutral",children:bo[i.kind]})]}),(0,ue.jsx)("h3",{className:"u04-detail-title",children:i.label}),(0,ue.jsx)("p",{className:"u04-detail-summary",children:i.summary}),(0,ue.jsxs)("div",{className:"u04-rule-quote",children:[(0,ue.jsx)(za,{size:16,"aria-hidden":"true"}),(0,ue.jsx)("p",{children:i.detail})]}),(0,ue.jsxs)("dl",{className:"u04-facts",children:[(0,ue.jsxs)("div",{children:[(0,ue.jsx)("dt",{children:"来源"}),(0,ue.jsx)("dd",{children:i.source})]}),(0,ue.jsxs)("div",{children:[(0,ue.jsx)("dt",{children:"作用范围"}),(0,ue.jsx)("dd",{children:i.scopeLabel})]}),(0,ue.jsxs)("div",{children:[(0,ue.jsx)("dt",{children:"更新时间"}),(0,ue.jsx)("dd",{children:i.updated})]})]}),(0,ue.jsxs)("div",{className:"u04-detail-section",children:[(0,ue.jsxs)("div",{className:"u04-section-head",children:[(0,ue.jsx)("span",{className:"u04-mini-label",children:"直接关联"}),(0,ue.jsxs)(Fe,{tone:"neutral",children:[l.length," 个节点"]})]}),(0,ue.jsx)("div",{className:"u04-related-list",children:l.map(s=>{let d=o.find(p=>p.from===s.id||p.to===s.id);return(0,ue.jsxs)("button",{type:"button",className:"u04-related-row",onClick:()=>n(s.id),children:[(0,ue.jsx)("i",{className:`u04-related-dot u04-kind-${s.kind}`,"aria-hidden":"true"}),(0,ue.jsx)("span",{className:"u04-related-name",children:s.label}),(0,ue.jsx)("em",{children:d?.label}),(0,ue.jsx)(ze,{size:14,"aria-hidden":"true"})]},s.id)})})]}),(0,ue.jsx)("div",{className:"u04-tag-row",children:i.tags.map(s=>(0,ue.jsxs)("span",{className:"u04-tag",children:["#",s]},s))}),(0,ue.jsxs)("div",{className:"u04-hint",children:[(0,ue.jsx)(Va,{size:15,"aria-hidden":"true"}),(0,ue.jsxs)("p",{children:["图谱只做来源与范围的可视化；引用来自 ",i.source,"，不会自动写入或调用模型。"]})]}),(0,ue.jsx)("div",{className:"u04-actions",children:(0,ue.jsx)(Sa,{title:i.draftTitle,citation:i.citation,setDraft:e,notify:a})})]})]})]})}var bi=require("react");var pa=require("react/jsx-runtime");function Lr({docs:e,selectedId:a,onSelect:t,compact:n=!1,emptyText:i="没有匹配的示例书册。"}){return Ba.some(r=>e.some(l=>l.category===r.id))?(0,pa.jsx)("div",{className:`u04-shelf-scene${n?" is-compact":""}`,children:(0,pa.jsx)("div",{className:"u04-shelf-perspective",children:Ba.map((r,l)=>{let u=e.filter(s=>s.category===r.id);return(0,pa.jsxs)("section",{className:`u04-shelf-layer u04-shelf-${r.id}`,"aria-label":`第 ${l+1} 层：${r.label}`,children:[(0,pa.jsxs)("div",{className:"u04-shelf-label",children:[(0,pa.jsxs)("span",{className:"u04-shelf-index",children:["第 ",l+1," 层"]}),(0,pa.jsx)("span",{className:"u04-shelf-title",children:r.label}),(0,pa.jsxs)("span",{className:"u04-shelf-count",children:[u.length," 本 · ",r.kicker]})]}),(0,pa.jsxs)("div",{className:"u04-shelf-board",children:[u.length>0?u.map((s,d)=>{let p=s.id===a;return(0,pa.jsxs)("button",{type:"button",className:`u04-book u04-book-tone-${d%3+1}${p?" is-selected":""}`,"aria-pressed":p,"aria-label":`《${s.title}》，${r.label}，${s.kind}`,title:`${s.title} · ${s.kind}`,onClick:()=>t(s.id),children:[(0,pa.jsx)("span",{className:"u04-book-band","aria-hidden":"true"}),(0,pa.jsx)("span",{className:"u04-book-spine",children:s.spine}),(0,pa.jsx)("span",{className:"u04-book-dot","aria-hidden":"true"})]},s.id)}):(0,pa.jsx)("span",{className:"u04-shelf-empty",children:"这一层没有匹配的书册"}),(0,pa.jsx)("span",{className:"u04-shelf-edge","aria-hidden":"true"})]})]},r.id)})})}):(0,pa.jsx)("div",{className:"u04-shelf-scene u04-shelf-scene-empty",children:(0,pa.jsx)("p",{className:"u04-empty-inline",children:i})})}var Z=require("react/jsx-runtime"),w0={corpus:wn,styles:Sn,manuals:oa};function mp({setDraft:e,notify:a}){let[t,n]=(0,bi.useState)("category"),[i,o]=(0,bi.useState)("doc-product"),[r,l]=(0,bi.useState)(""),u=(0,bi.useId)(),s=np(va,r),d=kt(s,i),p=d?Ba.find(b=>b.id===d.category):null,y=()=>{a("UI 预览：新建文档需要接入工作区知识库并手动保存；当前离线预览不会创建或写入任何文档。")};return(0,Z.jsxs)("div",{className:"u04 u04-knowledge",children:[(0,Z.jsx)(ca,{eyebrow:`知识库 · ${va.length} 份示例文档 / ${Ba.length} 个分类`,text:"统一管理产品资料、风格范例与项目手册。引用时保留出处；资料不会自动变成全局记忆，也不代表真实文件已接入。",children:(0,Z.jsxs)("button",{type:"button",className:"u04-btn u04-btn-soft",onClick:y,children:[(0,Z.jsx)(qe,{size:15,"aria-hidden":"true"}),(0,Z.jsx)("span",{children:"新建文档"})]})}),(0,Z.jsxs)("div",{className:"u04-workbench",children:[(0,Z.jsxs)("section",{className:"u04-card u04-pane","aria-label":"全部文档",children:[(0,Z.jsxs)("div",{className:"u04-pane-head",children:[(0,Z.jsxs)("div",{className:"u04-pane-copy",children:[(0,Z.jsx)("h2",{children:"全部文档"}),(0,Z.jsx)("p",{children:"按内容归类，或切到书架按用途浏览；两种视图都可选择文档并引用到草稿。"})]}),(0,Z.jsxs)("div",{className:"u04-segmented",role:"group","aria-label":"知识库视图切换",children:[(0,Z.jsxs)("button",{type:"button",className:"u04-seg-btn","aria-pressed":t==="category",onClick:()=>n("category"),children:[(0,Z.jsx)(Ki,{size:15,"aria-hidden":"true"}),(0,Z.jsx)("span",{children:"分类视图"})]}),(0,Z.jsxs)("button",{type:"button",className:"u04-seg-btn","aria-pressed":t==="shelf",onClick:()=>n("shelf"),children:[(0,Z.jsx)(en,{size:15,"aria-hidden":"true"}),(0,Z.jsx)("span",{children:"书架视图"})]})]})]}),(0,Z.jsxs)("div",{className:"u04-search-row",children:[(0,Z.jsxs)("label",{className:"u04-search",htmlFor:u,children:[(0,Z.jsx)(ti,{size:16,"aria-hidden":"true"}),(0,Z.jsx)("input",{id:u,type:"search",value:r,onChange:b=>l(b.target.value),placeholder:"搜索示例文档：产品、口吻、审核…",autoComplete:"off"})]}),r?(0,Z.jsxs)("button",{type:"button",className:"u04-btn u04-btn-ghost u04-btn-sm",onClick:()=>l(""),children:[(0,Z.jsx)(We,{size:14,"aria-hidden":"true"}),(0,Z.jsx)("span",{children:"清空"})]}):(0,Z.jsxs)("span",{className:"u04-search-count",children:["共 ",s.length," 份示例"]})]}),t==="category"?(0,Z.jsx)("div",{className:"u04-cat-list",children:Ba.map(b=>{let h=w0[b.id],z=hi(s,b.id);return(0,Z.jsxs)("section",{className:`u04-cat-group u04-cat-${b.id}`,"aria-label":b.label,children:[(0,Z.jsxs)("div",{className:"u04-cat-head",children:[(0,Z.jsx)("span",{className:"u04-cat-glyph","aria-hidden":"true",children:(0,Z.jsx)(h,{size:18})}),(0,Z.jsxs)("div",{className:"u04-cat-copy",children:[(0,Z.jsx)("h3",{children:b.label}),(0,Z.jsxs)("p",{children:[b.kicker," · ",b.description]})]}),(0,Z.jsxs)("span",{className:"u04-cat-count",children:[z.length," 份"]})]}),z.length>0?(0,Z.jsx)("div",{className:"u04-list",children:z.map(N=>(0,Z.jsx)(dn,{doc:N,selected:d?.id===N.id,onSelect:()=>o(N.id)},N.id))}):(0,Z.jsx)("p",{className:"u04-empty-inline",children:"这个分类下没有匹配的示例文档。"})]},b.id)})}):(0,Z.jsx)(Lr,{docs:s,selectedId:d?.id??null,onSelect:o,compact:!0,emptyText:"没有匹配的示例书册，试试清空搜索或换一个关键词。"})]}),(0,Z.jsx)("aside",{className:"u04-card u04-detail","aria-label":"文档摘要",children:d&&p?(0,Z.jsxs)(Z.Fragment,{children:[(0,Z.jsxs)("div",{className:"u04-detail-head",children:[(0,Z.jsx)("span",{className:"u04-eyebrow",children:"文档摘要"}),(0,Z.jsx)(Fe,{tone:"neutral",children:p.label})]}),(0,Z.jsx)("h3",{className:"u04-detail-title",children:d.title}),(0,Z.jsxs)("p",{className:"u04-detail-subline",children:[d.kind," · ",d.version," · ",d.updated]}),(0,Z.jsx)("p",{className:"u04-detail-summary",children:d.summary}),(0,Z.jsx)("div",{className:"u04-summary-list",children:d.sections.map(b=>(0,Z.jsxs)("div",{className:"u04-summary-item",children:[(0,Z.jsx)("span",{className:"u04-mini-label",children:b.heading}),(0,Z.jsx)("p",{children:b.text})]},b.heading))}),(0,Z.jsx)("div",{className:"u04-tag-row",children:d.tags.map(b=>(0,Z.jsxs)("span",{className:"u04-tag",children:["#",b]},b))}),(0,Z.jsxs)("dl",{className:"u04-facts",children:[(0,Z.jsxs)("div",{children:[(0,Z.jsx)("dt",{children:"归属"}),(0,Z.jsxs)("dd",{children:[p.kicker," · 维护 ",d.owner]})]}),(0,Z.jsxs)("div",{children:[(0,Z.jsx)("dt",{children:"引用出处"}),(0,Z.jsx)("dd",{children:d.citation})]})]}),(0,Z.jsxs)("div",{className:"u04-hint",children:[(0,Z.jsx)(ke,{size:15,"aria-hidden":"true"}),(0,Z.jsx)("p",{children:"引用文档时保留来源。资料不会自动变成全局记忆，仍需人工确认与适用范围授权。"})]}),(0,Z.jsxs)("div",{className:"u04-actions",children:[(0,Z.jsx)(Sa,{title:d.title,citation:d.citation,setDraft:e,notify:a}),(0,Z.jsxs)("button",{type:"button",className:"u04-btn u04-btn-ghost",onClick:()=>a(`UI 预览：完整文档需接入工作区知识库后开放；本次仅展示《${d.title}》的示例摘要。`),children:[(0,Z.jsx)(ga,{size:15,"aria-hidden":"true"}),(0,Z.jsx)("span",{children:"查看全文（预览）"})]})]})]}):(0,Z.jsxs)("div",{className:"u04-empty",children:[(0,Z.jsx)("span",{className:"u04-empty-icon","aria-hidden":"true",children:(0,Z.jsx)(ti,{size:22})}),(0,Z.jsx)("h3",{children:"没有匹配的示例文档"}),(0,Z.jsx)("p",{children:"当前搜索只过滤本页的虚构样例，不会访问真实知识库。清空关键词后再看看。"}),(0,Z.jsxs)("button",{type:"button",className:"u04-btn u04-btn-soft",onClick:()=>l(""),children:[(0,Z.jsx)(We,{size:14,"aria-hidden":"true"}),(0,Z.jsx)("span",{children:"清空搜索"})]})]})})]})]})}var vi=require("react");var te=require("react/jsx-runtime");function y0(){let e={};for(let a of va)for(let t of a.checklist??[])e[t.id]=t.done;return e}function gp({setDraft:e,notify:a}){let[t,n]=(0,vi.useState)(ln[0].id),[i,o]=(0,vi.useState)(ln[0].docIds[0]??null),[r,l]=(0,vi.useState)(y0),u=ln.find(h=>h.id===t)??ln[0],s=(0,vi.useMemo)(()=>{let h=[];for(let z of u.docIds){let N=va.find(x=>x.id===z);N&&h.push(N)}return h},[u]),d=kt(s,i)??s[0],p=h=>{let z=ln.find(N=>N.id===h);z&&(n(z.id),o(z.docIds[0]??null),a(`UI 预览：已切换到示例项目「${z.name}」的资料范围；仅改变本页展示，不读取真实项目文件或切换真实空间。`))},y=h=>{let z=!!r[h.id];l(N=>Ir(N,h.id)),a(`UI 预览：已${z?"取消勾选":"勾选"}「${h.label}」；只更新本页预览，不会写回项目清单、上传文件或通知成员。`)},b=d.checklist?.filter(h=>r[h.id]).length??0;return(0,te.jsxs)("div",{className:"u04 u04-manuals",children:[(0,te.jsx)(ca,{eyebrow:`项目资料与手册 · ${ln.length} 个示例项目`,text:"指定项目相关的简报、方案与操作清单。资料只在当前项目范围内可见，离开项目后不自动共享，也不会变成全局记忆。"}),(0,te.jsxs)("div",{className:"u04-workbench",children:[(0,te.jsxs)("section",{className:"u04-card u04-pane","aria-label":"项目资料与手册",children:[(0,te.jsxs)("div",{className:"u04-pane-head",children:[(0,te.jsxs)("div",{className:"u04-pane-copy",children:[(0,te.jsx)("h2",{children:"选择项目"}),(0,te.jsx)("p",{children:"切换示例项目，查看该项目可见的简报、流程手册与执行清单。"})]}),(0,te.jsx)(Fe,{tone:"accent",children:u.phase})]}),(0,te.jsx)("div",{className:"u04-project-picker",role:"group","aria-label":"选择示例项目",children:ln.map(h=>(0,te.jsxs)("button",{type:"button",className:"u04-project-btn","aria-pressed":u.id===h.id,onClick:()=>p(h.id),children:[(0,te.jsx)("span",{className:"u04-row-glyph","aria-hidden":"true",children:(0,te.jsx)(oa,{size:17})}),(0,te.jsxs)("span",{className:"u04-row-copy",children:[(0,te.jsx)("span",{className:"u04-row-title",children:h.name}),(0,te.jsxs)("span",{className:"u04-row-sub",children:[h.phase," · ",h.updated]})]})]},h.id))}),(0,te.jsxs)("div",{className:"u04-hint",children:[(0,te.jsx)(ke,{size:15,"aria-hidden":"true"}),(0,te.jsx)("p",{children:u.note})]}),(0,te.jsx)("dl",{className:"u04-fact-chips",children:u.facts.map(h=>(0,te.jsxs)("div",{className:"u04-fact-chip",children:[(0,te.jsx)("dt",{children:h.label}),(0,te.jsx)("dd",{children:h.value})]},h.label))}),(0,te.jsxs)("div",{className:"u04-detail-section",children:[(0,te.jsxs)("div",{className:"u04-section-head",children:[(0,te.jsx)("span",{className:"u04-mini-label",children:"项目可见资料"}),(0,te.jsxs)("span",{className:"u04-search-count",children:[s.length," 份示例"]})]}),(0,te.jsx)("div",{className:"u04-list",children:s.map(h=>(0,te.jsx)(dn,{doc:h,selected:d.id===h.id,onSelect:()=>o(h.id)},h.id))})]})]}),(0,te.jsxs)("aside",{className:"u04-card u04-detail","aria-label":"项目文档详情",children:[(0,te.jsxs)("div",{className:"u04-detail-head",children:[(0,te.jsx)("span",{className:"u04-eyebrow",children:"项目文档"}),(0,te.jsxs)(Fe,{tone:"neutral",children:[d.kind," · ",d.version]})]}),(0,te.jsx)("h3",{className:"u04-detail-title",children:d.title}),(0,te.jsxs)("p",{className:"u04-detail-subline",children:[u.name," · 维护 ",d.owner," · ",d.updated]}),(0,te.jsx)("p",{className:"u04-detail-summary",children:d.summary}),(0,te.jsx)("div",{className:"u04-summary-list",children:d.sections.map(h=>(0,te.jsxs)("div",{className:"u04-summary-item",children:[(0,te.jsx)("span",{className:"u04-mini-label",children:h.heading}),(0,te.jsx)("p",{children:h.text})]},h.heading))}),d.checklist&&d.checklist.length>0?(0,te.jsxs)("div",{className:"u04-detail-section",children:[(0,te.jsxs)("div",{className:"u04-section-head",children:[(0,te.jsxs)("span",{className:"u04-mini-label",children:[(0,te.jsx)(mt,{size:14,"aria-hidden":"true"}),"执行清单 · 仅本地预览"]}),(0,te.jsxs)(Fe,{tone:b===d.checklist.length?"ok":"neutral",children:[b," / ",d.checklist.length," 已勾选"]})]}),(0,te.jsx)("ul",{className:"u04-check-list",children:d.checklist.map(h=>{let z=!!r[h.id];return(0,te.jsx)("li",{children:(0,te.jsxs)("label",{className:"u04-check",children:[(0,te.jsx)("input",{type:"checkbox",checked:z,onChange:()=>y(h)}),(0,te.jsx)("span",{className:"u04-check-box","aria-hidden":"true",children:(0,te.jsx)(Ce,{size:12})}),(0,te.jsx)("span",{className:"u04-check-text",children:h.label})]})},h.id)})})]}):null,(0,te.jsx)("div",{className:"u04-tag-row",children:d.tags.map(h=>(0,te.jsxs)("span",{className:"u04-tag",children:["#",h]},h))}),(0,te.jsxs)("dl",{className:"u04-facts",children:[(0,te.jsxs)("div",{children:[(0,te.jsx)("dt",{children:"所属项目"}),(0,te.jsxs)("dd",{children:[u.name,"（示例）"]})]}),(0,te.jsxs)("div",{children:[(0,te.jsx)("dt",{children:"可见范围"}),(0,te.jsx)("dd",{children:u.facts.find(h=>h.label==="资料范围")?.value??"仅参与该项目的岗位可见（示例）"})]}),(0,te.jsxs)("div",{children:[(0,te.jsx)("dt",{children:"引用出处"}),(0,te.jsx)("dd",{children:d.citation})]})]}),(0,te.jsxs)("div",{className:"u04-hint",children:[(0,te.jsx)(ke,{size:15,"aria-hidden":"true"}),(0,te.jsx)("p",{children:"项目资料只在当前项目内取用；跨项目不可见，也不会自动写入全局记忆。勾选仅作交互示意，不保存。"})]}),(0,te.jsxs)("div",{className:"u04-actions",children:[(0,te.jsx)(Sa,{title:d.title,citation:d.citation,setDraft:e,notify:a}),(0,te.jsxs)("button",{type:"button",className:"u04-btn u04-btn-soft",onClick:()=>a(`UI 预览：把清单勾选同步到项目需要接入项目空间并手动保存；本次不会写入项目文件或通知成员（《${d.title}》）。`),children:[(0,te.jsx)(mt,{size:15,"aria-hidden":"true"}),(0,te.jsx)("span",{children:"同步到项目（预览）"})]})]})]})]})]})}var wo=require("react");var oe=require("react/jsx-runtime"),k0=[{value:"all",label:"全部"},{value:"global",label:"全局"},{value:"project",label:"项目"},{value:"session",label:"当前会话"}];function hp({setDraft:e,notify:a}){let[t,n]=(0,wo.useState)("all"),[i,o]=(0,wo.useState)(Xa[0].id),r=(0,wo.useMemo)(()=>ap(Xa,t),[t]),l=tp(r,i),u=d=>d==="all"?Xa.length:Xa.filter(p=>p.scope===d).length,s=()=>{a("UI 预览：新建记忆需要手动填写并确认后写入 MyBrain 正式库；当前离线预览不会创建、保存或自动确认规则。")};return(0,oe.jsxs)("div",{className:"u04 u04-memory",children:[(0,oe.jsx)(ca,{eyebrow:`已确认规则 · ${Xa.length} 条示例`,text:"所有工具共用一个记忆入口，按本次任务的适用范围引用。全局入口不等于全部注入，正式规则仍由 MyBrain 维护。",children:(0,oe.jsxs)("button",{type:"button",className:"u04-btn u04-btn-soft",onClick:s,children:[(0,oe.jsx)(qe,{size:15,"aria-hidden":"true"}),(0,oe.jsx)("span",{children:"新建记忆"})]})}),(0,oe.jsxs)("div",{className:"u04-workbench",children:[(0,oe.jsxs)("section",{className:"u04-card u04-pane","aria-label":"已确认规则列表",children:[(0,oe.jsxs)("div",{className:"u04-pane-head",children:[(0,oe.jsxs)("div",{className:"u04-pane-copy",children:[(0,oe.jsx)("h2",{children:"已确认规则"}),(0,oe.jsx)("p",{children:"先按作用范围筛选，再选择一条查看来源、依据与适用范围。"})]}),(0,oe.jsx)(Fe,{tone:"ok",icon:(0,oe.jsx)(He,{size:13,"aria-hidden":"true"}),children:"人工确认样例"})]}),(0,oe.jsx)("div",{className:"u04-filter-row",role:"group","aria-label":"按作用范围筛选规则",children:k0.map(d=>(0,oe.jsxs)("button",{type:"button",className:"u04-filter-chip","aria-pressed":t===d.value,onClick:()=>n(d.value),children:[(0,oe.jsx)("span",{children:d.label}),(0,oe.jsx)("em",{children:u(d.value)})]},d.value))}),r.length>0?(0,oe.jsx)("div",{className:"u04-list",children:r.map(d=>{let p=l?.id===d.id;return(0,oe.jsxs)("button",{type:"button",className:"u04-row u04-rule-row","aria-pressed":p,onClick:()=>o(d.id),children:[(0,oe.jsx)("span",{className:"u04-row-glyph","aria-hidden":"true",children:(0,oe.jsx)(Va,{size:17})}),(0,oe.jsxs)("span",{className:"u04-row-copy",children:[(0,oe.jsxs)("span",{className:"u04-row-title-line",children:[(0,oe.jsx)("span",{className:"u04-row-title",children:d.title}),(0,oe.jsx)(xi,{scope:d.scope,muted:!p})]}),(0,oe.jsx)("span",{className:"u04-row-sub",children:d.summary}),(0,oe.jsxs)("span",{className:"u04-row-meta",children:[d.category," · ",d.source]})]}),(0,oe.jsx)(ze,{className:"u04-row-chevron",size:16,"aria-hidden":"true"})]},d.id)})}):(0,oe.jsx)("p",{className:"u04-empty-inline",children:"这个作用范围下没有示例规则，切换其他范围再看看。"})]}),l?(0,oe.jsxs)("aside",{className:"u04-card u04-detail","aria-label":"记忆详情",children:[(0,oe.jsxs)("div",{className:"u04-detail-head",children:[(0,oe.jsx)("span",{className:"u04-eyebrow",children:"记忆详情"}),(0,oe.jsx)(Fe,{tone:"ok",icon:(0,oe.jsx)(He,{size:13,"aria-hidden":"true"}),children:"已确认 · 示例"})]}),(0,oe.jsx)("h3",{className:"u04-detail-title",children:l.title}),(0,oe.jsx)("p",{className:"u04-detail-summary",children:l.summary}),(0,oe.jsxs)("div",{className:"u04-rule-quote",children:[(0,oe.jsx)(za,{size:16,"aria-hidden":"true"}),(0,oe.jsx)("p",{children:l.content})]}),(0,oe.jsxs)("dl",{className:"u04-facts",children:[(0,oe.jsxs)("div",{children:[(0,oe.jsx)("dt",{children:"生效范围"}),(0,oe.jsxs)("dd",{children:[(0,oe.jsx)(xi,{scope:l.scope})," ",(0,oe.jsx)("span",{children:dp[l.scope]})]})]}),(0,oe.jsxs)("div",{children:[(0,oe.jsx)("dt",{children:"来源"}),(0,oe.jsx)("dd",{children:l.source})]}),(0,oe.jsxs)("div",{children:[(0,oe.jsx)("dt",{children:"依据"}),(0,oe.jsx)("dd",{children:l.evidence})]}),(0,oe.jsxs)("div",{children:[(0,oe.jsx)("dt",{children:"更新时间"}),(0,oe.jsx)("dd",{children:(0,oe.jsxs)("span",{className:"u04-inline-icon",children:[(0,oe.jsx)(_i,{size:13,"aria-hidden":"true"}),l.updated]})})]})]}),(0,oe.jsx)("div",{className:"u04-tag-row",children:l.tags.map(d=>(0,oe.jsxs)("span",{className:"u04-tag",children:["#",d]},d))}),(0,oe.jsxs)("div",{className:"u04-hint",children:[(0,oe.jsx)(Va,{size:15,"aria-hidden":"true"}),(0,oe.jsx)("p",{children:"自动捕获只生成待确认提案，不会直接改写正式记忆。当前为离线预览，不会写入 MyBrain。"})]}),(0,oe.jsxs)("div",{className:"u04-actions",children:[(0,oe.jsx)(Sa,{title:l.title,citation:l.citation,setDraft:e,notify:a}),(0,oe.jsxs)("button",{type:"button",className:"u04-btn u04-btn-ghost",onClick:()=>a(`UI 预览：编辑「${l.title}」需要接入正式记忆库并经人工确认；本次不会修改任何规则。`),children:[(0,oe.jsx)(xt,{size:15,"aria-hidden":"true"}),(0,oe.jsx)("span",{children:"编辑（预览）"})]})]})]}):(0,oe.jsx)("aside",{className:"u04-card u04-detail","aria-label":"记忆详情",children:(0,oe.jsx)("p",{className:"u04-empty-inline",children:"请选择一条可见的示例规则。"})})]})]})}var Ss=require("react");var V=require("react/jsx-runtime");function xp(e){return e==="ignored"?"muted":e==="staged"?"neutral":"warn"}function bp({notify:e}){let[a,t]=(0,Ss.useState)(_n[0].id),[n,i]=(0,Ss.useState)({}),o=_n.find(p=>p.id===a)??_n[0],r=n[o.id]??"pending",l=rp(_n,n),u=p=>{let y=op(r,p);i(b=>({...b,[o.id]:y})),e(p==="ignore"?`UI 预览：已把提案《${o.title}》标记为「已忽略」；标记只保存在本页内存，未写入正式记忆。`:`UI 预览：已把提案《${o.title}》标记为「已暂存」；标记只保存在本页内存，未写入正式记忆，也不会自动确认。`)},s=()=>{i(p=>({...p,[o.id]:"pending"})),e(`UI 预览：已撤销《${o.title}》的本地预览标记，恢复为「待确认」；未写入或修改任何正式规则。`)},d=()=>{e(`UI 预览：确认写入《${o.title}》需要接入 MyBrain 正式库并完成人工确认；当前离线预览未写入、未发送，也不会自动确认提案。`)};return(0,V.jsxs)("div",{className:"u04 u04-proposals",children:[(0,V.jsx)(ca,{eyebrow:`待确认提案 · ${l.pending} 条待确认 / ${_n.length} 条示例`,text:"自动捕获只生成候选提案；只有人工确认后，才允许写入正式记忆。离线预览没有任何写库或自动确认通道。",children:(0,V.jsxs)("span",{className:"u04-readout",role:"status","aria-live":"polite",children:["待确认 ",(0,V.jsx)("strong",{children:l.pending})," · 已暂存 ",(0,V.jsx)("strong",{children:l.staged})," · 已忽略 ",(0,V.jsx)("strong",{children:l.ignored}),(0,V.jsx)("em",{children:"本地预览标记"})]})}),(0,V.jsxs)("div",{className:"u04-workbench",children:[(0,V.jsxs)("section",{className:"u04-card u04-pane","aria-label":"候选提案列表",children:[(0,V.jsxs)("div",{className:"u04-pane-head",children:[(0,V.jsxs)("div",{className:"u04-pane-copy",children:[(0,V.jsx)("h2",{children:"候选提案"}),(0,V.jsx)("p",{children:"选择一条提案，对照现行规则与候选写法；忽略与暂存只改变本地预览标记。"})]}),(0,V.jsx)(Fe,{tone:"warn",icon:(0,V.jsx)(Ra,{size:13,"aria-hidden":"true"}),children:"待人工确认"})]}),(0,V.jsx)("div",{className:"u04-list",children:_n.map(p=>{let y=n[p.id]??"pending",b=o.id===p.id;return(0,V.jsxs)("button",{type:"button",className:"u04-row u04-proposal-row","aria-pressed":b,onClick:()=>t(p.id),children:[(0,V.jsx)("span",{className:"u04-row-glyph","aria-hidden":"true",children:(0,V.jsx)(ye,{size:17})}),(0,V.jsxs)("span",{className:"u04-row-copy",children:[(0,V.jsxs)("span",{className:"u04-row-title-line",children:[(0,V.jsx)("span",{className:"u04-row-title",children:p.title}),(0,V.jsx)(Fe,{tone:xp(y),children:Is(y)})]}),(0,V.jsxs)("span",{className:"u04-row-sub",children:[p.kind," · 来自",p.source," · ",p.sourceDetail]}),(0,V.jsxs)("span",{className:"u04-row-meta",children:[p.capturedAt," · 建议范围：",p.scopeLabel]})]}),(0,V.jsx)(ze,{className:"u04-row-chevron",size:16,"aria-hidden":"true"})]},p.id)})}),(0,V.jsxs)("div",{className:"u04-hint",children:[(0,V.jsx)(ke,{size:15,"aria-hidden":"true"}),(0,V.jsx)("p",{children:"离线预览未连接 MyBrain，也未运行 memory-engine 的真实捕获；候选内容、来源与时间均为虚构样例。"})]})]}),(0,V.jsxs)("aside",{className:"u04-card u04-detail","aria-label":"提案详情",children:[(0,V.jsxs)("div",{className:"u04-detail-head",children:[(0,V.jsx)("span",{className:"u04-eyebrow",children:"提案详情"}),(0,V.jsx)(Fe,{tone:xp(r),children:Is(r)})]}),(0,V.jsx)("h3",{className:"u04-detail-title",children:o.title}),(0,V.jsxs)("div",{className:"u04-meta-row",children:[(0,V.jsx)(Fe,{tone:"accent",children:o.kind}),(0,V.jsx)(Fe,{tone:"neutral",children:o.scopeLabel}),o.sensitive?(0,V.jsx)(Fe,{tone:"danger",icon:(0,V.jsx)(Ra,{size:13,"aria-hidden":"true"}),children:"高敏感 · 须人工核对"}):null]}),(0,V.jsx)("p",{className:"u04-detail-summary",children:o.why}),(0,V.jsxs)("div",{className:"u04-diff",role:"group","aria-label":"现行规则与候选写法对照",children:[(0,V.jsxs)("div",{className:"u04-diff-col u04-diff-before",children:[(0,V.jsxs)("span",{className:"u04-mini-label",children:[(0,V.jsx)(tn,{size:13,"aria-hidden":"true"}),"现行规则"]}),(0,V.jsx)("p",{children:o.before})]}),(0,V.jsxs)("div",{className:"u04-diff-col u04-diff-after",children:[(0,V.jsxs)("span",{className:"u04-mini-label",children:[(0,V.jsx)(ye,{size:13,"aria-hidden":"true"}),"候选写法 · 未写入"]}),(0,V.jsx)("p",{children:o.after})]})]}),(0,V.jsxs)("div",{className:"u04-evidence",children:[(0,V.jsxs)("span",{className:"u04-mini-label",children:[(0,V.jsx)(Dn,{size:13,"aria-hidden":"true"}),"捕获依据"]}),(0,V.jsx)("p",{children:o.evidence})]}),(0,V.jsxs)("dl",{className:"u04-facts",children:[(0,V.jsxs)("div",{children:[(0,V.jsx)("dt",{children:"来源"}),(0,V.jsxs)("dd",{children:[o.source," · ",o.sourceDetail]})]}),(0,V.jsxs)("div",{children:[(0,V.jsx)("dt",{children:"捕获时间"}),(0,V.jsx)("dd",{children:o.capturedAt})]}),(0,V.jsxs)("div",{children:[(0,V.jsx)("dt",{children:"建议范围"}),(0,V.jsx)("dd",{children:o.scopeLabel})]}),(0,V.jsxs)("div",{children:[(0,V.jsx)("dt",{children:"风险提示"}),(0,V.jsx)("dd",{className:o.sensitive?"u04-risk":void 0,children:o.riskNote})]})]}),(0,V.jsx)("div",{className:"u04-tag-row",children:o.tags.map(p=>(0,V.jsxs)("span",{className:"u04-tag",children:["#",p]},p))}),(0,V.jsxs)("div",{className:"u04-actions",children:[(0,V.jsxs)("button",{type:"button",className:"u04-btn u04-btn-primary",onClick:d,children:[(0,V.jsx)(Ce,{size:15,"aria-hidden":"true"}),(0,V.jsx)("span",{children:"确认写入（预览）"})]}),r==="pending"?(0,V.jsxs)(V.Fragment,{children:[(0,V.jsxs)("button",{type:"button",className:"u04-btn u04-btn-soft",onClick:()=>u("stage"),children:[(0,V.jsx)(xn,{size:15,"aria-hidden":"true"}),(0,V.jsx)("span",{children:"暂存待议"})]}),(0,V.jsxs)("button",{type:"button",className:"u04-btn u04-btn-ghost",onClick:()=>u("ignore"),children:[(0,V.jsx)(We,{size:15,"aria-hidden":"true"}),(0,V.jsx)("span",{children:"忽略"})]})]}):(0,V.jsxs)("button",{type:"button",className:"u04-btn u04-btn-ghost",onClick:s,children:[(0,V.jsx)(En,{size:15,"aria-hidden":"true"}),(0,V.jsx)("span",{children:"撤销本地标记"})]})]}),(0,V.jsx)("p",{className:"u04-footnote",children:"以上按钮均为离线预览：确认不会写入 MyBrain，忽略与暂存只是本页内存中的展示标记，刷新后恢复「待确认」。"})]})]})]})}var Ns=require("react");var le=require("react/jsx-runtime");function vp({notify:e}){let[a,t]=(0,Ns.useState)("global"),[n,i]=(0,Ns.useState)(Jc),o=kr.find(s=>s.id===a)??kr[0],r=Xa.filter(s=>s.scope===a),l=Ls(Xa.map(s=>s.id),n),u=(s,d)=>{let p=!n[s];i(b=>Ir(b,s));let y=Cs[Xa.find(b=>b.id===s)?.scope??"global"];e(`UI 预览：已${p?"打开":"关闭"}「${d}」的引用预览开关（${y}）；只改变本页计数，不会修改真实注入范围或写入记忆库。`)};return(0,le.jsxs)("div",{className:"u04 u04-scope",children:[(0,le.jsx)(ca,{eyebrow:"范围示意 · 全局 → 项目 → 当前会话",text:"范围越窄，使用对象越具体。全局入口只代表可以被找到，不代表每次对话都会自动带入；开关仅作离线预览。",children:(0,le.jsxs)("span",{className:"u04-readout",role:"status","aria-live":"polite",children:["本次预计引用 ",(0,le.jsx)("strong",{children:l})," / ",Xa.length," 条",(0,le.jsx)("em",{children:"离线预览"})]})}),(0,le.jsxs)("div",{className:"u04-workbench",children:[(0,le.jsxs)("section",{className:"u04-card u04-pane","aria-label":"作用范围层级",children:[(0,le.jsxs)("div",{className:"u04-pane-head",children:[(0,le.jsxs)("div",{className:"u04-pane-copy",children:[(0,le.jsx)("h2",{children:"哪些记忆可以被引用？"}),(0,le.jsx)("p",{children:"从全局到本次会话，选择层级查看可被引用的规则与默认启用情况。"})]}),(0,le.jsx)(Fe,{tone:"accent",children:"离线样例"})]}),(0,le.jsx)("div",{className:"u04-scope-list",children:kr.map((s,d)=>{let p=Xa.filter(h=>h.scope===s.id),y=Ls(p.map(h=>h.id),n),b=a===s.id;return(0,le.jsxs)("button",{type:"button",className:"u04-row u04-scope-row","aria-pressed":b,onClick:()=>t(s.id),children:[(0,le.jsx)("span",{className:"u04-scope-index","aria-hidden":"true",children:d+1}),(0,le.jsxs)("span",{className:"u04-row-copy",children:[(0,le.jsxs)("span",{className:"u04-row-title-line",children:[(0,le.jsx)("span",{className:"u04-row-title",children:s.label}),(0,le.jsx)(xi,{scope:s.id,muted:!b}),(0,le.jsxs)("span",{className:"u04-scope-count",children:[y," / ",p.length," 条参与预览"]})]}),(0,le.jsx)("span",{className:"u04-row-sub",children:s.caption}),(0,le.jsx)("span",{className:"u04-row-meta",children:s.useMode})]}),(0,le.jsx)(ze,{className:"u04-row-chevron",size:16,"aria-hidden":"true"})]},s.id)})}),(0,le.jsxs)("div",{className:"u04-scope-track","aria-hidden":"true",children:[(0,le.jsx)("span",{className:"u04-scope-track-node",children:"全局"}),(0,le.jsx)("i",{}),(0,le.jsx)("span",{className:"u04-scope-track-node",children:"项目"}),(0,le.jsx)("i",{}),(0,le.jsx)("span",{className:"u04-scope-track-node",children:"当前会话"})]}),(0,le.jsxs)("div",{className:"u04-hint",children:[(0,le.jsx)(ke,{size:15,"aria-hidden":"true"}),(0,le.jsx)("p",{children:"离线预览不读取 MyBrain 或 memory-engine 的真实范围配置；这些层级与数量均为虚构样例，仅用于说明交互。"})]})]}),(0,le.jsxs)("aside",{className:"u04-card u04-detail","aria-label":"范围详情",children:[(0,le.jsxs)("div",{className:"u04-detail-head",children:[(0,le.jsx)("span",{className:"u04-eyebrow",children:"范围详情"}),(0,le.jsx)(xi,{scope:o.id})]}),(0,le.jsxs)("h3",{className:"u04-detail-title",children:[o.label," · ",o.caption]}),(0,le.jsx)("p",{className:"u04-detail-summary",children:o.description}),(0,le.jsxs)("dl",{className:"u04-facts",children:[(0,le.jsxs)("div",{children:[(0,le.jsx)("dt",{children:"取用方式"}),(0,le.jsx)("dd",{children:o.useMode})]}),(0,le.jsxs)("div",{children:[(0,le.jsx)("dt",{children:"可见对象"}),(0,le.jsx)("dd",{children:o.visibility})]}),(0,le.jsxs)("div",{children:[(0,le.jsx)("dt",{children:"边界提示"}),(0,le.jsx)("dd",{children:o.boundary})]})]}),(0,le.jsxs)("div",{className:"u04-detail-section",children:[(0,le.jsxs)("div",{className:"u04-section-head",children:[(0,le.jsx)("span",{className:"u04-mini-label",children:"该范围下的规则"}),(0,le.jsxs)(Fe,{tone:"neutral",children:[r.length," 条示例"]})]}),(0,le.jsx)("ul",{className:"u04-switch-list",children:r.map(s=>{let d=!!n[s.id];return(0,le.jsxs)("li",{className:"u04-switch-row",children:[(0,le.jsxs)("div",{className:"u04-switch-copy",children:[(0,le.jsx)("span",{className:"u04-switch-title",children:s.title}),(0,le.jsx)("span",{className:"u04-switch-sub",children:s.summary})]}),(0,le.jsx)("span",{className:`u04-switch-state${d?" is-on":""}`,children:d?"参与预览":"不自动注入"}),(0,le.jsx)("button",{type:"button",role:"switch","aria-checked":d,"aria-label":`${s.title}：是否参与本次引用预览`,className:"u04-switch",onClick:()=>u(s.id,s.title),children:(0,le.jsx)("span",{className:"u04-switch-thumb","aria-hidden":"true"})})]},s.id)})})]}),(0,le.jsxs)("div",{className:"u04-hint",children:[(0,le.jsx)(Va,{size:15,"aria-hidden":"true"}),(0,le.jsx)("p",{children:"开关只改变本页的离线预览计数：不修改真实注入范围，也不写入 MyBrain 或 memory-engine。"})]})]})]})]})}var wp=require("react");var Ie=require("react/jsx-runtime");function yp({setDraft:e,notify:a}){let[t,n]=(0,wp.useState)(va[0].id),i=kt(va,t)??va[0],o=Ba.findIndex(u=>u.id===i.category),r=Ba[o]??Ba[0],l=Ba.map((u,s)=>`第 ${s+1} 层 ${u.label}`).join(" / ");return(0,Ie.jsxs)("div",{className:"u04 u04-shelf",children:[(0,Ie.jsx)(ca,{eyebrow:`3D 书架 · ${Ba.length} 层 / ${va.length} 本示例资料`,text:"按用途分层浏览参考资料：产品与规则、人设与写作风格、项目资料与手册。点击书脊查看示例摘要，引用时保留出处。",children:(0,Ie.jsx)(Fe,{tone:"neutral",icon:(0,Ie.jsx)(en,{size:13,"aria-hidden":"true"}),children:"纯 CSS 透视示意"})}),(0,Ie.jsxs)("div",{className:"u04-workbench",children:[(0,Ie.jsxs)("section",{className:"u04-card u04-pane u04-shelf-pane","aria-label":"分层书架",children:[(0,Ie.jsxs)("div",{className:"u04-pane-head",children:[(0,Ie.jsxs)("div",{className:"u04-pane-copy",children:[(0,Ie.jsx)("h2",{children:"分层书架"}),(0,Ie.jsx)("p",{children:l})]}),(0,Ie.jsx)(Fe,{tone:"accent",icon:(0,Ie.jsx)(Jt,{size:13,"aria-hidden":"true"}),children:"点击书脊查看摘要"})]}),(0,Ie.jsx)(Lr,{docs:va,selectedId:i.id,onSelect:n})]}),(0,Ie.jsxs)("aside",{className:"u04-card u04-detail","aria-label":"书册摘要",children:[(0,Ie.jsxs)("div",{className:"u04-detail-head",children:[(0,Ie.jsx)("span",{className:"u04-eyebrow",children:"书册摘要"}),(0,Ie.jsxs)(Fe,{tone:"accent",children:["第 ",o+1," 层 · ",r.label]})]}),(0,Ie.jsx)("h3",{className:"u04-detail-title",children:i.title}),(0,Ie.jsxs)("p",{className:"u04-detail-subline",children:[i.kind," · ",i.version," · ",r.kicker]}),(0,Ie.jsx)("p",{className:"u04-detail-summary",children:i.summary}),(0,Ie.jsx)("div",{className:"u04-summary-list",children:i.sections.slice(0,2).map(u=>(0,Ie.jsxs)("div",{className:"u04-summary-item",children:[(0,Ie.jsx)("span",{className:"u04-mini-label",children:u.heading}),(0,Ie.jsx)("p",{children:u.text})]},u.heading))}),(0,Ie.jsx)("div",{className:"u04-tag-row",children:i.tags.map(u=>(0,Ie.jsxs)("span",{className:"u04-tag",children:["#",u]},u))}),(0,Ie.jsxs)("dl",{className:"u04-facts",children:[(0,Ie.jsxs)("div",{children:[(0,Ie.jsx)("dt",{children:"所在层"}),(0,Ie.jsxs)("dd",{children:["第 ",o+1," 层 · ",r.label," · ",r.kicker]})]}),(0,Ie.jsxs)("div",{children:[(0,Ie.jsx)("dt",{children:"维护与更新"}),(0,Ie.jsxs)("dd",{children:[i.owner," · ",i.updated]})]}),(0,Ie.jsxs)("div",{children:[(0,Ie.jsx)("dt",{children:"引用出处"}),(0,Ie.jsx)("dd",{children:i.citation})]})]}),(0,Ie.jsxs)("div",{className:"u04-hint",children:[(0,Ie.jsx)(ke,{size:15,"aria-hidden":"true"}),(0,Ie.jsx)("p",{children:"3D 书架只是本页的 CSS 透视示意，不加载模型、图片或真实文件；书册内容均为虚构样例。"})]}),(0,Ie.jsxs)("div",{className:"u04-actions",children:[(0,Ie.jsx)(Sa,{title:i.title,citation:i.citation,setDraft:e,notify:a}),(0,Ie.jsxs)("button",{type:"button",className:"u04-btn u04-btn-ghost",onClick:()=>a(`UI 预览：完整文档需接入工作区知识库后开放；本次仅展示《${i.title}》的示例摘要，不会读取真实文件。`),children:[(0,Ie.jsx)(en,{size:15,"aria-hidden":"true"}),(0,Ie.jsx)("span",{children:"查看全文（预览）"})]})]})]})]})]})}var kp=require("react");var ae=require("react/jsx-runtime");function Ip({setDraft:e,notify:a}){let[t,n]=(0,kp.useState)("doc-persona"),i=hi(va,"styles"),o=kt(i,t)??i[0];return(0,ae.jsxs)("div",{className:"u04 u04-styles",children:[(0,ae.jsx)(ca,{eyebrow:`人设与写作风格 · 1 张人设卡 / ${i.length} 份风格文档（示例）`,text:"账号人设、表达偏好与代表样例分开管理。风格只作参考，不自动改写你的草稿，也不替代产品事实与项目约束。",children:(0,ae.jsxs)("button",{type:"button",className:"u04-btn u04-btn-soft",onClick:()=>a("UI 预览：新建风格文档需要接入人设档案并手动保存；本次不会创建或写入任何文档。"),children:[(0,ae.jsx)(qe,{size:15,"aria-hidden":"true"}),(0,ae.jsx)("span",{children:"新建风格文档"})]})}),(0,ae.jsxs)("div",{className:"u04-workbench",children:[(0,ae.jsxs)("section",{className:"u04-card u04-pane","aria-label":"人设与风格资料",children:[(0,ae.jsxs)("div",{className:"u04-pane-head",children:[(0,ae.jsxs)("div",{className:"u04-pane-copy",children:[(0,ae.jsx)("h2",{children:"账号人设"}),(0,ae.jsx)("p",{children:"人设只影响表达方式，不替代产品事实与项目约束。"})]}),(0,ae.jsx)(Fe,{tone:"accent",children:"虚构人设"})]}),(0,ae.jsxs)("div",{className:"u04-persona-card",children:[(0,ae.jsx)("span",{className:"u04-persona-avatar","aria-hidden":"true",children:gi.monogram}),(0,ae.jsxs)("div",{className:"u04-persona-copy",children:[(0,ae.jsx)("h3",{children:gi.name}),(0,ae.jsx)("p",{className:"u04-persona-role",children:gi.role}),(0,ae.jsx)("p",{className:"u04-persona-positioning",children:gi.positioning}),(0,ae.jsx)("div",{className:"u04-tag-row",children:gi.keywords.map(r=>(0,ae.jsx)("span",{className:"u04-tag u04-tag-accent",children:r},r))})]}),(0,ae.jsxs)("button",{type:"button",className:"u04-btn u04-btn-ghost u04-btn-sm",onClick:()=>a("UI 预览：编辑人设卡需要接入人设档案并手动保存；本次不会修改人设、影响召回或写入记忆库。"),children:[(0,ae.jsx)(xt,{size:14,"aria-hidden":"true"}),(0,ae.jsx)("span",{children:"编辑（预览）"})]})]}),(0,ae.jsxs)("div",{className:"u04-detail-section",children:[(0,ae.jsxs)("div",{className:"u04-section-head",children:[(0,ae.jsxs)("span",{className:"u04-mini-label",children:[(0,ae.jsx)(io,{size:14,"aria-hidden":"true"}),"表达偏好 · 建议与避免"]}),(0,ae.jsx)("span",{className:"u04-search-count",children:"示例口径"})]}),(0,ae.jsx)("ul",{className:"u04-pref-list",children:ep.map(r=>(0,ae.jsxs)("li",{className:"u04-pref-item",children:[(0,ae.jsx)("span",{className:"u04-pref-scene",children:r.scene}),(0,ae.jsxs)("div",{className:"u04-pref-cols",children:[(0,ae.jsxs)("span",{className:"u04-pref-good",children:[(0,ae.jsx)(Ce,{size:13,"aria-hidden":"true"}),(0,ae.jsx)("span",{children:r.prefer})]}),(0,ae.jsxs)("span",{className:"u04-pref-bad",children:[(0,ae.jsx)(We,{size:13,"aria-hidden":"true"}),(0,ae.jsxs)("span",{children:["避免：",r.avoid]})]})]})]},r.id))})]}),(0,ae.jsxs)("div",{className:"u04-detail-section",children:[(0,ae.jsxs)("div",{className:"u04-section-head",children:[(0,ae.jsxs)("span",{className:"u04-mini-label",children:[(0,ae.jsx)(wn,{size:14,"aria-hidden":"true"}),"风格文档"]}),(0,ae.jsxs)("span",{className:"u04-search-count",children:[i.length," 份示例"]})]}),(0,ae.jsx)("div",{className:"u04-list",children:i.map(r=>(0,ae.jsx)(dn,{doc:r,selected:o.id===r.id,onSelect:()=>n(r.id)},r.id))})]})]}),(0,ae.jsxs)("aside",{className:"u04-card u04-detail","aria-label":"风格文档详情",children:[(0,ae.jsxs)("div",{className:"u04-detail-head",children:[(0,ae.jsx)("span",{className:"u04-eyebrow",children:"风格文档"}),(0,ae.jsxs)(Fe,{tone:"neutral",children:[o.kind," · ",o.version]})]}),(0,ae.jsx)("h3",{className:"u04-detail-title",children:o.title}),(0,ae.jsxs)("p",{className:"u04-detail-subline",children:["维护 ",o.owner," · ",o.updated," · 约 ",o.minutes," 分钟阅读"]}),(0,ae.jsx)("p",{className:"u04-detail-summary",children:o.summary}),o.sampleExcerpt?(0,ae.jsxs)("blockquote",{className:"u04-excerpt",children:[(0,ae.jsx)(za,{size:16,"aria-hidden":"true"}),(0,ae.jsx)("p",{children:o.sampleExcerpt}),(0,ae.jsx)("cite",{children:"代表样例 · 虚构内容"})]}):null,(0,ae.jsx)("div",{className:"u04-summary-list",children:o.sections.map(r=>(0,ae.jsxs)("div",{className:"u04-summary-item",children:[(0,ae.jsx)("span",{className:"u04-mini-label",children:r.heading}),(0,ae.jsx)("p",{children:r.text})]},r.heading))}),(0,ae.jsx)("div",{className:"u04-tag-row",children:o.tags.map(r=>(0,ae.jsxs)("span",{className:"u04-tag",children:["#",r]},r))}),(0,ae.jsx)("dl",{className:"u04-facts",children:(0,ae.jsxs)("div",{children:[(0,ae.jsx)("dt",{children:"引用出处"}),(0,ae.jsx)("dd",{children:o.citation})]})}),(0,ae.jsxs)("div",{className:"u04-hint",children:[(0,ae.jsx)(ke,{size:15,"aria-hidden":"true"}),(0,ae.jsx)("p",{children:"风格只作为写作参考；引用不会自动改写草稿，也不会替代产品事实与项目约束。"})]}),(0,ae.jsxs)("div",{className:"u04-actions",children:[(0,ae.jsx)(Sa,{title:o.title,citation:o.citation,setDraft:e,notify:a}),(0,ae.jsxs)("button",{type:"button",className:"u04-btn u04-btn-soft",onClick:()=>a(`UI 预览：设为默认风格需要接入人设设置并手动保存；本次不会修改人设或影响真实召回（涉及《${o.title}》）。`),children:[(0,ae.jsx)(Sn,{size:15,"aria-hidden":"true"}),(0,ae.jsx)("span",{children:"设为默认风格（预览）"})]})]})]})]})]})}var Lp=Ka({pageId:"memory",component:hp},{pageId:"scope",component:vp},{pageId:"proposals",component:bp},{pageId:"graph",component:fp},{pageId:"knowledge",component:mp},{pageId:"corpus",component:cp},{pageId:"styles",component:Ip},{pageId:"manuals",component:gp},{pageId:"shelf",component:yp});var So=require("react");function Cp(e,a){let t=a.trim();if(!t)return{next:e,added:!1};let n=e.replace(/\r\n/g,`
`);return n.includes(t)?{next:e,added:!1}:n.trim()?{next:`${n.trimEnd()}

${t}`,added:!0}:{next:t,added:!0}}function Qa(e){return Array.from(e.replace(/\s+/g,"")).length}function Sp(e){return Array.from(e).length}function Le(e,a){let t=a.trim();return`${e}：${t||"（待补充）"}`}var Cr=[{id:"neighbor",label:"邻家分享",summary:"像给隔壁工位的同事递一杯茶，先讲自己的真实感受。",keywords:"松弛 · 具体 · 有同理心",sample:"说真的，我第一次泡它，只是为了少喝一口奶茶。"},{id:"consultant",label:"克制顾问",summary:"先给判断，再拆依据；少用形容词，多讲条件与取舍。",keywords:"冷静 · 有条理 · 留余地",sample:"如果你只在意三件事——不甜、不苦、不用烧水，那它值得试。"},{id:"host",label:"热忱主理人",summary:"从原料与工艺讲起，把做产品的认真讲成看得见的细节。",keywords:"有温度 · 细节控 · 有主张",sample:"这袋茶我们改了四次配比，才把青柑香留在现在这个位置。"},{id:"sharp",label:"犀利拆解",summary:"先指出常见误区，再用对比把结论说清楚，不绕弯子。",keywords:"直接 · 对照 · 有锋芒",sample:"别急着用热水冲。青柑乌龙用冷水泡，反而更清甜。"}];function yo(e){return Cr.find(a=>a.id===e)??Cr[0]}var Ps={account:"阿澄的工位茶单",tagline:"把工位下午三点，泡成一杯不费劲的好茶。",audience:"22–35 岁、久坐办公室、想喝点有味道又怕糖的上班族",voice:"先给结论，再讲体感；常用「说真的」「简单说」",pillars:"周一工位茶单 · 周三配料表拆解 · 周五冷泡实测",boundaries:"不承诺疗效或减脂；不制造身材焦虑；不贬低竞品；不编造检测数据。",styleId:"neighbor"};function Np(e){let a=yo(e.styleId);return["【人设账号卡 · 示例】",Le("账号",e.account),Le("一句话定位",e.tagline),Le("目标读者",e.audience),`表达风格：${a.label}（${a.keywords}）`,Le("语气关键词",e.voice),Le("内容支柱",e.pillars),Le("写作边界",e.boundaries)].join(`
`)}var Ms={account:"阿澄的工位茶单",identity:"山野冷萃联合主理人 · 前快消品牌内容策划（示例身份）",tagline:"不劝你戒奶茶，只帮你把下午那杯泡得更好喝。",audience:"22–35 岁、每天在工位坐满 8 小时的上班族，以及刚入职场、想低成本改善下午茶的新人。",painPoints:"想喝有味道的饮品又怕糖；想自己泡茶但嫌烧水洗杯麻烦；看了很多配料表术语，还是不知道怎么选。",brandStory:"我在办公室喝了五年下午茶，最常做的动作是：在奶茶软件里加入购物车，再默默删掉。后来开始自己带茶，又发现烧水、洗杯、等降温，每一步都在劝退。山野冷萃想做的，是把「认真喝一杯好茶」的门槛降到一只手就能完成。",catchphrases:"先别急着烧水。 / 好喝这件事，可以省事一点。 / 配料表不会骗人，但口味要自己试。",columns:"周一工位茶单（场景种草） / 周三配料表拆解（知识科普） / 周五冷泡实测（对比测评）",sample:"第一次冷泡青柑乌龙，我只用了半瓶常温矿泉水，放进冰箱就去开会了。回来的时候茶汤是浅浅的金色，入口先是青柑的清香，咽下去才慢慢返出乌龙的回甘。那一刻我确认：省事的茶，也可以是好喝的茶。",boundaries:"不承诺疗效或减脂；不制造身材焦虑；不贬低竞品；不编造检测数据；商务合作单独标注，不与日常推荐混写。",styleId:"consultant"};function Pp(e){let a=yo(e.styleId);return["【人设档案 · 示例】",Le("账号",e.account),Le("身份背景",e.identity),Le("一句话定位",e.tagline),Le("目标读者",e.audience),Le("受众痛点",e.painPoints),`表达风格：${a.label}（${a.keywords}）`,Le("品牌故事",e.brandStory),Le("口头禅",e.catchphrases),Le("内容栏目",e.columns),Le("代表样例",e.sample),Le("写作边界",e.boundaries)].join(`
`)}var Ds={name:"山野冷萃 · 青柑乌龙",category:"无糖冷泡茶（袋泡）",spec:"8g × 12 袋 / 盒；单袋独立铝箔包装",price:"49 元 / 盒（建议零售价）",ingredients:"乌龙茶、青柑皮、柑橘果皮提取物；0 糖、0 脂肪配方。",craft:"整叶乌龙轻度焙火，青柑皮低温干燥；支持冷水直接浸泡，冷藏 4 小时风味最佳。",audience:"办公室久坐人群、控糖人群、出差与通勤时想喝有味道饮品的人。",sellingPoints:["冷水也能出香：不用烧水，一瓶常温水即可冷泡。","青柑配乌龙：果香在前、茶韵在后，不靠甜味撑口感。","独立小袋：8g 一袋，放进口袋或抽屉，办公室随取随泡。"],caution:"避免使用「刮油、降糖、治疗」等功效化表述；冲泡时间与风味描述需与真实检测保持一致。",masterDoc:`【产品一页纸 · 示例母文档】
一、它是什么
山野冷萃·青柑乌龙是一款面向办公室人群的无糖冷泡茶。把「烧水、洗杯、等茶凉」压缩成三步：撕袋、放进随行杯、加常温水。

二、为什么做它
下午三点，很多人想要的不是第二杯咖啡，而是一口有味道、又不甜腻的水。瓶装茶饮方便但口味单一，传统热泡茶又需要设备与时间。

三、怎么泡
8g 茶袋 + 500ml 常温水，室温静置 2 小时或冷藏 4 小时。风味最清甜的时间窗是 4–6 小时，不建议隔夜。

四、怎么讲
先说场景，再说「不用烧水、0 糖、独立小袋」三个理由；口感上诚实描述青柑果香与乌龙回甘，不夸大。

五、不能说什么
不承诺疗效、减脂、降糖；不把「0 糖」延伸成「随便喝」。价格、规格与保质期以正式产品资料为准。`};function Mp(e){let a=[e.name,e.category,e.spec,e.price,e.ingredients,e.craft,e.audience,e.sellingPoints,e.caution,e.masterDoc];return{filled:a.filter(n=>typeof n=="string"?n.trim().length>0:n.some(i=>i.trim().length>0)).length,total:a.length}}function Dp(e){let a=e.sellingPoints.filter(t=>t.trim()).map((t,n)=>`${n+1}. ${t.trim()}`);return["【产品中心 · 资料卡（示例）】",Le("产品名",e.name),Le("品类",e.category),Le("规格",e.spec),Le("建议零售价",e.price),Le("配方与成分",e.ingredients),Le("工艺与冲泡",e.craft),Le("适用人群",e.audience),`核心卖点：
${a.length>0?a.join(`
`):"（待补充）"}`,Le("表达注意",e.caution),`母文档：
${e.masterDoc.trim()||"（待补充）"}`].join(`
`)}var As={coreAudience:"22–35 岁、每天在工位坐 6 小时以上、下午想喝有味道饮品又在意糖分的上班族；也包括经常出差、住酒店不方便烧水的人。",painPoints:"奶茶和含糖饮料喝完有负担；热泡茶要烧水、洗杯、等降温；无糖瓶装茶选择少，常被评价为「像喝水」。",scenes:"下午三点的工位、连续开会后的间隙、通勤地铁上提前泡好、出差住酒店用矿泉水冷泡。",alternatives:"含糖瓶装茶饮与现制奶茶、便利店热泡茶、咖啡、自己买散茶配茶具。",differences:"与含糖茶饮比，0 糖且果香来自青柑皮；与热泡茶比，冷泡不苦、无需热水；与普通无糖茶比，青柑香气更有辨识度，独立小袋更适合随行。",proof:"计划用三组真实测评支撑：4 小时冷泡风味记录、与 3 款无糖瓶装茶的盲测偏好、办公室 30 人一周复泡意愿。当前均未执行，仅作方案示例。",claim:"给办公室下午三点的一杯无糖冷泡青柑乌龙：不用烧水，拧开一瓶常温矿泉水就能泡。",guardrail:"对外不使用「减脂、刮油、降糖、提神抗疲劳」等功效词；「不苦」「果香」以真实评测记录为准；价格与规格发布前二次校验。"},I0=[{id:"coreAudience",label:"核心人群具体到生活状态"},{id:"scenes",label:"至少写清两个消费场景"},{id:"differences",label:"差异点有明确参照对象"},{id:"proof",label:"支撑证据注明是否已执行"},{id:"claim",label:"一句话主张包含人群与利益"},{id:"guardrail",label:"写出对外表达的合规边界"}];function Ap(e){return I0.map(a=>{let t=e[a.id].trim().length,n=a.id==="claim"?t>0&&t<=60:t>=8;return{id:a.id,label:a.label,ok:n,detail:a.id==="claim"?`主张 ${t}/60 字`:t>0?`已写 ${t} 字`:"尚未填写"}})}function Tp(e){return["【产品定位 · 一页纸（示例）】",Le("核心人群",e.coreAudience),Le("人群痛点",e.painPoints),Le("典型场景",e.scenes),Le("现有替代方案",e.alternatives),Le("差异点",e.differences),Le("支撑证据",e.proof),Le("一句话定位",e.claim),Le("表达边界",e.guardrail)].join(`
`)}var Ts="山野冷萃青柑乌龙新品上市：0 糖、不用烧水、青柑配乌龙，面向办公室下午三点想喝点有味道的人。",zs=[{id:"curiosity",label:"好奇"},{id:"scene",label:"场景"},{id:"benefit",label:"利益"},{id:"contrarian",label:"反常识"},{id:"list",label:"清单"}];function wi(e){return e==="all"?"全部":e==="custom"?"我的草稿":zs.find(a=>a.id===e)?.label??"其他"}var zp=[{id:"t01",angle:"curiosity",title:"办公室下午三点，为什么同事都在泡一袋青柑？",why:"用「同事都在做」制造轻微从众好奇，不点名品牌，留出点开理由。",placement:"封面大字 · 信息流首行"},{id:"t02",angle:"scene",title:"开会前 3 分钟，我把奶茶换成了这杯青柑乌龙",why:"具体时间点加可复制的替代动作，让读者立刻想到自己的下午。",placement:"小红书标题 · 短视频开场"},{id:"t03",angle:"benefit",title:"0 糖也能有果香？这杯冷泡茶把下午的嘴馋接住了",why:"把「0 糖」与「有果香」的疑问摆出来，再用「嘴馋」贴近真实动机。",placement:"信息流投放 · 商品卡"},{id:"t04",angle:"contrarian",title:"冷泡茶不苦，可能不是茶叶的功劳",why:"反常识句式让人想看解释，正文可以自然带出青柑皮与冷泡工艺。",placement:"公众号次条 · 视频封面"},{id:"t05",angle:"list",title:"工位抽屉里常备的 5 样东西，第 4 样救了我的下午",why:"清单加悬念数字，信息密度高，适合收藏型笔记。",placement:"小红书收藏向 · 微信次条"},{id:"t06",angle:"scene",title:"只有一瓶矿泉水，也能泡出一杯像样的乌龙茶",why:"把「不用烧水」的条件限制变成画面，适合出差与办公室场景。",placement:"短视频口播开头 · 朋友圈"},{id:"t07",angle:"curiosity",title:"第一口像橘子皮，第二口才懂它的好",why:"用真实、略带反差的口感描述勾起好奇，同时管理预期。",placement:"测评笔记 · 评论区置顶"},{id:"t08",angle:"benefit",title:"不用烧水、不用洗杯子，打工人下午茶可以这么省事",why:"连续两个「不用」直接说清省事利益，目标人群一眼能懂。",placement:"职场号转载 · 信息流"},{id:"t09",angle:"contrarian",title:"别急着用热水泡青柑乌龙，冷着喝反而更清甜",why:"以纠错口吻给出行动指令，能激发「我是不是泡错了」的点击。",placement:"公众号主标题 · 短视频钩子"},{id:"t10",angle:"list",title:"三分钟能做完的工位下午茶，我只留了这一个办法",why:"「三分钟」降低行动门槛，「只留一个」强化推荐感。",placement:"收藏向笔记 · 社群分享"}];function Rp(e,a){return a==="all"?[...e]:e.filter(t=>t.angle===a)}function Sr(e,a){return a==="all"?e.length:e.filter(t=>t.angle===a).length}function Ep(e){return[`【标题引用 · ${wi(e.angle)}】`,`标题：${e.title}`,`切入角度：${wi(e.angle)}`,`适用位置：${e.placement}`,`为什么可能有效：${e.why}`].join(`
`)}function Bp(e,a){let t=a.trim();return{id:`custom-${e}`,angle:"custom",title:t,why:"由你在本页补充的标题草稿，未经过外部数据验证。",placement:"自定义候选 · 待人工评估"}}var Rs={title:"三十秒讲清：办公室下午三点，怎么泡一杯青柑乌龙",goal:"新品上市种草｜让办公室人群记住「不用烧水、0 糖、青柑乌龙」三个关键词。",shots:[{id:"v1",title:"开场钩子",duration:3,visual:"办公室下午三点，主角盯着电脑，手边是一杯没喝完的奶茶。屏幕大字：下午三点，别再硬扛。",line:"下午三点，你是不是又想点一杯奶茶？先别急，给我三十秒。",subtitle:"下午三点，先别点奶茶"},{id:"v2",title:"痛点共鸣",duration:6,visual:"快速切三个画面：打哈欠、看配料表皱眉、外卖软件里奶茶加入购物车又删掉。",line:"想喝点有味道的，又怕太甜；想自己泡茶，又懒得烧水洗杯子。",subtitle:"有味道 / 又怕甜 / 懒得烧水"},{id:"v3",title:"产品亮相",duration:6,visual:"桌面推近：一盒山野冷萃青柑乌龙，抽出独立茶袋，青柑皮与乌龙茶叶特写。",line:"我最近换成了这个——山野冷萃青柑乌龙，独立小袋，撕开就能泡。",subtitle:"青柑乌龙 · 独立小袋"},{id:"v4",title:"冷泡演示",duration:8,visual:"分屏演示：撕袋、放进随行杯、倒入一瓶常温矿泉水；时间字幕跳到冷藏 4 小时。",line:"不用烧水。一袋茶、一瓶常温水，放进冰箱四个小时，就有一杯带果香的乌龙。",subtitle:"一袋 + 一瓶常温水 + 4 小时"},{id:"v5",title:"口感与信任",duration:8,visual:"倒茶入杯，青柑香气与茶汤特写；屏幕角标：0 糖配方。主角真实试喝，点头。",line:"第一口是青柑的清香，后面是乌龙的茶韵，不甜也不苦。最打动我的是，它真的省事。",subtitle:"青柑清香 · 乌龙回韵 · 0 糖"},{id:"v6",title:"收尾行动",duration:5,visual:"主角把茶盒放进工位抽屉，对镜头举杯；屏幕出现「工位茶单 · 04」收藏提示，不出现购买二维码。",line:"想换掉下午那杯甜饮的，先收藏这期工位茶单；下期我们测冷泡 6 小时和 8 小时的区别。",subtitle:"收藏工位茶单 · 下期见"}]},Op=["小红书视频","抖音","视频号"],Es=[{id:"9:16",label:"9:16 竖屏"},{id:"3:4",label:"3:4 幕布"},{id:"16:9",label:"16:9 横屏"}];function Nr(e,a=600){return Number.isFinite(e)?Math.min(a,Math.max(0,Math.round(e))):0}function ko(e){let a=0;return e.map((t,n)=>{let i=Nr(t),o=a;return a+=i,{index:n+1,start:o,end:a,duration:i}})}function sa(e){let a=Number.isFinite(e)?Math.max(0,Math.round(e)):0,t=Math.floor(a/60),n=a%60;return`${String(t).padStart(2,"0")}:${String(n).padStart(2,"0")}`}function Na(e){return String(e+1).padStart(2,"0")}function Fp(e,a){let t=ko(e.shots.map(r=>r.duration)),n=t.length>0?t[t.length-1].end:0,i=["【视频脚本 · 初稿（示例）】",Le("标题",e.title),Le("目标",e.goal),`平台 / 画幅：${a.platform} · ${a.ratio}`,`总时长：${sa(n)}`].join(`
`),o=e.shots.map((r,l)=>{let u=t[l]??{start:0,end:0,duration:0,index:l+1};return[`${sa(u.start)}–${sa(u.end)}｜镜头 ${Na(l)} ${r.title.trim()||"未命名镜头"}`,Le("画面",r.visual),Le("口播",r.line),Le("字幕",r.subtitle)].join(`
`)});return[i,...o].join(`

`)}var Bs={title:"新品首发直播｜山野冷萃青柑乌龙 · 晚间场",goal:"让新观众在 40 分钟内记住「不用烧水、0 糖、青柑乌龙」，完成一次冷泡演示与集中答疑。",segments:[{id:"l1",name:"暖场与今日主题",minutes:5,visual:"主播在桌前展示随行杯与一瓶常温水，背景屏显示直播主题，助播在评论区置顶今日流程。",talk:"晚上好，欢迎来到山野冷萃的新品尝鲜场。今晚只做一件事：把青柑乌龙怎么泡、适合谁、喝起来是什么味道，用四十分钟讲清楚。",interaction:"评论区扣「工位」，看看今晚有多少人和我们一样，下午三点总想喝点有味道的。"},{id:"l2",name:"下午三点的难题",minutes:7,visual:"镜头切到三张手卡：奶茶、热泡茶、无糖瓶装茶，分别对应「怕甜」「嫌麻烦」「不够香」。",talk:"先说个熟悉的场景：下午三点，想喝点什么，但奶茶太甜，自己泡茶又要烧水洗杯，最后只好灌两口白水。",interaction:"你是哪一种？扣 1 怕甜，扣 2 嫌麻烦，扣 3 觉得无糖茶没味道。"},{id:"l3",name:"新品亮相与三个理由",minutes:10,visual:"产品盒与青柑皮、乌龙茶叶特写，屏幕依次出现三个关键词：不用烧水、青柑加乌龙、独立小袋。",talk:"所以我们带来了山野冷萃青柑乌龙。第一个理由，不用烧水；第二个理由，青柑的果香配乌龙的茶韵；第三个理由，8 克独立小袋，抽屉里放两袋就能出门。",interaction:"喜欢青柑香气的扣「柑」，更在意茶味的扣「茶」，我看看今晚哪边的朋友多。"},{id:"l4",name:"冷泡演示与口感描述",minutes:8,visual:"主播撕袋、把茶袋放进透明随行杯、倒入常温矿泉水，展示提前冷藏 4 小时的成品；倒出一小杯试喝。",talk:"看，撕开、放进杯子、倒常温水，就这么三步。这杯是提前泡了四个小时的。倒出来颜色是清亮的浅金，闻起来先是青柑的清香，喝下去后面有乌龙的回甘，不甜，也不涩。",interaction:"家里没有冰箱也能做吗？能的，常温放两小时，记得别放隔夜。想试冷泡的扣「泡」。"},{id:"l5",name:"答疑与下单提醒",minutes:10,visual:"主播回到桌前，屏幕滚动展示高频问题：多少钱、多少袋、保质期、能不能热泡；旁边展示购物车序号。",talk:"最后集中回答几个问题：一盒 12 袋，每袋 8 克，建议零售价 49 元；保质期和具体批次以包装标注为准。想喝热的也可以，但用 85 度左右的水快速出汤，别闷太久。",interaction:"还有问题打在评论区，助播会逐条记下。喜欢的家人可以点开购物车 1 号链接看看，不着急下单，先去评论区告诉我们你最想先试冷泡还是热泡。"}]},Up=["视频号","抖音","小红书直播"];function _p(e,a){let t=ko(e.segments.map(r=>r.minutes)),n=t.length>0?t[t.length-1].end:0,i=["【直播脚本 · 初稿（示例）】",Le("主题",e.title),Le("目标",e.goal),`平台：${a.platform}`,`总时长：${n} 分钟（${t.length} 个段落）`].join(`
`),o=e.segments.map((r,l)=>{let u=t[l]??{start:0,end:0,duration:0,index:l+1};return[`${sa(u.start*60)}–${sa(u.end*60)}｜第 ${u.index} 段 ${r.name.trim()||"未命名段落"}（${u.duration} 分钟）`,Le("画面 / 动作",r.visual),Le("讲解",r.talk),Le("互动",r.interaction)].join(`
`)});return[i,...o].join(`

`)}var Os={title:"工位下午茶｜青柑乌龙冷泡，真的不苦吗？",cover:"下午三点，泡一袋青柑",body:`下午三点，我又开始在工位上翻零食了。

以前我的解决办法是点奶茶，但连续喝一周，最先腻的是钱包，第二是舌头——甜味过去以后，嘴里反而更干。

这周换成冷泡茶：一袋青柑乌龙 + 一瓶常温水，出门前放进冰箱，到公司刚好能喝。

先说味道。
第一口是青柑皮那种清清爽爽的柑橘香，不冲；咽下去之后才有乌龙的回甘。它不甜，所以如果你平时只喝全糖奶茶，第一口可能会觉得淡。

再说三个我觉得值得的理由：
1. 不用烧水。办公室里只要有饮水机或常温矿泉水就行。
2. 独立小袋。抽屉里放两个，临时开会也能带上。
3. 0 糖。下午想喝点有味道的东西，不用再靠甜饮料撑过去。

要注意的是：冷泡放冰箱 4 小时更好喝，别放到隔夜；如果你喜欢浓一点的茶味，可以少加一点水。

你们下午三点最想喝什么？评论区告诉我，下周我继续测同系列另一款。`,tags:["办公室下午茶","冷泡茶","无糖茶饮","工位好物","青柑乌龙"]},Io=[{id:"warm",label:"青柑暖橙",hint:"用主色做暖调封面"},{id:"ink",label:"墨色书签",hint:"深色底、浅色字"},{id:"paper",label:"素纸留白",hint:"浅底、细描边"}],Lo=[{id:"journal",label:"日记体",hint:"自然分段，保留叙述感"},{id:"checklist",label:"清单体",hint:"每段前加序号标记，突出条理"}];function Fs(e){return e.replace(/^[#＃\s]+/g,"").replace(/\s+/g,"").trim()}function qp(e,a){let t=Fs(a);return t?e.includes(t)?{tags:[...e],added:!1,reason:"duplicate"}:t.length>16?{tags:[...e],added:!1,reason:"too-long"}:e.length>=10?{tags:[...e],added:!1,reason:"limit"}:{tags:[...e,t],added:!0}:{tags:[...e],added:!1,reason:"empty"}}function $p(e,a){return e.filter(t=>t!==a)}function Us(e){let a=e.body.split(/\n+/).map(t=>t.trim()).filter(Boolean);return{titleLength:Qa(e.title),bodyLength:Qa(e.body),paragraphCount:a.length,tagCount:e.tags.length,coverLength:Qa(e.cover)}}function Hp(e){let a=Us(e);return[{id:"title",label:"标题在 20 字以内",ok:a.titleLength>0&&a.titleLength<=20,detail:`${a.titleLength}/20 字`},{id:"body",label:"正文不超过 1000 字",ok:a.bodyLength>0&&a.bodyLength<=1e3,detail:`${a.bodyLength}/1000 字`},{id:"paragraph",label:"正文至少 3 段短段",ok:a.paragraphCount>=3,detail:`当前 ${a.paragraphCount} 段`},{id:"tags",label:"话题 3–10 个",ok:a.tagCount>=3&&a.tagCount<=10,detail:`当前 ${a.tagCount} 个`},{id:"question",label:"结尾有互动提问",ok:/[？?]/.test(e.body),detail:/[？?]/.test(e.body)?"检测到问句":"暂未检测到问句"},{id:"cover",label:"封面文案 16 字以内",ok:a.coverLength>0&&a.coverLength<=16,detail:`${a.coverLength}/16 字`}]}function Gp(e){let a=e.tags.map(t=>`#${t}`).join(" ");return["【小红书笔记 · 初稿（示例）】",Le("标题",e.title),Le("封面文案",e.cover),"",e.body.trim()||"（正文待补充）","",`话题：${a||"（未添加话题）"}`].join(`
`)}var _s={title:"把下午三点还给自己：一杯无糖冷泡茶的工位实践",digest:"不烧水、不加糖。一只随行杯和一瓶常温水，如何在工位上泡出一杯带果香的乌龙？",body:`下午三点，是工位上最容易破功的时刻。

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

明天下午三点，不妨也给自己泡一杯。`},Co=[{id:"magazine",label:"留白杂志",hint:"大留白、细线分隔，适合品牌观察"},{id:"scroll",label:"书卷夜读",hint:"衬线正文，适合随笔与故事"},{id:"brief",label:"清爽简报",hint:"小标题更醒目，适合方法清单"}];function qs(e){let a=[];for(let t of e.replace(/\r\n/g,`
`).split(`
`)){let n=t.trim();if(n)if(n.startsWith("## ")){let i=n.slice(3).trim();i&&a.push({kind:"heading",text:i})}else if(n.startsWith("> ")){let i=n.slice(2).trim();i&&a.push({kind:"quote",text:i})}else a.push({kind:"paragraph",text:n})}return a}function $s(e){let a=qs(e.body);return{titleLength:Qa(e.title),digestLength:Qa(e.digest),bodyLength:Qa(e.body),readingMinutes:Math.max(1,Math.ceil(Qa(e.body)/400)),headingCount:a.filter(t=>t.kind==="heading").length,paragraphCount:a.filter(t=>t.kind==="paragraph").length,blockCount:a.length}}function Wp(e){let a=$s(e);return[{id:"title",label:"标题在 64 字以内",ok:a.titleLength>0&&a.titleLength<=64,detail:`${a.titleLength}/64 字`},{id:"digest",label:"摘要不超过 120 字",ok:a.digestLength>0&&a.digestLength<=120,detail:`${a.digestLength}/120 字`},{id:"headings",label:"至少 2 个小标题",ok:a.headingCount>=2,detail:`当前 ${a.headingCount} 个`},{id:"length",label:"正文不少于 200 字",ok:a.bodyLength>=200,detail:`当前 ${a.bodyLength} 字`},{id:"paragraph",label:"至少 3 个正文段落",ok:a.paragraphCount>=3,detail:`当前 ${a.paragraphCount} 段`}]}function Vp(e){return["【公众号文章 · 初稿（示例）】",Le("标题",e.title),Le("摘要",e.digest),"",e.body.trim()||"（正文待补充）"].join(`
`)}var Oa={persona:[{label:"表达偏好：先给结论，再讲体感",source:"人设与写作风格 / 风格卡（示例）"},{label:"禁用词：最、第一、绝对",source:"品牌规范 / 广告用语（示例）"}],archive:[{label:"受众洞察：下午三点嘴馋但怕甜",source:"项目资料 / 消费者访谈摘要（示例）"},{label:"代表样例：冷泡实测笔记 3 篇",source:"知识库 / 风格范例（示例）"}],"product-hub":[{label:"规格与价格以正式产品卡为准",source:"知识库 / 产品与规则（示例）"},{label:"冷泡 4 小时风味最佳",source:"产品手册 / 冲泡说明（示例）"}],position:[{label:"核心人群：办公室久坐、怕甜怕麻烦",source:"项目资料 / 上市简报（示例）"},{label:"禁用功效词：刮油、降糖、减脂",source:"品牌规范 / 合规清单（示例）"}],titles:[{label:"高收藏标题多用具体时间点与清单",source:"知识库 / 爆款标题样例（示例）"},{label:"口吻：像同事分享，不像广告",source:"人设与写作风格（示例）"}],"video-script":[{label:"前三秒必须出现具体场景或问题",source:"方法卡 / 短视频脚本（示例）"},{label:"不出现功效承诺与夸张对比",source:"品牌规范 / 合规清单（示例）"}],"live-script":[{label:"价格与规格口径以正式产品卡为准",source:"知识库 / 产品与规则（示例）"},{label:"互动优先用二选一或数字回复",source:"方法卡 / 直播话术（示例）"}],xiaohongshu:[{label:"正文短段，一段不超过三行",source:"人设与写作风格（示例）"},{label:"不承诺疗效，不写「喝了就瘦」",source:"品牌规范 / 合规清单（示例）"}],"wechat-article":[{label:"长文结构：场景切入 → 拆解 → 边界 → 收束",source:"方法卡 / 公众号写作（示例）"},{label:"引用数据必须标注来源与时间",source:"品牌规范 / 内容审核（示例）"}]};var un=require("react");var K=require("react/jsx-runtime");function Fa(e){let[a,t]=(0,un.useState)("所有修改只保留在当前页面内存中，刷新后恢复示例内容。");function n(i){t(i),e(`UI 预览 · ${i}`)}return{feedback:a,announce:n}}function Ua(e,a,t,n){let i=Cp(e.draft,t);if(!i.added){a(`${n}已在共享草稿中，没有重复写入。`);return}e.setDraft(i.next),a(`${n}已引用到共享草稿（仅本页内存，不发送给模型）。`)}function _a({pageId:e,variant:a,eyebrow:t,icon:n,title:i,description:o,actions:r,feedback:l,asideLabel:u,aside:s,children:d}){let[p,y]=(0,un.useState)(!0),b=(0,un.useId)(),h=`${b}-heading`,z=`${b}-aside`;return(0,K.jsxs)("div",{className:"ui05","data-ui05-page":e,"data-ui05-variant":a,children:[(0,K.jsxs)("section",{className:"ui05-brief","aria-labelledby":h,children:[(0,K.jsxs)("div",{className:"ui05-brief-head",children:[(0,K.jsx)("span",{className:"ui05-brief-icon","aria-hidden":"true",children:(0,K.jsx)(n,{size:18,strokeWidth:1.75})}),(0,K.jsxs)("div",{className:"ui05-brief-copy",children:[(0,K.jsx)("span",{className:"ui05-eyebrow",children:t}),(0,K.jsx)("h2",{id:h,children:i}),(0,K.jsx)("p",{children:o})]})]}),r?(0,K.jsx)("div",{className:"ui05-brief-actions",children:r}):null]}),(0,K.jsxs)("div",{className:"ui05-statusline",children:[(0,K.jsxs)("span",{className:"ui05-local-tag",children:[(0,K.jsx)(Ui,{size:12,strokeWidth:1.9,"aria-hidden":"true"})," 离线样例 · 仅内存"]}),(0,K.jsxs)("span",{className:"ui05-feedback",role:"status","aria-live":"polite",children:[(0,K.jsx)(ke,{size:13,strokeWidth:1.75,"aria-hidden":"true"}),(0,K.jsx)("span",{children:l})]}),(0,K.jsxs)("button",{type:"button",className:"ui05-btn ui05-btn-ghost ui05-aside-toggle","aria-expanded":p,"aria-controls":z,onClick:()=>y(x=>!x),children:[p?(0,K.jsx)(eo,{size:15,strokeWidth:1.75,"aria-hidden":"true"}):(0,K.jsx)(ao,{size:15,strokeWidth:1.75,"aria-hidden":"true"}),p?"收起条件栏":"展开条件栏"]})]}),(0,K.jsxs)("div",{className:"ui05-grid","data-aside":p?"open":"closed",children:[(0,K.jsx)("div",{className:"ui05-main",children:d}),(0,K.jsx)("aside",{id:z,className:"ui05-aside",hidden:!p,"aria-label":u??"条件栏与记忆引用",children:s})]})]})}function ha({title:e,hint:a,badge:t,children:n}){return(0,K.jsxs)("section",{className:"ui05-aside-card",children:[(0,K.jsxs)("header",{className:"ui05-aside-head",children:[(0,K.jsx)("h3",{children:e}),t?(0,K.jsx)("span",{className:"ui05-mini-badge",children:t}):null]}),a?(0,K.jsx)("p",{className:"ui05-aside-hint",children:a}):null,(0,K.jsx)("div",{className:"ui05-aside-body",children:n})]})}function Pa({children:e,confirmLabel:a,className:t,onArm:n,onConfirm:i}){let[o,r]=(0,un.useState)(!1);return(0,K.jsx)("button",{type:"button",className:`${t??"ui05-btn ui05-btn-ghost"} ${o?"is-armed":""}`.trim(),"data-armed":o?"true":"false","aria-live":"polite",onClick:()=>{if(!o){r(!0),n?.();return}r(!1),i()},onBlur:()=>r(!1),children:o?a:e})}function qa({draft:e,setDraft:a,assistant:t,announce:n}){let i=e.trim();return(0,K.jsxs)(ha,{title:"共享草稿",badge:`${Sp(e)} 字符`,hint:"与右侧 AI 对话共用同一份草稿；这里只改动本页内存，不发送给模型。",children:[i?(0,K.jsx)("blockquote",{className:"ui05-draft-snippet",children:i}):(0,K.jsxs)("p",{className:"ui05-draft-empty",children:[(0,K.jsx)(ga,{size:15,strokeWidth:1.75,"aria-hidden":"true"}),(0,K.jsx)("span",{children:"草稿为空。点击页面里的「引用到草稿」，把当前内容放进这里，右侧助手会看到同一份文字。"})]}),(0,K.jsxs)("div",{className:"ui05-aside-actions",children:[(0,K.jsxs)("button",{type:"button",className:"ui05-btn ui05-btn-primary ui05-btn-block",onClick:()=>{t.openPanel(),n("右侧 AI 对话与当前页面共用草稿；不会创建新会话，也不会自动发送。")},children:[(0,K.jsx)(ua,{size:15,strokeWidth:1.75,"aria-hidden":"true"})," 打开 AI 助手看草稿"]}),i?(0,K.jsx)(Pa,{className:"ui05-btn ui05-btn-ghost ui05-btn-block",confirmLabel:"再点一次清空草稿",onArm:()=>n("再次点击将清空共享草稿，只影响本地内存。"),onConfirm:()=>{a(""),n("共享草稿已清空（仅本页内存）。")},children:"清空共享草稿"}):null]})]})}function $a({items:e}){return(0,K.jsxs)(ha,{title:"记忆引用（示例）",badge:"只读样例",hint:"以下为界面演示用的只读引用，未连接 MyBrain / Memory Engine，不会注入真实会话或写回记忆库。",children:[(0,K.jsx)("ul",{className:"ui05-memory-list",children:e.map(a=>(0,K.jsxs)("li",{children:[(0,K.jsx)("span",{className:"ui05-memory-icon","aria-hidden":"true",children:(0,K.jsx)(za,{size:13,strokeWidth:1.75})}),(0,K.jsxs)("div",{children:[(0,K.jsx)("b",{children:a.label}),(0,K.jsx)("small",{children:a.source})]})]},`${a.label}-${a.source}`))}),(0,K.jsxs)("p",{className:"ui05-aside-foot",children:[(0,K.jsx)(He,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," 示例引用仅供写作时对照，不代表已授权召回。"]})]})}function yi({items:e}){return(0,K.jsx)("ul",{className:"ui05-checklist",children:e.map(a=>(0,K.jsxs)("li",{"data-ok":a.ok?"true":"false",children:[(0,K.jsx)("span",{className:"ui05-check-icon","aria-hidden":"true",children:a.ok?(0,K.jsx)(Ce,{size:12,strokeWidth:2.2}):(0,K.jsx)(Zi,{size:12,strokeWidth:2.2})}),(0,K.jsxs)("span",{className:"ui05-check-copy",children:[(0,K.jsx)("b",{children:a.label}),(0,K.jsx)("small",{children:a.detail})]}),(0,K.jsx)("em",{children:a.ok?"通过":"待调整"})]},a.id))})}function Ke({label:e,value:a,onChange:t,placeholder:n,hint:i,maxLength:o,wide:r}){let l=(0,un.useId)();return(0,K.jsxs)("div",{className:`ui05-field ${r?"ui05-field-wide":""}`.trim(),children:[(0,K.jsxs)("label",{className:"ui05-field-label",htmlFor:l,children:[(0,K.jsx)("span",{children:e}),o?(0,K.jsxs)("em",{children:[a.length,"/",o]}):null]}),(0,K.jsx)("input",{id:l,className:"ui05-input",type:"text",value:a,placeholder:n,maxLength:o,onChange:u=>t(u.target.value)}),i?(0,K.jsx)("small",{className:"ui05-field-hint",children:i}):null]})}function Oe({label:e,value:a,onChange:t,placeholder:n,hint:i,maxLength:o,rows:r=4,wide:l=!0}){let u=(0,un.useId)();return(0,K.jsxs)("div",{className:`ui05-field ${l?"ui05-field-wide":""}`.trim(),children:[(0,K.jsxs)("label",{className:"ui05-field-label",htmlFor:u,children:[(0,K.jsx)("span",{children:e}),o?(0,K.jsxs)("em",{children:[a.length,"/",o]}):null]}),(0,K.jsx)("textarea",{id:u,className:"ui05-textarea",value:a,placeholder:n,rows:r,maxLength:o,onChange:s=>t(s.target.value)}),i?(0,K.jsx)("small",{className:"ui05-field-hint",children:i}):null]})}function It({ariaLabel:e,value:a,onChange:t,options:n,size:i="md"}){return(0,K.jsx)("div",{className:`ui05-segmented ui05-segmented-${i}`,role:"group","aria-label":e,children:n.map(o=>{let r=o.value===a,l=o.icon;return(0,K.jsxs)("button",{type:"button",className:r?"is-active":"","aria-pressed":r,onClick:()=>{r||t(o.value)},children:[l?(0,K.jsx)(l,{size:14,strokeWidth:1.75,"aria-hidden":"true"}):null,(0,K.jsx)("span",{children:o.label})]},o.value)})})}function ki({ariaLabel:e,value:a,onChange:t,options:n}){return(0,K.jsx)("div",{className:"ui05-choices",role:"group","aria-label":e,children:n.map(i=>{let o=i.value===a;return(0,K.jsxs)("button",{type:"button",className:`ui05-choice ${o?"is-active":""}`.trim(),"aria-pressed":o,"data-choice":i.value,onClick:()=>{o||t(i.value)},children:[(0,K.jsxs)("span",{className:"ui05-choice-top",children:[(0,K.jsx)("b",{children:i.label}),o?(0,K.jsx)(Ce,{size:13,strokeWidth:2.1,"aria-hidden":"true"}):null]}),i.description?(0,K.jsx)("small",{children:i.description}):null,i.hint?(0,K.jsx)("em",{children:i.hint}):null]},i.value)})})}function Ii({children:e}){return(0,K.jsxs)("p",{className:"ui05-action-note",children:[(0,K.jsx)(ke,{size:13,strokeWidth:1.75,"aria-hidden":"true"}),(0,K.jsx)("span",{children:e})]})}var O=require("react/jsx-runtime");function Hs(e){let a=e.variant==="archive",[t,n]=(0,So.useState)(Ps),[i,o]=(0,So.useState)(Ms),{feedback:r,announce:l}=Fa(e.notify),u=(0,So.useId)(),s=a?i.styleId:t.styleId,d=yo(s);function p(N){let x=yo(N).label;a?o(f=>({...f,styleId:N})):n(f=>({...f,styleId:N})),l(`表达风格已切换为「${x}」，预览中的风格关键词、示范句与引用草稿会同步使用该风格。`)}function y(){a?o(Ms):n(Ps),l("已恢复示例内容，本页手动修改被清除。")}function b(){let N=a?Pp(i):Np(t);Ua(e,l,N,a?"人设档案":"人设账号卡")}let h=(0,O.jsxs)(O.Fragment,{children:[(0,O.jsxs)(Pa,{className:"ui05-btn ui05-btn-ghost",confirmLabel:"再点一次确认重置",onArm:()=>l("再次点击将恢复示例内容，本页手动修改会被清除。"),onConfirm:y,children:[(0,O.jsx)(Ee,{size:15,strokeWidth:1.75,"aria-hidden":"true"})," 重置示例"]}),(0,O.jsxs)("button",{type:"button",className:"ui05-btn ui05-btn-primary",onClick:b,children:[(0,O.jsx)(aa,{size:15,strokeWidth:1.75,"aria-hidden":"true"})," 引用到草稿"]})]}),z=(0,O.jsxs)(O.Fragment,{children:[(0,O.jsxs)(ha,{title:"表达风格",badge:"条件",hint:"选择后立即更新预览里的风格关键词与示范句，引用草稿时也会写入所选风格。",children:[(0,O.jsx)(ki,{ariaLabel:"表达风格",value:s,onChange:p,options:Cr.map(N=>({value:N.id,label:N.label,description:N.summary}))}),(0,O.jsxs)("div",{className:"ui05-style-sample",children:[(0,O.jsx)("span",{children:"风格示范"}),(0,O.jsx)("q",{children:d.sample})]})]}),(0,O.jsx)(qa,{draft:e.draft,setDraft:e.setDraft,assistant:e.assistant,announce:l}),(0,O.jsx)($a,{items:Oa[a?"archive":"persona"]})]});return(0,O.jsx)(_a,{pageId:a?"archive":"persona",variant:e.variant,eyebrow:a?"内容创作 · 人设底稿":"内容创作 · 人设与风格",icon:a?xn:Ca,title:a?"一份随时能翻的完整人设底稿":"把口吻定下来，再去写第一句",description:a?"把身份、受众痛点、品牌故事与代表样例收进同一页。修改任意字段，上方封面与风格示范会立即更新。":"先决定「谁在说、对谁说、说到哪为止」。修改字段或切换表达风格，预览名片会实时变化；所有改动只留在本页内存。",actions:h,feedback:r,aside:z,asideLabel:"人设条件栏与记忆引用",children:a?(0,O.jsxs)(O.Fragment,{children:[(0,O.jsxs)("section",{className:"ui05-card ui05-archive-preview","aria-labelledby":u,children:[(0,O.jsxs)("div",{className:"ui05-card-head",children:[(0,O.jsxs)("div",{children:[(0,O.jsx)("span",{className:"ui05-kicker",children:"实时预览"}),(0,O.jsx)("h3",{id:u,children:"人设档案封面"})]}),(0,O.jsxs)("span",{className:"ui05-pill",children:[d.label," · 示例"]})]}),(0,O.jsxs)("div",{className:"ui05-archive-hero",children:[(0,O.jsx)("span",{className:"ui05-avatar","aria-hidden":"true",children:"澄"}),(0,O.jsxs)("div",{className:"ui05-profile-copy",children:[(0,O.jsx)("span",{className:"ui05-kicker",children:i.identity.trim()||"身份背景待补充"}),(0,O.jsx)("h4",{children:i.account.trim()||"未命名账号"}),(0,O.jsx)("p",{className:"ui05-profile-tagline",children:i.tagline.trim()||"写一句让人记住你的定位。"})]})]}),(0,O.jsxs)("dl",{className:"ui05-profile-grid",children:[(0,O.jsxs)("div",{children:[(0,O.jsx)("dt",{children:"目标读者"}),(0,O.jsx)("dd",{children:i.audience.trim()||"待补充"})]}),(0,O.jsxs)("div",{children:[(0,O.jsx)("dt",{children:"受众痛点"}),(0,O.jsx)("dd",{children:i.painPoints.trim()||"待补充"})]}),(0,O.jsxs)("div",{children:[(0,O.jsx)("dt",{children:"内容栏目"}),(0,O.jsx)("dd",{children:i.columns.trim()||"待补充"})]}),(0,O.jsxs)("div",{children:[(0,O.jsx)("dt",{children:"口头禅 / 风格关键词"}),(0,O.jsxs)("dd",{children:[i.catchphrases.trim()||"待补充"," ",(0,O.jsxs)("span",{className:"ui05-inline-style",children:["· ",d.keywords]})]})]})]}),(0,O.jsxs)("blockquote",{className:"ui05-style-quote",children:[(0,O.jsx)("span",{children:"代表样例"}),(0,O.jsxs)("p",{children:["“",i.sample.trim()||"尚未填写代表样例。","”"]})]})]}),(0,O.jsxs)("section",{className:"ui05-card",children:[(0,O.jsxs)("div",{className:"ui05-card-head",children:[(0,O.jsxs)("div",{children:[(0,O.jsx)("span",{className:"ui05-kicker",children:"可编辑字段"}),(0,O.jsx)("h3",{children:"身份、故事与表达"})]}),(0,O.jsx)("span",{className:"ui05-pill",children:"本地草稿 · 未保存"})]}),(0,O.jsxs)("div",{className:"ui05-form-grid",children:[(0,O.jsx)(Ke,{label:"账号名",value:i.account,onChange:N=>o(x=>({...x,account:N})),placeholder:"例如：阿澄的工位茶单"}),(0,O.jsx)(Ke,{label:"身份背景",value:i.identity,onChange:N=>o(x=>({...x,identity:N})),placeholder:"用一句话说清你是谁、凭什么由你来说"}),(0,O.jsx)(Ke,{label:"一句话定位",value:i.tagline,onChange:N=>o(x=>({...x,tagline:N})),placeholder:"读者记住你的那句话",wide:!0}),(0,O.jsx)(Ke,{label:"目标读者",value:i.audience,onChange:N=>o(x=>({...x,audience:N})),placeholder:"年龄、处境与正在面对的问题",wide:!0}),(0,O.jsx)(Oe,{label:"受众痛点",value:i.painPoints,onChange:N=>o(x=>({...x,painPoints:N})),rows:2,placeholder:"他们嘴上在抱怨什么，真正想要什么"}),(0,O.jsx)(Oe,{label:"品牌故事 / 经历",value:i.brandStory,onChange:N=>o(x=>({...x,brandStory:N})),rows:4,placeholder:"为什么由你来做这件事"}),(0,O.jsx)(Oe,{label:"口头禅",value:i.catchphrases,onChange:N=>o(x=>({...x,catchphrases:N})),rows:2,placeholder:"用 / 分隔，最多留三句真正会说的话"}),(0,O.jsx)(Oe,{label:"内容栏目",value:i.columns,onChange:N=>o(x=>({...x,columns:N})),rows:2,placeholder:"固定栏目名 + 一句话说明"}),(0,O.jsx)(Oe,{label:"代表样例",value:i.sample,onChange:N=>o(x=>({...x,sample:N})),rows:4,hint:"选一段最能代表口吻的原文，作为后续写作的风格锚点。",placeholder:"粘贴或写下 100 字左右的代表段落"}),(0,O.jsx)(Oe,{label:"写作边界 / 不说什么",value:i.boundaries,onChange:N=>o(x=>({...x,boundaries:N})),rows:3,placeholder:"禁用词、不能承诺的事、必须标注的信息"})]})]})]}):(0,O.jsxs)(O.Fragment,{children:[(0,O.jsxs)("section",{className:"ui05-card ui05-persona-preview","aria-labelledby":u,children:[(0,O.jsxs)("div",{className:"ui05-card-head",children:[(0,O.jsxs)("div",{children:[(0,O.jsx)("span",{className:"ui05-kicker",children:"实时预览"}),(0,O.jsx)("h3",{id:u,children:"账号名片"})]}),(0,O.jsx)("span",{className:"ui05-pill",children:"修改即更新 · 示例"})]}),(0,O.jsxs)("div",{className:"ui05-profile",children:[(0,O.jsx)("span",{className:"ui05-avatar","aria-hidden":"true",children:"澄"}),(0,O.jsxs)("div",{className:"ui05-profile-copy",children:[(0,O.jsxs)("span",{className:"ui05-kicker",children:[d.label," · 人设样例"]}),(0,O.jsx)("h4",{children:t.account.trim()||"未命名账号"}),(0,O.jsx)("p",{className:"ui05-profile-tagline",children:t.tagline.trim()||"写一句让人记住你的定位。"}),(0,O.jsx)("div",{className:"ui05-tag-row",children:d.keywords.split(" · ").map(N=>(0,O.jsx)("span",{className:"ui05-tag ui05-tag-accent",children:N},N))})]})]}),(0,O.jsxs)("dl",{className:"ui05-profile-grid",children:[(0,O.jsxs)("div",{children:[(0,O.jsx)("dt",{children:"目标读者"}),(0,O.jsx)("dd",{children:t.audience.trim()||"待补充"})]}),(0,O.jsxs)("div",{children:[(0,O.jsx)("dt",{children:"内容支柱"}),(0,O.jsx)("dd",{children:t.pillars.trim()||"待补充"})]}),(0,O.jsxs)("div",{children:[(0,O.jsx)("dt",{children:"语气关键词"}),(0,O.jsx)("dd",{children:t.voice.trim()||"待补充"})]}),(0,O.jsxs)("div",{children:[(0,O.jsx)("dt",{children:"写作边界"}),(0,O.jsx)("dd",{children:t.boundaries.trim()||"待补充"})]})]}),(0,O.jsxs)("blockquote",{className:"ui05-style-quote",children:[(0,O.jsxs)("span",{children:["风格示范 · ",d.label]}),(0,O.jsxs)("p",{children:["“",d.sample,"”"]})]})]}),(0,O.jsxs)("section",{className:"ui05-card",children:[(0,O.jsxs)("div",{className:"ui05-card-head",children:[(0,O.jsxs)("div",{children:[(0,O.jsx)("span",{className:"ui05-kicker",children:"可编辑字段"}),(0,O.jsx)("h3",{children:"这张名片写给谁看"})]}),(0,O.jsx)("span",{className:"ui05-pill",children:"本地草稿 · 未保存"})]}),(0,O.jsxs)("div",{className:"ui05-form-grid",children:[(0,O.jsx)(Ke,{label:"账号名",value:t.account,onChange:N=>n(x=>({...x,account:N})),placeholder:"例如：阿澄的工位茶单"}),(0,O.jsx)(Ke,{label:"语气关键词",value:t.voice,onChange:N=>n(x=>({...x,voice:N})),placeholder:"例如：先给结论，再讲体感"}),(0,O.jsx)(Ke,{label:"一句话定位",value:t.tagline,onChange:N=>n(x=>({...x,tagline:N})),placeholder:"读者记住你的那句话",wide:!0}),(0,O.jsx)(Ke,{label:"目标读者",value:t.audience,onChange:N=>n(x=>({...x,audience:N})),placeholder:"你为哪一群人的哪个时刻写作",wide:!0}),(0,O.jsx)(Ke,{label:"内容支柱",value:t.pillars,onChange:N=>n(x=>({...x,pillars:N})),placeholder:"用 · 分隔固定栏目，例如：周一工位茶单 · 周三配料表拆解",wide:!0}),(0,O.jsx)(Oe,{label:"写作边界 / 不说什么",value:t.boundaries,onChange:N=>n(x=>({...x,boundaries:N})),rows:3,placeholder:"禁用词、不能承诺的事、必须标注的信息"})]})]})]})})}var Lt=require("react");var D=require("react/jsx-runtime"),Pr=[{id:"basics",label:"基础资料",hint:"名称、规格、价格口径、配方与冲泡方式，所有内容都可直接修改。"},{id:"selling",label:"卖点与受众",hint:"把「对谁有用」和「为什么值得」写成可以进脚本与详情页的短句。"},{id:"master",label:"母文档",hint:"供团队引用的产品一页纸。建议按「是什么 / 为什么 / 怎么用 / 怎么讲 / 不能说什么」组织。"}];function L0(e){let a=e.sellingPoints.filter(t=>t.trim().length>0).length;return[{id:"basics",label:"产品名、品类与规格已填写",ok:e.name.trim().length>0&&e.category.trim().length>0&&e.spec.trim().length>0,detail:e.name.trim()||"产品名待补充"},{id:"price",label:"建议零售价口径已写明",ok:e.price.trim().length>0,detail:e.price.trim()||"待补充"},{id:"points",label:"至少 2 条核心卖点",ok:a>=2,detail:`当前 ${a} 条`},{id:"master",label:"母文档不少于 120 字",ok:Qa(e.masterDoc)>=120,detail:`${Qa(e.masterDoc)} 字`},{id:"caution",label:"写明表达注意与禁用词",ok:e.caution.trim().length>=8,detail:e.caution.trim()?"已填写表达注意":"待补充"}]}function jp(e){let[a,t]=(0,Lt.useState)(Ds),[n,i]=(0,Lt.useState)("basics"),{feedback:o,announce:r}=Fa(e.notify),l=(0,Lt.useId)(),u=(0,Lt.useId)(),s=a.sellingPoints.filter(I=>I.trim().length>0),d=Mp(a),p=Pr.find(I=>I.id===n)??Pr[0];function y(I){t(H=>({...H,...I}))}function b(I){let H=Pr.find(pe=>pe.id===I);i(I),r(`已切换到「${H?.label??"资料"}」字段，其他分组里已填写的内容会保留。`)}function h(I,H){t(pe=>({...pe,sellingPoints:pe.sellingPoints.map((Te,L)=>L===I?H:Te)}))}function z(){if(a.sellingPoints.length>=6){r("本页样例最多保留 6 条卖点，请先合并或移除不用的条目。");return}t(I=>({...I,sellingPoints:[...I.sellingPoints,""]})),r("已添加一条空白卖点，请填写后再引用到草稿。")}function N(I){a.sellingPoints.length<=1||(t(H=>({...H,sellingPoints:H.sellingPoints.filter((pe,Te)=>Te!==I)})),r("已移除一条卖点（只影响本页内存）。"))}function x(){t(Ds),i("basics"),r("已恢复产品中心示例资料，本页手动修改被清除。")}function f(){Ua(e,r,Dp(a),"产品资料卡")}let E=(0,D.jsxs)(D.Fragment,{children:[(0,D.jsxs)(Pa,{className:"ui05-btn ui05-btn-ghost",confirmLabel:"再点一次确认重置",onArm:()=>r("再次点击将恢复示例内容，本页手动修改会被清除。"),onConfirm:x,children:[(0,D.jsx)(Ee,{size:15,strokeWidth:1.75,"aria-hidden":"true"})," 重置示例"]}),(0,D.jsxs)("button",{type:"button",className:"ui05-btn ui05-btn-primary",onClick:f,children:[(0,D.jsx)(aa,{size:15,strokeWidth:1.75,"aria-hidden":"true"})," 引用到草稿"]})]}),T=(0,D.jsxs)(D.Fragment,{children:[(0,D.jsx)(ha,{title:"资料检查",badge:"实时",hint:"随字段实时更新，只提示本页资料是否齐全，不代表真实业务审核或合规通过。",children:(0,D.jsx)(yi,{items:L0(a)})}),(0,D.jsx)(qa,{draft:e.draft,setDraft:e.setDraft,assistant:e.assistant,announce:r}),(0,D.jsx)($a,{items:Oa["product-hub"]})]});return(0,D.jsxs)(_a,{pageId:"product-hub",variant:"hub",eyebrow:"内容创作 · 产品资料",icon:Ft,title:"先把产品讲清楚，再交给每个渠道",description:"基础资料、卖点与母文档分组维护；切换字段不会丢内容，摘要卡实时预览。所有内容均为离线样例，不代表正式定价或检测结论。",actions:E,feedback:o,aside:T,asideLabel:"产品资料条件栏与记忆引用",children:[(0,D.jsxs)("section",{className:"ui05-card ui05-product-preview","aria-labelledby":u,children:[(0,D.jsxs)("div",{className:"ui05-card-head",children:[(0,D.jsxs)("div",{children:[(0,D.jsx)("span",{className:"ui05-kicker",children:"实时预览"}),(0,D.jsx)("h3",{id:u,children:"产品摘要卡"})]}),(0,D.jsxs)("span",{className:"ui05-pill",children:["已填写 ",d.filled,"/",d.total," 项"]})]}),(0,D.jsxs)("div",{className:"ui05-product-hero",children:[(0,D.jsx)("span",{className:"ui05-product-mark","aria-hidden":"true",children:"柑"}),(0,D.jsxs)("div",{className:"ui05-profile-copy",children:[(0,D.jsx)("span",{className:"ui05-kicker",children:a.category.trim()||"品类待补充"}),(0,D.jsx)("h4",{children:a.name.trim()||"未命名产品"}),(0,D.jsx)("p",{children:a.audience.trim()||"适用人群待补充"})]})]}),(0,D.jsxs)("div",{className:"ui05-spec-row",children:[(0,D.jsxs)("div",{children:[(0,D.jsx)("span",{children:"规格"}),(0,D.jsx)("b",{children:a.spec.trim()||"待补充"})]}),(0,D.jsxs)("div",{children:[(0,D.jsx)("span",{children:"建议零售价"}),(0,D.jsx)("b",{children:a.price.trim()||"待补充"})]})]}),(0,D.jsxs)("div",{className:"ui05-points-block",children:[(0,D.jsxs)("span",{className:"ui05-kicker",children:["核心卖点预览 · ",s.length," 条"]}),s.length>0?(0,D.jsx)("ol",{className:"ui05-points-list",children:s.map((I,H)=>(0,D.jsxs)("li",{children:[(0,D.jsx)("span",{"aria-hidden":"true",children:String(H+1).padStart(2,"0")}),(0,D.jsx)("p",{children:I})]},`${H}-${I}`))}):(0,D.jsx)("p",{className:"ui05-muted-line",children:"还没有已填写的卖点，切换到「卖点与受众」补充。"})]}),(0,D.jsxs)("p",{className:"ui05-caution",children:[(0,D.jsx)(He,{size:14,strokeWidth:1.75,"aria-hidden":"true"}),(0,D.jsxs)("span",{children:[(0,D.jsx)("b",{children:"表达注意："}),a.caution.trim()||"待补充。"]})]})]}),(0,D.jsxs)("section",{className:"ui05-card",children:[(0,D.jsxs)("div",{className:"ui05-card-head",children:[(0,D.jsxs)("div",{children:[(0,D.jsx)("span",{className:"ui05-kicker",children:"可编辑字段"}),(0,D.jsx)("h3",{children:"分组编辑"})]}),(0,D.jsx)("span",{className:"ui05-pill",children:"本地草稿 · 未保存"})]}),(0,D.jsx)("div",{className:"ui05-tabs",role:"tablist","aria-label":"产品中心字段分组",children:Pr.map(I=>(0,D.jsx)("button",{type:"button",role:"tab",id:`${l}-${I.id}`,className:n===I.id?"is-active":"","aria-selected":n===I.id,"aria-controls":`${l}-panel`,tabIndex:n===I.id?0:-1,onClick:()=>b(I.id),children:I.label},I.id))}),(0,D.jsxs)("div",{className:"ui05-tabpanel",role:"tabpanel",id:`${l}-panel`,"aria-labelledby":`${l}-${n}`,tabIndex:0,children:[(0,D.jsx)("p",{className:"ui05-tab-hint",children:p.hint}),n==="basics"?(0,D.jsxs)("div",{className:"ui05-form-grid",children:[(0,D.jsx)(Ke,{label:"产品名",value:a.name,onChange:I=>y({name:I}),placeholder:"产品全名"}),(0,D.jsx)(Ke,{label:"品类",value:a.category,onChange:I=>y({category:I}),placeholder:"例如：无糖冷泡茶（袋泡）"}),(0,D.jsx)(Ke,{label:"规格",value:a.spec,onChange:I=>y({spec:I}),placeholder:"净含量、包装方式与每盒数量"}),(0,D.jsx)(Ke,{label:"建议零售价",value:a.price,onChange:I=>y({price:I}),placeholder:"写清价格口径；正式定价以真实资料为准"}),(0,D.jsx)(Oe,{label:"配方与成分",value:a.ingredients,onChange:I=>y({ingredients:I}),rows:2,placeholder:"主要原料、是否含糖与过敏原提示"}),(0,D.jsx)(Oe,{label:"工艺与冲泡",value:a.craft,onChange:I=>y({craft:I}),rows:2,placeholder:"工艺特点、推荐水量、浸泡时间与温度"})]}):null,n==="selling"?(0,D.jsxs)("div",{className:"ui05-form-grid",children:[(0,D.jsx)(Oe,{label:"适用人群",value:a.audience,onChange:I=>y({audience:I}),rows:2,placeholder:"谁在什么时刻最需要它"}),(0,D.jsxs)("div",{className:"ui05-field ui05-field-wide",children:[(0,D.jsxs)("div",{className:"ui05-field-label",children:[(0,D.jsxs)("span",{children:["核心卖点 · ",a.sellingPoints.length,"/6 条"]}),(0,D.jsx)("em",{children:"建议每条不超过 40 字，写具体利益"})]}),(0,D.jsx)("ol",{className:"ui05-point-editor",children:a.sellingPoints.map((I,H)=>(0,D.jsxs)("li",{className:"ui05-point-row",children:[(0,D.jsx)("span",{className:"ui05-point-index","aria-hidden":"true",children:String(H+1).padStart(2,"0")}),(0,D.jsx)("input",{className:"ui05-input",type:"text",value:I,"aria-label":`核心卖点 ${H+1}`,placeholder:"一个具体、可验证的卖点",onChange:pe=>h(H,pe.target.value)}),(0,D.jsx)("button",{type:"button",className:"ui05-icon-btn","aria-label":`移除卖点 ${H+1}`,disabled:a.sellingPoints.length<=1,onClick:()=>N(H),children:(0,D.jsx)(vt,{size:15,strokeWidth:1.75,"aria-hidden":"true"})})]},H))}),(0,D.jsxs)("div",{className:"ui05-point-tools",children:[(0,D.jsxs)("button",{type:"button",className:"ui05-btn ui05-btn-soft",onClick:z,children:[(0,D.jsx)(qe,{size:15,strokeWidth:1.75,"aria-hidden":"true"})," 添加卖点"]}),(0,D.jsx)("small",{children:"只改动本页列表；空行不会写入引用草稿。"})]})]}),(0,D.jsx)(Oe,{label:"表达注意 / 禁用词",value:a.caution,onChange:I=>y({caution:I}),rows:3,placeholder:"不能承诺的功效、需要核实的数据、必须标注的信息"})]}):null,n==="master"?(0,D.jsx)("div",{className:"ui05-form-grid",children:(0,D.jsx)(Oe,{label:"产品母文档",value:a.masterDoc,onChange:I=>y({masterDoc:I}),rows:13,hint:"母文档是团队引用产品信息的唯一入口示例；这里只保存本页内存，不写入知识库。",placeholder:"按「是什么 / 为什么 / 怎么用 / 怎么讲 / 不能说什么」组织产品一页纸"})}):null]})]})]})}var Mr=[{id:"audience",label:"人群与痛点",hint:"先写清楚「谁最需要它」，以及他们现在正在忍受什么。"},{id:"scene",label:"场景与替代",hint:"在什么具体时刻会想到它？现在他们用什么办法解决？"},{id:"difference",label:"差异与支撑",hint:"与替代方案相比不同在哪，凭什么让人相信。证据未执行时只能写计划。"},{id:"statement",label:"定位主张",hint:"压成一句话，同时写清对外表达的边界，避免功效化承诺。"}];function Kp(e){let[a,t]=(0,Lt.useState)(As),[n,i]=(0,Lt.useState)("audience"),{feedback:o,announce:r}=Fa(e.notify),l=(0,Lt.useId)(),u=(0,Lt.useId)(),s=Mr.find(x=>x.id===n)??Mr[0],d=Ap(a);function p(x){t(f=>({...f,...x}))}function y(x){let f=Mr.find(E=>E.id===x);i(x),r(`已切换到「${f?.label??"定位"}」字段，其他分组里已填写的内容会保留。`)}function b(){t(As),i("audience"),r("已恢复产品定位示例内容，本页手动修改被清除。")}function h(){Ua(e,r,Tp(a),"产品定位一页纸")}let z=(0,D.jsxs)(D.Fragment,{children:[(0,D.jsxs)(Pa,{className:"ui05-btn ui05-btn-ghost",confirmLabel:"再点一次确认重置",onArm:()=>r("再次点击将恢复示例内容，本页手动修改会被清除。"),onConfirm:b,children:[(0,D.jsx)(Ee,{size:15,strokeWidth:1.75,"aria-hidden":"true"})," 重置示例"]}),(0,D.jsxs)("button",{type:"button",className:"ui05-btn ui05-btn-primary",onClick:h,children:[(0,D.jsx)(aa,{size:15,strokeWidth:1.75,"aria-hidden":"true"})," 引用到草稿"]})]}),N=(0,D.jsxs)(D.Fragment,{children:[(0,D.jsx)(ha,{title:"定位检查",badge:"实时",hint:"随字段实时更新，用于提醒定位是否写完整，不代表真实市场验证或合规审核。",children:(0,D.jsx)(yi,{items:d})}),(0,D.jsx)(qa,{draft:e.draft,setDraft:e.setDraft,assistant:e.assistant,announce:r}),(0,D.jsx)($a,{items:Oa.position})]});return(0,D.jsxs)(_a,{pageId:"position",variant:"position",eyebrow:"内容创作 · 产品定位",icon:qi,title:"一句话说清：为谁，在什么时候，解决什么",description:"从人群、场景、差异到一句话主张，四个字段分组可以来回切换而不丢内容。页面里的证据均为计划示例，不代表已经验证。",actions:z,feedback:o,aside:N,asideLabel:"产品定位条件栏与记忆引用",children:[(0,D.jsxs)("section",{className:"ui05-card ui05-position-preview","aria-labelledby":u,children:[(0,D.jsxs)("div",{className:"ui05-card-head",children:[(0,D.jsxs)("div",{children:[(0,D.jsx)("span",{className:"ui05-kicker",children:"实时预览"}),(0,D.jsx)("h3",{id:u,children:"定位一页纸"})]}),(0,D.jsx)("span",{className:"ui05-pill",children:"本地工作稿 · 示例"})]}),(0,D.jsxs)("blockquote",{className:"ui05-claim",children:[(0,D.jsx)("span",{children:"一句话定位"}),(0,D.jsx)("p",{children:a.claim.trim()||"还没写主张：用一句话说清「为谁、在什么时刻、提供什么独特利益」。"})]}),(0,D.jsxs)("div",{className:"ui05-position-cells",children:[(0,D.jsxs)("div",{children:[(0,D.jsx)("span",{className:"ui05-kicker",children:"核心人群"}),(0,D.jsx)("p",{children:a.coreAudience.trim()||"待补充"})]}),(0,D.jsxs)("div",{children:[(0,D.jsx)("span",{className:"ui05-kicker",children:"典型场景"}),(0,D.jsx)("p",{children:a.scenes.trim()||"待补充"})]}),(0,D.jsxs)("div",{children:[(0,D.jsx)("span",{className:"ui05-kicker",children:"差异点"}),(0,D.jsx)("p",{children:a.differences.trim()||"待补充"})]})]}),(0,D.jsxs)("p",{className:"ui05-caution",children:[(0,D.jsx)(He,{size:14,strokeWidth:1.75,"aria-hidden":"true"}),(0,D.jsxs)("span",{children:[(0,D.jsx)("b",{children:"表达边界："}),a.guardrail.trim()||"待补充。"]})]})]}),(0,D.jsxs)("section",{className:"ui05-card",children:[(0,D.jsxs)("div",{className:"ui05-card-head",children:[(0,D.jsxs)("div",{children:[(0,D.jsx)("span",{className:"ui05-kicker",children:"可编辑字段"}),(0,D.jsx)("h3",{children:"定位四问"})]}),(0,D.jsx)("span",{className:"ui05-pill",children:"本地草稿 · 未保存"})]}),(0,D.jsx)("div",{className:"ui05-tabs",role:"tablist","aria-label":"产品定位字段分组",children:Mr.map(x=>(0,D.jsx)("button",{type:"button",role:"tab",id:`${l}-${x.id}`,className:n===x.id?"is-active":"","aria-selected":n===x.id,"aria-controls":`${l}-panel`,tabIndex:n===x.id?0:-1,onClick:()=>y(x.id),children:x.label},x.id))}),(0,D.jsxs)("div",{className:"ui05-tabpanel",role:"tabpanel",id:`${l}-panel`,"aria-labelledby":`${l}-${n}`,tabIndex:0,children:[(0,D.jsx)("p",{className:"ui05-tab-hint",children:s.hint}),n==="audience"?(0,D.jsxs)("div",{className:"ui05-form-grid",children:[(0,D.jsx)(Oe,{label:"核心人群",value:a.coreAudience,onChange:x=>p({coreAudience:x}),rows:3,placeholder:"不要只写年龄，写下他们的生活状态与处境"}),(0,D.jsx)(Oe,{label:"人群痛点",value:a.painPoints,onChange:x=>p({painPoints:x}),rows:3,placeholder:"他们嘴上在抱怨什么，真正没被满足的是什么"})]}):null,n==="scene"?(0,D.jsxs)("div",{className:"ui05-form-grid",children:[(0,D.jsx)(Oe,{label:"典型场景",value:a.scenes,onChange:x=>p({scenes:x}),rows:3,hint:"写具体的时间、地点与动作，至少两个场景，方便后续直接改写成脚本或笔记开头。",placeholder:"例如：下午三点的工位、出差酒店、通勤地铁上"}),(0,D.jsx)(Oe,{label:"现有替代方案",value:a.alternatives,onChange:x=>p({alternatives:x}),rows:3,placeholder:"消费者现在用什么解决？写得越具体，差异点越清楚"})]}):null,n==="difference"?(0,D.jsxs)("div",{className:"ui05-form-grid",children:[(0,D.jsx)(Oe,{label:"差异点",value:a.differences,onChange:x=>p({differences:x}),rows:4,hint:"每条差异最好都带上参照对象：与谁比、不同在哪。",placeholder:"与含糖茶饮比…；与热泡茶比…；与普通无糖茶比…"}),(0,D.jsx)(Oe,{label:"支撑证据",value:a.proof,onChange:x=>p({proof:x}),rows:4,hint:"尚未执行的检测或测评只能写成计划，不能写成真实结论。",placeholder:"已完成的证据 + 待执行的验证计划"})]}):null,n==="statement"?(0,D.jsxs)("div",{className:"ui05-form-grid",children:[(0,D.jsx)(Oe,{label:"一句话定位",value:a.claim,onChange:x=>p({claim:x}),rows:3,maxLength:60,hint:"建议 40 字以内，同时出现人群或场景与核心利益，避免堆砌形容词。",placeholder:"给谁，在什么时刻，一杯什么样的东西，省掉什么麻烦"}),(0,D.jsx)(Oe,{label:"表达边界 / 合规提醒",value:a.guardrail,onChange:x=>p({guardrail:x}),rows:3,placeholder:"对外不使用的功效词，以及需要真实证据支撑的说法"})]}):null]})]})]})}var Ct=require("react");var ce=require("react/jsx-runtime");function Xp(e){let[a,t]=(0,Ct.useState)(Ts),[n,i]=(0,Ct.useState)([]),[o,r]=(0,Ct.useState)(""),[l,u]=(0,Ct.useState)(1),[s,d]=(0,Ct.useState)(null),[p,y]=(0,Ct.useState)([]),[b,h]=(0,Ct.useState)("all"),{feedback:z,announce:N}=Fa(e.notify),x=(0,Ct.useId)(),f=[...n,...zp],E=Rp(f,b),T=f.find(j=>j.id===s)??null,I=p.map(j=>f.find(Ne=>Ne.id===j)).filter(j=>!!j),H=[{value:"all",label:`全部 ${Sr(f,"all")}`},...zs.map(j=>({value:j.id,label:`${j.label} ${Sr(f,j.id)}`}))];function pe(j){h(j),N(`已按「${wi(j)}」筛选，当前显示 ${Sr(f,j)} 张候选卡；不会改动已选与已引用内容。`)}function Te(j){d(j.id),N(`已选中「${j.title}」，尚未写入草稿；可在下方或卡片上确认引用。`)}function L(j){y(Ne=>Ne.includes(j)?Ne:[...Ne,j])}function P(j){d(j.id),Ua(e,N,Ep(j),"所选标题"),L(j.id)}function A(j){j.preventDefault();let Ne=o.trim();if(!Ne){N("先写一条自己的标题，再加入候选。");return}if(n.some(G=>G.title===Ne)){N("这条标题已经在「我的草稿」候选里，没有重复添加。");return}let q=Bp(l,Ne);i(G=>[q,...G]),u(G=>G+1),r(""),d(q.id),h("all"),N(`已把「${Ne}」加入「我的草稿」候选并选中，仅保存在本页内存。`)}function Y(){t(Ts),i([]),r(""),d(null),y([]),h("all"),N("已重置标题练习的选题、筛选与引用记录；共享草稿里的已有文字不会被清除。")}function he(){y([]),N("已清空本页的引用清单记录，不会改动共享草稿。")}let C=(0,ce.jsxs)(ce.Fragment,{children:[(0,ce.jsxs)(Pa,{className:"ui05-btn ui05-btn-ghost",confirmLabel:"再点一次确认重置",onArm:()=>N("再次点击将清空本页自定义标题、选中与引用记录（不改动共享草稿）。"),onConfirm:Y,children:[(0,ce.jsx)(Ee,{size:15,strokeWidth:1.75,"aria-hidden":"true"})," 重置练习"]}),(0,ce.jsxs)("button",{type:"button",className:"ui05-btn ui05-btn-primary",disabled:!T,onClick:()=>{T&&P(T)},children:[(0,ce.jsx)(aa,{size:15,strokeWidth:1.75,"aria-hidden":"true"})," 引用所选到草稿"]})]}),de=(0,ce.jsxs)(ce.Fragment,{children:[(0,ce.jsxs)(ha,{title:"引用清单",badge:`${I.length} 条`,hint:"记录本页引用过的标题，方便对比不同切入角度；清空记录不会改动共享草稿里的文字。",children:[I.length>0?(0,ce.jsx)("ul",{className:"ui05-ref-list",children:I.map(j=>(0,ce.jsxs)("li",{children:[(0,ce.jsx)("span",{children:wi(j.angle)}),(0,ce.jsx)("p",{children:j.title})]},j.id))}):(0,ce.jsx)("p",{className:"ui05-muted-line",children:"还没有引用。点击候选卡选中后「引用到草稿」，或在卡片右下角直接引用。"}),I.length>0?(0,ce.jsx)("button",{type:"button",className:"ui05-btn ui05-btn-ghost ui05-btn-block",onClick:he,children:"清空引用清单记录"}):null,(0,ce.jsx)("p",{className:"ui05-aside-foot",children:"标题均为离线示例候选，没有调用模型，也不代表平台真实点击率。"})]}),(0,ce.jsx)(qa,{draft:e.draft,setDraft:e.setDraft,assistant:e.assistant,announce:N}),(0,ce.jsx)($a,{items:Oa.titles})]});return(0,ce.jsxs)(_a,{pageId:"titles",variant:"titles",eyebrow:"内容创作 · 爆款标题",icon:Wi,title:"先选一个切入角度，再决定标题怎么说",description:"十张离线候选取自好奇、场景、利益、反常识与清单五个角度。点击卡片选中、筛角度看差异，确认后才会把标题引用进共享草稿。",actions:C,feedback:z,aside:de,asideLabel:"标题条件栏与记忆引用",children:[(0,ce.jsxs)("section",{className:"ui05-card",children:[(0,ce.jsxs)("div",{className:"ui05-card-head",children:[(0,ce.jsxs)("div",{children:[(0,ce.jsx)("span",{className:"ui05-kicker",children:"选题条件"}),(0,ce.jsx)("h3",{children:"这次围绕什么写"})]}),(0,ce.jsx)("span",{className:"ui05-pill",children:"本地样例 · 不联网生成"})]}),(0,ce.jsx)(Oe,{label:"主题与背景",value:a,onChange:t,rows:2,maxLength:120,hint:"这里只保存选题描述，页面不会根据主题调用模型或生成新标题；可以手动把自己的想法加入下方候选。",placeholder:"写清产品、卖点与想影响的人"})]}),(0,ce.jsxs)("div",{className:"ui05-filterbar",children:[(0,ce.jsxs)("div",{className:"ui05-filter-copy",children:[(0,ce.jsx)("h3",{children:"候选标题"}),(0,ce.jsxs)("span",{className:"ui05-muted-line",children:["共 ",f.length," 张 · 当前显示 ",E.length," 张"]})]}),(0,ce.jsx)(It,{ariaLabel:"按切入角度筛选候选标题",value:b,onChange:pe,options:H,size:"sm"})]}),(0,ce.jsxs)("form",{className:"ui05-custom-form",onSubmit:A,children:[(0,ce.jsx)("label",{className:"ui05-sr-only",htmlFor:x,children:"补充一条自己的标题"}),(0,ce.jsx)("input",{id:x,className:"ui05-input",type:"text",value:o,maxLength:40,placeholder:"自己写一条标题，加入「我的草稿」候选…",onChange:j=>r(j.target.value)}),(0,ce.jsxs)("button",{type:"submit",className:"ui05-btn ui05-btn-soft",children:[(0,ce.jsx)(qe,{size:15,strokeWidth:1.75,"aria-hidden":"true"})," 加入候选"]})]}),(0,ce.jsx)("div",{className:"ui05-title-grid",children:E.map(j=>{let Ne=s===j.id,q=p.includes(j.id);return(0,ce.jsxs)("article",{className:`ui05-title-card ${Ne?"is-selected":""}`.trim(),"data-angle":j.angle,"data-referenced":q?"true":"false",children:[(0,ce.jsxs)("button",{type:"button",className:"ui05-title-select","aria-pressed":Ne,onClick:()=>Te(j),children:[(0,ce.jsxs)("span",{className:"ui05-title-meta",children:[(0,ce.jsx)("span",{className:"ui05-angle-tag","data-angle":j.angle,children:wi(j.angle)}),(0,ce.jsx)("span",{className:"ui05-title-id",children:j.id.startsWith("custom-")?"我的草稿":j.id.toUpperCase()}),Ne?(0,ce.jsxs)("span",{className:"ui05-selected-mark",children:[(0,ce.jsx)(Ce,{size:12,strokeWidth:2.1,"aria-hidden":"true"})," 已选"]}):null]}),(0,ce.jsx)("strong",{className:"ui05-title-text",children:j.title}),(0,ce.jsx)("span",{className:"ui05-title-why",children:j.why}),(0,ce.jsxs)("span",{className:"ui05-title-place",children:[(0,ce.jsx)(Yi,{size:12,strokeWidth:1.75,"aria-hidden":"true"})," ",j.placement]})]}),(0,ce.jsxs)("footer",{className:"ui05-title-foot",children:[(0,ce.jsx)("span",{className:`ui05-ref-state ${q?"is-done":""}`,children:q?"已引用到草稿":"尚未引用"}),(0,ce.jsx)("button",{type:"button",className:"ui05-btn ui05-btn-soft ui05-btn-small",onClick:()=>P(j),children:q?"再次引用":"引用到草稿"})]})]},j.id)})}),(0,ce.jsxs)("div",{className:"ui05-pickbar","data-empty":T?"false":"true",children:[(0,ce.jsxs)("div",{className:"ui05-pick-copy",children:[(0,ce.jsx)("span",{className:"ui05-kicker",children:"当前选中"}),T?(0,ce.jsx)("p",{children:T.title}):(0,ce.jsx)("p",{className:"ui05-muted-line",children:"点击任意候选卡选中，再确认引用到共享草稿；只选中不会改动草稿。"})]}),(0,ce.jsxs)("div",{className:"ui05-pick-actions",children:[T?(0,ce.jsx)("button",{type:"button",className:"ui05-btn ui05-btn-ghost",onClick:()=>{d(null),N("已取消选中，已引用的内容不会从共享草稿中移除。")},children:"取消选择"}):null,(0,ce.jsxs)("button",{type:"button",className:"ui05-btn ui05-btn-primary",disabled:!T,onClick:()=>{T&&P(T)},children:[(0,ce.jsx)(aa,{size:15,strokeWidth:1.75,"aria-hidden":"true"})," 引用所选到草稿"]})]})]})]})}var Ya=require("react");var w=require("react/jsx-runtime");function Qp(e){let[a,t]=(0,Ya.useState)(Rs),[n,i]=(0,Ya.useState)("小红书视频"),[o,r]=(0,Ya.useState)("9:16"),[l,u]=(0,Ya.useState)(0),{feedback:s,announce:d}=Fa(e.notify),p=(0,Ya.useId)(),y=ko(a.shots.map(P=>P.duration)),b=y.length>0?y[y.length-1].end:0,h=Math.min(l,Math.max(0,a.shots.length-1)),z=a.shots[h],N=y[h]??{index:1,start:0,end:0,duration:0},x=b>0?Math.round(N.start/b*100):0;function f(P,A){t(Y=>({...Y,shots:Y.shots.map(he=>he.id===P?{...he,...A}:he)}))}function E(P){let A=Math.min(Math.max(P,0),a.shots.length-1);u(A);let Y=a.shots[A];Y&&d(`预览已切到镜头 ${Na(A)}「${Y.title.trim()||"未命名镜头"}」，只显示稿纸文字，不生成视频。`)}function T(P){i(P),d(`平台条件已设为「${P}」，只影响引用草稿里的平台标注与预览说明，不会发布到任何平台。`)}function I(P){r(P),d(`预览画幅已切换为 ${P}，只改变预览框比例；不会渲染、下载或上传真实视频。`)}function H(){t(Rs),i("小红书视频"),r("9:16"),u(0),d("已恢复视频脚本示例内容与成片条件，本页手动修改被清除。")}function pe(){Ua(e,d,Fp(a,{platform:n,ratio:o}),"视频脚本")}let Te=(0,w.jsxs)(w.Fragment,{children:[(0,w.jsxs)(Pa,{className:"ui05-btn ui05-btn-ghost",confirmLabel:"再点一次确认重置",onArm:()=>d("再次点击将恢复示例脚本与成片条件，本页手动修改会被清除。"),onConfirm:H,children:[(0,w.jsx)(Ee,{size:15,strokeWidth:1.75,"aria-hidden":"true"})," 重置示例"]}),(0,w.jsxs)("button",{type:"button",className:"ui05-btn ui05-btn-primary",onClick:pe,children:[(0,w.jsx)(aa,{size:15,strokeWidth:1.75,"aria-hidden":"true"})," 引用到草稿"]})]}),L=(0,w.jsxs)(w.Fragment,{children:[(0,w.jsxs)(ha,{title:"成片条件",badge:"条件",hint:"用于标注方案与切换预览框比例；不连接真实剪辑、配音、字幕或发布服务。",children:[(0,w.jsxs)("div",{className:"ui05-aside-field",children:[(0,w.jsxs)("span",{className:"ui05-field-label",children:[(0,w.jsx)("span",{children:"发布平台"}),(0,w.jsx)("em",{children:"标注用"})]}),(0,w.jsx)(It,{ariaLabel:"发布平台",value:n,onChange:T,options:Op.map(P=>({value:P,label:P})),size:"sm"})]}),(0,w.jsxs)("div",{className:"ui05-aside-field",children:[(0,w.jsxs)("span",{className:"ui05-field-label",children:[(0,w.jsx)("span",{children:"预览画幅"}),(0,w.jsx)("em",{children:"改变预览框比例"})]}),(0,w.jsx)(It,{ariaLabel:"预览画幅",value:o,onChange:I,options:Es.map(P=>({value:P.id,label:P.id})),size:"sm"}),(0,w.jsxs)("small",{className:"ui05-field-hint",children:["当前：",Es.find(P=>P.id===o)?.label]})]}),(0,w.jsxs)("p",{className:"ui05-aside-foot",children:[(0,w.jsx)(Ja,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," 总时长 ",sa(b)," · 共 ",a.shots.length," 个镜头"]})]}),(0,w.jsx)(qa,{draft:e.draft,setDraft:e.setDraft,assistant:e.assistant,announce:d}),(0,w.jsx)($a,{items:Oa["video-script"]})]});return(0,w.jsxs)(_a,{pageId:"video-script",variant:"video",eyebrow:"内容创作 · 短视频脚本",icon:Et,title:"把每一秒拍什么、说什么，先落在稿纸上",description:"六个镜头都能改名称、时长、画面、口播与字幕；时间码和右侧预览随输入实时更新。这里只做离线稿纸，不生成真实视频或配音。",actions:Te,feedback:s,aside:L,asideLabel:"视频脚本条件栏与记忆引用",children:[(0,w.jsx)("section",{className:"ui05-card ui05-script-meta",children:(0,w.jsxs)("div",{className:"ui05-form-grid",children:[(0,w.jsx)(Ke,{label:"脚本标题",value:a.title,onChange:P=>t(A=>({...A,title:P})),placeholder:"这支视频想让谁记住什么",wide:!0}),(0,w.jsx)(Oe,{label:"本条目标",value:a.goal,onChange:P=>t(A=>({...A,goal:P})),rows:2,placeholder:"一句话写清目标人群与要记住的关键词"})]})}),(0,w.jsxs)("div",{className:"ui05-script-grid",children:[(0,w.jsxs)("div",{className:"ui05-script-col",children:[(0,w.jsxs)("div",{className:"ui05-col-head",children:[(0,w.jsxs)("div",{children:[(0,w.jsx)("span",{className:"ui05-kicker",children:"分镜稿纸"}),(0,w.jsx)("h3",{children:"逐镜编辑"})]}),(0,w.jsxs)("span",{className:"ui05-pill",children:[a.shots.length," 镜 · ",sa(b)]})]}),(0,w.jsx)("div",{className:"ui05-shot-list",children:a.shots.map((P,A)=>{let Y=y[A]??{index:A+1,start:0,end:0,duration:0},he=A===h;return(0,w.jsxs)("article",{className:`ui05-card ui05-shot-card ${he?"is-active":""}`.trim(),onFocusCapture:()=>{he||u(A)},onClick:()=>{he||u(A)},children:[(0,w.jsxs)("header",{className:"ui05-shot-head",children:[(0,w.jsxs)("button",{type:"button",className:"ui05-shot-badge","aria-label":`预览镜头 ${Na(A)}`,"aria-pressed":he,onClick:C=>{C.stopPropagation(),E(A)},children:["镜头 ",Na(A)]}),(0,w.jsxs)("span",{className:"ui05-shot-time",children:[sa(Y.start),"–",sa(Y.end)]}),(0,w.jsxs)("span",{className:"ui05-pill ui05-pill-soft",children:[Y.duration," 秒"]})]}),(0,w.jsxs)("div",{className:"ui05-form-grid",children:[(0,w.jsx)(Ke,{label:"镜头名称",value:P.title,onChange:C=>f(P.id,{title:C}),placeholder:"这一镜承担什么任务"}),(0,w.jsxs)("div",{className:"ui05-field",children:[(0,w.jsxs)("label",{className:"ui05-field-label",htmlFor:`${p}-${P.id}-duration`,children:[(0,w.jsx)("span",{children:"时长"}),(0,w.jsx)("em",{children:"秒"})]}),(0,w.jsxs)("div",{className:"ui05-number-wrap",children:[(0,w.jsx)("input",{id:`${p}-${P.id}-duration`,className:"ui05-input ui05-number-input",type:"number",inputMode:"numeric",min:0,max:600,step:1,value:P.duration,onChange:C=>f(P.id,{duration:Nr(Number(C.target.value))})}),(0,w.jsx)("span",{"aria-hidden":"true",children:"秒"})]}),(0,w.jsx)("small",{className:"ui05-field-hint",children:"改时长会重排后续镜头时间码"})]}),(0,w.jsx)(Oe,{label:"画面 / 动作",value:P.visual,onChange:C=>f(P.id,{visual:C}),rows:2,placeholder:"镜头里看到什么、人物做什么、屏幕出现什么字"}),(0,w.jsx)(Oe,{label:"口播文案",value:P.line,onChange:C=>f(P.id,{line:C}),rows:3,placeholder:"这一镜真正说出口的话"}),(0,w.jsx)(Ke,{label:"字幕关键词",value:P.subtitle,onChange:C=>f(P.id,{subtitle:C}),placeholder:"画面底部出现的短字幕",wide:!0})]})]},P.id)})})]}),(0,w.jsxs)("div",{className:"ui05-script-col ui05-script-preview-col",children:[(0,w.jsxs)("div",{className:"ui05-col-head",children:[(0,w.jsxs)("div",{children:[(0,w.jsx)("span",{className:"ui05-kicker",children:"稿纸预览"}),(0,w.jsxs)("h3",{children:["镜头 ",Na(h)," / ",Na(a.shots.length-1)]})]}),(0,w.jsxs)("div",{className:"ui05-preview-nav",children:[(0,w.jsx)("button",{type:"button",className:"ui05-icon-btn","aria-label":"上一镜",disabled:h<=0,onClick:()=>E(h-1),children:(0,w.jsx)(Aa,{size:16,strokeWidth:1.75,"aria-hidden":"true"})}),(0,w.jsx)("button",{type:"button",className:"ui05-icon-btn","aria-label":"下一镜",disabled:h>=a.shots.length-1,onClick:()=>E(h+1),children:(0,w.jsx)(ze,{size:16,strokeWidth:1.75,"aria-hidden":"true"})})]})]}),(0,w.jsx)("div",{className:"ui05-video-stage","data-ratio":o,children:(0,w.jsxs)("div",{className:"ui05-video-frame",children:[(0,w.jsxs)("div",{className:"ui05-video-top",children:[(0,w.jsxs)("span",{children:["镜头 ",Na(h)," · ",z.title.trim()||"未命名镜头"]}),(0,w.jsxs)("span",{children:[sa(N.start),"–",sa(N.end)]})]}),(0,w.jsxs)("div",{className:"ui05-video-visual",children:[(0,w.jsx)("span",{className:"ui05-kicker",children:"画面 / 动作"}),(0,w.jsx)("p",{children:z.visual.trim()||"画面描述待补充"})]}),(0,w.jsx)("div",{className:"ui05-video-subtitle",children:z.subtitle.trim()||"字幕关键词"}),(0,w.jsx)("div",{className:"ui05-video-progress","aria-hidden":"true",children:(0,w.jsx)("span",{style:{width:`${x}%`}})})]})}),(0,w.jsxs)("div",{className:"ui05-teleprompter",children:[(0,w.jsxs)("span",{className:"ui05-kicker",children:["口播提词 · ",z.title.trim()||"未命名镜头"]}),(0,w.jsx)("p",{children:z.line.trim()||"口播文案待补充"})]}),(0,w.jsxs)("div",{className:"ui05-preview-meta",children:[(0,w.jsxs)("span",{children:[(0,w.jsx)($i,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," ",n]}),(0,w.jsxs)("span",{children:[(0,w.jsx)(An,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," ",o]}),(0,w.jsxs)("span",{children:[(0,w.jsx)(Ja,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," 总时长 ",sa(b)]})]}),(0,w.jsx)(Ii,{children:"这是稿纸与镜头文字预览：不会生成真实视频、配音或字幕文件，也不会上传或发布到任何平台。"})]})]})]})}var Gs=[{value:"sm",label:"小号"},{value:"md",label:"中号"},{value:"lg",label:"大号"}];function Yp(e){let[a,t]=(0,Ya.useState)(Bs),[n,i]=(0,Ya.useState)("视频号"),[o,r]=(0,Ya.useState)("md"),[l,u]=(0,Ya.useState)(0),{feedback:s,announce:d}=Fa(e.notify),p=(0,Ya.useId)(),y=ko(a.segments.map(P=>P.minutes)),b=y.length>0?y[y.length-1].end:0,h=Math.min(l,Math.max(0,a.segments.length-1)),z=a.segments[h],N=y[h]??{index:1,start:0,end:0,duration:0},x=b>0?Math.round(N.start/b*100):0;function f(P,A){t(Y=>({...Y,segments:Y.segments.map(he=>he.id===P?{...he,...A}:he)}))}function E(P){let A=Math.min(Math.max(P,0),a.segments.length-1);u(A);let Y=a.segments[A];Y&&d(`提词已切到第 ${Na(A)} 段「${Y.name.trim()||"未命名段落"}」，只显示稿纸文字，不会开播。`)}function T(P){i(P),d(`直播平台条件已设为「${P}」，只影响参考标注，不会创建直播间或推流。`)}function I(P){r(P);let A=Gs.find(Y=>Y.value===P)?.label??"中号";d(`提词预览字号已切换为「${A}」，只改变本页预览排版。`)}function H(){t(Bs),i("视频号"),r("md"),u(0),d("已恢复直播脚本示例内容与提词条件，本页手动修改被清除。")}function pe(){Ua(e,d,_p(a,{platform:n}),"直播脚本")}let Te=(0,w.jsxs)(w.Fragment,{children:[(0,w.jsxs)(Pa,{className:"ui05-btn ui05-btn-ghost",confirmLabel:"再点一次确认重置",onArm:()=>d("再次点击将恢复示例直播稿与提词条件，本页手动修改会被清除。"),onConfirm:H,children:[(0,w.jsx)(Ee,{size:15,strokeWidth:1.75,"aria-hidden":"true"})," 重置示例"]}),(0,w.jsxs)("button",{type:"button",className:"ui05-btn ui05-btn-primary",onClick:pe,children:[(0,w.jsx)(aa,{size:15,strokeWidth:1.75,"aria-hidden":"true"})," 引用到草稿"]})]}),L=(0,w.jsxs)(w.Fragment,{children:[(0,w.jsxs)(ha,{title:"提词与平台",badge:"条件",hint:"平台仅作方案标注；提词字号只改变预览排版。不连接真实直播、推流、商品链接或互动后台。",children:[(0,w.jsxs)("div",{className:"ui05-aside-field",children:[(0,w.jsxs)("span",{className:"ui05-field-label",children:[(0,w.jsx)("span",{children:"直播平台"}),(0,w.jsx)("em",{children:"标注用"})]}),(0,w.jsx)(It,{ariaLabel:"直播平台",value:n,onChange:T,options:Up.map(P=>({value:P,label:P})),size:"sm"})]}),(0,w.jsxs)("div",{className:"ui05-aside-field",children:[(0,w.jsxs)("span",{className:"ui05-field-label",children:[(0,w.jsx)("span",{children:"提词字号"}),(0,w.jsx)("em",{children:"改变预览字号"})]}),(0,w.jsx)(It,{ariaLabel:"提词字号",value:o,onChange:I,options:Gs.map(P=>({value:P.value,label:P.label})),size:"sm"})]}),(0,w.jsxs)("p",{className:"ui05-aside-foot",children:[(0,w.jsx)(Ja,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," 总时长 ",b," 分钟 · 共 ",a.segments.length," 个段落"]})]}),(0,w.jsx)(qa,{draft:e.draft,setDraft:e.setDraft,assistant:e.assistant,announce:d}),(0,w.jsx)($a,{items:Oa["live-script"]})]});return(0,w.jsxs)(_a,{pageId:"live-script",variant:"live",eyebrow:"内容创作 · 直播脚本",icon:ai,title:"把四十分钟的直播，拆成一段段能执行的话",description:"按时间线编排暖场、讲解、演示与答疑，每段的讲解文案、互动提示与时长都可修改；右侧提词预览随输入实时更新。仅作离线稿纸，不会开播。",actions:Te,feedback:s,aside:L,asideLabel:"直播脚本条件栏与记忆引用",children:[(0,w.jsx)("section",{className:"ui05-card ui05-script-meta",children:(0,w.jsxs)("div",{className:"ui05-form-grid",children:[(0,w.jsx)(Ke,{label:"直播主题",value:a.title,onChange:P=>t(A=>({...A,title:P})),placeholder:"这场直播叫什么、主要讲什么",wide:!0}),(0,w.jsx)(Oe,{label:"本场目标",value:a.goal,onChange:P=>t(A=>({...A,goal:P})),rows:2,placeholder:"观众看完要记住什么、愿意做什么"})]})}),(0,w.jsxs)("div",{className:"ui05-script-grid",children:[(0,w.jsxs)("div",{className:"ui05-script-col",children:[(0,w.jsxs)("div",{className:"ui05-col-head",children:[(0,w.jsxs)("div",{children:[(0,w.jsx)("span",{className:"ui05-kicker",children:"直播流程稿纸"}),(0,w.jsx)("h3",{children:"逐段编辑"})]}),(0,w.jsxs)("span",{className:"ui05-pill",children:[a.segments.length," 段 · ",b," 分钟"]})]}),(0,w.jsx)("div",{className:"ui05-shot-list",children:a.segments.map((P,A)=>{let Y=y[A]??{index:A+1,start:0,end:0,duration:0},he=A===h;return(0,w.jsxs)("article",{className:`ui05-card ui05-shot-card ${he?"is-active":""}`.trim(),onFocusCapture:()=>{he||u(A)},onClick:()=>{he||u(A)},children:[(0,w.jsxs)("header",{className:"ui05-shot-head",children:[(0,w.jsxs)("button",{type:"button",className:"ui05-shot-badge","aria-label":`提词预览第 ${Na(A)} 段`,"aria-pressed":he,onClick:C=>{C.stopPropagation(),E(A)},children:["第 ",Na(A)," 段"]}),(0,w.jsxs)("span",{className:"ui05-shot-time",children:[sa(Y.start*60),"–",sa(Y.end*60)]}),(0,w.jsxs)("span",{className:"ui05-pill ui05-pill-soft",children:[Y.duration," 分钟"]})]}),(0,w.jsxs)("div",{className:"ui05-form-grid",children:[(0,w.jsx)(Ke,{label:"段落名称",value:P.name,onChange:C=>f(P.id,{name:C}),placeholder:"这一段要完成什么"}),(0,w.jsxs)("div",{className:"ui05-field",children:[(0,w.jsxs)("label",{className:"ui05-field-label",htmlFor:`${p}-${P.id}-minutes`,children:[(0,w.jsx)("span",{children:"时长"}),(0,w.jsx)("em",{children:"分钟"})]}),(0,w.jsxs)("div",{className:"ui05-number-wrap",children:[(0,w.jsx)("input",{id:`${p}-${P.id}-minutes`,className:"ui05-input ui05-number-input",type:"number",inputMode:"numeric",min:0,max:240,step:1,value:P.minutes,onChange:C=>f(P.id,{minutes:Nr(Number(C.target.value),240)})}),(0,w.jsx)("span",{"aria-hidden":"true",children:"分钟"})]}),(0,w.jsx)("small",{className:"ui05-field-hint",children:"改时长会重排后续时段"})]}),(0,w.jsx)(Oe,{label:"画面 / 动作",value:P.visual,onChange:C=>f(P.id,{visual:C}),rows:2,placeholder:"主播在做什么、镜头给到什么、画面出现什么字"}),(0,w.jsx)(Oe,{label:"讲解文案",value:P.talk,onChange:C=>f(P.id,{talk:C}),rows:4,hint:"按口语写，短句优先；这里只作提词稿，不会自动播报。",placeholder:"主播这一段真正说出口的话"}),(0,w.jsx)(Oe,{label:"互动提示",value:P.interaction,onChange:C=>f(P.id,{interaction:C}),rows:2,placeholder:"让观众回复数字或二选一的问题；不连接真实评论区"})]})]},P.id)})})]}),(0,w.jsxs)("div",{className:"ui05-script-col ui05-script-preview-col",children:[(0,w.jsxs)("div",{className:"ui05-col-head",children:[(0,w.jsxs)("div",{children:[(0,w.jsx)("span",{className:"ui05-kicker",children:"提词预览"}),(0,w.jsxs)("h3",{children:["第 ",Na(h)," 段 / ",Na(a.segments.length-1)]})]}),(0,w.jsxs)("div",{className:"ui05-preview-nav",children:[(0,w.jsx)("button",{type:"button",className:"ui05-icon-btn","aria-label":"上一段",disabled:h<=0,onClick:()=>E(h-1),children:(0,w.jsx)(Aa,{size:16,strokeWidth:1.75,"aria-hidden":"true"})}),(0,w.jsx)("button",{type:"button",className:"ui05-icon-btn","aria-label":"下一段",disabled:h>=a.segments.length-1,onClick:()=>E(h+1),children:(0,w.jsx)(ze,{size:16,strokeWidth:1.75,"aria-hidden":"true"})})]})]}),(0,w.jsxs)("div",{className:"ui05-prompter","data-size":o,children:[(0,w.jsxs)("div",{className:"ui05-prompter-head",children:[(0,w.jsxs)("span",{children:["第 ",Na(h)," 段 · ",sa(N.start*60),"–",sa(N.end*60)]}),(0,w.jsx)("span",{children:z.name.trim()||"未命名段落"})]}),(0,w.jsx)("div",{className:"ui05-video-progress","aria-hidden":"true",children:(0,w.jsx)("span",{style:{width:`${x}%`}})}),(0,w.jsxs)("span",{className:"ui05-kicker",children:[(0,w.jsx)(Ot,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," 提词 · 讲解文案"]}),(0,w.jsx)("p",{className:"ui05-prompter-talk",children:z.talk.trim()||"讲解文案待补充"}),(0,w.jsxs)("div",{className:"ui05-prompter-interact",children:[(0,w.jsx)("span",{children:"互动提示"}),(0,w.jsx)("p",{children:z.interaction.trim()||"互动提示待补充"})]})]}),(0,w.jsx)("ol",{className:"ui05-rundown","aria-label":"直播流程时间线",children:a.segments.map((P,A)=>{let Y=y[A]??{index:A+1,start:0,end:0,duration:0},he=A===h;return(0,w.jsx)("li",{children:(0,w.jsxs)("button",{type:"button",className:he?"is-active":"","aria-pressed":he,onClick:()=>E(A),children:[(0,w.jsxs)("span",{children:[sa(Y.start*60),"–",sa(Y.end*60)]}),(0,w.jsx)("b",{children:P.name.trim()||"未命名段落"}),(0,w.jsxs)("em",{children:[Y.duration," 分钟"]})]})},P.id)})}),(0,w.jsxs)("div",{className:"ui05-preview-meta",children:[(0,w.jsxs)("span",{children:[(0,w.jsx)(ai,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," ",n]}),(0,w.jsxs)("span",{children:[(0,w.jsx)(Ja,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," 总时长 ",b," 分钟"]}),(0,w.jsxs)("span",{children:[(0,w.jsx)(Ot,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," 字号 ",Gs.find(P=>P.value===o)?.label]})]}),(0,w.jsx)(Ii,{children:"这是直播提词与流程的稿纸预览：不会开播、不录音、不向观众推送互动提示，也不会创建真实直播间或商品链接。"})]})]})]})}var it=require("react");var m=require("react/jsx-runtime");function Zp(e){let[a,t]=(0,it.useState)(Os),[n,i]=(0,it.useState)("edit"),[o,r]=(0,it.useState)("warm"),[l,u]=(0,it.useState)("journal"),[s,d]=(0,it.useState)(""),{feedback:p,announce:y}=Fa(e.notify),b=(0,it.useId)(),h=Us(a),z=Hp(a),N=a.body.replace(/\r\n/g,`
`).split(/\n+/).map(C=>C.trim()).filter(Boolean),x=z.filter(C=>C.ok).length,f=Io.find(C=>C.id===o)??Io[0],E=Lo.find(C=>C.id===l)??Lo[0];function T(C){t(de=>({...de,...C}))}function I(C){i(C),y(C==="preview"?"已切换到小红书笔记预览视图（离线排版示意），不会发布、上传或同步到真实平台。":"已切回编辑视图；刚才的正文、话题与条件仍保留在本页内存中。")}function H(C){let de=Io.find(j=>j.id===C)?.label??"暖橙";r(C),y(`封面配色已切换为「${de}」，只改变离线预览的配色，不生成或上传真实封面图。`)}function pe(C){let de=Lo.find(j=>j.id===C)?.label??"日记体";u(C),y(`正文预览排版已切换为「${de}」，不会改写原始正文。`)}function Te(C){C.preventDefault();let de=qp(a.tags,s);if(!de.added){let Ne=de.reason==="duplicate"?"这个话题已经在列表里。":de.reason==="limit"?"本页样例最多 10 个话题，请先移除一个。":de.reason==="too-long"?"单个话题请控制在 16 字以内。":"先输入一个话题词，再加入话题。";y(Ne);return}let j=Fs(s);t(Ne=>({...Ne,tags:de.tags})),d(""),y(`已添加话题 #${j}（仅本页内存）。`)}function L(C){t(de=>({...de,tags:$p(de.tags,C)})),y(`已移除话题 #${C}（仅本页内存）。`)}function P(){t(Os),r("warm"),u("journal"),i("edit"),d(""),y("已恢复小红书笔记示例，封面配色、排版与编辑状态一并重置；共享草稿不受影响。")}function A(){Ua(e,y,Gp(a),"小红书笔记全文")}let Y=(0,m.jsxs)(m.Fragment,{children:[(0,m.jsx)(It,{ariaLabel:"小红书笔记视图：编辑或预览",value:n,onChange:I,options:[{value:"edit",label:"编辑",icon:Ut},{value:"preview",label:"预览",icon:Qn}]}),(0,m.jsxs)(Pa,{className:"ui05-btn ui05-btn-ghost",confirmLabel:"再点一次确认重置",onArm:()=>y("再次点击将恢复示例笔记与封面/排版条件，本页手动修改被清除。"),onConfirm:P,children:[(0,m.jsx)(Ee,{size:15,strokeWidth:1.75,"aria-hidden":"true"})," 重置示例"]}),(0,m.jsxs)("button",{type:"button",className:"ui05-btn ui05-btn-primary",onClick:A,children:[(0,m.jsx)(aa,{size:15,strokeWidth:1.75,"aria-hidden":"true"})," 引用全文到草稿"]})]}),he=(0,m.jsxs)(m.Fragment,{children:[(0,m.jsxs)(ha,{title:"封面与排版",badge:"条件",hint:"只改变离线预览的配色与段落样式，不会生成图片，也不会改写原始正文。",children:[(0,m.jsxs)("div",{className:"ui05-aside-field",children:[(0,m.jsxs)("span",{className:"ui05-field-label",children:[(0,m.jsx)("span",{children:"封面配色"}),(0,m.jsx)("em",{children:f.label})]}),(0,m.jsx)(ki,{ariaLabel:"封面配色",value:o,onChange:H,options:Io.map(C=>({value:C.id,label:C.label,description:C.hint}))})]}),(0,m.jsxs)("div",{className:"ui05-aside-field",children:[(0,m.jsxs)("span",{className:"ui05-field-label",children:[(0,m.jsx)("span",{children:"正文排版"}),(0,m.jsx)("em",{children:E.label})]}),(0,m.jsx)(ki,{ariaLabel:"正文排版",value:l,onChange:pe,options:Lo.map(C=>({value:C.id,label:C.label,description:C.hint}))})]})]}),(0,m.jsx)(ha,{title:"发布前检查",badge:"实时",hint:"随标题、正文与话题实时更新，仅用于写作自查，不代表平台审核结果。",children:(0,m.jsx)(yi,{items:z})}),(0,m.jsx)(qa,{draft:e.draft,setDraft:e.setDraft,assistant:e.assistant,announce:y}),(0,m.jsx)($a,{items:Oa.xiaohongshu})]});return(0,m.jsx)(_a,{pageId:"xiaohongshu",variant:"xiaohongshu",eyebrow:"内容创作 · 小红书图文",icon:Nn,title:"像给同事分享一样，把一篇笔记写清楚",description:"标题、封面文案、正文与话题都可编辑；在「编辑」与「预览」之间来回切换不会丢内容。预览只做本地排版示意，不会上传或发布。",actions:Y,feedback:p,aside:he,asideLabel:"小红书条件栏与记忆引用",children:n==="edit"?(0,m.jsxs)(m.Fragment,{children:[(0,m.jsxs)("div",{className:"ui05-stat-strip","aria-label":"当前笔记统计",children:[(0,m.jsxs)("div",{children:[(0,m.jsx)("span",{children:"标题"}),(0,m.jsxs)("b",{children:[h.titleLength,(0,m.jsx)("em",{children:"/20 字"})]})]}),(0,m.jsxs)("div",{children:[(0,m.jsx)("span",{children:"正文"}),(0,m.jsxs)("b",{children:[h.bodyLength,(0,m.jsx)("em",{children:"/1000 字"})]})]}),(0,m.jsxs)("div",{children:[(0,m.jsx)("span",{children:"段落"}),(0,m.jsxs)("b",{children:[h.paragraphCount,(0,m.jsx)("em",{children:" 段"})]})]}),(0,m.jsxs)("div",{children:[(0,m.jsx)("span",{children:"话题"}),(0,m.jsxs)("b",{children:[h.tagCount,(0,m.jsx)("em",{children:"/10 个"})]})]}),(0,m.jsxs)("div",{children:[(0,m.jsx)("span",{children:"自查"}),(0,m.jsxs)("b",{children:[x,(0,m.jsxs)("em",{children:["/",z.length," 通过"]})]})]})]}),(0,m.jsxs)("section",{className:"ui05-card",children:[(0,m.jsxs)("div",{className:"ui05-card-head",children:[(0,m.jsxs)("div",{children:[(0,m.jsx)("span",{className:"ui05-kicker",children:"笔记正文"}),(0,m.jsx)("h3",{children:"编辑图文内容"})]}),(0,m.jsx)("span",{className:"ui05-pill",children:"本地草稿 · 未保存"})]}),(0,m.jsxs)("div",{className:"ui05-form-grid",children:[(0,m.jsx)(Ke,{label:"封面文案",value:a.cover,onChange:C=>T({cover:C}),maxLength:24,hint:"显示在预览封面的主标题；自查建议 16 字以内，上限 24 字仅为编辑限制。",placeholder:"一句话让人想点开"}),(0,m.jsx)(Ke,{label:"笔记标题",value:a.title,onChange:C=>T({title:C}),maxLength:30,hint:"建议 20 字以内；上限 30 字仅为编辑限制。",placeholder:"场景 + 人群 + 疑问或结果"}),(0,m.jsx)(Oe,{label:"正文",value:a.body,onChange:C=>T({body:C}),rows:16,maxLength:1200,hint:"空行会在预览里分段；数字清单可直接写在行首。「清单体」预览会给每段加序号标记。",placeholder:"像跟朋友讲清楚一件事那样写"}),(0,m.jsxs)("div",{className:"ui05-field ui05-field-wide",children:[(0,m.jsxs)("div",{className:"ui05-field-label",children:[(0,m.jsxs)("span",{children:["话题标签 · ",a.tags.length,"/10"]}),(0,m.jsx)("em",{children:"不含 # 号，最多 16 字"})]}),(0,m.jsxs)("div",{className:"ui05-tag-editor","aria-label":"已添加的话题标签",children:[a.tags.map(C=>(0,m.jsxs)("span",{className:"ui05-tag-chip",children:["#",C,(0,m.jsx)("button",{type:"button","aria-label":`移除话题 ${C}`,onClick:()=>L(C),children:(0,m.jsx)(We,{size:12,strokeWidth:2.1,"aria-hidden":"true"})})]},C)),a.tags.length===0?(0,m.jsx)("span",{className:"ui05-muted-line",children:"还没有话题标签。"}):null]}),(0,m.jsxs)("form",{className:"ui05-inline-form",onSubmit:Te,children:[(0,m.jsx)("label",{className:"ui05-sr-only",htmlFor:b,children:"添加话题标签"}),(0,m.jsx)("input",{id:b,className:"ui05-input",type:"text",value:s,maxLength:24,placeholder:"输入话题词，例如：冷泡茶",onChange:C=>d(C.target.value)}),(0,m.jsxs)("button",{type:"submit",className:"ui05-btn ui05-btn-soft",children:[(0,m.jsx)(qe,{size:15,strokeWidth:1.75,"aria-hidden":"true"})," 添加话题"]})]})]})]})]}),(0,m.jsx)(Ii,{children:"切到「预览」查看手机端排版示意；右侧检查清单会随输入实时更新。所有内容只留在本页内存，刷新即恢复样例。"})]}):(0,m.jsxs)("section",{className:"ui05-card ui05-social-stage",children:[(0,m.jsxs)("div",{className:"ui05-card-head",children:[(0,m.jsxs)("div",{children:[(0,m.jsx)("span",{className:"ui05-kicker",children:"笔记预览 · 离线排版示意"}),(0,m.jsx)("h3",{children:"读者会看到的笔记"})]}),(0,m.jsx)("span",{className:"ui05-pill",children:"不会发布 · 示例数据"})]}),(0,m.jsxs)("div",{className:"ui05-xhs-layout",children:[(0,m.jsxs)("article",{className:`ui05-xhs-phone ${l==="checklist"?"is-checklist":""}`.trim(),"data-cover":o,"data-layout":l,"aria-label":"小红书笔记预览样例",children:[(0,m.jsxs)("header",{className:"ui05-xhs-bar",children:[(0,m.jsx)("span",{className:"ui05-xhs-brand",children:"小红书 · 笔记预览"}),(0,m.jsx)("span",{"aria-hidden":"true",children:"···"})]}),(0,m.jsxs)("div",{className:"ui05-xhs-cover",children:[(0,m.jsx)("span",{className:"ui05-xhs-cover-kicker",children:"工位茶单 · 04（示例）"}),(0,m.jsx)("p",{className:"ui05-xhs-cover-text",children:a.cover.trim()||"封面文案待补充"}),(0,m.jsx)("span",{className:"ui05-xhs-cover-foot",children:"阿澄的工位茶单"})]}),(0,m.jsxs)("div",{className:"ui05-xhs-content",children:[(0,m.jsx)("h4",{children:a.title.trim()||"标题待补充"}),(0,m.jsx)("div",{className:"ui05-note-body",children:N.length>0?N.map((C,de)=>(0,m.jsx)("p",{children:C},`${de}-${C}`)):(0,m.jsx)("p",{className:"ui05-muted-line",children:"正文为空，切回编辑开始写。"})}),(0,m.jsx)("div",{className:"ui05-xhs-tags",children:a.tags.map(C=>(0,m.jsxs)("span",{children:["#",C]},C))}),(0,m.jsxs)("div",{className:"ui05-xhs-foot",children:[(0,m.jsx)("span",{children:"作者：阿澄的工位茶单（示例）"}),(0,m.jsx)("span",{children:"编辑于今天"})]}),(0,m.jsxs)("div",{className:"ui05-xhs-actions","aria-label":"示例互动数据",children:[(0,m.jsxs)("span",{children:[(0,m.jsx)(Nn,{size:14,strokeWidth:1.75,"aria-hidden":"true"})," 128"]}),(0,m.jsxs)("span",{children:[(0,m.jsx)(oo,{size:14,strokeWidth:1.75,"aria-hidden":"true"})," 96"]}),(0,m.jsxs)("span",{children:[(0,m.jsx)(ua,{size:14,strokeWidth:1.75,"aria-hidden":"true"})," 12"]}),(0,m.jsx)("em",{children:"示例数据"})]})]})]}),(0,m.jsxs)("aside",{className:"ui05-preview-side","aria-label":"预览说明",children:[(0,m.jsxs)("div",{className:"ui05-preview-note",children:[(0,m.jsx)("span",{className:"ui05-kicker",children:"预览说明"}),(0,m.jsx)("h4",{children:"这是排版示意，不是已发布笔记"}),(0,m.jsx)("p",{children:"正文与封面只在本地排版，不会上传图片、不会生成真实封面、不会同步账号或发布。互动数字均为固定示例。"})]}),(0,m.jsxs)("ul",{className:"ui05-preview-tips",children:[(0,m.jsxs)("li",{children:[(0,m.jsx)(Ce,{size:13,strokeWidth:2,"aria-hidden":"true"}),(0,m.jsxs)("span",{children:["右侧检查清单随编辑实时更新，当前 ",x,"/",z.length," 项通过。"]})]}),(0,m.jsxs)("li",{children:[(0,m.jsx)(Ce,{size:13,strokeWidth:2,"aria-hidden":"true"}),(0,m.jsx)("span",{children:"点「引用全文到草稿」会把当前标题、正文与话题放进共享草稿。"})]}),(0,m.jsxs)("li",{children:[(0,m.jsx)(Ce,{size:13,strokeWidth:2,"aria-hidden":"true"}),(0,m.jsx)("span",{children:"切回「编辑」不会丢失刚才的修改；刷新页面则恢复示例。"})]})]}),(0,m.jsxs)("div",{className:"ui05-preview-meta",children:[(0,m.jsxs)("span",{children:[(0,m.jsx)(Nn,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," 封面配色：",f.label]}),(0,m.jsxs)("span",{children:[(0,m.jsx)(Ut,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," 正文排版：",E.label]}),(0,m.jsxs)("span",{children:[(0,m.jsx)(Ja,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," 预计阅读：约 ",Math.max(1,Math.ceil(h.bodyLength/300))," 分钟"]})]})]})]})]})})}function Jp(e){let[a,t]=(0,it.useState)(_s),[n,i]=(0,it.useState)("edit"),[o,r]=(0,it.useState)("magazine"),{feedback:l,announce:u}=Fa(e.notify),s=$s(a),d=Wp(a),p=qs(a.body),y=d.filter(I=>I.ok).length,b=Co.find(I=>I.id===o)??Co[0];function h(I){t(H=>({...H,...I}))}function z(I){i(I),u(I==="preview"?"已切换到公众号文章预览视图（离线排版示意），不会发布、群发、上传或同步到真实公众号后台。":"已切回编辑视图；刚才的标题、摘要、正文与排版条件仍保留在本页内存中。")}function N(I){let H=Co.find(pe=>pe.id===I)?.label??"留白杂志";r(I),u(`排版主题已切换为「${H}」，只改变离线预览样式，不修改正文。`)}function x(){t(_s),r("magazine"),i("edit"),u("已恢复公众号文章示例，排版主题与编辑状态一并重置；共享草稿不受影响。")}function f(){Ua(e,u,Vp(a),"公众号文章全文")}let E=(0,m.jsxs)(m.Fragment,{children:[(0,m.jsx)(It,{ariaLabel:"公众号文章视图：编辑或预览",value:n,onChange:z,options:[{value:"edit",label:"编辑",icon:Ut},{value:"preview",label:"预览",icon:Qn}]}),(0,m.jsxs)(Pa,{className:"ui05-btn ui05-btn-ghost",confirmLabel:"再点一次确认重置",onArm:()=>u("再次点击将恢复示例文章与排版主题，本页手动修改被清除。"),onConfirm:x,children:[(0,m.jsx)(Ee,{size:15,strokeWidth:1.75,"aria-hidden":"true"})," 重置示例"]}),(0,m.jsxs)("button",{type:"button",className:"ui05-btn ui05-btn-primary",onClick:f,children:[(0,m.jsx)(aa,{size:15,strokeWidth:1.75,"aria-hidden":"true"})," 引用全文到草稿"]})]}),T=(0,m.jsxs)(m.Fragment,{children:[(0,m.jsx)(ha,{title:"排版主题",badge:"条件",hint:"只改变离线预览的字体、留白与小标题样式，不修改正文，也不会生成真实文章或封图。",children:(0,m.jsxs)("div",{className:"ui05-aside-field",children:[(0,m.jsxs)("span",{className:"ui05-field-label",children:[(0,m.jsx)("span",{children:"文章版式"}),(0,m.jsx)("em",{children:b.label})]}),(0,m.jsx)(ki,{ariaLabel:"公众号排版主题",value:o,onChange:N,options:Co.map(I=>({value:I.id,label:I.label,description:I.hint}))})]})}),(0,m.jsx)(ha,{title:"发布前检查",badge:"实时",hint:"随标题、摘要与正文实时更新，仅用于写作自查，不代表平台审核结果。",children:(0,m.jsx)(yi,{items:d})}),(0,m.jsx)(qa,{draft:e.draft,setDraft:e.setDraft,assistant:e.assistant,announce:u}),(0,m.jsx)($a,{items:Oa["wechat-article"]})]});return(0,m.jsx)(_a,{pageId:"wechat-article",variant:"wechat",eyebrow:"内容创作 · 公众号长文",icon:Ut,title:"给长文一点呼吸：先写顺，再调版式",description:"标题、摘要与正文均可编辑，用「## 」写小标题、「> 」写引用。切到「预览」查看杂志式排版；这只是离线预览，不会保存或群发。",actions:E,feedback:l,aside:T,asideLabel:"公众号条件栏与记忆引用",children:n==="edit"?(0,m.jsxs)(m.Fragment,{children:[(0,m.jsxs)("div",{className:"ui05-stat-strip","aria-label":"当前文章统计",children:[(0,m.jsxs)("div",{children:[(0,m.jsx)("span",{children:"标题"}),(0,m.jsxs)("b",{children:[s.titleLength,(0,m.jsx)("em",{children:"/64 字"})]})]}),(0,m.jsxs)("div",{children:[(0,m.jsx)("span",{children:"摘要"}),(0,m.jsxs)("b",{children:[s.digestLength,(0,m.jsx)("em",{children:"/120 字"})]})]}),(0,m.jsxs)("div",{children:[(0,m.jsx)("span",{children:"正文"}),(0,m.jsxs)("b",{children:[s.bodyLength,(0,m.jsx)("em",{children:" 字"})]})]}),(0,m.jsxs)("div",{children:[(0,m.jsx)("span",{children:"小标题"}),(0,m.jsxs)("b",{children:[s.headingCount,(0,m.jsx)("em",{children:" 个"})]})]}),(0,m.jsxs)("div",{children:[(0,m.jsx)("span",{children:"预计阅读"}),(0,m.jsxs)("b",{children:[s.readingMinutes,(0,m.jsx)("em",{children:" 分钟"})]})]})]}),(0,m.jsxs)("section",{className:"ui05-card",children:[(0,m.jsxs)("div",{className:"ui05-card-head",children:[(0,m.jsxs)("div",{children:[(0,m.jsx)("span",{className:"ui05-kicker",children:"长文正文"}),(0,m.jsx)("h3",{children:"编辑文章内容"})]}),(0,m.jsx)("span",{className:"ui05-pill",children:"本地草稿 · 未保存"})]}),(0,m.jsxs)("div",{className:"ui05-form-grid",children:[(0,m.jsx)(Ke,{label:"文章标题",value:a.title,onChange:I=>h({title:I}),maxLength:64,hint:"建议把核心观点放进标题前半句；64 字为编辑上限。",placeholder:"一个具体场景 + 一个想讲清的观点"}),(0,m.jsx)(Oe,{label:"摘要 / 导语",value:a.digest,onChange:I=>h({digest:I}),rows:2,maxLength:120,hint:"出现在标题下方，承担「为什么值得读完」的理由。",placeholder:"用一到两句话概括文章价值"}),(0,m.jsx)(Oe,{label:"正文",value:a.body,onChange:I=>h({body:I}),rows:20,maxLength:2e4,hint:"轻量排版标记：以「## 」开头的行为小标题，「> 」开头的行为引用，空行分段；预览会即时呈现对应版式。",placeholder:"从读者的一个具体场景写起"})]})]}),(0,m.jsx)(Ii,{children:"右侧检查清单随标题、摘要、正文实时更新；切到「预览」查看排版。所有内容只存在本页内存，不保存到知识库或公众号后台。"})]}):(0,m.jsxs)("section",{className:"ui05-card ui05-social-stage",children:[(0,m.jsxs)("div",{className:"ui05-card-head",children:[(0,m.jsxs)("div",{children:[(0,m.jsx)("span",{className:"ui05-kicker",children:"文章预览 · 离线排版示意"}),(0,m.jsx)("h3",{children:"读者会看到的版式"})]}),(0,m.jsx)("span",{className:"ui05-pill",children:"不会发布 · 不会群发"})]}),(0,m.jsxs)("div",{className:"ui05-wechat-wrap",children:[(0,m.jsxs)("article",{className:`ui05-wechat-sheet ui05-wechat-${o}`.trim(),"data-theme":o,"aria-label":"公众号文章排版预览样例",children:[(0,m.jsxs)("header",{className:"ui05-wechat-header",children:[(0,m.jsx)("span",{children:"公众号文章 · 排版预览"}),(0,m.jsxs)("span",{children:[b.label," · 示意"]})]}),(0,m.jsx)("h2",{className:"ui05-wechat-title",children:a.title.trim()||"标题待补充"}),(0,m.jsxs)("p",{className:"ui05-wechat-byline",children:["阿澄的工位茶单 · 预计阅读 ",s.readingMinutes," 分钟 · 示例作者"]}),(0,m.jsx)("p",{className:"ui05-wechat-digest",children:a.digest.trim()||"摘要待补充"}),(0,m.jsx)("div",{className:"ui05-wechat-body",children:p.length>0?p.map((I,H)=>I.kind==="heading"?(0,m.jsx)("h3",{children:I.text},`${H}-${I.text}`):I.kind==="quote"?(0,m.jsx)("blockquote",{children:I.text},`${H}-${I.text}`):(0,m.jsx)("p",{children:I.text},`${H}-${I.text}`)):(0,m.jsx)("p",{className:"ui05-muted-line",children:"正文为空，切回编辑开始写。"})}),(0,m.jsx)("footer",{className:"ui05-wechat-footer",children:"— 示例排版 · 不生成真实阅读数 —"})]}),(0,m.jsxs)("aside",{className:"ui05-preview-side","aria-label":"预览说明",children:[(0,m.jsxs)("div",{className:"ui05-preview-note",children:[(0,m.jsx)("span",{className:"ui05-kicker",children:"预览说明"}),(0,m.jsx)("h4",{children:"这是离线排版，不是已发布文章"}),(0,m.jsx)("p",{children:"不会上传、不会保存到公众号后台、不会群发或生成分享链接。阅读时长仅按正文字数估算，不代表真实阅读数据。"})]}),(0,m.jsxs)("ul",{className:"ui05-preview-tips",children:[(0,m.jsxs)("li",{children:[(0,m.jsx)(Ce,{size:13,strokeWidth:2,"aria-hidden":"true"}),(0,m.jsxs)("span",{children:["当前排版主题：",b.label,"，切换只改变预览样式。"]})]}),(0,m.jsxs)("li",{children:[(0,m.jsx)(Ce,{size:13,strokeWidth:2,"aria-hidden":"true"}),(0,m.jsxs)("span",{children:["正文含 ",s.headingCount," 个小标题、",s.paragraphCount," 个段落，检查清单显示 ",y,"/",d.length," 项通过。"]})]}),(0,m.jsxs)("li",{children:[(0,m.jsx)(Ce,{size:13,strokeWidth:2,"aria-hidden":"true"}),(0,m.jsx)("span",{children:"点「引用全文到草稿」把标题、摘要与正文一起放进共享草稿，交给右侧助手继续看。"})]})]}),(0,m.jsxs)("div",{className:"ui05-preview-meta",children:[(0,m.jsxs)("span",{children:[(0,m.jsx)(Ja,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," 预计阅读：",s.readingMinutes," 分钟"]}),(0,m.jsxs)("span",{children:[(0,m.jsx)(Ut,{size:13,strokeWidth:1.75,"aria-hidden":"true"})," 正文字数：",Qa(a.body)," 字"]})]})]})]})]})})}var Ws=require("react/jsx-runtime");function C0(e){return(0,Ws.jsx)(Hs,{...e,variant:"persona"})}function S0(e){return(0,Ws.jsx)(Hs,{...e,variant:"archive"})}var ef=Ka({pageId:"persona",component:C0},{pageId:"archive",component:S0},{pageId:"product-hub",component:jp},{pageId:"position",component:Kp},{pageId:"titles",component:Xp},{pageId:"video-script",component:Qp},{pageId:"live-script",component:Yp},{pageId:"xiaohongshu",component:Zp},{pageId:"wechat-article",component:Jp});var Di=require("react");var Dr={all:"全部",commerce:"电商",content:"内容",review:"审核"},af=["all","commerce","content","review"],No=[{value:"editable-doc",label:"可编辑文档"},{value:"checklist",label:"检查清单"},{value:"handoff",label:"分工说明"}],Gt=[{id:"launch-check",name:"商品上新检查表",summary:"产品、目标人群、渠道逐项核对，避免漏掉上架前的关键信息。",fields:["产品","目标人群","渠道"],category:"commerce",defaultProject:"青柚气泡水上新",defaultRequirement:"列出执行步骤及审核岗位",steps:[{title:"核对产品资料",detail:"确认规格、口径与可对外使用的卖点，不夸大功效。"},{title:"对齐人群与场景",detail:"写明核心人群与典型饮用场景，避免泛泛而谈。"},{title:"检查渠道物料",detail:"按渠道列出主图、详情页与社媒笔记的缺口。"},{title:"列出待确认项",detail:"把价格、有效期与规格等敏感信息交回人工确认。"}]},{id:"social-outline",name:"社媒笔记提纲",summary:"从一个选题切角出发，组织卖点顺序并匹配账号表达风格。",fields:["选题","卖点","风格"],category:"content",defaultProject:"青柚气泡水 · 夏日笔记",defaultRequirement:"给出三个不同切入角度，并标注配图建议",steps:[{title:"确定选题切角",detail:"从场景、口感或提问中挑一个主切角，不同时铺开三条线。"},{title:"组织卖点顺序",detail:"第一段先写真实体验，再补充规格与饮用建议。"},{title:"匹配账号语气",detail:"沿用已确认的人设风格，避免夸张词与绝对化表述。"}]},{id:"poster-review",name:"海报审稿清单",summary:"从构图、用词到价格信息，按检查项回看海报样张。",fields:["构图","用词","价格"],category:"review",defaultProject:"青柚一夏 · 夏日海报",defaultRequirement:"逐项给出通过 / 待修改，并写明修改理由",steps:[{title:"检查构图层级",detail:"主标题、产品与角标是否一眼能分清，留白是否充足。"},{title:"核对用词边界",detail:"去掉绝对化、功效化用语，品牌名与规格逐字核对。"},{title:"比对价格规格",detail:"价格与规格属于敏感信息，只核对人工提供的版本，不自动改写。"}]},{id:"short-video-beats",name:"短视频脚本拆解",summary:"把一条 30 秒短视频拆成开场、镜头与收口，方便逐镜确认。",fields:["开场","镜头","收口"],category:"content",defaultProject:"一杯夏天 · 30 秒短视频",defaultRequirement:"按时间轴列出镜头、画面与口播，控制在 30 秒内",steps:[{title:"三秒开场钩子",detail:"用画面动作或一句提问留住注意力，不提前透支卖点。"},{title:"镜头与口播对应",detail:"每个时间段只安排一个画面重点，口播短句为主。"},{title:"结尾行动提示",detail:"收口回到产品名与饮用建议，避免虚构促销信息。"}]},{id:"live-runbook",name:"直播间流程单",summary:"安排暖场、产品演示与答疑节奏，确保直播段落不遗漏。",fields:["开场","演示","答疑"],category:"commerce",defaultProject:"夏日新品直播间",defaultRequirement:"按分钟列出段落目标与互动问题",steps:[{title:"暖场与主题",detail:"开场说明本场主题，用一个小问题收集观众口味偏好。"},{title:"产品演示节奏",detail:"先展示原味，再演示加冰与搭配，每一步说明观察点。"},{title:"集中答疑与回顾",detail:"汇总口感、规格与饮用方式问题，提醒查看商品说明。"}]},{id:"detail-copy-skeleton",name:"详情页文案骨架",summary:"拆出首屏、卖点分屏与规格说明，适合先写草稿再排版。",fields:["首屏","卖点","规格"],category:"content",defaultProject:"青柚气泡水 · 电商详情页",defaultRequirement:"每一段写成可直接排版的短文案",steps:[{title:"首屏主视觉文案",detail:"一句主标题 + 一句副标题，说清产品与第一感受。"},{title:"卖点分屏文案",detail:"每个分屏只讲一个卖点，正文控制在两到三句。"},{title:"规格与温馨提示",detail:"规格、类型与饮用建议按实际包装信息核对后再放行。"}]}],Wt=[{id:"hero",name:"白底主图",hint:"干净留白，突出罐身与品牌名",variant:"citrus",badge:"01 · 白底主图",defaultTitle:"青柚一夏",defaultSubtitle:"清爽微苦 · 330 ml",defaultDetails:{ice:!1,bubbles:!1,mint:!0}},{id:"texture",name:"口感细节",hint:"放大果肉与气泡，强调清爽口感",variant:"apricot",badge:"02 · 口感细节",defaultTitle:"一口微苦",defaultSubtitle:"细密气泡 · 青柚回甘",defaultDetails:{ice:!1,bubbles:!0,mint:!0}},{id:"scene",name:"午后场景",hint:"加冰与窗边光线，带出午后休息感",variant:"aqua",badge:"03 · 午后场景",defaultTitle:"午后加冰",defaultSubtitle:"给忙碌留一点轻松",defaultDetails:{ice:!0,bubbles:!0,mint:!1}}],Vs=[{id:"ice",label:"加冰"},{id:"bubbles",label:"气泡"},{id:"mint",label:"青柚叶"}],St=[{value:"portrait",label:"3 : 4 竖版",hint:"适合主图与详情首屏"},{value:"square",label:"1 : 1 方图",hint:"适合信息流与朋友圈"},{value:"story",label:"9 : 16 故事",hint:"适合竖屏故事与短片封面"}],Li=[{id:"fresh",name:"清新上新",layoutHint:"留白 · 居中构图",variant:"citrus",defaultTitle:"青柚一夏",defaultSubtitle:"清爽微苦 · 冰镇更好喝",defaultBadge:"夏日上新"},{id:"closeup",name:"夏日特写",layoutHint:"大字 · 特写构图",variant:"apricot",defaultTitle:"一口青柚",defaultSubtitle:"细密气泡在舌尖散开",defaultBadge:"口感特写"},{id:"picnic",name:"周末野餐",layoutHint:"场景 · 轻松氛围",variant:"aqua",defaultTitle:"去野餐吧",defaultSubtitle:"把青柚气泡水装进野餐篮",defaultBadge:"周末限定"}],Ci=[{id:"center",label:"居中聚焦",hint:"标题居中，产品在下方"},{id:"split",label:"左文右图",hint:"左侧文案，右侧产品"},{id:"stack",label:"上下分栏",hint:"上方标题，下方场景"}],Ar=[{id:"citrus",label:"清新绿",swatch:"#c7da95"},{id:"apricot",label:"奶油杏",swatch:"#f1c98e"},{id:"aqua",label:"海盐蓝",swatch:"#a7d7d9"}],Vt=[{id:"handoff",label:"资料交接",hint:"确认可用资料"},{id:"frame",label:"内容框架",hint:"选择展示段落"},{id:"copy",label:"文案",hint:"调整标题正文"},{id:"layout",label:"分屏",hint:"选择卖点与色调"},{id:"preview",label:"预览",hint:"检查整页样例"}],js=[{id:"product",label:"产品资料",detail:"青柚气泡水 · 330 ml · 青柚风味气泡饮料",tag:"示例资料"},{id:"selling",label:"卖点清单",detail:"清新柚香 / 细密气泡 / 微苦回甘",tag:"示例卖点"},{id:"brand",label:"品牌表达规范",detail:"自然、克制，不夸大功效，不写绝对化用语",tag:"示例规范"},{id:"art",label:"画面样张",detail:"页内 CSS / SVG 自绘，不读取本地上传文件",tag:"页内自绘"}],Tr=[{id:"hero",label:"首屏主视觉",detail:"主标题 + 副标题 + 产品样张"},{id:"texture",label:"卖点分屏",detail:"青柚与气泡的短文案与图标"},{id:"spec",label:"规格说明",detail:"品名、净含量、类型与饮用建议"}],Ks=[{id:"citrus",label:"青柚清香"},{id:"bubble",label:"细密气泡"},{id:"ice",label:"冰镇更佳"}],zr=[{id:"citrus",label:"清新绿"},{id:"aqua",label:"海盐蓝"},{id:"apricot",label:"奶油杏"}],tf=[{label:"品名",value:"青柚气泡水（示例）"},{label:"净含量",value:"330 ml"},{label:"产品类型",value:"青柚风味气泡饮料"},{label:"饮用建议",value:"冰镇后饮用，开罐后请尽快饮用"}],nf={heroTitle:"青柚一夏",heroSubtitle:"第一口微苦，第二口全是青柚香",textureTitle:"青柚与气泡",textureBody:"细密气泡沿着杯壁往上走，青柚的清香慢慢散开。",specTitle:"规格说明",specBody:"青柚风味气泡饮料 · 330 ml · 建议冰镇饮用"},of="6 月 15 日至 21 日",qn=[{id:"mon",short:"周一",label:"周一",date:15},{id:"tue",short:"周二",label:"周二",date:16},{id:"wed",short:"周三",label:"周三",date:17},{id:"thu",short:"周四",label:"周四",date:18},{id:"fri",short:"周五",label:"周五",date:19},{id:"sat",short:"周六",label:"周六",date:20},{id:"sun",short:"周日",label:"周日",date:21}],Ia=[{id:"mon-warmup",dayId:"mon",time:"09:30",kind:"新品预告",title:"办公桌上的青柚香",defaultCopy:"今天的办公桌多了一点青柚香。下午三点，给自己开一罐清爽。",variant:"citrus"},{id:"wed-scene",dayId:"wed",time:"14:00",kind:"场景分享",title:"午后加冰时刻",defaultCopy:"一杯加冰青柚，配一段午后休息。微苦之后，是细细的气泡和回甘。",variant:"apricot"},{id:"fri-engage",dayId:"fri",time:"17:30",kind:"周末互动",title:"野餐篮里带什么",defaultCopy:"周末去野餐，篮子里一定要带什么？评论区聊聊你的清单。",variant:"aqua"}],Si=[{id:"linwan",label:"林晚 · 品牌内容顾问"},{id:"unselected",label:"未选择人设卡"}],Rr=[{id:"seed",label:"新品种草"},{id:"scene",label:"场景教育"},{id:"engage",label:"互动升温"}],Ni=[{id:"three",label:"每周三条",target:3},{id:"five",label:"每周五条",target:5}],rf="主打午后加冰场景，语气轻松克制，不写功效承诺。",Er=["嗨，欢迎来到今天的运营分享。","","青柚气泡水上市啦！真实青柚汁搭配细密气泡，入口清爽，微苦回甘。","","午后加冰，或者通勤随身带一罐，给忙碌的下午留一点轻松时刻。"].join(`
`),Ha={mode:"primary",voiceId:"lingxin",tone:"自然",rate:1,volume:50,pitch:1},sf=[{id:"primary",name:"初级配音",desc:"整篇直出 · 快速试听"},{id:"advanced",name:"高级配音",desc:"拆段停顿 · 精细调节"}],Po=[{id:"mine",name:"我的主播音",tag:"我的音色 · 示例"},{id:"lingxin",name:"龙安灵心（女声）",tag:"知识分享 · 清晰亲和"},{id:"huan",name:"龙安欢",tag:"教程课程 · 活泼明亮"},{id:"lufeng",name:"龙安陆风（男声）",tag:"商业口播 · 沉稳有力"},{id:"lingxi",name:"龙安灵犀",tag:"故事讲述 · 细腻舒缓"}],lf=["自然","热情","沉稳","亲切","开心轻松"],df=[{id:"autoSplit",label:"AI 自动拆段"},{id:"stress",label:"标注重音"},{id:"pause",label:"插入停顿"}],wa={rate:{min:.5,max:2,step:.1,unit:"×",label:"语速"},volume:{min:0,max:100,step:1,unit:"",label:"音量"},pitch:{min:.5,max:2,step:.1,unit:"×",label:"音调"}},cn=[{id:"look",label:"选形象",hint:"挑一个口播数字形象",badge:"第 1 步"},{id:"voice",label:"配声音",hint:"选择示例音色与语速",badge:"第 2 步"},{id:"script",label:"写口播",hint:"调整文稿与画面比例",badge:"第 3 步"},{id:"check",label:"查口型",hint:"检查配置后再预览",badge:"第 4 步"}],Mo=[{id:"guide",name:"夏日讲解员",tag:"清爽 · 元气口播",hair:"bob",palette:"citrus",hairColor:"#4b332a",topColor:"#f3f7e6",pinColor:"#f27b2c"},{id:"clerk",name:"清新店员",tag:"亲切 · 产品介绍",hair:"pony",palette:"peach",hairColor:"#6a4230",topColor:"#fff1e6",pinColor:"#d95a4e"},{id:"owner",name:"品牌主理人",tag:"沉稳 · 品牌故事",hair:"short",palette:"aqua",hairColor:"#2f3c44",topColor:"#e7f4f4",pinColor:"#2e7f86"}],Do=[{id:"lingxin",name:"龙安灵心（女声）",tag:"自然亲切 · 示例音色"},{id:"lufeng",name:"龙安陆风（男声）",tag:"沉稳清晰 · 示例音色"},{id:"huan",name:"龙安欢",tag:"明快活泼 · 示例音色"},{id:"lingxi",name:"龙安灵犀",tag:"细腻舒缓 · 示例音色"}],Ao=[{id:"portrait",label:"9 : 16 竖屏",hint:"短视频与故事"},{id:"wide",label:"16 : 9 横屏",hint:"课程与直播回放"},{id:"square",label:"1 : 1 方图",hint:"信息流与朋友圈"}],Br=[{id:"morning",label:"青柚清晨",palette:"citrus"},{id:"cream",label:"奶油午后",palette:"apricot"},{id:"soda",label:"海盐气泡",palette:"aqua"}],uf=["大家好，今天想跟你分享一杯清爽的夏日饮品。","","青柚气泡水，入口微苦，回甘清爽。","","午后加冰刚刚好，给忙碌的下午留一点轻松时刻。"].join(`
`),To=[{id:"chrome",label:"Chrome",mark:"C",color:"#4b8bf4",url:"chrome://extensions",folder:"zhiyuan-chrome"},{id:"edge",label:"Edge",mark:"E",color:"#12a594",url:"edge://extensions",folder:"zhiyuan-edge"},{id:"firefox",label:"Firefox",mark:"F",color:"#f97316",url:"about:debugging#/runtime/this-firefox",folder:"zhiyuan-firefox"},{id:"qq",label:"QQ 浏览器",mark:"Q",color:"#2563eb",url:"qqbrowser://extensions",folder:"zhiyuan-qq"}],Xs=[{id:"xiaohongshu",label:"小红书",detail:"图文笔记与视频素材"},{id:"douyin",label:"抖音",detail:"短视频与口播参考"},{id:"bilibili",label:"B 站",detail:"长视频与专栏内容"},{id:"wechat",label:"公众号",detail:"图文正文与配图"}],cf=["小红书","抖音","B 站","公众号"],Qs=["打开小红书 / 抖音页面","点击工具栏里的「知源」","选素材一键入库"],pf="本机素材库 / 夏日饮品";function Ys(e){return e==="all"?Gt:Gt.filter(a=>a.category===e)}function ff(e,a){return e.find(t=>t.id===a)??e[0]??Gt[0]}function N0(e){return No.find(a=>a.value===e)?.label??No[0].label}function P0(e,a,t,n){let i=a.trim()||e.defaultProject,o=n.trim()||e.defaultRequirement;return[`> 引用面板《${e.name}》｜${e.fields.join("、")}`,`- 目标项目：${i}`,`- 交付形式：${N0(t)}`,`- 本次要求：${o}`].join(`
`)}function mf(e,a,t,n,i){let o=P0(a,t,n,i);if(e.includes(o))return{draft:e,added:!1};let r=e.replace(/\s+$/u,"");return{draft:r?`${r}

${o}
`:`${o}
`,added:!0}}function Nt(e,a){return{...e,[a]:!e[a]}}function Pi(e){return Array.from(String(e??"").replace(/\s+/gu,"")).length}function zo(e,a){let t=Pi(e);if(!t)return 0;let n=Number.isFinite(a)&&a>0?a:1;return Math.max(1,Math.round(t/4.2/n))}function Ro(e){let a=Math.max(0,Math.round(Number.isFinite(e)?e:0)),t=Math.floor(a/60),n=a%60;return`${t}:${String(n).padStart(2,"0")}`}function Mi(e,a,t){return!(t>a)||!Number.isFinite(e)?0:Math.max(0,Math.min(100,Math.round((e-a)/(t-a)*100)))}function ya(e){return`${(Number.isFinite(e)?e:1).toFixed(1)}×`}function gf(e){return Po.find(a=>a.id===e)??Po[1]}function hf(e){return String(e??"").replace(/\r\n?/gu,`
`).split(`
`).map(a=>{let t=a.replace(/^[ \t\u3000]+/u,"");return t?a.startsWith("　　")?a:`　　${t}`:""}).join(`
`)}function xf(e){return String(e??"").replace(/\r\n?/gu,`
`).split(`
`).map(a=>a.replace(/[ \t\u3000]+$/u,"")).join(`
`).replace(/\n{3,}/gu,`

`).replace(/^\n+/u,"").replace(/\n+$/u,"")}function $n(e){return qn.find(a=>a.id===e)??qn[0]}function Zs(e,a){return a==="all"?e:e.filter(t=>t.dayId===a)}function bf(e){let a={mon:0,tue:0,wed:0,thu:0,fri:0,sat:0,sun:0};for(let t of e)a[t.dayId]+=1;return a}function vf(e,a){return e.find(t=>t.id===a)??e[0]??null}function Or(e){return Si.find(a=>a.id===e)?.label??Si[0].label}function M0(e,a,t){return[`> 朋友圈排期｜${$n(e.dayId).label} ${e.time} · ${e.kind}`,a.trim()||e.defaultCopy,`- 示例人设：${Or(t)}`].join(`
`)}function wf(e,a,t,n){let i=M0(a,t,n);if(e.includes(i))return{draft:e,added:!1};let o=e.replace(/\s+$/u,"");return{draft:o?`${o}

${i}
`:`${i}
`,added:!0}}function yf(e){let a=e.lookId.trim(),t=e.voiceId.trim(),n=Pi(e.script),i=Ro(zo(e.script,e.rate));return[{id:"look",label:"数字形象",detail:a?`已选示例形象（${a}）`:"尚未选择示例形象",state:a?"ok":"attention"},{id:"voice",label:"示例配音",detail:t?`已选示例音色（${t}），语速 ${ya(e.rate)}`:"尚未选择示例音色",state:t?"ok":"attention"},{id:"script",label:"口播文稿",detail:n>=12?`${n} 字 · 预计约 ${i}`:"文稿过短，建议至少写满一句口播",state:n>=12?"ok":"attention"},{id:"lip",label:"口型预览",detail:e.checked?"页内检查已完成，未合成视频、未调用模型":"待预览：仅检查配置，不生成画面",state:e.checked?"ok":"pending"}]}function kf(e){return String(e??"").split(/\r?\n/u).map(t=>t.trim()).find(Boolean)??""}function Fr(e){return To.find(a=>a.id===e)??To[0]}function If(e){let a=Fr(e),t=a.id==="firefox";return[{title:"下载并解压知源安装包",badge:"约 20 秒",desc:`点击左侧「获取知源安装包」，选择 ${a.label} 版本下载后，解压到固定的文件夹。`},{title:"打开浏览器扩展管理页",badge:"地址栏输入",desc:t?"在地址栏输入下面的地址并回车，进入临时附加组件调试页。":"在地址栏输入下面的地址并回车，进入扩展程序管理页。"},{title:"开启「开发者模式」",badge:"1 个开关",desc:t?"在调试页顶部确认允许临时载入附加组件；首次使用请勾选已了解提示。":"在扩展管理页的右上角打开「开发者模式」开关，页面会出现加载按钮。"},{title:t?"临时载入附加组件并固定":"加载已解压的扩展程序并固定",badge:"完成示例",desc:t?`点击「临时载入附加组件」，选中 ${a.folder}/manifest.json；再把知源固定到工具栏。重启浏览器后需重新载入。`:`点击「加载已解压的扩展程序」，选中 ${a.folder} 文件夹；再把知源固定到工具栏，打开小红书或抖音就能采集。`}]}function Js(e){return`zhiyuan-${Fr(e).id}-v3.7.9.zip`}function Lf(e,a=4){return Number.isFinite(e)?Math.max(0,Math.min(Math.max(0,a-1),Math.round(e))):0}function Cf(e,a){let t=e.length,n=e.filter(r=>a[r.id]).length,i=e.filter(r=>a[r.id]).map(r=>r.label),o=n===0?`尚未选择站点（0 / ${t}）`:`已选 ${n} / ${t} 个站点：${i.join("、")}（仅页内示意）`;return{granted:n,total:t,label:o}}var Ur=require("react");var Ve=require("react/jsx-runtime");function fa(e,a="本页为离线样例：所有切换只发生在当前页内存中，不发送、不生成、不写入真实数据。"){let[t,n]=(0,Ur.useState)({tone:"info",text:a}),i=(0,Ur.useCallback)((o,r="info")=>{n({tone:r,text:o}),e(o)},[e]);return{status:t,say:i}}function ma({pageId:e,label:a,tagline:t,appearance:n,status:i,actions:o,children:r}){return(0,Ve.jsxs)("section",{className:"ui06","data-ui06-page":e,"data-ui06-dark":n.dark?"true":"false","data-ui06-glow":n.glow?"on":"off","aria-label":`${a} · UI 预览`,children:[(0,Ve.jsxs)("header",{className:"ui06-top",children:[(0,Ve.jsxs)("div",{className:"ui06-top-copy",children:[(0,Ve.jsxs)("span",{className:"ui06-preview-pill",children:[(0,Ve.jsx)(la,{size:12,"aria-hidden":"true"})," UI 预览 · 离线示例"]}),(0,Ve.jsx)("p",{children:t})]}),o?(0,Ve.jsx)("div",{className:"ui06-top-actions",children:o}):null]}),(0,Ve.jsxs)("div",{className:`ui06-notice ui06-notice--${i.tone}`,role:"status","aria-live":"polite","data-ui06-notice":i.tone,children:[(0,Ve.jsx)(ke,{size:14,"aria-hidden":"true"}),(0,Ve.jsx)("span",{children:i.text})]}),r]})}function Ma({label:e,value:a,options:t,onChange:n}){return(0,Ve.jsx)("div",{className:"ui06-seg",role:"group","aria-label":e,children:t.map(i=>(0,Ve.jsx)("button",{type:"button",className:"ui06-seg-btn","aria-pressed":a===i.value,"data-ui06-seg":i.value,onClick:()=>n(i.value),children:i.label},i.value))})}function _e({label:e,hint:a,children:t}){return(0,Ve.jsxs)("label",{className:"ui06-field",children:[(0,Ve.jsxs)("span",{className:"ui06-field-head",children:[(0,Ve.jsx)("span",{children:e}),a?(0,Ve.jsx)("small",{children:a}):null]}),t]})}function Je({icon:e,title:a,sub:t,extra:n}){return(0,Ve.jsxs)("div",{className:"ui06-card-head",children:[(0,Ve.jsxs)("div",{className:"ui06-card-head-main",children:[e?(0,Ve.jsx)("span",{className:"ui06-card-ico","aria-hidden":"true",children:e}):null,(0,Ve.jsxs)("div",{children:[(0,Ve.jsx)("h2",{children:a}),t?(0,Ve.jsx)("p",{children:t}):null]})]}),n?(0,Ve.jsx)("div",{className:"ui06-card-head-extra",children:n}):null]})}function Xe({children:e}){return(0,Ve.jsxs)("p",{className:"ui06-guard-note",children:[(0,Ve.jsx)("span",{"aria-hidden":"true",children:"✦"}),(0,Ve.jsx)("span",{children:e})]})}var we=require("react/jsx-runtime");function Sf(e){let{status:a,say:t}=fa(e.notify),[n,i]=(0,Di.useState)("all"),[o,r]=(0,Di.useState)(Gt[0].id),[l,u]=(0,Di.useState)(Gt[0].defaultProject),[s,d]=(0,Di.useState)("editable-doc"),[p,y]=(0,Di.useState)(Gt[0].defaultRequirement),b=Ys(n),h=b.length>0?b:Gt,z=ff(h,o),N=T=>{r(T.id),u(T.defaultProject),d("editable-doc"),y(T.defaultRequirement)},x=T=>{N(T),t(`已选择模板《${T.name}》，填写项已切换为它的示例默认值（仅页内）。`,"ok")},f=T=>{i(T);let I=Ys(T);t(`模板分类已切换为「${Dr[T]}」，当前共 ${I.length} 个示例模板（筛选仅在本页生效）。`,"info"),I.length>0&&!I.some(H=>H.id===z.id)&&N(I[0])},E=()=>{let T=mf(e.draft,z,l,s,p);if(!T.added){t("共享草稿里已包含这份模板引用，未重复追加。","info");return}e.setDraft(T.draft),t(`已将《${z.name}》引用追加到共享草稿（仅本地草稿，不会派发任务或执行面板）。`,"ok")};return(0,we.jsx)(ma,{pageId:"panels",label:"我的面板",tagline:"把常用做事方法收成可复用模板：先选一份模板，填写本次要求，再把引用写进共享草稿。",appearance:e.appearance,status:a,actions:(0,we.jsxs)("span",{className:"ui06-count-pill",children:[h.length," 个示例模板"]}),children:(0,we.jsxs)("div",{className:"ui06-layout",children:[(0,we.jsx)("div",{className:"ui06-main",children:(0,we.jsxs)("section",{className:"ui06-card",children:[(0,we.jsx)(Je,{icon:(0,we.jsx)(da,{size:17}),title:"模板库",sub:"按分类筛选，再选择一份模板作为本次草稿的起点",extra:(0,we.jsx)(Ma,{label:"模板分类",value:n,options:af.map(T=>({value:T,label:Dr[T]})),onChange:f})}),(0,we.jsx)("div",{className:"ui06-template-grid",role:"group","aria-label":"示例模板列表",children:h.map(T=>{let I=T.id===z.id;return(0,we.jsxs)("button",{type:"button",className:"ui06-template-card","aria-pressed":I,"data-ui06-template":T.id,onClick:()=>x(T),children:[(0,we.jsxs)("span",{className:"ui06-template-head",children:[(0,we.jsx)("span",{className:"ui06-template-ico","aria-hidden":"true",children:(0,we.jsx)(ga,{size:17})}),(0,we.jsx)("span",{className:"ui06-tag",children:Dr[T.category]}),(0,we.jsx)("span",{className:"ui06-template-check","aria-hidden":"true",children:I?(0,we.jsx)($e,{size:17}):(0,we.jsx)(Ze,{size:17})})]}),(0,we.jsx)("strong",{children:T.name}),(0,we.jsx)("span",{className:"ui06-template-summary",children:T.summary}),(0,we.jsx)("span",{className:"ui06-template-fields",children:T.fields.map(H=>(0,we.jsx)("em",{children:H},H))}),(0,we.jsxs)("span",{className:"ui06-template-foot",children:[T.steps.length," 个执行步骤 · 点击选择"]})]},T.id)})}),(0,we.jsx)(Xe,{children:"模板只提供思路与检查项，不会自动执行任务，也不会把样例当作已交付成果。"})]})}),(0,we.jsxs)("aside",{className:"ui06-aside","aria-label":"填写并引用模板",children:[(0,we.jsxs)("section",{className:"ui06-card ui06-card--soft",children:[(0,we.jsx)(Je,{icon:(0,we.jsx)(ye,{size:17}),title:"引用这份模板",sub:`当前模板：${z.name}`}),(0,we.jsx)("ol",{className:"ui06-step-list",children:z.steps.map((T,I)=>(0,we.jsxs)("li",{children:[(0,we.jsx)("span",{className:"ui06-step-no","aria-hidden":"true",children:String(I+1).padStart(2,"0")}),(0,we.jsxs)("span",{className:"ui06-step-copy",children:[(0,we.jsx)("b",{children:T.title}),(0,we.jsx)("small",{children:T.detail})]})]},T.title))}),(0,we.jsx)(_e,{label:"目标项目",children:(0,we.jsx)("input",{className:"ui06-input",type:"text",value:l,maxLength:40,"aria-label":"目标项目",onChange:T=>u(T.target.value)})}),(0,we.jsx)(_e,{label:"交付形式",hint:"只是草稿里的说明",children:(0,we.jsx)(Ma,{label:"交付形式",value:s,options:No.map(T=>({value:T.value,label:T.label})),onChange:d})}),(0,we.jsx)(_e,{label:"本次要求",hint:`${p.trim().length} 字`,children:(0,we.jsx)("textarea",{className:"ui06-textarea",rows:3,value:p,maxLength:160,"aria-label":"本次要求",onChange:T=>y(T.target.value)})}),(0,we.jsxs)("button",{type:"button",className:"ui06-primary ui06-btn-block","data-ui06-action":"quote-template",onClick:E,children:[(0,we.jsx)(ye,{size:15,"aria-hidden":"true"})," 引用模板到草稿"]}),(0,we.jsx)(Xe,{children:"只在共享草稿尾部追加引用，不覆盖已有内容，不发送请求。"})]}),(0,we.jsxs)("section",{className:"ui06-card ui06-card--draft","aria-label":"共享草稿预览",children:[(0,we.jsxs)("div",{className:"ui06-draft-head",children:[(0,we.jsx)("b",{children:"共享草稿"}),(0,we.jsxs)("span",{className:"ui06-muted",children:[e.draft.length," 字符 · 仅本地"]})]}),(0,we.jsx)("div",{className:"ui06-draft-body","data-ui06-draft-preview":"true",children:e.draft?e.draft:"（共享草稿为空。点击「引用模板到草稿」后，模板引用会出现在这里，也会同步给右侧助手。）"})]})]})]})})}var Eo=require("react");var ee=require("react/jsx-runtime"),D0=Array.from({length:8},(e,a)=>a);function ot({variant:e,title:a,subtitle:t,badge:n,ratio:i="portrait",composition:o="center",details:r,compact:l=!1}){let u=r?.bubbles??e==="aqua",s=r?.ice??(e==="aqua"||e==="peach"),d=r?.mint??(e==="citrus"||e==="berry");return(0,ee.jsxs)("div",{className:["ui06-art",`ui06-art--${e}`,`ui06-art--ratio-${i}`,`ui06-art--comp-${o}`,l?"is-compact":""].filter(Boolean).join(" "),"data-ui06-art":e,"data-ui06-art-ratio":i,role:"img","aria-label":`${a||"未命名"} 样张（页内自绘，离线示例）`,children:[(0,ee.jsx)("span",{className:"ui06-art-glow","aria-hidden":"true"}),(0,ee.jsx)("span",{className:"ui06-art-ring","aria-hidden":"true"}),(0,ee.jsxs)("div",{className:"ui06-art-type",children:[n?(0,ee.jsx)("span",{className:"ui06-art-badge",children:n}):null,(0,ee.jsx)("strong",{children:a||"未命名样张"}),t?(0,ee.jsx)("small",{children:t}):null]}),(0,ee.jsxs)("div",{className:"ui06-art-stage","aria-hidden":"true",children:[(0,ee.jsx)("span",{className:"ui06-art-leaf ui06-art-leaf--a"}),(0,ee.jsx)("span",{className:"ui06-art-leaf ui06-art-leaf--b"}),(0,ee.jsx)("span",{className:"ui06-art-fruit",children:(0,ee.jsxs)("svg",{viewBox:"0 0 200 200",focusable:"false",children:[(0,ee.jsx)("circle",{cx:"100",cy:"100",r:"96",fill:"var(--u06-fruit-rind)"}),(0,ee.jsx)("circle",{cx:"100",cy:"100",r:"85",fill:"var(--u06-fruit-pith)"}),(0,ee.jsx)("circle",{cx:"100",cy:"100",r:"77",fill:"var(--u06-fruit-deep)"}),(0,ee.jsx)("g",{children:D0.map(p=>(0,ee.jsx)("path",{d:"M100 100 L100 34 A66 66 0 0 1 146.7 53.3 Z",fill:"var(--u06-fruit-flesh)",stroke:"var(--u06-fruit-pith)",strokeWidth:"3",strokeLinejoin:"round",transform:`rotate(${p*45} 100 100)`},p))}),(0,ee.jsx)("circle",{cx:"100",cy:"100",r:"10",fill:"var(--u06-fruit-pith)"}),(0,ee.jsx)("circle",{cx:"100",cy:"100",r:"4",fill:"var(--u06-fruit-deep)"}),(0,ee.jsx)("path",{d:"M70 58 A58 58 0 0 1 118 42",fill:"none",stroke:"rgba(255,255,255,.55)",strokeWidth:"5",strokeLinecap:"round"}),(0,ee.jsx)("circle",{cx:"76",cy:"72",r:"3",fill:"rgba(255,255,255,.65)"}),(0,ee.jsx)("circle",{cx:"126",cy:"132",r:"2.4",fill:"rgba(255,255,255,.5)"})]})}),(0,ee.jsxs)("span",{className:"ui06-art-can",children:[(0,ee.jsx)("span",{className:"ui06-art-can-lid"}),(0,ee.jsxs)("span",{className:"ui06-art-can-label",children:[(0,ee.jsx)("b",{children:"青柚"}),(0,ee.jsx)("i",{children:"气泡水"}),(0,ee.jsx)("small",{children:"330 ml"})]})]}),s?(0,ee.jsxs)("span",{className:"ui06-art-ice",children:[(0,ee.jsx)("i",{}),(0,ee.jsx)("i",{}),(0,ee.jsx)("i",{})]}):null,u?(0,ee.jsxs)("span",{className:"ui06-art-bubbles",children:[(0,ee.jsx)("i",{}),(0,ee.jsx)("i",{}),(0,ee.jsx)("i",{}),(0,ee.jsx)("i",{}),(0,ee.jsx)("i",{}),(0,ee.jsx)("i",{})]}):null,d?(0,ee.jsxs)("span",{className:"ui06-art-mint",children:[(0,ee.jsx)("i",{}),(0,ee.jsx)("i",{})]}):null]}),(0,ee.jsx)("span",{className:"ui06-art-sheen","aria-hidden":"true"}),(0,ee.jsx)("span",{className:"ui06-art-foot","aria-hidden":"true",children:"UI 预览 · 页内自绘样张"})]})}function el({look:e}){let a={"--u06-avatar-hair":e.hairColor,"--u06-avatar-top":e.topColor,"--u06-avatar-pin":e.pinColor};return(0,ee.jsxs)("svg",{className:`ui06-avatar ui06-avatar--${e.hair} ui06-avatar--pal-${e.palette}`,style:a,viewBox:"0 0 200 260",role:"img","aria-label":`${e.name} 示例形象（SVG 自绘，非真人照片）`,children:[(0,ee.jsx)("circle",{cx:"100",cy:"118",r:"94",fill:"rgba(255,255,255,.22)"}),(0,ee.jsx)("circle",{cx:"162",cy:"44",r:"22",fill:"rgba(255,255,255,.2)"}),(0,ee.jsx)("circle",{cx:"28",cy:"78",r:"10",fill:"rgba(255,255,255,.18)"}),e.hair==="pony"?(0,ee.jsx)("circle",{cx:"100",cy:"48",r:"19",fill:"var(--u06-avatar-hair)"}):null,e.hair==="bob"?(0,ee.jsx)("path",{d:"M48 112 C44 58 156 58 152 112 L152 168 C152 186 138 192 130 178 L132 120 C120 104 80 104 68 120 L70 178 C62 192 48 186 48 168 Z",fill:"var(--u06-avatar-hair)"}):null,e.hair==="pony"?(0,ee.jsx)("path",{d:"M56 112 C52 64 148 64 144 112 L146 154 C140 142 138 124 134 112 C122 102 78 102 66 112 C62 124 60 142 54 154 Z",fill:"var(--u06-avatar-hair)"}):null,e.hair==="short"?(0,ee.jsx)("path",{d:"M55 110 C50 64 146 58 146 108 C140 94 130 84 114 80 C92 84 70 90 55 110 Z",fill:"var(--u06-avatar-hair)"}):null,(0,ee.jsx)("path",{d:"M32 260 C34 222 54 202 78 194 L122 194 C146 202 166 222 168 260 Z",fill:"var(--u06-avatar-top)"}),(0,ee.jsx)("path",{d:"M78 194 L100 224 L122 194 L112 190 L100 208 L88 190 Z",fill:"#fffdf8"}),(0,ee.jsx)("path",{d:"M100 224 L100 260",stroke:"rgba(45,60,50,.14)",strokeWidth:"2"}),(0,ee.jsx)("circle",{cx:"100",cy:"240",r:"3.2",fill:"var(--u06-avatar-pin)"}),(0,ee.jsx)("rect",{x:"88",y:"160",width:"24",height:"36",rx:"11",fill:"#f2c4a6"}),(0,ee.jsx)("ellipse",{cx:"55",cy:"121",rx:"8",ry:"10",fill:"#f7d2ba"}),(0,ee.jsx)("ellipse",{cx:"145",cy:"121",rx:"8",ry:"10",fill:"#f7d2ba"}),(0,ee.jsx)("ellipse",{cx:"100",cy:"116",rx:"43",ry:"48",fill:"#ffe2cf"}),e.hair==="bob"?(0,ee.jsx)("path",{d:"M58 108 C58 66 142 66 142 108 C132 92 116 84 100 90 C84 82 68 90 58 108 Z",fill:"var(--u06-avatar-hair)"}):null,e.hair==="pony"?(0,ee.jsx)("path",{d:"M57 108 C60 74 136 64 144 106 C132 90 112 86 94 92 C80 88 68 94 57 108 Z",fill:"var(--u06-avatar-hair)"}):null,e.hair==="short"?(0,ee.jsx)("path",{d:"M57 108 C60 70 142 64 145 106 C130 88 108 82 88 88 C74 90 64 96 57 108 Z",fill:"var(--u06-avatar-hair)"}):null,(0,ee.jsx)("path",{d:"M77 116 q8 -7 16 0",stroke:"#3c2a23",strokeWidth:"3.4",fill:"none",strokeLinecap:"round"}),(0,ee.jsx)("path",{d:"M107 116 q8 -7 16 0",stroke:"#3c2a23",strokeWidth:"3.4",fill:"none",strokeLinecap:"round"}),(0,ee.jsx)("path",{d:"M76 103 q8 -4 16 -1",stroke:"#6b4a3a",strokeWidth:"2",fill:"none",strokeLinecap:"round",opacity:".55"}),(0,ee.jsx)("path",{d:"M108 102 q8 -3 16 1",stroke:"#6b4a3a",strokeWidth:"2",fill:"none",strokeLinecap:"round",opacity:".55"}),(0,ee.jsx)("path",{d:"M100 122 q-2 4 1 6",stroke:"#e0a58b",strokeWidth:"2",fill:"none",strokeLinecap:"round"}),(0,ee.jsx)("path",{d:"M88 140 q12 10 24 0",stroke:"#c25d4d",strokeWidth:"3",fill:"none",strokeLinecap:"round"}),(0,ee.jsx)("ellipse",{cx:"72",cy:"133",rx:"9",ry:"5",fill:"#ff9f94",opacity:".4"}),(0,ee.jsx)("ellipse",{cx:"128",cy:"133",rx:"9",ry:"5",fill:"#ff9f94",opacity:".4"}),(0,ee.jsx)("circle",{cx:"55",cy:"138",r:"3.2",fill:"var(--u06-avatar-pin)"}),(0,ee.jsx)("circle",{cx:"145",cy:"138",r:"3.2",fill:"var(--u06-avatar-pin)"}),(0,ee.jsxs)("g",{transform:"translate(132 216) rotate(18)",children:[(0,ee.jsx)("path",{d:"M0 0 C12 -12 26 -10 30 0 C18 10 6 10 0 0 Z",fill:"var(--u06-avatar-pin)"}),(0,ee.jsx)("path",{d:"M2 0 L24 0",stroke:"rgba(255,255,255,.55)",strokeWidth:"1.6",strokeLinecap:"round"})]})]})}var Pe=require("react/jsx-runtime");function A0(){return Object.fromEntries(Wt.map(e=>[e.id,{title:e.defaultTitle,subtitle:e.defaultSubtitle}]))}function T0(){return Object.fromEntries(Wt.map(e=>[e.id,{...e.defaultDetails}]))}function Nf(e){let{status:a,say:t}=fa(e.notify),[n,i]=(0,Eo.useState)(Wt[0].id),[o,r]=(0,Eo.useState)("portrait"),[l,u]=(0,Eo.useState)(A0),[s,d]=(0,Eo.useState)(T0),p=Wt.find(f=>f.id===n)??Wt[0],y=l[p.id]??{title:p.defaultTitle,subtitle:p.defaultSubtitle},b=s[p.id]??p.defaultDetails,h=f=>{let E=Wt.find(T=>T.id===f)??Wt[0];i(E.id),t(`已切换为「${E.name}」样张，画面设置同步为该样例（仅页内切换，不会生成图片）。`,"ok")},z=(f,E)=>{u(T=>({...T,[p.id]:{title:f==="title"?E:y.title,subtitle:f==="subtitle"?E:y.subtitle}}))},N=f=>{let E=!b[f];d(I=>({...I,[p.id]:Nt(I[p.id]??p.defaultDetails,f)}));let T=Vs.find(I=>I.id===f)?.label??f;t(`已${E?"开启":"关闭"}「${T}」画面细节，样张即时更新（仅页内 CSS/SVG，不生成图片）。`,"info")},x=()=>{t(`UI 预览：正在查看「${p.name}」样张（${St.find(f=>f.value===o)?.label??o}）。画面由页内自绘，未调用生图模型、未上传商品图。`,"ok")};return(0,Pe.jsx)(ma,{pageId:"product-images",label:"产品细节图",tagline:"挑选需要的画面，检查标题、画幅与细节；样张全部由 CSS / SVG 在页内自绘，可直接试改文案。",appearance:e.appearance,status:a,actions:(0,Pe.jsx)("span",{className:"ui06-count-pill",children:"3 张示例画面"}),children:(0,Pe.jsxs)("div",{className:"ui06-layout",children:[(0,Pe.jsx)("div",{className:"ui06-main",children:(0,Pe.jsxs)("section",{className:"ui06-card",children:[(0,Pe.jsx)(Je,{icon:(0,Pe.jsx)(Pn,{size:17}),title:"选择画面",sub:"点击样张切换当前选择；修改右侧设置后，所有示例画面会即时预览",extra:(0,Pe.jsx)("span",{className:"ui06-tag ui06-tag--accent",children:"页内自绘"})}),(0,Pe.jsx)("div",{className:"ui06-art-grid ui06-art-grid--3",role:"group","aria-label":"产品细节图样张",children:Wt.map(f=>{let E=f.id===p.id,T=l[f.id]??{title:f.defaultTitle,subtitle:f.defaultSubtitle};return(0,Pe.jsxs)("article",{className:`ui06-art-pick${E?" is-selected":""}`,"data-ui06-image":f.id,children:[(0,Pe.jsx)(ot,{variant:f.variant,title:T.title,subtitle:T.subtitle,badge:f.badge,ratio:o,details:s[f.id]??f.defaultDetails}),(0,Pe.jsx)("button",{type:"button",className:"ui06-hit","aria-pressed":E,"aria-label":`选择${f.name}样张：${f.hint}`,onClick:()=>h(f.id)}),(0,Pe.jsxs)("div",{className:"ui06-art-pick-meta",children:[(0,Pe.jsxs)("span",{className:"ui06-art-pick-name",children:[E?(0,Pe.jsx)($e,{size:15,"aria-hidden":"true"}):(0,Pe.jsx)(Ze,{size:15,"aria-hidden":"true"}),(0,Pe.jsx)("b",{children:f.name})]}),(0,Pe.jsx)("small",{children:f.hint})]})]},f.id)})}),(0,Pe.jsx)(Xe,{children:"示例排版：点击画面切换当前选择。样张不使用旧整页截图，也不读取或上传本机图片。"})]})}),(0,Pe.jsx)("aside",{className:"ui06-aside","aria-label":"画面设置",children:(0,Pe.jsxs)("section",{className:"ui06-card ui06-card--soft",children:[(0,Pe.jsx)(Je,{icon:(0,Pe.jsx)(ye,{size:17}),title:"画面设置",sub:`当前选择：${p.name}`}),(0,Pe.jsxs)("div",{className:"ui06-summary-row",children:[(0,Pe.jsx)("span",{children:"产品"}),(0,Pe.jsx)("b",{children:"青柚气泡水（示例）"})]}),(0,Pe.jsxs)("div",{className:"ui06-summary-row",children:[(0,Pe.jsx)("span",{children:"当前画面"}),(0,Pe.jsx)("b",{children:p.name})]}),(0,Pe.jsx)(_e,{label:"画幅比例",hint:St.find(f=>f.value===o)?.hint,children:(0,Pe.jsx)(Ma,{label:"画幅比例",value:o,options:St.map(f=>({value:f.value,label:f.label})),onChange:f=>{r(f),t(`画幅已切换为「${St.find(E=>E.value===f)?.label}」，样张即时缩放（仅页内预览）。`,"info")}})}),(0,Pe.jsx)(_e,{label:"主标题",hint:`${y.title.length} / 14`,children:(0,Pe.jsx)("input",{className:"ui06-input",type:"text",value:y.title,maxLength:14,"aria-label":"主标题",onChange:f=>z("title",f.target.value)})}),(0,Pe.jsx)(_e,{label:"副标题",hint:`${y.subtitle.length} / 22`,children:(0,Pe.jsx)("input",{className:"ui06-input",type:"text",value:y.subtitle,maxLength:22,"aria-label":"副标题",onChange:f=>z("subtitle",f.target.value)})}),(0,Pe.jsx)(_e,{label:"画面细节",hint:"可多选，仅影响页内样张",children:(0,Pe.jsx)("div",{className:"ui06-chip-row",role:"group","aria-label":"画面细节",children:Vs.map(f=>(0,Pe.jsx)("button",{type:"button",className:"ui06-chip","aria-pressed":!!b[f.id],"data-ui06-detail":f.id,onClick:()=>N(f.id),children:f.label},f.id))})}),(0,Pe.jsxs)("button",{type:"button",className:"ui06-primary ui06-btn-block",onClick:x,children:[(0,Pe.jsx)(ye,{size:15,"aria-hidden":"true"})," 预览当前画面"]}),(0,Pe.jsx)(Xe,{children:"仅作构图与文案示例，不调用图片模型、不上传商品图、不标注为真实生成结果。"})]})})]})})}var Bo=require("react");var Se=require("react/jsx-runtime");function z0(){return Object.fromEntries(Li.map(e=>[e.id,{title:e.defaultTitle,subtitle:e.defaultSubtitle,badge:e.defaultBadge}]))}function R0(e){return Li.find(a=>a.id===e)??Li[0]}function Pf(e){let{status:a,say:t}=fa(e.notify),[n,i]=(0,Bo.useState)(Li[0].id),[o,r]=(0,Bo.useState)("portrait"),[l,u]=(0,Bo.useState)(!0),[s,d]=(0,Bo.useState)(z0),p=R0(n),y=s[p.id]??{title:p.defaultTitle,subtitle:p.defaultSubtitle,badge:p.defaultBadge},b=x=>{i(x.id),t(`已切换海报模板为「${x.name}」，主视觉与版式随之切换（仅页内预览）。`,"ok")},h=(x,f)=>{d(E=>({...E,[p.id]:{title:x==="title"?f:y.title,subtitle:x==="subtitle"?f:y.subtitle,badge:x==="badge"?f:y.badge}}))},z=()=>{d(x=>({...x,[p.id]:{title:p.defaultTitle,subtitle:p.defaultSubtitle,badge:p.defaultBadge}})),u(!0),t(`已恢复「${p.name}」的示例标题、副标题与角标（仅当前页）。`,"ok")},N=()=>{t(`UI 预览：已按「${p.name}」模板查看排版示例（${St.find(x=>x.value===o)?.label}）。不会导出图片或调用生图模型。`,"ok")};return(0,Se.jsx)(ma,{pageId:"posters",label:"模板海报",tagline:"挑一个版式，再调整标题、角标和尺寸；每张海报样张都由页内 CSS / SVG 实时绘制。",appearance:e.appearance,status:a,actions:(0,Se.jsxs)("button",{type:"button",className:"ui06-ghost-btn",onClick:z,children:[(0,Se.jsx)(Ee,{size:14,"aria-hidden":"true"})," 恢复模板文案"]}),children:(0,Se.jsxs)("div",{className:"ui06-layout",children:[(0,Se.jsx)("div",{className:"ui06-main",children:(0,Se.jsxs)("section",{className:"ui06-card ui06-stage-card",children:[(0,Se.jsx)(Je,{icon:(0,Se.jsx)(Ji,{size:17}),title:"海报预览",sub:`${p.name} · ${p.layoutHint}`,extra:(0,Se.jsx)("span",{className:"ui06-tag ui06-tag--accent",children:"示例样张 · 非真实生成"})}),(0,Se.jsx)("div",{className:"ui06-poster-stage","data-ui06-poster-stage":p.id,children:(0,Se.jsx)(ot,{variant:p.variant,title:y.title,subtitle:y.subtitle,badge:l?y.badge:void 0,ratio:o})}),(0,Se.jsx)("div",{className:"ui06-poster-thumbs",role:"group","aria-label":"选择海报模板",children:Li.map(x=>{let f=x.id===p.id,E=s[x.id]??{title:x.defaultTitle,subtitle:x.defaultSubtitle,badge:x.defaultBadge};return(0,Se.jsxs)("article",{className:`ui06-poster-thumb${f?" is-selected":""}`,"data-ui06-poster-template":x.id,children:[(0,Se.jsx)("div",{className:"ui06-poster-thumb-art","aria-hidden":"true",children:(0,Se.jsx)(ot,{variant:x.variant,title:E.title,subtitle:E.subtitle,badge:E.badge,ratio:"portrait",compact:!0})}),(0,Se.jsxs)("span",{className:"ui06-poster-thumb-label",children:[f?(0,Se.jsx)($e,{size:14,"aria-hidden":"true"}):(0,Se.jsx)(Ze,{size:14,"aria-hidden":"true"}),(0,Se.jsx)("b",{children:x.name})]}),(0,Se.jsx)("small",{children:x.layoutHint}),(0,Se.jsx)("button",{type:"button",className:"ui06-hit","aria-pressed":f,"aria-label":`选择海报模板：${x.name}`,onClick:()=>b(x)})]},x.id)})}),(0,Se.jsx)(Xe,{children:"示例排版：点击缩略图切换模板，修改右侧内容后大图即时更新。样张不使用旧截图。"})]})}),(0,Se.jsx)("aside",{className:"ui06-aside","aria-label":"海报设置",children:(0,Se.jsxs)("section",{className:"ui06-card ui06-card--soft",children:[(0,Se.jsx)(Je,{icon:(0,Se.jsx)(ye,{size:17}),title:"海报设置",sub:"所有修改仅保存在当前页状态"}),(0,Se.jsxs)("div",{className:"ui06-summary-row",children:[(0,Se.jsx)("span",{children:"当前模板"}),(0,Se.jsx)("b",{children:p.name})]}),(0,Se.jsx)(_e,{label:"主标题",hint:`${y.title.length} / 12`,children:(0,Se.jsx)("input",{className:"ui06-input",type:"text",value:y.title,maxLength:12,"aria-label":"海报主标题",onChange:x=>h("title",x.target.value)})}),(0,Se.jsx)(_e,{label:"副标题",hint:`${y.subtitle.length} / 20`,children:(0,Se.jsx)("input",{className:"ui06-input",type:"text",value:y.subtitle,maxLength:20,"aria-label":"海报副标题",onChange:x=>h("subtitle",x.target.value)})}),(0,Se.jsx)(_e,{label:"角标文案",hint:"可关闭显示",children:(0,Se.jsxs)("div",{className:"ui06-inline-field",children:[(0,Se.jsx)("input",{className:"ui06-input",type:"text",value:y.badge,maxLength:10,"aria-label":"角标文案",onChange:x=>h("badge",x.target.value)}),(0,Se.jsx)("button",{type:"button",className:"ui06-chip","aria-pressed":l,onClick:()=>u(x=>!x),children:l?"显示中":"已隐藏"})]})}),(0,Se.jsx)(_e,{label:"画幅尺寸",hint:St.find(x=>x.value===o)?.hint,children:(0,Se.jsx)(Ma,{label:"海报画幅",value:o,options:St.map(x=>({value:x.value,label:x.label})),onChange:x=>{r(x),t(`海报画幅已切换为「${St.find(f=>f.value===x)?.label}」，仅改变页内预览比例。`,"info")}})}),(0,Se.jsxs)("button",{type:"button",className:"ui06-primary ui06-btn-block",onClick:N,children:[(0,Se.jsx)(ye,{size:15,"aria-hidden":"true"})," 预览排版"]}),(0,Se.jsx)(Xe,{children:"示例文案与自绘样张仅供排版预览，不调用生图、不导出、不发布。"})]})})]})})}var Ai=require("react");var ge=require("react/jsx-runtime");function E0({layout:e}){let a=Ci.find(t=>t.id===e)?.label??e;return(0,ge.jsxs)("div",{className:`ui06-wire ui06-wire--${e}`,role:"img","aria-label":`参考构图线框：${a}（仅布局示意，不含第三方原图）`,children:[(0,ge.jsx)("span",{className:"ui06-wire-tag",children:"参考线框 · 仅示意"}),(0,ge.jsxs)("div",{className:"ui06-wire-title",children:[(0,ge.jsx)("i",{}),(0,ge.jsx)("i",{})]}),(0,ge.jsxs)("div",{className:"ui06-wire-visual",children:[(0,ge.jsx)("span",{}),(0,ge.jsx)("span",{}),(0,ge.jsx)("span",{})]}),(0,ge.jsxs)("div",{className:"ui06-wire-lines",children:[(0,ge.jsx)("i",{}),(0,ge.jsx)("i",{}),(0,ge.jsx)("i",{})]})]})}function Mf(e){let{status:a,say:t}=fa(e.notify),[n,i]=(0,Ai.useState)("center"),[o,r]=(0,Ai.useState)("citrus"),[l,u]=(0,Ai.useState)("青柚一夏"),[s,d]=(0,Ai.useState)("清爽微苦 · 冰镇更好喝"),[p,y]=(0,Ai.useState)("青柚气泡水"),b=Ci.find(f=>f.id===n)??Ci[0],h=Ar.find(f=>f.id===o)??Ar[0],z=()=>{i("center"),r("citrus"),u("青柚一夏"),d("清爽微苦 · 冰镇更好喝"),y("青柚气泡水"),t("已恢复示例参考构图与替换文案；参考线框由页内自绘，不读取本地文件。","ok")},N=()=>{t(`UI 预览：已按「${b.label}」构图和「${h.label}」色调查看换稿样张。仅换稿排版，不生成新图、不声称复刻真实海报。`,"ok")},x=()=>{i("center"),t("UI 预览：已选用页内示例参考构图（居中聚焦）。不打开文件选择器、不上传图片。","info")};return(0,ge.jsx)(ma,{pageId:"poster-remake",label:"海报复刻",tagline:"对照参考构图，替换成自己的产品与文案；参考线框与换稿样张均在页内绘制，不导入真实第三方海报。",appearance:e.appearance,status:a,actions:(0,ge.jsxs)(ge.Fragment,{children:[(0,ge.jsxs)("button",{type:"button",className:"ui06-ghost-btn",onClick:x,children:[(0,ge.jsx)(Ln,{size:14,"aria-hidden":"true"})," 使用示例参考"]}),(0,ge.jsxs)("button",{type:"button",className:"ui06-ghost-btn",onClick:z,children:[(0,ge.jsx)(Ee,{size:14,"aria-hidden":"true"})," 恢复示例"]})]}),children:(0,ge.jsxs)("div",{className:"ui06-layout",children:[(0,ge.jsx)("div",{className:"ui06-main",children:(0,ge.jsxs)("section",{className:"ui06-card",children:[(0,ge.jsx)(Je,{icon:(0,ge.jsx)(Hi,{size:17}),title:"构图对照",sub:`参考线框：${b.label} · ${b.hint}`,extra:(0,ge.jsx)("span",{className:"ui06-tag ui06-tag--accent",children:"仅授权参考 · 不导入原图"})}),(0,ge.jsxs)("div",{className:"ui06-remake-panels",children:[(0,ge.jsxs)("div",{className:"ui06-remake-panel",children:[(0,ge.jsx)("span",{className:"ui06-panel-label",children:"参考构图（示例线框）"}),(0,ge.jsx)("div",{className:"ui06-remake-frame",children:(0,ge.jsx)(E0,{layout:n})}),(0,ge.jsx)("small",{children:"只表达标题、画面与说明文字的位置关系，不含第三方原图。"})]}),(0,ge.jsxs)("div",{className:"ui06-remake-panel",children:[(0,ge.jsx)("span",{className:"ui06-panel-label",children:"换稿预览（页内自绘）"}),(0,ge.jsx)("div",{className:"ui06-remake-frame",children:(0,ge.jsx)(ot,{variant:o,title:l,subtitle:s,badge:p||"未命名产品",composition:n,ratio:"portrait"})}),(0,ge.jsxs)("small",{children:["替换为「",p||"未命名产品","」与当前标题，仅供构图对照预览。"]})]})]}),(0,ge.jsx)(Xe,{children:"请只使用已获得授权的参考图与产品素材；本页不提供真实上传、复刻或生成能力。"})]})}),(0,ge.jsx)("aside",{className:"ui06-aside","aria-label":"换稿设置",children:(0,ge.jsxs)("section",{className:"ui06-card ui06-card--soft",children:[(0,ge.jsx)(Je,{icon:(0,ge.jsx)(ye,{size:17}),title:"换稿设置",sub:"调整后左右两侧即时联动"}),(0,ge.jsx)(_e,{label:"参考构图",hint:b.hint,children:(0,ge.jsx)(Ma,{label:"参考构图布局",value:n,options:Ci.map(f=>({value:f.id,label:f.label})),onChange:f=>{i(f);let E=Ci.find(T=>T.id===f);t(`参考构图已切换为「${E?.label}」：${E?.hint}（仅线框与页内样张联动）。`,"info")}})}),(0,ge.jsx)(_e,{label:"色调",hint:`当前：${h.label}`,children:(0,ge.jsx)("div",{className:"ui06-swatch-row",role:"group","aria-label":"换稿色调",children:Ar.map(f=>(0,ge.jsxs)("button",{type:"button",className:"ui06-swatch-btn","aria-pressed":o===f.id,"data-ui06-palette":f.id,onClick:()=>{r(f.id),t(`换稿色调已切换为「${f.label}」（仅页内样张）。`,"info")},children:[(0,ge.jsx)("span",{className:"ui06-swatch",style:{background:f.swatch},"aria-hidden":"true"}),f.label]},f.id))})}),(0,ge.jsx)(_e,{label:"主标题",hint:`${l.length} / 12`,children:(0,ge.jsx)("input",{className:"ui06-input",type:"text",value:l,maxLength:12,"aria-label":"换稿主标题",onChange:f=>u(f.target.value)})}),(0,ge.jsx)(_e,{label:"副标题",hint:`${s.length} / 22`,children:(0,ge.jsx)("input",{className:"ui06-input",type:"text",value:s,maxLength:22,"aria-label":"换稿副标题",onChange:f=>d(f.target.value)})}),(0,ge.jsx)(_e,{label:"产品名",hint:"显示在样张角标",children:(0,ge.jsx)("input",{className:"ui06-input",type:"text",value:p,maxLength:10,"aria-label":"换稿产品名",onChange:f=>y(f.target.value)})}),(0,ge.jsxs)("button",{type:"button",className:"ui06-primary ui06-btn-block",onClick:N,children:[(0,ge.jsx)(ye,{size:15,"aria-hidden":"true"})," 预览换稿"]}),(0,ge.jsx)(Xe,{children:"不读取本地上传，不调用生图模型，换稿样张仅作排版示意。"})]})})]})})}var Hn=require("react");var M=require("react/jsx-runtime");function B0(){return{product:!0,selling:!0,brand:!0,art:!0}}function O0(){return{hero:!0,texture:!0,spec:!0}}function F0(){return{citrus:!0,bubble:!0,ice:!1}}function Df(e){let{status:a,say:t}=fa(e.notify),[n,i]=(0,Hn.useState)(0),[o,r]=(0,Hn.useState)(B0),[l,u]=(0,Hn.useState)(O0),[s,d]=(0,Hn.useState)(F0),[p,y]=(0,Hn.useState)("citrus"),[b,h]=(0,Hn.useState)(()=>({...nf})),z=Vt[n]??Vt[0],N=Tr.filter(L=>l[L.id]),x=zr.find(L=>L.id===p)??zr[0],f=Ks.filter(L=>s[L.id]),E=L=>{let P=Math.max(0,Math.min(Vt.length-1,L)),A=Vt[P];i(P),t(`已切换到第 ${P+1} 步「${A.label}」：${A.hint}（页内步骤切换，不保存到服务端）。`,"info")},T=(L,P)=>{h(A=>({...A,[L]:P}))},I=(L,P)=>{let A=!o[L];r(Y=>Nt(Y,L)),t(`资料项「${P}」已${A?"加入":"移出"}本次示例范围（仅页内示意，不读取真实知识库）。`,"info")},H=(L,P)=>{let A=!l[L];u(Y=>Nt(Y,L)),t(`内容段落「${P}」已${A?"开启":"关闭"}，右侧预览即时更新（仅页内）。`,"info")},pe=()=>{t(`UI 预览：已按当前分屏查看整页样例，共开启 ${N.length} 段。所有画面由页内自绘，不调用模型、不导出图片、不上架。`,"ok")},Te=()=>{if(n>=Vt.length-1){pe();return}E(n+1)};return(0,M.jsxs)(ma,{pageId:"detail-page",label:"电商详情页",tagline:"资料交接 → 内容框架 → 文案 → 分屏 → 预览：每一步都在页内即时反映到右侧样例预览。",appearance:e.appearance,status:a,actions:(0,M.jsxs)("span",{className:"ui06-count-pill",children:["第 ",n+1," / ",Vt.length," 步"]}),children:[(0,M.jsx)("ol",{className:"ui06-stepper","aria-label":"电商详情页制作步骤",children:Vt.map((L,P)=>(0,M.jsx)("li",{children:(0,M.jsxs)("button",{type:"button",className:`ui06-step-btn${P===n?" is-active":""}${P<n?" is-done":""}`,"aria-current":P===n?"step":void 0,"data-ui06-detail-step":L.id,onClick:()=>E(P),children:[(0,M.jsx)("span",{className:"ui06-step-num","aria-hidden":"true",children:P<n?(0,M.jsx)($e,{size:15}):P+1}),(0,M.jsxs)("span",{className:"ui06-step-text",children:[(0,M.jsx)("b",{children:L.label}),(0,M.jsx)("small",{children:L.hint})]})]})},L.id))}),(0,M.jsxs)("div",{className:"ui06-layout",children:[(0,M.jsx)("div",{className:"ui06-main",children:(0,M.jsxs)("section",{className:"ui06-card ui06-detail-card",children:[(0,M.jsx)(Je,{icon:(0,M.jsx)(ji,{size:17}),title:`${String(n+1).padStart(2,"0")} · ${z.label}`,sub:z.hint,extra:(0,M.jsx)("span",{className:"ui06-tag ui06-tag--accent",children:"示例草稿 · 页内联动"})}),(0,M.jsxs)("div",{className:"ui06-detail-panel",hidden:n!==0,"data-ui06-detail-panel":"handoff",children:[(0,M.jsx)("p",{className:"ui06-panel-lede",children:"勾选本次示例要带上的资料。它们只是页内示例条目，不读取知识库、不上传文件。"}),(0,M.jsx)("div",{className:"ui06-source-list",role:"group","aria-label":"资料交接清单",children:js.map(L=>{let P=!!o[L.id];return(0,M.jsxs)("button",{type:"button",className:"ui06-source-row","aria-pressed":P,"data-ui06-source":L.id,onClick:()=>I(L.id,L.label),children:[(0,M.jsx)("span",{className:"ui06-source-check","aria-hidden":"true",children:P?(0,M.jsx)($e,{size:17}):(0,M.jsx)(Ze,{size:17})}),(0,M.jsxs)("span",{className:"ui06-source-copy",children:[(0,M.jsx)("b",{children:L.label}),(0,M.jsx)("small",{children:L.detail})]}),(0,M.jsx)("em",{className:"ui06-tag",children:L.tag})]},L.id)})})]}),(0,M.jsxs)("div",{className:"ui06-detail-panel",hidden:n!==1,"data-ui06-detail-panel":"frame",children:[(0,M.jsx)("p",{className:"ui06-panel-lede",children:"选择详情页要展示的段落。关闭的段落在右侧样例预览里会显示为空位，方便检查节奏。"}),(0,M.jsx)("div",{className:"ui06-section-grid",role:"group","aria-label":"内容框架段落",children:Tr.map(L=>{let P=!!l[L.id];return(0,M.jsxs)("button",{type:"button",className:"ui06-section-toggle","aria-pressed":P,"data-ui06-section":L.id,onClick:()=>H(L.id,L.label),children:[(0,M.jsx)("span",{className:"ui06-source-check","aria-hidden":"true",children:P?(0,M.jsx)($e,{size:17}):(0,M.jsx)(Ze,{size:17})}),(0,M.jsxs)("span",{children:[(0,M.jsx)("b",{children:L.label}),(0,M.jsx)("small",{children:L.detail})]})]},L.id)})}),(0,M.jsxs)("p",{className:"ui06-panel-meta",children:["已开启 ",N.length," / ",Tr.length," 段 · 仅影响当前页预览"]})]}),(0,M.jsxs)("div",{className:"ui06-detail-panel",hidden:n!==2,"data-ui06-detail-panel":"copy",children:[(0,M.jsx)("p",{className:"ui06-panel-lede",children:"调整标题与正文，右侧样例会即时更新。修改只保存在当前页，不会写入真实商品或稿件。"}),(0,M.jsxs)("div",{className:"ui06-form-grid",children:[(0,M.jsxs)("label",{className:"ui06-field",children:[(0,M.jsxs)("span",{className:"ui06-field-head",children:[(0,M.jsx)("span",{children:"首屏主标题"}),(0,M.jsxs)("small",{children:[b.heroTitle.length," / 12"]})]}),(0,M.jsx)("input",{className:"ui06-input",type:"text",value:b.heroTitle,maxLength:12,"aria-label":"首屏主标题",onChange:L=>T("heroTitle",L.target.value)})]}),(0,M.jsxs)("label",{className:"ui06-field",children:[(0,M.jsxs)("span",{className:"ui06-field-head",children:[(0,M.jsx)("span",{children:"首屏副标题"}),(0,M.jsxs)("small",{children:[b.heroSubtitle.length," / 24"]})]}),(0,M.jsx)("input",{className:"ui06-input",type:"text",value:b.heroSubtitle,maxLength:24,"aria-label":"首屏副标题",onChange:L=>T("heroSubtitle",L.target.value)})]}),(0,M.jsxs)("label",{className:"ui06-field",children:[(0,M.jsxs)("span",{className:"ui06-field-head",children:[(0,M.jsx)("span",{children:"卖点分屏标题"}),(0,M.jsxs)("small",{children:[b.textureTitle.length," / 12"]})]}),(0,M.jsx)("input",{className:"ui06-input",type:"text",value:b.textureTitle,maxLength:12,"aria-label":"卖点分屏标题",onChange:L=>T("textureTitle",L.target.value)})]}),(0,M.jsxs)("label",{className:"ui06-field",children:[(0,M.jsxs)("span",{className:"ui06-field-head",children:[(0,M.jsx)("span",{children:"规格说明标题"}),(0,M.jsxs)("small",{children:[b.specTitle.length," / 12"]})]}),(0,M.jsx)("input",{className:"ui06-input",type:"text",value:b.specTitle,maxLength:12,"aria-label":"规格说明标题",onChange:L=>T("specTitle",L.target.value)})]}),(0,M.jsxs)("label",{className:"ui06-field ui06-field--wide",children:[(0,M.jsxs)("span",{className:"ui06-field-head",children:[(0,M.jsx)("span",{children:"卖点分屏正文"}),(0,M.jsxs)("small",{children:[b.textureBody.length," / 60"]})]}),(0,M.jsx)("textarea",{className:"ui06-textarea",rows:2,value:b.textureBody,maxLength:60,"aria-label":"卖点分屏正文",onChange:L=>T("textureBody",L.target.value)})]}),(0,M.jsxs)("label",{className:"ui06-field ui06-field--wide",children:[(0,M.jsxs)("span",{className:"ui06-field-head",children:[(0,M.jsx)("span",{children:"规格说明正文"}),(0,M.jsxs)("small",{children:[b.specBody.length," / 60"]})]}),(0,M.jsx)("textarea",{className:"ui06-textarea",rows:2,value:b.specBody,maxLength:60,"aria-label":"规格说明正文",onChange:L=>T("specBody",L.target.value)})]})]})]}),(0,M.jsxs)("div",{className:"ui06-detail-panel",hidden:n!==3,"data-ui06-detail-panel":"layout",children:[(0,M.jsx)("p",{className:"ui06-panel-lede",children:"选择卖点图标与首屏色调，预览不同分屏气质。只是页内样式切换，不生成图片。"}),(0,M.jsxs)("div",{className:"ui06-field",children:[(0,M.jsxs)("span",{className:"ui06-field-head",children:[(0,M.jsx)("span",{children:"首屏色调"}),(0,M.jsxs)("small",{children:["当前：",x.label]})]}),(0,M.jsx)("div",{className:"ui06-swatch-row",role:"group","aria-label":"详情页首屏色调",children:zr.map(L=>(0,M.jsxs)("button",{type:"button",className:"ui06-swatch-btn","aria-pressed":p===L.id,onClick:()=>{y(L.id),t(`详情页首屏色调已切换为「${L.label}」（仅页内预览）。`,"info")},children:[(0,M.jsx)("span",{className:"ui06-swatch",style:{background:L.id==="citrus"?"#c7da95":L.id==="aqua"?"#a7d7d9":"#f1c98e"},"aria-hidden":"true"}),L.label]},L.id))})]}),(0,M.jsxs)("div",{className:"ui06-field",children:[(0,M.jsxs)("span",{className:"ui06-field-head",children:[(0,M.jsx)("span",{children:"卖点分屏图标"}),(0,M.jsx)("small",{children:"可多选，仅作标签示意"})]}),(0,M.jsx)("div",{className:"ui06-chip-row",role:"group","aria-label":"卖点分屏图标",children:Ks.map(L=>(0,M.jsx)("button",{type:"button",className:"ui06-chip","aria-pressed":!!s[L.id],onClick:()=>{let P=!s[L.id];d(A=>Nt(A,L.id)),t(`卖点标签「${L.label}」已${P?"显示":"隐藏"}在样例预览中（仅页内）。`,"info")},children:L.label},L.id))})]})]}),(0,M.jsxs)("div",{className:"ui06-detail-panel",hidden:n!==4,"data-ui06-detail-panel":"preview",children:[(0,M.jsx)("p",{className:"ui06-panel-lede",children:"先核对本页配置，再查看右侧整页样例。该样例不是设计成稿，更不会上传或发布。"}),(0,M.jsxs)("ul",{className:"ui06-detail-summary",children:[(0,M.jsxs)("li",{children:[(0,M.jsx)("span",{children:"内容段落"}),(0,M.jsx)("b",{children:N.length>0?N.map(L=>L.label).join("、"):"未开启任何段落"})]}),(0,M.jsxs)("li",{children:[(0,M.jsx)("span",{children:"资料范围"}),(0,M.jsx)("b",{children:js.filter(L=>o[L.id]).map(L=>L.label).join("、")||"未选择任何资料"})]}),(0,M.jsxs)("li",{children:[(0,M.jsx)("span",{children:"卖点标签"}),(0,M.jsx)("b",{children:f.length>0?f.map(L=>L.label).join("、"):"未选择卖点标签"})]}),(0,M.jsxs)("li",{children:[(0,M.jsx)("span",{children:"首屏色调"}),(0,M.jsx)("b",{children:x.label})]}),(0,M.jsxs)("li",{children:[(0,M.jsx)("span",{children:"当前状态"}),(0,M.jsx)("b",{children:"待预览（示例）"})]})]}),(0,M.jsxs)("div",{className:"ui06-detail-actions",children:[(0,M.jsxs)("button",{type:"button",className:"ui06-ghost-btn",onClick:()=>E(3),children:[(0,M.jsx)(Aa,{size:14,"aria-hidden":"true"})," 回到分屏调整"]}),(0,M.jsxs)("button",{type:"button",className:"ui06-primary",onClick:pe,children:[(0,M.jsx)(ye,{size:15,"aria-hidden":"true"})," 预览整页（仅提示）"]})]})]}),(0,M.jsxs)("div",{className:"ui06-step-foot",children:[(0,M.jsxs)("button",{type:"button",className:"ui06-ghost-btn",disabled:n===0,onClick:()=>E(n-1),children:[(0,M.jsx)(Aa,{size:15,"aria-hidden":"true"})," 上一步"]}),(0,M.jsxs)("button",{type:"button",className:"ui06-primary",onClick:Te,children:[n===Vt.length-1?"预览整页（仅提示）":"下一步"," ",(0,M.jsx)(ze,{size:15,"aria-hidden":"true"})]})]}),(0,M.jsx)(Xe,{children:"全程仅页内预览：不接真实知识库、不上传商品图、不调用模型、不生成或上架详情页。"})]})}),(0,M.jsx)("aside",{className:"ui06-aside","aria-label":"详情页实时样例预览",children:(0,M.jsxs)("section",{className:"ui06-card ui06-card--soft",children:[(0,M.jsx)(Je,{icon:(0,M.jsx)(ye,{size:17}),title:"实时样例预览",sub:"750 px 详情页 · 页内自绘",extra:(0,M.jsx)("span",{className:"ui06-tag",children:"未定稿"})}),(0,M.jsxs)("div",{className:"ui06-detail-preview","data-ui06-detail-preview":"true",children:[N.length===0?(0,M.jsx)("div",{className:"ui06-empty",children:"全部段落已关闭。请在「内容框架」里至少开启一段，预览才会出现内容。"}):null,l.hero?(0,M.jsx)("div",{className:"ui06-detail-hero",children:(0,M.jsx)(ot,{variant:p,title:b.heroTitle,subtitle:b.heroSubtitle,badge:"首屏主视觉 · 样张",ratio:"banner",composition:"split"})}):null,l.texture?(0,M.jsxs)("section",{className:"ui06-detail-block",children:[(0,M.jsx)("span",{className:"ui06-detail-kicker",children:"02 · 卖点分屏"}),(0,M.jsx)("h3",{children:b.textureTitle}),(0,M.jsx)("p",{children:b.textureBody}),f.length>0?(0,M.jsx)("div",{className:"ui06-selling-row",children:f.map(L=>(0,M.jsx)("span",{children:L.label},L.id))}):(0,M.jsx)("p",{className:"ui06-muted",children:"未选择卖点标签"})]}):null,l.spec?(0,M.jsxs)("section",{className:"ui06-detail-block",children:[(0,M.jsx)("span",{className:"ui06-detail-kicker",children:"03 · 规格说明"}),(0,M.jsx)("h3",{children:b.specTitle}),(0,M.jsx)("p",{children:b.specBody}),(0,M.jsx)("dl",{className:"ui06-spec-list",children:tf.map(L=>(0,M.jsxs)("div",{children:[(0,M.jsx)("dt",{children:L.label}),(0,M.jsx)("dd",{children:L.value})]},L.label))})]}):null]}),(0,M.jsx)(Xe,{children:"预览与配置均为示例，不导出图片、不生成页面、不上架。"})]})})]})]})}var pn=require("react");var ie=require("react/jsx-runtime");function U0(){return Object.fromEntries(Ia.map(e=>[e.id,e.defaultCopy]))}function Af(e){let{status:a,say:t}=fa(e.notify),[n,i]=(0,pn.useState)("all"),[o,r]=(0,pn.useState)(Ia[0].id),[l,u]=(0,pn.useState)(U0),[s,d]=(0,pn.useState)(Si[0].id),[p,y]=(0,pn.useState)("scene"),[b,h]=(0,pn.useState)("three"),[z,N]=(0,pn.useState)(rf),x=Zs(Ia,n),f=bf(Ia),E=vf(x,o),T=E?l[E.id]??E.defaultCopy:"",I=Ni.find(C=>C.id===b)??Ni[0],H=I.target-Ia.length,pe=Or(s),Te=C=>{i(C);let de=Zs(Ia,C);if(de.length>0&&r(de[0].id),C==="all"){t(`已回到整周视图：本周共有 ${Ia.length} 条示例排期。`,"info");return}let j=$n(C);de.length===0?t(`${j.label}（6 月 ${j.date} 日）为留白日：暂无示例排期，可在右侧按节奏补充或查看整周。`,"info"):t(`已筛选${j.label}（6 月 ${j.date} 日）：${de.length} 条示例排期，点击卡片可修改文案。`,"info")},L=C=>{let de=Ia.find(Ne=>Ne.id===C);if(!de)return;r(de.id);let j=$n(de.dayId);t(`已选中${j.label} ${de.time}「${de.kind}」，可在右侧编辑示例文案。`,"info")},P=C=>{y(C),t(`本周目标已切换为「${Rr.find(de=>de.id===C)?.label}」（仅页内示例）。`,"info")},A=C=>{h(C);let de=Ni.find(Ne=>Ne.id===C)??Ni[0],j=de.target-Ia.length;t(j>0?`排期节奏已切换为「${de.label}」：当前 ${Ia.length} 条示例，还差 ${j} 条留白。`:`排期节奏已切换为「${de.label}」：与当前示例条数一致（仅页内示意）。`,"info")},Y=()=>{if(!E)return;let C=wf(e.draft,E,T,s);if(!C.added){t("共享草稿里已包含这条朋友圈排期引用，未重复追加。","info");return}e.setDraft(C.draft),t(`已将${$n(E.dayId).label} ${E.time} 的示例文案引用追加到共享草稿（仅本地草稿，不会发布）。`,"ok")},he=()=>{t(`UI 预览：本周（${of}）共 ${Ia.length} 条示例排期；节奏「${I.label}」，目标「${Rr.find(C=>C.id===p)?.label}」，人设「${pe}」。不会发布到朋友圈或写入真实排期。`,"ok")};return(0,ie.jsx)(ma,{pageId:"moments",label:"朋友圈运营",tagline:"用周日历安排一周的朋友圈主题与草稿：按天筛选、调整文案，再把选中的排期引用到共享草稿。",appearance:e.appearance,status:a,actions:(0,ie.jsxs)("span",{className:"ui06-count-pill",children:["本周示例 ",Ia.length," 条"]}),children:(0,ie.jsxs)("div",{className:"ui06-layout",children:[(0,ie.jsx)("div",{className:"ui06-main",children:(0,ie.jsxs)("section",{className:"ui06-card",children:[(0,ie.jsx)(Je,{icon:(0,ie.jsx)(kn,{size:17}),title:"本周发布计划",sub:`6 月 15 日至 21 日 · ${qn[0].label}到${qn[6].label} · 示例排期`,extra:(0,ie.jsx)("button",{type:"button",className:"ui06-chip","aria-pressed":n==="all","data-ui06-day":"all",onClick:()=>Te("all"),children:"查看整周"})}),(0,ie.jsx)("div",{className:"ui06-week",role:"group","aria-label":"本周周日历（6 月 15 日至 21 日）",children:qn.map(C=>{let de=f[C.id]??0,j=n===C.id;return(0,ie.jsxs)("button",{type:"button",className:"ui06-day","aria-pressed":j,"aria-label":`${C.label} 6 月 ${C.date} 日，${de>0?`${de} 条示例排期`:"留白"}`,"data-ui06-day":C.id,onClick:()=>Te(C.id),children:[(0,ie.jsx)("span",{className:"ui06-day-name",children:C.short}),(0,ie.jsx)("span",{className:"ui06-day-date",children:C.date}),(0,ie.jsx)("span",{className:"ui06-day-dots","aria-hidden":"true",children:de>0?Array.from({length:de},(Ne,q)=>(0,ie.jsx)("i",{},q)):(0,ie.jsx)("i",{className:"is-empty"})}),(0,ie.jsx)("small",{children:de>0?`${de} 条`:"留白"})]},C.id)})}),(0,ie.jsx)("div",{className:"ui06-post-list",role:"group","aria-label":"本周朋友圈排期列表",children:x.length===0?(0,ie.jsx)("div",{className:"ui06-empty",children:"这一天留白：暂无示例排期。可以点击「查看整周」回到全周，或切换其它日期。"}):x.map(C=>{let de=$n(C.dayId),j=E?.id===C.id,Ne=l[C.id]??C.defaultCopy;return(0,ie.jsxs)("article",{className:`ui06-post${j?" is-selected":""}`,"data-ui06-post":C.id,children:[(0,ie.jsx)("div",{className:"ui06-post-thumb","aria-hidden":"true",children:(0,ie.jsx)(ot,{variant:C.variant,title:C.kind,subtitle:`${de.short} ${C.time}`,compact:!0})}),(0,ie.jsxs)("div",{className:"ui06-post-body",children:[(0,ie.jsxs)("span",{className:"ui06-post-meta",children:[(0,ie.jsxs)("em",{children:[de.label," ",C.time]}),(0,ie.jsx)("b",{children:C.kind})]}),(0,ie.jsx)("strong",{children:C.title}),(0,ie.jsx)("p",{children:Ne})]}),(0,ie.jsx)("span",{className:"ui06-post-check","aria-hidden":"true",children:j?(0,ie.jsx)($e,{size:17}):(0,ie.jsx)(Ze,{size:17})}),(0,ie.jsx)("button",{type:"button",className:"ui06-hit","aria-pressed":j,"aria-label":`选择并编辑${de.label} ${C.time} ${C.kind}：${C.title}`,onClick:()=>L(C.id)})]},C.id)})}),(0,ie.jsxs)("div",{className:"ui06-week-foot",children:[(0,ie.jsxs)("span",{children:["已排 ",Ia.length," 条示例"]}),(0,ie.jsx)("span",{className:"ui06-dot","aria-hidden":"true"}),(0,ie.jsxs)("span",{children:["目标节奏：",I.label]}),(0,ie.jsx)("span",{className:"ui06-dot","aria-hidden":"true"}),(0,ie.jsx)("strong",{className:H>0?"ui06-warn-text":"",children:H>0?`还差 ${H} 条留白`:"已与示例节奏一致"})]}),(0,ie.jsx)(Xe,{children:"日历日期、文案与节奏均为虚构示例；不读取真实朋友圈、不自动发布或定时发送。"})]})}),(0,ie.jsxs)("aside",{className:"ui06-aside","aria-label":"排期与文案设置",children:[(0,ie.jsxs)("section",{className:"ui06-card ui06-card--soft",children:[(0,ie.jsx)(Je,{icon:(0,ie.jsx)(ye,{size:17}),title:"排期与文案",sub:"所选内容即时同步到左侧卡片"}),(0,ie.jsx)(_e,{label:"人设账号",children:(0,ie.jsx)("select",{className:"ui06-input ui06-select",value:s,"aria-label":"人设账号",onChange:C=>{d(C.target.value),t(`示例人设已切换为「${Or(C.target.value)}」（仅页内示范，不读取真实账号）。`,"info")},children:Si.map(C=>(0,ie.jsx)("option",{value:C.id,children:C.label},C.id))})}),(0,ie.jsx)(_e,{label:"本周目标",children:(0,ie.jsx)(Ma,{label:"本周目标",value:p,options:Rr.map(C=>({value:C.id,label:C.label})),onChange:P})}),(0,ie.jsx)(_e,{label:"排期节奏",hint:`${Ia.length} / ${I.target} 条示例`,children:(0,ie.jsx)(Ma,{label:"排期节奏",value:b,options:Ni.map(C=>({value:C.id,label:C.label})),onChange:A})}),(0,ie.jsx)(_e,{label:"本周备注",hint:`${z.trim().length} 字 · 仅页内`,children:(0,ie.jsx)("textarea",{className:"ui06-textarea",rows:2,value:z,maxLength:120,"aria-label":"本周备注",onChange:C=>N(C.target.value)})}),(0,ie.jsxs)("div",{className:"ui06-editor-box",children:[(0,ie.jsxs)("div",{className:"ui06-draft-head",children:[(0,ie.jsx)("b",{children:E?`选中排期 · ${$n(E.dayId).label} ${E.time}`:"未选中排期"}),E?(0,ie.jsx)("span",{className:"ui06-tag",children:E.kind}):null]}),E?(0,ie.jsxs)(ie.Fragment,{children:[(0,ie.jsx)(_e,{label:"朋友圈文案",hint:`${T.trim().length} / 80`,children:(0,ie.jsx)("textarea",{className:"ui06-textarea",rows:3,value:T,maxLength:80,"aria-label":"朋友圈示例文案",onChange:C=>{let de=C.target.value;u(j=>({...j,[E.id]:de}))}})}),(0,ie.jsx)("button",{type:"button",className:"ui06-ghost-btn ui06-btn-block","data-ui06-action":"quote-moment",onClick:Y,children:"引用这条排期到共享草稿"})]}):(0,ie.jsx)("p",{className:"ui06-muted",children:"留白日没有可编辑的排期文案；可切换其它日期或查看整周。"})]}),(0,ie.jsxs)("button",{type:"button",className:"ui06-primary ui06-btn-block",onClick:he,children:[(0,ie.jsx)(ye,{size:15,"aria-hidden":"true"})," 预览本周排期"]}),(0,ie.jsx)(Xe,{children:"仅作内容排期预览，不会发布到朋友圈或写入真实排期数据。"})]}),e.draft?(0,ie.jsxs)("section",{className:"ui06-card ui06-card--draft","aria-label":"共享草稿预览",children:[(0,ie.jsxs)("div",{className:"ui06-draft-head",children:[(0,ie.jsx)("b",{children:"共享草稿"}),(0,ie.jsxs)("span",{className:"ui06-muted",children:[e.draft.length," 字符"]})]}),(0,ie.jsx)("div",{className:"ui06-draft-body ui06-draft-body--sm",children:e.draft})]}):null]})]})})}var Pt=require("react");var R=require("react/jsx-runtime");function Tf(){return{autoSplit:!0,stress:!1,pause:!1}}function zf(e){let{status:a,say:t}=fa(e.notify,"配音工坊为离线样例：左侧稿纸编辑、右侧音色与参数切换只在本页生效；试听只提示，不调用语音合成。"),[n,i]=(0,Pt.useState)(!1),[o,r]=(0,Pt.useState)(Ha.mode),[l,u]=(0,Pt.useState)(Ha.voiceId),[s,d]=(0,Pt.useState)(Ha.tone),[p,y]=(0,Pt.useState)(Ha.rate),[b,h]=(0,Pt.useState)(Ha.volume),[z,N]=(0,Pt.useState)(Ha.pitch),[x,f]=(0,Pt.useState)(Tf),[E,T]=(0,Pt.useState)(!1),I=n?e.draft:e.draft||Er,H=gf(l),pe=Pi(I),Te=zo(I,p),L=Ro(Te),P=Mi(p,wa.rate.min,wa.rate.max),A=Mi(b,wa.volume.min,wa.volume.max),Y=Mi(z,wa.pitch.min,wa.pitch.max),he=re=>{i(!0),e.setDraft(re)},C=(re,F)=>{i(!0),e.setDraft(re),t(F,"ok")},de=()=>{C(Er,"已恢复为示例文稿（仅替换当前共享草稿，不会合成音频）。")},j=()=>{r(Ha.mode),u(Ha.voiceId),d(Ha.tone),y(Ha.rate),h(Ha.volume),N(Ha.pitch),f(Tf()),T(!1),i(!0),e.setDraft(Er),t("已恢复示例文稿与默认配音设置（仅当前页与共享草稿，不合成音频）。","ok")},Ne=re=>{r(re),t(re==="advanced"?"已切换到高级配音：拆段、重音与停顿选项仅在页内展示，不会处理真实音频。":"已切换到初级配音：整篇直出为示例说明，不会合成真实语音。","info")},q=re=>{u(re.id),t(`已选择示例音色「${re.name}」，左侧预计时长与音色标注即时更新（仅页内参数）。`,"ok")},G=re=>{d(re),t(`语气已切换为「${re}」（仅页内示例，不调整真实合成音色）。`,"info")},De=(re,F)=>{let Ae=!x[re];f(gn=>Nt(gn,re)),t(`高级选项「${F}」已${Ae?"开启":"关闭"}；仅页内示意，不会处理真实音频。`,"info")},ea=re=>{t(`UI 预览：试听「${re.name}」仅作提示，不会播放真实音频或调用语音合成。`,"info")},Xt=()=>{T(!0),t(`UI 预览：已记录试听意图（${H.name} · ${s} · 语速 ${ya(p)} · 预计 ${L}），不会调用真实语音合成、不会播放音频或产生费用。`,"ok")},Da=(re,F)=>{t(`${re}已调整为 ${F}，预计时长与参数显示即时更新（仅页内参数，不合成音频）。`,"info")};return(0,R.jsxs)(ma,{pageId:"voice",label:"配音工坊",tagline:"左侧横线稿纸直接编辑共享草稿，右侧选择音色、语气与参数；所有数值真实联动，但试听与配音只给提示。",appearance:e.appearance,status:a,actions:(0,R.jsxs)("div",{className:"ui06-top-tools",children:[(0,R.jsxs)("div",{className:"ui06-tabs",role:"group","aria-label":"配音工坊视图（示例）",children:[(0,R.jsx)("button",{type:"button",className:"ui06-tab","aria-pressed":!0,onClick:()=>t("当前已在「创作」视图，稿纸与参数都在本页。","info"),children:"创作"}),(0,R.jsxs)("button",{type:"button",className:"ui06-tab","aria-pressed":!1,onClick:()=>t("UI 预览：历史记录为另一视图（4 条示例），本页不读取真实历史。","info"),children:["历史 ",(0,R.jsx)("span",{className:"ui06-count",children:"4"})]}),(0,R.jsx)("button",{type:"button",className:"ui06-tab","aria-pressed":!1,onClick:()=>t("UI 预览：音色管理为另一视图（示例），本页仅提供 5 个示例音色选择。","info"),children:"音色管理"})]}),(0,R.jsxs)("button",{type:"button",className:"ui06-ghost-btn",onClick:j,children:[(0,R.jsx)(nt,{size:14,"aria-hidden":"true"})," 恢复示例"]})]}),children:[(0,R.jsxs)("div",{className:"ui06-voice-grid",children:[(0,R.jsxs)("section",{className:"ui06-paper-card","aria-label":"文稿编辑器",children:[(0,R.jsxs)("div",{className:"ui06-paper-head",children:[(0,R.jsxs)("div",{className:"ui06-card-head-main",children:[(0,R.jsx)("span",{className:"ui06-card-ico","aria-hidden":"true",children:(0,R.jsx)(ga,{size:17})}),(0,R.jsxs)("div",{children:[(0,R.jsx)("h2",{children:"文稿编辑器"}),(0,R.jsx)("p",{children:"横线稿纸 · 与共享草稿同步"})]})]}),(0,R.jsxs)("div",{className:"ui06-paper-tools",children:[(0,R.jsxs)("span",{className:"ui06-soft-pill",children:[(0,R.jsx)(ke,{size:12,"aria-hidden":"true"})," 仅页内输入"]}),(0,R.jsx)("button",{type:"button",className:"ui06-mini-btn",title:"给每段首行加两个全角空格",onClick:()=>C(hf(I),"已为每段添加首行缩进（仅当前共享草稿）。"),children:"首行缩进"}),(0,R.jsxs)("button",{type:"button",className:"ui06-mini-btn",title:"合并多余空行并去掉行尾空白",onClick:()=>C(xf(I),"已整理空行与行尾空白（仅当前共享草稿）。"),children:[(0,R.jsx)(Cn,{size:12,"aria-hidden":"true"})," 整理空行"]}),(0,R.jsxs)("button",{type:"button",className:"ui06-mini-btn",title:"恢复示例文稿",onClick:de,children:[(0,R.jsx)(nt,{size:12,"aria-hidden":"true"})," 示例"]})]})]}),(0,R.jsx)("div",{className:"ui06-paper-wrap",children:(0,R.jsx)("div",{className:"ui06-paper",children:(0,R.jsx)("textarea",{id:"ui06-voice-text",className:"ui06-paper-input",value:I,spellCheck:!1,"aria-label":"配音文稿（可编辑，与共享草稿同步）",placeholder:"把想说的写在这里，换行即可分段…",onChange:re=>he(re.target.value)})})}),(0,R.jsxs)("div",{className:"ui06-paper-stats",children:[(0,R.jsxs)("span",{"data-ui06-voice-chars":!0,children:[pe," 字"]}),(0,R.jsx)("span",{className:"ui06-dot","aria-hidden":"true"}),(0,R.jsxs)("span",{children:["约 ",L]}),(0,R.jsx)("span",{className:"ui06-dot","aria-hidden":"true"}),(0,R.jsxs)("span",{children:["示例音色：",(0,R.jsx)("b",{children:H.name})]})]}),(0,R.jsx)("div",{className:`ui06-voice-result${E?" is-hinted":""}`,role:"status","aria-live":"polite","data-ui06-voice-result":E?"hinted":"idle",children:E?(0,R.jsxs)(R.Fragment,{children:[(0,R.jsx)("button",{type:"button",className:"ui06-result-play","aria-label":"试听仅提示，不会播放音频",onClick:Xt,children:(0,R.jsx)(tt,{size:13,"aria-hidden":"true"})}),(0,R.jsxs)("span",{className:"ui06-result-copy",children:[(0,R.jsx)("b",{children:"试听提示 · 未合成"}),(0,R.jsxs)("small",{children:[H.name," · ",s," · 约 ",L,"（仅页内估算，未调用语音合成）"]})]}),(0,R.jsx)("span",{className:"ui06-wave","aria-hidden":"true",children:Array.from({length:12},(re,F)=>(0,R.jsx)("i",{},F))})]}):(0,R.jsxs)(R.Fragment,{children:[(0,R.jsx)(ct,{size:16,"aria-hidden":"true"}),(0,R.jsx)("span",{children:"试听只提示：点击右侧「开始配音」或音色旁按钮不会合成或播放真实音频。"})]})})]}),(0,R.jsxs)("aside",{className:"ui06-voice-panel","aria-label":"音色与参数",children:[(0,R.jsx)("div",{className:"ui06-mode-switch",role:"group","aria-label":"配音模式",children:sf.map(re=>(0,R.jsxs)("button",{type:"button",className:"ui06-mode-btn","aria-pressed":o===re.id,"data-ui06-voice-mode":re.id,onClick:()=>Ne(re.id),children:[(0,R.jsx)("b",{children:re.name}),(0,R.jsx)("small",{children:re.desc})]},re.id))}),(0,R.jsxs)("div",{className:"ui06-voice-panel-body",children:[(0,R.jsxs)("div",{className:"ui06-sec-head",children:[(0,R.jsx)("b",{children:"音色选择"}),(0,R.jsx)("small",{children:"5 个示例音色 · 试听只提示"}),(0,R.jsx)("span",{className:"ui06-tag",children:"离线"})]}),(0,R.jsx)("div",{className:"ui06-voice-list",role:"group","aria-label":"示例音色列表",children:Po.map(re=>{let F=re.id===l;return(0,R.jsxs)("div",{className:`ui06-voice-row${F?" is-active":""}`,children:[(0,R.jsxs)("button",{type:"button",className:"ui06-voice-main","aria-pressed":F,title:`选择 ${re.name}`,"data-ui06-voice":re.id,onClick:()=>q(re),children:[(0,R.jsx)("span",{className:"ui06-voice-ico","aria-hidden":"true",children:(0,R.jsx)(ct,{size:15})}),(0,R.jsxs)("span",{className:"ui06-voice-txt",children:[(0,R.jsx)("b",{children:re.name}),(0,R.jsx)("small",{children:re.tag})]}),(0,R.jsx)("span",{className:"ui06-voice-check","aria-hidden":"true",children:F?(0,R.jsx)(Ce,{size:12}):null})]}),(0,R.jsx)("button",{type:"button",className:"ui06-voice-play","aria-label":`试听 ${re.name}（仅提示，不播放音频）`,title:"试听仅提示",onClick:()=>ea(re),children:(0,R.jsx)(tt,{size:12,"aria-hidden":"true"})})]},re.id)})}),o==="advanced"?(0,R.jsxs)("div",{className:"ui06-adv-box","data-ui06-voice-advanced":"true",children:[(0,R.jsxs)("div",{className:"ui06-sec-head",children:[(0,R.jsx)("b",{children:"高级设置"}),(0,R.jsx)("small",{children:"分段与重音 · 页内示意"})]}),(0,R.jsx)("div",{className:"ui06-chip-row",role:"group","aria-label":"高级配音选项",children:df.map(re=>(0,R.jsx)("button",{type:"button",className:"ui06-chip","aria-pressed":!!x[re.id],onClick:()=>De(re.id,re.label),children:re.label},re.id))})]}):null,(0,R.jsxs)("div",{className:"ui06-sec-head",children:[(0,R.jsx)("b",{children:"语气与参数"}),(0,R.jsxs)("small",{children:["当前语气：",s]})]}),(0,R.jsx)("div",{className:"ui06-tone-row",role:"group","aria-label":"语气底色",children:lf.map(re=>(0,R.jsx)("button",{type:"button",className:"ui06-tone-btn","aria-pressed":s===re,"data-ui06-tone":re,onClick:()=>G(re),children:re},re))}),(0,R.jsxs)("label",{className:"ui06-range-row",htmlFor:"ui06-voice-rate",children:[(0,R.jsx)("span",{children:"语速"}),(0,R.jsx)("input",{id:"ui06-voice-rate",type:"range",min:wa.rate.min,max:wa.rate.max,step:wa.rate.step,value:p,"aria-label":"语速",style:{"--p":`${P}%`},onChange:re=>y(Number(re.target.value)),onPointerUp:()=>Da("语速",ya(p)),onKeyUp:()=>Da("语速",ya(p))}),(0,R.jsx)("output",{htmlFor:"ui06-voice-rate","data-ui06-rate-value":!0,children:ya(p)})]}),(0,R.jsxs)("label",{className:"ui06-range-row",htmlFor:"ui06-voice-volume",children:[(0,R.jsx)("span",{children:"音量"}),(0,R.jsx)("input",{id:"ui06-voice-volume",type:"range",min:wa.volume.min,max:wa.volume.max,step:wa.volume.step,value:b,"aria-label":"音量",style:{"--p":`${A}%`},onChange:re=>h(Number(re.target.value)),onPointerUp:()=>Da("音量",`${Math.round(b)}`),onKeyUp:()=>Da("音量",`${Math.round(b)}`)}),(0,R.jsx)("output",{htmlFor:"ui06-voice-volume","data-ui06-volume-value":!0,children:Math.round(b)})]}),(0,R.jsxs)("label",{className:"ui06-range-row",htmlFor:"ui06-voice-pitch",children:[(0,R.jsx)("span",{children:"音调"}),(0,R.jsx)("input",{id:"ui06-voice-pitch",type:"range",min:wa.pitch.min,max:wa.pitch.max,step:wa.pitch.step,value:z,"aria-label":"音调",style:{"--p":`${Y}%`},onChange:re=>N(Number(re.target.value)),onPointerUp:()=>Da("音调",ya(z)),onKeyUp:()=>Da("音调",ya(z))}),(0,R.jsx)("output",{htmlFor:"ui06-voice-pitch","data-ui06-pitch-value":!0,children:ya(z)})]}),(0,R.jsxs)("div",{className:"ui06-voice-tip",children:[(0,R.jsx)(ye,{size:15,"aria-hidden":"true"}),(0,R.jsxs)("div",{children:[(0,R.jsx)("b",{children:"让声音更有画面感"}),(0,R.jsx)("small",{children:"短句加一点停顿会更自然；品牌名、规格与数字请逐字核对。预计时长按当前语速估算，仅供预览。"})]})]})]}),(0,R.jsxs)("div",{className:"ui06-voice-panel-foot",children:[(0,R.jsxs)("div",{className:"ui06-est-row",children:[(0,R.jsx)("span",{children:"预计时长"}),(0,R.jsxs)("b",{children:["约 ",L]}),(0,R.jsx)("span",{className:"ui06-dot","aria-hidden":"true"}),(0,R.jsxs)("span",{children:["示例音色：",(0,R.jsx)("b",{children:H.name})]})]}),(0,R.jsxs)("button",{type:"button",className:"ui06-primary ui06-btn-block",onClick:Xt,children:[(0,R.jsx)(ye,{size:15,"aria-hidden":"true"})," 开始配音（仅提示）"]}),(0,R.jsxs)("p",{className:"ui06-panel-note",children:[(0,R.jsx)(He,{size:13,"aria-hidden":"true"})," UI 预览，不会调用真实语音合成、播放音频或产生费用"]})]})]})]}),(0,R.jsx)(Xe,{children:"稿纸、音色与滑块都会真实改变页内状态与预计时长；这不是真实试听，也不会生成音频文件。品牌名与规格请以人工确认版本为准。"})]})}var jt=require("react");var B=require("react/jsx-runtime"),_0={look:(0,B.jsx)(Ca,{size:15,"aria-hidden":"true"}),voice:(0,B.jsx)(Ot,{size:15,"aria-hidden":"true"}),script:(0,B.jsx)(ga,{size:15,"aria-hidden":"true"}),check:(0,B.jsx)($e,{size:15,"aria-hidden":"true"})},Rf=.8,Ef=1.5;function Bf(e){let{status:a,say:t}=fa(e.notify),[n,i]=(0,jt.useState)(0),[o,r]=(0,jt.useState)(Mo[0].id),[l,u]=(0,jt.useState)(Do[0].id),[s,d]=(0,jt.useState)(1),[p,y]=(0,jt.useState)(uf),[b,h]=(0,jt.useState)("portrait"),[z,N]=(0,jt.useState)("morning"),[x,f]=(0,jt.useState)(!1),E=cn[n]??cn[0],T=Mo.find(q=>q.id===o)??Mo[0],I=Do.find(q=>q.id===l)??Do[0],H=Ao.find(q=>q.id===b)??Ao[0],pe=Br.find(q=>q.id===z)??Br[0],Te=Pi(p),L=Ro(zo(p,s)),P=kf(p),A=yf({lookId:o,voiceId:l,script:p,rate:s,checked:x}),Y=A.filter(q=>q.state==="ok").length,he=q=>{let G=Math.max(0,Math.min(cn.length-1,q)),De=cn[G];i(G),t(`已切换到第 ${G+1} 步「${De.label}」：${De.hint}（仅页内步骤切换）。`,"info")},C=(q,G)=>{r(q),f(!1),t(`示例数字形象已切换为「${G}」，右侧画面即时更新（SVG 自绘，不使用真人照片）。`,"ok")},de=(q,G)=>{u(q),f(!1),t(`示例配音已切换为「${G}」，仅作为页内标注，不合成或播放音频。`,"ok")},j=()=>{t(`UI 预览：不会播放真实数字人口播或合成视频；当前仅展示页内示例画面（${T.name} · ${I.name} · 语速 ${ya(s)} · ${H.label}）。`,"info")},Ne=()=>{f(!0),t(`UI 预览：页内配置检查已标记完成（${Te} 字 · 约 ${L}），未调用模型、未生成视频或音频。`,"ok")};return(0,B.jsxs)(ma,{pageId:"digital-human",label:"数字人",tagline:"分四步准备一段口播示例：选形象、配声音、写口播、查配置；右侧示例画面随选择即时变化，不合成真实视频。",appearance:e.appearance,status:a,actions:(0,B.jsxs)("span",{className:"ui06-count-pill",children:["第 ",n+1," / ",cn.length," 步"]}),children:[(0,B.jsx)("ol",{className:"ui06-dh-steps","aria-label":"数字人口播制作步骤",children:cn.map((q,G)=>(0,B.jsx)("li",{children:(0,B.jsxs)("button",{type:"button",className:`ui06-dh-step${G===n?" is-active":""}${G<n?" is-done":""}`,"aria-current":G===n?"step":void 0,"data-ui06-dh-step":q.id,onClick:()=>he(G),children:[(0,B.jsx)("span",{className:"ui06-dh-step-num","aria-hidden":"true",children:G<n?(0,B.jsx)($e,{size:16}):_0[q.id]??G+1}),(0,B.jsxs)("span",{className:"ui06-dh-step-text",children:[(0,B.jsxs)("b",{children:[G+1,". ",q.label]}),(0,B.jsx)("small",{children:q.hint})]})]})},q.id))}),(0,B.jsxs)("div",{className:"ui06-layout",children:[(0,B.jsx)("div",{className:"ui06-main",children:(0,B.jsxs)("section",{className:"ui06-card ui06-dh-card",children:[(0,B.jsx)(Je,{icon:(0,B.jsx)(ye,{size:17}),title:`${E.badge} · ${E.label}`,sub:E.hint,extra:(0,B.jsx)("span",{className:"ui06-tag ui06-tag--accent",children:"口播示例 · 未合成"})}),(0,B.jsxs)("div",{className:"ui06-dh-panel",hidden:n!==0,"data-ui06-dh-panel":"look",children:[(0,B.jsx)("p",{className:"ui06-panel-lede",children:"挑一个页内自绘的示例形象。形象只用于预览气质与构图，不使用真人照片、不做真人克隆。"}),(0,B.jsx)("div",{className:"ui06-look-grid",role:"group","aria-label":"选择数字人示例形象",children:Mo.map(q=>{let G=q.id===T.id;return(0,B.jsxs)("button",{type:"button",className:"ui06-look-card","aria-pressed":G,"data-ui06-look":q.id,onClick:()=>C(q.id,q.name),children:[(0,B.jsx)("span",{className:`ui06-look-art ui06-dh-backdrop--${q.palette}`,"aria-hidden":"true",children:(0,B.jsx)(el,{look:q})}),(0,B.jsxs)("span",{className:"ui06-look-meta",children:[(0,B.jsx)("b",{children:q.name}),(0,B.jsx)("small",{children:q.tag})]}),(0,B.jsx)("span",{className:"ui06-look-check","aria-hidden":"true",children:G?(0,B.jsx)($e,{size:16}):(0,B.jsx)(Ze,{size:16})})]},q.id)})})]}),(0,B.jsxs)("div",{className:"ui06-dh-panel",hidden:n!==1,"data-ui06-dh-panel":"voice",children:[(0,B.jsx)("p",{className:"ui06-panel-lede",children:"选择一个示例音色并调整语速；这些只改变右侧标注和预计时长，不合成、不播放真实音频。"}),(0,B.jsx)("div",{className:"ui06-choice-grid",role:"group","aria-label":"选择数字人示例配音",children:Do.map(q=>{let G=q.id===I.id;return(0,B.jsxs)("button",{type:"button",className:"ui06-choice-card","aria-pressed":G,"data-ui06-dh-voice":q.id,onClick:()=>de(q.id,q.name),children:[(0,B.jsx)("span",{className:"ui06-choice-ico","aria-hidden":"true",children:(0,B.jsx)(Ot,{size:15})}),(0,B.jsxs)("span",{className:"ui06-choice-copy",children:[(0,B.jsx)("b",{children:q.name}),(0,B.jsx)("small",{children:q.tag})]}),(0,B.jsx)("span",{className:"ui06-choice-check","aria-hidden":"true",children:G?(0,B.jsx)($e,{size:16}):(0,B.jsx)(Ze,{size:16})})]},q.id)})}),(0,B.jsxs)("label",{className:"ui06-range-row ui06-range-row--wide",htmlFor:"ui06-dh-rate",children:[(0,B.jsx)("span",{children:"语速"}),(0,B.jsx)("input",{id:"ui06-dh-rate",type:"range",min:Rf,max:Ef,step:"0.1",value:s,"aria-label":"数字人示例语速",style:{"--p":`${Mi(s,Rf,Ef)}%`},onChange:q=>{d(Number(q.target.value)),f(!1)},onPointerUp:()=>t(`数字人示例语速已调整为 ${ya(s)}，预计时长随之更新（仅页内参数，不合成音频）。`,"info"),onKeyUp:()=>t(`数字人示例语速已调整为 ${ya(s)}，预计时长随之更新（仅页内参数，不合成音频）。`,"info")}),(0,B.jsx)("output",{htmlFor:"ui06-dh-rate","data-ui06-dh-rate-value":!0,children:ya(s)})]}),(0,B.jsxs)("p",{className:"ui06-panel-meta",children:["预计口播时长：约 ",L,"（按 ",ya(s)," 语速与当前文稿估算，仅供预览）"]})]}),(0,B.jsxs)("div",{className:"ui06-dh-panel",hidden:n!==2,"data-ui06-dh-panel":"script",children:[(0,B.jsx)("p",{className:"ui06-panel-lede",children:"写下这段示例口播，再选择画面比例与背景色调；右侧预览会即时使用第一句作为字幕。"}),(0,B.jsx)(_e,{label:"口播文稿",hint:`${Te} / 160 字 · 约 ${L}`,children:(0,B.jsx)("textarea",{className:"ui06-textarea",rows:5,value:p,maxLength:160,"aria-label":"数字人口播文稿",onChange:q=>{y(q.target.value),f(!1)}})}),(0,B.jsx)(_e,{label:"画面比例",hint:H.hint,children:(0,B.jsx)(Ma,{label:"数字人画面比例",value:b,options:Ao.map(q=>({value:q.id,label:q.label})),onChange:q=>{h(q),f(!1);let G=Ao.find(De=>De.id===q);t(`示例画面比例已切换为「${G?.label}」，右侧预览即时缩放（仅页内样式）。`,"info")}})}),(0,B.jsx)(_e,{label:"背景色调",hint:"页内渐变示意",children:(0,B.jsx)("div",{className:"ui06-chip-row",role:"group","aria-label":"数字人背景色调",children:Br.map(q=>(0,B.jsx)("button",{type:"button",className:"ui06-chip","aria-pressed":pe.id===q.id,"data-ui06-dh-backdrop":q.id,onClick:()=>{N(q.id),f(!1),t(`示例背景已切换为「${q.label}」（仅页内渐变，不生成或替换视频背景）。`,"info")},children:q.label},q.id))})})]}),(0,B.jsxs)("div",{className:"ui06-dh-panel",hidden:n!==3,"data-ui06-dh-panel":"check",children:[(0,B.jsx)("p",{className:"ui06-panel-lede",children:"核对本页配置。检查只读取页内状态，不调用口型模型、不合成视频；文稿与参数直到最后都还可以回到前面调整。"}),(0,B.jsx)("ul",{className:"ui06-dh-checks","data-ui06-dh-checks":"true",children:A.map(q=>(0,B.jsxs)("li",{className:`ui06-dh-check is-${q.state}`,"data-ui06-dh-check":q.id,children:[(0,B.jsx)("span",{className:"ui06-dh-check-ico","aria-hidden":"true",children:q.state==="ok"?(0,B.jsx)($e,{size:17}):(0,B.jsx)(Ze,{size:17})}),(0,B.jsxs)("span",{className:"ui06-dh-check-copy",children:[(0,B.jsx)("b",{children:q.label}),(0,B.jsx)("small",{children:q.detail})]}),(0,B.jsx)("em",{children:q.state==="ok"?"通过（示例）":q.state==="attention"?"需补全":"待预览"})]},q.id))}),(0,B.jsxs)("div",{className:"ui06-detail-actions",children:[(0,B.jsxs)("button",{type:"button",className:"ui06-ghost-btn",onClick:Ne,children:[(0,B.jsx)($e,{size:15,"aria-hidden":"true"})," 运行页内检查（仅提示）"]}),(0,B.jsxs)("span",{className:"ui06-panel-meta",children:["已完成 ",Y," / ",A.length," 项页内检查"]})]})]}),(0,B.jsxs)("div",{className:"ui06-step-foot",children:[(0,B.jsxs)("button",{type:"button",className:"ui06-ghost-btn",disabled:n===0,onClick:()=>he(n-1),children:[(0,B.jsx)(Aa,{size:15,"aria-hidden":"true"})," 上一步"]}),n<cn.length-1?(0,B.jsxs)("button",{type:"button",className:"ui06-primary",onClick:()=>he(n+1),children:["下一步 ",(0,B.jsx)(ze,{size:15,"aria-hidden":"true"})]}):(0,B.jsxs)("button",{type:"button",className:"ui06-primary",onClick:j,children:[(0,B.jsx)(tt,{size:14,"aria-hidden":"true"})," 预览合成（仅提示）"]})]}),(0,B.jsx)(Xe,{children:"形象、配音、文稿与口型检查全部是离线 UI 示例，不调用模型、不生成视频或音频。"})]})}),(0,B.jsx)("aside",{className:"ui06-aside","aria-label":"数字人示例画面预览",children:(0,B.jsxs)("section",{className:"ui06-card ui06-card--soft ui06-dh-preview-card",children:[(0,B.jsx)(Je,{icon:(0,B.jsx)(so,{size:17}),title:"示例画面预览",sub:"页内 SVG 自绘 · 未合成",extra:(0,B.jsx)("span",{className:"ui06-tag",children:"实时联动"})}),(0,B.jsx)("div",{className:"ui06-dh-stage-wrap",children:(0,B.jsxs)("div",{className:`ui06-dh-stage ui06-dh-backdrop--${pe.palette} ui06-dh-ratio--${b}`,"data-ui06-dh-ratio":b,"data-ui06-dh-backdrop":pe.id,role:"img","aria-label":`数字人口播示例画面：${T.name}，${pe.label}背景，${H.label}。未合成视频。`,children:[(0,B.jsxs)("span",{className:"ui06-dh-stage-deco","aria-hidden":"true",children:[(0,B.jsx)("i",{}),(0,B.jsx)("i",{})]}),(0,B.jsx)(el,{look:T}),(0,B.jsx)("span",{className:"ui06-dh-stage-tag",children:"示例画面 · 未合成"}),(0,B.jsxs)("button",{type:"button",className:"ui06-dh-preview-btn",onClick:j,children:[(0,B.jsx)(tt,{size:12,"aria-hidden":"true"})," 预览口播（仅提示）"]}),(0,B.jsxs)("div",{className:"ui06-dh-caption",children:[(0,B.jsx)("b",{children:P||"（尚未填写口播稿）"}),(0,B.jsx)("small",{children:"字幕示例 · 第 1 句"})]})]})}),(0,B.jsxs)("dl",{className:"ui06-dh-facts",children:[(0,B.jsxs)("div",{children:[(0,B.jsx)("dt",{children:"数字形象"}),(0,B.jsx)("dd",{children:T.name})]}),(0,B.jsxs)("div",{children:[(0,B.jsx)("dt",{children:"示例配音"}),(0,B.jsxs)("dd",{children:[I.name," · ",ya(s)]})]}),(0,B.jsxs)("div",{children:[(0,B.jsx)("dt",{children:"口播文稿"}),(0,B.jsxs)("dd",{children:[Te," 字 · 约 ",L]})]}),(0,B.jsxs)("div",{children:[(0,B.jsx)("dt",{children:"画面设置"}),(0,B.jsxs)("dd",{children:[H.label," · ",pe.label]})]})]}),(0,B.jsx)(Xe,{children:"示例角色由 SVG 自绘，不生成真人视频；所有更改仅保存在当前页。"})]})})]})]})}var Gn=require("react");var S=require("react/jsx-runtime");function q0(){return{xiaohongshu:!1,douyin:!1,bilibili:!1,wechat:!1}}function Of(e){let{status:a,say:t}=fa(e.notify,"采集与素材为离线说明页：浏览器切换、安装教程步骤、安装包示例状态与授权站点勾选都只在本页生效。"),[n,i]=(0,Gn.useState)("chrome"),[o,r]=(0,Gn.useState)(0),[l,u]=(0,Gn.useState)(!1),[s,d]=(0,Gn.useState)(!1),[p,y]=(0,Gn.useState)(q0),[b,h]=(0,Gn.useState)(pf),z=Fr(n),N=If(n),x=N[o]??N[0],f=Cf(Xs,p),E=(A,Y)=>{if(A===n){t(`当前已在 ${Y} 安装教程（示例）。`,"info");return}i(A),r(0),t(`已切换为 ${Y} 安装教程（示例）：步骤回到第 1 步，地址栏与文件夹名同步更新。`,"ok")},T=(A,Y=!0)=>{let he=Lf(A,N.length);he!==o&&(r(he),Y&&t(`第 ${he+1} / ${N.length} 步：${N[he].title}（页内教程切换，不读取浏览器）。`,"info"))},I=()=>{o<=0||T(o-1)},H=()=>{if(o>=N.length-1){t("教程已看完：装好并固定知源后，打开小红书或抖音页面即可采集（示例）。本页不会下载或安装任何扩展。","info");return}T(o+1)},pe=()=>{u(!0),t(`UI 预览：${l?"再次":""}记录「获取知源安装包」意图（${Js(n)}，${z.label} 示例）。未下载文件、未安装扩展、未读取 Cookie。`,"ok")},Te=()=>{d(!0),t("UI 预览：已把页内状态切换为「检测完成 · 示例」；未读取真实浏览器、扩展列表或本地采集通道。","ok")},L=()=>{t(`示例地址：${z.url}（请手动复制；本页未写入剪贴板、未跳转浏览器）。`,"info")},P=A=>{let Y=!p[A.id];y(he=>Nt(he,A.id)),t(`站点「${A.label}」已${Y?"勾选为示例授权":"取消示例授权"}；仅页内状态变化，不改动真实浏览器权限、不读取 Cookie。`,"info")};return(0,S.jsxs)(ma,{pageId:"extension",label:"采集与素材",tagline:"左侧是知源采集扩展的离线安装卡与权限说明，右侧按浏览器切换 4 步安装教程；不下载、不安装、不读取真实浏览器。",appearance:e.appearance,status:a,actions:(0,S.jsx)("span",{className:"ui06-count-pill",children:"知源 v3.7.9 · 示例"}),children:[(0,S.jsxs)("div",{className:"ui06-ext-grid",children:[(0,S.jsxs)("section",{className:"ui06-install-card","aria-label":"知源安装卡",children:[(0,S.jsxs)("div",{className:"ui06-install-top",children:[(0,S.jsx)("span",{className:"ui06-zhi-tile","aria-hidden":"true",children:(0,S.jsxs)("svg",{viewBox:"0 0 40 40",focusable:"false",children:[(0,S.jsx)("path",{d:"M20 6 C30 10 33 21 29 30 C20 30 10 25 11 13 C14 9 17 7 20 6 Z",fill:"#fff"}),(0,S.jsx)("path",{d:"M19 29 C19 21 22 15 28 10",stroke:"#e85d12",strokeWidth:"2.2",fill:"none",strokeLinecap:"round"})]})}),(0,S.jsxs)("div",{className:"ui06-zhi-name",children:[(0,S.jsxs)("div",{children:[(0,S.jsx)("b",{children:"知源"}),(0,S.jsx)("span",{className:"ui06-ver",children:"v3.7.9"})]}),(0,S.jsx)("small",{children:"浏览器采集扩展 · 本地示例"})]}),(0,S.jsxs)("span",{className:`ui06-ext-status${l?" is-ready":""}`,"data-ui06-ext-status":l?"obtained":"idle",children:[(0,S.jsx)("i",{"aria-hidden":"true"})," ",l?"安装包已就绪 · 示例":"待获取 · 离线示例"]})]}),(0,S.jsx)("p",{className:"ui06-install-desc",children:"连接知源扩展，把浏览中的好内容沉淀成创作素材。以下为离线安装说明与状态示例，不会改动真实浏览器。"}),(0,S.jsx)("div",{className:"ui06-browser-row",role:"group","aria-label":"选择浏览器",children:To.map(A=>{let Y=A.id===n;return(0,S.jsxs)("button",{type:"button",className:"ui06-browser-btn","aria-pressed":Y,title:`${A.label} 安装教程（示例）`,"data-ui06-browser":A.id,onClick:()=>E(A.id,A.label),children:[(0,S.jsx)("i",{style:{background:A.color},"aria-hidden":"true",children:A.mark}),A.label]},A.id)})}),(0,S.jsxs)("div",{className:"ui06-platform-row",children:[(0,S.jsx)("span",{children:"支持平台（示例）"}),cf.map(A=>(0,S.jsx)("em",{children:A},A))]}),(0,S.jsx)(_e,{label:"素材归档文件夹",hint:"仅页内文本，不创建真实目录",children:(0,S.jsx)("input",{className:"ui06-input",type:"text",value:b,maxLength:40,placeholder:"给示例素材库起个名字","aria-label":"素材归档文件夹（仅页内示例）",onChange:A=>h(A.target.value)})}),(0,S.jsxs)("p",{className:"ui06-panel-meta",children:["当前归档位置：",(0,S.jsx)("b",{children:b.trim()||"未命名文件夹（仅页内示意）"})]}),(0,S.jsxs)("div",{className:"ui06-check-card",children:[(0,S.jsxs)("div",{className:"ui06-check-head",children:[(0,S.jsx)("b",{children:"安装与连接状态"}),(0,S.jsx)("small",{children:"页内示例 · 不读取真实浏览器"})]}),(0,S.jsxs)("div",{className:"ui06-check-row",children:[(0,S.jsx)("span",{className:`ui06-check-ico${l?" is-ok":" is-wait"}`,"aria-hidden":"true",children:l?(0,S.jsx)(Ce,{size:14}):(0,S.jsx)(Ze,{size:13})}),(0,S.jsxs)("div",{children:[(0,S.jsx)("b",{children:l?"安装包已就绪（示例）":"安装包尚未获取（示例）"}),(0,S.jsx)("small",{children:l?"仅在页内记录，未下载真实文件，也未安装扩展":"点击「获取知源安装包」只切换页内示例状态"})]}),(0,S.jsx)("span",{className:`ui06-check-tag${l?"":" is-soft"}`,children:l?"示例就绪":"待获取"})]}),(0,S.jsxs)("div",{className:"ui06-check-row",children:[(0,S.jsx)("span",{className:`ui06-check-ico${s?" is-ok":" is-wait"}`,"aria-hidden":"true",children:s?(0,S.jsx)(Ce,{size:14}):(0,S.jsx)(Ze,{size:13})}),(0,S.jsxs)("div",{children:[(0,S.jsx)("b",{children:s?"页内检测已完成（示例）":"尚未检测真实浏览器"}),(0,S.jsx)("small",{children:s?"仅页内状态切换，未访问浏览器扩展或通讯接口":"点击「重新检测」只切换页内示例状态"})]}),(0,S.jsx)("span",{className:`ui06-check-tag${s?"":" is-soft"}`,children:s?"示例检测":"未检测"})]}),(0,S.jsxs)("div",{className:"ui06-check-row",children:[(0,S.jsx)("span",{className:"ui06-check-ico is-wait","aria-hidden":"true",children:(0,S.jsx)(He,{size:14})}),(0,S.jsxs)("div",{children:[(0,S.jsx)("b",{children:"登录态按需授权"}),(0,S.jsx)("small",{children:"仅在实际采集时复用当前站点登录；本页不读取 Cookie 或登录态原文"})]}),(0,S.jsx)("span",{className:"ui06-check-tag is-soft",children:"按需（示例）"})]})]}),(0,S.jsxs)("div",{className:"ui06-perm-box",role:"group","aria-label":"采集授权范围（仅页内示意）",children:[(0,S.jsxs)("div",{className:"ui06-sec-head",children:[(0,S.jsx)("b",{children:"采集授权范围"}),(0,S.jsx)("small",{children:f.label})]}),(0,S.jsx)("div",{className:"ui06-chip-row",children:Xs.map(A=>(0,S.jsx)("button",{type:"button",className:"ui06-chip","aria-pressed":!!p[A.id],title:A.detail,"data-ui06-site":A.id,onClick:()=>P(A),children:A.label},A.id))}),(0,S.jsxs)("p",{className:"ui06-panel-meta",children:["已勾选 ",(0,S.jsx)("b",{children:f.granted})," / ",f.total," 个站点；只作为页内权限示意，不写入真实浏览器授权。"]})]}),(0,S.jsxs)("div",{className:"ui06-install-actions",children:[(0,S.jsxs)("button",{type:"button",className:"ui06-primary","data-ui06-ext-obtain":"true",onClick:pe,children:[(0,S.jsx)(et,{size:15,"aria-hidden":"true"})," ",l?"重新获取安装包（仅提示）":"获取知源安装包（仅提示）"]}),(0,S.jsxs)("button",{type:"button",className:"ui06-ghost-btn",onClick:Te,children:[(0,S.jsx)(nt,{size:14,"aria-hidden":"true"})," ",s?"再次检测（仅提示）":"重新检测（仅提示）"]})]}),(0,S.jsxs)("p",{className:"ui06-panel-note",children:[(0,S.jsx)(He,{size:13,"aria-hidden":"true"})," 安装包为离线示例，不会真实下载、安装或读取 Cookie 原文"]}),(0,S.jsxs)("div",{className:"ui06-perks",children:[(0,S.jsx)("b",{children:"装好之后可以做什么"}),(0,S.jsxs)("div",{className:"ui06-perk",children:[(0,S.jsx)("i",{children:"1"}),(0,S.jsx)("span",{children:"一键采集小红书、抖音的爆款图文与视频（示例）"})]}),(0,S.jsxs)("div",{className:"ui06-perk",children:[(0,S.jsx)("i",{children:"2"}),(0,S.jsx)("span",{children:"素材按任务归档到本机素材库，可继续二次创作"})]}),(0,S.jsxs)("div",{className:"ui06-perk",children:[(0,S.jsx)("i",{children:"3"}),(0,S.jsx)("span",{children:"把选中素材带入创作工坊，保留来源备注"})]})]}),(0,S.jsxs)("div",{className:"ui06-update-badge",children:[(0,S.jsx)(ye,{size:13,"aria-hidden":"true"}),(0,S.jsx)("span",{children:"v3.7.9 更新：支持小红书笔记与抖音视频一键入库（示例）"})]})]}),(0,S.jsxs)("section",{className:"ui06-tutorial-card","aria-label":"分步安装教程",children:[(0,S.jsxs)("div",{className:"ui06-tutorial-head",children:[(0,S.jsxs)("div",{children:[(0,S.jsxs)("div",{className:"ui06-tut-title",children:[(0,S.jsx)("h2",{children:"分步安装教程"}),(0,S.jsx)("span",{className:"ui06-tag",children:"4 步完成 · 示例"})]}),(0,S.jsxs)("small",{children:["以 ",z.label," 为例 · 大约需要 2 分钟"]})]}),(0,S.jsxs)("div",{className:"ui06-tut-progress",children:[(0,S.jsxs)("span",{"data-ui06-ext-progress":!0,children:["第 ",o+1," / ",N.length," 步"]}),(0,S.jsx)("div",{className:"ui06-progress-dots","aria-hidden":"true",children:N.map((A,Y)=>(0,S.jsx)("i",{className:Y<o?"is-done":Y===o?"is-on":""},Y))})]})]}),(0,S.jsx)("ol",{className:"ui06-ext-steps","data-ui06-browser-active":n,children:N.map((A,Y)=>{let he=Y===o,C=Y<o;return(0,S.jsxs)("li",{className:`ui06-ext-step${he?" is-active":""}${C?" is-done":""}`,"data-ui06-ext-step-item":Y,children:[(0,S.jsxs)("button",{type:"button",className:"ui06-ext-step-head","aria-current":he?"step":void 0,"aria-expanded":he,"data-ui06-ext-step":Y,onClick:()=>T(Y),children:[(0,S.jsx)("span",{className:"ui06-ext-step-no","aria-hidden":"true",children:C?(0,S.jsx)(Ce,{size:13}):`0${Y+1}`}),(0,S.jsxs)("span",{className:"ui06-ext-step-title",children:[(0,S.jsx)("b",{children:A.title}),(0,S.jsx)("em",{className:"ui06-tag",children:A.badge})]}),(0,S.jsx)("span",{className:"ui06-ext-step-state","aria-hidden":"true",children:C?(0,S.jsx)(Ce,{size:14}):he?(0,S.jsx)(ze,{size:15}):(0,S.jsx)(Ze,{size:13})})]}),(0,S.jsxs)("div",{className:"ui06-ext-step-body",children:[(0,S.jsx)("p",{children:A.desc}),(0,S.jsxs)("div",{className:"ui06-ext-demo",children:[Y===0?(0,S.jsxs)(S.Fragment,{children:[(0,S.jsxs)("span",{className:"ui06-demo-chip",children:[(0,S.jsx)(Ft,{size:14,"aria-hidden":"true"}),(0,S.jsx)("b",{children:Js(n)}),(0,S.jsx)("span",{children:"2.4 MB · 示例"})]}),(0,S.jsxs)("span",{className:"ui06-demo-chip",children:[(0,S.jsx)(ft,{size:14,"aria-hidden":"true"}),(0,S.jsx)("span",{children:"解压到"}),(0,S.jsxs)("b",{children:[z.folder,"/"]})]})]}):null,Y===1?(0,S.jsxs)("div",{className:"ui06-addrbar",children:[(0,S.jsx)(Wa,{size:14,"aria-hidden":"true"}),(0,S.jsx)("code",{children:z.url}),(0,S.jsxs)("button",{type:"button",className:"ui06-mini-btn",onClick:L,children:[(0,S.jsx)(Ln,{size:12,"aria-hidden":"true"})," 复制地址（仅提示）"]})]}):null,Y===2?(0,S.jsxs)("span",{className:"ui06-toggle-mock",children:[(0,S.jsx)("i",{"aria-hidden":"true"}),z.id==="firefox"?"允许临时载入附加组件（示意）":"开发者模式 · 已开启（示意）"]}):null,Y===3?(0,S.jsxs)(S.Fragment,{children:[(0,S.jsxs)("span",{className:"ui06-demo-chip",children:[(0,S.jsx)(ft,{size:14,"aria-hidden":"true"}),(0,S.jsx)("span",{children:"选中目录"}),(0,S.jsx)("b",{children:z.folder})]}),(0,S.jsxs)("span",{className:"ui06-demo-chip",children:[(0,S.jsx)(to,{size:14,"aria-hidden":"true"}),(0,S.jsx)("span",{children:"固定到工具栏"}),(0,S.jsx)("b",{children:"知源 v3.7.9（示例）"})]})]}):null]})]})]},`${n}-${Y}`)})}),(0,S.jsxs)("div",{className:"ui06-after-box",children:[(0,S.jsxs)("div",{className:"ui06-after-title",children:[(0,S.jsx)(ye,{size:14,"aria-hidden":"true"})," 装好之后 · 3 步开始采集（示例）"]}),(0,S.jsx)("div",{className:"ui06-after-flow",children:Qs.map((A,Y)=>(0,S.jsxs)("span",{className:"ui06-after-item",children:[(0,S.jsxs)("span",{className:"ui06-after-node",children:[(0,S.jsx)("i",{children:Y+1}),A]}),Y<Qs.length-1?(0,S.jsx)(ze,{size:14,"aria-hidden":"true"}):null]},A))})]}),(0,S.jsxs)("div",{className:"ui06-tut-foot",children:[(0,S.jsxs)("p",{className:"ui06-tut-tip",children:[(0,S.jsx)(ke,{size:14,"aria-hidden":"true"}),(0,S.jsxs)("span",{children:["当前展开：",(0,S.jsx)("b",{children:x.title}),"。装好后打开小红书或抖音页面，点击工具栏里的知源图标即可采集；本页所有状态仅作页内演示。"]})]}),(0,S.jsxs)("div",{className:"ui06-tut-btns",children:[(0,S.jsxs)("button",{type:"button",className:"ui06-ghost-btn",disabled:o===0,onClick:I,children:[(0,S.jsx)(Aa,{size:15,"aria-hidden":"true"})," 上一步"]}),(0,S.jsxs)("button",{type:"button",className:"ui06-primary","data-ui06-ext-next":"true",onClick:H,children:[o===N.length-1?"完成（仅提示）":"下一步"," ",(0,S.jsx)(ze,{size:15,"aria-hidden":"true"})]})]})]})]})]}),(0,S.jsx)(Xe,{children:"全程离线说明：不打开浏览器、不下载或安装扩展、不读取 Cookie / 登录态、不建立本地采集通道，也不会把示例状态展示为真实安装结果。"})]})}var Ff=Ka({pageId:"panels",component:Sf},{pageId:"product-images",component:Nf},{pageId:"posters",component:Pf},{pageId:"poster-remake",component:Mf},{pageId:"detail-page",component:Df},{pageId:"moments",component:Af},{pageId:"voice",component:zf},{pageId:"digital-human",component:Bf},{pageId:"extension",component:Of});var Wr=require("react");var rt={language:"zh-CN",density:"comfortable",fontScale:"standard",reduceMotion:!1,keepDraft:!0},Uf={language:"xx-unknown",density:"ultra-dense",fontScale:"gigantic",reduceMotion:"yes",keepDraft:!0,unknownField:"ignored"},Wn={language:[{value:"zh-CN",label:"简体中文"},{value:"system",label:"跟随系统"}],density:[{value:"comfortable",label:"舒适"},{value:"compact",label:"紧凑"}],fontScale:[{value:"standard",label:"标准"},{value:"large",label:"偏大"}]};var Oo=[{id:"text",label:"文本与编排",eyebrow:"对话、分析与任务分派",description:"负责对话、分析与任务分派；文本、识图与编排首选 dsh-opencode-go · deepseek-v4.1-flash，只有能力不足时才说明原因并明确选择替代项。"},{id:"image",label:"图片生成",eyebrow:"主图、海报与详情画面",description:"图片模型与文本模型独立配置，任务只沿用已配置的图片偏好；不会用聊天文本模型代替图片生成。"},{id:"audio",label:"音频与语音",eyebrow:"配音工坊与数字人口播",description:"用于配音工坊与数字人。当前示例环境没有可用音频服务，不会静默切换或假装已合成语音。"}],Fo=[{id:"text-opencode",capability:"text",name:"OpenCode Go · 文本首选",provider:"dsh-opencode-go（示例）",modelId:"deepseek-v4.1-flash",summary:"日常对话、内容策划与编排的首选示例配置。",traits:["文本对话","任务编排","识图"],stateLabel:"示例偏好",tone:"accent",constraint:"仅示例展示，未读取真实 provider 配置、授权或额度，也不会发起模型请求。"},{id:"text-codex",capability:"text",name:"Codex 订阅 · 备用示例",provider:"openai-codex（示例）",modelId:"codex-subscription",summary:"仅在首选能力不足并明确说明替代原因时使用的备用示例。",traits:["文本对话","长上下文"],stateLabel:"备用 · 未选择",tone:"muted",constraint:"不会静默切换为备用服务；当前选择只改变界面示例状态。"},{id:"text-unconfigured",capability:"text",name:"未配置文本服务",provider:"—",modelId:"未配置",summary:"未配置时直接提示原因，不自动切换到其他模型。",traits:["空态示例"],stateLabel:"未配置 · 示例",tone:"warn",constraint:"选择此项只演示未配置空态，不会清除任何真实配置。"},{id:"image-preference",capability:"image",name:"沿用图片偏好（示例）",provider:"已配置的图片偏好（示例）",modelId:"图片模型",summary:"图片任务独立于文本模型，按已配置的图片偏好单独选择。",traits:["主图","海报","详情画面"],stateLabel:"示例偏好",tone:"accent",constraint:"当前离线预览不调用任何图片工具，也不展示生成样张或真实回执。"},{id:"image-tool",capability:"image",name:"Codex 图片生成（示例入口）",provider:"openai-codex / codex_image_generate（示例）",modelId:"图片生成工具",summary:"仅示意图片工具入口；真实调用需要另行授权并核对工具回执与附件。",traits:["工具调用","需核对回执"],stateLabel:"待接入 · 示例",tone:"muted",constraint:"未连接 SDK 时不会真实生成图片，也不会把占位文字当作图片结果。"},{id:"image-unconfigured",capability:"image",name:"未配置图片偏好",provider:"—",modelId:"未配置",summary:"没有可用图片偏好时显示缺失原因，不用文本模型替代。",traits:["空态示例"],stateLabel:"未配置 · 示例",tone:"warn",constraint:"选择此项只演示空态，不会清除任何真实配置。"},{id:"audio-unconfigured",capability:"audio",name:"未配置音频服务",provider:"—",modelId:"未配置",summary:"当前示例环境下没有可用的语音合成服务。",traits:["空态示例"],stateLabel:"未配置 · 示例",tone:"warn",constraint:"配音工坊与数字人在此状态下不会合成语音，也不会自动换用其他服务。"},{id:"audio-voice-sample",capability:"audio",name:"示例音色服务",provider:"待配置的音频提供方（示例）",modelId:"voice-sample",summary:"仅作为接入后选择音色与语速的位置示意。",traits:["语音合成","音色选择"],stateLabel:"仅位置示意",tone:"muted",constraint:"示例占位，不代表已接入任何音频模型或音色库。"}],_f={text:"text-opencode",image:"image-preference",audio:"audio-unconfigured"};var al=[{value:"ask",label:"每次询问",hint:"每次调用前都请求你确认，不自动放行。"},{value:"allow",label:"按规则允许",hint:"在已授权范围内直接执行，超出范围仍应询问（示例）。"},{value:"block",label:"禁止",hint:"直接拒绝此类工具调用，并说明被拒绝的原因。"}],Mt=[{id:"file-access",name:"文件访问",summary:"在当前工作区内读取或写入文件",detail:"读取或修改工作区文件前，按规则决定是询问、在已授权范围内允许，还是禁止。",impact:"允许后可在当前工作区内执行文件读写；不会越过工作区选择，也不等同于业务审核通过。",defaultLevel:"ask"},{id:"run-command",name:"运行命令",summary:"执行本地命令前查看内容和影响范围",detail:"本地命令通常影响面更大，默认每次执行前说明命令内容、目录与影响范围。",impact:"即使允许，也应保留命令说明与回执；示例页面不会执行任何命令。",defaultLevel:"ask"},{id:"plugin-permission",name:"插件权限",summary:"逐项查看扩展申请的能力，安装前确认",detail:"插件安装或启用前核对来源、兼容性与申请的权限，不静默授予未说明的权限。",impact:"插件能力只应读取显式授权的范围；真实安装需另行确认，本页不安装任何插件。",defaultLevel:"ask"},{id:"network-access",name:"网络访问",summary:"外部请求与网页读取前的授权规则",detail:"任何外部请求都应说明目标与用途，不把工作区内容发往未授权地址。",impact:"离线预览不会发起网络请求；这里的切换只改变界面示例状态。",defaultLevel:"ask"}],qf={enabled:{label:"已启用 · 示例",tone:"ok"},disabled:{label:"已停用 · 示例",tone:"neutral"},available:{label:"可安装 · 示例",tone:"accent"}},tl=[{id:"zhiyuan-collect",name:"知源采集",summary:"为创作工具提供素材采集入口。",source:"本地示例包（未读取真实来源）",version:"0.4.2 示例",compatibility:"兼容 DSH 0.3.0-rc.4（示例核验）",compatible:!0,permissions:["素材读取","扩展通信"],scopeNote:"当前独立工作台 · 示例",status:"enabled"},{id:"memory-connector",name:"记忆连接器",summary:"连接工作台自有记忆引擎，只读取授权范围内的记忆。",source:"工作区共享示例包",version:"0.3.0 示例",compatibility:"兼容 DSH 0.3.0-rc.4（示例核验）",compatible:!0,permissions:["读取授权范围内的记忆","不写入正式库"],scopeNote:"当前独立工作台 · 示例",status:"disabled"},{id:"model-provider",name:"模型提供方",summary:"为不同任务提供模型选择入口。",source:"示例市场（离线占位）",version:"0.2.1 示例",compatibility:"兼容 DSH 0.3.0-rc.4（示例核验）",compatible:!0,permissions:["网络访问（示例）","模型调用（示例）"],scopeNote:"当前独立工作台 · 示例",status:"available"}],Uo={local:"本地插件包",shared:"工作区共享包",market:"示例市场"},fn=[{id:"pkg-topic-export",name:"选题清单导出（示例包）",sourceKind:"local",sourceLabel:"本地示例来源 · 不读取真实文件",version:"0.1.0 示例",compatibility:"兼容 DSH 0.3.0-rc.4（示例核验）",compatible:!0,issues:[],permissions:["读取当前任务清单（示例）","写入导出文件（示例）"],scopeNote:"当前独立工作台 · 示例",note:"仅展示安装前核对流程，不会读取本地文件、解压或执行包内脚本。"},{id:"pkg-legacy-bridge",name:"旧版桥接器（示例包）",sourceKind:"local",sourceLabel:"本地示例来源 · 不读取真实文件",version:"0.0.9 示例",compatibility:"不兼容：要求旧运行时版本（示例）",compatible:!1,issues:["要求旧运行时版本，与当前 DSH 0.3.0-rc.4 不匹配","申请了未说明用途的网络访问权限"],permissions:["网络访问（未说明用途）","旧运行时代码"],scopeNote:"无法确认作用范围 · 示例",note:"用于展示兼容性检查失败时的阻断状态，不会安装或启用。"},{id:"pkg-poster-helper",name:"海报尺寸助手（示例包）",sourceKind:"shared",sourceLabel:"工作区共享示例来源",version:"0.2.0 示例",compatibility:"兼容 DSH 0.3.0-rc.4（示例核验）",compatible:!0,issues:[],permissions:["读取模板尺寸（示例）"],scopeNote:"当前独立工作台 · 示例",note:"共享来源示例，仅用于展示来源核对，不代表真实共享目录或已签名包。"},{id:"pkg-web-summary",name:"网页摘要插件（示例包）",sourceKind:"market",sourceLabel:"示例市场 · 离线占位",version:"1.0.0 示例",compatibility:"兼容 DSH 0.3.0-rc.4（示例核验）",compatible:!0,issues:[],permissions:["网络访问（示例）","读取当前页面摘要（示例）"],scopeNote:"当前独立工作台 · 示例",note:"示例市场条目，不会下载、联网或读取浏览器页面。"}],_o=[{value:"daily",label:"每天"},{value:"weekly",label:"每周"},{value:"monthly",label:"每月"}],qo=[{id:"plan-topics",name:"每周选题整理",frequency:"weekly",time:"09:30",scope:"社媒运营 · 示例",note:"示例计划：汇总本周选题方向，供人工确认。",enabled:!1,example:!0},{id:"plan-preflight",name:"上新前检查",frequency:"daily",time:"18:00",scope:"品牌审核 · 示例",note:"示例计划：上架前一天提醒核对上新物料，不自动发送或发布。",enabled:!1,example:!0}];var $0=["zh-CN","system"],H0=["comfortable","compact"],G0=["standard","large"],W0=new Set(["language","density","fontScale","reduceMotion","keepDraft"]);function nl(e,a,t){return typeof e=="string"&&a.includes(e)?e:t}function $f(e){let t=typeof e=="object"&&e!==null&&!Array.isArray(e)?e:{},n=[],i=nl(t.language,$0,rt.language);"language"in t&&t.language!==i&&n.push("language");let o=nl(t.density,H0,rt.density);"density"in t&&t.density!==o&&n.push("density");let r=nl(t.fontScale,G0,rt.fontScale);"fontScale"in t&&t.fontScale!==r&&n.push("fontScale");let l=typeof t.reduceMotion=="boolean"?t.reduceMotion:rt.reduceMotion;"reduceMotion"in t&&t.reduceMotion!==l&&n.push("reduceMotion");let u=typeof t.keepDraft=="boolean"?t.keepDraft:rt.keepDraft;"keepDraft"in t&&t.keepDraft!==u&&n.push("keepDraft");let s=Object.keys(t).filter(d=>!W0.has(d)).sort();return{preferences:{language:i,density:o,fontScale:r,reduceMotion:l,keepDraft:u},repaired:n,ignoredUnknown:s}}function Hf(e,a){return e.language===a.language&&e.density===a.density&&e.fontScale===a.fontScale&&e.reduceMotion===a.reduceMotion&&e.keepDraft===a.keepDraft}function _r(e,a){return e.find(t=>t.value===a)?.label??a}function il(e,a){return e.filter(t=>t.capability===a)}function ol(e,a,t){let n=a[t];return e.find(o=>o.id===n&&o.capability===t)??il(e,t)[0]??null}function Gf(e,a,t,n){let i=a.find(o=>o.id===n&&o.capability===t);return!i||e[t]===i.id?e:t==="text"?{...e,text:i.id}:t==="image"?{...e,image:i.id}:{...e,audio:i.id}}function qr(e=Mt){let a={};for(let t of e)a[t.id]=t.defaultLevel;return a}function Wf(e,a,t,n){return!a.find(o=>o.id===t)||!a.some(o=>o.id===t)||!["ask","allow","block"].includes(n)||e[t]===n?e:{...e,[t]:n}}function $o(e){return e==="allow"?"按规则允许":e==="block"?"禁止":"每次询问"}function rl(e){return e==="allow"?"示例：在已授权范围内直接执行，超出范围仍应询问。":e==="block"?"示例：直接拒绝此类工具调用，并显示被拒绝的原因。":"示例：每次调用前先请求确认，不自动放行。"}function sl(e){return e==="allow"?"warn":e==="block"?"danger":"neutral"}function Vf(e,a){let t={total:e.length,ask:0,allow:0,block:0};for(let n of e){let i=a[n.id]??n.defaultLevel;i==="allow"?t.allow+=1:i==="block"?t.block+=1:t.ask+=1}return t}var $r={stage:"idle",packageId:null,confirmed:!1};function jf(){return{stage:"source",packageId:null,confirmed:!1}}function Kf(){return{stage:"source",packageId:null,confirmed:!1}}function Xf(e,a,t){if(e.stage!=="source")return e;let n=a.find(i=>i.id===t);return n?n.compatible?{stage:"review",packageId:n.id,confirmed:!1}:{stage:"blocked",packageId:n.id,confirmed:!1}:e}function Qf(e,a){return e.stage!=="review"||e.confirmed===a?e:{...e,confirmed:a}}function Yf(e,a=fn){if(e.stage!=="review"||!e.confirmed||!e.packageId)return e;let t=a.find(n=>n.id===e.packageId);return!t||!t.compatible?e:{...e,stage:"result"}}function Zf(e,a=fn){return e.packageId?a.find(t=>t.id===e.packageId)??null:null}function Jf(e,a){let t=!1,n=e.map(i=>{if(i.id!==a||i.status==="available")return i;t=!0;let o=i.status==="enabled"?"disabled":"enabled";return{...i,status:o}});return t?n:e}function ll(e){return qf[e]}function em(e){return`${_o.find(t=>t.value===e.frequency)?.label??"未知频率"} ${e.time.trim()||"--:--"}`}function Hr(e){return e.name.trim()||"未命名草稿"}function Gr(e){let a=[];return e.name.trim()||a.push("请填写计划名称"),e.name.trim().length>40&&a.push("计划名称不超过 40 个字"),/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(e.time.trim())||a.push("触发时间应为 HH:mm 格式"),_o.some(t=>t.value===e.frequency)||a.push("触发频率无效"),a}function am(e){let a=e.length+1;for(;e.some(t=>t.id===`draft-${a}`);)a+=1;return{id:`draft-${a}`,name:"",frequency:"weekly",time:"09:30",scope:"",note:"",enabled:!1,example:!1}}function tm(e,a,t){let n=!1,i=e.map(o=>{if(o.id!==a)return o;let r={...o,...t,id:o.id,example:o.example};return r.name!==o.name||r.frequency!==o.frequency||r.time!==o.time||r.scope!==o.scope||r.note!==o.note?(n=!0,r):o});return n?i:e}function nm(e,a){let t=!1,n=e.map(i=>i.id!==a?i:(t=!0,{...i,enabled:!i.enabled}));return t?n:e}var Ue=require("react/jsx-runtime");function Dt({page:e,appearance:a,children:t}){return(0,Ue.jsx)("div",{className:`u07 u07-${e}`,"data-ui07-page":e,"data-ui07-theme":a.dark?"dark":"light","data-ui07-glow":a.glow?"on":"off",children:t})}function At({eyebrow:e,title:a,text:t,children:n}){return(0,Ue.jsxs)("header",{className:"u07-lead",children:[(0,Ue.jsxs)("div",{className:"u07-lead-copy",children:[(0,Ue.jsx)("span",{className:"u07-eyebrow",children:e}),(0,Ue.jsx)("h2",{className:"u07-lead-title",children:a}),(0,Ue.jsx)("p",{className:"u07-lead-text",children:t})]}),n?(0,Ue.jsx)("div",{className:"u07-lead-actions",children:n}):null]})}function je({tone:e="neutral",icon:a,children:t}){return(0,Ue.jsxs)("span",{className:`u07-pill u07-pill-${e}`,children:[a,(0,Ue.jsx)("span",{children:t})]})}function Ge({tone:e="info",icon:a,children:t}){return(0,Ue.jsxs)("div",{className:`u07-note u07-note-${e}`,role:e==="danger"||e==="warn"?"alert":void 0,children:[(0,Ue.jsx)("span",{className:"u07-note-icon",children:a??(0,Ue.jsx)(ke,{size:14,"aria-hidden":"true"})}),(0,Ue.jsx)("div",{className:"u07-note-body",children:t})]})}function Ho({label:e,name:a,value:t,options:n,onChange:i}){return(0,Ue.jsx)("div",{className:"u07-seg",role:"group","aria-label":e,"data-ui07-segment":a,children:n.map(o=>{let r=o.value===t;return(0,Ue.jsxs)("button",{type:"button",className:"u07-seg-btn","data-ui07-seg-value":o.value,"aria-pressed":r,onClick:()=>i(o.value),children:[r?(0,Ue.jsx)(Ce,{size:13,"aria-hidden":"true"}):null,(0,Ue.jsx)("span",{children:o.label})]},o.value)})})}function Go({name:e,label:a,description:t,checked:n,onChange:i}){return(0,Ue.jsxs)("div",{className:"u07-toggle-row",children:[(0,Ue.jsxs)("div",{className:"u07-toggle-copy",children:[(0,Ue.jsx)("b",{children:a}),t?(0,Ue.jsx)("small",{children:t}):null]}),(0,Ue.jsxs)("div",{className:"u07-toggle-control",children:[(0,Ue.jsx)("span",{className:"u07-toggle-state",children:n?"已开启（示例）":"已关闭（示例）"}),(0,Ue.jsx)("button",{type:"button",role:"switch","aria-checked":n,"aria-label":a,className:"u07-switch","data-ui07-switch":e,onClick:()=>i(!n),children:(0,Ue.jsx)("span",{className:"u07-switch-knob","aria-hidden":"true"})})]})]})}function Me({label:e,children:a}){return(0,Ue.jsxs)("div",{className:"u07-pair",children:[(0,Ue.jsx)("span",{className:"u07-pair-label",children:e}),(0,Ue.jsx)("span",{className:"u07-pair-value",children:a})]})}function Tt({state:e,children:a}){return(0,Ue.jsxs)("div",{className:"u07-status-line",role:"status","data-ui07-status":e,children:[(0,Ue.jsx)(ke,{size:14,"aria-hidden":"true"}),(0,Ue.jsx)("span",{children:a})]})}var ne=require("react/jsx-runtime");function im({appearance:e,notify:a}){let[t,n]=(0,Wr.useState)(qo),[i,o]=(0,Wr.useState)(qo[0]?.id??""),[r,l]=(0,Wr.useState)([]),u=t.find(f=>f.id===i)??t[0]??null,s=u?r.includes(u.id):!1,d=u?Gr(u):[];function p(f){l(E=>E.includes(f)?E:[...E,f])}function y(f,E){n(T=>tm(T,f,E)),r.includes(f)||(p(f),a("UI 预览：计划字段已改动，仅保存在本页内存；未创建或修改任何自动化任务，也不会在后台执行。"))}function b(){let f=am(t);n(E=>[...E,f]),o(f.id),p(f.id),a("UI 预览：已添加一份自动化计划占位草稿（仅本页内存）；未创建真实定时任务，也未写入调度配置。")}function h(f){n(E=>nm(E,f.id)),p(f.id),a(`UI 预览：已把计划「${Hr(f)}」在界面上标记为${f.enabled?"停用":"启用"}（示例）；不会触发后台调度，也不会保存。`)}function z(f){let E=Gr(f);if(E.length>0){a(`UI 预览：计划未保存（${E.join("；")}）。离线预览不会创建或修改自动化任务。`);return}a(`UI 预览：计划「${f.name.trim()}」未保存、未创建——离线预览不写入调度配置，不会创建真实任务，后台也不会自动执行。`)}function N(f){a(`UI 预览：未运行计划「${Hr(f)}」——离线预览不会触发自动化、不创建会话，也不产生任何运行记录。`)}function x(){n(qo),o(qo[0]?.id??""),l([]),a("UI 预览：已恢复为示例计划；未读取、删除或修改任何真实自动化任务。")}return(0,ne.jsxs)(Dt,{page:"automations",appearance:e,children:[(0,ne.jsxs)(At,{eyebrow:"自动化任务 · 仅示例占位",title:"计划任务（占位）",text:"查看示例计划，或新建占位草稿并编辑字段。所有内容只保留在本页内存，不会创建、保存或启用真实定时任务，后台也不会自动执行。",children:[(0,ne.jsxs)("button",{type:"button",className:"u07-btn u07-btn-primary","data-ui07-plan-new":"true",onClick:b,children:[(0,ne.jsx)(qe,{size:15,"aria-hidden":"true"}),(0,ne.jsx)("span",{children:"新建任务（占位）"})]}),(0,ne.jsxs)("button",{type:"button",className:"u07-btn u07-btn-soft",onClick:x,children:[(0,ne.jsx)(Ee,{size:15,"aria-hidden":"true"}),(0,ne.jsx)("span",{children:"恢复示例计划"})]})]}),(0,ne.jsxs)("div",{className:"u07-layout",children:[(0,ne.jsxs)("section",{className:"u07-pane","aria-label":"自动化计划列表",children:[(0,ne.jsxs)("div",{className:"u07-pane-head",children:[(0,ne.jsxs)("div",{className:"u07-pane-copy",children:[(0,ne.jsx)("h3",{className:"u07-pane-title",children:"示例计划与占位草稿"}),(0,ne.jsxs)("p",{className:"u07-pane-desc",children:["共 ",t.length," 条：示例计划只用于展示，占位草稿只存在于本页内存。"]})]}),(0,ne.jsx)(je,{tone:"muted",children:"不会创建定时任务"})]}),(0,ne.jsx)("div",{className:"u07-list",children:t.map(f=>{let E=f.id===u?.id,T=r.includes(f.id),I=Gr(f);return(0,ne.jsxs)("button",{type:"button",className:`u07-row ${E?"is-selected":""}`,"aria-pressed":E,"data-ui07-plan":f.id,"data-ui07-plan-dirty":T,onClick:()=>o(f.id),children:[(0,ne.jsx)("span",{className:"u07-row-glyph","aria-hidden":"true",children:(0,ne.jsx)(kn,{size:17})}),(0,ne.jsxs)("span",{className:"u07-row-copy",children:[(0,ne.jsxs)("span",{className:"u07-row-title-line",children:[(0,ne.jsx)("span",{className:"u07-row-title",children:Hr(f)}),(0,ne.jsx)(je,{tone:f.example?"neutral":"accent",children:f.example?"示例计划":"未保存草稿"}),I.length>0?(0,ne.jsx)(je,{tone:"warn",children:"占位待完善"}):null]}),(0,ne.jsx)("span",{className:"u07-row-sub",children:f.scope.trim()||"未填写执行范围（示例占位）"}),(0,ne.jsxs)("span",{className:"u07-row-meta",children:[em(f)," · ",f.enabled?"界面标记为启用":"未启用"," ·"," ",T?"有未保存修改":f.example?"示例 · 未启用":"草稿占位"]})]}),(0,ne.jsxs)("span",{className:"u07-row-side",children:[(0,ne.jsx)(je,{tone:f.enabled?"ok":"muted",children:f.enabled?"已启用（示例）":"未启用（示例）"}),(0,ne.jsx)(ze,{size:16,"aria-hidden":"true"})]})]},f.id)})}),(0,ne.jsx)(Ge,{tone:"info",children:"自动化计划仅作界面占位：不会创建、保存或启用真实定时任务，不会产生运行记录，也不会调用任何发送、调度或模型接口。"})]}),(0,ne.jsx)("aside",{className:"u07-pane u07-inspector","aria-label":"自动化计划编辑",children:u?(0,ne.jsxs)(ne.Fragment,{children:[(0,ne.jsxs)("div",{className:"u07-pane-head",children:[(0,ne.jsxs)("div",{className:"u07-pane-copy",children:[(0,ne.jsx)("h3",{className:"u07-pane-title",children:"编辑计划（占位）"}),(0,ne.jsx)("p",{className:"u07-pane-desc",children:"字段可编辑，但只保存在本页内存；刷新或切页不写入任何配置。"})]}),(0,ne.jsx)(je,{tone:u.example?"neutral":"accent",children:u.example?"示例计划":"占位草稿"})]}),(0,ne.jsxs)("div",{className:"u07-form-stack","data-ui07-plan-editor":u.id,children:[(0,ne.jsxs)("label",{className:"u07-field",children:[(0,ne.jsx)("span",{className:"u07-field-label",children:"计划名称"}),(0,ne.jsx)("input",{className:"u07-input",type:"text",value:u.name,placeholder:"例如：每周选题整理",maxLength:60,"data-ui07-plan-field":"name",onChange:f=>y(u.id,{name:f.target.value})})]}),(0,ne.jsxs)("div",{className:"u07-field-row",children:[(0,ne.jsxs)("label",{className:"u07-field",children:[(0,ne.jsx)("span",{className:"u07-field-label",children:"触发频率"}),(0,ne.jsx)("select",{className:"u07-select",value:u.frequency,"data-ui07-plan-field":"frequency",onChange:f=>y(u.id,{frequency:f.target.value}),children:_o.map(f=>(0,ne.jsx)("option",{value:f.value,children:f.label},f.value))})]}),(0,ne.jsxs)("label",{className:"u07-field",children:[(0,ne.jsx)("span",{className:"u07-field-label",children:"触发时间"}),(0,ne.jsx)("input",{className:"u07-input",type:"time",value:u.time,"data-ui07-plan-field":"time",onChange:f=>y(u.id,{time:f.target.value})})]})]}),(0,ne.jsxs)("label",{className:"u07-field",children:[(0,ne.jsx)("span",{className:"u07-field-label",children:"执行范围（占位）"}),(0,ne.jsx)("input",{className:"u07-input",type:"text",value:u.scope,placeholder:"例如：社媒运营 · 示例",maxLength:60,"data-ui07-plan-field":"scope",onChange:f=>y(u.id,{scope:f.target.value})})]}),(0,ne.jsxs)("label",{className:"u07-field",children:[(0,ne.jsx)("span",{className:"u07-field-label",children:"说明（占位）"}),(0,ne.jsx)("textarea",{className:"u07-textarea",value:u.note,placeholder:"写下计划要做什么、由谁确认…（仅本地占位）",rows:3,"data-ui07-plan-field":"note",onChange:f=>y(u.id,{note:f.target.value})})]}),(0,ne.jsx)(Go,{name:`plan-enabled-${u.id}`,label:"在界面上标记为启用（示例）",description:"仅改变本页示例状态；不会注册定时器、后台任务或真实调度。",checked:u.enabled,onChange:()=>h(u)})]}),d.length>0?(0,ne.jsxs)(Ge,{tone:"warn",icon:(0,ne.jsx)(pt,{size:14,"aria-hidden":"true"}),children:[(0,ne.jsx)("b",{children:"占位校验："}),d.join("；"),"。仅用于表单预览，不会提交。"]}):null,(0,ne.jsxs)("div",{className:"u07-action-row",children:[(0,ne.jsxs)("button",{type:"button",className:"u07-btn u07-btn-primary","data-ui07-plan-save":"true",onClick:()=>z(u),children:[(0,ne.jsx)(zn,{size:15,"aria-hidden":"true"}),(0,ne.jsx)("span",{children:"保存计划（预览）"})]}),(0,ne.jsxs)("button",{type:"button",className:"u07-btn u07-btn-soft","data-ui07-plan-run":"true",onClick:()=>N(u),children:[(0,ne.jsx)(tt,{size:14,"aria-hidden":"true"}),(0,ne.jsx)("span",{children:"立即运行（预览）"})]})]}),(0,ne.jsxs)(Tt,{state:s?"local-draft":"sample-preview",children:["状态：",s?"本地未保存草稿":"示例计划（未启用）"," · 不会创建任务、保存调度或后台执行。"]}),(0,ne.jsx)(Ge,{tone:"info",children:"自动化计划仅为可编辑占位：没有创建、保存或启用真实定时任务，也不会产生运行记录；所有修改刷新即还原。"})]}):(0,ne.jsx)(Ge,{tone:"warn",children:"暂无示例计划；离线预览不会读取或创建任何自动化任务。"})})]})]})}var dl=require("react");var fe=require("react/jsx-runtime"),om={text:at,image:Pn,audio:ct};function rm({appearance:e,notify:a}){let[t,n]=(0,dl.useState)("text"),[i,o]=(0,dl.useState)(_f),r=Oo.find(p=>p.id===t)??Oo[0],l=il(Fo,t),u=ol(Fo,i,t),s=om[t];function d(p){if(i[p.capability]===p.id){a(`UI 预览：「${p.name}」已是当前示例选择，未保存配置，也未调用任何模型或服务。`);return}o(b=>Gf(b,Fo,p.capability,p.id));let y=Oo.find(b=>b.id===p.capability);a(`UI 预览：已把「${y?.label??p.capability}」的示例选择切到「${p.name}」；仅本页状态变化，未写入配置、未调用模型或 SDK。`)}return(0,fe.jsxs)(Dt,{page:"models",appearance:e,children:[(0,fe.jsx)(At,{eyebrow:"模型能力 · 离线示例卡片",title:"按任务选择服务",text:"文本、图片与音频模型分别选择；图片模型独立于文本模型，未配置时明确显示原因，不静默切换或用聊天文本代替图片生成。",children:(0,fe.jsx)(je,{tone:"muted",icon:(0,fe.jsx)(He,{size:13,"aria-hidden":"true"}),children:"未连接模型服务"})}),(0,fe.jsxs)("div",{className:"u07-layout",children:[(0,fe.jsxs)("div",{className:"u07-main-stack",children:[(0,fe.jsx)("div",{className:"u07-tabs",role:"tablist","aria-label":"模型能力分类",children:Oo.map(p=>{let y=om[p.id],b=p.id===t,h=ol(Fo,i,p.id);return(0,fe.jsxs)("button",{type:"button",role:"tab",id:`u07-model-tab-${p.id}`,"aria-selected":b,"aria-controls":"u07-model-panel",className:"u07-tab","data-ui07-capability":p.id,onClick:()=>n(p.id),children:[(0,fe.jsx)("span",{className:"u07-tab-icon","aria-hidden":"true",children:(0,fe.jsx)(y,{size:17})}),(0,fe.jsxs)("span",{className:"u07-tab-copy",children:[(0,fe.jsx)("b",{children:p.label}),(0,fe.jsx)("small",{children:h?.name??"暂无示例服务"})]})]},p.id)})}),(0,fe.jsxs)("section",{className:"u07-pane",id:"u07-model-panel",role:"tabpanel","aria-labelledby":`u07-model-tab-${t}`,"aria-label":`${r.label}示例服务列表`,children:[(0,fe.jsxs)("div",{className:"u07-pane-head",children:[(0,fe.jsxs)("div",{className:"u07-pane-copy",children:[(0,fe.jsxs)("h3",{className:"u07-pane-title",children:[r.label,(0,fe.jsx)("span",{className:"u07-title-sep",children:"·"}),"示例服务"]}),(0,fe.jsxs)("p",{className:"u07-pane-desc",children:[r.eyebrow,"。",r.description]})]}),(0,fe.jsx)(je,{tone:"accent",children:"示例数据"})]}),(0,fe.jsx)("div",{className:"u07-list",role:"radiogroup","aria-label":`${r.label}可用示例服务`,children:l.map(p=>{let y=u?.id===p.id;return(0,fe.jsxs)("button",{type:"button",role:"radio","aria-checked":y,className:`u07-row ${y?"is-selected":""}`,"data-ui07-service":p.id,onClick:()=>d(p),children:[(0,fe.jsx)("span",{className:"u07-row-glyph","aria-hidden":"true",children:y?(0,fe.jsx)(Ce,{size:17}):(0,fe.jsx)(s,{size:17})}),(0,fe.jsxs)("span",{className:"u07-row-copy",children:[(0,fe.jsxs)("span",{className:"u07-row-title-line",children:[(0,fe.jsx)("span",{className:"u07-row-title",children:p.name}),(0,fe.jsx)(je,{tone:p.tone,children:p.stateLabel})]}),(0,fe.jsx)("span",{className:"u07-row-sub",children:p.summary}),(0,fe.jsxs)("span",{className:"u07-row-meta",children:[p.provider," · ",p.modelId," · ",p.traits.join(" / ")]})]}),(0,fe.jsx)("span",{className:"u07-row-side",children:y?(0,fe.jsx)(je,{tone:"accent",icon:(0,fe.jsx)(Ce,{size:12,"aria-hidden":"true"}),children:"当前示例选择"}):(0,fe.jsx)(ze,{size:16,"aria-hidden":"true"})})]},p.id)})}),(0,fe.jsx)(Ge,{tone:"info",children:"选择只影响本页展示：不写配置、不调用 SDK、不请求模型。正式接入时由服务端校验当前空间与能力，当前能力不足须明确说明替代项。"})]})]}),(0,fe.jsxs)("aside",{className:"u07-pane u07-inspector","aria-label":"所选模型服务详情",children:[u?(0,fe.jsxs)(fe.Fragment,{children:[(0,fe.jsxs)("div",{className:"u07-pane-head",children:[(0,fe.jsxs)("div",{className:"u07-pane-copy",children:[(0,fe.jsx)("h3",{className:"u07-pane-title",children:"服务详情"}),(0,fe.jsx)("p",{className:"u07-pane-desc",children:"展示当前分类下所选的示例卡片，不代表真实可用模型。"})]}),(0,fe.jsx)(je,{tone:"muted",children:"仅示例"})]}),(0,fe.jsxs)("div",{className:"u07-ins-block","data-ui07-model-detail":u.id,children:[(0,fe.jsx)(Me,{label:"能力分类",children:r.label}),(0,fe.jsx)(Me,{label:"服务名称",children:u.name}),(0,fe.jsx)(Me,{label:"提供方",children:u.provider}),(0,fe.jsx)(Me,{label:"模型 / 工具",children:u.modelId}),(0,fe.jsx)(Me,{label:"适用与特点",children:u.traits.join(" · ")}),(0,fe.jsx)(Me,{label:"当前状态",children:u.stateLabel})]}),(0,fe.jsx)(Ge,{tone:"accent",children:u.constraint}),(0,fe.jsxs)(Ge,{tone:"info",children:["分类说明：",r.description]})]}):(0,fe.jsx)(Ge,{tone:"warn",children:"此分类暂无示例服务；未配置时不会自动切换到其他模型。"}),(0,fe.jsx)(Tt,{state:"unsaved-preview",children:"当前选择只保留在本页内存，未保存配置、未调用 SDK、未发起模型请求。"}),(0,fe.jsxs)("div",{className:"u07-row-inline",children:[(0,fe.jsx)("span",{className:"u07-tag-note","aria-hidden":"true",children:(0,fe.jsx)(ke,{size:13})}),(0,fe.jsxs)("span",{className:"u07-tag-note",children:["示例选择：",i.text," / ",i.image," / ",i.audio]})]})]})]})]})}var ul=require("react");var be=require("react/jsx-runtime"),V0={"file-access":ft,"run-command":ro,"plugin-permission":bt,"network-access":Wa};function sm({appearance:e,notify:a}){let[t,n]=(0,ul.useState)(()=>qr()),[i,o]=(0,ul.useState)(Mt[0]?.id??""),r=qr(),l=Vf(Mt,t),u=Mt.some(b=>(t[b.id]??b.defaultLevel)!==r[b.id]),s=Mt.find(b=>b.id===i)??Mt[0],d=t[s.id]??s.defaultLevel;function p(b,h){if(o(b.id),(t[b.id]??b.defaultLevel)===h){a(`UI 预览：「${b.name}」已经是「${$o(h)}」，未修改任何真实授权。`);return}n(z=>Wf(z,Mt,b.id,h)),a(`UI 预览：已把「${b.name}」的示例规则切为「${$o(h)}」；仅界面状态变化，未修改真实权限、DSH 配置或审批记录。`)}function y(){n(qr()),a("UI 预览：已把权限规则还原为默认示例值；未修改任何真实授权或配置。")}return(0,be.jsxs)(Dt,{page:"permissions",appearance:e,children:[(0,be.jsx)(At,{eyebrow:"工具执行授权 · 仅界面示例",title:"执行权限规则（示例）",text:"这里管理本地工具的执行授权；文案和商品送审请前往「待我审核」，业务审核不代替工具权限。所有切换只改变界面示例，不修改真实授权。",children:(0,be.jsxs)(je,{tone:u?"warn":"muted",children:[u?"有未保存修改":"示例规则"," · 询问 ",l.ask," / 允许 ",l.allow," / 禁止 ",l.block]})}),(0,be.jsxs)("div",{className:"u07-layout",children:[(0,be.jsxs)("section",{className:"u07-pane","aria-label":"权限规则列表",children:[(0,be.jsxs)("div",{className:"u07-pane-head",children:[(0,be.jsxs)("div",{className:"u07-pane-copy",children:[(0,be.jsx)("h3",{className:"u07-pane-title",children:"工具执行规则"}),(0,be.jsxs)("p",{className:"u07-pane-desc",children:["共 ",l.total," 条示例规则。选择某一档位后立即在本页显示，不会写入真实配置。"]})]}),(0,be.jsxs)("button",{type:"button",className:"u07-btn u07-btn-soft",onClick:y,children:[(0,be.jsx)(Ee,{size:14,"aria-hidden":"true"}),(0,be.jsx)("span",{children:"恢复默认示例"})]})]}),(0,be.jsx)("div",{className:"u07-rule-list",children:Mt.map(b=>{let h=t[b.id]??b.defaultLevel,z=b.id===s.id,N=V0[b.id]??He;return(0,be.jsxs)("div",{className:`u07-rule-card ${z?"is-selected":""}`,"data-ui07-rule":b.id,"data-ui07-rule-level":h,children:[(0,be.jsxs)("button",{type:"button",className:"u07-rule-head","aria-pressed":z,onClick:()=>o(b.id),children:[(0,be.jsx)("span",{className:"u07-row-glyph","aria-hidden":"true",children:(0,be.jsx)(N,{size:17})}),(0,be.jsxs)("span",{className:"u07-row-copy",children:[(0,be.jsx)("span",{className:"u07-row-title",children:b.name}),(0,be.jsx)("span",{className:"u07-row-sub",children:b.summary})]}),(0,be.jsxs)("span",{className:"u07-row-side",children:[(0,be.jsx)("span",{"data-ui07-level-label":b.id,children:(0,be.jsx)(je,{tone:sl(h),children:$o(h)})}),(0,be.jsx)(ze,{size:16,"aria-hidden":"true"})]})]}),(0,be.jsxs)("div",{className:"u07-rule-control",children:[(0,be.jsx)(Ho,{label:`${b.name}的示例权限规则`,name:`permission-${b.id}`,value:h,options:al,onChange:x=>p(b,x)}),(0,be.jsx)("span",{className:"u07-field-hint",children:rl(h)})]})]},b.id)})}),(0,be.jsx)(Ge,{tone:"info",children:"审批方式说明：这里只演示工具调用前的授权档位。真实接入时由服务端与 DSH 权限审批校验；业务成果的退回与通过仍属于「待我审核」。"})]}),(0,be.jsxs)("aside",{className:"u07-pane u07-inspector","aria-label":"所选权限规则详情",children:[(0,be.jsxs)("div",{className:"u07-pane-head",children:[(0,be.jsxs)("div",{className:"u07-pane-copy",children:[(0,be.jsx)("h3",{className:"u07-pane-title",children:"规则详情"}),(0,be.jsx)("p",{className:"u07-pane-desc",children:"说明当前选中规则的用途、当前档位与影响范围。"})]}),(0,be.jsx)(je,{tone:"muted",children:"示例"})]}),(0,be.jsxs)("div",{className:"u07-ins-block","data-ui07-rule-detail":s.id,children:[(0,be.jsx)(Me,{label:"规则名称",children:s.name}),(0,be.jsx)(Me,{label:"当前档位",children:(0,be.jsx)(je,{tone:sl(d),children:$o(d)})}),(0,be.jsx)(Me,{label:"说明",children:s.detail}),(0,be.jsx)(Me,{label:"影响范围",children:s.impact}),(0,be.jsx)(Me,{label:"适用空间",children:"当前独立工作台 · 示例"})]}),(0,be.jsxs)("div",{className:"u07-option-notes",children:[(0,be.jsx)("h4",{className:"u07-sub-title",children:"档位说明"}),(0,be.jsx)("ul",{className:"u07-plain-list",children:al.map(b=>(0,be.jsxs)("li",{className:b.value===d?"is-current":"","data-ui07-option":b.value,children:[(0,be.jsx)("b",{children:b.label}),(0,be.jsx)("span",{children:b.hint})]},b.value))})]}),(0,be.jsx)(Tt,{state:"unsaved-preview",children:"当前规则只保存在本页内存；未保存、未下发，也未修改真实权限或审批记录。"}),(0,be.jsx)(Ge,{tone:"accent",children:rl(d)})]})]})]})}var Vr=require("react");var k=require("react/jsx-runtime"),j0={local:ft,shared:Ft,market:et},K0=[{key:"source",label:"01 选择来源"},{key:"review",label:"02 核对兼容性与权限"},{key:"result",label:"03 确认结果"}];function X0(e){return e==="source"?0:e==="review"||e==="blocked"?1:e==="result"?2:0}function Q0({state:e,packages:a,onChooseSource:t,onBack:n,onConfirmedChange:i,onConfirm:o,onDone:r}){if(e.stage==="idle")return null;let l=Zf(e,a),u=X0(e.stage);return(0,k.jsxs)("div",{className:"u07-install","data-ui07-install-stage":e.stage,children:[(0,k.jsxs)("div",{className:"u07-pane-head",children:[(0,k.jsxs)("div",{className:"u07-pane-copy",children:[(0,k.jsx)("h3",{className:"u07-pane-title",children:"安装插件（仅预览流程）"}),(0,k.jsx)("p",{className:"u07-pane-desc",children:"先核对来源、兼容性与申请权限，再决定是否安装；此流程不会真的安装任何东西。"})]}),(0,k.jsx)(je,{tone:"muted",children:"不执行安装"})]}),(0,k.jsx)("ol",{className:"u07-steps","aria-label":"安装预览步骤",children:K0.map((s,d)=>(0,k.jsxs)("li",{className:"u07-step","data-active":d===u,"data-done":d<u,children:[d<u?(0,k.jsx)(Ce,{size:12,"aria-hidden":"true"}):(0,k.jsx)("span",{className:"u07-step-index","aria-hidden":"true",children:d+1}),(0,k.jsx)("span",{children:s.label})]},s.key))}),e.stage==="source"?(0,k.jsxs)(k.Fragment,{children:[(0,k.jsx)(Ge,{tone:"accent",children:"选择一份示例插件包以查看核对流程；不会读取本地文件、下载插件或执行包内脚本。"}),(0,k.jsx)("div",{className:"u07-package-list",role:"group","aria-label":"选择示例插件包",children:a.map(s=>{let d=j0[s.sourceKind];return(0,k.jsxs)("button",{type:"button",className:"u07-row u07-package-row","data-ui07-package":s.id,onClick:()=>t(s.id),children:[(0,k.jsx)("span",{className:"u07-row-glyph","aria-hidden":"true",children:(0,k.jsx)(d,{size:17})}),(0,k.jsxs)("span",{className:"u07-row-copy",children:[(0,k.jsxs)("span",{className:"u07-row-title-line",children:[(0,k.jsx)("span",{className:"u07-row-title",children:s.name}),(0,k.jsx)(je,{tone:s.compatible?"neutral":"danger",children:s.compatible?"示例包":"不兼容示例"})]}),(0,k.jsxs)("span",{className:"u07-row-sub",children:[Uo[s.sourceKind]," · ",s.sourceLabel," · ",s.version]}),(0,k.jsx)("span",{className:"u07-row-meta",children:s.permissions.join(" / ")})]}),(0,k.jsx)("span",{className:"u07-row-side",children:(0,k.jsx)(ze,{size:16,"aria-hidden":"true"})})]},s.id)})}),(0,k.jsx)("div",{className:"u07-action-row",children:(0,k.jsxs)("button",{type:"button",className:"u07-btn u07-btn-soft",onClick:r,children:[(0,k.jsx)(We,{size:14,"aria-hidden":"true"}),(0,k.jsx)("span",{children:"取消安装"})]})})]}):null,l&&e.stage==="review"?(0,k.jsxs)(k.Fragment,{children:[(0,k.jsxs)("div",{className:"u07-ins-block",children:[(0,k.jsx)(Me,{label:"插件名称",children:l.name}),(0,k.jsxs)(Me,{label:"来源",children:[l.sourceLabel,"（",Uo[l.sourceKind],"）"]}),(0,k.jsx)(Me,{label:"版本",children:l.version}),(0,k.jsx)(Me,{label:"兼容性",children:l.compatibility}),(0,k.jsx)(Me,{label:"申请权限",children:(0,k.jsx)("span",{className:"u07-chip-row",children:l.permissions.map(s=>(0,k.jsx)("span",{className:"u07-chip",children:s},s))})}),(0,k.jsx)(Me,{label:"作用范围",children:l.scopeNote})]}),(0,k.jsx)(Ge,{tone:"ok",children:"示例核对结果已通过：来源与版本信息为界面占位，未真正读取插件包、未验证签名或包内代码。"}),(0,k.jsxs)("label",{className:"u07-check",children:[(0,k.jsx)("input",{type:"checkbox",checked:e.confirmed,onChange:s=>i(s.target.checked),"data-ui07-install-confirm":"true"}),(0,k.jsx)("span",{children:"我已知晓这是离线预览，并已核对来源、版本与申请权限（不会真的安装）。"})]}),(0,k.jsxs)("div",{className:"u07-action-row",children:[(0,k.jsxs)("button",{type:"button",className:"u07-btn u07-btn-primary","data-ui07-install-confirm-button":"true",disabled:!e.confirmed,onClick:o,children:[(0,k.jsx)(et,{size:15,"aria-hidden":"true"}),(0,k.jsx)("span",{children:"确认安装（预览）"})]}),(0,k.jsxs)("button",{type:"button",className:"u07-btn u07-btn-soft",onClick:n,children:[(0,k.jsx)(Ee,{size:14,"aria-hidden":"true"}),(0,k.jsx)("span",{children:"返回选择来源"})]}),(0,k.jsxs)("button",{type:"button",className:"u07-btn u07-btn-ghost",onClick:r,children:[(0,k.jsx)(We,{size:14,"aria-hidden":"true"}),(0,k.jsx)("span",{children:"取消安装"})]})]}),(0,k.jsx)(Ge,{tone:"info",children:"勾选与确认只是流程演示：不会安装、启用或写入任何插件，也不会修改任何配置文件。"})]}):null,l&&e.stage==="blocked"?(0,k.jsxs)(k.Fragment,{children:[(0,k.jsxs)("div",{className:"u07-ins-block",children:[(0,k.jsx)(Me,{label:"插件名称",children:l.name}),(0,k.jsxs)(Me,{label:"来源",children:[l.sourceLabel,"（",Uo[l.sourceKind],"）"]}),(0,k.jsx)(Me,{label:"版本",children:l.version}),(0,k.jsx)(Me,{label:"申请权限",children:(0,k.jsx)("span",{className:"u07-chip-row",children:l.permissions.map(s=>(0,k.jsx)("span",{className:"u07-chip",children:s},s))})})]}),(0,k.jsxs)(Ge,{tone:"danger",icon:(0,k.jsx)(pt,{size:14,"aria-hidden":"true"}),children:[(0,k.jsx)("b",{children:"兼容性检查未通过（示例），已阻断安装："}),(0,k.jsx)("ul",{className:"u07-issues",children:l.issues.map(s=>(0,k.jsx)("li",{children:s},s))})]}),(0,k.jsxs)("div",{className:"u07-action-row",children:[(0,k.jsxs)("button",{type:"button",className:"u07-btn u07-btn-primary",onClick:n,children:[(0,k.jsx)(Ee,{size:14,"aria-hidden":"true"}),(0,k.jsx)("span",{children:"重新选择来源"})]}),(0,k.jsxs)("button",{type:"button",className:"u07-btn u07-btn-soft",onClick:r,children:[(0,k.jsx)(We,{size:14,"aria-hidden":"true"}),(0,k.jsx)("span",{children:"取消安装"})]})]}),(0,k.jsx)(Ge,{tone:"info",children:"检查失败只影响这一个示例插件：没有安装或修改任何插件，也没有修改其他插件的状态。"})]}):null,l&&e.stage==="result"?(0,k.jsxs)(k.Fragment,{children:[(0,k.jsxs)(Ge,{tone:"ok",icon:(0,k.jsx)(Ce,{size:14,"aria-hidden":"true"}),children:[(0,k.jsx)("b",{children:"安装未执行 · 离线预览："}),"界面只完成了流程演示，没有安装该插件，也没有写入插件目录或配置文件。"]}),(0,k.jsxs)("div",{className:"u07-ins-block",children:[(0,k.jsx)(Me,{label:"插件名称",children:l.name}),(0,k.jsxs)(Me,{label:"来源",children:[l.sourceLabel,"（",Uo[l.sourceKind],"）"]}),(0,k.jsx)(Me,{label:"版本",children:l.version}),(0,k.jsx)(Me,{label:"申请权限",children:(0,k.jsx)("span",{className:"u07-chip-row",children:l.permissions.map(s=>(0,k.jsx)("span",{className:"u07-chip",children:s},s))})})]}),(0,k.jsxs)("ul",{className:"u07-flow-summary",children:[(0,k.jsxs)("li",{children:[(0,k.jsx)(Ce,{size:14,"aria-hidden":"true"}),(0,k.jsx)("span",{children:"已选择示例来源并核对信息（未读取真实文件）"})]}),(0,k.jsxs)("li",{children:[(0,k.jsx)(Ce,{size:14,"aria-hidden":"true"}),(0,k.jsx)("span",{children:"已在界面确认权限清单（仅预览勾选）"})]}),(0,k.jsxs)("li",{children:[(0,k.jsx)(We,{size:14,"aria-hidden":"true"}),(0,k.jsx)("span",{children:"未写入插件目录、未修改配置、未调用安装接口"})]})]}),(0,k.jsxs)("div",{className:"u07-action-row",children:[(0,k.jsxs)("button",{type:"button",className:"u07-btn u07-btn-primary","data-ui07-install-done":"true",onClick:r,children:[(0,k.jsx)(Ce,{size:15,"aria-hidden":"true"}),(0,k.jsx)("span",{children:"完成，返回插件详情"})]}),(0,k.jsxs)("button",{type:"button",className:"u07-btn u07-btn-soft",onClick:n,children:[(0,k.jsx)(Ee,{size:14,"aria-hidden":"true"}),(0,k.jsx)("span",{children:"重新选择来源"})]})]}),(0,k.jsx)(Ge,{tone:"info",children:"插件列表未发生变化：没有安装、启用或卸载任何插件。真实安装需另行授权，并先完成来源、兼容性与权限校验。"})]}):null]})}function lm({appearance:e,notify:a}){let[t,n]=(0,Vr.useState)(tl),[i,o]=(0,Vr.useState)(tl[0]?.id??""),[r,l]=(0,Vr.useState)($r),u=t.find(x=>x.id===i)??t[0]??null,s=u?ll(u.status):null;function d(x){x===i&&r.stage==="idle"||(o(x),r.stage!=="idle"&&(l($r),a("UI 预览：已切换到其他插件详情并关闭安装预览流程；未安装或修改任何插件。")))}function p(){l(jf()),a("UI 预览：已打开安装流程（仅界面演示），不会读取本地文件、下载插件或执行安装。")}function y(x){let f=x.status==="enabled"?"disabled":"enabled";n(E=>Jf(E,x.id)),a(`UI 预览：已把插件「${x.name}」在界面上标记为「${f==="enabled"?"已启用":"已停用"}」；未启停真实插件，也未修改任何配置。`)}function b(x){let f=fn.find(T=>T.id===x),E=Xf(r,fn,x);if(!(!f||E===r)){if(l(E),E.stage==="blocked"){a(`UI 预览：示例插件包「${f.name}」未通过示例兼容性检查，已阻断安装流程；不会读取或安装该包。`);return}a(`UI 预览：已选择示例插件包「${f.name}」并展示核对结果（仅界面示例）；请核对来源、版本与权限，尚未安装。`)}}function h(x){l(f=>Qf(f,x))}function z(){let x=Yf(r,fn);if(x===r){a("UI 预览：请先勾选核对确认；确认之后也只会进入「安装未执行」结果页，不会真的安装插件。");return}l(x),a("UI 预览：安装流程已到结果页——安装未执行。未写入插件目录、未修改配置、未调用安装接口。")}function N(){l($r),a("UI 预览：已关闭安装预览流程；插件列表未发生变化，未安装或修改任何插件。")}return(0,k.jsxs)(Dt,{page:"plugins",appearance:e,children:[(0,k.jsx)(At,{eyebrow:"扩展管理 · 仅离线示例",title:"扩展工作台",text:"选择扩展查看来源、版本与申请权限，或走一遍安装预览流程。业务 UI 插件由工作台页面提供，不等于让用户安装的 DSH 插件；所有示例都不会真的安装或启停插件。",children:(0,k.jsxs)("button",{type:"button",className:"u07-btn u07-btn-primary","data-ui07-install-start":"true",onClick:p,children:[(0,k.jsx)(et,{size:15,"aria-hidden":"true"}),(0,k.jsx)("span",{children:"安装插件（预览）"})]})}),(0,k.jsxs)("div",{className:"u07-layout",children:[(0,k.jsxs)("section",{className:"u07-pane","aria-label":"插件列表",children:[(0,k.jsxs)("div",{className:"u07-pane-head",children:[(0,k.jsxs)("div",{className:"u07-pane-copy",children:[(0,k.jsx)("h3",{className:"u07-pane-title",children:"已登记的示例插件"}),(0,k.jsxs)("p",{className:"u07-pane-desc",children:["共 ",t.length," 个示例：",t.filter(x=>x.status==="enabled").length," 个启用、",t.filter(x=>x.status==="disabled").length," 个停用、",t.filter(x=>x.status==="available").length," 个可安装。状态只保存在本页内存。"]})]}),(0,k.jsx)(je,{tone:"muted",children:"未读取真实插件目录"})]}),(0,k.jsx)("div",{className:"u07-list",children:t.map(x=>{let f=x.id===u?.id,E=ll(x.status);return(0,k.jsxs)("button",{type:"button",className:`u07-row ${f?"is-selected":""}`,"aria-pressed":f,"data-ui07-plugin":x.id,"data-ui07-plugin-status":x.status,onClick:()=>d(x.id),children:[(0,k.jsx)("span",{className:"u07-row-glyph","aria-hidden":"true",children:(0,k.jsx)(bt,{size:17})}),(0,k.jsxs)("span",{className:"u07-row-copy",children:[(0,k.jsxs)("span",{className:"u07-row-title-line",children:[(0,k.jsx)("span",{className:"u07-row-title",children:x.name}),(0,k.jsx)(je,{tone:E.tone,children:E.label})]}),(0,k.jsx)("span",{className:"u07-row-sub",children:x.summary}),(0,k.jsxs)("span",{className:"u07-row-meta",children:["来源：",x.source," · 版本：",x.version]})]}),(0,k.jsx)("span",{className:"u07-row-side",children:(0,k.jsx)(ze,{size:16,"aria-hidden":"true"})})]},x.id)})}),(0,k.jsx)(Ge,{tone:"info",children:"安装前先检查来源、兼容性与权限，再由用户确认；安装失败只影响当前插件。本页不读取真实插件目录、不下载也不安装任何内容。"})]}),(0,k.jsxs)("aside",{className:"u07-pane u07-inspector","aria-label":r.stage==="idle"?"插件详情":"插件安装预览",children:[r.stage!=="idle"?(0,k.jsx)(Q0,{state:r,packages:fn,onChooseSource:b,onBack:()=>l(Kf()),onConfirmedChange:h,onConfirm:z,onDone:N}):u&&s?(0,k.jsxs)(k.Fragment,{children:[(0,k.jsxs)("div",{className:"u07-pane-head",children:[(0,k.jsxs)("div",{className:"u07-pane-copy",children:[(0,k.jsx)("h3",{className:"u07-pane-title",children:u.name}),(0,k.jsx)("p",{className:"u07-pane-desc",children:u.summary})]}),(0,k.jsx)(je,{tone:s.tone,children:s.label})]}),(0,k.jsxs)("div",{className:"u07-ins-block","data-ui07-plugin-detail":u.id,children:[(0,k.jsx)(Me,{label:"来源",children:u.source}),(0,k.jsx)(Me,{label:"版本",children:u.version}),(0,k.jsx)(Me,{label:"兼容性",children:u.compatibility}),(0,k.jsx)(Me,{label:"申请权限",children:(0,k.jsx)("span",{className:"u07-chip-row",children:u.permissions.map(x=>(0,k.jsx)("span",{className:"u07-chip",children:x},x))})}),(0,k.jsx)(Me,{label:"作用范围",children:u.scopeNote}),(0,k.jsx)(Me,{label:"插件类型",children:"业务 UI 扩展 · 示例"})]}),(0,k.jsxs)("div",{className:"u07-action-row",children:[u.status==="available"?(0,k.jsxs)("button",{type:"button",className:"u07-btn u07-btn-primary","data-ui07-plugin-install":u.id,onClick:p,children:[(0,k.jsx)(et,{size:15,"aria-hidden":"true"}),(0,k.jsx)("span",{children:"安装插件（预览）"})]}):(0,k.jsxs)("button",{type:"button",className:"u07-btn u07-btn-primary","data-ui07-plugin-toggle":u.id,onClick:()=>y(u),children:[(0,k.jsx)(no,{size:15,"aria-hidden":"true"}),(0,k.jsx)("span",{children:u.status==="enabled"?"停用插件（预览）":"启用插件（预览）"})]}),(0,k.jsxs)("button",{type:"button",className:"u07-btn u07-btn-soft",onClick:p,children:[(0,k.jsx)(et,{size:14,"aria-hidden":"true"}),(0,k.jsx)("span",{children:"走一遍安装预览"})]})]}),(0,k.jsx)(Ge,{tone:u.status==="available"?"accent":"info",children:u.status==="available"?"此插件尚未安装（示例）。安装前须核对来源、版本、兼容性与申请权限；点击只进入离线安装预览流程。":"启用 / 停用只改变本页示例状态；不会启停真实插件，也不会修改配置文件。"})]}):(0,k.jsx)(Ge,{tone:"warn",children:"暂无插件详情；未读取真实插件目录。"}),(0,k.jsx)(Tt,{state:"unsaved-preview",children:"插件状态只保留在本页内存；未读取真实插件、未保存配置，也未调用插件管理或安装接口。"}),(0,k.jsx)(Ge,{tone:"info",children:"业务 UI 插件 ≠ 让用户安装的 DSH 插件：本页全部为离线示例数据，真实安装另行授权。"})]})]})]})}var jr=require("react");var J=require("react/jsx-runtime");function dm({appearance:e,notify:a}){let[t,n]=(0,jr.useState)(rt),[i,o]=(0,jr.useState)(rt),[r,l]=(0,jr.useState)([]),u=!Hf(t,i);function s(h){n(z=>({...z,...h}))}function d(h){if(h==="theme"){a(`UI 预览：外观由外壳顶栏统一控制，本页只能读取 appearance.dark=${String(e.dark)}，不会直接改写全局主题或写入配置；请使用顶栏的明暗按钮切换。`);return}a(`UI 预览：炫光由外壳顶栏统一控制，本页只能读取 appearance.glow=${String(e.glow)}，不会直接改写外壳样式或写入配置；请使用顶栏的炫光按钮切换。`)}function p(){a("UI 预览：设置未保存——离线预览不写入本地存储、个人配置或服务端，当前修改只保留在本页内存，刷新即还原。")}function y(){n(rt),o(rt),l([]),a("UI 预览：已把本页表单还原为默认示例值；未写入任何真实配置。")}function b(){let h=$f(Uf);n(h.preferences),l(h.repaired),a(`UI 预览：已读取一份损坏示例（仅本地演示），${h.repaired.length} 项异常值已回退默认（${h.repaired.join("、")}）；未读取真实配置，也未写入任何存储。`)}return(0,J.jsxs)(Dt,{page:"settings",appearance:e,children:[(0,J.jsx)(At,{eyebrow:"全局偏好 · 仅当前预览",title:"工作台偏好",text:"调整界面显示方式。以下均为离线示例：修改只保留在本页内存，不读取也不写入个人配置。",children:(0,J.jsxs)(je,{tone:"muted",icon:(0,J.jsx)(An,{size:13,"aria-hidden":"true"}),children:["外壳外观：",e.dark?"深色":"浅色"," · 炫光",e.glow?"开启":"关闭"]})}),(0,J.jsxs)("div",{className:"u07-layout",children:[(0,J.jsxs)("section",{className:"u07-pane","aria-label":"偏好设置表单",children:[(0,J.jsxs)("div",{className:"u07-pane-head",children:[(0,J.jsxs)("div",{className:"u07-pane-copy",children:[(0,J.jsx)("h3",{className:"u07-pane-title",children:"外观与显示"}),(0,J.jsx)("p",{className:"u07-pane-desc",children:"外观来自外壳注入的只读 appearance；本页不直接改写全局主题。"})]}),(0,J.jsx)(je,{tone:"accent",children:"只读状态"})]}),(0,J.jsxs)("div",{className:"u07-status-grid",children:[(0,J.jsxs)("div",{className:"u07-status-card","data-ui07-appearance":"theme",children:[(0,J.jsx)("span",{className:"u07-status-icon","aria-hidden":"true",children:e.dark?(0,J.jsx)(an,{size:17}):(0,J.jsx)(Rn,{size:17})}),(0,J.jsxs)("div",{className:"u07-status-copy",children:[(0,J.jsx)("small",{children:"明暗主题"}),(0,J.jsx)("b",{"data-ui07-current-theme":e.dark?"dark":"light",children:e.dark?"深色":"浅色"}),(0,J.jsxs)("p",{children:["当前外壳为",e.dark?"深色":"浅色","模式，页面颜色随语义令牌自动切换。"]})]}),(0,J.jsxs)("button",{type:"button",className:"u07-btn u07-btn-soft",onClick:()=>d("theme"),children:[(0,J.jsx)(an,{size:14,"aria-hidden":"true"}),(0,J.jsx)("span",{children:"如何切换明暗"})]})]}),(0,J.jsxs)("div",{className:"u07-status-card","data-ui07-appearance":"glow",children:[(0,J.jsx)("span",{className:`u07-status-icon ${e.glow?"is-on":""}`,"aria-hidden":"true",children:(0,J.jsx)(ye,{size:17})}),(0,J.jsxs)("div",{className:"u07-status-copy",children:[(0,J.jsx)("small",{children:"背景炫光"}),(0,J.jsx)("b",{"data-ui07-current-glow":e.glow?"on":"off",children:e.glow?"炫光开启":"炫光关闭"}),(0,J.jsx)("p",{children:"炫光只影响外壳背景，不改变文字对比；开关同样由外壳顶栏控制。"})]}),(0,J.jsxs)("button",{type:"button",className:"u07-btn u07-btn-soft",onClick:()=>d("glow"),children:[(0,J.jsx)(ye,{size:14,"aria-hidden":"true"}),(0,J.jsx)("span",{children:"如何切换炫光"})]})]})]}),(0,J.jsx)(Ge,{tone:"info",children:"主题与炫光不在此页写入：请使用外壳顶栏按钮切换，本页读取 appearance 并同步显示当前状态。"}),r.length>0?(0,J.jsxs)(Ge,{tone:"warn",icon:(0,J.jsx)(nt,{size:14,"aria-hidden":"true"}),children:[(0,J.jsx)("b",{children:"损坏示例已回退默认："}),r.join("、")," 为无法识别的示例值，已按安全默认值显示；不会影响任何真实配置或存储。"]}):null,(0,J.jsxs)("div",{className:"u07-form-grid",children:[(0,J.jsxs)("label",{className:"u07-field","data-ui07-field":"language",children:[(0,J.jsx)("span",{className:"u07-field-label",children:"界面语言"}),(0,J.jsx)("select",{className:"u07-select",value:t.language,onChange:h=>s({language:h.target.value}),children:Wn.language.map(h=>(0,J.jsx)("option",{value:h.value,children:h.label},h.value))}),(0,J.jsx)("span",{className:"u07-field-hint",children:"只记录本页示例值，不会切换真实语言包。"})]}),(0,J.jsxs)("div",{className:"u07-field","data-ui07-field":"density",children:[(0,J.jsx)("span",{className:"u07-field-label",children:"界面密度"}),(0,J.jsx)(Ho,{label:"界面密度（仅预览）",name:"density",value:t.density,options:Wn.density,onChange:h=>s({density:h})}),(0,J.jsx)("span",{className:"u07-field-hint",children:"示例字段，不会压缩或改变外壳布局。"})]}),(0,J.jsxs)("div",{className:"u07-field","data-ui07-field":"fontScale",children:[(0,J.jsx)("span",{className:"u07-field-label",children:"字号"}),(0,J.jsx)(Ho,{label:"字号（仅预览）",name:"fontScale",value:t.fontScale,options:Wn.fontScale,onChange:h=>s({fontScale:h})}),(0,J.jsx)("span",{className:"u07-field-hint",children:"示例字段；真实文本缩放由浏览器与系统设置决定。"})]})]}),(0,J.jsxs)("div",{className:"u07-toggle-list",children:[(0,J.jsx)(Go,{name:"reduceMotion",label:"减少动态效果（示例）",description:"仅记录本页示例偏好；真实环境由系统或外壳的无障碍设置控制。",checked:t.reduceMotion,onChange:h=>s({reduceMotion:h})}),(0,J.jsx)(Go,{name:"keepDraft",label:"切换页面时保留草稿（示例）",description:"外壳当前已保留各页草稿；这里只是偏好展示，不会改变真实行为。",checked:t.keepDraft,onChange:h=>s({keepDraft:h})})]})]}),(0,J.jsxs)("aside",{className:"u07-pane u07-inspector","aria-label":"偏好摘要与保存说明",children:[(0,J.jsxs)("div",{className:"u07-pane-head",children:[(0,J.jsxs)("div",{className:"u07-pane-copy",children:[(0,J.jsx)("h3",{className:"u07-pane-title",children:"当前偏好摘要"}),(0,J.jsx)("p",{className:"u07-pane-desc",children:"摘要随本页表单即时变化；这不是已生效或已保存的配置。"})]}),(0,J.jsx)(je,{tone:u?"warn":"muted",children:u?"有未保存修改":"未保存 · 仅预览"})]}),(0,J.jsxs)("div",{className:"u07-ins-block","data-ui07-prefs-summary":"true",children:[(0,J.jsx)(Me,{label:"界面语言",children:_r(Wn.language,t.language)}),(0,J.jsx)(Me,{label:"界面密度",children:_r(Wn.density,t.density)}),(0,J.jsx)(Me,{label:"字号",children:_r(Wn.fontScale,t.fontScale)}),(0,J.jsx)(Me,{label:"减少动态效果",children:t.reduceMotion?"开启（示例）":"关闭（示例）"}),(0,J.jsx)(Me,{label:"切页保留草稿",children:t.keepDraft?"开启（示例）":"关闭（示例）"})]}),(0,J.jsxs)("div",{className:"u07-action-row",children:[(0,J.jsxs)("button",{type:"button",className:"u07-btn u07-btn-primary","data-ui07-save":"true",onClick:p,children:[(0,J.jsx)(zn,{size:15,"aria-hidden":"true"}),(0,J.jsx)("span",{children:"保存偏好（预览）"})]}),(0,J.jsxs)("button",{type:"button",className:"u07-btn u07-btn-soft",onClick:y,children:[(0,J.jsx)(Ee,{size:15,"aria-hidden":"true"}),(0,J.jsx)("span",{children:"恢复默认示例"})]})]}),(0,J.jsx)(Tt,{state:"unsaved-preview",children:"保存状态：未保存 · 离线预览不写存储，点击保存只会给出说明。"}),(0,J.jsxs)("button",{type:"button",className:"u07-btn u07-btn-ghost u07-btn-left",onClick:b,children:[(0,J.jsx)(nt,{size:14,"aria-hidden":"true"}),(0,J.jsx)("span",{children:"读取损坏示例（本地演示）"})]}),(0,J.jsx)(Ge,{tone:"info",children:"数据说明：外观状态来自 SuperPageProps.appearance；示例偏好不读取浏览器存储、个人配置或服务端。"})]})]})]})}var um=Ka({pageId:"settings",component:dm},{pageId:"models",component:rm},{pageId:"permissions",component:sm},{pageId:"plugins",component:lm},{pageId:"automations",component:im});var cl={ui02:{default:Gc},ui03:{default:Zc},ui04:{default:Lp},ui05:{default:ef},ui06:{default:Ff},ui07:{default:um}},Yk=or(cl);var Xr=20;function cm(){let e=on.spaces.map((a,t)=>({...a,mounted:!0,runningTasks:t===0?1:0,failOnce:!1,failure:null}));return{spaces:e,activeId:e[0].id,pendingSwitchTo:null,pendingUnmountId:null,nextNumber:1}}function pm(e,a){let t=e.trim();return t.length===0?"请输入空间名称。":t.length>Xr?`空间名称最多 ${Xr} 个字符。`:/[\u0000-\u001f\u007f]/u.test(t)?"空间名称不能包含控制字符。":a.some(n=>n.label===t)?"已有同名示例空间，请换一个名称。":null}function Qr(e){return e.spaces.find(a=>a.id===e.activeId)??e.spaces[0]}function zt(e,a){return e.spaces.find(t=>t.id===a)}function mn(e,a){let t=zt(e,a);return t===void 0||!t.mounted?"这个空间已经解除挂载。":e.spaces.filter(n=>n.mounted).length<=1?"至少保留一个已挂载的示例空间；当前工作台不能没有活动空间。":null}function Kr(e,a,t){let n=!1,i=e.spaces.map(o=>{if(o.id!==a)return o;let r=t(o);return r!==o&&(n=!0),r});return n?{...e,spaces:i}:e}function Y0(e,a){let t=e.spaces.filter(n=>n.mounted&&n.id!==a);return(t.find(n=>n.state==="ready")??t[0])?.id??null}function pl(e,a){switch(a.type){case"REQUEST_SWITCH":{let t=zt(e,a.to);return t===void 0||t.id===e.activeId||!t.mounted?e:Qr(e).runningTasks>0?{...e,pendingSwitchTo:a.to,pendingUnmountId:null}:{...e,activeId:t.id,pendingSwitchTo:null,pendingUnmountId:null}}case"CANCEL_SWITCH":return e.pendingSwitchTo===null?e:{...e,pendingSwitchTo:null};case"SWITCH_NOW":{let t=zt(e,a.to);return t===void 0||t.id===e.activeId||!t.mounted?e:{...e,activeId:t.id,pendingSwitchTo:null,pendingUnmountId:null}}case"ADD_SPACE":{let t=e.nextNumber,n=`sample-preview-${t}`;for(;e.spaces.some(o=>o.id===n);)t+=1,n=`sample-preview-${t}`;let i={id:n,label:a.label.trim(),state:"starting",sample:!0,mounted:!0,runningTasks:0,failOnce:a.failFirst,failure:null};return{spaces:[...e.spaces,i],activeId:n,pendingSwitchTo:null,pendingUnmountId:null,nextNumber:t+1}}case"START_BEGIN":return Kr(e,a.id,t=>!t.mounted||t.state!=="error"?t:{...t,state:"starting",failure:null});case"START_RESULT":return Kr(e,a.id,t=>t.state!=="starting"||!t.mounted?t:a.ok?{...t,state:"ready",failure:null,failOnce:!1}:{...t,state:"error",failOnce:!1,failure:"示例启动失败：未创建真实实例，也没有留下未关闭进程。可重试。"});case"MOUNT_SPACE":{if(e.pendingUnmountId!==null)return e;let t=zt(e,a.id);return t===void 0||t.mounted?e:{...Kr(e,a.id,n=>({...n,mounted:!0,state:"starting",runningTasks:0,failure:null})),activeId:a.id,pendingSwitchTo:null}}case"REQUEST_UNMOUNT":return mn(e,a.id)!==null?e:{...e,pendingUnmountId:a.id,pendingSwitchTo:null};case"CANCEL_UNMOUNT":return e.pendingUnmountId===null?e:{...e,pendingUnmountId:null};case"CONFIRM_UNMOUNT":{let t=e.pendingUnmountId;if(t===null||mn(e,t)!==null)return e;let n={...Kr(e,t,o=>({...o,mounted:!1,state:"stopped",runningTasks:0,failure:null})),pendingUnmountId:null};if(e.activeId!==t)return n;let i=Y0(n,t);return i===null?n:{...n,activeId:i}}default:return e}}var c=require("react/jsx-runtime"),eg={home:Zt,chat:ua,agents:yn,tools:da,projects:oa,memory:La,knowledge:Ga,settings:ni},ml={index:da,control:ei,space:ye,group:at,team:ja,roles:Bt,architecture:ei,projects:oa,tasks:mt,review:Bt,chat:ua,memory:La,scope:ii,proposals:mt,graph:La,knowledge:Ga,corpus:Ga,styles:Ta,manuals:Ga,shelf:Ga,persona:yn,archive:ja,"product-hub":da,position:ii,titles:Ta,"video-script":Et,"live-script":Et,xiaohongshu:Ta,"wechat-article":Ta,panels:da,"product-images":Mn,posters:Mn,"poster-remake":Mn,"detail-page":Et,moments:ua,voice:lo,"digital-human":ct,extension:bt,settings:ni,models:yn,permissions:He,plugins:bt,automations:mt};function gl(e){return ar.find(a=>a.id===e)}var hl=class extends xe.Component{state={failed:!1};static getDerivedStateFromError(){return{failed:!0}}componentDidCatch(){}render(){return this.state.failed?(0,c.jsxs)("div",{className:"swb-placeholder","data-swb-view-error":!0,children:[(0,c.jsx)("span",{className:"swb-eyebrow",children:"预览边界"}),(0,c.jsx)("div",{className:"swb-placeholder-icon",children:(0,c.jsx)(Ra,{size:28,strokeWidth:1.6})}),(0,c.jsx)("h2",{children:this.props.label}),(0,c.jsx)("p",{children:"这个页面组件在离线预览中运行失败，外壳与导航仍然可用。"}),(0,c.jsxs)("div",{className:"swb-empty",children:[(0,c.jsx)("b",{children:"页面视图运行失败"}),(0,c.jsx)("p",{children:"没有发起真实任务或写入；请页面负责人在自己的预览中排查该组件。"}),(0,c.jsxs)("button",{type:"button",className:"swb-button swb-button-primary",onClick:this.props.onIndex,children:[(0,c.jsx)(da,{size:17})," 查看页面去向"]})]})]}):this.props.children}};function xl(){let e=Xu(),a=uo(),{dark:t,setMode:n}=tc(),i=nc(e.search)??"control",o=co(i),r=(0,xe.useMemo)(()=>or(cl),[]),l=r.byPageId.size,[u,s]=(0,xe.useState)(o.group),[d,p]=(0,xe.useState)(()=>rc(o.group)),[y,b]=(0,xe.useState)(211),[h,z]=(0,xe.useState)(!1),[N,x]=(0,xe.useState)(!1),[f,E]=(0,xe.useState)(!0),[T,I]=(0,xe.useState)(!1),[H,pe]=(0,xe.useReducer)(pl,void 0,cm),[Te,L]=(0,xe.useState)(!1),[P,A]=(0,xe.useState)(""),[Y,he]=(0,xe.useState)(!1),[C,de]=(0,xe.useState)(null),[j,Ne]=(0,xe.useState)(!1),[q,G]=(0,xe.useState)(!1),[De,ea]=(0,xe.useState)(on.workspaces[0].ref),[Xt,Da]=(0,xe.useState)({}),[re,F]=(0,xe.useState)("当前为离线布局预览：仅界面示例，不连接执行服务、不创建会话。"),[Ae,gn]=(0,xe.useState)([i]),[Yr,Zr]=(0,xe.useState)(null),Vn=(0,xe.useRef)(null),kl=(0,xe.useRef)(null),Il=(0,xe.useRef)(null),Ll=(0,xe.useRef)(null),Jr=(0,xe.useRef)(new Map),Vo=(0,xe.useRef)(null),Cl=(0,xe.useRef)(H.activeId),Ye=Qr(H),lt=Ye.id;Cl.current=lt;let hn=ir(Ye.state),jn=H.pendingSwitchTo===null?null:zt(H,H.pendingSwitchTo)??null,Rt=H.pendingUnmountId===null?null:zt(H,H.pendingUnmountId)??null,es=Rt===null?null:mn(H,Rt.id),Sl=on.workspaces.filter(v=>v.spaceId===lt),jo=Sl.find(v=>v.ref===De)??null,Ti=Xt[lt]??"",Qt=gl(u),as=tr(u),ts=`${lt}::${De}`,Nl=v=>`${ts}::${v}`;(0,xe.useEffect)(()=>{gn(v=>v.includes(i)?v:[...v,i])},[i]),(0,xe.useEffect)(()=>{s(o.group)},[o.group]),(0,xe.useLayoutEffect)(()=>{let v=Il.current;v&&(v.scrollTop=Jr.current.get(Nl(i))??0)},[i,ts]),(0,xe.useEffect)(()=>{if(!T)return;function v(ve){Vn.current?.contains(ve.target)||I(!1)}function X(ve){ve.key==="Escape"&&(I(!1),kl.current?.focus())}return document.addEventListener("pointerdown",v),document.addEventListener("keydown",X),()=>{document.removeEventListener("pointerdown",v),document.removeEventListener("keydown",X)}},[T]);let Pl=H.spaces.filter(v=>v.state==="starting"&&v.mounted).map(v=>`${v.id}:${v.failOnce?"fail-once":"ok"}`).join("|");(0,xe.useEffect)(()=>{if(Pl.length===0)return;let v=H.spaces.filter(X=>X.state==="starting"&&X.mounted).map(X=>window.setTimeout(()=>{let ve=!X.failOnce;pe({type:"START_RESULT",id:X.id,ok:ve}),X.id===Cl.current&&F(ve?`示例空间「${X.label}」已就绪（界面演示）：空工作区、无历史会话、无草稿；未启动真实实例。`:`示例空间「${X.label}」启动失败（界面演示）：未创建真实实例，可重新尝试启动。`)},560));return()=>{for(let X of v)window.clearTimeout(X)}},[Pl]),(0,xe.useEffect)(()=>{if(jn===null&&Rt===null)return;function v(X){X.key==="Escape"&&pe(jn!==null?{type:"CANCEL_SWITCH"}:{type:"CANCEL_UNMOUNT"})}return document.addEventListener("keydown",v),()=>document.removeEventListener("keydown",v)},[jn,Rt]);let hm=(0,xe.useCallback)(v=>F(v),[]),dt=(0,xe.useCallback)(v=>{let X=co(v);s(X.group),G(!1),I(!1),a({pathname:Bn,search:oi(v)},{replace:!0})},[a]);function zi(){gn([i]),Jr.current.clear(),G(!1)}function xm(v){if(I(!1),L(!1),v===lt)return;let X=zt(H,v);if(X!==void 0){if(!X.mounted){ea(""),Ne(!1),zi(),pe({type:"MOUNT_SPACE",id:v}),F(`正在重新挂载示例空间「${X.label}」：仅演示启动状态，不创建真实实例、不读取旧数据。`);return}if(Ye.runningTasks>0){pe({type:"REQUEST_SWITCH",to:v}),F(`当前空间有 ${Ye.runningTasks} 个任务运行中（示例）：请确认是否只切换界面视图；本预览不会停止、迁移或启动真实任务。`);return}Ml(v)}}function Ml(v){let X=zt(H,v);X===void 0||!X.mounted||(pe({type:"SWITCH_NOW",to:v}),ea(on.workspaces.find(ve=>ve.spaceId===v)?.ref??""),Ne(!1),zi(),F(`已切换到「${X.label}」（${ir(X.state).label}）：临时视图已切换，各空间草稿分开保存，不会带入上一空间内容。`))}function bm(){L(!0),A(""),he(!1),de(null)}function vm(v){v.preventDefault();let X=pm(P,H.spaces);if(X!==null){de(X);return}let ve=P.trim(),ut=`sample-preview-${H.nextNumber}`;pe({type:"ADD_SPACE",label:ve,failFirst:Y}),L(!1),I(!1),de(null),ea(""),Da(Za=>({...Za,[ut]:""})),Ne(!1),zi(),F(`正在准备示例空间「${ve}」（界面演示）：尚未创建真实实例；成功后仍为空工作区、无历史会话。`)}function wm(v){let X=zt(H,v);X===void 0||X.state!=="error"||(I(!1),pe({type:"START_BEGIN",id:v}),F(`正在重试启动示例空间「${X.label}」（界面演示）：未创建真实实例。`))}function ym(v){let X=mn(H,v);if(X!==null){F(X);return}I(!1),L(!1),pe({type:"REQUEST_UNMOUNT",id:v}),F("解除挂载前请确认：不会删除示例目录、历史或草稿，也不会执行真实运行实例的关闭操作。")}function km(){let v=Rt;if(v===null||mn(H,v.id)!==null)return;let X=v.id===lt,ve=pl(H,{type:"CONFIRM_UNMOUNT"});if(pe({type:"CONFIRM_UNMOUNT"}),X){let ut=Qr(ve);ea(on.workspaces.find(Za=>Za.spaceId===ut.id)?.ref??""),Ne(!1),zi(),F(`已解除挂载「${v.label}」（界面演示），仅为示例元数据变更；已切换到「${ut.label}」，各空间草稿未迁移。`)}else F(`已解除挂载「${v.label}」（界面演示）；未删除任何真实或示例数据。`)}function Im(v){if(v===De)return;ea(v),zi();let X=on.workspaces.find(ve=>ve.spaceId===lt&&ve.ref===v);F(X?`示例工作区已切换为「${X.label}」：不读取或写入真实文件，当前空间草稿保留。`:"已清除工作区选择：当前空间尚未选择工作区（示例），不会回落到个人目录。")}let Ko=(0,xe.useCallback)(v=>{Da(X=>{let ve=X[lt]??"",ut=typeof v=="function"?v(ve):v;return ut===ve?X:{...X,[lt]:ut}})},[lt]);function Lm(v){Ko(X=>{let ve=X.replace(/\s+$/,"");return ve?`${ve} @${v} `:`@${v} `}),Ne(!0),F(`已把 @${v} 填入共享草稿（未发送，不创建会话）。确认内容后可继续编辑。`)}function Cm(){if(!Ti.trim()){F("先写一条草稿也可以；目前尚未连接执行服务。");return}if(Ye.state!=="ready"){F("当前空间尚未启动（示例）：草稿保留在本地，未发送，也不会创建会话。");return}F("草稿仍停留在界面：尚未连接 SDK，不能显示已发送。")}let Dl=(0,xe.useCallback)(()=>Ne(!0),[]),Xo=(0,xe.useCallback)(()=>{Ne(!1),G(!1)},[]),Al=(0,xe.useCallback)(()=>G(!0),[]),Tl=(0,xe.useCallback)(()=>G(!1),[]);function Sm(v){let X=tr(v);if(v===u){if(d){p(!1);return}p(!0),X.length>0&&o.group!==v&&dt(X[0].id);return}s(v),p(!0),X.length>0&&o.group!==v&&dt(X[0].id)}function Nm(v){v.button===0&&(v.preventDefault(),Vo.current={pointerId:v.pointerId,startX:v.clientX,startWidth:y},v.currentTarget.setPointerCapture?.(v.pointerId),z(!0))}function Pm(v){let X=Vo.current;!X||X.pointerId!==v.pointerId||b(nr(X.startWidth+(v.clientX-X.startX)))}function zl(v){Vo.current&&(Vo.current=null,v.currentTarget.hasPointerCapture?.(v.pointerId)&&v.currentTarget.releasePointerCapture(v.pointerId),z(!1))}function Mm(v){if(v.key==="Enter"){v.preventDefault(),b(211);return}let X=oc(y,v.key);X!==null&&(v.preventDefault(),b(X))}function Dm(v){Jr.current.set(Nl(i),v.currentTarget.scrollTop)}let Am=(0,xe.useMemo)(()=>({open:j,expanded:q,openPanel:Dl,closePanel:Xo,expand:Al,restore:Tl}),[j,q,Dl,Xo,Al,Tl]),Tm={scope:{spaceId:Ye.id,spaceLabel:Ye.label,spaceState:Ye.state,workspaceRef:jo?.ref??null,workspaceLabel:jo?.label??null,sessionRef:null},appearance:{dark:t,glow:f},capabilities:ri,draft:Ti,setDraft:Ko,assistant:Am,notify:hm,overlayContainer:Yr,preview:!0};function zm(){return(0,c.jsxs)("div",{className:"swb-index","data-swb-view-count":xa.length,children:[(0,c.jsx)("div",{className:"swb-section-heading",children:(0,c.jsxs)("div",{children:[(0,c.jsx)("span",{className:"swb-eyebrow",children:"开发索引 · 仅预览可见"}),(0,c.jsxs)("p",{children:["共 ",xa.length," 个视图：",l>0?`${l} 个已挂载页面组件（仍为离线预览）`:"尚无页面组件接入","， 其余 ",xa.length-l," 个保持占位。占位只验证外壳与导航，不代表业务已完成。"]})]})}),r.issues.length>0&&(0,c.jsxs)("div",{className:"swb-registry-issues",role:"status",children:[(0,c.jsxs)("b",{children:["页面注册告警（",r.issues.length,"）"]}),(0,c.jsx)("ul",{children:r.issues.map(v=>(0,c.jsx)("li",{children:v},v))})]}),ar.map(v=>{let X=xa.filter(ve=>ve.group===v.id);return X.length===0?null:(0,c.jsxs)("section",{className:"swb-index-group","aria-label":`${v.label}视图`,children:[(0,c.jsxs)("h3",{children:[v.label,(0,c.jsxs)("small",{children:[v.description," · ",X.length]})]}),(0,c.jsx)("div",{className:"swb-index-grid",children:X.map(ve=>{let ut=ml[ve.id],Za=ps(ve,r),ns=ve.id==="index"?"开发索引":Za.kind==="registered"?"已挂载 · 离线预览":Za.kind==="missing-capabilities"?`缺少能力：${Za.missing.join("、")}`:"占位 · 待迁入";return(0,c.jsxs)("button",{type:"button",className:"swb-page-tile","data-page-id":ve.id,"data-super-page-status":Za.kind,"aria-current":ve.id===i?"page":void 0,onClick:()=>dt(ve.id),children:[(0,c.jsx)("span",{className:"swb-tile-icon",children:(0,c.jsx)(ut,{size:20,strokeWidth:1.7})}),(0,c.jsxs)("span",{className:"swb-tile-copy",children:[(0,c.jsx)("b",{children:ve.label}),(0,c.jsx)("small",{children:ve.description}),(0,c.jsx)("em",{className:`swb-tile-status swb-tile-${Za.kind}`,children:ns})]})]},ve.id)})})]},v.id)})]})}function Rm(v){let X=ml[v.id];return(0,c.jsxs)("div",{className:"swb-placeholder","data-swb-placeholder":v.id,children:[(0,c.jsxs)("span",{className:"swb-eyebrow",children:[gl(v.group).label," · 页面占位"]}),(0,c.jsx)("div",{className:"swb-placeholder-icon",children:(0,c.jsx)(X,{size:28,strokeWidth:1.6})}),(0,c.jsx)("h2",{children:"这一页的内容还没有迁入"}),(0,c.jsxs)("p",{children:[v.label," · ",v.description]}),(0,c.jsxs)("div",{className:"swb-empty",children:[(0,c.jsxs)("b",{children:[v.label," · 内容待接入"]}),(0,c.jsx)("p",{children:v.previewNotice}),(0,c.jsx)("p",{className:"swb-empty-note",children:"当前仅验证外壳与导航；页面 owner 可在自己的 register.tsx 中接入组件，接入前一直保留此占位。"}),(0,c.jsxs)("button",{type:"button",className:"swb-button swb-button-primary",onClick:()=>dt("index"),children:[(0,c.jsx)(da,{size:17})," 查看页面去向"]})]})]})}function Em(v){if(v==="index")return zm();let X=co(v),ve=ps(X,r);if(ve.kind==="placeholder")return Rm(X);if(ve.kind==="missing-capabilities")return(0,c.jsxs)("div",{className:"swb-placeholder","data-swb-missing-capabilities":X.id,children:[(0,c.jsx)("span",{className:"swb-eyebrow",children:"离线预览 · 缺少能力"}),(0,c.jsx)("div",{className:"swb-placeholder-icon",children:(0,c.jsx)(Ra,{size:28,strokeWidth:1.6})}),(0,c.jsx)("h2",{children:X.label}),(0,c.jsx)("p",{children:"这个视图需要当前预览环境没有授予的能力，因此不会渲染，也不会模拟成功。"}),(0,c.jsxs)("div",{className:"swb-empty",children:[(0,c.jsxs)("b",{children:["缺少能力：",ve.missing.join("、")]}),(0,c.jsx)("p",{children:X.previewNotice}),(0,c.jsxs)("button",{type:"button",className:"swb-button swb-button-primary",onClick:()=>dt("index"),children:[(0,c.jsx)(da,{size:17})," 查看页面去向"]})]})]});let Za=ve.registration.component,ns={...Tm,page:X,missingCapabilities:[]};return(0,c.jsx)(hl,{label:X.label,onIndex:()=>dt("index"),children:(0,c.jsx)(xe.Suspense,{fallback:(0,c.jsxs)("div",{className:"swb-view-loading",role:"status",children:["正在载入「",X.label,"」视图…"]}),children:(0,c.jsx)(Za,{...ns})})})}function Bm(){return(0,c.jsxs)("div",{className:"swb-workspace-picker",children:[(0,c.jsx)("label",{htmlFor:"swb-workspace-select",children:"工作区"}),(0,c.jsxs)("select",{id:"swb-workspace-select",value:jo?.ref??"",onChange:v=>Im(v.target.value),children:[(0,c.jsx)("option",{value:"",children:"尚未选择工作区"}),Sl.map(v=>(0,c.jsx)("option",{value:v.ref,children:v.label},v.ref))]}),(0,c.jsx)("small",{children:"仅改变示例范围，不读取或写入真实目录；与空间、项目分别命名。"})]})}function Om(){return(0,c.jsx)("aside",{className:`swb-assistant ${q?"swb-assistant-expanded":""}`,"aria-label":"AI 对话侧栏","data-swb-assistant-state":q?"expanded":"open",children:(0,c.jsxs)("div",{className:"swb-assistant-inner",children:[(0,c.jsxs)("div",{className:"swb-assistant-heading",children:[(0,c.jsxs)("div",{children:[(0,c.jsx)("span",{className:"swb-eyebrow",children:"全局助手 · 离线草稿"}),(0,c.jsx)("b",{children:"AI 对话"})]}),(0,c.jsxs)("div",{className:"swb-assistant-controls",children:[(0,c.jsx)("button",{type:"button",className:"swb-icon-button",onClick:()=>G(v=>!v),"aria-label":q?"还原助手宽度":"放大助手","aria-pressed":q,title:q?"还原到右侧栏":"放大助手面板",children:q?(0,c.jsx)(Jn,{size:17}):(0,c.jsx)(Zn,{size:17})}),(0,c.jsx)("button",{type:"button",className:"swb-icon-button",onClick:Xo,"aria-label":"关闭助手",title:"关闭助手",children:(0,c.jsx)(We,{size:17})})]})]}),(0,c.jsxs)("div",{className:"swb-assistant-context",children:[(0,c.jsxs)("span",{className:"swb-assistant-scope",children:[(0,c.jsx)("span",{className:`swb-status-dot swb-tone-${hn.tone}`,"aria-hidden":"true"}),Ye.label," · ",hn.label]}),(0,c.jsxs)("span",{className:"swb-assistant-scope",children:[(0,c.jsx)(oa,{size:13})," ",jo?.label??"尚未选择工作区"]})]}),Ye.state!=="ready"&&(0,c.jsxs)("div",{className:"swb-assistant-offline",role:"status",children:[(0,c.jsx)(ke,{size:15})," 当前空间「",hn.label,"」：只能保留本地草稿，不能开启或发送会话。"]}),(0,c.jsxs)("div",{className:"swb-assistant-empty",children:[(0,c.jsx)("span",{className:"swb-orb",children:(0,c.jsx)(ua,{size:23})}),(0,c.jsx)("b",{children:"没有历史会话"}),(0,c.jsx)("p",{children:"先把想法写在草稿里。主会话与右侧助手共用同一条草稿，切换页面、放大或还原都不会清空。"}),(0,c.jsx)("small",{children:"当前没有可用的发送端口，输入只保存在本页内存，刷新即清空。"})]}),(0,c.jsxs)("div",{className:"swb-compose",children:[(0,c.jsx)("textarea",{ref:Ll,value:Ti,onChange:v=>Ko(v.target.value),"aria-label":"助手草稿",placeholder:"交给总指挥，或 @ 指定岗位…（草稿不会发送）",rows:q?4:2}),(0,c.jsxs)("div",{className:"swb-compose-foot",children:[(0,c.jsx)("button",{type:"button",className:"swb-plus",onClick:()=>{Ko(v=>v.endsWith("@")?v:`${v}${v&&!/\s$/.test(v)?" ":""}@`),Ll.current?.focus()},"aria-label":"插入提及",title:"插入 @ 提及",children:(0,c.jsx)(qe,{size:17})}),(0,c.jsx)("span",{className:"swb-compose-hint",children:Ti?`${Ti.length} 字 · 草稿未发送`:"草稿只保存在本页"}),(0,c.jsx)("div",{className:"swb-toolbar-spacer"}),(0,c.jsx)("span",{className:"swb-compose-offline",children:"未连接 SDK"}),(0,c.jsx)("button",{type:"button",className:"swb-send",onClick:Cm,"aria-label":"发送（未接入）",title:"未连接发送通道，只能保留草稿",children:(0,c.jsx)(_t,{size:15})})]})]})]})})}return(0,c.jsxs)("div",{className:["swb",d&&!N?"swb-menu-open":"swb-menu-closed",N?"swb-focused":"",h?"swb-resizing":"",q?"swb-assistant-is-expanded":""].filter(Boolean).join(" "),"data-super-workbench-preview":!0,"data-swb-glow":f?"on":"off","data-swb-theme":t?"dark":"light","data-swb-space-state":Ye.state,"data-swb-page":i,children:[(0,c.jsxs)("header",{className:"swb-topbar",children:[(0,c.jsxs)(ds,{to:{pathname:Bn,search:oi("control")},className:"swb-brand","aria-label":"不加班超级工作台 · 返回平面指挥",children:[(0,c.jsx)("img",{src:Hu,alt:""}),(0,c.jsx)("b",{children:"不加班超级工作台"})]}),(0,c.jsx)("span",{className:"swb-badge",children:"UI 预览 · 布局"}),(0,c.jsxs)("button",{type:"button",className:"swb-index-button",onClick:()=>dt("index"),"aria-label":"全部页面",title:"全部页面（开发索引）",children:[(0,c.jsx)(da,{size:17}),(0,c.jsx)("span",{className:"swb-chip-text",children:"全部页面"}),(0,c.jsx)("span",{className:"swb-count-badge","aria-hidden":"true",children:xa.length})]}),(0,c.jsxs)("div",{className:"swb-space-switcher",ref:Vn,children:[(0,c.jsxs)("button",{ref:kl,type:"button",className:`swb-space-button ${T?"swb-open":""}`,onClick:()=>I(v=>!v),"aria-expanded":T,"aria-label":`工作空间：${Ye.label}，${hn.label}`,title:"切换工作空间（示例）",children:[(0,c.jsx)("span",{className:`swb-status-dot swb-tone-${hn.tone}`,"aria-hidden":"true"}),(0,c.jsx)("span",{className:"swb-space-label",children:Ye.label}),(0,c.jsx)("span",{className:"swb-space-state swb-space-state-full",children:hn.label}),(0,c.jsx)("span",{className:"swb-space-state swb-space-state-short",children:hn.shortLabel}),(0,c.jsx)(In,{size:15,className:T?"swb-rotate":""})]}),T&&(0,c.jsxs)("div",{className:"swb-popover",role:"dialog","aria-label":"切换工作空间",children:[(0,c.jsx)("small",{children:"工作空间 · 各空间数据相互隔离（示例）"}),H.spaces.map(v=>{let X=ir(v.state),ve=v.id===Ye.id;return(0,c.jsxs)("button",{type:"button",className:`${ve?"swb-picked":""}${v.mounted?"":" swb-unmounted"}`.trim(),"aria-pressed":ve,onClick:()=>xm(v.id),children:[(0,c.jsxs)("span",{className:"swb-popover-row",children:[(0,c.jsx)("span",{className:`swb-status-dot swb-tone-${v.mounted?X.tone:"idle"}`,"aria-hidden":"true"}),(0,c.jsx)("b",{children:v.label}),v.runningTasks>0&&(0,c.jsxs)("span",{className:"swb-space-task-count",children:[v.runningTasks," 任务·示例"]})]}),(0,c.jsxs)("small",{children:[v.mounted?X.label:"已解除挂载 · 示例（点击重新挂载）",ve?" · 当前空间":""]})]},v.id)}),Ye.state==="error"&&(0,c.jsxs)("div",{className:"swb-space-error",role:"alert",children:[(0,c.jsx)(Ra,{size:15,"aria-hidden":"true"}),(0,c.jsxs)("div",{children:[(0,c.jsx)("b",{children:"示例空间未能就绪"}),(0,c.jsx)("small",{children:Ye.failure??"没有可用的示例实例。"}),(0,c.jsx)("button",{type:"button",onClick:()=>wm(Ye.id),children:"重试启动（示例）"})]})]}),Te?(0,c.jsxs)("form",{className:"swb-space-create",onSubmit:vm,children:[(0,c.jsx)("b",{children:"新建空空间（设计预览）"}),(0,c.jsx)("small",{children:"只新增此页内存中的示例；不会创建目录、启动实例或读取旧数据。"}),(0,c.jsx)("label",{htmlFor:"swb-new-space-name",children:"空间名称"}),(0,c.jsx)("input",{id:"swb-new-space-name",value:P,maxLength:Xr+8,placeholder:"例如：新品筹备",autoComplete:"off","aria-invalid":C!==null,"aria-describedby":C===null?void 0:"swb-new-space-error",onChange:v=>{A(v.target.value),C!==null&&de(null)}}),C!==null&&(0,c.jsx)("span",{id:"swb-new-space-error",className:"swb-space-form-error",role:"alert",children:C}),(0,c.jsxs)("label",{className:"swb-space-check",children:[(0,c.jsx)("input",{type:"checkbox",checked:Y,onChange:v=>he(v.target.checked)}),(0,c.jsx)("span",{children:"首次启动失败，演示重试（可选）"})]}),(0,c.jsxs)("div",{className:"swb-space-form-actions",children:[(0,c.jsx)("button",{type:"button",onClick:()=>{L(!1),de(null)},children:"取消"}),(0,c.jsxs)("button",{type:"submit",className:"swb-space-create-submit",children:[(0,c.jsx)(qe,{size:14,"aria-hidden":"true"}),"创建示例空间"]})]})]}):(0,c.jsxs)("button",{type:"button",className:"swb-popover-action",onClick:bm,children:[(0,c.jsx)(qe,{size:16})," 新建空空间（设计预览）"]}),(0,c.jsxs)("div",{className:"swb-space-admin",role:"group","aria-label":"当前空间管理（设计预览）",children:[(0,c.jsxs)("button",{type:"button",disabled:mn(H,Ye.id)!==null,title:mn(H,Ye.id)??"解除当前空间的界面挂载，不删除数据",onClick:()=>ym(Ye.id),children:[(0,c.jsx)(Ra,{size:14,"aria-hidden":"true"}),"解除挂载当前空间（示例）"]}),(0,c.jsx)("small",{children:"仅改变此页的演示挂载关系；不停止任务、不删文件或草稿。"})]}),(0,c.jsx)("small",{className:"swb-popover-foot",children:"仅切换界面示例，不启动真实实例，不读取个人目录或旧工作台数据。"})]})]}),(0,c.jsx)("div",{className:"swb-toolbar-spacer"}),(0,c.jsxs)("div",{className:"swb-topbar-actions",children:[(0,c.jsxs)("button",{type:"button",className:"swb-chip-button",onClick:()=>dt("review"),"aria-label":"待我审核",title:"待我审核（离线示例）",children:[(0,c.jsx)(Bt,{size:17}),(0,c.jsx)("span",{className:"swb-chip-text",children:"待我审核"})]}),(0,c.jsxs)("button",{type:"button",className:`swb-chip-button ${f?"swb-active":""}`,onClick:()=>E(v=>!v),"aria-pressed":f,"aria-label":f?"关闭炫光":"开启炫光",title:f?"关闭炫光背景":"开启炫光背景",children:[(0,c.jsx)(ye,{size:17}),(0,c.jsx)("span",{className:"swb-chip-text",children:"炫光"})]}),(0,c.jsx)("button",{type:"button",className:"swb-icon-button",onClick:()=>n(t?"light":"dark"),"aria-label":t?"切换浅色主题":"切换深色主题",title:t?"切换浅色主题":"切换深色主题",children:t?(0,c.jsx)(Rn,{size:18}):(0,c.jsx)(an,{size:18})}),(0,c.jsxs)("button",{type:"button",className:`swb-chip-button ${j?"swb-active":""}`,onClick:()=>{j?Xo():Ne(!0)},"aria-label":"AI 对话","aria-pressed":j,title:"AI 对话（本地草稿预览）",children:[(0,c.jsx)(ua,{size:17}),(0,c.jsx)("span",{className:"swb-chip-text",children:"AI 对话"})]}),(0,c.jsx)("button",{type:"button",className:"swb-icon-button",onClick:()=>x(v=>!v),"aria-label":N?"退出专注视图":"专注视图","aria-pressed":N,title:N?"退出专注视图":"专注视图（收起左侧导航）",children:N?(0,c.jsx)(Jn,{size:18}):(0,c.jsx)(Zn,{size:18})})]})]}),(0,c.jsxs)("div",{className:"swb-body",children:[!N&&(0,c.jsx)("nav",{className:"swb-rail","aria-label":"一级导航",children:ar.map(v=>{let X=eg[v.id],ve=v.id===u;return(0,c.jsxs)("button",{type:"button",onClick:()=>Sm(v.id),className:[ve?"swb-selected":"",v.id==="settings"?"swb-rail-settings":"",tr(v.id).length===0?"swb-rail-empty":""].filter(Boolean).join(" "),"aria-current":ve?"page":void 0,title:v.description,children:[(0,c.jsx)(X,{size:21,strokeWidth:1.7}),(0,c.jsx)("span",{children:ic[v.id]})]},v.id)})}),!N&&d&&(0,c.jsxs)("div",{className:`swb-sidebar ${h?"swb-sidebar-resizing":""}`,style:{"--swb-menu-w":`${y}px`},"data-swb-secondary-width":y,children:[(0,c.jsxs)("aside",{className:"swb-menu","aria-label":`${Qt.label}二级导航`,children:[(0,c.jsxs)("div",{className:"swb-menu-heading",children:[(0,c.jsxs)("div",{children:[(0,c.jsx)("b",{children:Qt.label}),(0,c.jsx)("small",{children:Qt.description})]}),(0,c.jsx)("button",{type:"button",className:"swb-menu-collapse",onClick:()=>p(!1),"aria-label":"收起二级导航",title:"收起二级导航",children:(0,c.jsx)(gt,{size:18})})]}),(Qt.id==="chat"||Qt.id==="projects")&&Bm(),as.length>0&&(0,c.jsx)("div",{className:"swb-menu-list",children:as.map(v=>{let X=ml[v.id],ve=v.id===i;return(0,c.jsxs)("button",{type:"button",className:`swb-menu-item ${ve?"swb-selected":""}`,onClick:()=>dt(v.id),"aria-current":ve?"page":void 0,children:[(0,c.jsx)(X,{size:17,strokeWidth:1.7}),(0,c.jsx)("span",{children:v.label})]},v.id)})}),as.length===0&&(0,c.jsxs)("div",{className:"swb-group-empty",children:[(0,c.jsx)("p",{children:"这个分组当前没有独立视图。可以打开全部页面查看 43 个视图去向。"}),(0,c.jsxs)("button",{type:"button",className:"swb-menu-item",onClick:()=>dt("index"),children:[(0,c.jsx)(da,{size:17,strokeWidth:1.7}),(0,c.jsx)("span",{children:"全部页面"}),(0,c.jsx)(ze,{size:14,className:"swb-item-arrow"})]})]}),Qt.id==="chat"&&(0,c.jsxs)("div",{className:"swb-session-preview",children:[(0,c.jsx)("small",{className:"swb-menu-label",children:"会话列表"}),(0,c.jsxs)("div",{className:"swb-session-empty",children:[(0,c.jsx)(at,{size:16}),(0,c.jsx)("span",{children:"当前工作区还没有历史会话"})]}),(0,c.jsx)("p",{className:"swb-menu-note",children:Ye.state==="ready"?"首次使用可以从空会话起草；示例消息不会写入真实历史。":"空间尚未启动（示例），只能查看本地草稿，不能开启会话。"})]}),(Qt.id==="home"||Qt.id==="agents")&&(0,c.jsxs)(c.Fragment,{children:[(0,c.jsx)("small",{className:"swb-menu-label",children:"岗位快捷入口"}),(0,c.jsx)("p",{className:"swb-menu-note",children:"点击岗位把 @岗位 填入共享草稿，不会直接发出任务或创建会话。"}),(0,c.jsx)("div",{className:"swb-role-chips",children:["运营策划","视觉设计","视频制作","数据分析"].map(v=>(0,c.jsxs)("button",{type:"button",className:"swb-role-chip",onClick:()=>Lm(v),children:["@ ",v]},v))})]}),(0,c.jsxs)("div",{className:"swb-menu-foot",children:[(0,c.jsx)("span",{children:"示例仅保存在本页 · 刷新即清空"}),(0,c.jsx)("span",{children:"拖动右缘调宽 · 双击/Enter 复位"})]})]}),(0,c.jsxs)("div",{className:"swb-resizer",role:"separator","aria-orientation":"vertical","aria-label":"调整二级导航宽度","aria-valuemin":174,"aria-valuemax":315,"aria-valuenow":y,title:"拖动调整二级导航宽度 · 双击复位 · 方向键微调",tabIndex:0,onPointerDown:Nm,onPointerMove:Pm,onPointerUp:zl,onPointerCancel:zl,onDoubleClick:()=>b(211),onKeyDown:Mm,children:[(0,c.jsx)("span",{className:"swb-resizer-grip","aria-hidden":"true"}),h&&(0,c.jsxs)("span",{className:"swb-resizer-value","aria-hidden":"true",children:[y,"px"]})]})]}),(0,c.jsxs)("div",{className:"swb-workspace",children:[!N&&!d&&(0,c.jsx)("button",{type:"button",className:"swb-reopen-menu",onClick:()=>p(!0),"aria-label":"展开二级导航",title:"展开二级导航",children:(0,c.jsx)(ht,{size:17})}),(0,c.jsxs)("main",{className:`swb-main ${q?"swb-main-covered":""}`,"aria-hidden":q||void 0,children:[(0,c.jsxs)("div",{className:"swb-main-heading",children:[(0,c.jsxs)("div",{className:"swb-heading-copy",children:[(0,c.jsxs)("span",{className:"swb-eyebrow",children:[o.group==="home"?"总控台":gl(o.group).label," · ",o.id==="index"?"开发索引":"离线预览"]}),(0,c.jsx)("h1",{children:o.label})]}),(0,c.jsx)("div",{className:"swb-heading-actions",children:(0,c.jsxs)("span",{className:"swb-connection",title:"当前预览不连接任何执行服务",children:[(0,c.jsx)(la,{size:14})," 离线预览 · 未连接执行服务"]})})]}),(0,c.jsxs)("div",{className:"swb-notice",role:"status","aria-live":"polite",children:[(0,c.jsx)(ke,{size:15}),(0,c.jsx)("span",{children:re})]}),(0,c.jsx)("div",{className:"swb-viewport",ref:Il,onScroll:Dm,children:Ae.map(v=>{let X=co(v);return(0,c.jsx)("section",{className:"swb-view-pane","data-swb-page-pane":v,hidden:v!==i,"aria-label":X.label,children:Em(v)},`${ts}::${v}`)})})]}),j&&Om(),jn!==null&&(0,c.jsx)("div",{className:"swb-space-confirm-layer",role:"presentation",onMouseDown:v=>{v.target===v.currentTarget&&pe({type:"CANCEL_SWITCH"})},children:(0,c.jsxs)("div",{className:"swb-space-confirm",role:"alertdialog","aria-modal":"true","aria-labelledby":"swb-switch-task-title","aria-describedby":"swb-switch-task-desc",children:[(0,c.jsx)("span",{className:"swb-confirm-icon","aria-hidden":"true",children:(0,c.jsx)(Ra,{size:20})}),(0,c.jsxs)("div",{children:[(0,c.jsx)("h2",{id:"swb-switch-task-title",children:"当前空间有任务运行中（示例）"}),(0,c.jsxs)("p",{id:"swb-switch-task-desc",children:["「",Ye.label,"」显示 ",Ye.runningTasks," 个运行中任务。切换到「",jn.label,"」只改变界面视图， 不会停止、迁移或重新启动任务；两个空间的草稿继续分开保存。这里没有真实执行。"]}),(0,c.jsxs)("div",{className:"swb-confirm-actions",children:[(0,c.jsx)("button",{type:"button",autoFocus:!0,onClick:()=>pe({type:"CANCEL_SWITCH"}),children:"留在当前空间"}),(0,c.jsx)("button",{type:"button",className:"swb-confirm-primary",onClick:()=>Ml(jn.id),children:"仅切换视图（演示）"})]})]})]})}),Rt!==null&&(0,c.jsx)("div",{className:"swb-space-confirm-layer",role:"presentation",onMouseDown:v=>{v.target===v.currentTarget&&pe({type:"CANCEL_UNMOUNT"})},children:(0,c.jsxs)("div",{className:"swb-space-confirm",role:"alertdialog","aria-modal":"true","aria-labelledby":"swb-unmount-title","aria-describedby":"swb-unmount-desc",children:[(0,c.jsx)("span",{className:"swb-confirm-icon","aria-hidden":"true",children:(0,c.jsx)(Ra,{size:20})}),(0,c.jsxs)("div",{children:[(0,c.jsxs)("h2",{id:"swb-unmount-title",children:["解除挂载「",Rt.label,"」？（示例）"]}),(0,c.jsxs)("p",{id:"swb-unmount-desc",children:[Rt.runningTasks>0?`此空间显示 ${Rt.runningTasks} 个运行中任务。解除挂载仅改变当前工作台的界面挂载关系，本预览不会停止任务、关闭进程或删除文件；真实环境需先确认任务去向。`:"解除挂载仅取消当前工作台与该空间的界面关联，不删除空间目录、历史或草稿，也不会关闭真实运行实例。",es!==null?` ${es}`:" 确认后会自动切换到另一个已挂载示例空间。"]}),(0,c.jsxs)("div",{className:"swb-confirm-actions",children:[(0,c.jsx)("button",{type:"button",autoFocus:!0,onClick:()=>pe({type:"CANCEL_UNMOUNT"}),children:"不解除，保留挂载"}),(0,c.jsx)("button",{type:"button",className:"swb-confirm-primary",disabled:es!==null,onClick:km,children:"确认解除挂载（演示）"})]})]})]})}),(0,c.jsx)("div",{className:"swb-overlay-host",ref:Zr})]})]}),(0,c.jsxs)("footer",{className:"swb-preview-footer",children:[(0,c.jsxs)("span",{className:"swb-footer-copy",children:[(0,c.jsx)(la,{size:13})," 设计预览 · 纯离线 · 不创建会话、不发送任务、不写入真实数据"]}),(0,c.jsxs)("span",{className:"swb-footer-right",children:[(0,c.jsxs)("span",{className:"swb-footer-meta",children:["二级栏 ",!N&&d?`${y}px`:"已收起"," · ",xa.length," 视图"]}),(0,c.jsx)(ds,{to:Bn,children:"退出预览，回到现有工作台"})]})]})]})}var fm=`/* 圆角版超级工作台壳。所有选择器限定在 .swb 内，不覆盖经典工作台与全局令牌。 */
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
[data-no996-views] .swb-index-button,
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
[data-no996-views] .swb-index-button:hover,
[data-no996-views] .swb-space-button:hover { background: color-mix(in srgb, var(--swb-surface) 82%, transparent); }
[data-no996-views] .swb-icon-button { flex: none; width: 36px; padding: 0; }
[data-no996-views] .swb-chip-button { flex: none; }
[data-no996-views] .swb-chip-button.swb-active { background: var(--swb-accent-soft); color: var(--swb-tone); }
[data-no996-views] .swb button:active { transform: scale(.98); }
[data-no996-views] .swb-index-button { flex: none; }
[data-no996-views] .swb-count-badge {
  display: inline-grid;
  place-items: center;
  min-width: 20px;
  height: 18px;
  padding: 0 5px;
  border-radius: 99px;
  background: var(--swb-accent-soft);
  color: var(--swb-tone);
  font-size: 10px;
  font-weight: 600;
}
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
[data-no996-views] .swb-rail-settings { margin-top: auto; }
[data-no996-views] .swb-rail-empty { color: color-mix(in srgb, var(--swb-muted) 86%, transparent); }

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
[data-no996-views] .swb-group-empty { display: flex; flex-direction: column; gap: 2px; flex: none; padding: 0 2px; }
[data-no996-views] .swb-group-empty p {
  margin: 0 6px 10px;
  padding: 11px 12px;
  border-radius: 14px;
  border: 1px solid var(--swb-line);
  background: var(--swb-surface);
  color: var(--swb-muted);
  font-size: 12px;
  line-height: 1.75;
}
[data-no996-views] .swb-group-empty > small { display: block; margin: 6px 9px 4px; color: var(--swb-muted); font-size: 11px; }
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
[data-no996-views] .swb-session-preview { flex: none; }
[data-no996-views] .swb-session-empty {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 2px 8px 8px;
  padding: 10px 11px;
  border-radius: 12px;
  border: 1px dashed var(--swb-line-strong);
  background: var(--swb-surface);
  color: var(--swb-muted);
  font-size: 12px;
  line-height: 1.5;
}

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
[data-no996-views] .swb-main-covered { visibility: hidden; }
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

/* 全部页面开发索引 */
[data-no996-views] .swb-index { display: flex; flex-direction: column; gap: 24px; padding-bottom: 8px; }
[data-no996-views] .swb-section-heading p { max-width: 720px; margin-top: 2px; color: var(--swb-muted); font-size: 13px; line-height: 1.8; }
[data-no996-views] .swb-index h2 { margin: 0 0 8px; color: var(--swb-ink); font-size: clamp(22px, 2vw, 26px); font-weight: 700; letter-spacing: -.02em; }
[data-no996-views] .swb-registry-issues {
  padding: 12px 14px;
  border-radius: 14px;
  border: 1px solid color-mix(in srgb, #dc2626 26%, transparent);
  background: color-mix(in srgb, #dc2626 7%, var(--swb-surface));
  color: var(--swb-ink);
  font-size: 12px;
  line-height: 1.7;
}
[data-no996-views] .swb-registry-issues ul { margin: 6px 0 0; padding-left: 18px; }
[data-no996-views] .swb-index-group h3 { display: flex; align-items: center; gap: 10px; margin: 0 0 10px; color: var(--swb-ink); font-size: 13px; font-weight: 600; }
[data-no996-views] .swb-index-group h3 small { color: var(--swb-muted); font-size: 11px; font-weight: 400; }
[data-no996-views] .swb-index-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(232px, 1fr)); gap: 9px; }
[data-no996-views] .swb-page-tile {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 11px;
  min-width: 0;
  padding: 13px;
  border-radius: 16px;
  border: 1px solid transparent;
  background: var(--swb-surface-soft);
  color: var(--swb-ink);
  text-align: left;
  transition: background .16s ease, border-color .16s ease, transform .16s ease;
}
[data-no996-views] .swb-page-tile:hover { background: var(--swb-accent-soft); border-color: color-mix(in srgb, var(--primary) 20%, transparent); }
[data-no996-views] .swb-page-tile[aria-current="page"] { border-color: color-mix(in srgb, var(--primary) 44%, transparent); background: var(--swb-accent-soft); }
[data-no996-views] .swb-page-tile:active { transform: scale(.995); }
[data-no996-views] .swb-tile-icon {
  display: grid;
  place-items: center;
  flex: none;
  width: 38px;
  height: 38px;
  border-radius: 12px;
  background: var(--swb-surface);
  color: var(--swb-tone);
  box-shadow: 0 0 0 1px var(--swb-line);
}
[data-no996-views] .swb-tile-copy { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
[data-no996-views] .swb-tile-copy b { font-size: 13.5px; font-weight: 600; line-height: 1.5; }
[data-no996-views] .swb-tile-copy small {
  display: -webkit-box;
  overflow: hidden;
  color: var(--swb-muted);
  font-size: 11px;
  line-height: 1.55;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}
[data-no996-views] .swb-tile-status {
  display: inline-flex;
  align-self: flex-start;
  margin-top: 5px;
  padding: 1px 6px;
  border-radius: 99px;
  background: color-mix(in srgb, var(--foreground) 6%, transparent);
  color: var(--swb-muted);
  font-size: 10px;
  font-style: normal;
  line-height: 1.5;
}
[data-no996-views] .swb-tile-registered { background: var(--swb-accent-soft); color: var(--swb-tone); }
[data-no996-views] .swb-tile-missing-capabilities { background: color-mix(in srgb, #dc2626 12%, transparent); color: #b91c1c; }
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .swb .swb-tile-missing-capabilities { color: #fca5a5; }

/* 右侧共享草稿助手 312–520px；放大时覆盖工作区而不销毁主面板 */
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
[data-no996-views] .swb-assistant-expanded {
  position: absolute;
  z-index: 14;
  inset: 0;
  width: auto;
  border-radius: 26px;
  background: var(--swb-surface);
  box-shadow: var(--swb-shadow-main);
}
[data-no996-views] .swb-assistant-expanded .swb-assistant-inner {
  width: 100%;
  max-width: 980px;
  margin: 0 auto;
  padding: 28px clamp(20px, 3vw, 40px) 24px;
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
[data-no996-views] .swb-assistant-expanded .swb-assistant-empty { width: 100%; max-width: 600px; margin: 0 auto; }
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
[data-no996-views] .swb-assistant-expanded .swb-compose { width: 100%; }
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
[data-no996-views] .swb-assistant-is-expanded .swb-main-heading,
[data-no996-views] .swb-assistant-is-expanded .swb-notice { visibility: visible; }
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
  [data-no996-views] .swb-assistant:not(.swb-assistant-expanded) {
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
  [data-no996-views] .swb-index-button { gap: 4px; padding: 0 8px; }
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
  [data-no996-views] .swb-index-grid { grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); }
  [data-no996-views] .swb-preview-footer { padding: 0 12px 6px; gap: 8px; }
  [data-no996-views] .swb-footer-copy { font-size: 10px; }
  [data-no996-views] .swb-assistant { border-radius: 22px; }
  [data-no996-views] .swb-assistant-expanded { border-radius: 22px; }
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

/*
 * UI-03 · 新对话页局部样式。
 * 所有规则都限定在 .swb-chat 作用域内，只使用圆角语义令牌（--swb-* / 全局语义变量），
 * 不改全局 CSS，浅深主题由令牌自动切换。
 */
[data-no996-views] .swb-chat {
  --ui03-card: var(--swb-surface, #fcfcfd);
  --ui03-card-soft: var(--swb-surface-soft, #f0f1f4);
  --ui03-line: var(--swb-line, rgba(9, 9, 11, .07));
  --ui03-line-strong: var(--swb-line-strong, rgba(5, 29, 67, .13));
  --ui03-ink: var(--swb-ink, var(--foreground, #0a0b0d));
  --ui03-muted: var(--swb-muted, var(--muted-foreground, #63666e));
  --ui03-accent: var(--swb-accent, var(--primary, #ff6400));
  --ui03-tone: var(--swb-tone, var(--primary, #ff6400));
  --ui03-accent-soft: var(--swb-accent-soft, rgba(255, 100, 0, .1));
  --ui03-hover: var(--swb-hover, rgba(5, 29, 67, .05));
  --ui03-on-accent: var(--primary-foreground, #ffffff);
  --ui03-card-shadow: 0 26px 50px -36px rgba(24, 35, 52, .38);
  --ui03-sheen: rgba(255, 255, 255, .75);
  --ui03-ease: cubic-bezier(.22, .8, .3, 1);
  position: relative;
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-width: 0;
  min-height: 0;
  padding: clamp(8px, 2vh, 22px) 0 20px;
  color: var(--ui03-ink);
  font-size: 14px;
  line-height: 1.5;
  text-align: left;
}
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .swb-chat {
  --ui03-card: var(--swb-surface, #1b1c1f);
  --ui03-card-soft: var(--swb-surface-soft, #24262a);
  --ui03-line: var(--swb-line, rgba(255, 255, 255, .075));
  --ui03-line-strong: var(--swb-line-strong, rgba(255, 255, 255, .13));
  --ui03-ink: var(--swb-ink, var(--foreground, #f5f6f7));
  --ui03-muted: var(--swb-muted, var(--muted-foreground, #8b909a));
  --ui03-tone: var(--swb-tone, #ff9a52);
  --ui03-accent-soft: var(--swb-accent-soft, rgba(255, 100, 0, .16));
  --ui03-hover: var(--swb-hover, rgba(255, 255, 255, .06));
  --ui03-card-shadow: 0 26px 54px -34px rgba(0, 0, 0, .8);
  --ui03-sheen: rgba(255, 255, 255, .05);
}

[data-no996-views] .swb-chat .swb-chat-inner {
  display: flex;
  flex-direction: column;
  gap: 15px;
  width: 100%;
  max-width: 760px;
  min-width: 0;
  margin: 0 auto;
}

/* 欢迎区 */
[data-no996-views] .swb-chat .swb-chat-hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 7px;
  min-width: 0;
  text-align: center;
}
[data-no996-views] .swb-chat .swb-chat-emblem {
  position: relative;
  display: grid;
  place-items: center;
  isolation: isolate;
  width: 56px;
  height: 56px;
  margin-bottom: 4px;
  border-radius: 20px;
  color: var(--ui03-tone);
  background:
    linear-gradient(148deg,
      color-mix(in srgb, var(--ui03-accent) 17%, var(--ui03-card)),
      var(--ui03-card) 56%,
      color-mix(in srgb, #8ccbe8 24%, var(--ui03-card)));
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--ui03-accent) 24%, transparent),
    0 16px 30px -18px color-mix(in srgb, var(--ui03-accent) 60%, transparent);
}
[data-no996-views] .swb-chat .swb-chat-emblem::before {
  content: '';
  position: absolute;
  inset: -19px;
  z-index: -1;
  border-radius: 50%;
  background: radial-gradient(circle, color-mix(in srgb, var(--ui03-accent) 17%, transparent), transparent 68%);
  opacity: .95;
  pointer-events: none;
}
[data-no996-views] .swb-chat[data-ui03-glow="off"] .swb-chat-emblem::before { opacity: .28; }
[data-no996-views] .swb-chat .swb-chat-emblem svg { position: relative; }
[data-no996-views] .swb-chat .swb-chat-title {
  margin: 0;
  color: var(--ui03-ink);
  font-size: clamp(25px, 2.4vw, 34px);
  font-weight: 700;
  letter-spacing: -.035em;
  line-height: 1.2;
}
[data-no996-views] .swb-chat .swb-chat-lede {
  max-width: 490px;
  margin: 0;
  color: var(--ui03-muted);
  font-size: 13.5px;
  line-height: 1.75;
}
[data-no996-views] .swb-chat .swb-chat-context {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 3px 8px;
  margin-top: 1px;
  color: var(--ui03-muted);
  font-size: 11.5px;
  line-height: 1.6;
}
[data-no996-views] .swb-chat .swb-chat-context > span {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  overflow-wrap: anywhere;
}
[data-no996-views] .swb-chat .swb-chat-context svg { flex: none; opacity: .8; }
[data-no996-views] .swb-chat .swb-chat-context .swb-chat-context-sep { opacity: .5; }

[data-no996-views] .swb-chat .swb-chat-space-alert {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  width: 100%;
  min-width: 0;
  padding: 10px 13px;
  border-radius: 14px;
  border: 1px solid color-mix(in srgb, var(--ui03-accent) 24%, transparent);
  background: var(--ui03-accent-soft);
  color: var(--ui03-tone);
  font-size: 12px;
  line-height: 1.65;
}
[data-no996-views] .swb-chat .swb-chat-space-alert svg { flex: none; margin-top: 2px; }
[data-no996-views] .swb-chat .swb-chat-space-alert span { min-width: 0; overflow-wrap: anywhere; }

/* 草稿卡片 */
[data-no996-views] .swb-chat .swb-chat-composer {
  display: flex;
  flex-direction: column;
  gap: 9px;
  width: 100%;
  min-width: 0;
  padding: 15px 18px 13px;
  border-radius: 24px;
  border: 1px solid var(--ui03-line-strong);
  background: var(--ui03-card);
  box-shadow:
    var(--ui03-card-shadow),
    0 1px 0 var(--ui03-sheen) inset;
  transition: border-color .18s var(--ui03-ease), box-shadow .18s var(--ui03-ease), background .3s ease;
}
[data-no996-views] .swb-chat .swb-chat-composer:focus-within {
  border-color: color-mix(in srgb, var(--ui03-accent) 48%, var(--ui03-line-strong));
  box-shadow:
    0 0 0 3px var(--ui03-accent-soft),
    var(--ui03-card-shadow),
    0 1px 0 var(--ui03-sheen) inset;
}
[data-no996-views] .swb-chat .swb-chat-composer-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-width: 0;
}
[data-no996-views] .swb-chat .swb-chat-composer-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  color: var(--ui03-muted);
  font-size: 11.5px;
  font-weight: 600;
  letter-spacing: .04em;
}
[data-no996-views] .swb-chat .swb-chat-composer-label svg { flex: none; color: var(--ui03-tone); }
[data-no996-views] .swb-chat .swb-chat-draft-state {
  display: inline-flex;
  align-items: center;
  min-height: 18px;
  padding: 0 7px;
  border-radius: 99px;
  background: var(--ui03-card-soft);
  color: var(--ui03-muted);
  font-size: 10px;
  font-weight: 500;
  letter-spacing: 0;
  white-space: nowrap;
}
[data-no996-views] .swb-chat .swb-chat-draft-state[data-empty="false"] {
  background: var(--ui03-accent-soft);
  color: var(--ui03-tone);
}
[data-no996-views] .swb-chat .swb-chat-composer-meta {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex: none;
  color: var(--ui03-muted);
  font-size: 11px;
  white-space: nowrap;
}
[data-no996-views] .swb-chat .swb-chat-text-button {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 7px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--ui03-muted);
  font-size: 11px;
  transition: background .15s ease, color .15s ease;
}
[data-no996-views] .swb-chat .swb-chat-text-button:hover { background: var(--ui03-hover); color: var(--ui03-ink); }

[data-no996-views] .swb-chat .swb-chat-textarea {
  display: block;
  width: 100%;
  min-width: 0;
  min-height: 108px;
  max-height: 260px;
  padding: 2px 2px 0;
  border: 0;
  outline: none;
  resize: vertical;
  background: transparent;
  color: var(--ui03-ink);
  font-family: inherit;
  font-size: 15px;
  line-height: 1.75;
}
[data-no996-views] .swb-chat .swb-chat-textarea::placeholder { color: var(--ui03-muted); opacity: .78; }
[data-no996-views] .swb-chat .swb-chat-textarea:focus-visible { outline: none; }

[data-no996-views] .swb-chat .swb-chat-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
}
[data-no996-views] .swb-chat .swb-chat-toolbar-main {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
  min-width: 0;
}
[data-no996-views] .swb-chat .swb-chat-tool {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: 32px;
  padding: 6px 9px;
  border: 1px solid transparent;
  border-radius: 10px;
  background: transparent;
  color: var(--ui03-muted);
  font-size: 12px;
  line-height: 1.3;
  white-space: nowrap;
  transition: background .15s ease, color .15s ease, border-color .15s ease;
}
[data-no996-views] .swb-chat .swb-chat-tool:hover { background: var(--ui03-hover); color: var(--ui03-ink); }
[data-no996-views] .swb-chat .swb-chat-tool[aria-expanded="true"] {
  background: var(--ui03-accent-soft);
  border-color: color-mix(in srgb, var(--ui03-accent) 24%, transparent);
  color: var(--ui03-tone);
}
[data-no996-views] .swb-chat .swb-chat-tool svg { flex: none; }
[data-no996-views] .swb-chat .swb-chat-tool .swb-chat-tool-chevron { opacity: .7; transition: transform .16s ease; }
[data-no996-views] .swb-chat .swb-chat-tool[aria-expanded="true"] .swb-chat-tool-chevron { transform: rotate(180deg); }
[data-no996-views] .swb-chat .swb-chat-toolbar-end {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-left: auto;
  min-width: 0;
}
[data-no996-views] .swb-chat .swb-chat-offline {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--ui03-muted);
  font-size: 11px;
  white-space: nowrap;
}
[data-no996-views] .swb-chat .swb-chat-offline svg { flex: none; }
[data-no996-views] .swb-chat .swb-chat-send {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  padding: 8px 13px;
  border: 0;
  border-radius: 12px;
  background: var(--ui03-accent);
  color: var(--ui03-on-accent);
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.3;
  white-space: nowrap;
  box-shadow: 0 12px 22px -14px color-mix(in srgb, var(--ui03-accent) 75%, transparent);
  transition: background .16s ease, box-shadow .16s ease, transform .16s ease;
}
[data-no996-views] .swb-chat .swb-chat-send:hover { background: color-mix(in srgb, var(--ui03-accent) 86%, #000000); }
[data-no996-views] .swb-chat .swb-chat-send svg { flex: none; }
[data-no996-views] .swb-chat .swb-chat-send-tag {
  display: inline-flex;
  align-items: center;
  padding: 1px 5px;
  border-radius: 99px;
  background: color-mix(in srgb, var(--ui03-on-accent) 22%, transparent);
  color: var(--ui03-on-accent);
  font-size: 9.5px;
  font-weight: 500;
  letter-spacing: .02em;
}

[data-no996-views] .swb-chat .swb-chat-status {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  min-width: 0;
  margin: 0;
  padding: 0 2px;
  color: var(--ui03-muted);
  font-size: 11.5px;
  line-height: 1.6;
}
[data-no996-views] .swb-chat .swb-chat-status svg { flex: none; margin-top: 2px; opacity: .8; }
[data-no996-views] .swb-chat .swb-chat-status span { min-width: 0; overflow-wrap: anywhere; }
[data-no996-views] .swb-chat .swb-chat-status[data-ui03-status="sdk-not-connected"],
[data-no996-views] .swb-chat .swb-chat-status[data-ui03-status="space-not-ready"],
[data-no996-views] .swb-chat .swb-chat-status[data-ui03-status="empty"] {
  color: var(--ui03-tone);
}

/* 模型与引用说明面板（在卡片内展开，不依赖绝对定位，不会被圆角或滚动裁切） */
[data-no996-views] .swb-chat .swb-chat-panel {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  padding: 12px 13px 13px;
  border-radius: 16px;
  border: 1px solid var(--ui03-line);
  background: var(--ui03-card-soft);
  animation: no996-ui03-panel-in .2s var(--ui03-ease);
}
@keyframes no996-ui03-panel-in {
  from { opacity: 0; transform: translateY(-4px); }
  to { opacity: 1; transform: translateY(0); }
}
[data-no996-views] .swb-chat .swb-chat-panel-head {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  min-width: 0;
}
[data-no996-views] .swb-chat .swb-chat-panel-icon {
  display: grid;
  place-items: center;
  flex: none;
  width: 30px;
  height: 30px;
  border-radius: 10px;
  background: var(--ui03-card);
  color: var(--ui03-tone);
  box-shadow: 0 0 0 1px var(--ui03-line);
}
[data-no996-views] .swb-chat .swb-chat-panel-heading { flex: 1; min-width: 0; }
[data-no996-views] .swb-chat .swb-chat-panel-eyebrow {
  display: block;
  margin-bottom: 1px;
  color: var(--ui03-muted);
  font-size: 10.5px;
  letter-spacing: .04em;
  line-height: 1.5;
}
[data-no996-views] .swb-chat .swb-chat-panel-title {
  margin: 0;
  color: var(--ui03-ink);
  font-size: 14px;
  font-weight: 600;
  letter-spacing: -.01em;
  line-height: 1.45;
}
[data-no996-views] .swb-chat .swb-chat-panel-close {
  display: grid;
  place-items: center;
  flex: none;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  border-radius: 9px;
  background: transparent;
  color: var(--ui03-muted);
  transition: background .15s ease, color .15s ease;
}
[data-no996-views] .swb-chat .swb-chat-panel-close:hover { background: var(--ui03-hover); color: var(--ui03-ink); }
[data-no996-views] .swb-chat .swb-chat-panel-status {
  display: inline-flex;
  align-self: flex-start;
  align-items: center;
  gap: 5px;
  max-width: 100%;
  padding: 3px 8px;
  border-radius: 99px;
  background: var(--ui03-accent-soft);
  color: var(--ui03-tone);
  font-size: 11px;
  line-height: 1.5;
  overflow-wrap: anywhere;
}
[data-no996-views] .swb-chat .swb-chat-panel-points {
  display: flex;
  flex-direction: column;
  gap: 5px;
  margin: 0;
  padding: 0;
  list-style: none;
}
[data-no996-views] .swb-chat .swb-chat-panel-points li {
  position: relative;
  padding-left: 13px;
  color: var(--ui03-muted);
  font-size: 12px;
  line-height: 1.72;
  overflow-wrap: anywhere;
}
[data-no996-views] .swb-chat .swb-chat-panel-points li::before {
  content: '';
  position: absolute;
  left: 2px;
  top: .68em;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: color-mix(in srgb, var(--ui03-accent) 62%, var(--ui03-muted));
}

/* 点名岗位 */
[data-no996-views] .swb-chat .swb-chat-roles {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 8px 10px;
  width: 100%;
  min-width: 0;
}
[data-no996-views] .swb-chat .swb-chat-inline-label {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px 8px;
  min-width: 0;
  color: var(--ui03-ink);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.6;
}
[data-no996-views] .swb-chat .swb-chat-inline-label > svg { align-self: center; flex: none; color: var(--ui03-tone); }
[data-no996-views] .swb-chat .swb-chat-inline-note {
  color: var(--ui03-muted);
  font-size: 11px;
  font-weight: 400;
}
[data-no996-views] .swb-chat .swb-chat-role-list {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 6px;
  min-width: 0;
}
[data-no996-views] .swb-chat .swb-chat-role {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  min-height: 30px;
  padding: 5px 11px 5px 8px;
  border: 1px solid var(--ui03-line);
  border-radius: 99px;
  background: var(--ui03-card);
  color: var(--ui03-ink);
  font-size: 12px;
  line-height: 1.3;
  white-space: nowrap;
  box-shadow: 0 6px 14px -12px rgba(24, 35, 52, .35);
  transition: background .15s ease, color .15s ease, border-color .15s ease, transform .15s ease;
}
[data-no996-views] .swb-chat .swb-chat-role svg { flex: none; color: var(--ui03-tone); }
[data-no996-views] .swb-chat .swb-chat-role:hover {
  background: var(--ui03-accent-soft);
  border-color: color-mix(in srgb, var(--ui03-accent) 32%, var(--ui03-line));
  color: var(--ui03-tone);
  transform: translateY(-1px);
}

/* 示例提示 */
[data-no996-views] .swb-chat .swb-chat-examples {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
  min-width: 0;
}
[data-no996-views] .swb-chat .swb-chat-example-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
  gap: 8px;
  width: 100%;
  min-width: 0;
}
[data-no996-views] .swb-chat .swb-chat-example {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 3px;
  width: 100%;
  min-width: 0;
  min-height: 76px;
  padding: 10px 30px 10px 12px;
  border: 1px solid var(--ui03-line);
  border-radius: 15px;
  background: color-mix(in srgb, var(--ui03-card) 72%, transparent);
  color: var(--ui03-ink);
  text-align: left;
  transition: background .16s ease, border-color .16s ease, transform .16s ease, box-shadow .16s ease;
}
[data-no996-views] .swb-chat .swb-chat-example:hover {
  background: var(--ui03-card);
  border-color: color-mix(in srgb, var(--ui03-accent) 34%, var(--ui03-line));
  box-shadow: 0 14px 26px -22px rgba(24, 35, 52, .4);
  transform: translateY(-1px);
}
[data-no996-views] .swb-chat .swb-chat-example-tag {
  color: var(--ui03-tone);
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: .04em;
  line-height: 1.5;
}
[data-no996-views] .swb-chat .swb-chat-example-text {
  color: var(--ui03-muted);
  font-size: 12px;
  line-height: 1.65;
  overflow-wrap: anywhere;
}
[data-no996-views] .swb-chat .swb-chat-example:hover .swb-chat-example-text { color: var(--ui03-ink); }
[data-no996-views] .swb-chat .swb-chat-example-arrow {
  position: absolute;
  top: 10px;
  right: 10px;
  color: var(--ui03-muted);
  opacity: .65;
  transition: color .16s ease, transform .16s ease, opacity .16s ease;
}
[data-no996-views] .swb-chat .swb-chat-example:hover .swb-chat-example-arrow {
  color: var(--ui03-tone);
  opacity: 1;
  transform: translate(1px, -1px);
}

[data-no996-views] .swb-chat .swb-chat-footnote {
  display: flex;
  align-items: flex-start;
  justify-content: center;
  gap: 6px;
  margin: 0;
  color: var(--ui03-muted);
  font-size: 11px;
  line-height: 1.7;
  text-align: center;
}
[data-no996-views] .swb-chat .swb-chat-footnote svg { flex: none; margin-top: 3px; opacity: .8; }
[data-no996-views] .swb-chat .swb-chat-footnote span { min-width: 0; overflow-wrap: anywhere; }

@media (max-width: 860px) {
  [data-no996-views] .swb-chat { padding: 4px 0 16px; }
  [data-no996-views] .swb-chat .swb-chat-inner { gap: 13px; }
  [data-no996-views] .swb-chat .swb-chat-composer { padding: 14px 14px 12px; border-radius: 20px; }
  [data-no996-views] .swb-chat .swb-chat-textarea { min-height: 96px; font-size: 14px; }
}
@media (max-width: 560px) {
  [data-no996-views] .swb-chat .swb-chat-title { font-size: 24px; }
  [data-no996-views] .swb-chat .swb-chat-lede { font-size: 12.5px; }
  [data-no996-views] .swb-chat .swb-chat-context { font-size: 11px; }
  [data-no996-views] .swb-chat .swb-chat-toolbar { align-items: flex-end; }
  [data-no996-views] .swb-chat .swb-chat-toolbar-end { width: 100%; justify-content: flex-end; }
  [data-no996-views] .swb-chat .swb-chat-tool { padding: 6px 7px; }
  [data-no996-views] .swb-chat .swb-chat-example-list { grid-template-columns: 1fr; }
  [data-no996-views] .swb-chat .swb-chat-example { min-height: 0; }
  [data-no996-views] .swb-chat .swb-chat-send { min-height: 34px; }
  [data-no996-views] .swb-chat .swb-chat-roles { justify-content: flex-start; }
  [data-no996-views] .swb-chat .swb-chat-role-list { justify-content: flex-start; }
}
@media (prefers-reduced-motion: reduce) {
  [data-no996-views] .swb-chat *,
  [data-no996-views] .swb-chat *::before,
  [data-no996-views] .swb-chat *::after { transition: none !important; animation: none !important; }
}

/*
 * UI-04 记忆与知识库九视图的局部样式。
 * 所有选择器都限定在 .u04 内；使用外壳与语义令牌派生浅深两套色阶，不写全局规则。
 */
[data-no996-views] .u04 {
  --u04-ink: var(--swb-ink, var(--foreground, #1c2430));
  --u04-muted: var(--swb-muted, var(--muted-foreground, #667080));
  --u04-line: var(--swb-line, var(--border, rgba(25, 36, 52, .1)));
  --u04-line-strong: var(--swb-line-strong, rgba(25, 36, 52, .17));
  --u04-accent: var(--swb-accent, var(--primary, #e8652f));
  --u04-tone: var(--swb-tone, var(--u04-accent));
  --u04-accent-soft: var(--swb-accent-soft, color-mix(in srgb, var(--u04-accent) 11%, transparent));
  --u04-surface: var(--swb-surface, #fcfcfd);
  --u04-surface-soft: var(--swb-surface-soft, #f0f1f4);
  --u04-pop: var(--swb-popover-bg, #ffffff);
  --u04-hover: var(--swb-hover, color-mix(in srgb, var(--u04-ink) 5%, transparent));
  --u04-card-bg: color-mix(in srgb, var(--u04-pop) 64%, var(--u04-surface));
  --u04-card-line: color-mix(in srgb, var(--u04-line-strong) 72%, transparent);
  --u04-card-hi: rgba(255, 255, 255, .72);
  --u04-shadow: 0 22px 48px -38px rgba(24, 36, 52, .46), 0 1px 0 var(--u04-card-hi) inset;
  --u04-soft: color-mix(in srgb, var(--u04-surface-soft) 82%, var(--u04-pop));
  --u04-ok: #2f7d5d;
  --u04-ok-soft: color-mix(in srgb, var(--u04-ok) 13%, transparent);
  --u04-warn: #8c5a1a;
  --u04-warn-soft: color-mix(in srgb, var(--u04-warn) 13%, transparent);
  --u04-danger: #a84236;
  --u04-danger-soft: color-mix(in srgb, var(--u04-danger) 12%, transparent);
  --u04-primary-ink: #fffaf6;
  --u04-k-product: var(--u04-accent);
  --u04-k-persona: #7555a0;
  --u04-k-rule: #3f7d82;
  --u04-k-fact: #966c2d;
  --u04-k-project: #476f9f;
  --u04-k-process: #4c7c5d;
  container-type: inline-size;
  container-name: u04;
  min-width: 0;
  max-width: 100%;
  color: var(--u04-ink);
  font-size: 13px;
  line-height: 1.55;
}
:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .u04 {
  --u04-card-bg: color-mix(in srgb, var(--u04-pop) 78%, var(--u04-surface));
  --u04-card-hi: rgba(255, 255, 255, .055);
  --u04-shadow: 0 24px 50px -36px rgba(0, 0, 0, .82), 0 1px 0 var(--u04-card-hi) inset;
  --u04-soft: color-mix(in srgb, var(--u04-surface-soft) 88%, var(--u04-pop));
  --u04-ok: #7fd0ad;
  --u04-warn: #e3b475;
  --u04-danger: #f0968a;
  --u04-primary-ink: #1f140c;
  --u04-k-product: color-mix(in srgb, var(--u04-accent) 82%, #ffffff);
  --u04-k-persona: #bfa6e0;
  --u04-k-rule: #84c4c6;
  --u04-k-fact: #dcb276;
  --u04-k-project: #92b5e1;
  --u04-k-process: #92c7a2;
}
[data-no996-views] .u04 *,
[data-no996-views] .u04 *::before,
[data-no996-views] .u04 *::after { box-sizing: border-box; }
[data-no996-views] .u04 h2,
[data-no996-views] .u04 h3,
[data-no996-views] .u04 h4,
[data-no996-views] .u04 p,
[data-no996-views] .u04 dl,
[data-no996-views] .u04 dd,
[data-no996-views] .u04 dt,
[data-no996-views] .u04 ol,
[data-no996-views] .u04 ul,
[data-no996-views] .u04 blockquote { margin: 0; }
[data-no996-views] .u04 button,
[data-no996-views] .u04 input { font: inherit; color: inherit; }
[data-no996-views] .u04 button { cursor: pointer; }
[data-no996-views] .u04 button:focus-visible,
[data-no996-views] .u04 input:focus-visible { outline: 2px solid var(--u04-accent); outline-offset: 2px; }

/* 页首说明与读数 */
[data-no996-views] .u04-lead {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px 18px;
  min-width: 0;
  margin-bottom: 16px;
}
[data-no996-views] .u04-lead-copy { flex: 1 1 320px; min-width: 0; }
[data-no996-views] .u04-eyebrow {
  display: block;
  margin-bottom: 5px;
  color: var(--u04-muted);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: .06em;
}
[data-no996-views] .u04-lead-text {
  max-width: 70ch;
  color: var(--u04-muted);
  font-size: 12.5px;
  line-height: 1.75;
  overflow-wrap: anywhere;
}
[data-no996-views] .u04-lead-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; min-width: 0; }
[data-no996-views] .u04-readout {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 6px;
  min-height: 36px;
  padding: 7px 12px;
  border-radius: 14px;
  border: 1px solid var(--u04-card-line);
  background: var(--u04-card-bg);
  color: var(--u04-muted);
  font-size: 12px;
  box-shadow: var(--u04-shadow);
}
[data-no996-views] .u04-readout strong { color: var(--u04-tone); font-size: 14px; font-weight: 700; }
[data-no996-views] .u04-readout em {
  padding: 2px 7px;
  border-radius: 99px;
  background: var(--u04-accent-soft);
  color: var(--u04-tone);
  font-size: 10px;
  font-style: normal;
  white-space: nowrap;
}

/* 双栏骨架与圆角面板 */
[data-no996-views] .u04-workbench {
  display: grid;
  grid-template-columns: minmax(0, 1.55fr) minmax(300px, 1fr);
  gap: 16px;
  align-items: start;
  min-width: 0;
}
[data-no996-views] .u04-card {
  min-width: 0;
  border-radius: 22px;
  border: 1px solid var(--u04-card-line);
  background: var(--u04-card-bg);
  box-shadow: var(--u04-shadow);
}
[data-no996-views] .u04-pane { display: flex; flex-direction: column; gap: 14px; padding: 18px; }
[data-no996-views] .u04-detail {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 18px;
  background:
    linear-gradient(180deg, color-mix(in srgb, var(--u04-accent) 4.5%, var(--u04-card-bg)) 0%, var(--u04-card-bg) 34%);
}
[data-no996-views] .u04-pane-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px 12px;
  min-width: 0;
}
[data-no996-views] .u04-pane-copy { flex: 1 1 200px; min-width: 0; }
[data-no996-views] .u04-pane-copy h2 { color: var(--u04-ink); font-size: 15px; font-weight: 700; letter-spacing: -.01em; }
[data-no996-views] .u04-pane-copy p { margin-top: 3px; color: var(--u04-muted); font-size: 12px; line-height: 1.65; overflow-wrap: anywhere; }

/* 状态胶囊与分段切换 */
[data-no996-views] .u04-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex: none;
  max-width: 100%;
  padding: 3px 9px;
  border-radius: 99px;
  border: 1px solid transparent;
  font-size: 10.5px;
  font-weight: 600;
  line-height: 1.55;
  white-space: nowrap;
}
[data-no996-views] .u04-pill > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
[data-no996-views] .u04-pill-neutral { background: var(--u04-soft); border-color: var(--u04-card-line); color: var(--u04-muted); }
[data-no996-views] .u04-pill-accent { background: var(--u04-accent-soft); border-color: color-mix(in srgb, var(--u04-accent) 20%, transparent); color: var(--u04-tone); }
[data-no996-views] .u04-pill-ok { background: var(--u04-ok-soft); border-color: color-mix(in srgb, var(--u04-ok) 22%, transparent); color: var(--u04-ok); }
[data-no996-views] .u04-pill-warn { background: var(--u04-warn-soft); border-color: color-mix(in srgb, var(--u04-warn) 24%, transparent); color: var(--u04-warn); }
[data-no996-views] .u04-pill-danger { background: var(--u04-danger-soft); border-color: color-mix(in srgb, var(--u04-danger) 24%, transparent); color: var(--u04-danger); }
[data-no996-views] .u04-pill-muted { background: var(--u04-soft); border-color: var(--u04-card-line); color: var(--u04-muted); }
[data-no996-views] .u04-segmented {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 3px;
  max-width: 100%;
  padding: 3px;
  border-radius: 14px;
  border: 1px solid var(--u04-card-line);
  background: var(--u04-soft);
}
[data-no996-views] .u04-seg-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: 30px;
  padding: 5px 10px;
  border: 0;
  border-radius: 11px;
  background: transparent;
  color: var(--u04-muted);
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
  transition: background .16s ease, color .16s ease, box-shadow .16s ease;
}
[data-no996-views] .u04-seg-btn:hover { color: var(--u04-ink); background: var(--u04-hover); }
[data-no996-views] .u04-seg-btn[aria-pressed="true"] {
  background: var(--u04-pop);
  color: var(--u04-tone);
  box-shadow: 0 2px 8px -4px rgba(24, 36, 52, .35), 0 0 0 1px color-mix(in srgb, var(--u04-accent) 24%, transparent);
}

/* 按钮 */
[data-no996-views] .u04-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 36px;
  padding: 8px 13px;
  border-radius: 12px;
  border: 1px solid transparent;
  background: transparent;
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.3;
  white-space: nowrap;
  transition: background .16s ease, border-color .16s ease, color .16s ease, transform .16s ease;
}
[data-no996-views] .u04-btn:active { transform: translateY(1px); }
[data-no996-views] .u04-btn svg { flex: none; }
[data-no996-views] .u04-btn-primary {
  background: var(--u04-tone);
  border-color: color-mix(in srgb, var(--u04-tone) 80%, var(--u04-ink));
  color: var(--u04-primary-ink);
  box-shadow: 0 10px 20px -14px color-mix(in srgb, var(--u04-tone) 70%, transparent);
}
[data-no996-views] .u04-btn-primary:hover { background: color-mix(in srgb, var(--u04-tone) 88%, var(--u04-ink)); }
[data-no996-views] .u04-btn-soft { background: var(--u04-accent-soft); border-color: color-mix(in srgb, var(--u04-accent) 18%, transparent); color: var(--u04-tone); }
[data-no996-views] .u04-btn-soft:hover { background: color-mix(in srgb, var(--u04-accent) 17%, transparent); }
[data-no996-views] .u04-btn-ghost { background: var(--u04-soft); border-color: var(--u04-card-line); color: var(--u04-ink); }
[data-no996-views] .u04-btn-ghost:hover { background: var(--u04-hover); border-color: var(--u04-line-strong); }
[data-no996-views] .u04-btn-sm { min-height: 30px; padding: 5px 10px; border-radius: 11px; font-size: 12px; }
[data-no996-views] .u04-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding-top: 2px; }
[data-no996-views] .u04-actions .u04-btn { white-space: normal; text-align: center; }

/* 提示条与脚注 */
[data-no996-views] .u04-hint {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  padding: 9px 11px;
  border-radius: 14px;
  border: 1px solid color-mix(in srgb, var(--u04-accent) 14%, transparent);
  background: color-mix(in srgb, var(--u04-accent) 5%, transparent);
  color: var(--u04-muted);
  font-size: 11.5px;
  line-height: 1.65;
}
[data-no996-views] .u04-hint svg { flex: none; margin-top: 2px; color: var(--u04-tone); }
[data-no996-views] .u04-hint p { min-width: 0; overflow-wrap: anywhere; }
[data-no996-views] .u04-footnote { color: var(--u04-muted); font-size: 11px; line-height: 1.65; overflow-wrap: anywhere; }
[data-no996-views] .u04-empty-inline { padding: 10px 4px; color: var(--u04-muted); font-size: 12px; line-height: 1.65; overflow-wrap: anywhere; }

/* 选择列表行 */
[data-no996-views] .u04-list { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
[data-no996-views] .u04-row {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-width: 0;
  padding: 10px 11px;
  border: 1px solid transparent;
  border-radius: 16px;
  background: transparent;
  color: var(--u04-ink);
  text-align: left;
  transition: background .16s ease, border-color .16s ease, box-shadow .16s ease;
}
[data-no996-views] .u04-row:hover { background: var(--u04-hover); }
[data-no996-views] .u04-row[aria-pressed="true"] {
  background: linear-gradient(135deg, var(--u04-accent-soft), color-mix(in srgb, var(--u04-pop) 72%, transparent));
  border-color: color-mix(in srgb, var(--u04-accent) 24%, transparent);
  box-shadow: inset 3px 0 0 var(--u04-accent), 0 8px 20px -18px rgba(24, 36, 52, .5);
}
[data-no996-views] .u04-row-glyph {
  display: grid;
  place-items: center;
  flex: none;
  width: 36px;
  height: 36px;
  border-radius: 12px;
  border: 1px solid var(--u04-card-line);
  background: var(--u04-soft);
  color: var(--u04-muted);
}
[data-no996-views] .u04-row[aria-pressed="true"] .u04-row-glyph {
  background: var(--u04-accent-soft);
  border-color: color-mix(in srgb, var(--u04-accent) 22%, transparent);
  color: var(--u04-tone);
}
[data-no996-views] .u04-row-copy { display: flex; flex: 1; flex-direction: column; gap: 2px; min-width: 0; }
[data-no996-views] .u04-row-title-line { display: flex; flex-wrap: wrap; align-items: center; gap: 5px 8px; min-width: 0; }
[data-no996-views] .u04-row-title { color: var(--u04-ink); font-size: 13px; font-weight: 600; overflow-wrap: anywhere; }
[data-no996-views] .u04-row-sub { color: var(--u04-muted); font-size: 12px; line-height: 1.55; overflow-wrap: anywhere; }
[data-no996-views] .u04-row-meta { color: var(--u04-muted); font-size: 10.5px; line-height: 1.5; overflow-wrap: anywhere; }
[data-no996-views] .u04-row-chevron { flex: none; color: var(--u04-muted); opacity: .55; }
[data-no996-views] .u04-row[aria-pressed="true"] .u04-row-chevron { color: var(--u04-tone); opacity: 1; }
[data-no996-views] .u04-filter-row { display: flex; flex-wrap: wrap; gap: 6px; }
[data-no996-views] .u04-filter-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: 30px;
  padding: 4px 10px;
  border-radius: 99px;
  border: 1px solid var(--u04-card-line);
  background: var(--u04-soft);
  color: var(--u04-muted);
  font-size: 11.5px;
  font-weight: 600;
  transition: background .16s ease, border-color .16s ease, color .16s ease;
}
[data-no996-views] .u04-filter-chip em {
  display: inline-grid;
  place-items: center;
  min-width: 17px;
  height: 17px;
  padding: 0 4px;
  border-radius: 99px;
  background: color-mix(in srgb, var(--u04-pop) 70%, transparent);
  color: inherit;
  font-size: 10px;
  font-style: normal;
}
[data-no996-views] .u04-filter-chip:hover { color: var(--u04-ink); }
[data-no996-views] .u04-filter-chip[aria-pressed="true"] {
  background: var(--u04-accent-soft);
  border-color: color-mix(in srgb, var(--u04-accent) 26%, transparent);
  color: var(--u04-tone);
}

/* 作用范围标签与层级背景色 */
[data-no996-views] .u04-kind-product { --u04-kind: var(--u04-k-product); }
[data-no996-views] .u04-kind-persona { --u04-kind: var(--u04-k-persona); }
[data-no996-views] .u04-kind-rule { --u04-kind: var(--u04-k-rule); }
[data-no996-views] .u04-kind-fact { --u04-kind: var(--u04-k-fact); }
[data-no996-views] .u04-kind-project { --u04-kind: var(--u04-k-project); }
[data-no996-views] .u04-kind-process { --u04-kind: var(--u04-k-process); }
[data-no996-views] .u04-scope-tag {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  flex: none;
  padding: 2px 7px;
  border-radius: 99px;
  border: 1px solid transparent;
  font-size: 10px;
  font-weight: 600;
  line-height: 1.5;
  white-space: nowrap;
}
[data-no996-views] .u04-scope-global { background: color-mix(in srgb, var(--u04-k-rule) 13%, transparent); border-color: color-mix(in srgb, var(--u04-k-rule) 22%, transparent); color: var(--u04-k-rule); }
[data-no996-views] .u04-scope-project { background: color-mix(in srgb, var(--u04-k-project) 13%, transparent); border-color: color-mix(in srgb, var(--u04-k-project) 22%, transparent); color: var(--u04-k-project); }
[data-no996-views] .u04-scope-session { background: color-mix(in srgb, var(--u04-k-fact) 14%, transparent); border-color: color-mix(in srgb, var(--u04-k-fact) 24%, transparent); color: var(--u04-k-fact); }
[data-no996-views] .u04-scope-tag.is-muted { background: transparent; border-color: var(--u04-card-line); color: var(--u04-muted); }

/* 详情面板 */
[data-no996-views] .u04-detail-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; min-width: 0; }
[data-no996-views] .u04-detail-head .u04-eyebrow { margin: 0; }
[data-no996-views] .u04-detail-title { color: var(--u04-ink); font-size: clamp(18px, 1.7vw, 21px); font-weight: 700; letter-spacing: -.02em; line-height: 1.3; overflow-wrap: anywhere; }
[data-no996-views] .u04-detail-subline { margin-top: -5px; color: var(--u04-muted); font-size: 11.5px; line-height: 1.6; overflow-wrap: anywhere; }
[data-no996-views] .u04-detail-summary { color: var(--u04-muted); font-size: 12.5px; line-height: 1.75; overflow-wrap: anywhere; }
[data-no996-views] .u04-detail-section { display: flex; flex-direction: column; gap: 9px; min-width: 0; padding-top: 12px; border-top: 1px solid var(--u04-line); }
[data-no996-views] .u04-section-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 10px; min-width: 0; }
[data-no996-views] .u04-mini-label { display: inline-flex; align-items: center; gap: 5px; color: var(--u04-muted); font-size: 11px; font-weight: 600; letter-spacing: .03em; line-height: 1.5; }
[data-no996-views] .u04-mini-label svg { color: var(--u04-tone); }
[data-no996-views] .u04-meta-row { display: flex; flex-wrap: wrap; gap: 6px; }
[data-no996-views] .u04-rule-quote {
  display: flex;
  gap: 9px;
  padding: 12px 13px;
  border-radius: 16px;
  border: 1px solid var(--u04-card-line);
  background: var(--u04-soft);
  color: var(--u04-ink);
  font-size: 12.5px;
  line-height: 1.75;
}
[data-no996-views] .u04-rule-quote svg { flex: none; margin-top: 3px; color: var(--u04-tone); }
[data-no996-views] .u04-rule-quote p { min-width: 0; overflow-wrap: anywhere; }
[data-no996-views] .u04-facts {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 8px 14px;
  padding: 11px 12px;
  border-radius: 16px;
  border: 1px solid var(--u04-card-line);
  background: var(--u04-soft);
}
[data-no996-views] .u04-facts > div { min-width: 0; }
[data-no996-views] .u04-facts dt { margin-bottom: 2px; color: var(--u04-muted); font-size: 10.5px; letter-spacing: .03em; }
[data-no996-views] .u04-facts dd { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; margin: 0; color: var(--u04-ink); font-size: 11.5px; line-height: 1.6; overflow-wrap: anywhere; }
[data-no996-views] .u04-inline-icon { display: inline-flex; align-items: center; gap: 4px; }
[data-no996-views] .u04-risk { color: var(--u04-danger); font-weight: 600; }
[data-no996-views] .u04-tag-row { display: flex; flex-wrap: wrap; gap: 5px; }
[data-no996-views] .u04-tag {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 99px;
  border: 1px solid var(--u04-card-line);
  background: var(--u04-soft);
  color: var(--u04-muted);
  font-size: 10.5px;
  line-height: 1.6;
  white-space: nowrap;
}
[data-no996-views] .u04-tag-accent { background: var(--u04-accent-soft); border-color: color-mix(in srgb, var(--u04-accent) 18%, transparent); color: var(--u04-tone); }
[data-no996-views] .u04-summary-list { display: flex; flex-direction: column; gap: 8px; }
[data-no996-views] .u04-summary-item {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  padding: 9px 11px;
  border-radius: 14px;
  border: 1px solid var(--u04-card-line);
  background: var(--u04-soft);
}
[data-no996-views] .u04-summary-item p { color: var(--u04-ink); font-size: 12px; line-height: 1.72; overflow-wrap: anywhere; }

/* 作用范围页 */
[data-no996-views] .u04-scope-list { display: flex; flex-direction: column; gap: 8px; }
[data-no996-views] .u04-scope-index {
  display: grid;
  place-items: center;
  flex: none;
  width: 30px;
  height: 30px;
  border-radius: 11px;
  border: 1px solid var(--u04-card-line);
  background: var(--u04-soft);
  color: var(--u04-muted);
  font-size: 12px;
  font-weight: 700;
}
[data-no996-views] .u04-scope-row[aria-pressed="true"] .u04-scope-index { background: var(--u04-tone); border-color: transparent; color: var(--u04-primary-ink); }
[data-no996-views] .u04-scope-count { padding: 1px 7px; border-radius: 99px; background: var(--u04-soft); color: var(--u04-muted); font-size: 10px; white-space: nowrap; }
[data-no996-views] .u04-row[aria-pressed="true"] .u04-scope-count { background: color-mix(in srgb, var(--u04-pop) 74%, transparent); color: var(--u04-tone); }
[data-no996-views] .u04-scope-track { display: flex; align-items: center; gap: 6px; padding: 2px 4px 0; color: var(--u04-muted); font-size: 10.5px; }
[data-no996-views] .u04-scope-track-node { padding: 3px 9px; border-radius: 99px; border: 1px solid var(--u04-card-line); background: var(--u04-soft); white-space: nowrap; }
[data-no996-views] .u04-scope-track i { flex: 1; min-width: 12px; height: 1px; background: linear-gradient(90deg, transparent, var(--u04-line-strong), transparent); }
[data-no996-views] .u04-switch-list { display: flex; flex-direction: column; gap: 8px; padding: 0; list-style: none; }
[data-no996-views] .u04-switch-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  align-items: center;
  gap: 8px;
  padding: 9px 10px;
  border-radius: 14px;
  border: 1px solid var(--u04-card-line);
  background: var(--u04-soft);
}
[data-no996-views] .u04-switch-copy { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
[data-no996-views] .u04-switch-title { color: var(--u04-ink); font-size: 12.5px; font-weight: 600; overflow-wrap: anywhere; }
[data-no996-views] .u04-switch-sub { color: var(--u04-muted); font-size: 11px; line-height: 1.55; overflow-wrap: anywhere; }
[data-no996-views] .u04-switch-state { color: var(--u04-muted); font-size: 10px; white-space: nowrap; }
[data-no996-views] .u04-switch-state.is-on { color: var(--u04-tone); font-weight: 600; }
[data-no996-views] .u04-switch {
  position: relative;
  flex: none;
  width: 38px;
  height: 22px;
  padding: 0;
  border-radius: 99px;
  border: 1px solid var(--u04-line-strong);
  background: color-mix(in srgb, var(--u04-muted) 16%, var(--u04-soft));
  transition: background .16s ease, border-color .16s ease;
}
[data-no996-views] .u04-switch[aria-checked="true"] { background: var(--u04-tone); border-color: color-mix(in srgb, var(--u04-tone) 78%, var(--u04-ink)); }
[data-no996-views] .u04-switch-thumb {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #ffffff;
  box-shadow: 0 1px 4px rgba(15, 23, 42, .28);
  transition: transform .16s ease;
}
[data-no996-views] .u04-switch[aria-checked="true"] .u04-switch-thumb { transform: translateX(16px); }

/* 提案对照 */
[data-no996-views] .u04-diff { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; }
[data-no996-views] .u04-diff-col {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  padding: 11px 12px;
  border-radius: 16px;
  border: 1px solid var(--u04-card-line);
  font-size: 11.5px;
  line-height: 1.7;
}
[data-no996-views] .u04-diff-col p { min-width: 0; overflow-wrap: anywhere; }
[data-no996-views] .u04-diff-before { background: var(--u04-soft); color: var(--u04-muted); }
[data-no996-views] .u04-diff-after { background: var(--u04-accent-soft); border-color: color-mix(in srgb, var(--u04-accent) 22%, transparent); color: var(--u04-ink); }
[data-no996-views] .u04-diff-after .u04-mini-label { color: var(--u04-tone); }
[data-no996-views] .u04-evidence {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 11px 12px;
  border-left: 3px solid color-mix(in srgb, var(--u04-accent) 45%, transparent);
  border-radius: 0 14px 14px 0;
  background: var(--u04-soft);
}
[data-no996-views] .u04-evidence p { color: var(--u04-ink); font-size: 12px; line-height: 1.75; overflow-wrap: anywhere; }

/* 神经记忆图谱 */
[data-no996-views] .u04-legend { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; }
[data-no996-views] .u04-legend-item { display: inline-flex; align-items: center; gap: 4px; color: var(--u04-muted); font-size: 10px; white-space: nowrap; }
[data-no996-views] .u04-legend-item i { display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: var(--u04-kind, var(--u04-muted)); }
[data-no996-views] .u04-graph-stage {
  position: relative;
  overflow: hidden;
  border-radius: 18px;
  border: 1px solid var(--u04-card-line);
  background:
    radial-gradient(60% 70% at 50% 45%, color-mix(in srgb, var(--u04-accent) 8%, transparent), transparent 72%),
    linear-gradient(180deg, color-mix(in srgb, var(--u04-surface-soft) 75%, var(--u04-pop)), var(--u04-soft));
}
[data-no996-views] .u04-graph-stage::before {
  content: '';
  position: absolute;
  inset: 0;
  background-image: radial-gradient(color-mix(in srgb, var(--u04-muted) 24%, transparent) 1px, transparent 1.2px);
  background-size: 16px 16px;
  opacity: .35;
  pointer-events: none;
}
[data-no996-views] .u04-graph-svg { position: relative; display: block; width: 100%; height: auto; max-height: 420px; aspect-ratio: 100 / 60; }
[data-no996-views] .u04-graph-edge { stroke: color-mix(in srgb, var(--u04-muted) 38%, transparent); stroke-width: .32; transition: stroke .16s ease; }
[data-no996-views] .u04-graph-edge.is-active { stroke: color-mix(in srgb, var(--u04-accent) 62%, transparent); stroke-width: .5; }
[data-no996-views] .u04-graph-node { cursor: pointer; outline: none; }
[data-no996-views] .u04-node-hit { fill: transparent; }
[data-no996-views] .u04-node-ring { fill: var(--u04-card-bg); stroke: var(--u04-kind); stroke-width: .45; transition: stroke .16s ease, fill .16s ease; }
[data-no996-views] .u04-node-dot { fill: var(--u04-kind); }
[data-no996-views] .u04-node-label {
  fill: var(--u04-ink);
  font-size: 2.7px;
  font-weight: 600;
  paint-order: stroke;
  stroke: var(--u04-card-bg);
  stroke-width: 1.1px;
  stroke-linejoin: round;
  pointer-events: none;
  user-select: none;
}
[data-no996-views] .u04-graph-node:hover .u04-node-ring { stroke-width: .7; }
[data-no996-views] .u04-graph-node.is-selected .u04-node-ring { fill: var(--u04-accent-soft); stroke: var(--u04-accent); stroke-width: .85; }
[data-no996-views] .u04-graph-node.is-selected .u04-node-dot { fill: var(--u04-tone); }
[data-no996-views] .u04-graph-node.is-selected .u04-node-label { fill: var(--u04-tone); font-weight: 700; }
[data-no996-views] .u04-graph-node:focus-visible .u04-node-ring { stroke: var(--u04-accent); stroke-width: .95; }
[data-no996-views] .u04-node-strip { display: flex; flex-wrap: wrap; gap: 6px; }
[data-no996-views] .u04-node-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: 30px;
  padding: 4px 9px;
  border-radius: 99px;
  border: 1px solid var(--u04-card-line);
  background: var(--u04-soft);
  color: var(--u04-muted);
  font-size: 11px;
  font-weight: 600;
  transition: background .16s ease, border-color .16s ease, color .16s ease;
}
[data-no996-views] .u04-node-chip i { display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: var(--u04-kind, var(--u04-muted)); }
[data-no996-views] .u04-node-chip em { color: var(--u04-muted); font-size: 9.5px; font-style: normal; font-weight: 500; }
[data-no996-views] .u04-node-chip:hover { color: var(--u04-ink); background: var(--u04-hover); }
[data-no996-views] .u04-node-chip[aria-pressed="true"] {
  background: var(--u04-accent-soft);
  border-color: color-mix(in srgb, var(--u04-accent) 28%, transparent);
  color: var(--u04-tone);
}
[data-no996-views] .u04-node-chip[aria-pressed="true"] em { color: var(--u04-tone); }
[data-no996-views] .u04-related-list { display: flex; flex-direction: column; gap: 5px; }
[data-no996-views] .u04-related-row {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto auto;
  align-items: center;
  gap: 7px;
  width: 100%;
  padding: 7px 9px;
  border-radius: 12px;
  border: 1px solid var(--u04-card-line);
  background: var(--u04-soft);
  color: var(--u04-ink);
  font-size: 11.5px;
  text-align: left;
  transition: background .16s ease, border-color .16s ease;
}
[data-no996-views] .u04-related-row:hover { background: var(--u04-hover); border-color: var(--u04-line-strong); }
[data-no996-views] .u04-related-dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: var(--u04-kind, var(--u04-muted)); }
[data-no996-views] .u04-related-name { min-width: 0; font-weight: 600; overflow-wrap: anywhere; }
[data-no996-views] .u04-related-row em { color: var(--u04-muted); font-size: 10px; font-style: normal; white-space: nowrap; }
[data-no996-views] .u04-related-row svg { color: var(--u04-muted); }

/* 全部文档：分类与搜索 */
[data-no996-views] .u04-cat-list { display: flex; flex-direction: column; gap: 12px; }
[data-no996-views] .u04-cat-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  padding: 12px;
  border-radius: 18px;
  border: 1px solid var(--u04-card-line);
  background: var(--u04-soft);
}
[data-no996-views] .u04-cat-head { display: flex; align-items: center; gap: 9px; min-width: 0; }
[data-no996-views] .u04-cat-glyph {
  display: grid;
  place-items: center;
  flex: none;
  width: 34px;
  height: 34px;
  border-radius: 12px;
  border: 1px solid var(--u04-card-line);
  background: var(--u04-card-bg);
  color: var(--u04-tone);
}
[data-no996-views] .u04-cat-copy { flex: 1; min-width: 0; }
[data-no996-views] .u04-cat-copy h3 { color: var(--u04-ink); font-size: 13px; font-weight: 700; }
[data-no996-views] .u04-cat-copy p { color: var(--u04-muted); font-size: 11px; line-height: 1.55; overflow-wrap: anywhere; }
[data-no996-views] .u04-cat-count {
  flex: none;
  padding: 2px 8px;
  border-radius: 99px;
  border: 1px solid var(--u04-card-line);
  background: var(--u04-card-bg);
  color: var(--u04-muted);
  font-size: 10px;
  white-space: nowrap;
}
[data-no996-views] .u04-cat-group .u04-row { background: color-mix(in srgb, var(--u04-card-bg) 60%, transparent); }
[data-no996-views] .u04-cat-group .u04-row:hover { background: var(--u04-card-bg); }
[data-no996-views] .u04-cat-group .u04-row[aria-pressed="true"] { background: linear-gradient(135deg, var(--u04-accent-soft), var(--u04-card-bg)); }
[data-no996-views] .u04-search-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; min-width: 0; }
[data-no996-views] .u04-search {
  display: flex;
  align-items: center;
  gap: 7px;
  flex: 1 1 220px;
  min-width: 0;
  min-height: 36px;
  padding: 0 11px;
  border-radius: 14px;
  border: 1px solid var(--u04-card-line);
  background: var(--u04-soft);
  color: var(--u04-muted);
}
[data-no996-views] .u04-search:focus-within {
  border-color: color-mix(in srgb, var(--u04-accent) 45%, transparent);
  background: var(--u04-card-bg);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--u04-accent) 18%, transparent);
}
[data-no996-views] .u04-search svg { flex: none; }
[data-no996-views] .u04-search input { flex: 1; min-width: 0; width: 100%; height: 34px; padding: 0; border: 0; outline: none; background: transparent; color: var(--u04-ink); font-size: 12.5px; }
[data-no996-views] .u04-search input::placeholder { color: var(--u04-muted); opacity: .85; }
[data-no996-views] .u04-search input:focus-visible { outline: none; }
[data-no996-views] .u04-search-count { color: var(--u04-muted); font-size: 11px; white-space: nowrap; }
[data-no996-views] .u04-empty { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 26px 12px; text-align: center; }
[data-no996-views] .u04-empty-icon {
  display: grid;
  place-items: center;
  width: 46px;
  height: 46px;
  border-radius: 16px;
  border: 1px solid var(--u04-card-line);
  background: var(--u04-soft);
  color: var(--u04-muted);
}
[data-no996-views] .u04-empty h3 { font-size: 14px; font-weight: 700; }
[data-no996-views] .u04-empty p { max-width: 30ch; color: var(--u04-muted); font-size: 12px; line-height: 1.7; overflow-wrap: anywhere; }
[data-no996-views] .u04-empty .u04-btn { margin-top: 6px; }

/* 产品与规则 */
[data-no996-views] .u04-rule-box {
  padding: 12px;
  border-radius: 16px;
  border: 1px solid color-mix(in srgb, var(--u04-ok) 22%, transparent);
  background: color-mix(in srgb, var(--u04-ok) 6%, var(--u04-soft));
}
[data-no996-views] .u04-rule-box .u04-mini-label,
[data-no996-views] .u04-rule-box .u04-mini-label svg { color: var(--u04-ok); }
[data-no996-views] .u04-rule-list { display: flex; flex-direction: column; gap: 6px; padding-left: 18px; color: var(--u04-ink); font-size: 12px; line-height: 1.7; }
[data-no996-views] .u04-rule-list li { padding-left: 2px; overflow-wrap: anywhere; }
[data-no996-views] .u04-rule-list li::marker { color: var(--u04-ok); font-size: 11px; font-weight: 700; }
[data-no996-views] .u04-group-head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 9px; padding: 0 2px; }
[data-no996-views] .u04-group-title { color: var(--u04-ink); font-size: 12.5px; font-weight: 700; }
[data-no996-views] .u04-group-hint { color: var(--u04-muted); font-size: 11px; }

/* 人设与写作风格 */
[data-no996-views] .u04-persona-card {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: start;
  gap: 10px 12px;
  padding: 14px;
  border-radius: 18px;
  border: 1px solid color-mix(in srgb, var(--u04-accent) 16%, var(--u04-card-line));
  background: linear-gradient(140deg, var(--u04-accent-soft), color-mix(in srgb, var(--u04-soft) 78%, transparent));
}
[data-no996-views] .u04-persona-avatar {
  display: grid;
  place-items: center;
  width: 46px;
  height: 46px;
  border-radius: 16px;
  background: var(--u04-tone);
  color: var(--u04-primary-ink);
  font-size: 20px;
  font-weight: 700;
  box-shadow: 0 12px 24px -16px color-mix(in srgb, var(--u04-tone) 70%, transparent);
}
[data-no996-views] .u04-persona-copy { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
[data-no996-views] .u04-persona-copy h3 { font-size: 14px; font-weight: 700; letter-spacing: -.01em; overflow-wrap: anywhere; }
[data-no996-views] .u04-persona-role { color: var(--u04-tone); font-size: 11px; font-weight: 600; }
[data-no996-views] .u04-persona-positioning { color: var(--u04-muted); font-size: 11.5px; line-height: 1.65; overflow-wrap: anywhere; }
[data-no996-views] .u04-pref-list { display: flex; flex-direction: column; gap: 6px; padding: 0; list-style: none; }
[data-no996-views] .u04-pref-item {
  display: grid;
  grid-template-columns: 56px minmax(0, 1fr);
  align-items: start;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 14px;
  border: 1px solid var(--u04-card-line);
  background: var(--u04-soft);
}
[data-no996-views] .u04-pref-scene {
  display: inline-flex;
  justify-content: center;
  padding: 2px 7px;
  border-radius: 99px;
  border: 1px solid var(--u04-card-line);
  background: var(--u04-card-bg);
  color: var(--u04-muted);
  font-size: 10.5px;
  font-weight: 600;
  white-space: nowrap;
}
[data-no996-views] .u04-pref-cols { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
[data-no996-views] .u04-pref-good,
[data-no996-views] .u04-pref-bad { display: flex; align-items: flex-start; gap: 5px; font-size: 11.5px; line-height: 1.6; overflow-wrap: anywhere; }
[data-no996-views] .u04-pref-good { color: var(--u04-ok); }
[data-no996-views] .u04-pref-bad { color: var(--u04-muted); }
[data-no996-views] .u04-pref-good svg,
[data-no996-views] .u04-pref-bad svg { flex: none; margin-top: 2.5px; }
[data-no996-views] .u04-excerpt {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px 13px;
  border-radius: 16px;
  border: 1px solid var(--u04-card-line);
  background: linear-gradient(160deg, var(--u04-soft), var(--u04-card-bg));
  color: var(--u04-ink);
}
[data-no996-views] .u04-excerpt > svg { color: var(--u04-tone); }
[data-no996-views] .u04-excerpt p { white-space: pre-line; font-size: 12px; line-height: 1.8; overflow-wrap: anywhere; }
[data-no996-views] .u04-excerpt cite { color: var(--u04-muted); font-size: 10.5px; font-style: normal; }

/* 项目资料与手册 */
[data-no996-views] .u04-project-picker { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 8px; }
[data-no996-views] .u04-project-btn {
  display: flex;
  align-items: center;
  gap: 9px;
  width: 100%;
  min-width: 0;
  padding: 10px 11px;
  border-radius: 16px;
  border: 1px solid var(--u04-card-line);
  background: var(--u04-soft);
  text-align: left;
  transition: background .16s ease, border-color .16s ease, box-shadow .16s ease;
}
[data-no996-views] .u04-project-btn:hover { background: var(--u04-hover); }
[data-no996-views] .u04-project-btn[aria-pressed="true"] {
  background: linear-gradient(135deg, var(--u04-accent-soft), color-mix(in srgb, var(--u04-pop) 72%, transparent));
  border-color: color-mix(in srgb, var(--u04-accent) 26%, transparent);
  box-shadow: var(--u04-shadow);
}
[data-no996-views] .u04-project-btn[aria-pressed="true"] .u04-row-glyph {
  background: var(--u04-accent-soft);
  border-color: color-mix(in srgb, var(--u04-accent) 22%, transparent);
  color: var(--u04-tone);
}
[data-no996-views] .u04-fact-chips { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 8px; }
[data-no996-views] .u04-fact-chip { min-width: 0; padding: 9px 10px; border-radius: 14px; border: 1px solid var(--u04-card-line); background: var(--u04-soft); }
[data-no996-views] .u04-fact-chip dt { margin-bottom: 2px; color: var(--u04-muted); font-size: 10px; letter-spacing: .03em; }
[data-no996-views] .u04-fact-chip dd { margin: 0; color: var(--u04-ink); font-size: 11.5px; line-height: 1.55; overflow-wrap: anywhere; }
[data-no996-views] .u04-check-list { display: flex; flex-direction: column; gap: 5px; padding: 0; list-style: none; }
[data-no996-views] .u04-check {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 13px;
  border: 1px solid var(--u04-card-line);
  background: var(--u04-soft);
  cursor: pointer;
  transition: background .16s ease, border-color .16s ease;
}
[data-no996-views] .u04-check:hover { background: var(--u04-hover); }
[data-no996-views] .u04-check input { position: absolute; width: 1px; height: 1px; margin: 0; opacity: 0; pointer-events: none; }
[data-no996-views] .u04-check-box {
  display: grid;
  place-items: center;
  flex: none;
  width: 18px;
  height: 18px;
  margin-top: 1px;
  border-radius: 6px;
  border: 1.5px solid var(--u04-line-strong);
  background: var(--u04-card-bg);
  color: var(--u04-primary-ink);
  transition: background .16s ease, border-color .16s ease;
}
[data-no996-views] .u04-check-box svg { opacity: 0; transform: scale(.7); transition: opacity .12s ease, transform .12s ease; }
[data-no996-views] .u04-check input:checked + .u04-check-box { background: var(--u04-tone); border-color: var(--u04-tone); }
[data-no996-views] .u04-check input:checked + .u04-check-box svg { opacity: 1; transform: scale(1); }
[data-no996-views] .u04-check input:focus-visible + .u04-check-box { outline: 2px solid var(--u04-accent); outline-offset: 2px; }
[data-no996-views] .u04-check-text { color: var(--u04-ink); font-size: 12px; line-height: 1.6; overflow-wrap: anywhere; }
[data-no996-views] .u04-check input:checked ~ .u04-check-text { color: var(--u04-muted); }

/* 3D 书架（纯 CSS 透视） */
[data-no996-views] .u04-shelf-scene { min-width: 0; }
[data-no996-views] .u04-shelf-scene-empty {
  padding: 22px 12px;
  border-radius: 18px;
  border: 1px dashed var(--u04-card-line);
  background: var(--u04-soft);
  text-align: center;
}
[data-no996-views] .u04-shelf-perspective {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 14px 12px 16px;
  border-radius: 20px;
  border: 1px solid var(--u04-card-line);
  background: linear-gradient(180deg, color-mix(in srgb, var(--u04-surface-soft) 68%, var(--u04-pop)), var(--u04-soft));
  perspective: 1100px;
  overflow: hidden;
}
[data-no996-views] .u04-shelf-layer { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
[data-no996-views] .u04-shelf-label { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 8px; padding: 0 4px; }
[data-no996-views] .u04-shelf-index { color: var(--u04-tone); font-size: 10px; font-weight: 700; letter-spacing: .04em; white-space: nowrap; }
[data-no996-views] .u04-shelf-title { color: var(--u04-ink); font-size: 12px; font-weight: 700; }
[data-no996-views] .u04-shelf-count { color: var(--u04-muted); font-size: 10.5px; }
[data-no996-views] .u04-shelf-board {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 10px;
  min-height: 156px;
  padding: 16px 16px 12px;
  border-radius: 16px 16px 12px 12px;
  border: 1px solid var(--u04-card-line);
  background: linear-gradient(180deg, color-mix(in srgb, var(--u04-pop) 42%, transparent), color-mix(in srgb, var(--u04-accent) 5%, var(--u04-soft)));
  box-shadow: inset 0 10px 20px -16px rgba(24, 36, 52, .36);
  transform: rotateX(2.4deg);
  transform-origin: 50% 100%;
}
[data-no996-views] .u04-shelf-edge {
  position: absolute;
  left: 8px;
  right: 8px;
  bottom: -6px;
  height: 9px;
  border-radius: 0 0 10px 10px;
  background: linear-gradient(180deg, color-mix(in srgb, var(--u04-accent) 20%, var(--u04-soft)), color-mix(in srgb, var(--u04-ink) 22%, var(--u04-soft)));
  box-shadow: 0 10px 16px -12px rgba(20, 30, 45, .55);
}
[data-no996-views] .u04-book {
  --u04-book: #8a5c43;
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  flex: none;
  width: 58px;
  height: 132px;
  padding: 18px 0 12px;
  border: 0;
  border-radius: 7px 7px 4px 4px;
  background: linear-gradient(90deg, color-mix(in srgb, var(--u04-book) 74%, #000000), var(--u04-book) 28%, color-mix(in srgb, var(--u04-book) 86%, #ffffff) 62%, color-mix(in srgb, var(--u04-book) 72%, #000000));
  color: #fdf8f2;
  box-shadow: 0 12px 18px -12px rgba(18, 26, 38, .65), inset 0 1px 0 rgba(255, 255, 255, .28), inset -2px 0 0 rgba(0, 0, 0, .18);
  transform-origin: 50% 100%;
  transition: transform .18s ease, box-shadow .18s ease, filter .18s ease;
}
[data-no996-views] .u04-book:nth-child(3n+2) { height: 118px; }
[data-no996-views] .u04-book:nth-child(3n+3) { width: 54px; height: 142px; }
[data-no996-views] .u04-book-tone-1 { --u04-book: #8a5c43; }
[data-no996-views] .u04-book-tone-2 { --u04-book: #526f6d; }
[data-no996-views] .u04-book-tone-3 { --u04-book: #5a5578; }
[data-no996-views] .u04-book:hover { transform: translateY(-4px); filter: saturate(1.06); }
[data-no996-views] .u04-book[aria-pressed="true"] {
  transform: translateY(-8px) rotate(-1deg);
  box-shadow: 0 0 0 2px var(--u04-accent), 0 18px 22px -12px rgba(18, 26, 38, .7);
}
[data-no996-views] .u04-book-band {
  position: absolute;
  top: 10px;
  left: 8px;
  right: 8px;
  height: 2px;
  border-radius: 2px;
  background: rgba(255, 248, 240, .52);
  box-shadow: 0 5px 0 rgba(255, 248, 240, .24);
}
[data-no996-views] .u04-book-spine {
  writing-mode: vertical-rl;
  text-orientation: mixed;
  letter-spacing: .12em;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.2;
  white-space: nowrap;
  text-shadow: 0 1px 1px rgba(0, 0, 0, .25);
}
[data-no996-views] .u04-book-dot { position: absolute; bottom: 9px; left: 50%; width: 5px; height: 5px; margin-left: -2.5px; border-radius: 50%; background: rgba(255, 248, 240, .55); }
[data-no996-views] .u04-shelf-empty { display: inline-flex; align-items: center; align-self: center; min-height: 60px; padding: 0 8px 38px; color: var(--u04-muted); font-size: 11px; }
[data-no996-views] .u04-shelf-scene.is-compact .u04-shelf-perspective { gap: 10px; padding: 10px 10px 12px; border-radius: 16px; }
[data-no996-views] .u04-shelf-scene.is-compact .u04-shelf-board { gap: 8px; min-height: 112px; padding: 12px 12px 9px; }
[data-no996-views] .u04-shelf-scene.is-compact .u04-book { width: 46px; height: 96px; padding: 14px 0 10px; }
[data-no996-views] .u04-shelf-scene.is-compact .u04-book:nth-child(3n+2) { height: 86px; }
[data-no996-views] .u04-shelf-scene.is-compact .u04-book:nth-child(3n+3) { width: 44px; height: 102px; }
[data-no996-views] .u04-shelf-scene.is-compact .u04-book-spine { font-size: 10.5px; letter-spacing: .09em; }

/* 窄屏堆叠：按内容容器宽度自适应，不因外壳侧栏或助手宽度而横向溢出 */
@container u04 (max-width: 820px) {
  [data-no996-views] .u04-workbench { grid-template-columns: minmax(0, 1fr); }
  [data-no996-views] .u04-detail-title { font-size: clamp(18px, 4.2vw, 21px); }
}
@container u04 (min-width: 1180px) {
  [data-no996-views] .u04-diff { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@container u04 (max-width: 560px) {
  [data-no996-views] .u04-pane,
  [data-no996-views] .u04-detail { gap: 11px; padding: 14px; border-radius: 18px; }
  [data-no996-views] .u04-lead { gap: 10px; margin-bottom: 12px; }
  [data-no996-views] .u04-row { gap: 8px; padding: 9px; border-radius: 14px; }
  [data-no996-views] .u04-row-glyph { width: 32px; height: 32px; border-radius: 11px; }
  [data-no996-views] .u04-persona-card { grid-template-columns: auto minmax(0, 1fr); }
  [data-no996-views] .u04-persona-card > .u04-btn { grid-column: 1 / -1; justify-self: start; }
  [data-no996-views] .u04-pref-item { grid-template-columns: minmax(0, 1fr); }
  [data-no996-views] .u04-pref-scene { justify-self: start; }
  [data-no996-views] .u04-switch-row { grid-template-columns: minmax(0, 1fr) auto; }
  [data-no996-views] .u04-switch-copy { grid-column: 1; grid-row: 1; }
  [data-no996-views] .u04-switch-state { grid-column: 1; grid-row: 2; }
  [data-no996-views] .u04-switch { grid-column: 2; grid-row: 1 / span 2; }
  [data-no996-views] .u04-facts { grid-template-columns: minmax(0, 1fr); }
  [data-no996-views] .u04-project-picker { grid-template-columns: minmax(0, 1fr); }
  [data-no996-views] .u04-scope-track { flex-wrap: wrap; }
  [data-no996-views] .u04-shelf-perspective { gap: 12px; padding: 10px 9px 12px; perspective: none; }
  [data-no996-views] .u04-shelf-board { gap: 8px; min-height: 132px; padding: 12px 11px 10px; transform: none; }
  [data-no996-views] .u04-book { width: 48px; height: 108px; }
  [data-no996-views] .u04-book:nth-child(3n+2) { height: 98px; }
  [data-no996-views] .u04-book:nth-child(3n+3) { width: 46px; height: 114px; }
  [data-no996-views] .u04-book-spine { font-size: 11px; letter-spacing: .1em; }
  [data-no996-views] .u04-shelf-scene.is-compact .u04-book { width: 42px; height: 90px; }
  [data-no996-views] .u04-shelf-scene.is-compact .u04-book:nth-child(3n+2) { height: 82px; }
  [data-no996-views] .u04-shelf-scene.is-compact .u04-book:nth-child(3n+3) { width: 40px; height: 96px; }
  [data-no996-views] .u04-shelf-scene.is-compact .u04-book-spine { font-size: 10px; }
  [data-no996-views] .u04-book:hover { transform: translateY(-3px); }
  [data-no996-views] .u04-book[aria-pressed="true"] { transform: translateY(-5px); }
  [data-no996-views] .u04-node-label { font-size: 3px; }
}
@media (prefers-reduced-motion: reduce) {
  [data-no996-views] .u04 *,
  [data-no996-views] .u04 *::before,
  [data-no996-views] .u04 *::after { transition: none !important; animation: none !important; }
  [data-no996-views] .u04-book,
  [data-no996-views] .u04-book:hover,
  [data-no996-views] .u04-book[aria-pressed="true"] { transform: none !important; }
  [data-no996-views] .u04-shelf-board { transform: none !important; }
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
 * UI-07 系统五视图局部样式：偏好设置 / 模型与服务 / 权限审批 / 插件管理 / 自动化任务。
 * 所有规则限定在 .u07 作用域内，只消费外壳与全局语义令牌（--swb-*），
 * 浅深主题由令牌自动切换；不覆盖外壳、不引入外部资源、不写内联样式。
 */

[data-no996-views] .u07,
[data-no996-views] .u07 *,
[data-no996-views] .u07 *::before,
[data-no996-views] .u07 *::after { box-sizing: border-box; }

[data-no996-views] .u07 {
  --u07-pane: var(--swb-surface-soft, #f0f1f4);
  --u07-item: var(--swb-surface, #fcfcfd);
  --u07-inset: var(--swb-surface-soft, #f0f1f4);
  --u07-line: var(--swb-line, rgba(9, 9, 11, .07));
  --u07-line-strong: var(--swb-line-strong, rgba(5, 29, 67, .13));
  --u07-ink: var(--swb-ink, var(--foreground, #0a0b0d));
  --u07-muted: var(--swb-muted, var(--muted-foreground, #63666e));
  --u07-accent: var(--swb-accent, var(--primary, #ff6400));
  --u07-tone: var(--swb-tone, var(--primary, #ff6400));
  --u07-accent-soft: var(--swb-accent-soft, rgba(255, 100, 0, .1));
  --u07-hover: var(--swb-hover, rgba(5, 29, 67, .05));
  --u07-on-accent: var(--primary-foreground, #ffffff);
  --u07-ok: #248a5e;
  --u07-ok-soft: color-mix(in srgb, #2fa273 14%, transparent);
  --u07-warn: #9a6408;
  --u07-warn-soft: color-mix(in srgb, #d98a1f 15%, transparent);
  --u07-danger: #c22a2a;
  --u07-danger-soft: color-mix(in srgb, #dc2626 12%, transparent);
  --u07-pane-shadow: 0 18px 38px -32px rgba(24, 35, 52, .36);
  --u07-item-shadow: 0 1px 0 rgba(255, 255, 255, .8) inset, 0 10px 22px -20px rgba(24, 35, 52, .28);
  --u07-ease: cubic-bezier(.22, .8, .3, 1);
  container-type: inline-size;
  container-name: u07;
  position: relative;
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 16px;
  width: 100%;
  min-width: 0;
  max-width: 100%;
  padding: 2px 0 10px;
  color: var(--u07-ink);
  font-size: 13.5px;
  line-height: 1.55;
  text-align: left;
}

:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .u07 {
  --u07-pane: color-mix(in srgb, var(--swb-surface-soft, #24262a) 62%, var(--swb-surface, #1b1c1f) 38%);
  --u07-item: var(--swb-surface-soft, #24262a);
  --u07-inset: color-mix(in srgb, var(--swb-surface-soft, #24262a) 70%, var(--swb-surface, #1b1c1f) 30%);
  --u07-line: var(--swb-line, rgba(255, 255, 255, .075));
  --u07-line-strong: var(--swb-line-strong, rgba(255, 255, 255, .13));
  --u07-ink: var(--swb-ink, #f5f6f7);
  --u07-muted: var(--swb-muted, #9a9fa8);
  --u07-tone: var(--swb-tone, #ff9a52);
  --u07-accent-soft: var(--swb-accent-soft, rgba(255, 100, 0, .16));
  --u07-hover: var(--swb-hover, rgba(255, 255, 255, .06));
  --u07-ok: #6fd1a1;
  --u07-ok-soft: color-mix(in srgb, #2fa273 20%, transparent);
  --u07-warn: #efb35f;
  --u07-warn-soft: color-mix(in srgb, #d98a1f 20%, transparent);
  --u07-danger: #ff8d8d;
  --u07-danger-soft: color-mix(in srgb, #dc2626 22%, transparent);
  --u07-pane-shadow: 0 18px 42px -30px rgba(0, 0, 0, .8);
  --u07-item-shadow: 0 1px 0 rgba(255, 255, 255, .05) inset, 0 12px 26px -22px rgba(0, 0, 0, .7);
}

[data-no996-views] .u07 h2,
[data-no996-views] .u07 h3,
[data-no996-views] .u07 h4,
[data-no996-views] .u07 p { margin: 0; }

[data-no996-views] .u07 button,
[data-no996-views] .u07 input,
[data-no996-views] .u07 select,
[data-no996-views] .u07 textarea { font: inherit; color: inherit; }
[data-no996-views] .u07 button { cursor: pointer; }
[data-no996-views] .u07 button:focus-visible,
[data-no996-views] .u07 input:focus-visible,
[data-no996-views] .u07 select:focus-visible,
[data-no996-views] .u07 textarea:focus-visible {
  outline: 2px solid var(--u07-accent);
  outline-offset: 2px;
}
[data-no996-views] .u07 button:disabled { cursor: not-allowed; opacity: .48; }
[data-no996-views] .u07 svg { flex: none; }

/* 导语 */
[data-no996-views] .u07 .u07-lead {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px 16px;
  min-width: 0;
}
[data-no996-views] .u07 .u07-lead-copy { flex: 1 1 260px; min-width: 0; }
[data-no996-views] .u07 .u07-eyebrow {
  display: block;
  margin-bottom: 4px;
  color: var(--u07-muted);
  font-size: 11px;
  letter-spacing: .06em;
  line-height: 1.5;
}
[data-no996-views] .u07 .u07-lead-title {
  color: var(--u07-ink);
  font-size: clamp(20px, 2vw, 26px);
  font-weight: 700;
  letter-spacing: -.025em;
  line-height: 1.25;
  overflow-wrap: anywhere;
}
[data-no996-views] .u07 .u07-lead-text {
  max-width: 68ch;
  margin-top: 6px;
  color: var(--u07-muted);
  font-size: 12.5px;
  line-height: 1.75;
  overflow-wrap: anywhere;
}
[data-no996-views] .u07 .u07-lead-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  min-width: 0;
  max-width: 100%;
}

/* 主布局：左内容 + 右详情，窄容器自动折成单列 */
[data-no996-views] .u07 .u07-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(280px, 340px);
  align-items: start;
  gap: 16px;
  min-width: 0;
}
[data-no996-views] .u07 .u07-main-stack {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

[data-no996-views] .u07 .u07-pane {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
  max-width: 100%;
  padding: 18px;
  border: 1px solid var(--u07-line);
  border-radius: 22px;
  background: var(--u07-pane);
  box-shadow: var(--u07-pane-shadow);
}
[data-no996-views] .u07 .u07-inspector { position: relative; }
[data-no996-views] .u07 .u07-pane-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px 12px;
  min-width: 0;
}
[data-no996-views] .u07 .u07-pane-copy { flex: 1 1 180px; min-width: 0; }
[data-no996-views] .u07 .u07-pane-title {
  color: var(--u07-ink);
  font-size: 15px;
  font-weight: 650;
  letter-spacing: -.01em;
  line-height: 1.45;
  overflow-wrap: anywhere;
}
[data-no996-views] .u07 .u07-title-sep { margin: 0 5px; color: var(--u07-muted); font-weight: 400; }
[data-no996-views] .u07 .u07-pane-desc {
  margin-top: 3px;
  color: var(--u07-muted);
  font-size: 12px;
  line-height: 1.7;
  overflow-wrap: anywhere;
}

/* 胶囊与提示 */
[data-no996-views] .u07 .u07-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  max-width: 100%;
  min-width: 0;
  padding: 3px 9px;
  border: 1px solid var(--u07-line);
  border-radius: 99px;
  background: var(--u07-item);
  color: var(--u07-muted);
  font-size: 11px;
  font-weight: 500;
  line-height: 1.5;
  white-space: normal;
  overflow-wrap: anywhere;
  vertical-align: middle;
}
[data-no996-views] .u07 .u07-pill-accent {
  border-color: color-mix(in srgb, var(--u07-accent) 28%, transparent);
  background: var(--u07-accent-soft);
  color: var(--u07-tone);
}
[data-no996-views] .u07 .u07-pill-ok { border-color: color-mix(in srgb, var(--u07-ok) 28%, transparent); background: var(--u07-ok-soft); color: var(--u07-ok); }
[data-no996-views] .u07 .u07-pill-warn { border-color: color-mix(in srgb, var(--u07-warn) 30%, transparent); background: var(--u07-warn-soft); color: var(--u07-warn); }
[data-no996-views] .u07 .u07-pill-danger { border-color: color-mix(in srgb, var(--u07-danger) 30%, transparent); background: var(--u07-danger-soft); color: var(--u07-danger); }
[data-no996-views] .u07 .u07-pill-muted { background: transparent; color: var(--u07-muted); }

[data-no996-views] .u07 .u07-note {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
  max-width: 100%;
  padding: 10px 12px;
  border: 1px solid var(--u07-line);
  border-radius: 14px;
  background: color-mix(in srgb, var(--u07-item) 72%, transparent);
  color: var(--u07-muted);
  font-size: 12px;
  line-height: 1.68;
  overflow-wrap: anywhere;
}
[data-no996-views] .u07 .u07-note-icon { display: inline-flex; flex: none; margin-top: 2px; }
[data-no996-views] .u07 .u07-note-body { min-width: 0; overflow-wrap: anywhere; }
[data-no996-views] .u07 .u07-note-body b { color: var(--u07-ink); font-weight: 650; }
[data-no996-views] .u07 .u07-note-accent {
  border-color: color-mix(in srgb, var(--u07-accent) 24%, transparent);
  background: var(--u07-accent-soft);
  color: var(--u07-tone);
}
[data-no996-views] .u07 .u07-note-accent .u07-note-body b { color: var(--u07-tone); }
[data-no996-views] .u07 .u07-note-info { background: color-mix(in srgb, var(--u07-item) 72%, transparent); }
[data-no996-views] .u07 .u07-note-ok { border-color: color-mix(in srgb, var(--u07-ok) 26%, transparent); background: var(--u07-ok-soft); color: var(--u07-ok); }
[data-no996-views] .u07 .u07-note-ok .u07-note-body b { color: var(--u07-ok); }
[data-no996-views] .u07 .u07-note-warn { border-color: color-mix(in srgb, var(--u07-warn) 28%, transparent); background: var(--u07-warn-soft); color: var(--u07-warn); }
[data-no996-views] .u07 .u07-note-warn .u07-note-body b { color: var(--u07-warn); }
[data-no996-views] .u07 .u07-note-danger { border-color: color-mix(in srgb, var(--u07-danger) 30%, transparent); background: var(--u07-danger-soft); color: var(--u07-danger); }
[data-no996-views] .u07 .u07-note-danger .u07-note-body b { color: var(--u07-danger); }

/* 按钮 */
[data-no996-views] .u07 .u07-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: 0;
  max-width: 100%;
  min-height: 36px;
  padding: 8px 14px;
  border: 1px solid var(--u07-line);
  border-radius: 12px;
  background: var(--u07-item);
  color: var(--u07-ink);
  font-size: 12.5px;
  font-weight: 550;
  line-height: 1.4;
  text-align: center;
  white-space: normal;
  overflow-wrap: anywhere;
  box-shadow: var(--u07-item-shadow);
  transition: background .16s var(--u07-ease), border-color .16s var(--u07-ease), color .16s var(--u07-ease), transform .12s ease;
}
[data-no996-views] .u07 .u07-btn:hover { border-color: var(--u07-line-strong); background: color-mix(in srgb, var(--u07-item) 88%, var(--u07-ink) 4%); }
[data-no996-views] .u07 .u07-btn:active { transform: scale(.985); }
[data-no996-views] .u07 .u07-btn-primary {
  border-color: transparent;
  background: var(--u07-accent);
  color: var(--u07-on-accent);
  box-shadow: 0 12px 24px -16px color-mix(in srgb, var(--u07-accent) 80%, transparent);
}
[data-no996-views] .u07 .u07-btn-primary:hover {
  border-color: transparent;
  background: color-mix(in srgb, var(--u07-accent) 88%, var(--u07-ink) 6%);
  color: var(--u07-on-accent);
}
[data-no996-views] .u07 .u07-btn-soft { background: var(--u07-item); }
[data-no996-views] .u07 .u07-btn-ghost {
  border-color: transparent;
  background: transparent;
  box-shadow: none;
  color: var(--u07-muted);
}
[data-no996-views] .u07 .u07-btn-ghost:hover { background: var(--u07-hover); color: var(--u07-ink); }
[data-no996-views] .u07 .u07-btn-left { align-self: flex-start; justify-content: flex-start; padding-inline: 8px; }
[data-no996-views] .u07 .u07-action-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

/* 分段选择 */
[data-no996-views] .u07 .u07-seg {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  min-width: 0;
  padding: 4px;
  border: 1px solid var(--u07-line);
  border-radius: 14px;
  background: var(--u07-item);
}
[data-no996-views] .u07 .u07-seg-btn {
  display: inline-flex;
  flex: 1 1 auto;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-width: 0;
  max-width: 100%;
  min-height: 32px;
  padding: 5px 11px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: var(--u07-muted);
  font-size: 12.5px;
  line-height: 1.4;
  text-align: center;
  white-space: normal;
  overflow-wrap: anywhere;
  transition: background .16s var(--u07-ease), color .16s var(--u07-ease);
}
[data-no996-views] .u07 .u07-seg-btn:hover { background: var(--u07-hover); color: var(--u07-ink); }
[data-no996-views] .u07 .u07-seg-btn[aria-pressed="true"] {
  background: var(--u07-accent-soft);
  color: var(--u07-tone);
  font-weight: 650;
}

/* 表单 */
[data-no996-views] .u07 .u07-form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 210px), 1fr));
  gap: 12px;
  min-width: 0;
}
[data-no996-views] .u07 .u07-form-stack {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}
[data-no996-views] .u07 .u07-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  max-width: 100%;
}
[data-no996-views] .u07 .u07-field-label {
  color: var(--u07-ink);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.5;
}
[data-no996-views] .u07 .u07-field-hint {
  color: var(--u07-muted);
  font-size: 11.5px;
  line-height: 1.6;
  overflow-wrap: anywhere;
}
[data-no996-views] .u07 .u07-field-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 140px), 1fr));
  gap: 10px;
  min-width: 0;
}
[data-no996-views] .u07 .u07-input,
[data-no996-views] .u07 .u07-select,
[data-no996-views] .u07 .u07-textarea {
  width: 100%;
  min-width: 0;
  max-width: 100%;
  min-height: 38px;
  padding: 8px 12px;
  border: 1px solid var(--u07-line-strong);
  border-radius: 12px;
  background: var(--u07-item);
  color: var(--u07-ink);
  font-size: 13px;
  line-height: 1.5;
}
[data-no996-views] .u07 .u07-input::placeholder,
[data-no996-views] .u07 .u07-textarea::placeholder { color: var(--u07-muted); opacity: .8; }
[data-no996-views] .u07 .u07-select { appearance: auto; }
[data-no996-views] .u07 .u07-textarea { min-height: 84px; resize: vertical; line-height: 1.65; }
[data-no996-views] .u07 .u07-input:focus-visible,
[data-no996-views] .u07 .u07-select:focus-visible,
[data-no996-views] .u07 .u07-textarea:focus-visible {
  outline: none;
  border-color: var(--u07-accent);
  box-shadow: 0 0 0 3px var(--u07-accent-soft);
}

/* 开关行 */
[data-no996-views] .u07 .u07-toggle-list { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
[data-no996-views] .u07 .u07-toggle-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 14px;
  min-width: 0;
  padding: 11px 13px;
  border: 1px solid var(--u07-line);
  border-radius: 15px;
  background: var(--u07-item);
}
[data-no996-views] .u07 .u07-toggle-copy { flex: 1 1 190px; min-width: 0; }
[data-no996-views] .u07 .u07-toggle-copy b { display: block; font-size: 12.5px; font-weight: 600; line-height: 1.5; overflow-wrap: anywhere; }
[data-no996-views] .u07 .u07-toggle-copy small { display: block; margin-top: 2px; color: var(--u07-muted); font-size: 11.5px; line-height: 1.6; overflow-wrap: anywhere; }
[data-no996-views] .u07 .u07-toggle-control { display: inline-flex; align-items: center; gap: 8px; flex: none; min-width: 0; }
[data-no996-views] .u07 .u07-toggle-state { color: var(--u07-muted); font-size: 11.5px; line-height: 1.4; }
[data-no996-views] .u07 .u07-switch {
  position: relative;
  flex: none;
  width: 42px;
  height: 24px;
  padding: 0;
  border: 1px solid var(--u07-line-strong);
  border-radius: 99px;
  background: var(--u07-inset);
  transition: background .18s var(--u07-ease), border-color .18s var(--u07-ease);
}
[data-no996-views] .u07 .u07-switch-knob {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: var(--u07-item);
  box-shadow: 0 2px 5px rgba(15, 23, 42, .22);
  transition: transform .18s var(--u07-ease), background .18s var(--u07-ease);
}
[data-no996-views] .u07 .u07-switch[aria-checked="true"] { border-color: transparent; background: var(--u07-accent); }
[data-no996-views] .u07 .u07-switch[aria-checked="true"] .u07-switch-knob { transform: translateX(18px); background: var(--u07-on-accent); }

/* 行列表 */
[data-no996-views] .u07 .u07-list,
[data-no996-views] .u07 .u07-rule-list,
[data-no996-views] .u07 .u07-package-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}
[data-no996-views] .u07 .u07-row {
  display: flex;
  align-items: center;
  gap: 11px;
  width: 100%;
  min-width: 0;
  max-width: 100%;
  padding: 12px 14px;
  border: 1px solid transparent;
  border-radius: 16px;
  background: var(--u07-item);
  color: var(--u07-ink);
  text-align: left;
  box-shadow: var(--u07-item-shadow);
  transition: background .16s var(--u07-ease), border-color .16s var(--u07-ease), box-shadow .16s var(--u07-ease), transform .12s ease;
}
[data-no996-views] .u07 button.u07-row:hover { border-color: var(--u07-line-strong); background: color-mix(in srgb, var(--u07-item) 90%, var(--u07-ink) 4%); }
[data-no996-views] .u07 .u07-row:active { transform: scale(.995); }
[data-no996-views] .u07 .u07-row.is-selected {
  border-color: color-mix(in srgb, var(--u07-accent) 30%, transparent);
  background: var(--u07-accent-soft);
}
[data-no996-views] .u07 .u07-row-glyph {
  display: inline-grid;
  flex: none;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 12px;
  background: var(--u07-inset);
  color: var(--u07-muted);
  transition: background .16s var(--u07-ease), color .16s var(--u07-ease);
}
[data-no996-views] .u07 .u07-row.is-selected .u07-row-glyph,
[data-no996-views] .u07 .u07-rule-card.is-selected .u07-row-glyph {
  background: color-mix(in srgb, var(--u07-accent) 16%, var(--u07-item));
  color: var(--u07-tone);
}
[data-no996-views] .u07 .u07-row-copy {
  display: flex;
  flex: 1 1 150px;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
[data-no996-views] .u07 .u07-row-title-line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px 8px;
  min-width: 0;
}
[data-no996-views] .u07 .u07-row-title {
  color: var(--u07-ink);
  font-size: 13.5px;
  font-weight: 650;
  line-height: 1.45;
  overflow-wrap: anywhere;
}
[data-no996-views] .u07 .u07-row-sub {
  color: var(--u07-muted);
  font-size: 12px;
  line-height: 1.6;
  overflow-wrap: anywhere;
}
[data-no996-views] .u07 .u07-row-meta {
  color: var(--u07-muted);
  font-size: 11px;
  line-height: 1.55;
  overflow-wrap: anywhere;
}
[data-no996-views] .u07 .u07-row-side {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 6px;
  max-width: 100%;
  color: var(--u07-muted);
}
[data-no996-views] .u07 .u07-row-inline {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  min-width: 0;
  color: var(--u07-muted);
  font-size: 11.5px;
  line-height: 1.6;
  overflow-wrap: anywhere;
}
[data-no996-views] .u07 .u07-tag-note { min-width: 0; overflow-wrap: anywhere; }

/* 详情键值 */
[data-no996-views] .u07 .u07-ins-block {
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 2px 13px;
  border: 1px solid var(--u07-line);
  border-radius: 16px;
  background: var(--u07-item);
}
[data-no996-views] .u07 .u07-pair {
  display: grid;
  grid-template-columns: minmax(64px, 86px) minmax(0, 1fr);
  gap: 10px;
  align-items: start;
  min-width: 0;
  padding: 9px 0;
  border-top: 1px solid var(--u07-line);
}
[data-no996-views] .u07 .u07-pair:first-child { border-top: 0; }
[data-no996-views] .u07 .u07-pair-label {
  color: var(--u07-muted);
  font-size: 11.5px;
  line-height: 1.65;
  overflow-wrap: anywhere;
}
[data-no996-views] .u07 .u07-pair-value {
  min-width: 0;
  color: var(--u07-ink);
  font-size: 12.5px;
  font-weight: 500;
  line-height: 1.65;
  overflow-wrap: anywhere;
}

[data-no996-views] .u07 .u07-status-line {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  min-width: 0;
  color: var(--u07-muted);
  font-size: 11.5px;
  line-height: 1.65;
  overflow-wrap: anywhere;
}
[data-no996-views] .u07 .u07-status-line svg { margin-top: 2px; }
[data-no996-views] .u07 .u07-status-line span { min-width: 0; overflow-wrap: anywhere; }

/* 设置页：外观状态卡 */
[data-no996-views] .u07 .u07-status-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 210px), 1fr));
  gap: 10px;
  min-width: 0;
}
[data-no996-views] .u07 .u07-status-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 9px;
  min-width: 0;
  padding: 14px;
  border: 1px solid var(--u07-line);
  border-radius: 17px;
  background: var(--u07-item);
  box-shadow: var(--u07-item-shadow);
}
[data-no996-views] .u07 .u07-status-icon {
  display: inline-grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 12px;
  background: var(--u07-inset);
  color: var(--u07-tone);
}
[data-no996-views] .u07 .u07-status-icon.is-on {
  background: var(--u07-accent-soft);
  color: var(--u07-accent);
}
[data-no996-views] .u07 .u07-status-copy { display: flex; flex-direction: column; gap: 2px; min-width: 0; width: 100%; }
[data-no996-views] .u07 .u07-status-copy small { color: var(--u07-muted); font-size: 11px; line-height: 1.5; }
[data-no996-views] .u07 .u07-status-copy b { font-size: 14px; font-weight: 650; line-height: 1.45; overflow-wrap: anywhere; }
[data-no996-views] .u07 .u07-status-copy p { color: var(--u07-muted); font-size: 11.5px; line-height: 1.65; overflow-wrap: anywhere; }

/* 模型页：能力 tab */
[data-no996-views] .u07 .u07-tabs {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  min-width: 0;
}
[data-no996-views] .u07 .u07-tab {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
  max-width: 100%;
  padding: 11px 12px;
  border: 1px solid var(--u07-line);
  border-radius: 16px;
  background: var(--u07-pane);
  color: var(--u07-ink);
  text-align: left;
  transition: background .16s var(--u07-ease), border-color .16s var(--u07-ease);
}
[data-no996-views] .u07 .u07-tab:hover { border-color: var(--u07-line-strong); }
[data-no996-views] .u07 .u07-tab[aria-selected="true"] {
  border-color: color-mix(in srgb, var(--u07-accent) 32%, transparent);
  background: var(--u07-accent-soft);
}
[data-no996-views] .u07 .u07-tab-icon {
  display: inline-grid;
  flex: none;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 11px;
  background: var(--u07-item);
  color: var(--u07-muted);
}
[data-no996-views] .u07 .u07-tab[aria-selected="true"] .u07-tab-icon { color: var(--u07-tone); }
[data-no996-views] .u07 .u07-tab-copy { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
[data-no996-views] .u07 .u07-tab-copy b { font-size: 12.5px; font-weight: 650; line-height: 1.45; overflow-wrap: anywhere; }
[data-no996-views] .u07 .u07-tab-copy small { color: var(--u07-muted); font-size: 11px; line-height: 1.5; overflow-wrap: anywhere; }

/* 权限页：规则卡 */
[data-no996-views] .u07 .u07-rule-card {
  display: flex;
  flex-direction: column;
  min-width: 0;
  border: 1px solid var(--u07-line);
  border-radius: 17px;
  background: var(--u07-item);
  box-shadow: var(--u07-item-shadow);
  overflow: hidden;
  transition: border-color .16s var(--u07-ease), background .16s var(--u07-ease);
}
[data-no996-views] .u07 .u07-rule-card.is-selected {
  border-color: color-mix(in srgb, var(--u07-accent) 30%, transparent);
  background: color-mix(in srgb, var(--u07-accent) 6%, var(--u07-item));
}
[data-no996-views] .u07 .u07-rule-head {
  display: flex;
  align-items: center;
  gap: 11px;
  width: 100%;
  min-width: 0;
  padding: 12px 14px 10px;
  border: 0;
  background: transparent;
  color: inherit;
  text-align: left;
}
[data-no996-views] .u07 .u07-rule-control {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  padding: 0 14px 12px;
}
[data-no996-views] .u07 .u07-rule-card.is-selected .u07-row-glyph {
  background: color-mix(in srgb, var(--u07-accent) 16%, var(--u07-item));
  color: var(--u07-tone);
}
[data-no996-views] .u07 .u07-option-notes { min-width: 0; }
[data-no996-views] .u07 .u07-sub-title { color: var(--u07-ink); font-size: 12px; font-weight: 650; line-height: 1.5; }
[data-no996-views] .u07 .u07-plain-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  margin: 8px 0 0;
  padding: 0;
  list-style: none;
}
[data-no996-views] .u07 .u07-plain-list li {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
  padding: 8px 10px;
  border: 1px solid transparent;
  border-radius: 12px;
  background: color-mix(in srgb, var(--u07-item) 54%, transparent);
  color: var(--u07-muted);
  font-size: 11.5px;
  line-height: 1.6;
  overflow-wrap: anywhere;
}
[data-no996-views] .u07 .u07-plain-list li b { color: var(--u07-ink); font-size: 12px; font-weight: 600; }
[data-no996-views] .u07 .u07-plain-list li.is-current {
  border-color: color-mix(in srgb, var(--u07-accent) 26%, transparent);
  background: var(--u07-accent-soft);
  color: var(--u07-tone);
}
[data-no996-views] .u07 .u07-plain-list li.is-current b { color: var(--u07-tone); }

/* 插件页：安装流程 */
[data-no996-views] .u07 .u07-install {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}
[data-no996-views] .u07 .u07-steps {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  min-width: 0;
  margin: 0;
  padding: 0;
  list-style: none;
}
[data-no996-views] .u07 .u07-step {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  max-width: 100%;
  padding: 4px 10px;
  border: 1px solid var(--u07-line);
  border-radius: 99px;
  background: var(--u07-item);
  color: var(--u07-muted);
  font-size: 11px;
  line-height: 1.5;
  overflow-wrap: anywhere;
}
[data-no996-views] .u07 .u07-step[data-active="true"] {
  border-color: color-mix(in srgb, var(--u07-accent) 30%, transparent);
  background: var(--u07-accent-soft);
  color: var(--u07-tone);
  font-weight: 600;
}
[data-no996-views] .u07 .u07-step[data-done="true"] { color: var(--u07-ok); }
[data-no996-views] .u07 .u07-step-index {
  display: inline-grid;
  place-items: center;
  flex: none;
  width: 15px;
  height: 15px;
  border-radius: 50%;
  background: var(--u07-inset);
  font-size: 9.5px;
  font-weight: 700;
  line-height: 1;
}
[data-no996-views] .u07 .u07-chip-row {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 5px;
  min-width: 0;
  max-width: 100%;
}
[data-no996-views] .u07 .u07-chip {
  display: inline-flex;
  align-items: center;
  max-width: 100%;
  min-width: 0;
  padding: 2px 8px;
  border: 1px solid var(--u07-line);
  border-radius: 8px;
  background: var(--u07-inset);
  color: var(--u07-ink);
  font-size: 11px;
  line-height: 1.55;
  white-space: normal;
  overflow-wrap: anywhere;
}
[data-no996-views] .u07 .u07-check {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
  padding: 10px 11px;
  border: 1px solid var(--u07-line);
  border-radius: 14px;
  background: var(--u07-item);
  color: var(--u07-ink);
  font-size: 12px;
  line-height: 1.65;
  overflow-wrap: anywhere;
  cursor: pointer;
}
[data-no996-views] .u07 .u07-check input {
  flex: none;
  width: 16px;
  height: 16px;
  margin: 2px 0 0;
  accent-color: var(--u07-accent);
}
[data-no996-views] .u07 .u07-check span { min-width: 0; overflow-wrap: anywhere; }
[data-no996-views] .u07 .u07-issues {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  margin: 6px 0 0;
  padding-left: 18px;
  overflow-wrap: anywhere;
}
[data-no996-views] .u07 .u07-flow-summary {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  margin: 0;
  padding: 0;
  list-style: none;
}
[data-no996-views] .u07 .u07-flow-summary li {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  min-width: 0;
  padding: 8px 10px;
  border: 1px solid var(--u07-line);
  border-radius: 12px;
  background: var(--u07-item);
  color: var(--u07-muted);
  font-size: 12px;
  line-height: 1.6;
  overflow-wrap: anywhere;
}
[data-no996-views] .u07 .u07-flow-summary li svg { margin-top: 2px; }
[data-no996-views] .u07 .u07-flow-summary li span { min-width: 0; overflow-wrap: anywhere; }
[data-no996-views] .u07 .u07-package-row { border-color: var(--u07-line); }

/* 窄容器：助手开启、分栏或窄窗时优先折成单列，不产生横向溢出 */
@container u07 (max-width: 760px) {
  [data-no996-views] .u07 .u07-layout { grid-template-columns: minmax(0, 1fr); }
  [data-no996-views] .u07 .u07-tabs { grid-template-columns: minmax(0, 1fr); }
  [data-no996-views] .u07 .u07-inspector { order: 2; }
}
@container u07 (max-width: 420px) {
  [data-no996-views] .u07 .u07-pane { padding: 14px; border-radius: 18px; }
  [data-no996-views] .u07 .u07-row { flex-wrap: wrap; padding: 11px 12px; }
  [data-no996-views] .u07 .u07-row-side { margin-left: auto; }
  [data-no996-views] .u07 .u07-pair { grid-template-columns: minmax(0, 1fr); gap: 2px; }
  [data-no996-views] .u07 .u07-lead-title { font-size: 20px; }
}
@media (max-width: 760px) {
  [data-no996-views] .u07 .u07-layout { grid-template-columns: minmax(0, 1fr); }
  [data-no996-views] .u07 .u07-tabs { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 560px) {
  [data-no996-views] .u07 { gap: 12px; }
  [data-no996-views] .u07 .u07-pane { padding: 14px; border-radius: 18px; }
  [data-no996-views] .u07 .u07-lead-actions { width: 100%; }
  [data-no996-views] .u07 .u07-lead-actions .u07-btn { flex: 1 1 auto; }
  [data-no996-views] .u07 .u07-row { flex-wrap: wrap; padding: 11px 12px; }
  [data-no996-views] .u07 .u07-row-side { margin-left: auto; }
  [data-no996-views] .u07 .u07-pair { grid-template-columns: minmax(0, 1fr); gap: 2px; }
  [data-no996-views] .u07 .u07-toggle-control { margin-left: auto; }
}

@media (prefers-reduced-motion: reduce) {
  [data-no996-views] .u07 *,
  [data-no996-views] .u07 *::before,
  [data-no996-views] .u07 *::after {
    transition: none !important;
    animation: none !important;
    scroll-behavior: auto !important;
  }
  [data-no996-views] .u07 button:active,
  [data-no996-views] .u07 .u07-row:active { transform: none !important; }
}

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

.no996-views-nav-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 9px;
  background: var(--dsw-alias-bg-mask-2, rgba(0, 0, 0, .06));
  color: var(--dsw-alias-label-secondary, #63666e);
  font-size: 10px;
  font-weight: 600;
  line-height: 1;
}

`;var st=require("react/jsx-runtime"),ag="no996-workbench-views-client",tg=["slots","theme","layout"],Wo="no996.workbench.views",ng="no996.workbench.views.open",ig="data-no996-views",bl=xa.length,vl=null,wl=new Set;function og(){for(let e of[...wl])e()}function yl(e){vl!==e&&(vl=e,og())}function rg(e){return wl.add(e),()=>{wl.delete(e)}}function mm(){return vl}function sg(){let e=(0,Kt.useRef)(null);return(0,Kt.useLayoutEffect)(()=>{let a=e.current;return yl(a),()=>{yl(null)}},[]),(0,st.jsx)("div",{ref:e,className:"no996-views-anchor","data-no996-views-anchor":"","aria-hidden":"true",children:"正在载入不加班工作台视图…"})}function lg({usePanelInfo:e}){let a=e(o=>o.activePanelId===Wo),t=(0,Kt.useSyncExternalStore)(rg,mm,mm),n=(0,Kt.useRef)(null);if(n.current===null){let o=document.createElement("div");o.className="no996-views-portal-host",o.setAttribute("data-no996-views-portal",""),o.style.display="none",n.current=o}let i=n.current;return(0,Kt.useLayoutEffect)(()=>{let o=n.current;if(o!==null)return document.body.appendChild(o),()=>{o.remove()}},[]),(0,Kt.useLayoutEffect)(()=>{if(!a||t===null){i.style.display="none";return}let o=0,r=()=>{let s=t.getBoundingClientRect();if(s.width<=0||s.height<=0){i.style.display="none";return}i.style.display="block",i.style.left=`${Math.round(s.left)}px`,i.style.top=`${Math.round(s.top)}px`,i.style.width=`${Math.round(s.width)}px`,i.style.height=`${Math.round(s.height)}px`},l=()=>{o===0&&(o=requestAnimationFrame(()=>{o=0,r()}))};r();let u=typeof ResizeObserver=="function"?new ResizeObserver(l):null;return u?.observe(t),window.addEventListener("resize",l),()=>{o!==0&&cancelAnimationFrame(o),u?.disconnect(),window.removeEventListener("resize",l),i.style.display="none"}},[a,t,i]),(0,gm.createPortal)((0,st.jsx)("div",{className:"no996-views-root","data-no996-views":"",children:(0,st.jsx)(xl,{})}),i)}function dg({size:e}){return(0,st.jsx)(da,{size:e??18,strokeWidth:1.7,"aria-hidden":"true"})}function ug(){return(0,st.jsx)("span",{className:"no996-views-nav-count","data-no996-views-nav-count":"","aria-hidden":"true",children:bl})}function cg({onClick:e}){return(0,st.jsxs)("button",{type:"button",className:"no996-views-open-button","data-no996-views-open":"",title:`打开不加班 · 全部视图（${bl} 个离线 UI 预览视图）`,"aria-label":`打开工作台视图（${bl} 个离线 UI 预览）`,onClick:e,children:[(0,st.jsx)(da,{size:15,strokeWidth:1.7,"aria-hidden":"true"}),(0,st.jsx)("span",{children:"工作台视图"})]})}function pg(e){e.effect(()=>{let a=document.createElement("style");return a.setAttribute(ig,""),a.textContent=fm,document.head.appendChild(a),()=>{a.remove()}},"no996-views: scoped styles"),e.effect(()=>{let a=()=>e.theme.getTheme().active.colorScheme==="dark",t=ac({dark:a(),setMode:n=>{e.theme.setTheme(n)},subscribe:n=>{let i=e.on("theme/change",()=>{ec(a())});return()=>{i()}}});return()=>{t()}},"no996-views: theme bridge"),e.effect(()=>(ls(()=>{e.layout.selectPanel(null)}),()=>{ls(null)}),"no996-views: exit link"),e.effect(()=>()=>{yl(null),Ku()},"no996-views: in-memory route"),e.effect(()=>e.slots.inject("main",()=>e.slots.register({name:"main",key:Wo},sg)),"no996-views: main panel"),e.effect(()=>e.slots.inject("sidebar.panellist",()=>e.slots.register({name:"sidebar.panellist",id:Wo,order:45,label:()=>"不加班 · 全部视图"},dg)),"no996-views: sidebar entry"),e.effect(()=>e.slots.inject("sidebar.panellist.trailing",()=>e.slots.register({name:"sidebar.panellist.trailing",id:Wo},ug)),"no996-views: sidebar count"),e.effect(()=>e.slots.inject("conversation.input.right",()=>e.slots.register({name:"conversation.input.right",id:ng,order:860,label:()=>"打开工作台视图"},()=>(0,st.jsx)(cg,{onClick:()=>{e.layout.selectPanel(Wo)}}))),"no996-views: composer button"),e.effect(()=>e.slots.inject("shell.overlay",()=>e.slots.register({name:"shell.overlay",id:"no996.workbench.views.keeper",order:10},lg)),"no996-views: keep-alive keeper")}
return module.exports; } });
