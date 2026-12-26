/**
 * Activity assessment shared by the Host reporter, SpaceManager and tests.
 * Unknown is a first-class state: a missing, malformed, timed-out or stale
 * source must never be rendered or treated as "zero active work".
 */

export type SpaceActivityStatus = 'known' | 'unknown'

export interface SpaceActivitySourceState {
  readonly available: boolean
  readonly count: number | null
  readonly reason?: string
}

export interface SpaceActivitySnapshot {
  readonly version: 1
  readonly spaceId: string
  readonly sampledAt: string
  readonly native: { readonly available: boolean; readonly running: number | null }
  readonly approvals: { readonly available: boolean; readonly pending: number | null }
  readonly plugins: { readonly available: boolean; readonly running: number | null }
}

export interface SpaceActivityAssessment {
  readonly status: SpaceActivityStatus
  readonly activeTasks: number
  readonly pendingApprovals: number
  readonly pluginTasks: number
  readonly sampledAt: string | null
  readonly sources: {
    readonly native: SpaceActivitySourceState
    readonly approvals: SpaceActivitySourceState
    readonly plugins: SpaceActivitySourceState
  }
  readonly reasons: readonly string[]
}

export const SPACE_ACTIVITY_MAX_AGE_MS = 15_000
export const SPACE_ACTIVITY_FUTURE_TOLERANCE_MS = 5_000

function validCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= 1_000_000
}

function source(
  raw: unknown,
  key: 'running' | 'pending',
  code: string,
  reasons: string[],
): SpaceActivitySourceState {
  if (raw === null || typeof raw !== 'object') {
    reasons.push(`${code}-missing`)
    return { available: false, count: null, reason: `${code}-missing` }
  }
  const row = raw as Record<string, unknown>
  if (row.available !== true) {
    reasons.push(`${code}-unavailable`)
    return { available: false, count: null, reason: `${code}-unavailable` }
  }
  if (!validCount(row[key])) {
    reasons.push(`${code}-malformed`)
    return { available: false, count: null, reason: `${code}-malformed` }
  }
  return { available: true, count: row[key] }
}

/**
 * Validate a Host-written snapshot. Staleness is judged by the caller's clock
 * and a bounded age, never by trusting the producer's own status string.
 */
export function assessSpaceActivity(input: {
  readonly snapshot: unknown
  readonly expectedSpaceId: string
  readonly nowMs: number
  readonly maxAgeMs?: number
}): SpaceActivityAssessment {
  const maxAgeMs = Math.max(1, input.maxAgeMs ?? SPACE_ACTIVITY_MAX_AGE_MS)
  const reasons: string[] = []
  const raw = input.snapshot !== null && typeof input.snapshot === 'object'
    ? input.snapshot as Record<string, unknown>
    : null
  if (raw === null) reasons.push('snapshot-missing')
  else {
    if (raw.version !== 1) reasons.push('snapshot-version-invalid')
    if (raw.spaceId !== input.expectedSpaceId) reasons.push('snapshot-space-mismatch')
  }
  const native = source(raw?.native, 'running', 'native', reasons)
  const approvals = source(raw?.approvals, 'pending', 'approvals', reasons)
  const plugins = source(raw?.plugins, 'running', 'plugins', reasons)
  let sampledAt: string | null = null
  if (typeof raw?.sampledAt === 'string') {
    const ms = Date.parse(raw.sampledAt)
    if (!Number.isFinite(ms)) reasons.push('snapshot-time-invalid')
    else {
      sampledAt = new Date(ms).toISOString()
      const age = input.nowMs - ms
      if (age > maxAgeMs) reasons.push('snapshot-stale')
      if (age < -SPACE_ACTIVITY_FUTURE_TOLERANCE_MS) reasons.push('snapshot-time-future')
    }
  } else {
    reasons.push('snapshot-time-missing')
  }
  return {
    status: reasons.length === 0 ? 'known' : 'unknown',
    activeTasks: native.count ?? 0,
    pendingApprovals: approvals.count ?? 0,
    pluginTasks: plugins.count ?? 0,
    sampledAt,
    sources: { native, approvals, plugins },
    reasons,
  }
}

export function unknownSpaceActivity(reason: string, sampledAt: string | null = null): SpaceActivityAssessment {
  const missing = (code: string): SpaceActivitySourceState => ({ available: false, count: null, reason: code })
  return {
    status: 'unknown',
    activeTasks: 0,
    pendingApprovals: 0,
    pluginTasks: 0,
    sampledAt,
    sources: { native: missing(reason), approvals: missing(reason), plugins: missing(reason) },
    reasons: [reason],
  }
}
