import assert from 'node:assert/strict'
import test from 'node:test'

const {
  clearKnowledgeSessionBuckets,
  getKnowledgeSessionBuckets,
  knowledgeSessionKey,
  setKnowledgeSessionBuckets,
} = await import('../../../plugins/workbench-brand/src/client/studio-knowledge-session.ts')

test('knowledge reference selection survives page remount in one space and is isolated per space', () => {
  clearKnowledgeSessionBuckets()
  const a = knowledgeSessionKey('space-a')
  const b = knowledgeSessionKey('space-b')
  assert.notEqual(a, b)
  assert.notEqual(knowledgeSessionKey(null), a)
  assert.equal(getKnowledgeSessionBuckets(a), null)
  const buckets = {
    products: [{ id: 'knowledge:product.md', label: '产品', content: '合成产品正文' }],
    personas: [],
    materials: [{ id: 'knowledge:material.md', label: '素材', content: '合成素材正文' }],
  }
  setKnowledgeSessionBuckets(a, buckets)
  const restored = getKnowledgeSessionBuckets(a)
  assert.equal(restored.products[0].content, '合成产品正文')
  assert.equal(restored.materials[0].content, '合成素材正文')
  assert.equal(getKnowledgeSessionBuckets(b), null, 'another real space never sees selected refs')
  restored.products.push({ id: 'mutated', label: 'x' })
  assert.equal(getKnowledgeSessionBuckets(a).products.length, 1, 'callers receive a defensive array copy')
  setKnowledgeSessionBuckets(a, { products: [], personas: [], materials: [] })
  assert.equal(getKnowledgeSessionBuckets(a), null, 'clearing removes the selection')
  setKnowledgeSessionBuckets(b, { products: [], personas: [{ id: 'p', label: '人设' }], materials: [] })
  clearKnowledgeSessionBuckets(a)
  assert.equal(getKnowledgeSessionBuckets(b).personas.length, 1, 'clearing one space leaves the other untouched')
  clearKnowledgeSessionBuckets()
  assert.equal(getKnowledgeSessionBuckets(b), null)
})

test('knowledge reference selection is isolated by project, document and page work key', () => {
  clearKnowledgeSessionBuckets()
  const a = knowledgeSessionKey('space-a', { projectId: 'project-a', documentId: 'doc-a', pageId: 'titles' })
  const names = [
    knowledgeSessionKey('space-a', { projectId: 'project-b', documentId: 'doc-a', pageId: 'titles' }),
    knowledgeSessionKey('space-a', { projectId: 'project-a', documentId: 'doc-b', pageId: 'titles' }),
    knowledgeSessionKey('space-a', { projectId: 'project-a', documentId: 'doc-a', pageId: 'wechat-article' }),
    knowledgeSessionKey('space-b', { projectId: 'project-a', documentId: 'doc-a', pageId: 'titles' }),
  ]
  assert.equal(new Set([a, ...names]).size, 5)
  setKnowledgeSessionBuckets(a, {
    products: [{ id: 'knowledge:product.md', label: '产品', content: '项目 A 的合成产品正文' }],
    personas: [], materials: [],
  })
  for (const other of names) {
    assert.equal(getKnowledgeSessionBuckets(other), null, `${other} must not see project A's selected reference`)
  }
  assert.equal(getKnowledgeSessionBuckets(a).products[0].content, '项目 A 的合成产品正文')
  clearKnowledgeSessionBuckets()
})
