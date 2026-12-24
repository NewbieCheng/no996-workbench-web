import type { StudioDomain } from '../studio-domain.ts'

function reject(): never { throw Error('INVALID_OUTPUT：文本字段、来源或长度不符，已保留原稿') }
function object(data:unknown, keys:string[]) {
  if (!data || typeof data!=='object' || Array.isArray(data) || Object.keys(data).length!==keys.length || !keys.every(k=>Object.hasOwn(data,k))) reject()
  return data as Record<string,unknown>
}
function text(value:unknown, max:number) {
  if (typeof value!=='string' || !value.trim() || value.length>max || /[\u0000-\u0008\u000b-\u001f]|```|(?:已生成|生成成功|已合成|已上传|已发布|已采集|已渲染)(?:了)?(?:音频|视频|文件|成片|素材)|(?:音频|视频|成片)(?:已生成|已合成|下载链接)/.test(value)) reject()
  return value.trim()
}
const compact=(s:string)=>s.normalize('NFKC').replace(/\s/g,'')
function spoken(max:number):StudioDomain['validate'] {
  return (data,input)=>{
    const line=text(object(data,['speech']).speech,max)
    if (compact(line)===compact(input.targetText) || (max===350 && /\n/.test(line))) reject()
    return [line]
  }
}
const target=['targetItemId','targetText']
const voice=[...target,'tone','instruction','rate','pitch','volume']
const material=['platform','keyword','query','selectedMaterials']
const organize: StudioDomain['validate']=(data,input)=>{
  const {entries}=object(data,['entries'])
  const count=input.selectedMaterials.split('\n').length
  if (!Array.isArray(entries) || entries.length!==count || count>6) reject()
  const rows=entries.map((item,i)=>{
    const {index,summary,suggestion}=object(item,['index','summary','suggestion'])
    if (index!==i+1) reject()
    return `${index}. ${text(summary,800)}\n建议：${text(suggestion,800)}`
  })
  if (input.targetText && compact(rows.join(''))===compact(input.targetText)) reject()
  return rows
}
export const editorialDomain:Record<string,StudioDomain>={
  'copy:generate':{
    inputs:['topic','productText','personaText','platform','goal','goalLabel','style','styleLabel','sellingPoints','audience','extra'],required:['topic'],
    validate(data,input){
      const {copy,facts,suggestion}=object(data,['copy','facts','suggestion'])
      const source=[input.topic,input.productText,input.sellingPoints,input.extra].filter(Boolean).join('\n')
      if (!Array.isArray(facts) || facts.length>8 || facts.some(f=>!source.includes(text(f,300)))) reject()
      const body=text(copy,12000)
      if (body.length<5 || /(?:\d+(?:\.\d+)?[%％]?)/g.test(body) && body.match(/\d+(?:\.\d+)?[%％]?/g)?.some(n=>!source.includes(n))) reject()
      return [`${body}\n\n事实依据：${facts.length?facts.join('；'):'仅依据主题，未提供其他可核验信息'}\n建议：${text(suggestion,500)}`]
    },
  },
  'voice:rewrite':{inputs:voice,required:['targetText'],validate:spoken(10000)},
  'voice:split':{inputs:voice,required:['targetText'],validate(data,input){
    const segments=object(data,['segments']).segments
    if (!Array.isArray(segments) || segments.length<2 || segments.length>100) reject()
    const lines=segments.map(v=>text(v,10000))
    if (compact(lines.join(''))!==compact(input.targetText) || lines.join('\n').length>10000) reject()
    return lines
  }},
  'digital-human:rewrite':{inputs:[...target,'activeSegment','segmentCount'],required:target,validate:spoken(350)},
  'extension:generate':{inputs:material,required:['selectedMaterials'],validate:organize},
  'extension:rewrite':{inputs:[...material,...target],required:['selectedMaterials',...target],validate:organize},
  'copy:review':{
    inputs:['targetText','criteria','productText','personaText'],
    required:['targetText'],
    validate(data,input) {
      const record=object(data,['verdict','summary','issues'])
      if (record.verdict!=='pass' && record.verdict!=='revise') reject()
      const summary=text(record.summary,600)
      if (!Array.isArray(record.issues) || record.issues.length>8) reject()
      const issues=record.issues.map(value=>{
        const issue=object(value,['location','problem','recommendation'])
        return `${text(issue.location,120)}：${text(issue.problem,300)}；建议：${text(issue.recommendation,300)}`
      })
      if (record.verdict==='revise' && issues.length===0) reject()
      return [`审核结论：${record.verdict==='pass'?'通过':'需修改'}`,`摘要：${summary}`,...issues]
    },
  },
}
