/**
 * Pure page/image-text model for the Xiaohongshu studio: extends the shared
 * draft state with stable page IDs, page captions, per-page verified image
 * evidence, stable suggestion/breakdown item IDs, reference draft items,
 * normalization and summary labels. No React, DOM, host or storage access.
 */
import type { StudioContext } from '../../types.ts'
import { normalizeGeneratedList, normalizeXhsState, type XhsState } from './model.ts'
import { XHS_STRUCTURE_OPTIONS, XHS_TITLE_MAX } from './options.ts'

export type XhsPageStatus = 'idle' | 'running' | 'done' | 'failed'

export interface XhsImagePage {
  /** Stable page identity persisted with the draft (never derived from order). */
  readonly id: string
  readonly caption: string
  readonly role: 'cover' | 'inner'
  readonly status: XhsPageStatus
  readonly error: string
  /** 图片完成后又改了图上文字（图片与文字不一致，需更换图片）。 */
  readonly dirty: boolean
  /** Verified official attachment id (`sha256:<64 hex>`); empty until verified. */
  readonly attachmentId: string
  readonly sessionId: string
  readonly mediaType: string
  readonly bytes: number
  readonly width: number
  readonly height: number
}

export interface XhsRefItem {
  readonly id: string
  readonly title: string
  readonly text: string
  readonly savedAt: number
}

export interface XhsExtendedState extends XhsState {
  readonly pages: readonly XhsImagePage[]
  readonly structure: string
  readonly breakdownBlocks: readonly string[]
  /** Stable IDs parallel to breakdownBlocks; persisted for item targets. */
  readonly breakdownBlockIds: readonly string[]
  readonly suggestions: readonly string[]
  /** Stable IDs parallel to suggestions; persisted for item targets. */
  readonly suggestionIds: readonly string[]
  /** Local reference drafts kept only inside this page draft, not a library. */
  readonly referenceLibrary: readonly XhsRefItem[]
}

export const XHS_PAGE_ID_PREFIX = 'xhs-page'
export const XHS_SUGGESTION_ID_PREFIX = 'xhs-suggestion'
export const XHS_BREAKDOWN_ID_PREFIX = 'xhs-breakdown'
export const XHS_MAX_VERIFIED_IMAGE_BYTES = 48 * 1024 * 1024
export const XHS_VERIFIED_IMAGE_MEDIA_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'] as const
const XHS_ATTACHMENT_ID_RE = /^sha256:[0-9a-f]{64}$/

function cleanId(raw: unknown, max = 80): string {
  if (typeof raw !== 'string') return ''
  return raw
    .trim()
    .replace(/[^A-Za-z0-9._:-]/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, max)
}

/** Check only the durable attachment fields that prove a verified official image. */
export function isVerifiedXhsImageRef(input: {
  readonly attachmentId: string
  readonly sessionId: string
  readonly mediaType: string
  readonly bytes: number
  readonly width: number
  readonly height: number
}): boolean {
  return XHS_ATTACHMENT_ID_RE.test(input.attachmentId)
    && input.sessionId.trim().length > 0
    && input.sessionId.length <= 160
    && (XHS_VERIFIED_IMAGE_MEDIA_TYPES as readonly string[]).includes(input.mediaType)
    && Number.isSafeInteger(input.bytes)
    && input.bytes > 0
    && input.bytes <= XHS_MAX_VERIFIED_IMAGE_BYTES
    && Number.isSafeInteger(input.width)
    && input.width > 0
    && Number.isSafeInteger(input.height)
    && input.height > 0
}

/**
 * True only when this page carries a done status and a complete, digest-shaped
 * verified attachment reference. Pending/failed/idle pages are never complete.
 */
export function isVerifiedXhsPageImage(page: XhsImagePage): boolean {
  return page.status === 'done' && isVerifiedXhsImageRef(page)
}

function emptyPage(id: string, caption: string, role: 'cover' | 'inner'): XhsImagePage {
  return {
    id,
    caption,
    role,
    status: 'idle',
    error: '',
    dirty: false,
    attachmentId: '',
    sessionId: '',
    mediaType: '',
    bytes: 0,
    width: 0,
    height: 0,
  }
}

function uniqueItemId(prefix: string, nextValue: () => number, used: Set<string>): string {
  for (;;) {
    const id = `${prefix}-${nextValue()}`
    if (!used.has(id)) {
      used.add(id)
      return id
    }
  }
}

/** Normalize persisted item IDs (parallel to texts); legacy drafts get stable IDs. */
export function normalizeXhsItemIds(
  raw: unknown,
  count: number,
  prefix: string,
  reservedIds: readonly string[] = [],
): string[] {
  const limit = Math.max(0, Math.floor(count))
  const rawIds = Array.isArray(raw) ? raw : []
  const used = new Set(reservedIds)
  const ids: string[] = []
  let counter = 0
  const next = (): number => {
    counter += 1
    return counter
  }
  for (let index = 0; index < limit; index += 1) {
    const candidate = cleanId(rawIds[index], 80)
    if (candidate && !used.has(candidate)) {
      used.add(candidate)
      ids.push(candidate)
    } else {
      ids.push(uniqueItemId(prefix, next, used))
    }
  }
  return ids
}

/** Allocate fresh stable IDs for a wholesale replacement (e.g. AI candidates). */
export function freshXhsItemIds(
  prefix: string,
  count: number,
  existingIds: readonly string[] = [],
): string[] {
  const used = new Set(existingIds)
  let nextSuffix = 1
  for (const id of existingIds) {
    if (!id.startsWith(`${prefix}-`)) continue
    const suffix = Number(id.slice(prefix.length + 1))
    if (Number.isSafeInteger(suffix) && suffix > 0) nextSuffix = Math.max(nextSuffix, suffix + 1)
  }
  const ids: string[] = []
  for (let index = 0; index < Math.max(0, Math.floor(count)); index += 1) {
    const id = uniqueItemId(prefix, () => {
      const value = nextSuffix
      nextSuffix += 1
      return value
    }, used)
    ids.push(id)
  }
  return ids
}

/**
 * 按封面 + 内页顺序从标题与正文切出逐页图上文字（纯函数，无图片即不算完成）。
 * `previousPages` preserves stable page IDs across rebuilds/reorders when present.
 */
export function buildXhsPages(
  title: string,
  content: string,
  imageCount: number,
  previousPages: readonly XhsImagePage[] = [],
): XhsImagePage[] {
  const count = Math.min(9, Math.max(1, Math.round(Number.isFinite(imageCount) ? imageCount : 4)))
  const paragraphs = content
    .split(/\n{2,}/)
    .map((part) => part.replace(/^#{1,6}\s*/, '').trim())
    .filter(Boolean)
  const sentences = content
    .replace(/^#{1,6}\s*/gm, '')
    .split(/(?<=[。！？.!?])\s*/)
    .map((part) => part.trim())
    .filter((part) => part.length > 4)
  const coverCaption = (title.trim() || paragraphs[0] || sentences[0] || '小红书笔记').slice(0, 120)
  const usedIds = new Set<string>()
  const nextPageId = (index: number): string => {
    const previousId = cleanId(previousPages[index]?.id, 80)
    if (previousId && !usedIds.has(previousId)) {
      usedIds.add(previousId)
      return previousId
    }
    let suffix = index + 1
    while (usedIds.has(`${XHS_PAGE_ID_PREFIX}-${suffix}`)) suffix += 1
    const id = `${XHS_PAGE_ID_PREFIX}-${suffix}`
    usedIds.add(id)
    return id
  }
  const pages: XhsImagePage[] = [emptyPage(nextPageId(0), coverCaption, 'cover')]
  const innerCount = count - 1
  for (let index = 0; index < innerCount; index += 1) {
    const fromParagraph = paragraphs[index + 1] ?? paragraphs[index] ?? ''
    const fromSentences = sentences.slice(index * 2, index * 2 + 2).join('')
    const caption = (fromSentences || fromParagraph || coverCaption).slice(0, 160)
    pages.push(emptyPage(nextPageId(index + 1), caption, 'inner'))
  }
  return pages
}

export function xhsImagePrompt(
  page: XhsImagePage,
  index: number,
  total: number,
  topic: string,
  title: string,
  productText: string,
): string {
  const subject = topic.trim() || title.trim() || '小红书笔记'
  const product = productText.trim() ? `产品信息（仅作画面参考，不得虚构产品外观细节）：${productText.trim().slice(0, 200)}。` : ''
  return [
    `小红书笔记第 ${index + 1}/${total} 页，${page.role === 'cover' ? '封面图' : '内页图'}，竖版 3:4 构图。`,
    `主题：${subject.slice(0, 200)}。`,
    `本页要表达：${page.caption.trim().slice(0, 200)}。`,
    product,
    '画面简洁清晰、主体突出，为图上文字留出干净区域；不要添加无关文字、水印、价格、销量或品牌标识，不要虚构实拍证据。',
  ].filter(Boolean).join('')
}

/**
 * Normalize persisted pages. Legacy drafts without IDs receive deterministic
 * persisted IDs; a claimed `done` page is only kept when its attachment fields
 * prove a verified official receipt, otherwise it is downgraded truthfully.
 */
export function normalizePages(raw: unknown): XhsImagePage[] {
  if (!Array.isArray(raw)) return []
  const pages: XhsImagePage[] = []
  const usedIds = new Set<string>()
  for (const item of raw.slice(0, 9)) {
    if (!item || typeof item !== 'object') continue
    const record = item as Record<string, unknown>
    const text = (value: unknown, max: number): string => (typeof value === 'string' ? value.slice(0, max) : '')
    const rawId = cleanId(record.id, 80)
    let id = rawId
    if (!id || usedIds.has(id)) {
      let suffix = pages.length + 1
      while (usedIds.has(`${XHS_PAGE_ID_PREFIX}-${suffix}`)) suffix += 1
      id = `${XHS_PAGE_ID_PREFIX}-${suffix}`
    }
    usedIds.add(id)
    const rawStatus = record.status
    const claimedDone = rawStatus === 'done'
    const claimedFailed = rawStatus === 'failed'
    const num = (value: unknown): number => {
      const parsed = Number(value)
      return Number.isFinite(parsed) ? parsed : 0
    }
    const mediaTypeRaw = text(record.mediaType, 40).toLowerCase()
    const mediaType = (XHS_VERIFIED_IMAGE_MEDIA_TYPES as readonly string[]).includes(mediaTypeRaw) ? mediaTypeRaw : ''
    const base: XhsImagePage = {
      id,
      caption: text(record.caption, 500),
      role: record.role === 'cover' ? 'cover' : 'inner',
      status: 'idle',
      error: '',
      dirty: Boolean(record.dirty),
      attachmentId: text(record.attachmentId, 80).trim(),
      sessionId: text(record.sessionId, 160).trim(),
      mediaType,
      bytes: num(record.bytes),
      width: num(record.width),
      height: num(record.height),
    }
    if (claimedDone && isVerifiedXhsImageRef(base)) {
      pages.push({ ...base, status: 'done', error: '' })
      continue
    }
    if (claimedDone || claimedFailed) {
      pages.push({
        ...base,
        status: 'failed',
        error: text(record.error, 300).trim()
          || (claimedDone
            ? '图片附件凭据不完整，不能视为已完成；请重新生成本页。'
            : '本页图片生成未完成，请重试本页。'),
        dirty: false,
        attachmentId: '',
        sessionId: '',
        mediaType: '',
        bytes: 0,
        width: 0,
        height: 0,
      })
      continue
    }
    // idle / running / unknown: an interrupted run is not done after reload.
    pages.push({
      ...base,
      status: 'idle',
      error: '',
      dirty: false,
      attachmentId: '',
      sessionId: '',
      mediaType: '',
      bytes: 0,
      width: 0,
      height: 0,
    })
  }
  return pages
}

/** Immutable page patch keyed by stable page ID. */
export function updateXhsPageInState(
  state: XhsExtendedState,
  pageId: string,
  patch: Partial<XhsImagePage>,
): XhsExtendedState {
  if (!pageId || !state.pages.some((page) => page.id === pageId)) return state
  return {
    ...state,
    pages: state.pages.map((page) => (page.id === pageId ? { ...page, ...patch, id: page.id } : page)),
  }
}

export interface XhsVerifiedImageFields {
  readonly attachmentId: string
  readonly sessionId: string
  readonly mediaType: string
  readonly bytes: number
  readonly width: number
  readonly height: number
}

/**
 * Build the truthful page patch for a verified official image result. Returns
 * null for any incomplete/unverified attachment reference. `dirty` marks that
 * the caption was edited while the image request was in flight.
 */
export function verifiedXhsImagePatch(
  page: XhsImagePage,
  fields: XhsVerifiedImageFields,
  baselineCaption: string,
): Partial<XhsImagePage> | null {
  if (!isVerifiedXhsImageRef(fields)) return null
  return {
    status: 'done',
    error: '',
    dirty: page.caption !== baselineCaption,
    attachmentId: fields.attachmentId,
    sessionId: fields.sessionId,
    mediaType: fields.mediaType,
    bytes: fields.bytes,
    width: fields.width,
    height: fields.height,
  }
}

export function normalizeLibrary(raw: unknown): XhsRefItem[] {
  if (!Array.isArray(raw)) return []
  const items: XhsRefItem[] = []
  for (const item of raw.slice(0, 20)) {
    if (!item || typeof item !== 'object') continue
    const record = item as Record<string, unknown>
    const text = typeof record.text === 'string' ? record.text.slice(0, 12000) : ''
    if (!text) continue
    items.push({
      id: typeof record.id === 'string' && record.id ? record.id.slice(0, 80) : `ref-${items.length + 1}`,
      title: typeof record.title === 'string' ? record.title.slice(0, 120) : text.split('\n')[0]?.slice(0, 120) ?? '参考笔记',
      text,
      savedAt: Number.isFinite(Number(record.savedAt)) ? Number(record.savedAt) : 0,
    })
  }
  return items
}

/**
 * Old drafts (long-article mode / outline-only) load as plain图文 drafts:
 * mode is forced to image_text, title re-capped to 40, and stored outline /
 * angle fields are dropped from the page (shared model fields stay readable
 * for history compatibility but are no longer rendered).
 */
export function normalizeXhsExtendedState(raw: unknown, context?: StudioContext): XhsExtendedState {
  const base = normalizeXhsState(raw, context)
  const value = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {}
  const structure = typeof value.structure === 'string'
    && XHS_STRUCTURE_OPTIONS.some((option) => option.value === value.structure)
    ? value.structure
    : ''
  const breakdownBlocks = normalizeGeneratedList(value.breakdownBlocks, 5, 1000)
  const suggestions = normalizeGeneratedList(value.suggestions, 3, 800)
  const breakdownBlockIds = normalizeXhsItemIds(
    value.breakdownBlockIds,
    breakdownBlocks.length,
    XHS_BREAKDOWN_ID_PREFIX,
  )
  const suggestionIds = normalizeXhsItemIds(
    value.suggestionIds,
    suggestions.length,
    XHS_SUGGESTION_ID_PREFIX,
  )
  return {
    ...base,
    mode: 'image_text',
    title: base.title.slice(0, XHS_TITLE_MAX),
    pages: normalizePages(value.pages),
    structure,
    breakdownBlocks,
    breakdownBlockIds,
    suggestions,
    suggestionIds,
    referenceLibrary: normalizeLibrary(value.referenceLibrary),
  }
}

export function xhsExtSummary(data: XhsExtendedState): string {
  const done = data.pages.filter(isVerifiedXhsPageImage).length
  return `图文笔记 · ${data.pages.length} 页图片（${done}/${data.pages.length} 页已核验） · ${data.content.trim().length} 字`
}
