/**
 * K01 knowledge-reference tests (offline, synthetic data only).
 *
 * Covers:
 * - guard blocking explicitly selected knowledge refs with missing metadata,
 *   a lost form selection, a missing document, or a changed hash;
 * - per-item inspection that keeps every item and preserves a reason;
 * - picker loaded-reference model (loaded vs selected vs unavailable, additive
 *   load, per-item remove, explicit adopt-latest);
 * - SSR of the picker with loaded buckets and with count-only shell state.
 *
 * No real Host, network, browser storage, private data or model call is used.
 */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { visualUiStub } from './visual-ui-stub.mjs'

import { guardStudioExecutionWithKnowledge } from '../../../plugins/workbench-brand/src/client/studio-knowledge-guard.ts'
import {
  collectExecutionInputKnowledgeReferences,
  partitionKnowledgeReferences,
  verifyStudioInputKnowledgeReferences,
} from '../../../plugins/workbench-brand/src/client/studio-knowledge/refs-partition.ts'
import {
  classifyStudioReference,
  inspectKnowledgeReferences,
} from '../../../plugins/workbench-brand/src/client/studio-knowledge/refs-check.ts'
import {
  adoptLatestLoadedReference,
  applyKnowledgeInspections,
  isLoadedReferenceProblem,
  loadFailureFromInspection,
  loadedCategoriesOf,
  loadedEntryFromInspection,
  loadedReferencesFromBuckets,
  loadedReferencesOf,
  mergeLoadedReferences,
  removeLoadedReference,
  resolveLoadedKnowledgeView,
} from '../../../plugins/workbench-brand/src/client/studio-knowledge/picker-state.ts'
import {
  clearKnowledgeSessionBuckets,
  getKnowledgeSessionBuckets,
  knowledgeSessionKey,
  setKnowledgeSessionBuckets,
} from '../../../plugins/workbench-brand/src/client/studio-knowledge-session.ts'

const sha256 = (text) => createHash('sha256').update(text, 'utf8').digest('hex')

function reference(rel, content, label = '资料') {
  return {
    id: `knowledge:${rel}`,
    label,
    version: sha256(content).slice(0, 8),
    sourceRel: rel,
    contentHash: sha256(content),
    content,
  }
}

function hostFailure(message, status, code) {
  return Object.assign(new Error(message), { status, code })
}

function defaultForm() {
  return {
    topic: '合成主题',
    productRefId: '',
    productText: '',
    personaRefId: '',
    personaText: '',
    goal: '',
    platform: '',
    params: {},
  }
}

function inputWith(overrides = {}) {
  const base = {
    pageId: 'titles',
    presetId: 'no996-text',
    methodId: 'titles',
    mode: 'generate',
    form: defaultForm(),
    product: null,
    persona: null,
    goal: '',
    goalLabel: '',
    platform: '',
    params: {},
    projectId: null,
    spaceId: 'space-test',
  }
  return {
    ...base,
    ...overrides,
    form: { ...defaultForm(), ...(overrides.form ?? {}) },
  }
}

function fakeClient(docs, calls = []) {
  return {
    async meta() {
      calls.push(['meta'])
      return { configured: true, initialized: true, libraryId: 'lib-k01', revision: 2 }
    },
    async tree() {
      calls.push(['tree'])
      return { children: [], initialized: true }
    },
    async readDocument(rel) {
      calls.push(['readDocument', rel])
      const value = docs[rel]
      if (value instanceof Error) throw value
      if (!value) throw hostFailure('文档不存在', 404, 'DOCUMENT_NOT_FOUND')
      return value
    },
  }
}

function docRead(rel, content, extra = {}) {
  return {
    rel,
    content,
    hash: sha256(content),
    revision: 1,
    editable: true,
    kind: 'document',
    libraryId: 'lib-k01',
    ...extra,
  }
}

function baseAdapter(calls) {
  return {
    id: 'fake-official-adapter',
    status: () => ({ state: 'ready' }),
    submit: async (input, options) => {
      calls.push({ input, options })
      return { status: 'completed', receiptId: 'r1', text: 'ok' }
    },
  }
}

/* ------------------------- guard: invalid selections ---------------------- */

test('guard fails closed for explicitly knowledge-shaped refs with missing metadata instead of filtering them out', async () => {
  const calls = []
  const client = fakeClient({}, calls)
  const baseCalls = []
  const guarded = guardStudioExecutionWithKnowledge(baseAdapter(baseCalls), client)

  const missingHash = {
    id: 'knowledge:04-业务项目/产品.md',
    label: '产品事实',
    sourceRel: '04-业务项目/产品.md',
    content: '合成正文',
  }
  const missingRel = {
    id: 'knowledge:07-内容资产/素材.md',
    label: '素材',
    contentHash: sha256('合成正文'),
    content: '合成正文',
  }
  const mismatchedId = {
    id: 'knowledge:07-内容资产/另一个.md',
    label: '不一致',
    sourceRel: '07-内容资产/素材.md',
    contentHash: sha256('合成正文'),
    content: '合成正文',
  }

  for (const bad of [missingHash, missingRel, mismatchedId]) {
    const collected = collectExecutionInputKnowledgeReferences(inputWith({ product: bad }))
    assert.equal(collected.refs.length, 0)
    assert.equal(collected.invalid.length, 1, 'invalid explicit selection is preserved')
    assert.ok(collected.invalid[0].reason.length > 0)

    const freshness = await verifyStudioInputKnowledgeReferences(client, inputWith({ product: bad }))
    assert.equal(freshness.ok, false)
    assert.deepEqual(freshness.staleLabels, [bad.label])
    assert.match(freshness.message, /本次未发送模型请求/)
    assert.match(freshness.message, /已变更或不可读/)

    const outcome = await guarded.submit(inputWith({ product: bad }), {
      signal: new AbortController().signal,
      timeoutMs: 1000,
    })
    assert.equal(outcome.status, 'failed')
    assert.match(outcome.message, /本次未发送模型请求/)
  }
  assert.equal(calls.length, 0, 'invalid metadata never triggers a library read')
  assert.equal(baseCalls.length, 0, 'invalid selected refs never reach the underlying bridge')

  const plain = await verifyStudioInputKnowledgeReferences(
    client,
    inputWith({ product: { id: 'host-product-1', label: '普通宿主引用' } }),
  )
  assert.deepEqual(plain, { ok: true }, 'plain host-owned refs remain outside the knowledge guard')
  assert.equal(calls.length, 0)
})

test('guard blocks a knowledge reference that the form still selects but the carried input lost', async () => {
  const calls = []
  const client = fakeClient({}, calls)
  const baseCalls = []
  const guarded = guardStudioExecutionWithKnowledge(baseAdapter(baseCalls), client)

  const input = inputWith({
    form: { productRefId: 'knowledge:04-业务项目/产品.md', personaRefId: 'knowledge:01-关于我/人设.md' },
  })
  const collected = collectExecutionInputKnowledgeReferences(input)
  assert.equal(collected.invalid.length, 2)
  assert.match(collected.invalid[0].reason, /当前稿已选用该产品/)
  assert.match(collected.invalid[1].reason, /当前稿已选用该人设/)

  const parsed = await verifyStudioInputKnowledgeReferences(client, input)
  assert.equal(parsed.ok, false)
  assert.match(parsed.message, /产品资料 产品\.md/)
  assert.match(parsed.message, /人设资料 人设\.md/)
  assert.match(parsed.message, /本次未发送模型请求/)

  const outcome = await guarded.submit(input, { signal: new AbortController().signal, timeoutMs: 1000 })
  assert.equal(outcome.status, 'failed')
  assert.equal(calls.length, 0)
  assert.equal(baseCalls.length, 0)

  // A form selection that still matches the carried knowledge ref is fine.
  const matched = await verifyStudioInputKnowledgeReferences(
    fakeClient({ '04-业务项目/产品.md': docRead('04-业务项目/产品.md', '产品正文') }, []),
    inputWith({
      form: { productRefId: 'knowledge:04-业务项目/产品.md' },
      product: reference('04-业务项目/产品.md', '产品正文', '产品事实'),
    }),
  )
  assert.deepEqual(matched, { ok: true })
})

test('guard blocks missing or changed documents and reports only the failing item', async () => {
  const oldContent = '旧版：容量 350ml'
  const newContent = '新版：容量 500ml'
  const validRel = '07-内容资产/可用.md'
  const validContent = '可用素材'

  const calls = []
  const client = fakeClient({
    [validRel]: docRead(validRel, validContent),
    '04-业务项目/产品.md': docRead('04-业务项目/产品.md', newContent),
    '07-内容资产/缺失.md': hostFailure('文档不存在', 404, 'DOCUMENT_NOT_FOUND'),
  }, calls)
  const baseCalls = []
  const guarded = guardStudioExecutionWithKnowledge(baseAdapter(baseCalls), client)

  const base = {
    persona: reference(validRel, validContent, '可用素材'),
  }
  const changed = reference('04-业务项目/产品.md', oldContent, '产品事实')
  const missing = reference('07-内容资产/缺失.md', '已删除正文', '缺失素材')

  const changedInput = inputWith({ ...base, product: changed })
  const changedResult = await verifyStudioInputKnowledgeReferences(client, changedInput)
  assert.equal(changedResult.ok, false)
  assert.deepEqual(changedResult.staleLabels, ['产品事实'], 'the valid selected item is not blamed')
  assert.match(changedResult.message, /产品事实/)
  assert.doesNotMatch(changedResult.message, /可用素材/)

  const changedOutcome = await guarded.submit(changedInput, {
    signal: new AbortController().signal,
    timeoutMs: 1000,
  })
  assert.equal(changedOutcome.status, 'failed')
  assert.equal(baseCalls.length, 0)

  const missingInput = inputWith({ ...base, materials: [missing] })
  const missingResult = await verifyStudioInputKnowledgeReferences(client, missingInput)
  assert.equal(missingResult.ok, false)
  assert.deepEqual(missingResult.staleLabels, ['缺失素材'])
  assert.match(missingResult.message, /已变更或不可读/)
  assert.match(missingResult.message, /本次未发送模型请求/)
  const missingOutcome = await guarded.submit(missingInput, {
    signal: new AbortController().signal,
    timeoutMs: 1000,
  })
  assert.equal(missingOutcome.status, 'failed')
  assert.equal(baseCalls.length, 0)

  const freshInput = inputWith({
    product: reference('04-业务项目/产品.md', newContent, '产品事实'),
    persona: reference(validRel, validContent, '可用素材'),
  })
  const allowed = await guarded.submit(freshInput, {
    signal: new AbortController().signal,
    timeoutMs: 1000,
  })
  assert.equal(allowed.status, 'completed')
  assert.equal(baseCalls.length, 1, 'fresh verified refs still reach the official bridge')
})

test('guard blocks one unverifiable item while keeping the valid selection intact and never reads the catalogue', async () => {
  const goodRel = '07-内容资产/可用.md'
  const goodContent = '可用素材'
  const calls = []
  const client = fakeClient({
    [goodRel]: docRead(goodRel, goodContent),
    '07-内容资产/不可读.md': new Error('离线不可读'),
  }, calls)
  const input = inputWith({
    materials: [
      reference(goodRel, goodContent, '可用素材'),
      reference('07-内容资产/不可读.md', '旧正文', '离线素材'),
    ],
  })
  const result = await verifyStudioInputKnowledgeReferences(client, input)
  assert.equal(result.ok, false)
  assert.deepEqual(result.staleLabels, ['离线素材'])
  assert.match(result.message, /无法核对知识库资料「离线素材」的最新版本/)
  assert.match(result.message, /离线不可读/)
  assert.match(result.message, /本次未发送模型请求/)
  assert.equal(calls.some((call) => call[0] === 'tree'), false, 'no catalogue fallback is attempted')
  assert.deepEqual(
    calls.filter((call) => call[0] === 'readDocument').map((call) => call[1]).sort(),
    ['07-内容资产/不可读.md', goodRel],
    'only the two explicitly selected documents were read',
  )
  assert.equal(
    (result.staleLabels ?? []).includes('可用素材'),
    false,
    'the readable selected item is not reported as unavailable',
  )
})

/* ---------------------- per-item inspection / statuses ------------------- */

test('inspectKnowledgeReferences returns one honest state per item and never drops, reorders or silently updates', async () => {
  const goodRel = '07-内容资产/可用.md'
  const changedRel = '04-业务项目/产品.md'
  const missingRel = '07-内容资产/缺失.md'
  const unreadableRel = '07-内容资产/离线.md'
  const goodContent = '可用正文'
  const oldContent = '旧版产品正文'
  const newContent = '新版产品正文'
  const docs = {
    [goodRel]: docRead(goodRel, goodContent),
    [changedRel]: docRead(changedRel, newContent),
    [missingRel]: hostFailure('文档不存在', 404, 'DOCUMENT_NOT_FOUND'),
    [unreadableRel]: new Error('离线不可读'),
  }
  const inputs = [
    { rel: goodRel, label: '可用素材', expectedHash: sha256(goodContent) },
    { rel: changedRel, label: '产品事实', expectedHash: sha256(oldContent) },
    { rel: missingRel, label: '缺失素材', expectedHash: sha256('旧正文') },
    { rel: unreadableRel, label: '离线素材', expectedHash: sha256('旧正文') },
    { rel: '07-内容资产/缺少哈希.md', label: '缺少哈希', expectedHash: '' },
    { rel: '07-内容资产/首次载入.md', label: '首次载入' },
  ]
  const calls = []
  docs['07-内容资产/首次载入.md'] = docRead('07-内容资产/首次载入.md', '首次正文')
  const result = await inspectKnowledgeReferences(fakeClient(docs, calls), inputs)

  assert.deepEqual(result.map((item) => item.rel), inputs.map((item) => item.rel), 'no item is filtered or reordered')
  assert.deepEqual(result.map((item) => item.state), ['verified', 'changed', 'missing', 'unreadable', 'invalid', 'verified'])

  assert.equal(result[0].currentHash, sha256(goodContent))
  assert.equal(result[0].latestReference.content, goodContent, 'verified inspection exposes the read version')

  assert.equal(result[1].storedHash, sha256(oldContent))
  assert.equal(result[1].currentHash, sha256(newContent))
  assert.equal(result[1].latestReference.content, newContent)
  assert.match(result[1].reason, /未自动替换/)
  assert.equal(calls.some((call) => call[0] === 'readDocument' && call[1] === changedRel), true)

  assert.equal(result[2].state, 'missing')
  assert.equal(result[2].storedHash, sha256('旧正文'), 'local hash is preserved even when the item is missing')
  assert.match(result[2].reason, /文档不存在/)

  assert.equal(result[3].state, 'unreadable')
  assert.match(result[3].reason, /离线不可读/)
  assert.equal(result[3].storedHash, sha256('旧正文'))

  assert.equal(result[4].state, 'invalid')
  assert.match(result[4].reason, /缺少内容哈希/)
  assert.equal(calls.some((call) => call[0] === 'readDocument' && call[1] === '07-内容资产/缺少哈希.md'), false)
  assert.equal(result[4].latestReference, undefined)

  assert.equal(result[5].state, 'verified')
  assert.equal(result[5].storedHash, undefined, 'a fresh load does not invent a stored hash')
  assert.equal(result[5].latestReference.content, '首次正文')
})

test('classifyStudioReference keeps invalid knowledge shapes explicit and leaves plain host refs alone', () => {
  const content = '合成正文'
  assert.deepEqual(classifyStudioReference({ id: 'host-1', label: '普通宿主引用' }), { kind: 'plain' })
  const verified = classifyStudioReference({
    id: 'knowledge:a.md', label: 'A', sourceRel: 'a.md', contentHash: sha256(content).toUpperCase(), content,
  })
  assert.equal(verified.kind, 'verified')
  assert.equal(verified.hash, sha256(content), 'hash is normalized to lower case for comparison')

  const missingHash = classifyStudioReference({ id: 'knowledge:a.md', label: 'A', sourceRel: 'a.md', content })
  assert.equal(missingHash.kind, 'invalid')
  assert.equal(missingHash.reason, '缺少内容哈希，无法核对')

  const missingRel = classifyStudioReference({ id: 'knowledge:a.md', label: 'A', contentHash: sha256(content), content })
  assert.equal(missingRel.kind, 'invalid')
  assert.equal(missingRel.reason, '缺少知识库来源路径，无法核对')

  const mismatch = classifyStudioReference({
    id: 'knowledge:a.md', label: 'A', sourceRel: 'b.md', contentHash: sha256(content), content,
  })
  assert.equal(mismatch.kind, 'invalid')
  assert.equal(mismatch.reason, '引用标识与来源路径不一致，无法核对')
})

/* ---------------------- picker model: loaded vs selected ----------------- */

test('loaded-view model separates library entries, selected checkboxes and shell-only counts', () => {
  const a = reference('a.md', 'A 正文', 'A')
  const b = reference('b.md', 'B 正文', 'B')
  const buckets = { products: [a], personas: [], materials: [b] }

  const flattened = loadedReferencesFromBuckets(buckets)
  assert.deepEqual(flattened.map((entry) => [entry.reference.sourceRel, entry.category, entry.state]), [
    ['a.md', 'product', 'loaded'],
    ['b.md', 'material', 'loaded'],
  ])

  const unknown = resolveLoadedKnowledgeView({ loadedCount: 2, local: null })
  assert.deepEqual(unknown, { entries: [], count: 2, known: false }, 'a count without identities is never guessed')

  const local = [{ reference: a, category: 'product', state: 'loaded', reason: '' }]
  const localKnown = resolveLoadedKnowledgeView({ loadedCount: 1, local })
  assert.equal(localKnown.known, true)
  assert.equal(localKnown.entries.length, 1)

  const localMismatch = resolveLoadedKnowledgeView({ loadedCount: 2, local })
  assert.equal(localMismatch.known, false, 'a count mismatch is not reconciled by inventing a second item')
  assert.equal(localMismatch.entries.length, 0)

  const shellBuckets = resolveLoadedKnowledgeView({
    loadedBuckets: buckets,
    loadedCount: 99,
    local: null,
  })
  assert.equal(shellBuckets.known, true)
  assert.equal(shellBuckets.count, 2, 'shell buckets are authoritative over a stale count')
  assert.deepEqual(shellBuckets.entries.map((entry) => entry.reference.sourceRel), ['a.md', 'b.md'])

  const cleared = resolveLoadedKnowledgeView({ loadedCount: 0, local: [local[0]] })
  assert.deepEqual(cleared, { entries: [], count: 0, known: true })

  // A previously inspected status survives for the same hash but not for a
  // replacement version from the shell.
  const changed = applyKnowledgeInspections(flattened, [
    { rel: 'a.md', label: 'A', state: 'changed', reason: '哈希变化', storedHash: a.contentHash, currentHash: sha256('A2'), latestReference: reference('a.md', 'A2', 'A') },
  ])
  const carried = loadedReferencesFromBuckets(buckets, changed)
  assert.equal(carried[0].state, 'changed')
  assert.equal(carried[1].state, 'loaded')
  const replaced = loadedReferencesFromBuckets(
    { products: [reference('a.md', 'A3', 'A')], personas: [], materials: [b] },
    changed,
  )
  assert.equal(replaced[0].state, 'loaded', 'a new hash is not marked stale from the old entry')
  assert.equal(replaced[0].reference.contentHash, sha256('A3'))
})

test('loaded merge is additive, per-item removal keeps the rest, and adopt-latest is explicit', () => {
  const a = reference('a.md', 'A 正文', 'A')
  const b = reference('b.md', 'B 正文', 'B')
  const a2 = reference('a.md', 'A 新正文', 'A')
  const entry = (ref, category = 'material', state = 'loaded') => ({ reference: ref, category, state, reason: '' })

  const first = loadedReferencesFromBuckets({ products: [], personas: [], materials: [a] })
  const second = loadedReferencesFromBuckets({ products: [], personas: [], materials: [b] })
  const merged = mergeLoadedReferences(first, second)
  assert.deepEqual(merged.map((item) => item.reference.sourceRel), ['a.md', 'b.md'], 'loading b does not silently drop a')

  const removed = removeLoadedReference(merged, 'a.md')
  assert.deepEqual(removed.map((item) => item.reference.sourceRel), ['b.md'])
  assert.deepEqual(removeLoadedReference(removed, 'not-loaded.md'), removed, 'removing an absent item keeps every loaded reference')

  assert.deepEqual(loadedReferencesOf(merged).map((item) => item.label), ['A', 'B'])
  assert.deepEqual(loadedCategoriesOf(merged), { 'a.md': 'material', 'b.md': 'material' })

  const inspected = applyKnowledgeInspections(merged, [
    {
      rel: 'a.md',
      label: 'A',
      state: 'changed',
      reason: '知识库中的正文哈希已变化；未自动替换当前引用',
      storedHash: sha256('A 正文'),
      currentHash: sha256('A 新正文'),
      latestReference: a2,
    },
    { rel: 'b.md', label: 'B', state: 'missing', reason: '文档不存在', storedHash: sha256('B 正文') },
  ])
  assert.equal(inspected[0].state, 'changed')
  assert.equal(inspected[0].reference.content, 'A 正文', 'recheck never replaces the local content')
  assert.equal(inspected[0].latestReference.content, 'A 新正文')
  assert.equal(inspected[0].storedHash, sha256('A 正文'))
  assert.equal(inspected[0].currentHash, sha256('A 新正文'))
  assert.equal(inspected[1].state, 'missing')
  assert.equal(inspected[1].reason, '文档不存在')
  assert.equal(inspected[1].latestReference, undefined)

  const adopted = adoptLatestLoadedReference(inspected, 'a.md')
  assert.notEqual(adopted, inspected)
  assert.equal(adopted[0].state, 'loaded')
  assert.equal(adopted[0].reference.content, 'A 新正文')
  assert.equal(adopted[1].state, 'missing', 'other items are untouched')
  assert.equal(adoptLatestLoadedReference(inspected, 'b.md'), inspected, 'no latest version -> no adoption')
  assert.equal(adoptLatestLoadedReference(adopted, 'a.md'), adopted, 'already adopted -> no-op')

  assert.equal(isLoadedReferenceProblem('loaded'), false)
  assert.equal(isLoadedReferenceProblem('verified'), false)
  for (const state of ['changed', 'missing', 'unreadable', 'invalid']) {
    assert.equal(isLoadedReferenceProblem(state), true, `${state} is a problem`)
  }

  // Fresh-load inspections become loaded entries; failed ones stay as failures.
  const fresh = loadedEntryFromInspection(
    { rel: 'a.md', label: 'A', state: 'verified', reason: '', latestReference: a },
    'product',
  )
  assert.equal(fresh.state, 'loaded')
  assert.equal(fresh.category, 'product')
  assert.equal(
    loadedEntryFromInspection({ rel: 'a.md', label: 'A', state: 'changed', reason: 'x', latestReference: a2 }, 'product'),
    null,
    'changed items require an explicit adopt action',
  )
  const failure = loadFailureFromInspection(
    { rel: 'b.md', label: 'B', state: 'missing', reason: '文档不存在' },
    'material',
  )
  assert.deepEqual(failure, { rel: 'b.md', name: 'B', category: 'material', state: 'missing', reason: '文档不存在' })

  // A "loaded" entry for a different version is never overwritten by a stale
  // inspection result for the old version.
  const verifiedAgain = applyKnowledgeInspections(inspected, [
    { rel: 'a.md', label: 'A', state: 'verified', reason: '', storedHash: sha256('A 正文') },
  ])
  assert.equal(verifiedAgain[0].state, 'verified', 'an inspection for the stored hash is applied')
  assert.equal(verifiedAgain[0].latestReference, undefined, 'a verified local version has no newer version to adopt')
  const adoptedThenStale = applyKnowledgeInspections(adopted, [
    { rel: 'a.md', label: 'A', state: 'changed', reason: 'old', storedHash: sha256('A 正文') },
  ])
  assert.equal(adoptedThenStale[0].reference.content, 'A 新正文')
  assert.equal(adoptedThenStale[0].state, 'loaded', 'stale inspection for the previous hash is ignored')
})

test('per-item removal round-trips through the work-keyed session buckets without touching another work key', () => {
  clearKnowledgeSessionBuckets()
  const key = knowledgeSessionKey('space-k01', { projectId: 'p1', documentId: 'd1', pageId: 'titles' })
  const other = knowledgeSessionKey('space-k01', { projectId: 'p1', documentId: 'd1', pageId: 'wechat-article' })
  const a = reference('04-业务项目/产品.md', '产品正文', '产品')
  const b = reference('07-内容资产/素材.md', '素材正文', '素材')
  const buckets = partitionKnowledgeReferences([a, b], { '04-业务项目/产品.md': 'product', '07-内容资产/素材.md': 'material' })
  setKnowledgeSessionBuckets(key, buckets)
  setKnowledgeSessionBuckets(other, { products: [a], personas: [], materials: [] })

  const view = resolveLoadedKnowledgeView({
    loadedBuckets: getKnowledgeSessionBuckets(key),
    loadedCount: 2,
    local: null,
  })
  assert.equal(view.known, true)
  const remaining = removeLoadedReference(view.entries, '07-内容资产/素材.md')
  assert.deepEqual(remaining.map((entry) => entry.reference.sourceRel), ['04-业务项目/产品.md'])

  const nextBuckets = partitionKnowledgeReferences(
    loadedReferencesOf(remaining),
    loadedCategoriesOf(remaining),
  )
  setKnowledgeSessionBuckets(key, nextBuckets)
  assert.deepEqual(getKnowledgeSessionBuckets(key).products.map((item) => item.sourceRel), ['04-业务项目/产品.md'])
  assert.deepEqual(getKnowledgeSessionBuckets(key).materials, [])
  assert.deepEqual(
    getKnowledgeSessionBuckets(other).products.map((item) => item.sourceRel),
    ['04-业务项目/产品.md'],
    'another page work key keeps its own selection',
  )
  clearKnowledgeSessionBuckets()
})

/* ------------------------------- SSR -------------------------------------- */

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const requireFromRepo = createRequire(join(repoRoot, 'package.json'))
const React = requireFromRepo('react')
const { renderToStaticMarkup } = requireFromRepo('react-dom/server')

const ssrBundle = await build({
  stdin: {
    contents: [
      "export { StudioKnowledgePicker } from './studio-knowledge-picker.tsx'",
      "export { KnowledgePickerPanel } from './studio-knowledge/PickerPanel.tsx'",
    ].join('\n'),
    resolveDir: join(repoRoot, 'plugins/workbench-brand/src/client'),
    loader: 'tsx',
  },
  bundle: true,
  write: false,
  format: 'cjs',
  platform: 'node',
  target: 'node20',
  jsx: 'automatic',
  loader: { '.css': 'text' },
  external: ['react', 'react/jsx-runtime'],
  plugins: [visualUiStub()],
  logLevel: 'silent',
})
const ssrModule = { exports: {} }
new Function('require', 'module', 'exports', ssrBundle.outputFiles[0].text)(
  requireFromRepo,
  ssrModule,
  ssrModule.exports,
)
const { StudioKnowledgePicker, KnowledgePickerPanel } = ssrModule.exports

function ssrClient() {
  const calls = []
  const client = {
    async meta() { calls.push('meta'); return {} },
    async tree() { calls.push('tree'); return { children: [], initialized: true } },
    async readDocument() { calls.push('readDocument'); return {} },
  }
  return { client, calls }
}

test('picker SSR shows loaded buckets with per-item controls without fetching, and never guesses from a count', () => {
  const { client, calls } = ssrClient()
  const a = reference('04-业务项目/产品.md', '产品正文', '产品事实')
  const b = reference('07-内容资产/素材.md', '素材正文', '素材')
  const html = renderToStaticMarkup(
    React.createElement(StudioKnowledgePicker, {
      client,
      onApply: () => { throw new Error('must not fire during SSR') },
      onClearLoaded: () => { throw new Error('must not fire during SSR') },
      loadedCount: 2,
      loadedBuckets: { products: [a], personas: [], materials: [b] },
      compact: true,
      defaultOpen: true,
    }),
  )
  assert.match(html, /data-studio-knowledge-loaded-section/)
  assert.match(html, /本稿已载入引用（2）/)
  assert.match(html, /data-studio-knowledge-loaded-item="04-业务项目\/产品\.md"/)
  assert.match(html, /data-studio-knowledge-loaded-item="07-内容资产\/素材\.md"/)
  assert.match(html, /data-studio-knowledge-loaded-state="loaded"/)
  assert.match(html, /已载入（载入时已校验）/)
  assert.match(html, /data-studio-knowledge-remove-loaded="04-业务项目\/产品\.md"/)
  assert.match(html, /data-studio-knowledge-remove-loaded="07-内容资产\/素材\.md"/)
  assert.match(html, /data-studio-knowledge-recheck=""/)
  assert.equal(html.includes('data-studio-knowledge-loaded-unknown'), false)
  assert.equal(calls.length, 0, 'SSR never reads the library')

  const countOnly = renderToStaticMarkup(
    React.createElement(StudioKnowledgePicker, {
      client,
      onApply: () => { throw new Error('must not fire during SSR') },
      onClearLoaded: () => { throw new Error('must not fire during SSR') },
      loadedCount: 2,
      compact: true,
      defaultOpen: true,
    }),
  )
  assert.match(countOnly, /data-studio-knowledge-loaded-unknown/)
  assert.match(countOnly, /只知道数量/)
  assert.equal(countOnly.includes('data-studio-knowledge-remove-loaded'), false, 'no per-item control without identities')
  assert.equal(countOnly.includes('data-studio-knowledge-recheck='), false)
  assert.match(countOnly, /data-studio-knowledge-load=""[^>]*disabled=""/, 'adding refs is blocked while existing refs are unknown')
  assert.match(countOnly, /data-studio-knowledge-loaded-count="2"/)
  assert.equal(calls.length, 0, 'count-only SSR still performs no Host call')
})

test('picker panel SSR renders changed, missing and failed items with explicit reasons and actions', () => {
  const noop = () => {}
  const aOld = reference('04-业务项目/产品.md', '旧产品正文', '产品事实')
  const aNew = reference('04-业务项目/产品.md', '新产品正文', '产品事实')
  const b = reference('07-内容资产/素材.md', '素材正文', '素材')
  const entries = [
    { rel: '04-业务项目/产品.md', name: '产品.md', path: '04-业务项目', suggestedCategory: 'product' },
    { rel: '07-内容资产/素材.md', name: '素材.md', path: '07-内容资产', suggestedCategory: 'material' },
  ]
  const html = renderToStaticMarkup(
    React.createElement(KnowledgePickerPanel, {
      uid: 'u-k01',
      panelId: 'p-k01',
      panelRef: { current: null },
      compact: true,
      entries,
      selected: { '04-业务项目/产品.md': true },
      categories: { '04-业务项目/产品.md': 'product' },
      phase: 'ready',
      error: null,
      receipt: null,
      busy: false,
      selectedCount: 1,
      overLimit: false,
      loadedCount: 2,
      loadedEntries: [
        {
          reference: aOld,
          category: 'product',
          state: 'changed',
          reason: '知识库中的正文哈希已变化；未自动替换当前引用',
          storedHash: sha256('旧产品正文'),
          currentHash: sha256('新产品正文'),
          currentVersion: sha256('新产品正文').slice(0, 8),
          latestReference: aNew,
        },
        {
          reference: b,
          category: 'material',
          state: 'missing',
          reason: '文档不存在',
          storedHash: sha256('素材正文'),
        },
      ],
      loadedKnown: true,
      failures: [
        {
          rel: '07-内容资产/失败.md',
          name: '失败.md',
          category: 'material',
          state: 'unreadable',
          reason: '离线不可读',
        },
      ],
      onRefresh: noop,
      onClearSelection: noop,
      onClearLoaded: noop,
      onToggle: noop,
      onCategoryChange: noop,
      onLoadSelected: noop,
      onRemoveLoaded: noop,
      onRecheckLoaded: noop,
      onAdoptLatest: noop,
      onRetryFailure: noop,
      onRemoveFailure: noop,
      onClose: noop,
    }),
  )
  assert.match(html, /data-studio-knowledge-loaded-item="04-业务项目\/产品\.md"/)
  assert.match(html, /data-studio-knowledge-loaded-state="changed"/)
  assert.match(html, /库中已变更/)
  assert.match(html, /data-studio-knowledge-loaded-reason="04-业务项目\/产品\.md"/)
  assert.match(html, /未自动替换当前引用/)
  assert.match(html, /data-studio-knowledge-loaded-diff="04-业务项目\/产品\.md"/)
  assert.match(html, /本地版本 [0-9a-f]{8} → 库中当前版本 [0-9a-f]{8}/)
  assert.match(html, /data-studio-knowledge-adopt-latest="04-业务项目\/产品\.md"/)
  assert.match(html, /改用最新版本/)
  assert.match(html, /data-studio-knowledge-loaded-state="missing"/)
  assert.match(html, /已不存在/)
  assert.match(html, /data-studio-knowledge-remove-loaded="07-内容资产\/素材\.md"/)
  assert.match(html, /data-studio-knowledge-failures/)
  assert.match(html, /未载入（1）/)
  assert.match(html, /data-studio-knowledge-failure="07-内容资产\/失败\.md"/)
  assert.match(html, /data-studio-knowledge-failure-reason="07-内容资产\/失败\.md"/)
  assert.match(html, /离线不可读/)
  assert.match(html, /data-studio-knowledge-retry-failure="07-内容资产\/失败\.md"/)
  assert.match(html, /data-studio-knowledge-remove-failure="07-内容资产\/失败\.md"/)
  assert.match(html, /data-studio-knowledge-doc="07-内容资产\/素材\.md"/)
  assert.match(html, /data-studio-knowledge-doc-loaded="04-业务项目\/产品\.md"/)
  assert.match(html, /已在本稿引用/)
  assert.match(html, /data-studio-knowledge-check="04-业务项目\/产品\.md"[^>]*checked=""/)
  assert.match(html, /data-studio-knowledge-selected-count="1"/)
  assert.doesNotMatch(html, /不允许|dead control/)
})

/* --------------------- optional headless browser ------------------------- */

function chromiumExecutablePath() {
  if (process.env.CHROME_PATH && existsSync(process.env.CHROME_PATH)) return process.env.CHROME_PATH
  try {
    const candidate = requireFromRepo('playwright-core').chromium.executablePath()
    if (typeof candidate === 'string' && existsSync(candidate)) return candidate
    const localAppData = process.env.LOCALAPPDATA ?? join(homedir(), 'AppData', 'Local')
    const bases = [
      process.env.PLAYWRIGHT_BROWSERS_PATH,
      join(localAppData, 'ms-playwright'),
    ].filter((value) => typeof value === 'string' && value.length > 0)
    for (const base of bases) {
      let entries = []
      try {
        entries = readdirSync(base).filter((name) => name.startsWith('chromium-')).sort().reverse()
      } catch {
        continue
      }
      for (const entry of entries) {
        for (const parts of [
          ['chrome-win64', 'chrome.exe'],
          ['chrome-win', 'headless_shell.exe'],
          ['chrome-linux', 'chrome'],
          ['chrome-mac', 'Chromium.app', 'Contents', 'MacOS', 'Chromium'],
        ]) {
          const found = join(base, entry, ...parts)
          if (existsSync(found)) return found
        }
      }
    }
    return null
  } catch {
    return null
  }
}

const browserExecutable = chromiumExecutablePath()

test(
  'browser picker adds without dropping, removes one item, rechecks without swapping, adopts latest explicitly and keeps failed items for reselect',
  { skip: browserExecutable ? false : 'no local Chromium executable available' },
  async () => {
    const a = '04-业务项目/产品.md'
    const b = '07-内容资产/素材.md'
    const c = '07-内容资产/失败后成功.md'
    const aOldContent = '产品旧正文'
    const aNewContent = '产品新正文'
    const bContent = '素材正文'
    const cContent = '稍后可读取的正文'
    const hashAOld = sha256(aOldContent)
    const hashANew = sha256(aNewContent)
    const hashB = sha256(bContent)
    const hashC = sha256(cContent)
    const harness = `
      import React, { useState } from 'react'
      import { createRoot } from 'react-dom/client'
      import { StudioKnowledgePicker } from './studio-knowledge-picker.tsx'

      window.__calls = []
      window.__applied = null
      window.__tree = { children: [], initialized: true }
      window.__docs = {}
      const client = {
        async meta() {
          window.__calls.push(['meta'])
          return { configured: true, initialized: true, libraryId: 'lib-k01-ui', revision: 1 }
        },
        async tree() {
          window.__calls.push(['tree'])
          return window.__tree
        },
        async readDocument(rel) {
          window.__calls.push(['readDocument', rel])
          const doc = window.__docs[rel]
          if (!doc) {
            const error = new Error('文档不存在')
            error.status = 404
            error.code = 'DOCUMENT_NOT_FOUND'
            throw error
          }
          return doc
        },
      }
      function bucketsOf(references, categories) {
        const buckets = { products: [], personas: [], materials: [] }
        for (const ref of references) {
          const category = categories[ref.sourceRel]
          if (category === 'product') buckets.products.push(ref)
          else if (category === 'persona') buckets.personas.push(ref)
          else buckets.materials.push(ref)
        }
        return buckets
      }
      function Harness() {
        const [applied, setApplied] = useState(null)
        return React.createElement(
          'div',
          { style: { padding: 16, boxSizing: 'border-box' } },
          React.createElement(
            'div',
            { style: { display: 'flex', justifyContent: 'flex-end', width: '100%' } },
            React.createElement(StudioKnowledgePicker, {
            client,
            compact: true,
            loadedCount: applied ? applied.references.length : 0,
            loadedBuckets: applied ? bucketsOf(applied.references, applied.categories) : null,
            onApply(references, categories) {
              const next = {
                references: references.map((ref) => ({
                  id: ref.id,
                  label: ref.label,
                  sourceRel: ref.sourceRel,
                  contentHash: ref.contentHash,
                  content: ref.content,
                })),
                categories: { ...categories },
              }
              window.__applied = next
              setApplied(next)
            },
            onClearLoaded() {
              window.__applied = null
              setApplied(null)
            },
            }),
          ),
          applied
            ? React.createElement(
                'pre',
                {
                  'data-test-applied': '',
                  style: { whiteSpace: 'pre-wrap', wordBreak: 'break-all', maxWidth: '100%' },
                },
                JSON.stringify(applied),
              )
            : null,
        )
      }
      createRoot(document.getElementById('root')).render(React.createElement(Harness))
    `
    const bundle = await build({
      stdin: {
        contents: harness,
        resolveDir: join(repoRoot, 'plugins/workbench-brand/src/client'),
        loader: 'tsx',
      },
      bundle: true,
      write: false,
      format: 'iife',
      platform: 'browser',
      target: 'es2022',
      jsx: 'automatic',
      loader: { '.css': 'text' },
      plugins: [visualUiStub()],
      define: { 'process.env.NODE_ENV': '"production"' },
      logLevel: 'silent',
    })
    const { chromium } = await import('playwright-core')
    const browser = await chromium.launch({
      executablePath: browserExecutable,
      headless: true,
      args: ['--no-sandbox'],
    })
    try {
      const page = await browser.newPage({ viewport: { width: 1400, height: 1200 } })
      const externalRequests = []
      await page.route('**/*', (route) => {
        externalRequests.push(route.request().url())
        return route.abort()
      })
      await page.setContent('<!doctype html><html><body><div id="root"></div></body></html>')
      await page.addScriptTag({ content: bundle.outputFiles[0].text })
      await page.waitForSelector('[data-studio-knowledge-trigger]')

      const node = (rel, name) => ({ type: 'file', rel, name, kind: 'document', editable: true })
      await page.evaluate(({ a, b, c, aOldContent, bContent, hashAOld, hashB, hashC }) => {
        const node = (rel, name) => ({ type: 'file', rel, name, kind: 'document', editable: true })
        window.__tree = {
          children: [
            node(a, '产品.md'),
            node(b, '素材.md'),
            node(c, '失败后成功.md'),
          ],
          initialized: true,
        }
        window.__docs = {
          [a]: { rel: a, content: aOldContent, hash: hashAOld, revision: 1, libraryId: 'lib-k01-ui' },
          [b]: { rel: b, content: bContent, hash: hashB, revision: 1, libraryId: 'lib-k01-ui' },
        }
        window.__docC = { rel: c, content: '稍后可读取的正文', hash: hashC, revision: 1, libraryId: 'lib-k01-ui' }
      }, { a, b, c, aOldContent, bContent, hashAOld, hashB, hashC })

      await page.click('[data-studio-knowledge-trigger]')
      await page.waitForSelector(`[data-studio-knowledge-doc="${a}"]`)

      // 1. Load a, then load b: the work keeps both references.
      await page.check(`[data-studio-knowledge-check="${a}"]`)
      await page.click('[data-studio-knowledge-load]')
      await page.waitForSelector(`[data-studio-knowledge-loaded-item="${a}"]`)
      await page.check(`[data-studio-knowledge-check="${b}"]`)
      await page.click('[data-studio-knowledge-load]')
      await page.waitForFunction(() => document.querySelectorAll('[data-studio-knowledge-loaded-item]').length === 2)
      let applied = await page.evaluate(() => window.__applied)
      assert.deepEqual(applied.references.map((ref) => ref.sourceRel), [a, b], 'loading b must not drop a')
      let readCalls = await page.evaluate(() => window.__calls.filter((call) => call[0] === 'readDocument').map((call) => call[1]))
      assert.deepEqual(readCalls, [a, b], 'each selected document is read once; no catalogue document is read')

      // 2. Recheck sees the changed library version but keeps the local old
      // content/hash until the user explicitly adopts it.
      await page.evaluate(({ a, aNewContent, hashANew }) => {
        window.__docs[a] = { rel: a, content: aNewContent, hash: hashANew, revision: 2, libraryId: 'lib-k01-ui' }
      }, { a, aNewContent, hashANew })
      await page.click('[data-studio-knowledge-recheck]')
      await page.waitForSelector(`[data-studio-knowledge-loaded-item="${a}"][data-studio-knowledge-loaded-state="changed"]`)
      const changedText = await page.textContent(`[data-studio-knowledge-loaded-item="${a}"]`)
      assert.match(changedText, /库中已变更/)
      assert.match(changedText, /未自动替换/)
      const diffText = await page.textContent(`[data-studio-knowledge-loaded-diff="${a}"]`)
      assert.match(diffText, new RegExp(hashAOld.slice(0, 8)))
      assert.match(diffText, new RegExp(hashANew.slice(0, 8)))
      applied = await page.evaluate(() => window.__applied)
      assert.equal(applied.references.find((ref) => ref.sourceRel === a).contentHash, hashAOld, 'recheck never swaps the verified local ref')
      assert.equal(applied.references.length, 2)

      await page.click(`[data-studio-knowledge-adopt-latest="${a}"]`)
      await page.waitForFunction(
        ({ a, hashANew }) => window.__applied?.references.find((ref) => ref.sourceRel === a)?.contentHash === hashANew,
        { a, hashANew },
      )
      applied = await page.evaluate(() => window.__applied)
      assert.equal(applied.references.find((ref) => ref.sourceRel === a).content, aNewContent)
      assert.equal(applied.references.length, 2, 'adopting latest keeps the other loaded ref')
      assert.equal(applied.references.find((ref) => ref.sourceRel === b).contentHash, hashB)
      await page.waitForSelector(`[data-studio-knowledge-loaded-item="${a}"][data-studio-knowledge-loaded-state="loaded"]`)

      // 3. Remove one loaded reference: only that reference leaves the work.
      await page.uncheck(`[data-studio-knowledge-check="${b}"]`)
      await page.click(`[data-studio-knowledge-remove-loaded="${b}"]`)
      await page.waitForFunction((b) => window.__applied && !window.__applied.references.some((ref) => ref.sourceRel === b), b)
      applied = await page.evaluate(() => window.__applied)
      assert.deepEqual(applied.references.map((ref) => ref.sourceRel), [a])
      assert.equal(await page.locator(`[data-studio-knowledge-loaded-item="${b}"]`).count(), 0)
      assert.equal(await page.isChecked(`[data-studio-knowledge-check="${b}"]`), false)

      // 4. A failed explicit load stays visible with its reason, is not applied,
      // and can be removed; after the document becomes readable it can be selected again.
      await page.check(`[data-studio-knowledge-check="${c}"]`)
      await page.click('[data-studio-knowledge-load]')
      await page.waitForSelector(`[data-studio-knowledge-failure="${c}"]`)
      const failureText = await page.textContent(`[data-studio-knowledge-failure="${c}"]`)
      assert.match(failureText, /文档不存在/)
      applied = await page.evaluate(() => window.__applied)
      assert.deepEqual(applied.references.map((ref) => ref.sourceRel), [a], 'failed load never changes applied references')
      assert.equal(await page.locator(`[data-studio-knowledge-loaded-item="${c}"]`).count(), 0)

      await page.click(`[data-studio-knowledge-remove-failure="${c}"]`)
      await page.waitForSelector(`[data-studio-knowledge-failure="${c}"]`, { state: 'detached' })
      assert.equal(await page.isChecked(`[data-studio-knowledge-check="${c}"]`), false, 'removing a failure unchecks it')

      await page.evaluate(({ c }) => { window.__docs[c] = window.__docC }, { c })
      await page.check(`[data-studio-knowledge-check="${c}"]`)
      await page.click('[data-studio-knowledge-load]')
      await page.waitForSelector(`[data-studio-knowledge-loaded-item="${c}"]`)
      await page.waitForFunction(() => document.querySelectorAll('[data-studio-knowledge-loaded-item]').length === 2)
      applied = await page.evaluate(() => window.__applied)
      assert.deepEqual(applied.references.map((ref) => ref.sourceRel), [a, c])
      assert.equal(applied.references.find((ref) => ref.sourceRel === c).contentHash, hashC)
      assert.equal(await page.locator('[data-studio-knowledge-loaded-count]').getAttribute('data-studio-knowledge-loaded-count'), '2')
      assert.deepEqual(externalRequests, [], 'the isolated page issued no network request')
    } finally {
      await browser.close()
    }
  },
)
