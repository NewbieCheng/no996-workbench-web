import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { Readable } from 'node:stream'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createStudioBatchHandler, STUDIO_BATCH_ROUTES } from '../../../plugins/workbench-business/src/studio-batch.js'
import { createStudioDeliveryService } from '../../../plugins/workbench-business/src/studio-delivery.js'
import {
  ADOPT_PATH,
  CONFIRM_PATH,
  PREVIEW_PATH,
  STATUS_PATH,
  canonicalJson,
  confirmBody,
  digestJson,
  inputDigestOf,
  newReceiptRow,
  parseAdoptBody,
  parseStatusBody,
  planDigest,
  previewBody,
  publicReceipt,
  validateDigest,
} from '../../../plugins/workbench-business/src/batch/contract.js'
import { childPrompt, taskDescription, taskSubject } from '../../../plugins/workbench-business/src/batch/prompts.js'
import { analyzeChildEvents } from '../../../plugins/workbench-business/src/batch/evidence.js'
import { createLedger } from '../../../plugins/workbench-business/src/batch/ledger.js'
import {
  buildDeliveryItems,
  cleanEvidence,
  deliveryIdFor,
  deliverySummary,
  deliveryTitleFor,
  publicDelivery,
} from '../../../plugins/workbench-business/src/delivery/contract.js'
import { extractVerifiedDelivery } from '../../../plugins/workbench-business/src/delivery/evidence.js'
import { DeliveryLedger, parseDeliveryState } from '../../../plugins/workbench-business/src/delivery/ledger.js'
import { ROUTE_REGISTRATIONS, createBusinessRuntime } from '../../../plugins/workbench-business/src/host.js'
import { studioBatchNormalize } from '../../../shared/studio-batch.ts'
import { STUDIO_SKILLS } from '../../../shared/studio-skill-manifest.ts'
import { studioSkillBuild } from '../../../scripts/studio-skills.mjs'

const SIGNAL = new AbortController().signal
const titleRow = (rowId, overrides = {}) => ({
  rowId,
  actionId: 'titles:generate',
  input: { topic: '通勤杯清洁', audience: '上班族', count: '3' },
  ...overrides,
})

async function makeTempRoot(t, prefix = 'no996-business-refactor-') {
  const root = await mkdtemp(join(tmpdir(), prefix))
  t.after(() => rm(root, { recursive: true, force: true }))
  return root
}

test('batch pure contract keeps request validation, canonical digest and receipt projection stable', () => {
  assert.deepEqual(STUDIO_BATCH_ROUTES, [PREVIEW_PATH, CONFIRM_PATH, STATUS_PATH, ADOPT_PATH])
  assert.equal(PREVIEW_PATH, '/local/v1/stage3/batch/preview')
  assert.equal(CONFIRM_PATH, '/local/v1/stage3/batch/confirm')
  assert.equal(STATUS_PATH, '/local/v1/stage3/batch/status')
  assert.equal(ADOPT_PATH, '/local/v1/stage3/batch/adopt')

  assert.deepEqual(previewBody({ rows: [], leadSessionId: ' root-1 ' }), { rows: [], leadSessionId: 'root-1' })
  assert.equal(previewBody([]).error, '请求体必须是 JSON 对象。')
  assert.equal(previewBody({ rows: [], presetId: 'no996-image' }).error, '预览请求包含未知字段。')
  assert.equal(previewBody({ rows: [], leadSessionId: '  ' }).error, 'leadSessionId 必须是有效的会话标识')

  assert.deepEqual(confirmBody({
    rows: [], leadSessionId: ' root-1 ', clientMutationId: ' mut-1 ', planDigest: 'a'.repeat(64),
  }), { rows: [], leadSessionId: 'root-1', clientMutationId: 'mut-1', planDigest: 'a'.repeat(64) })
  assert.equal(confirmBody({ rows: [], clientMutationId: 'mut', planDigest: 'A'.repeat(64) }).error,
    'planDigest 必须是预览返回的 64 位小写 SHA-256。')
  assert.equal(confirmBody({ rows: [], clientMutationId: 'mut', planDigest: 'a'.repeat(64), extra: 1 }).error,
    '确认请求包含未知字段。')
  assert.equal(validateDigest('a'.repeat(64)), true)
  assert.equal(validateDigest('a'.repeat(63)), false)

  assert.deepEqual(parseStatusBody({ clientMutationId: ' mut ' }), { clientMutationId: 'mut' })
  assert.equal(parseStatusBody({ clientMutationId: 'mut', extra: 1 }).error, '状态请求必须只包含 clientMutationId。')
  assert.deepEqual(parseAdoptBody({ clientMutationId: ' mut ', rowId: ' r1 ' }), { clientMutationId: 'mut', rowId: 'r1' })
  assert.equal(parseAdoptBody({ clientMutationId: 'mut', rowId: 'r1', extra: 1 }).error, '采用请求包含未知字段。')
  assert.equal(parseAdoptBody({ clientMutationId: 'mut', rowId: 'bad\nrow' }).error, 'rowId 无效。')

  assert.deepEqual(JSON.parse(canonicalJson({ b: 1, a: { d: undefined, c: [1, undefined] } })), { a: { c: [1, null] }, b: 1 })
  const normalization = studioBatchNormalize([titleRow('r1')])
  assert.equal(normalization.valid, true)
  const digest = planDigest(normalization, 'root-1')
  assert.match(digest, /^[a-f0-9]{64}$/)
  const reordered = studioBatchNormalize([titleRow('r1', {
    input: { count: '3', audience: '上班族', topic: '通勤杯清洁' },
  })])
  assert.equal(planDigest(reordered, 'root-1'), digest)
  assert.notEqual(planDigest(normalization, 'root-2'), digest)
  assert.equal(planDigest(studioBatchNormalize([]), 'root-1'), null)
  assert.equal(digestJson({ x: 1 }), digestJson({ x: 1 }))

  const receiptRow = newReceiptRow(normalization.rows[0])
  assert.equal(receiptRow.taskId, null)
  assert.equal(receiptRow.memberId, null)
  assert.equal(receiptRow.inputDigest, inputDigestOf(normalization.rows[0]))
  const receipt = { clientMutationId: 'mut', rows: [receiptRow] }
  const projected = publicReceipt(receipt)
  assert.equal(projected.rows[0].input, undefined)
  assert.ok(receipt.rows[0].input, 'projection must not mutate the persisted receipt')
})

test('batch prompts keep the pinned Skill, dependency handoff and untrusted data boundary', () => {
  const normalization = studioBatchNormalize([
    titleRow('setup'),
    titleRow('copy', { dependsOn: ['setup'], instruction: '<script>alert(1)</script>' }),
  ])
  assert.equal(normalization.valid, true, JSON.stringify(normalization.issues))
  const byId = new Map(normalization.rows.map((row) => [row.rowId, row]))
  const setupRow = byId.get('setup')
  const copyRow = byId.get('copy')
  const setupNormalized = normalization.normalized.find((row) => row.rowId === 'setup')
  const copyNormalized = normalization.normalized.find((row) => row.rowId === 'copy')
  assert.ok(setupRow.skill && copyRow.skill)

  const upstreamPrompt = childPrompt(setupRow, setupNormalized, setupRow.skill, {
    taskId: 'task-1',
    dependencies: [],
    downstream: [{ rowId: 'copy', name: 'worker-2' }],
  })
  assert.match(upstreamPrompt, /【强制交接步骤】/)
  assert.match(upstreamPrompt, /"agent":"worker-2"/)
  assert.match(upstreamPrompt, new RegExp(JSON.stringify(setupRow.skill.name)))
  assert.match(upstreamPrompt, /task-1/)

  const downstreamPrompt = childPrompt(copyRow, copyNormalized, copyRow.skill, {
    taskId: 'task-2',
    dependencies: [{ rowId: 'setup', name: 'worker-1', taskId: 'task-1' }],
    downstream: [],
  })
  assert.match(downstreamPrompt, /依赖任务：setup（成员 worker-1）/)
  assert.match(downstreamPrompt, /\\u003cscript\\u003ealert\(1\)\\u003c\/script\\u003e/)
  assert.doesNotMatch(downstreamPrompt, /<script>/)

  assert.match(taskSubject({ rowId: 'r1', label: '爆款标题', actionId: 'titles:generate' }), /^r1 · 爆款标题$/)
  assert.equal(taskSubject({ rowId: 'r'.repeat(250), actionId: 'titles:generate' }).length, 200)
  const description = taskDescription({
    rowId: 'r1', actionId: 'titles:generate', presetId: 'no996-text',
    skill: { name: 'no996-studio-titles', version: '1.0.0' },
  })
  assert.match(description, /no996-studio-titles v1\.0\.0/)
  assert.match(description, /no996-text/)
})

function batchEvents({
  skillName = 'no996-studio-xiaohongshu-angles',
  callCount = 1,
  isError = false,
  resultText,
  answer = '{"angles":["甲","乙","丙"]}',
  answerSeq = 6,
  resultSeq = 4,
} = {}) {
  const catalogContent = studioSkillBuild().find((item) => item.name === skillName)?.content ?? ''
  const events = []
  for (let index = 1; index <= callCount; index += 1) {
    events.push({
      seq: index * 3 - 2,
      type: 'tool/call',
      data: { callId: `call-${index}`, name: 'skill', arguments: JSON.stringify({ name: skillName }) },
    })
  }
  events.push({
    seq: resultSeq,
    type: 'tool/result',
    data: {
      message: {
        toolCallId: 'call-1',
        isError,
        content: [{ type: 'text', text: resultText ?? `<skill_content>${catalogContent}</skill_content>` }],
      },
    },
  })
  if (answer !== undefined && answer !== null) {
    events.push({
      seq: answerSeq,
      type: 'assistant/message',
      data: { turn: 1, message: { source: { kind: 'model' }, content: [{ type: 'text', text: answer }] } },
    })
  }
  return events.sort((a, b) => a.seq - b.seq)
}

test('batch evidence requires one matching Skill tool receipt followed by validated output', () => {
  const skill = studioSkillBuild().find((item) => item.name === 'no996-studio-xiaohongshu-angles')
  const row = { actionId: 'xiaohongshu:angles', skill: { name: skill.name } }
  const normalizedRow = { rowId: 'angles', actionId: 'xiaohongshu:angles', input: { topic: '通勤杯清洁收纳' } }
  const actualSkill = { name: skill.name, content: skill.content }

  const ok = analyzeChildEvents(batchEvents(), row, normalizedRow, actualSkill, { provider: 'p', model: 'm' })
  assert.equal(ok.ok, true, JSON.stringify(ok))
  assert.equal(ok.invocation.mode, 'tool')
  assert.equal(ok.invocation.toolCallId, 'call-1')
  assert.equal(ok.seq, 6)
  assert.match(ok.outputDigest, /^[a-f0-9]{64}$/)
  assert.ok(ok.items.length >= 1)
  assert.equal(ok.model.model, 'm')

  const cases = [
    ['no call', batchEvents({ callCount: 0 }), 'SKILL_NOT_INVOKED', false],
    ['two calls', batchEvents({ callCount: 2 }), 'SKILL_INVOCATION_INVALID', false],
    ['wrong skill', batchEvents({ skillName: 'no996-studio-copywriting' }), 'SKILL_INVOCATION_MISMATCH', false],
    ['failed call', batchEvents({ isError: true }), 'SKILL_INVOCATION_FAILED', false],
    ['tampered body', batchEvents({ resultText: 'not the pinned body' }), 'SKILL_VERSION_MISMATCH', false],
    ['no answer', batchEvents({ answer: null }), 'RESULT_PENDING', true],
    ['answer before result', batchEvents({ resultSeq: 8, answerSeq: 6 }), 'RESULT_PENDING', true],
    ['invalid output', batchEvents({ answer: '不是 JSON' }), 'INVALID_OUTPUT', false],
  ]
  for (const [name, events, code, pending] of cases) {
    const result = analyzeChildEvents(events, row, normalizedRow, actualSkill, null)
    assert.equal(result.code, code, `${name}: ${JSON.stringify(result)}`)
    assert.equal(Boolean(result.pending), pending, name)
    assert.equal(result.ok, undefined, name)
  }
})

test('batch receipt ledger is atomic, keeps a backup and fails closed on corruption', async (t) => {
  const root = await makeTempRoot(t)
  const ledger = createLedger(root)
  assert.deepEqual(await ledger.load(), { version: 1, receipts: [] })

  await ledger.save({ version: 1, receipts: [{ clientMutationId: 'm1' }] })
  assert.deepEqual(JSON.parse(await readFile(join(root, 'studio-batch', 'receipts.json'), 'utf8')).receipts,
    [{ clientMutationId: 'm1' }])
  await ledger.save({ version: 1, receipts: [{ clientMutationId: 'm2' }] })
  assert.deepEqual(JSON.parse(await readFile(join(root, 'studio-batch', 'receipts.prev.json'), 'utf8')).receipts,
    [{ clientMutationId: 'm1' }])
  assert.deepEqual((await createLedger(root).load()).receipts, [{ clientMutationId: 'm2' }])

  await writeFile(join(root, 'studio-batch', 'receipts.json'), '{broken', 'utf8')
  await assert.rejects(() => createLedger(root).load(), (error) => error.code === 'STORAGE_UNAVAILABLE')
  assert.equal(await readFile(join(root, 'studio-batch', 'receipts.json'), 'utf8'), '{broken')
})

test('batch route handler preserves routes, read-only preview, validation and honest missing-root errors', async (t) => {
  const root = await makeTempRoot(t)
  const handler = createStudioBatchHandler({ get: () => undefined }, { rootDir: root, now: () => 1000 })
  const call = (method, path, body) => handler({ method, path, body }, SIGNAL)

  assert.equal(await handler(null, SIGNAL), null)
  assert.equal(await handler({ method: 'POST', path: '/local/v1/stage3/batch/unknown', body: {} }, SIGNAL), null)
  const wrongMethod = await call('GET', PREVIEW_PATH, {})
  assert.equal(wrongMethod.status, 405)
  assert.equal(wrongMethod.body.error.code, 'INVALID_INPUT')
  assert.equal((await call('POST', PREVIEW_PATH, [])).status, 400)
  assert.equal((await call('POST', PREVIEW_PATH, { rows: [], extra: true })).body.error.code, 'INVALID_INPUT')

  const preview = await call('POST', PREVIEW_PATH, { rows: [] })
  assert.equal(preview.status, 200)
  assert.equal(preview.body.ok, true)
  assert.equal(preview.body.data.valid, false)
  assert.ok(preview.body.data.issues.some((issue) => issue.code === 'BATCH_EMPTY'))
  assert.ok(preview.body.data.issues.some((issue) => issue.code === 'TEAM_UNAVAILABLE'))
  assert.deepEqual(await readdir(root), [], 'preview must not create receipt storage')

  const invalidPlan = await call('POST', CONFIRM_PATH, {
    rows: [], clientMutationId: 'mut-empty', planDigest: 'a'.repeat(64),
  })
  assert.equal(invalidPlan.status, 409)
  assert.equal(invalidPlan.body.error.code, 'BATCH_PLAN_INVALID')
  const digestMismatch = await call('POST', CONFIRM_PATH, {
    rows: [titleRow('r1')], leadSessionId: 'root-1', clientMutationId: 'mut-digest', planDigest: 'a'.repeat(64),
  })
  assert.equal(digestMismatch.status, 409)
  assert.equal(digestMismatch.body.error.code, 'PLAN_DIGEST_MISMATCH')

  assert.equal((await call('POST', STATUS_PATH, {})).status, 400)
  const missingStatus = await call('POST', STATUS_PATH, { clientMutationId: 'missing' })
  assert.equal(missingStatus.status, 404)
  assert.equal(missingStatus.body.error.code, 'BATCH_NOT_FOUND')
  assert.equal((await call('POST', ADOPT_PATH, { clientMutationId: 'm', rowId: 'r' })).status, 404)
  assert.equal((await call('POST', ADOPT_PATH, { clientMutationId: 'm', rowId: 'r', extra: true })).status, 400)
  assert.deepEqual(await readdir(root), [], 'rejected requests must not write receipts')

  const rootless = createStudioBatchHandler({ get: () => undefined }, {})
  const unavailable = await rootless({ method: 'POST', path: PREVIEW_PATH, body: { rows: [] } }, SIGNAL)
  assert.equal(unavailable.status, 503)
  assert.equal(unavailable.body.error.code, 'STORAGE_UNAVAILABLE')
})

test('delivery pure helpers keep lightweight projection, candidate items and pinned Skill evidence', () => {
  const meta = {
    id: 'dlv-1',
    pageId: 'product-hub',
    title: '新品卖点',
    summary: '摘要',
    content: '完整正文不应进入通知状态',
    status: 'unread',
    rootSessionId: 'root-1',
    memberId: 'child-1',
    memberName: '产品策划',
    taskId: 'task-1',
    taskRevision: 4,
    actionId: 'product-hub:generate',
    skillName: 'no996-studio-product-selling-points',
    skillVersion: '1.0.0',
    contentHash: 'a'.repeat(64),
    seq: 6,
    turn: 1,
    adoptedAt: 20,
  }
  const projected = publicDelivery(meta, 'sv-1', 10)
  assert.equal(projected.pageLabel, '产品中心')
  assert.equal(projected.status, 'unread')
  assert.equal(projected.createdAt, 10)
  assert.equal(projected.historyId, 'sv-1')
  assert.equal(projected.taskRevision, 4)
  assert.equal(projected.turn, 1)
  assert.equal(projected.adoptedAt, 20)
  assert.equal(Object.hasOwn(projected, 'content'), false)
  const viewed = publicDelivery({ ...meta, status: 'viewed', adoptedAt: undefined, taskRevision: undefined, turn: undefined }, 'sv-2', 11)
  assert.equal(viewed.status, 'viewed')
  assert.equal(Object.hasOwn(viewed, 'adoptedAt'), false)
  assert.equal(Object.hasOwn(viewed, 'taskRevision'), false)
  assert.equal(Object.hasOwn(viewed, 'turn'), false)

  assert.deepEqual(buildDeliveryItems('纯文本结果\n第二行'), ['纯文本结果\n第二行'])
  assert.deepEqual(buildDeliveryItems('["甲", " ", 2, "乙"]'), ['甲', '乙'])
  assert.deepEqual(buildDeliveryItems('{"a":"文本","b":["一","二"],"c":3}'), ['文本', '一', '二'])
  assert.deepEqual(buildDeliveryItems('"只是一个 JSON 字符串"'), ['"只是一个 JSON 字符串"'])

  const id = deliveryIdFor({ id: 'root-1' }, { id: 'task-1' }, 'child-1', 6)
  assert.match(id, /^dlv-[a-f0-9]{32}$/)
  assert.equal(deliveryIdFor({ id: 'root-1' }, { id: 'task-1' }, 'child-1', 6), id)
  assert.notEqual(deliveryIdFor({ id: 'root-1' }, { id: 'task-1' }, 'child-1', 7), id)
  assert.equal(deliveryTitleFor({ subject: '  新品卖点  ' }, { action: { label: '备用' } }), '新品卖点')
  assert.equal(deliveryTitleFor({}, { action: { label: '备用标签' } }), '备用标签')
  assert.equal(deliveryTitleFor({ subject: '标'.repeat(200) }, { action: { label: '备用' } }).length, 120)
  assert.equal(deliverySummary('  核心   卖点\n第二行  '), '核心 卖点 第二行')

  const content = studioSkillBuild().find((item) => item.name === 'no996-studio-product-selling-points').content
  const manifest = STUDIO_SKILLS.find((item) => item.name === 'no996-studio-product-selling-points')
  const binding = { action: { pageId: 'product-hub' } }
  const evidence = cleanEvidence({ name: manifest.name, content, provider: 'runtime' }, manifest, binding)
  assert.equal(evidence.name, manifest.name)
  assert.equal(evidence.version, manifest.version)
  assert.equal(evidence.contentHash, manifest.contentHash)
  assert.equal(evidence.binding, binding)
  assert.equal(cleanEvidence({ name: manifest.name, content: `${content}\n篡改` }, manifest, binding), null)
  assert.equal(cleanEvidence({ name: manifest.name, content }, { ...manifest, version: '9.9.9' }, binding), null)
  assert.equal(cleanEvidence(null, manifest, binding), null)
})

test('delivery evidence verifies actual Skill content and later final answer only', () => {
  const skillName = 'no996-studio-product-selling-points'
  const content = studioSkillBuild().find((item) => item.name === skillName).content
  const actualSkill = { name: skillName, content }
  const actualManifest = STUDIO_SKILLS.find((item) => item.name === skillName)
  const events = ({
    withResult = true,
    resultText = `<skill_content name="${skillName}">\n${content}\n</skill_content>`,
    error = false,
    answer = '建议：通勤路上单手开杯，杯盖可拆洗',
    answerSeq = 6,
    resultSeq = 4,
    skill = skillName,
  } = {}) => {
    const list = [
      { seq: 1, type: 'turn/start' },
      { seq: 3, type: 'tool/call', data: { callId: 'c1', name: 'skill', arguments: JSON.stringify({ name: skill }) } },
    ]
    if (withResult) {
      list.push({
        seq: resultSeq, type: 'tool/result',
        data: { message: { toolCallId: 'c1', isError: error, content: [{ type: 'text', text: resultText }] } },
      })
    }
    if (answer !== undefined && answer !== null) {
      list.push({
        seq: answerSeq, type: 'assistant/message',
        data: { turn: 1, message: { source: { kind: 'model' }, content: typeof answer === 'string' ? [{ type: 'text', text: answer }] : answer } },
      })
    }
    return list
  }

  const ok = extractVerifiedDelivery(events(), actualSkill, 'child-1', 'root-1')
  assert.equal(ok.ok, true, JSON.stringify(ok))
  assert.equal(ok.answerText, '建议：通勤路上单手开杯，杯盖可拆洗')
  assert.equal(ok.binding.action.actionId, actualManifest.actionId)
  assert.equal(ok.invocation.mode, 'tool')
  assert.equal(ok.invocation.toolCallId, 'c1')
  assert.equal(ok.invocation.callSeq, 3)
  assert.equal(ok.invocation.resultSeq, 4)

  const cases = [
    ['no answer', events({ answer: null }), 'RESULT_PENDING', true],
    ['empty answer', events({ answer: [{ type: 'text', text: '   ' }] }), 'RESULT_EMPTY', false],
    ['no skill call', [{ seq: 1, type: 'turn/start' }, { seq: 6, type: 'assistant/message', data: { message: { source: { kind: 'model' }, content: [{ type: 'text', text: '直接回答' }] } } }], 'SKILL_NOT_INVOKED', false],
    ['missing result', events({ withResult: false }), 'SKILL_NOT_INVOKED', false],
    ['failed result', events({ error: true }), 'SKILL_INVOCATION_FAILED', false],
    ['wrong body', events({ resultText: 'other body' }), 'SKILL_VERSION_MISMATCH', false],
    ['wrong skill', events({ skill: 'no996-studio-copywriting' }), 'SKILL_INVOCATION_MISMATCH', false],
    ['answer before result', events({ resultSeq: 8, answerSeq: 6 }), 'RESULT_PENDING', true],
  ]
  for (const [name, list, code, pending] of cases) {
    const result = extractVerifiedDelivery(list, actualSkill, 'child-1', 'root-1')
    assert.equal(result.code, code, `${name}: ${JSON.stringify(result)}`)
    assert.equal(Boolean(result.pending), pending, name)
    assert.equal(result.ok, undefined, name)
  }
})

test('delivery ledger normalizes persisted state and never fabricates on corruption', async (t) => {
  assert.throws(() => parseDeliveryState({ version: 2, deliveries: [] }))
  const normalized = parseDeliveryState({
    version: 1,
    revision: -1,
    deliveries: [
      { id: 'ok' },
      { noId: true },
      ...Array.from({ length: 520 }, (_, index) => ({ id: `d-${index}` })),
    ],
    pending: [{ id: 'p' }, 'bad'],
  })
  assert.equal(normalized.revision, 0)
  assert.equal(normalized.deliveries.length, 500)
  assert.deepEqual(normalized.pending, [{ id: 'p' }])
  assert.equal(normalized.deliveries[0].id, 'ok')

  const root = await makeTempRoot(t)
  const ledger = new DeliveryLedger(root)
  assert.deepEqual(await ledger.load(), { version: 1, revision: 0, deliveries: [], pending: [] })
  ledger.state.deliveries.push({ id: 'dlv-1', pageId: 'product-hub', status: 'unread' })
  ledger.state.revision = 1
  await ledger.persist()
  const stored = JSON.parse(await readFile(join(root, 'studio-deliveries', 'state.json'), 'utf8'))
  assert.equal(stored.deliveries[0].id, 'dlv-1')
  const reopened = new DeliveryLedger(root)
  assert.equal((await reopened.load()).deliveries[0].id, 'dlv-1')
  assert.deepEqual(reopened.publicState().unreadByPage, { 'product-hub': 1 })

  await writeFile(join(root, 'studio-deliveries', 'state.json'), '{broken json', 'utf8')
  const damaged = new DeliveryLedger(root)
  const state = await damaged.load()
  assert.deepEqual(state, { version: 1, revision: 0, deliveries: [], pending: [] })
  const files = await readdir(join(root, 'studio-deliveries'))
  assert.ok(files.some((name) => name.startsWith('state.json.corrupt-')))
  assert.equal(files.includes('state.json'), false)
})

test('delivery route handler preserves error envelopes and does not invent deliveries', async (t) => {
  const root = await makeTempRoot(t)
  const studioStub = {
    async recordDelivery() { return { history: [] } },
    async snapshot() { return { draft: null, history: [] } },
  }
  const service = createStudioDeliveryService({ rootDir: root, studioService: studioStub, ctx: null, now: () => 1000 })
  assert.equal(service.closed, false)
  assert.equal(typeof service.watch(), 'function')
  const handle = (action) => service.handle(action, SIGNAL)

  assert.equal((await handle(null)).status, 400)
  assert.equal((await handle(null)).body.error.code, 'INVALID_INPUT')
  const wrongMethod = await handle({ method: 'GET', path: '/local/v1/studio-deliveries/state', body: {} })
  assert.equal(wrongMethod.status, 405)
  assert.equal(wrongMethod.body.error.code, 'METHOD_NOT_ALLOWED')
  const state = await handle({ method: 'POST', path: '/local/v1/studio-deliveries/state', body: {} })
  assert.equal(state.status, 200)
  assert.deepEqual(state.body, { ok: true, data: { revision: 0, deliveries: [], unreadByPage: {} } })
  assert.equal((await handle({ method: 'POST', path: '/local/v1/studio-deliveries/state', body: { extra: true } })).status, 400)
  assert.equal((await handle({ method: 'POST', path: '/local/v1/studio-deliveries/viewed', body: {} })).status, 400)
  assert.equal((await handle({ method: 'POST', path: '/local/v1/studio-deliveries/viewed', body: { id: 'missing' } })).status, 404)
  assert.equal((await handle({ method: 'POST', path: '/local/v1/studio-deliveries/adopted', body: {} })).status, 400)
  assert.equal((await handle({ method: 'POST', path: '/local/v1/studio-deliveries/adopted', body: { id: 'missing' } })).status, 404)
  assert.equal(await handle({ method: 'POST', path: '/local/v1/studio-deliveries/unknown', body: {} }), null)
  service.dispose()
  service.dispose()
  assert.equal(service.closed, true)
})

function ownerPeer() {
  return { principal: { kind: 'owner' }, signal: new AbortController().signal }
}

function responseStub() {
  return {
    statusCode: 0,
    headers: {},
    headersSent: false,
    writableEnded: false,
    body: '',
    writeHead(status, headers) {
      this.statusCode = status
      this.headers = headers ?? {}
      this.headersSent = true
      return this
    },
    setHeader(key, value) { this.headers[String(key).toLowerCase()] = value },
    end(chunk) {
      if (chunk !== undefined) this.body += Buffer.isBuffer(chunk) ? chunk.toString('utf8') : String(chunk)
      this.writableEnded = true
      this.headersSent = true
    },
  }
}

function requestStub(method, url, body) {
  const raw = body === undefined ? null : JSON.stringify(body)
  const stream = Readable.from(raw === null ? [] : [Buffer.from(raw)])
  stream.method = method
  stream.url = url
  stream.headers = raw === null ? {} : {
    'content-type': 'application/json',
    'content-length': String(Buffer.byteLength(raw)),
  }
  return stream
}

async function dispatch(runtime, method, url, body, peer = ownerPeer()) {
  const response = responseStub()
  await runtime.handler(requestStub(method, url, body), response, peer)
  return { status: response.statusCode, body: response.body ? JSON.parse(response.body) : null }
}

test('host runtime keeps route table, admission boundaries and split batch/delivery dispatch', async (t) => {
  const root = await makeTempRoot(t)
  assert.equal(ROUTE_REGISTRATIONS.length, 9)
  assert.ok(ROUTE_REGISTRATIONS.some((route) => route.path === '/local/v1/studio-deliveries'))
  assert.ok(ROUTE_REGISTRATIONS.some((route) => route.path === '/local/v1/v2'))
  assert.ok(ROUTE_REGISTRATIONS.some((route) => route.path === '/local/v1/stage3'))
  assert.ok(ROUTE_REGISTRATIONS.every((route) => route.kind === 'prefix'))

  const unconfigured = createBusinessRuntime({ config: {}, env: {}, platform: process.platform, connection: null })
  t.after(() => unconfigured.close())
  const noAuth = await dispatch(unconfigured, 'GET', '/local/v1/capabilities/catalog', undefined, null)
  assert.equal(noAuth.status, 503)
  assert.equal(noAuth.body.error.code, 'STORAGE_UNAVAILABLE')
  assert.equal(noAuth.body.error.message, '认证服务暂时不可用')
  const guest = await dispatch(unconfigured, 'GET', '/local/v1/capabilities/catalog', undefined,
    { principal: { kind: 'guest' }, signal: new AbortController().signal })
  assert.equal(guest.status, 403)
  assert.equal(guest.body.error.code, 'ORIGIN_DENIED')
  const query = await dispatch(unconfigured, 'GET', '/local/v1/capabilities/catalog?x=1', undefined)
  assert.equal(query.status, 400)
  assert.equal(query.body.error.code, 'INVALID_INPUT')
  const missingRoot = await dispatch(unconfigured, 'GET', '/local/v1/capabilities/catalog', undefined)
  assert.equal(missingRoot.status, 503)
  assert.equal(missingRoot.body.error.code, 'STORAGE_UNAVAILABLE')
  assert.equal(missingRoot.body.error.action, 'setup')

  const runtime = createBusinessRuntime({ config: { dataRoot: root }, env: {}, platform: process.platform, connection: null })
  t.after(() => runtime.close())
  const state = await dispatch(runtime, 'POST', '/local/v1/studio-deliveries/state', {})
  assert.equal(state.status, 200, JSON.stringify(state.body))
  assert.deepEqual(state.body, { ok: true, data: { revision: 0, deliveries: [], unreadByPage: {} } })
  const viewedWrongMethod = await dispatch(runtime, 'GET', '/local/v1/studio-deliveries/state', undefined)
  assert.equal(viewedWrongMethod.status, 405)
  assert.equal(viewedWrongMethod.body.error.code, 'METHOD_NOT_ALLOWED')

  const preview = await dispatch(runtime, 'POST', '/local/v1/stage3/batch/preview', { rows: [] })
  assert.equal(preview.status, 200, JSON.stringify(preview.body))
  assert.equal(preview.body.ok, true)
  assert.equal(preview.body.data.valid, false)
  assert.ok(preview.body.data.issues.some((issue) => issue.code === 'BATCH_EMPTY'))
  const batchWrongMethod = await dispatch(runtime, 'GET', '/local/v1/stage3/batch/preview', undefined)
  assert.equal(batchWrongMethod.status, 405)
  assert.equal(batchWrongMethod.body.error.code, 'INVALID_INPUT')
})
