/**
 * Brand-side same-origin client for the existing Memory/MyBrain Host
 * (`/api/workbench-memory`). Receipts are returned as-is; a new proposal
 * remains pending human review and is never auto-reviewed here.
 */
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
import {
  STUDIO_MEMORY_API_PREFIX,
  type StudioMemoryClientOptions,
} from './config.ts'
import { createMemoryError, isRecord } from './errors.ts'
import { createTransport } from './transport.ts'
import type {
  MemoryAutoOverview,
  StudioAutoOverviewOptions,
  StudioMemoryClient,
  StudioPersonaProposalInput,
} from './memory-types.ts'

/**
 * Build the strict `BrainProposalCreateRequest` for the `persona` template.
 * Only fields explicitly provided by the caller are forwarded; the helper
 * never adds ids, booleans, defaults, or a review decision, and makes no Host
 * call. `templateKey: 'persona'` is set explicitly for this helper.
 */
export function buildPersonaProposalInput(input: StudioPersonaProposalInput): BrainProposalCreateRequest {
  if (!isRecord(input)) {
    throw new TypeError('buildPersonaProposalInput requires an input object')
  }
  const result: Record<string, unknown> = { templateKey: 'persona' }
  if (input.title !== undefined) result.title = input.title
  if (input.body !== undefined) result.body = input.body
  if (input.bindings !== undefined) result.bindings = input.bindings
  if (input.scope !== undefined) result.scope = input.scope
  if (input.projectId !== undefined) result.projectId = input.projectId
  if (input.privacy !== undefined) result.privacy = input.privacy
  if (input.sourceKind !== undefined) result.sourceKind = input.sourceKind
  if (input.sourceText !== undefined) result.sourceText = input.sourceText
  if (input.requestId !== undefined) result.requestId = input.requestId
  if (input.idempotencyKey !== undefined) result.idempotencyKey = input.idempotencyKey
  return result as unknown as BrainProposalCreateRequest
}

export function buildAutoOverviewPath(input?: StudioAutoOverviewOptions | string): string {
  let sessionId: string | undefined
  let limit: number | undefined
  if (typeof input === 'string') {
    sessionId = input
  } else if (isRecord(input)) {
    sessionId = typeof input.sessionId === 'string' ? input.sessionId : undefined
    limit = typeof input.limit === 'number' ? input.limit : undefined
  }
  const query: string[] = []
  if (typeof sessionId === 'string' && sessionId.length > 0) {
    query.push(`sessionId=${encodeURIComponent(sessionId)}`)
  }
  if (typeof limit === 'number' && Number.isFinite(limit)) {
    query.push(`limit=${encodeURIComponent(String(limit))}`)
  }
  return query.length > 0 ? `/auto/overview?${query.join('&')}` : '/auto/overview'
}

export function createStudioMemoryClient(options: StudioMemoryClientOptions = {}): StudioMemoryClient {
  const opts = options && typeof options === 'object' ? options : {}
  const send = createTransport(opts, STUDIO_MEMORY_API_PREFIX, createMemoryError)

  async function brainStatus(): Promise<BrainStatus> {
    return await send('GET', '/brain/status') as BrainStatus
  }

  async function brainSnapshot(): Promise<BrainSnapshot> {
    return await send('POST', '/brain/snapshot', {}) as BrainSnapshot
  }

  async function createProposal(input: BrainProposalCreateRequest): Promise<BrainProposalCreateResult> {
    if (!isRecord(input)) {
      throw createMemoryError('提案参数无效。', 400, 'INVALID_INPUT', 'none')
    }
    // Host reads this body directly as BrainProposalCreateRequestSchema. The
    // receipt is returned as-is; a new proposal remains pending human review.
    return await send('POST', '/brain/proposal/create', input) as BrainProposalCreateResult
  }

  async function reviewProposal(input: BrainProposalReviewRequest): Promise<BrainProposalReviewResult> {
    if (!isRecord(input)) {
      throw createMemoryError('审核参数无效。', 400, 'INVALID_INPUT', 'none')
    }
    return await send('POST', '/brain/proposal/review', input) as BrainProposalReviewResult
  }

  async function createEntity(input: BrainEntityRequest): Promise<BrainEntityResult> {
    if (!isRecord(input)) {
      throw createMemoryError('实体参数无效。', 400, 'INVALID_INPUT', 'none')
    }
    return await send('POST', '/brain/entity', input) as BrainEntityResult
  }

  async function autoOverview(input?: StudioAutoOverviewOptions | string): Promise<MemoryAutoOverview> {
    return await send('GET', buildAutoOverviewPath(input)) as MemoryAutoOverview
  }

  return {
    brainStatus,
    brainSnapshot,
    createProposal,
    reviewProposal,
    createEntity,
    autoOverview,
    buildPersonaProposalInput,
  }
}
