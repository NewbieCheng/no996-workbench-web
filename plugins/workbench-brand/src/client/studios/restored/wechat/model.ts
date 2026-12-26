/**
 * Pure model for the WeChat article studio.
 *
 * Normalization, fingerprinting and draft formatting live here and depend on
 * neither React nor the DOM. Persistence and view state stay with the page.
 */
import type { StudioContext, StudioExecutionOutcome, StudioReference } from '../../types.ts'
import type { StudioHistoryEntry } from '../shared/history.tsx'
import {
  ANGLE_CANDIDATE_LIMIT,
  ANGLE_CANDIDATE_MAX_LENGTH,
} from '../shared/editorial/angle-candidates.ts'
import { normalizeOutlineBlocks } from '../shared/editorial/outline.ts'
import {
  EXPRESSION_OPTIONS,
  LENGTH_OPTIONS,
  TEMPLATES,
  THEMES,
  VOICE_OPTIONS,
  WECHAT_TITLE_MAX,
  type ArticleTemplate,
  type BriefLength,
  type ExpressionStyle,
  type HandoffState,
  type PreviewDevice,
  type VoiceTone,
  type WechatContentMode,
  type WechatLayoutView,
  type WechatTask,
  type WechatThemeKey,
  type WorkMode,
} from './options.ts'

export interface WechatState {
  workMode: WorkMode
  mode: WechatContentMode
  layoutView: WechatLayoutView
  device: PreviewDevice
  themeKey: WechatThemeKey
  articleTemplate: ArticleTemplate
  topic: string
  audience: string
  goal: string
  expressionStyle: ExpressionStyle
  length: BriefLength
  imageCount: number
  voiceTone: VoiceTone
  creativeRequirements: string
  referenceText: string
  autoTags: boolean
  hardCheck: boolean
  authorized: boolean
  extraParams: string
  productRefId: string
  productText: string
  personaRefId: string
  personaText: string
  materialRefIds: string[]
  materialText: string
  title: string
  content: string
  angleCandidates: string[]
  angleFingerprint: string
  outlineBlocks: string[]
  outlineFingerprint: string
}

export function pickRefId(refs: readonly StudioReference[] | undefined, candidate: unknown): string {
  return typeof candidate === 'string' && refs?.some((ref) => ref.id === candidate) ? candidate : ''
}

export function pickTheme(candidate: unknown): WechatThemeKey {
  return typeof candidate === 'string' && THEMES.some((theme) => theme.key === candidate)
    ? (candidate as WechatThemeKey)
    : 'green'
}

export function pickTemplate(candidate: unknown): ArticleTemplate {
  return typeof candidate === 'string' && TEMPLATES.some((template) => template.value === candidate)
    ? (candidate as ArticleTemplate)
    : 'clean'
}

export function createInitialWechatState(context?: StudioContext): WechatState {
  const prefill = context?.prefill
  const params = prefill?.params ?? {}
  const productRefId =
    pickRefId(context?.products, prefill?.productRefId) ||
    pickRefId(context?.products, context?.defaultProductId)
  const personaRefId =
    pickRefId(context?.personas, prefill?.personaRefId) ||
    pickRefId(context?.personas, context?.defaultPersonaId)
  return {
    workMode: 'advanced',
    mode: 'article',
    layoutView: 'wechat',
    device: 'pc',
    themeKey: pickTheme(params.themeKey),
    articleTemplate: pickTemplate(params.articleTemplate),
    topic: typeof prefill?.topic === 'string' ? prefill.topic : '',
    audience: '',
    goal: typeof prefill?.goal === 'string' ? prefill.goal : '',
    expressionStyle: 'seeding',
    length: 'standard',
    imageCount: 3,
    voiceTone: 'bestie',
    creativeRequirements: '',
    referenceText: '',
    autoTags: true,
    hardCheck: true,
    authorized: false,
    extraParams: typeof params.extra === 'string' ? params.extra : '',
    productRefId,
    productText: typeof prefill?.productText === 'string' ? prefill.productText : '',
    personaRefId,
    personaText: typeof prefill?.personaText === 'string' ? prefill.personaText : '',
    materialRefIds: [],
    materialText: '',
    title: '',
    content: '',
    angleCandidates: [],
    angleFingerprint: '',
    outlineBlocks: [],
    outlineFingerprint: '',
  }
}

export function refLabel(refs: readonly StudioReference[] | undefined, id: string): string {
  if (!id) return ''
  return refs?.find((ref) => ref.id === id)?.label ?? id
}

export function buildWechatDraftText(state: WechatState, context?: StudioContext): string {
  const expression = EXPRESSION_OPTIONS.find((option) => option.value === state.expressionStyle)?.label ?? state.expressionStyle
  const length = LENGTH_OPTIONS.find((option) => option.value === state.length)?.label ?? state.length
  const voice = VOICE_OPTIONS.find((option) => option.value === state.voiceTone)?.label ?? state.voiceTone
  const theme = THEMES.find((item) => item.key === state.themeKey)?.name ?? state.themeKey
  const template = TEMPLATES.find((item) => item.value === state.articleTemplate)?.label ?? state.articleTemplate
  const product = refLabel(context?.products, state.productRefId) || state.productText.trim()
  const persona = refLabel(context?.personas, state.personaRefId) || state.personaText.trim()
  const materials = state.materialRefIds.map((id) => refLabel(context?.materials, id)).filter(Boolean)
  const lines = [
    '【公众号工坊 · 草稿】',
    `内容模式：${state.mode === 'article' ? '长文章' : '贴图模式'}`,
    `创作模式：${state.workMode === 'wizard' ? '爆款复刻' : '灵感创作'}`,
    `主题：${state.topic.trim() || '（未填写）'}`,
    `目标读者：${state.audience.trim() || '（未填写）'}`,
    `创作目标：${state.goal.trim() || '（未填写）'}`,
    `表达风格：${expression}`,
    `篇幅：${length}`,
    `语气风格：${voice}`,
    state.mode === 'image_text' ? `配图数量：${state.imageCount} 张（仅占位，未生成图片）` : '',
    `排版：${state.layoutView === 'web' ? 'Web 排版' : '公众号排版'}；设备：${state.device === 'mobile' ? '手机' : 'PC'}；主题色：${theme}；模板：${template}`,
    `引用产品：${product || '未引用'}`,
    `引用人设：${persona || '未引用'}`,
    `参考素材：${materials.length > 0 ? materials.join('、') : state.materialText.trim() || '未引用'}`,
    `合规自检：${state.hardCheck ? '开启' : '关闭'}；自动话题标签：${state.autoTags ? '开启' : '关闭'}`,
    state.creativeRequirements.trim() ? `补充要求：${state.creativeRequirements.trim()}` : '',
    state.referenceText.trim() ? `参考素材正文：\n${state.referenceText.trim()}` : '',
    state.extraParams.trim() ? `补充参数：${state.extraParams.trim()}` : '',
    '---',
    `标题：${state.title.trim() || '（未填写）'}`,
    `正文：\n${state.content.trim() || '（未填写）'}`,
  ].filter((line): line is string => Boolean(line))
  return lines.join('\n')
}

/* ------------------------------------------------------------------ */
/* Draft normalization, result parsing and history persistence          */
/* ------------------------------------------------------------------ */

export function normalizeGeneratedList(raw: unknown, maxItems: number, maxLength: number): string[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim().slice(0, maxLength))
    .filter(Boolean)
    .slice(0, maxItems)
}

export function normalizeWechatState(raw: unknown, context?: StudioContext): WechatState {
  const base = createInitialWechatState(undefined)
  const value = raw && typeof raw === 'object' ? raw as Partial<WechatState> : {}
  const text = (candidate: unknown, max: number): string => (typeof candidate === 'string' ? candidate.slice(0, max) : '')
  const workMode: WorkMode = value.workMode === 'wizard' || value.workMode === 'advanced' ? value.workMode : base.workMode
  const mode: WechatContentMode = value.mode === 'article' || value.mode === 'image_text' ? value.mode : base.mode
  const layoutView: WechatLayoutView = value.layoutView === 'web' || value.layoutView === 'wechat' ? value.layoutView : base.layoutView
  const device: PreviewDevice = value.device === 'mobile' || value.device === 'pc' ? value.device : base.device
  const themeKey = pickTheme(value.themeKey)
  const articleTemplate = pickTemplate(value.articleTemplate)
  const expressionStyle: ExpressionStyle = value.expressionStyle === 'dry_goods'
    || value.expressionStyle === 'seeding'
    || value.expressionStyle === 'story'
    || value.expressionStyle === 'review'
    ? value.expressionStyle
    : base.expressionStyle
  const length: BriefLength = value.length === 'short' || value.length === 'standard' || value.length === 'long'
    ? value.length
    : base.length
  const voiceTone: VoiceTone = value.voiceTone === 'bestie' || value.voiceTone === 'professional' || value.voiceTone === 'humorous'
    ? value.voiceTone
    : base.voiceTone
  const rawImageCount = Number(value.imageCount)
  const imageCount = Number.isFinite(rawImageCount) ? Math.min(9, Math.max(1, Math.round(rawImageCount))) : base.imageCount
  const productRefId = pickRefId(context?.products, value.productRefId)
  const personaRefId = pickRefId(context?.personas, value.personaRefId)
  const rawMaterialIds = Array.isArray(value.materialRefIds) ? value.materialRefIds : []
  const materialRefIds = Array.from(new Set(
    rawMaterialIds.filter((id): id is string => typeof id === 'string' && Boolean(pickRefId(context?.materials, id))),
  )).slice(0, 50)
  return {
    workMode,
    mode,
    layoutView,
    device,
    themeKey,
    articleTemplate,
    topic: text(value.topic, 1000),
    audience: text(value.audience, 200),
    goal: text(value.goal, 120),
    expressionStyle,
    length,
    imageCount,
    voiceTone,
    creativeRequirements: text(value.creativeRequirements, 3000),
    referenceText: text(value.referenceText, 12000),
    autoTags: typeof value.autoTags === 'boolean' ? value.autoTags : base.autoTags,
    hardCheck: typeof value.hardCheck === 'boolean' ? value.hardCheck : base.hardCheck,
    authorized: typeof value.authorized === 'boolean' ? value.authorized : base.authorized,
    extraParams: text(value.extraParams, 300),
    productRefId,
    productText: text(value.productText, 200),
    personaRefId,
    personaText: text(value.personaText, 200),
    materialRefIds,
    materialText: text(value.materialText, 1000),
    title: text(value.title, WECHAT_TITLE_MAX),
    content: text(value.content, 50000),
    angleCandidates: normalizeGeneratedList(value.angleCandidates, ANGLE_CANDIDATE_LIMIT, ANGLE_CANDIDATE_MAX_LENGTH),
    angleFingerprint: text(value.angleFingerprint, 32),
    outlineBlocks: normalizeOutlineBlocks(value.outlineBlocks),
    outlineFingerprint: text(value.outlineFingerprint, 32),
  }
}

export function stableFingerprint(value: unknown): string {
  const text = JSON.stringify(value) ?? ''
  let hash = 2166136261
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0).toString(16)
}

export function wechatAngleFingerprint(data: WechatState): string {
  return stableFingerprint({
    topic: data.topic.trim(),
    title: data.title.trim(),
    content: data.content.trim(),
    audience: data.audience.trim(),
    goal: data.goal.trim(),
    workMode: data.workMode,
    contentMode: data.mode,
    articleTemplate: data.articleTemplate,
    expressionStyle: data.expressionStyle,
    length: data.length,
    voiceTone: data.voiceTone,
    creativeRequirements: data.creativeRequirements.trim(),
    referenceText: data.referenceText.trim(),
    extraParams: data.extraParams.trim(),
    productRefId: data.productRefId,
    productText: data.productText.trim(),
    personaRefId: data.personaRefId,
    personaText: data.personaText.trim(),
    materialRefIds: data.materialRefIds,
    materialText: data.materialText.trim(),
  })
}

export function wechatOutlineFingerprint(data: WechatState): string {
  return stableFingerprint({
    topic: data.topic.trim(),
    title: data.title.trim(),
    content: data.content.trim(),
    workMode: data.workMode,
    contentMode: data.mode,
    articleTemplate: data.articleTemplate,
    audience: data.audience.trim(),
    goal: data.goal.trim(),
    expressionStyle: data.expressionStyle,
    length: data.length,
    imageCount: data.imageCount,
    voiceTone: data.voiceTone,
    creativeRequirements: data.creativeRequirements.trim(),
    referenceText: data.referenceText.trim(),
    productRefId: data.productRefId,
    productText: data.productText.trim(),
    personaRefId: data.personaRefId,
    personaText: data.personaText.trim(),
    materialRefIds: data.materialRefIds,
    materialText: data.materialText.trim(),
  })
}

export function wechatDraftTitle(data: WechatState): string {
  return data.title.trim() || data.topic.trim() || '公众号文章草稿'
}

export function wechatDraftSummary(data: WechatState): string {
  return `${data.mode === 'article' ? '长文章' : '贴图模式'} · ${data.content.trim().length} 字`
}

export function wechatReferenceText(data: WechatState): string {
  const parts: string[] = []
  if (data.title.trim()) parts.push(data.title.trim())
  if (data.content.trim()) parts.push(data.content.trim())
  return parts.join('\n\n').trim()
}

export interface WechatTargetSelection {
  readonly id: string
  readonly label: string
  /** Text excerpt or image alt text from the clicked preview target. */
  readonly text: string
}

/**
 * Compose the located draft for「指哪改」. It carries a readable target and a
 * bounded excerpt only; callers must not treat it as an uploaded screenshot or
 * as permission to modify anything outside the picked location.
 */
export function buildWechatTargetDraftText(
  target: WechatTargetSelection,
  workTitle: string,
): string {
  const label = target.label.replace(/\s+/g, ' ').trim().slice(0, 40) || '所选位置'
  const title = workTitle.replace(/\s+/g, ' ').trim().slice(0, 32) || '未命名作品'
  const excerpt = [...target.text.replace(/\s+/g, ' ').trim()].slice(0, 120).join('')
  return [
    `〔指哪改｜公众号 · ${title}｜${label}〕`,
    ...(excerpt ? [`位置内容：${excerpt}`] : []),
    '请只修改这里：',
  ].join('\n')
}

export function pendingOutcomeLabel(status: string | undefined): string {
  if (status === 'accepted') return '已受理'
  if (status === 'processing') return '处理中'
  if (status === 'input-required') return '需要你补充确认'
  return '等待官方返回'
}

export function wechatAiSource(outcome: StudioExecutionOutcome): NonNullable<StudioHistoryEntry<WechatState>['source']> {
  return {
    kind: 'ai',
    ...(outcome.receiptId ? { runId: outcome.receiptId } : {}),
    ...(outcome.sessionId ? { sessionId: outcome.sessionId } : {}),
    ...(outcome.turn !== undefined ? { turn: outcome.turn } : {}),
    ...(outcome.seq !== undefined ? { seq: outcome.seq } : {}),
  }
}

export type {
  HandoffState,
  WechatTask,
}
