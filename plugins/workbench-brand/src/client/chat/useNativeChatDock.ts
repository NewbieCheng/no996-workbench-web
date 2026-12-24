import { useSyncExternalStore } from 'react'
import type { NativeChatDockHandle } from './controller.ts'
import type { ChatDockState } from './state.ts'

/** Subscribe a shell/home component to the chat container's outer state. */
export function useNativeChatDock(handle: NativeChatDockHandle): ChatDockState {
  return useSyncExternalStore(handle.subscribe, handle.getSnapshot, handle.getSnapshot)
}
