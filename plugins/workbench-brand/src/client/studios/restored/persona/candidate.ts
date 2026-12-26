/**
 * Pure persona AI-candidate rules.
 *
 * A `persona:intro` receipt becomes one candidate per affected field, bound to
 * the stable field key and the request-time baseline. Edits to other fields,
 * changing tabs or reordering the UI never invalidate or misdirect it; a
 * manual edit to the target field itself turns it into a conflict that can be
 * discarded but not silently applied.
 */
import {
  createCandidateMeta,
  evaluateTargetCandidate,
  type CandidateMeta,
  type CandidateStatus,
} from '../shared/candidate/model.ts'
import { INTRO_FIELD_KEYS, introValueOf } from './intro.ts'
import { INTRO_FIELD_LABELS, PROFILE_TEXT_MAX } from './options.ts'
import type { IntroFieldKey, PersonaProfile } from './types.ts'

export const PERSONA_INTRO_ACTION = 'persona:intro' as const
export type PersonaCandidateAction = typeof PERSONA_INTRO_ACTION

/** Facts a completed execution exposes; absent facts are never invented. */
export interface PersonaCandidateOutcomeFacts {
  readonly receiptId?: string
  readonly sessionId?: string
  readonly turn?: number
  readonly seq?: number
}

export type PersonaCandidateRevisions = ReadonlyMap<string, number> | Readonly<Record<string, number>>

function revisionOf(revisions: PersonaCandidateRevisions | undefined, key: string): number {
  if (!revisions) return 0
  if (revisions instanceof Map) return revisions.get(key) ?? 0
  const value = (revisions as Readonly<Record<string, number>>)[key]
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

export function introCandidateRunToken(
  outcome: PersonaCandidateOutcomeFacts,
  fallback: string,
): string {
  if (outcome.receiptId) return outcome.receiptId
  if (outcome.sessionId) return [outcome.sessionId, outcome.turn ?? '-', outcome.seq ?? '-'].join(':')
  return fallback
}

export interface PersonaFieldCandidate {
  readonly id: string
  readonly meta: CandidateMeta
  readonly actionId: PersonaCandidateAction
  readonly fieldKey: IntroFieldKey
  readonly fieldLabel: string
  /** Fixed 0..11 position, used only to index confirmation/source arrays. */
  readonly index: number
  readonly text: string
  readonly beforeText: string
  readonly baseRevision: number
  /** Evidence-based source label for this value; '' when unverified. */
  readonly source: string
}

export interface CreateIntroFieldCandidatesInput {
  readonly workKey: string
  readonly outcome: PersonaCandidateOutcomeFacts
  /** Friendly fallback token when the host returned no receipt/session fact. */
  readonly requestToken: string
  /** Decoded 12-field values in the fixed `INTRO_FIELD_KEYS` order. */
  readonly values: readonly string[]
  /** Request-time profile: the baseline each candidate is compared against. */
  readonly profile: PersonaProfile
  readonly revisions: PersonaCandidateRevisions
  /** Optional per-field source labels in the same fixed order as `values`. */
  readonly sources?: readonly string[]
  readonly createdAt?: number
}

/**
 * Build field-level candidates for one receipt. Unchanged fields produce no
 * candidate, so reviewing a whole-intro result never writes untouched manual
 * fields. Duplicate receipts keep identical ids and are filtered by the caller.
 */
export function createIntroFieldCandidates(
  input: CreateIntroFieldCandidatesInput,
): readonly PersonaFieldCandidate[] {
  const runToken = introCandidateRunToken(input.outcome, input.requestToken)
  const candidates: PersonaFieldCandidate[] = []
  INTRO_FIELD_KEYS.forEach((fieldKey, index) => {
    const raw = input.values[index]
    const text = typeof raw === 'string' ? raw.trim().slice(0, PROFILE_TEXT_MAX) : ''
    if (!text) return
    const beforeText = introValueOf(input.profile, fieldKey)
    if (text === beforeText) return
    const baseRevision = revisionOf(input.revisions, fieldKey)
    const meta = createCandidateMeta({
      workKey: input.workKey,
      actionId: PERSONA_INTRO_ACTION,
      runToken,
      index,
      ...(input.outcome.receiptId ? { receiptId: input.outcome.receiptId } : {}),
      ...(input.outcome.sessionId ? { sessionId: input.outcome.sessionId } : {}),
      ...(input.outcome.turn !== undefined ? { turn: input.outcome.turn } : {}),
      ...(input.outcome.seq !== undefined ? { seq: input.outcome.seq } : {}),
      targetId: fieldKey,
      baseText: beforeText,
      baseRevision,
      ...(input.createdAt !== undefined ? { createdAt: input.createdAt } : {}),
    })
    candidates.push({
      id: meta.id,
      meta,
      actionId: PERSONA_INTRO_ACTION,
      fieldKey,
      fieldLabel: INTRO_FIELD_LABELS[index] ?? fieldKey,
      index,
      text,
      beforeText,
      baseRevision,
      source: typeof input.sources?.[index] === 'string' ? input.sources[index] ?? '' : '',
    })
  })
  return candidates
}

/**
 * Compare one field candidate with the live draft. Only the target field's
 * revision/content matter; edits elsewhere (or tabs/reordering) are ignored.
 */
export function personaFieldCandidateStatus(
  candidate: PersonaFieldCandidate,
  profile: PersonaProfile,
  revisions: PersonaCandidateRevisions | undefined,
): CandidateStatus {
  if (!INTRO_FIELD_KEYS.includes(candidate.fieldKey)) return 'stale'
  const currentText = introValueOf(profile, candidate.fieldKey)
  const status = evaluateTargetCandidate({
    exists: true,
    baseText: candidate.beforeText,
    currentText,
    baseRevision: candidate.baseRevision,
    currentRevision: revisionOf(revisions, candidate.fieldKey),
  })
  if (status !== 'ready') return status
  return currentText === candidate.text ? 'unchanged' : 'ready'
}

export type PersonaCandidateApplyReason = 'empty' | 'missing-target' | 'duplicate'

export interface ApplyPersonaFieldCandidateResult {
  readonly ok: boolean
  readonly reason?: PersonaCandidateApplyReason
  readonly profile?: PersonaProfile
}

/**
 * Apply one candidate to a profile snapshot. The caller still checks the live
 * status first; this helper re-checks the stable key, blank text and duplicate.
 */
export function applyPersonaFieldCandidate(
  candidate: PersonaFieldCandidate,
  profile: PersonaProfile,
  maxLength: number = PROFILE_TEXT_MAX,
): ApplyPersonaFieldCandidateResult {
  if (!INTRO_FIELD_KEYS.includes(candidate.fieldKey)) return { ok: false, reason: 'missing-target' }
  const text = candidate.text.trim().slice(0, maxLength)
  if (!text) return { ok: false, reason: 'empty' }
  if (introValueOf(profile, candidate.fieldKey) === text) return { ok: false, reason: 'duplicate' }
  return { ok: true, profile: { ...profile, [candidate.fieldKey]: text } }
}

/** Honest status notes; none of them claim save, confirmation or archive. */
export function personaCandidateNote(status: CandidateStatus): string {
  switch (status) {
    case 'conflict':
      return '该字段在生成期间被手改（或已经恢复、撤销），不会覆盖当前值；可放弃此候选后按当前值继续编辑。'
    case 'stale':
      return '该字段已不可用，未写入草稿；可放弃此候选。'
    case 'duplicate':
      return '当前草稿里已有相同内容，不重复应用。'
    case 'unchanged':
      return '与当前字段内容一致，无需覆盖。'
    default:
      return ''
  }
}

/** Source record kept only after the user explicitly applies this candidate. */
export function personaCandidateSource(candidate: PersonaFieldCandidate): {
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
