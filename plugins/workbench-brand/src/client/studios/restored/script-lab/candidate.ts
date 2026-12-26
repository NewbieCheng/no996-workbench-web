/**
 * Page-local review rules for staged AI script candidates. The candidate is
 * never applied until the user chooses 采用; edits to a different target or
 * list order do not misdirect a rewrite bound to a stable segment ID.
 */
import { candidateIdFor, type CandidateStatus } from '../shared/candidate/model.ts'

export type ScriptCandidateKind = 'rewrite' | 'generate' | 'breakdown'

export interface ScriptCandidateReviewItem {
  readonly id: string
  readonly title: string
  readonly targetLabel: string
  readonly beforeText?: string
  readonly afterText: string
  readonly status: CandidateStatus
  readonly note?: string
}

interface ReviewSegment {
  readonly name: string
  readonly spoken: string
}

export const SCRIPT_PREVIEW_LIMIT = 1200

/** Bounded old/new preview; the applied candidate keeps the full text. */
export function previewExcerpt(text: string, maxLength: number = SCRIPT_PREVIEW_LIMIT): string {
  const normalized = text.trim()
  if (normalized.length <= maxLength) return normalized
  return `${normalized.slice(0, maxLength)}…（预览节选）`
}

export function reviewSegmentsText(segments: readonly ReviewSegment[], emptyText: string): string {
  if (segments.length === 0) return emptyText
  const joined = segments
    .map((seg, index) => `${index + 1}. ${seg.name.trim() || '未命名分段'}：${previewExcerpt(seg.spoken.replace(/\s+/g, ' '), 180) || '（未填写口播）'}`)
    .join(' ／ ')
  return joined.length > 1800 ? `${joined.slice(0, 1800)}…（预览节选）` : joined
}

/** Rewrite is bound to the target's stable id, not its position. */
export function rewriteCandidateStatus(
  segments: readonly { readonly id: string; readonly spoken: string }[],
  targetId: string,
  previousSpoken: string,
  replacement: string,
): CandidateStatus {
  const current = segments.find((segment) => segment.id === targetId)
  if (!current) return 'stale'
  if (current.spoken !== previousSpoken) return 'conflict'
  if (current.spoken.trim() === replacement.trim()) return 'unchanged'
  return 'ready'
}

/** Whole-list and breakdown replacement only apply while their own base is unchanged. */
export function replaceCandidateStatus(previousJson: string, currentJson: string, nextJson: string): CandidateStatus {
  if (previousJson !== currentJson) return 'conflict'
  if (nextJson === currentJson) return 'unchanged'
  return 'ready'
}

export function candidateStatusNote(status: CandidateStatus, kind: ScriptCandidateKind): string {
  if (status === 'conflict') {
    return kind === 'rewrite'
      ? '目标段落在候选返回后被手动修改；不会覆盖，可放弃或重新生成。'
      : '候选返回后当前稿已有改动；不会覆盖，可放弃后重新生成。'
  }
  if (status === 'stale') return '目标内容已不可用；不会写入。'
  if (status === 'duplicate') return '当前草稿中已有相同内容。'
  if (status === 'unchanged') return '候选内容与当前稿一致，无需替换。'
  return ''
}

export function scriptCandidateId(actionId: string, runToken: string, index = 0): string {
  return candidateIdFor({ actionId, runToken, index })
}

export function segmentListJson(segments: readonly unknown[]): string {
  return JSON.stringify(segments)
}
