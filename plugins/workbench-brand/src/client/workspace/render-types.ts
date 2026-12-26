/**
 * Acyclic render contracts shared by the native workspace registration helper
 * and its default artwork stage. This module imports types only and must never
 * import `register.tsx` or `NativeArtifactStage.tsx`.
 */
import type { NativeWorkTabInfo, WorkTabBinding, WorkTabParams } from './contract.ts'
import type { NativeWorkTabController } from './controller.ts'
import type { NativeArtifactContentRegistry } from './artifact-content.ts'

export interface NativeWorkspaceRenderContext {
  readonly sessionId: string
  readonly info: NativeWorkTabInfo
  readonly params: WorkTabParams
  readonly binding: WorkTabBinding
  readonly title: string
  readonly visible: boolean
  readonly controller: NativeWorkTabController
  /** Read-only snapshot registry; defaults to the shared one business modules can register into. */
  readonly contentRegistry: NativeArtifactContentRegistry
}

export type NativeWorkspaceDegradedReason =
  | 'missing-tab-info'
  | 'invalid-binding'
  | 'session-mismatch'
  | 'wrong-kind'

export interface NativeWorkspaceDegradedContext {
  readonly sessionId: string
  readonly reason: NativeWorkspaceDegradedReason
  readonly message: string
  readonly controller: NativeWorkTabController
}
