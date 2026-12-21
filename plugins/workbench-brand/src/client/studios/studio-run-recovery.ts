/**
 * Pick a persisted run that was still active when the browser last observed it.
 * The record is only a recovery hint: the official session is authoritative.
 * A live in-memory bridge is never overridden by persisted state.
 */
export interface RecoverableStudioRun {
  readonly runId: string
  readonly status: 'running' | 'processing' | 'completed' | 'failed' | 'cancelled'
  readonly sessionId: string | null
  readonly message: string
  readonly startedAt: number | null
  /** True for a finished run that has no saved draft/history to show its result. */
  readonly unstored: boolean
}

export interface StudioRunRecoveryOptions {
  /**
   * When explicitly false, a latest finished run is also offered as a pointer
   * to its original session because no business draft/history preserved it.
   */
  readonly hasSavedWork?: boolean
  /**
   * Run ids that already have a saved draft/history source. A finished run not
   * in this list is still offered even when older manual drafts exist.
   */
  readonly savedRunIds?: readonly string[]
}

export function pickStudioRunRecovery(
  runs: unknown,
  livePhase?: string | null,
  options: StudioRunRecoveryOptions = {},
): RecoverableStudioRun | null {
  if (livePhase && livePhase !== 'idle') return null
  if (!Array.isArray(runs)) return null
  for (const raw of runs) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue
    const record = raw as Record<string, unknown>
    const status = typeof record.status === 'string'
      ? record.status
      : typeof record.phase === 'string'
        ? record.phase
        : ''
    const active = status === 'running' || status === 'processing'
    const finished = status === 'completed' || status === 'failed' || status === 'cancelled'
    const runId = typeof record.runId === 'string'
      ? record.runId.trim()
      : typeof record.requestId === 'string'
        ? record.requestId.trim()
        : ''
    if (!runId) continue
    const finishedSaved = options.hasSavedWork === false
      || (options.savedRunIds !== undefined && !options.savedRunIds.includes(runId))
    if (!active && !(finished && finishedSaved)) continue
    return {
      runId,
      status: status as RecoverableStudioRun['status'],
      sessionId: typeof record.sessionId === 'string' && record.sessionId.trim() ? record.sessionId.trim() : null,
      message: typeof record.message === 'string' ? record.message.trim().slice(0, 240) : '',
      startedAt: typeof record.startedAt === 'number' && Number.isFinite(record.startedAt) ? record.startedAt : null,
      unstored: !active,
    }
  }
  return null
}
