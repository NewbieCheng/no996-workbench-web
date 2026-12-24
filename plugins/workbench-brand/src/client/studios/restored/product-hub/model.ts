/**
 * 产品中心的纯逻辑：三阶段分析归一化、定位章节解析、草稿归一化与归档 Markdown。
 *
 * 不依赖 React、DOM 或宿主；页面只负责编辑、事件与持久化交互。
 */
import {
  MAX_SELLING_POINTS,
  PRODUCT_LIMITS,
  findReference,
  type ProductForm,
  type SellingPoint,
} from '../../pages/foundation-model.ts'
import {
  StudioKnowledgeError,
  type StudioKnowledgeVerifiedDocument,
} from '../../../studio-knowledge.ts'
import type { StudioHistoryEntry } from '../shared/history.tsx'
import type {
  StudioExecutionOutcome,
  StudioPageProps,
  StudioReference,
} from '../../types.ts'
import { POSITION_CHAPTERS } from './options.ts'
import type {
  AcceptedExtractionField,
  AnalysisDoc,
  AnalysisMeta,
  AnalysisStep,
  ConfirmedSellingPoint,
  ExtractionFieldKey,
  ExtractState,
  InsightReport,
  PositionChapterDraft,
  PositionReport,
  ProductAnalysisState,
  ProductArtifactKey,
  ProductHostRef,
  ProductHubForm,
  ProductIntakeState,
  ProductListRow,
  SellingPointsConfirmation,
  VerifiedKnowledgeDoc,
} from './types.ts'

/** 与官方动作 productText 上限一致；原始输入只作为来源保存，不另行截断语义。 */
export const PRODUCT_INTAKE_LIMIT = 6000

const INSIGHT_CORE_LIMITS: Readonly<Record<'audience' | 'needs' | 'scenarios' | 'valueProposition', number>> = {
  audience: 1200,
  needs: 1200,
  scenarios: 1200,
  valueProposition: 1200,
}

const INSIGHT_COMMUNICATION_LIMITS: Readonly<Record<
  'scenarios' | 'valueSellingPoints' | 'purchaseBarriers' | 'decisionBarriers' | 'priority' | 'mainline',
  number
>> = {
  scenarios: 1500,
  valueSellingPoints: 1500,
  purchaseBarriers: 1500,
  decisionBarriers: 1500,
  priority: 1500,
  mainline: 1500,
}

const EXTRACTION_FIELD_KEYS: readonly ExtractionFieldKey[] = ['name', 'specs', 'price', 'certificates', 'sellingPoint']
const ARTIFACT_KEYS: readonly ProductArtifactKey[] = ['knowledge', 'insights', 'points']

export function emptyAnalysis(): ProductAnalysisState {
  return {
    knowledge: null,
    insights: null,
    position: null,
    positionConfirmed: false,
    sellingPointsConfirmed: false,
    activeStep: 0,
  }
}

function reportText(raw: unknown, max: number): string | undefined {
  if (typeof raw !== 'string') return undefined
  const text = raw.trim()
  return text ? text.slice(0, max) : undefined
}

/**
 * 归一化已校验的结构化洞察字段（用于持久化草稿的边界保护）。
 * 只保留已知键；未知键与空值丢弃，缺省的维度不补造。
 */
export function normalizeInsightReport(raw: unknown): InsightReport | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const value = raw as Record<string, unknown>
  const report: {
    core?: Record<string, string>
    priorityAudiences?: Array<{ name: string; needs: string; pains: string }>
    communication?: Record<string, string>
  } = {}
  if (value.core && typeof value.core === 'object' && !Array.isArray(value.core)) {
    const rawCore = value.core as Record<string, unknown>
    const core: Record<string, string> = {}
    for (const key of Object.keys(INSIGHT_CORE_LIMITS) as Array<keyof typeof INSIGHT_CORE_LIMITS>) {
      const text = reportText(rawCore[key], INSIGHT_CORE_LIMITS[key])
      if (text) core[key] = text
    }
    if (Object.keys(core).length > 0) report.core = core
  }
  if (Array.isArray(value.priorityAudiences)) {
    const audiences: Array<{ name: string; needs: string; pains: string }> = []
    for (const rawItem of value.priorityAudiences.slice(0, 5)) {
      if (!rawItem || typeof rawItem !== 'object' || Array.isArray(rawItem)) continue
      const item = rawItem as Record<string, unknown>
      const name = reportText(item.name, 80)
      const needs = reportText(item.needs, 600)
      const pains = reportText(item.pains, 600)
      if (!name || !needs || !pains) continue
      audiences.push({ name, needs, pains })
    }
    if (audiences.length > 0) report.priorityAudiences = audiences
  }
  if (value.communication && typeof value.communication === 'object' && !Array.isArray(value.communication)) {
    const rawCommunication = value.communication as Record<string, unknown>
    const communication: Record<string, string> = {}
    for (const key of Object.keys(INSIGHT_COMMUNICATION_LIMITS) as Array<keyof typeof INSIGHT_COMMUNICATION_LIMITS>) {
      const text = reportText(rawCommunication[key], INSIGHT_COMMUNICATION_LIMITS[key])
      if (text) communication[key] = text
    }
    if (Object.keys(communication).length > 0) report.communication = communication
  }
  return report as InsightReport
}

/** 解析官方识别动作回传的单条候选 JSON；字段与原文依据必须再次通过校验。 */
export function parseInsightReportItem(raw: string): InsightReport | null {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return null
  }
  return normalizeInsightReport(parsed)
}

export function normalizeAnalysisMeta(raw: unknown): AnalysisMeta {
  const metaRaw = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {}
  const generatedAt =
    typeof metaRaw.generatedAt === 'number' && Number.isFinite(metaRaw.generatedAt) ? metaRaw.generatedAt : 0
  const mode =
    metaRaw.mode === 'rewrite' || metaRaw.mode === 'generate' || metaRaw.mode === 'knowledge' || metaRaw.mode === 'insights'
      ? metaRaw.mode
      : undefined
  return {
    generatedAt,
    ...(typeof metaRaw.receiptId === 'string' && metaRaw.receiptId ? { receiptId: metaRaw.receiptId.slice(0, 200) } : {}),
    ...(typeof metaRaw.sessionId === 'string' && metaRaw.sessionId ? { sessionId: metaRaw.sessionId.slice(0, 200) } : {}),
    ...(typeof metaRaw.turn === 'number' && Number.isFinite(metaRaw.turn) ? { turn: metaRaw.turn } : {}),
    ...(typeof metaRaw.seq === 'number' && Number.isFinite(metaRaw.seq) ? { seq: metaRaw.seq } : {}),
    ...(mode ? { mode } : {}),
  }
}

export function normalizeAnalysisDoc(raw: unknown): AnalysisDoc | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const value = raw as Record<string, unknown>
  const content = typeof value.content === 'string' ? value.content.slice(0, 9000) : ''
  if (!content.trim()) return null
  const confirmed = value.confirmed === true
  const report = normalizeInsightReport(value.report)
  return {
    content,
    origin: value.origin === 'manual' ? 'manual' : 'ai',
    meta: normalizeAnalysisMeta(value.meta),
    confirmed,
    ...(confirmed && typeof value.confirmedAt === 'number' && Number.isFinite(value.confirmedAt)
      ? { confirmedAt: value.confirmedAt }
      : {}),
    ...(value.stale === true ? { stale: true } : {}),
    ...(report ? { report } : {}),
  }
}

export function chapterIdOf(index: number): string {
  return `chapter-${index}`
}

export function chapterIndexOf(raw: string): number | null {
  const text = raw
    .replace(/^[\s#>*_`~-]+/, '')
    .replace(/[*_`~\s]+$/, '')
    .trim()
  if (!text) return null
  for (const spec of POSITION_CHAPTERS) {
    if (text.includes(spec.title)) return spec.index
  }
  const cnMap: Readonly<Record<string, number>> = { '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6 }
  const match = text.match(
    /^(?:第\s*([一二三四五六\d]+)\s*章|([一二三四五六\d]+)\s*[、.．:：)）]|(\d{1,2})\s*[、.．:：)）])/,
  )
  const token = match?.[1] ?? match?.[2] ?? match?.[3]
  if (!token) {
    const bare = text.match(/^(\d{1,2})\s+/)
    if (bare) {
      const number = Number(bare[1])
      return Number.isInteger(number) && number >= 1 && number <= 6 ? number : null
    }
    return null
  }
  if (cnMap[token]) return cnMap[token]
  const number = Number(token)
  return Number.isInteger(number) && number >= 1 && number <= 6 ? number : null
}

export function looksLikeChapterHeading(line: string): boolean {
  const trimmed = line.trim()
  if (!trimmed || trimmed.length > 100) return false
  if (/^#{1,6}\s+/.test(trimmed)) return true
  if (/^(?:\*\*|__)?\s*(?:第\s*[一二三四五六\d]+\s*章|[一二三四五六\d]+\s*[、.．:：)）]|\d{1,2}\s*[、.．:：)）])/.test(trimmed)) {
    return true
  }
  const bare = trimmed.replace(/^[*#_\s]+|[*#_\s：:]+$/g, '')
  return POSITION_CHAPTERS.some((spec) => bare === spec.title)
}

export function parsePositionChapters(rawText: string): PositionChapterDraft[] {
  const buckets = new Map<number, string[]>()
  for (const spec of POSITION_CHAPTERS) buckets.set(spec.index, [])
  const preamble: string[] = []
  let current: number | null = null
  for (const line of rawText.split(/\r?\n/)) {
    const index = looksLikeChapterHeading(line) ? chapterIndexOf(line) : null
    if (index !== null) {
      current = index
      continue
    }
    if (current === null) preamble.push(line)
    else buckets.get(current)!.push(line)
  }
  let chapters: PositionChapterDraft[] = POSITION_CHAPTERS.map((spec) => ({
    id: chapterIdOf(spec.index),
    title: spec.title,
    content: buckets.get(spec.index)!.join('\n').trim(),
    origin: 'ai' as const,
  }))
  if (!chapters.some((chapter) => chapter.content.trim().length > 0)) {
    const full = rawText.trim()
    return POSITION_CHAPTERS.map((spec) => ({
      id: chapterIdOf(spec.index),
      title: spec.title,
      content: spec.index === 1 ? full : '',
      origin: 'ai' as const,
    }))
  }
  const preambleText = preamble.join('\n').trim()
  if (preambleText) {
    const first = chapters[0]!
    chapters[0] = {
      ...first,
      content: first.content ? `${preambleText}\n\n${first.content}` : preambleText,
    }
  }
  return chapters
}

export function composePositionReportText(chapters: readonly PositionChapterDraft[]): string {
  return chapters
    .filter((chapter) => chapter.content.trim())
    .map((chapter) => `## ${chapter.title}\n\n${chapter.content.trim()}`)
    .join('\n\n')
}

export function normalizePositionReport(raw: unknown): PositionReport | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const value = raw as Record<string, unknown>
  const rawText = typeof value.rawText === 'string' ? value.rawText.slice(0, 90000) : ''
  let chapters: PositionChapterDraft[]
  const rawChapters = Array.isArray(value.chapters) ? value.chapters.slice(0, 12) : []
  if (rawChapters.length > 0) {
    const byId = new Map<string, { content: string; origin: PositionChapterDraft['origin'] }>()
    for (const item of rawChapters) {
      if (!item || typeof item !== 'object') continue
      const record = item as Record<string, unknown>
      const id = typeof record.id === 'string' ? record.id : typeof record.key === 'string' ? record.key : ''
      if (!/^chapter-[1-6]$/.test(id)) continue
      const content = typeof record.content === 'string' ? record.content.slice(0, 30000) : ''
      const origin = record.origin === 'manual' ? 'manual' : 'ai'
      byId.set(id, { content, origin })
    }
    chapters = POSITION_CHAPTERS.map((spec) => {
      const id = chapterIdOf(spec.index)
      const found = byId.get(id)
      return { id, title: spec.title, content: found?.content ?? '', origin: found?.origin ?? 'ai' }
    })
  } else if (rawText.trim()) {
    chapters = parsePositionChapters(rawText)
  } else {
    return null
  }
  if (!chapters.some((chapter) => chapter.content.trim().length > 0)) return null
  return {
    chapters,
    rawText: rawText.trim() ? rawText : composePositionReportText(chapters),
    meta: normalizeAnalysisMeta(value.meta),
  }
}

function snapshotTextHash(input: string): string {
  let hash = 2166136261
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0).toString(36)
}

/** 已确认且未过期的上游文档指纹；文档变化或落入待复核时指纹改变/清空。 */
function upstreamDocStamp(doc: AnalysisDoc | null | undefined): string {
  if (!doc || doc.confirmed !== true || doc.stale === true || !doc.content.trim()) return ''
  return `${doc.confirmedAt ?? 0}:${doc.content.length}:${snapshotTextHash(doc.content)}`
}

export function normalizeSellingPointsConfirmation(raw: unknown): SellingPointsConfirmation | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const value = raw as Record<string, unknown>
  const at = typeof value.at === 'number' && Number.isFinite(value.at) ? value.at : NaN
  if (!Number.isFinite(at)) return undefined
  const rawPoints = Array.isArray(value.points) ? value.points : []
  const points: ConfirmedSellingPoint[] = []
  const seen = new Set<string>()
  for (let index = 0; index < Math.min(rawPoints.length, MAX_SELLING_POINTS); index += 1) {
    const item = rawPoints[index]
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue
    const record = item as Record<string, unknown>
    const text = textOf(record.text, PRODUCT_LIMITS.sellingPointText).trim()
    const evidence = textOf(record.evidence, PRODUCT_LIMITS.sellingPointEvidence).trim()
    if (!text || !evidence) continue
    let id = typeof record.id === 'string' && record.id.trim()
      ? record.id.trim().slice(0, 160)
      : `sp-confirmed-${index + 1}`
    while (seen.has(id)) id = `${id}-${index + 1}`
    seen.add(id)
    points.push({ id, text, evidence })
  }
  if (points.length === 0) return undefined
  const rawUpstream = value.upstream && typeof value.upstream === 'object' && !Array.isArray(value.upstream)
    ? value.upstream as Record<string, unknown>
    : {}
  const knowledge = typeof rawUpstream.knowledge === 'string' ? rawUpstream.knowledge.slice(0, 200) : ''
  const insights = typeof rawUpstream.insights === 'string' ? rawUpstream.insights.slice(0, 200) : ''
  if (!knowledge || !insights) return undefined
  return { at, points, upstream: { knowledge, insights } }
}

export function normalizeAnalysisState(raw: unknown): ProductAnalysisState {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return emptyAnalysis()
  const value = raw as Record<string, unknown>
  const knowledge = normalizeAnalysisDoc(value.knowledge)
  const insights = normalizeAnalysisDoc(value.insights)
  const position = normalizePositionReport(value.position)
  const positionConfirmed = value.positionConfirmed === true && Boolean(position)
  const sellingPointsConfirmation = normalizeSellingPointsConfirmation(value.sellingPointsConfirmation)
  // 旧稿没有独立的卖点确认记录：即使 positionConfirmed 为 true 也不视为卖点已确认。
  const sellingPointsConfirmed = value.sellingPointsConfirmed === true && Boolean(sellingPointsConfirmation)
  const wanted: AnalysisStep = value.activeStep === 2 ? 2 : value.activeStep === 1 ? 1 : 0
  let activeStep: AnalysisStep = 0
  if (wanted >= 1 && knowledge?.confirmed) activeStep = 1
  if (wanted === 2 && knowledge?.confirmed && insights?.confirmed) activeStep = 2
  return {
    knowledge,
    insights,
    position,
    positionConfirmed,
    sellingPointsConfirmed,
    activeStep,
    ...(positionConfirmed &&
    typeof value.positionConfirmedAt === 'number' &&
    Number.isFinite(value.positionConfirmedAt)
      ? { positionConfirmedAt: value.positionConfirmedAt }
      : {}),
    ...(sellingPointsConfirmed && sellingPointsConfirmation
      ? {
          sellingPointsConfirmedAt:
            typeof value.sellingPointsConfirmedAt === 'number' && Number.isFinite(value.sellingPointsConfirmedAt)
              ? value.sellingPointsConfirmedAt
              : sellingPointsConfirmation.at,
        }
      : {}),
    ...(value.positionStale === true && position ? { positionStale: true } : {}),
    ...(sellingPointsConfirmation ? { sellingPointsConfirmation } : {}),
    ...(value.sellingPointsStale === true ? { sellingPointsStale: true } : {}),
    ...(value.sellingPointsNeedsReview === true ? { sellingPointsNeedsReview: true } : {}),
  }
}

export function confirmedCountOf(analysis: ProductAnalysisState): number {
  return [
    analysis.knowledge?.confirmed,
    analysis.insights?.confirmed,
    analysis.sellingPointsConfirmed,
  ].filter(Boolean).length
}

/** 同时填写了卖点描述与依据的卖点（确认阶段 3 只认这些）。 */
export function substantiveSellingPoints(form: ProductForm | ProductHubForm): ConfirmedSellingPoint[] {
  const out: ConfirmedSellingPoint[] = []
  for (const point of form.sellingPoints) {
    const text = point.text.trim()
    const evidence = point.evidence.trim()
    if (!text || !evidence) continue
    out.push({
      id: point.id,
      text: text.slice(0, PRODUCT_LIMITS.sellingPointText),
      evidence: evidence.slice(0, PRODUCT_LIMITS.sellingPointEvidence),
    })
  }
  return out
}

export function substantivePointCount(form: ProductForm | ProductHubForm): number {
  return substantiveSellingPoints(form).length
}

export interface ParsedSellingPointCandidate {
  readonly text: string
  readonly evidence: string
}

/**
 * 解析 product-hub:generate 官方动作返回的卖点候选行（`建议：…\n原文：…`）。
 * 新版 5–8 条、旧版 3–5 条都可读取；数量不在 3–8 或格式不符时整体作废。
 */
export function parseSellingPointCandidates(
  items: readonly { readonly text?: string }[] | undefined,
): ParsedSellingPointCandidate[] | null {
  if (!Array.isArray(items) || items.length < 3 || items.length > 8) return null
  const parsed: ParsedSellingPointCandidate[] = []
  for (const item of items) {
    const [suggestion, evidence, extra] = (item?.text ?? '').split('\n')
    if (!suggestion?.startsWith('建议：') || !evidence?.startsWith('原文：') || extra !== undefined) return null
    if (!suggestion.slice(3).trim() || !evidence.slice(3).trim()) return null
    parsed.push({ text: suggestion, evidence })
  }
  return parsed
}

function sameConfirmedPoints(
  expected: readonly ConfirmedSellingPoint[],
  actual: readonly ConfirmedSellingPoint[],
): boolean {
  if (expected.length !== actual.length) return false
  return expected.every((point, index) => {
    const other = actual[index]!
    return point.id === other.id && point.text === other.text && point.evidence === other.evidence
  })
}

export type SellingPointsState = 'empty' | 'incomplete' | 'pending' | 'review' | 'stale' | 'confirmed'

export interface SellingPointsStatus {
  readonly state: SellingPointsState
  readonly label: string
  readonly tone: 'ok' | 'draft' | 'warn' | 'empty'
  readonly filledCount: number
  readonly substantiveCount: number
  readonly canConfirm: boolean
  readonly confirmedAt?: number
  readonly reason: string
}

/** 第三阶段 / 列表 / 摘要 / 档案状态的唯一判定入口：只看独立卖点确认，不看定位。 */
export function sellingPointsStatusOf(
  form: ProductForm | ProductHubForm,
  rawAnalysis: unknown,
): SellingPointsStatus {
  const analysis = normalizeAnalysisState(rawAnalysis)
  const filledCount = form.sellingPoints.filter((point) => point.text.trim() || point.evidence.trim()).length
  const substantive = substantiveSellingPoints(form)
  const substantiveCount = substantive.length
  const record = analysis.sellingPointsConfirmation
  const recordMatchesPoints = Boolean(record && sameConfirmedPoints(record.points, substantive))
  const recordMatchesUpstream = Boolean(
    record
    && record.upstream.knowledge === upstreamDocStamp(analysis.knowledge)
    && record.upstream.insights === upstreamDocStamp(analysis.insights),
  )
  const gate = Boolean(
    analysis.knowledge?.confirmed
    && analysis.knowledge.stale !== true
    && analysis.insights?.confirmed
    && analysis.insights.stale !== true,
  )
  const isConfirmed = Boolean(
    gate
    && analysis.sellingPointsConfirmed
    && record
    && recordMatchesPoints
    && recordMatchesUpstream,
  )
  const base = { filledCount, substantiveCount, canConfirm: gate && substantiveCount > 0 && !isConfirmed }
  if (filledCount === 0) {
    return {
      ...base,
      state: 'empty',
      label: '待生成',
      tone: 'empty',
      reason: '尚无核心卖点；请先手写或从 AI 候选采用至少 1 条。',
    }
  }
  if (substantiveCount === 0) {
    return {
      ...base,
      state: 'incomplete',
      label: '待补充依据',
      tone: 'draft',
      reason: '确认前至少需要 1 条同时填写了卖点描述与依据的核心卖点。',
    }
  }
  if (analysis.sellingPointsStale === true || (record && !recordMatchesUpstream)) {
    return {
      ...base,
      state: 'stale',
      label: '上游已更新',
      tone: 'warn',
      reason: '上游文档已更新，请重新核对核心卖点并重新确认阶段 3。',
    }
  }
  if ((record && !recordMatchesPoints) || analysis.sellingPointsNeedsReview === true) {
    return {
      ...base,
      state: 'review',
      label: record && !recordMatchesPoints ? '已变更 · 待复核' : '待复核',
      tone: 'warn',
      reason: '卖点或确认记录已变化，请复核后重新确认阶段 3。',
    }
  }
  if (isConfirmed && record) {
    return {
      ...base,
      state: 'confirmed',
      label: '已确认',
      tone: 'ok',
      canConfirm: false,
      confirmedAt: record.at,
      reason: '核心卖点已由你确认；三步分析已完成。',
    }
  }
  return {
    ...base,
    state: 'pending',
    label: '待确认',
    tone: 'draft',
    reason: gate
      ? '核对核心卖点与依据后点击「确认本阶段」即可完成三步。'
      : '请先依次确认阶段 1《产品知识母文档》与阶段 2《用户画像与消费场景》。',
  }
}

export function buildSellingPointsConfirmation(
  form: ProductForm | ProductHubForm,
  rawAnalysis: unknown,
  at: number,
): SellingPointsConfirmation | null {
  const analysis = normalizeAnalysisState(rawAnalysis)
  const gate = Boolean(
    analysis.knowledge?.confirmed
    && analysis.knowledge.stale !== true
    && analysis.insights?.confirmed
    && analysis.insights.stale !== true,
  )
  if (!gate) return null
  const points = substantiveSellingPoints(form)
  if (points.length === 0) return null
  return {
    at,
    points,
    upstream: {
      knowledge: upstreamDocStamp(analysis.knowledge),
      insights: upstreamDocStamp(analysis.insights),
    },
  }
}

/** 卖点变更/上游变更时使确认失效；保留最近记录用于识别“待复核”。 */
export function clearSellingPointsConfirmation(rawAnalysis: unknown, stale = false): ProductAnalysisState {
  const analysis = normalizeAnalysisState(rawAnalysis)
  const {
    sellingPointsConfirmedAt: _confirmedAt,
    sellingPointsStale: _stale,
    ...rest
  } = analysis
  return {
    ...rest,
    sellingPointsConfirmed: false,
    ...(stale === true ? { sellingPointsStale: true } : {}),
  }
}

export function clampText(text: string, limit: number): string {
  return text.length <= limit ? text : `${text.slice(0, Math.max(0, limit - 14))}…（已按上限截断）`
}

export function buildProductFactsText(form: ProductForm): string {
  return [
    form.name.trim() ? `产品名称：${form.name.trim()}` : '',
    form.specs.trim() ? `规格参数：${form.specs.trim()}` : '',
    form.price.trim() ? `价格口径：${form.price.trim()}` : '',
    form.certificates.trim() ? `证书/资质：${form.certificates.trim()}` : '',
    (form as ProductHubForm).intake?.text?.trim()
      ? `原始产品资料（未改写）：\n${(form as ProductHubForm).intake!.text.trim()}`
      : '',
    ...form.sellingPoints.flatMap((point) => [
      point.text.trim() ? `核心卖点：${point.text.trim()}` : '',
      point.evidence.trim() ? `卖点依据：${point.evidence.trim()}` : '',
    ]),
  ]
    .filter(Boolean)
    .join('\n')
}

/** 已确认的上游文档原文，随阶段 2/3 的真实执行请求传递（targetText ≤ 20000）。 */
export function confirmedUpstreamText(analysis: ProductAnalysisState, limit = 20000): string {
  const parts: string[] = []
  if (analysis.knowledge?.confirmed && analysis.knowledge.content.trim()) {
    parts.push(`【已确认的产品知识母文档】\n${analysis.knowledge.content.trim()}`)
  }
  if (analysis.insights?.confirmed && analysis.insights.content.trim()) {
    parts.push(`【已确认的用户画像与消费场景】\n${analysis.insights.content.trim()}`)
  }
  return clampText(parts.join('\n\n'), limit)
}

/** 定位结论请求的 productText 上限 6000：产品事实在前，已确认上游文档在后。 */
export function positioningProductText(form: ProductHubForm, analysis: ProductAnalysisState): string {
  const base = buildProductFactsText(form)
  const upstream = confirmedUpstreamText(analysis, 20000)
  return clampText([base, upstream].filter(Boolean).join('\n\n'), 6000)
}

export function analysisMetaOf(outcome: StudioExecutionOutcome, mode: AnalysisMeta['mode']): AnalysisMeta {
  return {
    generatedAt: Date.now(),
    ...(outcome.receiptId ? { receiptId: outcome.receiptId } : {}),
    ...(outcome.sessionId ? { sessionId: outcome.sessionId } : {}),
    ...(outcome.turn !== undefined ? { turn: outcome.turn } : {}),
    ...(outcome.seq !== undefined ? { seq: outcome.seq } : {}),
    ...(mode ? { mode } : {}),
  }
}

export function outcomeIssueOf(
  outcome: StudioExecutionOutcome,
  noun: string,
): { readonly state: ExtractState; readonly message: string; readonly tone: 'error' | 'info' } | null {
  if (outcome.status === 'completed') return null
  if (outcome.status === 'cancelled') {
    return {
      state: 'cancelled',
      message: outcome.message || outcome.error || `已取消本次${noun}；现有内容未改变。`,
      tone: 'info',
    }
  }
  if (outcome.status === 'failed' || outcome.status === 'rejected') {
    return {
      state: 'error',
      message: `执行失败：${outcome.error || outcome.message || '请查看右侧会话。'}`,
      tone: 'error',
    }
  }
  return {
    state: 'pending',
    message: outcome.message || outcome.error || '官方执行尚未完成回填，请查看右侧会话；当前内容未被修改。',
    tone: 'info',
  }
}

export function formatAnalysisTime(timestamp: number | undefined): string {
  if (!timestamp) return ''
  try {
    return new Date(timestamp).toLocaleString('zh-CN', { hour12: false })
  } catch {
    return ''
  }
}

/** 用户选择「直接手写」时给出的空骨架，只含章节结构，不含任何 AI 结果或事实。 */
export function manualStageSkeleton(step: 0 | 1, form: ProductHubForm): string {
  const name = form.name.trim() || '未命名产品'
  if (step === 0) {
    return [
      `# 《${name}产品知识母文档》`,
      '',
      '## 0. 文档信息',
      '',
      `- 产品名称：${form.name.trim() || '待补充'}`,
      '- 文档类型：大健康产品知识母文档',
      '- 文档状态：本人手写（未完成）',
      '',
      '## 1. 产品一页总览',
      '',
      '（待补充：只填写有原始资料依据的内容）',
      '',
      '## 16. 当前资料缺失',
      '',
      '（待补充）',
      '',
    ].join('\n')
  }
  return [
    `# 《${name}产品用户洞察确认卡》`,
    '',
    '## 0. 文档信息',
    '',
    `- 产品名称：${form.name.trim() || '待补充'}`,
    '- 分析依据：《产品知识母文档》',
    '- 状态：本人手写（待企业确认）',
    '',
    '## 1. 一句话用户洞察',
    '',
    '（待补充）',
    '',
    '## 2. 核心用户画像',
    '',
    '（待补充：3–5 类）',
    '',
    '## 3. 核心消费场景',
    '',
    '（待补充：6–8 个）',
    '',
  ].join('\n')
}

export function textOf(value: unknown, maxLength: number): string {
  return typeof value === 'string' ? value.slice(0, maxLength) : ''
}

export function extractVerifiedKnowledgeDoc(raw: unknown): VerifiedKnowledgeDoc | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const record = raw as Record<string, unknown>
  const rel = typeof record.rel === 'string' ? record.rel.trim().slice(0, 1024) : ''
  const hash = typeof record.hash === 'string' ? record.hash.trim().slice(0, 512) : ''
  const libraryId = typeof record.libraryId === 'string' ? record.libraryId.trim().slice(0, 256) : ''
  const revision = typeof record.revision === 'number' && Number.isFinite(record.revision) && record.revision >= 0
    ? record.revision
    : NaN
  if (!rel || !hash || !libraryId || !Number.isFinite(revision)) return null
  return { rel, hash, revision, libraryId }
}

export function knowledgeDocOf(form: ProductForm): VerifiedKnowledgeDoc | null {
  return extractVerifiedKnowledgeDoc((form as ProductHubForm).knowledgeDoc)
}

function normalizeAcceptedFields(raw: unknown): AcceptedExtractionField[] {
  if (!Array.isArray(raw)) return []
  const fields: AcceptedExtractionField[] = []
  for (const item of raw.slice(0, 24)) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue
    const record = item as Record<string, unknown>
    if (typeof record.field !== 'string' || !EXTRACTION_FIELD_KEYS.includes(record.field as ExtractionFieldKey)) continue
    if (typeof record.value !== 'string' || !record.value.trim() || typeof record.quote !== 'string' || !record.quote.trim()) continue
    fields.push({
      field: record.field as ExtractionFieldKey,
      value: record.value.trim().slice(0, 400),
      quote: record.quote.trim().slice(0, 400),
    })
  }
  return fields
}

/** 原始自由输入与用户已确认的字段依据；未填写/无效时返回 null。 */
export function normalizeProductIntake(raw: unknown): ProductIntakeState | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const value = raw as Record<string, unknown>
  const text = typeof value.text === 'string' ? value.text.slice(0, PRODUCT_INTAKE_LIMIT) : ''
  if (!text.trim()) return null
  const updatedAt = typeof value.updatedAt === 'number' && Number.isFinite(value.updatedAt) ? value.updatedAt : 0
  const lastRaw = value.lastAccepted
  let lastAccepted: ProductIntakeState['lastAccepted']
  if (lastRaw && typeof lastRaw === 'object' && !Array.isArray(lastRaw)) {
    const record = lastRaw as Record<string, unknown>
    const fields = normalizeAcceptedFields(record.fields)
    if (fields.length > 0) {
      lastAccepted = {
        at: typeof record.at === 'number' && Number.isFinite(record.at) ? record.at : 0,
        ...(typeof record.sessionId === 'string' && record.sessionId
          ? { sessionId: record.sessionId.slice(0, 200) }
          : {}),
        ...(typeof record.receiptId === 'string' && record.receiptId
          ? { receiptId: record.receiptId.slice(0, 200) }
          : {}),
        fields,
      }
    }
  }
  return { text, updatedAt, ...(lastAccepted ? { lastAccepted } : {}) }
}

export function normalizeArtifactDocs(raw: unknown): Partial<Record<ProductArtifactKey, VerifiedKnowledgeDoc>> | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const record = raw as Record<string, unknown>
  const out: Partial<Record<ProductArtifactKey, VerifiedKnowledgeDoc>> = {}
  for (const key of ARTIFACT_KEYS) {
    const doc = extractVerifiedKnowledgeDoc(record[key])
    if (doc) out[key] = doc
  }
  return Object.keys(out).length > 0 ? out : null
}

/** Normalize any persisted/history snapshot into a bounded ProductForm draft. */
export function normalizeProductForm(raw: unknown): ProductHubForm {
  const value = raw && typeof raw === 'object' ? (raw as Partial<ProductHubForm>) : {}
  const rawPoints = Array.isArray(value.sellingPoints) ? value.sellingPoints : []
  const seen = new Set<string>()
  const sellingPoints: SellingPoint[] = []
  for (let index = 0; index < Math.min(rawPoints.length, MAX_SELLING_POINTS); index += 1) {
    const item = rawPoints[index]
    if (!item || typeof item !== 'object') continue
    const record = item as { id?: unknown; text?: unknown; evidence?: unknown }
    let id = typeof record.id === 'string' && record.id.trim()
      ? record.id.trim().slice(0, 160)
      : `sp-restored-${index + 1}`
    while (seen.has(id)) id = `${id}-${index + 1}`
    seen.add(id)
    sellingPoints.push({
      id,
      text: textOf(record.text, PRODUCT_LIMITS.sellingPointText),
      evidence: textOf(record.evidence, PRODUCT_LIMITS.sellingPointEvidence),
    })
  }
  const rawMaterials = Array.isArray(value.materialRefIds) ? value.materialRefIds : []
  const materialRefIds: string[] = []
  for (const rawId of rawMaterials) {
    if (typeof rawId !== 'string') continue
    const id = rawId.trim().slice(0, 160)
    if (!id || materialRefIds.includes(id)) continue
    materialRefIds.push(id)
    if (materialRefIds.length >= 100) break
  }
  const knowledgeDoc = extractVerifiedKnowledgeDoc(value.knowledgeDoc)
  const intake = normalizeProductIntake(value.intake)
  const artifactDocs = normalizeArtifactDocs(value.artifactDocs)
  const rawSeed = value.seed && typeof value.seed === 'object' && !Array.isArray(value.seed)
    ? (value.seed as unknown as Record<string, unknown>)
    : null
  const seed = rawSeed && typeof rawSeed.seedId === 'string' && rawSeed.seedId.trim()
    ? {
        seedId: rawSeed.seedId.trim().slice(0, 160),
        subtitle: textOf(rawSeed.subtitle, 200),
        category: textOf(rawSeed.category, 80),
        sourceLabel: textOf(rawSeed.sourceLabel, 200),
        version: textOf(rawSeed.version, 40),
      }
    : null
  let analysis = normalizeAnalysisState(value.analysis)
  const rawAnalysis = value.analysis && typeof value.analysis === 'object' && !Array.isArray(value.analysis)
    ? value.analysis as unknown as Record<string, unknown>
    : null
  const hasIndependentConfirmationFields = Boolean(
    rawAnalysis
    && (
      Object.prototype.hasOwnProperty.call(rawAnalysis, 'sellingPointsConfirmed')
      || Object.prototype.hasOwnProperty.call(rawAnalysis, 'sellingPointsConfirmation')
    ),
  )
  // 旧稿只有 positionConfirmed：保留原定位与明细，卖点需重新复核，绝不冒充已确认。
  if (
    rawAnalysis
    && !hasIndependentConfirmationFields
    && analysis.positionConfirmed
    && !analysis.sellingPointsConfirmed
    && sellingPoints.some((point) => point.text.trim() && point.evidence.trim())
  ) {
    analysis = { ...analysis, sellingPointsNeedsReview: true }
  }
  return {
    name: textOf(value.name, PRODUCT_LIMITS.name),
    sellingPoints,
    specs: textOf(value.specs, PRODUCT_LIMITS.specs),
    price: textOf(value.price, PRODUCT_LIMITS.price),
    certificates: textOf(value.certificates, PRODUCT_LIMITS.certificates),
    // 只有已保存并回读验证的知识库回执才能作为母文档引用；旧的自由文本不作数。
    masterDocRef: knowledgeDoc ? knowledgeDoc.rel : '',
    materialRefIds,
    ...(knowledgeDoc ? { knowledgeDoc } : {}),
    ...(intake ? { intake } : {}),
    ...(artifactDocs ? { artifactDocs } : {}),
    ...(seed ? { seed } : {}),
    ...(value.analysis !== undefined ? { analysis } : {}),
  }
}

/** Only an explicit prefill may select materials; otherwise start with none. */
export function explicitMaterialIdsOf(context: StudioPageProps['context']): string[] {
  const raw = context?.prefill?.params?.materialIds ?? context?.prefill?.params?.materialRefIds ?? ''
  if (typeof raw !== 'string' || !raw.trim()) return []
  const tokens = raw.split(/[,\s，]+/).map((item) => item.trim()).filter(Boolean)
  const available = new Set((context?.materials ?? []).map((ref) => ref.id))
  const filtered = Array.isArray(context?.materials) ? tokens.filter((id) => available.has(id)) : tokens
  return Array.from(new Set(filtered))
}

export function filledPointCount(form: ProductForm): number {
  return form.sellingPoints.filter((point) => point.text.trim() || point.evidence.trim()).length
}

export function historyTitleOf(form: ProductHubForm): string {
  return form.name.trim() || '产品草稿'
}

export function buildProductRows(input: {
  readonly drafts: Readonly<Record<string, ProductForm | undefined>>
  readonly versions: Readonly<Record<string, number | undefined>>
  readonly filteredProducts: readonly StudioReference[]
  readonly hostProducts: readonly StudioReference[]
}): ProductListRow[] {
  const { drafts, versions, filteredProducts, hostProducts } = input
  const extendedOf = (ref: StudioReference | null): ProductHostRef =>
    (ref ?? {}) as ProductHostRef
  const archiveStatusOf = (draft: ProductForm | undefined): string | null => {
    if (!draft) return null
    const analysis = normalizeAnalysisState((draft as ProductHubForm).analysis)
    const confirmed = confirmedCountOf(analysis)
    if (confirmed === 3) return '已确认'
    if (confirmed > 0) return `${confirmed} / 3 已确认`
    if (analysis.knowledge || analysis.insights || filledPointCount(draft) > 0) return '待确认'
    return '草稿'
  }
  return [
    {
      key: '__new__',
      sourceId: '',
      ref: null,
      label: drafts.__new__?.name?.trim() || '新建产品草稿',
      subtitle: '本地新建草稿',
      category: '未分类',
      spec: drafts.__new__?.specs?.trim() || '未填写',
      meta: `本地草稿 · 版本 v${versions.__new__ ?? 0}`,
      status: '草稿',
    },
    ...filteredProducts.map((item) => {
      const ref = findReference(hostProducts, item.id)
      const ext = extendedOf(ref)
      const draft = drafts[item.id]
      const seed = (draft as ProductHubForm | undefined)?.seed
      return {
        key: item.id,
        sourceId: item.id,
        ref,
        label: item.label,
        subtitle: ext.subtitle ?? seed?.subtitle ?? ext.hint ?? '',
        category: ext.category ?? seed?.category ?? '未分类',
        spec: draft?.specs?.trim() || ext.spec || '未填写',
        ...(ext.image ? { image: ext.image } : {}),
        meta: `版本 v${versions[item.id] ?? 0}${item.version ? ` · ${item.version}` : ''}`,
        status: archiveStatusOf(draft) ?? '产品档案',
      }
    }),
  ]
}

export function historySummaryOf(form: ProductHubForm): string {
  const parts = [`${filledPointCount(form)} 条卖点`]
  if (form.specs.trim()) parts.push('含规格')
  if (form.price.trim()) parts.push('含价格口径')
  if (form.materialRefIds.length > 0) parts.push(`引用 ${form.materialRefIds.length} 项素材`)
  if (form.knowledgeDoc) parts.push('含已验证知识库原件')
  if (form.intake?.text.trim()) parts.push('含原始输入')
  const archivedArtifacts = normalizeArtifactDocs(form.artifactDocs)
  if (archivedArtifacts) parts.push(`独立归档 ${Object.keys(archivedArtifacts).length} 份`)
  if (form.analysis) {
    const analysis = normalizeAnalysisState(form.analysis)
    if (analysis.knowledge || analysis.insights || analysis.position) {
      parts.push(`三步分析 ${confirmedCountOf(analysis)}/3 已确认`)
    }
  }
  return parts.join(' · ')
}

export function aiSourceOf(outcome: StudioExecutionOutcome): StudioHistoryEntry<ProductHubForm>['source'] {
  return {
    kind: 'ai',
    ...(outcome.receiptId ? { runId: outcome.receiptId } : {}),
    ...(outcome.sessionId ? { sessionId: outcome.sessionId } : {}),
    ...(outcome.turn !== undefined ? { turn: outcome.turn } : {}),
    ...(outcome.seq !== undefined ? { seq: outcome.seq } : {}),
  }
}

export function archiveDefaultBaseName(rawName: string, fallback: string): string {
  const base = (rawName.trim() || fallback)
    .replace(/[\\/:*?"<>|\r\n]+/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
  return base || fallback
}

export function verifiedDocFromReceipt(receipt: StudioKnowledgeVerifiedDocument): VerifiedKnowledgeDoc {
  const doc = extractVerifiedKnowledgeDoc(receipt)
  if (!doc) {
    throw new StudioKnowledgeError('保存回执缺少位置、哈希、修订或知识库标识，无法确认写入结果。', 502, 'VERIFY_FAILED', 'retry')
  }
  return doc
}

export function describeKnowledgeError(error: unknown, mode: 'create' | 'update'): string {
  const code = error && typeof error === 'object' && typeof (error as { code?: unknown }).code === 'string'
    ? (error as { code: string }).code
    : ''
  const status = error && typeof error === 'object' && typeof (error as { status?: unknown }).status === 'number'
    ? (error as { status: number }).status
    : null
  const action = mode === 'update' ? '更新知识库原件' : '保存到知识库'
  switch (code) {
    case 'HASH_CONFLICT':
      return '知识库原件已被外部修改（HASH_CONFLICT），未覆盖原件；当前表单已保留，请先核对知识库原件再决定是否另存或更新。'
    case 'LIBRARY_CHANGED':
      return '保存期间知识库已切换（LIBRARY_CHANGED），未确认写入；当前表单已保留，请重新读取知识库后再保存。'
    case 'VERIFY_FAILED':
      return '保存后回读校验失败（VERIFY_FAILED），无法确认原件内容、哈希或修订一致；当前表单已保留，请核对知识库原件。'
    case 'ALREADY_EXISTS':
      return '目标目录下已存在同名知识库文档（ALREADY_EXISTS）；请修改目录或文件名，或打开原件后使用更新。当前表单已保留。'
    case 'DOCUMENT_MISSING':
    case 'DOCUMENT_NOT_FOUND':
      return '知识库原件已不存在或当前知识库已变化，未更新；当前表单已保留。可另存为新的知识库文档。'
    case 'NETWORK_ERROR':
    case 'TIMEOUT':
      return '连接不到当前空间的知识库服务（离线或服务不可用），未保存；当前表单已保留，请稍后重试。'
    case 'ABORTED':
      return '知识库请求已取消，未确认写入；当前表单已保留。'
    default: {
      const detail = error instanceof Error && error.message.trim()
        ? error.message.trim()
        : (status === 0 ? '连接不到当前空间的知识库服务（离线或服务不可用）' : '请稍后重试')
      return `${action}失败${code ? `（${code}）` : ''}：${detail}；当前表单已保留。`
    }
  }
}

/** Deterministic Markdown archive built only from the current form facts. */
export function buildProductArchiveMarkdown(form: ProductHubForm, productRef: StudioReference | null): string {
  const name = form.name.trim() || '未命名产品'
  const points = form.sellingPoints.filter((point) => point.text.trim() || point.evidence.trim())
  const lines: string[] = [
    `# ${name}`,
    '',
    '> 由产品中心草稿显式保存到当前空间知识库；未填写的字段保留为“待补充”，不自动推断或编造。',
    '',
    '## 基本信息',
    `- 产品名称：${form.name.trim() || '（待补充）'}`,
    form.seed?.category
      ? `- 分类：${form.seed.category}`
      : '- 分类：（待补充；产品中心草稿没有独立分类字段，未作推断）',
    `- 规格参数：${form.specs.trim() || '（待补充）'}`,
    `- 价格口径：${form.price.trim() || '（待补充）'}`,
    `- 证书 / 资质：${form.certificates.trim() || '（待补充）'}`,
  ]
  if (form.seed) {
    lines.push(
      `- 副标题：${form.seed.subtitle || '（待补充）'}`,
      `- 资料来源：${form.seed.sourceLabel || '（待补充）'}`,
      `- 预置示例：示例 · 待确认（种子 ${form.seed.seedId} v${form.seed.version || '未知版本'}，未经核实的功效与用户假设不得写成已验证事实）`,
    )
  }
  if (productRef) {
    lines.push(
      `- 来源产品引用：${productRef.label}（ID ${productRef.id}${productRef.version ? ` · 版本 ${productRef.version}` : ''}）`,
    )
  }
  if (form.intake?.text.trim()) {
    lines.push('', '## 原始资料', '', form.intake.text.trim())
  }
  if (form.materialRefIds.length > 0) {
    lines.push(`- 草稿引用素材 ID：${form.materialRefIds.join('、')}`)
  }
  if (form.knowledgeDoc) {
    lines.push(`- 已验证知识库原件（更新前）：${form.knowledgeDoc.rel}`)
  }
  lines.push('', '## 核心卖点与依据')
  if (points.length === 0) {
    lines.push('- （待补充）')
  } else {
    points.forEach((point, index) => {
      lines.push(`### ${index + 1}. ${point.text.trim() || '（卖点描述待补充）'}`)
      lines.push(`- 依据：${point.evidence.trim() || '（待补充）'}`)
    })
  }
  return `${lines.join('\n').trimEnd()}\n`
}
