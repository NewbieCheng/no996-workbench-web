/**
 * Pure「指哪改」text composition for the generated copy result.
 *
 * Only a bounded excerpt and readable platform/style labels leave the page.
 * No upload, rewrite, save or send is implied or performed here.
 */

export const COPY_TARGET_EXCERPT_MAX = 320

export interface CopyTargetExcerpt {
  readonly text: string
  readonly truncated: boolean
}

export interface CopyTargetDraftInput {
  readonly platformLabel: string
  readonly styleLabel: string
  readonly excerpt: string
  readonly mode: 'selection' | 'whole'
}

/** Normalize copy source for membership checks without applying the display limit. */
export function normalizeCopyTargetSource(raw: unknown): string {
  return typeof raw === 'string'
    ? raw.replace(/\r\n?/g, '\n').replace(/\u0000/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
    : ''
}

export function normalizeCopyTargetExcerpt(raw: unknown): CopyTargetExcerpt {
  const cleaned = normalizeCopyTargetSource(raw)
  const chars = [...cleaned]
  if (chars.length <= COPY_TARGET_EXCERPT_MAX) return { text: cleaned, truncated: false }
  return { text: `${chars.slice(0, COPY_TARGET_EXCERPT_MAX).join('')}…`, truncated: true }
}

export function buildCopyTargetDraftText(input: CopyTargetDraftInput): string {
  const platform = input.platformLabel.replace(/\s+/g, ' ').trim().slice(0, 24) || '文案平台'
  const style = input.styleLabel.replace(/\s+/g, ' ').trim().slice(0, 24) || '当前风格'
  const scope = input.mode === 'selection' ? '选段' : '整版'
  const normalized = normalizeCopyTargetExcerpt(input.excerpt)
  const excerpt = normalized.text || '（无文案）'
  const originalLabel = normalized.truncated ? '原文（节选）：' : '原文：'
  return [
    `〔指哪改｜爆款文案 · ${platform}｜${style}｜${scope}〕`,
    `${originalLabel}${excerpt}`,
    '请只修改这里：',
  ].join('\n')
}
