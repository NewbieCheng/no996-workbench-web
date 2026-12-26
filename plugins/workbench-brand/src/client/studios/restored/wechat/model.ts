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
import { splitBlocks } from './article.ts'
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
  /**
   * Stable identity per content block, aligned with splitBlocks(content).
   * Persisted with the draft so preview targets, handoff items and duplicate
   * events keep pointing at the same block after edits or reordering.
   */
  blockIds: string[]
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
    blockIds: [],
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

/**
 * A genuinely empty draft for「清空草稿」: context defaults (current product /
 * persona / theme) may stay, but prefilled prose, title, body, material and
 * candidates are cleared. Clearing never creates or restores content.
 */
export function createClearedWechatState(context?: StudioContext): WechatState {
  const initial = createInitialWechatState(context)
  return {
    ...initial,
    topic: '',
    goal: '',
    materialText: '',
    referenceText: '',
    creativeRequirements: '',
    extraParams: '',
    productText: '',
    personaText: '',
    materialRefIds: [],
    title: '',
    content: '',
    blockIds: [],
    angleCandidates: [],
    angleFingerprint: '',
    outlineBlocks: [],
    outlineFingerprint: '',
  }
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
  const content = text(value.content, 50000)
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
    content,
    blockIds: normalizeWechatBlockIds(value.blockIds, splitBlocks(content)),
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

/* ------------------------------------------------------------------ */
/* Stable article block identities                                    */
/* ------------------------------------------------------------------ */

const BLOCK_ID_PATTERN = /^b-[A-Za-z0-9]+-[A-Za-z0-9]+$/

/**
 * Deterministic fallback ID for old drafts that never stored block IDs.
 * The `b-` prefix keeps stable IDs distinguishable from legacy numeric
 * indices such as `content:1`.
 */
export function createWechatBlockId(block: string, attempt = 0): string {
  const digest = stableFingerprint(block).slice(0, 10)
  return `b-${digest}-${attempt.toString(36)}`
}

function isStableWechatBlockId(value: unknown): value is string {
  return typeof value === 'string' && BLOCK_ID_PATTERN.test(value)
}

/**
 * Align persisted block IDs with blocks re-derived from the content. Old
 * drafts (no IDs, partial IDs, duplicates or index-like values) get stable
 * deterministic fallbacks; valid existing IDs are always kept in place.
 */
export function normalizeWechatBlockIds(raw: unknown, blocks: readonly string[]): string[] {
  const candidates = Array.isArray(raw) ? raw : []
  const result: string[] = []
  const used = new Set<string>()
  for (let index = 0; index < blocks.length; index += 1) {
    const candidate = candidates[index]
    if (isStableWechatBlockId(candidate) && !used.has(candidate)) {
      result.push(candidate)
      used.add(candidate)
      continue
    }
    const block = blocks[index] ?? ''
    let attempt = 0
    let id = createWechatBlockId(block, attempt)
    while (used.has(id)) {
      attempt += 1
      id = createWechatBlockId(block, attempt)
    }
    result.push(id)
    used.add(id)
  }
  return result
}

/**
 * Carry block identities across a content edit. Unchanged blocks keep their
 * ID wherever they move; in-place edits keep the ID of the block they
 * replaced (paired in reading order); new blocks get fresh IDs. A removed ID
 * is never handed to a new block. Pure: the article text is never altered.
 */
export function reconcileWechatBlockIds(
  previousIds: readonly string[],
  previousContent: string,
  nextContent: string,
): string[] {
  const previousBlocks = splitBlocks(previousContent)
  const previous = normalizeWechatBlockIds(previousIds, previousBlocks)
  const nextBlocks = splitBlocks(nextContent)
  if (nextBlocks.length === 0) return []

  const assigned: Array<string | null> = nextBlocks.map(() => null)
  const previousUsed = previousBlocks.map(() => false)
  const anchors: Array<{ readonly nextIndex: number; readonly previousIndex: number }> = []
  const queues = new Map<string, number[]>()
  previousBlocks.forEach((block, index) => {
    const queue = queues.get(block)
    if (queue) queue.push(index)
    else queues.set(block, [index])
  })

  // 1. Unchanged blocks keep their identity in any order.
  nextBlocks.forEach((block, index) => {
    const queue = queues.get(block)
    while (queue && queue.length > 0) {
      const previousIndex = queue.shift() as number
      if (previousUsed[previousIndex]) continue
      previousUsed[previousIndex] = true
      assigned[index] = previous[previousIndex] ?? null
      anchors.push({ nextIndex: index, previousIndex })
      break
    }
  })

  // 2. An in-place edit pairs only with an unmatched original block occupying
  //    the same gap between unchanged anchors. A deleted block followed by a
  //    new block elsewhere is therefore not misread as "the same block edited".
  const remainingPrevious = previous
    .map((_, index) => index)
    .filter((index) => !previousUsed[index])
  const pairedPrevious = new Set<number>()
  for (let index = 0; index < assigned.length; index += 1) {
    if (assigned[index] !== null) continue
    const before = anchors.filter((anchor) => anchor.nextIndex < index).at(-1)
    const after = anchors.find((anchor) => anchor.nextIndex > index)
    const low = before ? before.previousIndex : -1
    const high = after ? after.previousIndex : previousBlocks.length
    if (high <= low) continue
    const gapPrevious = remainingPrevious.filter((previousIndex) => (
      previousIndex > low && previousIndex < high && !pairedPrevious.has(previousIndex)
    ))
    const previousIndex = gapPrevious[0]
    if (previousIndex === undefined) continue
    pairedPrevious.add(previousIndex)
    assigned[index] = previous[previousIndex] ?? null
  }

  // 3. Anything left is genuinely new and must not reuse a removed ID.
  const reserved = new Set(previous)
  for (let index = 0; index < assigned.length; index += 1) {
    if (assigned[index] !== null) continue
    const block = nextBlocks[index] ?? ''
    let attempt = reserved.size
    let id = createWechatBlockId(block, attempt)
    while (reserved.has(id)) {
      attempt += 1
      id = createWechatBlockId(block, attempt)
    }
    assigned[index] = id
    reserved.add(id)
  }
  return assigned.map((id, index) => id ?? createWechatBlockId(nextBlocks[index] ?? '', index))
}

/** Replace the article body while carrying block identities forward. */
export function withWechatContent(state: WechatState, content: string): WechatState {
  return {
    ...state,
    content,
    blockIds: reconcileWechatBlockIds(state.blockIds, state.content, content),
  }
}

export function withWechatTitle(state: WechatState, title: string): WechatState {
  return { ...state, title: title.slice(0, WECHAT_TITLE_MAX) }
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
