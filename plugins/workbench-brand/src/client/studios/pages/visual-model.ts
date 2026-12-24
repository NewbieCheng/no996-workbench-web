/**
 * Pure state, validation, draft-text and handoff builders for the visual
 * studio pages (product-images, posters, poster-remake, detail-page).
 *
 * Offline-only by design: no network, model, upload, storage or clipboard.
 * Local drafts and snapshots live in a module-level Map (lost on reload) and
 * every handoff is only a draft the host may place into the official
 * conversation after an explicit user click.
 *
 * `presetId: 'visual-design'` is a routing hint for the visual-design method
 * family; this module does not claim any Skill id/version is installed. Real
 * `codex_image_generate` execution and attachment receipts are not connected.
 */
import type {
  StudioContext,
  StudioFormState,
  StudioHandoff,
  StudioHandoffItem,
  StudioHandoffMode,
  StudioReference,
} from '../types.ts'
import { studioScopeKey, type StudioScopeIdentity } from '../draftStore.ts'

export const VISUAL_PAGE_IDS = [
  'product-images',
  'posters',
  'poster-remake',
  'detail-page',
] as const

export type VisualPageId = (typeof VISUAL_PAGE_IDS)[number]

export interface VisualOption {
  readonly value: string
  readonly label: string
  readonly description?: string
}

export const VISUAL_METHOD_INFO: Readonly<
  Record<
    VisualPageId,
    {
      readonly presetId: string
      readonly methodId: string
      readonly methodLabel: string
      readonly idleMessage: string
    }
  >
> = {
  'product-images': {
    presetId: 'visual-design',
    methodId: 'product-images',
    methodLabel: '产品细节图',
    idleMessage:
      '可先保存本地草稿，或点击「带到 AI 对话」把细节图需求交给宿主；本页不生成、不上传图片，也不显示样张或假进度。',
  },
  posters: {
    presetId: 'visual-design',
    methodId: 'posters',
    methodLabel: '模板海报',
    idleMessage:
      '可先保存本地草稿，或点击「带到 AI 对话」把海报版式与文案交给宿主；本页不生成图片，模板说明不是结果。',
  },
  'poster-remake': {
    presetId: 'visual-design',
    methodId: 'poster-remake',
    methodLabel: '海报复刻',
    idleMessage:
      '可先保存本地草稿，或点击「带到 AI 对话」把参考图引用与替换要求交给宿主；本页不上传素材、不伪造复刻结果。',
  },
  'detail-page': {
    presetId: 'visual-design',
    methodId: 'detail-page',
    methodLabel: '电商详情页',
    idleMessage:
      '可先保存本地草稿，或点击「带到 AI 对话」把分屏结构交给宿主；本页不生成文案或图片，文字草稿不代表整屏完成。',
  },
}

export const COMPOSITION_OPTIONS: readonly VisualOption[] = [
  { value: 'hero', label: '整体主图（产品全貌）', description: '展示产品整体轮廓与包装' },
  { value: 'texture', label: '材质 / 纹理特写', description: '放大材质、质感或表面细节' },
  { value: 'structure', label: '关键结构细节', description: '突出接口、结构或工艺特征' },
  { value: 'scene', label: '使用场景', description: '在真实使用场景中展示产品' },
  { value: 'package', label: '包装 / 规格', description: '展示包装外观与规格信息' },
]

export const PRODUCT_IMAGE_RATIO_OPTIONS: readonly VisualOption[] = [
  { value: 'square', label: '1:1 方图' },
  { value: 'portrait-3-4', label: '3:4 竖图' },
  { value: 'portrait-4-5', label: '4:5 详情竖图' },
  { value: 'landscape', label: '16:9 场景横图' },
]

export const PRODUCT_IMAGE_STYLE_OPTIONS: readonly VisualOption[] = [
  { value: 'clean', label: '洁净白底 / 浅底' },
  { value: 'studio', label: '棚拍光影' },
  { value: 'natural', label: '自然场景光线' },
]

export const POSTER_TEMPLATES: readonly VisualOption[] = [
  { value: 'center', label: '居中聚焦', description: '主视觉居中，标题在上，产品占据中段。' },
  { value: 'split', label: '上下分栏', description: '上半标题与卖点，下半主视觉与产品。' },
  { value: 'editorial', label: '左文右图', description: '左侧竖向标题，右侧主视觉与产品。' },
  { value: 'banner', label: '满版大标题', description: '大标题横跨顶部，产品与卖点压在下方。' },
]

export const POSTER_RATIO_OPTIONS: readonly VisualOption[] = [
  { value: 'portrait', label: '3:4 竖版海报' },
  { value: 'square', label: '1:1 方版海报' },
  { value: 'landscape', label: '16:9 横版海报' },
]

export const POSTER_VISUAL_OPTIONS: readonly VisualOption[] = [
  { value: 'product', label: '产品居中主视觉' },
  { value: 'typography', label: '大标题主导' },
  { value: 'scene', label: '场景氛围' },
]

export const POSTER_HIERARCHY_OPTIONS: readonly VisualOption[] = [
  { value: 'title', label: '标题优先' },
  { value: 'product', label: '产品优先' },
  { value: 'balanced', label: '文案与产品均衡' },
]

export const REMAKE_RATIO_OPTIONS: readonly VisualOption[] = [
  { value: 'portrait', label: '沿用 3:4 竖版' },
  { value: 'square', label: '沿用 1:1 方版' },
  { value: 'landscape', label: '沿用 16:9 横版' },
]

export const REMAKE_SCOPE_OPTIONS: readonly VisualOption[] = [
  { value: 'subject', label: '只替换产品主体' },
  { value: 'copy', label: '只替换文案区域' },
  { value: 'full', label: '整体换稿（保留构图）' },
]

export const REMAKE_TONE_OPTIONS: readonly VisualOption[] = [
  { value: 'keep', label: '尽量保留原色调' },
  { value: 'brand', label: '换成品牌色调' },
  { value: 'light', label: '明亮清爽' },
]

export const DETAIL_STRUCTURES: readonly (VisualOption & { readonly roles: readonly string[] })[] = [
  {
    value: 'standard',
    label: '标准转化结构',
    description: '首屏主视觉 → 卖点分屏 → 使用场景 → 规格参数',
    roles: ['hero', 'selling', 'scene', 'spec'],
  },
  {
    value: 'selling',
    label: '卖点优先结构',
    description: '首屏主视觉 → 卖点分屏 → 信任背书 → 规格参数',
    roles: ['hero', 'selling', 'trust', 'spec'],
  },
  {
    value: 'compact',
    label: '精简两段结构',
    description: '首屏主视觉 → 规格参数',
    roles: ['hero', 'spec'],
  },
]

export const DETAIL_ROLE_OPTIONS: readonly VisualOption[] = [
  { value: 'hero', label: '首屏主视觉', description: '开场主画面与核心主张' },
  { value: 'selling', label: '卖点分屏', description: '逐条说明核心卖点' },
  { value: 'spec', label: '规格参数', description: '规格、成分或参数表' },
  { value: 'scene', label: '使用场景', description: '展示使用方式与场景' },
  { value: 'trust', label: '信任背书', description: '资质、口碑或服务承诺' },
  { value: 'custom', label: '自定义分屏', description: '按需要自由编排' },
]

export const DETAIL_TONE_OPTIONS: readonly VisualOption[] = [
  { value: 'clear', label: '清晰直述' },
  { value: 'warm', label: '温和亲切' },
  { value: 'sharp', label: '短促有力' },
]

export const MAX_REF_ENTRIES = 8
export const MAX_SCREENS = 12
export const MAX_VERSIONS = 10
export const MAX_TOPIC = 40
export const MAX_SUBTITLE = 60
export const MAX_BADGE = 12
export const MAX_PRODUCT_TEXT = 120
export const MAX_KEEP = 200
export const MAX_REPLACE = 400
export const MAX_KEEP_TEXT = 400
export const MAX_REF_NOTE = 80
export const MAX_EXTRA = 200
export const MAX_SCREEN_TITLE = 40
export const MAX_SCREEN_COPY = 400

export interface VisualRefEntry {
  readonly id: string
  readonly kind: 'material' | 'note'
  readonly materialId?: string
  readonly label: string
  readonly version?: string
}

export interface ProductImagesState {
  productRefId: string
  productText: string
  composition: string
  keepFeatures: string
  references: VisualRefEntry[]
  params: {
    ratio: string
    style: string
    extra: string
  }
}

export interface PostersState {
  templateId: string
  topic: string
  productRefId: string
  productText: string
  brandRefId: string
  params: {
    ratio: string
    visual: string
    hierarchy: string
    subtitle: string
    badge: string
    extra: string
  }
}

export interface PosterRemakeState {
  references: VisualRefEntry[]
  productImageRefId: string
  replaceText: string
  keepText: string
  params: {
    ratio: string
    scope: string
    tone: string
    extra: string
  }
}

export interface DetailScreen {
  id: string
  role: string
  title: string
  copy: string
  needsImage: boolean
}

export interface DetailState {
  productRefId: string
  productText: string
  structureId: string
  screens: DetailScreen[]
  params: {
    tone: string
    extra: string
  }
}

export interface VisualStateMap {
  'product-images': ProductImagesState
  posters: PostersState
  'poster-remake': PosterRemakeState
  'detail-page': DetailState
}

export type VisualState = VisualStateMap[VisualPageId]
export type VisualErrors = Record<string, string>

export interface VisualVersion<T> {
  readonly id: string
  readonly label: string
  readonly savedAt: number
  readonly state: T
}

export interface VisualStoredState<T> {
  readonly current: T
  readonly versions: readonly VisualVersion<T>[]
  readonly revision: number
}

export interface VisualHydration<T> {
  readonly session: VisualStoredState<T>
  readonly recovered: boolean
}

export interface CarriedMaterial {
  readonly key: string
  readonly role: string
  readonly materialId: string
  readonly label: string
  readonly version?: string
  readonly kind: 'reference' | 'product-image'
}

function cloneValue<T>(value: T): T {
  const clone = (globalThis as { structuredClone?: <U>(input: U) => U }).structuredClone
  if (typeof clone === 'function') return clone(value)
  return JSON.parse(JSON.stringify(value)) as T
}

export function cloneVisualValue<T>(value: T): T {
  return cloneValue(value)
}

export function visualValuesEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true
  if (typeof a !== typeof b || a === null || b === null || typeof a !== 'object') return false
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false
    return a.every((item, index) => visualValuesEqual(item, b[index]))
  }
  const left = a as Record<string, unknown>
  const right = b as Record<string, unknown>
  const keysA = Object.keys(left).filter((key) => left[key] !== undefined)
  const keysB = Object.keys(right).filter((key) => right[key] !== undefined)
  if (keysA.length !== keysB.length) return false
  return keysA.every(
    (key) => Object.prototype.hasOwnProperty.call(right, key) && visualValuesEqual(left[key], right[key]),
  )
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function textValue(value: unknown, fallback = '', max = 400): string {
  return typeof value === 'string' ? value.slice(0, max) : fallback
}

function choiceValue(value: unknown, options: readonly VisualOption[], fallback = ''): string {
  return typeof value === 'string' && options.some((option) => option.value === value) ? value : fallback
}

export function visualOptionLabel(options: readonly VisualOption[], value: string): string {
  return options.find((option) => option.value === value)?.label ?? ''
}

function productRefById(context: StudioContext | undefined, id: string): StudioReference | null {
  if (!id) return null
  return (context?.products ?? []).find((product) => product.id === id) ?? null
}

function validProductId(context: StudioContext | undefined, value: unknown): string {
  return typeof value === 'string' && productRefById(context, value) ? value : ''
}

function materialById(context: StudioContext | undefined, id: string): StudioReference | null {
  if (!id) return null
  return (context?.materials ?? []).find((material) => material.id === id) ?? null
}

function validMaterialId(context: StudioContext | undefined, value: unknown): string {
  return typeof value === 'string' && materialById(context, value) ? value : ''
}

/* ------------------------------ scope + memory store ------------------------------ */

export function visualScopeKey(pageId: VisualPageId, scope?: StudioScopeIdentity): string {
  return studioScopeKey(pageId, scope)
}

const visualDrafts = new Map<string, VisualStoredState<unknown>>()

export function readVisualDraft<T>(key: string): VisualStoredState<T> | null {
  const stored = visualDrafts.get(key)
  return stored ? cloneValue(stored as VisualStoredState<T>) : null
}

export function writeVisualDraft<T>(key: string, state: VisualStoredState<T>): void {
  visualDrafts.set(key, cloneValue(state))
}

export function clearVisualDraftMemory(): void {
  visualDrafts.clear()
}

/* ------------------------------ defaults + sanitize ------------------------------ */

function prefillProductState(context: StudioContext | undefined): { productRefId: string; productText: string } {
  const products = context?.products ?? []
  const prefillRef = typeof context?.prefill?.productRefId === 'string'
    && products.some((product) => product.id === context.prefill?.productRefId)
    ? context.prefill!.productRefId!
    : ''
  const defaultRef = typeof context?.defaultProductId === 'string'
    && products.some((product) => product.id === context.defaultProductId)
    ? context.defaultProductId
    : ''
  return {
    productRefId: prefillRef || defaultRef,
    productText: textValue(context?.prefill?.productText, '', MAX_PRODUCT_TEXT),
  }
}

function prefillParams(context: StudioContext | undefined): Record<string, string> {
  const raw = context?.prefill?.params
  return isRecord(raw) ? (raw as Record<string, string>) : {}
}

export function createDefaultProductImagesState(context?: StudioContext): ProductImagesState {
  const product = prefillProductState(context)
  const params = prefillParams(context)
  return {
    productRefId: product.productRefId,
    productText: product.productText,
    composition: choiceValue(context?.prefill?.goal, COMPOSITION_OPTIONS, ''),
    keepFeatures: textValue(params.keepFeatures, '', MAX_KEEP),
    references: [],
    params: {
      ratio: choiceValue(params.ratio, PRODUCT_IMAGE_RATIO_OPTIONS, 'square'),
      style: choiceValue(params.style, PRODUCT_IMAGE_STYLE_OPTIONS, 'clean'),
      extra: textValue(params.extra, '', MAX_EXTRA),
    },
  }
}

export function createDefaultPostersState(context?: StudioContext): PostersState {
  const product = prefillProductState(context)
  const params = prefillParams(context)
  return {
    templateId: choiceValue(params.template, POSTER_TEMPLATES, ''),
    topic: textValue(context?.prefill?.topic, '', MAX_TOPIC * 2),
    productRefId: product.productRefId,
    productText: product.productText,
    brandRefId: validMaterialId(context, params.brandRef),
    params: {
      ratio: choiceValue(params.ratio, POSTER_RATIO_OPTIONS, 'portrait'),
      visual: choiceValue(params.visual, POSTER_VISUAL_OPTIONS, 'product'),
      hierarchy: choiceValue(params.hierarchy, POSTER_HIERARCHY_OPTIONS, 'title'),
      subtitle: textValue(params.subtitle, '', MAX_SUBTITLE * 2),
      badge: textValue(params.badge, '', MAX_BADGE * 2),
      extra: textValue(params.extra, '', MAX_EXTRA),
    },
  }
}

export function createDefaultPosterRemakeState(context?: StudioContext): PosterRemakeState {
  const params = prefillParams(context)
  return {
    references: [],
    productImageRefId: validMaterialId(context, params.productImageRef),
    replaceText: textValue(context?.prefill?.topic, '', MAX_REPLACE),
    keepText: textValue(params.keepText, '', MAX_KEEP_TEXT),
    params: {
      ratio: choiceValue(params.ratio, REMAKE_RATIO_OPTIONS, 'portrait'),
      scope: choiceValue(params.scope, REMAKE_SCOPE_OPTIONS, 'subject'),
      tone: choiceValue(params.tone, REMAKE_TONE_OPTIONS, 'keep'),
      extra: textValue(params.extra, '', MAX_EXTRA),
    },
  }
}

export function createDefaultDetailState(context?: StudioContext): DetailState {
  const product = prefillProductState(context)
  const params = prefillParams(context)
  return {
    productRefId: product.productRefId,
    productText: product.productText,
    structureId: choiceValue(context?.prefill?.goal, DETAIL_STRUCTURES, 'standard'),
    screens: [],
    params: {
      tone: choiceValue(params.tone, DETAIL_TONE_OPTIONS, 'clear'),
      extra: textValue(params.extra, '', MAX_EXTRA),
    },
  }
}

function sanitizeReferences(
  raw: unknown,
  context: StudioContext | undefined,
  allowNotes: boolean,
): VisualRefEntry[] {
  if (!Array.isArray(raw)) return []
  const materials = context?.materials ?? []
  const result: VisualRefEntry[] = []
  const seenMaterials = new Set<string>()
  const seenNotes = new Set<string>()
  const usedIds = new Set<string>()
  let seq = 0
  for (const entry of raw) {
    if (result.length >= MAX_REF_ENTRIES) break
    if (!isRecord(entry)) continue
    seq += 1
    const rawId = typeof entry.id === 'string' && entry.id.trim() ? entry.id.trim().slice(0, 80) : ''
    let id = rawId || `ref-${seq}`
    let bump = 1
    while (usedIds.has(id)) {
      bump += 1
      id = `${rawId || `ref-${seq}`}-${bump}`
    }
    if (allowNotes && entry.kind === 'note') {
      const note = typeof entry.label === 'string' ? entry.label.trim().slice(0, MAX_REF_NOTE) : ''
      if (!note || seenNotes.has(note)) continue
      seenNotes.add(note)
      usedIds.add(id)
      result.push({ id, kind: 'note', label: note })
      continue
    }
    if (entry.kind !== undefined && entry.kind !== 'material') continue
    const materialId = typeof entry.materialId === 'string' ? entry.materialId : ''
    const material = materials.find((item) => item.id === materialId)
    if (!material || seenMaterials.has(materialId)) continue
    seenMaterials.add(materialId)
    usedIds.add(id)
    result.push({
      id,
      kind: 'material',
      materialId,
      label: material.label.slice(0, 120),
      ...(material.version ? { version: material.version.slice(0, 40) } : {}),
    })
  }
  return result
}

export function sanitizeProductImagesState(raw: unknown, context?: StudioContext): ProductImagesState {
  const base = createDefaultProductImagesState(context)
  if (!isRecord(raw)) return base
  const rawParams = isRecord(raw.params) ? raw.params : {}
  return {
    productRefId: validProductId(context, raw.productRefId),
    productText: textValue(raw.productText, base.productText, MAX_PRODUCT_TEXT),
    composition: choiceValue(raw.composition, COMPOSITION_OPTIONS, base.composition),
    keepFeatures: textValue(raw.keepFeatures, base.keepFeatures, MAX_KEEP),
    references: sanitizeReferences(raw.references, context, true),
    params: {
      ratio: choiceValue(rawParams.ratio, PRODUCT_IMAGE_RATIO_OPTIONS, base.params.ratio),
      style: choiceValue(rawParams.style, PRODUCT_IMAGE_STYLE_OPTIONS, base.params.style),
      extra: textValue(rawParams.extra, base.params.extra, MAX_EXTRA),
    },
  }
}

export function sanitizePostersState(raw: unknown, context?: StudioContext): PostersState {
  const base = createDefaultPostersState(context)
  if (!isRecord(raw)) return base
  const rawParams = isRecord(raw.params) ? raw.params : {}
  return {
    templateId: choiceValue(raw.templateId, POSTER_TEMPLATES, base.templateId),
    topic: textValue(raw.topic, base.topic, MAX_TOPIC * 2),
    productRefId: validProductId(context, raw.productRefId),
    productText: textValue(raw.productText, base.productText, MAX_PRODUCT_TEXT),
    brandRefId: validMaterialId(context, raw.brandRefId),
    params: {
      ratio: choiceValue(rawParams.ratio, POSTER_RATIO_OPTIONS, base.params.ratio),
      visual: choiceValue(rawParams.visual, POSTER_VISUAL_OPTIONS, base.params.visual),
      hierarchy: choiceValue(rawParams.hierarchy, POSTER_HIERARCHY_OPTIONS, base.params.hierarchy),
      subtitle: textValue(rawParams.subtitle, base.params.subtitle, MAX_SUBTITLE * 2),
      badge: textValue(rawParams.badge, base.params.badge, MAX_BADGE * 2),
      extra: textValue(rawParams.extra, base.params.extra, MAX_EXTRA),
    },
  }
}

export function sanitizePosterRemakeState(raw: unknown, context?: StudioContext): PosterRemakeState {
  const base = createDefaultPosterRemakeState(context)
  if (!isRecord(raw)) return base
  const rawParams = isRecord(raw.params) ? raw.params : {}
  return {
    references: sanitizeReferences(raw.references, context, false),
    productImageRefId: validMaterialId(context, raw.productImageRefId),
    replaceText: textValue(raw.replaceText, base.replaceText, MAX_REPLACE),
    keepText: textValue(raw.keepText, base.keepText, MAX_KEEP_TEXT),
    params: {
      ratio: choiceValue(rawParams.ratio, REMAKE_RATIO_OPTIONS, base.params.ratio),
      scope: choiceValue(rawParams.scope, REMAKE_SCOPE_OPTIONS, base.params.scope),
      tone: choiceValue(rawParams.tone, REMAKE_TONE_OPTIONS, base.params.tone),
      extra: textValue(rawParams.extra, base.params.extra, MAX_EXTRA),
    },
  }
}

function sanitizeScreens(raw: unknown): DetailScreen[] {
  if (!Array.isArray(raw)) return []
  const screens: DetailScreen[] = []
  const usedIds = new Set<string>()
  let seq = 0
  for (const entry of raw) {
    if (screens.length >= MAX_SCREENS) break
    if (!isRecord(entry)) continue
    seq += 1
    const rawId = typeof entry.id === 'string' && entry.id.trim() ? entry.id.trim().slice(0, 80) : ''
    let id = rawId || `screen-${seq}`
    let bump = 1
    while (usedIds.has(id)) {
      bump += 1
      id = `${rawId || `screen-${seq}`}-${bump}`
    }
    usedIds.add(id)
    screens.push({
      id,
      role: choiceValue(entry.role, DETAIL_ROLE_OPTIONS, 'custom'),
      title: textValue(entry.title, '', MAX_SCREEN_TITLE * 2),
      copy: textValue(entry.copy, '', MAX_SCREEN_COPY * 2),
      needsImage: typeof entry.needsImage === 'boolean' ? entry.needsImage : true,
    })
  }
  return screens
}

export function sanitizeDetailState(raw: unknown, context?: StudioContext): DetailState {
  const base = createDefaultDetailState(context)
  if (!isRecord(raw)) return base
  const rawParams = isRecord(raw.params) ? raw.params : {}
  return {
    productRefId: validProductId(context, raw.productRefId),
    productText: textValue(raw.productText, base.productText, MAX_PRODUCT_TEXT),
    structureId: choiceValue(raw.structureId, DETAIL_STRUCTURES, base.structureId),
    screens: sanitizeScreens(raw.screens),
    params: {
      tone: choiceValue(rawParams.tone, DETAIL_TONE_OPTIONS, base.params.tone),
      extra: textValue(rawParams.extra, base.params.extra, MAX_EXTRA),
    },
  }
}

export function sanitizeVisualState(
  pageId: VisualPageId,
  raw: unknown,
  context?: StudioContext,
): VisualState {
  switch (pageId) {
    case 'product-images':
      return sanitizeProductImagesState(raw, context)
    case 'posters':
      return sanitizePostersState(raw, context)
    case 'poster-remake':
      return sanitizePosterRemakeState(raw, context)
    case 'detail-page':
      return sanitizeDetailState(raw, context)
  }
}

export function hydrateVisualSession<T>(
  stored: VisualStoredState<unknown> | null | undefined,
  createDefault: (context?: StudioContext) => T,
  sanitize: (raw: unknown, context?: StudioContext) => T,
  context?: StudioContext,
): VisualHydration<T> {
  if (!isRecord(stored)) {
    return {
      session: { current: createDefault(context), versions: [], revision: 0 },
      recovered: false,
    }
  }
  const current = sanitize(stored.current, context)
  const recovered = stored.current != null && !visualValuesEqual(current, stored.current)
  const versions: VisualVersion<T>[] = []
  const seenIds = new Set<string>()
  const rawVersions = Array.isArray(stored.versions) ? stored.versions : []
  let index = 0
  for (const raw of rawVersions) {
    if (versions.length >= MAX_VERSIONS) break
    if (!isRecord(raw)) continue
    index += 1
    const label = typeof raw.label === 'string' && raw.label.trim()
      ? raw.label.trim().slice(0, 60)
      : `草稿 ${index}`
    const baseId = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim().slice(0, 80) : `vrestore-${index}`
    let id = baseId
    let bump = 1
    while (seenIds.has(id)) {
      bump += 1
      id = `${baseId}-${bump}`
    }
    seenIds.add(id)
    const savedAt = typeof raw.savedAt === 'number' && Number.isFinite(raw.savedAt) ? raw.savedAt : 0
    versions.push({ id, label, savedAt, state: sanitize(raw.state, context) })
  }
  const revision = typeof stored.revision === 'number' && Number.isFinite(stored.revision) && stored.revision >= 0
    ? Math.floor(stored.revision)
    : 0
  return { session: { current, versions, revision }, recovered }
}

export function nextVisualVersionNumber(versions: readonly { readonly label: string }[]): number {
  let highest = 0
  for (const version of versions) {
    const match = /^草稿\s+(\d+)$/.exec(version.label.trim())
    if (match) {
      const parsed = Number.parseInt(match[1], 10)
      if (Number.isFinite(parsed) && parsed > highest) highest = parsed
    }
  }
  return highest + 1
}

export function createVisualVersion<T>(state: T, number: number, now: number): VisualVersion<T> {
  return {
    id: `vdraft-${now.toString(36)}-${number}`,
    label: `草稿 ${number}`,
    savedAt: now,
    state: cloneValue(state),
  }
}

/* ------------------------------ validation ------------------------------ */

function productErrorFor(
  state: { productRefId: string; productText: string },
  context?: StudioContext,
): string | null {
  const hasRef = Boolean(validProductId(context, state.productRefId))
  if (!hasRef && !state.productText.trim()) {
    return '请选择产品或填写产品名称，再带到 AI 对话。'
  }
  if (state.productText.length > MAX_PRODUCT_TEXT) {
    return `产品名称请控制在 ${MAX_PRODUCT_TEXT} 字以内。`
  }
  return null
}

export function validateProductImages(state: ProductImagesState, context?: StudioContext): VisualErrors {
  const errors: VisualErrors = {}
  const productError = productErrorFor(state, context)
  if (productError) errors.product = productError
  if (!COMPOSITION_OPTIONS.some((option) => option.value === state.composition)) {
    errors.composition = '请选择要表现的局部或构图。'
  }
  if (state.keepFeatures.length > MAX_KEEP) {
    errors.keepFeatures = `保留特征请控制在 ${MAX_KEEP} 字以内。`
  }
  if (state.references.some((entry) => entry.kind === 'material' && !materialById(context, entry.materialId ?? ''))) {
    errors.references = '部分参考图引用已失效，请移除或重新选择。'
  }
  if (state.params.extra.length > MAX_EXTRA) {
    errors.extra = `额外要求请控制在 ${MAX_EXTRA} 字以内。`
  }
  return errors
}

export function validatePosters(state: PostersState, context?: StudioContext): VisualErrors {
  const errors: VisualErrors = {}
  if (!POSTER_TEMPLATES.some((option) => option.value === state.templateId)) {
    errors.template = '请先选择一个模板版式。'
  }
  if (!state.topic.trim()) {
    errors.topic = '请填写海报主题或主标题。'
  } else if (state.topic.length > MAX_TOPIC) {
    errors.topic = `主标题请控制在 ${MAX_TOPIC} 字以内。`
  }
  const productError = productErrorFor(state, context)
  if (productError) errors.product = productError
  if (state.brandRefId && !validMaterialId(context, state.brandRefId)) {
    errors.brandRef = '品牌素材引用已失效，请取消引用或重新选择。'
  }
  if (state.params.subtitle.length > MAX_SUBTITLE) {
    errors.subtitle = `副标题请控制在 ${MAX_SUBTITLE} 字以内。`
  }
  if (state.params.badge.length > MAX_BADGE) {
    errors.badge = `角标请控制在 ${MAX_BADGE} 字以内。`
  }
  if (state.params.extra.length > MAX_EXTRA) {
    errors.extra = `额外要求请控制在 ${MAX_EXTRA} 字以内。`
  }
  return errors
}

export function validatePosterRemake(state: PosterRemakeState, context?: StudioContext): VisualErrors {
  const errors: VisualErrors = {}
  const materials = context?.materials ?? []
  const invalidRef = state.references.some(
    (entry) => entry.kind !== 'material' || !materials.some((material) => material.id === entry.materialId),
  )
  if (invalidRef) {
    errors.reference = '参考图引用已失效或不可读取，请移除后重新选择；不会盲目生成。'
  } else if (state.references.length === 0) {
    errors.reference = '请先选择至少一张有权使用的参考图；无参考图不能复刻。'
  }
  if (state.productImageRefId && !materials.some((material) => material.id === state.productImageRefId)) {
    errors.productImage = '产品图引用已失效，请取消引用或重新选择。'
  }
  if (!state.replaceText.trim()) {
    errors.replace = '请填写要替换的内容，再带到 AI 对话。'
  } else if (state.replaceText.length > MAX_REPLACE) {
    errors.replace = `要替换的内容请控制在 ${MAX_REPLACE} 字以内。`
  }
  if (state.keepText.length > MAX_KEEP_TEXT) {
    errors.keepText = `要保留的内容请控制在 ${MAX_KEEP_TEXT} 字以内。`
  }
  if (state.params.extra.length > MAX_EXTRA) {
    errors.extra = `额外要求请控制在 ${MAX_EXTRA} 字以内。`
  }
  return errors
}

export function validateDetail(state: DetailState, context?: StudioContext): VisualErrors {
  const errors: VisualErrors = {}
  const productError = productErrorFor(state, context)
  if (productError) errors.product = productError
  if (state.screens.length === 0) {
    errors.screens = '请至少添加一个分屏，并填写分屏标题或文案。'
  }
  state.screens.forEach((screen, index) => {
    if (!screen.title.trim() && !screen.copy.trim()) {
      errors[`screen:${screen.id}`] = `第 ${index + 1} 屏请填写分屏标题或文案。`
    }
    if (screen.title.length > MAX_SCREEN_TITLE) {
      errors[`screen-title:${screen.id}`] = `第 ${index + 1} 屏标题请控制在 ${MAX_SCREEN_TITLE} 字以内。`
    }
    if (screen.copy.length > MAX_SCREEN_COPY) {
      errors[`screen-copy:${screen.id}`] = `第 ${index + 1} 屏文案请控制在 ${MAX_SCREEN_COPY} 字以内。`
    }
  })
  if (state.params.extra.length > MAX_EXTRA) {
    errors.extra = `补充要求请控制在 ${MAX_EXTRA} 字以内。`
  }
  return errors
}

/**
 * Validation for the explicit "only redo this screen" handoff. Other screens
 * are intentionally ignored so one unfinished screen does not block working
 * on a specific screen; the target screen still needs a title or copy.
 */
export function validateDetailScreenTarget(
  state: DetailState,
  targetScreenId: string,
  context?: StudioContext,
): VisualErrors {
  const errors: VisualErrors = {}
  const productError = productErrorFor(state, context)
  if (productError) errors.product = productError
  const index = state.screens.findIndex((screen) => screen.id === targetScreenId)
  if (index < 0) {
    errors.screens = '目标分屏不存在，请重新选择。'
    return errors
  }
  const screen = state.screens[index]
  if (!screen.title.trim() && !screen.copy.trim()) {
    errors[`screen:${screen.id}`] = `第 ${index + 1} 屏请填写分屏标题或文案后再单独带到对话。`
  }
  if (screen.title.length > MAX_SCREEN_TITLE) {
    errors[`screen-title:${screen.id}`] = `第 ${index + 1} 屏标题请控制在 ${MAX_SCREEN_TITLE} 字以内。`
  }
  if (screen.copy.length > MAX_SCREEN_COPY) {
    errors[`screen-copy:${screen.id}`] = `第 ${index + 1} 屏文案请控制在 ${MAX_SCREEN_COPY} 字以内。`
  }
  return errors
}

export function validateVisualState(
  pageId: VisualPageId,
  raw: unknown,
  context?: StudioContext,
): VisualErrors {
  switch (pageId) {
    case 'product-images':
      return validateProductImages(sanitizeProductImagesState(raw, context), context)
    case 'posters':
      return validatePosters(sanitizePostersState(raw, context), context)
    case 'poster-remake':
      return validatePosterRemake(sanitizePosterRemakeState(raw, context), context)
    case 'detail-page':
      return validateDetail(sanitizeDetailState(raw, context), context)
  }
}

export function firstVisualError(errors: VisualErrors): string | null {
  const keys = Object.keys(errors)
  return keys.length > 0 ? errors[keys[0]] : null
}

export function firstVisualErrorKey(errors: VisualErrors): string | null {
  const keys = Object.keys(errors)
  return keys.length > 0 ? keys[0] : null
}

/* ------------------------------ emptiness ------------------------------ */

export function isProductImagesEmpty(state: ProductImagesState): boolean {
  return (
    !state.productRefId &&
    !state.productText.trim() &&
    !state.composition &&
    !state.keepFeatures.trim() &&
    state.references.length === 0 &&
    !state.params.extra.trim()
  )
}

export function isPostersEmpty(state: PostersState): boolean {
  return (
    !state.templateId &&
    !state.topic.trim() &&
    !state.productRefId &&
    !state.productText.trim() &&
    !state.brandRefId &&
    !state.params.subtitle.trim() &&
    !state.params.badge.trim() &&
    !state.params.extra.trim()
  )
}

export function isPosterRemakeEmpty(state: PosterRemakeState): boolean {
  return (
    state.references.length === 0 &&
    !state.productImageRefId &&
    !state.replaceText.trim() &&
    !state.keepText.trim() &&
    !state.params.extra.trim()
  )
}

export function isDetailEmpty(state: DetailState): boolean {
  return (
    !state.productRefId &&
    !state.productText.trim() &&
    state.screens.length === 0 &&
    !state.params.extra.trim()
  )
}

export function isVisualStateEmpty(pageId: VisualPageId, state: unknown): boolean {
  switch (pageId) {
    case 'product-images':
      return isProductImagesEmpty(state as ProductImagesState)
    case 'posters':
      return isPostersEmpty(state as PostersState)
    case 'poster-remake':
      return isPosterRemakeEmpty(state as PosterRemakeState)
    case 'detail-page':
      return isDetailEmpty(state as DetailState)
  }
}

/* ------------------------------ descriptions + draft text ------------------------------ */

export function describeProduct(
  state: { productRefId: string; productText: string },
  context?: StudioContext,
): string {
  const ref = productRefById(context, state.productRefId)
  const refLabel = ref ? (ref.version ? `${ref.label}（${ref.version}）` : ref.label) : ''
  const extra = state.productText.trim()
  if (refLabel && extra) return `${refLabel}（补充：${extra}）`
  return refLabel || extra || '未填写'
}

function describeMaterial(ref: StudioReference): string {
  return ref.version ? `${ref.label}（${ref.version}）` : ref.label
}

function describeReferenceEntry(entry: VisualRefEntry, context?: StudioContext): string {
  if (entry.kind === 'note') {
    return `${entry.label}（本地手写说明，未上传，非官方附件）`
  }
  const material = materialById(context, entry.materialId ?? '')
  const label = material ? describeMaterial(material) : entry.label
  return `${label}（宿主素材引用 ID：${entry.materialId ?? ''}）`
}

function formatReferenceSummary(references: readonly VisualRefEntry[], context?: StudioContext): string {
  if (references.length === 0) return ''
  return references.map((entry, index) => `${index + 1}. ${describeReferenceEntry(entry, context)}`).join('；')
}

export function buildRemakeCarriedMaterials(
  state: PosterRemakeState,
  context?: StudioContext,
): CarriedMaterial[] {
  const materials = context?.materials ?? []
  const carried: CarriedMaterial[] = []
  const seen = new Set<string>()
  for (const entry of state.references) {
    if (entry.kind !== 'material' || !entry.materialId || seen.has(entry.materialId)) continue
    const material = materials.find((item) => item.id === entry.materialId)
    if (!material) continue
    seen.add(entry.materialId)
    carried.push({
      key: `ref-${entry.id}`,
      role: carried.length === 0 ? '参考海报图（主参考）' : '参考海报图（补充）',
      materialId: material.id,
      label: material.label,
      ...(material.version ? { version: material.version } : {}),
      kind: 'reference',
    })
  }
  const productImage = materials.find((item) => item.id === state.productImageRefId)
  if (productImage) {
    carried.push({
      key: 'product-image',
      role: '产品图引用',
      materialId: productImage.id,
      label: productImage.label,
      ...(productImage.version ? { version: productImage.version } : {}),
      kind: 'product-image',
    })
  }
  return carried
}

const DRAFT_IMAGE_STATUS =
  '图片执行：未连接真实生图（未调用模型、未上传素材、未生成图片，也没有附件回执）。'
const DRAFT_FOOTER =
  '以上是我在工作台创作页整理的本地需求草稿，未写入正式数据；请在官方对话中确认后再决定是否发送或生成。'

export function buildProductImagesDraftText(
  state: ProductImagesState,
  context?: StudioContext,
): string {
  const lines: string[] = ['【产品细节图 · 本地需求草稿（仅内存）】']
  lines.push(`产品：${describeProduct(state, context)}`)
  const composition = visualOptionLabel(COMPOSITION_OPTIONS, state.composition) || '未选择'
  lines.push(`要表现的局部 / 构图：${composition}`)
  lines.push(`必须保留的外观、标志、结构：${state.keepFeatures.trim() || '未填写'}`)
  if (state.references.length === 0) {
    lines.push('参考图清单：未添加（仅文字需求，不能作为指定产品复刻的输入）')
  } else {
    lines.push('参考图清单：')
    state.references.forEach((entry, index) => {
      lines.push(`  ${index + 1}. ${describeReferenceEntry(entry, context)}`)
    })
    if (!state.references.some((entry) => entry.kind === 'material')) {
      lines.push('参考图状态：仅有本地手写说明，没有可读取的授权参考素材；不能当作指定产品复刻输入。')
    }
  }
  lines.push('次要参数：')
  lines.push(`- 画幅：${visualOptionLabel(PRODUCT_IMAGE_RATIO_OPTIONS, state.params.ratio) || state.params.ratio}`)
  lines.push(`- 画面风格：${visualOptionLabel(PRODUCT_IMAGE_STYLE_OPTIONS, state.params.style) || state.params.style}`)
  if (state.params.extra.trim()) lines.push(`- 额外要求：${state.params.extra.trim()}`)
  lines.push(DRAFT_IMAGE_STATUS, DRAFT_FOOTER)
  return lines.join('\n')
}

export function buildPostersDraftText(state: PostersState, context?: StudioContext): string {
  const template = POSTER_TEMPLATES.find((item) => item.value === state.templateId)
  const templateLabel = template
    ? `${template.label}${template.description ? `（${template.description}）` : ''}`
    : '未选择'
  const brand = materialById(context, state.brandRefId)
  const lines: string[] = ['【模板海报 · 本地需求草稿（仅内存）】']
  lines.push(`模板版式：${templateLabel}`)
  lines.push('模板来源：本地文字版式说明（内置版式方法，无缩略图、无第三方模板文件）。')
  lines.push('模板说明：仅文字版式说明，不含模板缩略图或样张；不能用模板缩略图充当结果。')
  lines.push(`主标题：${state.topic.trim() || '未填写'}`)
  lines.push(`副标题：${state.params.subtitle.trim() || '未填写'}`)
  lines.push(`角标：${state.params.badge.trim() || '未填写'}`)
  lines.push(`产品：${describeProduct(state, context)}`)
  lines.push(`品牌素材引用：${brand ? `${describeMaterial(brand)}（引用 ID：${brand.id}）` : '未引用'}`)
  lines.push('次要参数：')
  lines.push(`- 尺寸：${visualOptionLabel(POSTER_RATIO_OPTIONS, state.params.ratio) || state.params.ratio}`)
  lines.push(`- 主视觉：${visualOptionLabel(POSTER_VISUAL_OPTIONS, state.params.visual) || state.params.visual}`)
  lines.push(`- 文案层级：${visualOptionLabel(POSTER_HIERARCHY_OPTIONS, state.params.hierarchy) || state.params.hierarchy}`)
  if (state.params.extra.trim()) lines.push(`- 额外要求：${state.params.extra.trim()}`)
  lines.push(DRAFT_IMAGE_STATUS, DRAFT_FOOTER)
  return lines.join('\n')
}

export function buildPosterRemakeDraftText(
  state: PosterRemakeState,
  context?: StudioContext,
): string {
  const lines: string[] = ['【海报复刻 · 本地需求草稿（仅内存）】']
  if (state.references.length === 0) {
    lines.push('参考海报图清单：未选择参考图（无图不能复刻，不会盲生成）')
  } else {
    lines.push('参考海报图清单：')
    state.references.forEach((entry, index) => {
      lines.push(`  ${index + 1}. ${describeReferenceEntry(entry, context)}`)
    })
  }
  const productImage = materialById(context, state.productImageRefId)
  lines.push(`产品图引用：${productImage ? `${describeMaterial(productImage)}（引用 ID：${productImage.id}）` : '未引用'}`)
  lines.push(`要替换的内容：${state.replaceText.trim() || '未填写'}`)
  lines.push(`要保留的内容：${state.keepText.trim() || '未填写'}`)
  const carried = buildRemakeCarriedMaterials(state, context)
  lines.push('提交前携带素材：')
  if (carried.length === 0) {
    lines.push('- （无）')
  } else {
    for (const item of carried) {
      lines.push(`- ${item.role}：${item.label}${item.version ? `（${item.version}）` : ''}（引用 ID：${item.materialId}）`)
    }
  }
  lines.push('次要参数：')
  lines.push(`- 尺寸：${visualOptionLabel(REMAKE_RATIO_OPTIONS, state.params.ratio) || state.params.ratio}`)
  lines.push(`- 调整范围：${visualOptionLabel(REMAKE_SCOPE_OPTIONS, state.params.scope) || state.params.scope}`)
  lines.push(`- 色调：${visualOptionLabel(REMAKE_TONE_OPTIONS, state.params.tone) || state.params.tone}`)
  if (state.params.extra.trim()) lines.push(`- 额外要求：${state.params.extra.trim()}`)
  lines.push(
    '图片执行：未连接真实生图（未调用模型、未上传参考图；参考图外发需在官方对话中由你授权确认，移除的引用不在上表内）。',
  )
  lines.push(DRAFT_FOOTER)
  return lines.join('\n')
}

export function buildDetailScreenDraftText(screen: DetailScreen, index: number): string {
  const role = visualOptionLabel(DETAIL_ROLE_OPTIONS, screen.role) || screen.role
  const lines: string[] = [`【电商详情页 · 第 ${index + 1} 屏】`]
  lines.push(`分屏角色：${role}`)
  lines.push(`标题：${screen.title.trim() || '未填写'}`)
  lines.push(`文案：${screen.copy.trim() || '未填写'}`)
  lines.push(
    screen.needsImage
      ? '配图需求：需要配图（未连接图片执行，无图片回执，文字草稿不代表整屏完成）'
      : '配图需求：不需要配图（仅文字草稿）',
  )
  return lines.join('\n')
}

export function buildDetailDraftText(state: DetailState, context?: StudioContext): string {
  const structure = DETAIL_STRUCTURES.find((item) => item.value === state.structureId)
  const structureLabel = structure
    ? `${structure.label}${structure.description ? `（${structure.description}）` : ''}`
    : state.structureId
  const lines: string[] = ['【电商详情页 · 本地需求草稿（仅内存）】']
  lines.push(`产品：${describeProduct(state, context)}`)
  lines.push(`详情结构：${structureLabel}`)
  lines.push('补充设置：')
  lines.push(`- 文案语气：${visualOptionLabel(DETAIL_TONE_OPTIONS, state.params.tone) || state.params.tone}`)
  if (state.params.extra.trim()) lines.push(`- 补充要求：${state.params.extra.trim()}`)
  lines.push(`分屏提纲（本地可编辑，共 ${state.screens.length} 屏）：`)
  if (state.screens.length === 0) {
    lines.push('（暂无分屏）')
  } else {
    state.screens.forEach((screen, index) => {
      const role = visualOptionLabel(DETAIL_ROLE_OPTIONS, screen.role) || screen.role
      lines.push(
        `${index + 1}. 第 ${index + 1} 屏 · 分屏角色：${role}`,
        `   标题：${screen.title.trim() || '未填写'}`,
        `   文案：${screen.copy.trim() || '未填写'}`,
        screen.needsImage
          ? '   配图需求：需要配图（未连接图片执行，无图片回执）'
          : '   配图需求：不需要配图（仅文字草稿）',
      )
    })
  }
  lines.push('说明：以上仅为本地可编辑结构草稿，非 AI 生成文案；每屏独立，文字草稿不代表整屏完成。')
  lines.push(DRAFT_IMAGE_STATUS, DRAFT_FOOTER)
  return lines.join('\n')
}

function buildDetailTargetDraftText(
  state: DetailState,
  screen: DetailScreen,
  index: number,
  context?: StudioContext,
): string {
  const role = visualOptionLabel(DETAIL_ROLE_OPTIONS, screen.role) || screen.role
  const lines: string[] = [`【电商详情页 · 仅重做第 ${index + 1} 屏（带到 AI 对话）】`]
  lines.push(`产品：${describeProduct(state, context)}`)
  lines.push(`分屏角色：${role}`)
  lines.push(`标题：${screen.title.trim() || '未填写'}`)
  lines.push(`文案：${screen.copy.trim() || '未填写'}`)
  lines.push(
    screen.needsImage
      ? '配图需求：需要配图（未连接图片执行，无图片回执）'
      : '配图需求：不需要配图（仅文字草稿）',
  )
  lines.push('说明：只针对这一屏；不要改动或覆盖其他已编辑分屏，其它屏不会随本次交接携带。')
  lines.push('状态：仅本地草稿，未生成文案或图片、无图片回执；文字草稿不代表整屏完成。')
  return lines.join('\n')
}

export function buildVisualDraftText(
  pageId: VisualPageId,
  state: VisualState,
  context?: StudioContext,
): string {
  switch (pageId) {
    case 'product-images':
      return buildProductImagesDraftText(state as ProductImagesState, context)
    case 'posters':
      return buildPostersDraftText(state as PostersState, context)
    case 'poster-remake':
      return buildPosterRemakeDraftText(state as PosterRemakeState, context)
    case 'detail-page':
      return buildDetailDraftText(state as DetailState, context)
  }
}

/* ------------------------------ handoff ------------------------------ */

function buildVisualForm(
  pageId: VisualPageId,
  state: VisualState,
  context?: StudioContext,
): StudioFormState {
  switch (pageId) {
    case 'product-images': {
      const s = state as ProductImagesState
      const compositionLabel = visualOptionLabel(COMPOSITION_OPTIONS, s.composition)
      const topic = [compositionLabel, s.keepFeatures.trim() ? `保留：${s.keepFeatures.trim()}` : '']
        .filter(Boolean)
        .join('；')
      return {
        topic,
        productRefId: validProductId(context, s.productRefId),
        productText: s.productText.trim(),
        personaRefId: '',
        personaText: '',
        goal: s.composition,
        platform: '',
        params: {
          ...s.params,
          composition: s.composition,
          keepFeatures: s.keepFeatures.trim(),
          references: formatReferenceSummary(s.references, context),
        },
      }
    }
    case 'posters': {
      const s = state as PostersState
      return {
        topic: s.topic.trim(),
        productRefId: validProductId(context, s.productRefId),
        productText: s.productText.trim(),
        personaRefId: '',
        personaText: '',
        goal: s.templateId,
        platform: '',
        params: {
          ...s.params,
          template: s.templateId,
          brandRef: validMaterialId(context, s.brandRefId),
        },
      }
    }
    case 'poster-remake': {
      const s = state as PosterRemakeState
      return {
        topic: s.replaceText.trim(),
        productRefId: '',
        productText: '',
        personaRefId: '',
        personaText: '',
        goal: s.params.scope,
        platform: '',
        params: {
          ...s.params,
          references: formatReferenceSummary(s.references, context),
          productImageRef: validMaterialId(context, s.productImageRefId),
          keepText: s.keepText.trim(),
        },
      }
    }
    case 'detail-page': {
      const s = state as DetailState
      const structureLabel = visualOptionLabel(DETAIL_STRUCTURES, s.structureId) || s.structureId
      return {
        topic: `详情页结构：${structureLabel}（${s.screens.length} 屏）`,
        productRefId: validProductId(context, s.productRefId),
        productText: s.productText.trim(),
        personaRefId: '',
        personaText: '',
        goal: s.structureId,
        platform: '',
        params: {
          ...s.params,
          structure: s.structureId,
          screenCount: String(s.screens.length),
        },
      }
    }
  }
}

export interface BuildVisualHandoffOptions<K extends VisualPageId = VisualPageId> {
  readonly pageId: K
  readonly state: VisualStateMap[K]
  readonly context?: StudioContext
  readonly scopeKey: string
  readonly revision: number
  readonly mode?: StudioHandoffMode
  readonly targetScreenId?: string
}

export function buildVisualHandoff<K extends VisualPageId>(
  options: BuildVisualHandoffOptions<K>,
): StudioHandoff {
  const { pageId, context, scopeKey, revision } = options
  const mode: StudioHandoffMode = options.mode ?? 'generate'
  const info = VISUAL_METHOD_INFO[pageId]
  const safeState = sanitizeVisualState(pageId, options.state, context) as VisualStateMap[K]
  let items: StudioHandoffItem[]
  let draftText: string
  let title = `${info.methodLabel} · 需求草稿`
  let targetItemId: string | null = null

  if (pageId === 'detail-page' && mode === 'rewrite') {
    const detail = safeState as DetailState
    const index = detail.screens.findIndex((screen) => screen.id === options.targetScreenId)
    if (index < 0) throw new Error('仅重做分屏交接缺少目标分屏')
    const screen = detail.screens[index]
    if (!screen.title.trim() && !screen.copy.trim()) {
      throw new Error('目标分屏没有可交接的标题或文案')
    }
    items = [{ id: screen.id, text: buildDetailScreenDraftText(screen, index) }]
    draftText = buildDetailTargetDraftText(detail, screen, index, context)
    title = `${info.methodLabel} · 仅第 ${index + 1} 屏`
    targetItemId = screen.id
  } else if (pageId === 'detail-page') {
    const detail = safeState as DetailState
    items = detail.screens.flatMap((screen, index) =>
      screen.title.trim() || screen.copy.trim()
        ? [{ id: screen.id, text: buildDetailScreenDraftText(screen, index) }]
        : [],
    )
    draftText = buildDetailDraftText(detail, context)
  } else {
    const fullText = buildVisualDraftText(pageId, safeState as VisualState, context)
    items = [{ id: 'visual-draft', text: fullText }]
    draftText = fullText
  }

  return {
    kind: 'no996-studio-handoff',
    pageId,
    presetId: info.presetId,
    methodId: info.methodId,
    mode,
    title,
    draftId: `studio:${scopeKey}`,
    version: revision,
    projectId: context?.projectId ?? null,
    spaceId: context?.spaceId ?? null,
    selectedItemIds: items.map((item) => item.id),
    targetItemId,
    form: buildVisualForm(pageId, safeState as VisualState, context),
    items,
    draftText,
  }
}
