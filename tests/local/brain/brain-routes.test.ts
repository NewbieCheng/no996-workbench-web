import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  BRAIN_ROUTE_TABLE,
  BrainActivityResultSchema,
  BrainContextPreviewResultSchema,
  BrainDeleteConfirmResultSchema,
  BrainDeletePreviewSchema,
  BrainDocumentResultSchema,
  BrainEntityResultSchema,
  BrainErrorBodySchema,
  BrainHistorySchema,
  BrainProposalCreateResultSchema,
  BrainProposalReviewResultSchema,
  BrainSaveResultSchema,
  BrainSearchResultSchema,
  BrainSettingsResultSchema,
  BrainSnapshotSchema,
  BrainStatusSchema,
  BrainTemplateSaveResultSchema,
} from '../../../shared/brain-contract.ts'
import { ErrorBodySchema } from '../../../shared/workbench-contract.ts'
import { createBrainService, handleBrainRoute } from '../../../server/brain/index.ts'
import type { BrainService } from '../../../server/brain/index.ts'

const uuid = () => randomUUID()

async function setup(t: { after: (fn: () => unknown) => void }) {
  const root = await mkdtemp(join(tmpdir(), 'no996-brain-routes-'))
  t.after(async () => {
    await rm(root, { recursive: true, force: true })
  })
  const service = createBrainService({ rootDir: root, principalId: 'local-owner' })
  return { root, service }
}

async function call(
  service: BrainService,
  method: string,
  path: string,
  body?: unknown,
): Promise<{ status: number; body: any } | null> {
  const result = await handleBrainRoute({ method, path, body, service })
  return result === null ? null : { status: result.status, body: result.body }
}

function expectErrorBody(body: unknown, code: string): void {
  assert.equal(BrainErrorBodySchema.safeParse(body).success, true)
  // 可直接复用既有 HTTP 错误封装 ErrorBodySchema（含相同 code/action 枚举）
  assert.equal(ErrorBodySchema.safeParse(body).success, true)
  assert.equal((body as { error: { code: string } }).error.code, code)
}

test('route table matches the 16 documented endpoints', () => {
  const expected = [
    'GET /brain/status',
    'POST /brain/snapshot',
    'POST /brain/document/save',
    'POST /brain/archive',
    'POST /brain/restore',
    'POST /brain/history',
    'POST /brain/delete-preview',
    'POST /brain/delete-confirm',
    'POST /brain/proposal/create',
    'POST /brain/proposal/review',
    'POST /brain/entity',
    'POST /brain/template/save',
    'POST /brain/search',
    'POST /brain/context-preview',
    'POST /brain/settings',
    'POST /brain/activity',
  ]
  assert.deepEqual(BRAIN_ROUTE_TABLE.map((route) => `${route.method} ${route.path}`), expected)
  assert.equal(expected.length, 16)
})

test('handleBrainRoute: matching, strict input validation and unified error shape', async (t) => {
  const { service } = await setup(t)

  const status = await call(service, 'GET', '/local/v1/brain/status')
  assert.ok(status && status.status === 200)
  assert.equal(BrainStatusSchema.safeParse(status.body).success, true)
  assert.equal((status.body as { state: string }).state, 'ready')
  const statusNoPrefix = await call(service, 'GET', '/brain/status')
  assert.equal(statusNoPrefix?.status, 200)

  const snapshotEmpty = await call(service, 'POST', '/local/v1/brain/snapshot')
  assert.equal(snapshotEmpty?.status, 200)
  assert.equal(BrainSnapshotSchema.safeParse(snapshotEmpty?.body).success, true)
  const snapshotObject = await call(service, 'POST', '/brain/snapshot', {})
  assert.equal(snapshotObject?.status, 200)

  // 不匹配的路径/方法统一返回 null（交给原 HTTP 层 404/405）
  assert.equal(await call(service, 'POST', '/brain/not-a-route', {}), null)
  assert.equal(await call(service, 'GET', '/brain/snapshot'), null)
  assert.equal(await call(service, 'POST', '/brain/status', {}), null)
  assert.equal(await call(service, 'POST', '/local/v1/brain/search?query=x', { query: 'x' }), null)
  assert.equal(await call(service, 'POST', '/local/v1/other/route', {}), null)
  assert.equal(await call(service, 'POST', '/brain', {}), null)
  assert.equal(await call(service, 'GET', '/local/v1/brain/status/extra'), null)

  // 请求体不能传 principalId 或任何多余字段
  const withPrincipal = await call(service, 'POST', '/brain/snapshot', { principalId: 'evil' })
  assert.equal(withPrincipal?.status, 400)
  expectErrorBody(withPrincipal?.body, 'INVALID_INPUT')
  const saveWithPrincipal = await call(service, 'POST', '/brain/document/save', {
    title: 'x',
    principalId: 'evil',
  })
  assert.equal(saveWithPrincipal?.status, 400)
  expectErrorBody(saveWithPrincipal?.body, 'INVALID_INPUT')
  const settingsExtra = await call(service, 'POST', '/brain/settings', { autoSuggest: true, pluginPath: '/tmp/x' })
  assert.equal(settingsExtra?.status, 400)
  expectErrorBody(settingsExtra?.body, 'INVALID_INPUT')

  // 缺少请求体与非法字段
  const missingBody = await call(service, 'POST', '/brain/document/save')
  assert.equal(missingBody?.status, 400)
  expectErrorBody(missingBody?.body, 'INVALID_INPUT')
  const blankTitle = await call(service, 'POST', '/brain/document/save', { title: '   ', body: 'x' })
  assert.equal(blankTitle?.status, 400)
  expectErrorBody(blankTitle?.body, 'INVALID_INPUT')
  const badId = await call(service, 'POST', '/brain/history', { id: '../escape' })
  assert.equal(badId?.status, 400)
  expectErrorBody(badId?.body, 'INVALID_INPUT')
  const notFound = await call(service, 'POST', '/brain/history', { id: 'mem_missing' })
  assert.equal(notFound?.status, 404)
  expectErrorBody(notFound?.body, 'NOT_FOUND')
  assert.ok(!JSON.stringify(notFound?.body).includes('/'))
})

test('handleBrainRoute: full flow across all endpoints', async (t) => {
  const { service } = await setup(t)

  // entity
  const projectRes = await call(service, 'POST', '/local/v1/brain/entity', {
    action: 'create',
    type: 'project',
    name: '项目甲',
    requestId: uuid(),
  })
  assert.equal(projectRes?.status, 200)
  assert.equal(BrainEntityResultSchema.safeParse(projectRes?.body).success, true)
  const projectId = (projectRes?.body as { entity: { id: string } }).entity.id
  const entityRenamed = await call(service, 'POST', '/brain/entity', {
    action: 'rename',
    id: projectId,
    name: '项目甲（改名）',
    expectedRevision: 1,
  })
  assert.equal(entityRenamed?.status, 200)
  assert.equal((entityRenamed?.body as { entity: { name: string; revision: number } }).entity.name, '项目甲（改名）')
  assert.equal((entityRenamed?.body as { entity: { revision: number } }).entity.revision, 2)
  const entityArchive = await call(service, 'POST', '/brain/entity', { action: 'archive', id: projectId })
  assert.equal(entityArchive?.status, 200)
  assert.equal((entityArchive?.body as { entity: { status: string } }).entity.status, 'archived')

  // template/save
  const templateRes = await call(service, 'POST', '/brain/template/save', {
    name: '自定义卡片',
    description: '声明式字段',
    fields: [{ key: 'summary', label: '摘要', kind: 'textarea', required: true }],
    requestId: uuid(),
  })
  assert.equal(templateRes?.status, 200)
  assert.equal(BrainTemplateSaveResultSchema.safeParse(templateRes?.body).success, true)
  const templateKey = (templateRes?.body as { template: { key: string; version: number } }).template.key
  assert.match(templateKey, /^custom_/)
  assert.equal((templateRes?.body as { template: { version: number } }).template.version, 1)
  const builtinOverride = await call(service, 'POST', '/brain/template/save', { key: 'blank', name: '覆盖' })
  assert.equal(builtinOverride?.status, 400)
  expectErrorBody(builtinOverride?.body, 'INVALID_INPUT')

  // settings
  const settingsRes = await call(service, 'POST', '/brain/settings', {
    expectedRevision: 0,
    autoSuggest: true,
    maxRecallItems: 4,
    requestId: uuid(),
  })
  assert.equal(settingsRes?.status, 200)
  assert.equal(BrainSettingsResultSchema.safeParse(settingsRes?.body).success, true)
  assert.equal((settingsRes?.body as { settings: { revision: number; autoSuggest: boolean } }).settings.revision, 1)
  const staleSettings = await call(service, 'POST', '/brain/settings', { expectedRevision: 0, autoSuggest: false })
  assert.equal(staleSettings?.status, 409)
  expectErrorBody(staleSettings?.body, 'REQUEST_CONFLICT')

  // document/save + idempotency replay
  const saveReq = {
    requestId: uuid(),
    title: '部署策略',
    body: '优先本地化部署，预留 SaaS 扩展。',
    type: 'decision',
    scope: 'project',
    projectId,
    tags: ['部署策略'],
    sourceKind: 'conversation',
    sourceText: '用户选择的原话片段',
  }
  const saved = await call(service, 'POST', '/local/v1/brain/document/save', saveReq)
  assert.equal(saved?.status, 200)
  assert.equal(BrainSaveResultSchema.safeParse(saved?.body).success, true)
  const doc = (saved?.body as { document: { id: string; revision: number; hash: string; templateKey: string } }).document
  assert.match(doc.id, /^mem_/)
  assert.equal(doc.revision, 1)
  assert.equal(doc.templateKey, 'decision')
  const replay = await call(service, 'POST', '/local/v1/brain/document/save', saveReq)
  assert.equal(replay?.status, 200)
  assert.deepEqual(replay?.body, saved?.body)
  const staleSave = await call(service, 'POST', '/brain/document/save', {
    requestId: uuid(),
    id: doc.id,
    expectedRevision: 0,
    expectedHash: doc.hash,
    title: 'x',
  })
  assert.equal(staleSave?.status, 400)
  const conflictSave = await call(service, 'POST', '/brain/document/save', {
    requestId: uuid(),
    id: doc.id,
    expectedRevision: 1,
    expectedHash: '0'.repeat(64),
    title: 'x',
  })
  assert.equal(conflictSave?.status, 409)
  expectErrorBody(conflictSave?.body, 'REQUEST_CONFLICT')

  // search
  const searchRes = await call(service, 'POST', '/brain/search', { query: '本地化', filters: { projectId } })
  assert.equal(searchRes?.status, 200)
  assert.equal(BrainSearchResultSchema.safeParse(searchRes?.body).success, true)
  assert.deepEqual(
    (searchRes?.body as { items: Array<{ document: { id: string } }> }).items.map((item) => item.document.id),
    [doc.id],
  )
  const badSearch = await call(service, 'POST', '/brain/search', { query: 'x', mode: 'all' })
  assert.equal(badSearch?.status, 400)
  expectErrorBody(badSearch?.body, 'INVALID_INPUT')

  // context-preview
  const previewRes = await call(service, 'POST', '/brain/context-preview', { projectId })
  assert.equal(previewRes?.status, 200)
  assert.equal(BrainContextPreviewResultSchema.safeParse(previewRes?.body).success, true)
  assert.ok(
    (previewRes?.body as { items: Array<{ document: { id: string } }> }).items.some((item) => item.document.id === doc.id),
  )
  assert.ok((previewRes?.body as { items: Array<{ reasons: string[] }> }).items.every((item) => item.reasons.length > 0))

  // proposal/create + reject
  const prop1 = await call(service, 'POST', '/brain/proposal/create', {
    requestId: uuid(),
    title: '待拒绝提案',
    body: '提案正文',
    sourceKind: 'conversation',
    sourceText: '会话选段内容',
    rationale: '用户纠正',
  })
  assert.equal(prop1?.status, 200)
  assert.equal(BrainProposalCreateResultSchema.safeParse(prop1?.body).success, true)
  const proposal1 = (prop1?.body as { proposal: { id: string; status: string; targetId: string | null } }).proposal
  assert.match(proposal1.id, /^prop_/)
  assert.equal(proposal1.status, 'pending')
  assert.equal(proposal1.targetId, null)
  const rejected = await call(service, 'POST', '/brain/proposal/review', {
    proposalId: proposal1.id,
    decision: 'reject',
    requestId: uuid(),
  })
  assert.equal(rejected?.status, 200)
  assert.equal(BrainProposalReviewResultSchema.safeParse(rejected?.body).success, true)
  assert.equal((rejected?.body as { outcome: string }).outcome, 'rejected')
  const acceptRejected = await call(service, 'POST', '/brain/proposal/review', {
    proposalId: proposal1.id,
    decision: 'accept',
  })
  assert.equal(acceptRejected?.status, 409)
  expectErrorBody(acceptRejected?.body, 'REQUEST_CONFLICT')

  // proposal/create + accept -> new document
  const prop2 = await call(service, 'POST', '/brain/proposal/create', {
    title: '采纳后新增',
    body: '采纳后的正文',
    sourceKind: 'manual',
    sourceText: '手动记录',
    requestId: uuid(),
  })
  assert.equal(prop2?.status, 200)
  const proposal2 = (prop2?.body as { proposal: { id: string } }).proposal
  const accepted = await call(service, 'POST', '/brain/proposal/review', {
    proposalId: proposal2.id,
    decision: 'accept',
    requestId: uuid(),
  })
  assert.equal(accepted?.status, 200)
  assert.equal(BrainProposalReviewResultSchema.safeParse(accepted?.body).success, true)
  assert.equal((accepted?.body as { outcome: string }).outcome, 'accepted')
  assert.equal((accepted?.body as { created: boolean }).created, true)
  const acceptedDocId = (accepted?.body as { document: { id: string } }).document.id
  assert.match(acceptedDocId, /^mem_/)

  // history
  const historyRes = await call(service, 'POST', '/brain/history', { id: doc.id })
  assert.equal(historyRes?.status, 200)
  assert.equal(BrainHistorySchema.safeParse(historyRes?.body).success, true)
  assert.equal((historyRes?.body as { currentRevision: number; revisions: unknown[] }).currentRevision, 1)
  assert.equal((historyRes?.body as { revisions: unknown[] }).revisions.length, 1)

  // archive
  const archived = await call(service, 'POST', '/brain/archive', {
    id: doc.id,
    expectedRevision: 1,
    expectedHash: doc.hash,
    archived: true,
    requestId: uuid(),
  })
  assert.equal(archived?.status, 200)
  assert.equal(BrainDocumentResultSchema.safeParse(archived?.body).success, true)
  const archivedDoc = (archived?.body as { document: { revision: number; status: string; hash: string } }).document
  assert.equal(archivedDoc.revision, 2)
  assert.equal(archivedDoc.status, 'archived')
  const staleArchive = await call(service, 'POST', '/brain/archive', {
    id: doc.id,
    expectedRevision: 1,
    expectedHash: doc.hash,
    archived: true,
  })
  assert.equal(staleArchive?.status, 409)
  expectErrorBody(staleArchive?.body, 'REQUEST_CONFLICT')

  // restore
  const restored = await call(service, 'POST', '/brain/restore', {
    id: doc.id,
    targetRevision: 1,
    expectedRevision: 2,
    expectedHash: archivedDoc.hash,
    requestId: uuid(),
  })
  assert.equal(restored?.status, 200)
  const restoredDoc = (restored?.body as { document: { revision: number; restoredFrom: number; hash: string; status: string } }).document
  assert.equal(restoredDoc.revision, 3)
  assert.equal(restoredDoc.restoredFrom, 1)
  assert.equal(restoredDoc.status, 'active')
  const missingTarget = await call(service, 'POST', '/brain/restore', {
    id: doc.id,
    targetRevision: 99,
    expectedRevision: 3,
    expectedHash: restoredDoc.hash,
  })
  assert.equal(missingTarget?.status, 404)
  expectErrorBody(missingTarget?.body, 'NOT_FOUND')

  // activity
  const activityRes = await call(service, 'POST', '/brain/activity', { limit: 3 })
  assert.equal(activityRes?.status, 200)
  assert.equal(BrainActivityResultSchema.safeParse(activityRes?.body).success, true)
  assert.equal((activityRes?.body as { items: unknown[] }).items.length, 3)
  assert.ok((activityRes?.body as { nextCursor: string | null }).nextCursor)
  const activityEmpty = await call(service, 'POST', '/brain/activity')
  assert.equal(activityEmpty?.status, 200)

  // delete-preview + delete-confirm
  const deletePreview = await call(service, 'POST', '/brain/delete-preview', {
    id: doc.id,
    expectedRevision: 3,
    expectedHash: restoredDoc.hash,
  })
  assert.equal(deletePreview?.status, 200)
  assert.equal(BrainDeletePreviewSchema.safeParse(deletePreview?.body).success, true)
  const ticket = (deletePreview?.body as { ticket: string }).ticket
  const badTicket = await call(service, 'POST', '/brain/delete-confirm', { id: doc.id, ticket: 'B'.repeat(40) })
  assert.equal(badTicket?.status, 409)
  expectErrorBody(badTicket?.body, 'REQUEST_CONFLICT')
  const confirmReq = { id: doc.id, ticket, requestId: uuid() }
  const confirmed = await call(service, 'POST', '/local/v1/brain/delete-confirm', confirmReq)
  assert.equal(confirmed?.status, 200)
  assert.equal(BrainDeleteConfirmResultSchema.safeParse(confirmed?.body).success, true)
  assert.equal((confirmed?.body as { deleted: boolean }).deleted, true)
  const confirmReplay = await call(service, 'POST', '/local/v1/brain/delete-confirm', confirmReq)
  assert.equal(confirmReplay?.status, 200)
  assert.deepEqual(confirmReplay?.body, confirmed?.body)
  const historyAfterDelete = await call(service, 'POST', '/brain/history', { id: doc.id })
  assert.equal(historyAfterDelete?.status, 404)
  expectErrorBody(historyAfterDelete?.body, 'NOT_FOUND')
  const snapshotAfterDelete = await call(service, 'POST', '/brain/snapshot', {})
  assert.equal(BrainSnapshotSchema.safeParse(snapshotAfterDelete?.body).success, true)
  assert.ok(!(snapshotAfterDelete?.body as { documents: Array<{ id: string }> }).documents.some((item) => item.id === doc.id))
  assert.ok((snapshotAfterDelete?.body as { documents: Array<{ id: string }> }).documents.some((item) => item.id === acceptedDocId))
})

test('handleBrainRoute maps storage corruption to 503 STORAGE_UNAVAILABLE without leaking paths', async (t) => {
  const { root, service } = await setup(t)
  const saved = await call(service, 'POST', '/brain/document/save', { title: '保留', body: '重要正文' })
  assert.equal(saved?.status, 200)
  const stateFile = join(root, 'MyBrain', '.brain', 'state.json')
  await writeFile(stateFile, '{broken-json', 'utf8')
  const brokenService = createBrainService({ rootDir: root, principalId: 'local-owner' })
  for (const [method, path, body] of [
    ['GET', '/local/v1/brain/status', undefined],
    ['POST', '/local/v1/brain/snapshot', {}],
    ['POST', '/local/v1/brain/document/save', { title: '新文档', body: 'x' }],
    ['POST', '/local/v1/brain/activity', {}],
  ] as const) {
    const result = await call(brokenService, method, path, body)
    assert.equal(result?.status, 503)
    expectErrorBody(result?.body, 'STORAGE_UNAVAILABLE')
    const serialized = JSON.stringify(result?.body)
    assert.ok(!serialized.includes('F:'))
    assert.ok(!serialized.includes(root))
    assert.ok(!serialized.includes('{broken-json'))
  }
})

test('createBrainService validates server-injected options and ignores body principalId', async (t) => {
  assert.throws(() => createBrainService({ rootDir: '', principalId: 'local-owner' }), TypeError)
  assert.throws(() => createBrainService({ rootDir: 'x', principalId: '../evil' }), TypeError)
  const root = await mkdtemp(join(tmpdir(), 'no996-brain-opts-'))
  t.after(async () => {
    await rm(root, { recursive: true, force: true })
  })
  const service = createBrainService({ rootDir: root, principalId: 'local-owner' })
  // 位置参数兼容形式（root 可直接用服务方法）
  const saved = await service.saveDocument({ title: '位置参数测试', body: 'v1' })
  const archived = await service.archive(saved.document.id, 1, true)
  assert.equal(archived.document.status, 'archived')
  const restored = await service.restore(saved.document.id, 1, 2)
  assert.equal(restored.document.revision, 3)
  assert.equal(restored.document.restoredFrom, 1)
  const hist = await service.history(saved.document.id)
  assert.equal(hist.revisions.length, 3)
  const entity = await service.entity('create', { type: 'persona', name: '位置参数人设' })
  assert.match(entity.entity.id, /^per_/)
  const prop = await service.proposalCreate({ title: '位置提案', body: '内容' })
  const accepted = await service.proposalReview(prop.proposal.id, 'accept')
  assert.equal(accepted.outcome, 'accepted')
})
