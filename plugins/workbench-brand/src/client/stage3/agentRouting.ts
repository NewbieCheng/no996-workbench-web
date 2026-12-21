/**
 * Unified agent entry resolution across board nodes, the island and the work
 * group. It only maps to existing official DSH session targets.
 *
 * A role definition is not a recipient. Exactly two kinds of target are ever
 * returned:
 * - the current root itself for the lead role (`isRootTarget: true`), and
 * - an explicitly bound, still visible, same-root member whose official mode
 *   is `continuable` (`sessionTarget = { parentSessionId, childSessionId, mode }`).
 *
 * Preview roles, unbound roles, one-shot / non-continuable members, vanished
 * members and members bound to another root return `sessionTarget: null` plus
 * a clear `unavailableReason`. They are NEVER silently mapped to the root.
 */
import type { NativeMember, Stage3Role } from './api.ts'

/** Exact official targets this module may return: the current root or a continuable member. */
export type DirectAgentSessionTarget = string | { parentSessionId: string; childSessionId: string; mode: 'continuable' }

export type AgentEntryUnavailableReason =
  | 'root-unavailable'
  | 'preview'
  | 'unbound'
  | 'non-continuable'
  | 'vanished'
  | 'cross-root'

export interface AgentRoutingOptions {
  /** The displayed roster is only an architecture preview; no live member exists yet. */
  readonly preview?: boolean
  /** Live member ids in the current root's projection. A bound id missing here has vanished. */
  readonly visibleMemberIds?: readonly string[]
  /** Root the bindings belong to, when the caller knows it. A mismatch is cross-root. */
  readonly boundRootSessionId?: string | null
  /** Explicitly stale/ended member ids from a routing or projection refresh. */
  readonly staleMemberIds?: readonly string[]
}

export interface ResolvedAgent {
  /** Stable native member/root id when usable, otherwise the role id. */
  readonly agentId: string
  readonly role: Stage3Role
  readonly member?: NativeMember
  /** Exact DSH target for the current root or a continuable member; null when unavailable. */
  readonly sessionTarget: DirectAgentSessionTarget | null
  readonly isLead: boolean
  readonly isContinuable: boolean
  /** True only when `sessionTarget` is the current root session (the team lead). */
  readonly isRootTarget: boolean
  /** Label of the actual recipient when a target exists, otherwise null. */
  readonly recipientLabel: string | null
  readonly reason: AgentEntryUnavailableReason | null
  /** Clear human-readable reason when no direct target exists. */
  readonly unavailableReason: string | null
  readonly displayLabel: string
}

const UNAVAILABLE_REASON: Record<AgentEntryUnavailableReason, string> = {
  'root-unavailable': '尚未连接团队主管，请先打开主对话',
  preview: '该岗位仅为架构预览，尚未创建成员，请由主管处理',
  unbound: '该成员尚未创建或已不可用，请由主管处理',
  'non-continuable': '该成员不可续聊，请由主管处理',
  vanished: '该成员已不在当前团队，请由主管处理',
  'cross-root': '该成员属于其他工作群，请由当前主管处理',
}

type ScopedMember = NativeMember & {
  readonly parentSessionId?: string
  readonly rootSessionId?: string
  readonly status?: string
  readonly ended?: boolean
  readonly vanished?: boolean
}

function hasEnded(member: ScopedMember): boolean {
  return member.ended === true
    || member.vanished === true
    || member.status === 'ended'
    || member.status === 'closed'
    || member.status === 'vanished'
}

export function resolveAgentEntry(
  roleId: string,
  roles: readonly Stage3Role[],
  boundMembers: Record<string, NativeMember>,
  rootSessionId: string,
  options: AgentRoutingOptions = {},
): ResolvedAgent | null {
  const role = roles.find(item => item.id === roleId)
  if (!role) return null
  const member = boundMembers[role.id]
  const isLead = Boolean(role.lead)
  const displayLabel = (member && (member.label || member.name)) || role.name

  const unavailable = (reason: AgentEntryUnavailableReason, agentId?: string): ResolvedAgent => ({
    agentId: agentId ?? role.id,
    role,
    ...(member ? { member } : {}),
    sessionTarget: null,
    isLead,
    isContinuable: false,
    isRootTarget: false,
    recipientLabel: null,
    reason,
    unavailableReason: UNAVAILABLE_REASON[reason],
    displayLabel,
  })

  if (isLead) {
    if (!rootSessionId) return unavailable('root-unavailable', role.id)
    return {
      agentId: rootSessionId,
      role,
      ...(member ? { member } : {}),
      sessionTarget: rootSessionId,
      isLead: true,
      isContinuable: false,
      isRootTarget: true,
      recipientLabel: '团队主管',
      reason: null,
      unavailableReason: null,
      displayLabel: '团队主管',
    }
  }

  // Non-lead roles never fall back to the root.
  if (!rootSessionId) return unavailable(options.preview ? 'preview' : 'root-unavailable')
  if (options.boundRootSessionId && options.boundRootSessionId !== rootSessionId) {
    return unavailable('cross-root', member?.id ?? role.id)
  }
  if (!member) return unavailable(options.preview ? 'preview' : 'unbound')
  if (typeof member.id !== 'string' || !member.id) return unavailable('vanished', role.id)
  if (hasEnded(member as ScopedMember)) return unavailable('vanished', member.id)

  const scoped = member as ScopedMember
  const memberRoot = scoped.rootSessionId ?? scoped.parentSessionId
  if (memberRoot && memberRoot !== rootSessionId) return unavailable('cross-root', member.id)
  if (options.staleMemberIds?.includes(member.id)) return unavailable('vanished', member.id)
  if (options.visibleMemberIds && !options.visibleMemberIds.includes(member.id)) {
    return unavailable('vanished', member.id)
  }
  if (options.preview) return unavailable('preview', member.id)

  // One-shot / unknown modes and a member whose id is the root are never direct-chat targets.
  if (member.mode !== 'continuable' || member.id === rootSessionId) {
    return unavailable('non-continuable', member.id)
  }

  return {
    agentId: member.id,
    role,
    member,
    sessionTarget: { parentSessionId: rootSessionId, childSessionId: member.id, mode: 'continuable' },
    isLead: false,
    isContinuable: true,
    isRootTarget: false,
    recipientLabel: displayLabel,
    reason: null,
    unavailableReason: null,
    displayLabel,
  }
}

/**
 * Focus the currently mounted official DSH `[data-composer-card] [contenteditable="true"]`
 * DraftEditor and place the caret at the end without inserting `@` (avoids colliding
 * with DSH's native `@ 文件或对话` picker).
 */
export function focusOfficialComposer(rootEl: ParentNode | null): boolean {
  if (typeof document === 'undefined') return false
  const scope = rootEl ?? document
  const editor = scope.querySelector<HTMLElement>('[data-composer-card] [contenteditable="true"]')
  if (!editor) return false
  editor.focus()
  try {
    const selection = window.getSelection()
    if (selection) {
      const range = document.createRange()
      range.selectNodeContents(editor)
      range.collapse(false)
      selection.removeAllRanges()
      selection.addRange(range)
    }
  } catch { /* ignore selection errors */ }
  return true
}
