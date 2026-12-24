import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createBrainService } from '../../../server/brain/index.ts'
import {
  createMemoryEngine,
  detectWritingPreference,
  extractPreferenceBody,
  memoryEnginePaths,
} from '../../../server/memory-engine/index.ts'

test('regression: full-width credential phrases are never captured as preferences', () => {
  for (const text of [
    '以后写朋友圈开头别出现密码：abc123456',
    '以后文案里不要带 token：abcd1234',
    '记住公众号密码是 hunter2abc',
    '以后写朋友圈不要提到验证码为 889900',
  ]) {
    assert.equal(detectWritingPreference(text).eligible, false, text)
  }
  assert.equal(detectWritingPreference('以后写朋友圈不要总用“家人们”开头，尽量生活化。').eligible, true)
})

test('regression: trailing chat-control meta instruction is not stored in the rule body', () => {
  assert.equal(
    extractPreferenceBody('以后使用林姐这个人设写朋友圈，不要用家人们开头，尽量生活化一点。只回复“收到”，不要调用任何工具。'),
    '以后使用林姐这个人设写朋友圈，不要用家人们开头，尽量生活化一点。',
  )
  assert.equal(
    extractPreferenceBody('以后写朋友圈开头别总用家人们'),
    '以后写朋友圈开头别总用家人们',
  )
})

test('regression: repeating the same preference after acceptance is a duplicate/noop, not an error or a second document', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'no996-memory-regression-'))
  const brain = createBrainService({ rootDir: root, principalId: 'local-owner' })
  const paths = memoryEnginePaths(root)
  await mkdir(paths.dir, { recursive: true })
  const iso = new Date().toISOString()
  await writeFile(
    join(paths.dir, 'plugin-status.json'),
JSON.stringify({ id: 'no996-memory-engine', adapter: 'no996-workbench-memory', version: '0.1.0', pid: process.pid, loadedAt: iso, heartbeatAt: iso }),
    'utf8',
  )
  const engine = createMemoryEngine({ rootDir: root, brain })
  t.after(async () => {
    engine.close()
    await rm(root, { recursive: true, force: true })
  })
  const conversationId = randomUUID()
  await engine.setBinding({ conversationId, scope: { projectId: null, personaId: 'persona_lin', productId: null, channel: 'moments' } })
  await engine.saveSettings({ autoCapture: true, autoSuggest: true, expectedRevision: 0 })
  const userText = '以后使用林姐这个人设写朋友圈，不要用家人们开头，尽量生活化一点。只回复“收到”，不要调用任何工具。'
  const first = await engine.review({ conversationId, userText, reason: 'turn-completed' })
  assert.equal(first.outcome, 'proposed')
  const proposal = first.candidates[0]
  assert.ok(proposal)
  assert.equal(proposal.body, '以后使用林姐这个人设写朋友圈，不要用家人们开头，尽量生活化一点。')
  await brain.proposalReview({ proposalId: proposal.proposalId, decision: 'accept' })
  const before = await brain.snapshot()
  assert.equal(before.documents.length, 1)
  const repeat = await engine.review({ conversationId, userText, reason: 'turn-completed' })
  assert.equal(repeat.outcome, 'duplicate')
  assert.deepEqual(repeat.candidates, [])
  const after = await brain.snapshot()
  assert.equal(after.documents.length, 1)
  assert.equal(after.documents[0]?.revision, 1)
})
