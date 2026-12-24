import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'

const {
  verifyStudioInputKnowledgeReferences,
  knowledgeReferencesInExecutionInput,
} = await import('../../../plugins/workbench-brand/src/client/studio-knowledge-refs.ts')
const { guardStudioExecutionWithKnowledge } = await import('../../../plugins/workbench-brand/src/client/studio-knowledge-guard.ts')

const sha256 = (text) => createHash('sha256').update(text, 'utf8').digest('hex')

function fakeClient(docs, calls) {
  return {
    async meta() {
      calls.push(['meta'])
      return { configured: true, initialized: true, libraryId: 'lib-revalidate', revision: 2 }
    },
    async tree() { calls.push(['tree']); return { children: [], initialized: true } },
    async readDocument(rel) {
      calls.push(['readDocument', rel])
      if (docs[rel] instanceof Error) throw docs[rel]
      return docs[rel]
    },
  }
}

function inputWith(refs) {
  return {
    pageId: 'titles', presetId: 'no996-text', methodId: 'titles', mode: 'generate',
    form: {
      topic: '合成主题', productRefId: '', productText: '', personaRefId: '', personaText: '',
      goal: '', platform: '', params: {},
    },
    product: refs.product ?? null, persona: refs.persona ?? null, ...(refs.materials ? { materials: refs.materials } : {}),
    goal: '', goalLabel: '', platform: '', params: {}, projectId: null, spaceId: 'space-test',
  }
}

function reference(rel, content, label = '资料') {
  return { id: `knowledge:${rel}`, label, version: 'x', sourceRel: rel, contentHash: sha256(content), content }
}

test('only verified knowledge refs actually present in the execution input are revalidated; duplicates collapse and plain refs are ignored', async () => {
  const refs = [
    reference('产品.md', '旧产品内容', '产品事实'),
    reference('产品.md', '旧产品内容', '产品事实'),
    reference('素材.md', '旧素材内容', '素材'),
  ]
  const extracted = knowledgeReferencesInExecutionInput(inputWith({
    product: refs[0], persona: { id: 'host-persona', label: '普通宿主引用' }, materials: [refs[1], refs[2]],
  }))
  assert.deepEqual(extracted.map((ref) => ref.sourceRel).sort(), ['产品.md', '素材.md'])
  const none = await verifyStudioInputKnowledgeReferences({ meta: () => { throw new Error('must not call') } }, inputWith({}))
  assert.equal(none.ok, true)
})

test('fresh verified references pass and only the selected documents are read', async () => {
  const content = '# 产品事实\n合成产品容量 350ml。'
  const calls = []
  const client = fakeClient({
    '产品.md': { rel: '产品.md', content, hash: sha256(content), revision: 1, editable: true, kind: 'document', libraryId: 'lib-revalidate' },
    '未选.md': { rel: '未选.md', content: '不应读取', hash: sha256('不应读取'), revision: 1, editable: true, kind: 'document', libraryId: 'lib-revalidate' },
  }, calls)
  const result = await verifyStudioInputKnowledgeReferences(client, inputWith({
    product: reference('产品.md', content, '产品事实'),
  }))
  assert.deepEqual(result, { ok: true })
  assert.deepEqual(calls, [['meta'], ['readDocument', '产品.md']])
})

test('changed, missing or unreadable library documents fail closed with no stale excerpt sent', async () => {
  const oldContent = '旧版：容量 350ml'
  const newContent = '新版：容量 500ml'
  const calls = []
  const changed = await verifyStudioInputKnowledgeReferences(fakeClient({
    '产品.md': { rel: '产品.md', content: newContent, hash: sha256(newContent), revision: 2, editable: true, kind: 'document', libraryId: 'lib-revalidate' },
  }, calls), inputWith({ product: reference('产品.md', oldContent, '产品事实') }))
  assert.equal(changed.ok, false)
  assert.deepEqual(changed.staleLabels, ['产品事实'])
  assert.match(changed.message, /已变更或不可读/)
  assert.match(changed.message, /本次未发送模型请求/)

  const offlineCalls = []
  const offline = await verifyStudioInputKnowledgeReferences(fakeClient({
    '产品.md': new Error('离线不可读'),
  }, offlineCalls), inputWith({ materials: [reference('产品.md', oldContent, '产品事实')] }))
  assert.equal(offline.ok, false)
  assert.match(offline.message, /无法核对知识库资料「产品事实」的最新版本/)
  assert.match(offline.message, /本次未发送模型请求/)
  assert.equal(offline.message.includes('离线不可读'), true)
})

test('guarded execution adapter never calls the underlying bridge when a selected knowledge reference changed or cannot be read', async () => {
  const oldContent = '旧版：容量 350ml'
  const newContent = '新版：容量 500ml'
  let currentContent = newContent
  const calls = []
  const client = fakeClient({
    '产品.md': {
      rel: '产品.md',
      get content() { return currentContent },
      get hash() { return sha256(currentContent) },
      revision: 3, editable: true, kind: 'document', libraryId: 'lib-revalidate',
    },
  }, calls)
  const baseCalls = []
  const baseOutcome = { status: 'completed', receiptId: 'receipt-1', sessionId: 'session-1', text: '合成结果', items: [{ text: '合成结果' }] }
  const base = {
    id: 'fake-official-adapter',
    status: () => ({ state: 'ready' }),
    submit: async (input, options) => { baseCalls.push({ input, options }); return baseOutcome },
  }
  const guarded = guardStudioExecutionWithKnowledge(base, client)
  assert.equal(guarded.id, 'fake-official-adapter')
  assert.deepEqual(guarded.status(), { state: 'ready' })
  const input = inputWith({ product: reference('产品.md', oldContent, '产品事实') })
  const signal = new AbortController().signal
  const blocked = await guarded.submit(input, { signal, timeoutMs: 12345 })
  assert.equal(blocked.status, 'failed')
  assert.match(blocked.message, /已变更或不可读/)
  assert.match(blocked.message, /本次未发送模型请求/)
  assert.equal(baseCalls.length, 0, 'stale knowledge reference must never reach the official bridge')

  currentContent = oldContent
  const allowed = await guarded.submit(input, { signal, timeoutMs: 12345 })
  assert.equal(allowed, baseOutcome)
  assert.equal(baseCalls.length, 1)
  assert.equal(baseCalls[0].input, input)
  assert.equal(baseCalls[0].options.signal, signal)
  assert.equal(baseCalls[0].options.timeoutMs, 12345)
})

test('guarded execution adapter passes plain or absent knowledge references without reading the library, but blocks an unreadable selected doc', async () => {
  let baseCalls = 0
  const base = {
    id: 'fake', status: () => ({ state: 'ready' }),
    submit: async () => { baseCalls += 1; return { status: 'completed', text: 'ok' } },
  }
  const neverClient = { meta: () => { throw new Error('must not call') } }
  const plain = guardStudioExecutionWithKnowledge(base, neverClient)
  const plainOutcome = await plain.submit(inputWith({ product: { id: 'host-1', label: '普通宿主引用' } }), { signal: new AbortController().signal, timeoutMs: 100 })
  assert.equal(plainOutcome.status, 'completed')
  assert.equal(baseCalls, 1)

  const offlineCalls = []
  const offlineClient = fakeClient({ '产品.md': new Error('离线不可读') }, offlineCalls)
  const guarded = guardStudioExecutionWithKnowledge(base, offlineClient)
  const blocked = await guarded.submit(inputWith({ persona: reference('产品.md', '旧内容', '人设档案') }), { signal: new AbortController().signal, timeoutMs: 100 })
  assert.equal(blocked.status, 'failed')
  assert.match(blocked.message, /无法核对知识库资料「人设档案」的最新版本/)
  assert.match(blocked.message, /本次未发送模型请求/)
  assert.equal(baseCalls, 1, 'unreadable knowledge doc must not reach the underlying bridge')
})
