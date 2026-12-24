import type {
  BrainBindings,
  BrainEntityRequest,
  BrainEntityResult,
  BrainPrivacy,
  BrainProposalCreateRequest,
  BrainProposalCreateResult,
  BrainProposalReviewRequest,
  BrainProposalReviewResult,
  BrainProposalSourceKind,
  BrainScope,
  BrainSnapshot,
  BrainStatus,
} from '../../../../../shared/brain-contract.ts'

export interface StudioAutoOverviewOptions {
  sessionId?: string
  limit?: number
}

export interface MemoryAutoOverview {
  configured: boolean
  native: boolean
  nativeTurnInjection: boolean
  settings?: unknown
  status?: unknown
  paused: boolean
  aggregateEnabled: boolean
  knowledgeAvailable: boolean
  activeTurn?: unknown
  turns: unknown[]
  notes: unknown[]
  receipts: unknown[]
  sources?: unknown
  degraded: boolean
  lastErrorCode: string | null
  observedAt?: string
  [key: string]: unknown
}

export interface StudioPersonaProposalInput {
  title: string
  body: string
  bindings?: BrainBindings
  scope?: BrainScope
  projectId?: string | null
  privacy?: BrainPrivacy
  sourceKind?: BrainProposalSourceKind
  sourceText?: string
  requestId?: string
  idempotencyKey?: string
}

export interface StudioMemoryClient {
  brainStatus(): Promise<BrainStatus>
  brainSnapshot(): Promise<BrainSnapshot>
  createProposal(input: BrainProposalCreateRequest): Promise<BrainProposalCreateResult>
  reviewProposal(input: BrainProposalReviewRequest): Promise<BrainProposalReviewResult>
  createEntity(input: BrainEntityRequest): Promise<BrainEntityResult>
  autoOverview(options?: StudioAutoOverviewOptions | string): Promise<MemoryAutoOverview>
  buildPersonaProposalInput(input: StudioPersonaProposalInput): BrainProposalCreateRequest
}
