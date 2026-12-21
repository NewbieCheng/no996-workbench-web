/**
 * Unified 7-state runtime status resolver shared by BoardCanvas, Stage3Island,
 * Batch Panel, GroupWork and AgentsPanel.
 *
 * Strictly separates "model actively running right now" (`runningSessionIds`)
 * from "has an assigned/pending/review task" so idle/pending roles are never
 * misrepresented as actively generating.
 */

export type RuntimeStatusKind =
  | 'model_running'
  | 'awaiting_input'
  | 'task_active'
  | 'task_review'
  | 'task_pending'
  | 'completed'
  | 'idle'
  | 'unknown'

export interface RuntimeStatusMeta {
  readonly kind: RuntimeStatusKind
  readonly label: string
  readonly isModelRunning: boolean
  readonly hasActiveWork: boolean
  readonly color: string
  readonly bg: string
}

export const RUNTIME_STATUS_META: Readonly<Record<RuntimeStatusKind, RuntimeStatusMeta>> = {
  model_running: {
    kind: 'model_running',
    label: '模型运行中',
    isModelRunning: true,
    hasActiveWork: true,
    color: '#c2410c',
    bg: '#ffedd5',
  },
  awaiting_input: {
    kind: 'awaiting_input',
    label: '等待确认',
    isModelRunning: false,
    hasActiveWork: true,
    color: '#b45309',
    bg: '#fef3c7',
  },
  task_active: {
    kind: 'task_active',
    label: '任务进行中',
    isModelRunning: false,
    hasActiveWork: true,
    color: '#1d4ed8',
    bg: '#dbeafe',
  },
  task_review: {
    kind: 'task_review',
    label: '待审阅',
    isModelRunning: false,
    hasActiveWork: true,
    color: '#4338ca',
    bg: '#e0e7ff',
  },
  task_pending: {
    kind: 'task_pending',
    label: '待办',
    isModelRunning: false,
    hasActiveWork: false,
    color: '#854d0e',
    bg: '#fef9c3',
  },
  completed: {
    kind: 'completed',
    label: '已完成',
    isModelRunning: false,
    hasActiveWork: false,
    color: '#15803d',
    bg: '#dcfce7',
  },
  idle: {
    kind: 'idle',
    label: '在岗待命',
    isModelRunning: false,
    hasActiveWork: false,
    color: '#52525b',
    bg: '#f4f4f5',
  },
  unknown: {
    kind: 'unknown',
    label: '待核对',
    isModelRunning: false,
    hasActiveWork: false,
    color: '#71717a',
    bg: '#f4f4f5',
  },
}

export interface ResolveRuntimeStatusInput {
  readonly sessionId?: string | null
  readonly runningSessionIds?: readonly string[]
  readonly awaitingInput?: boolean
  readonly tasks?: readonly { readonly status?: string }[]
}

export function resolveRuntimeStatus(input: ResolveRuntimeStatusInput): RuntimeStatusMeta {
  const { sessionId, runningSessionIds, awaitingInput, tasks = [] } = input
  if (sessionId && runningSessionIds?.includes(sessionId)) {
    return RUNTIME_STATUS_META.model_running
  }
  if (awaitingInput) {
    return RUNTIME_STATUS_META.awaiting_input
  }
  if (tasks.some((t) => t.status === 'review' || t.status === 'waiting_review')) {
    return RUNTIME_STATUS_META.task_review
  }
  if (tasks.some((t) => t.status === 'in_progress')) {
    return RUNTIME_STATUS_META.task_active
  }
  if (tasks.some((t) => t.status === 'pending' || t.status === 'waiting')) {
    return RUNTIME_STATUS_META.task_pending
  }
  if (tasks.length > 0 && tasks.every((t) => t.status === 'completed')) {
    return RUNTIME_STATUS_META.completed
  }
  if (sessionId) return RUNTIME_STATUS_META.idle
  return RUNTIME_STATUS_META.unknown
}
