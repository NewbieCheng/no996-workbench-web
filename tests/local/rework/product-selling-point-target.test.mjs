/**
 * Product hub stage 3 selling point/candidate targeting:
 * pure draft/orchestration and SSR contract with synthetic actions only.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { visualUiStub } from './visual-ui-stub.mjs'
import {
  SELLING_POINT_TARGET_EXCERPT_MAX,
  buildSellingPointTargetDraftText,
  normalizeSellingPointTargetExcerpt,
} from '../../../plugins/workbench-brand/src/client/studios/restored/product-hub/selling-point-target-draft.ts'
import { handoffProductSellingPointTarget } from '../../../plugins/workbench-brand/src/client/studios/restored/product-hub/selling-point-target-handoff.ts'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const readSource = (relative) => readFileSync(resolve(repoRoot, relative), 'utf8')
const require = createRequire(resolve(repoRoot, 'package.json'))
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')

async function loadTsx(relative) {
  const result = await build({
    entryPoints: [resolve(repoRoot, relative)],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    target: 'node20',
    jsx: 'automatic',
    external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/server'],
    loader: { '.css': 'text' },
    plugins: [visualUiStub()],
    define: { 'process.env.NODE_ENV': '"production"' },
    logLevel: 'silent',
  })
  const module = { exports: {} }
  new Function('require', 'module', 'exports', result.outputFiles[0].text)(require, module, module.exports)
  return module.exports
}

const rowsModule = await loadTsx('plugins/workbench-brand/src/client/studios/restored/product-hub/SellingPointRows.tsx')
const stageModule = await loadTsx('plugins/workbench-brand/src/client/studios/restored/product-hub/views/ProductSellingPointsStage.tsx')

test('selling point excerpts flatten single-line whitespace, strip NUL and bound by code point', () => {
  assert.deepEqual(normalizeSellingPointTargetExcerpt('  陶瓷\t内胆\r\n不\u0000串味  '), {
    text: '陶瓷 内胆 不串味',
    truncated: false,
  })
  assert.deepEqual(normalizeSellingPointTargetExcerpt('描'.repeat(SELLING_POINT_TARGET_EXCERPT_MAX)), {
    text: '描'.repeat(SELLING_POINT_TARGET_EXCERPT_MAX),
    truncated: false,
  })
  const emoji = normalizeSellingPointTargetExcerpt('😀'.repeat(SELLING_POINT_TARGET_EXCERPT_MAX + 4))
  assert.equal(emoji.truncated, true)
  assert.equal([...emoji.text].length, SELLING_POINT_TARGET_EXCERPT_MAX + 1)
  assert.equal(emoji.text, `${'😀'.repeat(SELLING_POINT_TARGET_EXCERPT_MAX)}…`)
  assert.deepEqual(normalizeSellingPointTargetExcerpt(null), { text: '', truncated: false })
})

test('selection draft distinguishes description versus evidence and saved point versus AI candidate', () => {
  assert.equal(buildSellingPointTargetDraftText({
    productName: ' 轻量  通勤杯 ',
    target: {
      source: 'point',
      id: 'sp-1',
      text: '陶瓷内胆不串味',
      evidence: '实测报告',
      mode: 'selection',
      field: 'text',
      excerpt: ' 不串味 ',
    },
  }), [
    '〔指哪改｜产品中心 · 核心卖点｜选段·卖点描述〕',
    '产品：轻量 通勤杯',
    '原文：不串味',
    '请只修改这里：',
  ].join('\n'))
  const candidate = buildSellingPointTargetDraftText({
    productName: '   ',
    target: {
      source: 'candidate',
      id: 'spcand-1',
      text: '候选描述',
      evidence: '第三方检测报告',
      mode: 'selection',
      field: 'evidence',
      excerpt: ' 第三方\n检测 ',
    },
  })
  assert.equal(candidate, [
    '〔指哪改｜产品中心 · AI 候选卖点｜选段·依据〕',
    '产品：未命名产品',
    '原文：第三方 检测',
    '请只修改这里：',
  ].join('\n'))
  assert.ok(!/已上传|已发送|已保存|已采用|已改写/.test(candidate))
})

test('whole row draft includes both fields, fills missing evidence and bounds each field', () => {
  const long = '描'.repeat(SELLING_POINT_TARGET_EXCERPT_MAX + 5)
  const draft = buildSellingPointTargetDraftText({
    productName: '通勤杯',
    target: {
      source: 'point',
      id: 'sp-2',
      text: long,
      evidence: '',
      mode: 'whole',
      field: 'evidence',
      excerpt: 'ignored selection',
    },
  })
  assert.equal(draft, [
    '〔指哪改｜产品中心 · 核心卖点｜整条〕',
    '产品：通勤杯',
    `卖点描述：${'描'.repeat(SELLING_POINT_TARGET_EXCERPT_MAX)}…`,
    '依据：（未填写）',
    '请只修改这里：',
  ].join('\n'))

  const longSelection = buildSellingPointTargetDraftText({
    productName: '通勤杯',
    target: {
      source: 'candidate',
      id: 'spcand-2',
      text: '',
      evidence: '',
      mode: 'selection',
      field: 'text',
      excerpt: '😀'.repeat(SELLING_POINT_TARGET_EXCERPT_MAX + 10),
    },
  })
  assert.ok(longSelection.includes(
    `原文（节选）：${'😀'.repeat(SELLING_POINT_TARGET_EXCERPT_MAX)}…\n请只修改这里：`,
  ))
  assert.ok(!/已上传|已发送|已保存|已采用|已改写/.test(longSelection))
})

function baseTarget(overrides = {}) {
  return {
    source: 'point',
    id: 'sp-1',
    text: '陶瓷内胆不串味',
    evidence: '第三方检测报告',
    mode: 'selection',
    field: 'text',
    excerpt: '不串味',
    ...overrides,
  }
}

function fixture(options = {}) {
  const calls = []
  const unexpected = (name) => () => {
    calls.push([`unexpected-${name}`])
  }
  const actions = options.noActions ? undefined : {
    bringToConversation(handoff) {
      calls.push(['bring', handoff])
      if (options.throwBring) throw new Error('offline')
      return options.bringResult ?? true
    },
    notify(message, tone) {
      calls.push(['notify', message, tone])
    },
    saveCurrentVersion: unexpected('save'),
    send: unexpected('send'),
    adopt: unexpected('adopt'),
    confirm: unexpected('confirm'),
  }
  return {
    calls,
    deps: {
      actions,
      context: { spaceId: 'space-synthetic', projectId: 'project-synthetic' },
      productName: options.productName ?? ' 轻量 通勤杯 ',
      running: options.running ?? false,
    },
  }
}

test('selected description excerpt carries only the target saved point as rewrite intent', async () => {
  const f = fixture()
  const outcome = await handoffProductSellingPointTarget(f.deps, baseTarget({ excerpt: ' 不串味 ' }))
  assert.deepEqual(outcome, {
    ok: true,
    message: '已把修改位置和原文节选带到原生对话，尚未发送；请补充修改要求后自行发送。',
  })
  assert.deepEqual(f.calls.map(([kind]) => kind), ['bring', 'notify'])
  const handoff = f.calls[0][1]
  assert.equal(handoff.kind, 'no996-studio-handoff')
  assert.equal(handoff.pageId, 'product-hub')
  assert.equal(handoff.methodId, 'product-hub-selling-point-targeted-selection')
  assert.equal(handoff.mode, 'rewrite')
  assert.equal(handoff.title, '轻量 通勤杯 · 核心卖点')
  assert.equal(handoff.spaceId, 'space-synthetic')
  assert.equal(handoff.projectId, 'project-synthetic')
  assert.deepEqual(handoff.selectedItemIds, ['product-hub-point-sp-1'])
  assert.equal(handoff.targetItemId, 'product-hub-point-sp-1')
  assert.deepEqual(handoff.items, [{ id: 'product-hub-point-sp-1', text: '核心卖点·卖点描述：不串味' }])
  assert.equal(handoff.draftText, [
    '〔指哪改｜产品中心 · 核心卖点｜选段·卖点描述〕',
    '产品：轻量 通勤杯',
    '原文：不串味',
    '请只修改这里：',
  ].join('\n'))
  assert.equal(handoff.form.topic, handoff.draftText)
  assert.equal(f.calls[1][2], 'success')
})

test('selected candidate evidence carries candidate identity and never adopts or saves it', async () => {
  const f = fixture()
  const outcome = await handoffProductSellingPointTarget(f.deps, baseTarget({
    source: 'candidate',
    id: 'spcand-1-0',
    field: 'evidence',
    excerpt: ' 第三方 检测 ',
  }))
  assert.equal(outcome.ok, true)
  assert.deepEqual(f.calls.map(([kind]) => kind), ['bring', 'notify'])
  const handoff = f.calls[0][1]
  assert.equal(handoff.title, '轻量 通勤杯 · AI 候选卖点')
  assert.equal(handoff.mode, 'rewrite')
  assert.deepEqual(handoff.selectedItemIds, ['product-hub-candidate-spcand-1-0'])
  assert.equal(handoff.targetItemId, 'product-hub-candidate-spcand-1-0')
  assert.deepEqual(handoff.items, [{
    id: 'product-hub-candidate-spcand-1-0',
    text: 'AI 候选卖点·依据：第三方 检测',
  }])
  assert.ok(handoff.draftText.startsWith('〔指哪改｜产品中心 · AI 候选卖点｜选段·依据〕'))
  assert.ok(handoff.draftText.includes('\n原文：第三方 检测\n请只修改这里：'))
  assert.equal(f.calls.some(([kind]) => kind.startsWith('unexpected-')), false)
})

test('whole point fallback bounds both draft and item and ignores a stale selection payload', async () => {
  const f = fixture({ productName: '   ' })
  const long = '描'.repeat(SELLING_POINT_TARGET_EXCERPT_MAX + 10)
  const outcome = await handoffProductSellingPointTarget(f.deps, baseTarget({
    id: 'sp-2',
    text: long,
    evidence: '',
    mode: 'whole',
    field: 'text',
    excerpt: 'ignored',
  }))
  assert.equal(outcome.ok, true)
  const handoff = f.calls[0][1]
  assert.equal(handoff.title, '未命名产品 · 核心卖点')
  assert.equal(handoff.mode, 'rewrite')
  assert.ok(handoff.draftText.includes(`\n卖点描述：${'描'.repeat(SELLING_POINT_TARGET_EXCERPT_MAX)}…\n依据：（未填写）\n`))
  assert.equal(
    handoff.items[0].text,
    `核心卖点：卖点描述：${'描'.repeat(SELLING_POINT_TARGET_EXCERPT_MAX)}…；依据：（未填写）`,
  )
  assert.equal(f.calls.some(([kind]) => kind.startsWith('unexpected-')), false)
})

test('running work, missing host and malformed or empty targets refuse without handoff', async () => {
  const cases = [
    [fixture({ running: true }), baseTarget()],
    [fixture({ noActions: true }), baseTarget()],
    [fixture(), baseTarget({ source: 'other' })],
    [fixture(), baseTarget({ id: '   ' })],
    [fixture(), baseTarget({ id: 'x'.repeat(161) })],
    [fixture(), baseTarget({ id: 'sp-\n1' })],
    [fixture(), baseTarget({ mode: 'generate' })],
    [fixture(), baseTarget({ field: undefined })],
    [fixture(), baseTarget({ field: 'title' })],
    [fixture(), baseTarget({ excerpt: ' \n ' })],
    [fixture(), baseTarget({ mode: 'whole', text: ' ', evidence: '\t' })],
    [fixture(), baseTarget({ text: null })],
    [fixture(), null],
  ]
  for (const [f, target] of cases) {
    const outcome = await handoffProductSellingPointTarget(f.deps, target)
    assert.equal(outcome.ok, false)
    assert.ok(outcome.message.length > 0)
    assert.equal(f.calls.length, 0, 'refused input must not call host or unintended actions')
  }
})

test('host rejection or thrown handoff reports failure without saving, adopting or sending', async () => {
  for (const options of [{ bringResult: false }, { throwBring: true }]) {
    const f = fixture(options)
    const outcome = await handoffProductSellingPointTarget(f.deps, baseTarget())
    assert.equal(outcome.ok, false)
    assert.match(outcome.message, /保持不变/)
    assert.deepEqual(f.calls.map(([kind]) => kind), ['bring', 'notify'])
    assert.equal(f.calls[1][2], 'info')
    assert.ok(!/已带到|已发送|已保存|已采用/.test(f.calls[1][1]))
    assert.equal(f.calls.some(([kind]) => kind.startsWith('unexpected-')), false)
  }
})

const noop = () => {}
const point = { id: 'sp-1', text: '陶瓷内胆不串味', evidence: '第三方检测报告' }
const candidate = { id: 'spcand-1-0', text: '候选卖点描述', evidence: '候选依据', selected: true }

function renderPoint(props = {}) {
  return renderToStaticMarkup(React.createElement(rowsModule.ProductSellingPointRow, {
    point,
    index: 0,
    targetDisabled: false,
    onChangePoint: noop,
    onRemovePoint: noop,
    ...props,
  }))
}

function renderCandidate(props = {}) {
  return renderToStaticMarkup(React.createElement(rowsModule.ProductSellingPointCandidateRow, {
    candidate,
    index: 0,
    targetDisabled: false,
    onToggleCandidate: noop,
    onUpdateCandidate: noop,
    onRemoveCandidate: noop,
    ...props,
  }))
}

function rowTargetButton(html, source) {
  return html.match(new RegExp(`<button[^>]*data-product-selling-target="${source}"[^>]*>`))?.[0] ?? ''
}

function disabledButtons(html) {
  return [...html.matchAll(/<button\b[^>]*>/g)]
    .map((match) => match[0])
    .filter((tag) => tag.includes('disabled=""'))
}

test('SSR: saved point and candidate rows preserve inputs/actions and hide targeting without callback', () => {
  const saved = renderPoint()
  assert.ok(saved.includes('role="group" aria-label="核心卖点 1"'))
  assert.ok(saved.includes('placeholder="卖点描述（如：陶瓷内胆不串味）"'))
  assert.ok(saved.includes('placeholder="依据 / 实测来源（确认阶段 3 前必填）"'))
  assert.ok(saved.includes('aria-label="核心卖点 1 描述"'))
  assert.ok(saved.includes('aria-label="核心卖点 1 依据"'))
  assert.ok(saved.includes('aria-label="删除核心卖点 1"'))
  assert.equal(saved.includes('data-product-selling-target='), false)
  assert.equal(saved.includes('data-product-selling-target-note='), false)

  const ai = renderCandidate()
  assert.ok(ai.includes('aria-label="AI 候选卖点 1（首选）"'))
  assert.ok(ai.includes('data-product-candidate="spcand-1-0"'))
  assert.ok(ai.includes('aria-label="选择候选卖点 1"'))
  assert.ok(ai.includes('placeholder="候选卖点描述"'))
  assert.ok(ai.includes('placeholder="依据 / 原文说明（确认阶段 3 前必须填写；请核对事实后再采用）"'))
  assert.ok(ai.includes('aria-label="移除候选卖点 1"'))
  assert.equal(ai.includes('data-product-selling-target='), false)
  assert.equal(ai.includes('data-product-selling-target-note='), false)
})

test('SSR: row target action shows only with callback and stays disabled when busy or empty', () => {
  const never = async () => ({ ok: true, message: 'never' })
  const saved = renderPoint({ onTarget: never })
  const savedButton = rowTargetButton(saved, 'point')
  assert.ok(savedButton.length > 0)
  assert.ok(savedButton.includes('aria-label="指哪改：核心卖点 1"'))
  assert.ok(saved.includes('指哪改'))
  assert.equal(savedButton.includes('disabled=""'), false)
  assert.equal(saved.includes('data-product-selling-target-note='), false)

  const ai = renderCandidate({ onTarget: never })
  const aiButton = rowTargetButton(ai, 'candidate')
  assert.ok(aiButton.length > 0)
  assert.ok(aiButton.includes('aria-label="指哪改：AI 候选卖点 1"'))
  assert.ok(ai.includes('指哪改'))
  assert.equal(aiButton.includes('disabled=""'), false)

  const busy = renderPoint({ targetDisabled: true, onTarget: never })
  assert.ok(rowTargetButton(busy, 'point').includes('disabled=""'))
  const empty = renderPoint({ point: { id: 'sp-empty', text: '', evidence: ' ' }, onTarget: never })
  assert.ok(rowTargetButton(empty, 'point').includes('disabled=""'))
  const evidenceOnly = renderPoint({
    point: { id: 'sp-evidence', text: '', evidence: '只有依据' },
    onTarget: never,
  })
  assert.equal(rowTargetButton(evidenceOnly, 'point').includes('disabled=""'), false)
})

test('SSR: targetBusy disables only the saved point and candidate target buttons while editing stays available', () => {
  const never = async () => ({ ok: true, message: 'never' })
  const saved = renderPoint({ targetBusy: true, onTarget: never })
  const savedDisabled = disabledButtons(saved)
  assert.equal(savedDisabled.length, 1)
  assert.ok(savedDisabled[0].includes('data-product-selling-target="point"'))
  for (const marker of [
    'aria-label="核心卖点 1 描述"',
    'aria-label="核心卖点 1 依据"',
    'placeholder="卖点描述（如：陶瓷内胆不串味）"',
    'aria-label="删除核心卖点 1"',
  ]) {
    assert.ok(saved.includes(marker), marker)
  }
  assert.equal(saved.includes('data-product-selling-target-note='), false)

  const candidateHtml = renderCandidate({ targetBusy: true, onTarget: never })
  const candidateDisabled = disabledButtons(candidateHtml)
  assert.equal(candidateDisabled.length, 1)
  assert.ok(candidateDisabled[0].includes('data-product-selling-target="candidate"'))
  for (const marker of [
    'aria-label="选择候选卖点 1"',
    'aria-label="候选卖点 1 描述"',
    'aria-label="候选卖点 1 依据"',
    'aria-label="移除候选卖点 1"',
  ]) {
    assert.ok(candidateHtml.includes(marker), marker)
  }
  assert.equal(candidateHtml.includes('data-product-selling-target-note='), false)
})

function renderStage(props = {}) {
  return renderToStaticMarkup(React.createElement(stageModule.ProductSellingPointsStage, {
    form: { name: '轻量通勤杯', sellingPoints: [point] },
    analysis: { knowledge: { confirmed: true }, insights: { confirmed: true } },
    pointsStatus: {
      state: 'awaiting-confirm',
      label: '待确认',
      substantiveCount: 1,
      canConfirm: true,
      reason: '',
    },
    pointsArtifact: { archived: false, archiveDoc: null },
    connected: true,
    aiReason: '',
    runState: 'idle',
    runStep: null,
    extractState: 'idle',
    candidates: [candidate, { ...candidate, id: 'spcand-1-1', text: '第二候选', selected: false }],
    pointsExpanded: false,
    candidatesExpanded: false,
    onPointsExpandedChange: noop,
    onCandidatesExpandedChange: noop,
    onAddPoint: noop,
    onChangePoint: noop,
    onRemovePoint: noop,
    onConfirm: noop,
    onExtract: noop,
    onCancel: noop,
    onToggleCandidate: noop,
    onUpdateCandidate: noop,
    onRemoveCandidate: noop,
    onAdopt: noop,
    onDismissCandidates: noop,
    ...props,
  }))
}

test('SSR: stage 3 keeps generate/confirm/adopt and exposes row targeting only when wired and idle', () => {
  const plain = renderStage()
  assert.ok(plain.includes('阶段 3 · 核心卖点确认卡'))
  assert.ok(plain.includes('data-product-generate="2"'))
  assert.ok(plain.includes('data-product-confirm="2"'))
  assert.ok(plain.includes('AI 提炼核心卖点'))
  assert.ok(plain.includes('采用所选（1）'))
  assert.ok(plain.includes('data-product-candidate="spcand-1-0"'))
  assert.ok(plain.includes('data-product-candidate="spcand-1-1"'))
  assert.equal(plain.includes('data-product-selling-target='), false)
  assert.equal(plain.includes('data-product-selling-target-hint='), false)

  const wired = renderStage({ onTargetSellingPoint: async () => ({ ok: true, message: '已带入' }) })
  assert.ok(wired.includes('data-product-selling-target-hint='))
  assert.ok(wired.includes('不发送'))
  assert.equal(wired.match(/data-product-selling-target="point"/g)?.length, 1)
  assert.equal(wired.match(/data-product-selling-target="candidate"/g)?.length, 2)
  assert.ok(wired.includes('aria-label="指哪改：核心卖点 1"'))
  assert.ok(wired.includes('aria-label="指哪改：AI 候选卖点 1"'))
  assert.ok(wired.includes('aria-label="指哪改：AI 候选卖点 2"'))
  assert.ok(wired.includes('data-product-generate="2"'))
  assert.ok(wired.includes('data-product-confirm="2"'))
  assert.ok(wired.includes('采用所选（1）'))

  const busy = renderStage({
    runState: 'running',
    runStep: 2,
    onTargetSellingPoint: async () => ({ ok: true, message: 'never' }),
  })
  const buttons = [...busy.matchAll(/<button[^>]*data-product-selling-target="[^"]+"[^>]*>/g)].map((match) => match[0])
  assert.equal(buttons.length, 3)
  assert.ok(buttons.every((button) => button.includes('disabled=""')))
  assert.ok(busy.includes('执行中…'))
  assert.ok(busy.includes('data-product-generate="2"'))
})

test('SSR: targetBusy disables only stage 3 target buttons and keeps editing, generate, confirm and adopt available', () => {
  const never = async () => ({ ok: true, message: 'never' })
  const baseline = renderStage({ onTargetSellingPoint: never })
  assert.equal(disabledButtons(baseline).length, 0)

  const busy = renderStage({ targetBusy: true, onTargetSellingPoint: never })
  const disabled = disabledButtons(busy)
  assert.equal(disabled.length, 3)
  assert.ok(disabled.every((tag) => tag.includes('data-product-selling-target=')))
  for (const marker of [
    'data-product-generate="2"',
    'data-product-confirm="2"',
    '采用所选（1）',
    'data-product-more-candidates=""',
    'aria-label="指哪改：核心卖点 1"',
    'aria-label="指哪改：AI 候选卖点 1"',
    'aria-label="指哪改：AI 候选卖点 2"',
    'placeholder="卖点描述（如：陶瓷内胆不串味）"',
    'placeholder="候选卖点描述"',
    'aria-label="选择候选卖点 1"',
  ]) {
    assert.ok(busy.includes(marker), marker)
  }
})

test('wiring: stage 3 receives the shared page busy flag and rows keep local notes while only target buttons wait', () => {
  const hub = readSource('plugins/workbench-brand/src/client/studios/restored/product-hub.tsx')
  for (const marker of [
    'const [targetHandoffBusy, setTargetHandoffBusy] = useState(false)',
    'const handoffBusyRef = useRef(false)',
    'const handleSellingPointTarget = async (',
    'handoffBusyRef.current = true',
    'setTargetHandoffBusy(true)',
    'return await handoffProductSellingPointTarget(',
    'productName: formRef.current.name,',
    'running: false,',
    'if (mountedRef.current) setTargetHandoffBusy(false)',
    'targetBusy={targetHandoffBusy}',
  ]) {
    assert.ok(hub.includes(marker), marker)
  }
  assert.equal((hub.match(/handoffBusyRef\.current = true/g) ?? []).length, 4)
  assert.equal((hub.match(/handoffBusyRef\.current = false/g) ?? []).length, 4)

  const stage = readSource('plugins/workbench-brand/src/client/studios/restored/product-hub/views/ProductSellingPointsStage.tsx')
  for (const marker of [
    'readonly targetBusy?: boolean',
    'targetBusy = false',
    'targetBusy={targetBusy}',
  ]) {
    assert.ok(stage.includes(marker), marker)
  }
  assert.equal((stage.match(/targetBusy=\{targetBusy\}/g) ?? []).length, 4, 'both saved points and all candidate rows receive targetBusy')
  assert.ok(stage.includes('const targetDisabled = runState === \'running\' || extractState === \'running\''), 'targetBusy is not folded into the resetting disabled prop')

  const rows = readSource('plugins/workbench-brand/src/client/studios/restored/product-hub/SellingPointRows.tsx')
  for (const marker of [
    'readonly targetBusy?: boolean',
    'targetBusy = false',
    'busy: targetBusy',
    'if (!onTarget || disabled || busy || targeting || (!text.trim() && !evidence.trim())) return',
    'disabled={props.disabled || props.busy || props.targeting || !props.hasContent}',
    '}, [source, id, text, evidence, disabled])',
  ]) {
    assert.ok(rows.includes(marker), marker)
  }
  assert.equal(rows.includes('}, [source, id, text, evidence, disabled, busy])'), false, 'busy must not reset active target notes or selections')
})
