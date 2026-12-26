/**
 * Pure「指哪改」draft for the editable AI-organize note in the extension page.
 *
 * Carries only a bounded excerpt and selection scope as a rewrite hint.
 * It never changes the note, material references, history or run state, and
 * never triggers capture, upload, publishing or sending.
 */

export const EXTENSION_ORGANIZED_TARGET_EXCERPT_MAX = 600

export type ExtensionOrganizedTargetMode = 'selection' | 'whole'

export interface ExtensionOrganizedTarget {
  readonly excerpt: string
  readonly mode: ExtensionOrganizedTargetMode
}

export interface ExtensionOrganizedTargetOutcome {
  readonly ok: boolean
  readonly message: string
}

export type ExtensionOrganizedTargetHandler = (
  target: ExtensionOrganizedTarget,
) => Promise<ExtensionOrganizedTargetOutcome>

export interface ExtensionOrganizedTargetExcerpt {
  readonly text: string
  readonly truncated: boolean
}

/** Normalize the full editable note without truncating it. */
export function normalizeExtensionOrganizedTargetValue(raw: unknown): string {
  return typeof raw === 'string'
    ? raw
      .replace(/\r\n?/g, '\n')
      .replace(/\u0000/g, '')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
    : ''
}

export function normalizeExtensionOrganizedTargetExcerpt(raw: unknown): ExtensionOrganizedTargetExcerpt {
  const cleaned = normalizeExtensionOrganizedTargetValue(raw)
  const chars = [...cleaned]
  if (chars.length <= EXTENSION_ORGANIZED_TARGET_EXCERPT_MAX) {
    return { text: cleaned, truncated: false }
  }
  return {
    text: `${chars.slice(0, EXTENSION_ORGANIZED_TARGET_EXCERPT_MAX).join('')}…`,
    truncated: true,
  }
}

/** Read only a valid forward textarea selection; invalid offsets fail closed. */
export function readExtensionOrganizedSelection(value: string, start: number, end: number): string {
  if (typeof value !== 'string') return ''
  if (!Number.isInteger(start) || !Number.isInteger(end)) return ''
  if (start < 0 || end <= start || end > value.length) return ''
  return value.slice(start, end).trim()
}

export function buildExtensionOrganizedTargetDraftText(target: ExtensionOrganizedTarget): string {
  const scope = target.mode === 'selection' ? '选段' : '整段'
  const normalized = normalizeExtensionOrganizedTargetExcerpt(target.excerpt)
  return [
    `〔指哪改｜采集与素材 · 素材库 · AI 素材整理｜${scope}〕`,
    '说明：只修改这段整理文字；不自动采集、抓取、上传或发布，不改已勾选素材引用、AI 运行状态或历史版本，也不自动发送。',
    `原文${normalized.truncated ? '（节选）' : ''}：${normalized.text || '（无正文）'}`,
    '请只修改这里：',
  ].join('\n')
}
