/**
 * Shared pure rules for the editorial angle-candidate panels.
 *
 * The helpers only decide limits, expiry and callback payloads. Each page
 * still owns its draft state, persistence and platform validation.
 */

export const ANGLE_CANDIDATE_LIMIT = 3
export const ANGLE_CANDIDATE_MAX_LENGTH = 800
export const ANGLE_CANDIDATE_TOPIC_MAX_LENGTH = 1000
export const ANGLE_CANDIDATE_STALE_MESSAGE = '上游内容已变化，当前切入点候选可能已过期，可重新策划。'

export function hasAngleCandidates(candidates: readonly string[]): boolean {
  return candidates.length > 0
}

export function canAddAngleCandidate(
  candidates: readonly string[],
  limit: number = ANGLE_CANDIDATE_LIMIT,
): boolean {
  return candidates.length < limit
}

export function isAngleCandidatesStale(
  candidates: readonly string[],
  savedFingerprint: string,
  currentFingerprint: string,
): boolean {
  return candidates.length > 0 && savedFingerprint !== currentFingerprint
}

export function editAngleCandidateAt(candidates: readonly string[], index: number, value: string): string[] {
  return candidates.map((item, current) =>
    current === index ? value.slice(0, ANGLE_CANDIDATE_MAX_LENGTH) : item,
  )
}

/** Returns null when the limit is already reached so callers skip the write. */
export function appendAngleCandidate(
  candidates: readonly string[],
  limit: number = ANGLE_CANDIDATE_LIMIT,
): string[] | null {
  if (!canAddAngleCandidate(candidates, limit)) return null
  return [...candidates, '']
}

export function removeAngleCandidateAt(candidates: readonly string[], index: number): string[] {
  return candidates.filter((_, current) => current !== index)
}

/** Returns the trimmed candidate, or null when the slot is empty or missing. */
export function adoptableAngleCandidate(candidates: readonly string[], index: number): string | null {
  const candidate = (candidates[index] ?? '').trim()
  return candidate || null
}

export function angleCandidateTopic(candidate: string): string {
  return candidate.slice(0, ANGLE_CANDIDATE_TOPIC_MAX_LENGTH)
}
