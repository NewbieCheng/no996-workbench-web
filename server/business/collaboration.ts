import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import { getStage3Template } from '../../shared/stage3-contract.ts'
import type { BusinessRouteRequest, BusinessRouteResult } from './routes.ts'

/**
 * Minimal, honest collaboration records for Stage 3 (step 09).
 *
 * The official `agentTeam.tasks` projection is read-only and has no
 * result/version/review fields. This service only stores small business
 * references (delivery links + independent review decisions + rework rounds)
 * under the space's own business data root:
 *
 *   <rootDir>/stage3/collaboration.json
 *
 * It never creates or mutates official tasks, never copies deliverable
 * bodies or chat messages, never calls a model and never publishes anything.
 */
export const COLLABORATION_STATE_VERSION = 1 as const
export const COLLABORATION_API = '/local/v1/collaboration'

export const COLLABORATION_LIMITS = {
  identifier: 128,
  templateOrRole: 80,
  note: 2000,
  evidenceRefs: 20,
  evidenceRefLength: 300,
  reasons: 20,
  reasonLength: 500,
  maxDeliveries: 2000,
  maxReviews: 5000,
  maxEvents: 20000,
} as const

export const COLLABORATION_DECISIONS = ['approved', 'returned'] as const
export type CollaborationDecision = (typeof COLLABORATION_DECISIONS)[number]

export const COLLABORATION_EVENT_TYPES = [
  'delivery-created',
  'review-approved',
  'review-returned',
  'rework-opened',
] as const
export type CollaborationEventType = (typeof COLLABORATION_EVENT_TYPES)[number]

const StoredIdentifierSchema = z
  .string()
  .min(1)
  .max(COLLABORATION_LIMITS.identifier)
  .regex(/\S/, '标识不能为空')
const StoredTemplateOrRoleSchema = z
  .string()
  .min(1)
  .max(COLLABORATION_LIMITS.templateOrRole)
  .regex(/\S/, '模板或岗位标识不能为空')
const StoredIdSchema = z.string().regex(/^[A-Za-z0-9_-]{8,80}$/, '记录标识格式无效')

export const DeliveryRecordSchema = z
  .object({
    id: StoredIdSchema,
    templateId: StoredTemplateOrRoleSchema,
    roleId: StoredTemplateOrRoleSchema,
    memberId: StoredIdentifierSchema,
    rootSessionId: StoredIdentifierSchema,
    taskId: StoredIdentifierSchema,
    taskRevision: z.number().int().min(1).max(Number.MAX_SAFE_INTEGER),
    round: z.number().int().min(1).max(Number.MAX_SAFE_INTEGER),
    deliverableId: StoredIdentifierSchema.optional(),
    deliverableVersion: z.number().int().min(1).max(Number.MAX_SAFE_INTEGER).optional(),
    note: z.string().max(COLLABORATION_LIMITS.note),
    evidenceRefs: z
      .array(z.string().min(1).max(COLLABORATION_LIMITS.evidenceRefLength))
      .max(COLLABORATION_LIMITS.evidenceRefs),
    createdAt: z.string().datetime(),
    reworkOfDeliveryId: StoredIdentifierSchema.optional(),
  })
  .strict()
export type DeliveryRecord = z.infer<typeof DeliveryRecordSchema>

export const ReviewRecordSchema = z
  .object({
    id: StoredIdSchema,
    deliveryId: StoredIdSchema,
    templateId: StoredTemplateOrRoleSchema,
    reviewerRoleId: StoredTemplateOrRoleSchema,
    reviewerMemberId: StoredIdentifierSchema,
    decision: z.enum(COLLABORATION_DECISIONS),
    reasons: z
      .array(z.string().min(1).max(COLLABORATION_LIMITS.reasonLength))
      .max(COLLABORATION_LIMITS.reasons),
    createdAt: z.string().datetime(),
    round: z.number().int().min(1).max(Number.MAX_SAFE_INTEGER),
  })
  .strict()
export type ReviewRecord = z.infer<typeof ReviewRecordSchema>

export const CollaborationEventSchema = z
  .object({
    id: StoredIdSchema,
    type: z.enum(COLLABORATION_EVENT_TYPES),
    at: z.string().datetime(),
    taskId: StoredIdentifierSchema,
    deliveryId: StoredIdSchema,
    round: z.number().int().min(1).max(Number.MAX_SAFE_INTEGER),
    reviewId: StoredIdSchema.optional(),
    reworkOfDeliveryId: StoredIdSchema.optional(),
  })
  .strict()
export type CollaborationEvent = z.infer<typeof CollaborationEventSchema>

const PersistedCollaborationStateSchema = z
  .object({
    version: z.literal(COLLABORATION_STATE_VERSION),
    deliveries: z.array(DeliveryRecordSchema).max(COLLABORATION_LIMITS.maxDeliveries),
    reviews: z.array(ReviewRecordSchema).max(COLLABORATION_LIMITS.maxReviews),
    events: z.array(CollaborationEventSchema).max(COLLABORATION_LIMITS.maxEvents),
  })
  .strict()
type PersistedCollaborationState = z.infer<typeof PersistedCollaborationStateSchema>

export interface CollaborationSummary {
  deliveryCount: number
  approvedCount: number
  returnedCount: number
  openReworkCount: number
}

export interface CollaborationStateResponse {
  version: typeof COLLABORATION_STATE_VERSION
  deliveries: DeliveryRecord[]
  reviews: ReviewRecord[]
  events: CollaborationEvent[]
  summary: CollaborationSummary
}

export interface CollaborationService {
  readonly rootDir: string
  readonly statePath: string
  getState(): Promise<CollaborationStateResponse>
  createDelivery(input: unknown): Promise<{ delivery: DeliveryRecord; state: CollaborationStateResponse }>
  createReview(input: unknown): Promise<{
    review: ReviewRecord
    delivery: DeliveryRecord
    state: CollaborationStateResponse
  }>
}

export class CollaborationServiceError extends Error {
  readonly code: string
  readonly status: number
  readonly action: string

  constructor(code: string, status: number, message: string, action = 'review') {
    super(message)
    this.code = code
    this.status = status
    this.action = action
  }
}

function storageError(message: string): CollaborationServiceError {
  return new CollaborationServiceError('STORAGE_UNAVAILABLE', 503, message, 'retry')
}

function invalidInput(message: string): CollaborationServiceError {
  return new CollaborationServiceError('INVALID_INPUT', 400, message)
}

const RequestIdentifierSchema = z
  .string()
  .trim()
  .min(1)
  .max(COLLABORATION_LIMITS.identifier)
const RequestTemplateOrRoleSchema = z
  .string()
  .trim()
  .min(1)
  .max(COLLABORATION_LIMITS.templateOrRole)
const PositiveRevisionSchema = z.number().int().min(1).max(Number.MAX_SAFE_INTEGER)

const DeliveryCreateRequestSchema = z
  .object({
    templateId: RequestTemplateOrRoleSchema,
    roleId: RequestTemplateOrRoleSchema,
    memberId: RequestIdentifierSchema,
    rootSessionId: RequestIdentifierSchema,
    taskId: RequestIdentifierSchema,
    taskRevision: PositiveRevisionSchema,
    round: PositiveRevisionSchema.optional(),
    deliverableId: RequestIdentifierSchema.optional(),
    deliverableVersion: PositiveRevisionSchema.optional(),
    note: z.string().trim().max(COLLABORATION_LIMITS.note).optional(),
    evidenceRefs: z
      .array(
        z
          .string()
          .trim()
          .min(1)
          .max(COLLABORATION_LIMITS.evidenceRefLength),
      )
      .max(COLLABORATION_LIMITS.evidenceRefs)
      .optional(),
    reworkOfDeliveryId: RequestIdentifierSchema.optional(),
  })
  .strict()

const ReviewCreateRequestSchema = z
  .object({
    deliveryId: RequestIdentifierSchema,
    reviewerRoleId: RequestTemplateOrRoleSchema,
    reviewerMemberId: RequestIdentifierSchema,
    decision: z.enum(COLLABORATION_DECISIONS),
    reasons: z
      .array(z.string().trim().max(COLLABORATION_LIMITS.reasonLength))
      .max(COLLABORATION_LIMITS.reasons)
      .optional(),
  })
  .strict()

function emptyState(): PersistedCollaborationState {
  return { version: COLLABORATION_STATE_VERSION, deliveries: [], reviews: [], events: [] }
}

function newRecordId(prefix: 'cdl' | 'crv' | 'cev'): string {
  return `${prefix}_${randomUUID().replaceAll('-', '')}`
}

function hasReturnedReview(state: PersistedCollaborationState, deliveryId: string): boolean {
  return state.reviews.some((review) => review.deliveryId === deliveryId && review.decision === 'returned')
}

function summarize(state: PersistedCollaborationState): CollaborationSummary {
  const returned = new Set<string>()
  const approved = new Set<string>()
  for (const review of state.reviews) {
    if (review.decision === 'returned') returned.add(review.deliveryId)
    else approved.add(review.deliveryId)
  }
  let approvedCount = 0
  let returnedCount = 0
  let openReworkCount = 0
  for (const delivery of state.deliveries) {
    if (returned.has(delivery.id)) {
      returnedCount += 1
      const reworked = state.deliveries.some(
        (other) => other.taskId === delivery.taskId && other.round === delivery.round + 1,
      )
      if (!reworked) openReworkCount += 1
    } else if (approved.has(delivery.id)) {
      approvedCount += 1
    }
  }
  return {
    deliveryCount: state.deliveries.length,
    approvedCount,
    returnedCount,
    openReworkCount,
  }
}

function stateResponse(state: PersistedCollaborationState): CollaborationStateResponse {
  return {
    version: state.version,
    deliveries: state.deliveries,
    reviews: state.reviews,
    events: state.events,
    summary: summarize(state),
  }
}

function invalidLoadedState(): never {
  throw storageError('协作记录结构无效，未覆盖原文件')
}

function validateLoadedState(state: PersistedCollaborationState): void {
  const deliveriesById = new Map<string, DeliveryRecord>()
  const roundsByTask = new Map<string, Map<number, DeliveryRecord>>()
  for (const delivery of state.deliveries) {
    if (deliveriesById.has(delivery.id)) invalidLoadedState()
    deliveriesById.set(delivery.id, delivery)
    if (delivery.deliverableVersion !== undefined && delivery.deliverableId === undefined) invalidLoadedState()
    const template = getStage3Template(delivery.templateId)
    if (!template || !template.roles.some((role) => role.id === delivery.roleId)) invalidLoadedState()
    const rounds = roundsByTask.get(delivery.taskId) ?? new Map<number, DeliveryRecord>()
    if (rounds.has(delivery.round)) invalidLoadedState()
    rounds.set(delivery.round, delivery)
    roundsByTask.set(delivery.taskId, rounds)
  }
  for (const rounds of roundsByTask.values()) {
    const maxRound = Math.max(...rounds.keys())
    for (let round = 1; round <= maxRound; round += 1) {
      if (!rounds.has(round)) invalidLoadedState()
    }
    for (const delivery of rounds.values()) {
      if (delivery.round === 1) {
        if (delivery.reworkOfDeliveryId !== undefined) invalidLoadedState()
      } else {
        const prior = rounds.get(delivery.round - 1)
        if (!prior || delivery.reworkOfDeliveryId !== prior.id) invalidLoadedState()
      }
    }
  }
  const reviewsById = new Map<string, ReviewRecord>()
  const reviewsByDelivery = new Map<string, ReviewRecord[]>()
  for (const review of state.reviews) {
    if (reviewsById.has(review.id)) invalidLoadedState()
    reviewsById.set(review.id, review)
    const delivery = deliveriesById.get(review.deliveryId)
    if (!delivery) invalidLoadedState()
    if (delivery.templateId !== review.templateId || delivery.round !== review.round) invalidLoadedState()
    const template = getStage3Template(review.templateId)
    if (!template || !template.roles.some((role) => role.id === review.reviewerRoleId)) invalidLoadedState()
    if (review.reviewerRoleId === delivery.roleId || review.reviewerMemberId === delivery.memberId) {
      invalidLoadedState()
    }
    if (review.decision === 'returned' && review.reasons.length === 0) invalidLoadedState()
    const previous = reviewsByDelivery.get(review.deliveryId) ?? []
    if (
      previous.some(
        (item) => item.reviewerRoleId === review.reviewerRoleId || item.reviewerMemberId === review.reviewerMemberId,
      )
    ) {
      invalidLoadedState()
    }
    if (review.decision === 'approved' && previous.some((item) => item.decision === 'returned')) {
      invalidLoadedState()
    }
    previous.push(review)
    reviewsByDelivery.set(review.deliveryId, previous)
  }
  for (const rounds of roundsByTask.values()) {
    for (const delivery of rounds.values()) {
      if (delivery.round <= 1) continue
      const prior = rounds.get(delivery.round - 1)
      if (!prior) invalidLoadedState()
      if (!(reviewsByDelivery.get(prior.id) ?? []).some((review) => review.decision === 'returned')) {
        invalidLoadedState()
      }
    }
  }
  const eventIds = new Set<string>()
  for (const event of state.events) {
    if (eventIds.has(event.id)) invalidLoadedState()
    eventIds.add(event.id)
    if (!deliveriesById.has(event.deliveryId)) invalidLoadedState()
    if (event.reviewId !== undefined && !reviewsById.has(event.reviewId)) invalidLoadedState()
    if (event.reworkOfDeliveryId !== undefined && !deliveriesById.has(event.reworkOfDeliveryId)) {
      invalidLoadedState()
    }
  }
}

function parseState(raw: string): PersistedCollaborationState {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw storageError('协作记录文件损坏，未覆盖原文件')
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw storageError('协作记录版本或格式不受支持，未覆盖原文件')
  }
  const record = parsed as Record<string, unknown>
  if (record.version !== COLLABORATION_STATE_VERSION || typeof record.version !== 'number') {
    throw storageError('协作记录版本或格式不受支持，未覆盖原文件')
  }
  const result = PersistedCollaborationStateSchema.safeParse(parsed)
  if (!result.success) {
    throw storageError('协作记录结构无效，未覆盖原文件')
  }
  validateLoadedState(result.data)
  return result.data
}

/**
 * Serialize reads and writes per state file inside this process, so even two
 * service instances over the same root cannot interleave read-modify-write.
 * Atomic temp-file + rename keeps the committed file complete.
 */
const collaborationQueues = new Map<string, Promise<unknown>>()

function serialize<T>(key: string, work: () => Promise<T>): Promise<T> {
  const previous = collaborationQueues.get(key) ?? Promise.resolve()
  const run = previous.then(work, work)
  const settled = run.then(
    () => undefined,
    () => undefined,
  )
  collaborationQueues.set(key, settled)
  settled.then(() => {
    if (collaborationQueues.get(key) === settled) collaborationQueues.delete(key)
  })
  return run
}

export function createCollaborationService(options: {
  rootDir: string
  now?: () => number
}): CollaborationService {
  if (!options || typeof options.rootDir !== 'string' || options.rootDir.length === 0) {
    throw new TypeError('createCollaborationService requires { rootDir }')
  }
  const rootDir = options.rootDir
  const now = options.now ?? Date.now
  const stateDir = join(rootDir, 'stage3')
  const statePath = join(stateDir, 'collaboration.json')

  async function readState(): Promise<PersistedCollaborationState> {
    let raw: string
    try {
      raw = await readFile(statePath, 'utf8')
    } catch (error) {
      const code = (error as NodeJS.ErrnoException | null)?.code
      if (code === 'ENOENT') return emptyState()
      throw storageError('协作记录暂时无法读取')
    }
    return parseState(raw)
  }

  async function writeState(state: PersistedCollaborationState): Promise<void> {
    const validated = PersistedCollaborationStateSchema.parse(state)
    const temp = join(stateDir, `.collaboration-${process.pid}-${randomUUID()}.tmp`)
    try {
      await mkdir(stateDir, { recursive: true })
      await writeFile(temp, `${JSON.stringify(validated, null, 2)}\n`, 'utf8')
      await rename(temp, statePath)
    } catch {
      try {
        await unlink(temp)
      } catch {
        // best-effort cleanup only
      }
      throw storageError('协作记录暂时无法保存')
    }
  }

  return {
    rootDir,
    statePath,

    async getState() {
      return serialize(statePath, async () => stateResponse(await readState()))
    },

    createDelivery(input: unknown) {
      return serialize(statePath, async () => {
        const parsed = DeliveryCreateRequestSchema.safeParse(input)
        if (!parsed.success) {
          throw invalidInput('交付引用请求不符合要求（含未知字段、缺失字段、类型/长度/范围错误）')
        }
        const req = parsed.data
        if (req.deliverableVersion !== undefined && req.deliverableId === undefined) {
          throw invalidInput('指定 deliverableVersion 时必须同时提供 deliverableId')
        }
        const template = getStage3Template(req.templateId)
        if (!template) {
          throw new CollaborationServiceError('TEMPLATE_NOT_FOUND', 404, '没有找到对应的组织模板')
        }
        if (!template.roles.some((role) => role.id === req.roleId)) {
          throw new CollaborationServiceError('ROLE_NOT_FOUND', 404, '该岗位不属于所选组织模板')
        }
        const current = await readState()
        const taskDeliveries = current.deliveries.filter((delivery) => delivery.taskId === req.taskId)
        if (
          taskDeliveries.some(
            (delivery) =>
              delivery.templateId !== req.templateId || delivery.rootSessionId !== req.rootSessionId,
          )
        ) {
          throw new CollaborationServiceError(
            'TASK_LINK_CONFLICT',
            409,
            '同一任务已绑定到其他模板或主会话，不能混用',
          )
        }

        let round: number
        let reworkOfDeliveryId: string | undefined
        if (taskDeliveries.length === 0) {
          if (req.round !== undefined && req.round !== 1) {
            throw new CollaborationServiceError('ROUND_SEQUENCE_INVALID', 400, '首次交付的轮次必须为 1')
          }
          if (req.reworkOfDeliveryId !== undefined) {
            throw invalidInput('首次交付不能指定返工来源')
          }
          round = 1
        } else {
          const maxRound = Math.max(...taskDeliveries.map((delivery) => delivery.round))
          const prior = taskDeliveries.find((delivery) => delivery.round === maxRound)
          if (!prior) {
            throw storageError('协作记录结构无效，未覆盖原文件')
          }
          if (!hasReturnedReview(current, prior.id)) {
            throw new CollaborationServiceError(
              'ROUND_NOT_OPEN',
              409,
              '上一轮交付尚未被退回，不能创建新一轮交付',
            )
          }
          const expected = maxRound + 1
          if (req.round !== undefined && req.round !== expected) {
            throw new CollaborationServiceError(
              'ROUND_SEQUENCE_INVALID',
              400,
              '返工交付的轮次必须为上一轮 + 1',
            )
          }
          if (req.reworkOfDeliveryId !== undefined && req.reworkOfDeliveryId !== prior.id) {
            throw new CollaborationServiceError(
              'REWORK_REFERENCE_INVALID',
              400,
              '返工交付必须关联最近被退回的上一轮交付',
            )
          }
          if (!Number.isSafeInteger(expected)) {
            throw new CollaborationServiceError('INPUT_TOO_LARGE', 413, '返工轮次已达上限')
          }
          round = expected
          reworkOfDeliveryId = prior.id
        }

        if (current.deliveries.length >= COLLABORATION_LIMITS.maxDeliveries) {
          throw new CollaborationServiceError('INPUT_TOO_LARGE', 413, '交付引用数量已达上限')
        }
        const ts = new Date(now()).toISOString()
        const delivery = DeliveryRecordSchema.parse({
          id: newRecordId('cdl'),
          templateId: req.templateId,
          roleId: req.roleId,
          memberId: req.memberId,
          rootSessionId: req.rootSessionId,
          taskId: req.taskId,
          taskRevision: req.taskRevision,
          round,
          ...(req.deliverableId !== undefined ? { deliverableId: req.deliverableId } : {}),
          ...(req.deliverableVersion !== undefined
            ? { deliverableVersion: req.deliverableVersion }
            : {}),
          note: req.note ?? '',
          evidenceRefs: req.evidenceRefs ?? [],
          createdAt: ts,
          ...(reworkOfDeliveryId !== undefined ? { reworkOfDeliveryId } : {}),
        })
        const events: CollaborationEvent[] = [
          ...current.events,
          CollaborationEventSchema.parse({
            id: newRecordId('cev'),
            type: 'delivery-created',
            at: ts,
            taskId: delivery.taskId,
            deliveryId: delivery.id,
            round: delivery.round,
          }),
        ]
        if (reworkOfDeliveryId !== undefined) {
          events.push(
            CollaborationEventSchema.parse({
              id: newRecordId('cev'),
              type: 'rework-opened',
              at: ts,
              taskId: delivery.taskId,
              deliveryId: delivery.id,
              round: delivery.round,
              reworkOfDeliveryId,
            }),
          )
        }
        const next = PersistedCollaborationStateSchema.parse({
          version: COLLABORATION_STATE_VERSION,
          deliveries: [...current.deliveries, delivery],
          reviews: current.reviews,
          events,
        })
        validateLoadedState(next)
        await writeState(next)
        return { delivery, state: stateResponse(next) }
      })
    },

    createReview(input: unknown) {
      return serialize(statePath, async () => {
        const parsed = ReviewCreateRequestSchema.safeParse(input)
        if (!parsed.success) {
          throw invalidInput('审核请求不符合要求（含未知字段、缺失字段、类型/长度/范围错误）')
        }
        const req = parsed.data
        const reasons = (req.reasons ?? []).map((reason) => reason.trim()).filter((reason) => reason.length > 0)
        if (req.decision === 'returned' && reasons.length === 0) {
          throw new CollaborationServiceError(
            'RETURN_REASONS_REQUIRED',
            400,
            '退回审核必须至少填写一条原因',
          )
        }
        const current = await readState()
        const delivery = current.deliveries.find((item) => item.id === req.deliveryId)
        if (!delivery) {
          throw new CollaborationServiceError('DELIVERY_NOT_FOUND', 404, '未找到对应的交付引用')
        }
        const template = getStage3Template(delivery.templateId)
        if (!template) {
          throw storageError('协作记录结构无效，未覆盖原文件')
        }
        if (!template.roles.some((role) => role.id === req.reviewerRoleId)) {
          throw new CollaborationServiceError('ROLE_NOT_FOUND', 404, '审核岗位不属于该交付所属模板')
        }
        if (req.reviewerRoleId === delivery.roleId || req.reviewerMemberId === delivery.memberId) {
          throw new CollaborationServiceError(
            'SELF_REVIEW_FORBIDDEN',
            409,
            '审核人必须独立于交付作者：审核角色和审核成员都不能与作者相同',
          )
        }
        const deliveryReviews = current.reviews.filter((review) => review.deliveryId === delivery.id)
        if (
          deliveryReviews.some(
            (review) =>
              review.reviewerRoleId === req.reviewerRoleId ||
              review.reviewerMemberId === req.reviewerMemberId,
          )
        ) {
          throw new CollaborationServiceError(
            'DUPLICATE_REVIEW',
            409,
            '同一审核角色或审核成员不能对同一交付重复审核',
          )
        }
        if (deliveryReviews.some((review) => review.decision === 'returned')) {
          throw new CollaborationServiceError(
            'DELIVERY_RETURNED',
            409,
            '该交付已被退回，不能继续审核；请创建下一轮返工交付',
          )
        }
        if (current.reviews.length >= COLLABORATION_LIMITS.maxReviews) {
          throw new CollaborationServiceError('INPUT_TOO_LARGE', 413, '审核记录数量已达上限')
        }
        const ts = new Date(now()).toISOString()
        const review = ReviewRecordSchema.parse({
          id: newRecordId('crv'),
          deliveryId: delivery.id,
          templateId: delivery.templateId,
          reviewerRoleId: req.reviewerRoleId,
          reviewerMemberId: req.reviewerMemberId,
          decision: req.decision,
          reasons,
          createdAt: ts,
          round: delivery.round,
        })
        const events: CollaborationEvent[] = [
          ...current.events,
          CollaborationEventSchema.parse({
            id: newRecordId('cev'),
            type: req.decision === 'approved' ? 'review-approved' : 'review-returned',
            at: ts,
            taskId: delivery.taskId,
            deliveryId: delivery.id,
            round: delivery.round,
            reviewId: review.id,
          }),
        ]
        const next = PersistedCollaborationStateSchema.parse({
          version: COLLABORATION_STATE_VERSION,
          deliveries: current.deliveries,
          reviews: [...current.reviews, review],
          events,
        })
        validateLoadedState(next)
        await writeState(next)
        return { review, delivery, state: stateResponse(next) }
      })
    },
  }
}

function ok(body: unknown, status = 200): BusinessRouteResult {
  return { status, body }
}

function fail(status: number, code: string, message: string, action = 'review'): BusinessRouteResult {
  return { status, body: { error: { code, message, action } } }
}

export async function handleCollaborationRoute(input: {
  method: string
  path: string
  body: unknown
  service: CollaborationService
}): Promise<BusinessRouteResult | null> {
  const { method, path, body, service } = input
  if (!path.startsWith(COLLABORATION_API)) return null
  try {
    if (path === `${COLLABORATION_API}/state`) {
      if (method !== 'GET') return fail(405, 'INVALID_INPUT', '不支持的请求方法', 'none')
      return ok(await service.getState())
    }
    if (path === `${COLLABORATION_API}/deliveries`) {
      if (method !== 'POST') return fail(405, 'INVALID_INPUT', '不支持的请求方法', 'none')
      return ok(await service.createDelivery(body), 201)
    }
    if (path === `${COLLABORATION_API}/reviews`) {
      if (method !== 'POST') return fail(405, 'INVALID_INPUT', '不支持的请求方法', 'none')
      return ok(await service.createReview(body), 201)
    }
    return null
  } catch (error) {
    if (error instanceof CollaborationServiceError) {
      return {
        status: error.status,
        body: { error: { code: error.code, message: error.message, action: error.action } },
      }
    }
    return {
      status: 500,
      body: { error: { code: 'INTERNAL_ERROR', message: '协作记录服务处理失败', action: 'review' } },
    }
  }
}

export type { BusinessRouteRequest }
