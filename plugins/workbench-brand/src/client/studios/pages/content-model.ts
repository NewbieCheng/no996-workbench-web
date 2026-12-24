/**
 * Pure state/model helpers for the five content studio pages
 * (video-script · live-script · xiaohongshu · wechat-article · copy).
 *
 * No React, DOM, network, persisted storage or model calls live here: drafts
 * are memory-only and snapshots/handoffs are built deterministically so the
 * same module can be imported directly by Node tests and by the browser bundle.
 */
import type {
  StudioContext,
  StudioExecutionInput,
  StudioFormState,
  StudioHandoff,
  StudioHandoffItem,
  StudioHandoffMode,
  StudioPageId,
  StudioReference,
} from '../types.ts'
import { isStudioRecord, resolveStudioRef } from '../model.ts'
import { studioScopeKey } from '../draftStore.ts'

export const CONTENT_CREATION_PRESET_ID = 'content-creation'
export const CONTENT_TOPIC_MAX = 2000
export const CONTENT_TEXT_MAX = 5000
export const CONTENT_VERSION_MAX = 20
export const CONTENT_MATERIAL_MAX = 20

export type ContentPageId =
  | 'video-script'
  | 'live-script'
  | 'xiaohongshu'
  | 'wechat-article'
  | 'copy'

export const CONTENT_PAGE_IDS: readonly ContentPageId[] = [
  'video-script',
  'live-script',
  'xiaohongshu',
  'wechat-article',
  'copy',
]

export interface ContentPageMeta {
  readonly pageId: ContentPageId
  readonly label: string
  readonly methodLabel: string
  readonly draftNoun: string
  readonly generateLabel: string
}

export const CONTENT_PAGE_META: Readonly<Record<ContentPageId, ContentPageMeta>> = {
  'video-script': {
    pageId: 'video-script',
    label: '短视频创作',
    methodLabel: '短视频分镜脚本',
    draftNoun: '分镜脚本',
    generateLabel: '生成脚本',
  },
  'live-script': {
    pageId: 'live-script',
    label: '直播脚本',
    methodLabel: '直播流程脚本',
    draftNoun: '直播流程',
    generateLabel: '生成直播流程',
  },
  xiaohongshu: {
    pageId: 'xiaohongshu',
    label: '小红书快捷创作',
    methodLabel: '小红书图文笔记',
    draftNoun: '笔记',
    generateLabel: '生成笔记',
  },
  'wechat-article': {
    pageId: 'wechat-article',
    label: '公众号快捷创作',
    methodLabel: '公众号长文',
    draftNoun: '文章',
    generateLabel: '生成提纲',
  },
  copy: {
    pageId: 'copy',
    label: '爆款文案',
    methodLabel: '通用营销文案',
    draftNoun: '文案',
    generateLabel: '生成文案',
  },
}

export const VIDEO_DURATION_TARGETS = [
  { value: '15', label: '15 秒' },
  { value: '30', label: '30 秒' },
  { value: '60', label: '60 秒' },
] as const

export const VIDEO_PLATFORM_OPTIONS = [
  { value: '', label: '不指定平台' },
  { value: 'douyin', label: '抖音' },
  { value: 'channels', label: '视频号' },
  { value: 'xiaohongshu', label: '小红书' },
  { value: 'bilibili', label: 'B站' },
] as const

export const LIVE_DURATION_TARGETS = [
  { value: '30', label: '30 分钟' },
  { value: '60', label: '60 分钟' },
  { value: '90', label: '90 分钟' },
] as const

export const LIVE_PACE_OPTIONS = [
  { value: 'compact', label: '紧凑' },
  { value: 'standard', label: '标准' },
  { value: 'relaxed', label: '舒缓' },
] as const

export const LIVE_STAGES = [
  { value: 'opening', label: '开场' },
  { value: 'explain', label: '讲解' },
  { value: 'interact', label: '互动' },
  { value: 'transition', label: '转场' },
  { value: 'closing', label: '收尾' },
  { value: 'unclassified', label: '待归类' },
] as const

export type LiveStage = (typeof LIVE_STAGES)[number]['value']

export const COPY_SCENARIO_OPTIONS = [
  { value: '', label: '请选择投放场景（必填）' },
  { value: 'general', label: '通用营销' },
  { value: 'ecommerce', label: '电商详情' },
  { value: 'wechat', label: '公众号文章' },
  { value: 'moments', label: '朋友圈' },
  { value: 'private', label: '私域消息' },
  { value: 'offline', label: '门店物料' },
] as const

export const XHS_TITLE_MAX = 20
export const XHS_TAG_MAX = 10
export const XHS_TAG_LENGTH_MAX = 16
export const LIVE_PRODUCT_MAX = 20

function isOneOf<T extends string>(
  options: readonly { readonly value: T }[],
  value: unknown,
): value is T {
  return typeof value === 'string' && options.some((option) => option.value === value)
}

function optionValue(
  options: readonly { readonly value: string }[],
  value: unknown,
  fallback: string,
): string {
  return isOneOf(options, value) ? value : fallback
}

export function videoPlatformLabel(value: string): string {
  return VIDEO_PLATFORM_OPTIONS.find((option) => option.value === value)?.label ?? ''
}

export function livePaceLabel(value: string): string {
  return LIVE_PACE_OPTIONS.find((option) => option.value === value)?.label ?? ''
}

export function liveStageLabel(value: string): string {
  return LIVE_STAGES.find((option) => option.value === value)?.label ?? '待归类'
}

export function copyScenarioLabel(value: string): string {
  if (!value) return ''
  return COPY_SCENARIO_OPTIONS.find((option) => option.value === value)?.label ?? ''
}

export function contentModeNotice(pageId: ContentPageId): string {
  switch (pageId) {
    case 'video-script':
      return '文字脚本，不是视频文件；不会生成配音或视频，也不会发布。'
    case 'live-script':
      return '只写文字流程；不创建直播、不自动发布，也不代填价格、库存或限时承诺。'
    case 'xiaohongshu':
      return '仅文字笔记草稿；不登录平台、不上传或发布，配图建议不是图片。'
    case 'wechat-article':
      return '仅文字与排版草稿；引用只保留来源、不生成虚构出处，不自动群发。'
    case 'copy':
      return '通用营销文案草稿；不承诺效果，也不会发布到任何渠道。'
  }
}

/* ------------------------------ state shapes ------------------------------ */

export interface ContentForm extends StudioFormState {
  materialRefIds: string[]
  materialText: string
}

export type ContentOrigin = 'manual' | 'execution'

export interface ContentBlockMeta {
  readonly id: string
  origin: ContentOrigin
  receiptId?: string
  updatedAt: number
}

export interface VideoShot extends ContentBlockMeta {
  durationSeconds: number
  visual: string
  spoken: string
}

export interface LiveSegment extends ContentBlockMeta {
  stage: LiveStage
  heading: string
  text: string
  minutes: number
}

export interface LiveProductItem {
  readonly id: string
  name: string
  note: string
  updatedAt: number
}

export interface XhsParagraph extends ContentBlockMeta {
  text: string
}

export interface WechatOutlineItem {
  readonly id: string
  text: string
  origin: ContentOrigin
  receiptId?: string
  updatedAt: number
}

export interface WechatSection extends ContentBlockMeta {
  outlineId?: string
  heading: string
  body: string
}

export interface CopyParagraph extends ContentBlockMeta {
  text: string
}

export interface VideoData {
  readonly pageId: 'video-script'
  form: ContentForm
  shots: VideoShot[]
}

export interface LiveData {
  readonly pageId: 'live-script'
  form: ContentForm
  segments: LiveSegment[]
  products: LiveProductItem[]
}

export interface XhsData {
  readonly pageId: 'xiaohongshu'
  form: ContentForm
  title: string
  paragraphs: XhsParagraph[]
  tags: string[]
  imageNotes: string
}

export interface WechatData {
  readonly pageId: 'wechat-article'
  form: ContentForm
  stage: 'outline' | 'article'
  outline: WechatOutlineItem[]
  title: string
  lead: string
  sections: WechatSection[]
  ending: string
}

export interface CopyData {
  readonly pageId: 'copy'
  form: ContentForm
  title: string
  paragraphs: CopyParagraph[]
}

export type ContentData = VideoData | LiveData | XhsData | WechatData | CopyData

export interface ContentVersion {
  readonly id: string
  readonly label: string
  readonly savedAt: number
  readonly data: ContentData
}

export type ContentState =
  | (VideoData & { versions: ContentVersion[]; revision: number })
  | (LiveData & { versions: ContentVersion[]; revision: number })
  | (XhsData & { versions: ContentVersion[]; revision: number })
  | (WechatData & { versions: ContentVersion[]; revision: number })
  | (CopyData & { versions: ContentVersion[]; revision: number })

/* ------------------------------ defaults ------------------------------ */

function defaultParamsFor(pageId: ContentPageId): Record<string, string> {
  switch (pageId) {
    case 'video-script':
      return { durationTarget: '30', extra: '' }
    case 'live-script':
      return { durationMinutes: '60', pace: 'standard', extra: '' }
    default:
      return { extra: '' }
  }
}

function normalizeContentParams(
  pageId: ContentPageId,
  raw: unknown,
  fallback: Record<string, string>,
): Record<string, string> {
  const rec = isStudioRecord(raw) ? raw : {}
  const rawExtra =
    typeof rec.extra === 'string'
      ? rec.extra
      : typeof rec.constraints === 'string'
        ? rec.constraints
        : fallback.extra ?? ''
  const extra = rawExtra.slice(0, 300)
  if (pageId === 'video-script') {
    return {
      durationTarget: optionValue(
        VIDEO_DURATION_TARGETS,
        rec.durationTarget,
        optionValue(VIDEO_DURATION_TARGETS, fallback.durationTarget, '30'),
      ),
      extra,
    }
  }
  if (pageId === 'live-script') {
    return {
      durationMinutes: optionValue(
        LIVE_DURATION_TARGETS,
        rec.durationMinutes,
        optionValue(LIVE_DURATION_TARGETS, fallback.durationMinutes, '60'),
      ),
      pace: optionValue(LIVE_PACE_OPTIONS, rec.pace, optionValue(LIVE_PACE_OPTIONS, fallback.pace, 'standard')),
      extra,
    }
  }
  return { extra }
}

function validRefId(refs: readonly StudioReference[] | undefined, raw: unknown): string {
  return typeof raw === 'string' && raw.trim() && resolveStudioRef(refs, raw) ? raw : ''
}

function validMaterialIds(
  raw: unknown,
  context: StudioContext | undefined,
  fallback: readonly string[],
): string[] {
  if (!Array.isArray(raw)) return [...fallback]
  const out: string[] = []
  for (const entry of raw) {
    if (typeof entry !== 'string' || !entry || out.includes(entry)) continue
    if (!resolveStudioRef(context?.materials, entry)) continue
    out.push(entry)
    if (out.length >= CONTENT_MATERIAL_MAX) break
  }
  return out
}

function normalizePlatform(
  pageId: ContentPageId,
  raw: unknown,
  fallback: string,
): string {
  switch (pageId) {
    case 'xiaohongshu':
      return 'xiaohongshu'
    case 'wechat-article':
      return 'wechat-article'
    case 'live-script':
      return ''
    case 'video-script':
      return isOneOf(VIDEO_PLATFORM_OPTIONS, raw) ? raw : fallback
    case 'copy':
      return isOneOf(COPY_SCENARIO_OPTIONS, raw) ? raw : fallback
  }
}

export function createDefaultContentForm(pageId: ContentPageId, context?: StudioContext): ContentForm {
  const prefill = context?.prefill ?? {}
  const prefillParams = prefill.params ?? {}

  const productRefId =
    validRefId(context?.products, prefill.productRefId) ||
    validRefId(context?.products, context?.defaultProductId ?? '')
  const personaRefId =
    validRefId(context?.personas, prefill.personaRefId) ||
    validRefId(context?.personas, context?.defaultPersonaId ?? '')

  const rawMaterialIds =
    typeof prefillParams.materialRefIds === 'string'
      ? prefillParams.materialRefIds.split(',').map((item) => item.trim())
      : []
  const materialRefIds = validMaterialIds(rawMaterialIds, context, [])

  const defaults = defaultParamsFor(pageId)
  let params: Record<string, string>
  if (pageId === 'video-script') {
    params = {
      durationTarget: optionValue(VIDEO_DURATION_TARGETS, prefillParams.durationTarget, defaults.durationTarget),
      extra: (prefillParams.extra ?? prefillParams.constraints ?? '').slice(0, 300),
    }
  } else if (pageId === 'live-script') {
    params = {
      durationMinutes: optionValue(LIVE_DURATION_TARGETS, prefillParams.durationMinutes, defaults.durationMinutes),
      pace: optionValue(LIVE_PACE_OPTIONS, prefillParams.pace, defaults.pace),
      extra: (prefillParams.extra ?? prefillParams.constraints ?? '').slice(0, 300),
    }
  } else {
    params = { extra: (prefillParams.extra ?? prefillParams.constraints ?? '').slice(0, 300) }
  }

  const requestedPlatform = typeof prefill.platform === 'string' ? prefill.platform : ''
  const platform = normalizePlatform(pageId, requestedPlatform, '')

  const rawGoal = typeof prefill.goal === 'string' ? prefill.goal.trim() : ''
  const goal = rawGoal ? rawGoal.slice(0, 100) : 'content'

  return {
    topic: typeof prefill.topic === 'string' ? prefill.topic.slice(0, CONTENT_TOPIC_MAX) : '',
    productRefId,
    productText: typeof prefill.productText === 'string' ? prefill.productText.slice(0, 200) : '',
    personaRefId,
    personaText: typeof prefill.personaText === 'string' ? prefill.personaText.slice(0, 200) : '',
    goal,
    platform,
    params,
    materialRefIds,
    materialText:
      typeof prefillParams.materialText === 'string' ? prefillParams.materialText.slice(0, 1000) : '',
  }
}

export function createDefaultContentState(pageId: ContentPageId, context?: StudioContext): ContentState {
  const form = createDefaultContentForm(pageId, context)
  switch (pageId) {
    case 'video-script':
      return { pageId: 'video-script', form, shots: [], versions: [], revision: 0 }
    case 'live-script':
      return {
        pageId: 'live-script',
        form,
        segments: [],
        products: [],
        versions: [],
        revision: 0,
      }
    case 'xiaohongshu':
      return {
        pageId: 'xiaohongshu',
        form,
        title: '',
        paragraphs: [],
        tags: [],
        imageNotes: '',
        versions: [],
        revision: 0,
      }
    case 'wechat-article':
      return {
        pageId: 'wechat-article',
        form,
        stage: 'outline',
        outline: [],
        title: '',
        lead: '',
        sections: [],
        ending: '',
        versions: [],
        revision: 0,
      }
    case 'copy':
      return {
        pageId: 'copy',
        form,
        title: '',
        paragraphs: [],
        versions: [],
        revision: 0,
      }
  }
}

export function cloneContentForm(form: ContentForm): ContentForm {
  return { ...form, params: { ...form.params }, materialRefIds: [...form.materialRefIds] }
}

/** Clone the page-specific data without versions/revision. */
export function contentDataOf(state: ContentData): ContentData {
  const form = cloneContentForm(state.form)
  switch (state.pageId) {
    case 'video-script':
      return {
        pageId: 'video-script',
        form,
        shots: state.shots.map((shot) => ({ ...shot })),
      }
    case 'live-script':
      return {
        pageId: 'live-script',
        form,
        segments: state.segments.map((segment) => ({ ...segment })),
        products: state.products.map((product) => ({ ...product })),
      }
    case 'xiaohongshu':
      return {
        pageId: 'xiaohongshu',
        form,
        title: state.title,
        paragraphs: state.paragraphs.map((paragraph) => ({ ...paragraph })),
        tags: [...state.tags],
        imageNotes: state.imageNotes,
      }
    case 'wechat-article':
      return {
        pageId: 'wechat-article',
        form,
        stage: state.stage,
        outline: state.outline.map((item) => ({ ...item })),
        title: state.title,
        lead: state.lead,
        sections: state.sections.map((section) => ({ ...section })),
        ending: state.ending,
      }
    case 'copy':
      return {
        pageId: 'copy',
        form,
        title: state.title,
        paragraphs: state.paragraphs.map((paragraph) => ({ ...paragraph })),
      }
  }
}

export function cloneContentState(state: ContentState): ContentState {
  return {
    ...contentDataOf(state),
    versions: state.versions.map((version) => ({
      ...version,
      data: contentDataOf(version.data),
    })),
    revision: state.revision,
  } as ContentState
}

/* ------------------------------ sanitize / hydrate ------------------------------ */

function sliceText(value: unknown, max: number): string {
  return typeof value === 'string' ? value.replace(/\r\n?/g, '\n').slice(0, max) : ''
}

function readOrigin(value: unknown): ContentOrigin {
  return value === 'execution' ? 'execution' : 'manual'
}

function readTime(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : 0
}

function readId(value: unknown, prefix: string, index: number, seen: Set<string>): string {
  const raw = typeof value === 'string' && value.trim() ? value.trim().slice(0, 80) : `${prefix}-${index + 1}`
  let id = raw
  let attempt = 1
  while (seen.has(id)) {
    attempt += 1
    id = `${raw}-${attempt}`
  }
  seen.add(id)
  return id
}

function optionalReceipt(record: Record<string, unknown>): { receiptId?: string } {
  return typeof record.receiptId === 'string' && record.receiptId.trim()
    ? { receiptId: record.receiptId.trim().slice(0, 120) }
    : {}
}

function clampNumber(value: unknown, min: number, max: number, fallback = 0): number {
  const num = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(num)) return fallback
  return Math.max(min, Math.min(max, Math.round(num)))
}

function sanitizeVideoShots(raw: unknown): VideoShot[] {
  if (!Array.isArray(raw)) return []
  const out: VideoShot[] = []
  const seen = new Set<string>()
  for (let index = 0; index < raw.length && out.length < 50; index += 1) {
    const entry = raw[index]
    if (!isStudioRecord(entry)) continue
    out.push({
      id: readId(entry.id, 'shot', index, seen),
      durationSeconds: clampNumber(entry.durationSeconds, 0, 3600),
      visual: sliceText(entry.visual, 1000),
      spoken: sliceText(entry.spoken, CONTENT_TEXT_MAX),
      origin: readOrigin(entry.origin),
      ...optionalReceipt(entry),
      updatedAt: readTime(entry.updatedAt),
    })
  }
  return out
}

function sanitizeLiveSegments(raw: unknown): LiveSegment[] {
  if (!Array.isArray(raw)) return []
  const out: LiveSegment[] = []
  const seen = new Set<string>()
  for (let index = 0; index < raw.length && out.length < 50; index += 1) {
    const entry = raw[index]
    if (!isStudioRecord(entry)) continue
    out.push({
      id: readId(entry.id, 'segment', index, seen),
      stage: isOneOf(LIVE_STAGES, entry.stage) ? entry.stage : 'unclassified',
      heading: sliceText(entry.heading, 120),
      text: sliceText(entry.text, 3000),
      minutes: clampNumber(entry.minutes, 0, 600),
      origin: readOrigin(entry.origin),
      ...optionalReceipt(entry),
      updatedAt: readTime(entry.updatedAt),
    })
  }
  return out
}

function normalizeXhsTag(raw: unknown): string {
  if (typeof raw !== 'string') return ''
  return raw.trim().replace(/^#+/, '').trim().slice(0, 40)
}

function sanitizeLiveProducts(raw: unknown): LiveProductItem[] {
  if (!Array.isArray(raw)) return []
  const out: LiveProductItem[] = []
  const seen = new Set<string>()
  for (let index = 0; index < raw.length && out.length < LIVE_PRODUCT_MAX; index += 1) {
    const entry = raw[index]
    if (!isStudioRecord(entry)) continue
    out.push({
      id: readId(entry.id, 'product', index, seen),
      name: sliceText(entry.name, 80),
      note: sliceText(entry.note, 160),
      updatedAt: readTime(entry.updatedAt),
    })
  }
  return out
}

function sanitizeXhsParagraphs(raw: unknown): XhsParagraph[] {
  if (!Array.isArray(raw)) return []
  const out: XhsParagraph[] = []
  const seen = new Set<string>()
  for (let index = 0; index < raw.length && out.length < 100; index += 1) {
    const entry = raw[index]
    if (!isStudioRecord(entry)) continue
    out.push({
      id: readId(entry.id, 'paragraph', index, seen),
      text: sliceText(entry.text, CONTENT_TEXT_MAX),
      origin: readOrigin(entry.origin),
      ...optionalReceipt(entry),
      updatedAt: readTime(entry.updatedAt),
    })
  }
  return out
}

function sanitizeXhsTags(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  const out: string[] = []
  for (const entry of raw) {
    const tag = normalizeXhsTag(entry)
    if (!tag || /\s/.test(tag) || Array.from(tag).length > XHS_TAG_LENGTH_MAX) continue
    if (out.includes(tag)) continue
    out.push(tag)
    if (out.length >= XHS_TAG_MAX) break
  }
  return out
}

function sanitizeWechatOutline(raw: unknown): WechatOutlineItem[] {
  if (!Array.isArray(raw)) return []
  const out: WechatOutlineItem[] = []
  const seen = new Set<string>()
  for (let index = 0; index < raw.length && out.length < 50; index += 1) {
    const entry = raw[index]
    if (!isStudioRecord(entry)) continue
    out.push({
      id: readId(entry.id, 'outline', index, seen),
      text: sliceText(entry.text, 300),
      origin: readOrigin(entry.origin),
      ...optionalReceipt(entry),
      updatedAt: readTime(entry.updatedAt),
    })
  }
  return out
}

function sanitizeWechatSections(raw: unknown): WechatSection[] {
  if (!Array.isArray(raw)) return []
  const out: WechatSection[] = []
  const seen = new Set<string>()
  for (let index = 0; index < raw.length && out.length < 60; index += 1) {
    const entry = raw[index]
    if (!isStudioRecord(entry)) continue
    const section: WechatSection = {
      id: readId(entry.id, 'section', index, seen),
      heading: sliceText(entry.heading, 120),
      body: sliceText(entry.body, CONTENT_TEXT_MAX),
      origin: readOrigin(entry.origin),
      ...optionalReceipt(entry),
      updatedAt: readTime(entry.updatedAt),
    }
    if (typeof entry.outlineId === 'string' && entry.outlineId.trim()) {
      section.outlineId = entry.outlineId.trim().slice(0, 80)
    }
    out.push(section)
  }
  return out
}

function sanitizeCopyParagraphs(raw: unknown): CopyParagraph[] {
  if (!Array.isArray(raw)) return []
  const out: CopyParagraph[] = []
  const seen = new Set<string>()
  for (let index = 0; index < raw.length && out.length < 100; index += 1) {
    const entry = raw[index]
    if (!isStudioRecord(entry)) continue
    out.push({
      id: readId(entry.id, 'paragraph', index, seen),
      text: sliceText(entry.text, CONTENT_TEXT_MAX),
      origin: readOrigin(entry.origin),
      ...optionalReceipt(entry),
      updatedAt: readTime(entry.updatedAt),
    })
  }
  return out
}

function normalizeContentForm(
  raw: unknown,
  base: ContentForm,
  pageId: ContentPageId,
  context?: StudioContext,
): ContentForm {
  const rec = isStudioRecord(raw) ? raw : {}
  return {
    topic: typeof rec.topic === 'string' ? rec.topic.slice(0, CONTENT_TOPIC_MAX) : base.topic,
    productRefId: validRefId(context?.products, rec.productRefId ?? base.productRefId),
    productText:
      typeof rec.productText === 'string' ? rec.productText.slice(0, 200) : base.productText,
    personaRefId: validRefId(context?.personas, rec.personaRefId ?? base.personaRefId),
    personaText:
      typeof rec.personaText === 'string' ? rec.personaText.slice(0, 200) : base.personaText,
    goal: typeof rec.goal === 'string' && rec.goal.trim() ? rec.goal.trim().slice(0, 100) : base.goal,
    platform: normalizePlatform(pageId, rec.platform ?? base.platform, base.platform),
    params: normalizeContentParams(pageId, rec.params, base.params),
    materialRefIds:
      'materialRefIds' in rec ? validMaterialIds(rec.materialRefIds, context, []) : [...base.materialRefIds],
    materialText:
      typeof rec.materialText === 'string'
        ? rec.materialText.slice(0, 1000)
        : base.materialText,
  }
}

function normalizeContentData(
  raw: Record<string, unknown>,
  base: ContentData,
  context?: StudioContext,
): ContentData {
  const form = normalizeContentForm(raw.form, base.form, base.pageId, context)
  switch (base.pageId) {
    case 'video-script':
      return {
        pageId: 'video-script',
        form,
        shots: sanitizeVideoShots(raw.shots),
      }
    case 'live-script':
      return {
        pageId: 'live-script',
        form,
        segments: sanitizeLiveSegments(raw.segments),
        products: sanitizeLiveProducts(raw.products),
      }
    case 'xiaohongshu':
      return {
        pageId: 'xiaohongshu',
        form,
        title: sliceText(raw.title, XHS_TITLE_MAX),
        paragraphs: sanitizeXhsParagraphs(raw.paragraphs),
        tags: sanitizeXhsTags(raw.tags),
        imageNotes: sliceText(raw.imageNotes, 1000),
      }
    case 'wechat-article':
      return {
        pageId: 'wechat-article',
        form,
        stage: raw.stage === 'article' ? 'article' : 'outline',
        outline: sanitizeWechatOutline(raw.outline),
        title: sliceText(raw.title, 80),
        lead: sliceText(raw.lead, 2000),
        sections: sanitizeWechatSections(raw.sections),
        ending: sliceText(raw.ending, 1000),
      }
    case 'copy':
      return {
        pageId: 'copy',
        form,
        title: sliceText(raw.title, 80),
        paragraphs: sanitizeCopyParagraphs(raw.paragraphs),
      }
  }
}

function sanitizeVersions(
  raw: unknown,
  base: ContentData,
  context?: StudioContext,
): ContentVersion[] {
  if (!Array.isArray(raw)) return []
  const out: ContentVersion[] = []
  const seenIds = new Set<string>()
  for (let index = 0; index < raw.length && out.length < CONTENT_VERSION_MAX; index += 1) {
    const entry = raw[index]
    if (!isStudioRecord(entry)) continue
    const data = entry.data
    if (!isStudioRecord(data) || data.pageId !== base.pageId) continue
    let id =
      typeof entry.id === 'string' && entry.id.trim()
        ? entry.id.trim().slice(0, 80)
        : `ver-restored-${index + 1}`
    while (seenIds.has(id)) id = `${id}-${index + 1}`
    seenIds.add(id)
    const label =
      typeof entry.label === 'string' && entry.label.trim()
        ? entry.label.trim().slice(0, 60)
        : `版本 ${out.length + 1}`
    out.push({
      id,
      label,
      savedAt: readTime(entry.savedAt),
      data: normalizeContentData(data, base, context),
    })
  }
  return out
}

/** Merge a stored in-memory draft with current defaults, dropping stale refs. */
export function hydrateContentState(
  pageId: ContentPageId,
  stored: unknown,
  context?: StudioContext,
): ContentState {
  const base = createDefaultContentState(pageId, context)
  if (!isStudioRecord(stored) || stored.pageId !== pageId) return base
  const baseData = contentDataOf(base)
  const data = normalizeContentData(stored, baseData, context)
  const versions = sanitizeVersions(stored.versions, baseData, context)
  const revision =
    typeof stored.revision === 'number' && Number.isFinite(stored.revision) && stored.revision >= 0
      ? Math.floor(stored.revision)
      : 0
  return { ...data, versions, revision } as ContentState
}

/* ------------------------------ memory draft store ------------------------------ */

const contentDrafts = new Map<string, ContentState>()

export function contentDraftKey(
  pageId: ContentPageId,
  scope?: { readonly spaceId?: string; readonly projectId?: string | null },
): string {
  return studioScopeKey(pageId, scope)
}

export function readContentDraft(key: string): ContentState | null {
  const stored = contentDrafts.get(key)
  return stored ? cloneContentState(stored) : null
}

export function writeContentDraft(key: string, state: ContentState): void {
  contentDrafts.set(key, cloneContentState(state))
}

export function hasContentDraft(key: string): boolean {
  return contentDrafts.has(key)
}

export function clearContentDraftMemory(): void {
  contentDrafts.clear()
}

/* ------------------------------ shared block helpers ------------------------------ */

export function nextContentId(
  prefix: string,
  existingIds: Iterable<string>,
  now = Date.now(),
): string {
  const used = new Set(existingIds)
  const seed = `${prefix}-${Math.max(0, Math.floor(now)).toString(36)}`
  if (!used.has(seed)) return seed
  let counter = 1
  while (used.has(`${seed}-${counter}`)) counter += 1
  return `${seed}-${counter}`
}

export function moveContentBlock<T extends { readonly id: string }>(
  list: readonly T[],
  id: string,
  direction: -1 | 1,
): readonly T[] {
  const index = list.findIndex((entry) => entry.id === id)
  const target = index + direction
  if (index < 0 || target < 0 || target >= list.length) return list
  const next = [...list]
  const [item] = next.splice(index, 1)
  next.splice(target, 0, item)
  return next
}

/* ------------------------------ video-script ------------------------------ */

export function videoTotalSeconds(shots: readonly VideoShot[]): number {
  return shots.reduce(
    (sum, shot) => sum + (Number.isFinite(shot.durationSeconds) ? Math.max(0, shot.durationSeconds) : 0),
    0,
  )
}

export function formatContentClock(totalSeconds: number): string {
  const seconds = Math.max(0, Math.round(Number.isFinite(totalSeconds) ? totalSeconds : 0))
  const minutes = Math.floor(seconds / 60)
  const rest = seconds % 60
  return `${minutes}:${String(rest).padStart(2, '0')}`
}

export function videoTimeRange(
  shots: readonly VideoShot[],
  index: number,
): { readonly start: number; readonly end: number } {
  let start = 0
  for (let i = 0; i < index && i < shots.length; i += 1) {
    start += Math.max(0, shots[i].durationSeconds || 0)
  }
  const duration = index >= 0 && index < shots.length ? Math.max(0, shots[index].durationSeconds || 0) : 0
  return { start, end: start + duration }
}

export function videoExpectedSeconds(state: VideoData): number {
  const value = Number(state.form.params.durationTarget)
  return Number.isFinite(value) && value > 0 ? value : 30
}

export interface VideoDurationCheck {
  readonly total: number
  readonly expected: number
  readonly diff: number
  readonly tolerance: number
  readonly mismatch: boolean
  readonly message: string | null
}

export function videoDurationCheck(state: VideoData): VideoDurationCheck {
  const expected = videoExpectedSeconds(state)
  const total = videoTotalSeconds(state.shots)
  const diff = total - expected
  const tolerance = Math.max(2, Math.round(expected * 0.15))
  const mismatch = Math.abs(diff) > tolerance
  return {
    total,
    expected,
    diff,
    tolerance,
    mismatch,
    message: mismatch
      ? `分镜合计 ${total} 秒，与期望 ${expected} 秒相差 ${Math.abs(diff)} 秒，请调整分镜时长或期望时长。`
      : null,
  }
}

function normalizeShotDuration(raw: unknown): number {
  const num = typeof raw === 'number' ? raw : Number(raw)
  if (!Number.isFinite(num)) return 0
  return Math.max(0, Math.min(3600, Math.round(num)))
}

export function addVideoShot(
  state: VideoData,
  now = Date.now(),
  patch?: { readonly durationSeconds?: number; readonly visual?: string; readonly spoken?: string },
): VideoData {
  const shot: VideoShot = {
    id: nextContentId('shot', state.shots.map((item) => item.id), now),
    durationSeconds: normalizeShotDuration(patch?.durationSeconds ?? 0),
    visual: sliceText(patch?.visual ?? '', 1000),
    spoken: sliceText(patch?.spoken ?? '', CONTENT_TEXT_MAX),
    origin: 'manual',
    updatedAt: now,
  }
  return { ...state, shots: [...state.shots, shot] }
}

export function updateVideoShot(
  state: VideoData,
  id: string,
  patch: { readonly durationSeconds?: number; readonly visual?: string; readonly spoken?: string },
  now = Date.now(),
): VideoData {
  let changed = false
  const shots = state.shots.map((shot) => {
    if (shot.id !== id) return shot
    changed = true
    return {
      ...shot,
      durationSeconds:
        patch.durationSeconds === undefined
          ? shot.durationSeconds
          : normalizeShotDuration(patch.durationSeconds),
      visual: patch.visual === undefined ? shot.visual : sliceText(patch.visual, 1000),
      spoken: patch.spoken === undefined ? shot.spoken : sliceText(patch.spoken, CONTENT_TEXT_MAX),
      updatedAt: now,
    }
  })
  return changed ? { ...state, shots } : state
}

export function removeVideoShot(state: VideoData, id: string): VideoData {
  if (!state.shots.some((shot) => shot.id === id)) return state
  return { ...state, shots: state.shots.filter((shot) => shot.id !== id) }
}

export function moveVideoShot(state: VideoData, id: string, direction: -1 | 1): VideoData {
  const shots = moveContentBlock(state.shots, id, direction)
  return shots === state.shots ? state : { ...state, shots: shots as VideoShot[] }
}

/* ------------------------------ live-script ------------------------------ */

export function liveTotalMinutes(segments: readonly LiveSegment[]): number {
  return segments.reduce(
    (sum, segment) => sum + (Number.isFinite(segment.minutes) ? Math.max(0, segment.minutes) : 0),
    0,
  )
}

function normalizeLiveMinutes(raw: unknown): number {
  const num = typeof raw === 'number' ? raw : Number(raw)
  if (!Number.isFinite(num)) return 0
  return Math.max(0, Math.min(600, Math.round(num)))
}

export function addLiveSegment(
  state: LiveData,
  now = Date.now(),
  patch?: Partial<Pick<LiveSegment, 'stage' | 'heading' | 'text' | 'minutes'>>,
): LiveData {
  const segment: LiveSegment = {
    id: nextContentId('segment', state.segments.map((item) => item.id), now),
    stage: isOneOf(LIVE_STAGES, patch?.stage) ? patch.stage : 'unclassified',
    heading: sliceText(patch?.heading ?? '', 120),
    text: sliceText(patch?.text ?? '', 3000),
    minutes: normalizeLiveMinutes(patch?.minutes ?? 0),
    origin: 'manual',
    updatedAt: now,
  }
  return { ...state, segments: [...state.segments, segment] }
}

export function updateLiveSegment(
  state: LiveData,
  id: string,
  patch: Partial<Pick<LiveSegment, 'stage' | 'heading' | 'text' | 'minutes'>>,
  now = Date.now(),
): LiveData {
  let changed = false
  const segments = state.segments.map((segment) => {
    if (segment.id !== id) return segment
    changed = true
    return {
      ...segment,
      stage: patch.stage === undefined ? segment.stage : isOneOf(LIVE_STAGES, patch.stage) ? patch.stage : segment.stage,
      heading: patch.heading === undefined ? segment.heading : sliceText(patch.heading, 120),
      text: patch.text === undefined ? segment.text : sliceText(patch.text, 3000),
      minutes: patch.minutes === undefined ? segment.minutes : normalizeLiveMinutes(patch.minutes),
      updatedAt: now,
    }
  })
  return changed ? { ...state, segments } : state
}

export function removeLiveSegment(state: LiveData, id: string): LiveData {
  if (!state.segments.some((segment) => segment.id === id)) return state
  return { ...state, segments: state.segments.filter((segment) => segment.id !== id) }
}

export function moveLiveSegment(state: LiveData, id: string, direction: -1 | 1): LiveData {
  const segments = moveContentBlock(state.segments, id, direction)
  return segments === state.segments ? state : { ...state, segments: segments as LiveSegment[] }
}

export interface LiveProductMutationResult {
  readonly ok: boolean
  readonly state: LiveData
  readonly error?: string
  readonly id?: string
}

export function addLiveProduct(
  state: LiveData,
  rawName: string,
  rawNote = '',
  now = Date.now(),
): LiveProductMutationResult {
  const name = rawName.trim().replace(/\s+/g, ' ')
  const note = rawNote.trim().replace(/\s+/g, ' ').slice(0, 160)
  if (!name) return { ok: false, state, error: '先填写商品名称再添加。' }
  if (name.length > 80) return { ok: false, state, error: '商品名称不能超过 80 字。' }
  if (state.products.some((product) => product.name.trim() === name)) {
    return { ok: false, state, error: '这个商品已在顺序中，未重复添加。' }
  }
  if (state.products.length >= LIVE_PRODUCT_MAX) {
    return { ok: false, state, error: `商品顺序最多 ${LIVE_PRODUCT_MAX} 个，请先删除不需要的商品。` }
  }
  const id = nextContentId('product', state.products.map((product) => product.id), now)
  return {
    ok: true,
    id,
    state: {
      ...state,
      products: [...state.products, { id, name, note, updatedAt: now }],
    },
  }
}

export function updateLiveProduct(
  state: LiveData,
  id: string,
  patch: { readonly name?: string; readonly note?: string },
  now = Date.now(),
): LiveData {
  let changed = false
  const products = state.products.map((product) => {
    if (product.id !== id) return product
    changed = true
    return {
      ...product,
      name: patch.name === undefined ? product.name : sliceText(patch.name, 80),
      note: patch.note === undefined ? product.note : sliceText(patch.note, 160),
      updatedAt: now,
    }
  })
  return changed ? { ...state, products } : state
}

export function removeLiveProduct(state: LiveData, id: string): LiveData {
  if (!state.products.some((product) => product.id === id)) return state
  return { ...state, products: state.products.filter((product) => product.id !== id) }
}

export function moveLiveProduct(state: LiveData, id: string, direction: -1 | 1): LiveData {
  const products = moveContentBlock(state.products, id, direction)
  return products === state.products ? state : { ...state, products: products as LiveProductItem[] }
}

/* ------------------------------ xiaohongshu ------------------------------ */

export interface XhsTagMutationResult {
  readonly ok: boolean
  readonly state: XhsData
  readonly error?: string
  readonly tag?: string
}

export function addXhsTag(state: XhsData, raw: string): XhsTagMutationResult {
  const tag = normalizeXhsTag(raw)
  if (!tag) return { ok: false, state, error: '先输入一个话题词，再加入话题。' }
  if (/\s/.test(tag)) return { ok: false, state, error: '话题词内不要包含空格。' }
  if (Array.from(tag).length > XHS_TAG_LENGTH_MAX) {
    return { ok: false, state, error: `单个话题请控制在 ${XHS_TAG_LENGTH_MAX} 字以内。` }
  }
  if (state.tags.includes(tag)) return { ok: false, state, error: '这个话题已经在列表里。' }
  if (state.tags.length >= XHS_TAG_MAX) {
    return { ok: false, state, error: `话题最多 ${XHS_TAG_MAX} 个，请先移除一个。` }
  }
  return { ok: true, tag, state: { ...state, tags: [...state.tags, tag] } }
}

export function removeXhsTag(state: XhsData, tag: string): XhsData {
  if (!state.tags.includes(tag)) return state
  return { ...state, tags: state.tags.filter((entry) => entry !== tag) }
}

export function addXhsParagraph(state: XhsData, now = Date.now(), text = ''): XhsData {
  const paragraph: XhsParagraph = {
    id: nextContentId('paragraph', state.paragraphs.map((item) => item.id), now),
    text: sliceText(text, CONTENT_TEXT_MAX),
    origin: 'manual',
    updatedAt: now,
  }
  return { ...state, paragraphs: [...state.paragraphs, paragraph] }
}

export function updateXhsParagraph(
  state: XhsData,
  id: string,
  text: string,
  now = Date.now(),
): XhsData {
  let changed = false
  const paragraphs = state.paragraphs.map((paragraph) => {
    if (paragraph.id !== id) return paragraph
    changed = true
    return { ...paragraph, text: sliceText(text, CONTENT_TEXT_MAX), updatedAt: now }
  })
  return changed ? { ...state, paragraphs } : state
}

export function removeXhsParagraph(state: XhsData, id: string): XhsData {
  if (!state.paragraphs.some((paragraph) => paragraph.id === id)) return state
  return { ...state, paragraphs: state.paragraphs.filter((paragraph) => paragraph.id !== id) }
}

export function moveXhsParagraph(state: XhsData, id: string, direction: -1 | 1): XhsData {
  const paragraphs = moveContentBlock(state.paragraphs, id, direction)
  return paragraphs === state.paragraphs
    ? state
    : { ...state, paragraphs: paragraphs as XhsParagraph[] }
}

export function xhsHasUserContent(state: XhsData): boolean {
  return (
    state.title.trim().length > 0 ||
    state.paragraphs.some((paragraph) => paragraph.text.trim().length > 0) ||
    state.tags.length > 0 ||
    state.imageNotes.trim().length > 0
  )
}

export function xhsBodyText(state: XhsData): string {
  return state.paragraphs
    .map((paragraph) => paragraph.text.trim())
    .filter(Boolean)
    .join('\n\n')
}

/* ------------------------------ wechat-article ------------------------------ */

export function addWechatOutlineItem(
  state: WechatData,
  now = Date.now(),
  text = '',
  origin: ContentOrigin = 'manual',
  receiptId?: string,
): WechatData {
  const item: WechatOutlineItem = {
    id: nextContentId('outline', state.outline.map((entry) => entry.id), now),
    text: sliceText(text, 300),
    origin,
    ...(receiptId ? { receiptId } : {}),
    updatedAt: now,
  }
  return { ...state, outline: [...state.outline, item] }
}

export function updateWechatOutlineItem(
  state: WechatData,
  id: string,
  text: string,
  now = Date.now(),
): WechatData {
  let changed = false
  const outline = state.outline.map((item) => {
    if (item.id !== id) return item
    changed = true
    return { ...item, text: sliceText(text, 300), updatedAt: now }
  })
  return changed ? { ...state, outline } : state
}

export function removeWechatOutlineItem(state: WechatData, id: string): WechatData {
  if (!state.outline.some((item) => item.id === id)) return state
  return { ...state, outline: state.outline.filter((item) => item.id !== id) }
}

export function moveWechatOutlineItem(state: WechatData, id: string, direction: -1 | 1): WechatData {
  const outline = moveContentBlock(state.outline, id, direction)
  return outline === state.outline ? state : { ...state, outline: outline as WechatOutlineItem[] }
}

export function wechatOutlineHasText(state: WechatData): boolean {
  return state.outline.some((item) => item.text.trim().length > 0)
}

export interface WechatOutlineConfirmResult {
  readonly ok: boolean
  readonly state: WechatData
  readonly added: number
  readonly error?: string
}

/**
 * Move from outline to the article stage. Existing section edits are never
 * overwritten: only outline entries without a matching section get a new
 * section shell whose heading comes from the outline and whose body is blank.
 */
export function confirmWechatOutline(state: WechatData, now = Date.now()): WechatOutlineConfirmResult {
  if (!wechatOutlineHasText(state)) {
    return { ok: false, state, added: 0, error: '请先至少写一条提纲，再继续正文。' }
  }
  const known = new Set(state.sections.map((section) => section.outlineId).filter(Boolean))
  const existingIds = state.sections.map((section) => section.id)
  const sections = [...state.sections]
  let added = 0
  for (const item of state.outline) {
    const heading = item.text.trim()
    if (!heading || known.has(item.id)) continue
    const id = nextContentId('section', existingIds, now)
    existingIds.push(id)
    known.add(item.id)
    sections.push({
      id,
      outlineId: item.id,
      heading: heading.slice(0, 120),
      body: '',
      origin: 'manual',
      updatedAt: now,
    })
    added += 1
  }
  return {
    ok: true,
    added,
    state: { ...state, stage: 'article', sections },
  }
}

export function backToWechatOutline(state: WechatData): WechatData {
  if (state.stage === 'outline') return state
  return { ...state, stage: 'outline' }
}

export function addWechatSection(state: WechatData, now = Date.now(), heading = '', body = ''): WechatData {
  const section: WechatSection = {
    id: nextContentId('section', state.sections.map((entry) => entry.id), now),
    heading: sliceText(heading, 120),
    body: sliceText(body, CONTENT_TEXT_MAX),
    origin: 'manual',
    updatedAt: now,
  }
  return { ...state, sections: [...state.sections, section] }
}

export function updateWechatSection(
  state: WechatData,
  id: string,
  patch: { readonly heading?: string; readonly body?: string },
  now = Date.now(),
): WechatData {
  let changed = false
  const sections = state.sections.map((section) => {
    if (section.id !== id) return section
    changed = true
    return {
      ...section,
      heading: patch.heading === undefined ? section.heading : sliceText(patch.heading, 120),
      body: patch.body === undefined ? section.body : sliceText(patch.body, CONTENT_TEXT_MAX),
      updatedAt: now,
    }
  })
  return changed ? { ...state, sections } : state
}

export function removeWechatSection(state: WechatData, id: string): WechatData {
  if (!state.sections.some((section) => section.id === id)) return state
  return { ...state, sections: state.sections.filter((section) => section.id !== id) }
}

export function moveWechatSection(state: WechatData, id: string, direction: -1 | 1): WechatData {
  const sections = moveContentBlock(state.sections, id, direction)
  return sections === state.sections ? state : { ...state, sections: sections as WechatSection[] }
}

export function wechatArticleHasContent(state: WechatData): boolean {
  return (
    state.title.trim().length > 0 ||
    state.lead.trim().length > 0 ||
    state.ending.trim().length > 0 ||
    state.sections.some((section) => section.heading.trim().length > 0 || section.body.trim().length > 0)
  )
}

export function buildWechatFormattedText(state: WechatData): string {
  const parts: string[] = []
  if (state.stage === 'outline') {
    const items = state.outline.map((item) => item.text.trim()).filter(Boolean)
    if (items.length > 0) {
      parts.push('## 提纲')
      items.forEach((item, index) => parts.push(`${index + 1}. ${item}`))
    }
    return parts.join('\n\n').trim()
  }
  if (state.title.trim()) parts.push(`# ${state.title.trim()}`)
  if (state.lead.trim()) parts.push(state.lead.trim())
  for (const section of state.sections) {
    const heading = section.heading.trim()
    const body = section.body.trim()
    if (!heading && !body) continue
    if (heading) parts.push(`## ${heading}`)
    if (body) parts.push(body)
  }
  if (state.ending.trim()) parts.push(state.ending.trim())
  return parts.join('\n\n').trim()
}

/* ------------------------------ copy ------------------------------ */

export function addCopyParagraph(state: CopyData, now = Date.now(), text = ''): CopyData {
  const paragraph: CopyParagraph = {
    id: nextContentId('paragraph', state.paragraphs.map((item) => item.id), now),
    text: sliceText(text, CONTENT_TEXT_MAX),
    origin: 'manual',
    updatedAt: now,
  }
  return { ...state, paragraphs: [...state.paragraphs, paragraph] }
}

export function updateCopyParagraph(
  state: CopyData,
  id: string,
  text: string,
  now = Date.now(),
): CopyData {
  let changed = false
  const paragraphs = state.paragraphs.map((paragraph) => {
    if (paragraph.id !== id) return paragraph
    changed = true
    return { ...paragraph, text: sliceText(text, CONTENT_TEXT_MAX), updatedAt: now }
  })
  return changed ? { ...state, paragraphs } : state
}

export function removeCopyParagraph(state: CopyData, id: string): CopyData {
  if (!state.paragraphs.some((paragraph) => paragraph.id === id)) return state
  return { ...state, paragraphs: state.paragraphs.filter((paragraph) => paragraph.id !== id) }
}

export function moveCopyParagraph(state: CopyData, id: string, direction: -1 | 1): CopyData {
  const paragraphs = moveContentBlock(state.paragraphs, id, direction)
  return paragraphs === state.paragraphs
    ? state
    : { ...state, paragraphs: paragraphs as CopyParagraph[] }
}

export function copyBodyText(state: CopyData): string {
  return state.paragraphs
    .map((paragraph) => paragraph.text.trim())
    .filter(Boolean)
    .join('\n\n')
}

export function copyAllText(state: CopyData): string {
  return [state.title.trim(), copyBodyText(state)].filter(Boolean).join('\n\n')
}

/* ------------------------------ rewrite helpers ------------------------------ */

export interface ContentRewriteTarget {
  readonly id: string
  readonly text: string
  readonly contextLabel: string
}

export function getContentRewriteTarget(
  state: ContentState,
  blockId: string,
): ContentRewriteTarget | null {
  switch (state.pageId) {
    case 'video-script': {
      const index = state.shots.findIndex((shot) => shot.id === blockId)
      if (index < 0) return null
      const shot = state.shots[index]
      return {
        id: shot.id,
        text: shot.spoken,
        contextLabel: `镜头 ${index + 1}（画面建议：${shot.visual.trim() || '未填写'}）`,
      }
    }
    case 'live-script': {
      const index = state.segments.findIndex((segment) => segment.id === blockId)
      if (index < 0) return null
      const segment = state.segments[index]
      return {
        id: segment.id,
        text: segment.text,
        contextLabel: `流程段落 ${index + 1} · ${liveStageLabel(segment.stage)}${segment.heading.trim() ? `《${segment.heading.trim()}》` : ''}`,
      }
    }
    case 'xiaohongshu': {
      const index = state.paragraphs.findIndex((paragraph) => paragraph.id === blockId)
      if (index < 0) return null
      return {
        id: state.paragraphs[index].id,
        text: state.paragraphs[index].text,
        contextLabel: `正文段落 ${index + 1}`,
      }
    }
    case 'wechat-article': {
      const index = state.sections.findIndex((section) => section.id === blockId)
      if (index < 0) return null
      const section = state.sections[index]
      return {
        id: section.id,
        text: section.body,
        contextLabel: `小节 ${index + 1}《${section.heading.trim() || '未命名'}》`,
      }
    }
    case 'copy': {
      const index = state.paragraphs.findIndex((paragraph) => paragraph.id === blockId)
      if (index < 0) return null
      return {
        id: state.paragraphs[index].id,
        text: state.paragraphs[index].text,
        contextLabel: `正文段落 ${index + 1}`,
      }
    }
  }
}

export interface ContentRewriteApplyResult {
  readonly ok: boolean
  readonly state: ContentState
  readonly stale?: boolean
  readonly message?: string
}

export function applyContentBlockRewrite(
  state: ContentState,
  blockId: string,
  expectedOriginal: string,
  suggestion: string,
  now = Date.now(),
): ContentRewriteApplyResult {
  const suggestionText = sliceText(suggestion, CONTENT_TEXT_MAX).trim()
  if (!suggestionText) {
    return { ok: false, state, message: '改写建议为空，未改动原稿。' }
  }
  const target = getContentRewriteTarget(state, blockId)
  if (!target) {
    return { ok: false, state, stale: true, message: '原草稿已被删除，改写建议未应用。' }
  }
  if (target.text !== expectedOriginal) {
    return {
      ok: false,
      state,
      stale: true,
      message: '这一条在等待期间已被修改，晚到的改写建议已忽略，未覆盖你的修改。',
    }
  }
  switch (state.pageId) {
    case 'video-script': {
      const next = updateVideoShot(state, blockId, { spoken: suggestionText }, now)
      return {
        ok: true,
        state: { ...next, versions: state.versions, revision: state.revision },
      }
    }
    case 'live-script': {
      const next = updateLiveSegment(state, blockId, { text: suggestionText }, now)
      return {
        ok: true,
        state: { ...next, versions: state.versions, revision: state.revision },
      }
    }
    case 'xiaohongshu': {
      const next = updateXhsParagraph(state, blockId, suggestionText, now)
      return {
        ok: true,
        state: { ...next, versions: state.versions, revision: state.revision },
      }
    }
    case 'wechat-article': {
      const next = updateWechatSection(state, blockId, { body: suggestionText }, now)
      return {
        ok: true,
        state: { ...next, versions: state.versions, revision: state.revision },
      }
    }
    case 'copy': {
      const next = updateCopyParagraph(state, blockId, suggestionText, now)
      return {
        ok: true,
        state: { ...next, versions: state.versions, revision: state.revision },
      }
    }
  }
}

/* ------------------------------ validation ------------------------------ */

export interface ContentValidationResult {
  readonly errors: Readonly<Record<string, string>>
  readonly order: readonly string[]
}

export function validateContentState(state: ContentState): ContentValidationResult {
  const errors: Record<string, string> = {}
  switch (state.pageId) {
    case 'video-script':
      if (!state.form.topic.trim()) errors.topic = '请先填写「视频主题」，再生成或带到 AI 对话。'
      return { errors, order: ['topic'] }
    case 'live-script':
      if (!state.form.topic.trim()) errors.topic = '请先填写「直播主题或商品」，再生成或带到 AI 对话。'
      return { errors, order: ['topic'] }
    case 'xiaohongshu': {
      const hasMaterial =
        state.form.materialRefIds.length > 0 || state.form.materialText.trim().length > 0
      if (!state.form.topic.trim() && !hasMaterial) {
        errors.topic = '请先填写「主题或素材」，再生成或带到 AI 对话。'
      }
      return { errors, order: ['topic'] }
    }
    case 'wechat-article':
      if (!state.form.topic.trim()) errors.topic = '请先填写「文章主题」，再生成或带到 AI 对话。'
      return { errors, order: ['topic'] }
    case 'copy':
      if (!state.form.topic.trim()) errors.topic = '请先填写「主题或产品」，再生成或带到 AI 对话。'
      if (!state.form.platform) errors.scenario = '请先选择「投放场景」，明确这篇文案的用途。'
      return { errors, order: ['topic', 'scenario'] }
  }
}

export function firstContentError(
  validation: ContentValidationResult,
): { readonly key: string; readonly message: string } | null {
  for (const key of validation.order) {
    const message = validation.errors[key]
    if (message) return { key, message }
  }
  return null
}

export function contentHasSavableContent(state: ContentState): boolean {
  const hasText = (value: string): boolean => value.trim().length > 0
  const form = state.form
  if (
    hasText(form.topic) ||
    hasText(form.productText) ||
    hasText(form.personaText) ||
    hasText(form.materialText) ||
    form.productRefId ||
    form.personaRefId ||
    form.materialRefIds.length > 0
  ) {
    return true
  }
  switch (state.pageId) {
    case 'video-script':
      return state.shots.some(
        (shot) => hasText(shot.visual) || hasText(shot.spoken) || shot.durationSeconds > 0,
      )
    case 'live-script':
      return (
        state.segments.some((segment) => hasText(segment.heading) || hasText(segment.text)) ||
        state.products.some((product) => hasText(product.name))
      )
    case 'xiaohongshu':
      return (
        hasText(state.title) ||
        state.paragraphs.some((paragraph) => hasText(paragraph.text)) ||
        state.tags.length > 0 ||
        hasText(state.imageNotes)
      )
    case 'wechat-article':
      return (
        state.outline.some((item) => hasText(item.text)) ||
        hasText(state.title) ||
        hasText(state.lead) ||
        hasText(state.ending) ||
        state.sections.some((section) => hasText(section.heading) || hasText(section.body))
      )
    case 'copy':
      return (
        hasText(state.title) || state.paragraphs.some((paragraph) => hasText(paragraph.text))
      )
  }
}

/* ------------------------------ versions ------------------------------ */

export function nextContentVersionNumber(versions: readonly ContentVersion[]): number {
  let highest = 0
  for (const version of versions) {
    const match = /^版本\s+(\d+)$/.exec(version.label.trim())
    if (match) {
      const value = Number.parseInt(match[1], 10)
      if (Number.isFinite(value) && value > highest) highest = value
    }
  }
  return highest + 1
}

export function createContentVersion(state: ContentState, now = Date.now()): ContentVersion {
  const number = nextContentVersionNumber(state.versions)
  return {
    id: `ver-${now.toString(36)}-${number}`,
    label: `版本 ${number}`,
    savedAt: now,
    data: contentDataOf(state),
  }
}

function stableValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stableValue)
  if (isStudioRecord(value)) {
    const out: Record<string, unknown> = {}
    for (const key of Object.keys(value).sort()) out[key] = stableValue(value[key])
    return out
  }
  return value
}

function stableStringify(value: unknown): string {
  return JSON.stringify(stableValue(value))
}

export function contentStateMatchesVersion(state: ContentState, version: ContentVersion): boolean {
  return stableStringify(contentDataOf(state)) === stableStringify(contentDataOf(version.data))
}

export function restoreContentVersion(state: ContentState, version: ContentVersion): ContentState {
  return {
    ...contentDataOf(version.data),
    versions: state.versions,
    revision: state.revision,
  } as ContentState
}

/* ------------------------------ references ------------------------------ */

export interface PruneContentRefsResult {
  readonly state: ContentState
  readonly changed: boolean
  readonly removed: readonly string[]
}

/** Drop references the current context no longer offers (permission withdrawn). */
export function pruneContentRefs(state: ContentState, context?: StudioContext): PruneContentRefsResult {
  const form = cloneContentForm(state.form)
  const removed: string[] = []
  let changed = false
  if (form.productRefId && !resolveStudioRef(context?.products, form.productRefId)) {
    removed.push(form.productRefId)
    form.productRefId = ''
    changed = true
  }
  if (form.personaRefId && !resolveStudioRef(context?.personas, form.personaRefId)) {
    removed.push(form.personaRefId)
    form.personaRefId = ''
    changed = true
  }
  const keptMaterials = form.materialRefIds.filter((id) => {
    if (resolveStudioRef(context?.materials, id)) return true
    removed.push(id)
    changed = true
    return false
  })
  if (!changed) return { state, changed: false, removed: [] }
  form.materialRefIds = keptMaterials
  return { state: { ...state, form } as ContentState, changed: true, removed }
}

/* ------------------------------ labels / display ------------------------------ */

export function contentGenerateLabel(state: ContentState): string {
  if (state.pageId === 'wechat-article') {
    return state.stage === 'outline' ? '生成提纲' : '生成正文'
  }
  return CONTENT_PAGE_META[state.pageId].generateLabel
}

function topicLabelFor(pageId: ContentPageId): string {
  switch (pageId) {
    case 'video-script':
      return '视频主题'
    case 'live-script':
      return '直播主题或商品'
    case 'xiaohongshu':
      return '主题或素材'
    case 'wechat-article':
      return '文章主题'
    case 'copy':
      return '主题或产品'
  }
}

function refDisplay(ref: StudioReference | null, supplement: string): string {
  const base = ref ? (ref.version ? `${ref.label}（${ref.version}）` : ref.label) : ''
  const extra = supplement.trim()
  if (base && extra) return `${base}（补充：${extra}）`
  return base || extra
}

function materialLabels(ids: readonly string[], context?: StudioContext): string[] {
  const out: string[] = []
  for (const id of ids) {
    const ref = resolveStudioRef(context?.materials, id)
    if (ref) out.push(ref.version ? `${ref.label}（${ref.version}）` : ref.label)
  }
  return out
}

/* ------------------------------ draft + execution text ------------------------------ */

export function buildContentStructuredText(state: ContentState): string {
  const lines: string[] = []
  switch (state.pageId) {
    case 'video-script': {
      const expected = videoExpectedSeconds(state)
      const total = videoTotalSeconds(state.shots)
      lines.push(`分镜脚本（仅文字，不是视频文件）：期望 ${expected} 秒，分镜合计 ${total} 秒。`)
      if (state.shots.length === 0) lines.push('（暂无分镜）')
      state.shots.forEach((shot, index) => {
        const range = videoTimeRange(state.shots, index)
        lines.push(
          `镜头 ${index + 1}（${formatContentClock(range.start)}–${formatContentClock(range.end)}，${shot.durationSeconds} 秒）`,
        )
        lines.push(`画面建议：${shot.visual.trim() || '（未填写）'}`)
        lines.push(`口播：${shot.spoken.trim() || '（未填写）'}`)
      })
      break
    }
    case 'live-script': {
      lines.push(
        `直播流程（计划 ${state.form.params.durationMinutes} 分钟，节奏：${livePaceLabel(state.form.params.pace) || '标准'}，段落合计 ${liveTotalMinutes(state.segments)} 分钟）：`,
      )
      if (state.products.length === 0) {
        lines.push('商品顺序：（未填写商品顺序）')
      } else {
        lines.push('商品顺序：')
        state.products.forEach((product, index) => {
          lines.push(`${index + 1}. ${product.name.trim()}${product.note.trim() ? `（${product.note.trim()}）` : ''}`)
        })
      }
      lines.push('流程段落：')
      if (state.segments.length === 0) lines.push('（暂无流程段落）')
      state.segments.forEach((segment, index) => {
        const head = `段落 ${index + 1}｜${liveStageLabel(segment.stage)}${segment.heading.trim() ? `《${segment.heading.trim()}》` : ''}${segment.minutes > 0 ? `｜${segment.minutes} 分钟` : ''}`
        lines.push(head)
        lines.push(`要点：${segment.text.trim() || '（未填写）'}`)
      })
      break
    }
    case 'xiaohongshu': {
      lines.push(`笔记标题：${state.title.trim() || '（未填写）'}`)
      lines.push('正文：')
      if (state.paragraphs.length === 0) lines.push('（暂无正文）')
      state.paragraphs.forEach((paragraph, index) => {
        lines.push(`${index + 1}. ${paragraph.text.trim() || '（未填写）'}`)
      })
      lines.push(
        `话题标签：${state.tags.length > 0 ? state.tags.map((tag) => `#${tag}`).join(' ') : '（未添加）'}`,
      )
      lines.push(`配图建议（仅文字，不生成或上传图片）：${state.imageNotes.trim() || '（未填写）'}`)
      break
    }
    case 'wechat-article': {
      if (state.stage === 'outline') {
        lines.push('当前阶段：提纲（尚未进入正文）')
        lines.push('提纲：')
        const items = state.outline.filter((item) => item.text.trim())
        if (items.length === 0) lines.push('（暂无提纲）')
        items.forEach((item, index) => lines.push(`${index + 1}. ${item.text.trim()}`))
      } else {
        lines.push('当前阶段：正文草稿')
        lines.push(`文章标题：${state.title.trim() || '（未填写）'}`)
        lines.push(`导语：${state.lead.trim() || '（未填写）'}`)
        lines.push('小节：')
        if (state.sections.length === 0) lines.push('（暂无小节）')
        state.sections.forEach((section, index) => {
          lines.push(`小节 ${index + 1}《${section.heading.trim() || '未命名'}》`)
          lines.push(`正文：${section.body.trim() || '（待填写）'}`)
        })
        lines.push(`结尾：${state.ending.trim() || '（未填写）'}`)
      }
      break
    }
    case 'copy': {
      lines.push(`投放场景：${copyScenarioLabel(state.form.platform) || '（未选择）'}`)
      lines.push(`标题：${state.title.trim() || '（未填写）'}`)
      lines.push('正文：')
      if (state.paragraphs.length === 0) lines.push('（暂无正文）')
      state.paragraphs.forEach((paragraph, index) => {
        lines.push(`${index + 1}. ${paragraph.text.trim() || '（未填写）'}`)
      })
      break
    }
  }
  return lines.join('\n')
}

function topicLabelText(state: ContentState): string {
  return `${topicLabelFor(state.pageId)}：${state.form.topic.trim() || '（未填写）'}`
}

export function buildContentDraftText(state: ContentState, context?: StudioContext): string {
  const meta = CONTENT_PAGE_META[state.pageId]
  const lines: string[] = [`【${meta.methodLabel} · 草稿】`, topicLabelText(state)]

  const product = resolveStudioRef(context?.products, state.form.productRefId)
  const productLine = refDisplay(product, state.form.productText)
  if (productLine) lines.push(`产品：${productLine}`)

  const persona = resolveStudioRef(context?.personas, state.form.personaRefId)
  const personaLine = refDisplay(persona, state.form.personaText)
  if (personaLine) lines.push(`人设：${personaLine}`)

  const materials = materialLabels(state.form.materialRefIds, context)
  if (materials.length > 0) lines.push(`引用的参考资料：${materials.join('、')}`)
  if (state.form.materialText.trim()) lines.push(`手写参考材料：${state.form.materialText.trim()}`)

  if (state.pageId === 'video-script' && state.form.platform) {
    const platform = videoPlatformLabel(state.form.platform)
    if (platform) lines.push(`发布场景标注（仅标注，不发布）：${platform}`)
  }
  if (state.form.params.extra?.trim()) lines.push(`补充要求：${state.form.params.extra.trim()}`)

  lines.push('', buildContentStructuredText(state))
  lines.push('', contentModeNotice(state.pageId))
  lines.push('', '以上是我在工作台创作页准备的草稿，请在官方对话中帮我继续完善；是否发送、是否采用以我的确认为准。')
  return lines.join('\n')
}

function buildContentRewriteDraftText(state: ContentState, target: ContentRewriteTarget): string {
  const meta = CONTENT_PAGE_META[state.pageId]
  const lines: string[] = [`【${meta.methodLabel} · 仅改写选中的一段】`, topicLabelText(state)]
  if (state.form.params.extra?.trim()) lines.push(`补充要求：${state.form.params.extra.trim()}`)
  lines.push(
    `待改写段落：${target.contextLabel}`,
    '',
    '原文：',
    target.text.trim(),
    '',
    '只针对上面这一段给出改写建议；保留其它段落与我的手动修改不动，先给我对照，确认后才替换。',
  )
  return lines.join('\n')
}

export function listContentHandoffItems(state: ContentState): StudioHandoffItem[] {
  const items: StudioHandoffItem[] = []
  const push = (id: string, text: string): void => {
    const trimmed = text.trim()
    if (trimmed) items.push({ id, text: trimmed })
  }
  switch (state.pageId) {
    case 'video-script':
      for (const shot of state.shots) {
        const parts: string[] = []
        if (shot.visual.trim()) parts.push(`画面建议：${shot.visual.trim()}`)
        if (shot.spoken.trim()) parts.push(`口播：${shot.spoken.trim()}`)
        push(shot.id, parts.join('\n'))
      }
      break
    case 'live-script':
      for (const segment of state.segments) {
        const parts: string[] = [`[${liveStageLabel(segment.stage)}]${segment.heading.trim() ? ` ${segment.heading.trim()}` : ''}`]
        if (segment.text.trim()) parts.push(segment.text.trim())
        push(segment.id, parts.join('\n'))
      }
      break
    case 'xiaohongshu':
      for (const paragraph of state.paragraphs) push(paragraph.id, paragraph.text)
      break
    case 'wechat-article':
      if (state.stage === 'outline') {
        for (const item of state.outline) push(item.id, item.text)
      } else {
        for (const section of state.sections) {
          const parts: string[] = []
          if (section.heading.trim()) parts.push(`## ${section.heading.trim()}`)
          if (section.body.trim()) parts.push(section.body.trim())
          push(section.id, parts.join('\n'))
        }
      }
      break
    case 'copy':
      for (const paragraph of state.paragraphs) push(paragraph.id, paragraph.text)
      break
  }
  return items
}

function toStudioForm(form: ContentForm): StudioFormState {
  return {
    topic: form.topic,
    productRefId: form.productRefId,
    productText: form.productText,
    personaRefId: form.personaRefId,
    personaText: form.personaText,
    goal: form.goal,
    platform: form.platform,
    params: { ...form.params },
  }
}

export interface BuildContentHandoffOptions {
  readonly state: ContentState
  readonly context?: StudioContext
  readonly scopeKey: string
  readonly mode?: StudioHandoffMode
  readonly targetBlockId?: string
}

export function buildContentHandoff(options: BuildContentHandoffOptions): StudioHandoff {
  const { state, context, scopeKey } = options
  const mode: StudioHandoffMode = options.mode ?? 'generate'
  const meta = CONTENT_PAGE_META[state.pageId]
  let items: StudioHandoffItem[]
  let draftText: string
  let targetBlockId: string | null = null

  if (mode === 'rewrite') {
    const target = options.targetBlockId ? getContentRewriteTarget(state, options.targetBlockId) : null
    if (!target || !target.text.trim()) throw new Error('改写草稿交接缺少选中的段落内容')
    targetBlockId = target.id
    items = [{ id: target.id, text: target.text.trim() }]
    draftText = buildContentRewriteDraftText(state, target)
  } else {
    items = listContentHandoffItems(state)
    draftText = buildContentDraftText(state, context)
  }

  return {
    kind: 'no996-studio-handoff',
    pageId: state.pageId as StudioPageId,
    presetId: CONTENT_CREATION_PRESET_ID,
    methodId: state.pageId,
    mode,
    title: mode === 'rewrite' ? `${meta.methodLabel} · 选中段落改写` : `${meta.methodLabel} · 草稿`,
    draftId: `studio:${scopeKey}`,
    version: state.revision,
    projectId: context?.projectId ?? null,
    spaceId: context?.spaceId ?? null,
    selectedItemIds: items.map((item) => item.id),
    targetItemId: targetBlockId,
    form: toStudioForm(state.form),
    items,
    draftText,
  }
}

export interface BuildContentExecutionInputOptions {
  readonly state: ContentState
  readonly context?: StudioContext
  readonly mode?: StudioHandoffMode
  readonly targetBlockId?: string
}

export function buildContentExecutionInput(
  options: BuildContentExecutionInputOptions,
): StudioExecutionInput {
  const { state, context } = options
  const mode: StudioHandoffMode = options.mode ?? 'generate'
  const params: Record<string, string> = {
    ...state.form.params,
    structured: buildContentStructuredText(state).slice(0, 6000),
    materialRefIds: state.form.materialRefIds.join(','),
    materialText: state.form.materialText,
  }
  if (state.pageId === 'wechat-article') params.stage = state.stage
  if (state.pageId === 'xiaohongshu') params.tags = state.tags.join(',')
  if (state.pageId === 'copy') params.scenario = state.form.platform

  const target =
    mode === 'rewrite' && options.targetBlockId
      ? getContentRewriteTarget(state, options.targetBlockId)
      : null
  if (mode === 'rewrite' && target) params.sectionContext = target.contextLabel

  const input: StudioExecutionInput = {
    pageId: state.pageId as StudioPageId,
    actionId: `${state.pageId}:${mode}`,
    methodId: state.pageId,
    mode,
    form: toStudioForm(state.form),
    product: resolveStudioRef(context?.products, state.form.productRefId),
    persona: resolveStudioRef(context?.personas, state.form.personaRefId),
    goal: state.form.goal,
    goalLabel: CONTENT_PAGE_META[state.pageId].methodLabel,
    platform: state.form.platform,
    params,
    projectId: context?.projectId ?? null,
    spaceId: context?.spaceId ?? null,
  }
  if (mode === 'rewrite') {
    return {
      ...input,
      targetItemId: target?.id ?? options.targetBlockId ?? '',
      targetText: target?.text ?? '',
    }
  }
  return input
}

export interface ApplyContentResult {
  readonly state: ContentState
  readonly added: number
}

const CONTENT_RESULT_MAX = 50

/**
 * Append completed executor output as new editable blocks without overwriting
 * user content. Duplicate texts are skipped and never turned into fake data.
 */
export function applyContentExecutionResult(
  state: ContentState,
  rawTexts: readonly string[],
  receiptId: string | null,
  now = Date.now(),
): ApplyContentResult {
  const texts: string[] = []
  const seenTexts = new Set<string>()
  for (const raw of rawTexts) {
    const text = sliceText(raw, CONTENT_TEXT_MAX).trim()
    if (!text || seenTexts.has(text)) continue
    seenTexts.add(text)
    texts.push(text)
  }
  if (texts.length === 0) return { state, added: 0 }

  const receipt = receiptId ? { receiptId } : {}
  switch (state.pageId) {
    case 'video-script': {
      const existingTexts = new Set(state.shots.map((shot) => shot.spoken.trim()).filter(Boolean))
      const existingIds = new Set(state.shots.map((shot) => shot.id))
      const shots = [...state.shots]
      let added = 0
      for (const text of texts) {
        if (existingTexts.has(text) || shots.length >= CONTENT_RESULT_MAX) continue
        existingTexts.add(text)
        const id = nextContentId('shot', existingIds, now)
        existingIds.add(id)
        shots.push({
          id,
          durationSeconds: 0,
          visual: '',
          spoken: text,
          origin: 'execution',
          ...receipt,
          updatedAt: now,
        })
        added += 1
      }
      return added > 0 ? { state: { ...state, shots }, added } : { state, added: 0 }
    }
    case 'live-script': {
      const existingTexts = new Set(state.segments.map((segment) => segment.text.trim()).filter(Boolean))
      const existingIds = new Set(state.segments.map((segment) => segment.id))
      const segments = [...state.segments]
      let added = 0
      for (const text of texts) {
        if (existingTexts.has(text) || segments.length >= CONTENT_RESULT_MAX) continue
        existingTexts.add(text)
        const id = nextContentId('segment', existingIds, now)
        existingIds.add(id)
        segments.push({
          id,
          stage: 'unclassified',
          heading: '',
          text,
          minutes: 0,
          origin: 'execution',
          ...receipt,
          updatedAt: now,
        })
        added += 1
      }
      return added > 0 ? { state: { ...state, segments }, added } : { state, added: 0 }
    }
    case 'xiaohongshu': {
      const existingTexts = new Set(
        state.paragraphs.map((paragraph) => paragraph.text.trim()).filter(Boolean),
      )
      const existingIds = new Set(state.paragraphs.map((paragraph) => paragraph.id))
      const paragraphs = [...state.paragraphs]
      let added = 0
      for (const text of texts) {
        if (existingTexts.has(text) || paragraphs.length >= 100) continue
        existingTexts.add(text)
        const id = nextContentId('paragraph', existingIds, now)
        existingIds.add(id)
        paragraphs.push({
          id,
          text,
          origin: 'execution',
          ...receipt,
          updatedAt: now,
        })
        added += 1
      }
      return added > 0 ? { state: { ...state, paragraphs }, added } : { state, added: 0 }
    }
    case 'wechat-article': {
      if (state.stage === 'outline') {
        const existingTexts = new Set(state.outline.map((item) => item.text.trim()).filter(Boolean))
        const existingIds = new Set(state.outline.map((item) => item.id))
        const outline = [...state.outline]
        let added = 0
        for (const text of texts) {
          if (existingTexts.has(text) || outline.length >= CONTENT_RESULT_MAX) continue
          existingTexts.add(text)
          const id = nextContentId('outline', existingIds, now)
          existingIds.add(id)
          outline.push({
            id,
            text: text.slice(0, 300),
            origin: 'execution',
            ...receipt,
            updatedAt: now,
          })
          added += 1
        }
        return added > 0 ? { state: { ...state, outline }, added } : { state, added: 0 }
      }
      const existingTexts = new Set(
        state.sections.map((section) => section.body.trim()).filter(Boolean),
      )
      const existingIds = new Set(state.sections.map((section) => section.id))
      const sections = [...state.sections]
      let added = 0
      for (const text of texts) {
        if (existingTexts.has(text) || sections.length >= CONTENT_RESULT_MAX) continue
        existingTexts.add(text)
        const id = nextContentId('section', existingIds, now)
        existingIds.add(id)
        sections.push({
          id,
          heading: '',
          body: text,
          origin: 'execution',
          ...receipt,
          updatedAt: now,
        })
        added += 1
      }
      return added > 0 ? { state: { ...state, sections }, added } : { state, added: 0 }
    }
    case 'copy': {
      const existingTexts = new Set(
        state.paragraphs.map((paragraph) => paragraph.text.trim()).filter(Boolean),
      )
      const existingIds = new Set(state.paragraphs.map((paragraph) => paragraph.id))
      const paragraphs = [...state.paragraphs]
      let added = 0
      for (const text of texts) {
        if (existingTexts.has(text) || paragraphs.length >= 100) continue
        existingTexts.add(text)
        const id = nextContentId('paragraph', existingIds, now)
        existingIds.add(id)
        paragraphs.push({
          id,
          text,
          origin: 'execution',
          ...receipt,
          updatedAt: now,
        })
        added += 1
      }
      return added > 0 ? { state: { ...state, paragraphs }, added } : { state, added: 0 }
    }
  }
}
