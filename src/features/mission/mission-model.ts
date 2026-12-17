/**
 * 总控台纯展示辅助：只消费 shared/team-contract 的脱敏对象，不访问网络、
 * 浏览器存储或旧演示数据。页面与测试共用这里的口径（分层、分组、消息合并等）。
 */
import type {
  TeamActivity,
  TeamMember,
  TeamMemberStatus,
  TeamSnapshot,
  TeamTask,
  TeamTaskStatus,
  TeamTurnOutcome,
} from '../../../shared/team-contract.ts'

export type MissionView = 'board' | 'space' | 'group' | 'team'

export const MISSION_VIEWS: readonly { id: MissionView; label: string; hint: string }[] = [
  { id: 'board', label: '平面指挥', hint: '查看成员树、任务依赖与检查器' },
  { id: 'space', label: '3D 空间', hint: '按真实成员工位巡视并定位任务' },
  { id: 'group', label: '工作群', hint: '本地留言或发给总管' },
  { id: 'team', label: '我的团队', hint: '区分真实成员与岗位模板' },
]

export type MissionTab = 'tasks' | 'activity' | 'messages'

export type MissionSelection =
  | { kind: 'member'; ref: string }
  | { kind: 'task'; ref: string }
  | null

// ---------------------------------------------------------------------------
// 来源与口径
// ---------------------------------------------------------------------------

export type TeamSourceTone = 'native' | 'unobserved' | 'failed'

export function teamSourceBadge(
  snapshot: TeamSnapshot | null,
  error: string | null,
): { tone: TeamSourceTone; label: string } {
  if (error || snapshot?.failure) return { tone: 'failed', label: '失败' }
  if (snapshot && snapshot.native.observed) return { tone: 'native', label: '原生观察' }
  return { tone: 'unobserved', label: '尚未观察' }
}

export function memberStatusLabel(status: TeamMemberStatus): string {
  switch (status) {
    case 'running':
      return '运行中'
    case 'idle':
      return '空闲'
    case 'finished':
      return '已结束'
    case 'error':
      return '出错'
    case 'stopped':
      return '已停止'
    default:
      return '状态未知'
  }
}

export type TeamTone = 'running' | 'idle' | 'done' | 'error' | 'muted'

export function memberStatusTone(status: TeamMemberStatus): TeamTone {
  switch (status) {
    case 'running':
      return 'running'
    case 'idle':
      return 'idle'
    case 'finished':
    case 'stopped':
      return 'done'
    case 'error':
      return 'error'
    default:
      return 'muted'
  }
}

export function taskStatusLabel(status: TeamTaskStatus): string {
  switch (status) {
    case 'pending':
      return '待办'
    case 'in_progress':
      return '进行中'
    case 'completed':
      return '已完成'
    default:
      return '已删除'
  }
}

export function taskStatusTone(status: TeamTaskStatus): TeamTone {
  switch (status) {
    case 'pending':
      return 'idle'
    case 'in_progress':
      return 'running'
    case 'completed':
      return 'done'
    default:
      return 'muted'
  }
}

export function memberOutcomeLabel(outcome: TeamMember['lastOutcome']): string | null {
  if (outcome === 'ok') return '上次结果正常'
  if (outcome === 'error') return '上次结果出错'
  return null
}

export interface TeamCounts {
  members: number
  roots: number
  subagents: number
  runningSubagents: number
  tasks: number
  pending: number
  ready: number
  blocked: number
  inProgress: number
  completed: number
  deleted: number
}

export function countTeam(snapshot: TeamSnapshot | null): TeamCounts {
  if (!snapshot) {
    return {
      members: 0,
      roots: 0,
      subagents: 0,
      runningSubagents: 0,
      tasks: 0,
      pending: 0,
      ready: 0,
      blocked: 0,
      inProgress: 0,
      completed: 0,
      deleted: 0,
    }
  }
  const roots = snapshot.members.filter((member) => member.sessionKind === 'root')
  const subagents = snapshot.members.filter((member) => member.sessionKind === 'subagent')
  const tasks = snapshot.tasks.filter((task) => task.status !== 'deleted')
  const pending = tasks.filter((task) => task.status === 'pending')
  return {
    members: snapshot.members.length,
    roots: roots.length,
    subagents: subagents.length,
    runningSubagents: subagents.filter((member) => member.status === 'running').length,
    tasks: tasks.length,
    pending: pending.length,
    ready: pending.filter((task) => task.ready).length,
    blocked: pending.filter((task) => !task.ready).length,
    inProgress: tasks.filter((task) => task.status === 'in_progress').length,
    completed: tasks.filter((task) => task.status === 'completed').length,
    deleted: snapshot.tasks.length - tasks.length,
  }
}

export function describeTeamMode(snapshot: TeamSnapshot | null): string {
  if (!snapshot) return '团队模式未知'
  if (snapshot.mode.status === 'on') return '团队模式已开启'
  if (snapshot.mode.status === 'off') return '团队模式未开启'
  return '团队模式未证实'
}

// ---------------------------------------------------------------------------
// 任务：分组、就绪、拓扑分层
// ---------------------------------------------------------------------------

export interface TaskGroups {
  pendingReady: TeamTask[]
  pendingBlocked: TeamTask[]
  inProgress: TeamTask[]
  completed: TeamTask[]
  deleted: TeamTask[]
  all: TeamTask[]
}

export function groupTasks(tasks: readonly TeamTask[]): TaskGroups {
  const groups: TaskGroups = {
    pendingReady: [],
    pendingBlocked: [],
    inProgress: [],
    completed: [],
    deleted: [],
    all: [],
  }
  for (const task of tasks) {
    if (task.status === 'deleted') {
      groups.deleted.push(task)
      continue
    }
    groups.all.push(task)
    if (task.status === 'pending') {
      if (task.ready) groups.pendingReady.push(task)
      else groups.pendingBlocked.push(task)
    } else if (task.status === 'in_progress') {
      groups.inProgress.push(task)
    } else if (task.status === 'completed') {
      groups.completed.push(task)
    }
  }
  return groups
}

export function firstTaskInStatus(tasks: readonly TeamTask[], status: TeamTaskStatus): TeamTask | null {
  for (const task of tasks) {
    if (task.status === status) return task
  }
  return null
}

export type TaskReadinessCode =
  | 'ready'
  | 'blocked'
  | 'unknown-dep'
  | 'in-progress'
  | 'completed'
  | 'deleted'

export function taskReadiness(
  task: TeamTask,
  tasksByRef: ReadonlyMap<string, TeamTask>,
): { code: TaskReadinessCode; label: string } {
  if (task.status === 'deleted') return { code: 'deleted', label: '已删除' }
  if (task.status === 'completed') return { code: 'completed', label: '已完成' }
  if (task.status === 'in_progress') return { code: 'in-progress', label: '进行中' }
  const unknown = task.blockedBy.some((ref) => {
    const dependency = tasksByRef.get(ref)
    return !dependency || dependency.status === 'deleted'
  })
  if (unknown) return { code: 'unknown-dep', label: '依赖不可见' }
  if (task.ready) return { code: 'ready', label: '可领取' }
  return { code: 'blocked', label: '受阻' }
}

export interface TaskEdge {
  from: string
  to: string
}

export interface TaskGraph {
  levels: TeamTask[][]
  edges: TaskEdge[]
  hasCycle: boolean
  unknownDependencyRefs: Record<string, string[]>
  byRef: Map<string, TeamTask>
}

function uniqueRefs(refs: readonly string[]): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const ref of refs) {
    if (seen.has(ref)) continue
    seen.add(ref)
    out.push(ref)
  }
  return out
}

/**
 * 按前置关系做稳定拓扑分层：同一层保留快照顺序。未知前置不画边、单独标注；
 * 出现非法环时退化为平铺列表（levels 只有一层），原始任务不被修改。
 */
export function buildTaskGraph(tasks: readonly TeamTask[]): TaskGraph {
  const visible = tasks.filter((task) => task.status !== 'deleted')
  const byRef = new Map<string, TeamTask>(visible.map((task) => [task.taskRef, task]))
  const order = new Map<string, number>()
  visible.forEach((task, index) => order.set(task.taskRef, index))

  const unknownDependencyRefs: Record<string, string[]> = {}
  const edges: TaskEdge[] = []
  const indegree = new Map<string, number>()
  const successors = new Map<string, string[]>()
  for (const task of visible) {
    indegree.set(task.taskRef, 0)
    successors.set(task.taskRef, [])
  }
  for (const task of visible) {
    const unknown = uniqueRefs(task.blockedBy).filter((ref) => !byRef.has(ref))
    if (unknown.length > 0) unknownDependencyRefs[task.taskRef] = unknown
    const deps = uniqueRefs(task.blockedBy).filter((ref) => byRef.has(ref))
    for (const dep of deps) {
      edges.push({ from: dep, to: task.taskRef })
      successors.get(dep)!.push(task.taskRef)
      indegree.set(task.taskRef, (indegree.get(task.taskRef) ?? 0) + 1)
    }
  }

  let frontier = visible
    .filter((task) => (indegree.get(task.taskRef) ?? 0) === 0)
    .map((task) => task.taskRef)
  const levelsRefs: string[][] = []
  const processed = new Set<string>()
  while (frontier.length > 0) {
    frontier.sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0))
    levelsRefs.push(frontier)
    for (const ref of frontier) processed.add(ref)
    const next: string[] = []
    for (const ref of frontier) {
      for (const successor of successors.get(ref) ?? []) {
        const remaining = (indegree.get(successor) ?? 0) - 1
        indegree.set(successor, remaining)
        if (remaining === 0) next.push(successor)
      }
    }
    frontier = uniqueRefs(next)
  }
  const hasCycle = processed.size < visible.length
  const sourceByRef = new Map(visible.map((task) => [task.taskRef, task]))
  const levels = hasCycle
    ? visible.length > 0
      ? [visible.slice()]
      : []
    : levelsRefs.map((refs) => refs.map((ref) => sourceByRef.get(ref)!))
  return { levels, edges, hasCycle, unknownDependencyRefs, byRef }
}

// ---------------------------------------------------------------------------
// 成员树与成员任务
// ---------------------------------------------------------------------------

export interface MemberNode {
  member: TeamMember
  depth: number
  parent: TeamMember | null
  orphan: boolean
}

/** 动态父子树：根优先，子成员跟随父节点深度优先；父不可见或成环的成员单列为孤儿。 */
export function buildMemberTree(members: readonly TeamMember[]): MemberNode[] {
  const byRef = new Map(members.map((member) => [member.memberRef, member]))
  const visited = new Set<string>()
  const out: MemberNode[] = []
  const childrenByParent = new Map<string, TeamMember[]>()
  for (const member of members) {
    if (!member.parentRef || member.parentRef === member.memberRef || !byRef.has(member.parentRef)) continue
    const list = childrenByParent.get(member.parentRef) ?? []
    list.push(member)
    childrenByParent.set(member.parentRef, list)
  }
  const visit = (member: TeamMember, depth: number, parent: TeamMember | null, orphan: boolean): void => {
    if (visited.has(member.memberRef)) return
    visited.add(member.memberRef)
    out.push({ member, depth, parent, orphan })
    for (const child of childrenByParent.get(member.memberRef) ?? []) {
      visit(child, depth + 1, member, false)
    }
  }
  const roots = members.filter((member) => member.sessionKind === 'root')
  const others = members.filter((member) => member.sessionKind !== 'root')
  for (const root of roots) visit(root, 0, null, false)
  for (const member of others) {
    if (visited.has(member.memberRef)) continue
    const parent = member.parentRef ? byRef.get(member.parentRef) ?? null : null
    const parentVisible = !!parent && parent.memberRef !== member.memberRef
    if (parentVisible && !visited.has(parent.memberRef)) {
      // 父在另一个根/孤儿分支里，稍后由该分支带入；若最终仍为环，再兜底单列。
      continue
    }
    visit(member, 0, null, true)
  }
  for (const member of members) {
    if (!visited.has(member.memberRef)) visit(member, 0, null, true)
  }
  return out
}

export function tasksForMember(member: TeamMember, tasks: readonly TeamTask[]): TeamTask[] {
  const linked = new Set(member.taskRefs)
  return tasks.filter(
    (task) => task.status !== 'deleted' && (task.ownerRef === member.memberRef || linked.has(task.taskRef)),
  )
}

export function successorTasks(taskRef: string, tasks: readonly TeamTask[]): TeamTask[] {
  return tasks.filter((task) => task.status !== 'deleted' && task.blockedBy.includes(taskRef))
}

export function memberName(members: readonly TeamMember[], ref: string | null | undefined): string | null {
  if (!ref) return null
  return members.find((member) => member.memberRef === ref)?.displayName ?? null
}

export function taskRefsLabel(refs: readonly string[], tasks: readonly TeamTask[]): string[] {
  const byRef = new Map(tasks.map((task) => [task.taskRef, task]))
  return refs.map((ref) => byRef.get(ref)?.subject ?? `依赖不可见（${ref}）`)
}

// ---------------------------------------------------------------------------
// 活动
// ---------------------------------------------------------------------------

export function turnOutcomeLabel(outcome: TeamTurnOutcome): string {
  switch (outcome) {
    case 'completed':
      return '完成'
    case 'aborted':
      return '已中止'
    case 'blocked':
      return '被阻塞'
    case 'error':
      return '出错'
    case 'max-tokens':
      return '达到输出上限'
    case 'interrupted':
      return '被中断'
    default:
      return '结果未知'
  }
}

/** 只展示工具名/状态等脱敏标签，从不读取参数或返回原文。 */
export function activityTitle(activity: TeamActivity): string {
  if (activity.kind === 'tool') {
    return activity.toolName ? `工具 · ${activity.toolName}` : '工具调用'
  }
  return typeof activity.turn === 'number' ? `回合 #${activity.turn}` : '回合记录'
}

export function activityStatusLabel(activity: TeamActivity): string {
  switch (activity.status) {
    case 'started':
      return '已开始'
    case 'done':
      return '完成'
    case 'error':
      return '出错'
    case 'ended':
      return activity.turnOutcome ? turnOutcomeLabel(activity.turnOutcome) : '已结束'
    default:
      return '状态未知'
  }
}

export function activityTone(activity: TeamActivity): TeamTone {
  if (activity.status === 'error') return 'error'
  if (activity.status === 'started') return 'running'
  if (activity.status === 'done') return 'done'
  if (activity.status === 'ended' && activity.turnOutcome === 'error') return 'error'
  return 'muted'
}

export function activityTimeLabel(activity: TeamActivity): string {
  if (activity.timeKnown) return formatClock(activity.occurredAt)
  if (Number.isFinite(activity.observedAt)) return `${formatClock(activity.observedAt)}（观察时间）`
  return '时间未知'
}

export function sortedActivities(activities: readonly TeamActivity[]): TeamActivity[] {
  return activities
    .slice()
    .sort(
      (a, b) =>
        b.occurredAt - a.occurredAt ||
        b.observedAt - a.observedAt ||
        a.activityRef.localeCompare(b.activityRef),
    )
}

export function recentActivities(
  activities: readonly TeamActivity[],
  predicate: (activity: TeamActivity) => boolean,
  limit = 5,
): TeamActivity[] {
  return sortedActivities(activities.filter(predicate)).slice(0, limit)
}

// ---------------------------------------------------------------------------
// 时间与错误文案
// ---------------------------------------------------------------------------

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

export function formatClock(timestamp: number | null | undefined): string {
  if (typeof timestamp !== 'number' || !Number.isFinite(timestamp) || timestamp <= 0) return '时间未知'
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime())) return '时间未知'
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

export function formatDateTime(timestamp: number | null | undefined): string {
  if (typeof timestamp !== 'number' || !Number.isFinite(timestamp) || timestamp <= 0) return '时间未知'
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime())) return '时间未知'
  return `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${formatClock(timestamp)}`
}

export function teamErrorText(error: unknown, fallback: string): string {
  if (error && typeof error === 'object') {
    const failure = (error as { failure?: { message?: unknown } }).failure
    if (failure && typeof failure.message === 'string' && failure.message.trim()) {
      return failure.message.trim().slice(0, 240)
    }
  }
  return fallback
}

/**
 * 只有确定性 4xx（非超时/冲突）或本地校验失败才认为「肯定没送达」；
 * 断网、超时、无法识别的响应、5xx、OUTCOME_UNKNOWN 都按结果未知处理。
 */
export function isUncertainTeamFailure(error: unknown): boolean {
  if (!error || typeof error !== 'object') return true
  const candidate = error as {
    uncertain?: unknown
    kind?: unknown
    status?: unknown
    failure?: { code?: unknown }
  }
  if (candidate.uncertain === true) return true
  if (candidate.kind === 'transport' || candidate.kind === 'invalid-response') return true
  if (candidate.failure?.code === 'OUTCOME_UNKNOWN') return true
  if (typeof candidate.status === 'number' && candidate.status >= 400 && candidate.status < 500) {
    return candidate.status === 408
  }
  return true
}

export function runStateLabel(state: string): string {
  switch (state) {
    case 'accepted':
      return '已受理'
    case 'running':
      return '正在回复'
    case 'stopping':
      return '正在停止'
    case 'completed':
      return '已完成'
    case 'failed':
      return '失败'
    case 'stopped':
      return '已停止'
    default:
      return '结果未知'
  }
}

// ---------------------------------------------------------------------------
// 幂等重试：相同会话 + 相同文本复用 requestId；内容一变即换新号
// ---------------------------------------------------------------------------

export interface TeamAttempt {
  requestId: string
  text: string
  conversationId: string | null
}

export function reuseAttemptRequestId(
  attempt: TeamAttempt | null,
  text: string,
  conversationId: string | null,
): string | null {
  if (!attempt) return null
  if (attempt.text !== text) return null
  if (attempt.conversationId !== conversationId) return null
  return attempt.requestId
}

export function attemptConfirmedBySnapshot(
  snapshot: TeamSnapshot | null,
  attempt: TeamAttempt | null,
  conversationId: string | null,
): boolean {
  if (!snapshot || !attempt) return false
  if (attempt.conversationId !== conversationId) return false
  if (snapshot.scope.conversationId !== null && snapshot.scope.conversationId !== conversationId) return false
  return snapshot.messages.some((message) => message.requestId === attempt.requestId)
}

// ---------------------------------------------------------------------------
// 工作群消息：快照有消息只用快照；否则才只读带出右侧当前会话投影
// ---------------------------------------------------------------------------

export interface ProjectionMessageLike {
  role: 'user' | 'assistant'
  text: string
  runId?: string
}

export interface ProjectionLike {
  conversationId: string | null
  messages: readonly ProjectionMessageLike[]
}

export interface GroupFeedItem {
  key: string
  source: 'snapshot' | 'projection'
  kind: 'note' | 'user' | 'assistant'
  label: string
  text: string
  at: number | null
}

export interface GroupFeed {
  mode: 'snapshot' | 'projection' | 'empty'
  items: GroupFeedItem[]
}

export function buildGroupFeed(
  snapshot: TeamSnapshot | null,
  currentConversationId: string | null,
  projection: ProjectionLike,
): GroupFeed {
  if (snapshot) {
    const messages = snapshot.messages.filter((message) => message.roomId === snapshot.room.id)
    if (messages.length > 0) {
      return {
        mode: 'snapshot',
        items: messages.map((message) => ({
          key: message.messageRef,
          source: 'snapshot',
          kind: message.kind,
          label: message.kind === 'note' ? '本人 · 留言' : '本人 · 发给总管',
          text: message.text,
          at: message.createdAt,
        })),
      }
    }
  }
  const scopeMatches =
    snapshot === null ||
    snapshot.scope.conversationId === null ||
    snapshot.scope.conversationId === currentConversationId
  if (
    currentConversationId !== null &&
    projection.conversationId === currentConversationId &&
    scopeMatches &&
    projection.messages.length > 0
  ) {
    return {
      mode: 'projection',
      items: projection.messages.map((message, index) => ({
        key: `p-${index}-${message.runId ?? ''}`,
        source: 'projection',
        kind: message.role,
        label: message.role === 'user' ? '本人 · 来自右侧当前会话' : '助手 · 来自右侧当前会话',
        text: message.text,
        at: null,
      })),
    }
  }
  return { mode: 'empty', items: [] }
}

// ---------------------------------------------------------------------------
// 岗位模板（本地静态可选项；不是成员，不代表运行状态）
// ---------------------------------------------------------------------------

export interface RoleTemplate {
  key: string
  title: string
  duty: string
  inputs: string
  handoff: string
}

export const ROLE_TEMPLATES: readonly RoleTemplate[] = [
  {
    key: 'lead',
    title: '总管',
    duty: '列明交付清单，提请确认，建立依赖，按容量派发、催办并收齐复核。',
    inputs: '本人目标、项目、授权边界、能力与预算',
    handoff: '向本人交版本汇总、未完成事项和证据；缺授权先问，不代人采纳。',
  },
  {
    key: 'product',
    title: '产品策划',
    duty: '列事实、场景、卖点、适用人群和禁说项，每条附来源，假设单列。',
    inputs: '已确认规格、产品母文档、获准案例',
    handoff: '给生产岗同一版卖点清单；规格冲突退总管，不自行选价格。',
  },
  {
    key: 'writer',
    title: '内容创作（写作）',
    duty: '生成不同切口，给出标题、正文、引用与待核项，按审核行号修改。',
    inputs: '卖点清单、渠道人设规则、内容模板',
    handoff: '给审核岗文稿版本；不跨渠道套规则，不发布。',
  },
  {
    key: 'designer',
    title: '视觉设计',
    duty: '选版式、列图位、核文字和素材权；仅有实际能力才出图，没出图不假称有海报。',
    inputs: '已核卖点、授权素材、尺寸、文字槽位',
    handoff: '给审核岗版式稿或图片引用，标清类型。',
  },
  {
    key: 'commerce',
    title: '电商转化',
    duty: '分屏安排主张、证据、参数、行动提示，核对规格与优惠。',
    inputs: '产品事实、卖点、限制、获准图位',
    handoff: '给审核岗详情页结构、文案、缺图清单；不虚构库存、评价和成交数据。',
  },
  {
    key: 'sales',
    title: '私域销售',
    duty: '形成客户问题、回答、需人工跟进项，拒绝无依据承诺。',
    inputs: '适用条件、FAQ、条款、允许措辞',
    handoff: '给审核岗问答与风险点；不接触真实客户、不向外部平台发消息。',
  },
  {
    key: 'reviewer',
    title: '合规审核（审核）',
    duty: '逐项给出位置、依据、严重程度、修法及复核结论。',
    inputs: '待审版本、事实依据、渠道和禁语',
    handoff: '给总管问题清单，定向退作者；没证据标“需核实”，不是最终验收。',
  },
]

function draftFooter(): string {
  return '（本地草稿，未发送、未创建成员；是否发送由本人确认。）'
}

/** 把生成的参考草稿追加到群输入，不覆盖用户已经写的内容；不发送。 */
export function appendDraft(existing: string, addition: string): string {
  const current = existing.replace(/\s+$/, '')
  if (!current.trim()) return addition
  return `${current}\n\n${addition}`
}

export function templateDraft(template: RoleTemplate): string {
  return [
    `【岗位草案】${template.title}`,
    `职责：${template.duty}`,
    `需要输入：${template.inputs}`,
    `交付去向：${template.handoff}`,
    draftFooter(),
  ].join('\n')
}

export function memberContactDraft(member: TeamMember): string {
  return [`【联系成员】${member.displayName}（${member.roleLabel}）`, draftFooter()].join('\n')
}

export interface TaskDraftContext {
  ownerName: string | null
  tasksByRef: ReadonlyMap<string, TeamTask>
  members: readonly TeamMember[]
}

export function taskDraft(task: TeamTask, context: TaskDraftContext): string {
  const readiness = taskReadiness(task, context.tasksByRef)
  const dependencies = task.blockedBy.map((ref) => {
    const dependency = context.tasksByRef.get(ref)
    if (!dependency) return `依赖不可见（${ref}）`
    return `${dependency.subject}（${taskStatusLabel(dependency.status)}）`
  })
  const owner = context.ownerName
    ? context.ownerName
    : task.ownerRef
      ? `未在当前快照中找到的负责人（${task.ownerRef}）`
      : '待定（未指派）'
  return [
    `【任务安排】${task.subject}`,
    `状态：${taskStatusLabel(task.status)} · ${readiness.label} · 修订 ${task.revision}`,
    `负责人：${owner}`,
    `描述：${task.description.trim() || '（无描述）'}`,
    `前置依赖：${dependencies.length > 0 ? dependencies.join('；') : '无'}`,
    `写入范围：${task.writeScopes.length > 0 ? task.writeScopes.join('、') : '未声明'}`,
    draftFooter(),
  ].join('\n')
}

// ---------------------------------------------------------------------------
// 3D 工位：按成员引用稳定排序动态分配，根在中央/后方；不预置任何固定角色
// ---------------------------------------------------------------------------

export interface SeatAssignment {
  memberRef: string
  x: number
  z: number
  isRoot: boolean
}

export function assignSeats(members: readonly TeamMember[]): SeatAssignment[] {
  const roots = members.filter((member) => member.sessionKind === 'root')
  const subagents = members
    .filter((member) => member.sessionKind !== 'root')
    .slice()
    .sort((a, b) => a.memberRef.localeCompare(b.memberRef))
  const out: SeatAssignment[] = []
  roots.forEach((member, index) => {
    out.push({
      memberRef: member.memberRef,
      x: (index - (roots.length - 1) / 2) * 3.4,
      z: -1.7,
      isRoot: true,
    })
  })
  const perRow = 5
  subagents.forEach((member, index) => {
    const row = Math.floor(index / perRow)
    const col = index % perRow
    out.push({
      memberRef: member.memberRef,
      x: (col - (perRow - 1) / 2) * 2.25,
      z: 1.0 + row * 2.0,
      isRoot: false,
    })
  })
  return out
}
