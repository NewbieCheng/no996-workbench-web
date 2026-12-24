/**
 * Shared client-side types for the 记忆 main panel, composer toggle and the
 * official session-panel activity views. Types only — no runtime values.
 */
export type MemoryIntent =
  | { kind: 'provenance'; conversationId?: string | null; traceId?: string | null; turnKey?: string | null }
  | { kind: 'pending' }
  | { kind: 'setup' }

export type AutoSignal = { sessionId?: string | null; paused?: boolean; aggregateEnabled?: boolean }

export interface EditorState {
  mode: 'create' | 'edit'
  dirty?: boolean
  id?: string
  expectedRevision?: number
  expectedHash?: string
  type: string
  title: string
  body: string
  scope: 'personal' | 'workspace' | 'project'
  projectId: string
  privacy: 'private' | 'internal' | 'public'
  tags: string
  revisionNote: string
}

export interface AutoSettingsForm {
  autoRecall: boolean
  shortNotes: boolean
  /** 生成新的待确认记忆建议（与查找已有记忆、临时保存摘要相互独立）。 */
  autoPropose: boolean
  autoAggregate: boolean
  retentionDays: string
}

export type MemorySummaryPhase = 'loading' | 'unconfigured' | 'error' | 'ready'
export type MemoryActivityItemStatus = 'running' | 'attention' | 'waiting' | 'done' | 'failed' | 'canceled' | 'inactive'

export interface MemorySessionState {
  readonly meta: any | null
  readonly phase: MemorySummaryPhase
  readonly error: string | null
  readonly auto: any | null
  readonly autoError: string | null
  readonly binding: any | null
  readonly bindingUnavailable: boolean
  readonly bindingError: string | null
  readonly traces: any[]
  readonly traceTotal: number
  readonly traceError: string | null
  readonly pendingCount: number | null
  readonly snapshotError: string | null
  readonly pauseBusy: boolean
  readonly pauseError: string | null
  readonly aggregateBusy: boolean
  readonly aggregateError: string | null
  readonly restoreBusy: string | null
  readonly restoreError: string | null
}

export interface MemorySessionEntry {
  readonly sessionId: string
  state: MemorySessionState
  readonly listeners: Set<() => void>
  refs: number
  autoReq: number
  secondaryReq: number
  autoInFlight: boolean
  secondaryInFlight: boolean
  ticks: number
  alive: boolean
  timer: ReturnType<typeof setInterval> | null
  offSignal: (() => void) | null
}
