/**
 * Pure page/image-text model for the Xiaohongshu studio: extends the shared
 * draft state with page captions, pagination text, reference library items,
 * normalization and summary labels. No React, DOM, host or storage access.
 */
import type { StudioContext } from '../../types.ts'
import { normalizeGeneratedList, normalizeXhsState, type XhsState } from './model.ts'
import { XHS_STRUCTURE_OPTIONS, XHS_TITLE_MAX } from './options.ts'

export type XhsPageStatus = 'idle' | 'running' | 'done' | 'failed'

export interface XhsImagePage {
  readonly caption: string
  readonly role: 'cover' | 'inner'
  readonly status: XhsPageStatus
  readonly error: string
  /** 图片完成后又改了图上文字（图片与文字不一致，需更换图片）。 */
  readonly dirty: boolean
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
  readonly suggestions: readonly string[]
  readonly referenceLibrary: readonly XhsRefItem[]
}

function emptyPage(caption: string, role: 'cover' | 'inner'): XhsImagePage {
  return {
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

/** 按封面 + 内页顺序从标题与正文切出逐页图上文字（纯函数，无图片即不算完成）。 */
export function buildXhsPages(title: string, content: string, imageCount: number): XhsImagePage[] {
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
  const pages: XhsImagePage[] = [emptyPage(coverCaption, 'cover')]
  const innerCount = count - 1
  for (let index = 0; index < innerCount; index += 1) {
    const fromParagraph = paragraphs[index + 1] ?? paragraphs[index] ?? ''
    const fromSentences = sentences.slice(index * 2, index * 2 + 2).join('')
    const caption = (fromSentences || fromParagraph || coverCaption).slice(0, 160)
    pages.push(emptyPage(caption, 'inner'))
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

export function normalizePages(raw: unknown): XhsImagePage[] {
  if (!Array.isArray(raw)) return []
  const pages: XhsImagePage[] = []
  for (const item of raw.slice(0, 9)) {
    if (!item || typeof item !== 'object') continue
    const record = item as Record<string, unknown>
    const text = (value: unknown, max: number): string => (typeof value === 'string' ? value.slice(0, max) : '')
    const statusRaw = record.status
    pages.push({
      caption: text(record.caption, 500),
      role: record.role === 'cover' ? 'cover' : 'inner',
      status: statusRaw === 'done' || statusRaw === 'failed' ? statusRaw : 'idle',
      error: text(record.error, 300),
      dirty: Boolean(record.dirty),
      attachmentId: text(record.attachmentId, 80),
      sessionId: text(record.sessionId, 160),
      mediaType: text(record.mediaType, 40),
      bytes: Number.isFinite(Number(record.bytes)) ? Number(record.bytes) : 0,
      width: Number.isFinite(Number(record.width)) ? Number(record.width) : 0,
      height: Number.isFinite(Number(record.height)) ? Number(record.height) : 0,
    })
  }
  return pages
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
  return {
    ...base,
    mode: 'image_text',
    title: base.title.slice(0, XHS_TITLE_MAX),
    pages: normalizePages(value.pages),
    structure,
    breakdownBlocks: normalizeGeneratedList(value.breakdownBlocks, 5, 1000),
    suggestions: normalizeGeneratedList(value.suggestions, 3, 800),
    referenceLibrary: normalizeLibrary(value.referenceLibrary),
  }
}

export function xhsExtSummary(data: XhsExtendedState): string {
  const done = data.pages.filter((page) => page.status === 'done' && page.attachmentId).length
  return `图文笔记 · ${data.pages.length} 页图片（${done}/${data.pages.length} 页已核验） · ${data.content.trim().length} 字`
}
