/**
 * Pure「指哪改」text composition for one Moments candidate.
 *
 * Carries only the candidate label and a bounded excerpt. It never claims an
 * upload, never edits/saves the candidate and never sends a message.
 */

export const MOMENTS_TARGET_EXCERPT_MAX = 280

export interface MomentsTargetExcerpt {
  readonly text: string
  readonly truncated: boolean
}

export interface MomentsTargetDraftInput {
  readonly kindLabel: string
  readonly versionLabel: string
  readonly excerpt: string
  readonly mode: 'selection' | 'whole'
}

/** Normalize source text for identity checks without applying the display limit. */
export function normalizeMomentsTargetSource(raw: unknown): string {
  return typeof raw === 'string'
    ? raw.replace(/\r\n?/g, '\n').replace(/\u0000/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
    : ''
}

export function normalizeMomentsTargetExcerpt(raw: unknown): MomentsTargetExcerpt {
  const cleaned = normalizeMomentsTargetSource(raw)
  const chars = [...cleaned]
  if (chars.length <= MOMENTS_TARGET_EXCERPT_MAX) return { text: cleaned, truncated: false }
  return { text: `${chars.slice(0, MOMENTS_TARGET_EXCERPT_MAX).join('')}…`, truncated: true }
}

export function buildMomentsTargetDraftText(input: MomentsTargetDraftInput): string {
  const kind = input.kindLabel.replace(/\s+/g, ' ').trim().slice(0, 24) || '文案'
  const version = input.versionLabel.replace(/\s+/g, ' ').trim().slice(0, 24) || '当前版本'
  const scope = input.mode === 'selection' ? '选段' : '整版'
  const normalized = normalizeMomentsTargetExcerpt(input.excerpt)
  const excerpt = normalized.text || '（无正文）'
  const originalLabel = normalized.truncated ? '原文（节选）：' : '原文：'
  return [
    `〔指哪改｜朋友圈快捷创作 · ${kind}｜${version}｜${scope}〕`,
    `${originalLabel}${excerpt}`,
    '请只修改这里：',
  ].join('\n')
}

/**
 * Located draft for a text inside the date-based publish plan. It describes
 * copy only; the suggested date, time hint, plan entry and manual publishing
 * stay outside the requested edit.
 */
export function buildMomentsScheduleTargetDraftText(input: {
  readonly kindLabel: string
  readonly excerpt: string
  readonly mode: 'selection' | 'whole'
}): string {
  const kind = input.kindLabel.replace(/\s+/g, ' ').trim().slice(0, 24) || '计划文案'
  const scope = input.mode === 'selection' ? '选段' : '整条'
  const normalized = normalizeMomentsTargetExcerpt(input.excerpt)
  const excerpt = normalized.text || '（无正文）'
  const originalLabel = normalized.truncated ? '原文（节选）：' : '原文：'
  return [
    `〔指哪改｜朋友圈快捷创作 · 发布计划｜${kind}｜${scope}〕`,
    `${originalLabel}${excerpt}`,
    '只修改发布计划中这条文案的文字；不改建议日期、时间建议、发布计划状态或候选草稿，不保存、不发布、不自动发送。',
    '请只修改这里：',
  ].join('\n')
}
