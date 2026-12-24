/**
 * Work-group pure model: labels, list filtering, demo playbook filtering and
 * the recipient/header decision shared by the WeChat-like work-group view.
 * Member routing still goes through `agentRouting.ts` — never a local guess.
 */
import type { NativeMember, NativeTask, Stage3Role } from '../api.ts'
import { resolveAgentEntry, type ResolvedAgent } from '../agentRouting.ts'
import type {
  OrchestrationAgentNode,
  OrchestrationGroupMessage,
  OrchestrationSnapshot,
} from '../orchestration/types.ts'

export const STATUS_LABEL: Record<string, string> = {
  pending: '待办', in_progress: '进行中', completed: '已完成', blocked: '受阻', waiting: '待处理',
}

export function memberLabel(member: NativeMember): string {
  return member.label || member.name || member.id
}

export function ownedBy(tasks: readonly NativeTask[], member?: NativeMember): NativeTask[] {
  return member ? tasks.filter((task) => task.ownerId === member.id) : []
}

export interface GroupRoutingOptions {
  readonly visibleMemberIds: readonly string[]
}

export function routingOptionsOf(members: readonly NativeMember[]): GroupRoutingOptions {
  return { visibleMemberIds: members.map((member) => member.id) }
}

export function filterRoles(
  roles: readonly Stage3Role[],
  boundMembers: Record<string, NativeMember>,
  query: string,
): Stage3Role[] {
  const q = query.trim().toLowerCase()
  if (!q) return roles as Stage3Role[]
  return roles.filter((r) =>
    r.name.toLowerCase().includes(q)
    || (r.duty ?? '').toLowerCase().includes(q)
    || (boundMembers[r.id] && memberLabel(boundMembers[r.id]!).toLowerCase().includes(q)),
  )
}

export function demoAgentsFor(
  orchestration: OrchestrationSnapshot,
  query: string,
): readonly OrchestrationAgentNode[] {
  const q = query.trim().toLowerCase()
  return orchestration.agents.filter((a) =>
    !q || a.name.toLowerCase().includes(q) || a.roleTitle.toLowerCase().includes(q) || a.currentAction.toLowerCase().includes(q),
  )
}

export function selectedDemoAgentOf(
  orchestration: OrchestrationSnapshot,
  activeGroupRoleId: string,
): OrchestrationAgentNode | null {
  return activeGroupRoleId ? orchestration.agents.find((a) => a.roleId === activeGroupRoleId) ?? null : null
}

export function visibleGroupMessages(
  orchestration: OrchestrationSnapshot,
  selectedDemoAgent: OrchestrationAgentNode | null,
): readonly OrchestrationGroupMessage[] {
  return selectedDemoAgent
    ? orchestration.groupMessages.filter((m) =>
        m.senderRoleId === selectedDemoAgent.roleId
        || m.channelRoleId === selectedDemoAgent.roleId
        || m.handoffTo?.includes(selectedDemoAgent.name))
    : orchestration.groupMessages
}

export interface GroupViewStateInput {
  readonly roles: readonly Stage3Role[]
  readonly members: readonly NativeMember[]
  readonly boundMembers: Record<string, NativeMember>
  readonly boundSessionId: string
  readonly runningSessionIds: readonly string[]
  readonly tasks: readonly NativeTask[]
  readonly activeGroupRoleId: string
  readonly architectureName: string
}

export interface GroupViewState {
  readonly activeRole: Stage3Role | null
  readonly activeMember?: NativeMember
  readonly activeEntry: ResolvedAgent | null
  readonly activeContinuable: boolean
  readonly activeUnavailable: boolean
  readonly activeUnavailableText: string
  readonly recipientKind: 'member' | 'lead' | 'none'
  readonly isGroupRunning: boolean
  readonly inProgressCount: number
  readonly headerTitle: string
  readonly headerSubtitle: string | undefined
}

export function resolveGroupViewState(input: GroupViewStateInput): GroupViewState {
  const {
    roles, members, boundMembers, boundSessionId, runningSessionIds, tasks,
    activeGroupRoleId, architectureName,
  } = input
  const routingOptions = routingOptionsOf(members)
  const activeRole = activeGroupRoleId ? roles.find((r) => r.id === activeGroupRoleId) ?? null : null
  const activeMember = activeRole ? boundMembers[activeRole.id] : undefined
  const activeEntry = activeRole ? resolveAgentEntry(activeRole.id, roles, boundMembers, boundSessionId, routingOptions) : null
  const activeContinuable = Boolean(activeEntry && !activeEntry.isLead && activeEntry.isContinuable && activeEntry.sessionTarget)
  const activeUnavailable = Boolean(activeRole && !activeRole.lead && !activeContinuable)
  const activeUnavailableText = activeUnavailable
    ? activeEntry?.unavailableReason ?? '该成员不可续聊，请由主管处理'
    : ''
  const recipientKind: 'member' | 'lead' | 'none' = activeContinuable ? 'member' : boundSessionId ? 'lead' : 'none'
  const isGroupRunning = runningSessionIds.includes(boundSessionId)
  const inProgressCount = tasks.filter((t) => t.status === 'in_progress').length

  const headerTitle = activeContinuable && activeRole
    ? `${activeRole.name} · 专属会话`
    : `${architectureName}工作群 (${roles.length || 1})`

  const headerSubtitle = activeContinuable && activeRole
    ? activeRole.duty
    : activeUnavailable && activeRole
      ? activeUnavailableText
      : activeRole?.lead
        ? `当前聚焦：团队主管 · 将发给：团队主管`
        : inProgressCount > 0
          ? `${inProgressCount} 项任务进行中 · 共 ${tasks.length} 项共享任务`
          : tasks.length > 0
            ? `共 ${tasks.length} 项共享任务 · 当前收件：团队主管`
            : '下方为官方对话输入框，消息发给团队主管；按架构派工请用「按当前架构派工」'

  return {
    activeRole,
    activeMember,
    activeEntry,
    activeContinuable,
    activeUnavailable,
    activeUnavailableText,
    recipientKind,
    isGroupRunning,
    inProgressCount,
    headerTitle,
    headerSubtitle,
  }
}
