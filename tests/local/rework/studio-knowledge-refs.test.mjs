/**
 * Offline tests for explicit knowledge-document references in creative pages.
 *
 * Synthetic client/fetch-less stubs only: no real Host, network, file system
 * data or model call is used. Covers the bounded document index, selective
 * verified loading, rejection/truncation rules, prompt sections, and SSR of
 * the picker trigger (no Host call during render).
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

import {
  KNOWLEDGE_REFERENCE_CATEGORIES,
  KNOWLEDGE_REFERENCE_CATEGORY_LABELS,
  MAX_KNOWLEDGE_DOCUMENT_BYTES,
  MAX_KNOWLEDGE_DOCUMENT_CHARS,
  MAX_KNOWLEDGE_DOCUMENT_OPTIONS,
  MAX_KNOWLEDGE_REFERENCE_CHARS,
  MAX_KNOWLEDGE_REFERENCES,
  StudioKnowledgeRefsError,
  boundKnowledgeReferenceContent,
  createKnowledgeReference,
  knowledgeDocumentName,
  listKnowledgeDocuments,
  loadKnowledgeReferences,
  partitionKnowledgeReferences,
  suggestKnowledgeReferenceCategory,
} from '../../../plugins/workbench-brand/src/client/studio-knowledge-refs.ts'
import { prepareStudioAction } from '../../../plugins/workbench-brand/src/client/studios/studio-action.ts'
const buildStudioPrompt=input=>prepareStudioAction({...input,actionId:`${input.pageId}:generate`,params:{audience:'通勤者',...input.params}}).request

const sha256 = (text) => createHash('sha256').update(text, 'utf8').digest('hex')

async function categoryLabel(page, rel) {
  return page.locator(`[data-studio-knowledge-category="${rel}"] .wb-select__value`).textContent()
}

function createStubClient(options = {}) {
  const calls = []
  const state = {
    metaCalls: 0,
    treeCalls: 0,
    projectsCalls: 0,
    readCalls: [],
  }
  const meta = options.meta ?? { configured: true, initialized: true, libraryId: 'lib-test', revision: 5 }
  const tree = options.tree ?? { children: [], initialized: true }
  const reads = options.reads ?? {}
  const readDocument = options.readDocument
  const client = {
    async meta() {
      calls.push(['meta'])
      state.metaCalls += 1
      if (typeof meta === 'function') return await meta()
      return meta
    },
    async projects() {
      calls.push(['projects'])
      state.projectsCalls += 1
      return { projects: [], revision: 1 }
    },
    async tree() {
      calls.push(['tree'])
      state.treeCalls += 1
      if (typeof tree === 'function') return await tree()
      return tree
    },
    async readDocument(rel) {
      calls.push(['readDocument', rel])
      state.readCalls.push(rel)
      if (readDocument) return await readDocument(rel)
      const value = typeof reads === 'function' ? reads(rel) : reads[rel]
      if (value instanceof Error) throw value
      return value
    },
  }
  return { client, calls, state }
}

function docNode(rel, name, extra = {}) {
  return { type: 'file', rel, name: name ?? rel.split('/').pop(), kind: 'document', editable: true, ...extra }
}

/* ------------------------------ list index ------------------------------- */

test('listKnowledgeDocuments flattens documents using only meta/tree and never reads content', async () => {
  const tree = {
    children: [
      {
        type: 'dir',
        rel: '01-关于我',
        name: '01-关于我',
        children: [
          docNode('01-关于我/07-表达与写作风格/定位.md', '定位.md'),
          { type: 'file', rel: '01-关于我/头像.png', name: '头像.png', kind: 'file', editable: false },
          { type: 'file', rel: '01-关于我/无kind说明.md', name: '无kind说明.md' },
        ],
      },
      {
        type: 'dir',
        rel: '04-业务项目',
        name: '04-业务项目',
        children: [docNode('04-业务项目/通勤杯/产品事实.md', '产品事实.md', { editable: false })],
      },
      docNode('07-内容资产/故事库/品牌故事.md', '品牌故事.md'),
    ],
  }
  const { client, state, calls } = createStubClient({ tree })
  const list = await listKnowledgeDocuments(client)

  assert.deepEqual(list, [
    {
      rel: '01-关于我/07-表达与写作风格/定位.md',
      name: '定位.md',
      path: '01-关于我/07-表达与写作风格',
      suggestedCategory: 'persona',
    },
    {
      rel: '01-关于我/无kind说明.md',
      name: '无kind说明.md',
      path: '01-关于我',
      suggestedCategory: 'persona',
    },
    {
      rel: '04-业务项目/通勤杯/产品事实.md',
      name: '产品事实.md',
      path: '04-业务项目/通勤杯',
      suggestedCategory: 'product',
    },
    {
      rel: '07-内容资产/故事库/品牌故事.md',
      name: '品牌故事.md',
      path: '07-内容资产/故事库',
      suggestedCategory: 'material',
    },
  ])
  assert.equal(state.metaCalls, 1)
  assert.equal(state.treeCalls, 1)
  assert.equal(state.readCalls.length, 0, 'listing must not read any document')
  assert.equal(state.projectsCalls, 0)
  assert.deepEqual(calls.map((call) => call[0]), ['meta', 'tree'])
})

test('listKnowledgeDocuments is bounded to the flat picker limit', async () => {
  const children = Array.from({ length: 140 }, (_, index) =>
    docNode(`07-内容资产/批量/文档-${String(index).padStart(3, '0')}.md`),
  )
  const { client, state } = createStubClient({ tree: { children } })
  const list = await listKnowledgeDocuments(client)
  assert.equal(list.length, MAX_KNOWLEDGE_DOCUMENT_OPTIONS)
  assert.equal(list[0].rel, '07-内容资产/批量/文档-000.md')
  assert.equal(list.at(-1).rel, `07-内容资产/批量/文档-${String(MAX_KNOWLEDGE_DOCUMENT_OPTIONS - 1).padStart(3, '0')}.md`)
  assert.equal(state.readCalls.length, 0)
})

test('listKnowledgeDocuments reports unavailable/uninitialized/empty and tree failures honestly', async () => {
  const unavailable = createStubClient({ meta: { configured: false, initialized: false, libraryId: null } })
  await assert.rejects(
    () => listKnowledgeDocuments(unavailable.client),
    (error) => error instanceof StudioKnowledgeRefsError && error.code === 'KNOWLEDGE_UNAVAILABLE',
  )
  assert.equal(unavailable.state.treeCalls, 0, 'unavailable meta must not scan the tree')

  const missingRoot = createStubClient({ meta: { configured: true, initialized: true, missingRoot: true, libraryId: 'lib-1' } })
  await assert.rejects(
    () => listKnowledgeDocuments(missingRoot.client),
    (error) => error instanceof StudioKnowledgeRefsError && error.code === 'KNOWLEDGE_UNAVAILABLE',
  )

  const uninitialized = createStubClient({ meta: { configured: true, initialized: false, libraryId: 'lib-1' } })
  await assert.rejects(
    () => listKnowledgeDocuments(uninitialized.client),
    (error) => error instanceof StudioKnowledgeRefsError && error.code === 'KNOWLEDGE_NOT_INITIALIZED',
  )
  assert.equal(uninitialized.state.treeCalls, 0)

  const failingTree = createStubClient({
    tree: () => { throw new Error('目录暂不可读') },
  })
  await assert.rejects(
    () => listKnowledgeDocuments(failingTree.client),
    (error) =>
      error instanceof StudioKnowledgeRefsError &&
      error.code === 'LIST_FAILED' &&
      /目录暂不可读/.test(error.message),
  )

  const empty = createStubClient({ tree: { children: [], initialized: true } })
  assert.deepEqual(await listKnowledgeDocuments(empty.client), [])
})

test('category mapping is only a path suggestion with fixed labels', () => {
  assert.deepEqual(KNOWLEDGE_REFERENCE_CATEGORY_LABELS, {
    persona: '人设档案',
    product: '产品资料',
    material: '素材文档',
  })
  assert.deepEqual(
    KNOWLEDGE_REFERENCE_CATEGORIES.map((entry) => [entry.key, entry.label]),
    [
      ['persona', '人设档案'],
      ['product', '产品资料'],
      ['material', '素材文档'],
    ],
  )
  assert.equal(suggestKnowledgeReferenceCategory('01-关于我/07-表达与写作风格/定位.md'), 'persona')
  assert.equal(suggestKnowledgeReferenceCategory('02-用户与客户/需求.md'), 'product')
  assert.equal(suggestKnowledgeReferenceCategory('04-业务项目/通勤杯/产品事实.md'), 'product')
  assert.equal(suggestKnowledgeReferenceCategory('03-收集箱/摘录.md'), 'material')
  assert.equal(suggestKnowledgeReferenceCategory('07-内容资产/故事库/品牌故事.md'), 'material')
  assert.equal(knowledgeDocumentName('01-关于我/定位.md'), '定位.md')
})

/* ----------------------- normalization + mapping ------------------------- */

test('verified document content is normalized, bounded to 6000 chars with marker, and mapped to StudioReference', () => {
  const longText = `\uFEFF  # 长文档\r\n${'甲'.repeat(7000)}\r\n`
  const bounded = boundKnowledgeReferenceContent(longText)
  assert.equal(bounded.truncated, true)
  assert.equal(bounded.originalChars > MAX_KNOWLEDGE_REFERENCE_CHARS, true)
  assert.equal(bounded.content.length <= MAX_KNOWLEDGE_REFERENCE_CHARS, true)
  assert.match(bounded.content, /资料已截断/)
  assert.equal(bounded.content.includes('\r'), false)
  assert.equal(bounded.content.startsWith('# 长文档'), true)

  const short = boundKnowledgeReferenceContent('  # 标题\r\n\r\n正文\u0000  ')
  assert.deepEqual(short, { content: '# 标题\n\n正文', truncated: false, originalChars: 8 })

  const content = '# 定位\n清醒、长期主义、可验证。'
  const hash = sha256(content)
  const reference = createKnowledgeReference({
    rel: '01-关于我/07-表达与写作风格/定位.md',
    content,
    hash,
  })
  assert.deepEqual(reference, {
    id: 'knowledge:01-关于我/07-表达与写作风格/定位.md',
    label: '定位.md',
    version: hash.slice(0, 8),
    hint: `知识库：01-关于我/07-表达与写作风格/定位.md · 哈希 ${hash.slice(0, 12)}`,
    content,
    contentHash: hash,
    sourceRel: '01-关于我/07-表达与写作风格/定位.md',
  })
})

/* ----------------------------- selective load ---------------------------- */

test('loadKnowledgeReferences reads only selected rels, verifies hash/content/libraryId, and maps categories', async () => {
  const personaRel = '01-关于我/定位.md'
  const productRel = '04-业务项目/通勤杯/产品事实.md'
  const untouchedRel = '07-内容资产/未被选择.md'
  const personaContent = '# 定位\n清醒、长期主义、可验证。'
  const productContent = '# 产品事实\n杯身 180g，容量 350ml。'
  const reads = {
    [personaRel]: {
      rel: personaRel,
      content: personaContent,
      hash: sha256(personaContent),
      revision: 4,
      editable: true,
      libraryId: 'lib-1',
    },
    [productRel]: {
      rel: productRel,
      content: productContent,
      hash: sha256(productContent),
      revision: 6,
      editable: false,
      libraryId: 'lib-1',
    },
    [untouchedRel]: {
      rel: untouchedRel,
      content: '# 不应被读取',
      hash: sha256('# 不应被读取'),
      revision: 1,
      editable: true,
      libraryId: 'lib-1',
    },
  }
  const { client, state } = createStubClient({
    meta: { configured: true, initialized: true, libraryId: 'lib-1', revision: 6 },
    reads,
  })

  const refs = await loadKnowledgeReferences(client, [
    { rel: personaRel, category: 'persona' },
    { rel: productRel, category: 'material' },
  ])

  assert.deepEqual(state.readCalls, [personaRel, productRel], 'only selected docs are read')
  assert.equal(state.metaCalls, 1)
  assert.equal(state.treeCalls, 0, 'loading selected refs never scans the full tree')
  assert.deepEqual(refs.map((ref) => ref.id), [`knowledge:${personaRel}`, `knowledge:${productRel}`])
  assert.deepEqual(refs[0], {
    id: `knowledge:${personaRel}`,
    label: '定位.md',
    version: sha256(personaContent).slice(0, 8),
    hint: `知识库：${personaRel} · 哈希 ${sha256(personaContent).slice(0, 12)}`,
    content: personaContent,
    contentHash: sha256(personaContent),
    sourceRel: personaRel,
  })
  assert.equal(refs[1].content, productContent)
  assert.equal(refs[1].contentHash, sha256(productContent))
  assert.equal(refs[1].sourceRel, productRel)

  const buckets = partitionKnowledgeReferences(refs, {
    [personaRel]: 'persona',
    [productRel]: 'material',
  })
  assert.deepEqual(buckets.personas.map((ref) => ref.sourceRel), [personaRel])
  assert.deepEqual(buckets.materials.map((ref) => ref.sourceRel), [productRel])
  assert.deepEqual(buckets.products, [])

  const inferred = partitionKnowledgeReferences(refs, {})
  assert.deepEqual(inferred.personas.map((ref) => ref.sourceRel), [personaRel])
  assert.deepEqual(inferred.products.map((ref) => ref.sourceRel), [productRel])
  assert.deepEqual(inferred.materials, [])
})

test('loadKnowledgeReferences accepts rel->category records, inferred categories and empty selection without host calls', async () => {
  const rel = '04-业务项目/通勤杯/产品事实.md'
  const content = '净重 180g'
  const { client, state } = createStubClient({
    reads: { [rel]: { rel, content, hash: sha256(content), revision: 2 } },
  })

  const empty = await loadKnowledgeReferences(client, [])
  assert.deepEqual(empty, [])
  assert.equal(state.metaCalls, 0)
  assert.equal(state.readCalls.length, 0)

  const refs = await loadKnowledgeReferences(client, { [rel]: undefined })
  assert.equal(refs.length, 1)
  assert.equal(refs[0].id, `knowledge:${rel}`)
  assert.deepEqual(state.readCalls, [rel])
  const buckets = partitionKnowledgeReferences(refs)
  assert.deepEqual(buckets.products.map((ref) => ref.sourceRel), [rel])

  const explicit = await loadKnowledgeReferences(client, { [rel]: 'persona' })
  assert.deepEqual(state.readCalls, [rel, rel])
  assert.deepEqual(partitionKnowledgeReferences(explicit, { [rel]: 'persona' }).personas.map((ref) => ref.sourceRel), [rel])
})

test('loadKnowledgeReferences truncates valid long docs with marker while keeping the full verified hash', async () => {
  const rel = '07-内容资产/故事库/长故事.md'
  const content = `# 长故事\n${'很久以前。'.repeat(1800)}`
  assert.equal(content.length > MAX_KNOWLEDGE_REFERENCE_CHARS, true)
  const hash = sha256(content)
  const { client } = createStubClient({
    reads: { [rel]: { rel, content, hash, revision: 3 } },
  })

  const [ref] = await loadKnowledgeReferences(client, [{ rel, category: 'material' }])
  assert.equal(ref.content.length <= MAX_KNOWLEDGE_REFERENCE_CHARS, true)
  assert.match(ref.content, /资料已截断/)
  assert.equal(ref.contentHash, hash)
  assert.equal(ref.version, hash.slice(0, 8))
  assert.match(ref.hint, new RegExp(rel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
  assert.match(ref.hint, /已截断/)
})

test('loadKnowledgeReferences rejects selections beyond the bounded count and invalid categories before any read', async () => {
  const selections = Array.from({ length: MAX_KNOWLEDGE_REFERENCES + 1 }, (_, index) => ({
    rel: `07-内容资产/文档-${index}.md`,
  }))
  const over = createStubClient({})
  await assert.rejects(
    () => loadKnowledgeReferences(over.client, selections),
    (error) => error instanceof StudioKnowledgeRefsError && error.code === 'TOO_MANY_SELECTIONS',
  )
  assert.equal(over.state.metaCalls, 0)
  assert.equal(over.state.readCalls.length, 0)

  const invalid = createStubClient({})
  await assert.rejects(
    () => loadKnowledgeReferences(invalid.client, [{ rel: '01-关于我/定位.md', category: 'unknown' }]),
    (error) => error instanceof StudioKnowledgeRefsError && error.code === 'INVALID_CATEGORY',
  )
  assert.equal(invalid.state.readCalls.length, 0)
})

test('loadKnowledgeReferences rejects binary/tooLarge/oversize/empty/hash-mismatch/rel-mismatch/read-failure honestly', async () => {
  const rel = '01-关于我/资料.md'
  const validContent = '有效正文'
  const cases = [
    {
      name: 'binary',
      read: { rel, binary: true, editable: false, size: 12 },
      code: 'BINARY_DOCUMENT',
    },
    {
      name: 'tooLarge flag',
      read: { rel, tooLarge: true, editable: false, content: '', hash: 'size:12:1' },
      code: 'DOCUMENT_TOO_LARGE',
    },
    {
      name: 'oversize chars',
      read: { rel, content: '甲'.repeat(MAX_KNOWLEDGE_DOCUMENT_CHARS + 1), hash: sha256(validContent) },
      code: 'DOCUMENT_TOO_LARGE',
    },
    {
      name: 'oversize bytes',
      read: { rel, content: validContent, size: MAX_KNOWLEDGE_DOCUMENT_BYTES + 1, hash: sha256(validContent) },
      code: 'DOCUMENT_TOO_LARGE',
    },
    {
      name: 'empty',
      read: { rel, content: '  \n\t ', hash: sha256('  \n\t ') },
      code: 'EMPTY_DOCUMENT',
    },
    {
      name: 'hash mismatch',
      read: { rel, content: validContent, hash: sha256('另一段正文') },
      code: 'HASH_MISMATCH',
    },
    {
      name: 'missing hash',
      read: { rel, content: validContent },
      code: 'INVALID_DOCUMENT',
    },
    {
      name: 'missing content',
      read: { rel, hash: sha256(validContent) },
      code: 'INVALID_DOCUMENT',
    },
    {
      name: 'rel mismatch',
      read: { rel: '01-关于我/别的.md', content: validContent, hash: sha256(validContent) },
      code: 'REL_MISMATCH',
    },
    {
      name: 'read failure',
      read: new Error('文档不存在或已被移动'),
      code: 'READ_FAILED',
    },
  ]

  for (const item of cases) {
    const { client, state } = createStubClient({
      meta: { configured: true, initialized: true, libraryId: 'lib-1' },
      reads: { [rel]: item.read },
    })
    await assert.rejects(
      () => loadKnowledgeReferences(client, [{ rel, category: 'persona' }]),
      (error) =>
        error instanceof StudioKnowledgeRefsError &&
        error.code === item.code &&
        error.rel === rel,
      `expected ${item.code} for ${item.name}`,
    )
    assert.deepEqual(state.readCalls, [rel], `only the requested rel was read for ${item.name}`)
  }
})

test('loadKnowledgeReferences rejects libraryId mismatch where available and tolerates absent libraryId', async () => {
  const rel = '01-关于我/定位.md'
  const content = '定位正文'
  const hash = sha256(content)
  const mismatch = createStubClient({
    meta: { configured: true, initialized: true, libraryId: 'lib-1' },
    reads: { [rel]: { rel, content, hash, libraryId: 'lib-2' } },
  })
  await assert.rejects(
    () => loadKnowledgeReferences(mismatch.client, [{ rel }]),
    (error) => error instanceof StudioKnowledgeRefsError && error.code === 'LIBRARY_MISMATCH',
  )

  const absent = createStubClient({
    meta: { configured: true, initialized: true, libraryId: 'lib-1' },
    reads: { [rel]: { rel, content, hash } },
  })
  const refs = await loadKnowledgeReferences(absent.client, [{ rel }])
  assert.equal(refs.length, 1)
  assert.equal(refs[0].sourceRel, rel)

  const twoRels = {
    '01-关于我/a.md': { rel: '01-关于我/a.md', content: 'A', hash: sha256('A'), libraryId: 'lib-a' },
    '01-关于我/b.md': { rel: '01-关于我/b.md', content: 'B', hash: sha256('B'), libraryId: 'lib-b' },
  }
  const mixed = createStubClient({
    meta: { configured: true, initialized: true },
    reads: twoRels,
  })
  await assert.rejects(
    () => loadKnowledgeReferences(mixed.client, [{ rel: '01-关于我/a.md' }, { rel: '01-关于我/b.md' }]),
    (error) => error instanceof StudioKnowledgeRefsError && error.code === 'LIBRARY_MISMATCH',
  )
})

/* ------------------------------- prompts --------------------------------- */

function basePromptInput(overrides = {}) {
  return {
    pageId: 'titles',
    presetId: 'no996-text',
    methodId: 'titles',
    mode: 'generate',
    form: {
      topic: '通勤保温杯',
      productRefId: 'product-1',
      productText: '轻量 350ml',
      personaRefId: 'persona-1',
      personaText: '克制、具体',
      goal: 'high-open',
      platform: 'xiaohongshu',
      params: { count: '3' },
    },
    product: { id: 'product-1', label: '通勤杯' },
    persona: { id: 'persona-1', label: '观察员' },
    goal: 'high-open',
    goalLabel: '高点击',
    platform: '小红书',
    params: { count: '3' },
    projectId: null,
    spaceId: 'space-test',
    ...overrides,
  }
}

test('buildStudioPrompt is unchanged without reference content and appends bounded product/persona source sections only', () => {
  const plain = buildStudioPrompt(basePromptInput())
  assert.doesNotMatch(plain, /资料原文/)
  const {input}=JSON.parse(plain.split('\n')[1])
  assert.equal(input.productText,'轻量 350ml')
  assert.equal(input.personaText,'克制、具体')
  assert.equal(input.topic,'通勤保温杯')
  assert.equal(input.count,'3')

  const withEmptyContent = buildStudioPrompt(
    basePromptInput({
      product: { id: 'product-1', label: '通勤杯', content: '   ' },
      persona: { id: 'persona-1', label: '观察员', content: '' },
    }),
  )
  assert.equal(withEmptyContent, plain)

  const productHash = sha256('杯子净重 180g，容量 350ml。')
  const personaHash = sha256('说话直接，少用形容词。')
  const withContent = buildStudioPrompt(
    basePromptInput({
      product: {
        id: 'knowledge:04-业务项目/通勤杯/产品事实.md',
        label: '产品事实.md',
        content: '杯子净重 180g，容量 350ml。',
        sourceRel: '04-业务项目/通勤杯/产品事实.md',
        contentHash: productHash,
        extraField: 'SHOULD_NOT_LEAK_PRODUCT',
      },
      persona: {
        id: 'knowledge:01-关于我/表达风格.md',
        label: '表达风格.md',
        content: '说话直接，少用形容词。',
        sourceRel: '01-关于我/表达风格.md',
        contentHash: personaHash,
        extraField: 'SHOULD_NOT_LEAK_PERSONA',
      },
    }),
  )
  const payload=JSON.parse(withContent.split('\n')[1])
  assert.deepEqual(payload.input,input)
  assert.deepEqual(payload.references.map(r=>[r.kind,r.sourceRel,r.contentHash,r.content]),[
    ['product','04-业务项目/通勤杯/产品事实.md',productHash,'杯子净重 180g，容量 350ml。'],
    ['persona','01-关于我/表达风格.md',personaHash,'说话直接，少用形容词。'],
  ])
  assert.equal(withContent.includes('SHOULD_NOT_LEAK_PRODUCT'), false)
  assert.equal(withContent.includes('SHOULD_NOT_LEAK_PERSONA'), false)

  const long = buildStudioPrompt(
    basePromptInput({
      product: {
        id: 'knowledge:07-内容资产/长文.md',
        label: '长文.md',
        content: `开头标记\n${'乙'.repeat(7000)}结尾标记`,
        sourceRel: '07-内容资产/长文.md',
        contentHash: 'c'.repeat(64),
      },
      persona: null,
    }),
  )
  const [ref]=JSON.parse(long.split('\n')[1]).references
  assert.equal(ref.sourceRel,'07-内容资产/长文.md')
  assert.equal(ref.contentHash,'c'.repeat(64))
  assert.equal(ref.truncated,true)
  assert.equal(long.includes('结尾标记'), false)
  assert.equal((long.match(/乙/g) ?? []).length <= MAX_KNOWLEDGE_REFERENCE_CHARS, true)
})

test('legacy top-level fields cannot bypass required inputs on a new execution', () => {
  assert.throws(()=>buildStudioPrompt({
    pageId: 'copy',
    presetId: 'no996-text',
    methodId: 'copy',
    mode: 'generate',
    form: { topic: '', productText: '', personaText: '', goal: '', platform: '', productRefId: '', personaRefId: '', params: {} },
    product: null,
    persona: null,
    goal: '',
    goalLabel: '',
    platform: '',
    params: {},
    projectId: null,
    spaceId: 'space-test',
    topic: '旧调用主题',
    productText: '旧产品',
    personaText: '旧人设',
    draftText: '旧草稿',
  }),/INVALID_INPUT/)
})

/* ------------------------------- SSR UI ---------------------------------- */

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const requireFromRepo = createRequire(join(repoRoot, 'package.json'))
const React = requireFromRepo('react')
const { renderToStaticMarkup } = requireFromRepo('react-dom/server')

const pickerBundle = await build({
  entryPoints: [join(repoRoot, 'plugins/workbench-brand/src/client/studio-knowledge-picker.tsx')],
  bundle: true,
  write: false,
  format: 'cjs',
  platform: 'browser',
  target: 'es2022',
  jsx: 'automatic',
  loader: { '.css': 'text' },
  external: ['react', 'react/jsx-runtime'],
  plugins: [visualUiStub()],
  logLevel: 'silent',
})

const pickerModule = { exports: {} }
new Function('require', 'module', 'exports', pickerBundle.outputFiles[0].text)(
  (specifier) => requireFromRepo(specifier),
  pickerModule,
  pickerModule.exports,
)
const { StudioKnowledgePicker } = pickerModule.exports

test('picker SSR exposes the explicit trigger button without calling the knowledge client', () => {
  const { client, calls } = createStubClient({
    tree: { children: [docNode('01-关于我/定位.md', '定位.md')] },
  })
  const html = renderToStaticMarkup(
    React.createElement(StudioKnowledgePicker, {
      client,
      onApply: () => {},
      loadedCount: 0,
    }),
  )
  assert.match(html, /data-studio-knowledge-trigger/)
  assert.match(html, /知识库资料/)
  assert.match(html, /aria-expanded="false"/)
  assert.match(html, /不会自动读取整库或写入正式记忆/)
  assert.equal(html.includes('data-studio-knowledge-panel'), false)
  assert.equal(calls.length, 0, 'render must not read meta/tree or any document')
})

test('picker SSR can show the dialog markup and loaded receipt state hooks without loading data', () => {
  const { client, calls } = createStubClient({})
  const html = renderToStaticMarkup(
    React.createElement(StudioKnowledgePicker, {
      client,
      onApply: () => {},
      loadedCount: 0,
      defaultOpen: true,
    }),
  )
  assert.match(html, /data-studio-knowledge-panel/)
  assert.match(html, /role="dialog"/)
  assert.match(html, /aria-label="知识库资料选择"/)
  assert.match(html, /data-studio-knowledge-refresh/)
  assert.match(html, /data-studio-knowledge-load/)
  assert.match(html, /载入所选/)
  assert.match(html, /data-studio-knowledge-close/)
  assert.match(html, /不会写入 MyBrain/)
  assert.equal(calls.length, 0, 'opening the dialog shell in SSR still performs no Host call')
})

/* --------------------------- optional browser UI ------------------------- */

const browserExecutable = chromiumExecutablePath()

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

test(
  'browser picker loads the index only on click and imports only checked documents into applied references',
  { skip: browserExecutable ? false : 'no local Chromium executable available' },
  async () => {
    const personaRel = '01-关于我/定位.md'
    const productRel = '04-业务项目/通勤杯/产品事实.md'
    const untouchedRel = '07-内容资产/未选.md'
    const personaContent = '# 定位\n清醒、长期主义、可验证。'
    const productContent = '# 产品事实\n杯身 180g，容量 350ml。'
    const untouchedContent = '# 未选\n不应读取。'
    const docs = {
      [personaRel]: {
        rel: personaRel,
        content: personaContent,
        hash: sha256(personaContent),
        revision: 4,
        editable: true,
        kind: 'document',
        libraryId: 'lib-ui',
      },
      [productRel]: {
        rel: productRel,
        content: productContent,
        hash: sha256(productContent),
        revision: 6,
        editable: false,
        kind: 'document',
        libraryId: 'lib-ui',
      },
      [untouchedRel]: {
        rel: untouchedRel,
        content: untouchedContent,
        hash: sha256(untouchedContent),
        revision: 1,
        editable: true,
        kind: 'document',
        libraryId: 'lib-ui',
      },
    }
    const treeNodes = [
      { type: 'dir', rel: '01-关于我', name: '01-关于我', children: [docNode(personaRel, '定位.md')] },
      {
        type: 'dir',
        rel: '04-业务项目',
        name: '04-业务项目',
        children: [
          {
            type: 'dir',
            rel: '04-业务项目/通勤杯',
            name: '通勤杯',
            children: [docNode(productRel, '产品事实.md')],
          },
        ],
      },
      docNode(untouchedRel, '未选.md'),
    ]
    const harness = `
      import React, { useState } from 'react'
      import { createRoot } from 'react-dom/client'
      import { StudioKnowledgePicker } from './studio-knowledge-picker.tsx'

      const calls = []
      window.__calls = calls
      window.__externalRequests = []
      const docs = ${JSON.stringify(docs)}
      const client = {
        async meta() {
          calls.push(['meta'])
          return { configured: true, initialized: true, libraryId: 'lib-ui', revision: 6 }
        },
        async projects() {
          calls.push(['projects'])
          return { projects: [], revision: 6 }
        },
        async tree() {
          calls.push(['tree'])
          return { children: ${JSON.stringify(treeNodes)}, initialized: true }
        },
        async readDocument(rel) {
          calls.push(['readDocument', rel])
          return docs[rel]
        },
      }

      function Harness() {
        const [applied, setApplied] = useState(null)
        return React.createElement(
          'div',
          null,
          React.createElement(StudioKnowledgePicker, {
            client,
            loadedCount: applied ? applied.references.length : 0,
            onApply(references, categories) {
              const next = {
                references: references.map((ref) => ({
                  id: ref.id,
                  label: ref.label,
                  version: ref.version,
                  hint: ref.hint,
                  content: ref.content,
                  contentHash: ref.contentHash,
                  sourceRel: ref.sourceRel,
                })),
                categories,
              }
              window.__applied = next
              setApplied(next)
            },
            onClearLoaded() {
              window.__applied = null
              setApplied(null)
            },
          }),
          applied
            ? React.createElement(
                'pre',
                { 'data-test-applied': '' },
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
      const page = await browser.newPage()
      const externalRequests = []
      await page.route('**/*', (route) => {
        externalRequests.push(route.request().url())
        return route.abort()
      })
      await page.setContent('<!doctype html><html><body><div id="root"></div></body></html>')
      await page.addScriptTag({ content: bundle.outputFiles[0].text })
      await page.waitForSelector('[data-studio-knowledge-trigger]')

      assert.equal(await page.evaluate(() => window.__calls.length), 0, 'no Host call before user click')
      assert.equal(await page.locator('[data-studio-knowledge-panel]').count(), 0)

      await page.click('[data-studio-knowledge-trigger]')
      await page.waitForSelector(`[data-studio-knowledge-doc="${personaRel}"]`)
      assert.deepEqual(await page.evaluate(() => window.__calls), [['meta'], ['tree']])
      assert.equal(await categoryLabel(page, personaRel), '人设档案')
      assert.equal(await categoryLabel(page, productRel), '产品资料')
      assert.equal(await categoryLabel(page, untouchedRel), '素材文档')
      assert.equal(await page.locator('[data-studio-knowledge-check]').count(), 3)

      await page.check(`[data-studio-knowledge-check="${personaRel}"]`)
      await page.click('[data-studio-knowledge-load]')
      await page.waitForSelector('[data-studio-knowledge-receipt]')
      const calls = await page.evaluate(() => window.__calls)
      const readCalls = calls.filter((call) => call[0] === 'readDocument').map((call) => call[1])
      assert.deepEqual(readCalls, [personaRel], 'only the checked document is read')

      const receipt = await page.textContent('[data-studio-knowledge-receipt]')
      assert.match(receipt, /定位\.md/)
      assert.match(receipt, /01-关于我\/定位\.md/)
      assert.match(receipt, new RegExp(sha256(personaContent).slice(0, 8)))
      assert.match(receipt, /仅当前创作会话引用/)

      const applied = await page.evaluate(() => window.__applied)
      assert.equal(applied.references.length, 1)
      assert.equal(applied.references[0].id, `knowledge:${personaRel}`)
      assert.equal(applied.references[0].sourceRel, personaRel)
      assert.equal(applied.references[0].content, personaContent)
      assert.equal(applied.references[0].contentHash, sha256(personaContent))
      assert.deepEqual(applied.categories, { [personaRel]: 'persona' })
      assert.equal(await page.locator('[data-studio-knowledge-loaded-count]').getAttribute('data-studio-knowledge-loaded-count'), '1')

      await page.click('[data-studio-knowledge-clear-loaded]')
      await page.waitForSelector('[data-test-applied]', { state: 'detached' })
      assert.equal(await page.evaluate(() => window.__applied), null)
      assert.equal(await page.locator('[data-studio-knowledge-loaded-count]').count(), 0)
      assert.deepEqual(externalRequests, [], 'the isolated page issued no network requests')
    } finally {
      await browser.close()
    }
  },
)
