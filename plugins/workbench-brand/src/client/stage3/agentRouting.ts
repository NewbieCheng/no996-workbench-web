/**
 * Unified agent_id resolution across Workflow Nodes, 3D Characters,
 * @mentions, and Work Group — all mapping to the exact same native DSH
 * session target without creating any parallel registry or transport.
 */
import type { NativeMember, Stage3Role } from './api.ts'
import type { ChatDockTargetInput } from '../chat/state.ts'

export interface ResolvedAgent {
  /** Stable identifier: bound native member/session id when spawned, else role id. */
  readonly agentId: string
  readonly role: Stage3Role
  readonly member?: NativeMember
  /** Exact DSH session target for the lead (string) or continuable sub-agent. */
  readonly sessionTarget: ChatDockTargetInput | null
  readonly isLead: boolean
  readonly isContinuable: boolean
  readonly mentionToken: string
  readonly displayLabel: string
}

export function resolveAgentEntry(
  roleId: string,
  roles: readonly Stage3Role[],
  boundMembers: Record<string, NativeMember>,
  rootSessionId: string,
): ResolvedAgent | null {
  const role = roles.find(item => item.id === roleId)
  if (!role) return null
  const member = boundMembers[role.id]
  const isLead = Boolean(role.lead)
  const isContinuable = !isLead && member?.mode === 'continuable'
  const sessionTarget: ChatDockTargetInput | null = !rootSessionId
    ? null
    : isLead
      ? rootSessionId
      : isContinuable && member
        ? { parentSessionId: rootSessionId, childSessionId: member.id, mode: 'continuable' }
        : rootSessionId
  const displayLabel = (member && (member.label || member.name)) || role.name
  return {
    agentId: member?.id ?? (isLead && rootSessionId ? rootSessionId : role.id),
    role,
    member,
    sessionTarget,
    isLead,
    isContinuable,
    mentionToken: `@${role.name}`,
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

/**
 * Insert `@角色名 ` directly into the currently mounted official DSH
 * `[data-composer-card] [contenteditable="true"]` DraftEditor so the native
 * editor state, undo stack, and submit pipeline stay the single source of truth.
 */
export function insertMentionIntoComposer(rootEl: ParentNode | null, mentionText: string): boolean {
  if (typeof document === 'undefined') return false
  const scope = rootEl ?? document
  const editor = scope.querySelector<HTMLElement>('[data-composer-card] [contenteditable="true"]')
  if (!editor) return false
  const payload = `${mentionText.trim()} `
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
    if (document.execCommand('insertText', false, payload)) {
      return true
    }
  } catch { /* fall through to beforeinput dispatch */ }
  try {
    const event = new InputEvent('beforeinput', {
      bubbles: true,
      cancelable: true,
      inputType: 'insertText',
      data: payload,
    })
    editor.dispatchEvent(event)
    return true
  } catch {
    return false
  }
}
