import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { createDeliverableService, DeliverableServiceError } from '../../../server/deliverables/index.ts'

test('deliverables: create, revise v1->v2, review accept/request_revision, CAS & idempotency, persistence', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'no996-deliverables-'))
  t.after(() => rm(root, { recursive: true, force: true }))

  const service = createDeliverableService({ rootDir: root, principalId: 'local-owner' })
  const reqCreate = randomUUID()
  const convId = randomUUID()

  const created = await service.create({
    requestId: reqCreate,
    title: '爆款标题稿件',
    content: 'v1 候选标题：1. 青柚气泡水太爽了',
    cardKey: 'titles',
    pageId: 'titles',
    slotKey: 'titleDraft',
    conversationId: convId,
    sourceKind: 'assistant_turn',
    sourceRunId: 'run_1',
  })
  assert.equal(created.currentVersion, 1)
  assert.equal(created.status, 'pending_review')
  assert.equal(created.revision, 1)

  // Idempotent replay
  const replayed = await service.create({
    requestId: reqCreate,
    title: '爆款标题稿件',
    content: 'v1 候选标题：1. 青柚气泡水太爽了',
    cardKey: 'titles',
    pageId: 'titles',
    slotKey: 'titleDraft',
    conversationId: convId,
    sourceKind: 'assistant_turn',
    sourceRunId: 'run_1',
  })
  assert.equal(replayed.id, created.id)

  // Conflict on same requestId with different payload
  await assert.rejects(
    () =>
      service.create({
        requestId: reqCreate,
        title: '另一份标题',
        content: '不同正文',
        sourceKind: 'assistant_turn',
      }),
    (err: unknown) => err instanceof DeliverableServiceError && err.code === 'REQUEST_CONFLICT',
  )

  // Request revision on v1
  const requested = await service.review({
    requestId: randomUUID(),
    id: created.id,
    expectedRevision: 1,
    version: 1,
    action: 'request_revision',
    reviewNote: '第二条更口语一点',
  })
  assert.equal(requested.status, 'revision_requested')
  assert.equal(requested.revision, 2)

  // Stale CAS fails
  await assert.rejects(
    () =>
      service.revise({
        requestId: randomUUID(),
        id: created.id,
        expectedRevision: 1,
        content: 'v2 新版',
        sourceKind: 'assistant_turn',
      }),
    (err: unknown) => err instanceof DeliverableServiceError && err.code === 'REQUEST_CONFLICT',
  )

  // Revise to v2
  const revised = await service.revise({
    requestId: randomUUID(),
    id: created.id,
    expectedRevision: 2,
    content: 'v2 修订标题：1. 夏天第一口青柚气泡水',
    sourceKind: 'assistant_turn',
    sourceRunId: 'run_2',
  })
  assert.equal(revised.currentVersion, 2)
  assert.equal(revised.versions.length, 2)
  assert.equal(revised.revision, 3)

  // Accept v2
  const accepted = await service.review({
    requestId: randomUUID(),
    id: created.id,
    expectedRevision: 3,
    version: 2,
    action: 'accept',
  })
  assert.equal(accepted.status, 'accepted')

  // Reload from disk verifies persistence
  const reloaded = createDeliverableService({ rootDir: root, principalId: 'local-owner' })
  const list = await reloaded.list({ cardKey: 'titles' })
  assert.equal(list.items.length, 1)
  assert.equal(list.items[0]!.currentVersion, 2)
  assert.equal(list.items[0]!.status, 'accepted')
})
