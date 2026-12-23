/** Shared by the studio, asset build and business Host. A declaration is not a registration. */
import { PAGE_REGISTRY, type PageId } from './panel-contract.ts'
import { TEAM_IMAGE_PRESET, TEAM_REVIEW_PRESET, TEAM_TEXT_PRESET } from './team-presets.ts'
import { studioDomains } from './studio-domains/index.ts'

export const STUDIO_CONTRACT_VERSION = '1.0.0'
export const CAPABILITY_ROUTES = {
  writing: { presetId: TEAM_TEXT_PRESET, requiredTools: ['skill'] },
  strategy: { presetId: TEAM_TEXT_PRESET, requiredTools: ['skill'] },
  review: { presetId: TEAM_REVIEW_PRESET, requiredTools: ['skill'] },
  image: { presetId: TEAM_IMAGE_PRESET, requiredTools: ['skill', 'codex_image_generate'] },
} as const
export type StudioCapability = keyof typeof CAPABILITY_ROUTES

// Preserve existing draft keys. Panel aliases are only for metadata, never storage migration.
export const STUDIO_PAGES = {
  persona:'persona', 'product-hub':'product-hub', position:'product-position', titles:'titles',
  'video-script':'video-script', 'live-script':'live-script', xiaohongshu:'xiaohongshu',
  'wechat-article':'wechat-article', moments:'moments', copy:null, voice:'voice',
  'digital-human':'digital-human', extension:'extension', 'product-images':'product-images',
  posters:'template-posters', 'poster-remake':'poster-remake', 'detail-page':'detail-page',
} as const satisfies Record<string, PageId | null>
export type StudioPageId = keyof typeof STUDIO_PAGES

export function studioPage(pageId: StudioPageId) {
  const id = STUDIO_PAGES[pageId]
  return id === null ? {label:'通用文案', outputSlotKeys:['copyDraft']} : PAGE_REGISTRY[id]
}

type Output = 'persona' | 'selling-points' | 'position' | 'knowledge' | 'insights' | 'product-extract' | 'titles' | 'segment' | 'script' |
  'article' | 'angles' | 'outline' | 'week' | 'day' | 'copy' | 'speech' | 'dialogue' |
  'materials' | 'visual-plan' | 'field' | 'review'
type Reference = 'product' | 'persona' | 'materials'
export interface StudioSkillManifest {
  readonly name: string
  readonly version: string
  readonly contentHash: string
  readonly provider: string
  readonly actionId: string
  readonly capability: StudioCapability
  readonly requiredTools: readonly string[]
  readonly outputContract: Output
}

interface Base {
  readonly actionId: string
  readonly pageId: StudioPageId
  readonly label: string
}
export interface StudioAIAction extends Base {
  readonly kind: 'skill-ai'
  readonly skillName: string
  readonly skillVersion: string
  readonly capability: StudioCapability
  readonly inputs: readonly string[]
  readonly required: readonly string[]
  readonly references: readonly Reference[]
  readonly output: Output
  readonly adoption: {readonly slot: string; readonly mode: 'candidate' | 'target'}
  readonly executionOrder: 'explicit-once'
}
export type StudioAction = StudioAIAction | (Base & {readonly kind:'local'|'handoff'}) |
  (Base & {readonly kind:'blocked'; readonly reason:string})

const catalog = new Map<string, StudioAction>()
function add(action: StudioAction) {
  if (catalog.has(action.actionId)) throw Error(`重复动作：${action.actionId}`)
  catalog.set(action.actionId, Object.freeze(action))
}
function ai(pageId: StudioPageId, key: string, label: string, output: Output, skill = `${pageId}-${key}`) {
  const rewrite = key === 'rewrite' || key === 'split'
  const references: Reference[] = ['voice','digital-human','extension'].includes(pageId) ? ['materials']
    : pageId === 'product-hub' ? ['product','materials']
    : ['titles','moments','copy','video-script','live-script'].includes(pageId) ? ['product','persona']
    : ['product','persona','materials']
  const domain=pageId==='titles' ? {
    inputs:['topic','platform','goal','constraints','productText','personaText','audience','tone',...(rewrite?['targetText','targetItemId']:['count'])],
    required:rewrite?['targetText']:['topic','audience','count'],
  } : studioDomains[`${pageId}:${key}`]
  if (!domain || !domain.required.length || !domain.required.every(k=>domain.inputs.includes(k))) throw Error(`无效合同：${pageId}:${key}`)
  add({pageId, actionId:`${pageId}:${key}`, label, kind:'skill-ai', skillName:`no996-studio-${skill}`,
    skillVersion:'1.0.0', capability:['persona','product-hub','position'].includes(pageId)?'strategy':key==='review'?'review':'writing',
    inputs:domain.inputs, required:domain.required, references, output, executionOrder:'explicit-once',
    adoption:{slot:studioPage(pageId).outputSlotKeys[0],mode:rewrite?'target':'candidate'}})
}
function blocked(pageId: StudioPageId,key: string,label: string,reason: string) {
  add({pageId, actionId:`${pageId}:${key}`, kind:'blocked', label, reason})
}
function local(pageId:StudioPageId,key:string,label:string) {
  add({pageId,actionId:`${pageId}:${key}`,kind:'local',label})
}

ai('persona','generate','分析人设定位','persona','persona-positioning')
ai('persona','rewrite','改写人设模块','field')
ai('persona','build','对话补全简易人设','persona','persona-build')
ai('persona','profile','生成完整人设档案','persona','persona-profile')
ai('persona','intro','一句话生成人设卡','persona')
ai('product-hub','extract','识别产品信息','product-extract','product-extract')
ai('product-hub','generate','提炼产品卖点','selling-points','product-selling-points')
ai('product-hub','knowledge','生成产品知识母文档','knowledge','product-knowledge')
ai('product-hub','insights','生成用户画像与消费场景','insights','product-insights')
ai('position','generate','生成产品定位','position','product-positioning')
ai('position','rewrite','改写定位章节','field')
ai('titles','generate','生成标题','titles','viral-titles')
ai('titles','rewrite','改写所选标题','titles','rewrite-title')
for (const page of ['video-script','live-script'] as const) {
  ai(page,'generate','生成脚本','script',page)
  ai(page,'rewrite','改写脚本片段','segment')
  local(page,'structure','编辑结构')
}
for (const page of ['xiaohongshu','wechat-article'] as const) {
  ai(page,'generate','生成主稿','article')
  ai(page,'rewrite','改写正文','field')
  ai(page,'angles','策划切入点','angles')
  ai(page,'outline','生成文字大纲','outline')
}
ai('moments','generate','生成周计划','week','moments-plan')
ai('moments','rewrite','按意见重排','week')
ai('moments','day','撰写当天文案','day')
local('moments','calendar','编辑排期')
blocked('moments','publish','定时发送','未接入平台发布')
ai('copy','generate','生成文案','copy','copywriting')
ai('copy','review','审核当前文案','review','review-draft')
ai('voice','rewrite','润色口播文稿','speech')
ai('voice','split','拆分口播文稿','dialogue')
for (const [key,label] of [['preview','试听'],['synthesize','音频合成'],['clone','声音克隆']]) {
  blocked('voice',key,label,'未接入音频服务')
}
ai('digital-human','rewrite','改写当前台词','speech')
blocked('digital-human','render','生成数字人成片','未接入视频渲染')
ai('extension','generate','整理所选素材','materials','material-organize')
ai('extension','rewrite','重新整理素材','materials')
for (const [key,label] of [['install','安装'],['connect','连接'],['collect','采集'],['sync','同步']]) {
  blocked('extension',key,label,'未接入采集扩展')
}
for (const page of ['product-images','posters','poster-remake','detail-page'] as const) {
  ai(page,'plan','生成文字方案','visual-plan')
  ai(page,'rewrite','局部文字改写','field')
  blocked(page,'generate','生成图片','需要授权生图工具和可核验的附件回执')
  blocked(page,'edit-image','编辑图片','需要授权参考图、工具和附件回执')
}
for (const pageId of Object.keys(STUDIO_PAGES) as StudioPageId[]) {
  for (const [key,label] of Object.entries({edit:'编辑',copy:'复制',save:'保存',history:'查看历史',delete:'删除',adopt:'采用',open:'打开原会话'})) {
    local(pageId,key,label)
  }
  add({pageId,actionId:`${pageId}:handoff`,kind:'handoff',label:'带到对话'})
}
export const STUDIO_ACTIONS: readonly StudioAction[] = Object.freeze([...catalog.values()])
export function studioAction(id: string) {
  const action = catalog.get(id)
  if (!action) throw Error('ACTION_UNKNOWN：未知创作动作')
  return action
}

/** No execution unless the build manifest contains this exact action and route. */
export function resolveStudioAction(id:string, manifest:readonly StudioSkillManifest[]) {
  const action = studioAction(id)
  if (action.kind === 'blocked') throw Error(`ACTION_BLOCKED：${action.reason}`)
  if (action.kind !== 'skill-ai') throw Error('ACTION_NOT_AI：本地和交接动作不执行模型')
  const route = CAPABILITY_ROUTES[action.capability]
  const matches = manifest.filter(m=>m.name===action.skillName)
  if (!matches.length) throw Error(`SKILL_NOT_REGISTERED：${action.skillName}`)
  const [skill] = matches
  if (matches.length!==1 || !skill.provider || skill.version!==action.skillVersion || !/^[a-f0-9]{64}$/.test(skill.contentHash)) {
    throw Error(`SKILL_VERSION_MISMATCH：${action.skillName}`)
  }
  if (!route || skill.actionId!==id || skill.capability!==action.capability || skill.outputContract!==action.output ||
      skill.requiredTools.length!==route.requiredTools.length || !route.requiredTools.every(t=>skill.requiredTools.includes(t))) {
    throw Error('SKILL_ROUTE_MISMATCH：能力、工具或输出合同不匹配')
  }
  return {action,skill,route}
}
