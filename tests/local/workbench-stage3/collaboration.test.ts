import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import {
  COLLABORATION_API,
  CollaborationServiceError,
  createCollaborationService,
  handleCollaborationRoute,
  type CollaborationService,
} from '../../../server/business/collaboration.ts'
import { createBusinessRouteHandler, type BusinessRouteRequest } from '../../../server/business/routes.ts'
import { getStage3Template, STAGE3_TEAM_TEMPLATES } from '../../../shared/stage3-contract.ts'

const NOW = 1_797_000_000_000
const ISO = new Date(NOW).toISOString()

async function withRoot(run: (root: string) => Promise<void>): Promise<void> {
  const root = await mkdtemp(join(tmpdir(), 'no996-collaboration-'))
  try {
    await run(root)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}

function roleExists(templateId: string, roleId: string): void {
  const template = getStage3Template(templateId)
  assert.ok(template, `template ${templateId} must exist`)
  assert.ok(
    template.roles.some((role) => role.id === roleId),
    `role ${roleId} must belong to ${templateId}`,
  )
}

roleExists('brand-delivery', 'copywriter')
roleExists('brand-delivery', 'independent-reviewer')
roleExists('brand-delivery', 'design-supervisor')
roleExists('brand-delivery', 'content-supervisor')
roleExists('brand-delivery', 'commander')
roleExists('ecommerce-launch', 'copywriting')

function baseDelivery(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    templateId: 'brand-delivery',
    roleId: 'copywriter',
    memberId: 'child-author-1',
    rootSessionId: 'root-session-1',
    taskId: `task-${randomUUID()}`,
    taskRevision: 2,
    note: '交付引用：引用真实交付版本，不复制正文',
    evidenceRefs: ['receipt:run-1', 'attachment:file-1'],
    deliverableId: 'dlv_abc123',
    deliverableVersion: 1,
    ...overrides,
  }
}

function baseReview(deliveryId: string, overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    deliveryId,
    reviewerRoleId: 'independent-reviewer',
    reviewerMemberId: 'child-reviewer-1',
    decision: 'approved',
    reasons: ['符合验收清单'],
    ...overrides,
  }
}

async function expectServiceError(
  promise: Promise<unknown>,
  code: string,
  status: number,
): Promise<void> {
  await assert.rejects(promise, (error: unknown) => {
    assert.ok(error instanceof CollaborationServiceError)
    assert.equal(error.code, code)
    assert.equal(error.status, status)
    assert.ok(error.message.length > 0)
    return true
  })
}

function expectRouteError(
  result: { status: number; body: any } | null,
  status: number,
  code: string,
): void {
  assert.ok(result, 'route result must exist')
  assert.equal(result.status, status)
  assert.equal(result.body.error.code, code)
  assert.ok(typeof result.body.error.message === 'string' && result.body.error.message.length > 0)
  assert.ok(typeof result.body.error.action === 'string' && result.body.error.action.length > 0)
}

function responseCollector() {
  const res = {
    statusCode: 200,
    headers: {} as Record<string, string>,
    body: '',
    setHeader(name: string, value: unknown) {
      res.headers[name.toLowerCase()] = String(value)
    },
    end(chunk?: unknown) {
      if (chunk !== undefined) res.body += Buffer.isBuffer(chunk) ? chunk.toString('utf8') : String(chunk)
    },
  }
  return res
}

function requestWithJsonBody(payload: unknown): { req: any; headers: Record<string, string>; body: string } {
  const text = JSON.stringify(payload)
  const headers = {
    'content-type': 'application/json',
    'content-length': String(Buffer.byteLength(text)),
  }
  const req = Readable.from([Buffer.from(text, 'utf8')]) as any
  req.headers = headers
  return { req, headers, body: text }
}

function newService(root: string): CollaborationService {
  return createCollaborationService({ rootDir: root, now: () => NOW })
}

test('collaboration starts empty without creating files and exposes read-only state', async () => {
  await withRoot(async (root) => {
    const service = newService(root)
    assert.equal(service.statePath, join(root, 'stage3', 'collaboration.json'))
    const state = await service.getState()
    assert.deepEqual(state, {
      version: 1,
      deliveries: [],
      reviews: [],
      events: [],
      summary: { deliveryCount: 0, approvedCount: 0, returnedCount: 0, openReworkCount: 0 },
    })
    await assert.rejects(() => readFile(service.statePath, 'utf8'), (error: any) => error.code === 'ENOENT')

    const route = await handleCollaborationRoute({
      method: 'GET',
      path: `${COLLABORATION_API}/state`,
      body: undefined,
      service,
    })
    assert.equal(route?.status, 200)
    assert.deepEqual(route?.body, state)
    await assert.rejects(() => readFile(service.statePath, 'utf8'), (error: any) => error.code === 'ENOENT')

    assert.equal(
      await handleCollaborationRoute({
        method: 'GET',
        path: '/local/v1/other',
        body: undefined,
        service,
      }),
      null,
    )
    for (const path of [
      `${COLLABORATION_API}`,
      `${COLLABORATION_API}/unknown`,
      `${COLLABORATION_API}/state/extra`,
    ]) {
      assert.equal(
        await handleCollaborationRoute({ method: 'GET', path, body: undefined, service }),
        null,
      )
    }
  })
})

test('delivery links persist only references, trim identifiers and append delivery-created events', async () => {
  await withRoot(async (root) => {
    const service = newService(root)
    const taskId = `task-${randomUUID()}`
    const created = await handleCollaborationRoute({
      method: 'POST',
      path: `${COLLABORATION_API}/deliveries`,
      body: baseDelivery({
        taskId: `  ${taskId}  `,
        memberId: '  child-author-1  ',
        note: '  交付说明  ',
        evidenceRefs: ['  receipt:run-1  ', 'attachment:file-1'],
      }),
      service,
    })
    assert.equal(created?.status, 201)
    const body = created?.body as any
    assert.deepEqual(Object.keys(body).sort(), ['delivery', 'state'])
    const delivery = body.delivery
    assert.match(delivery.id, /^cdl_/)
    assert.equal(delivery.templateId, 'brand-delivery')
    assert.equal(delivery.roleId, 'copywriter')
    assert.equal(delivery.memberId, 'child-author-1')
    assert.equal(delivery.rootSessionId, 'root-session-1')
    assert.equal(delivery.taskId, taskId)
    assert.equal(delivery.taskRevision, 2)
    assert.equal(delivery.round, 1)
    assert.equal(delivery.deliverableId, 'dlv_abc123')
    assert.equal(delivery.deliverableVersion, 1)
    assert.equal(delivery.note, '交付说明')
    assert.deepEqual(delivery.evidenceRefs, ['receipt:run-1', 'attachment:file-1'])
    assert.equal(delivery.createdAt, ISO)
    assert.equal('reworkOfDeliveryId' in delivery, false)
    // Only references are stored: no official task status/publish flag, body or content copy.
    for (const forbidden of ['status', 'published', 'publishedAt', 'content', 'accepted']) {
      assert.equal(forbidden in delivery, false)
      assert.equal(forbidden in body.state, false)
    }
    assert.equal(body.state.version, 1)
    assert.equal(body.state.deliveries.length, 1)
    assert.deepEqual(body.state.reviews, [])
    assert.equal(body.state.events.length, 1)
    assert.equal(body.state.events[0].type, 'delivery-created')
    assert.equal(body.state.events[0].deliveryId, delivery.id)
    assert.equal(body.state.events[0].taskId, taskId)
    assert.equal(body.state.events[0].round, 1)
    assert.equal(body.state.events[0].at, ISO)
    assert.equal('reviewId' in body.state.events[0], false)
    assert.deepEqual(body.state.summary, {
      deliveryCount: 1,
      approvedCount: 0,
      returnedCount: 0,
      openReworkCount: 0,
    })

    const raw = await readFile(service.statePath, 'utf8')
    const persisted = JSON.parse(raw)
    assert.deepEqual(Object.keys(persisted).sort(), ['deliveries', 'events', 'reviews', 'version'])
    assert.deepEqual(persisted.deliveries, [delivery])
    assert.deepEqual(persisted.events, [body.state.events[0]])
    assert.deepEqual(persisted.reviews, [])
    assert.equal(raw.includes('"summary"'), false)
    assert.equal(raw.includes('"status"'), false)
    assert.equal(raw.includes('"published"'), false)

    const minimal = await service.createDelivery({
      templateId: 'brand-delivery',
      roleId: 'copywriter',
      memberId: 'child-author-2',
      rootSessionId: 'root-session-1',
      taskId: `task-${randomUUID()}`,
      taskRevision: 1,
    })
    assert.equal(minimal.delivery.round, 1)
    assert.equal(minimal.delivery.note, '')
    assert.deepEqual(minimal.delivery.evidenceRefs, [])
    assert.equal('deliverableId' in minimal.delivery, false)
    assert.equal('deliverableVersion' in minimal.delivery, false)
    assert.equal(minimal.state.summary.deliveryCount, 2)
    assert.equal(minimal.state.events.length, 2)
  })
})

test('delivery creation rejects unknown template/role, bad revisions, unknown fields and invalid evidence', async () => {
  await withRoot(async (root) => {
    const service = newService(root)
    await expectServiceError(service.createDelivery(baseDelivery({ templateId: 'missing-template' })), 'TEMPLATE_NOT_FOUND', 404)
    await expectServiceError(service.createDelivery(baseDelivery({ roleId: 'not-a-role' })), 'ROLE_NOT_FOUND', 404)

    const invalidBodies: unknown[] = [
      baseDelivery({ taskId: '' }),
      baseDelivery({ taskId: '   ' }),
      baseDelivery({ memberId: '' }),
      baseDelivery({ rootSessionId: '' }),
      baseDelivery({ memberId: 'm'.repeat(129) }),
      baseDelivery({ rootSessionId: 'r'.repeat(129) }),
      baseDelivery({ taskId: 't'.repeat(129) }),
      baseDelivery({ templateId: 't'.repeat(81) }),
      baseDelivery({ taskRevision: 0 }),
      baseDelivery({ taskRevision: -1 }),
      baseDelivery({ taskRevision: 1.5 }),
      baseDelivery({ taskRevision: '2' }),
      baseDelivery({ taskRevision: Number.NaN }),
      baseDelivery({ round: 0 }),
      baseDelivery({ round: 1.5 }),
      baseDelivery({ reworkOfDeliveryId: 'cdl_00000000000000000000000000000000' }),
      baseDelivery({ extra: true }),
      baseDelivery({ note: 'n'.repeat(2001) }),
      baseDelivery({ evidenceRefs: 'receipt:run-1' }),
      baseDelivery({ evidenceRefs: [123] }),
      baseDelivery({ evidenceRefs: [''] }),
      baseDelivery({ evidenceRefs: ['   '] }),
      baseDelivery({ evidenceRefs: ['e'.repeat(301)] }),
      baseDelivery({ evidenceRefs: Array.from({ length: 21 }, (_, index) => `receipt-${index}`) }),
      baseDelivery({ deliverableId: undefined, deliverableVersion: 1 }),
      baseDelivery({ deliverableId: 'dlv_abc123', deliverableVersion: 0 }),
      baseDelivery({ deliverableId: 'dlv_abc123', deliverableVersion: 1.5 }),
      {},
      null,
      [],
      'not-an-object',
    ]
    for (const body of invalidBodies) {
      await expectServiceError(service.createDelivery(body), 'INVALID_INPUT', 400)
    }

    // Explicit round 2 on a brand-new task is rejected as an invalid sequence.
    await expectServiceError(service.createDelivery(baseDelivery({ round: 2 })), 'ROUND_SEQUENCE_INVALID', 400)
    // deliverableVersion without deliverableId has a clearer custom error.
    const missingDeliverable = baseDelivery({ deliverableId: undefined, deliverableVersion: 1 })
    await expectServiceError(service.createDelivery(missingDeliverable), 'INVALID_INPUT', 400)
    // Trimming does not turn an empty taskId / memberId into a valid value.
    await expectServiceError(service.createDelivery(baseDelivery({ taskId: ' \t\n ' })), 'INVALID_INPUT', 400)

    const state = await service.getState()
    assert.equal(state.summary.deliveryCount, 0)
    await assert.rejects(() => readFile(service.statePath, 'utf8'), (error: any) => error.code === 'ENOENT')
  })
})

test('review rejects self-review, missing return reasons, duplicate reviewers and locks a returned delivery', async () => {
  await withRoot(async (root) => {
    const service = newService(root)
    const created = await service.createDelivery(baseDelivery())
    const delivery = created.delivery
    const taskId = delivery.taskId

    // Basic review input validation and missing delivery.
    await expectServiceError(service.createReview(baseReview(delivery.id, { decision: 'accepted' })), 'INVALID_INPUT', 400)
    await expectServiceError(service.createReview(baseReview(delivery.id, { extra: true })), 'INVALID_INPUT', 400)
    await expectServiceError(service.createReview(baseReview(delivery.id, { reviewerMemberId: '' })), 'INVALID_INPUT', 400)
    await expectServiceError(service.createReview(baseReview(delivery.id, { reasons: ['r'.repeat(501)] })), 'INVALID_INPUT', 400)
    await expectServiceError(service.createReview(baseReview(delivery.id, { reasons: [1] })), 'INVALID_INPUT', 400)
    await expectServiceError(
      service.createReview(baseReview('cdl_00000000000000000000000000000000')),
      'DELIVERY_NOT_FOUND',
      404,
    )
    await expectServiceError(service.createReview(baseReview(delivery.id, { reviewerRoleId: 'nope' })), 'ROLE_NOT_FOUND', 404)

    // Self review: same role (different member) or same member (different role).
    await expectServiceError(
      service.createReview(baseReview(delivery.id, { reviewerRoleId: 'copywriter', reviewerMemberId: 'other-member' })),
      'SELF_REVIEW_FORBIDDEN',
      409,
    )
    await expectServiceError(
      service.createReview(baseReview(delivery.id, { reviewerRoleId: 'independent-reviewer', reviewerMemberId: delivery.memberId })),
      'SELF_REVIEW_FORBIDDEN',
      409,
    )

    // Returned decisions need at least one non-empty reason.
    await expectServiceError(
      service.createReview(baseReview(delivery.id, { decision: 'returned', reasons: undefined })),
      'RETURN_REASONS_REQUIRED',
      400,
    )
    await expectServiceError(
      service.createReview(baseReview(delivery.id, { decision: 'returned', reasons: [] })),
      'RETURN_REASONS_REQUIRED',
      400,
    )
    await expectServiceError(
      service.createReview(baseReview(delivery.id, { decision: 'returned', reasons: ['   ', ''] })),
      'RETURN_REASONS_REQUIRED',
      400,
    )

    const untouched = await service.getState()
    assert.equal(untouched.reviews.length, 0)
    assert.equal(untouched.events.length, 1)
    assert.equal(untouched.summary.deliveryCount, 1)

    // Multiple independent reviewers may each approve once; approved is only a business record.
    const approvedViaRoute = await handleCollaborationRoute({
      method: 'POST',
      path: `${COLLABORATION_API}/reviews`,
      body: baseReview(delivery.id, { reasons: ['  符合验收清单  '] }),
      service,
    })
    assert.equal(approvedViaRoute?.status, 201)
    const approvedBody = approvedViaRoute?.body as any
    assert.deepEqual(Object.keys(approvedBody).sort(), ['delivery', 'review', 'state'])
    assert.equal(approvedBody.review.decision, 'approved')
    assert.equal(approvedBody.review.round, 1)
    assert.equal(approvedBody.review.templateId, 'brand-delivery')
    assert.deepEqual(approvedBody.review.reasons, ['符合验收清单'])
    assert.equal(approvedBody.review.createdAt, ISO)
    assert.equal(approvedBody.delivery.id, delivery.id)
    assert.equal('status' in approvedBody.delivery, false)
    assert.equal('published' in approvedBody.review, false)
    assert.equal('reworkDeliveryId' in approvedBody, false)
    assert.deepEqual(approvedBody.state.summary, {
      deliveryCount: 1,
      approvedCount: 1,
      returnedCount: 0,
      openReworkCount: 0,
    })

    const secondApproval = await service.createReview(
      baseReview(delivery.id, {
        reviewerRoleId: 'design-supervisor',
        reviewerMemberId: 'child-reviewer-2',
        reasons: [],
      }),
    )
    assert.equal(secondApproval.review.decision, 'approved')
    assert.equal(secondApproval.state.summary.approvedCount, 1)
    assert.equal(secondApproval.state.reviews.length, 2)

    // Duplicate reviewer identity: same role or same member only once per delivery.
    await expectServiceError(
      service.createReview(baseReview(delivery.id, { decision: 'returned', reasons: ['重复审核'] })),
      'DUPLICATE_REVIEW',
      409,
    )
    await expectServiceError(
      service.createReview(
        baseReview(delivery.id, {
          reviewerRoleId: 'independent-reviewer',
          reviewerMemberId: 'another-reviewer-member',
        }),
      ),
      'DUPLICATE_REVIEW',
      409,
    )
    await expectServiceError(
      service.createReview(
        baseReview(delivery.id, {
          reviewerRoleId: 'content-supervisor',
          reviewerMemberId: 'child-reviewer-1',
        }),
      ),
      'DUPLICATE_REVIEW',
      409,
    )

    // A later independent return overturns earlier approvals for business status purposes.
    const returned = await service.createReview(
      baseReview(delivery.id, {
        reviewerRoleId: 'content-supervisor',
        reviewerMemberId: 'child-reviewer-3',
        decision: 'returned',
        reasons: ['  需修改标题  ', '补真实图片回执'],
      }),
    )
    assert.equal(returned.review.decision, 'returned')
    assert.deepEqual(returned.review.reasons, ['需修改标题', '补真实图片回执'])
    assert.deepEqual(returned.state.summary, {
      deliveryCount: 1,
      approvedCount: 0,
      returnedCount: 1,
      openReworkCount: 1,
    })
    assert.deepEqual(
      returned.state.events.map((event) => event.type),
      ['delivery-created', 'review-approved', 'review-approved', 'review-returned'],
    )
    assert.equal(returned.state.events[3].reviewId, returned.review.id)
    assert.equal(returned.state.events[3].deliveryId, delivery.id)
    assert.equal(returned.state.events[3].taskId, taskId)

    // Returned delivery is locked: no new approval (or another return) until a new round exists.
    await expectServiceError(
      service.createReview(
        baseReview(delivery.id, {
          reviewerRoleId: 'commander',
          reviewerMemberId: 'child-reviewer-4',
        }),
      ),
      'DELIVERY_RETURNED',
      409,
    )
    await expectServiceError(
      service.createReview(
        baseReview(delivery.id, {
          reviewerRoleId: 'commander',
          reviewerMemberId: 'child-reviewer-4',
          decision: 'returned',
          reasons: ['再次退回'],
        }),
      ),
      'DELIVERY_RETURNED',
      409,
    )
    await expectServiceError(
      service.createReview(baseReview(delivery.id, { decision: 'returned', reasons: ['重复'] })),
      'DUPLICATE_REVIEW',
      409,
    )

    const locked = await service.getState()
    assert.equal(locked.reviews.length, 3)
    assert.equal(locked.summary.approvedCount, 0)
    assert.equal(locked.summary.returnedCount, 1)
    assert.equal(locked.summary.openReworkCount, 1)
    const serialized = JSON.stringify(locked)
    assert.equal(serialized.includes('published'), false)
    assert.equal(serialized.includes('"accepted"'), false)
  })
})

test('returned delivery opens exactly one rework round and rework needs a fresh independent review', async () => {
  await withRoot(async (root) => {
    const service = newService(root)
    const taskId = `task-${randomUUID()}`
    const first = await service.createDelivery(baseDelivery({ taskId }))
    const round1 = first.delivery
    assert.equal(round1.round, 1)
    assert.equal('reworkOfDeliveryId' in round1, false)

    const returned1 = await service.createReview(
      baseReview(round1.id, { decision: 'returned', reasons: ['首轮需返工'] }),
    )
    assert.equal(returned1.state.summary.openReworkCount, 1)
    assert.equal(returned1.state.summary.returnedCount, 1)

    // Rework binding is strict: expected next round, matching prior id, same template/root.
    await expectServiceError(
      service.createDelivery(baseDelivery({ taskId, round: 3 })),
      'ROUND_SEQUENCE_INVALID',
      400,
    )
    await expectServiceError(
      service.createDelivery(baseDelivery({ taskId, round: 1 })),
      'ROUND_SEQUENCE_INVALID',
      400,
    )
    await expectServiceError(
      service.createDelivery(
        baseDelivery({ taskId, reworkOfDeliveryId: 'cdl_00000000000000000000000000000000' }),
      ),
      'REWORK_REFERENCE_INVALID',
      400,
    )
    await expectServiceError(
      service.createDelivery(baseDelivery({ taskId, templateId: 'ecommerce-launch', roleId: 'copywriting' })),
      'TASK_LINK_CONFLICT',
      409,
    )
    await expectServiceError(
      service.createDelivery(baseDelivery({ taskId, rootSessionId: 'another-root-session' })),
      'TASK_LINK_CONFLICT',
      409,
    )

    // Omitted round + omitted reworkOfDeliveryId auto-selects round 2 and links round 1.
    const second = await service.createDelivery(
      baseDelivery({ taskId, deliverableVersion: 2, note: 'round 2 返工交付引用' }),
    )
    const round2 = second.delivery
    assert.equal(round2.round, 2)
    assert.equal(round2.reworkOfDeliveryId, round1.id)
    assert.equal(round2.taskId, taskId)
    assert.equal(round2.taskRevision, 2)
    assert.deepEqual(second.state.summary, {
      deliveryCount: 2,
      approvedCount: 0,
      returnedCount: 1,
      openReworkCount: 0,
    })
    assert.equal(second.state.events.length, 4)
    assert.equal(second.state.events[2].type, 'delivery-created')
    assert.equal(second.state.events[2].deliveryId, round2.id)
    assert.equal(second.state.events[3].type, 'rework-opened')
    assert.equal(second.state.events[3].deliveryId, round2.id)
    assert.equal(second.state.events[3].reworkOfDeliveryId, round1.id)

    // Only one open round at a time: round 2 is not returned yet, so no round 3.
    await expectServiceError(service.createDelivery(baseDelivery({ taskId })), 'ROUND_NOT_OPEN', 409)
    await expectServiceError(service.createDelivery(baseDelivery({ taskId, round: 3 })), 'ROUND_NOT_OPEN', 409)

    // Old returned round cannot be approved after the rework exists either.
    await expectServiceError(
      service.createReview(
        baseReview(round1.id, {
          reviewerRoleId: 'design-supervisor',
          reviewerMemberId: 'child-reviewer-2',
        }),
      ),
      'DELIVERY_RETURNED',
      409,
    )

    // Round 2 is approved by a fresh independent reviewer.
    const approved2 = await service.createReview(
      baseReview(round2.id, {
        reviewerRoleId: 'independent-reviewer',
        reviewerMemberId: 'child-reviewer-1',
        reasons: ['返工已补齐'],
      }),
    )
    assert.equal(approved2.review.round, 2)
    assert.equal(approved2.review.decision, 'approved')
    assert.deepEqual(approved2.state.summary, {
      deliveryCount: 2,
      approvedCount: 1,
      returnedCount: 1,
      openReworkCount: 0,
    })
    assert.equal(approved2.state.events.at(-1)?.type, 'review-approved')
    assert.equal(approved2.state.events.at(-1)?.reviewId, approved2.review.id)

    // Approved round 2 cannot be superseded by a fresh round without a return.
    await expectServiceError(service.createDelivery(baseDelivery({ taskId })), 'ROUND_NOT_OPEN', 409)

    // A later independent return of round 2 opens round 3, which links round 2 (not round 1).
    const returned2 = await service.createReview(
      baseReview(round2.id, {
        reviewerRoleId: 'design-supervisor',
        reviewerMemberId: 'child-reviewer-2',
        decision: 'returned',
        reasons: ['第二轮仍需补链接'],
      }),
    )
    assert.equal(returned2.review.decision, 'returned')
    assert.deepEqual(returned2.state.summary, {
      deliveryCount: 2,
      approvedCount: 0,
      returnedCount: 2,
      openReworkCount: 1,
    })

    const third = await service.createDelivery(
      baseDelivery({
        taskId,
        round: 3,
        reworkOfDeliveryId: round2.id,
        deliverableVersion: 3,
      }),
    )
    const round3 = third.delivery
    assert.equal(round3.round, 3)
    assert.equal(round3.reworkOfDeliveryId, round2.id)
    assert.deepEqual(third.state.summary, {
      deliveryCount: 3,
      approvedCount: 0,
      returnedCount: 2,
      openReworkCount: 0,
    })
    assert.equal(third.state.events.at(-1)?.type, 'rework-opened')
    assert.equal(third.state.events.at(-1)?.reworkOfDeliveryId, round2.id)

    // Event log is append-only and ordered: earlier ids remain present and unchanged.
    const ids = third.state.events.map((event) => event.id)
    assert.equal(new Set(ids).size, ids.length)
    assert.deepEqual(ids.slice(0, second.state.events.length), second.state.events.map((event) => event.id))
  })
})

test('reopened services read persisted state, spaces stay isolated and concurrent writes keep unique records', async () => {
  await withRoot(async (root) => {
    const otherRoot = await mkdtemp(join(tmpdir(), 'no996-collaboration-other-'))
    try {
      const service = newService(root)
      const first = await service.createDelivery(baseDelivery({ taskId: 'task-persisted' }))
      const reopened = newService(root)
      const state = await reopened.getState()
      assert.deepEqual(state.deliveries, [first.delivery])
      assert.equal(state.events.length, 1)
      assert.equal(state.summary.deliveryCount, 1)

      const otherService = newService(otherRoot)
      assert.equal((await otherService.getState()).summary.deliveryCount, 0)
      await otherService.createDelivery(baseDelivery({ taskId: 'task-other-space' }))
      assert.equal((await reopened.getState()).summary.deliveryCount, 1)
      assert.equal((await otherService.getState()).summary.deliveryCount, 1)
      assert.equal((await otherService.getState()).deliveries[0]?.taskId, 'task-other-space')

      // Concurrent writes through one service and through two service instances over the same root.
      const parallelService = newService(root)
      const requests: Promise<{ delivery: { id: string; taskId: string } }>[] = []
      for (let index = 0; index < 20; index += 1) {
        const body = baseDelivery({
          taskId: `task-parallel-${index}`,
          memberId: `child-author-${index}`,
          taskRevision: 1,
        })
        requests.push(index % 2 === 0 ? reopened.createDelivery(body) : parallelService.createDelivery(body))
      }
      const results = await Promise.all(requests)
      const createdIds = results.map((item) => item.delivery.id)
      assert.equal(new Set(createdIds).size, 20)
      const finalState = await newService(root).getState()
      assert.equal(finalState.summary.deliveryCount, 21)
      assert.equal(finalState.events.length, 21)
      for (const id of createdIds) {
        assert.ok(finalState.deliveries.some((delivery) => delivery.id === id), `missing delivery ${id}`)
      }
      const taskIds = new Set(finalState.deliveries.map((delivery) => delivery.taskId))
      assert.equal(taskIds.size, 21)
      const persisted = JSON.parse(await readFile(service.statePath, 'utf8'))
      assert.equal(persisted.version, 1)
      assert.equal(persisted.deliveries.length, 21)
      assert.equal(persisted.events.length, 21)
    } finally {
      await rm(otherRoot, { recursive: true, force: true })
    }
  })
})

test('corrupt, wrong-version or structurally invalid collaboration files fail closed with 503 and keep original bytes', async () => {
  const cases: Array<{ name: string; content: string }> = [
    { name: 'broken-json', content: '{not-valid-collaboration-json' },
    {
      name: 'wrong-version',
      content: '{"version":2,"deliveries":[],"reviews":[],"events":[]}\n',
    },
    {
      name: 'bad-structure',
      content: '{"version":1,"deliveries":"oops","reviews":[],"events":[]}\n',
    },
    {
      name: 'unknown-summary-field-on-disk',
      content:
        '{"version":1,"deliveries":[],"reviews":[],"events":[],"summary":{"deliveryCount":0}}\n',
    },
    {
      name: 'review-references-missing-delivery',
      content: `${JSON.stringify({
        version: 1,
        deliveries: [],
        reviews: [
          {
            id: `crv_${'a'.repeat(32)}`,
            deliveryId: `cdl_${'b'.repeat(32)}`,
            templateId: 'brand-delivery',
            reviewerRoleId: 'independent-reviewer',
            reviewerMemberId: 'child-reviewer-1',
            decision: 'approved',
            reasons: [],
            createdAt: ISO,
            round: 1,
          },
        ],
        events: [],
      })}\n`,
    },
    {
      name: 'delivery-round-gap',
      content: `${JSON.stringify({
        version: 1,
        deliveries: [
          {
            id: `cdl_${'c'.repeat(32)}`,
            templateId: 'brand-delivery',
            roleId: 'copywriter',
            memberId: 'child-author-1',
            rootSessionId: 'root-session-1',
            taskId: 'task-gap',
            taskRevision: 1,
            round: 2,
            note: '',
            evidenceRefs: [],
            createdAt: ISO,
          },
        ],
        reviews: [],
        events: [],
      })}\n`,
    },
  ]

  for (const item of cases) {
    await withRoot(async (root) => {
      const stateDir = join(root, 'stage3')
      await mkdir(stateDir, { recursive: true })
      const statePath = join(stateDir, 'collaboration.json')
      await writeFile(statePath, item.content, 'utf8')
      const service = newService(root)

      await expectServiceError(service.getState(), 'STORAGE_UNAVAILABLE', 503)
      await expectServiceError(service.createDelivery(baseDelivery()), 'STORAGE_UNAVAILABLE', 503)
      await expectServiceError(service.createReview(baseReview(`cdl_${'d'.repeat(32)}`)), 'STORAGE_UNAVAILABLE', 503)

      const getRoute = await handleCollaborationRoute({
        method: 'GET',
        path: `${COLLABORATION_API}/state`,
        body: undefined,
        service,
      })
      expectRouteError(getRoute, 503, 'STORAGE_UNAVAILABLE')
      const postRoute = await handleCollaborationRoute({
        method: 'POST',
        path: `${COLLABORATION_API}/deliveries`,
        body: baseDelivery(),
        service,
      })
      expectRouteError(postRoute, 503, 'STORAGE_UNAVAILABLE')
      const stored = await readFile(statePath)
      assert.equal(stored.toString('utf8'), item.content, `${item.name} must be left untouched`)
    })
  }
})

test('collaboration routes and the business dispatcher map methods, paths, payloads and error statuses', async () => {
  await withRoot(async (root) => {
    const service = newService(root)
    const direct = (method: string, path: string, body?: unknown) =>
      handleCollaborationRoute({ method, path, body, service })

    expectRouteError(await direct('POST', `${COLLABORATION_API}/state`, {}), 405, 'INVALID_INPUT')
    expectRouteError(await direct('GET', `${COLLABORATION_API}/deliveries`), 405, 'INVALID_INPUT')
    expectRouteError(await direct('GET', `${COLLABORATION_API}/reviews`), 405, 'INVALID_INPUT')
    expectRouteError(await direct('DELETE', `${COLLABORATION_API}/state`), 405, 'INVALID_INPUT')
    assert.equal((await direct('GET', `${COLLABORATION_API}/state`))?.status, 200)
    assert.equal((await direct('GET', `${COLLABORATION_API}/nope`)), null)

    const badDelivery = await direct('POST', `${COLLABORATION_API}/deliveries`, {})
    expectRouteError(badDelivery, 400, 'INVALID_INPUT')

    const taskId = `task-${randomUUID()}`
    const created = await direct('POST', `${COLLABORATION_API}/deliveries`, baseDelivery({ taskId }))
    assert.equal(created?.status, 201)
    const deliveryId = (created?.body as any).delivery.id

    expectRouteError(
      await direct(
        'POST',
        `${COLLABORATION_API}/reviews`,
        baseReview(deliveryId, { reviewerRoleId: 'copywriter', reviewerMemberId: 'other-reviewer' }),
      ),
      409,
      'SELF_REVIEW_FORBIDDEN',
    )
    expectRouteError(
      await direct(
        'POST',
        `${COLLABORATION_API}/reviews`,
        baseReview(deliveryId, { decision: 'returned', reasons: [] }),
      ),
      400,
      'RETURN_REASONS_REQUIRED',
    )
    expectRouteError(
      await direct(
        'POST',
        `${COLLABORATION_API}/reviews`,
        baseReview(`cdl_${'e'.repeat(32)}`),
      ),
      404,
      'DELIVERY_NOT_FOUND',
    )

    const approved = await direct(
      'POST',
      `${COLLABORATION_API}/reviews`,
      baseReview(deliveryId, { reasons: ['独立审核通过'] }),
    )
    assert.equal(approved?.status, 201)
    assert.deepEqual(Object.keys(approved?.body as any).sort(), ['delivery', 'review', 'state'])

    // Real dispatcher: known regex + backend branch + JSON body reading + result mapping.
    const dispatch = createBusinessRouteHandler({
      backend: {
        systemOverview: () => ({ product: 'test' }) as never,
        collaborationRoute: (request: BusinessRouteRequest) =>
          handleCollaborationRoute({
            method: request.method,
            path: request.path,
            body: request.body,
            service,
          }),
      },
    })

    async function callDispatch(method: string, path: string, payload?: unknown) {
      const res = responseCollector()
      let req: any = { headers: {} }
      if (payload !== undefined) {
        const built = requestWithJsonBody(payload)
        req = built.req
      }
      const handled = await dispatch({ req, res: res as never, method, path })
      const parsed = res.body.length > 0 ? JSON.parse(res.body) : null
      return { handled, status: res.statusCode, body: parsed }
    }

    const unknownPrefix = await callDispatch('GET', '/local/v1/other')
    assert.equal(unknownPrefix.handled, false)

    const dispatchedState = await callDispatch('GET', `${COLLABORATION_API}/state`)
    assert.equal(dispatchedState.handled, true)
    assert.equal(dispatchedState.status, 200)
    assert.equal(dispatchedState.body.summary.deliveryCount, 1)
    assert.equal(dispatchedState.body.summary.approvedCount, 1)
    assert.equal(dispatchedState.body.reviews.length, 1)

    const dispatchedUnknown = await callDispatch('GET', `${COLLABORATION_API}/unknown`)
    assert.equal(dispatchedUnknown.handled, true)
    expectRouteError(dispatchedUnknown, 404, 'NOT_FOUND')

    const dispatchedWrongMethod = await callDispatch('GET', `${COLLABORATION_API}/deliveries`)
    assert.equal(dispatchedWrongMethod.handled, true)
    expectRouteError(dispatchedWrongMethod, 405, 'INVALID_INPUT')

    const taskId2 = `task-${randomUUID()}`
    const dispatchedDelivery = await callDispatch(
      'POST',
      `${COLLABORATION_API}/deliveries`,
      baseDelivery({ taskId: taskId2 }),
    )
    assert.equal(dispatchedDelivery.handled, true)
    assert.equal(dispatchedDelivery.status, 201)
    const deliveryId2 = dispatchedDelivery.body.delivery.id

    const dispatchedSelfReview = await callDispatch(
      'POST',
      `${COLLABORATION_API}/reviews`,
      baseReview(deliveryId2, { reviewerRoleId: 'copywriter', reviewerMemberId: 'other-reviewer' }),
    )
    assert.equal(dispatchedSelfReview.handled, true)
    expectRouteError(dispatchedSelfReview, 409, 'SELF_REVIEW_FORBIDDEN')

    const dispatchedReturnedMissingReason = await callDispatch(
      'POST',
      `${COLLABORATION_API}/reviews`,
      baseReview(deliveryId2, { decision: 'returned', reasons: [] }),
    )
    expectRouteError(dispatchedReturnedMissingReason, 400, 'RETURN_REASONS_REQUIRED')

    const dispatchedReturned = await callDispatch(
      'POST',
      `${COLLABORATION_API}/reviews`,
      baseReview(deliveryId2, { decision: 'returned', reasons: ['需返工'] }),
    )
    assert.equal(dispatchedReturned.handled, true)
    assert.equal(dispatchedReturned.status, 201)
    assert.equal(dispatchedReturned.body.review.decision, 'returned')
    assert.equal(dispatchedReturned.body.state.summary.deliveryCount, 2)
    assert.equal(dispatchedReturned.body.state.summary.approvedCount, 1)
    assert.equal(dispatchedReturned.body.state.summary.returnedCount, 1)
    assert.equal(dispatchedReturned.body.state.summary.openReworkCount, 1)

    // Dispatcher-level invalid body (unknown field) maps to the shared 400 envelope.
    const dispatchedInvalid = await callDispatch('POST', `${COLLABORATION_API}/deliveries`, {
      ...baseDelivery({ taskId: `task-${randomUUID()}` }),
      unknownField: true,
    })
    expectRouteError(dispatchedInvalid, 400, 'INVALID_INPUT')
  })
})

test('collaboration contract stays template-bound and never duplicates official task storage', async () => {
  // Every stage-3 template id can be referenced; unknown template ids are rejected by the service tests above.
  assert.equal(STAGE3_TEAM_TEMPLATES.length >= 5, true)
  for (const template of STAGE3_TEAM_TEMPLATES) {
    const firstRole = template.roles.find((role) => !role.lead && !role.reviewer) ?? template.roles[0]!
    await withRoot(async (root) => {
      const service = newService(root)
      const created = await service.createDelivery({
        templateId: template.id,
        roleId: firstRole.id,
        memberId: `member-${template.id}`,
        rootSessionId: `root-${template.id}`,
        taskId: `task-${template.id}`,
        taskRevision: 1,
      })
      assert.equal(created.delivery.templateId, template.id)
      assert.equal(created.delivery.roleId, firstRole.id)
    })
  }
})
