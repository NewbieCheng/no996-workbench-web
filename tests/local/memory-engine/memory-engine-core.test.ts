import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import * as BC from '../../../shared/brain-contract.ts'
import * as MC from '../../../shared/memory-engine-contract.ts'
import { BrainError, createBrainService } from '../../../server/brain/index.ts'
import type { BrainService } from '../../../server/brain/index.ts'
import { createMemoryEngine, detectWritingPreference, memoryEnginePaths } from '../../../server/memory-engine/index.ts'
import type { MemoryEngine } from '../../../server/memory-engine/index.ts'

const PERSONA_LIN = 'persona_lin'
const PERSONA_OTHER = 'persona_other'
const CHANNEL_MOMENTS = 'moments'
const CHANNEL_WECHAT = 'wechat-article'

const uuid = () => randomUUID()

function scopeFor(personaId: string | null, channel: string | null): MC.MemoryScope {
  return { projectId: null, personaId, productId: null, channel }
}

async function writeHeartbeat(root: string, heartbeatAt = new Date()): Promise<void> {
  const paths = memoryEnginePaths(root)
  await mkdir(paths.dir, { recursive: true })
  const iso = heartbeatAt.toISOString()
  await writeFile(
    join(paths.dir, 'plugin-status.json'),
    `${JSON.stringify({
      id: 'no996-memory-engine',
    adapter: 'no996-workbench-memory',
      version: '0.1.0',
      pid: process.pid,
      loadedAt: iso,
      heartbeatAt: iso,
    })}\n`,
    'utf8',
  )
}

interface Fixture {
  root: string
  brain: BrainService
  engine: MemoryEngine
}

async function setup(t: { after: (fn: () => unknown) => void }): Promise<Fixture> {
  const root = await mkdtemp(join(tmpdir(), 'no996-memory-engine-test-'))
  const brain = createBrainService({ rootDir: root, principalId: 'local-owner' })
  await writeHeartbeat(root)
  const engine = createMemoryEngine({ rootDir: root, brain })
  t.after(async () => {
    engine.close()
    await rm(root, { recursive: true, force: true })
  })
  return { root, brain, engine }
}

async function expectBrainError(promise: Promise<unknown>, code: string, status?: number): Promise<BrainError> {
  let caught: BrainError | null = null
  await assert.rejects(promise, (error: unknown) => {
    assert.ok(error instanceof BrainError, `expected BrainError, got ${String(error)}`)
    assert.equal(error.code, code)
    if (status !== undefined) assert.equal(error.status, status)
    caught = error as BrainError
    return true
  })
  return caught as unknown as BrainError
}

async function bind(
  engine: MemoryEngine,
  conversationId: string,
  personaId: string | null,
  channel: string | null,
  expectedRevision?: number,
): Promise<void> {
  await engine.setBinding({
    conversationId,
    scope: scopeFor(personaId, channel),
    ...(expectedRevision === undefined ? {} : { expectedRevision }),
  })
}

async function saveRule(
  brain: BrainService,
  input: { title: string; body: string; personaId?: string; channel?: string; privacy?: BC.BrainPrivacy },
): Promise<BC.BrainDocument> {
  const bindings: BC.BrainBindings = {}
  if (input.personaId !== undefined) bindings.personaId = input.personaId
  if (input.channel !== undefined) bindings.channel = input.channel
  const saved = await brain.saveDocument({
    title: input.title,
    body: input.body,
    type: 'rule',
    scope: 'workspace',
    bindings,
    privacy: input.privacy ?? 'internal',
    tags: ['test-rule'],
  })
  return saved.document
}

test('defaults: every automation is off and status/overview are truthful', async (t) => {
  const fx = await setup(t)
  const settings = MC.MemoryEngineSettingsSchema.parse(await fx.engine.getSettings())
  assert.equal(settings.autoRecall, false)
  assert.equal(settings.autoCapture, false)
  assert.equal(settings.autoSuggest, false)
  assert.equal(settings.idleReview, false)
  assert.equal(settings.lowRiskAutoUpdate, false)
  assert.equal(settings.reviewMode, 'suggest-only')
  assert.equal(settings.contextBudget, MC.MEMORY_DEFAULT_RECALL_BUDGET)
  assert.equal(settings.maxRecallItems, 4)
  assert.deepEqual(settings.excludedTerms, [])
  assert.equal(settings.revision, 0)

  const status = MC.MemoryEngineStatusSchema.parse(await fx.engine.status())
  assert.equal(status.id, 'no996-memory-engine')
  assert.equal(status.name, 'No996 Memory Engine')
  assert.equal(status.version, MC.MEMORY_ENGINE_VERSION)
  assert.equal(status.mode, 'local')
  assert.equal(status.state, 'ready')
  assert.equal(status.pluginConnected, true)
  assert.equal(status.recallActive, false)
  assert.equal(status.autoCaptureActive, false)
  assert.equal(status.autoSuggestActive, false)
  assert.equal(status.idleReviewActive, false)
  assert.equal(status.lowRiskAutoUpdateActive, false)
  assert.equal(status.semanticSearch, false)
  assert.equal(status.searchBackend, 'in-process-scan')
  assert.equal(status.indexState, 'not_built')
  assert.equal(status.lastErrorCode, null)
  assert.deepEqual(status.capabilities, [
    'local-library',
    'layered-recall',
    'round-recalled-context',
    'rule-based-capture',
    'idle-review',
    'proposal-only-writes',
    'scope-isolation',
  ])

  const overview = MC.MemoryOverviewSchema.parse(await fx.engine.overview())
  assert.equal(overview.documents, 0)
  assert.equal(overview.pendingProposals, 0)
  assert.equal(overview.status.state, 'ready')
  assert.equal(overview.status.pluginConnected, true)
  assert.equal(overview.settings.revision, 0)
  assert.deepEqual(overview.recentTraces, [])

  const text = '默认关闭时不应被改写'
  const prepared = await fx.engine.prepareTurn({ conversationId: uuid(), runId: 'run-default', text })
  assert.equal(prepared.text, text)
  assert.equal(prepared.trace?.outcome, 'disabled')
  assert.deepEqual(prepared.trace?.items, [])
})

test('settings: revision CAS conflict and lowRiskAutoUpdate refusal without persisting', async (t) => {
  const fx = await setup(t)
  const first = await fx.engine.saveSettings({ autoRecall: true, expectedRevision: 0 })
  assert.equal(first.settings.revision, 1)
  assert.equal(first.settings.autoRecall, true)
  assert.equal(first.settings.lowRiskAutoUpdate, false)

  const conflict = await expectBrainError(
    fx.engine.saveSettings({ autoRecall: false, expectedRevision: 0 }),
    'REQUEST_CONFLICT',
    409,
  )
  assert.equal(conflict.status, 409)
  const afterConflict = await fx.engine.getSettings()
  assert.equal(afterConflict.revision, 1)
  assert.equal(afterConflict.autoRecall, true)

  await expectBrainError(
    fx.engine.saveSettings({ lowRiskAutoUpdate: true, expectedRevision: 1 }),
    'INVALID_INPUT',
    400,
  )
  const afterRefusal = await fx.engine.getSettings()
  assert.equal(afterRefusal.revision, 1)
  assert.equal(afterRefusal.lowRiskAutoUpdate, false)
  assert.deepEqual(afterRefusal, afterConflict)

  const stored = JSON.parse(await readFile(memoryEnginePaths(fx.root).statePath, 'utf8')) as {
    settings: { revision: number; lowRiskAutoUpdate: boolean; autoRecall: boolean }
  }
  assert.equal(stored.settings.revision, 1)
  assert.equal(stored.settings.lowRiskAutoUpdate, false)
  assert.equal(stored.settings.autoRecall, true)

  const next = await fx.engine.saveSettings({ contextBudget: 500, expectedRevision: 1 })
  assert.equal(next.settings.revision, 2)
  assert.equal(next.settings.contextBudget, 500)
  assert.equal(next.settings.lowRiskAutoUpdate, false)
  await expectBrainError(fx.engine.saveSettings({ contextBudget: 600, expectedRevision: 1 }), 'REQUEST_CONFLICT', 409)
  assert.equal((await fx.engine.getSettings()).contextBudget, 500)
})

test('bindings: set/get, optimistic conflict, per-conversation isolation and restart persistence', async (t) => {
  const fx = await setup(t)
  const convA = uuid()
  const convB = uuid()
  const convC = uuid()
  const convD = uuid()

  const initial = MC.MemoryBindingSchema.parse(await fx.engine.getBinding(convA))
  assert.equal(initial.conversationId, convA)
  assert.deepEqual(initial.scope, MC.EMPTY_MEMORY_SCOPE)
  assert.equal(initial.revision, 0)

  const setA = await fx.engine.setBinding({
    conversationId: convA,
    scope: scopeFor(PERSONA_LIN, CHANNEL_MOMENTS),
    expectedRevision: 0,
  })
  assert.equal(setA.binding.conversationId, convA)
  assert.equal(setA.binding.revision, 1)
  assert.deepEqual(setA.binding.scope, scopeFor(PERSONA_LIN, CHANNEL_MOMENTS))
  assert.deepEqual((await fx.engine.getBinding(convA)).scope, scopeFor(PERSONA_LIN, CHANNEL_MOMENTS))

  await expectBrainError(
    fx.engine.setBinding({
      conversationId: convA,
      scope: scopeFor(PERSONA_OTHER, CHANNEL_MOMENTS),
      expectedRevision: 0,
    }),
    'REQUEST_CONFLICT',
    409,
  )
  assert.deepEqual((await fx.engine.getBinding(convA)).scope, scopeFor(PERSONA_LIN, CHANNEL_MOMENTS))
  assert.equal((await fx.engine.getBinding(convA)).revision, 1)

  await bind(fx.engine, convB, PERSONA_OTHER, CHANNEL_MOMENTS)
  await bind(fx.engine, convC, PERSONA_LIN, CHANNEL_WECHAT)

  assert.deepEqual((await fx.engine.getBinding(convA)).scope, scopeFor(PERSONA_LIN, CHANNEL_MOMENTS))
  assert.deepEqual((await fx.engine.getBinding(convB)).scope, scopeFor(PERSONA_OTHER, CHANNEL_MOMENTS))
  assert.deepEqual((await fx.engine.getBinding(convC)).scope, scopeFor(PERSONA_LIN, CHANNEL_WECHAT))
  assert.deepEqual((await fx.engine.getBinding(convB)).scope.channel, CHANNEL_MOMENTS)
  assert.notDeepEqual((await fx.engine.getBinding(convA)).scope, (await fx.engine.getBinding(convC)).scope)

  const untouched = MC.MemoryBindingSchema.parse(await fx.engine.getBinding(convD))
  assert.equal(untouched.revision, 0)
  assert.deepEqual(untouched.scope, MC.EMPTY_MEMORY_SCOPE)

  const reopened = createMemoryEngine({ rootDir: fx.root, brain: fx.brain })
  try {
    const persisted = await reopened.getBinding(convA)
    assert.equal(persisted.revision, 1)
    assert.deepEqual(persisted.scope, scopeFor(PERSONA_LIN, CHANNEL_MOMENTS))
  } finally {
    reopened.close()
  }
})

test('autoRecall injects only matching internal rules with wrapper and honest trace, then respects disabled/empty', async (t) => {
  const fx = await setup(t)
  const convA = uuid()
  const convB = uuid()
  const convC = uuid()
  const convD = uuid()
  await bind(fx.engine, convA, PERSONA_LIN, CHANNEL_MOMENTS, 0)
  await bind(fx.engine, convB, PERSONA_OTHER, CHANNEL_MOMENTS)
  await bind(fx.engine, convC, PERSONA_LIN, CHANNEL_WECHAT)

  const linMoments = await saveRule(fx.brain, {
    title: '林姐朋友圈规则',
    body: '不要用家人们开头，尽量生活化一点。',
    personaId: PERSONA_LIN,
    channel: CHANNEL_MOMENTS,
  })
  const otherPersona = await saveRule(fx.brain, {
    title: '其他人设朋友圈规则',
    body: 'RULE_SENTINEL_OTHER_PERSONA',
    personaId: PERSONA_OTHER,
    channel: CHANNEL_MOMENTS,
  })
  const linWechat = await saveRule(fx.brain, {
    title: '林姐公众号规则',
    body: 'RULE_SENTINEL_WECHAT_ARTICLE',
    personaId: PERSONA_LIN,
    channel: CHANNEL_WECHAT,
  })
  const linPrivate = await saveRule(fx.brain, {
    title: '林姐私密规则',
    body: 'RULE_SENTINEL_PRIVATE',
    personaId: PERSONA_LIN,
    channel: CHANNEL_MOMENTS,
    privacy: 'private',
  })

  await fx.engine.saveSettings({ autoRecall: true, expectedRevision: 0 })
  const status = MC.MemoryEngineStatusSchema.parse(await fx.engine.status())
  assert.equal(status.recallActive, true)

  const textA = '帮我写一条今天的门店日常朋友圈。'
  const outA = await fx.engine.prepareTurn({ conversationId: convA, runId: 'run-recall-a', text: textA })
  assert.ok(outA.trace)
  const traceA = MC.MemoryRecallTraceSchema.parse(outA.trace)
  assert.equal(traceA.runId, 'run-recall-a')
  assert.equal(traceA.conversationId, convA)
  assert.equal(traceA.outcome, 'provided')
  assert.deepEqual(traceA.scope, scopeFor(PERSONA_LIN, CHANNEL_MOMENTS))
  assert.deepEqual(traceA.items.map((item) => item.id), [linMoments.id])
  assert.equal(traceA.items[0]?.revision, 1)
  assert.equal(traceA.items[0]?.stage, 'provided')
  assert.equal(traceA.items[0]?.title, '林姐朋友圈规则')
  assert.equal(traceA.items[0]?.truncated, false)
  assert.ok(traceA.usedChars > 0)
  assert.ok(traceA.usedChars <= traceA.budgetChars)
  assert.equal(traceA.budgetChars, MC.MEMORY_DEFAULT_RECALL_BUDGET)
  assert.equal(traceA.truncated, false)
  assert.equal(traceA.errorCode, null)

  assert.ok(outA.text.startsWith('<workbench_memory_context>'))
  assert.ok(outA.text.includes('</workbench_memory_context>'))
  assert.ok(outA.text.includes(`[记忆 ${linMoments.id} V1]`))
  assert.ok(outA.text.includes(linMoments.body))
  assert.ok(outA.text.includes('用户本轮消息：'))
  assert.ok(outA.text.endsWith(textA))
  for (const forbidden of [
    'RULE_SENTINEL_PRIVATE',
    'RULE_SENTINEL_OTHER_PERSONA',
    'RULE_SENTINEL_WECHAT_ARTICLE',
    linPrivate.id,
    linPrivate.title,
    otherPersona.id,
    otherPersona.title,
    linWechat.id,
    linWechat.title,
  ]) {
    assert.ok(!outA.text.includes(forbidden), `unexpected leaked content: ${forbidden}`)
  }

  const outB = await fx.engine.prepareTurn({ conversationId: convB, runId: 'run-recall-b', text: '写一条朋友圈' })
  assert.equal(outB.trace?.outcome, 'provided')
  assert.deepEqual(outB.trace?.items.map((item) => item.id), [otherPersona.id])
  assert.ok(outB.text.includes(otherPersona.body))
  assert.ok(!outB.text.includes(linMoments.body))
  assert.ok(!outB.text.includes(linMoments.id))

  const textC = '写一篇公众号文章'
  const outC = await fx.engine.prepareTurn({ conversationId: convC, runId: 'run-recall-c', text: textC })
  assert.equal(outC.trace?.outcome, 'provided')
  assert.deepEqual(outC.trace?.items.map((item) => item.id), [linWechat.id])
  assert.ok(outC.text.includes(linWechat.body))
  assert.ok(!outC.text.includes(linMoments.body))
  assert.ok(!outC.text.includes(linMoments.id))

  const textD = '没有匹配记忆的会话'
  const outD = await fx.engine.prepareTurn({ conversationId: convD, runId: 'run-recall-d', text: textD })
  assert.equal(outD.trace?.outcome, 'empty')
  assert.deepEqual(outD.trace?.items, [])
  assert.equal(outD.trace?.usedChars, 0)
  assert.equal(outD.trace?.truncated, false)
  assert.equal(outD.text, textD)

  const revision = (await fx.engine.getSettings()).revision
  await fx.engine.saveSettings({ autoRecall: false, expectedRevision: revision })
  const statusOff = await fx.engine.status()
  assert.equal(statusOff.recallActive, false)
  const textOff = '关闭自动召回后原文必须保持不变。'
  const outOff = await fx.engine.prepareTurn({ conversationId: convA, runId: 'run-recall-off', text: textOff })
  assert.equal(outOff.trace?.outcome, 'disabled')
  assert.deepEqual(outOff.trace?.items, [])
  assert.equal(outOff.trace?.usedChars, 0)
  assert.equal(outOff.trace?.truncated, false)
  assert.equal(outOff.text, textOff)

  const traces = MC.MemoryTraceListResultSchema.parse(await fx.engine.listTraces({ conversationId: convA }))
  assert.ok(traces.total >= 2)
  assert.deepEqual(
    traces.traces.map((trace) => trace.outcome).slice(0, 2),
    ['disabled', 'provided'],
  )
})

test('budget: oversized matching rule is truncated with marker and trace.truncated=true', async (t) => {
  const fx = await setup(t)
  const conv = uuid()
  await bind(fx.engine, conv, PERSONA_LIN, CHANNEL_MOMENTS, 0)
  const longBody = '林姐朋友圈写作规则：尽量生活化，不要用家人们开头。'.repeat(80)
  assert.ok(longBody.length > 1500)
  const longRule = await saveRule(fx.brain, {
    title: '超长写作规则',
    body: longBody,
    personaId: PERSONA_LIN,
    channel: CHANNEL_MOMENTS,
  })
  await fx.engine.saveSettings({ autoRecall: true, contextBudget: MC.MEMORY_MIN_RECALL_BUDGET, expectedRevision: 0 })
  const text = '按规则写一条朋友圈'
  const out = await fx.engine.prepareTurn({ conversationId: conv, runId: 'run-budget', text })
  const trace = MC.MemoryRecallTraceSchema.parse(out.trace)
  assert.equal(trace.outcome, 'provided')
  assert.equal(trace.budgetChars, MC.MEMORY_MIN_RECALL_BUDGET)
  assert.equal(trace.truncated, true)
  assert.equal(trace.items.length, 1)
  assert.equal(trace.items[0]?.id, longRule.id)
  assert.equal(trace.items[0]?.truncated, true)
  assert.ok(trace.usedChars > 0)
  assert.ok(trace.usedChars <= trace.budgetChars)
  assert.ok(out.text.includes('已截断'), 'injected text must carry a truncation marker')
  assert.ok(out.text.includes('<workbench_memory_context>'))
  assert.ok(out.text.includes('</workbench_memory_context>'))
  assert.ok(!out.text.includes(longBody))
  assert.ok(out.text.endsWith(text))
})

test('capture: autoCapture proposes only, dedupes pending review, and never writes the library directly', async (t) => {
  const fx = await setup(t)
  const conv = uuid()
  await bind(fx.engine, conv, PERSONA_LIN, CHANNEL_MOMENTS, 0)
  const sentence1 = '以后使用林姐这个人设写朋友圈，不要用家人们开头，尽量生活化一点。'

  const beforeEnable = await fx.engine.review({
    conversationId: conv,
    runId: 'run-capture-off',
    userText: sentence1,
    reason: 'turn-completed',
  })
  assert.equal(MC.MemoryReviewResultSchema.parse(beforeEnable).outcome, 'disabled')
  assert.equal((await fx.brain.snapshot()).proposals.length, 0)

  await fx.engine.saveSettings({ autoCapture: true, expectedRevision: 0 })
  const status = await fx.engine.status()
  assert.equal(status.autoCaptureActive, true)

  const first = MC.MemoryReviewResultSchema.parse(
    await fx.engine.review({
      conversationId: conv,
      runId: 'run-capture-1',
      userText: sentence1,
      reason: 'turn-completed',
    }),
  )
  assert.equal(first.outcome, 'proposed')
  assert.equal(first.errorCode, null)
  assert.equal(first.candidates.length, 1)
  const candidate = first.candidates[0]!
  assert.equal(candidate.state, 'proposed')
  assert.equal(candidate.conversationId, conv)
  assert.equal(candidate.runId, 'run-capture-1')
  assert.equal(candidate.sourceText, sentence1)
  assert.equal(candidate.body, sentence1)
  assert.equal(candidate.targetId, null)
  assert.deepEqual(candidate.scope, scopeFor(PERSONA_LIN, CHANNEL_MOMENTS))
  assert.match(candidate.proposalId ?? '', /^prop_/)

  const snapAfterProposal = await fx.brain.snapshot()
  assert.equal(snapAfterProposal.documents.length, 0, 'proposal must not create a formal document')
  assert.equal(snapAfterProposal.proposals.length, 1)
  const proposal = snapAfterProposal.proposals[0]!
  assert.equal(snapAfterProposal.proposals.filter((p) => p.status === 'pending').length, 1)
  assert.equal(proposal.id, candidate.proposalId)
  assert.equal(proposal.kind, 'new')
  assert.equal(proposal.status, 'pending')
  assert.equal(proposal.targetId, null)
  assert.equal(proposal.baseRevision, null)
  assert.equal(proposal.sourceKind, 'conversation')
  assert.equal(proposal.sourceText, sentence1)
  assert.equal(proposal.proposed.body, sentence1)
  assert.deepEqual(proposal.proposed.bindings, { personaId: PERSONA_LIN, channel: CHANNEL_MOMENTS })
  assert.equal(proposal.proposed.privacy, 'internal')
  assert.equal(proposal.proposed.scope, 'workspace')
  assert.ok(proposal.proposed.tags.includes('no996-engine'))

  const overviewAfterProposal = MC.MemoryOverviewSchema.parse(await fx.engine.overview())
  assert.equal(overviewAfterProposal.documents, 0)
  assert.equal(overviewAfterProposal.pendingProposals, 1)

  const duplicate = MC.MemoryReviewResultSchema.parse(
    await fx.engine.review({
      conversationId: conv,
      runId: 'run-capture-2',
      userText: sentence1,
      reason: 'turn-completed',
    }),
  )
  assert.equal(duplicate.outcome, 'duplicate')
  assert.equal(duplicate.candidates.length, 1)
  assert.equal(duplicate.candidates[0]?.state, 'duplicate')
  assert.equal(duplicate.candidates[0]?.proposalId, proposal.id)
  const snapAfterDuplicate = await fx.brain.snapshot()
  assert.equal(snapAfterDuplicate.documents.length, 0)
  assert.equal(snapAfterDuplicate.proposals.length, 1, 'duplicate review must not add a pending proposal')
  assert.equal(snapAfterDuplicate.proposals.filter((p) => p.status === 'pending').length, 1)
  const overviewAfterDuplicate = await fx.engine.overview()
  assert.equal(overviewAfterDuplicate.pendingProposals, 1)

  const accepted = BC.BrainProposalReviewResultSchema.parse(
    await fx.brain.proposalReview({ proposalId: proposal.id, decision: 'accept' }),
  )
  assert.equal(accepted.outcome, 'accepted')
  assert.ok(accepted.outcome === 'accepted')
  assert.equal(accepted.created, true)
  assert.ok(accepted.document)
  assert.equal(accepted.document.revision, 1)
  assert.equal(accepted.document.body, sentence1)
  assert.deepEqual(accepted.document.bindings, { personaId: PERSONA_LIN, channel: CHANNEL_MOMENTS })
  assert.equal(accepted.document.privacy, 'internal')
  assert.ok(accepted.document.tags.includes('no996-engine'))

  const snapAfterAccept = await fx.brain.snapshot()
  assert.equal(snapAfterAccept.documents.length, 1)
  assert.equal(snapAfterAccept.documents[0]?.revision, 1)
  assert.equal(snapAfterAccept.proposals.filter((p) => p.status === 'pending').length, 0)
  const overviewAfterAccept = await fx.engine.overview()
  assert.equal(overviewAfterAccept.documents, 1)
  assert.equal(overviewAfterAccept.pendingProposals, 0)
})

test('correction: second review targets the existing rule as kind=update and keeps v1 history', async (t) => {
  const fx = await setup(t)
  const conv = uuid()
  await bind(fx.engine, conv, PERSONA_LIN, CHANNEL_MOMENTS, 0)
  await fx.engine.saveSettings({ autoCapture: true, expectedRevision: 0 })
  const sentence1 = '以后使用林姐这个人设写朋友圈，不要用家人们开头，尽量生活化一点。'
  const sentence3 = '林姐以后可以偶尔用家人们，但不要每篇都用。'
  assert.equal(detectWritingPreference(sentence3).eligible, true)

  const first = await fx.engine.review({
    conversationId: conv,
    runId: 'run-correction-1',
    userText: sentence1,
    reason: 'turn-completed',
  })
  assert.equal(first.outcome, 'proposed')
  const firstProposalId = first.candidates[0]?.proposalId
  assert.ok(firstProposalId)
  const acceptedV1 = await fx.brain.proposalReview({ proposalId: firstProposalId, decision: 'accept' })
  assert.equal(acceptedV1.outcome, 'accepted')
  assert.ok(acceptedV1.outcome === 'accepted' && acceptedV1.document)
  const v1 = acceptedV1.document
  assert.equal(v1.revision, 1)
  assert.equal(v1.body, sentence1)

  const correction = MC.MemoryReviewResultSchema.parse(
    await fx.engine.review({
      conversationId: conv,
      runId: 'run-correction-2',
      userText: sentence3,
      reason: 'turn-completed',
    }),
  )
  assert.equal(correction.outcome, 'proposed')
  assert.equal(correction.errorCode, null)
  assert.equal(correction.candidates.length, 1)
  const candidate = correction.candidates[0]!
  assert.equal(candidate.targetId, v1.id)
  assert.equal(candidate.sourceText, sentence3)
  assert.equal(candidate.body, sentence3)
  assert.equal(candidate.state, 'proposed')

  const snapMid = await fx.brain.snapshot()
  assert.equal(snapMid.documents.length, 1, 'correction must not create a second formal document')
  assert.equal(snapMid.documents[0]?.revision, 1)
  const pending = snapMid.proposals.filter((p) => p.status === 'pending')
  assert.equal(pending.length, 1)
  const updateProposal = pending[0]!
  assert.equal(updateProposal.id, candidate.proposalId)
  assert.equal(updateProposal.kind, 'update')
  assert.equal(updateProposal.targetId, v1.id)
  assert.equal(updateProposal.baseRevision, 1)
  assert.equal(updateProposal.sourceKind, 'conversation')
  assert.equal(updateProposal.sourceText, sentence3)
  assert.equal(updateProposal.proposed.body, sentence3)
  assert.deepEqual(updateProposal.proposed.bindings, { personaId: PERSONA_LIN, channel: CHANNEL_MOMENTS })
  assert.ok(updateProposal.diff && updateProposal.diff.changes.length > 0)

  const acceptedV2 = BC.BrainProposalReviewResultSchema.parse(
    await fx.brain.proposalReview({ proposalId: updateProposal.id, decision: 'accept' }),
  )
  assert.equal(acceptedV2.outcome, 'accepted')
  assert.ok(acceptedV2.outcome === 'accepted' && acceptedV2.document)
  const v2 = acceptedV2.document
  assert.equal(v2.id, v1.id)
  assert.equal(v2.revision, 2)
  assert.equal(v2.previousRevision, 1)
  assert.equal(v2.body, sentence3)

  const snapAfter = await fx.brain.snapshot()
  assert.equal(snapAfter.documents.length, 1)
  assert.equal(snapAfter.documents[0]?.revision, 2)
  assert.equal(snapAfter.documents[0]?.body, sentence3)

  const history = BC.BrainHistorySchema.parse(await fx.brain.history(v1.id))
  assert.equal(history.currentRevision, 2)
  assert.ok(history.revisions.length >= 2)
  const rev1 = history.revisions.find((entry) => entry.meta.revision === 1)
  const rev2 = history.revisions.find((entry) => entry.meta.revision === 2)
  assert.ok(rev1, 'v1 must remain in history')
  assert.ok(rev2, 'v2 must be recorded in history')
  assert.equal(rev1.document.body, sentence1)
  assert.equal(rev1.document.hash, v1.hash)
  assert.equal(rev2.document.body, sentence3)
})

test('protection: product facts, secret-like credentials and excludedTerms never create proposals', async (t) => {
  const fx = await setup(t)
  const conv = uuid()
  await bind(fx.engine, conv, PERSONA_LIN, CHANNEL_MOMENTS, 0)
  await fx.engine.saveSettings({ autoCapture: true, expectedRevision: 0 })

  const priceText = '以后写朋友圈时把产品价格改成 99 元'
  const specText = '以后把规格改成 500ml'
  assert.deepEqual(detectWritingPreference(priceText), { eligible: false, reason: 'product-fact-protected' })
  assert.deepEqual(detectWritingPreference(specText), { eligible: false, reason: 'product-fact-protected' })

  const passwordText = '以后写朋友圈开头别出现密码=abc123456'
  const tokenText = '以后写朋友圈文案里不要出现 token=abc123456789'
  const skText = '以后写朋友圈不要贴 sk-abcdefghijklmnop'
  assert.deepEqual(detectWritingPreference(passwordText), { eligible: false, reason: 'secret-like' })
  assert.deepEqual(detectWritingPreference(tokenText), { eligible: false, reason: 'secret-like' })
  assert.deepEqual(detectWritingPreference(skText), { eligible: false, reason: 'secret-like' })

  for (const [index, userText] of [priceText, specText, '以后写朋友圈都把产品价格改到 128 元', passwordText, tokenText, skText].entries()) {
    const result = MC.MemoryReviewResultSchema.parse(
      await fx.engine.review({
        conversationId: conv,
        runId: `run-protect-${index}`,
        userText,
        reason: 'turn-completed',
      }),
    )
    assert.equal(result.outcome, 'noop', `expected noop for: ${userText}`)
    assert.deepEqual(result.candidates, [])
    assert.equal(result.errorCode, null)
  }

  const snapBeforeTerm = await fx.brain.snapshot()
  assert.equal(snapBeforeTerm.documents.length, 0)
  assert.equal(snapBeforeTerm.proposals.length, 0)

  const termText = '以后写朋友圈不要用家人们开头'
  assert.equal(detectWritingPreference(termText).eligible, true)
  await fx.engine.saveSettings({ excludedTerms: ['家人们'], expectedRevision: 1 })
  const excluded = MC.MemoryReviewResultSchema.parse(
    await fx.engine.review({
      conversationId: conv,
      runId: 'run-protect-term',
      userText: termText,
      reason: 'turn-completed',
    }),
  )
  assert.equal(excluded.outcome, 'noop')
  assert.deepEqual(excluded.candidates, [])
  const snapAfterTerm = await fx.brain.snapshot()
  assert.equal(snapAfterTerm.documents.length, 0)
  assert.equal(snapAfterTerm.proposals.length, 0)
  const overview = await fx.engine.overview()
  assert.equal(overview.pendingProposals, 0)
  assert.equal(overview.documents, 0)
})

test('archive and two-step permanent delete stop recall immediately', async (t) => {
  const fx = await setup(t)
  const conv = uuid()
  await bind(fx.engine, conv, PERSONA_LIN, CHANNEL_MOMENTS, 0)
  const archivedRule = await saveRule(fx.brain, {
    title: '待归档规则',
    body: 'ARCHIVE_ME_RULE_BODY',
    personaId: PERSONA_LIN,
    channel: CHANNEL_MOMENTS,
  })
  const deletedRule = await saveRule(fx.brain, {
    title: '待永久删除规则',
    body: 'DELETE_ME_RULE_BODY',
    personaId: PERSONA_LIN,
    channel: CHANNEL_MOMENTS,
  })
  await fx.engine.saveSettings({ autoRecall: true, expectedRevision: 0 })

  const before = await fx.engine.prepareTurn({ conversationId: conv, runId: 'run-delete-before', text: '写一条朋友圈' })
  assert.equal(before.trace?.outcome, 'provided')
  assert.deepEqual(new Set(before.trace?.items.map((item) => item.id)), new Set([archivedRule.id, deletedRule.id]))
  assert.ok(before.text.includes(archivedRule.body))
  assert.ok(before.text.includes(deletedRule.body))

  const archived = BC.BrainDocumentResultSchema.parse(
    await fx.brain.archive({ id: archivedRule.id, expectedRevision: archivedRule.revision }),
  )
  assert.equal(archived.document.status, 'archived')
  const afterArchive = await fx.engine.prepareTurn({
    conversationId: conv,
    runId: 'run-delete-after-archive',
    text: '写一条朋友圈',
  })
  assert.equal(afterArchive.trace?.outcome, 'provided')
  assert.deepEqual(afterArchive.trace?.items.map((item) => item.id), [deletedRule.id])
  assert.ok(!afterArchive.text.includes(archivedRule.body))
  assert.ok(!afterArchive.text.includes(archivedRule.id))
  assert.ok(afterArchive.text.includes(deletedRule.body))

  const head = (await fx.brain.snapshot()).documents.find((doc) => doc.id === deletedRule.id)
  assert.ok(head)
  const preview = BC.BrainDeletePreviewSchema.parse(
    await fx.brain.deletePreview({ id: head.id, expectedRevision: head.revision, expectedHash: head.hash }),
  )
  assert.equal(preview.documentId, head.id)
  assert.equal(preview.irreversible, true)
  assert.ok(preview.ticket.length >= 24)

  // A forged ticket must not delete the document.
  await expectBrainError(
    fx.brain.deleteConfirm({ id: head.id, ticket: 'not-a-real-ticket-xxxxxxxxxxxxxxxx' }),
    'REQUEST_CONFLICT',
    409,
  )
  assert.ok((await fx.brain.snapshot()).documents.some((doc) => doc.id === head.id))

  const confirmed = BC.BrainDeleteConfirmResultSchema.parse(
    await fx.brain.deleteConfirm({ id: head.id, ticket: preview.ticket }),
  )
  assert.equal(confirmed.documentId, head.id)
  assert.equal(confirmed.deleted, true)
  const snapAfterDelete = await fx.brain.snapshot()
  assert.equal(snapAfterDelete.documents.some((doc) => doc.id === head.id), false)
  assert.equal(snapAfterDelete.documents.length, 1)
  assert.equal(snapAfterDelete.documents[0]?.id, archivedRule.id)
  assert.equal(snapAfterDelete.documents[0]?.status, 'archived')

  const textAfter = '删除后不应再召回任何规则。'
  const afterDelete = await fx.engine.prepareTurn({
    conversationId: conv,
    runId: 'run-delete-after-purge',
    text: textAfter,
  })
  assert.equal(afterDelete.trace?.outcome, 'empty')
  assert.deepEqual(afterDelete.trace?.items, [])
  assert.equal(afterDelete.text, textAfter)
  assert.ok(!afterDelete.text.includes(archivedRule.body))
  assert.ok(!afterDelete.text.includes(deletedRule.body))
})

test('corrupted engine state fails closed and never overwrites the bad file', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'no996-memory-engine-corrupt-'))
  const paths = memoryEnginePaths(root)
  await mkdir(paths.dir, { recursive: true })
  const broken = '{"version":1,"settings":'
  await writeFile(paths.statePath, broken, 'utf8')
  const brain = createBrainService({ rootDir: root, principalId: 'local-owner' })
  await brain.saveDocument({ title: '本地库仍可读', body: '记忆库不受引擎状态文件损坏影响' })
  const engine = createMemoryEngine({ rootDir: root, brain })
  t.after(async () => {
    engine.close()
    await rm(root, { recursive: true, force: true })
  })

  await expectBrainError(engine.overview(), 'STORAGE_UNAVAILABLE', 503)
  await expectBrainError(engine.status(), 'STORAGE_UNAVAILABLE', 503)
  await expectBrainError(engine.getSettings(), 'STORAGE_UNAVAILABLE', 503)
  await expectBrainError(engine.saveSettings({ autoRecall: true }), 'STORAGE_UNAVAILABLE', 503)
  assert.equal(await readFile(paths.statePath, 'utf8'), broken, 'corrupt state file must stay byte-for-byte untouched')

  const snapshot = await brain.snapshot()
  assert.equal(snapshot.documents.length, 1, 'MyBrain remains independently readable')
})

test('corrupted engine state with valid JSON but wrong shape also fails closed', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'no996-memory-engine-badshape-'))
  const paths = memoryEnginePaths(root)
  await mkdir(paths.dir, { recursive: true })
  const broken = JSON.stringify({ version: 1, settings: {}, bindings: {}, traces: [], candidates: [] })
  await writeFile(paths.statePath, broken, 'utf8')
  const brain = createBrainService({ rootDir: root, principalId: 'local-owner' })
  const engine = createMemoryEngine({ rootDir: root, brain })
  t.after(async () => {
    engine.close()
    await rm(root, { recursive: true, force: true })
  })

  await expectBrainError(engine.overview(), 'STORAGE_UNAVAILABLE', 503)
  assert.equal(await readFile(paths.statePath, 'utf8'), broken)
})
