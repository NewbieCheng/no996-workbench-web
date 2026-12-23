/**
 * Pure target-page draft merge for an explicitly adopted batch candidate.
 * Called by the Host after it re-verifies the official child evidence, so the
 * browser never supplies the adopted data or its evidence.
 */
import type { StudioPageId } from './studio-actions.ts'

export interface StudioBatchAdoptCandidate {
  readonly actionId: string
  readonly items: readonly { readonly text: string }[]
  readonly text: string
  readonly input: Readonly<Record<string, string>>
}

export interface StudioBatchAdoptionPatch {
  readonly data: Record<string, unknown>
  readonly draftChanged: boolean
}

export class StudioBatchAdoptError extends Error {
  readonly code: string
  constructor(code: string, message: string) {
    super(message)
    this.name = 'StudioBatchAdoptError'
    this.code = code
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function baseOf(raw: unknown): Record<string, unknown> {
  return isRecord(raw) ? { ...raw } : {}
}

function inputOf(candidate: StudioBatchAdoptCandidate, key: string): string {
  const value = candidate.input?.[key]
  return typeof value === 'string' ? value : ''
}

function numberIn(raw: string, fallback: number, min = 0, max = 100): number {
  const value = Number(raw)
  return Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : fallback
}

function boolIn(raw: string, fallback: boolean): boolean {
  return raw === 'true' ? true : raw === 'false' ? false : fallback
}

function stableFingerprint(value: unknown): string {
  const text = JSON.stringify(value) ?? ''
  let hash = 2166136261
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0).toString(16)
}

function fromInput(base: Record<string, unknown>, key: string): string {
  return typeof base[key] === 'string' && base[key] ? base[key] as string : ''
}

function copyDraft(existing: Record<string, unknown>, candidate: StudioBatchAdoptCandidate): Record<string, unknown> {
  return {
    topic: fromInput(existing, 'topic') || inputOf(candidate, 'topic'),
    sellingPoints: fromInput(existing, 'sellingPoints') || inputOf(candidate, 'sellingPoints'),
    audience: fromInput(existing, 'audience') || inputOf(candidate, 'audience'),
    extra: fromInput(existing, 'extra') || inputOf(candidate, 'extra'),
    platform: fromInput(existing, 'platform') || inputOf(candidate, 'platform') || 'xiaohongshu',
    style: fromInput(existing, 'style') || inputOf(candidate, 'style') || 'conversion',
    productRefId: fromInput(existing, 'productRefId'),
    personaRefId: fromInput(existing, 'personaRefId'),
    goal: fromInput(existing, 'goal') || inputOf(candidate, 'goal') || 'conversion',
    output: existing.output ?? '',
  }
}

function titlesDraft(existing: Record<string, unknown>, candidate: StudioBatchAdoptCandidate, rowId: string): Record<string, unknown> {
  const items = candidate.items.slice(0, 100).map((item, index) => ({
    id: `batch-${rowId.replace(/[^A-Za-z0-9._-]/g, '-')}-${index + 1}`,
    text: item.text,
    origin: 'ai' as const,
  }))
  return {
    audience: fromInput(existing, 'audience') || inputOf(candidate, 'audience'),
    topic: fromInput(existing, 'topic') || inputOf(candidate, 'topic'),
    platform: existing.platform ?? inputOf(candidate, 'platform') ?? '小红书',
    toneIntensity: typeof existing.toneIntensity === 'number' ? existing.toneIntensity : numberIn(inputOf(candidate, 'tone'), 50),
    supplement: typeof existing.supplement === 'string' ? existing.supplement : inputOf(candidate, 'constraints'),
    productRefId: typeof existing.productRefId === 'string' ? existing.productRefId : '',
    personaRefId: typeof existing.personaRefId === 'string' ? existing.personaRefId : '',
    goal: typeof existing.goal === 'string' ? existing.goal : inputOf(candidate, 'goal'),
    count: items.length ? String(items.length) : (typeof existing.count === 'string' ? existing.count : '3'),
    items,
    selectedId: items[0]?.id ?? null,
  }
}

function xhsDefaults(input: StudioBatchAdoptCandidate['input']): Record<string, unknown> {
  return {
    workMode: 'advanced', mode: input.contentMode === 'article' ? 'article' : 'image_text',
    topic: input.topic ?? '', audience: input.audience ?? '', goal: input.goal ?? '',
    expressionStyle: ['dry_goods', 'seeding', 'story', 'review'].includes(input.expressionStyle ?? '')
      ? input.expressionStyle : 'dry_goods',
    length: ['short', 'standard', 'long'].includes(input.length ?? '') ? input.length : 'standard',
    imageCount: numberIn(input.imageCount ?? '', 3, 1, 9), voiceTone: 'professional',
    creativeRequirements: input.creativeRequirements ?? '', referenceText: input.referenceText ?? '',
    summary: input.summary ?? '', autoTags: boolIn(input.autoTags ?? '', true), hardCheck: boolIn(input.hardCheck ?? '', false),
    authorized: true, extraParams: input.extraParams ?? '',
    productRefId: '', productText: input.productText ?? '', personaRefId: '', personaText: input.personaText ?? '',
    materialRefIds: [], materialText: input.materialText ?? '',
    title: '', content: '', tags: [], angleCandidates: [], angleFingerprint: '', outlineBlocks: [], outlineFingerprint: '',
  }
}

function xhsFingerprints(state: Record<string, unknown>): { angle: string; outline: string } {
  const t = (key: string) => typeof state[key] === 'string' ? (state[key] as string).trim() : ''
  const common = {
    topic: t('topic'), title: t('title'), content: t('content'), summary: t('summary'),
    audience: t('audience'), goal: t('goal'), workMode: state.workMode, contentMode: state.mode,
    expressionStyle: state.expressionStyle, length: state.length, voiceTone: state.voiceTone,
    creativeRequirements: t('creativeRequirements'), referenceText: t('referenceText'), extraParams: t('extraParams'),
    productRefId: typeof state.productRefId === 'string' ? state.productRefId : '',
    productText: t('productText'), personaRefId: typeof state.personaRefId === 'string' ? state.personaRefId : '',
    personaText: t('personaText'), materialRefIds: Array.isArray(state.materialRefIds) ? state.materialRefIds : [],
    materialText: t('materialText'),
  }
  return {
    angle: stableFingerprint(common),
    outline: stableFingerprint({ ...common, imageCount: state.imageCount }),
  }
}

function xhsDraft(existing: Record<string, unknown>, candidate: StudioBatchAdoptCandidate): Record<string, unknown> {
  const next = { ...xhsDefaults(candidate.input), ...existing }
  const before = { ...next }
  if (candidate.actionId === 'xiaohongshu:generate') {
    const [title = '', content = '', summary = '', ...tags] = candidate.items.map((item) => item.text)
    next.title = title; next.content = content; next.summary = summary; next.tags = tags
  } else if (candidate.actionId === 'xiaohongshu:angles') {
    next.angleCandidates = candidate.items.map((item) => item.text)
  } else if (candidate.actionId === 'xiaohongshu:outline') {
    next.outlineBlocks = candidate.items.map((item) => item.text)
  } else if (candidate.actionId === 'xiaohongshu:rewrite') {
    next.content = candidate.items[0]?.text ?? candidate.text
  }
  if (candidate.actionId === 'xiaohongshu:angles') next.angleFingerprint = xhsFingerprints(before).angle
  if (candidate.actionId === 'xiaohongshu:outline') next.outlineFingerprint = xhsFingerprints(before).outline
  return next
}

const PERSONA_MODULES = [
  { id: 'advantages', fields: ['真实优势', '可放大的竞争力'] },
  { id: 'audience', fields: ['核心客户', '典型场景', '三大痛点', '当前替代方案及其不足', '购买动机'] },
  {
    id: 'positioning',
    fields: ['基础身份', '核心优势', '精准用户', '核心需求', '细分赛道', '差异化价值', '可信背书', '产品承接', '一句话专业定位', '三个人格标签', '一句记忆点表达'],
  },
  { id: 'packaging', fields: ['账号昵称建议', '账号简介', '置顶内容主题'] },
  { id: 'redlines', fields: ['人设红线', '内容红线', '风格红线'] },
] as const

function candidateItems(candidate: StudioBatchAdoptCandidate): string[] {
  return candidate.items.map((item) => (typeof item?.text === 'string' ? item.text : ''))
}

/**
 * Persona candidates stay in the page's existing `candidates` shape so a
 * restored history copy shows the complete generated module text and the user
 * can explicitly adopt each field. Existing profile/module edits are kept.
 */
function personaDraft(
  existing: Record<string, unknown>,
  candidate: StudioBatchAdoptCandidate,
  rowId: string,
): Record<string, unknown> {
  const next = { ...existing }
  const prefix = `batch-${rowId.replace(/[^A-Za-z0-9._-]/g, '-')}`
  const items = candidateItems(candidate)
  const existingCandidates = Array.isArray(existing.candidates)
    ? existing.candidates.filter(isRecord).slice(0, 60)
    : []
  const generated: Record<string, unknown>[] = []
  if (candidate.actionId === 'persona:generate' && items.length === 5) {
    PERSONA_MODULES.forEach((module, index) => {
      generated.push({
        id: `${prefix}-${index + 1}`,
        moduleId: module.id,
        field: module.fields[0],
        text: items[index].trim().slice(0, 4000),
        selected: false,
        note: '批量候选',
      })
    })
  } else if (candidate.actionId === 'persona:rewrite') {
    const moduleId = inputOf(candidate, 'targetItemId')
    const module = PERSONA_MODULES.find((entry) => entry.id === moduleId)
    let fields: readonly string[] = module?.fields ?? []
    if (fields.length > 0) {
      try {
        const original = JSON.parse(inputOf(candidate, 'targetText')) as Record<string, unknown>
        if (isRecord(original)) {
          const keys = Object.keys(original).filter((key) => fields.includes(key))
          if (keys.length === items.length) fields = keys
        }
      } catch {
        // keep the module's declared field order when the original is unavailable
      }
    }
    items.forEach((text, index) => {
      generated.push({
        id: `${prefix}-${index + 1}`,
        moduleId: fields.length > 0 ? moduleId : '',
        field: fields.length > 0 ? (fields[index] ?? fields[0] ?? '') : '',
        text: text.trim().slice(0, 4000),
        selected: false,
        note: '批量候选',
      })
    })
  } else {
    const text = (candidate.text || items.join('\n')).trim().slice(0, 4000)
    generated.push({
      id: `${prefix}-1`,
      moduleId: '',
      field: '',
      text,
      selected: false,
      note: '批量候选',
    })
  }
  const generatedIds = new Set(generated.map((item) => item.id))
  next.candidates = [
    ...existingCandidates.filter((item) => typeof item.id !== 'string' || !generatedIds.has(item.id)),
    ...generated,
  ].slice(0, 60)
  return next
}

/** Product hub candidates become complete selling-point rows (suggestion + evidence quote). */
function productHubDraft(
  existing: Record<string, unknown>,
  candidate: StudioBatchAdoptCandidate,
  rowId: string,
): Record<string, unknown> {
  const next = { ...existing }
  // 只有卖点提炼的「建议/原文」成对结果能作为草稿卖点候选。知识母文档、
  // 结构化洞察与自由输入识别都有各自的确认/校验入口，不能把整段文本或
  // JSON 误写成卖点。
  if (candidate.actionId !== 'product-hub:generate') return next
  const prefix = `batch-${rowId.replace(/[^A-Za-z0-9._-]/g, '-')}`
  const existingPoints = Array.isArray(existing.sellingPoints)
    ? existing.sellingPoints.filter(isRecord).slice(0, 8).map((item, index) => ({
        id: typeof item.id === 'string' && item.id.trim() ? item.id.trim().slice(0, 160) : `sp-restored-${index + 1}`,
        text: typeof item.text === 'string' ? item.text.slice(0, 200) : '',
        evidence: typeof item.evidence === 'string' ? item.evidence.slice(0, 120) : '',
      }))
    : []
  const items = candidateItems(candidate)
  const generated = items.length >= 3 && items.length <= 5
    ? items.map((item, index) => {
        const match = item.match(/^建议：([\s\S]*?)\n原文：([\s\S]*)$/)
        return {
          id: `${prefix}-${index + 1}`,
          text: (match?.[1] ?? item).trim().slice(0, 200),
          evidence: (match?.[2] ?? '').trim().slice(0, 120),
        }
      })
    : [{
        id: `${prefix}-1`,
        text: (candidate.text || items.join('\n')).trim().slice(0, 200),
        evidence: '',
      }]
  next.sellingPoints = [...existingPoints, ...generated].slice(0, 8)
  return next
}

/** Poster remake plans carry replace/keep/extra/aiPlan in their declared field order. */
function posterRemakeDraft(
  existing: Record<string, unknown>,
  candidate: StudioBatchAdoptCandidate,
): Record<string, unknown> {
  const next = { ...existing }
  const params = isRecord(existing.params) ? { ...existing.params } : {}
  const items = candidateItems(candidate)
  if (candidate.actionId === 'poster-remake:plan' && items.length >= 4) {
    const [replaceText = '', keepText = '', extra = '', plan = ''] = items
    return {
      ...next,
      replaceText: replaceText.trim().slice(0, 400),
      keepText: keepText.trim().slice(0, 400),
      params: { ...params, extra: extra.trim().slice(0, 200) },
      aiPlan: plan.trim().slice(0, 4000),
    }
  }
  return {
    ...next,
    aiPlan: (candidate.text || items.join('\n')).trim().slice(0, 4000),
  }
}

function wechatDefaults(input: StudioBatchAdoptCandidate['input']): Record<string, unknown> {
  return { ...xhsDefaults(input), layoutView: 'web', device: 'mobile', themeKey: 'green', articleTemplate: 'clean' }
}

function wechatDraft(existing: Record<string, unknown>, candidate: StudioBatchAdoptCandidate): Record<string, unknown> {
  const next = { ...wechatDefaults(candidate.input), ...existing }
  if (candidate.actionId === 'wechat-article:generate') {
    const [title = '', content = ''] = candidate.items.map((item) => item.text)
    next.title = title; next.content = content
  } else if (candidate.actionId === 'wechat-article:angles') {
    next.angleCandidates = candidate.items.map((item) => item.text)
  } else if (candidate.actionId === 'wechat-article:outline') {
    next.outlineBlocks = candidate.items.map((item) => item.text)
  } else if (candidate.actionId === 'wechat-article:rewrite') {
    next.content = candidate.items[0]?.text ?? candidate.text
  }
  return next
}

function voiceDraft(existing: Record<string, unknown>, candidate: StudioBatchAdoptCandidate): Record<string, unknown> {
  return {
    manuscript: candidate.items.join('\n'),
    dubMode: existing.dubMode === 'advanced' ? 'advanced' : 'direct',
    tone: typeof existing.tone === 'string' ? existing.tone : '亲切',
    instruction: typeof existing.instruction === 'string' ? existing.instruction : inputOf(candidate, 'tone'),
    rate: typeof existing.rate === 'number' ? existing.rate : 1,
    volume: typeof existing.volume === 'number' ? existing.volume : 1,
    pitch: typeof existing.pitch === 'number' ? existing.pitch : 1,
    skipConfirm: typeof existing.skipConfirm === 'boolean' ? existing.skipConfirm : false,
  }
}

function digitalHumanDraft(existing: Record<string, unknown>, candidate: StudioBatchAdoptCandidate): Record<string, unknown> {
  const segments = Array.isArray(existing.segments)
    ? existing.segments.filter(isRecord).map((item) => ({ id: String(item.id ?? ''), text: String(item.text ?? '') })).filter((item) => item.id)
    : []
  const target = inputOf(candidate, 'targetItemId')
  const index = segments.findIndex((item) => item.id === target)
  const output = candidate.items.join('\n')
  if (index >= 0) segments[index] = { ...segments[index], text: output }
  else segments.push({ id: target || `batch-${candidate.actionId}`, text: output })
  return {
    segments,
    activeSegmentId: index >= 0 ? target : (typeof existing.activeSegmentId === 'string' ? existing.activeSegmentId : segments[0].id),
    dubMode: existing.dubMode === 'import' ? 'import' : 'ai',
    portraitAuthorized: typeof existing.portraitAuthorized === 'boolean' ? existing.portraitAuthorized : false,
  }
}

function extensionDefaults(): Record<string, unknown> {
  return {
    tab: 'collect', tutorialStep: 'prepare', captureMode: 'keyword', keyword: '', platform: 'xiaohongshu',
    limitInput: '20', strategy: '', sortType: 'recommend', publishTime: '', minLikes: '', minComments: '',
    xhsNoteType: '', xhsSearchRange: '', douyinContentType: '', douyinDuration: '', bilibiliDuration: '',
    urlInput: '', query: '', onlySelected: false, viewMode: 'list', selectedKeys: [], activeKey: null, organizedText: '',
  }
}

function mergedDraftFor(
  pageId: StudioPageId,
  existingRaw: unknown,
  candidate: StudioBatchAdoptCandidate,
  rowId: string,
): StudioBatchAdoptionPatch {
  const existing = baseOf(existingRaw)
  switch (pageId) {
    case 'copy':
      if (candidate.actionId === 'copy:review') return { data: copyDraft(existing, candidate), draftChanged: false }
      if (candidate.actionId === 'copy:generate') {
        return { data: { ...copyDraft(existing, candidate), output: candidate.text }, draftChanged: true }
      }
      break
    case 'titles':
      return { data: titlesDraft(existing, candidate, rowId), draftChanged: true }
    case 'xiaohongshu':
      return { data: xhsDraft(existing, candidate), draftChanged: true }
    case 'wechat-article':
      return { data: wechatDraft(existing, candidate), draftChanged: true }
    case 'voice':
      return { data: voiceDraft(existing, candidate), draftChanged: true }
    case 'digital-human':
      return { data: digitalHumanDraft(existing, candidate), draftChanged: true }
    case 'extension':
      return { data: { ...extensionDefaults(), ...existing, organizedText: candidate.items.join('\n\n') }, draftChanged: true }
    case 'persona':
      return { data: personaDraft(existing, candidate, rowId), draftChanged: false }
    case 'product-hub':
      return { data: productHubDraft(existing, candidate, rowId), draftChanged: false }
    case 'poster-remake': {
      const data = posterRemakeDraft(existing, candidate)
      return { data, draftChanged: Object.keys(existing).length > 0 }
    }
    case 'product-images':
    case 'posters':
    case 'detail-page':
      if (Object.keys(existing).length === 0) {
        return { data: {}, draftChanged: false }
      }
      return { data: { ...existing, aiPlan: candidate.text }, draftChanged: true }
    default:
      // Pages whose form shape is domain-specific still receive an explicit
      // target-page history version with the evidence and candidate summary.
      // Their current draft is left untouched until a dedicated merge exists.
      return { data: existing, draftChanged: false }
  }
  return { data: existing, draftChanged: false }
}

export function mergeStudioBatchAdoption(input: {
  readonly pageId: string
  readonly existingDraft: unknown
  readonly candidate: StudioBatchAdoptCandidate
  readonly rowId: string
}): StudioBatchAdoptionPatch {
  return mergedDraftFor(input.pageId as StudioPageId, input.existingDraft, input.candidate, input.rowId)
}
