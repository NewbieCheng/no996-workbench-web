/**
 * Product hub stage 1/2 document targeting: pure draft/orchestration and SSR.
 * Synthetic actions only; no browser, save, archive, model or send.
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
  PRODUCT_TARGET_EXCERPT_MAX,
  buildProductTargetDraftText,
  normalizeProductTargetExcerpt,
  normalizeProductTargetSource,
  readProductTargetSelection,
} from '../../../plugins/workbench-brand/src/client/studios/restored/product-hub/target-draft.ts'
import { handoffProductDocTarget } from '../../../plugins/workbench-brand/src/client/studios/restored/product-hub/target-handoff.ts'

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

const fieldModule = await loadTsx('plugins/workbench-brand/src/client/studios/restored/product-hub/ProductDocTargetField.tsx')
const stageModule = await loadTsx('plugins/workbench-brand/src/client/studios/restored/product-hub/views/ProductDocStage.tsx')

test('product doc excerpts preserve safe paragraph breaks, strip NUL and bound by code point', () => {
  assert.deepEqual(normalizeProductTargetExcerpt('  第一段\r\n\r\n\r\n  第二段 \u0000 \n'), {
    text: '第一段\n\n  第二段',
    truncated: false,
  })
  assert.deepEqual(normalizeProductTargetExcerpt('文'.repeat(PRODUCT_TARGET_EXCERPT_MAX)), {
    text: '文'.repeat(PRODUCT_TARGET_EXCERPT_MAX),
    truncated: false,
  })
  const emoji = normalizeProductTargetExcerpt('😀'.repeat(PRODUCT_TARGET_EXCERPT_MAX + 4))
  assert.equal(emoji.truncated, true)
  assert.equal([...emoji.text].length, PRODUCT_TARGET_EXCERPT_MAX + 1)
  assert.equal(emoji.text, `${'😀'.repeat(PRODUCT_TARGET_EXCERPT_MAX)}…`)
  assert.deepEqual(normalizeProductTargetExcerpt(null), { text: '', truncated: false })
  assert.equal(normalizeProductTargetSource(' 甲。\r\n\r\n\r\n 乙。 \n'), '甲。\n\n 乙。')
  assert.equal(normalizeProductTargetSource(null), '')
})

test('textarea selection reader accepts only a valid forward range and trims it', () => {
  assert.equal(readProductTargetSelection('杯体 350ml', 0, 2), '杯体')
  assert.equal(readProductTargetSelection('杯体 350ml', 2, 8), '350ml')
  assert.equal(readProductTargetSelection('杯体 350ml', 3, 3), '')
  assert.equal(readProductTargetSelection('杯体 350ml', 6, 2), '')
  assert.equal(readProductTargetSelection('杯体 350ml', -1, 2), '')
  assert.equal(readProductTargetSelection('杯体 350ml', 1, 99), '')
  assert.equal(readProductTargetSelection('杯体 350ml', 1.5, 3), '')
  assert.equal(readProductTargetSelection('杯体 350ml', 2, 3), '')
  assert.equal(readProductTargetSelection('杯体 350ml', Number.NaN, 3), '')
})

test('product draft distinguishes a selection from the whole document with readable fallbacks', () => {
  assert.equal(buildProductTargetDraftText({
    productName: ' 轻量 通勤杯 ',
    artifactTitle: '产品知识母文档',
    excerpt: ' 杯体：350ml \r\n 可拆洗 ',
    mode: 'selection',
  }), [
    '〔指哪改｜产品中心 · 产品知识母文档｜选段〕',
    '产品：轻量 通勤杯',
    '原文：杯体：350ml\n 可拆洗',
    '请只修改这里：',
  ].join('\n'))
  assert.equal(buildProductTargetDraftText({
    productName: '',
    artifactTitle: '',
    excerpt: '',
    mode: 'whole',
  }), [
    '〔指哪改｜产品中心 · 产品文档｜整篇〕',
    '产品：未命名产品',
    '原文：（无正文）',
    '请只修改这里：',
  ].join('\n'))
  const long = buildProductTargetDraftText({
    productName: '通勤杯',
    artifactTitle: '产品用户洞察确认卡',
    excerpt: '据'.repeat(PRODUCT_TARGET_EXCERPT_MAX + 20),
    mode: 'whole',
  })
  assert.ok(long.includes(`原文（节选）：${'据'.repeat(PRODUCT_TARGET_EXCERPT_MAX)}…\n请只修改这里：`))
  assert.ok(!/已上传|已发送|已保存|已改写/.test(long))
})

const DEFAULT_DOCS = {
  knowledge: { content: '产品定位：核心人群：25–35 岁，轻量通勤。\n\n杯体：350ml' },
  insights: { content: '用户洞察正文。\n\n优先人群关注轻量。' },
}

function fixture(options = {}) {
  const calls = []
  const docs = options.docs ?? DEFAULT_DOCS
  const actions = options.noActions ? undefined : {
    bringToConversation(handoff) {
      calls.push(['bring', handoff])
      if (options.throwBring) throw new Error('offline')
      return options.bringResult ?? true
    },
    notify(message, tone) {
      calls.push(['notify', message, tone])
    },
    send() {
      calls.push(['unexpected-send'])
    },
  }
  return {
    calls,
    actions,
    deps: {
      actions,
      context: { spaceId: 'space-synthetic', projectId: 'project-synthetic' },
      productName: options.productName ?? ' 轻量 通勤杯 ',
      running: options.running ?? false,
      getDoc: options.throwGetDoc
        ? () => { throw new Error('unavailable') }
        : (key) => docs[key] ?? null,
    },
  }
}

test('selected product doc excerpt carries only that stage document as rewrite intent', async () => {
  const f = fixture()
  const outcome = await handoffProductDocTarget(f.deps, 'knowledge', '  核心人群：25–35 岁  ', 'selection')
  assert.deepEqual(outcome, {
    ok: true,
    message: '已把修改位置和文档节选带到原生对话，尚未发送；请补充修改要求后自行发送。',
  })
  assert.deepEqual(f.calls.map(([kind]) => kind), ['bring', 'notify'])
  const handoff = f.calls[0][1]
  assert.equal(handoff.kind, 'no996-studio-handoff')
  assert.equal(handoff.pageId, 'product-hub')
  assert.equal(handoff.methodId, 'product-hub-doc-targeted-selection')
  assert.equal(handoff.mode, 'rewrite')
  assert.equal(handoff.title, '轻量 通勤杯 · 产品知识母文档')
  assert.equal(handoff.spaceId, 'space-synthetic')
  assert.equal(handoff.projectId, 'project-synthetic')
  assert.deepEqual(handoff.selectedItemIds, ['product-hub-knowledge-doc'])
  assert.equal(handoff.targetItemId, 'product-hub-knowledge-doc')
  assert.deepEqual(handoff.items, [{ id: 'product-hub-knowledge-doc', text: '产品知识母文档：核心人群：25–35 岁' }])
  assert.equal(handoff.draftText, [
    '〔指哪改｜产品中心 · 产品知识母文档｜选段〕',
    '产品：轻量 通勤杯',
    '原文：核心人群：25–35 岁',
    '请只修改这里：',
  ].join('\n'))
  assert.equal(handoff.form.topic, handoff.draftText)
  assert.equal(f.calls[1][2], 'success')
})

test('whole insights document is bounded in draft and item and falls back readable title', async () => {
  const long = '😀'.repeat(PRODUCT_TARGET_EXCERPT_MAX + 20)
  const f = fixture({
    productName: '   ',
    docs: { insights: { content: long } },
  })
  const outcome = await handoffProductDocTarget(
    f.deps,
    'insights',
    long,
    'whole',
  )
  assert.equal(outcome.ok, true)
  const handoff = f.calls[0][1]
  assert.equal(handoff.title, '未命名产品 · 产品用户洞察确认卡')
  assert.equal(handoff.pageId, 'product-hub')
  assert.equal(handoff.mode, 'rewrite')
  assert.ok(handoff.draftText.startsWith('〔指哪改｜产品中心 · 产品用户洞察确认卡｜整篇〕'))
  assert.ok(handoff.draftText.includes(`原文（节选）：${'😀'.repeat(PRODUCT_TARGET_EXCERPT_MAX)}…`))
  assert.equal(handoff.items[0].id, 'product-hub-insights-doc')
  assert.equal(handoff.items[0].text, `产品用户洞察确认卡：${'😀'.repeat(PRODUCT_TARGET_EXCERPT_MAX)}…`)
  assert.equal(f.calls.some(([kind]) => kind === 'unexpected-send'), false)
})

test('running work, missing host, unsupported stage or empty text refuse without handoff', async () => {
  const cases = [
    [fixture({ running: true }), 'knowledge', '一段正文'],
    [fixture({ noActions: true }), 'knowledge', '一段正文'],
    [fixture(), 'points', '一段正文'],
    [fixture(), 'knowledge', ' \n '],
  ]
  for (const [f, key, excerpt] of cases) {
    const outcome = await handoffProductDocTarget(f.deps, key, excerpt, 'selection')
    assert.equal(outcome.ok, false)
    assert.ok(outcome.message.length > 0)
    assert.equal(f.calls.length, 0, `${key}/${excerpt.trim()} must not call host`)
  }
})

test('host rejection or thrown handoff reports failure without sending or claiming success', async () => {
  for (const options of [{ bringResult: false }, { throwBring: true }]) {
    const f = fixture(options)
    const outcome = await handoffProductDocTarget(f.deps, 'knowledge', '杯体：350ml', 'selection')
    assert.equal(outcome.ok, false)
    assert.match(outcome.message, /保持不变/)
    assert.deepEqual(f.calls.map(([kind]) => kind), ['bring', 'notify'])
    assert.equal(f.calls[1][2], 'info')
    assert.ok(!/已带到|已发送|已保存/.test(f.calls[1][1]))
    assert.equal(f.calls.some(([kind]) => kind === 'unexpected-send'), false)
  }
})

test('latest stage document determines selection membership and whole-document paragraph normalization', async () => {
  const updated = fixture({
    productName: '轻量通勤杯',
    docs: { knowledge: { content: '新版开头。\r\n\r\n\r\n  第二段保留。   \r\n' } },
  })
  const selected = await handoffProductDocTarget(updated.deps, 'knowledge', '第二段保留。', 'selection')
  assert.equal(selected.ok, true)
  const handoff = updated.calls[0][1]
  assert.equal(handoff.draftText, [
    '〔指哪改｜产品中心 · 产品知识母文档｜选段〕',
    '产品：轻量通勤杯',
    '原文：第二段保留。',
    '请只修改这里：',
  ].join('\n'))
  assert.deepEqual(handoff.items, [{ id: 'product-hub-knowledge-doc', text: '产品知识母文档：第二段保留。' }])

  const paragraphs = fixture({
    docs: { insights: { content: '第一段。\r\n\r\n\r\n第二段。   \r\n' } },
  })
  const whole = await handoffProductDocTarget(
    paragraphs.deps, 'insights', ' 第一段。\r\n\r\n\r\n第二段。 ', 'whole',
  )
  assert.equal(whole.ok, true)
  const wholeHandoff = paragraphs.calls[0][1]
  assert.equal(wholeHandoff.draftText, [
    '〔指哪改｜产品中心 · 产品用户洞察确认卡｜整篇〕',
    '产品：轻量 通勤杯',
    '原文：第一段。\n\n第二段。',
    '请只修改这里：',
  ].join('\n'))
  assert.deepEqual(wholeHandoff.items, [{ id: 'product-hub-insights-doc', text: '产品用户洞察确认卡：第一段。\n\n第二段。' }])
})

test('changed, missing, blank, unreadable or malformed stage documents fail before host calls', async () => {
  const cases = [
    {
      name: 'edited selection', key: 'knowledge', excerpt: '核心人群', mode: 'selection',
      options: { docs: { knowledge: { content: '已换成全新阶段结论。' } } }, message: /所选文字已变化/,
    },
    {
      name: 'old whole text', key: 'knowledge', excerpt: DEFAULT_DOCS.knowledge.content, mode: 'whole',
      options: { docs: { knowledge: { content: '新版全文。' } } }, message: /所选文字已变化/,
    },
    {
      name: 'stage document removed', key: 'insights', excerpt: '用户洞察正文', mode: 'selection',
      options: { docs: { knowledge: DEFAULT_DOCS.knowledge } }, message: /已不存在或没有正文/,
    },
    {
      name: 'blank latest document', key: 'knowledge', excerpt: '任意文字', mode: 'selection',
      options: { docs: { knowledge: { content: ' \n ' } } }, message: /已不存在或没有正文/,
    },
    {
      name: 'unreadable doc getter', key: 'knowledge', excerpt: '核心人群', mode: 'selection',
      options: { throwGetDoc: true }, message: /无法核对当前阶段文档/,
    },
    {
      name: 'invalid mode', key: 'knowledge', excerpt: '核心人群', mode: 'range',
      options: {}, message: /未识别修改范围/,
    },
    {
      name: 'blank excerpt', key: 'knowledge', excerpt: ' \n ', mode: 'selection',
      options: {}, message: /当前没有可带入的产品文档内容/,
    },
  ]
  for (const entry of cases) {
    const f = fixture(entry.options)
    const outcome = await handoffProductDocTarget(f.deps, entry.key, entry.excerpt, entry.mode)
    assert.equal(outcome.ok, false, entry.name)
    assert.match(outcome.message, entry.message, entry.name)
    assert.equal(f.calls.length, 0, `${entry.name} must not call host or notify`)
  }
})

function renderField(props = {}) {
  return renderToStaticMarkup(React.createElement(fieldModule.ProductDocTargetField, {
    docKey: 'knowledge',
    artifactTitle: '产品知识母文档',
    docLabel: '产品知识母文档',
    value: '母文档正文',
    hint: 'AI 生成 · 2026-12-26',
    targetDisabled: false,
    onEdit() {},
    ...props,
  }))
}

function fieldTargetButton(html) {
  return html.match(/<button[^>]*data-product-doc-target="[^"]+"[^>]*>/)?.[0] ?? ''
}

test('SSR: document field preserves the controlled textarea and hides targeting without a callback', () => {
  const plain = renderField({ value: '<script>原文</script>' })
  assert.ok(plain.includes('<textarea'))
  assert.ok(plain.includes('data-product-doc="knowledge"'))
  assert.ok(plain.includes('《产品知识母文档》正文（可编辑，编辑后需重新确认）'))
  assert.ok(plain.includes('AI 生成 · 2026-12-26'))
  assert.ok(plain.includes('&lt;script&gt;原文&lt;/script&gt;'))
  assert.equal(plain.includes('<script>原文</script>'), false)
  assert.equal(plain.includes('data-product-doc-target='), false)
  assert.equal(plain.includes('data-product-doc-target-note='), false)
})

test('SSR: target action appears only with callback and remains disabled when busy or empty', () => {
  const renderNever = async () => ({ ok: true, message: 'never' })
  const active = renderField({ onTarget: renderNever })
  assert.ok(fieldTargetButton(active).includes('data-product-doc-target="knowledge"'))
  assert.ok(active.includes('指哪改'))
  assert.equal(fieldTargetButton(active).includes('disabled=""'), false)
  assert.equal(active.includes('data-product-doc-target-note='), false)

  const insights = renderField({ docKey: 'insights', artifactTitle: '产品用户洞察确认卡', docLabel: '产品用户洞察确认卡', onTarget: renderNever })
  assert.ok(insights.includes('data-product-doc="insights"'))
  assert.ok(insights.includes('data-product-doc-target="insights"'))
  assert.ok(insights.includes('不修改《产品用户洞察确认卡》'))

  const busy = renderField({ targetDisabled: true, onTarget: renderNever })
  assert.ok(fieldTargetButton(busy).includes('disabled=""'))
  const empty = renderField({ value: '  \n ', onTarget: renderNever })
  assert.ok(fieldTargetButton(empty).includes('disabled=""'))
})

function renderStage(props = {}) {
  return renderToStaticMarkup(React.createElement(stageModule.ProductDocStage, {
    step: 0,
    doc: { content: '母文档正文', origin: 'ai', meta: { generatedAt: 1 }, confirmed: false },
    knowledgeConfirmed: false,
    archivedDoc: null,
    connected: true,
    aiReason: '',
    runState: 'idle',
    runStep: null,
    extractState: 'idle',
    onEdit() {},
    onStartManual() {},
    onGenerate() {},
    onConfirm() {},
    onNext() {},
    onCancel() {},
    ...props,
  }))
}

test('SSR: product doc stage keeps generate/confirm and exposes targeting only when wired', () => {
  const plain = renderStage()
  assert.ok(plain.includes('阶段 1 · 产品知识母文档'))
  assert.ok(plain.includes('data-product-generate="0"'))
  assert.ok(plain.includes('data-product-confirm="0"'))
  assert.ok(plain.includes('母文档正文'))
  assert.equal(plain.includes('data-product-doc-target='), false)

  const wired = renderStage({ onTargetDoc: async () => ({ ok: true, message: '已带入' }) })
  assert.ok(wired.includes('data-product-doc-target="knowledge"'))
  assert.ok(wired.includes('data-product-generate="0"'))
  assert.ok(wired.includes('data-product-confirm="0"'))

  const busy = renderStage({ runState: 'running', runStep: 0, extractState: 'idle', onTargetDoc: async () => ({ ok: true, message: 'never' }) })
  assert.ok(fieldTargetButton(busy).includes('disabled=""'))
  assert.ok(busy.includes('取消执行'))
  assert.ok(busy.includes('生成中…'))

  const insights = renderStage({
    step: 1,
    doc: { content: '洞察正文', origin: 'manual', meta: { generatedAt: 1 }, confirmed: false },
    onTargetDoc: async () => ({ ok: true, message: 'never' }),
  })
  assert.ok(insights.includes('阶段 2 · 产品用户洞察确认卡'))
  assert.ok(insights.includes('data-product-doc-target="insights"'))
  assert.ok(insights.includes('awaiting-confirm'))
})

test('SSR: another native handoff disables only the stage target button and preserves editing and notes', () => {
  const renderNever = async () => ({ ok: true, message: 'never' })
  const field = renderField({ targetBusy: true, onTarget: renderNever })
  assert.ok(fieldTargetButton(field).includes('disabled=""'))
  assert.ok(field.includes('<textarea'))
  assert.ok(field.includes('data-product-doc="knowledge"'))
  assert.ok(field.includes('《产品知识母文档》正文（可编辑，编辑后需重新确认）'))
  assert.equal(field.includes('data-product-doc-target-note='), false)

  const stage = renderStage({ targetBusy: true, onTargetDoc: renderNever })
  assert.ok(fieldTargetButton(stage).includes('disabled=""'))
  assert.ok(stage.includes('data-product-generate="0"'))
  assert.ok(stage.includes('data-product-confirm="0"'))
  assert.ok(stage.includes('母文档正文'))
  assert.equal(stage.includes('data-product-doc-target-note='), false)
})

test('wiring: product hub shares one handoff lock across whole draft, stage documents, selling points and extraction using latest state', () => {
  const entry = readSource('plugins/workbench-brand/src/client/studios/restored/product-hub.tsx')
  for (const marker of [
    'const [targetHandoffBusy, setTargetHandoffBusy] = useState(false)',
    'const handoffBusyRef = useRef(false)',
    'const runStateRef = useRef(runState)',
    'runStateRef.current = runState',
    'const extractionStateRef = useRef(extraction.extractState)',
    'extractionStateRef.current = extraction.extractState',
    'const mountedRef = useRef(true)',
    'setTargetHandoffBusy(true)',
    'getDoc: (key) => {',
    'const latest = normalizeAnalysisState(formRef.current.analysis)',
    "return key === 'knowledge' ? latest.knowledge : latest.insights",
    'const handleSellingPointTarget = async (',
    'const handleExtractionTarget = async (',
    'return await handoffProductSellingPointTarget(',
    'return await handoffProductExtractionTarget(',
    'productName: formRef.current.name,',
    "sourceText: formRef.current.intake?.text ?? '',",
    'if (mountedRef.current) setTargetHandoffBusy(false)',
    'targetBusy={targetHandoffBusy}',
    'targetBusy: targetHandoffBusy,',
    "disabled={runState === 'running' || targetHandoffBusy}",
    "{targetHandoffBusy ? '正在带入…' : '仅带到 AI 对话'}",
  ]) {
    assert.ok(entry.includes(marker), marker)
  }
  assert.equal((entry.match(/targetBusy=\{targetHandoffBusy\}/g) ?? []).length, 3, 'both doc stages and stage 3 receive the shared busy flag')
  assert.equal((entry.match(/targetBusy: targetHandoffBusy/g) ?? []).length, 1, 'extraction intake receives the shared busy flag')
  assert.equal((entry.match(/handoffBusyRef\.current = true/g) ?? []).length, 4, 'whole draft, doc, selling-point and extraction paths all acquire one lock')
  assert.equal((entry.match(/handoffBusyRef\.current = false/g) ?? []).length, 4, 'all four paths release the lock in finally blocks')
  assert.equal((entry.match(/if \(mountedRef\.current\) setTargetHandoffBusy\(false\)/g) ?? []).length, 4, 'all four paths avoid setState after unmount')
  assert.equal((entry.match(/runStateRef\.current === 'running'/g) ?? []).length, 4, 'every handler checks the latest run state before taking the lock')
  assert.equal((entry.match(/extractionStateRef\.current === 'running'/g) ?? []).length, 4, 'every handler checks the latest extraction state before taking the lock')
  assert.equal(entry.includes("setNotice('')"), false, 'starting a handoff never clears the active page notice')
  const stage = readSource('plugins/workbench-brand/src/client/studios/restored/product-hub/views/ProductDocStage.tsx')
  for (const marker of ['readonly targetBusy?: boolean', 'targetBusy={targetBusy}']) {
    assert.ok(stage.includes(marker), marker)
  }
  const field = readSource('plugins/workbench-brand/src/client/studios/restored/product-hub/ProductDocTargetField.tsx')
  for (const marker of [
    'readonly targetBusy?: boolean',
    'targetBusy = false',
    'if (!onTarget || targetDisabled || targetBusy || targeting || !value.trim()) return',
    'disabled={targetDisabled || targetBusy || targeting || !value.trim()}',
  ]) {
    assert.ok(field.includes(marker), marker)
  }
  const orchestration = readSource('plugins/workbench-brand/src/client/studios/restored/product-hub/target-handoff.ts')
  assert.equal(/\b(setState|updateForm|persistSnapshot|submitStudioAction|fetch|localStorage)\s*\(/.test(orchestration), false)
  assert.equal(/\bwindow\.|\bdocument\.|\bactions\?*\.send\s*\(/.test(orchestration), false)
  assert.ok(orchestration.includes('getDoc(artifactKey)'))
  assert.ok(orchestration.includes("methodId: 'product-hub-doc-targeted-selection'"))
  assert.ok(orchestration.includes("mode: 'rewrite'"))
})
