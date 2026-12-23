/**
 * Foundation studio pages tests (rework task 09, migrated for E1 legacy consolidation).
 *
 * The legacy pages/foundation.tsx renderer was removed. Pure contracts stay on
 * the shared foundation-model.ts / foundation-store.ts modules; page coverage
 * now targets the active restored pages through StudioHost, including the
 * legacy `position` route that merges into the restored product hub.
 * Offline only: synthetic host references, no DSH launch, no model calls, no network.
 */
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const require = createRequire(resolve(repoRoot, 'package.json'))
const read = (relative) => readFileSync(resolve(repoRoot, relative), 'utf8')

const STUDIOS_DIR = 'plugins/workbench-brand/src/client/studios'
const PAGES_DIR = `${STUDIOS_DIR}/pages`
const RESTORED_DIR = `${STUDIOS_DIR}/restored`
const FOUNDATION_MODEL = `${PAGES_DIR}/foundation-model.ts`
const FOUNDATION_STORE = `${PAGES_DIR}/foundation-store.ts`

const model = await import('../../../plugins/workbench-brand/src/client/studios/pages/foundation-model.ts')
const store = await import('../../../plugins/workbench-brand/src/client/studios/pages/foundation-store.ts')

async function loadHostBundle() {
  const result = await build({
    entryPoints: [resolve(repoRoot, `${STUDIOS_DIR}/index.ts`)],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    target: 'node20',
    jsx: 'automatic',
    loader: { '.css': 'text' },
    external: ['react', 'react/jsx-runtime'],
    metafile: true,
    logLevel: 'silent',
  })
  const module = { exports: {} }
  new Function('require', 'module', 'exports', result.outputFiles[0].text)(require, module, module.exports)
  const inputs = Object.keys(result.metafile.inputs).map((entry) => entry.replace(/\\/g, '/'))
  return { exports: module.exports, inputs }
}

const studioUi = await loadHostBundle()
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const renderHost = (props) => renderToStaticMarkup(React.createElement(studioUi.exports.StudioHost, props))

let spaceCounter = 0
function freshContext(extra = {}) {
  spaceCounter += 1
  return { spaceId: `foundation-test-space-${spaceCounter}`, ...extra }
}

/* ------------------------------------------------------------------ */
/* Exports + pure model/store contracts                                */
/* ------------------------------------------------------------------ */

test('foundation shared modules stay while StudioHost bundles only the restored entries', () => {
  for (const name of [
    'createPersonaForm',
    'createProductForm',
    'createPositionForm',
    'validatePersona',
    'validateProduct',
    'validatePosition',
  ]) {
    assert.equal(typeof model[name], 'function', `shared foundation model keeps ${name}`)
  }
  for (const name of [
    'readFoundationDraft',
    'writeFoundationDraft',
    'clearFoundationDrafts',
    'readFoundationProductChoice',
    'rememberFoundationProductChoice',
  ]) {
    assert.equal(typeof store[name], 'function', `shared foundation store keeps ${name}`)
  }
  assert.equal(existsSync(resolve(repoRoot, `${PAGES_DIR}/foundation.tsx`)), false, 'legacy foundation renderer is removed')

  for (const [file, component] of [
    ['persona.tsx', 'RestoredPersonaStudio'],
    ['product-hub.tsx', 'RestoredProductHubStudio'],
  ]) {
    const source = read(`${RESTORED_DIR}/${file}`)
    assert.ok(source.includes(`export function ${component}(`), `${file} exports ${component}`)
    assert.ok(source.includes("from './shared/restored.tsx'"), `${file} reuses the shared restored shell`)
    assert.ok(studioUi.inputs.some((input) => input.endsWith(`/studios/restored/${file}`)), `${file} is bundled`)
  }
  assert.ok(studioUi.inputs.some((input) => input.endsWith('/studios/pages/foundation-model.ts')))
  assert.ok(studioUi.inputs.some((input) => input.endsWith('/studios/pages/foundation-store.ts')))
  assert.equal(
    studioUi.inputs.some((input) => input.endsWith('/studios/pages/foundation.tsx')),
    false,
    'removed legacy foundation renderer must not be bundled',
  )
  for (const input of studioUi.inputs) {
    assert.equal(input.includes('/src/features/'), false, `unexpected feature import ${input}`)
    assert.equal(input.includes('/server/'), false, `unexpected server import ${input}`)
  }
})

test('foundation model validates required fields, diffs fields and keeps reference metadata honest', () => {
  const ref = { id: 'persona-1', label: '店主口吻', version: 'v2', hint: '社区门店' }
  const generated = model.createPersonaForm(ref)
  assert.equal(generated.name, '店主口吻')
  assert.equal(generated.self, '')
  assert.equal(generated.audience, '')
  assert.equal(generated.expression, '')
  assert.equal(generated.memorySuggestion, false)

  const emptyValidation = model.validatePersona(generated)
  assert.equal(emptyValidation.ok, false)
  assert.equal(emptyValidation.first, 'self')
  assert.ok(emptyValidation.errors.self)
  assert.ok(emptyValidation.errors.audience)
  assert.ok(emptyValidation.errors.expression)

  const filled = {
    ...generated,
    self: '开店十年',
    audience: '附近上班族',
    expression: '克制具体',
    taboos: '不夸大',
    memorySuggestion: true,
  }
  assert.equal(model.validatePersona(filled).ok, true)
  const changes = model.personaChanges(generated, filled)
  assert.deepEqual(
    changes.map((change) => change.key),
    ['self', 'audience', 'expression', 'taboos', 'memorySuggestion'],
  )

  const personaState = model.createPersonaState({
    personas: [ref, { id: 'persona-2', label: '专家口吻', version: 'v1' }],
    prefill: { personaRefId: 'persona-2' },
    defaultPersonaId: 'persona-1',
  })
  assert.equal(personaState.sourceId, 'persona-2')
  assert.equal(personaState.drafts[model.personaEntryKey('persona-2')].name, '专家口吻')
  // Prefill with an invalid id falls back to the explicit default, then to new.
  const fallbackState = model.createPersonaState({
    personas: [ref],
    prefill: { personaRefId: 'missing' },
    defaultPersonaId: 'persona-1',
  })
  assert.equal(fallbackState.sourceId, 'persona-1')
  const newState = model.createPersonaState({ personas: [ref], prefill: { personaRefId: 'missing' } })
  assert.equal(newState.sourceId, '')
  const detached = model.detachPersonaToNew(newState, filled)
  assert.equal(detached.sourceId, '')
  assert.equal(detached.drafts[model.personaEntryKey('')].self, '开店十年')
  assert.equal(detached.versions[model.personaEntryKey('')], 0)

  const baseProduct = model.createProductForm(null, {
    materials: [{ id: 'mat-1', label: '主图' }, { id: 'mat-2', label: '详情图' }],
  })
  assert.equal(baseProduct.name, '')
  assert.deepEqual(baseProduct.materialRefIds, ['mat-1', 'mat-2'])
  assert.equal(model.validateProduct(baseProduct).ok, false)
  const productForm = {
    ...baseProduct,
    name: '同名礼盒',
    sellingPoints: [
      { id: 'point-1', text: '手工制作', evidence: '官方资料' },
      { id: 'point-2', text: '送礼体面', evidence: '' },
    ],
    specs: '500g',
    price: '待定',
    certificates: '',
    masterDocRef: 'doc-1',
    materialRefIds: ['mat-1'],
  }
  assert.equal(model.validateProduct(productForm).ok, true)
  const productDiff = model.productChanges(baseProduct, productForm)
  assert.deepEqual(
    productDiff.map((change) => change.key),
    ['name', 'sellingPoints', 'specs', 'price', 'masterDocRef', 'materialRefIds'],
  )
  assert.match(productDiff.find((change) => change.key === 'sellingPoints').after, /依据：未填写/)
  assert.equal(
    model.createProductState(
      {
        products: [
          { id: 'prod-a', label: '同名礼盒', version: 'v1' },
          { id: 'prod-b', label: '同名礼盒', version: 'v2' },
        ],
        defaultProductId: 'prod-a',
      },
      'prod-b',
    ).sourceId,
    'prod-b',
  )
  const productState = model.createProductState({ products: [{ id: 'prod-a', label: '甲', version: 'v1' }] })
  assert.equal(productState.sourceId, '')
  assert.equal(
    model.createProductState({ products: [{ id: 'prod-a', label: '甲', version: 'v1' }], prefill: { productRefId: 'prod-a' } }).sourceId,
    'prod-a',
  )
  const newProduct = model.createProductState({ products: [{ id: 'prod-a', label: '甲', version: 'v1' }] })
  const detachedProduct = model.detachProductToNew(newProduct, productForm)
  assert.equal(detachedProduct.sourceId, '')
  assert.equal(detachedProduct.drafts[model.productEntryKey('')].name, '同名礼盒')

  const positionEmpty = model.validatePosition(model.createPositionForm(), '', false)
  assert.equal(positionEmpty.ok, false)
  assert.equal(positionEmpty.first, 'manualProductName')
  assert.ok(positionEmpty.errors.audience)
  const positionInvalidRef = model.validatePosition(
    { ...model.createPositionForm(), audience: ' xanth ' },
    'prod-gone',
    false,
  )
  assert.equal(positionInvalidRef.ok, false)
  assert.equal(positionInvalidRef.first, 'productRef')
  const positionFacts = {
    ...model.createPositionForm(),
    audience: '上班族',
    facts: [{ id: 'fact-1', text: '有检测报告', source: '报告编号' }],
    assumptions: [{ id: 'assumption-1', text: '可能更在意便携', source: '' }],
    suggestions: [
      { id: 'sug-1', text: '便携装', source: '报告', confirmed: true },
      { id: 'sug-2', text: '送礼体面', source: '', confirmed: false },
    ],
    competitors: [{ id: 'competitor-1', text: '竞品便宜', source: '' }],
    constraints: '不夸大',
  }
  assert.equal(model.validatePosition(positionFacts, 'prod-a', true).ok, true)
  const positionDiff = model.positionChanges(model.createPositionForm(), positionFacts)
  assert.deepEqual(
    positionDiff.map((change) => change.key),
    ['audience', 'facts', 'assumptions', 'suggestions', 'competitors', 'constraints'],
  )
  assert.match(positionDiff.find((change) => change.key === 'suggestions').after, /已本地确认/)
  const posState = model.createPositionState(
    {
      products: [
        { id: 'prod-a', label: '甲', version: 'v1' },
        { id: 'prod-b', label: '乙', version: 'v2' },
      ],
      defaultProductId: 'prod-a',
    },
    'prod-b',
  )
  assert.equal(posState.productId, 'prod-b')
  assert.equal(
    model.createPositionState({
      products: [{ id: 'prod-only', label: '唯一产品', version: 'v1' }],
    }).productId,
    'prod-only',
  )
  assert.equal(
    model.createPositionState({
      products: [
        { id: 'prod-a', label: '甲', version: 'v1' },
        { id: 'prod-b', label: '乙', version: 'v2' },
      ],
      prefill: { productRefId: 'prod-a' },
    }, 'prod-b').productId,
    'prod-a',
  )
  const detachedPosition = model.detachPositionProductToManual(posState, positionFacts, {
    id: 'prod-b',
    label: '乙',
    version: 'v2',
  })
  assert.equal(detachedPosition.productId, '')
  assert.equal(detachedPosition.drafts[model.positionEntryKey('')].manualProductName, '乙')
  assert.equal(detachedPosition.drafts[model.positionEntryKey('')].audience, '上班族')
  const materialsOff = model.setPositionMaterialSelected(posState, 'mat-1', false)
  assert.equal(model.isPositionMaterialSelected(materialsOff, 'mat-1'), false)
  assert.equal(model.setPositionMaterialSelected(materialsOff, 'mat-1', true).canceledMaterialIds.length, 0)
  assert.equal(
    model.foundationSelectionScopeKey({ spaceId: ' s ', projectId: ' p ' }),
    's::p',
  )
  assert.equal(model.foundationSelectionScopeKey({}), 'default-space::no-project')
})

test('foundation memory store is memory-only, clones values, and clears cleanly', () => {
  store.clearFoundationDrafts()
  const value = { name: '草稿', list: [{ id: 'a', text: 'x' }] }
  store.writeFoundationDraft('key-1', value)
  value.name = '外部已改'
  const readBack = store.readFoundationDraft('key-1')
  assert.equal(readBack.name, '草稿')
  readBack.list[0].text = '读回后改'
  assert.equal(store.readFoundationDraft('key-1').list[0].text, 'x')
  assert.equal(store.readFoundationDraft('missing'), null)
  store.rememberFoundationProductChoice('space::project', 'prod-1')
  assert.equal(store.readFoundationProductChoice('space::project'), 'prod-1')
  store.rememberFoundationProductChoice('space::project', '')
  assert.equal(store.readFoundationProductChoice('space::project'), null)
  store.clearFoundationDrafts()
  assert.equal(store.readFoundationDraft('key-1'), null)
})

/* ------------------------------------------------------------------ */
/* Restored page SSR and static boundaries                             */
/* ------------------------------------------------------------------ */

test('restored PersonaStudio SSR through StudioHost is local-only and never asks for a password', () => {
  const html = renderHost({ pageId: 'persona', context: freshContext() })
  assert.ok(html.includes('data-no996-studio-root=""'))
  assert.ok(html.includes('data-no996-restored=""'))
  assert.ok(html.includes('data-studio-page="persona"'))
  assert.ok(html.includes('data-persona-cards=""'))
  assert.ok(html.includes('data-persona-card="default-content"'))
  assert.ok(html.includes('建立人设'))
  assert.ok(html.includes('内容表达默认人设'))
  assert.ok(html.includes('不写入知识库或正式档案'))
  assert.equal(html.includes('data-studio-placeholder='), false)
  assert.equal(html.includes('data-studio-missing=""'), false)
  assert.doesNotMatch(html, /type="password"/i)
  assert.doesNotMatch(html, /已生成|生成成功|已写入正式|保存成功|发布成功|已保存到知识库/)
  assert.doesNotMatch(html, /<img\b/i)
})

test('restored ProductHubStudio SSR renders explicit host products and materials locally', () => {
  const empty = renderHost({ pageId: 'product-hub', context: freshContext() })
  assert.ok(empty.includes('data-no996-restored=""'))
  assert.ok(empty.includes('data-studio-page="product-hub"'))
  assert.ok(empty.includes('产品中心'))
  assert.ok(empty.includes('新建产品草稿'))
  assert.ok(empty.includes('三阶段产品分析'))
  assert.ok(empty.includes('产品知识母文档'))
  assert.ok(empty.includes('data-product-stage="0"'))
  assert.ok(empty.includes('data-studio-ai-status="unavailable"'))
  assert.doesNotMatch(empty, /<img\b/i)

  const html = renderHost({
    pageId: 'product-hub',
    context: freshContext({
      projectId: 'proj-foundation',
      products: [
        { id: 'prod-a', label: '同名礼盒', version: 'v1', hint: '门店装' },
        { id: 'prod-b', label: '同名礼盒', version: 'v2', hint: '礼盒装' },
      ],
      materials: [{ id: 'mat-1', label: '产品主图', version: 'v1' }],
    }),
  })
  assert.ok(html.includes('data-no996-restored=""'))
  assert.ok(html.includes('data-studio-page="product-hub"'))
  assert.ok(html.includes('data-product-stage'))
  assert.ok(html.includes('data-product-stage-state="empty"'))
  assert.ok((html.match(/同名礼盒/g) ?? []).length >= 2, 'same-name products stay distinct by ID/version')
  assert.ok(html.includes('产品主图'))
  assert.ok(html.includes('三阶段产品分析'))
  assert.ok(html.includes('产品名称'))
  assert.doesNotMatch(html, /<img\b/i)
  assert.doesNotMatch(html, /已生成成功|已保存成功|发布成功|已发布|已写入正式|已保存到知识库/)
  assert.match(html, /未就绪|未连接|未提供|不写入|不会自动/)
})

test('legacy position route renders the restored ProductHubStudio merged view', () => {
  const html = renderHost({
    pageId: 'position',
    context: freshContext({
      projectId: 'proj-position',
      products: [{ id: 'prod-a', label: '产品甲', version: 'v1' }],
      materials: [{ id: 'mat-a', label: '资料甲', version: 'r1' }],
      defaultProductId: 'prod-a',
    }),
  })
  assert.ok(html.includes('data-no996-restored=""'))
  assert.ok(html.includes('data-studio-page="product-hub"'))
  assert.equal(html.includes('data-studio-page="position"'), false)
  assert.ok(html.includes('产品中心'))
  assert.ok(html.includes('产品甲'))
  assert.ok(html.includes('资料甲'))
  assert.ok(html.includes('data-product-stage'))
  assert.doesNotMatch(html, /已生成成功|已保存成功|发布成功|已发布|已写入正式|已保存到知识库/)
})

test('restored foundation pages keep host handoff idle during SSR even with a ready adapter', () => {
  const calls = []
  const context = freshContext({
    execution: {
      id: 'ssr-ready-foundation',
      status: () => ({ state: 'ready' }),
      submit: async () => ({ status: 'accepted' }),
    },
  })
  const actions = {
    bringToConversation: (handoff) => {
      calls.push(handoff)
      return true
    },
    notify: () => {},
  }
  for (const [pageId, renderedPageId] of [
    ['persona', 'persona'],
    ['product-hub', 'product-hub'],
    ['position', 'product-hub'],
  ]) {
    const html = renderHost({ pageId, context, actions })
    assert.ok(html.includes('data-no996-restored=""'), `${pageId} stays restored`)
    assert.ok(html.includes(`data-studio-page="${renderedPageId}"`), `${pageId} renders ${renderedPageId}`)
  }
  assert.equal(calls.length, 0, 'SSR must never trigger bringToConversation')
})

test('foundation shared sources stay local-only and restored pages reuse the shared shell', () => {
  for (const [name, relative] of [
    ['foundation-model.ts', `${PAGES_DIR}/foundation-model.ts`],
    ['foundation-store.ts', `${PAGES_DIR}/foundation-store.ts`],
  ]) {
    const source = read(relative)
    assert.doesNotMatch(source, /\bfetch\s*\(/, `${name} must not fetch`)
    assert.doesNotMatch(source, /XMLHttpRequest/, `${name} must not use XHR`)
    assert.doesNotMatch(source, /localStorage\.|sessionStorage\.|indexedDB\./, `${name} must not use browser storage`)
    assert.doesNotMatch(source, /document\.cookie/, `${name} must not touch cookies`)
    assert.doesNotMatch(source, /new WebSocket|navigator\.sendBeacon/, `${name} must not open network channels`)
    assert.doesNotMatch(source, /navigator\.clipboard|clipboard\.write/, `${name} must not use clipboard`)
    assert.doesNotMatch(source, /FileReader|createObjectURL|FormData\s*\(/, `${name} must not upload files`)
    assert.doesNotMatch(source, /dangerouslySetInnerHTML/, `${name} must not inject HTML`)
    assert.doesNotMatch(source, /type="password"/, `${name} must not ask for passwords`)
    assert.doesNotMatch(source, /console\.(log|warn|error)/, `${name} must not log to console`)
    assert.doesNotMatch(source, /\beval\s*\(/, `${name} must not eval`)
  }
  for (const file of ['persona.tsx', 'product-hub.tsx']) {
    const source = read(`${RESTORED_DIR}/${file}`)
    assert.ok(source.includes("from './shared/restored.tsx'"), `${file} reuses the restored shared module`)
    assert.ok(source.includes('RestoredHeader'), `${file} reuses the restored topbar`)
    assert.equal(source.includes('data-no996-studios'), false, `${file} must not inject the legacy stylesheet`)
  }
})
