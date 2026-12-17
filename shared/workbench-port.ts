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
  close(): Promise<void>
}

export interface WorkbenchError extends Error {
  code: Failure['code']
  action: Failure['action']
  status?: number
}
