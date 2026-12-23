/**
 * Pure model for the Xiaohongshu studio.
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
  VOICE_OPTIONS,
  XHS_ARTICLE_TITLE_MAX,
  XHS_TAG_LENGTH_MAX,
  XHS_TAG_MAX,
  XHS_TITLE_MAX,
  type BriefLength,
  type ExpressionStyle,
  type HandoffState,
  type VoiceTone,
  type WorkMode,
  type XhsContentMode,
  type XhsTask,
} from './options.ts'

export interface XhsState {
  workMode: WorkMode
  mode: XhsContentMode
  topic: string
  audience: string
  goal: string
  expressionStyle: ExpressionStyle
  length: BriefLength
  imageCount: number
  voiceTone: VoiceTone
  creativeRequirements: string
  referenceText: string
  summary: string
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
  tags: string[]
  angleCandidates: string[]
  angleFingerprint: string
  outlineBlocks: string[]
  outlineFingerprint: string
}

export function pickRefId(refs: readonly StudioReference[] | undefined, candidate: unknown): string {
  return typeof candidate === 'string' && refs?.some((ref) => ref.id === candidate) ? candidate : ''
}

export function createInitialXhsState(context?: StudioContext): XhsState {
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
    mode: 'image_text',
    topic: typeof prefill?.topic === 'string' ? prefill.topic : '',
    audience: '',
    goal: typeof prefill?.goal === 'string' ? prefill.goal : '',
    expressionStyle: 'seeding',
    length: 'standard',
    imageCount: 4,
    voiceTone: 'bestie',
    creativeRequirements: '',
    referenceText: '',
    summary: '',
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
    tags: [],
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

export function buildXhsDraftText(state: XhsState, context?: StudioContext): string {
  const expression = EXPRESSION_OPTIONS.find((option) => option.value === state.expressionStyle)?.label ?? state.expressionStyle
  const length = LENGTH_OPTIONS.find((option) => option.value === state.length)?.label ?? state.length
  const voice = VOICE_OPTIONS.find((option) => option.value === state.voiceTone)?.label ?? state.voiceTone
  const product = refLabel(context?.products, state.productRefId) || state.productText.trim()
  const persona = refLabel(context?.personas, state.personaRefId) || state.personaText.trim()
  const materials = state.materialRefIds.map((id) => refLabel(context?.materials, id)).filter(Boolean)
  const lines = [
    '【小红书工坊 · 草稿】',
    `内容模式：${state.mode === 'article' ? '长文章' : '图文笔记'}`,
    `创作模式：${state.workMode === 'wizard' ? '爆款复刻' : '灵感创作'}`,
    `主题：${state.topic.trim() || '（未填写）'}`,
    `目标读者：${state.audience.trim() || '（未填写）'}`,
    `创作目标：${state.goal.trim() || '（未填写）'}`,
    `表达风格：${expression}`,
    `篇幅：${length}`,
    `语气风格：${voice}`,
    state.mode === 'image_text' ? `配图数量：${state.imageCount} 张（仅占位，未生成图片）` : '',
    `引用产品：${product || '未引用'}`,
    `引用人设：${persona || '未引用'}`,
    `参考素材：${materials.length > 0 ? materials.join('、') : state.materialText.trim() || '未引用'}`,
    `合规自检：${state.hardCheck ? '开启' : '关闭'}；自动话题标签：${state.autoTags ? '开启' : '关闭'}`,
    state.creativeRequirements.trim() ? `补充要求：${state.creativeRequirements.trim()}` : '',
    state.referenceText.trim() ? `参考素材正文：\n${state.referenceText.trim()}` : '',
    state.extraParams.trim() ? `补充参数：${state.extraParams.trim()}` : '',
    '---',
    `标题：${state.title.trim() || '（未填写）'}`,
    state.summary.trim() ? `摘要：${state.summary.trim()}` : '',
    `正文：\n${state.content.trim() || '（未填写）'}`,
    state.tags.length > 0 ? `话题标签：${state.tags.map((tag) => `#${tag}`).join(' ')}` : '',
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

export function normalizeXhsState(raw: unknown, context?: StudioContext): XhsState {
  const base = createInitialXhsState(undefined)
  const value = raw && typeof raw === 'object' ? raw as Partial<XhsState> : {}
  const text = (candidate: unknown, max: number): string => (typeof candidate === 'string' ? candidate.slice(0, max) : '')
  const workMode: WorkMode = value.workMode === 'wizard' || value.workMode === 'advanced' ? value.workMode : base.workMode
  const mode: XhsContentMode = value.mode === 'article' || value.mode === 'image_text' ? value.mode : base.mode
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
  const rawTags = Array.isArray(value.tags) ? value.tags : []
  const tags: string[] = []
  for (const rawTag of rawTags) {
    if (typeof rawTag !== 'string') continue
    const tag = rawTag.trim().replace(/^#+/, '').replace(/\s+/g, '').slice(0, XHS_TAG_LENGTH_MAX)
    if (tag && !tags.includes(tag) && tags.length < XHS_TAG_MAX) tags.push(tag)
  }
  return {
    workMode,
    mode,
    topic: text(value.topic, 1000),
    audience: text(value.audience, 200),
    goal: text(value.goal, 120),
    expressionStyle,
    length,
    imageCount,
    voiceTone,
    creativeRequirements: text(value.creativeRequirements, 3000),
    referenceText: text(value.referenceText, 12000),
    summary: text(value.summary, 400),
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
    title: text(value.title, mode === 'article' ? XHS_ARTICLE_TITLE_MAX : XHS_TITLE_MAX),
    content: text(value.content, 50000),
    tags,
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

export function xhsAngleFingerprint(data: XhsState): string {
  return stableFingerprint({
    topic: data.topic.trim(),
    title: data.title.trim(),
    content: data.content.trim(),
    summary: data.summary.trim(),
    audience: data.audience.trim(),
    goal: data.goal.trim(),
    workMode: data.workMode,
    contentMode: data.mode,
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

export function xhsOutlineFingerprint(data: XhsState): string {
  return stableFingerprint({
    topic: data.topic.trim(),
    title: data.title.trim(),
    summary: data.summary.trim(),
    content: data.content.trim(),
    workMode: data.workMode,
    contentMode: data.mode,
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

export function xhsDraftTitle(data: XhsState): string {
  return data.title.trim() || data.topic.trim() || '小红书笔记草稿'
}

export function xhsDraftSummary(data: XhsState): string {
  return `${data.mode === 'article' ? '长文章' : '图文笔记'} · ${data.content.trim().length} 字`
}

export function xhsReferenceText(data: XhsState): string {
  const parts: string[] = []
  if (data.title.trim()) parts.push(data.title.trim())
  if (data.content.trim()) parts.push(data.content.trim())
  if (data.tags.length > 0) parts.push(data.tags.map((tag) => `#${tag}`).join(' '))
  return parts.join('\n\n').trim()
}

export function pendingOutcomeLabel(status: string | undefined): string {
  if (status === 'accepted') return '已受理'
  if (status === 'processing') return '处理中'
  if (status === 'input-required') return '需要你补充确认'
  return '等待官方返回'
}

export function xhsAiSource(outcome: StudioExecutionOutcome): NonNullable<StudioHistoryEntry<XhsState>['source']> {
  return {
    kind: 'ai',
    ...(outcome.receiptId ? { runId: outcome.receiptId } : {}),
    ...(outcome.sessionId ? { sessionId: outcome.sessionId } : {}),
    ...(outcome.turn !== undefined ? { turn: outcome.turn } : {}),
    ...(outcome.seq !== undefined ? { seq: outcome.seq } : {}),
  }
}

/** Pass a section hint through a spread so the page keeps no direct subtitle prop. */
export function withSubtitle(subtitle: string): { subtitle: string } {
  return { subtitle }
}

export type {
  HandoffState,
  XhsTask,
}
