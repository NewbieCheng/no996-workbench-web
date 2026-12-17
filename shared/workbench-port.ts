import type {
  CreateConversationResult,
  EventFrame,
  Failure,
  Receipt,
  ResyncFrame,
  Snapshot,
  Status,
  TurnRequest,
} from './workbench-contract.ts'
import type {
  ConversationListResponse,
  ConversationMutationResponse,
  ConversationTranscriptResponse,
} from './conversation-contract.ts'

export type Scope = { workspaceId: string; principalId: string }

export interface WorkbenchPort {
  status(scope: Scope): Promise<Status>
  create(scope: Scope, requestId: string): Promise<CreateConversationResult>
  snapshot(scope: Scope, conversationId: string): Promise<Snapshot>
  submit(scope: Scope, conversationId: string, body: TurnRequest): Promise<Receipt>
  stop(scope: Scope, runId: string): Promise<Receipt>
  subscribe(
    scope: Scope,
    conversationId: string,
    afterSeq: number,
    emit: (value: EventFrame | ResyncFrame) => void,
  ): Promise<() => void>
  /** Optional directory methods implemented by the production workbench. */
  listConversations?(
    scope: Scope,
    input?: { includeArchived?: boolean },
  ): Promise<ConversationListResponse>
  selectConversation?(
    scope: Scope,
    conversationId: string,
    body: { requestId: string; expectedVersion: number },
  ): Promise<ConversationMutationResponse>
  renameConversation?(
    scope: Scope,
    conversationId: string,
    body: { requestId: string; expectedVersion: number; title: string },
  ): Promise<ConversationMutationResponse>
  archiveConversation?(
    scope: Scope,
    conversationId: string,
    body: { requestId: string; expectedVersion: number; archived: boolean },
  ): Promise<ConversationMutationResponse>
  getNativeSession?(scope: Scope, conversationId: string): Promise<string | null>
  getTranscript?(
    scope: Scope,
    body: { conversationId: string; runId: string; role: 'user' | 'assistant' },
  ): Promise<ConversationTranscriptResponse>
  close(): Promise<void>
}

export interface WorkbenchError extends Error {
  code: Failure['code']
  action: Failure['action']
  status?: number
}
