/**
 * v4.2 foundation: unified context & permission receipt.
 * Pure synthetic cases — no model, network, personal data or runtime state.
 */
import assert from 'node:assert/strict'
import test from 'node:test'
import {
  STUDIO_CONTEXT_SCHEMA,
  buildStudioContextReceipt,
  studioContextSummary,
  studioReferencePolicy,
} from '../../../shared/studio-context-policy.ts'

const base = {
  spaceId: 'space-a',
  projectId: 'proj-tea',
  documentId: 'doc-1',
  pageId: 'xiaohongshu',
  actionId: 'xiaohongshu:generate',
  actionLabel: '生成主稿',
  mode: 'generate',
  skillName: 'no996-studio-xiaohongshu-generate',
  skillVersion: '1.0.0',
  presetId: 'no996-text',
  outputContract: 'article',
  declaredReferences: ['product', 'persona', 'materials'],
  requestFields: { topic: '春茶笔记', productText: '春茶资料' },
  sentReferences: [
    { kind: 'persona', id: 'p1', label: '店长阿青', version: 'v3', hasText: true, contentHash: 'a'.repeat(64) },
    { kind: 'product', id: 'd1', label: '春茶', version: 'v2', hasText: true, contentHash: 'b'.repeat(64) },
    { kind: 'material', id: 'm1', label: '客户问答', hasText: true, truncated: true },
  ],
}

test('receipt records one stable work id, skill version and only authorized references', () => {
  const receipt = buildStudioContextReceipt(base)
  assert.equal(receipt.schema, STUDIO_CONTEXT_SCHEMA)
  assert.equal(receipt.workId, 'space-a:proj-tea:xiaohongshu:doc-1')
  assert.equal(receipt.scope.projectState, 'bound')
  assert.equal(receipt.execution.presetId, 'no996-text')
  assert.equal(receipt.execution.skillName, 'no996-studio-xiaohongshu-generate')
  assert.equal(receipt.included.persona?.label, '店长阿青')
  assert.equal(receipt.included.product?.version, 'v2')
  assert.equal(receipt.included.materials.length, 1)
  assert.equal(receipt.included.materials[0]?.truncated, true)
  assert.equal(receipt.memory.mode, 'off')
  assert.deepEqual(receipt.memory.includedIds, [])
  assert.equal(receipt.knowledge.selected, 3)
  assert.equal(receipt.knowledge.included, 3)
  assert.deepEqual(receipt.fieldNames, ['productText', 'topic'])
  assert.match(studioContextSummary(receipt), /人设：店长阿青/)
  assert.match(receipt.summary, /资料 1 份（有截断）/)
  assert.match(receipt.summary, /记忆关/)
})

test('unbound project and missing scope are stated honestly instead of invented', () => {
  const receipt = buildStudioContextReceipt({ ...base, spaceId: null, projectId: null, documentId: undefined })
  assert.equal(receipt.scope.projectState, 'unbound')
  assert.equal(receipt.scope.spaceId, null)
  assert.equal(receipt.workId, 'unscoped:unbound:xiaohongshu:draft')
  assert.match(receipt.summary, /未绑定项目/)
})

test('persona:intro never inherits an author persona or product voice', () => {
  assert.deepEqual(studioReferencePolicy('persona:intro', ['product', 'persona', 'materials']), ['material'])
  const receipt = buildStudioContextReceipt({
    ...base,
    pageId: 'persona',
    actionId: 'persona:intro',
    declaredReferences: ['product', 'persona', 'materials'],
    sentReferences: [
      { kind: 'persona', id: 'old-author', label: '旧作者', hasText: true },
      { kind: 'product', id: 'prod', label: '春茶', hasText: true },
      { kind: 'material', id: 'm1', label: '本人履历摘录', hasText: true },
    ],
  })
  assert.equal(receipt.included.persona, null)
  assert.equal(receipt.included.product, null)
  assert.deepEqual(receipt.included.materials.map((item) => item.id), ['m1'])
  assert.equal(receipt.knowledge.included, 1)
  const reasons = receipt.rejected.map((item) => `${item.kind}:${item.reason}`)
  assert.equal(reasons.filter((item) => item.includes('此动作不使用该类上下文')).length, 2)
})

test('product-hub actions refuse author persona references', () => {
  assert.deepEqual(studioReferencePolicy('product-hub:generate', ['product', 'materials']), ['product', 'material'])
  const receipt = buildStudioContextReceipt({
    ...base,
    pageId: 'product-hub',
    actionId: 'product-hub:generate',
    declaredReferences: ['product', 'materials'],
    sentReferences: [
      { kind: 'persona', id: 'p1', label: '旧作者', hasText: true },
      { kind: 'product', id: 'd1', label: '春茶', hasText: true },
    ],
  })
  assert.equal(receipt.included.persona, null)
  assert.equal(receipt.included.product?.id, 'd1')
  assert.equal(receipt.rejected.length, 1)
})

test('empty reference text is not counted as delivered and cannot masquerade as knowledge', () => {
  const receipt = buildStudioContextReceipt({
    ...base,
    sentReferences: [{ kind: 'material', id: 'filename-only', label: 'notes.md', hasText: false }],
  })
  assert.equal(receipt.included.materials.length, 0)
  assert.equal(receipt.knowledge.included, 0)
  assert.equal(receipt.rejected[0]?.reason, '该引用没有可读取正文，未带入请求')
  assert.match(receipt.summary, /未附带作品引用/)
})

test('explicit memory ids are reported separately and defaults stay off; no reference text leaks', () => {
  const receipt = buildStudioContextReceipt({ ...base, memoryContextIds: ['mem-1', 'mem-2'] })
  assert.equal(receipt.memory.mode, 'explicit')
  assert.deepEqual(receipt.memory.includedIds, ['mem-1', 'mem-2'])
  assert.equal(JSON.stringify(receipt).includes('春茶资料'), false)
  const empty = buildStudioContextReceipt({ ...base, memoryContextIds: ['  ', ''] })
  assert.equal(empty.memory.mode, 'off')
  assert.deepEqual(empty.memory.includedIds, [])
})
