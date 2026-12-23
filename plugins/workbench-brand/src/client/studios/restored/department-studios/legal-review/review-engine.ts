import {lexicon,healthTerms} from './lexicon.ts'
import {channels,groupLabels,reminders,type Form} from './model.ts'
import {findIssues,type Issue} from './rules.ts'
export function reviewEngine(form:Form,active:number){
 const {manualHealth,product}=form
 const original=[form.title.trim(),form.body.trim()].filter(Boolean).join('\n\n')
 const settings=[form.format,form.purpose,product?.[0]||'未关联产品'].join('　·　')
function identity(){
 return ['药食同源食品','营养补充剂'].includes(form.category)?form.legal:form.category
}
function matchHealth(t:string){
 return healthTerms.test(t)||[0,1,2,4,5].some(n=>lexicon[n].test(t))||/医生推荐|研究表明|药典|药材|中药|保健品|营养补充剂|天见效|无副作用|临床试验|服用后|临床验证|见效|不用吃药|孕妇专用|比药还管用|药效|患者自述|替代药物|服用前后|吃前吃后|喝前喝后|原料研究|临床证实|实验表明|人体试验|医师推荐|包治|孕妇|婴幼儿|绝对安全|老少皆宜|人人适用|止痛/.test(t)
}
function reason(text:string){
 if(product&&product[1]!=='一般商品或服务')return '已关联「'+product[0]+'」'
 if(form.purpose==='健康科普')return '已选择健康科普'
 if(matchHealth(text))return '文案中发现健康相关表达'
 return ''
}
function health(text=''){
 return manualHealth??Boolean(reason(form.title+' '+form.body+' '+text))
}
function healthGuide(){
 const id=identity(),c=form.category
 const prefix=c==='药食同源食品'?'先核原料品种、部位和使用范围，不凭传统用途推断成品功效。':c==='营养补充剂'?'“营养补充剂”仅作描述，请按产品标签确认身份。':''
 return prefix+({'普通食品':'核对标签和配料，重点检查保健功能和疾病防治表述。','保健食品':'待人工核对注册或备案资料、批准功能、适用人群、广告审查文件和必要提示语。','其他健康产品':'本版仅作基础文字筛查，请转对应品类专业人员审核。','类别待确认':'产品身份待确认。可先初筛，不能据此判断允许宣传的功能。'} as Record<string,string>)[id]
}
function enabledGroup(key:string,text:string){
 return key==='大健康'?health(text):key==='平台'?form.platformCheck:form.adCheck
}
function scan(text:string){
 const healthOn=health(text)
 const enabled=Object.fromEntries(Object.keys(groupLabels).map(k=>[k,enabledGroup(k,text)]))
 return findIssues(text,original,active,product,identity(),healthOn,enabled)
 }
function changes(hits:Issue[]){
 const old=scan(original).map(h=>h.sentence)
 let added=0
 for(const h of hits){const i=old.indexOf(h.sentence);if(i<0)added++;else old.splice(i,1)}
 return '原提示句已移除或改写 '+old.length+' 处，仍命中原句 '+(hits.length-added)+' 处，新增命中句 '+added+' 处。'
}
function checks(){
 const list=[form.platformCheck?reminders[active]:'本次未做平台审核。',form.format==='图文笔记'?'图片、标签和评论尚未检查。':form.format==='直播话术'?'实际直播、助播话术和背景板尚未检查。':form.format==='商品详情页'?'商品图片、价格与购买页面尚未核验。':'实际视频、字幕与音轨尚未核验。']
 if(!form.adCheck)list.push('本次未做广告营销审核。')
 if(form.purpose==='健康科普')list.push('请检查科普内容是否同时展示相关商品、联系方式或购买链接。')
 if(form.purpose==='商业合作')list.push('请确认商业合作披露与广告标识。')
 return list
}
function groupCount(hits:Issue[],k:string){return hits.filter(h=>h.hits.some(r=>r[0]===k)).length}
function groupState(k:string,hits:Issue[],text:string){
 if(!enabledGroup(k,text))return '未检查'
 const n=groupCount(hits,k)
 return n?n+' 句待核对':'未命中词表'
}
function healthItems(text:string){
 if(!health(text))return [reason(original+' '+text)?'检测到相关表达或产品，但本次未进行专项审核。':'本次未开启大健康专项审核。']
 const c=form.category,id=identity()
 const list=[c+(id===c?'':' · '+id),healthGuide()]
 if(product&&product[1]!==c&&product[1]!==id&&product[1]!=='类别待确认')list.push('所选类别与关联产品资料不一致，请确认包装及产品身份。')
 list.push(form.notes?'已填写依据或备注，内容尚未核验。':'未提供产品依据，不能确认宣传范围。')
 if(id==='保健食品')list.push('请核对广告批准内容、有效期、安全提示及适宜与不适宜人群。')
 return list
}
function download(name:string,text:string){
 const url=URL.createObjectURL(new Blob(['\uFEFF',text],{type:'text/plain;charset=utf-8'}))
 const a=document.createElement('a');a.href=url;a.download=channels[active]+'-'+name+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
 function report(text:string,hits:Issue[]){
 download('复检记录',[channels[active],settings,'本地文字预审，未核验现行平台规则，不代表通过。',changes(hits),...Object.entries(groupLabels).map(([k,label])=>label+'　'+groupState(k,hits,text)),'大健康专项审核',...healthItems(text),'仍需核对',...hits.map(h=>h.sentence+'　'+h.hits.map(r=>r[0]+' · '+r[1]+'　'+r[4]+' '+r[5]+(r[6]?' '+r[6]:'')).join(' / ')),...checks(),'原稿',original,'当前稿',text].join('\n\n'))
 }
 return {original,settings,reason,health,identity,healthGuide,scan,changes,checks,groupState,healthItems,enabledGroup,download,report}
}
export type Engine=ReturnType<typeof reviewEngine>
