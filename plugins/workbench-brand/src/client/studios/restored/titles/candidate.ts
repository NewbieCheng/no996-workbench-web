/**
 * Pure title-candidate rules. A rewrite candidate is bound to its stable title
 * id and the target baseline captured when the request was sent; edits to
 * other titles or reordering must not invalidate or misdirect it.
 */
import type { StudioExecutionOutcome } from '../../types.ts'
import {
  createCandidateMeta,
  evaluateFreshCandidate,
  evaluateTargetCandidate,
  type CandidateMeta,
  type CandidateStatus,
} from '../shared/candidate/model.ts'
import type { ManualTitleItem } from './options.ts'

export type TitleCandidateAction = 'titles:generate' | 'titles:rewrite'

export interface TitleCandidate {
  readonly id: string
  readonly meta: CandidateMeta
  readonly actionId: TitleCandidateAction
  readonly text: string
  readonly targetId: string | null
  readonly beforeText?: string
  readonly baseRevision?: number
}

export interface CreateTitleCandidatesInput {
  readonly workKey: string
  readonly actionId: TitleCandidateAction
  readonly outcome: Pick<StudioExecutionOutcome, 'receiptId' | 'sessionId' | 'turn' | 'seq'>
  /** Friendly fallback token when the host returned no receipt/session fact. */
  readonly requestToken: string
  readonly texts: readonly string[]
  readonly target?: { readonly id: string; readonly text: string; readonly revision: number } | null
  readonly createdAt?: number
}

export function titleCandidateRunToken(
  outcome: Pick<StudioExecutionOutcome, 'receiptId' | 'sessionId' | 'turn' | 'seq'>,
  fallback: string,
): string {
  if (outcome.receiptId) return outcome.receiptId
  if (outcome.sessionId) {
    return [outcome.sessionId, outcome.turn ?? '-', outcome.seq ?? '-'].join(':')
  }
  return fallback
}

export function createTitleCandidates(input: CreateTitleCandidatesInput): readonly TitleCandidate[] {
  const runToken = titleCandidateRunToken(input.outcome, input.requestToken)
  return input.texts.map((text, index) => {
    const meta = createCandidateMeta({
      workKey: input.workKey,
      actionId: input.actionId,
      runToken,
      index,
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
      text,
      targetId: input.target?.id ?? null,
      ...(input.target ? { beforeText: input.target.text, baseRevision: input.target.revision } : {}),
    }
  })
}

export function titleCandidateStatus(
  candidate: TitleCandidate,
  items: readonly ManualTitleItem[],
  revisions: ReadonlyMap<string, number>,
): CandidateStatus {
  if (!candidate.targetId) return evaluateFreshCandidate(items, candidate.text)
  const current = items.find((item) => item.id === candidate.targetId)
  if (!current) return 'stale'
  const status = evaluateTargetCandidate({
    exists: true,
    baseText: candidate.beforeText ?? '',
    currentText: current.text,
    baseRevision: candidate.baseRevision,
    currentRevision: revisions.get(current.id) ?? 0,
  })
  if (status !== 'ready') return status
  return current.text === candidate.text ? 'unchanged' : 'ready'
}

export function titleCandidateTargetLabel(candidate: TitleCandidate, items: readonly ManualTitleItem[]): string {
  if (candidate.targetId) {
    const index = items.findIndex((item) => item.id === candidate.targetId)
    return index >= 0 ? `第 ${index + 1} 条 · 改写目标` : '原改写目标已不存在'
  }
  return '新增标题候选'
}

function candidateItemId(candidate: TitleCandidate, items: readonly ManualTitleItem[]): string {
  const base = `ai-${candidate.id.replace(/^cand:/, '').replace(/[^A-Za-z0-9:_-]/g, '-')}`.slice(0, 150)
  if (!items.some((item) => item.id === base)) return base
  let suffix = 2
  while (items.some((item) => item.id === `${base}-${suffix}`)) suffix += 1
  return `${base}-${suffix}`
}

export interface ApplyTitleCandidateResult {
  readonly ok: boolean
  readonly reason?: 'missing-target' | 'duplicate' | 'empty'
  readonly items?: readonly ManualTitleItem[]
  readonly selectedId?: string
  readonly appliedId?: string
}

/**
 * Apply one candidate to a snapshot of title items. Callers check the current
 * status first; this helper still refuses missing targets, blanks and
 * duplicate text so it cannot silently overwrite or duplicate a draft.
 */
export function applyTitleCandidate(
  candidate: TitleCandidate,
  items: readonly ManualTitleItem[],
  maxLen: number,
  options: { readonly asNew?: boolean } = {},
): ApplyTitleCandidateResult {
  const text = candidate.text.trim().slice(0, maxLen)
  if (!text) return { ok: false, reason: 'empty' }
  if (options.asNew) {
    if (items.some((item) => item.text === text)) return { ok: false, reason: 'duplicate' }
    const id = candidateItemId(candidate, items)
    return {
      ok: true,
      appliedId: id,
      selectedId: id,
      items: [...items, { id, text, origin: 'ai' as const }],
    }
  }
  if (!candidate.targetId) {
    if (items.some((item) => item.text === text)) return { ok: false, reason: 'duplicate' }
    const id = candidateItemId(candidate, items)
    return {
      ok: true,
      appliedId: id,
      selectedId: id,
      items: [...items, { id, text, origin: 'ai' as const }],
    }
  }
  const index = items.findIndex((item) => item.id === candidate.targetId)
  if (index < 0) return { ok: false, reason: 'missing-target' }
  const current = items[index]!
  if (current.text === text) return { ok: false, reason: 'duplicate' }
  const next = [...items]
  next[index] = { ...current, text, origin: 'ai' }
  return { ok: true, appliedId: current.id, selectedId: current.id, items: next }
}

/** Build a traceable source record only after the user explicitly applies. */
export function titleCandidateSource(candidate: TitleCandidate): {
  kind: 'ai'
  runId?: string
  sessionId?: string
  turn?: number
  seq?: number
} {
  return {
    kind: 'ai',
    ...(candidate.meta.receiptId ? { runId: candidate.meta.receiptId } : {}),
    ...(candidate.meta.sessionId ? { sessionId: candidate.meta.sessionId } : {}),
    ...(candidate.meta.turn !== undefined ? { turn: candidate.meta.turn } : {}),
    ...(candidate.meta.seq !== undefined ? { seq: candidate.meta.seq } : {}),
  }
}
