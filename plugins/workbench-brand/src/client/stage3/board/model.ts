/**
 * Board canvas pure model: responsive padding, node entry derivation and the
 * per-member runtime/task summary. Layout geometry itself stays in `boardLayout.ts`.
 */
import type { NativeMember, NativeTask, Stage3Role } from '../api.ts'
import type { BoardPadding } from '../boardLayout.ts'
import { relatedPagesForRole } from '../boardEntries.ts'
import { resolveRuntimeStatus, type RuntimeStatusMeta } from '../runtimeStatus.ts'

export const MIN_ZOOM = 0.32
export const MAX_ZOOM = 2.2

export function paddingFor(width: number): BoardPadding {
  if (width < 560) return { top: 62, right: 16, bottom: 128, left: 16 }
  if (width < 900) return { top: 64, right: 20, bottom: 136, left: 20 }
  return { top: 68, right: 28, bottom: 148, left: 28 }
}

export interface NodeEntry {
  key: string
  label: string
  kind: 'page' | 'member' | 'conversation' | 'team'
  pageId?: string
  memberId?: string
}

export function nodeEntries(role: Stage3Role, member: NativeMember | undefined): NodeEntry[] {
  const pages = relatedPagesForRole(role)
  const entries: NodeEntry[] = pages.slice(0, member ? 1 : 2).map((page) => ({
    key: `page-${page.pageId}`,
    label: page.label,
    kind: 'page',
    pageId: page.pageId,
  }))
  if (entries.length < 2) {
    if (member?.mode === 'continuable' && !role.lead) {
      entries.push({ key: 'member', label: '对话', kind: 'member', memberId: member.id })
    } else if (entries.length === 0) {
      entries.push(role.lead
        ? { key: 'conversation', label: '主对话', kind: 'conversation' }
        : { key: 'team', label: '团队', kind: 'team' })
    } else if (!role.lead && !role.reviewer) {
      entries.push({ key: 'team', label: '团队', kind: 'team' })
    }
  }
  return entries
}

export function taskCountByMemberOf(tasks: readonly NativeTask[]): Map<string, number> {
  const map = new Map<string, number>()
  for (const task of tasks) {
    if (task.ownerId && task.status === 'in_progress') {
      map.set(task.ownerId, (map.get(task.ownerId) ?? 0) + 1)
    }
  }
  return map
}

export interface MemberNodeStateInput {
  readonly member?: NativeMember
  readonly tasks: readonly NativeTask[]
  readonly runningSessionIds?: readonly string[]
  readonly activeTasks: number
}

export interface MemberNodeState {
  readonly member?: NativeMember
  readonly memberTasks: NativeTask[]
  readonly activeTasks: number
  readonly runtime: RuntimeStatusMeta
  readonly working: boolean
}

export function memberNodeStateOf(input: MemberNodeStateInput): MemberNodeState {
  const { member, tasks, runningSessionIds, activeTasks } = input
  const memberTasks = member ? tasks.filter((task) => task.ownerId === member.id) : []
  const runtime = resolveRuntimeStatus({
    sessionId: member?.id,
    runningSessionIds,
    tasks: memberTasks,
  })
  return {
    member,
    memberTasks,
    activeTasks,
    runtime,
    working: runtime.isModelRunning || activeTasks > 0,
  }
}
