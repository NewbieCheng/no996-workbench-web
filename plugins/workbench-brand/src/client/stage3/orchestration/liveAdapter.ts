/**
 * Live read-only adapter that maps real Stage 3 backend projections
 * (`/api/agentTeams/*`, `sessionStatus`, `Stage3Template`, `NativeTask[]`)
 * into the unified `OrchestrationSnapshot` consumed by all 3 views.
 *
 * No fake tasks, no fake running states, no fake reviews.
 */
import type { NativeMember, NativeTask, Stage3Role, Stage3Template } from '../api.ts'
import { WORK_DEPARTMENTS, workDepartmentOf } from '../organization.ts'
import type {
  CommandNode,
  NodeRunStatus,
  OrchestrationAgentNode,
  OrchestrationDepartment,
  OrchestrationEventItem,
  OrchestrationFlowEdge,
  OrchestrationLogEntry,
  OrchestrationRecentTask,
  OrchestrationReviewItem,
  OrchestrationSnapshot,
  OrchestrationTransfer,
  WorkspaceTelemetrySnapshot,
} from './types.ts'

export interface LiveOrchestrationInput {
  readonly template: Stage3Template | null
  readonly roles: readonly Stage3Role[]
  readonly boundMembers: Record<string, NativeMember>
  readonly tasks: readonly NativeTask[]
  readonly runningSessionIds: readonly string[]
  readonly rootSessionId: string
  readonly architectureName: string
  readonly transfer?: { readonly from: string; readonly to: string; readonly seq: number; readonly label: string }
  readonly knowledgeAssetCount?: number
  readonly connectedSources?: number
  readonly totalSources?: number
  readonly telemetry?: WorkspaceTelemetrySnapshot | null
  readonly extraLogs?: readonly OrchestrationLogEntry[]
  readonly extraReviews?: readonly OrchestrationReviewItem[]
}

const TASK_STATUS_LABELS: Readonly<Record<string, string>> = Object.freeze({
  pending: '待处理',
  in_progress: '执行中',
  waiting: '待审阅',
  completed: '已完成',
  blocked: '阻塞',
})

export function liveTaskStatusLabel(status: string | undefined): string {
  return (status && TASK_STATUS_LABELS[status]) || '状态未提供'
}

function commandNode(agents: readonly OrchestrationAgentNode[], id: 'advisor' | 'dispatcher'): CommandNode {
  const name = id === 'advisor' ? '总参谋' : '调度员'
  const members = agents.filter(agent => agent.departmentId === id)
  const agent = members.find(item => item.status === 'running')
    ?? members.find(item => item.status === 'queued' || item.status === 'blocked') ?? members.at(-1)
  if (!agent) return { name, statusText: '可调用 · 尚未创建', active: false }
  return { name, roleId: agent.roleId, statusText: agent.currentAction, active: agent.status === 'running' }
}

function statusFromTasks(roleTasks: readonly NativeTask[], isRunning: boolean): NodeRunStatus {
  if (isRunning) return 'running'
  if (roleTasks.some((t) => t.status === 'in_progress')) return 'running'
  if (roleTasks.some((t) => t.status === 'pending' || t.status === 'waiting')) return 'queued'
  if (roleTasks.some((t) => t.status === 'blocked')) return 'blocked'
  if (roleTasks.length > 0 && roleTasks.every((t) => t.status === 'completed')) return 'done'
  return 'idle'
}

export function buildLiveOrchestrationSnapshot(input: LiveOrchestrationInput): OrchestrationSnapshot {
  const { boundMembers, runningSessionIds, rootSessionId, architectureName, transfer } = input
  const roles = input.roles.filter(role => boundMembers[role.id]?.id)
  // The official board represents dependency waits as pending + ready=false.
  const tasks = input.tasks.map(task => task.status === 'pending' && task.ready === false
    ? { ...task, status: 'blocked' } : task)
  const runningSet = new Set(runningSessionIds)
  const memberToRole = new Map<string, Stage3Role>()
  const nodeByRole = new Map<string, string>()
  for (const role of roles) {
    const member = boundMembers[role.id]
    memberToRole.set(member.id, role)
    nodeByRole.set(role.id, role.lead ? 'boss' : workDepartmentOf({
      ...role, roleId: role.id, memberName: member.name, presetId: member.agentPreset ?? role.presetId,
    }))
  }

  // The six departments are the real organization definition and are always
  // present, including before any member or task exists (standby state).
  const departments: OrchestrationDepartment[] = WORK_DEPARTMENTS.map((dept) => ({
    id: dept.id,
    name: dept.name,
    badgeChar: dept.badgeChar,
    summary: dept.summary,
    accent: dept.accent,
    memberRoleIds: roles.filter((role) => nodeByRole.get(role.id) === dept.id).map((role) => role.id),
  }))

  const agents: OrchestrationAgentNode[] = roles.map((role) => {
    const member = boundMembers[role.id]
    const roleTasks = member ? tasks.filter((t) => t.ownerId === member.id) : []
    const isRunning = Boolean(member?.id && runningSet.has(member.id))
    const status = statusFromTasks(roleTasks, isRunning)
    const doneCount = roleTasks.filter((t) => t.status === 'completed').length
    // Only a real completed/total task ratio is shown; never derive a made-up percentage.
    const progress = roleTasks.length > 0 ? Math.round((doneCount / roleTasks.length) * 100) : undefined
    const activeTask = roleTasks.find((t) => t.status === 'in_progress')
      ?? roleTasks.find((t) => t.status === 'pending' || t.status === 'waiting')
      ?? roleTasks.find((t) => t.status === 'blocked')
    const deptId = role.lead ? 'dept-lead' : nodeByRole.get(role.id)!
    const presetId = member.agentPreset ?? role.presetId

    return {
      roleId: role.id,
      departmentId: deptId,
      name: member?.label || member?.name || role.name,
      roleTitle: role.name,
      presetId,
      panelId: presetId === 'openfilm-video-editing' ? 'no996-openfilm' : undefined,
      workstation: role.workstation,
      status,
      currentAction: activeTask
        ? `${liveTaskStatusLabel(activeTask.status)}：${activeTask.subject || activeTask.id}`
        : isRunning
          ? '会话运行中…'
          : status === 'done' ? `已完成 ${doneCount} 项任务` : '待命中',
      ...(progress !== undefined ? { progress } : {}),
      steps: roleTasks.map((t) => ({
        id: t.id,
        label: t.subject || t.id,
        status: t.status === 'completed' ? 'done' : t.status === 'in_progress' ? 'running' : 'pending',
        detail: t.description || undefined,
      })),
      // A completed board task is not an attachment or a verified deliverable.
      deliverables: [],
      handoffTo: role.handoffTo ?? [],
    }
  })

  const edges: OrchestrationFlowEdge[] = []
  // Ownership changes arrive as real session IDs. Never light a command edge
  // just because an unrelated worker is busy or has historical completions.
  const nodeForSession = (id: string) => nodeByRole.get(memberToRole.get(id)?.id ?? '')
  const from = transfer && nodeForSession(transfer.from)
  const to = transfer && nodeForSession(transfer.to)
  const activeTransfer: OrchestrationTransfer | undefined = from && to && from !== 'unassigned' && to !== 'unassigned'
    ? transfer : undefined
  const linked = (source: string, target: string) => from === source && to === target

  edges.push({
    id: 'boss-to-advisor',
    fromId: 'boss',
    toId: 'advisor',
    direction: 'dispatch',
    active: linked('boss', 'advisor'),
    label: '方向与目标',
  })
  edges.push({
    id: 'advisor-to-dispatcher',
    fromId: 'advisor',
    toId: 'dispatcher',
    direction: 'dispatch',
    active: linked('advisor', 'dispatcher'),
    label: '拆解交办',
  })
  edges.push({
    id: 'advisor-to-boss',
    fromId: 'advisor',
    toId: 'boss',
    direction: 'report',
    active: linked('advisor', 'boss'),
    label: '成果回报',
  })

  for (const dept of departments) {
    edges.push({
      id: `dispatcher-${dept.id}`,
      fromId: 'dispatcher',
      toId: dept.id,
      direction: 'dispatch',
      active: linked('dispatcher', dept.id),
    })
    edges.push({
      id: `${dept.id}-advisor`,
      fromId: dept.id,
      toId: 'advisor',
      direction: 'report',
      active: linked(dept.id, 'advisor'),
    })
  }

  if (activeTransfer && from && to && from !== to && !edges.some(edge => edge.active)) {
    edges.push({ id: `handoff-${from}-${to}`, fromId: from, toId: to, direction: 'handoff', active: true })
  }

  const reviews: OrchestrationReviewItem[] = [
    ...tasks
      .filter((t) => t.status === 'waiting')
      .map((t) => {
        const ownerRole = t.ownerId ? memberToRole.get(t.ownerId) : undefined
        const deptId = ownerRole ? nodeByRole.get(ownerRole.id)! : 'unassigned'
        return {
          id: t.id,
          taskId: t.id,
          departmentId: deptId,
          departmentName: WORK_DEPARTMENTS.find((dept) => dept.id === deptId)?.name ?? '待审任务',
          roleId: ownerRole?.id ?? 'lead',
          title: t.subject || t.id,
          subtitle: t.description || '来自实时共享任务板',
          status: 'pending' as const,
          deliverableSummary: t.description || '请前往原会话或工作群核验并拍板。',
        }
      }),
    ...(input.extraReviews ?? []),
  ]

  const events: OrchestrationEventItem[] = tasks.slice(0, 8).map((t) => {
    const ownerRole = t.ownerId ? memberToRole.get(t.ownerId) : undefined
    return {
      id: t.id,
      kind: t.status === 'completed' ? 'completed' : t.status === 'in_progress' ? 'running' : 'dispatch',
      label: `${t.subject || t.id}`,
      actorName: ownerRole?.name || t.ownerName || '未认领',
      timestamp: typeof t.revision === 'number' ? `v${t.revision}` : '实时',
      roleId: ownerRole?.id,
    }
  })

  const taskLogs: OrchestrationLogEntry[] = tasks.slice(0, 12).map((t) => {
    const ownerRole = t.ownerId ? memberToRole.get(t.ownerId) : undefined
    return {
      id: `task-log-${t.id}`,
      category: 'agent',
      title: t.subject || t.id,
      summary: t.description || `状态：${liveTaskStatusLabel(t.status)}`,
      actor: ownerRole?.name || t.ownerName || '未认领',
      status: t.status === 'completed' ? 'ok' : t.status === 'in_progress' ? 'running' : t.status === 'blocked' ? 'error' : 'warn',
      timestamp: typeof t.revision === 'number' ? `v${t.revision}` : '实时',
      target: ownerRole?.id ? { kind: 'role', id: ownerRole.id } : undefined,
    }
  })

  const recentTasks: OrchestrationRecentTask[] = tasks.slice(-6).reverse().map((t) => {
    const ownerRole = t.ownerId ? memberToRole.get(t.ownerId) : undefined
    const ownerMember = t.ownerId ? Object.values(boundMembers).find((member) => member.id === t.ownerId) : undefined
    return {
      id: t.id,
      title: t.subject || t.id,
      status: t.status || '',
      statusLabel: liveTaskStatusLabel(t.status),
      ownerName: ownerRole?.name || ownerMember?.label || ownerMember?.name || t.ownerName || undefined,
      ...(typeof t.revision === 'number' ? { revision: t.revision } : {}),
      ...(t.status === 'blocked' ? { blocked: true } : {}),
    }
  })

  const telemetry = input.telemetry ?? undefined
  const kbDocs = telemetry?.knowledge.state === 'connected' ? telemetry.knowledge.documentCount : 0
  const memDocs = telemetry?.memory.state === 'connected' ? telemetry.memory.documentCount : 0
  const knowledgeAssetTotal = input.knowledgeAssetCount ?? (telemetry ? kbDocs + memDocs : 0)
  const pendingProposalCount = telemetry?.memory.state === 'connected' ? telemetry.memory.pendingProposals : 0
  const connectedCount = input.connectedSources ?? (telemetry ? telemetry.sources.filter((s) => s.connected).length : rootSessionId ? 1 : 0)
  const totalCount = input.totalSources ?? (telemetry ? telemetry.sources.length : 5)

  const activityLogs: OrchestrationLogEntry[] = [
    ...(input.extraLogs ?? []),
    ...taskLogs,
  ].slice(0, 32)

  return {
    source: 'live',
    scenarioTitle: `${architectureName || '实时团队'} · 协作全景`,
    scenarioSubtitle: roles.some(role => role.lead) ? '已绑定主会话 · 点击已创建岗位查看详情' : '尚未绑定主会话 · 当前为架构预览',
    ownerTitle: '总控 · 拍板定方向',
    ownerSubtitle: '调度员查证后交成品，总参谋汇总结果给你',
    advisor: commandNode(agents, 'advisor'),
    dispatcher: commandNode(agents, 'dispatcher'),
    kpi: {
      departmentsCount: WORK_DEPARTMENTS.length,
      rolesCount: roles.length,
      knowledgeAssets: knowledgeAssetTotal,
      pendingReviews: reviews.length + pendingProposalCount,
      runningCount: tasks.filter((t) => t.status === 'in_progress').length,
      completedCount: tasks.filter((t) => t.status === 'completed').length,
      connectedSources: connectedCount,
      totalSources: totalCount,
    },
    departments,
    agents,
    edges,
    reviews,
    events,
    groupMessages: [],
    recentTasks,
    activeTransfer,
    telemetry,
    activityLogs,
  }
}
