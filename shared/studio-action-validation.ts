import type { StudioAIAction, StudioSkillManifest } from './studio-actions.ts'
import { studioDomains } from './studio-domains/index.ts'

export async function studioDigest(text: string) {
  const hash = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))
  return Array.from(new Uint8Array(hash), b=>b.toString(16).padStart(2,'0')).join('')
}

export function studioInput(action: StudioAIAction, raw: unknown) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw Error('INVALID_INPUT：缺少动作参数')
  const input: Record<string,string> = {}
  for (const [key,value] of Object.entries(raw)) {
    if (!action.inputs.includes(key) || typeof value !== 'string' || value.length > (key==='targetText'?20000:6000)) {
      throw Error('INVALID_INPUT：参数不在白名单内或超过长度限制')
    }
    if (value.trim()) input[key]=value.trim()
  }
  if (action.required.some(k=>!input[k])) throw Error('INVALID_INPUT：请补齐必填项')
  if (action.output==='titles') {
    if (action.actionId==='titles:generate' && !['3','5','8'].includes(input.count)) throw Error('INVALID_INPUT：标题数量应为 3、5 或 8')
    if (input.tone && !/^(?:100|[1-9]?\d)$/.test(input.tone)) throw Error('INVALID_INPUT：语气强度超出范围')
  }
  return input
}

/** Slash gestures are scanned anywhere after whitespace by dsh-tool-skill. Escape data, not the trusted gesture. */
export function studioRequest(skill: StudioSkillManifest, input: Record<string,string>, references: readonly unknown[] = []) {
  const payload = JSON.stringify({input,references}).replaceAll('/', '\\u002f')
  return `/${skill.name}\n${payload}`
}

export function validateStudioOutput(action: StudioAIAction, input: Record<string,string>, text: string): string[] {
  if (action.output !== 'titles') {
    const domain=studioDomains[action.actionId]
    if (!domain) throw Error('OUTPUT_UNSUPPORTED：此动作尚未配置结果校验')
    let data:unknown
    try { data=JSON.parse(text.trim()) } catch { throw Error('INVALID_OUTPUT：不是单一 JSON 结果，已保留原稿') }
    const items=domain.validate(data,input)
    if (!items.length || items.some(item=>!item.trim())) throw Error('INVALID_OUTPUT：没有可采用的文本')
    return items
  }
  const invalid = () => { throw Error('INVALID_OUTPUT：标题格式、数量或去重校验不通过，原稿已保留') }
  let data
  try { data = JSON.parse(text.trim()) } catch { return invalid() }
  const count = action.actionId==='titles:rewrite'?1:Number(input.count)
  if (!data || Object.keys(data).length!==1 || !Array.isArray(data.titles) || data.titles.length!==count) return invalid()
  const normalize = (value:string) => value.normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu,'')
  const seen = new Set([normalize(input.targetText ?? ''), ''])
  const titles:string[]=[]
  for (const value of data.titles) {
    if (typeof value!=='string' || /[\r\n\u0000-\u001f]|^\s*\d+[、.)]/.test(value) || [...value].length>80 || seen.has(normalize(value))) return invalid()
    seen.add(normalize(value))
    titles.push(value.trim())
  }
  return titles
}

interface StudioEvent {
  seq:number
  type:string
  data?: {
    source?: {kind?:string;name?:string;form?:string}
    content?: readonly {type:string;text?:string}[]
    message?: {source?:{kind?:string};content?:readonly {type:string;text?:string}[]}
    turn?:number
  }
}

/** A fresh direct session must contain exactly one turn. No old or later turn can lend evidence. */
export async function verifyDirectStudioTurn(events:readonly StudioEvent[], skill: Pick<StudioSkillManifest, 'name' | 'contentHash'>, request:string) {
  const log = [...events].sort((a,b)=>a.seq-b.seq)
  const turns = log.filter(e=>e.type==='turn/start')
  const ends = log.filter(e=>e.type==='turn/end')
  const users = log.filter(e=>e.type==='user/message' && e.data?.source?.kind==='user')
  const loads = log.filter(e=>e.type==='user/message' && e.data?.source?.kind==='skill-invocation')
  const answer = log.filter(e=>e.type==='assistant/message' && e.data?.message?.source?.kind==='model').at(-1)
  const [load] = loads
  if (turns.length!==1 || ends.length!==1 || users.length!==1 || users[0].data?.content?.[0]?.text!==request ||
      loads.length!==1 || load.data?.source?.name!==skill.name || load.data.source.form!=='instructions' || !answer ||
      !(turns[0].seq<users[0].seq && users[0].seq<load.seq && load.seq<answer.seq && answer.seq<ends[0].seq)) {
    throw Error('SKILL_NOT_INVOKED：本轮没有可核验的指定 Skill 调用')
  }
  const expanded = load.data.content?.[0]?.text ?? ''
  const body = expanded.match(/<skill_instructions>\n([\s\S]*)\n<\/skill_instructions>/)?.[1]
  if (!body || await studioDigest(body)!==skill.contentHash) throw Error('SKILL_VERSION_MISMATCH：实际加载的指令与清单不符')
  const text = answer.data?.message?.content?.filter(c=>c.type==='text').map(c=>c.text).join('').trim() ?? ''
  return {text,seq:answer.seq,turn:answer.data?.turn,invocation:{mode:'explicit',sourceKind:'skill-invocation',seq:load.seq}}
}
