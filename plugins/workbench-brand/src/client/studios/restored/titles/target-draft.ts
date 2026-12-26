/**
 * Pure「指哪改」text composition for one generated/manual title.
 * Carries a bounded excerpt and readable position only; never sends or saves.
 */

export const TITLES_TARGET_EXCERPT_MAX = 120

export interface TitlesTargetExcerpt {
  readonly text: string
  readonly truncated: boolean
}

export interface TitlesTargetDraftInput {
  readonly platformLabel: string
  readonly positionLabel: string
  readonly excerpt: string
  readonly mode: 'selection' | 'whole'
}

/** Normalize a title selection for membership checks without applying the display limit. */
export function normalizeTitlesTargetSource(raw: unknown): string {
  const cleaned = typeof raw === 'string'
    ? raw.replace(/\r\n?/g, '\n').replace(/\u0000/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
    : ''
  return cleaned.replace(/\s*\n+\s*/g, ' ')
}

export function normalizeTitlesTargetExcerpt(raw: unknown): TitlesTargetExcerpt {
  const clean = normalizeTitlesTargetSource(raw)
  const chars = [...clean]
  if (chars.length <= TITLES_TARGET_EXCERPT_MAX) return { text: clean, truncated: false }
  return { text: `${chars.slice(0, TITLES_TARGET_EXCERPT_MAX).join('')}…`, truncated: true }
}

export function buildTitlesTargetDraftText(input: TitlesTargetDraftInput): string {
  const platform = input.platformLabel.replace(/\s+/g, ' ').trim().slice(0, 24) || '标题平台'
  const position = input.positionLabel.replace(/\s+/g, ' ').trim().slice(0, 24) || '当前标题'
  const scope = input.mode === 'selection' ? '选段' : '整条'
  const normalized = normalizeTitlesTargetExcerpt(input.excerpt)
  const excerpt = normalized.text || '（无标题）'
  const originalLabel = normalized.truncated ? '原文（节选）：' : '原文：'
  return [
    `〔指哪改｜爆款标题 · ${platform}｜${position}｜${scope}〕`,
    `${originalLabel}${excerpt}`,
    '请只修改这里：',
  ].join('\n')
}
