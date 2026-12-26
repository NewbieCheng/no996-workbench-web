/**
 * Offline protection tests for the studio-knowledge refactor.
 *
 * Synthetic data only: pure validation/normalization/state logic, controlled
 * view SSR, and Chromium behavior against an injected in-memory client. No
 * real Host, network, file-system data, model call or browser storage is used.
 */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { visualUiStub } from './visual-ui-stub.mjs'

import * as knowledgeEntry from '../../../plugins/workbench-brand/src/client/studio-knowledge.ts'
import * as refsEntry from '../../../plugins/workbench-brand/src/client/studio-knowledge-refs.ts'
import {
  assertMovePrecheck,
  assertValidWriteReceipt,
  normalizeCreateDocumentBody,
  normalizeMoveDocumentInput,
  normalizeSaveArchiveInput,
  normalizeSaveDocumentBody,
  resolveLibraryId,
  verifyArchiveReadback,
} from '../../../plugins/workbench-brand/src/client/studio-knowledge/knowledge-validation.ts'
import {
  createKnowledgeError,
} from '../../../plugins/workbench-brand/src/client/studio-knowledge/errors.ts'
import {
  assertApiPath,
  normalizeBasePath,
} from '../../../plugins/workbench-brand/src/client/studio-knowledge/transport.ts'
import { buildAutoOverviewPath } from '../../../plugins/workbench-brand/src/client/studio-knowledge/memory-client.ts'
import {
  boundKnowledgeReferenceContent,
  createKnowledgeReference,
  normalizeSelections,
} from '../../../plugins/workbench-brand/src/client/studio-knowledge/refs-normalize.ts'
import {
  KNOWLEDGE_REFERENCE_TRUNCATION_MARKER,
  MAX_KNOWLEDGE_REFERENCES,
} from '../../../plugins/workbench-brand/src/client/studio-knowledge/refs-config.ts'
import {
  buildLoadedReceipt,
  describePickerError,
  filterListedSelection,
  mergeListedCategories,
  planKnowledgePickerLoad,
  toggleSelectedRel,
  updateSelectedCategory,
} from '../../../plugins/workbench-brand/src/client/studio-knowledge/picker-state.ts'

/* ------------------------- public export surface ------------------------- */

test('original knowledge/refs entry points preserve their exact runtime exports', () => {
  assert.deepEqual(Object.keys(knowledgeEntry).sort(), [
    'STUDIO_KNOWLEDGE_API_PREFIX',
    'STUDIO_MEMORY_API_PREFIX',
    'StudioKnowledgeError',
    'StudioMemoryError',
    'buildPersonaProposalInput',
    'createStudioKnowledgeClient',
    'createStudioMemoryClient',
  ])
  assert.deepEqual(Object.keys(refsEntry).sort(), [
    'KNOWLEDGE_REFERENCE_CATEGORIES',
    'KNOWLEDGE_REFERENCE_CATEGORY_LABELS',
    'KNOWLEDGE_REFERENCE_TRUNCATION_MARKER',
    'MAX_KNOWLEDGE_DOCUMENT_BYTES',
    'MAX_KNOWLEDGE_DOCUMENT_CHARS',
    'MAX_KNOWLEDGE_DOCUMENT_OPTIONS',
    'MAX_KNOWLEDGE_REFERENCES',
    'MAX_KNOWLEDGE_REFERENCE_CHARS',
    'StudioKnowledgeRefsError',
    'boundKnowledgeReferenceContent',
    'createKnowledgeReference',
    'isKnowledgeReferenceCategory',
    'knowledgeDocumentName',
    'knowledgeReferencesInExecutionInput',
    'listKnowledgeDocuments',
    'loadKnowledgeReferences',
    'partitionKnowledgeReferences',
    'suggestKnowledgeReferenceCategory',
    'verifyStudioInputKnowledgeReferences',
  ])
})

/* ------------------------- pure config/validation ------------------------ */

test('same-origin base-path and API-path guards stay prefix-bound', () => {
  const make = (message, status, code, action = null) => createKnowledgeError(message, status, code, action)
  const prefix = knowledgeEntry.STUDIO_KNOWLEDGE_API_PREFIX
  assert.equal(normalizeBasePath(undefined, prefix, make), prefix)
  assert.equal(normalizeBasePath(prefix, prefix, make), prefix)
  assert.equal(normalizeBasePath(`${prefix}/`, prefix, make), prefix)
  assert.equal(normalizeBasePath(`${prefix}/v1`, prefix, make), `${prefix}/v1`)
  for (const bad of [
    'https://evil.example/api/workbench-knowledge',
    '/api/workbench-memory',
    `${prefix}/../other`,
    `${prefix}//nested`,
    '',
    42,
  ]) {
    assert.throws(
      () => normalizeBasePath(bad, prefix, make),
      (error) => error instanceof knowledgeEntry.StudioKnowledgeError && error.code === 'INVALID_BASE_PATH',
    )
  }
  assert.doesNotThrow(() => assertApiPath(`${prefix}/document/read?x=1`, prefix, make))
  assert.doesNotThrow(() => assertApiPath(prefix, prefix, make))
  for (const bad of [
    '//evil.example/x',
    `${prefix}/../other`,
    `${prefix}/nested\\path`,
    `${prefix}/has space`,
    '/api/workbench-memory/meta',
  ]) {
    assert.throws(
      () => assertApiPath(bad, prefix, make),
      (error) => error instanceof knowledgeEntry.StudioKnowledgeError && error.code === 'INVALID_PATH',
      `expected INVALID_PATH for ${bad}`,
    )
  }
})

test('knowledge request normalization forwards only documented fields and rejects invalid input', () => {
  assert.deepEqual(
    normalizeCreateDocumentBody({ dir: '01-关于我', name: 'a.md', content: '# x', extra: 'drop' }),
    { dir: '01-关于我', name: 'a.md', content: '# x' },
  )
  assert.deepEqual(normalizeCreateDocumentBody({ name: 'a.md' }), { name: 'a.md' })
  assert.throws(() => normalizeCreateDocumentBody(null), (error) => error.code === 'INVALID_INPUT')

  assert.deepEqual(
    normalizeSaveDocumentBody({ rel: 'a.md', content: '# x', expectedHash: 'h1', extra: 'drop' }),
    { rel: 'a.md', content: '# x', expectedHash: 'h1' },
  )
  assert.throws(() => normalizeSaveDocumentBody(null), (error) => error.code === 'INVALID_INPUT')
  assert.throws(() => normalizeSaveDocumentBody(undefined), (error) => error.code === 'INVALID_INPUT')
  for (const missing of [{ rel: 'a.md', content: '# x' }, { rel: 'a.md', content: '# x', expectedHash: '' }]) {
    assert.throws(
      () => normalizeSaveDocumentBody(missing),
      (error) => error.code === 'EXPECTED_HASH_REQUIRED' && error.status === 400,
    )
  }

  assert.deepEqual(
    normalizeSaveArchiveInput({ mode: 'update', rel: 'a.md', content: 'x', expectedHash: 'h1' }),
    { mode: 'update', rel: 'a.md', content: 'x', expectedHash: 'h1' },
  )
  assert.deepEqual(
    normalizeSaveArchiveInput({ mode: 'create', dir: '07-内容资产', name: 'a.md', content: '' }),
    { mode: 'create', dir: '07-内容资产', name: 'a.md', content: '' },
  )
  assert.deepEqual(
    normalizeSaveArchiveInput({ mode: 'create', name: 'a.md', content: 'x' }),
    { mode: 'create', name: 'a.md', content: 'x' },
  )
  const invalidArchive = [
    [null, 'INVALID_INPUT'],
    [{ mode: 'delete', content: 'x' }, 'INVALID_INPUT'],
    [{ mode: 'create', name: 'a.md', content: 1 }, 'INVALID_INPUT'],
    [{ mode: 'update', dir: 'd', rel: 'a.md', content: 'x', expectedHash: 'h' }, 'INVALID_INPUT'],
    [{ mode: 'update', name: 'a.md', rel: 'a.md', content: 'x', expectedHash: 'h' }, 'INVALID_INPUT'],
    [{ mode: 'update', rel: '', content: 'x', expectedHash: 'h' }, 'INVALID_INPUT'],
    [{ mode: 'update', rel: 'a.md', content: 'x' }, 'EXPECTED_HASH_REQUIRED'],
    [{ mode: 'create', rel: 'a.md', name: 'a.md', content: 'x' }, 'INVALID_INPUT'],
    [{ mode: 'create', name: 'a.md', content: 'x', expectedHash: 'h' }, 'INVALID_INPUT'],
    [{ mode: 'create', name: '', content: 'x' }, 'INVALID_INPUT'],
  ]
  for (const [input, code] of invalidArchive) {
    assert.throws(() => normalizeSaveArchiveInput(input), (error) => error.code === code)
  }
})

test('write receipts and post-write readback fail closed on missing/stale/switched data', () => {
  const receipt = { rel: '01-关于我/a.md', hash: 'hash-after', revision: 3 }
  assert.deepEqual(assertValidWriteReceipt({ ...receipt }), receipt)
  assert.deepEqual(assertValidWriteReceipt({ ...receipt, extra: true }), { ...receipt, extra: true })
  for (const bad of [null, {}, { ...receipt, rel: '' }, { ...receipt, hash: '' }, { ...receipt, revision: Number.NaN }]) {
    assert.throws(
      () => assertValidWriteReceipt(bad),
      (error) => error.code === 'INVALID_RECEIPT' && error.status === 502,
    )
  }
  const read = { rel: receipt.rel, content: '# 正文', hash: receipt.hash, revision: 3 }
  const valid = verifyArchiveReadback({
    content: '# 正文',
    receipt,
    read,
    beforeLibraryId: 'lib-1',
    afterMeta: { libraryId: 'lib-1' },
  })
  assert.deepEqual(valid, { ...receipt, libraryId: 'lib-1', content: '# 正文' })

  const cases = [
    [{ beforeLibraryId: 'lib-1', afterMeta: {} }, 'VERIFY_FAILED'],
    [{ beforeLibraryId: 'lib-1', afterMeta: { libraryId: '' } }, 'VERIFY_FAILED'],
    [{ beforeLibraryId: 'lib-1', afterMeta: { libraryId: 'lib-2' } }, 'LIBRARY_CHANGED'],
    [{ beforeLibraryId: null, afterMeta: { libraryId: 'lib-1' }, read: { ...read, rel: 'other.md' } }, 'VERIFY_FAILED'],
    [{ beforeLibraryId: null, afterMeta: { libraryId: 'lib-1' }, read: { ...read, content: '# 被覆盖' } }, 'VERIFY_FAILED'],
    [{ beforeLibraryId: null, afterMeta: { libraryId: 'lib-1' }, read: { ...read, hash: 'hash-other' } }, 'VERIFY_FAILED'],
    [{ beforeLibraryId: null, afterMeta: { libraryId: 'lib-1' }, read: { ...read, revision: 2 } }, 'VERIFY_FAILED'],
  ]
  for (const [overrides, code] of cases) {
    assert.throws(
      () => verifyArchiveReadback({
        content: '# 正文',
        receipt,
        read,
        beforeLibraryId: 'lib-1',
        afterMeta: { libraryId: 'lib-1' },
        ...overrides,
      }),
      (error) => error instanceof knowledgeEntry.StudioKnowledgeError && error.code === code && error.status === 409,
      `expected ${code}`,
    )
  }
  assert.equal(resolveLibraryId({ libraryId: 'lib-1' }), 'lib-1')
  assert.equal(resolveLibraryId({ libraryId: '' }), null)
})

test('move normalization prechecks hash and keeps move body free of expectedHash', () => {
  const normalized = normalizeMoveDocumentInput({
    rel: '01-关于我/a.md',
    toDir: '02-用户与客户',
    newName: 'b.md',
    expectedHash: 'h1',
    extra: 'drop',
  })
  assert.deepEqual(normalized, {
    rel: '01-关于我/a.md',
    expectedHash: 'h1',
    body: { rel: '01-关于我/a.md', toDir: '02-用户与客户', newName: 'b.md' },
  })
  assert.equal('expectedHash' in normalized.body, false)
  assert.throws(() => normalizeMoveDocumentInput({ rel: 'a.md' }), (error) => error.code === 'EXPECTED_HASH_REQUIRED')
  assert.throws(() => normalizeMoveDocumentInput({ rel: '', expectedHash: 'h' }), (error) => error.code === 'INVALID_INPUT')
  assert.equal(assertMovePrecheck({ hash: 'h1' }, 'h1'), 'h1')
  for (const current of [null, {}, { hash: '' }, { hash: 'h2' }]) {
    assert.throws(
      () => assertMovePrecheck(current, 'h1'),
      (error) => error.code === 'HASH_CONFLICT' && error.status === 409,
    )
  }
})

test('auto-overview query normalization stays bounded to sessionId/limit', () => {
  assert.equal(buildAutoOverviewPath(), '/auto/overview')
  assert.equal(buildAutoOverviewPath({}), '/auto/overview')
  assert.equal(buildAutoOverviewPath({ sessionId: '', limit: Number.NaN }), '/auto/overview')
  assert.equal(buildAutoOverviewPath('session/1 2'), '/auto/overview?sessionId=session%2F1%202')
  assert.equal(buildAutoOverviewPath({ sessionId: 's-1', limit: 5 }), '/auto/overview?sessionId=s-1&limit=5')
  assert.equal(buildAutoOverviewPath({ limit: 0 }), '/auto/overview?limit=0')
})

/* --------------------- refs normalization + picker state ------------------ */

test('selection normalization dedupes normalized rels and keeps the first explicit decision', () => {
  assert.deepEqual(
    normalizeSelections([
      { rel: ' 01-关于我\\定位.md ' },
      { rel: '01-关于我/定位.md', category: 'product' },
      { rel: '04-业务项目/产品.md', category: 'material' },
    ]),
    [
      { rel: '01-关于我/定位.md', category: 'persona' },
      { rel: '04-业务项目/产品.md', category: 'material' },
    ],
  )
  assert.deepEqual(normalizeSelections({ '04-业务项目/产品.md': undefined }), [
    { rel: '04-业务项目/产品.md', category: 'product' },
  ])
  assert.throws(() => normalizeSelections(null), (error) => error.code === 'INVALID_SELECTION')
  assert.throws(() => normalizeSelections([{ rel: 1 }]), (error) => error.code === 'INVALID_SELECTION')
  assert.throws(() => normalizeSelections([{ rel: '  ' }]), (error) => error.code === 'INVALID_SELECTION')
  assert.throws(
    () => normalizeSelections([{ rel: 'a.md', category: 'unknown' }]),
    (error) => error.code === 'INVALID_CATEGORY' && error.rel === 'a.md',
  )
  assert.throws(
    () => normalizeSelections(Array.from({ length: MAX_KNOWLEDGE_REFERENCES + 1 }, (_, i) => ({ rel: `d/${i}.md` }))),
    (error) => error.code === 'TOO_MANY_SELECTIONS',
  )
})

test('bounded reference text handles tiny limits, truncation markers and surrogate boundaries', () => {
  assert.deepEqual(boundKnowledgeReferenceContent('abc', 0), { content: '', truncated: true, originalChars: 3 })
  assert.deepEqual(boundKnowledgeReferenceContent('abc', 3), { content: 'abc', truncated: false, originalChars: 3 })
  assert.deepEqual(boundKnowledgeReferenceContent('abcdef', 3), { content: 'abc', truncated: true, originalChars: 6 })
  const limit = KNOWLEDGE_REFERENCE_TRUNCATION_MARKER.length + 9
  const raw = `${'甲'.repeat(8)}😀${'乙'.repeat(20)}`
  const bounded = boundKnowledgeReferenceContent(raw, limit)
  assert.equal(bounded.truncated, true)
  assert.equal(bounded.content, `${'甲'.repeat(8)}${KNOWLEDGE_REFERENCE_TRUNCATION_MARKER}`)
  assert.equal(bounded.content.length < bounded.originalChars, true)
  const reference = createKnowledgeReference({ rel: 'a.md', content: '正文', hash: ' ABCDEF0123456789 ' })
  assert.equal(reference.contentHash, 'abcdef0123456789')
  assert.equal(reference.version, 'abcdef01')
  assert.throws(() => createKnowledgeReference({ rel: 'a.md', content: '正文', hash: '' }), (error) => error.code === 'INVALID_DOCUMENT')
})

test('picker state keeps explicit categories, filters removed docs and builds exact checked-only load plans', () => {
  const entries = [
    { rel: '01-关于我/a.md', name: 'a.md', path: '01-关于我', suggestedCategory: 'persona' },
    { rel: '04-业务项目/b.md', name: 'b.md', path: '04-业务项目', suggestedCategory: 'product' },
    { rel: '07-内容资产/c.md', name: 'c.md', path: '07-内容资产', suggestedCategory: 'material' },
  ]
  assert.deepEqual(
    mergeListedCategories(entries, { '01-关于我/a.md': 'material', 'removed.md': 'product' }),
    {
      '01-关于我/a.md': 'material',
      '04-业务项目/b.md': 'product',
      '07-内容资产/c.md': 'material',
    },
  )
  assert.deepEqual(
    filterListedSelection(entries, { '01-关于我/a.md': true, 'removed.md': true }),
    { '01-关于我/a.md': true },
  )
  const selected = toggleSelectedRel({}, '01-关于我/a.md')
  assert.deepEqual(selected, { '01-关于我/a.md': true })
  assert.deepEqual(toggleSelectedRel(selected, '01-关于我/a.md'), {})
  assert.deepEqual(selected, { '01-关于我/a.md': true }, 'toggle must not mutate previous state')
  const categories = { '01-关于我/a.md': 'persona' }
  assert.equal(updateSelectedCategory(categories, '01-关于我/a.md', 'bogus'), categories)
  assert.deepEqual(updateSelectedCategory(categories, '01-关于我/a.md', 'product'), { '01-关于我/a.md': 'product' })

  assert.deepEqual(planKnowledgePickerLoad(entries, {}, {}), { ok: false, error: '请先勾选要载入的资料。' })
  const many = Array.from({ length: MAX_KNOWLEDGE_REFERENCES + 1 }, (_, i) => ({
    rel: `d/${i}.md`, name: `${i}.md`, path: 'd', suggestedCategory: 'material',
  }))
  const over = planKnowledgePickerLoad(
    many,
    Object.fromEntries(many.map((entry) => [entry.rel, true])),
    {},
  )
  assert.equal(over.ok, false)
  assert.match(over.error, new RegExp(`${MAX_KNOWLEDGE_REFERENCES}`))

  const plan = planKnowledgePickerLoad(
    entries,
    { '04-业务项目/b.md': true, '01-关于我/a.md': true },
    { '04-业务项目/b.md': 'material', '07-内容资产/c.md': 'persona' },
  )
  assert.deepEqual(plan, {
    ok: true,
    plan: {
      chosenCategories: {
        '01-关于我/a.md': 'persona',
        '04-业务项目/b.md': 'material',
      },
      selections: [
        { rel: '01-关于我/a.md', category: 'persona' },
        { rel: '04-业务项目/b.md', category: 'material' },
      ],
    },
  })
  assert.equal(JSON.stringify(plan).includes('07-内容资产/c.md'), false, 'unchecked docs and their categories are excluded')
  assert.deepEqual(
    buildLoadedReceipt([
      { id: 'knowledge:a.md', label: 'A', sourceRel: 'a.md', contentHash: 'abcdef0123456789' },
      { id: 'knowledge:b.md', label: 'B', sourceRel: 'b.md', version: 'v1234567' },
    ]),
    [
      { name: 'A', rel: 'a.md', hashPrefix: 'abcdef01' },
      { name: 'B', rel: 'b.md', hashPrefix: 'v1234567' },
    ],
  )
  assert.equal(describePickerError(new Error(' 读取失败 '), '兜底'), '读取失败')
  assert.equal(describePickerError(new Error('x'.repeat(500)), '兜底').length, 400)
  assert.equal(describePickerError({ message: 'not-error' }, '兜底'), '兜底')
})

/* ------------------------------ controlled SSR --------------------------- */

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const requireFromRepo = createRequire(join(repoRoot, 'package.json'))
const React = requireFromRepo('react')
const { renderToStaticMarkup } = requireFromRepo('react-dom/server')

const ssrBundle = await build({
  stdin: {
    contents: [
      "export { StudioKnowledgePicker } from './studio-knowledge-picker.tsx'",
      "export { KnowledgePickerTriggerRow } from './studio-knowledge/PickerTriggerRow.tsx'",
      "export { KnowledgePickerPanel } from './studio-knowledge/PickerPanel.tsx'",
      "export { KnowledgePickerDocumentRow } from './studio-knowledge/PickerDocumentRow.tsx'",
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
const {
  StudioKnowledgePicker,
  KnowledgePickerTriggerRow,
  KnowledgePickerPanel,
  KnowledgePickerDocumentRow,
} = ssrModule.exports

test('compact picker SSR exposes loaded count and clears hooks without opening or fetching', () => {
  let called = 0
  const client = {
    meta: async () => { called += 1; return {} },
    tree: async () => { called += 1; return { children: [], initialized: true } },
    readDocument: async () => { called += 1; return {} },
  }
  const html = renderToStaticMarkup(
    React.createElement(StudioKnowledgePicker, {
      client,
      onApply: () => { called += 1 },
      onClearLoaded: () => { called += 1 },
      loadedCount: 2,
      compact: true,
    }),
  )
  assert.match(html, /data-studio-knowledge-shell/)
  assert.match(html, /data-studio-knowledge-trigger/)
  assert.match(html, /知识库资料 \(2\)/)
  assert.match(html, /aria-expanded="false"/)
  assert.match(html, /aria-label="知识库资料（已载入 2 篇），点击打开或收起资料选择清单"/)
  assert.match(html, /data-studio-knowledge-loaded-count="2"/)
  assert.match(html, /data-studio-knowledge-loaded-count="2"[^>]*>已载入 2 篇</)
  assert.match(html, /data-studio-knowledge-clear-loaded=""/)
  assert.match(html, /aria-label="清除已载入的 2 篇资料引用（仅当前会话，不删除知识库原件）"/)
  assert.equal(html.includes('clip:rect'), false, 'compact loaded status must be visibly rendered, not screen-reader-only')
  assert.equal(html.includes('width:1px'), false, 'compact loaded status must not use visually hidden dimensions')
  assert.equal(html.includes('data-studio-knowledge-panel'), false)
  assert.equal(called, 0)

  const emptyCompactHtml = renderToStaticMarkup(
    React.createElement(StudioKnowledgePicker, {
      client,
      onApply: () => { called += 1 },
      onClearLoaded: () => { called += 1 },
      loadedCount: 0,
      compact: true,
    }),
  )
  assert.match(emptyCompactHtml, /aria-label="知识库资料，点击打开或收起资料选择清单"/)
  assert.equal(emptyCompactHtml.includes('data-studio-knowledge-loaded-count'), false)
  assert.equal(emptyCompactHtml.includes('data-studio-knowledge-clear-loaded'), false)
  assert.equal(called, 0)

  const openHtml = renderToStaticMarkup(
    React.createElement(StudioKnowledgePicker, {
      client,
      onApply: () => {},
      defaultOpen: true,
      compact: true,
    }),
  )
  assert.match(openHtml, /data-studio-knowledge-panel/)
  assert.match(openHtml, /aria-label="知识库资料选择"/)
  assert.match(openHtml, /正在读取知识库目录|载入所选/)
  assert.equal(called, 0, 'SSR shell must never fetch the directory or documents')
})

test('controlled picker views render caller-owned state and only expose callbacks', () => {
  const entries = [
    { rel: '04-业务项目/通勤杯/产品事实.md', name: '产品事实.md', path: '04-业务项目/通勤杯', suggestedCategory: 'product' },
    { rel: '07-内容资产/故事.md', name: '故事.md', path: '07-内容资产', suggestedCategory: 'material' },
  ]
  const triggerHtml = renderToStaticMarkup(
    React.createElement(KnowledgePickerTriggerRow, {
      compact: false,
      open: true,
      loadedCount: 1,
      panelId: 'p-1',
      triggerRef: { current: null },
      onTriggerClick: () => { throw new Error('must not fire during SSR') },
      onClearLoaded: () => { throw new Error('must not fire during SSR') },
    }),
  )
  assert.match(triggerHtml, /aria-expanded="true"/)
  assert.match(triggerHtml, /aria-controls="p-1"/)
  assert.match(triggerHtml, /data-studio-knowledge-clear-loaded/)
  assert.match(triggerHtml, /清除已载入资料/)
  assert.match(triggerHtml, /data-studio-knowledge-loaded-count="1"/)
  assert.match(triggerHtml, /已载入 1 篇资料（仅当前创作会话）/)
  assert.match(triggerHtml, /aria-label="清除已载入的 1 篇资料引用（仅当前会话，不删除知识库原件）"/)

  const noop = () => {}
  const panelHtml = renderToStaticMarkup(
    React.createElement(KnowledgePickerPanel, {
      uid: 'u-1',
      panelId: 'p-1',
      panelRef: { current: null },
      compact: true,
      entries,
      selected: { '04-业务项目/通勤杯/产品事实.md': true },
      categories: { '04-业务项目/通勤杯/产品事实.md': 'material' },
      phase: 'error',
      error: '模拟读取失败',
      receipt: [{ name: '产品事实.md', rel: '04-业务项目/通勤杯/产品事实.md', hashPrefix: 'abcdef01' }],
      busy: false,
      selectedCount: 1,
      overLimit: false,
      loadedCount: 1,
      onRefresh: noop,
      onClearSelection: noop,
      onClearLoaded: noop,
      onToggle: noop,
      onCategoryChange: noop,
      onLoadSelected: noop,
      onClose: noop,
    }),
  )
  assert.match(panelHtml, /data-studio-knowledge-panel/)
  assert.match(panelHtml, /data-studio-knowledge-selected-count="1"/)
  assert.match(panelHtml, /data-studio-knowledge-error/)
  assert.match(panelHtml, /模拟读取失败/)
  assert.match(panelHtml, /data-studio-knowledge-receipt/)
  assert.match(panelHtml, /哈希 abcdef01/)
  assert.match(panelHtml, /data-studio-knowledge-panel-loaded-count="1"/)
  assert.match(panelHtml, /data-studio-knowledge-panel-loaded-count="1"[^>]*>已载入 1 篇（仅当前会话引用）</)
  assert.match(panelHtml, /data-studio-knowledge-panel-clear-loaded=""/)
  assert.match(panelHtml, /清除已载入/)
  assert.match(panelHtml, /aria-label="清除已载入的 1 篇资料引用（仅当前会话，不删除知识库原件）"/)
  assert.match(panelHtml, /data-studio-knowledge-doc="07-内容资产\/故事.md"/)
  assert.match(panelHtml, /data-studio-knowledge-suggested="product"/)
  assert.match(panelHtml, /data-studio-knowledge-category="04-业务项目\/通勤杯\/产品事实.md"/)
  assert.match(panelHtml, /data-studio-knowledge-check="04-业务项目\/通勤杯\/产品事实.md"[^>]*checked=""/)
  assert.match(panelHtml, /id="u-1-knowledge-doc-0"/)
  assert.equal((panelHtml.match(/checked=""/g) ?? []).length, 1)

  const rowHtml = renderToStaticMarkup(
    React.createElement(KnowledgePickerDocumentRow, {
      entry: entries[1],
      index: 1,
      uid: 'u-1',
      checked: false,
      category: 'material',
      busy: true,
      onToggle: noop,
      onCategoryChange: noop,
    }),
  )
  assert.match(rowHtml, /data-studio-knowledge-doc="07-内容资产\/故事.md"/)
  assert.match(rowHtml, /data-studio-knowledge-check="07-内容资产\/故事.md"/)
  assert.match(rowHtml, /disabled=""/)
  assert.equal(rowHtml.includes('checked=""'), false)
})

test('picker wiring clears loaded references through the hook and parent session callback', () => {
  const clientDir = join(repoRoot, 'plugins/workbench-brand/src/client')
  const pickerSource = readFileSync(join(clientDir, 'studio-knowledge-picker.tsx'), 'utf8')
  const panelSource = readFileSync(join(clientDir, 'studio-knowledge/PickerPanel.tsx'), 'utf8')
  const triggerSource = readFileSync(join(clientDir, 'studio-knowledge/PickerTriggerRow.tsx'), 'utf8')
  const hookSource = readFileSync(join(clientDir, 'studio-knowledge/use-knowledge-picker.ts'), 'utf8')
  const mainSource = readFileSync(join(clientDir, 'studio-main.tsx'), 'utf8')

  assert.match(pickerSource, /<KnowledgePickerTriggerRow[\s\S]*?onClearLoaded=\{picker\.handleClearLoaded\}/)
  assert.match(pickerSource, /<KnowledgePickerPanel[\s\S]*?loadedCount=\{picker\.loadedCount\}[\s\S]*?onClearLoaded=\{picker\.handleClearLoaded\}/)
  assert.match(panelSource, /loadedCount > 0 && onClearLoaded/)
  assert.match(panelSource, /data-studio-knowledge-panel-clear-loaded=""/)
  assert.match(panelSource, /onClick=\{onClearLoaded\}/)
  assert.equal(panelSource.includes('data-studio-knowledge-clear-loaded=""'), false, 'panel clear hook stays distinct from trigger clear hook')
  assert.match(triggerSource, /data-studio-knowledge-loaded-count/)
  assert.match(triggerSource, /已载入 \$\{loadedCount\} 篇/)

  const clearLoadedBody = hookSource.match(/function handleClearLoaded\(\): void \{([\s\S]*?)\n  \}/)
  assert.ok(clearLoadedBody, 'handleClearLoaded body must exist')
  assert.match(clearLoadedBody[1], /setReceipt\(null\)/)
  assert.match(clearLoadedBody[1], /setError\(null\)/)
  assert.match(clearLoadedBody[1], /onClearLoaded\?\.\(\)/)
  assert.equal(clearLoadedBody[1].includes('setSelected'), false, 'clearing loaded references must not clear unchecked selections')
  assert.equal(clearLoadedBody[1].includes('setEntries'), false)
  assert.equal(clearLoadedBody[1].includes('loadKnowledgeReferences'), false)

  assert.match(mainSource, /onClearLoaded=\{handleKnowledgeClear\}/)
  const clearHandlerBody = mainSource.match(/const handleKnowledgeClear = useCallback\(\(\) => \{([\s\S]*?)\}, \[knowledgeKey\]\)/)
  assert.ok(clearHandlerBody, 'handleKnowledgeClear body must exist')
  assert.match(clearHandlerBody[1], /setKnowledgeSessionBuckets\(knowledgeKey, EMPTY_KNOWLEDGE_BUCKETS\)/)
  assert.match(clearHandlerBody[1], /setKnowledgeState\(\{ key: knowledgeKey, buckets: EMPTY_KNOWLEDGE_BUCKETS \}\)/)
  assert.equal(/delete|remove|write|fetch/i.test(clearHandlerBody[1]), false, 'clear only updates current space session bucket state')
})

/* ---------------------------- browser behavior --------------------------- */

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

async function launchHarness(browser, options = {}) {
  const harness = `
    import React, { useState } from 'react'
    import { createRoot } from 'react-dom/client'
    import { StudioKnowledgePicker } from './studio-knowledge-picker.tsx'

    window.__calls = []
    window.__applied = null
    window.__treeDeferred = false
    window.__pendingTree = []
    window.__pendingReads = []
    window.__meta = { configured: true, initialized: true, libraryId: 'lib-ui', revision: 6 }
    window.__tree = { children: [], initialized: true }
    window.__docs = {}
    const client = {
      async meta() {
        window.__calls.push(['meta'])
        if (window.__metaError) throw new Error(window.__metaError)
        return window.__meta
      },
      async tree() {
        window.__calls.push(['tree'])
        if (window.__treeDeferred) {
          return await new Promise((resolve) => window.__pendingTree.push(resolve))
        }
        if (window.__treeError) throw new Error(window.__treeError)
        return window.__tree
      },
      async readDocument(rel) {
        window.__calls.push(['readDocument', rel])
        if (window.__readDeferred) {
          return await new Promise((resolve) => window.__pendingReads.push([rel, resolve]))
        }
        if (window.__readErrors && window.__readErrors[rel]) throw new Error(window.__readErrors[rel])
        return window.__docs[rel]
      },
    }
    window.__client = client

    function Harness() {
      const [applied, setApplied] = useState(null)
      const [loadedCount, setLoadedCount] = useState(0)
      const [show, setShow] = useState(true)
      window.__setShow = setShow
      return React.createElement(
        'div',
        {
          style: {
            padding: 16,
            boxSizing: 'border-box',
            maxWidth: '100vw',
            overflowX: 'hidden',
          },
        },
        show
          ? React.createElement(
              'div',
              { style: { display: 'flex', justifyContent: 'flex-end', width: '100%' } },
              React.createElement(StudioKnowledgePicker, {
                client,
                loadedCount,
                compact: ${options.compact ? 'true' : 'false'},
                onApply(references, categories) {
                  const next = { references: references.map((ref) => ({
                    id: ref.id, label: ref.label, sourceRel: ref.sourceRel, contentHash: ref.contentHash, content: ref.content,
                  })), categories }
                  window.__applied = next
                  setApplied(next)
                  setLoadedCount(references.length)
                },
                onClearLoaded() {
                  window.__applied = null
                  setApplied(null)
                  setLoadedCount(0)
                },
              }),
            )
          : null,
        applied ? React.createElement('pre', {
          'data-test-applied': '',
          style: { whiteSpace: 'pre-wrap', wordBreak: 'break-all', maxWidth: '100%' },
        }, JSON.stringify(applied)) : null,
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
  const page = await browser.newPage()
  await page.setContent('<!doctype html><html><body><div id="root"></div></body></html>')
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  return page
}

const sha256 = (text) => createHash('sha256').update(text, 'utf8').digest('hex')

async function chooseCategory(page, rel, value) {
  await page.click(`[data-studio-knowledge-category="${rel}"]`)
  const option = `.wb-select__menu [role="option"][data-wb-option="${value}"]`
  await page.waitForSelector(option)
  await page.click(option)
}

async function categoryLabel(page, rel) {
  return page.locator(`[data-studio-knowledge-category="${rel}"] .wb-select__value`).textContent()
}

const browserSkip = browserExecutable ? false : 'no local Chromium executable available'

test('browser picker refreshes in place, keeps checked/category state, reports read errors and clears honestly', { skip: browserSkip }, async () => {
  const { chromium } = await import('playwright-core')
  const browser = await chromium.launch({ executablePath: browserExecutable, headless: true, args: ['--no-sandbox'] })
  try {
    const page = await launchHarness(browser)
    const externalRequests = []
    await page.route('**/*', (route) => { externalRequests.push(route.request().url()); return route.abort() })
    const a = '04-业务项目/通勤杯/产品事实.md'
    const b = '07-内容资产/故事.md'
    const removed = '01-关于我/移除.md'
    const node = (rel, name) => ({ type: 'file', rel, name, kind: 'document', editable: true })
    await page.evaluate(({ a, b, removed, hashA, hashB }) => {
      const node = (rel, name) => ({ type: 'file', rel, name, kind: 'document', editable: true })
      window.__tree = {
        children: [
          { type: 'dir', rel: '04-业务项目', name: '04-业务项目', children: [node(a, '产品事实.md')] },
          node(b, '故事.md'),
          node(removed, '移除.md'),
        ],
        initialized: true,
      }
      window.__docs = {
        [a]: { rel: a, content: '产品正文', hash: hashA, revision: 2, libraryId: 'lib-ui' },
        [b]: { rel: b, content: '故事正文', hash: hashB, revision: 3, libraryId: 'lib-ui' },
      }
      window.__readErrors = {}
    }, { a, b, removed, hashA: sha256('产品正文'), hashB: sha256('故事正文') })

    assert.equal(await page.evaluate(() => window.__calls.length), 0, 'mount makes no Host call')
    await page.click('[data-studio-knowledge-trigger]')
    await page.waitForSelector(`[data-studio-knowledge-doc="${a}"]`)
    assert.deepEqual(await page.evaluate(() => window.__calls), [['meta'], ['tree']])

    await page.check(`[data-studio-knowledge-check="${a}"]`)
    await chooseCategory(page, a, 'material')
    assert.equal(await page.getAttribute('[data-studio-knowledge-selected-count]', 'data-studio-knowledge-selected-count'), '1')

    // Refresh returns only a and b: removed doc and its selection disappear,
    // while a's explicit category and checkbox survive.
    await page.evaluate(({ a, b }) => {
      const node = (rel, name) => ({ type: 'file', rel, name, kind: 'document', editable: true })
      window.__tree = {
        children: [
          { type: 'dir', rel: '04-业务项目', name: '04-业务项目', children: [node(a, '产品事实.md')] },
          node(b, '故事.md'),
        ],
        initialized: true,
      }
    }, { a, b })
    await page.click('[data-studio-knowledge-refresh]')
    await page.waitForSelector(`[data-studio-knowledge-doc="${b}"]`)
    assert.equal(await page.locator(`[data-studio-knowledge-doc="${removed}"]`).count(), 0)
    assert.equal(await page.isChecked(`[data-studio-knowledge-check="${a}"]`), true)
    assert.equal(await categoryLabel(page, a), '素材文档')
    assert.equal(await categoryLabel(page, b), '素材文档')
    assert.equal(await page.getAttribute('[data-studio-knowledge-selected-count]', 'data-studio-knowledge-selected-count'), '1')

    // Only the checked doc is read; unread error is shown honestly and clears
    // receipt/application without faking success.
    await page.evaluate(({ a }) => { window.__readErrors = { [a]: '模拟读取失败' } }, { a })
    await page.click('[data-studio-knowledge-load]')
    await page.waitForSelector('[data-studio-knowledge-error]')
    assert.match(await page.textContent('[data-studio-knowledge-error]'), /模拟读取失败/)
    assert.equal(await page.locator('[data-studio-knowledge-receipt]').count(), 0)
    assert.equal(await page.evaluate(() => window.__applied), null)
    const failedReads = await page.evaluate(() => window.__calls.filter((call) => call[0] === 'readDocument').map((call) => call[1]))
    assert.deepEqual(failedReads, [a])

    await page.evaluate(() => { window.__readErrors = {} })
    await page.click('[data-studio-knowledge-load]')
    await page.waitForSelector('[data-studio-knowledge-receipt]')
    const applied = await page.evaluate(() => window.__applied)
    assert.equal(applied.references.length, 1)
    assert.equal(applied.references[0].sourceRel, a)
    assert.equal(applied.references[0].content, '产品正文')
    assert.deepEqual(applied.categories, { [a]: 'material' })
    assert.match(await page.textContent('[data-studio-knowledge-receipt]'), new RegExp(`哈希 ${sha256('产品正文').slice(0, 8)}`))
    assert.equal(await page.getAttribute('[data-studio-knowledge-loaded-count]', 'data-studio-knowledge-loaded-count'), '1')

    await page.click('[data-studio-knowledge-clear-loaded]')
    await page.waitForSelector('[data-test-applied]', { state: 'detached' })
    assert.equal(await page.evaluate(() => window.__applied), null)
    assert.equal(await page.locator('[data-studio-knowledge-loaded-count]').count(), 0)
    assert.deepEqual(externalRequests, [], 'isolated page must issue no external network request')
  } finally {
    await browser.close()
  }
})

test('browser compact picker shows loaded status and clears only loaded references from topbar and panel', { skip: browserSkip }, async () => {
  const { chromium } = await import('playwright-core')
  const browser = await chromium.launch({ executablePath: browserExecutable, headless: true, args: ['--no-sandbox'] })
  try {
    const page = await launchHarness(browser, { compact: true })
    const externalRequests = []
    await page.route('**/*', (route) => { externalRequests.push(route.request().url()); return route.abort() })
    const a = '04-业务项目/通勤杯/产品事实.md'
    const b = '07-内容资产/故事.md'
    await page.evaluate(({ a, b, hashA, hashB }) => {
      const node = (rel, name) => ({ type: 'file', rel, name, kind: 'document', editable: true })
      window.__tree = { children: [node(a, '产品事实.md'), node(b, '故事.md')], initialized: true }
      window.__docs = {
        [a]: { rel: a, content: '产品正文', hash: hashA, revision: 2, libraryId: 'lib-ui' },
        [b]: { rel: b, content: '故事正文', hash: hashB, revision: 3, libraryId: 'lib-ui' },
      }
      window.__readErrors = {}
    }, { a, b, hashA: sha256('产品正文'), hashB: sha256('故事正文') })
    assert.equal(await page.locator('[data-studio-knowledge-loaded-count]').count(), 0)

    await page.click('[data-studio-knowledge-trigger]')
    await page.waitForSelector(`[data-studio-knowledge-doc="${a}"]`)
    await page.check(`[data-studio-knowledge-check="${a}"]`)
    await page.click('[data-studio-knowledge-load]')
    await page.waitForSelector('[data-studio-knowledge-receipt]')
    await page.waitForSelector('[data-studio-knowledge-loaded-count="1"]')
    const status = page.locator('[data-studio-knowledge-loaded-count]')
    assert.equal(await status.count(), 1)
    assert.equal(await status.isVisible(), true)
    assert.match(await status.textContent(), /已载入 1 篇/)
    assert.equal(
      await status.evaluate((el) => el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().height > 0),
      true,
      'compact loaded status must be visibly measurable',
    )
    assert.match(await page.textContent('[data-studio-knowledge-trigger]'), /知识库资料 \(1\)/)
    assert.match(await page.getAttribute('[data-studio-knowledge-trigger]', 'aria-label'), /已载入 1 篇/)

    await page.check(`[data-studio-knowledge-check="${b}"]`)
    assert.equal(await page.getAttribute('[data-studio-knowledge-selected-count]', 'data-studio-knowledge-selected-count'), '2')
    const callsBeforePanelClear = await page.evaluate(() => window.__calls.length)
    await page.click('[data-studio-knowledge-panel-clear-loaded]')
    await page.waitForSelector('[data-test-applied]', { state: 'detached' })
    assert.equal(await page.evaluate(() => window.__applied), null)
    assert.equal(await page.evaluate(() => window.__calls.length), callsBeforePanelClear, 'clearing loaded references makes no Host request')
    assert.equal(await page.locator('[data-studio-knowledge-loaded-count]').count(), 0)
    assert.equal(await page.locator('[data-studio-knowledge-panel-loaded-count]').count(), 0)
    assert.equal(await page.locator('[data-studio-knowledge-panel-clear-loaded]').count(), 0)
    assert.equal(await page.locator('[data-studio-knowledge-receipt]').count(), 0)
    assert.equal(await page.isChecked(`[data-studio-knowledge-check="${a}"]`), true)
    assert.equal(await page.isChecked(`[data-studio-knowledge-check="${b}"]`), true)
    assert.equal(await page.getAttribute('[data-studio-knowledge-selected-count]', 'data-studio-knowledge-selected-count'), '2')
    const readsAfterPanelClear = await page.evaluate(() => window.__calls.filter((call) => call[0] === 'readDocument').map((call) => call[1]))
    assert.deepEqual(readsAfterPanelClear, [a], 'unloaded document b is never read')

    await page.uncheck(`[data-studio-knowledge-check="${b}"]`)
    await page.click('[data-studio-knowledge-load]')
    await page.waitForSelector('[data-studio-knowledge-loaded-count="1"]')
    assert.notEqual(await page.evaluate(() => window.__applied), null)
    const callsBeforeTopbarClear = await page.evaluate(() => window.__calls.length)
    await page.click('[data-studio-knowledge-clear-loaded]')
    await page.waitForSelector('[data-test-applied]', { state: 'detached' })
    assert.equal(await page.evaluate(() => window.__applied), null)
    assert.equal(await page.evaluate(() => window.__calls.length), callsBeforeTopbarClear)
    assert.equal(await page.locator('[data-studio-knowledge-loaded-count]').count(), 0)
    assert.equal(await page.isChecked(`[data-studio-knowledge-check="${a}"]`), true)
    assert.equal(await page.getAttribute('[data-studio-knowledge-selected-count]', 'data-studio-knowledge-selected-count'), '1')
    assert.deepEqual(externalRequests, [])
  } finally {
    await browser.close()
  }
})

test('browser picker drops stale async work after unmount and Escape closes returning focus', { skip: browserSkip }, async () => {
  const { chromium } = await import('playwright-core')
  const browser = await chromium.launch({ executablePath: browserExecutable, headless: true, args: ['--no-sandbox'] })
  try {
    const page = await launchHarness(browser)
    const rel = '07-内容资产/故事.md'
    await page.evaluate((rel) => {
      window.__treeDeferred = true
      window.__tree = { children: [{ type: 'file', rel, name: '故事.md', kind: 'document' }], initialized: true }
    }, rel)
    await page.click('[data-studio-knowledge-trigger]')
    await page.waitForSelector('[data-studio-knowledge-loading="list"]')
    assert.equal(await page.evaluate(() => window.__pendingTree.length), 1)

    // Unmount while the directory request is still pending; resolving it must
    // not resurrect a panel or call onApply on the dead picker.
    await page.evaluate(() => window.__setShow(false))
    await page.waitForSelector('[data-studio-knowledge-trigger]', { state: 'detached' })
    await page.evaluate((rel) => {
      window.__pendingTree.shift()({ children: [{ type: 'file', rel, name: '故事.md', kind: 'document' }], initialized: true })
    }, rel)
    await page.waitForTimeout(30)
    assert.equal(await page.locator('[data-studio-knowledge-panel]').count(), 0)
    assert.equal(await page.evaluate(() => window.__applied), null)

    // Remount is fresh: closed, no cached entries, no auto-fetch.
    const callsBefore = await page.evaluate(() => window.__calls.length)
    await page.evaluate(() => window.__setShow(true))
    await page.waitForSelector('[data-studio-knowledge-trigger]')
    assert.equal(await page.locator('[data-studio-knowledge-panel]').count(), 0)
    assert.equal(await page.evaluate(() => window.__calls.length), callsBefore)

    await page.click('[data-studio-knowledge-trigger]')
    await page.waitForSelector('[data-studio-knowledge-loading="list"]')
    await page.evaluate((rel) => {
      window.__treeDeferred = false
      window.__pendingTree.shift()({ children: [{ type: 'file', rel, name: '故事.md', kind: 'document' }], initialized: true })
    }, rel)
    await page.waitForSelector(`[data-studio-knowledge-doc="${rel}"]`)
    await page.keyboard.press('Escape')
    await page.waitForSelector('[data-studio-knowledge-panel]', { state: 'detached' })
    assert.equal(await page.evaluate(() => document.activeElement?.hasAttribute('data-studio-knowledge-trigger')), true)
  } finally {
    await browser.close()
  }
})
