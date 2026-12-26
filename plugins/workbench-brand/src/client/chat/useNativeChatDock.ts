import { useEffect, useLayoutEffect, useMemo, useSyncExternalStore } from 'react'
import type { NativeChatDockHandle } from './controller.ts'
import {
  resolveChatLeftDock,
  type ChatDockState,
  type ChatLeftDockOptions,
  type ChatLeftDockResolution,
} from './state.ts'

/** Subscribe a shell/home component to the chat container's outer state. */
export function useNativeChatDock(handle: NativeChatDockHandle): ChatDockState {
  return useSyncExternalStore(handle.subscribe, handle.getSnapshot, handle.getSnapshot)
}

/** Smallest part of the dock handle the page-scoped left-dock hook needs. */
export type NativeChatLeftDockHandle =
  & Pick<NativeChatDockHandle, 'getSnapshot' | 'subscribe'>
  & Partial<Pick<NativeChatDockHandle, 'requestLeftDock' | 'releaseLeftDock'>>

const EMPTY_CHAT_DOCK_STATE: ChatDockState = Object.freeze({
  mode: 'closed',
  lastPresentation: 'dock',
  target: undefined,
  float: { x: 0, y: 0, width: 0, height: 0 },
  dockWidth: 0,
  viewport: { width: 1440, height: 900 },
  narrow: false,
  mainActive: false,
})

const useClientLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

function emptyChatDockState(): ChatDockState {
  return EMPTY_CHAT_DOCK_STATE
}

function noopSubscribe(): () => void {
  return () => {}
}

/**
 * Page-scoped left-dock arrangement for the single native conversation.
 *
 * While `enabled` is true the mounted page lends its left workspace slot to
 * the global dock. The hook never opens, creates, or retargets a Session; it
 * only asks the dock to place its docked presentation on the left, and
 * releases that request on cleanup so the prior dock geometry returns.
 * The returned resolution is SSR-safe so a page can adapt to, or honestly
 * explain, a pending or unavailable left slot.
 */
export function useNativeChatLeftDock(
  handle: NativeChatLeftDockHandle | null | undefined,
  enabled: boolean,
  options: ChatLeftDockOptions = {},
): ChatLeftDockResolution {
  const width = options.width
  const minContentWidth = options.minContentWidth
  // Apply the page's request before paint so an already-open dock does not flash
  // on the right before moving left. SSR keeps the ordinary effect (no request
  // runs on the server and the first client render matches the server markup).
  useClientLayoutEffect(() => {
    if (!enabled || handle === null || handle === undefined) return undefined
    if (typeof handle.requestLeftDock !== 'function') return undefined
    handle.requestLeftDock({
      ...(width === undefined ? {} : { width }),
      ...(minContentWidth === undefined ? {} : { minContentWidth }),
    })
    return () => { handle.releaseLeftDock?.() }
  }, [handle, enabled, width, minContentWidth])
  const subscribe = useMemo(() => {
    if (handle === null || handle === undefined || typeof handle.subscribe !== 'function') return noopSubscribe
    return (listener: () => void): (() => void) => handle.subscribe(listener)
  }, [handle])
  const getSnapshot = useMemo(() => {
    if (handle === null || handle === undefined || typeof handle.getSnapshot !== 'function') return emptyChatDockState
    return (): ChatDockState => handle.getSnapshot()
  }, [handle])
  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
  return resolveChatLeftDock(state)
}
