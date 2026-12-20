/**
 * Rework 15.01 / 15.02 / 15.07 (task 09): foundation studio pages
 * (PersonaStudio, ProductHubStudio, PositionStudio) contract, SSR, static
 * boundary and real-browser evidence.
 *
 * Offline only: synthetic host references, no DSH launch, no model calls,
 * no network beyond the local loopback test harness, no credentials. The
 * browser section is skipped with an explicit message when Chrome is absent.
 */
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import test, { after, before } from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const require = createRequire(resolve(repoRoot, 'package.json'))
const read = (relative) => readFileSync(resolve(repoRoot, relative), 'utf8')

const PAGES_DIR = 'plugins/workbench-brand/src/client/studios/pages'
const FOUNDATION_TSX = `${PAGES_DIR}/foundation.tsx`
const FOUNDATION_MODEL = `${PAGES_DIR}/foundation-model.ts`
const FOUNDATION_STORE = `${PAGES_DIR}/foundation-store.ts`
const STUDIOS_CSS = 'plugins/workbench-brand/src/client/studios/studios.css'

const model = await import('../../../plugins/workbench-brand/src/client/studios/pages/foundation-model.ts')
const store = await import('../../../plugins/workbench-brand/src/client/studios/pages/foundation-store.ts')

async function loadFoundationBundle() {
  const result = await build({
    entryPoints: [resolve(repoRoot, FOUNDATION_TSX)],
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
  const code = result.outputFiles[0].text
  const module = { exports: {} }
  new Function('require', 'module', 'exports', code)(require, module, module.exports)
  const inputs = Object.keys(result.metafile.inputs).map((entry) => entry.replace(/\\\\/g, '/'))
  return { exports: module.exports, inputs }
}

const foundation = await loadFoundationBundle()
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const { PersonaStudio, ProductHubStudio, PositionStudio } = foundation.exports
const render = (component, props = {}) => renderToStaticMarkup(React.createElement(component, props))

let spaceCounter = 0
function freshContext(extra = {}) {
  spaceCounter += 1
  return { spaceId: `foundation-test-space-${spaceCounter}`, ...extra }
}

/* ------------------------------------------------------------------ */
/* Exports + pure model/store contracts                                */
/* ------------------------------------------------------------------ */

test('foundation bundle exports the three studio components and stays inside the studio module', () => {
  assert.equal(typeof PersonaStudio, 'function')
  assert.equal(typeof ProductHubStudio, 'function')
  assert.equal(typeof PositionStudio, 'function')
  assert.equal(typeof foundation.exports.clearFoundationDrafts, 'function')
  assert.deepEqual(Object.keys(foundation.exports.FOUNDATION_STUDIO_PAGES), [
    'persona',
    'product-hub',
    'position',
  ])
  assert.equal(foundation.exports.FOUNDATION_STUDIO_PAGES.persona, PersonaStudio)
  assert.equal(foundation.exports.FOUNDATION_STUDIO_PAGES['product-hub'], ProductHubStudio)
  assert.equal(foundation.exports.FOUNDATION_STUDIO_PAGES.position, PositionStudio)
  assert.ok(foundation.inputs.some((input) => input.endsWith('/studios/pages/foundation.tsx')))
  assert.ok(foundation.inputs.some((input) => input.endsWith('/studios/StudioFrame.tsx')))
  for (const input of foundation.inputs) {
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
/* SSR contract: honest first screen, no fake data                     */
/* ------------------------------------------------------------------ */

test('PersonaStudio SSR: first screen is honest, local-only, has no password input and hides optional details', () => {
  const html = render(PersonaStudio, { context: freshContext() })
  assert.match(html, /data-studio-page="persona"/)
  assert.match(html, /class="no996-studio__title"[^>]*>人设账号卡</)
  assert.match(html, /data-studio-connected="false"/)
  assert.match(html, /未连接 AI 执行/)
  assert.match(html, /当前空间未提供可引用的人设资料/)
  assert.match(html, /仅内存草稿/)
  assert.match(html, /刷新或关闭后丢失/)
  assert.match(html, /data-studio-primary=""/)
  assert.match(html, /保存本地草稿/)
  assert.match(html, /data-foundation-ref-empty="persona"/)
  assert.match(html, /表达禁忌、案例和来源/)
  assert.match(html, /data-foundation-disclosure="persona-details"[^>]*aria-expanded="false"|aria-expanded="false"[^>]*data-foundation-disclosure="persona-details"/)
  assert.match(html, /hidden=""[^>]*data-foundation-details="persona-details"|data-foundation-details="persona-details"[^>]*hidden=""/)
  assert.match(html, /data-foundation-summary="persona"/)
  assert.match(html, /未连接 AI 执行：本页不会自动生成、整理或改写人设内容/)
  assert.doesNotMatch(html, /type="password"/)
  assert.doesNotMatch(html, /已生成|生成成功|已写入正式|保存成功|发布成功|已保存到知识库/)
  assert.doesNotMatch(html, /<img\b/)
  assert.match(html, /不是登录账号，不收集密码或验证码/)
})

test('PersonaStudio SSR: host personas are rendered by ID/version and can be edited as a local draft', () => {
  const html = render(PersonaStudio, {
    context: freshContext({
      personas: [
        { id: 'p1', label: '甲口吻', version: 'v1', hint: '说明甲' },
        { id: 'p2', label: '乙口吻', version: 'v2' },
      ],
      prefill: { personaRefId: 'p2' },
    }),
  })
  assert.match(html, /data-foundation-ref-item="persona"[^>]*data-ref-id="p1"|data-ref-id="p1"/)
  assert.match(html, /data-ref-id="p2"/)
  assert.match(html, /引用 ID：p1/)
  assert.match(html, /引用 ID：p2/)
  assert.match(html, /已引用：乙口吻（v2） · ID p2/)
  assert.match(html, /value="乙口吻"/)
  assert.match(html, /data-foundation-clear-ref="persona"/)
  assert.match(html, /取消引用/)
})

test('ProductHubStudio SSR: empty states stay blank, write/upload boundaries are explicit, details are folded', () => {
  const html = render(ProductHubStudio, { context: freshContext() })
  assert.match(html, /data-studio-page="product-hub"/)
  assert.match(html, /class="no996-studio__title"[^>]*>产品中心</)
  assert.match(html, /data-studio-connected="false"/)
  assert.match(html, /当前空间未提供可引用的产品资料/)
  assert.match(html, /尚未填写卖点和依据/)
  assert.match(html, /暂无可用素材缩略图/)
  assert.match(html, /不会伪造图片、缩略图或上传结果/)
  assert.match(html, /data-foundation-disclosure="product-details"/)
  assert.match(html, /hidden=""[^>]*data-foundation-details="product-details"|data-foundation-details="product-details"[^>]*hidden=""/)
  assert.match(html, /规格、价格、证书与知识库引用/)
  assert.match(html, /data-foundation-field="master-doc-ref"/)
  assert.match(html, /未连接产品\/知识库写入接口/)
  assert.match(html, /仅内存草稿/)
  assert.match(html, /刷新或关闭后丢失/)
  assert.match(html, /未连接 AI 执行：不会自动提取字段、生成卖点或分析产品/)
  assert.match(html, /data-studio-primary=""/)
  assert.match(html, /保存本地草稿/)
  assert.doesNotMatch(html, /type="file"/)
  assert.doesNotMatch(html, /<img\b/)
  assert.doesNotMatch(html, /已生成|生成成功|已写入正式|保存成功|发布成功|已保存到知识库/)
})

test('ProductHubStudio SSR: same-name products stay distinct by ID/version and materials are cancellable references', () => {
  const html = render(ProductHubStudio, {
    context: freshContext({
      products: [
        { id: 'prod-a', label: '同名礼盒', version: 'v1', hint: '门店装' },
        { id: 'prod-b', label: '同名礼盒', version: 'v2', hint: '礼盒装' },
      ],
      materials: [{ id: 'mat-1', label: '产品主图', version: 'v1' }],
      prefill: { productRefId: 'prod-b' },
    }),
  })
  assert.match(html, /data-foundation-product-pick="prod-a"/)
  assert.match(html, /data-foundation-product-pick="prod-b"/)
  assert.match(html, /引用 ID：prod-a/)
  assert.match(html, /引用 ID：prod-b/)
  assert.match(html, /aria-pressed="true"/)
  assert.match(html, /已引用：同名礼盒（v2） · ID prod-b/)
  assert.match(html, /value="同名礼盒"/)
  assert.match(html, /data-foundation-duplicate-name=""/)
  assert.match(html, /当前空间已有同名产品引用：ID prod-a/)
  assert.match(html, /data-foundation-material-toggle="mat-1"/)
  assert.match(html, /产品主图/)
  assert.match(html, /仅名称引用，无缩略图/)
})

test('PositionStudio SSR: empty product/materials states, separated facts/assumptions/suggestions, folded competition/params', () => {
  const html = render(PositionStudio, { context: freshContext() })
  assert.match(html, /data-studio-page="position"/)
  assert.match(html, /class="no996-studio__title"[^>]*>产品定位</)
  assert.match(html, /data-studio-connected="false"/)
  assert.match(html, /无可用产品资料/)
  assert.match(html, /data-foundation-field="manual-product-name"/)
  assert.match(html, /data-foundation-field="audience"/)
  assert.match(html, /有来源的事实/)
  assert.match(html, /受众假设/)
  assert.match(html, /建议卖点/)
  assert.match(html, /尚未填写有来源的事实/)
  assert.match(html, /尚未填写受众假设/)
  assert.match(html, /尚未填写建议卖点/)
  assert.match(html, /data-foundation-disclosure="position-more"/)
  assert.match(html, /hidden=""[^>]*data-foundation-details="position-more"|data-foundation-details="position-more"[^>]*hidden=""/)
  assert.match(html, /data-foundation-section="competitors"/)
  assert.match(html, /竞争信息必须注明来源/)
  assert.match(html, /data-foundation-field="constraints"/)
  assert.match(html, /data-foundation-action="analyze"[^>]*disabled=""|disabled=""[^>]*data-foundation-action="analyze"/)
  assert.match(html, /分析定位（未连接）/)
  assert.match(html, /未连接 AI 执行：本页不会自动分析定位/)
  assert.match(html, /未连接产品写入接口/)
  assert.match(html, /仅内存草稿/)
  assert.match(html, /刷新或关闭后丢失/)
  assert.match(html, /保存定位草稿/)
  assert.doesNotMatch(html, /已分析|生成成功|已写入正式|保存成功|发布成功|已保存到知识库/)
  assert.doesNotMatch(html, /<img\b/)
})

test('PositionStudio SSR: current product and materials are listed with cancellable references', () => {
  const html = render(PositionStudio, {
    context: freshContext({
      products: [
        { id: 'prod-a', label: '产品甲', version: 'v1' },
        { id: 'prod-b', label: '产品乙', version: 'v2' },
      ],
      materials: [
        { id: 'mat-a', label: '资料甲', version: 'r1' },
        { id: 'mat-b', label: '资料乙' },
      ],
      defaultProductId: 'prod-a',
    }),
  })
  assert.match(html, /data-foundation-position-product="prod-a"/)
  assert.match(html, /data-foundation-position-product="prod-b"/)
  assert.match(html, /已引用：产品甲（v1） · ID prod-a/)
  assert.match(html, /data-foundation-ref="position-product"/)
  assert.match(html, /data-foundation-clear-ref="position-product"/)
  assert.doesNotMatch(html, /data-foundation-field="manual-product-name"/)
  assert.match(html, /data-foundation-material-toggle="mat-a"/)
  assert.match(html, /data-foundation-material-toggle="mat-b"/)
  assert.match(html, /已引用 2\/2 个素材/)
  assert.match(html, /取消引用/)
})

/* ------------------------------------------------------------------ */
/* Static boundary and shared stylesheet checks                        */
/* ------------------------------------------------------------------ */

test('foundation sources stay local-only and reuse existing studio classes', () => {
  const tsx = read(FOUNDATION_TSX)
  const modelSource = read(FOUNDATION_MODEL)
  const storeSource = read(FOUNDATION_STORE)
  const css = read(STUDIOS_CSS)
  for (const [name, source] of [
    ['foundation.tsx', tsx],
    ['foundation-model.ts', modelSource],
    ['foundation-store.ts', storeSource],
  ]) {
    assert.doesNotMatch(source, /\bfetch\s*\(/, `${name} must not fetch`)
    assert.doesNotMatch(source, /XMLHttpRequest/, `${name} must not use XHR`)
    assert.doesNotMatch(source, /localStorage\.|sessionStorage\.|indexedDB\./, `${name} must not use browser storage`)
    assert.doesNotMatch(source, /document\.cookie/, `${name} must not touch cookies`)
    assert.doesNotMatch(source, /new WebSocket|navigator\.sendBeacon/, `${name} must not open network channels`)
    assert.doesNotMatch(source, /navigator\.clipboard|clipboard\.write/, `${name} must not use clipboard`)
    assert.doesNotMatch(source, /FileReader|createObjectURL|new FormData|FormData\s*\(/, `${name} must not upload files`)
    assert.doesNotMatch(source, /dangerouslySetInnerHTML/, `${name} must not inject HTML`)
    assert.doesNotMatch(source, /type="password"/, `${name} must not ask for passwords`)
    assert.doesNotMatch(source, /console\.(log|warn|error)/, `${name} must not log to console`)
    assert.doesNotMatch(source, /\beval\s*\(/, `${name} must not eval`)
  }
  assert.match(tsx, /import \{ StudioFrame \} from '\.\.\/StudioFrame\.tsx'/)
  assert.match(tsx, /import \{ getStudioPage \} from '\.\.\/pages\.ts'/)
  assert.match(tsx, /import \{ readStudioConnection \} from '\.\.\/execution\.ts'/)
  assert.match(tsx, /import type \{[^}]*StudioPageProps/m)
  assert.doesNotMatch(tsx, /<style\b|data-no996-studios/, 'foundation pages must not inject their own stylesheet')
  const usedClasses = new Set(tsx.match(/no996-studio__[a-zA-Z0-9_-]+/g) ?? [])
  assert.ok(usedClasses.size > 20)
  for (const className of usedClasses) {
    assert.ok(css.includes(`.${className}`), `class ${className} must exist in the shared studios stylesheet`)
  }
  // The shared stylesheet already covers dark theme, narrow screens and reduced motion.
  assert.match(css, /body\[data-ds-dark-theme\] \.no996-studio/)
  assert.match(css, /@media \(max-width: 560px\)/)
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/)
})

/* ------------------------------------------------------------------ */
/* Real Chrome interaction evidence (skipped honestly when absent)     */
/* ------------------------------------------------------------------ */

const CHROME_PATH = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
let server = null
let baseUrl = ''
let browser = null
let setupError = null

const HARNESS_ENTRY = `
import React from 'react'
import { createRoot } from 'react-dom/client'
import {
  PersonaStudio,
  ProductHubStudio,
  PositionStudio,
  clearFoundationDrafts,
} from './plugins/workbench-brand/src/client/studios/pages/foundation.tsx'

const COMPONENTS = {
  persona: PersonaStudio,
  'product-hub': ProductHubStudio,
  position: PositionStudio,
}
let root = null
let currentPage = null
let currentProps = null

function mount() {
  if (!root) root = createRoot(document.getElementById('root'))
  root.render(React.createElement(COMPONENTS[currentPage], currentProps))
}

window.__mount = (pageId, options = {}) => {
  if (root) {
    root.unmount()
    root = null
  }
  if (options.reset) clearFoundationDrafts()
  currentPage = pageId
  const calls = { back: 0, notify: [], selectedPages: [] }
  window.__calls = calls
  currentProps = {
    context: { ...(options.context || {}) },
    actions: {
      onBack: () => { calls.back += 1 },
      notify: (message, tone) => { calls.notify.push({ message, tone }) },
      onSelectPage: (id) => { calls.selectedPages.push(id) },
    },
    injectStyle: true,
  }
  mount()
}

window.__unmount = () => {
  if (root) {
    root.unmount()
    root = null
  }
}

window.__remount = () => {
  if (!root) root = createRoot(document.getElementById('root'))
  mount()
}

window.__rerenderContext = (patch) => {
  currentProps = { ...currentProps, context: { ...currentProps.context, ...patch } }
  mount()
}

window.__setProject = (projectId) => {
  currentProps = { ...currentProps, context: { ...currentProps.context, projectId } }
  mount()
}

window.__reset = () => {
  if (root) {
    root.unmount()
    root = null
  }
  clearFoundationDrafts()
}
`

before(async () => {
  try {
    if (!existsSync(CHROME_PATH)) {
      setupError = new Error(`Chrome not found at ${CHROME_PATH}`)
      return
    }
    const result = await build({
      stdin: {
        contents: HARNESS_ENTRY,
        resolveDir: repoRoot,
        loader: 'tsx',
        sourcefile: 'foundation-browser-harness.tsx',
      },
      bundle: true,
      write: false,
      format: 'iife',
      platform: 'browser',
      target: 'es2020',
      jsx: 'automatic',
      loader: { '.css': 'text' },
      define: { 'process.env.NODE_ENV': '"production"' },
      logLevel: 'silent',
    })
    const bundleCode = result.outputFiles[0].text
    server = createServer((request, response) => {
      if (request.url === '/bundle.js') {
        response.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8' })
        response.end(bundleCode)
        return
      }
      if (request.url === '/') {
        response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
        response.end(
          '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>foundation studio test</title></head><body><div id="root"></div><script src="/bundle.js"></script></body></html>',
        )
        return
      }
      response.writeHead(404)
      response.end('not found')
    })
    await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen))
    const address = server.address()
    baseUrl = `http://127.0.0.1:${address.port}`
    browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true, args: ['--no-sandbox'] })
  } catch (error) {
    setupError = error instanceof Error ? error : new Error(String(error))
  }
})

after(async () => {
  if (browser) await browser.close()
  if (server) await new Promise((resolveClose) => server.close(resolveClose))
})

function skipWithoutChrome(t) {
  if (setupError) {
    t.skip(`Chrome unavailable: ${setupError.message}`)
    return true
  }
  return false
}

async function openHarness() {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
  const pageErrors = []
  const requests = []
  page.on('pageerror', (error) => pageErrors.push(String(error)))
  page.on('request', (request) => {
    if (request.url().endsWith('/favicon.ico')) return
    requests.push(request.url())
  })
  await page.goto(baseUrl)
  await page.waitForFunction(() => typeof window.__mount === 'function')
  return { page, pageErrors, requests }
}

async function mountPage(page, pageId, options) {
  await page.evaluate(
    ({ pageId, options }) => window.__mount(pageId, options),
    { pageId, options },
  )
  await page.waitForSelector(`[data-studio-page="${pageId}"]`)
}

async function textOf(page, selector) {
  const value = await page.textContent(selector)
  assert.ok(value !== null, `missing text for ${selector}`)
  return value
}

test('Persona browser interaction: switch identities, confirm changes, cancel/ref, memory consent, Esc/focus, unmount/project isolation and invalid ref', async (t) => {
  if (skipWithoutChrome(t)) return
  const { page, pageErrors, requests } = await openHarness()
  try {
    const context = {
      spaceId: 'browser-persona-space',
      projectId: 'proj-1',
      personas: [
        { id: 'p1', label: '老板口吻', version: 'v1', hint: '门店日常' },
        { id: 'p2', label: '专家口吻', version: 'v2' },
      ],
    }
    await mountPage(page, 'persona', { reset: true, context })
    const requestBaseline = requests.length

    assert.match(await textOf(page, '[data-studio-connection]'), /未连接 AI 执行/)
    assert.equal(await page.locator('[data-foundation-ref-item="persona"]').count(), 2)

    // Select an existing persona reference: ID/version chip and editable name.
    await page.click('[data-ref-id="p1"]')
    await page.waitForSelector('[data-foundation-ref="persona"]')
    assert.match(await textOf(page, '[data-foundation-ref="persona"]'), /老板口吻（v1） · ID p1/)
    assert.equal(await page.inputValue('[data-foundation-field="name"]'), '老板口吻')

    await page.fill('[data-foundation-field="self"]', '在社区开店十年的店主')
    await page.fill('[data-foundation-field="audience"]', '附近想喝好茶的上班族')
    await page.fill('[data-foundation-field="expression"]', '克制、具体、不夸张')
    assert.match(await textOf(page, '[data-foundation-summary="persona"]'), /我是谁/)

    // Saving an edit to an existing reference must show changed fields before overwrite.
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-foundation-confirm]')
    assert.match(await textOf(page, '[data-foundation-confirm]'), /我是谁/)
    assert.match(await textOf(page, '[data-foundation-confirm]'), /写给谁/)
    await page.click('[data-foundation-confirm-cancel]')
    await page.waitForFunction(() => !document.querySelector('[data-foundation-confirm]'))
    assert.equal(await page.inputValue('[data-foundation-field="self"]'), '在社区开店十年的店主')
    await page.waitForFunction(() => document.activeElement?.hasAttribute('data-studio-primary'))

    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-foundation-confirm]')
    await page.click('[data-foundation-confirm-save]')
    await page.waitForSelector('[data-foundation-status]')
    assert.match(await textOf(page, '[data-foundation-status]'), /已保存到本页内存草稿（本地 v1）/)
    assert.match(await textOf(page, '[data-foundation-status]'), /刷新或关闭后丢失/)
    assert.equal(
      await page.getAttribute('[data-foundation-local-version]', 'data-foundation-local-version'),
      '1',
    )

    // Switching between two personas keeps each draft; unsaved changes remain local.
    await page.click('[data-ref-id="p2"]')
    assert.equal(await page.inputValue('[data-foundation-field="name"]'), '专家口吻')
    assert.equal(await page.inputValue('[data-foundation-field="self"]'), '')
    await page.fill('[data-foundation-field="self"]', '做产品检测的工程师')
    await page.click('[data-ref-id="p1"]')
    assert.equal(await page.inputValue('[data-foundation-field="self"]'), '在社区开店十年的店主')

    // Cancel a persona reference: chip disappears, typed content stays as a local draft.
    await page.click('[data-foundation-clear-ref="persona"]')
    await page.waitForFunction(() => !document.querySelector('[data-foundation-ref="persona"]'))
    assert.equal(await page.inputValue('[data-foundation-field="self"]'), '在社区开店十年的店主')
    assert.match(await textOf(page, '[data-foundation-status]'), /已取消引用/)
    assert.match(await textOf(page, '[data-foundation-summary="persona"]'), /新建本地/)

    // Discard modifications restores the last local baseline.
    await page.fill('[data-foundation-field="self"]', '临时改动')
    await page.click('[data-foundation-action="discard"]')
    assert.equal(await page.inputValue('[data-foundation-field="self"]'), '在社区开店十年的店主')
    assert.match(await textOf(page, '[data-foundation-status]'), /已放弃未保存修改/)

    // Optional details: keyboard/focus/Esc, memory consent requires explicit checkbox + click.
    const disclosure = '[data-foundation-disclosure="persona-details"]'
    await page.click(disclosure)
    assert.equal(await page.getAttribute(disclosure, 'aria-expanded'), 'true')
    await page.fill('[data-foundation-field="taboos"]', '不夸大功效')
    assert.equal(await page.isDisabled('[data-foundation-action="memory-suggestion"]'), true)
    await page.focus('[data-foundation-field="taboos"]')
    await page.keyboard.press('Escape')
    assert.equal(await page.getAttribute(disclosure, 'aria-expanded'), 'false')
    await page.waitForFunction(
      () => document.activeElement?.getAttribute('data-foundation-disclosure') === 'persona-details',
    )
    await page.click(disclosure)
    assert.equal(await page.inputValue('[data-foundation-field="taboos"]'), '不夸大功效')
    await page.check('[data-foundation-field="memory-confirm"]')
    await page.click('[data-foundation-action="memory-suggestion"]')
    assert.equal(await page.locator('[data-foundation-memory-mark="true"]').count(), 1)
    assert.match(await textOf(page, '[data-foundation-summary="persona"]'), /待确认记忆建议（仅本地，未写入）/)

    // A fresh project scope starts blank; switching from an existing ref to new local draft works.
    await page.evaluate(() => window.__setProject('proj-new'))
    await page.waitForFunction(
      () => document.querySelector('[data-foundation-field="name"]')?.value === '',
    )
    await page.click('[data-ref-id="p1"]')
    await page.waitForFunction(
      () => document.querySelector('[data-foundation-field="name"]')?.value === '老板口吻',
    )
    await page.click('[data-foundation-new-persona]')
    await page.waitForFunction(
      () => document.querySelector('[data-foundation-field="name"]')?.value === '',
    )
    assert.equal(
      await page.getAttribute('[data-foundation-new-persona]', 'aria-pressed'),
      'true',
    )

    // Duplicate name warning (no second formal persona is created).
    await page.fill('[data-foundation-field="name"]', '老板口吻')
    await page.waitForSelector('[data-foundation-duplicate-name]')
    assert.match(await textOf(page, '[data-foundation-duplicate-name]'), /ID p1/)
    assert.equal(await page.locator('[data-foundation-ref-item="persona"]').count(), 2)

    // Validation error keeps focus on the first missing required field.
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-foundation-form-alert]')
    assert.match(await textOf(page, '[data-foundation-form-alert]'), /我是谁/)
    await page.waitForFunction(
      () => document.activeElement?.getAttribute('data-foundation-field') === 'self',
    )
    await page.fill('[data-foundation-field="self"]', '新身份')
    await page.fill('[data-foundation-field="audience"]', '新读者')
    await page.fill('[data-foundation-field="expression"]', '直接')
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-foundation-local-version="1"]')

    // Local version > 0 now asks for overwrite confirmation; Esc closes it and returns focus.
    await page.fill('[data-foundation-field="self"]', '新身份·改')
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-foundation-confirm]')
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => !document.querySelector('[data-foundation-confirm]'))
    await page.waitForFunction(() => document.activeElement?.hasAttribute('data-studio-primary'))
    assert.equal(await page.inputValue('[data-foundation-field="self"]'), '新身份·改')

    // Re-entering the page in the same session restores the in-memory draft.
    await page.evaluate(() => window.__unmount())
    await page.evaluate(() => window.__remount())
    await page.waitForSelector('[data-studio-page="persona"]')
    assert.equal(await page.inputValue('[data-foundation-field="name"]'), '老板口吻')
    assert.equal(await page.inputValue('[data-foundation-field="self"]'), '新身份·改')

    // Switching projects isolates drafts; returning restores the original project's draft.
    await page.evaluate(() => window.__setProject('proj-2'))
    await page.waitForFunction(
      () => document.querySelector('[data-foundation-field="name"]')?.value === '',
    )
    assert.equal(await page.locator('[data-foundation-ref="persona"]').count(), 0)
    await page.evaluate(() => window.__setProject('proj-1'))
    await page.waitForFunction(
      () => document.querySelector('[data-foundation-field="name"]')?.value === '老板口吻',
    )

    // Invalid reference: content is retained and the reference can be cancelled.
    await page.click('[data-ref-id="p2"]')
    assert.equal(await page.inputValue('[data-foundation-field="self"]'), '做产品检测的工程师')
    await page.evaluate(() =>
      window.__rerenderContext({
        personas: [{ id: 'p1', label: '老板口吻', version: 'v1', hint: '门店日常' }],
      }),
    )
    await page.waitForSelector('[data-foundation-ref-invalid="persona"]')
    assert.match(await textOf(page, '[data-foundation-ref-invalid="persona"]'), /p2/)
    assert.equal(await page.inputValue('[data-foundation-field="self"]'), '做产品检测的工程师')
    await page.click('[data-foundation-clear-ref="persona-invalid"]')
    await page.waitForFunction(() => !document.querySelector('[data-foundation-ref-invalid="persona"]'))
    assert.equal(await page.inputValue('[data-foundation-field="self"]'), '做产品检测的工程师')
    assert.match(await textOf(page, '[data-foundation-status]'), /已取消引用/)

    assert.equal(await page.evaluate(() => window.__calls.notify.length), 0)
    assert.equal(requests.length, requestBaseline, 'interactions must not trigger network requests')
    assert.deepEqual(pageErrors, [])
  } finally {
    await page.close()
  }
})

test('ProductHub browser interaction: search, same-name refs, evidence badges, version conflict, save confirm, invalid ref and folded facts', async (t) => {
  if (skipWithoutChrome(t)) return
  const { page, pageErrors, requests } = await openHarness()
  try {
    const context = {
      spaceId: 'browser-product-space',
      projectId: 'proj-1',
      products: [
        { id: 'prod-a', label: '同名礼盒', version: 'v1', hint: '门店装' },
        { id: 'prod-b', label: '同名礼盒', version: 'v2', hint: '礼盒装' },
      ],
      materials: [
        { id: 'mat-1', label: '产品主图', version: 'v1' },
        { id: 'mat-2', label: '场景图', version: 'v1' },
      ],
    }
    await mountPage(page, 'product-hub', { reset: true, context })
    const requestBaseline = requests.length

    assert.match(await textOf(page, '[data-studio-connection]'), /未连接 AI 执行/)
    assert.equal(await page.locator('[data-foundation-product-pick]').count(), 2)

    // Search filters locally and never confuses two same-name products.
    await page.fill('[data-foundation-field="product-search"]', 'v2')
    await page.waitForFunction(
      () => document.querySelectorAll('[data-foundation-product-pick]').length === 1,
    )
    assert.equal(await page.getAttribute('[data-foundation-product-pick]', 'data-foundation-product-pick'), 'prod-b')
    await page.fill('[data-foundation-field="product-search"]', '不存在')
    await page.waitForSelector('[data-foundation-search-empty]')
    assert.match(await textOf(page, '[data-foundation-search-empty]'), /当前空间共有 2 个产品引用/)
    await page.fill('[data-foundation-field="product-search"]', '')
    await page.waitForFunction(
      () => document.querySelectorAll('[data-foundation-product-pick]').length === 2,
    )

    await page.click('[data-foundation-product-pick="prod-b"]')
    await page.waitForSelector('[data-foundation-ref="product"]')
    assert.match(await textOf(page, '[data-foundation-ref="product"]'), /同名礼盒（v2） · ID prod-b/)
    assert.equal(await page.inputValue('[data-foundation-field="name"]'), '同名礼盒')
    await page.waitForSelector('[data-foundation-duplicate-name]')
    assert.match(await textOf(page, '[data-foundation-duplicate-name]'), /ID prod-a/)
    assert.equal(await page.locator('[data-foundation-product-pick]').count(), 2)

    // Optional navigation only reports the current local reference, no data mutation.
    await page.click('[data-foundation-nav="position"]')
    assert.deepEqual(await page.evaluate(() => window.__calls.selectedPages), ['position'])

    // Selling points: evidence badge flips only when the user writes a real source.
    await page.click('[data-foundation-add="selling-point"]')
    await page.waitForSelector('[data-foundation-row="selling-point"]')
    await page.fill('[data-foundation-field="selling-point-text"]', '手工制作')
    await page.waitForSelector('[data-foundation-badge="missing-evidence"]')
    assert.match(await textOf(page, '[data-foundation-source-warning]'), /未填写依据/)
    await page.fill('[data-foundation-field="selling-point-evidence"]', '官方资料')
    await page.waitForSelector('[data-foundation-badge="evidenced"]')
    assert.equal(await page.locator('[data-foundation-badge="missing-evidence"]').count(), 0)
    await page.click('[data-foundation-add="selling-point"]')
    await page.waitForFunction(
      () => document.querySelectorAll('[data-foundation-row="selling-point"]').length === 2,
    )
    await page.fill(
      '[data-foundation-row="selling-point"]:nth-child(2) [data-foundation-field="selling-point-text"]',
      '送礼体面',
    )
    await page.waitForFunction(
      () => document.querySelectorAll('[data-foundation-badge="missing-evidence"]').length === 1,
    )
    await page.click(
      '[data-foundation-row="selling-point"]:nth-child(2) [data-foundation-remove]',
    )
    await page.waitForFunction(
      () => document.querySelectorAll('[data-foundation-row="selling-point"]').length === 1,
    )
    await page.waitForFunction(
      () => document.activeElement?.getAttribute('data-foundation-add') === 'selling-point',
    )

    // Materials are cancellable name references, never fake thumbnails.
    assert.equal(await page.locator('[data-foundation-material-toggle]').count(), 2)
    await page.click('[data-foundation-material-toggle="mat-1"]')
    await page.waitForFunction(
      () =>
        document
          .querySelector('[data-foundation-material-toggle="mat-1"]')
          ?.getAttribute('data-selected') === 'false',
    )
    assert.equal(await textOf(page, '[data-foundation-material-toggle="mat-1"]'), '重新引用')
    await page.click('[data-foundation-material-toggle="mat-1"]')
    await page.waitForFunction(
      () =>
        document
          .querySelector('[data-foundation-material-toggle="mat-1"]')
          ?.getAttribute('data-selected') === 'true',
    )

    // Save an existing reference: changed fields confirm first, then local version increments.
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-foundation-confirm]')
    assert.match(await textOf(page, '[data-foundation-confirm]'), /卖点与依据/)
    await page.click('[data-foundation-confirm-save]')
    await page.waitForSelector('[data-foundation-status]')
    assert.match(await textOf(page, '[data-foundation-status]'), /已保存到本页内存草稿（本地 v1）/)
    assert.match(await textOf(page, '[data-foundation-summary="product-hub"]'), /已填写 1 条卖点，其中 1 条写明依据/)

    // Edit + cancel confirm retains input; confirm overwrites only the local baseline.
    await page.fill('[data-foundation-field="name"]', '同名礼盒·改')
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-foundation-confirm]')
    assert.match(await textOf(page, '[data-foundation-confirm]'), /产品名称/)
    await page.click('[data-foundation-confirm-cancel]')
    assert.equal(await page.inputValue('[data-foundation-field="name"]'), '同名礼盒·改')

    // Folded specs/price/certificates start blank; Esc closes the panel and keeps values.
    const detailsDisclosure = '[data-foundation-disclosure="product-details"]'
    await page.click(detailsDisclosure)
    assert.equal(await page.getAttribute(detailsDisclosure, 'aria-expanded'), 'true')
    assert.equal(await page.inputValue('[data-foundation-field="specs"]'), '')
    assert.equal(await page.inputValue('[data-foundation-field="price"]'), '')
    assert.equal(await page.inputValue('[data-foundation-field="certificates"]'), '')
    await page.fill('[data-foundation-field="specs"]', '500g')
    await page.fill('[data-foundation-field="price"]', '以门店为准')
    await page.fill('[data-foundation-field="certificates"]', '待核对')
    await page.fill('[data-foundation-field="master-doc-ref"]', 'doc-ready')
    await page.focus('[data-foundation-field="master-doc-ref"]')
    await page.keyboard.press('Escape')
    assert.equal(await page.getAttribute(detailsDisclosure, 'aria-expanded'), 'false')
    await page.waitForFunction(
      () => document.activeElement?.getAttribute('data-foundation-disclosure') === 'product-details',
    )
    await page.click(detailsDisclosure)
    assert.equal(await page.inputValue('[data-foundation-field="specs"]'), '500g')
    assert.equal(await page.inputValue('[data-foundation-field="master-doc-ref"]'), 'doc-ready')
    assert.equal(await page.locator('input[type="file"]').count(), 0)

    // Version conflict must be acknowledged before another local save.
    await page.evaluate(() =>
      window.__rerenderContext({
        products: [
          { id: 'prod-a', label: '同名礼盒', version: 'v1', hint: '门店装' },
          { id: 'prod-b', label: '同名礼盒', version: 'v3', hint: '礼盒装' },
        ],
      }),
    )
    await page.waitForSelector('[data-foundation-version-conflict="product"]')
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-foundation-form-alert]')
    assert.match(await textOf(page, '[data-foundation-form-alert]'), /版本已变化/)
    await page.click('[data-foundation-ack-version]')
    await page.waitForFunction(() => !document.querySelector('[data-foundation-version-conflict="product"]'))
    assert.match(await textOf(page, '[data-foundation-status]'), /已按当前版本「v3」/)
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-foundation-confirm]')
    await page.click('[data-foundation-confirm-save]')
    await page.waitForSelector('[data-foundation-local-version="2"]')

    // Deleted reference: input content survives and the reference can be cancelled.
    await page.evaluate(() =>
      window.__rerenderContext({
        products: [{ id: 'prod-a', label: '同名礼盒', version: 'v1', hint: '门店装' }],
      }),
    )
    await page.waitForSelector('[data-foundation-ref-invalid="product"]')
    assert.match(await textOf(page, '[data-foundation-ref-invalid="product"]'), /prod-b/)
    assert.equal(await page.inputValue('[data-foundation-field="name"]'), '同名礼盒·改')
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-foundation-form-alert]')
    assert.match(await textOf(page, '[data-foundation-form-alert]'), /引用的产品已不可用/)
    await page.click('[data-foundation-clear-ref="product-invalid"]')
    await page.waitForFunction(() => !document.querySelector('[data-foundation-ref-invalid="product"]'))
    assert.equal(await page.inputValue('[data-foundation-field="name"]'), '同名礼盒·改')
    assert.match(await textOf(page, '[data-foundation-status]'), /已取消产品引用/)
    assert.equal(
      await page.getAttribute('[data-foundation-new-product]', 'aria-pressed'),
      'true',
    )

    // Discard unsaved changes restores the detached local-draft baseline.
    await page.fill('[data-foundation-field="name"]', '临时改名')
    await page.click('[data-foundation-action="discard"]')
    await page.waitForFunction(
      () => document.querySelector('[data-foundation-field="name"]')?.value === '同名礼盒·改',
    )
    assert.equal(await page.locator('[data-foundation-row="selling-point"]').count(), 1)
    assert.match(await textOf(page, '[data-foundation-status]'), /已放弃未保存修改/)

    assert.equal(await page.evaluate(() => window.__calls.notify.length), 0)
    assert.equal(requests.length, requestBaseline, 'interactions must not trigger network requests')
    assert.deepEqual(pageErrors, [])
  } finally {
    await page.close()
  }
})

test('Position browser interaction: refs, validation, per-item suggestion confirmation, competitor sources, confirm save, conflict/invalid ref and Esc/focus', async (t) => {
  if (skipWithoutChrome(t)) return
  const { page, pageErrors, requests } = await openHarness()
  try {
    const context = {
      spaceId: 'browser-position-space',
      projectId: 'proj-1',
      products: [
        { id: 'prod-a', label: '产品甲', version: 'v1' },
        { id: 'prod-b', label: '产品乙', version: 'v2' },
      ],
      materials: [
        { id: 'mat-a', label: '资料甲', version: 'r1' },
        { id: 'mat-b', label: '资料乙' },
      ],
      defaultProductId: 'prod-a',
    }
    await mountPage(page, 'position', { reset: true, context })
    const requestBaseline = requests.length

    assert.match(await textOf(page, '[data-studio-connection]'), /未连接 AI 执行/)
    assert.match(await textOf(page, '[data-foundation-ref="position-product"]'), /产品甲（v1） · ID prod-a/)
    assert.equal(await page.isDisabled('[data-foundation-action="analyze"]'), true)
    assert.equal(await page.locator('[data-foundation-material-toggle]').count(), 2)
    assert.match(await textOf(page, '[data-foundation-summary="position"]'), /已引用 2\/2 个素材/)

    // Materials are cancellable/re-referenceable references.
    await page.click('[data-foundation-material-toggle="mat-a"]')
    await page.waitForFunction(
      () =>
        document
          .querySelector('[data-foundation-material-toggle="mat-a"]')
          ?.getAttribute('data-selected') === 'false',
    )
    assert.match(await textOf(page, '[data-foundation-summary="position"]'), /已引用 1\/2 个素材/)
    await page.click('[data-foundation-material-toggle="mat-a"]')
    await page.waitForFunction(
      () =>
        document
          .querySelector('[data-foundation-material-toggle="mat-a"]')
          ?.getAttribute('data-selected') === 'true',
    )

    // Required validation: missing target audience is reported and focused.
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-foundation-form-alert]')
    assert.match(await textOf(page, '[data-foundation-form-alert]'), /目标人群或场景/)
    await page.waitForFunction(
      () => document.activeElement?.getAttribute('data-foundation-field') === 'audience',
    )
    await page.fill('[data-foundation-field="audience"]', '附近上班族与送礼人群')

    // Facts require a source; assumptions are always labeled as assumptions.
    await page.click('[data-foundation-add="facts"]')
    await page.waitForSelector('[data-foundation-row="facts"]')
    await page.fill('[data-foundation-field="facts-text"]', '已有检测报告')
    await page.waitForSelector('[data-foundation-badge="missing-source"]')
    assert.match(await textOf(page, '[data-foundation-source-warning]'), /不能当作已证实的事实/)
    await page.fill('[data-foundation-field="facts-source"]', '检测报告编号 R-1')
    await page.waitForSelector('[data-foundation-badge="sourced"]')
    assert.equal(await page.locator('[data-foundation-badge="missing-source"]').count(), 0)

    await page.click('[data-foundation-add="assumptions"]')
    await page.waitForSelector('[data-foundation-row="assumptions"]')
    await page.fill('[data-foundation-field="assumptions-text"]', '上班族更在意省心')
    await page.waitForSelector('[data-foundation-badge="assumption"]')

    // Suggestions are confirmed one by one, locally only.
    await page.click('[data-foundation-add="suggestions"]')
    await page.click('[data-foundation-add="suggestions"]')
    await page.waitForFunction(
      () => document.querySelectorAll('[data-foundation-row="suggestions"]').length === 2,
    )
    assert.equal(await page.isDisabled('[data-foundation-toggle-confirm]'), true)
    await page.fill(
      '[data-foundation-row="suggestions"]:nth-child(1) [data-foundation-field="suggestions-text"]',
      '便携独立装',
    )
    await page.fill(
      '[data-foundation-row="suggestions"]:nth-child(2) [data-foundation-field="suggestions-text"]',
      '送礼体面',
    )
    await page.click(
      '[data-foundation-row="suggestions"]:nth-child(1) [data-foundation-toggle-confirm]',
    )
    await page.waitForSelector('[data-foundation-badge="confirmed"]')
    assert.equal(await page.locator('[data-foundation-badge="confirmed"]').count(), 1)
    assert.equal(await page.locator('[data-foundation-badge="unconfirmed"]').count(), 1)
    assert.match(await textOf(page, '[data-foundation-status]'), /当前共 1 条已确认/)
    assert.match(await textOf(page, '[data-foundation-status]'), /未写入知识库母文档/)
    assert.match(
      await textOf(page, '[data-foundation-summary="position"]'),
      /已本地确认 1 条，未确认 1 条；未写入知识库母文档/,
    )

    // Competitor info without a source is flagged as an unverified lead.
    const moreDisclosure = '[data-foundation-disclosure="position-more"]'
    await page.click(moreDisclosure)
    assert.equal(await page.getAttribute(moreDisclosure, 'aria-expanded'), 'true')
    await page.click('[data-foundation-add="competitors"]')
    await page.waitForSelector('[data-foundation-row="competitors"]')
    await page.fill('[data-foundation-field="competitors-text"]', '竞品价格更低')
    await page.waitForSelector('[data-foundation-section="competitors"] [data-foundation-badge="missing-source"]')
    assert.match(
      await textOf(page, '[data-foundation-section="competitors"] [data-foundation-source-warning]'),
      /仅作为待核实线索/,
    )
    assert.match(await textOf(page, '[data-foundation-summary="position"]'), /其中 1 条缺来源/)
    await page.fill('[data-foundation-field="competitors-source"]', '公开页面截图 2026-12')
    await page.waitForFunction(
      () =>
        document
          .querySelector('[data-foundation-section="competitors"] [data-foundation-badge="sourced"]')
          ?.textContent.includes('有来源'),
    )
    await page.fill('[data-foundation-field="constraints"]', '不写绝对化承诺')
    await page.focus('[data-foundation-field="constraints"]')
    await page.keyboard.press('Escape')
    assert.equal(await page.getAttribute(moreDisclosure, 'aria-expanded'), 'false')
    await page.waitForFunction(
      () =>
        document.activeElement?.getAttribute('data-foundation-disclosure') === 'position-more',
    )
    await page.click(moreDisclosure)
    assert.equal(await page.inputValue('[data-foundation-field="constraints"]'), '不写绝对化承诺')

    // First save: local v1 without overwrite confirmation; second save of changes asks.
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-foundation-status]')
    assert.match(await textOf(page, '[data-foundation-status]'), /已保存定位草稿到本页内存（本地 v1）/)
    assert.match(await textOf(page, '[data-foundation-status]'), /未写入知识库母文档或产品资料/)
    assert.equal(await page.getAttribute('[data-foundation-local-version]', 'data-foundation-local-version'), '1')

    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-foundation-status]')
    assert.match(await textOf(page, '[data-foundation-status]'), /当前草稿没有新的修改/)
    await page.fill('[data-foundation-field="audience"]', '附近上班族、送礼人群与游客')
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-foundation-confirm]')
    assert.match(await textOf(page, '[data-foundation-confirm]'), /目标人群或场景/)
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => !document.querySelector('[data-foundation-confirm]'))
    await page.waitForFunction(() => document.activeElement?.hasAttribute('data-studio-primary'))
    assert.equal(await page.inputValue('[data-foundation-field="audience"]'), '附近上班族、送礼人群与游客')
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-foundation-confirm]')
    await page.click('[data-foundation-confirm-save]')
    await page.waitForSelector('[data-foundation-local-version="2"]')

    // Version conflict blocks save until acknowledged, without changing ref identity.
    await page.evaluate(() =>
      window.__rerenderContext({
        products: [
          { id: 'prod-a', label: '产品甲', version: 'v9' },
          { id: 'prod-b', label: '产品乙', version: 'v2' },
        ],
      }),
    )
    await page.waitForSelector('[data-foundation-version-conflict="position"]')
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-foundation-form-alert]')
    assert.match(await textOf(page, '[data-foundation-form-alert]'), /版本已变化/)
    await page.click('[data-foundation-ack-version]')
    await page.waitForFunction(
      () => !document.querySelector('[data-foundation-version-conflict="position"]'),
    )
    assert.match(await textOf(page, '[data-foundation-status]'), /已按当前版本「v9」/)

    // Deleted product: content is kept, validation blocks save, cancel moves to manual draft.
    await page.evaluate(() =>
      window.__rerenderContext({
        products: [{ id: 'prod-b', label: '产品乙', version: 'v2' }],
      }),
    )
    await page.waitForSelector('[data-foundation-ref-invalid="position-product"]')
    assert.match(await textOf(page, '[data-foundation-ref-invalid="position-product"]'), /prod-a/)
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-foundation-form-alert]')
    assert.match(await textOf(page, '[data-foundation-form-alert]'), /引用的产品当前不可用/)
    assert.equal(await page.inputValue('[data-foundation-field="audience"]'), '附近上班族、送礼人群与游客')
    await page.click('[data-foundation-clear-ref="position-product-invalid"]')
    await page.waitForSelector('[data-foundation-field="manual-product-name"]')
    assert.equal(await page.inputValue('[data-foundation-field="manual-product-name"]'), '产品甲')
    assert.equal(await page.inputValue('[data-foundation-field="audience"]'), '附近上班族、送礼人群与游客')
    assert.match(await textOf(page, '[data-foundation-status]'), /已取消产品引用/)
    assert.match(await textOf(page, '[data-foundation-summary="position"]'), /手写本地/)

    // Product switch gets a fresh per-product draft; the other product's draft is not mixed in.
    await page.click('[data-foundation-position-product="prod-b"]')
    await page.waitForFunction(
      () => document.querySelector('[data-foundation-summary="position"]')?.textContent.includes('产品乙（v2）'),
    )
    assert.equal(await page.inputValue('[data-foundation-field="audience"]'), '')
    assert.equal(await page.locator('[data-foundation-row="facts"]').count(), 0)

    assert.equal(await page.evaluate(() => window.__calls.notify.length), 0)
    assert.equal(requests.length, requestBaseline, 'interactions must not trigger network requests')
    assert.deepEqual(pageErrors, [])
  } finally {
    await page.close()
  }
})

test('Browser: cross-page local product choice, project draft isolation, 390px layout, dark theme and reduced motion', async (t) => {
  if (skipWithoutChrome(t)) return
  const { page, pageErrors, requests } = await openHarness()
  try {
    // ProductHub selection is remembered locally and auto-selects in Position (same space/project).
    const crossContext = {
      spaceId: 'browser-cross-space',
      projectId: 'proj-cross',
      products: [
        { id: 'prod-a', label: '同名礼盒', version: 'v1' },
        { id: 'prod-b', label: '同名礼盒', version: 'v2' },
      ],
    }
    await mountPage(page, 'product-hub', { reset: true, context: crossContext })
    await page.click('[data-foundation-product-pick="prod-b"]')
    await page.evaluate(() => window.__unmount())
    await mountPage(page, 'position', { context: crossContext })
    assert.match(await textOf(page, '[data-foundation-ref="position-product"]'), /同名礼盒（v2） · ID prod-b/)

    // Project isolation and re-entry memory restore for Position.
    const scopeContext = {
      spaceId: 'browser-scope-space',
      projectId: 'proj-scope-1',
      products: [{ id: 'prod-only', label: '唯一产品', version: 'v1' }],
    }
    await mountPage(page, 'position', { reset: true, context: scopeContext })
    assert.match(await textOf(page, '[data-foundation-ref="position-product"]'), /唯一产品（v1）/)
    await page.fill('[data-foundation-field="audience"]', '项目一的目标人群')
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-foundation-status]')
    await page.evaluate(() => window.__unmount())
    await page.evaluate(() => window.__remount())
    await page.waitForSelector('[data-studio-page="position"]')
    assert.equal(await page.inputValue('[data-foundation-field="audience"]'), '项目一的目标人群')
    await page.evaluate(() => window.__setProject('proj-scope-2'))
    await page.waitForFunction(
      () => document.querySelector('[data-foundation-field="audience"]')?.value === '',
    )
    await page.evaluate(() => window.__setProject('proj-scope-1'))
    await page.waitForFunction(
      () => document.querySelector('[data-foundation-field="audience"]')?.value === '项目一的目标人群',
    )

    // Narrow 390px: no horizontal overflow on all three pages.
    await page.setViewportSize({ width: 390, height: 844 })
    const pages = [
      [
        'persona',
        {
          spaceId: 'browser-390-persona',
          personas: [{ id: 'p1', label: '老板口吻', version: 'v1', hint: '门店日常' }],
        },
      ],
      [
        'product-hub',
        {
          spaceId: 'browser-390-product',
          products: [{ id: 'prod-a', label: '同名礼盒', version: 'v1' }],
          materials: [{ id: 'mat-1', label: '产品主图', version: 'v1' }],
        },
      ],
      [
        'position',
        {
          spaceId: 'browser-390-position',
          products: [{ id: 'prod-a', label: '产品甲', version: 'v1' }],
          materials: [{ id: 'mat-a', label: '资料甲', version: 'r1' }],
          defaultProductId: 'prod-a',
        },
      ],
    ]
    for (const [pageId, context] of pages) {
      await mountPage(page, pageId, { reset: true, context })
      const metrics = await page.evaluate(() => ({
        doc: document.documentElement.scrollWidth,
        body: document.body.scrollWidth,
        inner: window.innerWidth,
      }))
      assert.ok(
        metrics.doc <= metrics.inner + 1 && metrics.body <= metrics.inner + 1,
        `${pageId} overflows at 390px: ${JSON.stringify(metrics)}`,
      )
    }

    // Deep/dark theme uses the shared studio tokens; reduced motion media query is active.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    for (const [pageId, context] of pages) {
      await mountPage(page, pageId, { reset: true, context })
      await page.evaluate(() => document.body.setAttribute('data-ds-dark-theme', ''))
      const darkCard = await page.evaluate(() => {
        const root = document.querySelector('.no996-studio')
        return root ? getComputedStyle(root).getPropertyValue('--st-card').trim().toLowerCase() : ''
      })
      assert.equal(darkCard, '#23262a', `${pageId} dark theme token`)
      const reduced = await page.evaluate(() => ({
        matches: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
        sheet: document.querySelector('style[data-no996-studios]')?.textContent.includes('prefers-reduced-motion: reduce') ?? false,
      }))
      assert.equal(reduced.matches, true)
      assert.equal(reduced.sheet, true)
      await page.evaluate(() => document.body.removeAttribute('data-ds-dark-theme'))
    }

    assert.equal(requests.filter((url) => !url.startsWith(baseUrl)).length, 0)
    assert.deepEqual(pageErrors, [])
  } finally {
    await page.close()
  }
})
