import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createStudioBatchHandler } from '../../../plugins/workbench-business/src/studio-batch.js'
import { studioSkillBuild } from '../../../scripts/studio-skills.mjs'

const PREVIEW = '/local/v1/stage3/batch/preview'
const CONFIRM = '/local/v1/stage3/batch/confirm'
const STATUS = '/local/v1/stage3/batch/status'
const SIGNAL = new AbortController().signal

function fakeHost(overrides = {}) {
  const definitions = studioSkillBuild()
  const actualSkills = new Map(definitions.map((definition) => [definition.name, { ...definition, provider: 'runtime' }]))
  const state = {
    calls: { createSession: 0, createTask: 0, startActivation: 0, updateTask: 0, selectModel: 0, events: 0 },
    roots: new Map(),
    children: new Map(),
    prompts: [],
    defaultSelection: null,
    maxDepth: 1,
    maxActive: 8,
    capacity: { running: 0, limit: 8 },
    seq: 0,
    ...overrides,
  }
  let newRootCounter = 0
  const makeRoot = (id, preset, model = null, enabled = true) => {
    const root = {
      id,
      preset,
      status: 'idle',
      model,
      enabled,
      tasks: [],
      children: [],
      messages: [],
      session: { deriveMessages: () => state.messagesByRoot?.get(id) ?? [] },
    }
    root.modelGate = { current: () => root.model }
    return root
  }
  const initial = makeRoot('root-1', 'no996-team-lead', { provider: 'test-provider', model: 'test-model' })
  state.roots.set(initial.id, initial)
  state.stateKey = 'root-1'
  const currentRoot = (id) => state.roots.get(id)
  const taskView = (root, task) => ({
    ...task,
    ready: task.status === 'pending' && task.blockedBy.every((id) => root.tasks.find((item) => item.id === id)?.status === 'completed'),
  })

  const sessions = {
    async projections({ sessionId }) {
      if (state.projectionsFailure) throw Error('projection failure')
      const root = currentRoot(sessionId)
      if (root) {
        return {
          kind: 'sequenced',
          values: {
            agentPreset: state.forceRootPreset ?? root.preset,
            agentTeam: { enabled: root.enabled, tasks: root.tasks.map((task) => taskView(root, task)) },
            subagentCatalog: root.children.map((child) => ({ id: child.id, name: child.name, mode: 'continuable' })),
          },
        }
      }
      const child = state.children.get(sessionId)
      if (child) {
        return {
          kind: 'sequenced',
          values: {
            agentPreset: state.forceChildPreset ?? child.preset,
            modelSelection: { lastUsed: child.model },
            agentTeam: { enabled: true, tasks: [] },
            subagentCatalog: [],
          },
        }
      }
      throw Error('not-found')
    },
    async resolveAgent(sessionId) {
      const root = currentRoot(sessionId)
      if (!root) return { agent: null }
      return { agent: { id: root.id, status: root.status, session: root.session, model: root.modelGate } }
    },
    async create(request) {
      state.calls.createSession += 1
      if (state.createSessionFailure) throw Error('create failed')
      const id = `new-root-${++newRootCounter}`
      const created = makeRoot(id, request.agentPreset, state.newRootDefaultModel ?? null, false)
      state.roots.set(id, created)
      return { sessionId: id, agentPreset: request.agentPreset }
    },
    async selectModel({ sessionId, provider, model }) {
      state.calls.selectModel += 1
      const root = currentRoot(sessionId)
      if (!root) throw Error('not-found')
      if (state.selectModelFailure) throw Error('model rejected')
      root.model = { provider, model }
    },
    async events(request) {
      state.calls.events += 1
      if (state.eventsError) throw Error(state.eventsError)
      const childId = request.address.childSessionId
      return state.eventsByChild?.get(childId) ?? { records: [], hasMore: false, cursor: 0 }
    },
  }
  const agents = {
    getProvider: (name) => (name === 'spawn' ? { continuable: true } : undefined),
    rootOf: (agent) => agent,
    listDescendants: async (rootId) => (currentRoot(rootId)?.children ?? []).map((child) => ({ id: child.id })),
    capacityOf: (parent) => state.capacityFor?.get(parent.id) ?? state.capacity,
    resolveMaxDepth: () => state.maxDepth,
    get maxActiveSubagents() { return state.maxActive },
    async startActivation(spec) {
      state.calls.startActivation += 1
      if (state.failActivationOn === state.calls.startActivation) throw Error('activation failed')
      const childId = `child-${state.children.size + 1}`
      const child = {
        id: childId,
        name: spec.name,
        preset: spec.agentPreset,
        model: state.childModel === undefined ? { provider: 'test-provider', model: 'test-model' } : state.childModel,
        parentId: spec.parent.id,
      }
      state.children.set(childId, child)
      currentRoot(spec.parent.id).children.push(child)
      state.prompts.push({ childId, prompt: spec.prompt?.[0]?.text ?? '', spec })
      return { childId, result: Promise.resolve({ ok: true }) }
    },
  }
  const teams = {
    isEnabled: (parent) => currentRoot(parent.id).enabled,
    async setEnabled(parent, enabled) {
      if (state.setEnabledFailure) throw Error('enable failed')
      currentRoot(parent.id).enabled = enabled
    },
    listTasks: (parent) => currentRoot(parent.id).tasks.map((task) => taskView(currentRoot(parent.id), task)),
    getTask(parent, id) {
      const root = currentRoot(parent.id)
      const task = root.tasks.find((item) => item.id === id)
      return task ? taskView(root, task) : undefined
    },
    async createTask(parent, input) {
      const root = currentRoot(parent.id)
      state.calls.createTask += 1
      if (state.failCreateTaskOn === state.calls.createTask) throw Error('create task failed')
      for (const dep of input.blockedBy) if (!root.tasks.some((task) => task.id === dep)) throw Error('unknown task')
      const task = {
        id: `task-${root.tasks.length + 1}`,
        subject: input.subject,
        description: input.description,
        blockedBy: [...input.blockedBy],
        status: 'pending',
        revision: 1,
      }
      root.tasks.push(task)
      return taskView(root, task)
    },
    async updateTask(parent, input) {
      const root = currentRoot(parent.id)
      state.calls.updateTask += 1
      const task = root.tasks.find((item) => item.id === input.taskId)
      if (!task || task.revision !== input.expectedRevision) {
        throw Object.assign(Error('stale'), { code: 'TEAM_TASK_STALE_REVISION' })
      }
      const view = taskView(root, task)
      if (input.action === 'reassign') {
        if (!view.ready || task.ownerId) throw Error('not ready')
        task.ownerId = input.owner
        task.status = 'in_progress'
        task.revision += 1
      } else if (input.action === 'complete') {
        task.status = 'completed'
        task.revision += 1
      } else throw Error('unknown action')
      return taskView(root, task)
    },
  }
  const skills = {
    async get(name) {
      if (state.skillLookupFailure) return undefined
      const skill = actualSkills.get(name)
      if (!skill) return undefined
      if (state.skillTamper === 'hash') return { ...skill, content: skill.content + '\n篡改' }
      if (state.skillTamper === 'version') return { ...skill, metadata: { ...skill.metadata, version: '9.9.9' } }
      return skill
    },
  }
  const values = new Map([
    ['sessionController', sessions],
    ['agentTeams', teams],
    ['subagents', agents],
    ['skills', skills],
    ['agentPresets', { async list() {
      return ['no996-team-lead', 'no996-text', 'no996-image', 'no996-review'].map((id) => ({ id }))
    } }],
    ['agentDefaultModel', { currentSelection: () => state.defaultSelection }],
  ])
  return { ctx: { get: (name) => values.get(name) }, state, sessions, teams, agents, skills }
}

const rows = [
  { rowId: 'angles', actionId: 'xiaohongshu:angles', input: { topic: '通勤杯清洁收纳' } },
  {
    rowId: 'audit', actionId: 'copy:review', dependsOn: ['angles'],
    input: { targetText: '杯盖可以拆下来清洗，保持日常饮水卫生。' },
  },
]

function call(handler, path, body) {
  return handler({ method: 'POST', path, body }, SIGNAL)
}

async function setup(t, overrides = {}) {
  const rootDir = await mkdtemp(join(tmpdir(), 'no996-batch-service-'))
  t.after(() => rm(rootDir, { recursive: true, force: true }))
  const host = fakeHost(overrides)
  const handler = createStudioBatchHandler(host.ctx, { rootDir, now: () => 1_800_000_000_000 })
  return { rootDir, host, handler }
}

async function previewAndConfirm(handler, overrides = {}) {
  const inputRows = overrides.rows ?? rows
  const leadSessionId = overrides.leadSessionId ?? 'root-1'
  const preview = await call(handler, PREVIEW, { rows: inputRows, leadSessionId })
  assert.equal(preview.status, 200, JSON.stringify(preview.body))
  assert.equal(preview.body.data.valid, true, JSON.stringify(preview.body.data))
  const body = {
    rows: inputRows,
    leadSessionId,
    clientMutationId: `mut-${Math.random().toString(16).slice(2)}`,
    planDigest: preview.body.data.planDigest,
    ...overrides,
  }
  return { preview: preview.body.data, body, confirm: await call(handler, CONFIRM, body) }
}

test('preview is read-only, confirm creates one board with mixed presets/dependency and replay is idempotent', async (t) => {
  const { host, handler } = await setup(t)
  const preview = await call(handler, PREVIEW, { rows, leadSessionId: 'root-1' })
  assert.equal(preview.status, 200)
  assert.equal(preview.body.data.valid, true, JSON.stringify(preview.body.data.issues))
  assert.deepEqual(preview.body.data.rows.map((row) => row.resolvedPresetId), ['no996-text', 'no996-review'])
  assert.deepEqual(preview.body.data.rows.map((row) => row.skill.name), ['no996-studio-xiaohongshu-angles', 'no996-studio-review-draft'])
  assert.equal(host.state.calls.createSession, 0)
  assert.equal(host.state.calls.createTask, 0)
  assert.equal(host.state.calls.startActivation, 0)
  assert.equal(host.state.calls.updateTask, 0)
  assert.equal(host.state.calls.events, 0)

  const body = {
    rows,
    leadSessionId: 'root-1',
    clientMutationId: 'mut-1',
    planDigest: preview.body.data.planDigest,
  }
  const confirmed = await call(handler, CONFIRM, body)
  assert.equal(confirmed.status, 200, JSON.stringify(confirmed.body))
  const receipt = confirmed.body.data
  assert.equal(receipt.status, 'accepted')
  assert.equal(receipt.leadCreated, false)
  assert.equal(receipt.rootSessionId, 'root-1')
  assert.equal(host.state.calls.createTask, 2)
  assert.equal(host.state.calls.startActivation, 2)
  const root = host.state.roots.get('root-1')
  assert.equal(root.tasks.length, 2)
  assert.deepEqual(root.tasks.map((task) => task.id), receipt.rows.map((row) => row.taskId))
  assert.deepEqual(root.tasks[1].blockedBy, [root.tasks[0].id])
  assert.equal(root.tasks[0].status, 'in_progress')
  assert.equal(root.tasks[0].ownerId, receipt.rows[0].memberId)
  assert.equal(root.tasks[1].status, 'pending', 'downstream must await official dependency handoff')
  assert.equal(root.children.length, 2)
  assert.deepEqual(root.children.map((child) => child.preset), ['no996-review', 'no996-text'], 'reverse registration order')
  // Each child prompt names only its own pinned Skill and instructions, never a body.
  for (const [index, prompt] of host.state.prompts.entries()) {
    const row = receipt.rows.find((item) => item.memberId === prompt.childId)
    const action = preview.body.data.rows.find((item) => item.rowId === row.rowId)
    assert.match(prompt.prompt, new RegExp(JSON.stringify(action.skill.name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
    assert.doesNotMatch(prompt.prompt, /<skill_instructions>/)
    assert.doesNotMatch(prompt.prompt, /Skill 正文正文/)
  }
  // Same mutation + same plan returns identical receipt without new writes.
  const replay = await call(handler, CONFIRM, body)
  assert.deepEqual(replay, confirmed)
  assert.equal(host.state.calls.createTask, 2)
  assert.equal(host.state.calls.startActivation, 2)
  // Different mutation on now-occupied lead is rejected before any write.
  const secondPreview = await call(handler, PREVIEW, { rows, leadSessionId: 'root-1' })
  assert.equal(secondPreview.body.data.valid, false)
  assert.ok(secondPreview.body.data.issues.some((issue) => issue.code === 'LEAD_OCCUPIED'))
  const secondConfirm = await call(handler, CONFIRM, {
    rows, leadSessionId: 'root-1', clientMutationId: 'mut-2', planDigest: secondPreview.body.data.planDigest,
  })
  assert.equal(secondConfirm.status, 409)
  assert.equal(secondConfirm.body.error.code, 'BATCH_PLAN_BLOCKED')
  assert.equal(host.state.calls.createTask, 2)
  assert.equal(host.state.calls.startActivation, 2)
  // Same mutation with a different plan is a request conflict.
  const mutatedRows = rows.map((row) => row.rowId === 'audit' ? { ...row, instruction: '只核对事实' } : row)
  const mutatedPreview = await call(handler, PREVIEW, { rows: mutatedRows, leadSessionId: 'root-1' })
  const conflicting = await call(handler, CONFIRM, { ...body, rows: mutatedRows, planDigest: mutatedPreview.body.data.planDigest })
  assert.equal(conflicting.status, 409)
  assert.equal(conflicting.body.error.code, 'REQUEST_CONFLICT')
})

test('preview blocks empty, local, blocked, missing-skill, version-mismatch and capacity/depth shortages without writes', async (t) => {
  for (const [row, code] of [
    [{ rowId: 'x', actionId: 'copy:save', input: {} }, 'ACTION_NOT_AI'],
    [{ rowId: 'x', actionId: 'product-images:generate', input: {} }, 'ACTION_BLOCKED'],
    [{ rowId: 'x', actionId: 'copy:generate', input: { topic: '通勤杯', presetId: 'no996-review' } }, 'INPUT_INVALID'],
  ]) {
    const { host, handler } = await setup(t)
    const checked = await call(handler, PREVIEW, { rows: [row], leadSessionId: 'root-1' })
    assert.equal(checked.status, 200)
    assert.equal(checked.body.data.valid, false)
    assert.ok(checked.body.data.issues.some((issue) => issue.code === code), `${code}: ${JSON.stringify(checked.body.data.issues)}`)
    assert.equal(host.state.calls.createTask + host.state.calls.startActivation + host.state.calls.createSession, 0)
  }
  for (const overrides of [
    { skillLookupFailure: true },
    { skillTamper: 'hash' },
    { skillTamper: 'version' },
    { maxActive: 1 },
    { maxDepth: 0 },
    { maxActive: 8, capacity: { running: 8, limit: 8 } },
  ]) {
    const { host, handler } = await setup(t, overrides)
    const request = overrides.maxActive === 1 ? { rows } : { rows, leadSessionId: 'root-1' }
    const p = await call(handler, PREVIEW, request)
    assert.equal(p.body.data.valid, false, JSON.stringify(overrides))
    const expected = overrides.skillLookupFailure ? 'SKILL_NOT_REGISTERED'
      : overrides.skillTamper ? 'SKILL_VERSION_MISMATCH'
      : overrides.maxDepth === 0 ? 'DEPTH_INSUFFICIENT' : 'CAPACITY_INSUFFICIENT'
    assert.ok(p.body.data.issues.some((issue) => issue.code === expected), `${expected}: ${JSON.stringify(p.body.data.issues)}`)
    const c = await call(handler, CONFIRM, { ...request, clientMutationId: 'mut', planDigest: 'a'.repeat(64) })
    assert.equal(c.status, 409)
    assert.equal(host.state.calls.createTask + host.state.calls.startActivation + host.state.calls.createSession, 0)
  }
})

test('disabling the team after preview blocks confirmation before any work starts', async (t) => {
  const { host, handler } = await setup(t)
  const input = { rows, leadSessionId: 'root-1' }
  const preview = await call(handler, PREVIEW, input)
  assert.equal(preview.body.data.valid, true)
  host.state.roots.get('root-1').enabled = false
  const blocked = await call(handler, PREVIEW, input)
  assert.equal(blocked.body.data.valid, false)
  assert.ok(blocked.body.data.issues.some(issue => issue.code === 'TEAM_DISABLED'))
  const confirm = await call(handler, CONFIRM, { ...input, clientMutationId: 'disabled', planDigest: preview.body.data.planDigest })
  assert.equal(confirm.status, 409)
  assert.equal(host.state.calls.createTask + host.state.calls.startActivation + host.state.calls.createSession, 0)
})

test('non-lead or occupied root is rejected before session/task/member writes', async (t) => {
  for (const [overrides, code] of [
    [{ forceRootPreset: 'no996-text' }, 'LEAD_INVALID'],
    [{ capacity: { running: 8, limit: 8 } }, 'CAPACITY_INSUFFICIENT'],
  ]) {
    const { host, handler } = await setup(t, overrides)
    const p = await call(handler, PREVIEW, { rows: rows.slice(0, 1), leadSessionId: 'root-1' })
    assert.equal(p.body.data.valid, false)
    assert.ok(p.body.data.issues.some((issue) => issue.code === code), JSON.stringify(p.body.data.issues))
    assert.equal(host.state.calls.createTask + host.state.calls.startActivation + host.state.calls.createSession, 0)
  }
  const { host, handler } = await setup(t)
  host.state.roots.get('root-1').messages = [{ text: '已有消息' }]
  // fake root session reads state dynamically via messagesByRoot
  host.state.messagesByRoot = new Map([['root-1', [{ text: '已有消息' }]]])
  const p = await call(handler, PREVIEW, { rows: rows.slice(0, 1), leadSessionId: 'root-1' })
  assert.equal(p.body.data.valid, false)
  assert.ok(p.body.data.issues.some((issue) => issue.code === 'LEAD_OCCUPIED'))
  assert.equal(host.state.calls.createTask, 0)
})

test('mid-confirm failure is ambiguous, persisted, never retried and new mutation cannot reuse occupied root', async (t) => {
  const { host, handler, rootDir } = await setup(t, { failCreateTaskOn: 2 })
  const preview = await call(handler, PREVIEW, { rows, leadSessionId: 'root-1' })
  assert.equal(preview.body.data.valid, true)
  const body = { rows, leadSessionId: 'root-1', clientMutationId: 'mut-ambiguous', planDigest: preview.body.data.planDigest }
  const first = await call(handler, CONFIRM, body)
  assert.equal(first.status, 409)
  assert.equal(first.body.error.code, 'BATCH_CONFIRM_AMBIGUOUS')
  assert.equal(first.body.error.receipt.status, 'ambiguous')
  assert.equal(first.body.error.receipt.rows.filter((row) => row.taskId).length, 1)
  assert.equal(host.state.calls.createTask, 2)
  // Re-open the ledger from disk in a fresh handler; the same confirmation is
  // still ambiguous and cannot create another task or member.
  const reopened = createStudioBatchHandler(host.ctx, { rootDir })
  const replay = await call(reopened, CONFIRM, body)
  assert.equal(replay.status, 409)
  assert.equal(replay.body.error.code, 'BATCH_CONFIRM_AMBIGUOUS')
  assert.equal(host.state.calls.createTask, 2)
  assert.equal(host.state.calls.startActivation, 0)
  const stored = JSON.parse(await readFile(join(rootDir, 'studio-batch', 'receipts.json'), 'utf8'))
  assert.equal(stored.version, 1)
  assert.equal(stored.receipts.length, 1)
  assert.equal(stored.receipts[0].status, 'ambiguous')
  const statusResponse = await call(reopened, STATUS, { clientMutationId: 'mut-ambiguous' })
  assert.equal(statusResponse.status, 200)
  assert.equal(statusResponse.body.data.rows.length, 2)
  assert.equal(statusResponse.body.data.receipt.status, 'ambiguous')
  assert.ok(statusResponse.body.data.rows.some((row) => row.status === 'failed'))
  // A new mutation finds the root occupied (official task exists) and writes nothing.
  const preview2 = await call(reopened, PREVIEW, { rows, leadSessionId: 'root-1' })
  assert.equal(preview2.body.data.valid, false)
  const other = await call(reopened, CONFIRM, {
    rows, leadSessionId: 'root-1', clientMutationId: 'mut-new', planDigest: preview2.body.data.planDigest,
  })
  assert.equal(other.status, 409)
  assert.equal(host.state.calls.createTask, 2)
  assert.equal(host.state.calls.startActivation, 0)
})

test('new root confirm uses the official session service and default model; missing model is ambiguous without retry', async (t) => {
  const ok = await setup(t, { defaultSelection: { provider: 'test-provider', model: 'default-model' } })
  const preview = await call(ok.handler, PREVIEW, { rows: rows.slice(0, 1) })
  assert.equal(preview.body.data.valid, true, JSON.stringify(preview.body.data.issues))
  assert.equal(preview.body.data.lead.mode, 'new')
  const confirmed = await call(ok.handler, CONFIRM, { rows: rows.slice(0, 1), clientMutationId: 'new-ok', planDigest: preview.body.data.planDigest })
  assert.equal(confirmed.status, 200, JSON.stringify(confirmed.body))
  assert.equal(confirmed.body.data.leadCreated, true)
  const root = ok.host.state.roots.get(confirmed.body.data.rootSessionId)
  assert.equal(root.preset, 'no996-team-lead')
  assert.equal(root.enabled, true)
  assert.equal(ok.host.state.calls.createSession, 1)
  assert.equal(ok.host.state.calls.selectModel, 1)

  const noModel = await setup(t)
  const previewNoModel = await call(noModel.handler, PREVIEW, { rows: rows.slice(0, 1) })
  const body = { rows: rows.slice(0, 1), clientMutationId: 'new-no-model', planDigest: previewNoModel.body.data.planDigest }
  const failed = await call(noModel.handler, CONFIRM, body)
  assert.equal(failed.status, 409)
  assert.equal(failed.body.error.code, 'BATCH_CONFIRM_AMBIGUOUS')
  assert.match(failed.body.error.rootSessionId, /^new-root-/)
  assert.equal(noModel.host.state.calls.createSession, 1)
  const replay = await call(noModel.handler, CONFIRM, body)
  assert.equal(replay.status, 409)
  assert.equal(noModel.host.state.calls.createSession, 1, 'ambiguous mutation must not create another root')
})

function toolEvents({ skillCall, answer = '{"angles":["甲","乙","丙"]}', complete = true } = {}) {
  const events = [
    { seq: 1, type: 'turn/start' },
    { seq: 2, type: 'user/message', data: { source: { kind: 'user' }, content: [{ type: 'text', text: 'prompt' }] } },
  ]
  if (skillCall) {
    events.push(
      { seq: 3, type: 'tool/call', data: { callId: 'call-skill', name: 'skill', arguments: JSON.stringify({ name: skillCall }) } },
      { seq: 4, type: 'tool/result', data: { message: { toolCallId: 'call-skill', isError: false, content: [{ type: 'text', text: `<skill_content name="${skillCall}">\n${studioSkillBuild().find((item) => item.name === skillCall)?.content ?? ''}\n</skill_content>` }] } } },
    )
  }
  if (answer !== undefined) events.push({ seq: 6, type: 'assistant/message', data: { turn: 1, message: { source: { kind: 'model' }, content: [{ type: 'text', text: answer }] } } })
  events.push({ seq: 7, type: 'turn/end' })
  return { records: events.map((event) => ({ type: 'event', event })), hasMore: false, cursor: 7 }
}

test('status validates real child Skill tool/result evidence and normalizes candidates; failures never yield candidate', async (t) => {
  const ok = await setup(t)
  const confirmed = await previewAndConfirm(ok.handler)
  assert.equal(confirmed.confirm.status, 200)
  const receipt = confirmed.confirm.body.data
  const root = ok.host.state.roots.get('root-1')
  // Complete tasks and supply child projections/events for status validation.
  for (const task of root.tasks) { task.status = 'completed'; task.ownerId = receipt.rows.find((row) => row.taskId === task.id).memberId }
  ok.host.state.eventsByChild = new Map([
    [receipt.rows.find((row) => row.rowId === 'angles').memberId, toolEvents({ skillCall: 'no996-studio-xiaohongshu-angles' })],
    [receipt.rows.find((row) => row.rowId === 'audit').memberId, toolEvents({ skillCall: 'no996-studio-review-draft', answer: JSON.stringify({ verdict: 'pass', summary: '表达清楚，未夸大功效。', issues: [] }) })],
  ])
  const status = await call(ok.handler, STATUS, { clientMutationId: receipt.clientMutationId })
  assert.equal(status.status, 200, JSON.stringify(status.body))
  assert.deepEqual(status.body.data.rows.map((row) => row.status), ['candidate', 'candidate'], JSON.stringify(status.body.data.rows))
  for (const row of status.body.data.rows) {
    assert.equal(row.validation, 'passed')
    assert.equal(row.evidence.skill.name, row.skill.name)
    assert.equal(row.evidence.invocation.mode, 'tool')
    assert.equal(row.evidence.invocation.toolCallId, 'call-skill')
    assert.equal(row.evidence.invocation.sourceKind, 'tool/result')
    assert.equal(row.evidence.validation, 'passed')
    assert.equal(row.evidence.adoption, 'candidate')
    assert.ok(row.candidate.input && typeof row.candidate.input === 'object')
    assert.match(row.evidence.inputDigest, /^[a-f0-9]{64}$/)
    assert.match(row.evidence.outputDigest, /^[a-f0-9]{64}$/)
    assert.ok(row.candidate.items.length >= 1)
  }

  for (const [name, events, code, expectedStatus] of [
    ['no-skill-call', toolEvents({ skillCall: undefined }), 'SKILL_NOT_INVOKED', 'failed'],
    ['other-skill', toolEvents({ skillCall: 'no996-studio-copywriting' }), 'SKILL_INVOCATION_MISMATCH', 'failed'],
    ['invalid-output', toolEvents({ skillCall: 'no996-studio-xiaohongshu-angles', answer: '这里不是 JSON' }), 'INVALID_OUTPUT', 'failed'],
    ['pending-result', { records: [{ type: 'event', event: { seq: 1, type: 'turn/start' } }], hasMore: false, cursor: 1 }, 'RESULT_PENDING', 'pending'],
  ]) {
    const bad = await setup(t)
    const done = await previewAndConfirm(bad.handler)
    const badReceipt = done.confirm.body.data
    const badRoot = bad.host.state.roots.get('root-1')
    for (const task of badRoot.tasks) { task.status = 'completed'; task.ownerId = badReceipt.rows.find((row) => row.taskId === task.id).memberId }
    // Only test the first row by replacing its events; the second has a valid answer.
    bad.host.state.eventsByChild = new Map([
      [badReceipt.rows.find((row) => row.rowId === 'angles').memberId, events],
      [badReceipt.rows.find((row) => row.rowId === 'audit').memberId, toolEvents({ skillCall: 'no996-studio-review-draft', answer: JSON.stringify({ verdict: 'pass', summary: '表达清楚。', issues: [] }) })],
    ])
    const result = await call(bad.handler, STATUS, { clientMutationId: badReceipt.clientMutationId })
    assert.equal(result.status, 200)
    const row = result.body.data.rows.find((item) => item.rowId === 'angles')
    assert.equal(row.status, expectedStatus, `${name}: ${JSON.stringify(row)}`)
    assert.equal(row.validation, expectedStatus === 'failed' ? 'failed' : 'pending', name)
    assert.equal(row.error.code, code, `${name}: ${JSON.stringify(row.error)}`)
    assert.equal(row.candidate, undefined, name)
    assert.equal(row.evidence, undefined, name)
  }
})
