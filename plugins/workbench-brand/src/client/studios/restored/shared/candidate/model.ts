/**
 * Pure building blocks for AI result review: work-key identity, stable
 * candidate metadata, target-baseline validation and one-step undo snapshots.
 * No React, DOM, network, storage write or fabricated receipt lives here.
 */
import type { StudioContext } from '../../../types.ts'

export interface StudioWorkKey {
  readonly spaceId: string
  readonly projectId: string | null
  readonly pageId: string
  readonly documentId: string | null
  readonly draftId: string | null
}

export function studioWorkKey(context: StudioContext | undefined, pageId: string, draftId?: string | null): StudioWorkKey {
  return {
    spaceId: context?.spaceId ?? '',
    projectId: context?.projectId ?? null,
    pageId,
    documentId: context?.documentId ?? null,
    draftId: draftId ?? null,
  }
}

export function studioWorkKeyString(key: StudioWorkKey): string {
  return [key.spaceId || '-', key.projectId || '-', key.pageId || '-', key.documentId || '-', key.draftId || '-'].join('::')
}

export interface CandidateMeta {
  readonly id: string
  readonly workKey: string
  readonly actionId: string
  readonly runId?: string
  readonly receiptId?: string
  readonly sessionId?: string
  readonly turn?: number
  readonly seq?: number
  readonly targetId?: string
  readonly baseText?: string
  readonly baseRevision?: number
  readonly createdAt: number
}

export interface CandidateMetaInput {
  readonly workKey: string
  readonly actionId: string
  readonly runToken: string
  readonly index: number
  readonly runId?: string
  readonly receiptId?: string
  readonly sessionId?: string
  readonly turn?: number
  readonly seq?: number
  readonly targetId?: string
  readonly baseText?: string
  readonly baseRevision?: number
  readonly createdAt?: number
}

/** Stable per-result identity: retries with the same receipt token keep the same id. */
export function candidateIdFor(input: { runToken: string; actionId: string; index: number }): string {
  const safeRun = input.runToken.replace(/[^A-Za-z0-9._:-]/g, '').slice(0, 96) || 'no-receipt'
  const safeAction = input.actionId.replace(/[^A-Za-z0-9._:-]/g, '-').slice(0, 48) || 'action'
  return `cand:${safeAction}:${safeRun}:${input.index}`
}

export function createCandidateMeta(input: CandidateMetaInput): CandidateMeta {
  return {
    id: candidateIdFor(input),
    workKey: input.workKey,
    actionId: input.actionId,
    ...(input.runId ? { runId: input.runId } : {}),
    ...(input.receiptId ? { receiptId: input.receiptId } : {}),
    ...(input.sessionId ? { sessionId: input.sessionId } : {}),
    ...(input.turn !== undefined ? { turn: input.turn } : {}),
    ...(input.seq !== undefined ? { seq: input.seq } : {}),
    ...(input.targetId ? { targetId: input.targetId } : {}),
    ...(input.baseText !== undefined ? { baseText: input.baseText } : {}),
    ...(input.baseRevision !== undefined ? { baseRevision: input.baseRevision } : {}),
    createdAt: input.createdAt ?? Date.now(),
  }
}

export type CandidateStatus = 'ready' | 'conflict' | 'stale' | 'duplicate' | 'unchanged'

export const CANDIDATE_STATUS_LABELS: Readonly<Record<CandidateStatus, string>> = Object.freeze({
  ready: '可应用',
  conflict: '目标已手改',
  stale: '目标已不可用',
  duplicate: '草稿中已有相同内容',
  unchanged: '与当前内容一致',
})

/**
 * Compare a candidate result with the live target that it was generated for.
 * Edits to other items or reordering the list do not invalidate this target.
 */
export function evaluateTargetCandidate(input: {
  readonly exists: boolean
  readonly baseText: string
  readonly currentText: string
  readonly baseRevision: number | undefined
  readonly currentRevision: number | undefined
}): CandidateStatus {
  if (!input.exists) return 'stale'
  const revisionChanged = input.baseRevision !== undefined
    && input.currentRevision !== undefined
    && input.baseRevision !== input.currentRevision
  if (revisionChanged || input.currentText !== input.baseText) return 'conflict'
  return 'ready'
}

/** Evaluate a fresh (non-targeted) candidate against the current list. */
export function evaluateFreshCandidate(items: readonly { readonly text: string }[], text: string): CandidateStatus {
  const normalized = text.trim()
  if (!normalized) return 'stale'
  return items.some((item) => item.text.trim() === normalized) ? 'duplicate' : 'ready'
}

export interface UndoSnapshot<T> {
  readonly label: string
  readonly value: T
}

export const STUDIO_UNDO_LIMIT = 30

export function pushUndoSnapshot<T>(
  stack: readonly UndoSnapshot<T>[],
  snapshot: UndoSnapshot<T>,
  limit: number = STUDIO_UNDO_LIMIT,
): readonly UndoSnapshot<T>[] {
  const bounded = Math.max(1, Math.floor(limit))
  return [...stack.slice(-(bounded - 1)), snapshot]
}

export function popUndoSnapshot<T>(
  stack: readonly UndoSnapshot<T>[],
): { readonly snapshot: UndoSnapshot<T> | null; readonly rest: readonly UndoSnapshot<T>[] } {
  if (stack.length === 0) return { snapshot: null, rest: stack }
  return { snapshot: stack[stack.length - 1] ?? null, rest: stack.slice(0, -1) }
}

export function candidateIdentity(meta: CandidateMeta): string {
  return `${meta.workKey}::${meta.sessionId ?? '-'}::${meta.turn ?? '-'}::${meta.seq ?? '-'}::${meta.targetId ?? '-'}::${meta.id}`
}
