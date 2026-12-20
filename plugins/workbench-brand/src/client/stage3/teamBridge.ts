/**
 * Tiny read-only UI metadata bridge so the right collaboration panel
 * (NativeChatDock) can display a live agent-switcher strip synced with
 * Stage3Home without introducing any extra transport or session store.
 */
import type { ChatDockTargetInput } from '../chat/state.ts'

export interface Stage3TeamBridgeItem {
  readonly agentId: string
  readonly roleId: string
  readonly label: string
  readonly isLead: boolean
  readonly isContinuable: boolean
  readonly running: boolean
  readonly sessionTarget: ChatDockTargetInput
}

export interface Stage3TeamBridgeSnapshot {
  readonly rootSessionId: string
  readonly architectureName: string
  readonly items: readonly Stage3TeamBridgeItem[]
}

const EMPTY_SNAPSHOT: Stage3TeamBridgeSnapshot = {
  rootSessionId: '',
  architectureName: '',
  items: [],
}

let currentSnapshot: Stage3TeamBridgeSnapshot = EMPTY_SNAPSHOT
const listeners = new Set<() => void>()

export function publishStage3Team(next: Stage3TeamBridgeSnapshot): void {
  currentSnapshot = next
  for (const listener of [...listeners]) {
    try { listener() } catch { /* ignore listener errors */ }
  }
}

export function getStage3Team(): Stage3TeamBridgeSnapshot {
  return currentSnapshot
}

export function subscribeStage3Team(listener: () => void): () => void {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
