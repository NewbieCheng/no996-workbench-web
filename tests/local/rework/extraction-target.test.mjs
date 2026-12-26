/**
 * Product-center extraction candidate「指哪改」.
 *
 * Pure normalization/draft, candidate-bound handoff orchestration and SSR
 * with synthetic actions only. No browser, model, extraction execution,
 * private data, confirmation or persistence is invoked.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const require = createRequire(resolve(repoRoot, 'package.json'))
const read = (relative) => readFileSync(resolve(repoRoot, relative), 'utf8')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const HUB = 'plugins/workbench-brand/src/client/studios/restored/product-hub'

const primitivesIconNames = [
  'IconCheckOutlineRegular', 'IconChevronDownOutlineRegular', 'IconChevronLeftOutlineRegular',
  'IconChevronRightOutlineRegular', 'IconCloseOutlineRegular', 'IconInfoOutlineRegular',
  'IconSearchOutlineRegular', 'IconWarningOutlineRegular',
]
const primitivesSource = [
  "import * as React from 'react'",
  'const h = React.createElement',
  "const icon = (name) => function Icon(props) { return h('span', { 'data-stub-icon': name, className: props && props.className, 'aria-hidden': 'true' }) }",
  ...primitivesIconNames.map((name) => `export const ${name} = icon(${JSON.stringify(name)})`),
  "export function Tooltip(props) { return h('span', { 'data-stub-tooltip': props.label }, props.children) }",
  "export function Switch(props) { return h('button', { type: 'button', role: 'switch', 'aria-checked': props.checked, disabled: props.disabled, className: props.className, onClick: () => props.onChange && props.onChange(!props.checked) }, props.label || '') }",
  'export function Modal(props) {',
  "  if (!props.open) return null",
  "  return h('div', { 'data-stub-modal': 'open', 'data-modal-title': props.title, className: props.className }, h('h2', null, props.title), props.children, props.footer || null)",
  '}',
].join('\n')
const stub = {
  name: 'extraction-target-primitives',
  setup(buildApi) {
    buildApi.onResolve({ filter: /^@deepseek-ai\/dsh-client-ui-primitives$/ }, () => ({
      path: 'primitives', namespace: 'extraction-target-primitives',
    }))
    buildApi.onLoad({ filter: /.*/, namespace: 'extraction-target-primitives' }, () => ({
      contents: primitivesSource, loader: 'js', resolveDir: repoRoot,
    }))
  },
}

async function load(relative) {
  const result = await build({
    entryPoints: [resolve(repoRoot, relative)],
    bundle: true, write: false, format: 'cjs', platform: 'node', target: 'node20',
    jsx: 'automatic', loader: { '.css': 'text' },
    external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/server'],
    plugins: [stub],
    define: { 'process.env.NODE_ENV': '"production"' },
    logLevel: 'silent',
  })
  const module = { exports: {} }
  new Function('require', 'module', 'exports', result.outputFiles[0].text)(require, module, module.exports)
  return module.exports
}

const draft = await load(`${HUB}/extraction-target-draft.ts`)
const handoff = await load(`${HUB}/extraction-target-handoff.ts`)
const extraction = await load(`${HUB}/extraction.ts`)
const { ProductIntakePanel } = await load(`${HUB}/extraction-panel.tsx`)

const SOURCE = '晨雾保温杯，陶瓷内胆 500ml，日常价 129 元，附检测报告，陶瓷内胆不串味。'
const FIELDS = [
  { field: 'name', value: '晨雾保温杯', quote: '晨雾保温杯' },
  { field: 'specs', value: '陶瓷内胆 500ml', quote: '陶瓷内胆 500ml' },
  { field: 'price', value: '日常价 129 元', quote: '日常价 129 元' },
  { field: 'certificates', value: '检测报告', quote: '检测报告' },
  { field: 'sellingPoint', value: '陶瓷内胆不串味', quote: '陶瓷内胆不串味' },
]
const META = {
  requestId: 'req-extract-1', productKey: 'pk-1', sourceText: SOURCE,
  now: 2000, sessionId: 'session-extract', receiptId: 'receipt-extract',
}
const batch = extraction.parseExtractionItems([{ text: JSON.stringify({ fields: FIELDS }) }], META)
assert.ok(batch && batch.candidates.length === 5)
assert.ok(batch.expiresAt > 2000)
const candidateByField = (field) => batch.candidates.find((item) => item.field === field)
const snapshot = (value) => JSON.parse(JSON.stringify(value))

function fixture(overrides = {}) {
  const calls = { handoffs: [], notifications: [] }
  let actions = {
    bringToConversation: async (payload) => { calls.handoffs.push(payload); return true },
    notify: (message, tone) => { calls.notifications.push([message, tone]) },
  }
  if ('actions' in overrides) {
    actions = overrides.actions
    delete overrides.actions
  }
  return {
    calls,
    deps: {
      actions,
      context: { projectId: 'project-1', spaceId: 'space-1' },
      productName: '晨雾保温杯',
      currentKey: 'pk-1',
      sourceText: SOURCE,
      batch,
      running: false,
      now: 2001,
      ...overrides,
    },
  }
}

test('extraction candidate normalization collapses whitespace, strips NUL and rejects non-strings', () => {
  assert.equal(draft.normalizeExtractionTargetValue('\u0000  陶瓷内胆\n\t500ml  '), '陶瓷内胆 500ml')
  assert.equal(draft.normalizeExtractionTargetValue(null), '')
  assert.equal(draft.normalizeExtractionTargetValue(42), '')
  assert.deepEqual(
    draft.normalizeExtractionTargetExcerpt('陶瓷内胆\n500ml'),
    { text: '陶瓷内胆 500ml', truncated: false },
  )
  assert.equal(draft.EXTRACTION_TARGET_EXCERPT_MAX, 300)
})

test('extraction candidate excerpt bounds by Unicode code point and marks truncation', () => {
  const prefix = '🧴'.repeat(4)
  const raw = `${prefix}${'杯'.repeat(draft.EXTRACTION_TARGET_EXCERPT_MAX)}`
  const out = draft.normalizeExtractionTargetExcerpt(raw)
  assert.equal(out.truncated, true)
  assert.equal([...out.text].length, draft.EXTRACTION_TARGET_EXCERPT_MAX + 1)
  assert.ok(out.text.startsWith('🧴'))
  assert.ok(out.text.includes('杯'))
  assert.ok(out.text.endsWith('…'))
  assert.equal(out.text.includes('\uFFFD'), false)
})

test('extraction target draft differentiates selection and whole candidate and states boundaries', () => {
  const selected = draft.buildExtractionTargetDraftText({
    productName: '晨雾保温杯',
    fieldLabel: '规格参数',
    target: { candidateId: 'req-extract-1-2', excerpt: '陶瓷内胆', mode: 'selection' },
  })
  assert.ok(selected.startsWith('〔指哪改｜产品中心 · 识别字段候选｜规格参数｜选段〕\n'))
  assert.ok(selected.includes('产品：晨雾保温杯'))
  assert.ok(selected.includes('尚未写入草稿的候选文字'))
  assert.ok(selected.includes('不改原始产品资料、产品草稿字段、候选勾选状态、原文依据或确认结果'))
  assert.ok(selected.includes('不重新识别、不保存、不确认写入、不自动发送'))
  assert.ok(selected.includes('原文：陶瓷内胆\n请只修改这里：'))
  const whole = draft.buildExtractionTargetDraftText({
    productName: '',
    fieldLabel: '价格口径',
    target: { candidateId: 'req-extract-1-3', excerpt: '日常价 129 元', mode: 'whole' },
  })
  assert.ok(whole.includes('〔指哪改｜产品中心 · 识别字段候选｜价格口径｜整条〕'))
  assert.ok(whole.includes('产品：未命名产品'))
  assert.ok(whole.includes('原文：日常价 129 元\n请只修改这里：'))
  const empty = draft.buildExtractionTargetDraftText({
    productName: '晨雾保温杯',
    fieldLabel: '识别候选',
    target: { candidateId: 'req-extract-1-1', excerpt: '  \n', mode: 'whole' },
  })
  assert.ok(empty.includes('原文：（无正文）'))
})

test('selected candidate phrase carries only that excerpt and stable candidate identity', async () => {
  const fixtureData = fixture()
  const before = snapshot(batch)
  const targetCandidate = candidateByField('specs')
  const outcome = await handoff.handoffProductExtractionTarget(fixtureData.deps, {
    candidateId: targetCandidate.id, excerpt: '陶瓷内胆', mode: 'selection',
  })
  assert.equal(outcome.ok, true)
  assert.match(outcome.message, /尚未发送/)
  assert.equal(fixtureData.calls.handoffs.length, 1)
  const payload = fixtureData.calls.handoffs[0]
  assert.equal(payload.kind, 'no996-studio-handoff')
  assert.equal(payload.pageId, 'product-hub')
  assert.equal(payload.methodId, 'product-hub-extraction-candidate-target')
  assert.equal(payload.mode, 'rewrite')
  assert.equal(payload.title, '晨雾保温杯 · 识别字段候选 · 规格参数')
  assert.equal(payload.projectId, 'project-1')
  assert.equal(payload.spaceId, 'space-1')
  const itemId = `product-extract-${targetCandidate.id}`
  assert.deepEqual(payload.selectedItemIds, [itemId])
  assert.equal(payload.targetItemId, itemId)
  assert.deepEqual(payload.items, [{ id: itemId, text: '识别候选·规格参数：陶瓷内胆' }])
  assert.ok(payload.draftText.startsWith('〔指哪改｜产品中心 · 识别字段候选｜规格参数｜选段〕\n'))
  assert.ok(payload.draftText.includes('原文：陶瓷内胆\n请只修改这里：'))
  assert.equal(payload.draftText.includes('500ml'), false, 'only the chosen excerpt crosses over')
  assert.equal(fixtureData.calls.notifications.length, 1)
  assert.equal(fixtureData.calls.notifications[0][1], 'success')
  assert.equal(batch.candidates.find((item) => item.id === targetCandidate.id).value, '陶瓷内胆 500ml')
  assert.deepEqual(batch, before, 'batch, selection and evidence stay unchanged')
})

test('whole candidate transfers its whole editable value without confirming or saving', async () => {
  const fixtureData = fixture({ productName: '  秋冬\n保温杯计划 ' })
  const candidate = candidateByField('price')
  const outcome = await handoff.handoffProductExtractionTarget(fixtureData.deps, {
    candidateId: candidate.id, excerpt: candidate.value, mode: 'whole',
  })
  assert.equal(outcome.ok, true)
  const payload = fixtureData.calls.handoffs[0]
  assert.equal(payload.title, '秋冬 保温杯计划 · 识别字段候选 · 价格口径')
  assert.ok(payload.draftText.startsWith('〔指哪改｜产品中心 · 识别字段候选｜价格口径｜整条〕\n'))
  assert.ok(payload.draftText.includes('产品：秋冬 保温杯计划'))
  assert.ok(payload.draftText.includes('原文：日常价 129 元\n请只修改这里：'))
  assert.equal(payload.selectedItemIds[0], `product-extract-${candidate.id}`)
  assert.equal(batch.candidates.every((item) => item.selected === false), true, 'no candidate gets checked')
})

test('running, missing host, invalid target and missing batch fail closed before notifying or writing', async () => {
  const candidate = candidateByField('name')
  const validTarget = { candidateId: candidate.id, excerpt: '晨雾', mode: 'selection' }
  const cases = [
    { override: { running: true }, target: validTarget },
    { override: { actions: {} }, target: validTarget },
    { override: {}, target: null },
    { override: {}, target: { candidateId: 'bad id!', excerpt: '晨雾', mode: 'selection' } },
    { override: {}, target: { candidateId: 'req-extract-1-1', excerpt: '晨雾', mode: 'other' } },
    { override: {}, target: { candidateId: 'req-extract-1-1', excerpt: ' \n ', mode: 'selection' } },
    { override: { batch: null }, target: validTarget },
    { override: {}, target: { candidateId: 'missing-candidate', excerpt: '晨雾', mode: 'selection' } },
  ]
  for (const item of cases) {
    const fixtureData = fixture(item.override)
    const outcome = await handoff.handoffProductExtractionTarget(fixtureData.deps, item.target)
    assert.equal(outcome.ok, false, JSON.stringify(item.target))
    assert.match(outcome.message, /保持不变/)
    assert.equal(fixtureData.calls.handoffs.length, 0)
    assert.equal(fixtureData.calls.notifications.length, 0)
  }
})

test('expired, switched or stale-source batches never transfer old candidate content', async () => {
  const candidate = candidateByField('name')
  const target = { candidateId: candidate.id, excerpt: candidate.value, mode: 'whole' }
  const cases = [
    { override: { currentKey: 'other-product' }, target },
    { override: { sourceText: `${SOURCE}已修改` }, target },
    { override: { now: batch.expiresAt + 1 }, target },
    { override: {}, target: { candidateId: candidate.id, excerpt: '晨雾', mode: 'selection' } },
    { override: {}, target: { candidateId: candidate.id, excerpt: '晨雾', mode: 'whole' } },
    {
      override: { batch: { ...batch, productKey: 'other-product' } },
      target,
    },
  ]
  cases[3].target = { ...cases[3].target, excerpt: '旧名称' }
  for (const item of cases) {
    const fixtureData = fixture(item.override)
    const outcome = await handoff.handoffProductExtractionTarget(fixtureData.deps, item.target)
    assert.equal(outcome.ok, false)
    assert.match(outcome.message, /保持不变/)
    assert.equal(fixtureData.calls.handoffs.length, 0)
    assert.equal(fixtureData.calls.notifications.length, 0)
  }
})

test('expiry boundary is inclusive and edited current candidate value is the accepted source', async () => {
  const candidate = candidateByField('specs')
  const edited = {
    ...batch,
    candidates: batch.candidates.map((item) => (
      item.id === candidate.id ? { ...item, value: '陶瓷内胆 550ml' } : item
    )),
  }
  const boundary = fixture({ batch: edited, now: batch.expiresAt })
  const ok = await handoff.handoffProductExtractionTarget(boundary.deps, {
    candidateId: candidate.id, excerpt: '550ml', mode: 'selection',
  })
  assert.equal(ok.ok, true)
  assert.ok(boundary.calls.handoffs[0].draftText.includes('原文：550ml'))
  const stale = fixture({ batch: edited, now: batch.expiresAt })
  const rejected = await handoff.handoffProductExtractionTarget(stale.deps, {
    candidateId: candidate.id, excerpt: '500ml', mode: 'selection',
  })
  assert.equal(rejected.ok, false)
  assert.equal(stale.calls.handoffs.length, 0)
})

test('host rejection or throwing reports failure and never notifies success', async () => {
  const candidate = candidateByField('name')
  const target = { candidateId: candidate.id, excerpt: '晨雾', mode: 'selection' }
  for (const bringToConversation of [
    async () => false,
    async () => { throw new Error('synthetic host failure') },
  ]) {
    const notifications = []
    const fixtureData = fixture({
      actions: {
        bringToConversation,
        notify: (message, tone) => notifications.push([message, tone]),
      },
    })
    const outcome = await handoff.handoffProductExtractionTarget(fixtureData.deps, target)
    assert.equal(outcome.ok, false)
    assert.match(outcome.message, /保持不变/)
    assert.equal(outcome.message.includes('synthetic'), false)
    assert.equal(notifications.length, 1)
    assert.equal(notifications[0][1], 'info')
  }
})

function renderPanel(overrides = {}) {
  return renderToStaticMarkup(React.createElement(ProductIntakePanel, {
    text: SOURCE,
    maxLength: 6000,
    connected: true,
    unavailableReason: '',
    runState: 'completed',
    runMessage: '已返回 5 个候选，尚未写入草稿',
    batch: { ...batch, candidates: batch.candidates.map((item, index) => ({ ...item, selected: index === 0 })) },
    existingValueOf: () => '旧名称',
    onTextChange() {}, onExtract() {}, onCancel() {}, onToggle() {}, onUpdate() {},
    onSelectAll() {}, onApply() {}, onDismiss() {},
    ...overrides,
  }))
}

function targetButton(html, id) {
  const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return html.match(new RegExp(`<button\\b[^>]*data-product-extract-target="${escaped}"[^>]*>`))?.[0] ?? ''
}

function disabledButtons(html) {
  return [...html.matchAll(/<button\b[^>]*>/g)]
    .map((match) => match[0])
    .filter((tag) => tag.includes('disabled=""'))
}

test('SSR: without a host handler, intake candidates keep the original controls and no target UI', () => {
  const html = renderPanel()
  assert.ok(html.includes('data-product-extract-candidates="5"'))
  assert.equal((html.match(/class="ph-extractItem"/g) ?? []).length, 5)
  assert.equal((html.match(/type="checkbox"/g) ?? []).length, 5)
  assert.equal((html.match(/ checked=""/g) ?? []).length, 1)
  assert.ok(html.includes('原文依据：'))
  assert.ok(html.includes('当前草稿：旧名称（勾选并确认后将替换为上方候选）'))
  assert.ok(html.includes('陶瓷内胆 500ml'))
  assert.ok(html.includes('确认写入所选（1）'))
  assert.equal(html.includes('data-product-extract-target='), false)
  assert.equal(html.includes('data-product-extract-target-note='), false)
  assert.equal(html.includes('指哪改'), false)
})

test('SSR: host handler adds per-candidate targeting and disables for running or blocked work', () => {
  const handler = async () => ({ ok: true, message: 'ok' })
  const html = renderPanel({ onTarget: handler })
  assert.equal((html.match(/data-product-extract-target="/g) ?? []).length, 5)
  for (const candidate of batch.candidates) {
    const button = targetButton(html, candidate.id)
    assert.ok(button, candidate.id)
    assert.equal(button.includes('disabled=""'), false, candidate.id)
    const label = extraction.EXTRACTION_FIELD_LABELS[candidate.field]
    assert.ok(button.includes(`aria-label="指哪改：识别候选 ${label}"`), candidate.id)
  }
  assert.ok(html.includes('候选仍未确认写入。'))
  assert.equal(html.includes('data-product-extract-target-note='), false)
  for (const overrides of [
    { runState: 'running' },
    { blockedReason: '当前有 AI 生成进行中，请等待完成或先取消' },
  ]) {
    const disabled = renderPanel({ onTarget: handler, ...overrides })
    for (const candidate of batch.candidates) {
      const button = targetButton(disabled, candidate.id)
      assert.ok(button.includes('disabled=""'), JSON.stringify(overrides))
    }
  }
  const emptyBatch = {
    ...batch,
    candidates: batch.candidates.map((item, index) => (
      index === 0
        ? { ...item, id: 'req-extract-empty', value: '', selected: false }
        : { ...item }
    )),
  }
  const empty = renderPanel({ onTarget: handler, batch: emptyBatch })
  assert.ok(targetButton(empty, 'req-extract-empty').includes('disabled=""'))
  assert.equal(targetButton(empty, batch.candidates[1].id).includes('disabled=""'), false)
})

test('SSR: targetBusy disables only candidate target buttons while editing, checkboxes and apply stay available', () => {
  const handler = async () => ({ ok: true, message: 'never' })
  assert.equal(disabledButtons(renderPanel({ onTarget: handler })).length, 0)

  const busy = renderPanel({ onTarget: handler, targetBusy: true })
  const disabled = disabledButtons(busy)
  assert.equal(disabled.length, 5)
  assert.ok(disabled.every((tag) => tag.includes('data-product-extract-target=')))
  for (const candidate of batch.candidates) {
    assert.ok(targetButton(busy, candidate.id).includes('disabled=""'), candidate.id)
  }
  for (const marker of [
    'data-product-extract=""',
    'data-product-extract-candidates="5"',
    'data-product-extract-apply=""',
    'data-product-extract-dismiss=""',
    '确认写入所选（1）',
    'aria-label="自由输入产品资料"',
    '原文依据：',
  ]) {
    assert.ok(busy.includes(marker), marker)
  }
  assert.equal(/<input\b[^>]*\bdisabled\b/.test(busy), false)
  assert.equal(/<textarea\b[^>]*\bdisabled\b/.test(busy), false)
  assert.equal(busy.includes('data-product-extract-target-note='), false)
})

test('wiring: product hub supplies target only with host handoff and keeps extraction execution untouched', () => {
  const hub = read('plugins/workbench-brand/src/client/studios/restored/product-hub.tsx')
  assert.ok(hub.includes('handoffProductExtractionTarget'))
  assert.ok(hub.includes("onTarget: typeof actions?.bringToConversation === 'function' ? handleExtractionTarget : undefined"))
  assert.ok(hub.includes('batch: extraction.extractBatch'))
  assert.ok(hub.includes('targetBusy: targetHandoffBusy'))
  for (const marker of [
    'const handleExtractionTarget = async (',
    'const handoffBusyRef = useRef(false)',
    'const [targetHandoffBusy, setTargetHandoffBusy] = useState(false)',
    "runStateRef.current === 'running'",
    "extractionStateRef.current === 'running'",
    'return await handoffProductExtractionTarget(',
    'productName: formRef.current.name,',
    "sourceText: formRef.current.intake?.text ?? '',",
    'running: false,',
    'if (mountedRef.current) setTargetHandoffBusy(false)',
  ]) {
    assert.ok(hub.includes(marker), marker)
  }
  assert.equal((hub.match(/handoffBusyRef\.current = true/g) ?? []).length, 4)
  assert.equal((hub.match(/handoffBusyRef\.current = false/g) ?? []).length, 4)
  const panel = read(`${HUB}/extraction-panel.tsx`)
  for (const marker of [
    'ExtractionCandidateCard',
    'readonly targetBusy?: boolean',
    'targetBusy = false',
    'onTarget={onTarget}',
    'targetDisabled={running || Boolean(blockedReason)}',
    'targetBusy={targetBusy}',
  ]) {
    assert.ok(panel.includes(marker), marker)
  }
  const card = read(`${HUB}/ExtractionCandidateCard.tsx`)
  for (const marker of [
    'data-product-extract-target=',
    'data-product-extract-target-note=',
    'aria-label={`指哪改：识别候选 ${fieldLabel}`}',
    'onMouseDown={rememberSelection}',
    'targetInFlightRef.current',
    'readonly targetBusy?: boolean',
    'targetBusy = false',
    'if (!onTarget || targetDisabled || targetBusy || targeting || targetInFlightRef.current || !candidate.value.trim()) return',
    'disabled={targetDisabled || targetBusy || targeting || !candidate.value.trim()}',
    '}, [candidate.id, candidate.field, candidate.value, targetDisabled])',
  ]) {
    assert.ok(card.includes(marker), marker)
  }
  assert.equal(card.includes('[candidate.id, candidate.field, candidate.value, targetDisabled, targetBusy]'), false, 'targetBusy must not reset target notes or in-flight guarding')
  const handoffSource = read(`${HUB}/extraction-target-handoff.ts`)
  assert.equal(/submitStudioAction|nativeRpc|applyExtractionSelection|persistSnapshot|saveCurrent|fetch\(|window\.|document\./.test(handoffSource), false)
  assert.ok(handoffSource.includes("methodId: 'product-hub-extraction-candidate-target'"))
  assert.ok(handoffSource.includes("mode: 'rewrite'"))
  const pure = read(`${HUB}/extraction-target-draft.ts`)
  assert.doesNotMatch(pure, /from ['"]react|window\.|document\.|fetch\(/)
})
