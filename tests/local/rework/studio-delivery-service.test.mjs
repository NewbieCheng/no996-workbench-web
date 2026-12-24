import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createStudioDeliveryService } from '../../../plugins/workbench-business/src/studio-delivery.js'
import { createStudioService } from '../../../server/panels/studio.ts'
import { STUDIO_SKILLS } from '../../../shared/studio-skill-manifest.ts'
import { studioSkillBuild } from '../../../scripts/studio-skills.mjs'

const skillName = 'no996-studio-product-selling-points'
const skill = studioSkillBuild().find((item) => item.name === skillName)
const skillContent = skill.content
const answer = '建议：通勤路上单手开杯，杯盖可拆洗\n原文：杯盖采用旋拧结构，可拆下单独清洗。\n建议：外层干区与湿区分开收纳\n原文：包身外侧设有独立干区收纳袋。'

function childEvents({ withSkill = true, resultText = `<skill_content name="${skillName}">\n${skillContent}\n</skill_content>`, error = false, ...options } = {}) {
  const answerText = Object.hasOwn(options, 'answerText') ? options.answerText : answer
  const calledSkill = options.skill ?? skillName
  const events = [
    { seq: 1, type: 'turn/start', data: {} },
    { seq: 2, type: 'user/message', data: { source: { kind: 'user' }, content: [{ type: 'text', text: '提炼新品卖点' }] } },
  ]
  if (withSkill) {
    events.push(
      { seq: 3, type: 'tool/call', data: { callId: 'call-skill', name: 'skill', arguments: JSON.stringify({ name: calledSkill }) } },
      { seq: 4, type: 'tool/result', data: { message: { toolCallId: 'call-skill', isError: error, content: [{ type: 'text', text: resultText }] } } },
    )
  }
  if (answerText !== undefined && answerText !== null) {
    events.push({ seq: 6, type: 'assistant/message', data: { turn: 1, message: { source: { kind: 'model' }, content: [{ type: 'text', text: answerText }] } } })
  }
  events.push({ seq: 7, type: 'turn/end', data: {} })
  return { records: events.map((event) => ({ type: 'event', event })), hasMore: false, cursor: 7 }
}

async function setup(t, opts = {}) {
  const rootDir = await mkdtemp(join(tmpdir(), 'no996-delivery-service-'))
  t.after(() => rm(rootDir, { recursive: true, force: true }))
  let now = 1_800_000_000_000
  const studioService = createStudioService({ rootDir })
  const state = {
    tasks: opts.tasks ?? [{ id: 'task-1', revision: 4, subject: '新品核心卖点提炼', status: 'completed', ownerId: 'child-1' }],
    childPreset: opts.childPreset ?? 'no996-text',
    events: opts.events ?? childEvents(opts.eventOptions ?? {}),
    calls: { events: 0, list: 0 },
  }
  const sessions = {
    async list() { state.calls.list += 1; return { items: [{ sessionId: 'root-1', running: false }] } },
    async projections({ sessionId }) {
      if (sessionId === 'root-1') return {
        kind: 'sequenced', values: {
          agentPreset: 'no996-team-lead',
          agentTeam: { enabled: true, tasks: structuredClone(state.tasks) },
          subagentCatalog: [{ id: 'child-1', name: '产品策划', mode: 'continuable' }],
        },
      }
      if (sessionId === 'child-1') return {
        kind: 'sequenced', values: {
          agentPreset: state.childPreset,
          modelSelection: { lastUsed: { provider: 'test-provider', model: 'test-model' } },
          agentTeam: { enabled: true, tasks: [] }, subagentCatalog: [],
        },
      }
      throw Error('not found')
    },
    async events() { state.calls.events += 1; return state.events },
  }
  const actual = new Map(studioSkillBuild().map((item) => [item.name, { ...item, provider: 'runtime' }]))
  const ctx = { get: (name) => name === 'sessionController' ? sessions : name === 'skills' ? { async get(id) { return actual.get(id) } } : undefined }
  const make = () => createStudioDeliveryService({ rootDir, studioService, ctx, now: () => now })
  const service = make()
  t.after(() => service.dispose())
  return { rootDir, studioService, service, make, state, tick: (ms = 1) => { now += ms } }
}

const statePath = '/local/v1/studio-deliveries/state'
const viewedPath = '/local/v1/studio-deliveries/viewed'
const adoptedPath = '/local/v1/studio-deliveries/adopted'
const call = (service, path, body, method = 'POST') => service.handle({ method, path, body }, new AbortController().signal)

test('completed native task with real Skill evidence saves one unread history candidate without touching draft', async (t) => {
  const s = await setup(t)
  const draft = await s.studioService.saveDraft({
    pageId: 'product-hub', projectId: null, draftId: 'product-hub:current', mutationId: 'm-draft',
    title: '人工产品稿', data: { productName: '通勤杯', sellingPoints: [{ id: 'manual', text: '用户手写卖点', evidence: '' }] },
  })
  const beforeDraft = structuredClone(draft.draft)
  const result = await call(s.service, statePath, {})
  assert.equal(result.status, 200, JSON.stringify(result.body))
  const data = result.body.data
  assert.equal(data.unreadByPage['product-hub'], 1)
  assert.equal(data.deliveries.length, 1)
  const delivery = data.deliveries[0]
  assert.equal(delivery.status, 'unread')
  assert.equal(delivery.pageId, 'product-hub')
  assert.equal(delivery.actionId, 'product-hub:generate')
  assert.equal(delivery.skillName, skillName)
  assert.equal(delivery.rootSessionId, 'root-1')
  assert.equal(delivery.memberId, 'child-1')
  assert.equal(delivery.memberName, '产品策划')
  assert.equal(delivery.taskId, 'task-1')
  assert.equal(delivery.seq, 6)
  assert.equal(delivery.content, undefined, 'notification state stays lightweight; full text lives in history')
  assert.match(delivery.historyId, /^sv-/)
  const snapshot = await s.studioService.snapshot({ pageId: 'product-hub', projectId: null })
  assert.deepEqual(snapshot.draft, beforeDraft, 'automatic candidate must not change current draft')
  assert.equal(snapshot.history.length, 1)
  const entry = snapshot.history[0]
  assert.equal(entry.id, delivery.historyId)
  assert.equal(entry.title, '新品核心卖点提炼')
  assert.equal(entry.source.delivery.id, delivery.id)
  assert.equal(entry.source.delivery.content, answer)
  assert.equal(entry.source.delivery.validation, 'evidence')
  assert.equal(entry.source.execution.presetId, 'no996-text')
  assert.equal(entry.source.execution.model.model, 'test-model')
  assert.equal(entry.source.batch, undefined)
})

test('state is idempotent; viewed and adopted persist across service restart; siblings remain unread', async (t) => {
  const s = await setup(t, { tasks: [
    { id: 'task-1', revision: 4, subject: '新品核心卖点提炼', status: 'completed', ownerId: 'child-1' },
    { id: 'task-2', revision: 2, subject: '另一轮卖点', status: 'pending', ownerId: 'child-1' },
  ] })
  const first = await call(s.service, statePath, {})
  assert.equal(first.body.data.deliveries.length, 1)
  const id = first.body.data.deliveries[0].id
  const again = await call(s.service, statePath, {})
  assert.equal(again.body.data.deliveries.length, 1)
  const snapshot = await s.studioService.snapshot({ pageId: 'product-hub', projectId: null })
  assert.equal(snapshot.history.length, 1, 'repeated polling must not append history')

  const viewed = await call(s.service, viewedPath, { id })
  assert.equal(viewed.status, 200)
  assert.equal(viewed.body.data.deliveries[0].status, 'viewed')
  assert.equal(viewed.body.data.unreadByPage['product-hub'], undefined)

  s.service.dispose()
  const restarted = s.make()
  t.after(() => restarted.dispose())
  const loaded = await call(restarted, statePath, {})
  assert.equal(loaded.body.data.deliveries[0].status, 'viewed')
  assert.equal(loaded.body.data.unreadByPage['product-hub'], undefined)
  assert.equal((await s.studioService.snapshot({ pageId: 'product-hub', projectId: null })).history.length, 1)

  const adopted = await call(restarted, adoptedPath, { id })
  assert.ok(adopted.body.data.deliveries[0].adoptedAt > 0)
  const bad = await call(restarted, viewedPath, {})
  assert.equal(bad.status, 400)
  const missing = await call(restarted, viewedPath, { id: 'not-there' })
  assert.equal(missing.status, 404)
})

test('incomplete tasks, failed Skill calls, missing Skill evidence and tampered instruction bodies never become unread', async (t) => {
  for (const [name, opts, expectedReason] of [
    ['pending task', { tasks: [{ id: 'task-1', status: 'in_progress', ownerId: 'child-1' }] }, null],
    ['failed skill', { eventOptions: { error: true } }, 'SKILL_INVOCATION_FAILED'],
    ['no skill', { eventOptions: { withSkill: false } }, null],
    ['wrong skill body', { eventOptions: { resultText: 'not the pinned Skill content' } }, 'SKILL_VERSION_MISMATCH'],
    ['no final answer', { eventOptions: { answerText: null } }, 'RESULT_PENDING'],
    ['empty final answer', { eventOptions: { answerText: '   ' } }, 'RESULT_EMPTY'],
    ['preset mismatch', { childPreset: 'no996-review' }, 'PRESET_MISMATCH'],
  ]) {
    const s = await setup(t, opts)
    const result = await call(s.service, statePath, {})
    assert.equal(result.status, 200, name)
    assert.equal(result.body.data.deliveries.length, 0, name)
    const snapshot = await s.studioService.snapshot({ pageId: 'product-hub', projectId: null })
    assert.equal(snapshot.history.length, 0, name)
    if (expectedReason) assert.ok(result.body.data.pending.some((item) => item.reason === expectedReason), `${name}: ${JSON.stringify(result.body.data.pending)}`)
    s.service.dispose()
  }
})

test('structured persona intro delivery keeps full delivered text as a persona candidate', async (t) => {
  const personaSkill = 'no996-studio-persona-intro'
  const def = studioSkillBuild().find((item) => item.name === personaSkill)
  const body = JSON.stringify({
    '所属行业': '日用消费品',
    '职业身份': '通勤收纳博主',
    '核心产品/服务': '通勤收纳好物分享',
    '业务特色': '只讲能验证的收纳用法',
    '年龄段': '25-35岁',
    '客户单次消费水平': '100-300元',
    '地域': '一线城市通勤人群',
    '职业特征': '上班族',
    '现状': '通勤包杂乱',
    '困扰': '东西找不到',
    '需求': '快速收纳',
    '障碍': '包内空间有限',
  })
  const events = childEvents({
    skill: personaSkill,
    resultText: `<skill_content name="${personaSkill}">\n${def.content}\n</skill_content>`,
    resultText: `<skill_content name="${personaSkill}">\n${def.content}\n</skill_content>`,
    answerText: body,
  })
  const s = await setup(t, { tasks: [{ id: 'p-1', subject: '一句话生成人设', status: 'completed', revision: 3, ownerId: 'child-1' }], events })
  const result = await call(s.service, statePath, {})
  assert.equal(result.body.data.deliveries.length, 1, JSON.stringify(result.body.data))
  const delivery = result.body.data.deliveries[0]
  assert.equal(delivery.pageId, 'persona')
  assert.equal(delivery.content, undefined)
  const snapshot = await s.studioService.snapshot({ pageId: 'persona', projectId: null })
  assert.equal(snapshot.draft, null)
  assert.equal(snapshot.history.length, 1)
  const entry = snapshot.history[0]
  assert.equal(entry.source.delivery.content, body)
  assert.ok(Array.isArray(entry.data.candidates))
  assert.equal(entry.data.candidates.length, 1)
  assert.equal(entry.data.candidates[0].text, body)
})

test('method and body boundaries reject malformed or mutating notification requests', async (t) => {
  const s = await setup(t)
  assert.equal((await call(s.service, statePath, {}, 'GET')).status, 405)
  assert.equal((await call(s.service, statePath, { unexpected: true })).status, 400)
  assert.equal((await call(s.service, '/local/v1/studio-deliveries/unknown', {})), null)
})
