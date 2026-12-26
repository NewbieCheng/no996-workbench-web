/**
 * Pure Moments AI-candidate rules. A generated version is bound to the
 * candidate slot it replaces (stable id + text + revision captured when the
 * request was sent); edits to other candidates or reordering must not
 * invalidate or misdirect it. No React, DOM, host or storage access.
 */
import type { StudioExecutionOutcome } from '../../types.ts'
import {
  createCandidateMeta,
  evaluateFreshCandidate,
  evaluateTargetCandidate,
  type CandidateMeta,
  type CandidateStatus,
} from '../shared/candidate/model.ts'
import type { MomentCandidate, MomentSource, MomentVariant } from './options.ts'

export type MomentCandidateAction = 'moments:day'

export interface MomentAiCandidate {
  readonly id: string
  readonly meta: CandidateMeta
  readonly actionId: MomentCandidateAction
  readonly kind: MomentVariant
  readonly text: string
  readonly date: string
  readonly topic: string
  readonly targetId: string | null
  readonly beforeText?: string
  readonly baseRevision?: number
}

export interface CreateMomentCandidateInput {
  readonly workKey: string
  readonly actionId: MomentCandidateAction
  readonly outcome: Pick<StudioExecutionOutcome, 'receiptId' | 'sessionId' | 'turn' | 'seq'>
  /** Friendly fallback token when the host returned no receipt/session fact. */
  readonly requestToken: string
  readonly kind: MomentVariant
  readonly text: string
  readonly date: string
  readonly topic: string
  readonly target?: { readonly id: string; readonly text: string; readonly revision: number } | null
  readonly createdAt?: number
}

export function momentCandidateRunToken(
  outcome: Pick<StudioExecutionOutcome, 'receiptId' | 'sessionId' | 'turn' | 'seq'>,
  fallback: string,
): string {
  if (outcome.receiptId) return outcome.receiptId
  if (outcome.sessionId) {
    return [outcome.sessionId, outcome.turn ?? '-', outcome.seq ?? '-'].join(':')
  }
  return fallback
}

export function createMomentCandidate(input: CreateMomentCandidateInput): MomentAiCandidate {
  const runToken = momentCandidateRunToken(input.outcome, input.requestToken)
  const meta = createCandidateMeta({
    workKey: input.workKey,
    actionId: input.actionId,
    runToken,
    index: 0,
    ...(input.outcome.receiptId ? { receiptId: input.outcome.receiptId } : {}),
    ...(input.outcome.sessionId ? { sessionId: input.outcome.sessionId } : {}),
    ...(input.outcome.turn !== undefined ? { turn: input.outcome.turn } : {}),
    ...(input.outcome.seq !== undefined ? { seq: input.outcome.seq } : {}),
    ...(input.target
      ? {
          targetId: input.target.id,
          baseText: input.target.text,
          baseRevision: input.target.revision,
        }
      : {}),
    ...(input.createdAt !== undefined ? { createdAt: input.createdAt } : {}),
  })
  return {
    id: meta.id,
    meta,
    actionId: input.actionId,
    kind: input.kind,
    text: input.text,
    date: input.date,
    topic: input.topic,
    targetId: input.target?.id ?? null,
    ...(input.target ? { beforeText: input.target.text, baseRevision: input.target.revision } : {}),
  }
}

export function momentCandidateStatus(
  candidate: MomentAiCandidate,
  candidates: readonly MomentCandidate[],
  revisions: ReadonlyMap<string, number>,
): CandidateStatus {
  if (!candidate.targetId) {
    return evaluateFreshCandidate(candidates.map((item) => ({ text: item.body })), candidate.text)
  }
  const current = candidates.find((item) => item.id === candidate.targetId)
  if (!current) return 'stale'
  const status = evaluateTargetCandidate({
    exists: true,
    baseText: candidate.beforeText ?? '',
    currentText: current.body,
    baseRevision: candidate.baseRevision,
    currentRevision: revisions.get(current.id) ?? 0,
  })
  if (status !== 'ready') return status
  return current.body === candidate.text ? 'unchanged' : 'ready'
}

export function momentCandidateTargetLabel(
  candidate: MomentAiCandidate,
  candidates: readonly MomentCandidate[],
): string {
  if (candidate.targetId) {
    const index = candidates.findIndex((item) => item.id === candidate.targetId)
    return index >= 0 ? `第 ${index + 1} 条 · 改写目标` : '原改写目标已不存在'
  }
  return '新增候选'
}

function candidateItemId(candidate: MomentAiCandidate, candidates: readonly MomentCandidate[]): string {
  const base = `ai-${candidate.id.replace(/^cand:/, '').replace(/[^A-Za-z0-9:_-]/g, '-')}`.slice(0, 150)
  if (!candidates.some((item) => item.id === base)) return base
  let suffix = 2
  while (candidates.some((item) => item.id === `${base}-${suffix}`)) suffix += 1
  return `${base}-${suffix}`
}

export interface ApplyMomentCandidateResult {
  readonly ok: boolean
  readonly reason?: 'missing-target' | 'duplicate' | 'empty'
  readonly candidates?: readonly MomentCandidate[]
  readonly appliedId?: string
  /** Body of the target before replacement (for syncing adopted plan items). */
  readonly previousBody?: string
}

/**
 * Apply one candidate to a snapshot of draft candidates. Callers check the
 * current status first; this helper still refuses missing targets, blanks and
 * duplicate text so it cannot silently overwrite or duplicate a draft.
 */
export function applyMomentCandidate(
  candidate: MomentAiCandidate,
  candidates: readonly MomentCandidate[],
  options: { readonly asNew?: boolean } = {},
): ApplyMomentCandidateResult {
  const text = candidate.text.trim().slice(0, 5000)
  if (!text) return { ok: false, reason: 'empty' }
  const source = momentCandidateSource(candidate)
  const batchId = candidate.meta.receiptId || candidate.meta.sessionId || candidate.id
  if (options.asNew) {
    if (candidates.some((item) => item.body === text)) return { ok: false, reason: 'duplicate' }
    const id = candidateItemId(candidate, candidates)
    return {
      ok: true,
      appliedId: id,
      candidates: [...candidates, { id, batchId, kind: candidate.kind, body: text, ...(source ? { source } : {}) }],
    }
  }
  if (!candidate.targetId) {
    if (candidates.some((item) => item.body === text)) return { ok: false, reason: 'duplicate' }
    const id = candidateItemId(candidate, candidates)
    return {
      ok: true,
      appliedId: id,
      candidates: [...candidates, { id, batchId, kind: candidate.kind, body: text, ...(source ? { source } : {}) }],
    }
  }
  const index = candidates.findIndex((item) => item.id === candidate.targetId)
  if (index < 0) return { ok: false, reason: 'missing-target' }
  const current = candidates[index]!
  if (current.body === text) return { ok: false, reason: 'duplicate' }
  const next = [...candidates]
  next[index] = { ...current, body: text, ...(source ? { source } : {}) }
  return { ok: true, appliedId: current.id, previousBody: current.body, candidates: next }
}

/** Build a traceable source record only after the user explicitly applies. */
export function momentCandidateSource(candidate: MomentAiCandidate): MomentSource | undefined {
  const runId = candidate.meta.receiptId
  const sessionId = candidate.meta.sessionId
  const turn = candidate.meta.turn
  const seq = candidate.meta.seq
  if (!runId && !sessionId && turn === undefined && seq === undefined) return undefined
  return {
    kind: 'ai',
    ...(runId ? { runId } : {}),
    ...(sessionId ? { sessionId } : {}),
    ...(turn !== undefined ? { turn } : {}),
    ...(seq !== undefined ? { seq } : {}),
  }
}
