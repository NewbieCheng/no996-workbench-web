import { BUILTIN_DEMO_SCENARIOS } from '../orchestration/demoScenarios.ts'
import { validateScenarioJson } from '../orchestration/demoEngine.ts'
import type { OrchestrationAgentNode, OrchestrationScenario, OrchestrationSnapshot } from '../orchestration/types.ts'
import type { NativeMember, NativeTask, SessionSummaryLite, Stage3Role, Stage3Template } from '../api.ts'
import type { ResolvedAgent } from '../agentRouting.ts'
import type { Stage3RunState } from '../Stage3ComposerHost.tsx'
import type { Projection } from './types.ts'
import {
  DEFAULT_STAGE3_MODE,
  homeStorageKeys,
  isStage3Mode,
  isTeamArchitecture,
  type Stage3Mode,
} from './config.ts'
import { TEAM_LEAD_PRESET } from '../../../../../../shared/team-presets.ts'
import type { TeamArchitecture } from '../../../../../../shared/team-architectures.ts'

export type HomeState = 'error' | 'unbound' | 'loading' | 'ready' | 'disabled'

/** Legacy demo-snapshot fields kept read-only for backward-compatible labels. */
type LegacyDemoSnapshot = OrchestrationSnapshot & {
  readonly stageTitle?: string
  readonly advisorName?: string
  readonly dispatcherName?: string
  readonly title?: string
  readonly subtitle?: string
}

export function describe(e: unknown): string {
  return e instanceof TypeError && /fetch|network/i.test(e.message)
    ? '工作台连接中断，请在恢复后核对任务。' : e instanceof Error ? e.message : String(e)
}

export function splitDispatchLines(value: string): string[] {
  return value.split(/\r?\n/).map(line => line.trim()).filter(Boolean)
}

export function formatSessionMeta(session: SessionSummaryLite): string {
  const shortId = session.id.length > 6 ? session.id.slice(-6) : session.id
  if (typeof session.updatedAt === 'number' && Number.isFinite(session.updatedAt) && session.updatedAt > 0) {
    const d = new Date(session.updatedAt)
    const hh = String(d.getHours()).padStart(2, '0')
    const mm = String(d.getMinutes()).padStart(2, '0')
    return `#${shortId} · ${hh}:${mm}`
  }
  return `#${shortId}`
}

export function readDefaultMode(key: string): Stage3Mode {
  try {
    const id = localStorage.getItem(key)
    if (isStage3Mode(id)) return id
  } catch { /* Storage is optional for previews. */ }
  return DEFAULT_STAGE3_MODE
}

export function readPlan(key: string): TeamArchitecture | undefined {
  try {
    const id = localStorage.getItem(key)
    if (isTeamArchitecture(id)) return id
  } catch { /* Storage is optional for previews. */ }
  return undefined
}

export function readPlanForRoot(pin: string, root: string, fallback: TeamArchitecture): TeamArchitecture {
  return readPlan(homeStorageKeys(pin).planForRoot(root)) ?? fallback
}

export function readSavedDemoScenario(pin: string): OrchestrationScenario | null {
  try {
    const saved = localStorage.getItem(homeStorageKeys(pin).demoScenario)
    if (!saved) return null
    const parsed = validateScenarioJson(saved)
    return parsed.ok ? parsed.scenario : null
  } catch {
    return null
  }
}

export function resolveActiveScenario(customScenario: OrchestrationScenario | null, demoScenarioId: string): OrchestrationScenario {
  if (customScenario && demoScenarioId === 'custom') return customScenario
  return BUILTIN_DEMO_SCENARIOS.find((s) => s.id === demoScenarioId) ?? BUILTIN_DEMO_SCENARIOS[0]
}

export function resolveDemoScenarioOptions(customScenario: OrchestrationScenario | null) {
  return [
    ...BUILTIN_DEMO_SCENARIOS.map((s) => ({ id: s.id, label: s.title.replace(/^AI 团队协作全景 · /, '') })),
    ...(customScenario ? [{ id: 'custom', label: '自定义剧本' }] : []),
  ]
}

export function resolveDemoScenarioLabel(
  demoScenarioId: string,
  customScenario: OrchestrationScenario | null,
  activeScenario: OrchestrationScenario,
): string {
  return demoScenarioId === 'custom' && customScenario
    ? '自定义剧本'
    : activeScenario.title.replace(/^AI 团队协作全景 · /, '')
}

export function resolveHomeState(input: {
  readonly error: string
  readonly root: string
  readonly projection: Projection | null
  readonly enabled: boolean
}): HomeState {
  if (input.error) return 'error'
  if (!input.root) return 'unbound'
  if (!input.projection) return 'loading'
  return input.enabled ? 'ready' : 'disabled'
}

export function resolveActiveTemplate(input: {
  readonly mode: Stage3Mode
  readonly fresh: boolean
  readonly occupied: boolean
  readonly root: string
  readonly projection: Projection | null
  readonly preview: Stage3Template
  readonly liveTemplate: Stage3Template
}): Stage3Template {
  const previewActive = input.mode === 'plane'
    && (input.fresh || !input.occupied && (!input.root || input.projection?.agentPreset === TEAM_LEAD_PRESET))
  return previewActive ? input.preview : input.liveTemplate
}

export function resolveSelectedRole(roles: readonly Stage3Role[], selected: string): Stage3Role | undefined {
  return roles.find(item => item.id === selected) ?? roles[0]
}

export function resolveBoundMember(input: {
  readonly role: Stage3Role | undefined
  readonly template: Stage3Template
  readonly preview: Stage3Template
  readonly boundMembers: Record<string, NativeMember>
}): NativeMember | undefined {
  return input.role && input.template !== input.preview ? input.boundMembers[input.role.id] : undefined
}

export function resolveRunningSessionIds(
  projection: Projection | null,
  running: readonly string[],
  root: string,
): string[] {
  if (!projection?.enabled) return []
  return running.filter(id => id === root || projection.members.some(m => m.id === id))
}

export function resolveIslandTasks(projection: Projection | null): NativeTask[] {
  return projection?.tasks.filter(t => t.status === 'in_progress') ?? []
}

export function resolveDispatchNewRoundRequired(occupied: boolean, fresh: boolean, root: string): boolean {
  return occupied && !fresh && Boolean(root)
}

export function resolveComposerRecipient(input: {
  readonly composerResolved: ResolvedAgent | null | undefined
  readonly root: string
}) {
  const { composerResolved, root } = input
  const memberTarget = Boolean(composerResolved?.isContinuable && composerResolved.sessionTarget)
  const label = memberTarget && composerResolved
    ? `将发给：${composerResolved.displayLabel}`
    : root
      ? '将发给：团队主管'
      : '未连接主管'
  const title = memberTarget && composerResolved
    ? `将发给：${composerResolved.displayLabel}（可续聊成员的专属会话）`
    : root
      ? '将发给：团队主管（官方输入框的普通对话，不会按 @ 文本派单）'
      : '尚未连接团队主管'
  return {
    memberTarget,
    kind: memberTarget ? 'member' as const : root ? 'lead' as const : 'none' as const,
    label,
    title,
    dotColor: memberTarget ? '#0d9488' : root ? '#16a34a' : '#94a3b8',
    labelColor: root || memberTarget ? 'var(--s3-ink)' : 'var(--s3-ink-2)',
  }
}

export function resolveActiveRunLabel(input: {
  readonly runState: Stage3RunState
  readonly tasks: readonly NativeTask[]
  readonly members: readonly NativeMember[]
  readonly running: readonly string[]
  readonly composerResolved: ResolvedAgent | null | undefined
}): string {
  const { runState, tasks, members, running, composerResolved } = input
  if (runState.phase === 'error') {
    return `执行异常：${runState.errorText || '展开查看详情'}`
  }
  const activeTask = tasks.find((t) => t.status === 'in_progress')
  if (runState.phase === 'done') {
    return activeTask?.subject ? `已完成 · ${activeTask.subject}` : '本轮执行完成，点击展开记录'
  }
  if (runState.phase !== 'running') return ''
  if (activeTask?.subject) {
    const owner = activeTask.ownerName ? `${activeTask.ownerName} · ` : ''
    return `正在执行 · ${owner}${activeTask.subject}`
  }
  const runningMember = members.find((m) => running.includes(m.id))
  if (runningMember) {
    return `正在执行 · ${runningMember.label || runningMember.name || '协作处理中…'}`
  }
  if (composerResolved?.isContinuable) {
    return `正在执行 · ${composerResolved.displayLabel}`
  }
  return '正在执行 · 当前对话处理中…'
}

export function buildRoleDetail(input: {
  readonly demoEnabled: boolean
  readonly selectedAgentNode: OrchestrationAgentNode | undefined
  readonly role: Stage3Role | undefined
}): Stage3Role | undefined {
  const { demoEnabled, selectedAgentNode, role } = input
  if (demoEnabled && selectedAgentNode) {
    return {
      id: selectedAgentNode.roleId,
      name: selectedAgentNode.name,
      duty: selectedAgentNode.currentAction,
      brief: `${selectedAgentNode.roleTitle} · ${selectedAgentNode.currentAction}`,
      presetId: selectedAgentNode.presetId,
      workstation: selectedAgentNode.workstation,
      handoffTo: selectedAgentNode.handoffTo ? [...selectedAgentNode.handoffTo] : [],
    }
  }
  return role
}

export function resolveSessionPickerLabel(root: string, roots: readonly SessionSummaryLite[]): string {
  if (!root) return '新工作群（不删除原会话）'
  const found = roots.find(s => s.id === root)
  if (!found) return `当前工作群 · #${root.slice(-6)}`
  return `${found.displayTitle || found.title || '工作群'} · ${formatSessionMeta(found)}`
}

export function resolveArchitectureCount(stepsLength: number): number {
  return stepsLength + 1
}

export function buildDemoBoardData(snapshot: OrchestrationSnapshot): {
  template: Stage3Template
  roles: Stage3Role[]
  members: NativeMember[]
  boundMembers: Record<string, NativeMember>
  tasks: NativeTask[]
  runningSessionIds: string[]
} {
  const legacy = snapshot as LegacyDemoSnapshot
  const leadRole: Stage3Role = {
    id: 'lead',
    name: snapshot.ownerTitle || '团队主管',
    duty: snapshot.ownerSubtitle || legacy.stageTitle,
    lead: true,
    handoffTo: snapshot.agents.map((a) => a.roleId),
  }
  const agentRoles: Stage3Role[] = snapshot.agents.map((agent) => ({
    id: agent.roleId,
    name: agent.name,
    duty: agent.currentAction,
    brief: `${agent.roleTitle} · ${agent.currentAction}`,
    presetId: agent.presetId,
    workstation: agent.workstation,
    handoffTo: agent.handoffTo ? [...agent.handoffTo] : [],
    managerId: 'lead',
  }))
  const roles: Stage3Role[] = [leadRole, ...agentRoles]
  const boundMembers: Record<string, NativeMember> = {}
  const members: NativeMember[] = []
  const tasks: NativeTask[] = []
  const runningSessionIds: string[] = []

  const leadMember: NativeMember = {
    id: 'demo-lead',
    name: legacy.advisorName || '总参谋',
    label: legacy.dispatcherName || '调度员',
    mode: 'continuable',
  }
  boundMembers.lead = leadMember
  members.push(leadMember)

  for (const agent of snapshot.agents) {
    const memberId = `demo-${agent.roleId}`
    const member: NativeMember = {
      id: memberId,
      name: agent.name,
      label: agent.roleTitle,
      mode: 'continuable',
      agentPreset: agent.presetId,
    }
    boundMembers[agent.roleId] = member
    members.push(member)

    if (agent.status === 'running' || agent.status === 'handoff') {
      runningSessionIds.push(memberId)
    }
    const mappedStatus = agent.status === 'done'
      ? 'completed'
      : agent.status === 'running' || agent.status === 'handoff' || agent.status === 'review'
        ? 'in_progress'
        : 'pending'
    if (agent.status !== 'idle') {
      tasks.push({
        id: `demo-task-${agent.roleId}`,
        subject: agent.currentAction,
        status: mappedStatus,
        ownerId: memberId,
        ownerName: agent.name,
      })
    }
  }

  const handoffEdges = snapshot.edges
    .filter((edge) => edge.direction === 'handoff')
    .map((edge) => ({ from: edge.fromId, to: edge.toId, label: edge.label }))

  return {
    template: {
      id: `demo-${snapshot.scenarioId}`,
      // Preserve the original runtime values of these legacy demo fields.
      name: legacy.title as string,
      tagline: legacy.subtitle,
      roles,
      layout: {
        leadId: 'lead',
        dependsOn: agentRoles.map((r) => ({ from: 'lead', to: r.id })),
        handoffEdges,
      },
    },
    roles,
    members,
    boundMembers,
    tasks,
    runningSessionIds,
  }
}
