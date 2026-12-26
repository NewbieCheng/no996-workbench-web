/**
 * Pure read-only task aggregation for the Task Center.
 *
 * Sources are real facts only:
 * - the current pinned root's official Agent Teams projection (`NativeTask[]` +
 *   `subagentCatalog` members),
 * - real Studio delivery records already mirrored by the delivery store,
 * - real collaboration ledger deliveries/reviews.
 *
 * No task store, scheduler, fabricated timestamps/progress or merged identities
 * exist here. Unknown fields stay empty; same task ids from different roots are
 * never merged into one row.
 */
import type { CollaborationDelivery, CollaborationReview, CollaborationState, NativeMember, NativeTask } from '../api.ts'
import type { StudioDelivery } from '../../../../../../shared/studio-delivery.ts'
import { classifyWorkDepartment, workDepartmentName, WORK_DEPARTMENTS } from '../organization.ts'
import type { TaskStatusFilter } from './bridge.ts'
export type { TaskStatusFilter } from './bridge.ts'

export type TaskCenterStatus = Exclude<TaskStatusFilter, 'all'> | 'unknown'

export interface TaskDeliverable {
  readonly id: string
  readonly source: 'studio' | 'collab'
  readonly sourceLabel: string
  readonly title: string
  readonly summary: string
  readonly pageLabel?: string
  readonly status?: string
  readonly createdAt?: number | string
  readonly historyId?: string
  readonly delivery?: StudioDelivery
  readonly round?: number
}

export interface TaskReviewState {
  readonly state: 'pending' | 'approved' | 'rejected'
  readonly reasons: readonly string[]
  readonly reviewerMemberId?: string
  readonly round?: number
}

export interface TaskCenterRow {
  readonly key: string
  readonly source: 'official' | 'studio-delivery' | 'collab-delivery'
  readonly sourceLabel: string
  readonly taskId: string
  readonly title: string
  readonly description: string
  readonly status: TaskCenterStatus
  readonly statusLabel: string
  readonly statusRaw?: string
  readonly ownerId?: string
  readonly ownerName: string
  readonly ownerKey: string
  readonly ownerDisplay: string
  readonly departmentId: string
  readonly departmentName: string
  readonly blockedBy: readonly string[]
  readonly blockedNames: readonly string[]
  readonly blockedReason: string
  readonly revision?: number
  readonly createdAt?: number
  readonly deliverables: readonly TaskDeliverable[]
  readonly review?: TaskReviewState
  readonly rootSessionId?: string
  readonly sortIndex: number
}

export interface TaskCenterSummary {
  readonly total: number
  readonly pending: number
  readonly in_progress: number
  readonly review: number
  readonly completed: number
  readonly blocked: number
  readonly unknown: number
}

export interface TaskAssigneeOption {
  readonly value: string
  readonly label: string
}

export interface TaskCenterData {
  readonly rows: readonly TaskCenterRow[]
  readonly summary: TaskCenterSummary
  readonly assigneeOptions: readonly TaskAssigneeOption[]
}

export interface TaskCenterAggregateInput {
  readonly rootSessionId: string
  readonly officialTasks: readonly NativeTask[]
  readonly officialMembers: readonly NativeMember[]
  readonly studioDeliveries: readonly StudioDelivery[]
  readonly collaboration: CollaborationState | null
}

export interface TaskCenterFilters {
  readonly query: string
  readonly status: TaskStatusFilter
  readonly departmentId: string
  readonly assignee: string
  /** 'all' keeps the existing global view; a pageId narrows to that page's Studio deliveries. */
  readonly pageId: string
}

export const DEFAULT_TASK_CENTER_FILTERS: TaskCenterFilters = Object.freeze({
  query: '',
  status: 'all',
  departmentId: 'all',
  assignee: 'all',
  pageId: 'all',
})

export const TASK_STATUS_LABELS: Readonly<Record<TaskCenterStatus, string>> = Object.freeze({
  pending: '待处理',
  in_progress: '执行中',
  review: '待审阅',
  completed: '已完成',
  blocked: '阻塞',
  unknown: '状态未知',
})

export const TASK_STATUS_OPTIONS: readonly { readonly value: TaskStatusFilter; readonly label: string }[] = Object.freeze([
  { value: 'all', label: '全部状态' },
  { value: 'blocked', label: '阻塞' },
  { value: 'review', label: '待审阅' },
  { value: 'in_progress', label: '执行中' },
  { value: 'pending', label: '待处理' },
  { value: 'completed', label: '已完成' },
])

export const TASK_DEPARTMENT_OPTIONS: readonly { readonly value: string; readonly label: string }[] = Object.freeze([
  { value: 'all', label: '全部部门' },
  ...WORK_DEPARTMENTS.map((dept) => ({ value: dept.id, label: dept.name })),
  { value: 'unassigned', label: '未归属部门' },
])

const STATUS_PRIORITY: Readonly<Record<TaskCenterStatus, number>> = Object.freeze({
  blocked: 0,
  review: 1,
  in_progress: 2,
  pending: 3,
  unknown: 4,
  completed: 5,
})

function officialStatus(status: string | undefined): TaskCenterStatus {
  if (status === 'pending') return 'pending'
  if (status === 'in_progress') return 'in_progress'
  if (status === 'waiting') return 'review'
  if (status === 'completed') return 'completed'
  if (status === 'blocked') return 'blocked'
  return 'unknown'
}

function displayStatusLabel(status: TaskCenterStatus): string {
  return TASK_STATUS_LABELS[status] ?? TASK_STATUS_LABELS.unknown
}

function memberLabel(member: NativeMember | undefined): string {
  if (!member) return ''
  return member.label || member.name || ''
}

function classifyOwner(memberId: string | undefined, fallbackName: string, members: readonly NativeMember[]): { ownerId?: string; ownerName: string; departmentId: string } {
  const member = memberId ? members.find((item) => item.id === memberId) : undefined
  const ownerName = memberLabel(member) || fallbackName || ''
  const departmentId = classifyWorkDepartment({
    roleId: member?.id,
    memberName: member?.name,
    name: ownerName,
    presetId: member?.agentPreset,
  }) ?? ''
  return {
    ...(memberId ? { ownerId: memberId } : {}),
    ownerName,
    departmentId,
  }
}

function ownerKeyOf(ownerId: string | undefined, ownerName: string, explicitUnclaimed: boolean): string {
  if (ownerId) return `id:${ownerId}`
  if (ownerName) return `name:${ownerName}`
  if (explicitUnclaimed) return 'unclaimed'
  return 'unknown'
}

function ownerDisplayOf(ownerName: string, explicitUnclaimed: boolean): string {
  if (ownerName) return ownerName
  if (explicitUnclaimed) return '未认领'
  return '—'
}

function deliverablesFromStudio(deliveries: readonly StudioDelivery[]): TaskDeliverable[] {
  return [...deliveries]
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((delivery) => ({
      id: `studio:${delivery.id}`,
      source: 'studio' as const,
      sourceLabel: '创作交付',
      title: delivery.title || delivery.pageLabel || '已交付成果',
      summary: delivery.summary || '',
      pageLabel: delivery.pageLabel || delivery.pageId,
      status: delivery.status,
      createdAt: delivery.createdAt,
      historyId: delivery.historyId,
      delivery,
    }))
}

function deliverablesFromCollab(deliveries: readonly CollaborationDelivery[]): TaskDeliverable[] {
  return [...deliveries]
    .sort((a, b) => b.round - a.round || String(b.createdAt).localeCompare(String(a.createdAt)))
    .map((delivery) => ({
      id: `collab:${delivery.id}`,
      source: 'collab' as const,
      sourceLabel: '协作交付',
      title: `协作交付 · 第 ${delivery.round} 轮`,
      summary: delivery.note || `修订 v${delivery.taskRevision}`,
      status: 'delivered',
      createdAt: delivery.createdAt,
      round: delivery.round,
    }))
}

function latestCollabDelivery(deliveries: readonly CollaborationDelivery[]): CollaborationDelivery | undefined {
  return [...deliveries].sort((a, b) => b.round - a.round || String(b.createdAt).localeCompare(String(a.createdAt)))[0]
}

function reviewStateFor(
  deliveries: readonly CollaborationDelivery[],
  reviews: readonly CollaborationReview[],
): TaskReviewState | undefined {
  const latest = latestCollabDelivery(deliveries)
  if (!latest) return undefined
  const review = [...reviews]
    .filter((item) => item.deliveryId === latest.id)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))[0]
  if (!review) return { state: 'pending', reasons: [], round: latest.round }
  return {
    state: review.decision === 'approved' ? 'approved' : 'rejected',
    reasons: [...review.reasons],
    reviewerMemberId: review.reviewerMemberId,
    round: review.round,
  }
}

interface MutableRow {
  key: string
  source: TaskCenterRow['source']
  sourceLabel: string
  taskId: string
  title: string
  description: string
  officialStatus?: string
  baseStatus: TaskCenterStatus
  statusRaw?: string
  ownerId?: string
  ownerName: string
  ownerKey: string
  ownerDisplay: string
  departmentId: string
  blockedBy: string[]
  blockedNames: string[]
  blockedReason: string
  revision?: number
  createdAt?: number
  deliverables: TaskDeliverable[]
  collabDeliveries: CollaborationDelivery[]
  collabReviews: CollaborationReview[]
  review?: TaskReviewState
  rootSessionId?: string
  sortIndex: number
}

function refreshRow(row: MutableRow): void {
  const review = reviewStateFor(row.collabDeliveries, row.collabReviews)
  if (review) row.review = review
  else if (row.baseStatus === 'review') row.review = { state: 'pending', reasons: [] }
  else delete row.review
  let status = row.baseStatus
  if (row.source !== 'official' && status === 'unknown') status = 'completed'
  if (row.baseStatus === 'blocked') status = 'blocked'
  else if (row.review?.state === 'pending') status = 'review'
  else if (row.review?.state === 'rejected') {
    status = row.officialStatus === 'blocked'
      ? 'blocked'
      : row.source === 'official' ? 'pending' : 'pending'
  } else if (row.review?.state === 'approved') {
    if (row.source !== 'official' || row.officialStatus === 'waiting' || status === 'review') status = 'completed'
  } else if (row.source === 'collab-delivery') status = 'pending'
  row.baseStatus = status
  if (row.review?.state === 'rejected' && row.review.reasons.length > 0) {
    const reason = `审核退回：${row.review.reasons.join('；')}`
    row.blockedReason = row.blockedReason ? `${row.blockedReason}；${reason}` : reason
  }
}

function finalizeRow(row: MutableRow, membersById: ReadonlyMap<string, NativeMember>): TaskCenterRow {
  const ownerKey = ownerKeyOf(row.ownerId, row.ownerName, row.source === 'official' && !row.ownerId)
  const ownerDisplay = ownerDisplayOf(row.ownerName, row.source === 'official' && !row.ownerId)
  // A reviewer rejected inside the collaboration ledger is a real rework signal.
  if (!row.departmentId && row.ownerId) {
    row.departmentId = classifyWorkDepartment({
      name: memberLabel(membersById.get(row.ownerId)) || row.ownerName,
      presetId: membersById.get(row.ownerId)?.agentPreset,
    }) ?? ''
  }
  const { collabDeliveries: _c, collabReviews: _r, baseStatus: _b, officialStatus: _o, ...rest } = row
  return {
    ...rest,
    ownerKey,
    ownerDisplay,
    departmentName: workDepartmentName(row.departmentId),
    status: _b,
    statusLabel: displayStatusLabel(_b),
    ...(row.officialStatus !== undefined ? { statusRaw: row.officialStatus } : {}),
    deliverables: [...row.deliverables, ...deliverablesFromCollab(_c)],
  }
}

export function buildTaskCenterData(input: TaskCenterAggregateInput): TaskCenterData {
  const membersById = new Map(input.officialMembers.map((member) => [member.id, member]))
  const officialTodos = new Map(input.officialTasks.map((task) => [task.id, task]))
  const rows: MutableRow[] = []
  const officialKeys = new Set<string>()
  const officialTaskIds = new Set(input.officialTasks.map((task) => task.id))
  let sortIndex = 0

  const blockedIds = (task: NativeTask): string[] => (Array.isArray(task.blockedBy) ? task.blockedBy.filter((id): id is string => typeof id === 'string' && id.length > 0) : [])

  for (const task of input.officialTasks) {
    const deps = blockedIds(task)
    const depNames = deps.map((id) => {
      const dep = officialTodos.get(id)
      return dep?.subject || id
    })
    const classifier = classifyOwner(task.ownerId ?? undefined, task.ownerName || '', input.officialMembers)
    // Native Team keeps dependent work pending; ready is independent of status.
    const waiting = deps.filter(id => officialTodos.get(id)?.status !== 'completed')
    const base = task.status === 'pending' && task.ready !== true && waiting.length > 0
      ? 'blocked' : officialStatus(task.status)
    const blockedReason = base !== 'blocked' ? '' : waiting.length
      ? `等待前置任务：${waiting.map(id => officialTodos.get(id)?.subject || id).join('、')}`
      : '任务处于阻塞状态（后端未提供具体原因）'
    rows.push({
      key: `official:${input.rootSessionId || 'root'}:${task.id}`,
      source: 'official',
      sourceLabel: '官方团队任务',
      taskId: task.id,
      title: task.subject?.trim() || task.id,
      description: task.description?.trim() || '',
      officialStatus: task.status,
      baseStatus: base,
      statusRaw: task.status,
      ...(classifier.ownerId ? { ownerId: classifier.ownerId } : {}),
      ownerName: classifier.ownerName,
      ownerKey: '',
      ownerDisplay: '',
      departmentId: classifier.departmentId,
      blockedBy: deps,
      blockedNames: depNames,
      blockedReason,
      ...(typeof task.revision === 'number' ? { revision: task.revision } : {}),
      deliverables: [],
      collabDeliveries: [],
      collabReviews: [],
      ...(input.rootSessionId ? { rootSessionId: input.rootSessionId } : {}),
      sortIndex: sortIndex++,
    })
    officialKeys.add(task.id)
  }

  const officialByTaskId = new Map(rows.map((row) => [row.taskId, row]))
  const studioRowsByTaskId = new Map<string, MutableRow>()

  // Studio deliveries tied to the current official root/task enrich that row.
  // Everything else is grouped by root + task (never merged across roots).
  const studioGroups = new Map<string, StudioDelivery[]>()
  for (const delivery of input.studioDeliveries) {
    const sameOfficial = delivery.rootSessionId === input.rootSessionId
      && officialKeys.has(delivery.taskId)
    if (sameOfficial) continue
    const key = `${delivery.rootSessionId || 'root'}::${delivery.taskId || delivery.id}`
    const list = studioGroups.get(key) ?? []
    list.push(delivery)
    studioGroups.set(key, list)
  }
  for (const [groupKey, deliveries] of studioGroups) {
    const sorted = [...deliveries].sort((a, b) => b.createdAt - a.createdAt)
    const latest = sorted[0]
    const ownerName = latest.memberName || ''
    const departmentId = classifyWorkDepartment({ roleId: latest.memberId, name: ownerName }) ?? ''
    const row: MutableRow = {
      key: `delivery:${groupKey}`,
      source: 'studio-delivery',
      sourceLabel: '创作交付',
      taskId: latest.taskId || '',
      title: latest.title || latest.pageLabel || '已交付成果',
      description: latest.summary || '',
      baseStatus: 'completed',
      ...(latest.taskRevision !== undefined ? { revision: latest.taskRevision } : {}),
      ...(typeof latest.createdAt === 'number' ? { createdAt: latest.createdAt } : {}),
      ...(latest.memberId ? { ownerId: latest.memberId } : {}),
      ownerName,
      ownerKey: ownerKeyOf(latest.memberId || undefined, ownerName, false),
      ownerDisplay: ownerDisplayOf(ownerName, false),
      departmentId,
      blockedBy: [],
      blockedNames: [],
      blockedReason: '',
      deliverables: deliverablesFromStudio(sorted),
      collabDeliveries: [],
      collabReviews: [],
      rootSessionId: latest.rootSessionId,
      sortIndex: sortIndex++,
    }
    rows.push(row)
    if (latest.rootSessionId === input.rootSessionId && latest.taskId && !studioRowsByTaskId.has(latest.taskId)) studioRowsByTaskId.set(latest.taskId, row)
  }

  for (const delivery of input.studioDeliveries) {
    if (delivery.rootSessionId !== input.rootSessionId || !officialKeys.has(delivery.taskId)) continue
    const row = officialByTaskId.get(delivery.taskId)
    if (row) row.deliverables.push(...deliverablesFromStudio([delivery]))
  }

  const collab = input.collaboration
  if (collab) {
    const deliveriesByTask = new Map<string, CollaborationDelivery[]>()
    for (const delivery of collab.deliveries) {
      if (delivery.rootSessionId && delivery.rootSessionId !== input.rootSessionId) continue
      const list = deliveriesByTask.get(delivery.taskId) ?? []
      list.push(delivery)
      deliveriesByTask.set(delivery.taskId, list)
    }
    const reviewsByDelivery = new Map<string, CollaborationReview[]>()
    for (const review of collab.reviews) {
      const list = reviewsByDelivery.get(review.deliveryId) ?? []
      list.push(review)
      reviewsByDelivery.set(review.deliveryId, list)
    }
    for (const [taskId, deliveries] of deliveriesByTask) {
      const reviews = deliveries.flatMap((delivery) => reviewsByDelivery.get(delivery.id) ?? [])
      const target = officialByTaskId.get(taskId) ?? studioRowsByTaskId.get(taskId)
      if (target) {
        target.collabDeliveries.push(...deliveries)
        target.collabReviews.push(...reviews)
        continue
      }
      const latest = latestCollabDelivery(deliveries)
      if (!latest) continue
      const member = membersById.get(latest.memberId)
      const ownerName = memberLabel(member) || ''
      const departmentId = classifyWorkDepartment({
        roleId: member?.id,
        memberName: member?.name,
        name: ownerName,
        presetId: member?.agentPreset,
      }) ?? ''
      rows.push({
        key: `collab:${taskId}`,
        source: 'collab-delivery',
        sourceLabel: '协作台账交付',
        taskId,
        title: `协作任务 ${taskId}`,
        description: latest.note || '',
        baseStatus: 'pending',
        ...(latest.taskRevision !== undefined ? { revision: latest.taskRevision } : {}),
        ...(latest.memberId ? { ownerId: latest.memberId } : {}),
        ownerName,
        ownerKey: ownerKeyOf(latest.memberId || undefined, ownerName, false),
        ownerDisplay: ownerDisplayOf(ownerName, false),
        departmentId,
        blockedBy: [],
        blockedNames: [],
        blockedReason: '',
        deliverables: [],
        collabDeliveries: deliveries,
        collabReviews: reviews,
        sortIndex: sortIndex++,
      })
    }
  }

  for (const row of rows) refreshRow(row)
  // Studio rows created with completed delivery + pending collab review are updated above.
  // Official tasks whose status changed inside refreshRow keep their blocked reason/reasons.
  const finalized = rows.map((row) => finalizeRow(row, membersById))
  const summary = summarizeRows(finalized)
  const assigneeOptions = buildAssigneeOptions(finalized)
  const sorted = [...finalized].sort(compareRows)
  return { rows: sorted, summary, assigneeOptions }
}

function compareRows(a: TaskCenterRow, b: TaskCenterRow): number {
  const priority = (STATUS_PRIORITY[a.status] ?? 9) - (STATUS_PRIORITY[b.status] ?? 9)
  if (priority !== 0) return priority
  const recent = (b.createdAt ?? 0) - (a.createdAt ?? 0)
  if (recent !== 0) return recent
  return a.sortIndex - b.sortIndex
}

export function summarizeRows(rows: readonly TaskCenterRow[]): TaskCenterSummary {
  const counts: Record<TaskCenterStatus, number> = {
    pending: 0, in_progress: 0, review: 0, completed: 0, blocked: 0, unknown: 0,
  }
  for (const row of rows) counts[row.status] = (counts[row.status] ?? 0) + 1
  return { total: rows.length, ...counts }
}

function buildAssigneeOptions(rows: readonly TaskCenterRow[]): TaskAssigneeOption[] {
  const options = new Map<string, string>()
  for (const row of rows) {
    if (row.ownerKey === 'unknown' || options.has(row.ownerKey)) continue
    options.set(row.ownerKey, row.ownerDisplay)
  }
  return [...options.entries()]
    .map(([value, label]) => ({ value, label }))
    .sort((a, b) => a.label.localeCompare(b.label, 'zh-CN'))
}

export function normalizeFilters(filters: Partial<TaskCenterFilters> | undefined): TaskCenterFilters {
  return {
    query: typeof filters?.query === 'string' ? filters.query : '',
    status: TASK_STATUS_OPTIONS.some((option) => option.value === filters?.status)
      ? filters!.status as TaskStatusFilter
      : 'all',
    departmentId: typeof filters?.departmentId === 'string' && filters.departmentId ? filters.departmentId : 'all',
    assignee: typeof filters?.assignee === 'string' && filters.assignee ? filters.assignee : 'all',
    pageId: typeof filters?.pageId === 'string' && filters.pageId.trim() ? filters.pageId.trim() : 'all',
  }
}

export function matchesTaskFilters(row: TaskCenterRow, rawFilters: TaskCenterFilters): boolean {
  const filters = normalizeFilters(rawFilters)
  if (filters.status !== 'all' && row.status !== filters.status) return false
  if (filters.pageId !== 'all') {
    if (!row.deliverables.some((item) =>
      item.source === 'studio' && item.delivery?.pageId === filters.pageId)) return false
  }
  if (filters.departmentId !== 'all') {
    if (filters.departmentId === 'unassigned') {
      if (row.departmentId !== '') return false
    } else if (row.departmentId !== filters.departmentId) return false
  }
  if (filters.assignee !== 'all' && row.ownerKey !== filters.assignee) return false
  const query = filters.query.trim().toLowerCase()
  if (!query) return true
  const haystack = [
    row.title,
    row.description,
    row.taskId,
    row.ownerDisplay,
    row.departmentName,
    row.sourceLabel,
    row.statusLabel,
    row.blockedReason,
    ...row.deliverables.map((item) => `${item.title} ${item.summary} ${item.pageLabel ?? ''}`),
  ].join('\n').toLowerCase()
  return haystack.includes(query)
}

export function filterTaskCenterRows(rows: readonly TaskCenterRow[], filters: TaskCenterFilters): readonly TaskCenterRow[] {
  const normalized = normalizeFilters(filters)
  return rows.flatMap((row) => {
    if (!matchesTaskFilters(row, normalized)) return []
    if (normalized.pageId === 'all') return [row]
    // Same task row, but only this page's verified Studio deliveries are
    // expanded in the detail pane. Never duplicate task rows per page.
    return [{
      ...row,
      deliverables: row.deliverables.filter((item) =>
        item.source === 'studio' && item.delivery?.pageId === normalized.pageId),
    }]
  })
}

export function findTaskRow(rows: readonly TaskCenterRow[], taskId: string | undefined): TaskCenterRow | undefined {
  if (!taskId) return undefined
  return rows.find((row) => row.taskId === taskId)
}

/** Exact row identity with root check. Legacy taskId-only callers remain supported. */
export function findTaskRowByRequest(
  rows: readonly TaskCenterRow[],
  request: {
    readonly rowKey?: string
    readonly rootSessionId?: string
    readonly taskId?: string
  },
): TaskCenterRow | undefined {
  if (request.rowKey) {
    const byKey = rows.find((row) => row.key === request.rowKey) ?? null
    if (!byKey) return undefined
    if (request.rootSessionId && byKey.rootSessionId !== request.rootSessionId) return undefined
    if (request.taskId && byKey.taskId !== request.taskId) return undefined
    return byKey
  }
  if (request.rootSessionId && request.taskId) {
    return rows.find((row) => row.rootSessionId === request.rootSessionId && row.taskId === request.taskId)
  }
  return findTaskRow(rows, request.taskId)
}
