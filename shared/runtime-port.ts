import type { Failure, RuntimeStatus } from './workbench-contract.ts'

export type RuntimeDelta = { kind: 'append' | 'replace'; text: string }

export type RuntimeEnd =
  | { kind: 'ok'; text: string; finishReason: string | null }
  | { kind: 'failed' | 'unknown'; error: Failure }

export interface RuntimeRunInput {
  nativeSessionId: string
  runId: string
  text: string
}

export interface RuntimePort {
  start(): Promise<RuntimeStatus>
  open(input: { nativeSessionId?: string }): Promise<{ nativeSessionId: string }>
  run(
    input: RuntimeRunInput,
    onText: (part: RuntimeDelta) => void,
  ): Promise<RuntimeEnd>
  stop(runId: string): Promise<'closed' | 'already-ended' | 'unknown'>
  close(): Promise<void>
}
