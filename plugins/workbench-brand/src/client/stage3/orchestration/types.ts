/**
 * Unified 3-view team orchestration snapshot contract.
 *
 * One single contract drives BOTH:
 * - Live mode: projected read-only from existing real backend APIs
 *   (`/local/v1/stage3/*`, `/local/v1/deliverables/*`, `/local/v1/system/overview`,
 *   official `/api/agentTeams/*`, and `sessionStatus`).
 * - Demo mode: driven by pure frontend replaceable scenario JSON data with
 *   zero real model calls or backend mutations.
 */

export type OrchestrationSourceMode = 'live' | 'demo'

export type NodeRunStatus = 'idle' | 'queued' | 'running' | 'handoff' | 'review' | 'done' | 'blocked'

export interface OrchestrationKpi {
  readonly departmentsCount: number
  readonly rolesCount: number
  readonly knowledgeAssets: number
  readonly pendingReviews: number
  readonly runningCount: number
  readonly completedCount: number
  readonly connectedSources: number
  readonly totalSources: number
}

export interface CommandNode {
  readonly name: string
  readonly statusText: string
  readonly active: boolean
  readonly roleId?: string
}

export interface OrchestrationDepartment {
  readonly id: string
  readonly name: string
  readonly badgeChar: string
  readonly summary: string
  readonly accent: string
  readonly memberRoleIds: readonly string[]
}

export interface OrchestrationStepLog {
  readonly id: string
  readonly label: string
  readonly tool?: string
  readonly status: 'pending' | 'running' | 'done'
  readonly detail?: string
  readonly at?: string
}

export interface OrchestrationDeliverable {
  readonly id: string
  readonly title: string
  readonly kind: 'doc' | 'image' | 'video' | 'brief'
  readonly summary: string
}

export interface OrchestrationAgentNode {
  readonly roleId: string
  readonly departmentId: string
  readonly name: string
  readonly roleTitle: string
  readonly presetId?: string
  readonly panelId?: string
  readonly workstation?: number
  readonly status: NodeRunStatus
  readonly currentAction: string
  readonly progress?: number
  readonly steps: readonly OrchestrationStepLog[]
  readonly deliverables: readonly OrchestrationDeliverable[]
  readonly reportSummary?: string
  readonly handoffFrom?: readonly string[]
  readonly handoffTo?: readonly string[]
}

export interface OrchestrationFlowEdge {
  readonly id: string
  readonly fromId: string
  readonly toId: string
  readonly direction: 'dispatch' | 'report' | 'handoff'
  readonly active: boolean
  readonly label?: string
}

export interface OrchestrationReviewItem {
  readonly id: string
  /** Real source task id when the review references a shared task. */
  readonly taskId?: string
  readonly departmentId: string
  readonly departmentName: string
  readonly roleId: string
  readonly title: string
  readonly subtitle: string
  readonly status: 'pending' | 'approved' | 'rejected'
  readonly deliverableSummary: string
}

export interface OrchestrationRecentTask {
  readonly id: string
  readonly title: string
  readonly status: string
  readonly statusLabel: string
  readonly ownerName?: string
  readonly revision?: number
  readonly blocked?: boolean
}

export interface OrchestrationEventItem {
  readonly id: string
  readonly kind: 'dispatch' | 'running' | 'handoff' | 'review' | 'delivered' | 'completed' | 'report'
  readonly label: string
  readonly actorName: string
  readonly targetName?: string
  readonly timestamp: string
  readonly roleId?: string
}

export interface OrchestrationGroupMessage {
  readonly id: string
  readonly channelRoleId: string | 'all'
  readonly senderRoleId: string
  readonly senderName: string
  readonly senderDept: string
  readonly kind: 'directive' | 'dispatch' | 'progress' | 'tool' | 'handoff' | 'deliverable' | 'report'
  readonly text: string
  readonly toolCall?: {
    readonly name: string
    readonly summary: string
    readonly status: 'running' | 'done'
  }
  readonly handoffTo?: string
  readonly timestamp: string
}

export interface OrchestrationTransfer {
  readonly from: string
  readonly to: string
  readonly seq: number
  readonly label: string
}

export interface OrchestrationFinalReport {
  readonly ready: boolean
  readonly headline: string
  readonly highlights: readonly string[]
  readonly metrics: readonly { readonly label: string; readonly value: string }[]
}

export type OrchestrationLogCategory = 'agent' | 'tool' | 'memory' | 'knowledge' | 'review' | 'delivery'

export interface OrchestrationLogEntry {
  readonly id: string
  readonly category: OrchestrationLogCategory
  readonly title: string
  readonly summary: string
  readonly detail?: string
  readonly actor: string
  readonly toolName?: string
  readonly status: 'ok' | 'running' | 'warn' | 'error'
  readonly timestamp: string
  readonly target?: {
    readonly kind: 'role' | 'panel' | 'delivery' | 'session'
    readonly id: string
  }
}

export interface MemoryStageCounts {
  readonly retrieved: number
  readonly assembled: number
  readonly carried: number
  readonly referenced: number
}

export interface MemoryTelemetrySummary {
  readonly state: 'connected' | 'unconfigured' | 'offline' | 'error'
  readonly nativeOnline: boolean
  readonly paused: boolean
  readonly autoRecall: boolean
  readonly documentCount: number
  readonly pendingProposals: number
  readonly shortNotesCount: number
  readonly receiptsCount: number
  readonly deliveredReceiptsCount: number
  readonly lastTurnStatus?: string
  readonly lastTurnStages?: MemoryStageCounts
  readonly lastError?: string
}

export interface KnowledgeTelemetrySummary {
  readonly state: 'connected' | 'unconfigured' | 'offline' | 'error'
  readonly libraryName?: string
  readonly documentCount: number
  readonly projectCount: number
  readonly skillCount: number
  readonly readOnly?: boolean
  readonly recentChanges: readonly {
    readonly id: string
    readonly label: string
    readonly type: string
    readonly at?: string
  }[]
  readonly lastError?: string
}

export interface SourceConnectionItem {
  readonly id: string
  readonly name: string
  readonly connected: boolean
  readonly detail: string
  readonly panelId?: string
}

export interface WorkspaceTelemetrySnapshot {
  readonly memory: MemoryTelemetrySummary
  readonly knowledge: KnowledgeTelemetrySummary
  readonly collaborationDeliveries: number
  readonly collaborationApproved: number
  readonly collaborationReturned: number
  readonly studioUnreadCount: number
  readonly sources: readonly SourceConnectionItem[]
  readonly observedAt?: string
}

export interface OrchestrationSnapshot {
  readonly source: OrchestrationSourceMode
  readonly scenarioId?: string
  readonly scenarioTitle: string
  readonly scenarioSubtitle: string
  readonly stepIndex?: number
  readonly stepCount?: number
  readonly stepTitle?: string
  readonly ownerTitle: string
  readonly ownerSubtitle: string
  readonly advisor: CommandNode
  readonly dispatcher: CommandNode
  readonly kpi: OrchestrationKpi
  readonly departments: readonly OrchestrationDepartment[]
  readonly agents: readonly OrchestrationAgentNode[]
  readonly edges: readonly OrchestrationFlowEdge[]
  readonly reviews: readonly OrchestrationReviewItem[]
  readonly events: readonly OrchestrationEventItem[]
  readonly groupMessages: readonly OrchestrationGroupMessage[]
  /** Real official shared-task rows (bounded); absent/empty means none loaded. */
  readonly recentTasks?: readonly OrchestrationRecentTask[]
  readonly activeTransfer?: OrchestrationTransfer
  readonly finalReport?: OrchestrationFinalReport
  readonly telemetry?: WorkspaceTelemetrySnapshot
  readonly activityLogs?: readonly OrchestrationLogEntry[]
}

/* -------------------------------------------------------------------------- */
/* Replaceable Demo Scenario JSON Schema                                      */
/* -------------------------------------------------------------------------- */

export interface DemoScenarioRoleDef {
  readonly roleId: string
  readonly departmentId: string
  readonly name: string
  readonly roleTitle: string
  readonly presetId?: string
  readonly panelId?: string
  readonly workstation?: number
  readonly initialAction?: string
  readonly defaultSteps?: readonly { readonly label: string; readonly tool?: string }[]
}

export interface DemoScenarioStage {
  readonly id: string
  readonly title: string
  readonly durationMs: number
  readonly activeEdges: readonly {
    readonly fromId: string
    readonly toId: string
    readonly direction: 'dispatch' | 'report' | 'handoff'
    readonly label?: string
  }[]
  readonly agentUpdates: readonly {
    readonly roleId: string
    readonly status: NodeRunStatus
    readonly currentAction: string
    readonly progress: number
    readonly completeStepIndex?: number
    readonly runStepIndex?: number
    readonly stepDetail?: string
    readonly deliverable?: OrchestrationDeliverable
    readonly reportSummary?: string
  }[]
  readonly advisorStatus?: { readonly text: string; readonly active: boolean }
  readonly dispatcherStatus?: { readonly text: string; readonly active: boolean }
  readonly transfer?: { readonly from: string; readonly to: string; readonly label: string }
  readonly events?: readonly Omit<OrchestrationEventItem, 'id' | 'timestamp'>[]
  readonly messages?: readonly Omit<OrchestrationGroupMessage, 'id' | 'timestamp'>[]
  readonly addReviews?: readonly Omit<OrchestrationReviewItem, 'status'>[]
  readonly markReportReady?: boolean
}

export interface OrchestrationScenario {
  readonly id: string
  readonly version: 1
  readonly title: string
  readonly subtitle: string
  readonly ownerTitle: string
  readonly ownerSubtitle: string
  readonly advisorName: string
  readonly dispatcherName: string
  readonly knowledgeAssets: number
  readonly connectedSources: number
  readonly totalSources: number
  readonly departments: readonly OrchestrationDepartment[]
  readonly roles: readonly DemoScenarioRoleDef[]
  readonly stages: readonly DemoScenarioStage[]
  readonly finalReport: Omit<OrchestrationFinalReport, 'ready'>
}
