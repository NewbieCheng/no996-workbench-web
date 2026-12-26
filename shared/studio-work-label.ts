/**
 * Readable work and conversation labels shared by the Studio history UI and
 * Host history projections. Display text never participates in identity or
 * authorization; callers must keep stable IDs separate from this module.
 */

export const STUDIO_WORK_TITLE_MAX = 32
export const STUDIO_PAGE_LABEL_MAX = 24
export const STUDIO_WORK_SEQUENCE_MAX = 999_999

export interface StudioWorkLabelInput {
  /** Human-readable page name, for example「营销海报」. */
  readonly pageLabel: string
  /** User-facing work title. Never a session, document or file identifier. */
  readonly title?: string | null
  /** Stable project-scoped ordinal supplied by a trusted projection. */
  readonly sequence?: number | null
}

export interface StudioConversationLabelInput extends StudioWorkLabelInput {
  /** True when the conversation is an executor rather than the work's main chat. */
  readonly execution?: boolean
  /** True when the conversation belongs to a team task's root supervisor. */
  readonly taskRoot?: boolean
}

export interface StudioConversationDisplay {
  readonly role: 'main' | 'execution' | 'task-root'
  readonly label: string
}

const CONTROL_OR_SPACE = /[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff\s]+/gu
const EDGE_PUNCTUATION = /^[\s·•,，。；;:：\-—_/\\]+|[\s·•,，。；;:：\-—_/\\]+$/gu

function singleLine(value: unknown, max: number): string {
  if (typeof value !== 'string') return ''
  const text = value
    .normalize('NFC')
    .replace(CONTROL_OR_SPACE, ' ')
    .replace(EDGE_PUNCTUATION, '')
    .trim()
  if (!text) return ''
  const chars = [...text]
  return chars.length > max ? `${chars.slice(0, max - 1).join('')}…` : text
}

/** Sanitize a title without inventing an identifier or a project sequence. */
export function studioWorkTitle(title: unknown): string {
  return singleLine(title, STUDIO_WORK_TITLE_MAX) || '未命名作品'
}

/** Sanitize a page label for compact work labels; falls back to a generic label. */
export function studioPageLabel(label: unknown): string {
  return singleLine(label, STUDIO_PAGE_LABEL_MAX) || '创作'
}

/** `页面短名 · 作品短题 · 001`; omit the sequence when no trusted ordinal exists. */
export function studioWorkDisplayName(input: StudioWorkLabelInput): string {
  const parts = [studioPageLabel(input?.pageLabel), studioWorkTitle(input?.title)]
  const sequence = input?.sequence
  if (typeof sequence === 'number' && Number.isSafeInteger(sequence)
    && sequence >= 1 && sequence <= STUDIO_WORK_SEQUENCE_MAX) {
    parts.push(String(sequence).padStart(3, '0'))
  }
  return parts.join(' · ')
}

/**
 * Name one conversation role without binding by title. The UI still opens the
 * conversation by its verified session ID supplied separately by the caller.
 */
export function studioConversationDisplayName(input: StudioConversationLabelInput): StudioConversationDisplay {
  const role = input?.taskRoot ? 'task-root' : input?.execution ? 'execution' : 'main'
  const base = studioWorkDisplayName(input)
  const suffix = role === 'execution' ? '执行对话' : role === 'task-root' ? '总控对话' : '主对话'
  return { role, label: `${base} · ${suffix}` }
}

/** True when a value can be shown as a saved work title instead of an empty placeholder. */
export function hasDisplayTitle(title: unknown): boolean {
  return typeof title === 'string' && singleLine(title, STUDIO_WORK_TITLE_MAX).length > 0
}
