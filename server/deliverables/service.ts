import { createHash, randomUUID } from 'node:crypto'
import {
  DELIVERABLE_LIMITS,
  DeliverableCreateRequestSchema,
  DeliverableListRequestSchema,
  DeliverableListResponseSchema,
  DeliverableReviewRequestSchema,
  DeliverableReviseRequestSchema,
  DeliverableSchema,
  type Deliverable,
  type DeliverableCreateRequest,
  type DeliverableListRequest,
  type DeliverableListResponse,
  type DeliverableReviewRequest,
  type DeliverableReviseRequest,
} from '../../shared/deliverable-contract.ts'
import {
  deliverableStatePath,
  loadDeliverableState,
  saveDeliverableState,
  type PersistedDeliverableState,
} from './store.ts'

export class DeliverableServiceError extends Error {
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

export interface DeliverableServiceOptions {
  rootDir: string
  principalId: string
  now?: () => string
}

export interface DeliverableService {
  list(input?: DeliverableListRequest): Promise<DeliverableListResponse>
  create(input: DeliverableCreateRequest): Promise<Deliverable>
  revise(input: DeliverableReviseRequest): Promise<Deliverable>
  review(input: DeliverableReviewRequest): Promise<Deliverable>
}

function fingerprintOf(value: unknown): string {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex')
}

function newDeliverableId(): string {
  return `dlv_${randomUUID().replaceAll('-', '').slice(0, 16)}`
}

export function createDeliverableService(options: DeliverableServiceOptions): DeliverableService {
  if (!options || typeof options.rootDir !== 'string' || !options.principalId) {
    throw new TypeError('createDeliverableService requires { rootDir, principalId }')
  }
  const filePath = deliverableStatePath(options.rootDir)
  const now = options.now ?? (() => new Date().toISOString())
  let state: PersistedDeliverableState | null = null
  let queue: Promise<unknown> = Promise.resolve()

  function serialized<T>(fn: () => Promise<T>): Promise<T> {
    const next = queue.then(fn, fn)
    queue = next.then(
      () => undefined,
      () => undefined,
    )
    return next
  }

  async function ensureLoaded(): Promise<PersistedDeliverableState> {
    if (!state) {
      state = await loadDeliverableState(filePath)
    }
    return state
  }

  async function persist(next: PersistedDeliverableState): Promise<void> {
    await saveDeliverableState(filePath, next)
    state = next
  }

  function findIdempotent(
    s: PersistedDeliverableState,
    requestId: string,
    action: 'create' | 'revise' | 'review',
    fp: string,
  ): Deliverable | null {
    const existing = s.requests.find((r) => r.requestId === requestId)
    if (!existing) return null
    if (existing.action !== action || existing.fingerprint !== fp) {
      throw new DeliverableServiceError('REQUEST_CONFLICT', 409, '同一请求标识不能用于不同的作品操作')
    }
    const found = s.deliverables.find((d) => d.id === existing.deliverableId)
    if (!found) {
      throw new DeliverableServiceError('NOT_FOUND', 404, '关联的作品已不存在')
    }
    return found
  }

  return {
    async list(input = {}) {
      const parsed = DeliverableListRequestSchema.safeParse(input)
      if (!parsed.success) {
        throw new DeliverableServiceError('INVALID_INPUT', 400, '作品列表查询参数不符合要求')
      }
      return serialized(async () => {
        const s = await ensureLoaded()
        const filter = parsed.data
        const items = s.deliverables
          .filter((item) => {
            if (filter.conversationId && item.conversationId !== filter.conversationId) return false
            if (filter.cardKey && item.cardKey !== filter.cardKey) return false
            if (filter.pageId && item.pageId !== filter.pageId) return false
            if (filter.workId && item.workId !== filter.workId) return false
            return true
          })
          .slice()
          .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        return DeliverableListResponseSchema.parse({ items })
      })
    },

    async create(input) {
      const parsed = DeliverableCreateRequestSchema.safeParse(input)
      if (!parsed.success) {
        throw new DeliverableServiceError('INVALID_INPUT', 400, '创建作品请求不符合要求')
      }
      const req = parsed.data
      const { requestId, ...payload } = req
      const fp = fingerprintOf(payload)
      return serialized(async () => {
        const s = await ensureLoaded()
        const replay = findIdempotent(s, requestId, 'create', fp)
        if (replay) return replay
        const ts = now()
        const created = DeliverableSchema.parse({
          id: newDeliverableId(),
          title: req.title,
          ...(req.cardKey ? { cardKey: req.cardKey } : {}),
          ...(req.pageId ? { pageId: req.pageId } : {}),
          ...(req.slotKey ? { slotKey: req.slotKey } : {}),
          ...(req.workId ? { workId: req.workId } : {}),
          ...(req.conversationId ? { conversationId: req.conversationId } : {}),
          currentVersion: 1,
          status: 'pending_review',
          versions: [
            {
              version: 1,
              content: req.content,
              ...(req.summary ? { summary: req.summary } : {}),
              authorRef: options.principalId,
              sourceKind: req.sourceKind,
              ...(req.conversationId ? { sourceConversationId: req.conversationId } : {}),
              ...(req.sourceRunId ? { sourceRunId: req.sourceRunId } : {}),
              ...(req.sourceTaskRef ? { sourceTaskRef: req.sourceTaskRef } : {}),
              createdAt: ts,
              status: 'pending_review',
            },
          ],
          createdAt: ts,
          updatedAt: ts,
          revision: 1,
        })
        const next: PersistedDeliverableState = {
          version: s.version,
          deliverables: [...s.deliverables.slice(-(DELIVERABLE_LIMITS.maxDeliverables - 1)), created],
          requests: [
            ...s.requests.slice(-(DELIVERABLE_LIMITS.maxRequests - 1)),
            { requestId, action: 'create', fingerprint: fp, deliverableId: created.id },
          ],
        }
        await persist(next)
        return created
      })
    },

    async revise(input) {
      const parsed = DeliverableReviseRequestSchema.safeParse(input)
      if (!parsed.success) {
        throw new DeliverableServiceError('INVALID_INPUT', 400, '修订作品请求不符合要求')
      }
      const req = parsed.data
      const { requestId, ...payload } = req
      const fp = fingerprintOf(payload)
      return serialized(async () => {
        const s = await ensureLoaded()
        const replay = findIdempotent(s, requestId, 'revise', fp)
        if (replay) return replay
        const index = s.deliverables.findIndex((d) => d.id === req.id)
        if (index === -1) {
          throw new DeliverableServiceError('NOT_FOUND', 404, '未找到对应作品')
        }
        const current = s.deliverables[index]!
        if (current.revision !== req.expectedRevision) {
          throw new DeliverableServiceError('REQUEST_CONFLICT', 409, '作品已被更新，请刷新后再提交新版本')
        }
        if (current.versions.length >= DELIVERABLE_LIMITS.maxVersionsPerDeliverable) {
          throw new DeliverableServiceError('INPUT_TOO_LARGE', 413, '单个作品的版本数量已达上限')
        }
        const ts = now()
        const nextVersionNumber = current.currentVersion + 1
        const priorVersions = current.versions.map((v) =>
          v.status === 'pending_review' || v.status === 'accepted' ? { ...v, status: 'superseded' as const } : v,
        )
        const updated = DeliverableSchema.parse({
          ...current,
          currentVersion: nextVersionNumber,
          status: 'pending_review',
          versions: [
            ...priorVersions,
            {
              version: nextVersionNumber,
              content: req.content,
              ...(req.summary ? { summary: req.summary } : {}),
              authorRef: options.principalId,
              sourceKind: req.sourceKind,
              ...(req.sourceConversationId
                ? { sourceConversationId: req.sourceConversationId }
                : current.conversationId
                  ? { sourceConversationId: current.conversationId }
                  : {}),
              ...(req.sourceRunId ? { sourceRunId: req.sourceRunId } : {}),
              ...(req.sourceTaskRef ? { sourceTaskRef: req.sourceTaskRef } : {}),
              createdAt: ts,
              status: 'pending_review',
            },
          ],
          updatedAt: ts,
          revision: current.revision + 1,
        })
        const nextDeliverables = s.deliverables.slice()
        nextDeliverables[index] = updated
        await persist({
          version: s.version,
          deliverables: nextDeliverables,
          requests: [
            ...s.requests.slice(-(DELIVERABLE_LIMITS.maxRequests - 1)),
            { requestId, action: 'revise', fingerprint: fp, deliverableId: updated.id },
          ],
        })
        return updated
      })
    },

    async review(input) {
      const parsed = DeliverableReviewRequestSchema.safeParse(input)
      if (!parsed.success) {
        throw new DeliverableServiceError('INVALID_INPUT', 400, '审核作品请求不符合要求')
      }
      const req = parsed.data
      const { requestId, ...payload } = req
      const fp = fingerprintOf(payload)
      return serialized(async () => {
        const s = await ensureLoaded()
        const replay = findIdempotent(s, requestId, 'review', fp)
        if (replay) return replay
        const index = s.deliverables.findIndex((d) => d.id === req.id)
        if (index === -1) {
          throw new DeliverableServiceError('NOT_FOUND', 404, '未找到对应作品')
        }
        const current = s.deliverables[index]!
        if (current.revision !== req.expectedRevision) {
          throw new DeliverableServiceError('REQUEST_CONFLICT', 409, '作品已被更新，请刷新后再审核')
        }
        const verIndex = current.versions.findIndex((v) => v.version === req.version)
        if (verIndex === -1) {
          throw new DeliverableServiceError('NOT_FOUND', 404, '未找到指定的作品版本')
        }
        const targetStatus = req.action === 'accept' ? ('accepted' as const) : ('revision_requested' as const)
        const nextVersions = current.versions.map((v, i) => {
          if (i !== verIndex) {
            return req.action === 'accept' && v.status === 'accepted'
              ? { ...v, status: 'superseded' as const }
              : v
          }
          return {
            ...v,
            status: targetStatus,
            ...(req.reviewNote ? { reviewNote: req.reviewNote } : {}),
          }
        })
        const updated = DeliverableSchema.parse({
          ...current,
          currentVersion: req.version,
          status: targetStatus,
          versions: nextVersions,
          updatedAt: now(),
          revision: current.revision + 1,
        })
        const nextDeliverables = s.deliverables.slice()
        nextDeliverables[index] = updated
        await persist({
          version: s.version,
          deliverables: nextDeliverables,
          requests: [
            ...s.requests.slice(-(DELIVERABLE_LIMITS.maxRequests - 1)),
            { requestId, action: 'review', fingerprint: fp, deliverableId: updated.id },
          ],
        })
        return updated
      })
    },
  }
}
