/**
 * Tiny read-only registry bridge exposing the host's public `slots` registry
 * and `sessionPanelActivities` service to `OfficialSessionPanelBridge`, so
 * embedded `NativeChatDock` and `GroupWork` can render the exact REAL
 * official Session Panel sections (`知识库`, `记忆`, `后台任务`, etc.)
 * without modifying `node_modules/` or duplicating plugin state.
 */

export interface SlotEntryLite {
  readonly component: unknown
  readonly options?: {
    readonly key?: string
    readonly id?: string
    readonly order?: number
    readonly label?: string | (() => string)
  }
  readonly inject?: (...args: never[]) => Record<string, unknown>
}

export interface SessionPanelHostRefs {
  readonly getSlots: () => {
    entriesOfSlot(key: string): readonly SlotEntryLite[]
    subscribe?(key: string, listener: () => void): () => void
  } | undefined
  readonly getActivities: () => {
    readonly registeredActivities: {
      getSnapshot(): readonly {
        readonly id: string
        readonly order?: number
        readonly title: () => string
        readonly uncounted?: boolean
        observe(sessionId: string): {
          getSnapshot(): readonly {
            readonly id: string
            readonly status: string
            readonly text: string
            readonly icon?: string
            readonly time?: number | string | null
            readonly action?: { readonly kind: 'expand' } | { readonly kind: 'goto'; readonly onClick: () => void }
            readonly onStop?: () => Promise<unknown> | unknown
            readonly details?: {
              readonly title?: string | null
              readonly statusText?: string
              readonly description?: readonly string[]
            }
          }[]
          subscribe(listener: () => void): () => void
        }
      }[]
      subscribe(listener: () => void): () => void
    }
    hold?(sessionId: string): () => void
  } | undefined
}

let currentRefs: SessionPanelHostRefs | null = null
const listeners = new Set<() => void>()

export function setSessionPanelHostRefs(refs: SessionPanelHostRefs | null): void {
  currentRefs = refs
  for (const listener of [...listeners]) {
    try { listener() } catch { /* ignore */ }
  }
}

export function getSessionPanelHostRefs(): SessionPanelHostRefs | null {
  return currentRefs
}

export function subscribeSessionPanelHostRefs(listener: () => void): () => void {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
