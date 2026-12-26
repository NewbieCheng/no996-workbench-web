/**
 * Titles per-candidate targeting: pure draft/orchestration and SSR contract.
 * Synthetic actions only; no browser, clipboard, network, host or send.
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
  buildTitlesTargetDraftText,
  normalizeTitlesTargetExcerpt,
  normalizeTitlesTargetSource,
} from '../../../plugins/workbench-brand/src/client/studios/restored/titles/target-draft.ts'
import { handoffTitlesTarget } from '../../../plugins/workbench-brand/src/client/studios/restored/titles/target-handoff.ts'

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

const cardModule = await loadTsx('plugins/workbench-brand/src/client/studios/restored/titles/components/TitleCandidateCard.tsx')

test('title excerpts flatten line breaks, strip NUL and bound by code point', () => {
  assert.deepEqual(normalizeTitlesTargetExcerpt(' 第一行\r\n\r\n 第二行 \u0000 '), {
    text: '第一行 第二行',
    truncated: false,
  })
  assert.deepEqual(normalizeTitlesTargetExcerpt('标'.repeat(120)), {
    text: '标'.repeat(120),
    truncated: false,
  })
  const emoji = normalizeTitlesTargetExcerpt('😀'.repeat(125))
  assert.equal(emoji.truncated, true)
  assert.equal([...emoji.text].length, 121)
  assert.equal(emoji.text, `${'😀'.repeat(120)}…`)
  assert.deepEqual(normalizeTitlesTargetExcerpt(null), { text: '', truncated: false })
  assert.equal(normalizeTitlesTargetSource(' 第一行\r\n\r\n 第二行 \u0000 '), '第一行 第二行')
  assert.equal(normalizeTitlesTargetSource(null), '')
})

test('title draft distinguishes a selected phrase from the whole row and labels fallbacks', () => {
  assert.equal(buildTitlesTargetDraftText({
    platformLabel: '小红书',
    positionLabel: '第 3 条',
    excerpt: '  通勤杯不洒  ',
    mode: 'selection',
  }), [
    '〔指哪改｜爆款标题 · 小红书｜第 3 条｜选段〕',
    '原文：通勤杯不洒',
    '请只修改这里：',
  ].join('\n'))
  assert.equal(buildTitlesTargetDraftText({
    platformLabel: '公众号',
    positionLabel: '第 1 条',
    excerpt: '第一天上班，先学会这杯茶',
    mode: 'whole',
  }), [
    '〔指哪改｜爆款标题 · 公众号｜第 1 条｜整条〕',
    '原文：第一天上班，先学会这杯茶',
    '请只修改这里：',
  ].join('\n'))
  assert.equal(buildTitlesTargetDraftText({
    platformLabel: '  ',
    positionLabel: '\n',
    excerpt: '',
    mode: 'whole',
  }), '〔指哪改｜爆款标题 · 标题平台｜当前标题｜整条〕\n原文：（无标题）\n请只修改这里：')
  const long = buildTitlesTargetDraftText({
    platformLabel: '小红书',
    positionLabel: '第 2 条',
    excerpt: '题'.repeat(130),
    mode: 'whole',
  })
  assert.match(long, /\n原文（节选）：题{120}…\n请只修改这里：$/)
  assert.ok(!/已上传|已发送|已保存|已改写/.test(long))
})

function fixture(options = {}) {
  const calls = []
  const items = options.items ?? DEFAULT_ITEMS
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
    deps: {
      actions,
      context: { spaceId: 'space-test' },
      title: options.title ?? '春季通勤 · 爆款标题',
      running: options.running ?? false,
      getItems: options.throwGet ? () => { throw new Error('unavailable') } : () => items,
    },
  }
}

const LONG_TITLE = '题'.repeat(150)
const DEFAULT_ITEMS = [
  { id: 'item-1', text: LONG_TITLE, origin: 'ai' },
  { id: 'item-2', text: '第二条标题', origin: 'ai' },
  { id: 'manual-title-3', text: '通勤杯不洒，早八更从容', origin: 'manual' },
]

test('selected title phrase is handed off as one rewrite target without sending or changing local selection', async () => {
  const f = fixture()
  const outcome = await handoffTitlesTarget(
    f.deps, 'manual-title-3', '小红书', '  通勤杯不洒  ', 'selection',
  )
  assert.equal(outcome.ok, true)
  assert.equal(f.calls[0][0], 'bring')
  const handoff = f.calls[0][1]
  assert.equal(handoff.kind, 'no996-studio-handoff')
  assert.equal(handoff.pageId, 'titles')
  assert.equal(handoff.methodId, 'titles-targeted-selection')
  assert.equal(handoff.mode, 'rewrite')
  assert.equal(handoff.title, '春季通勤 · 爆款标题')
  assert.equal(handoff.spaceId, 'space-test')
  assert.equal(handoff.draftText, [
    '〔指哪改｜爆款标题 · 小红书｜第 3 条｜选段〕',
    '原文：通勤杯不洒',
    '请只修改这里：',
  ].join('\n'))
  assert.deepEqual(handoff.items, [{ id: 'manual-title-3', text: '第 3 条：通勤杯不洒' }])
  assert.deepEqual(handoff.selectedItemIds, ['manual-title-3'])
  assert.equal(handoff.targetItemId, 'manual-title-3')
  assert.deepEqual(f.calls.at(-1), [
    'notify',
    '已把这一条标题的修改位置带到原生对话，尚未发送；请补充要求后自行发送。',
    'success',
  ])
  assert.equal(f.calls.some(([kind]) => kind === 'unexpected-send'), false)
})

test('whole-title fallback bounds both draft and item text and uses a readable title fallback', async () => {
  const f = fixture({ title: '   ' })
  const raw = '题'.repeat(150)
  assert.equal((await handoffTitlesTarget(f.deps, 'item-1', '公众号', raw, 'whole')).ok, true)
  const handoff = f.calls[0][1]
  assert.equal(handoff.title, '爆款标题草稿')
  assert.match(handoff.draftText, /\n原文（节选）：题{120}…\n请只修改这里：$/)
  assert.equal([...handoff.items[0].text].length, 127)
  assert.equal(handoff.items[0].text, `第 1 条：${'题'.repeat(120)}…`)
})

test('running generation, missing host or invalid row refuses without calling handoff', async () => {
  const running = fixture({ running: true })
  const runningOutcome = await handoffTitlesTarget(running.deps, 'item-1', '小红书', '标题', 'whole')
  assert.equal(runningOutcome.ok, false)
  assert.match(runningOutcome.message, /正在生成标题/)
  assert.equal(running.calls.length, 0)

  const missing = fixture({ noActions: true })
  assert.match((await handoffTitlesTarget(missing.deps, 'item-1', '小红书', '标题', 'whole')).message, /未提供原生对话入口/)
  assert.equal(missing.calls.length, 0)

  const invalid = fixture()
  assert.match((await handoffTitlesTarget(invalid.deps, '  ', '小红书', '标题', 'whole')).message, /已失效或为空/)
  assert.match((await handoffTitlesTarget(invalid.deps, 'item-1', '小红书', '  ', 'whole')).message, /已失效或为空/)
  assert.equal(invalid.calls.length, 0)
})

test('host rejection or thrown handoff reports failure and never sends', async () => {
  for (const options of [{ bringResult: false }, { throwBring: true }]) {
    const f = fixture(options)
    const result = await handoffTitlesTarget(f.deps, 'item-1', '小红书', LONG_TITLE, 'whole')
    assert.equal(result.ok, false)
    assert.match(result.message, /本地草稿保持不变/)
    assert.deepEqual(f.calls.at(-1), [
      'notify',
      '未能把这一条标题的修改说明带入原生对话，本地草稿保持不变。',
      'info',
    ])
    assert.equal(f.calls.some(([kind]) => kind === 'unexpected-send'), false)
  }
})

test('latest title rows determine membership, canonical position and flattened whole-title checks', async () => {
  const f = fixture({
    items: [
      { id: 'fresh-other', text: '无关标题', origin: 'manual' },
      { id: 'fresh', text: '雨后春天，通勤也轻松', origin: 'manual' },
    ],
  })
  const outcome = await handoffTitlesTarget(f.deps, 'fresh', '公众号', '通勤也轻松', 'selection')
  assert.equal(outcome.ok, true)
  const handoff = f.calls[0][1]
  assert.equal(handoff.targetItemId, 'fresh')
  assert.ok(handoff.draftText.startsWith('〔指哪改｜爆款标题 · 公众号｜第 2 条｜选段〕\n原文：通勤也轻松\n'))
  assert.deepEqual(handoff.items, [{ id: 'fresh', text: '第 2 条：通勤也轻松' }])

  const multi = fixture({ items: [{ id: 'multi-line', text: '第一行\n第二行', origin: 'ai' }] })
  const whole = await handoffTitlesTarget(multi.deps, 'multi-line', '小红书', ' 第一行\r\n\r\n第二行 ', 'whole')
  assert.equal(whole.ok, true)
  const wholeHandoff = multi.calls[0][1]
  assert.ok(wholeHandoff.draftText.startsWith('〔指哪改｜爆款标题 · 小红书｜第 1 条｜整条〕\n原文：第一行 第二行\n'))
  assert.deepEqual(wholeHandoff.items, [{ id: 'multi-line', text: '第 1 条：第一行 第二行' }])
})

test('stale, missing, empty or malformed title targets fail closed without host calls or notifications', async () => {
  const cases = [
    {
      name: 'removed row', targetId: 'gone', excerpt: '通勤杯不洒', mode: 'selection',
      options: { items: [] }, message: /已失效或为空/,
    },
    {
      name: 'edited selection', targetId: 'manual-title-3', excerpt: '不再存在的短语', mode: 'selection',
      options: {}, message: /已变化/,
    },
    {
      name: 'whole text no longer equal', targetId: 'manual-title-3', excerpt: '旧版完整标题', mode: 'whole',
      options: {}, message: /已变化/,
    },
    {
      name: 'blank current row', targetId: 'blank', excerpt: '文字', mode: 'whole',
      options: { items: [{ id: 'blank', text: '  \n  ', origin: 'manual' }] }, message: /已失效或为空/,
    },
    {
      name: 'invalid mode', targetId: 'manual-title-3', excerpt: '通勤杯不洒', mode: 'range',
      options: {}, message: /未识别修改范围/,
    },
    {
      name: 'state getter unavailable', targetId: 'manual-title-3', excerpt: '通勤杯不洒', mode: 'selection',
      options: { throwGet: true }, message: /无法核对当前标题草稿/,
    },
  ]
  for (const entry of cases) {
    const f = fixture(entry.options)
    const outcome = await handoffTitlesTarget(f.deps, entry.targetId, '小红书', entry.excerpt, entry.mode)
    assert.equal(outcome.ok, false, entry.name)
    assert.match(outcome.message, entry.message, entry.name)
    assert.equal(f.calls.length, 0, `${entry.name} must not call host or notify`)
  }
})

test('wiring: title row prompts share one handoff lock, latest rows and disabled controls', () => {
  const entry = readSource('plugins/workbench-brand/src/client/studios/restored/titles.tsx')
  for (const marker of [
    'const [targetHandoffBusy, setTargetHandoffBusy] = useState(false)',
    'const handoffBusyRef = useRef(false)',
    'const itemsRef = useRef(items)',
    'itemsRef.current = items',
    'const runningNow = runStateRef.current === \'running\'',
    "if (handoffBusyRef.current || runningNow || handoffState === 'sending') {",
    'setTargetHandoffBusy(true)',
    'getItems: () => itemsRef.current',
    'if (mountedRef.current) setTargetHandoffBusy(false)',
    'handoffBusy={targetHandoffBusy}',
    "targetDisabled={runState === 'running' || targetHandoffBusy || handoffState === 'sending'}",
  ]) {
    assert.ok(entry.includes(marker), marker)
  }
  assert.equal((entry.match(/handoffBusyRef\.current = true/g) ?? []).length, 2, 'whole-draft and located handoff both acquire the lock')
  assert.equal((entry.match(/handoffBusyRef\.current = false/g) ?? []).length, 2, 'both paths release the lock in finally blocks')
  const form = readSource('plugins/workbench-brand/src/client/studios/restored/titles/components/TitlesForm.tsx')
  for (const marker of [
    'readonly handoffBusy?: boolean',
    '|| runState === \'running\' || props.handoffBusy}',
    ": props.handoffBusy ? '正在带入…' : '仅带到 AI 对话'",
  ]) {
    assert.ok(form.includes(marker), marker)
  }
  const orchestration = readSource('plugins/workbench-brand/src/client/studios/restored/titles/target-handoff.ts')
  assert.equal(/\b(setState|submitStudioAction|fetch|localStorage)\s*\(/.test(orchestration), false)
  assert.equal(/\bwindow\.|\bdocument\.|\bactions\?*\.send\s*\(/.test(orchestration), false)
  assert.ok(orchestration.includes('getItems()'))
  assert.ok(orchestration.includes("methodId: 'titles-targeted-selection'"))
  assert.ok(orchestration.includes("mode: 'rewrite'"))
})

function renderCard(props = {}) {
  const noop = () => {}
  return renderToStaticMarkup(React.createElement(cardModule.TitleCandidateCard, {
    uid: 'test-titles',
    item: { id: 'title-1', text: '通勤杯不洒，早八更从容', origin: 'ai' },
    index: 1,
    platform: '小红书',
    maxLength: 40,
    selected: false,
    editing: false,
    editingText: '',
    copied: false,
    onToggleSelect: noop,
    onStartEdit: noop,
    onEditingTextChange: noop,
    onCancelEdit: noop,
    onSaveEdit: noop,
    onRemoveItem: noop,
    onCopyItem: noop,
    ...props,
  }))
}

function targetButton(html) {
  return html.match(/<button[^>]*data-tl-action="target-pick"[^>]*>/)?.[0] ?? ''
}

test('SSR: title row preserves existing controls and exposes targeting only with a callback', () => {
  const plain = renderCard()
  assert.ok(plain.includes('通勤杯不洒，早八更从容'))
  assert.ok(plain.includes('AI 回填'))
  assert.ok(plain.includes('设为改写目标'))
  assert.ok(plain.includes('复制'))
  assert.ok(plain.includes('编辑'))
  assert.ok(plain.includes('删除'))
  assert.equal(plain.includes('data-tl-action="target-pick"'), false)
  assert.equal(plain.includes('data-tl-target-note'), false)

  const targetable = renderCard({ onTargetItem: async () => ({ ok: true, message: '已带到原生对话' }) })
  const button = targetButton(targetable)
  assert.ok(button.length > 0)
  assert.ok(targetable.includes('指哪改'))
  assert.equal(button.includes('disabled=""'), false)
  assert.ok(targetable.includes('设为改写目标'))
  assert.equal(targetable.includes('data-tl-target-note'), false)
})

test('SSR: selected/copied/manual states and disabled or editing targeting remain honest', () => {
  const states = renderCard({
    item: { id: 'manual-1', text: '手写标题', origin: 'manual' },
    selected: true,
    copied: true,
    onTargetItem: async () => ({ ok: true, message: 'never' }),
  })
  assert.ok(states.includes('手动草稿'))
  assert.ok(states.includes('已选为改写目标'))
  assert.ok(states.includes('已复制'))
  assert.ok(states.includes('aria-pressed="true"'))

  const disabled = renderCard({
    targetDisabled: true,
    onTargetItem: async () => ({ ok: true, message: 'never' }),
  })
  assert.ok(targetButton(disabled).includes('disabled=""'))

  const editing = renderCard({
    editing: true,
    editingText: '正在编辑的标题',
    onTargetItem: async () => ({ ok: true, message: 'never' }),
  })
  assert.equal(targetButton(editing), '')
  assert.ok(editing.includes('正在编辑的标题'))
  assert.ok(editing.includes('保存'))
  assert.ok(editing.includes('取消'))
})
