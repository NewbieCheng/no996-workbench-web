/**
 * Type contracts for the workbench chat container's own public slot seat.
 *
 * The dock adds one session-scoped host slot (`no996.chat.host`) owned by the
 * brand plugin. It is declared as a child of the `shell.overlay` registration
 * so the official slot runtime supplies the `SessionProvider` and
 * `renderFactorySlot`/`renderSlot` capabilities; the host then renders the
 * official `conversation.content` Component Factory without importing any
 * private implementation from `@deepseek-ai/dsh-client-ui-conversation`.
 */
import type { WorkspaceSelectedHandler } from '@deepseek-ai/dsh-client-ui-conversation/client'
import type {
  PropsRenderFactories, PropsRuntime,
} from '@deepseek-ai/dsh-client-ui-slots/client'
import type { ComponentType, ReactNode } from 'react'
import type { NativeChatDockController } from './controller.ts'
import type { SessionReference } from '@deepseek-ai/dsh-api-session-controller/client'

declare module '@deepseek-ai/dsh-client-ui-slots/client' {
  interface SlotMap {
    /** Session-bound host that renders the official Conversation Factory for one dock occurrence. */
    'no996.chat.host': {
      kind: 'single'
      scope: 'session'
      owner: { readonly view?: 'chat' | 'trajectory' }
    }
  }
}

export interface ChatDockPendingState {
  readonly team?: boolean
  readonly phase: 'idle' | 'creating' | 'error'
  readonly presentation: 'dock' | 'float'
  readonly message: string
}

/** Props received by the root `shell.overlay` entry registered by `registerNativeChat`. */
export interface ChatDockOverlayProps {
  readonly controller: NativeChatDockController
  /** Official framework-wired Session provider supplied by the slot runtime. */
  readonly SessionProvider: ComponentType<{ readonly session?: SessionReference; readonly children?: ReactNode }>
  readonly renderSlot: (key: 'no996.chat.host', owner: { readonly view?: 'chat' | 'trajectory' }) => ReactNode
  readonly getPending?: () => ChatDockPendingState
  readonly subscribePending?: (listener: () => void) => () => void
  readonly dismissPending?: () => void
  readonly retryPending?: () => void
  readonly openMainFallback?: () => void
}

/** Props received by the session-scoped host inside `SessionProvider`. */
export type ChatConversationHostProps =
  & PropsRuntime<'no996.chat.host'>
  & PropsRenderFactories
  & { readonly openWorkspace: WorkspaceSelectedHandler }
