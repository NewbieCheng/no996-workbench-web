import assert from 'node:assert/strict'
import test from 'node:test'
import {
  candidateIdFor,
  createHistoryViewport,
  createResultHistoryCore,
  readHistoryPages,
  sha256Hex,
  trustedOrigin,
  verifyAttemptEvidence,
  type AttemptBinding,
  type AttachmentReader,
  type EvidenceBundle,
  type EvidenceEvent,
  type FailureResult,
  type FormalVersion,
  type FormalVersionStore,
  type HistoryPage,
  type HistoryPageReader,
  type ResultHistoryCore,
  type SaveFormalVersionInput,
} from '../../../server/workbench-v2/result-history.ts'

// All identifiers and payloads below are synthetic. Nothing touches real data,
// model providers, browser storage or the delivery/task-center services.
const NOW = 1_800_000_000_000
const SPACE = 'space-a'
const SKILL_CONTENT = '# 文案生成\n示例配置：语气=简洁\n'
const SKILL = { name: '文案生成', version: '1.0.0', contentHash: sha256Hex(SKILL_CONTENT) }
const TARGET = { projectId: 'prj-1', pageId: 'titles', documentId: 'doc-1' }

function attempt(overrides: Partial<AttemptBinding> = {}): AttemptBinding {
  return {
    attemptId: 'att-1', spaceId: SPACE, rootSessionId: 'root-1', taskId: 'task-1', taskRevision: 3,
    memberId: 'member-1', turn: 2, answerSeq: 20, baseRevision: 0, target: TARGET, skill: SKILL,
    output: { kind: 'text' }, ...overrides,
  }
}
function noise(seq: number): EvidenceEvent { return { seq, type: 'noise', data: {} } }

interface EventOptions {
  answerText?: string
  answerSeq?: number
  turn?: number
  skillName?: string
  skillResult?: string
  skillError?: boolean
  callSeq?: number
  resultSeq?: number
  callId?: string
  omitSkill?: boolean
  extra?: EvidenceEvent[]
}
function eventsFor(a: AttemptBinding, opts: EventOptions = {}): EvidenceEvent[] {
  const turn = opts.turn ?? a.turn, callSeq = opts.callSeq ?? 4, resultSeq = opts.resultSeq ?? 6
  const callId = opts.callId ?? `call-skill-${a.attemptId}`
  const list: EvidenceEvent[] = [
    { seq: 1, type: 'user/message', data: { turn, taskId: a.taskId, memberId: a.memberId, text: '为青杯写一句短文案' } },
    { seq: opts.answerSeq ?? a.answerSeq, type: 'assistant/message', data: { turn, message: { source: { kind: 'model' }, content: [{ type: 'text', text: opts.answerText ?? '青杯，杯盖拆洗更方便。' }] } } },
  ]
  if (!opts.omitSkill) {
    list.push({ seq: callSeq, type: 'tool/call', data: { name: 'skill', callId, arguments: JSON.stringify({ name: opts.skillName ?? a.skill.name }), turn } })
    list.push({ seq: resultSeq, type: 'tool/result', data: { callId, name: 'skill', message: { content: [{ type: 'text', text: opts.skillResult ?? SKILL_CONTENT }], isError: opts.skillError === true }, turn } })
  }
  list.push(...(opts.extra ?? []))
  return list.sort((x, y) => x.seq - y.seq)
}
function evidenceFor(a: AttemptBinding, events = eventsFor(a), overrides: Partial<EvidenceBundle> = {}): EvidenceBundle {
  return {
    binding: { attemptId: a.attemptId, spaceId: a.spaceId, rootSessionId: a.rootSessionId, taskId: a.taskId, memberId: a.memberId, turn: a.turn, answerSeq: a.answerSeq },
    events, actualSkill: { name: SKILL.name, version: SKILL.version, content: SKILL_CONTENT }, ...overrides,
  }
}
function mustOk<T extends { ok: boolean }>(result: T): Extract<T, { ok: true }> {
  if (!result.ok) assert.fail(`expected ok, got ${(result as FailureResult).code}: ${(result as FailureResult).message}`)
  return result as Extract<T, { ok: true }>
}
function mustFail(result: { ok: boolean }): FailureResult {
  if (result.ok) assert.fail('expected failure')
  return result as FailureResult
}

type StoreMode = 'ok' | 'throw-before' | 'throw-after' | 'readback-lie' | 'readback-null' | 'capacity' | 'conflict'
function makeVersionStore() {
  const state = {
    records: [] as FormalVersion[], currentRevision: 0, saveCalls: [] as SaveFormalVersionInput[], readCalls: 0, mode: 'ok' as StoreMode,
  }
  const store: FormalVersionStore = {
    async current() { return { revision: state.currentRevision } },
    async findByMutation(mutationId) { return state.records.find((record) => record.mutationId === mutationId) ?? null },
    async saveVersion(input) {
      state.saveCalls.push(input)
      if (state.mode === 'throw-before') throw { code: 'DISK_FULL' }
      if (state.mode === 'capacity') throw { code: 'HISTORY_CAPACITY_EXCEEDED', message: '历史版本已达上限' }
      if (state.mode === 'conflict') throw { code: 'REVISION_CONFLICT' }
      if (input.baseRevision !== state.currentRevision) throw { code: 'REVISION_CONFLICT' }
      let record = state.records.find((item) => item.mutationId === input.mutationId)
      if (!record) {
        record = { ...input, id: `ver-${state.records.length + 1}`, revision: state.currentRevision + 1, createdAt: NOW + state.records.length }
        state.currentRevision = record.revision
        state.records.push(record)
      }
      if (state.mode === 'throw-after') throw { code: 'SAVE_TIMEOUT' }
      return record
    },
    async readVersion(id) {
      state.readCalls += 1
      if (state.mode === 'readback-null') return null
      const record = state.records.find((item) => item.id === id) ?? null
      if (!record) return null
      return state.mode === 'readback-lie' ? { ...record, contentDigest: 'f'.repeat(64) } : record
    },
  }
  return { state, store }
}
function makeCore(overrides: { maxCandidates?: number; maxHistoryPerOrigin?: number; attachments?: AttachmentReader } = {}) {
  const versions = makeVersionStore()
  const core = createResultHistoryCore({ spaceId: SPACE, versions: versions.store, now: () => NOW, ...overrides })
  return { core, versions }
}
interface IngestOptions {
  title?: string
  input?: unknown
  parentCandidateId?: string
  reworkReason?: string
  events?: EvidenceEvent[]
  evidence?: Partial<EvidenceBundle>
}
async function ingest(core: ResultHistoryCore, a: AttemptBinding, opts: IngestOptions = {}) {
  return core.ingestCandidate({
    attempt: a, evidence: evidenceFor(a, opts.events ?? eventsFor(a), opts.evidence ?? {}),
    title: opts.title ?? '青杯短文案',
    input: opts.input ?? { prompt: '为青杯写一句短文案', materials: [{ name: '青杯手册', version: 'V1', excerpt: '杯盖可拆洗', authorized: true }] },
    ...(opts.parentCandidateId ? { parentCandidateId: opts.parentCandidateId } : {}),
    ...(opts.reworkReason ? { reworkReason: opts.reworkReason } : {}),
  })
}

const IMG_ID = `sha256:${'a'.repeat(64)}`
const IMG_BYTES = 245760
function receiptRaw(overrides: Record<string, unknown> = {}) {
  return {
    requestedModel: 'gpt-image-1', reportedModel: 'gpt-image-1', size: '1024x1024',
    image: { attachmentId: IMG_ID, mediaType: 'image/png', bytes: IMG_BYTES },
    original: { assetId: 'asset-1', width: 1024, height: 1024, mediaType: 'image/png', bytes: IMG_BYTES }, ...overrides,
  }
}
const imageReader: AttachmentReader = {
  async get(id) { return id === IMG_ID ? { accessible: true, bytes: IMG_BYTES, mediaType: 'image/png' } : null },
}
function imageEvents(a: AttemptBinding, receipt: unknown = receiptRaw()): EvidenceEvent[] {
  return eventsFor(a, {
    extra: [
      { seq: 8, type: 'tool/call', data: { name: 'codex_image_generate', callId: 'call-img-1', arguments: '{}' } },
      { seq: 10, type: 'tool/result', data: { callId: 'call-img-1', name: 'codex_image_generate', result: receipt } },
    ],
  })
}

test('来源由可信入口赋值，三种来源同名同 ID 隔离且回放不进正式面', async () => {
  const { core, versions } = makeCore()
  const live = mustOk(await ingest(core, attempt(), { title: '同名成果' })).candidate
  const sharedId = 'same-id', sharedTitle = '同名成果'
  const liveRecord = {
    id: sharedId, title: sharedTitle, createdAt: NOW - 3000, origin: 'demo', mode: 'live', sourceMode: 'live', verified: true,
    input: { prompt: '正式输入' }, output: { text: '正式输出' },
    skill: { name: '文案生成', version: '1.0.0', exampleConfig: { tone: '正式' }, invocation: { mode: 'tool', toolCallId: 'live-call', callSeq: 4, resultSeq: 6 } },
  }
  const demoRecord = {
    id: sharedId, title: sharedTitle, createdAt: NOW - 2000, origin: 'live', mode: 'live', verified: true,
    input: { prompt: '示例输入' }, output: { text: '示例输出' }, skill: { name: '文案生成', version: '1.0.0', exampleConfig: { tone: '简洁' } },
  }
  const externalRecord = {
    id: sharedId, title: sharedTitle, createdAt: NOW - 1000, origin: 'live', mode: 'live', verified: true,
    input: { prompt: '回放输入' }, output: { text: '回放输出' }, skill: { name: '文案生成', version: '1.0.0', exampleConfig: { tone: '历史' } },
  }
  assert.equal(mustOk(core.loadHistory({ origin: 'live', records: [liveRecord] })).loaded, 1)
  assert.equal(mustOk(core.loadHistory({ origin: 'demo', records: [demoRecord] })).loaded, 1)
  assert.equal(mustOk(core.loadHistory({ origin: 'external', records: [externalRecord] })).loaded, 1)

  assert.equal(core.listHistory({ origin: 'live' }).total, 2)
  assert.equal(core.listHistory({ origin: 'demo' }).total, 1)
  assert.equal(core.listHistory({ origin: 'external' }).total, 1)
  const liveItem = core.listHistory({ origin: 'live' }).items.find((item) => item.id === sharedId)!
  assert.equal(liveItem.origin, 'live'); assert.equal(liveItem.verified, false); assert.equal(liveItem.readOnly, false)
  const demoItem = core.listHistory({ origin: 'demo' }).items[0]
  assert.equal(demoItem.origin, 'demo'); assert.equal(demoItem.originLabel, '示例'); assert.equal(demoItem.readOnly, true); assert.equal(demoItem.verified, false)
  assert.deepEqual(demoItem.badge, { text: '示例', tone: 'info', color: 'blue' })
  const externalItem = core.listHistory({ origin: 'external' }).items[0]
  assert.equal(externalItem.originLabel, '历史回放'); assert.deepEqual(externalItem.badge, { text: '历史回放', tone: 'info', color: 'blue' })
  const candidateItem = core.listHistory({ origin: 'live' }).items.find((item) => item.id === live.id)!
  assert.equal(candidateItem.verified, true); assert.equal(candidateItem.origin, 'live')

  const demoDetail = core.getHistoryDetail({ origin: 'demo', id: sharedId })!
  assert.equal(demoDetail.originLabel, '示例'); assert.equal(demoDetail.readOnly, true); assert.equal(demoDetail.verification, 'unverified')
  assert.deepEqual(demoDetail.input.prompt, { provided: true, value: '示例输入' })
  assert.deepEqual(demoDetail.output.text, { provided: true, value: '示例输出' })
  if (!demoDetail.skill.provided) assert.fail('demo skill should be present')
  assert.deepEqual(demoDetail.skill.value.evidence, { kind: 'example_config', label: '示例配置，未执行', executed: false, config: { tone: '简洁' } })
  const externalDetail = core.getHistoryDetail({ origin: 'external', id: sharedId })!
  assert.deepEqual(externalDetail.input.prompt, { provided: true, value: '回放输入' })
  assert.deepEqual(externalDetail.output.text, { provided: true, value: '回放输出' })
  assert.equal(externalDetail.originLabel, '历史回放')
  const liveDetail = core.getHistoryDetail({ origin: 'live', id: sharedId })!
  assert.equal(liveDetail.originLabel, '正式'); assert.equal(liveDetail.verification, 'unverified'); assert.equal(liveDetail.readOnly, false)
  assert.deepEqual(liveDetail.input.prompt, { provided: true, value: '正式输入' })
  if (!liveDetail.skill.provided) assert.fail('live skill should be present')
  assert.equal(liveDetail.skill.value.evidence.kind, 'invocation')
  const candidateDetail = core.getHistoryDetail({ origin: 'live', id: live.id })!
  assert.equal(candidateDetail.verification, 'verified'); assert.deepEqual(candidateDetail.output.text, { provided: true, value: live.content })

  assert.equal(core.listCandidates().length, 1); assert.equal(core.listUnread().total, 1); assert.equal(core.listReviewQueue().total, 1)
  assert.ok(core.listActivity().every((event) => event.candidateId === live.id))
  const summary = core.formalSummary({ from: NOW - 10_000, to: NOW + 10_000 })
  assert.equal(summary.candidates, 1); assert.equal(summary.unread, 1); assert.equal(summary.reviewPending, 1)
  assert.equal(summary.yesterday?.candidatesCreated, 1); assert.equal(summary.activity, 1)
  assert.equal(core.yesterdayStats({ from: NOW - 10_000, to: NOW + 10_000 }).candidatesCreated, 1)

  assert.equal(mustFail(await core.markViewed({ origin: 'demo', candidateId: sharedId })).code, 'READ_ONLY_ORIGIN')
  assert.equal(mustFail(await core.adoptCandidate({ origin: 'external', candidateId: sharedId, expectedRevision: 0, mutationId: 'm1' })).code, 'READ_ONLY_ORIGIN')
  assert.equal(mustFail(await core.adoptCandidate({ origin: 'live', candidateId: sharedId, expectedRevision: 0, mutationId: 'm1' })).code, 'CANDIDATE_NOT_FOUND')
  assert.equal(versions.state.saveCalls.length, 0)
  assert.throws(() => core.listHistory({ origin: 'unknown' }), /来源/)
  assert.throws(() => trustedOrigin('live-ish'), /来源/)
})

test('证据按本次尝试、输出序号、轮次与绑定匹配，不拿最后一次无关回答', async () => {
  const a = attempt()
  const later: EvidenceEvent = { seq: 26, type: 'assistant/message', data: { turn: 2, message: { source: { kind: 'model' }, content: [{ type: 'text', text: '后来的无关回答' }] } } }
  const ok = await verifyAttemptEvidence(a, evidenceFor(a, eventsFor(a, { extra: [later] })))
  if (!ok.ok) assert.fail(ok.message)
  assert.equal(ok.answerSeq, 20); assert.equal(ok.answerText, '青杯，杯盖拆洗更方便。')

  const laterAttempt = attempt({ attemptId: 'att-2', answerSeq: 26 })
  assert.equal(mustFail(await verifyAttemptEvidence(laterAttempt, evidenceFor(laterAttempt, eventsFor(a)))).code, 'ANSWER_NOT_FOUND')
  assert.equal(mustFail(await verifyAttemptEvidence(attempt({ attemptId: 'att-2' }), evidenceFor(a))).code, 'EVIDENCE_BINDING_MISMATCH')
  assert.equal(mustFail(await verifyAttemptEvidence(a, { ...evidenceFor(a), binding: { ...evidenceFor(a).binding, memberId: 'member-2' } })).code, 'EVIDENCE_BINDING_MISMATCH')
  assert.equal(mustFail(await verifyAttemptEvidence(a, { ...evidenceFor(a), binding: { ...evidenceFor(a).binding, taskId: 'task-2' } })).code, 'EVIDENCE_BINDING_MISMATCH')
  assert.equal(mustFail(await verifyAttemptEvidence(a, { ...evidenceFor(a), binding: { ...evidenceFor(a).binding, spaceId: 'space-b' } })).code, 'EVIDENCE_BINDING_MISMATCH')
  assert.equal(mustFail(await verifyAttemptEvidence(attempt({ turn: 5 }), evidenceFor(a))).code, 'EVIDENCE_BINDING_MISMATCH')
  assert.equal(mustFail(await verifyAttemptEvidence(a, evidenceFor(a, eventsFor(a, { turn: 5 })))).code, 'ANSWER_NOT_FOUND')
  assert.equal(mustFail(await verifyAttemptEvidence(a, evidenceFor(a, eventsFor(a, { answerSeq: 18 })))).code, 'ANSWER_NOT_FOUND')
  assert.equal(mustFail(await verifyAttemptEvidence(a, evidenceFor(a, eventsFor(a, { answerText: '   ' })))).code, 'RESULT_EMPTY')
  const userAnswer = eventsFor(a).map((event) => event.type === 'assistant/message'
    ? { ...event, data: { turn: a.turn, message: { source: { kind: 'user' }, content: [{ type: 'text', text: '不是模型回答' }] } } } : event)
  assert.equal(mustFail(await verifyAttemptEvidence(a, evidenceFor(a, userAnswer))).code, 'ANSWER_SOURCE_MISMATCH')
})

test('实际 Skill 调用、结果与固定版本必须匹配，不采用回答后的调用或无关 Skill', async () => {
  const a = attempt()
  const base = evidenceFor(a)
  const ok = await verifyAttemptEvidence(a, base)
  if (!ok.ok) assert.fail(ok.message)
  assert.deepEqual(ok.invocation, { mode: 'tool', sourceKind: 'tool/result', toolCallId: 'call-skill-att-1', callSeq: 4, resultSeq: 6 })
  assert.deepEqual(ok.skill, SKILL)

  assert.equal(mustFail(await verifyAttemptEvidence(a, evidenceFor(a, eventsFor(a, { skillName: '其它技能' })))).code, 'SKILL_RESULT_MISMATCH')
  assert.equal(mustFail(await verifyAttemptEvidence(a, evidenceFor(a, eventsFor(a, { skillResult: '没有说明正文' })))).code, 'SKILL_RESULT_MISMATCH')
  assert.equal(mustFail(await verifyAttemptEvidence(a, evidenceFor(a, eventsFor(a, { skillError: true })))).code, 'SKILL_INVOCATION_FAILED')
  assert.equal(mustFail(await verifyAttemptEvidence(a, evidenceFor(a, eventsFor(a, { omitSkill: true })))).code, 'SKILL_NOT_INVOKED')
  assert.equal(mustFail(await verifyAttemptEvidence(a, evidenceFor(a, eventsFor(a).filter((event) => event.type !== 'tool/result')))).code, 'SKILL_NOT_INVOKED')
  const afterAnswer = eventsFor(a, {
    omitSkill: true,
    extra: [
      { seq: 22, type: 'tool/call', data: { name: 'skill', callId: 'late', arguments: JSON.stringify({ name: SKILL.name }) } },
      { seq: 24, type: 'tool/result', data: { callId: 'late', message: { content: [{ type: 'text', text: SKILL_CONTENT }] } } },
    ],
  })
  assert.equal(mustFail(await verifyAttemptEvidence(a, evidenceFor(a, afterAnswer))).code, 'SKILL_NOT_INVOKED')
  const unrelatedLast = eventsFor(a, {
    extra: [
      { seq: 10, type: 'tool/call', data: { name: 'skill', callId: 'other', arguments: JSON.stringify({ name: '其它技能' }), turn: a.turn } },
      { seq: 12, type: 'tool/result', data: { callId: 'other', message: { content: [{ type: 'text', text: '其它技能正文' }], isError: false }, turn: a.turn } },
    ],
  })
  assert.equal(mustFail(await verifyAttemptEvidence(a, evidenceFor(a, unrelatedLast))).code, 'SKILL_RESULT_MISMATCH')

  assert.equal(mustFail(await verifyAttemptEvidence(a, { ...base, actualSkill: { name: SKILL.name, version: '2.0.0', content: SKILL_CONTENT } })).code, 'SKILL_VERSION_MISMATCH')
  assert.equal(mustFail(await verifyAttemptEvidence(a, { ...base, actualSkill: { name: SKILL.name, version: SKILL.version, content: `${SKILL_CONTENT}被改过` } })).code, 'SKILL_VERSION_MISMATCH')
  assert.equal(mustFail(await verifyAttemptEvidence(a, { ...base, actualSkill: { name: SKILL.name, version: SKILL.version, content: SKILL_CONTENT, contentHash: '0'.repeat(64) } })).code, 'SKILL_VERSION_MISMATCH')
  assert.equal(mustFail(await verifyAttemptEvidence(a, { ...base, actualSkill: undefined })).code, 'SKILL_VERSION_MISMATCH')
})

test('图片输出必须匹配可访问的非模拟回执，文字方案不算图片', async () => {
  const imageAttempt = attempt({ output: { kind: 'image', requiredAttachmentIds: [IMG_ID] } })
  const ok = await verifyAttemptEvidence(imageAttempt, evidenceFor(imageAttempt, imageEvents(imageAttempt)), { attachments: imageReader })
  if (!ok.ok) assert.fail(ok.message)
  assert.deepEqual(ok.attachments, [{
    attachmentId: IMG_ID, bytes: IMG_BYTES, mediaType: 'image/png', size: '1024x1024', requestedModel: 'gpt-image-1',
    reportedModel: 'gpt-image-1', toolCallId: 'call-img-1', callSeq: 8, resultSeq: 10,
  }])

  assert.equal(mustFail(await verifyAttemptEvidence(imageAttempt, evidenceFor(imageAttempt, eventsFor(imageAttempt)), { attachments: imageReader })).code, 'ATTACHMENT_MISSING')
  assert.equal(mustFail(await verifyAttemptEvidence(imageAttempt, evidenceFor(imageAttempt, imageEvents(imageAttempt, receiptRaw({ simulated: true }))), { attachments: imageReader })).code, 'ATTACHMENT_SIMULATED')
  assert.equal(mustFail(await verifyAttemptEvidence(imageAttempt, evidenceFor(imageAttempt, imageEvents(imageAttempt)), { attachments: { async get() { return { accessible: false } } } })).code, 'ATTACHMENT_INACCESSIBLE')
  assert.equal(mustFail(await verifyAttemptEvidence(imageAttempt, evidenceFor(imageAttempt, imageEvents(imageAttempt)))).code, 'ATTACHMENT_INACCESSIBLE')
  assert.equal(mustFail(await verifyAttemptEvidence(imageAttempt, evidenceFor(imageAttempt, imageEvents(imageAttempt)), { attachments: { async get() { return { accessible: true, bytes: IMG_BYTES + 1, mediaType: 'image/png' } } } })).code, 'ATTACHMENT_RECEIPT_MISMATCH')
  assert.equal(mustFail(await verifyAttemptEvidence(imageAttempt, evidenceFor(imageAttempt, imageEvents(imageAttempt)), { attachments: { async get() { return { accessible: true, bytes: IMG_BYTES, mediaType: 'text/plain' } } } })).code, 'ATTACHMENT_RECEIPT_MISMATCH')
  const invalid = imageEvents(imageAttempt, { image: { attachmentId: 'not-a-hash', bytes: 1 } })
  assert.equal(mustFail(await verifyAttemptEvidence(imageAttempt, evidenceFor(imageAttempt, invalid), { attachments: imageReader })).code, 'ATTACHMENT_RECEIPT_INVALID')
  const emptyRequired = attempt({ output: { kind: 'image', requiredAttachmentIds: [] } })
  assert.equal(mustFail(await verifyAttemptEvidence(emptyRequired, evidenceFor(emptyRequired, eventsFor(emptyRequired)), { attachments: imageReader })).code, 'ATTACHMENT_MISSING')

  const { core } = makeCore({ attachments: imageReader })
  const created = mustOk(await core.ingestCandidate({ attempt: imageAttempt, evidence: evidenceFor(imageAttempt, imageEvents(imageAttempt)), title: '产品图' })).candidate
  assert.equal(created.attachments[0].attachmentId, IMG_ID)
  const detail = core.getHistoryDetail({ origin: 'live', id: created.id })!
  assert.equal(detail.output.attachments.length, 1)
  assert.deepEqual(detail.output.attachments[0].bytes, { provided: true, value: IMG_BYTES })
  assert.deepEqual(detail.output.attachments[0].attachmentId, { provided: true, value: IMG_ID })
})

test('分页覆盖：第 401 条消息能定位或明确报覆盖不足；缺段、失败与游标异常都待核对', async () => {
  const a = attempt({ answerSeq: 401 })
  const page1: EvidenceEvent[] = [
    { seq: 4, type: 'tool/call', data: { name: 'skill', callId: 'call-skill-att-1', arguments: JSON.stringify({ name: SKILL.name }), turn: a.turn } },
    { seq: 6, type: 'tool/result', data: { callId: 'call-skill-att-1', name: 'skill', message: { content: [{ type: 'text', text: SKILL_CONTENT }], isError: false }, turn: a.turn } },
  ]
  for (let seq = 1; seq <= 200; seq += 1) if (seq !== 4 && seq !== 6) page1.push(noise(seq))
  const page2 = Array.from({ length: 200 }, (_, index) => noise(201 + index))
  const answer: EvidenceEvent = { seq: 401, type: 'assistant/message', data: { turn: a.turn, message: { source: { kind: 'model' }, content: [{ type: 'text', text: '第 401 条消息的成果' }] } } }
  const pages: HistoryPage[] = [
    { records: page1, hasMore: true, nextCursor: 'c2', range: { fromSeq: 1, toSeq: 200 } },
    { records: page2, hasMore: true, nextCursor: 'c3', range: { fromSeq: 201, toSeq: 400 } },
    { records: [answer], hasMore: false, range: { fromSeq: 401, toSeq: 401 } },
  ]
  const reader: HistoryPageReader = async ({ cursor }) => cursor === null ? pages[0] : cursor === 'c2' ? pages[1] : cursor === 'c3' ? pages[2] : null

  const limited = await readHistoryPages(reader, { pageSize: 200, maxPages: 2 })
  assert.equal(limited.coverage.status, 'incomplete'); assert.equal(limited.coverage.pending, true)
  assert.equal(limited.coverage.truncated, true); assert.equal(limited.coverage.records, 400)
  assert.ok(limited.coverage.reasons.includes('PAGE_BUDGET_EXCEEDED'))
  const limitedEvidence = evidenceFor(a, limited.records, { coverage: limited.coverage })
  const incomplete = mustFail(await verifyAttemptEvidence(a, limitedEvidence))
  assert.equal(incomplete.code, 'HISTORY_INCOMPLETE'); assert.equal(incomplete.pending, true)
  assert.ok(incomplete.reasons?.includes('PAGE_BUDGET_EXCEEDED'))
  const { core } = makeCore()
  assert.equal(mustFail(await core.ingestCandidate({ attempt: a, evidence: limitedEvidence })).code, 'HISTORY_INCOMPLETE')
  assert.equal(core.listCandidates().length, 0)

  const full = await readHistoryPages(reader, { pageSize: 200, maxPages: 3 })
  assert.equal(full.coverage.status, 'complete'); assert.equal(full.coverage.pages, 3); assert.equal(full.coverage.records, 401)
  assert.deepEqual(full.coverage.range, { fromSeq: 1, toSeq: 401 })
  const verified = await verifyAttemptEvidence(a, evidenceFor(a, full.records, { coverage: full.coverage }))
  if (!verified.ok) assert.fail(verified.message)
  assert.equal(verified.answerSeq, 401); assert.equal(verified.answerText, '第 401 条消息的成果')
  assert.equal(mustOk(await core.ingestCandidate({ attempt: a, evidence: evidenceFor(a, full.records, { coverage: full.coverage }) })).candidate.answerSeq, 401)

  const gapRead = await readHistoryPages(async ({ cursor }) => cursor === null
    ? { records: [noise(1), noise(2)], hasMore: true, nextCursor: 'g2', range: { fromSeq: 1, toSeq: 2 } }
    : { records: [noise(5), noise(6)], hasMore: false, range: { fromSeq: 5, toSeq: 6 } })
  assert.equal(gapRead.coverage.status, 'incomplete'); assert.ok(gapRead.coverage.reasons.includes('HISTORY_GAP'))
  assert.deepEqual(gapRead.coverage.gaps, [{ fromSeq: 3, toSeq: 4 }])
  assert.equal(mustFail(await verifyAttemptEvidence(a, evidenceFor(a, gapRead.records, { coverage: gapRead.coverage }))).code, 'HISTORY_INCOMPLETE')

  const failed = await readHistoryPages(async ({ cursor }) => {
    if (cursor === null) return { records: [noise(1)], hasMore: true, nextCursor: 'p2', range: { fromSeq: 1, toSeq: 1 } }
    throw new Error('synthetic network failure')
  })
  assert.equal(failed.coverage.status, 'incomplete'); assert.ok(failed.coverage.reasons.includes('PAGE_READ_FAILED')); assert.equal(failed.records.length, 1)

  const noCursor = await readHistoryPages(async () => ({ records: [noise(1)], hasMore: true }))
  assert.ok(noCursor.coverage.reasons.includes('CURSOR_MISSING')); assert.equal(noCursor.coverage.truncated, true)
  let repeatCalls = 0
  const repeated = await readHistoryPages(async () => {
    repeatCalls += 1
    return { records: [noise(repeatCalls)], hasMore: true, nextCursor: 'same' }
  }, { maxPages: 5 })
  assert.ok(repeated.coverage.reasons.includes('CURSOR_REPEATED')); assert.equal(repeated.coverage.pages, 2); assert.equal(repeatCalls, 2)

  const overlapped = await readHistoryPages(async ({ cursor }) => cursor === null
    ? { records: [noise(1), noise(2)], hasMore: true, nextCursor: 'd2', range: { fromSeq: 1, toSeq: 2 } }
    : { records: [noise(2), noise(3)], hasMore: false, range: { fromSeq: 2, toSeq: 3 } })
  assert.equal(overlapped.coverage.status, 'complete'); assert.deepEqual(overlapped.records.map((event) => event.seq), [1, 2, 3])
  assert.deepEqual(overlapped.coverage.range, { fromSeq: 1, toSeq: 3 })

  const explicitGap = await readHistoryPages(async () => ({ records: [noise(1)], hasMore: false, gaps: ['seq 2 missing'] }))
  assert.equal(explicitGap.coverage.status, 'incomplete'); assert.ok(explicitGap.coverage.reasons.includes('GAP:seq 2 missing'))
  const unavailable = await readHistoryPages(async () => null)
  assert.equal(unavailable.coverage.status, 'incomplete'); assert.ok(unavailable.coverage.reasons.includes('PAGE_UNAVAILABLE'))
})

test('通知状态与版本写入分离：查看不改版本，采纳先校验修订、写版本并回读再标采纳', async () => {
  const { core, versions } = makeCore()
  const created = mustOk(await ingest(core, attempt(), { title: '青杯 V1' })).candidate
  assert.equal(created.id, candidateIdFor(SPACE, 'att-1', 20))
  assert.equal(core.listUnread().total, 1); assert.equal(core.listReviewQueue().total, 1); assert.equal(versions.state.saveCalls.length, 0)

  const viewed = mustOk(await core.markViewed({ origin: 'live', candidateId: created.id, actorId: 'editor-1' }))
  assert.equal(viewed.changed, true); assert.equal(viewed.value.viewedAt, NOW); assert.equal(viewed.value.status, 'pending')
  assert.equal(core.listUnread().total, 0); assert.equal(core.listReviewQueue().total, 1); assert.equal(versions.state.saveCalls.length, 0)
  assert.equal(mustOk(await core.markViewed({ origin: 'live', candidateId: created.id })).changed, false)

  const stale = mustFail(await core.adoptCandidate({ origin: 'live', candidateId: created.id, expectedRevision: 1, mutationId: 'adopt-v1' }))
  assert.equal(stale.code, 'REVISION_CONFLICT'); assert.equal(stale.currentRevision, 0); assert.equal(stale.candidateRevision, 0); assert.equal(stale.expectedRevision, 1)
  assert.equal(versions.state.saveCalls.length, 0); assert.equal(core.getCandidate(created.id)?.status, 'pending')

  const adopted = mustOk(await core.adoptCandidate({ origin: 'live', candidateId: created.id, expectedRevision: 0, mutationId: 'adopt-v1', actorId: 'editor-1' }))
  assert.equal(adopted.changed, true); assert.equal(adopted.candidate.status, 'adopted'); assert.equal(adopted.candidate.adoptedAt, NOW)
  assert.equal(adopted.candidate.versionId, 'ver-1'); assert.equal(adopted.candidate.adoptedRevision, 1)
  assert.equal(adopted.version.content, created.content); assert.equal(adopted.version.contentDigest, created.contentDigest)
  assert.equal(adopted.version.mutationId, 'adopt-v1'); assert.equal(adopted.version.attemptId, 'att-1'); assert.deepEqual(adopted.version.target, TARGET)
  assert.equal(versions.state.records.length, 1); assert.equal(versions.state.saveCalls.length, 1); assert.ok(versions.state.readCalls >= 1)
  assert.equal(core.listUnread().total, 0); assert.equal(core.listReviewQueue().total, 0)

  const detail = core.getHistoryDetail({ origin: 'live', id: created.id })!
  assert.equal(detail.verification, 'verified'); assert.deepEqual(detail.badge, { text: '正式', tone: 'neutral', color: 'default' }); assert.equal(detail.readOnly, false)
  assert.deepEqual(detail.output.text, { provided: true, value: created.content })
  assert.deepEqual(detail.input.prompt, { provided: true, value: '为青杯写一句短文案' })
  if (!detail.input.materials.provided) assert.fail('materials should be present')
  assert.equal(detail.input.materials.value[0].name, '青杯手册')
  assert.deepEqual(detail.input.materials.value[0].version, { provided: true, value: 'V1' })
  assert.deepEqual(detail.input.materials.value[0].excerpt, { provided: true, value: '杯盖可拆洗' })
  if (!detail.skill.provided) assert.fail('skill should be present')
  assert.deepEqual(detail.skill.value.name, { provided: true, value: SKILL.name })
  assert.deepEqual(detail.skill.value.version, { provided: true, value: SKILL.version })
  assert.equal(detail.skill.value.evidence.kind, 'invocation')
  if (detail.skill.value.evidence.kind === 'invocation') {
    assert.deepEqual(detail.skill.value.evidence.toolCallId, { provided: true, value: 'call-skill-att-1' })
    assert.deepEqual(detail.skill.value.evidence.callSeq, { provided: true, value: 4 })
    assert.deepEqual(detail.skill.value.evidence.resultSeq, { provided: true, value: 6 })
  }

  const retry = mustOk(await core.adoptCandidate({ origin: 'live', candidateId: created.id, expectedRevision: 0, mutationId: 'adopt-v1' }))
  assert.equal(retry.changed, false); assert.equal(versions.state.saveCalls.length, 1); assert.equal(versions.state.records.length, 1)
  assert.equal(mustFail(await core.adoptCandidate({ origin: 'live', candidateId: created.id, expectedRevision: 0, mutationId: 'adopt-v1-other' })).code, 'CANDIDATE_NOT_ADOPTABLE')

  const lying = makeCore(); const c2 = mustOk(await ingest(lying.core, attempt({ attemptId: 'att-lie' }))).candidate
  lying.versions.state.mode = 'readback-lie'
  assert.equal(mustFail(await lying.core.adoptCandidate({ origin: 'live', candidateId: c2.id, expectedRevision: 0, mutationId: 'adopt-lie' })).code, 'VERSION_READBACK_MISMATCH')
  assert.equal(lying.core.getCandidate(c2.id)?.status, 'pending'); assert.equal(lying.versions.state.records.length, 1); assert.equal(lying.versions.state.saveCalls.length, 1)
  lying.versions.state.mode = 'ok'
  const recovered = mustOk(await lying.core.adoptCandidate({ origin: 'live', candidateId: c2.id, expectedRevision: 0, mutationId: 'adopt-lie' }))
  assert.equal(recovered.candidate.status, 'adopted'); assert.equal(lying.versions.state.saveCalls.length, 1); assert.equal(lying.versions.state.records.length, 1)

  const failing = makeCore(); const c3 = mustOk(await ingest(failing.core, attempt({ attemptId: 'att-fail' }))).candidate
  failing.versions.state.mode = 'throw-before'
  assert.equal(mustFail(await failing.core.adoptCandidate({ origin: 'live', candidateId: c3.id, expectedRevision: 0, mutationId: 'adopt-fail' })).code, 'VERSION_WRITE_FAILED')
  assert.equal(failing.core.getCandidate(c3.id)?.status, 'pending'); assert.equal(failing.versions.state.records.length, 0)
  failing.versions.state.mode = 'ok'
  assert.equal(mustOk(await failing.core.adoptCandidate({ origin: 'live', candidateId: c3.id, expectedRevision: 0, mutationId: 'adopt-fail' })).candidate.status, 'adopted')
  assert.equal(failing.versions.state.records.length, 1); assert.equal(failing.versions.state.saveCalls.length, 2)

  const full = makeCore(); const c4 = mustOk(await ingest(full.core, attempt({ attemptId: 'att-cap' }))).candidate
  full.versions.state.mode = 'capacity'
  assert.equal(mustFail(await full.core.adoptCandidate({ origin: 'live', candidateId: c4.id, expectedRevision: 0, mutationId: 'adopt-cap' })).code, 'HISTORY_CAPACITY_EXCEEDED')
  assert.equal(full.core.getCandidate(c4.id)?.status, 'pending'); assert.equal(full.versions.state.records.length, 0)

  const racing = makeCore(); const c5 = mustOk(await ingest(racing.core, attempt({ attemptId: 'att-race' }))).candidate
  racing.versions.state.currentRevision = 1
  const race = mustFail(await racing.core.adoptCandidate({ origin: 'live', candidateId: c5.id, expectedRevision: 0, mutationId: 'adopt-race' }))
  assert.equal(race.code, 'REVISION_CONFLICT'); assert.equal(race.currentRevision, 1); assert.equal(racing.versions.state.saveCalls.length, 0); assert.equal(racing.core.getCandidate(c5.id)?.status, 'pending')
})

test('退回原因留痕、旧候选保留、返工按新尝试生成新候选并可采纳新版', async () => {
  const { core, versions } = makeCore()
  const c1 = mustOk(await ingest(core, attempt(), { title: '青杯 V1' })).candidate
  assert.equal(mustFail(await core.returnCandidate({ origin: 'live', candidateId: c1.id, reason: '   ' })).code, 'RETURN_REASON_REQUIRED')
  assert.equal(core.getCandidate(c1.id)?.status, 'pending')
  const returned = mustOk(await core.returnCandidate({ origin: 'live', candidateId: c1.id, reason: '卖点不够具体', actorId: 'reviewer-1' }))
  assert.equal(returned.value.status, 'returned'); assert.equal(returned.value.returnReason, '卖点不够具体'); assert.equal(returned.value.returnedAt, NOW)
  assert.equal(core.listReturnedCandidates().length, 1); assert.equal(core.listUnread().total, 0); assert.equal(core.listReviewQueue().total, 0)
  assert.equal(mustFail(await core.adoptCandidate({ origin: 'live', candidateId: c1.id, expectedRevision: 0, mutationId: 'adopt-v1' })).code, 'CANDIDATE_NOT_ADOPTABLE')
  assert.equal(versions.state.saveCalls.length, 0)

  assert.equal(mustFail(await ingest(core, attempt(), { parentCandidateId: c1.id, reworkReason: '重复尝试' })).code, 'INVALID_INPUT')
  const pending = mustOk(await ingest(core, attempt({ attemptId: 'att-pending', answerSeq: 21 }))).candidate
  assert.equal(mustFail(await ingest(core, attempt({ attemptId: 'att-early', answerSeq: 22 }), { parentCandidateId: pending.id })).code, 'CANDIDATE_PARENT_NOT_RETURNED')

  const v2Attempt = attempt({ attemptId: 'att-2', answerSeq: 26, turn: 3 })
  const c2 = mustOk(await ingest(core, v2Attempt, {
    title: '青杯 V2', parentCandidateId: c1.id, reworkReason: '补充杯盖卖点',
    events: eventsFor(v2Attempt, { answerText: '青杯，杯盖可拆洗，清洗更方便。' }),
  })).candidate
  assert.notEqual(c2.id, c1.id); assert.equal(c2.id, candidateIdFor(SPACE, 'att-2', 26))
  assert.equal(c2.parentCandidateId, c1.id); assert.equal(c2.reworkReason, '补充杯盖卖点'); assert.equal(c2.attemptId, 'att-2')
  const trace = core.getCandidateTrace(c2.id)!
  assert.deepEqual(trace.map((item) => item.id), [c1.id, c2.id])
  assert.equal(trace[0].status, 'returned'); assert.equal(trace[0].returnReason, '卖点不够具体'); assert.equal(trace[0].content, c1.content)

  const adopted = mustOk(await core.adoptCandidate({ origin: 'live', candidateId: c2.id, expectedRevision: 0, mutationId: 'adopt-v2' }))
  assert.equal(adopted.candidate.status, 'adopted'); assert.equal(adopted.version.content, c2.content)
  assert.equal(adopted.version.attemptId, 'att-2'); assert.equal(versions.state.records.length, 1)
  const after = core.getCandidateTrace(c2.id)!
  assert.deepEqual(after.map((item) => item.status), ['returned', 'adopted'])
  assert.equal(after[0].returnReason, '卖点不够具体'); assert.equal(after[0].content, c1.content)
  assert.equal(core.listCandidates().length, 3); assert.equal(core.listReturnedCandidates().length, 1)
  const oldDetail = core.getHistoryDetail({ origin: 'live', id: c1.id })!
  assert.deepEqual(oldDetail.output.text, { provided: true, value: c1.content })
  const activity = core.listActivity()
  assert.ok(activity.some((event) => event.action === 'returned' && event.reason === '卖点不够具体' && event.candidateId === c1.id))
  assert.ok(activity.some((event) => event.action === 'adopted' && event.candidateId === c2.id && event.versionId === 'ver-1'))
})

test('只读历史详情：输入、授权资料、输出与 Skill 缺失标未提供，示例配置未执行', () => {
  const { core, versions } = makeCore()
  mustOk(core.loadHistory({ origin: 'demo', records: [
    {
      id: 'demo-full', title: '青杯示例', createdAt: NOW - 500,
      input: { prompt: '为青杯写一句短文案', materials: [
        { name: '青杯手册', version: 'V1', excerpt: '杯盖可拆洗', authorized: true },
        { name: '内部定价', version: 'V9', excerpt: '不可见', authorized: false },
      ] },
      output: { text: '青杯，杯盖拆洗更方便。' },
      skill: { name: '文案生成', version: '1.0.0', exampleConfig: { tone: '简洁', maxChars: 20 } },
    },
    { id: 'demo-bare', title: '空记录' },
  ] }))
  const full = core.getHistoryDetail({ origin: 'demo', id: 'demo-full' })!
  assert.equal(full.originLabel, '示例'); assert.deepEqual(full.badge, { text: '示例', tone: 'info', color: 'blue' })
  assert.equal(full.readOnly, true); assert.equal(full.replay, true); assert.equal(full.verification, 'unverified')
  assert.deepEqual(full.input.prompt, { provided: true, value: '为青杯写一句短文案' })
  if (!full.input.materials.provided) assert.fail('authorized material should be present')
  assert.equal(full.input.materials.value.length, 1); assert.equal(full.input.materials.value[0].name, '青杯手册')
  assert.deepEqual(full.input.materials.value[0].version, { provided: true, value: 'V1' })
  assert.deepEqual(full.input.materials.value[0].excerpt, { provided: true, value: '杯盖可拆洗' })
  assert.deepEqual(full.output.text, { provided: true, value: '青杯，杯盖拆洗更方便。' }); assert.equal(full.output.missingReason, null)
  if (!full.skill.provided) assert.fail('skill should be present')
  assert.deepEqual(full.skill.value.name, { provided: true, value: '文案生成' })
  assert.deepEqual(full.skill.value.version, { provided: true, value: '1.0.0' })
  assert.deepEqual(full.skill.value.evidence, { kind: 'example_config', label: '示例配置，未执行', executed: false, config: { tone: '简洁', maxChars: 20 } })

  const bare = core.getHistoryDetail({ origin: 'demo', id: 'demo-bare' })!
  assert.deepEqual(bare.input.prompt, { provided: false, label: '未提供', reason: '未提供输入提示词' })
  assert.equal(bare.input.materials.provided, false); assert.equal(bare.output.text.provided, false)
  assert.equal(bare.output.missingReason, '未提供输出正文'); assert.equal(bare.skill.provided, false); assert.equal(bare.createdAt.provided, false)

  mustOk(core.loadHistory({ origin: 'external', records: [
    {
      id: 'ext-missing', title: '回放缺正文',
      input: { materials: [{ name: '仅授权资料', version: '', excerpt: '' }] },
      output: { missingReason: '源会话已归档，正文未保存' }, skill: { name: '文案生成' },
    },
    { id: 'ext-example', title: '回放示例配置', output: { text: '历史输出' }, skill: { name: '文案生成', version: '0.9.0', exampleConfig: { tone: '历史' } } },
  ] }))
  const ext = core.getHistoryDetail({ origin: 'external', id: 'ext-missing' })!
  assert.deepEqual(ext.badge, { text: '历史回放', tone: 'info', color: 'blue' }); assert.equal(ext.verification, 'unverified')
  assert.equal(ext.output.text.provided, false); assert.equal(ext.output.missingReason, '源会话已归档，正文未保存')
  if (!ext.input.materials.provided) assert.fail('material with missing fields should still be listed')
  assert.deepEqual(ext.input.materials.value[0].version, { provided: false, label: '未提供', reason: '未提供资料版本' })
  assert.deepEqual(ext.input.materials.value[0].excerpt, { provided: false, label: '未提供', reason: '未提供可见摘录' })
  if (!ext.skill.provided) assert.fail('skill name should be present')
  assert.equal(ext.skill.value.version.provided, false); assert.equal(ext.skill.value.evidence.kind, 'none')
  if (ext.skill.value.evidence.kind === 'none') assert.equal(ext.skill.value.evidence.label, '未提供')
  const extExample = core.getHistoryDetail({ origin: 'external', id: 'ext-example' })!
  if (!extExample.skill.provided) assert.fail('external example skill should be present')
  assert.deepEqual(extExample.skill.value.evidence, { kind: 'example_config', label: '示例配置，未执行', executed: false, config: { tone: '历史' } })

  mustOk(core.loadHistory({ origin: 'live', records: [
    { id: 'live-claim', title: '自报已核验', verified: true, output: { text: '仅有文字' }, skill: { name: '文案生成', version: '1.0.0', exampleConfig: { tone: '假执行' } } },
  ] }))
  const live = core.getHistoryDetail({ origin: 'live', id: 'live-claim' })!
  assert.equal(live.verification, 'unverified')
  if (!live.skill.provided) assert.fail('skill name should be present')
  assert.equal(live.skill.value.evidence.kind, 'none')
  if (live.skill.value.evidence.kind === 'none') assert.equal(live.skill.value.evidence.reason, '未提供真实 Skill 调用证据')

  mustOk(core.loadHistory({ origin: 'demo', records: [
    { id: 'demo-unauthorized', title: '全部未授权', input: { materials: [{ name: '秘密', version: 'V1', excerpt: '不可见', authorized: false }] } },
  ] }))
  assert.equal(core.getHistoryDetail({ origin: 'demo', id: 'demo-unauthorized' })!.input.materials.provided, false)
  assert.equal(versions.state.saveCalls.length, 0)
})

test('容量上限不静默挤掉唯一证据；历史与通知分页不改变版本总数', async () => {
  const demoCore = makeCore({ maxHistoryPerOrigin: 2 })
  assert.equal(mustOk(demoCore.core.loadHistory({ origin: 'demo', records: [{ id: 'd1', title: 'D1' }, { id: 'd2', title: 'D2' }] })).total, 2)
  assert.equal(mustFail(demoCore.core.loadHistory({ origin: 'demo', records: [{ id: 'd3', title: 'D3' }] })).code, 'HISTORY_CAPACITY_EXCEEDED')
  assert.deepEqual(demoCore.core.listHistory({ origin: 'demo' }).items.map((item) => item.id).sort(), ['d1', 'd2'])
  assert.equal(demoCore.core.getHistoryDetail({ origin: 'demo', id: 'd3' }), null)
  assert.ok(demoCore.core.getHistoryDetail({ origin: 'demo', id: 'd1' }))
  assert.equal(mustOk(demoCore.core.loadHistory({ origin: 'demo', records: [{ id: 'd1', title: 'D1 更新' }] })).updated, 1)
  assert.equal(demoCore.core.listHistory({ origin: 'demo' }).total, 2)

  const candidateCore = makeCore({ maxCandidates: 2 })
  const first = mustOk(await ingest(candidateCore.core, attempt({ attemptId: 'att-1', answerSeq: 20 }))).candidate
  const second = mustOk(await ingest(candidateCore.core, attempt({ attemptId: 'att-2', answerSeq: 21 }))).candidate
  assert.equal(mustFail(await ingest(candidateCore.core, attempt({ attemptId: 'att-3', answerSeq: 22 }))).code, 'HISTORY_CAPACITY_EXCEEDED')
  assert.deepEqual(candidateCore.core.listCandidates().map((item) => item.id).sort(), [first.id, second.id].sort())
  assert.equal(candidateCore.versions.state.saveCalls.length, 0)

  const paging = makeCore()
  mustOk(paging.core.loadHistory({ origin: 'live', records: [
    { id: 'l1', title: 'L1', createdAt: 1 }, { id: 'l2', title: 'L2', createdAt: 2 }, { id: 'l3', title: 'L3', createdAt: 3 },
  ] }))
  const page1 = paging.core.listHistory({ origin: 'live', limit: 1, offset: 0 })
  assert.equal(page1.total, 3); assert.equal(page1.items.length, 1); assert.equal(page1.truncated, true); assert.equal(page1.items[0].id, 'l3')
  const page2 = paging.core.listHistory({ origin: 'live', limit: 1, offset: 1 })
  assert.equal(page2.total, 3); assert.equal(page2.items[0].id, 'l2'); assert.equal(page2.truncated, true)
  const page3 = paging.core.listHistory({ origin: 'live', limit: 1, offset: 2 })
  assert.equal(page3.total, 3); assert.equal(page3.truncated, false); assert.equal(paging.versions.state.saveCalls.length, 0)

  const adopted = mustOk(await ingest(paging.core, attempt({ attemptId: 'att-page' }))).candidate
  mustOk(await paging.core.adoptCandidate({ origin: 'live', candidateId: adopted.id, expectedRevision: 0, mutationId: 'adopt-page' }))
  const saves = paging.versions.state.saveCalls.length, versionCount = paging.versions.state.records.length
  for (let offset = 0; offset < 3; offset += 1) {
    paging.core.listUnread({ limit: 1, offset }); paging.core.listReviewQueue({ limit: 1, offset }); paging.core.listCandidates()
  }
  assert.equal(paging.versions.state.saveCalls.length, saves); assert.equal(paging.versions.state.records.length, versionCount)
})

test('切回正式清空回放选中；回放选择不触发写入', () => {
  const { versions } = makeCore()
  const viewport = createHistoryViewport()
  assert.equal(viewport.state.origin, 'live'); assert.equal(viewport.state.originLabel, '正式'); assert.equal(viewport.state.replaySelection, null)
  assert.equal(mustFail(viewport.selectReplay({ origin: 'demo', id: 'demo-1' })).code, 'REPLAY_ORIGIN_MISMATCH')
  viewport.switchOrigin('demo')
  assert.equal(mustFail(viewport.selectReplay({ origin: 'external', id: 'ext-1' })).code, 'REPLAY_ORIGIN_MISMATCH')
  const selected = viewport.selectReplay({ origin: 'demo', id: 'demo-1' })
  if (!selected.ok) assert.fail(selected.message)
  assert.deepEqual(selected.state.replaySelection, { origin: 'demo', id: 'demo-1' })
  viewport.switchOrigin('external')
  assert.equal(viewport.state.replaySelection, null)
  assert.equal(viewport.selectReplay({ origin: 'external', id: 'ext-1' }).ok, true)
  viewport.switchOrigin('live')
  assert.equal(viewport.state.origin, 'live'); assert.equal(viewport.state.replaySelection, null)
  assert.throws(() => viewport.switchOrigin('unknown'), /来源/)
  assert.equal(versions.state.saveCalls.length, 0)
})
