import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import * as MC from '../../../shared/memory-engine-contract.ts'
import { createBrainService } from '../../../server/brain/index.ts'
import type { BrainService } from '../../../server/brain/index.ts'
import { createMemoryEngine, memoryEnginePaths } from '../../../server/memory-engine/index.ts'
import type { MemoryEngine } from '../../../server/memory-engine/index.ts'

const PERSONA_LIN = 'persona_lin'
const CHANNEL_MOMENTS = 'moments'

interface Fixture {
  root: string
  brain: BrainService
  engine: MemoryEngine
}

async function setup(t: { after: (fn: () => unknown) => void }): Promise<Fixture> {
  const root = await mkdtemp(join(tmpdir(), 'no996-memory-engine-heartbeat-'))
  const brain = createBrainService({ rootDir: root, principalId: 'local-owner' })
  const engine = createMemoryEngine({ rootDir: root, brain })
  t.after(async () => {
    engine.close()
    await rm(root, { recursive: true, force: true })
  })
  return { root, brain, engine }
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

async function bindLinMoments(engine: MemoryEngine, conversationId: string): Promise<void> {
  await engine.setBinding({
    conversationId,
    scope: { projectId: null, personaId: PERSONA_LIN, productId: null, channel: CHANNEL_MOMENTS },
    expectedRevision: 0,
  })
}

test('no adapter heartbeat: status degrades honestly while the local Brain library stays readable', async (t) => {
  const fx = await setup(t)
  const conv = randomUUID()
  const doc = await fx.brain.saveDocument({
    title: '林姐朋友圈规则',
    body: '不要用家人们开头，尽量生活化一点。',
    type: 'rule',
    scope: 'workspace',
    bindings: { personaId: PERSONA_LIN, channel: CHANNEL_MOMENTS },
    privacy: 'internal',
  })
  await bindLinMoments(fx.engine, conv)
  // Enabling settings is persistence only; reported *Active flags still follow the adapter heartbeat.
  await fx.engine.saveSettings({ autoRecall: true, autoCapture: true, expectedRevision: 0 })

  const status = MC.MemoryEngineStatusSchema.parse(await fx.engine.status())
  assert.equal(status.state, 'degraded')
  assert.equal(status.pluginConnected, false)
  assert.equal(status.lastErrorCode, 'MEMORY_PLUGIN_OFFLINE')
  assert.equal(status.recallActive, false)
  assert.equal(status.autoCaptureActive, false)
  assert.equal(status.lowRiskAutoUpdateActive, false)
  assert.deepEqual(status.capabilities, [
    'local-library',
    'layered-recall',
    'round-recalled-context',
    'rule-based-capture',
    'idle-review',
    'proposal-only-writes',
    'scope-isolation',
  ])

  const settings = await fx.engine.getSettings()
  assert.equal(settings.autoRecall, true, 'requested setting is stored even while the adapter is offline')
  assert.equal(settings.autoCapture, true)

  const overview = MC.MemoryOverviewSchema.parse(await fx.engine.overview())
  assert.equal(overview.status.state, 'degraded')
  assert.equal(overview.status.pluginConnected, false)
  assert.equal(overview.documents, 1, 'local Brain library stays readable and counted')
  assert.equal(overview.pendingProposals, 0)

  const text = '无心跳时原文必须保持不变。'
  const prepared = await fx.engine.prepareTurn({ conversationId: conv, runId: 'run-no-heartbeat', text })
  const trace = MC.MemoryRecallTraceSchema.parse(prepared.trace)
  assert.equal(trace.outcome, 'degraded')
  assert.equal(trace.errorCode, 'MEMORY_PLUGIN_OFFLINE')
  assert.deepEqual(trace.items, [])
  assert.equal(trace.usedChars, 0)
  assert.equal(prepared.text, text)

  const review = MC.MemoryReviewResultSchema.parse(
    await fx.engine.review({
      conversationId: conv,
      runId: 'run-no-heartbeat',
      userText: '以后使用林姐这个人设写朋友圈，不要用家人们开头，尽量生活化一点。',
      reason: 'turn-completed',
    }),
  )
  assert.equal(review.outcome, 'degraded')
  assert.equal(review.errorCode, 'MEMORY_PLUGIN_OFFLINE')
  assert.deepEqual(review.candidates, [])
  assert.equal((await fx.brain.snapshot()).proposals.length, 0)

  // Brain itself is unaffected by the adapter being offline.
  const snap = await fx.brain.snapshot()
  assert.equal(snap.documents.length, 1)
  assert.equal(snap.documents[0]?.id, doc.document.id)
})

test('fresh heartbeat activates status, recall and capture; stale or future heartbeat degrades again', async (t) => {
  const fx = await setup(t)
  const conv = randomUUID()
  const rule = await fx.brain.saveDocument({
    title: '林姐朋友圈规则',
    body: 'RECALL_BODY_FROM_FRESH_HEARTBEAT',
    type: 'rule',
    scope: 'workspace',
    bindings: { personaId: PERSONA_LIN, channel: CHANNEL_MOMENTS },
    privacy: 'internal',
  })
  await bindLinMoments(fx.engine, conv)
  await fx.engine.saveSettings({ autoRecall: true, autoCapture: true, expectedRevision: 0 })

  await writeHeartbeat(fx.root)
  const ready = MC.MemoryEngineStatusSchema.parse(await fx.engine.status())
  assert.equal(ready.state, 'ready')
  assert.equal(ready.pluginConnected, true)
  assert.equal(ready.lastErrorCode, null)
  assert.equal(ready.recallActive, true)
  assert.equal(ready.autoCaptureActive, true)

  const text = '心跳正常时写一条朋友圈'
  const prepared = await fx.engine.prepareTurn({ conversationId: conv, runId: 'run-heartbeat-ok', text })
  const trace = MC.MemoryRecallTraceSchema.parse(prepared.trace)
  assert.equal(trace.outcome, 'provided')
  assert.deepEqual(trace.items.map((item) => item.id), [rule.document.id])
  assert.ok(prepared.text.includes(rule.document.body))
  assert.ok(prepared.text.endsWith(text))

  const review = MC.MemoryReviewResultSchema.parse(
    await fx.engine.review({
      conversationId: conv,
      runId: 'run-heartbeat-ok',
      userText: '以后使用林姐这个人设写朋友圈，不要用家人们开头，尽量生活化一点。',
      reason: 'turn-completed',
    }),
  )
  assert.equal(review.outcome, 'proposed')
  assert.equal((await fx.brain.snapshot()).proposals.filter((p) => p.status === 'pending').length, 1)

  // Stale heartbeat (> 20s): adapter is offline again.
  await writeHeartbeat(fx.root, new Date(Date.now() - 25_000))
  const stale = MC.MemoryEngineStatusSchema.parse(await fx.engine.status())
  assert.equal(stale.state, 'degraded')
  assert.equal(stale.pluginConnected, false)
  assert.equal(stale.lastErrorCode, 'MEMORY_PLUGIN_OFFLINE')
  assert.equal(stale.recallActive, false)
  const staleTurn = await fx.engine.prepareTurn({ conversationId: conv, runId: 'run-heartbeat-stale', text })
  assert.equal(staleTurn.trace?.outcome, 'degraded')
  assert.equal(staleTurn.trace?.errorCode, 'MEMORY_PLUGIN_OFFLINE')
  assert.equal(staleTurn.text, text)

  // Heartbeat from far in the future is not trusted either.
  await writeHeartbeat(fx.root, new Date(Date.now() + 120_000))
  const future = MC.MemoryEngineStatusSchema.parse(await fx.engine.status())
  assert.equal(future.state, 'degraded')
  assert.equal(future.pluginConnected, false)
  assert.equal(future.lastErrorCode, 'MEMORY_PLUGIN_OFFLINE')

  // A fresh heartbeat restores readiness without restarting the engine.
  await writeHeartbeat(fx.root)
  const recovered = MC.MemoryEngineStatusSchema.parse(await fx.engine.status())
  assert.equal(recovered.state, 'ready')
  assert.equal(recovered.pluginConnected, true)
  assert.equal(recovered.lastErrorCode, null)
  assert.equal(recovered.recallActive, true)
})

test('malformed heartbeat file is treated as offline, not connected', async (t) => {
  const fx = await setup(t)
  const paths = memoryEnginePaths(fx.root)
  await mkdir(paths.dir, { recursive: true })
  await writeFile(join(paths.dir, 'plugin-status.json'), '{"id":"no996-memory-engine"}', 'utf8')
  const status = MC.MemoryEngineStatusSchema.parse(await fx.engine.status())
  assert.equal(status.state, 'degraded')
  assert.equal(status.pluginConnected, false)
  assert.equal(status.lastErrorCode, 'MEMORY_PLUGIN_OFFLINE')
  const overview = MC.MemoryOverviewSchema.parse(await fx.engine.overview())
  assert.equal(overview.status.state, 'degraded')
  assert.equal(overview.documents, 0)
})
