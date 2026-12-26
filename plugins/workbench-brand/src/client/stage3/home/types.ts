import type { ComponentType, ReactNode } from 'react'
import type { SessionReference } from '@deepseek-ai/dsh-api-session-controller/client'
import type { NativeChatDockHandle } from '../../chat/controller.ts'
import type { getTeamProjection, NativeMember, NativeTask, Stage3Role, Stage3Template } from '../api.ts'
import type { TeamArchitecture } from '../../../../../../shared/team-architectures.ts'
import type { TeamDispatchContext } from '../dispatchInstruction.ts'
import type { Stage3RunState } from '../Stage3ComposerHost.tsx'
import type { WorkbenchWorkspacesService } from './scopeIdentity.ts'

export type Projection = Awaited<ReturnType<typeof getTeamProjection>>
export type Transfer = { from: string; to: string; seq: number; taskId: string; label: string }
export type DispatchReceipt = { sessionId: string; taskIds: string[]; architecture: TeamArchitecture; architectureName: string }
export type StartOutcome =
  | { ok: true; rootId: string; startedTeam: boolean; receipt?: DispatchReceipt; refreshError?: string; notice?: string; projection?: Projection }
  | { ok: false; error: string }
export type DispatchBackground = { project: string; page: string; action: string }

export type NativeChatDockLike = Pick<NativeChatDockHandle, 'open' | 'close' | 'getSnapshot'> & {
  subscribe?: NativeChatDockHandle['subscribe']
}

export interface Stage3HomeProps {
  openConversation: () => void
  openPlugins: () => void
  openPanel?: (panelId: string) => void
  sessions?: any
  sessionStatus?: { getSnapshot(): ReadonlyMap<string, {running?: boolean}>; subscribe(listener: () => void): () => void }
  uiWorkspace?: {
    openSession?: (target: string | { parentSessionId: string; childSessionId: string; mode: 'continuable' }) => void
    pickDirectory?: () => Promise<string | null>
  } | null
  chatDock?: NativeChatDockLike | null
  spaceId?: string | null
  /** Verified display label for the current business space (never a filesystem path). */
  spaceLabel?: string | null
  /** Verified same-origin loopback Host address for this page. */
  hostOrigin?: string | null
  /** Optional official Workspace list source; only used to label the root's membership. */
  workspaces?: WorkbenchWorkspacesService | null
  /**
   * Optional verified business context for the explicit architecture dispatch.
   * It is compiled into the plain-text instruction only: project/page/action
   * background, authorized references, and role/template source info. It never
   * changes the recipient (always the current team lead) and never sends by itself.
   */
  dispatchContext?: TeamDispatchContext | null
  SessionProvider?: ComponentType<{ readonly session?: SessionReference; readonly children?: ReactNode }>
  renderSlot?: (key: 'no996.stage3.composer', owner: {
    readonly showTranscript?: boolean
    readonly previewOpen?: boolean
    readonly view?: 'chat' | 'trajectory'
    readonly onPromptSubmitted?: (sessionId: string) => void
    readonly onRunStateChange?: (state: Stage3RunState) => void
  }) => ReactNode
}

export type TeamRosterShared = {
  template: Stage3Template
  roles: Stage3Role[]
  members: NativeMember[]
  tasks: NativeTask[]
  boundMembers: Record<string, NativeMember>
  onOpenMember: (memberId: string) => void
  onOpenConversation: () => void
}
