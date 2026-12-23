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

function classifyDept(role: Stage3Role): string {
  return workDepartmentOf({
    roleId: role.id,
    name: role.name,
    duty: role.duty,
    brief: role.brief,
    presetId: role.presetId,
    reviewer: role.reviewer,
    lead: role.lead,
  })
}

function statusFromTasks(roleTasks: readonly NativeTask[], isRunning: boolean): NodeRunStatus {
  if (isRunning) return 'running'
  if (roleTasks.some((t) => t.status === 'blocked')) return 'blocked'
  if (roleTasks.some((t) => t.status === 'in_progress')) return 'running'
  if (roleTasks.some((t) => t.status === 'pending' || t.status === 'waiting')) return 'queued'
  if (roleTasks.length > 0 && roleTasks.every((t) => t.status === 'completed')) return 'done'
  return 'idle'
}

export function buildLiveOrchestrationSnapshot(input: LiveOrchestrationInput): OrchestrationSnapshot {
  const { roles, boundMembers, tasks, runningSessionIds, rootSessionId, architectureName, transfer } = input
  const runningSet = new Set(runningSessionIds)
  const memberToRole = new Map<string, Stage3Role>()
  for (const role of roles) {
    const member = boundMembers[role.id]
    if (member?.id) memberToRole.set(member.id, role)
  }

  // The six departments are the real organization definition and are always
  // present, including before any member or task exists (standby state).
  const departments: OrchestrationDepartment[] = WORK_DEPARTMENTS.map((dept) => ({
    id: dept.id,
    name: dept.name,
    badgeChar: dept.badgeChar,
    summary: dept.summary,
    accent: dept.accent,
    memberRoleIds: roles.filter((role) => !role.lead && classifyDept(role) === dept.id).map((role) => role.id),
  }))

  const agents: OrchestrationAgentNode[] = roles.map((role) => {
    const member = boundMembers[role.id]
    const roleTasks = member ? tasks.filter((t) => t.ownerId === member.id) : []
    const isRunning = Boolean(member?.id && runningSet.has(member.id))
    const status = statusFromTasks(roleTasks, isRunning)
    const doneCount = roleTasks.filter((t) => t.status === 'completed').length
    // Only a real completed/total task ratio is shown; never derive a made-up percentage.
    const progress = roleTasks.length > 0 ? Math.round((doneCount / roleTasks.length) * 100) : undefined
    const activeTask = roleTasks.find((t) => t.status === 'in_progress') ?? roleTasks.find((t) => t.status === 'pending')
    const deptId = role.lead ? 'dept-lead' : classifyDept(role)

    return {
      roleId: role.id,
      departmentId: deptId,
      name: member?.label || member?.name || role.name,
      roleTitle: role.name,
      presetId: role.presetId,
      panelId: role.presetId === 'openfilm-video-editing' ? 'no996-openfilm' : undefined,
      workstation: role.workstation,
      status,
      currentAction: activeTask
        ? `${activeTask.status === 'in_progress' ? '执行中' : '待办'}：${activeTask.subject || activeTask.id}`
        : isRunning
          ? '会话运行中…'
          : role.duty || '待命中',
      ...(progress !== undefined ? { progress } : {}),
      steps: roleTasks.map((t) => ({
        id: t.id,
        label: t.subject || t.id,
        status: t.status === 'completed' ? 'done' : t.status === 'in_progress' ? 'running' : 'pending',
        detail: t.description || undefined,
      })),
      deliverables: roleTasks
        .filter((t) => t.status === 'completed')
        .map((t) => ({
          id: t.id,
          title: t.subject || t.id,
          kind: deptId === 'dept-video' ? 'video' : deptId === 'dept-visual' ? 'image' : 'doc',
          summary: t.description || '已完成并提交共享任务板。',
        })),
      handoffTo: role.handoffTo ?? [],
    }
  })

  const edges: OrchestrationFlowEdge[] = []
  const anyRunning = runningSet.size > 0 || tasks.some((t) => t.status === 'in_progress')
  const leadActive = runningSet.has(rootSessionId) || anyRunning

  edges.push({
    id: 'boss-to-advisor',
    fromId: 'boss',
    toId: 'advisor',
    direction: 'dispatch',
    active: leadActive,
    label: '方向与目标',
  })
  edges.push({
    id: 'advisor-to-dispatcher',
    fromId: 'advisor',
    toId: 'dispatcher',
    direction: 'dispatch',
    active: anyRunning,
    label: '拆解交办',
  })
  edges.push({
    id: 'advisor-to-boss',
    fromId: 'advisor',
    toId: 'boss',
    direction: 'report',
    active: tasks.some((t) => t.status === 'completed'),
    label: '成果回报',
  })

  for (const dept of departments) {
    const deptAgents = agents.filter((a) => a.departmentId === dept.id)
    const deptRunning = deptAgents.some((a) => a.status === 'running' || a.status === 'queued')
    const deptDone = deptAgents.some((a) => a.status === 'done')
    edges.push({
      id: `dispatcher-${dept.id}`,
      fromId: 'dispatcher',
      toId: dept.id,
      direction: 'dispatch',
      active: deptRunning,
    })
    edges.push({
      id: `${dept.id}-advisor`,
      fromId: dept.id,
      toId: 'advisor',
      direction: 'report',
      active: deptDone,
    })
  }

  for (const role of roles) {
    for (const targetId of role.handoffTo ?? []) {
      const fromAgent = agents.find((a) => a.roleId === role.id)
      const toAgent = agents.find((a) => a.roleId === targetId)
      if (!fromAgent || !toAgent || fromAgent.departmentId === toAgent.departmentId) continue
      const edgeId = `handoff-${fromAgent.departmentId}-${toAgent.departmentId}`
      if (!edges.some((e) => e.id === edgeId)) {
        edges.push({
          id: edgeId,
          fromId: fromAgent.departmentId,
          toId: toAgent.departmentId,
          direction: 'handoff',
          active: fromAgent.status === 'done' || toAgent.status === 'running',
        })
      }
    }
  }

  const reviews: OrchestrationReviewItem[] = [
    ...tasks
      .filter((t) => t.status === 'waiting' || (t.status === 'pending' && t.ownerId && memberToRole.get(t.ownerId)?.reviewer))
      .map((t) => {
        const ownerRole = t.ownerId ? memberToRole.get(t.ownerId) : undefined
        const deptId = ownerRole ? classifyDept(ownerRole) : 'dept-legal'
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
      kind: t.status === 'completed' ? 'delivered' : t.status === 'in_progress' ? 'running' : 'dispatch',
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
      category: t.status === 'completed' ? 'delivery' : 'agent',
      title: t.subject || t.id,
      summary: t.description || `状态：${t.status === 'completed' ? '已完成' : t.status === 'in_progress' ? '执行中' : t.status === 'waiting' ? '待审阅' : '待办'}`,
      actor: ownerRole?.name || t.ownerName || '未认领',
      status: t.status === 'completed' ? 'ok' : t.status === 'in_progress' ? 'running' : t.status === 'blocked' ? 'error' : 'warn',
      timestamp: typeof t.revision === 'number' ? `v${t.revision}` : '实时',
      target: ownerRole?.id ? { kind: 'role', id: ownerRole.id } : undefined,
    }
  })

  const recentTasks: OrchestrationRecentTask[] = tasks.slice(0, 6).map((t) => {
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

  const activeTransfer: OrchestrationTransfer | undefined = transfer
    ? { from: transfer.from, to: transfer.to, seq: transfer.seq, label: transfer.label }
    : undefined

  return {
    source: 'live',
    scenarioTitle: `${architectureName || '实时团队'} · 协作全景`,
    scenarioSubtitle: rootSessionId ? '已连接真实团队会话与共享任务板（点击节点查看详情）' : '尚未绑定主会话 · 当前为架构预览，可开启「演示模式」体验全链路联动',
    ownerTitle: '总控 · 拍板定方向',
    ownerSubtitle: '调度员查证后交成品，总参谋汇总结果给你',
    advisor: {
      name: '总参谋',
      statusText: tasks.some((t) => t.status === 'completed') ? '汇总成果' : '在岗待命',
      active: tasks.some((t) => t.status === 'completed'),
    },
    dispatcher: {
      name: '调度员',
      statusText: anyRunning ? '执行调度中' : '在岗待命',
      active: anyRunning,
    },
    kpi: {
      departmentsCount: WORK_DEPARTMENTS.length,
      rolesCount: roles.length,
      knowledgeAssets: knowledgeAssetTotal,
      pendingReviews: reviews.length + pendingProposalCount,
      runningCount: agents.filter((a) => a.status === 'running').length,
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
