import type { StudioDomain } from '../studio-domain.ts'

type Field = readonly [key:string, label:string, limit:number, multiline:boolean]
const plan: Field = ['aiPlan','文字方案',4000,true]
const extra: Field = ['extra','补充要求',200,true]
const layouts: Record<string, Field[]> = {
  'product-images': [['keepFeatures','必须保留的特征',200,true],extra,plan],
  posters: [['topic','主标题',40,false],['subtitle','副标题 / 卖点',60,false],['badge','角标文案',12,false],plan],
  'poster-remake': [['replaceText','要替换的内容',400,true],['keepText','要保留的元素',400,true],extra,plan],
}

function invalid(reason:string):never {
  throw Error(`INVALID_OUTPUT：${reason}，原稿未改变`)
}

/** Shared ordering for decoding, editable fields and target-only rewrite validation. */
export function visualFields(page:string, count = 0): Field[] {
  if (page !== 'detail-page') return layouts[page] ?? invalid('未知文字方案')
  if (!Number.isInteger(count) || count<1 || count>12) invalid('分屏数无效')
  const fields: Field[]=[]
  for(let i=0;i<count;i++) fields.push(
    [`screen:${i}:title`,`第 ${i+1} 屏标题`,40,false],
    [`screen:${i}:copy`,`第 ${i+1} 屏文案`,400,true],
  )
  return [...fields,plan]
}

function exact(value:unknown, keys:string[]) {
  if (!value || typeof value!=='object' || Array.isArray(value) || Object.keys(value).length!==keys.length ||
      !keys.every(key=>Object.hasOwn(value,key))) invalid('文字方案字段不完整或包含额外信息')
  return value as Record<string,unknown>
}

const normalize=(s:string)=>s.normalize('NFKC').replace(/[\s\p{P}\p{S}\p{C}]/gu,'').toLowerCase()
function checked(value:unknown, [,label,max,multiline]:Field) {
  if (typeof value!=='string' || !normalize(value) || value.trim().length>max || (!multiline && /[\r\n\u2028\u2029]/.test(value))) {
    invalid(`${label}为空、格式错误或超过 ${max} 字`)
  }
  if (/!\[|<img\b|(?:https?|file|attachment|sandbox):|data:image|(?:已|成功)(?:为你|经)?(?:上传|出图|复刻|看过|识别|查看|读取|生成|完成|导出)|(?:海报|附件|图片|成图|参考图|原图)(?:已|生成成功|如下)|(?:看到|根据|从)(?:参考图|海报图|原图)(?:中|上|可见|看出|显示)/i.test(value)) {
    invalid('仅接受文字建议，不接受附件、链接或已识图和出图的声明')
  }
  return value.trim()
}

export const visualDomain:Record<string, StudioDomain>={}
function register(page:string, required:string[], optional:string[]) {
  const inputs=[...required,...optional,'extra',...(page==='detail-page'?[]:['ratio','ratioLabel'])]
  visualDomain[`${page}:plan`]={inputs,required,validate(data,input){
    const count=Number(input.screenCount)
    const fields=visualFields(page,count)
    if(page!=='detail-page') {
      const obj=exact(data,fields.map(([key])=>key))
      const values=fields.map(f=>checked(obj[f[0]],f))
      if(new Set(values.map(normalize)).size!==values.length) invalid('文字方案字段重复')
      return values
    }
    const {screens,aiPlan}=exact(data,['screens','aiPlan'])
    if (!Array.isArray(screens) || screens.length!==count) invalid('返回分屏数与草稿不一致')
    const values=screens.flatMap((screen,i)=>{
      const {index,title,copy}=exact(screen,['index','title','copy'])
      if(index!==i+1) invalid('分屏顺序不符')
      return [checked(title,fields[2*i]),checked(copy,fields[2*i+1])]
    })
    if(new Set(values.filter((_,i)=>i%2===1).map(normalize)).size!==count) invalid('分屏文案重复')
    return [...values,checked(aiPlan,plan)]
  }}
  const target=['targetItemId','targetText']
  visualDomain[`${page}:rewrite`]={inputs:[...inputs,...target],required:[...required,...target],validate(data,input){
    const {targetItemId,text}=exact(data,['targetItemId','text'])
    const field=visualFields(page,Number(input.screenCount)).find(([key])=>key===targetItemId)
    if(!field || targetItemId!==input.targetItemId) invalid('局部改写目标不一致')
    const next=checked(text,field)
    if(normalize(next)===normalize(input.targetText)) invalid('未实质改写')
    return [next]
  }}
}

register('product-images',['subject','compositionLabel'],['composition','keepFeatures','style','styleLabel','references'])
register('posters',['topic','subject','templateLabel'],['template','brandLabel','visual','visualLabel','hierarchy','hierarchyLabel','subtitle','badge'])
register('poster-remake',['replaceText','references'],['scope','scopeLabel','tone','toneLabel','keepText','productImageLabel'])
register('detail-page',['subject','screenCount','screens'],['structure','structureLabel','tone','toneLabel'])
