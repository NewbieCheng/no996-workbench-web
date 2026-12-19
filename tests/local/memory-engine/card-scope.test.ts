import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { createBrainService } from '../../../server/brain/index.ts'
import { createMemoryEngine, memoryEnginePaths } from '../../../server/memory-engine/index.ts'

test('D02 cardKey isolation: card-exclusive rule recalls only in matching cardKey, shared rule recalls in all', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'no996-card-scope-'))
  t.after(() => rm(root, { recursive: true, force: true }))

  const paths = memoryEnginePaths(root)
  await mkdir(paths.dir, { recursive: true })
  const nowIso = new Date().toISOString()
  await writeFile(
    join(paths.dir, 'plugin-status.json'),
    JSON.stringify({
      id: 'no996-memory-engine',
    adapter: 'no996-workbench-memory',
      version: '0.1.0',
      pid: process.pid,
      loadedAt: nowIso,
      heartbeatAt: nowIso,
    }),
    'utf8',
  )

  const brain = createBrainService({ rootDir: root, principalId: 'local-owner' })
  const engine = createMemoryEngine({ rootDir: root, brain })
  t.after(() => engine.close())

  await engine.saveSettings({ autoRecall: true })

  await brain.saveDocument({
    title: '标题卡专属规则',
    body: '每条标题严格限制在 20 字以内',
    type: 'rule',
    scope: 'workspace',
    privacy: 'internal',
    authority: 'user_confirmed',
    attribution: 'self',
    sourceKind: 'manual',
    tags: ['card:titles'],
  })

  await brain.saveDocument({
    title: '通用品牌口吻',
    body: '保持真诚克制，不夸大产品功效',
    type: 'rule',
    scope: 'workspace',
    privacy: 'internal',
    authority: 'user_confirmed',
    attribution: 'self',
    sourceKind: 'manual',
  })

  const convTitles = randomUUID()
  await engine.setBinding({
    conversationId: convTitles,
    scope: { projectId: null, personaId: null, productId: null, channel: null, cardKey: 'titles' },
  })
  const titlesTurn = await engine.prepareTurn({
    conversationId: convTitles,
    runId: 'run_titles',
    text: '帮我写 5 个标题',
  })
  assert.match(titlesTurn.text, /每条标题严格限制在 20 字以内/)
  assert.match(titlesTurn.text, /保持真诚克制/)

  const convImages = randomUUID()
  await engine.setBinding({
    conversationId: convImages,
    scope: { projectId: null, personaId: null, productId: null, channel: null, cardKey: 'product-images' },
  })
  const imagesTurn = await engine.prepareTurn({
    conversationId: convImages,
    runId: 'run_images',
    text: '帮我出图方案',
  })
  assert.doesNotMatch(imagesTurn.text, /20 字以内/)
  assert.match(imagesTurn.text, /保持真诚克制/)

  const convGlobal = randomUUID()
  await engine.setBinding({
    conversationId: convGlobal,
    scope: { projectId: null, personaId: null, productId: null, channel: null, cardKey: null },
  })
  const globalTurn = await engine.prepareTurn({
    conversationId: convGlobal,
    runId: 'run_global',
    text: '随便聊聊',
  })
  assert.doesNotMatch(globalTurn.text, /20 字以内/)
  assert.match(globalTurn.text, /保持真诚克制/)
})
