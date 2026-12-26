/**
 * Copy studio result targeting: pure draft/orchestration and SSR contract.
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
  buildCopyTargetDraftText,
  normalizeCopyTargetExcerpt,
  normalizeCopyTargetSource,
} from '../../../plugins/workbench-brand/src/client/studios/restored/copy/target-draft.ts'
import { handoffCopyTarget } from '../../../plugins/workbench-brand/src/client/studios/restored/copy/target-handoff.ts'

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

const paneModule = await loadTsx('plugins/workbench-brand/src/client/studios/restored/copy/components/CopyTargetOutputPane.tsx')

test('copy excerpt normalization bounds by code point and preserves paragraph breaks', () => {
  assert.deepEqual(normalizeCopyTargetExcerpt(' 第一段\r\n\r\n\r\n第二段 \n'), {
    text: '第一段\n\n第二段',
    truncated: false,
  })
  assert.deepEqual(normalizeCopyTargetExcerpt('\u0000甲'.repeat(320)), {
    text: '甲'.repeat(320),
    truncated: false,
  })
  const emoji = normalizeCopyTargetExcerpt('😀'.repeat(325))
  assert.equal(emoji.truncated, true)
  assert.equal([...emoji.text].length, 321)
  assert.equal(emoji.text.includes('\uFFFD'), false)
  assert.equal(emoji.text, `${'😀'.repeat(320)}…`)
  assert.deepEqual(normalizeCopyTargetExcerpt(undefined), { text: '', truncated: false })
  assert.equal(normalizeCopyTargetSource(' 甲。\r\n\r\n\r\n乙。 \n'), '甲。\n\n乙。')
  assert.equal(normalizeCopyTargetSource(null), '')
})

test('copy draft labels selection versus whole output without upload, save or send claims', () => {
  assert.equal(buildCopyTargetDraftText({
    platformLabel: '公众号',
    styleLabel: '真诚种草',
    excerpt: '  第二句卖点。  ',
    mode: 'selection',
  }), [
    '〔指哪改｜爆款文案 · 公众号｜真诚种草｜选段〕',
    '原文：第二句卖点。',
    '请只修改这里：',
  ].join('\n'))
  assert.equal(buildCopyTargetDraftText({
    platformLabel: '小红书',
    styleLabel: '犀利点评',
    excerpt: '第一句。\n\n第二句。',
    mode: 'whole',
  }), [
    '〔指哪改｜爆款文案 · 小红书｜犀利点评｜整版〕',
    '原文：第一句。\n\n第二句。',
    '请只修改这里：',
  ].join('\n'))
  const long = buildCopyTargetDraftText({
    platformLabel: '   ',
    styleLabel: '\n',
    excerpt: '文'.repeat(400),
    mode: 'whole',
  })
  assert.match(long, /^〔指哪改｜爆款文案 · 文案平台｜当前风格｜整版〕\n原文（节选）：文{320}…\n请只修改这里：$/)
  assert.ok(!/已上传|已发送|截图已|已保存/.test(long))
})

const DEFAULT_OUTPUT = '第一句。只改这一句。\n\n第二句结尾。'

function fixture(options = {}) {
  const calls = []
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
      title: options.title ?? '爆款文案 · 春茶',
      running: options.running ?? false,
      getOutput: options.throwGet
        ? () => { throw new Error('unavailable') }
        : () => options.output ?? DEFAULT_OUTPUT,
    },
  }
}

test('selected copy excerpt is handed off as rewrite intent for the copy page only', async () => {
  const f = fixture()
  const outcome = await handoffCopyTarget(f.deps, '公众号', '真诚种草', '  只改这一句  ', 'selection')
  assert.equal(outcome.ok, true)
  assert.equal(f.calls[0][0], 'bring')
  const handoff = f.calls[0][1]
  assert.equal(handoff.kind, 'no996-studio-handoff')
  assert.equal(handoff.pageId, 'copy')
  assert.equal(handoff.methodId, 'copy-targeted-selection')
  assert.equal(handoff.mode, 'rewrite')
  assert.equal(handoff.title, '爆款文案 · 春茶')
  assert.equal(handoff.spaceId, 'space-test')
  assert.equal(handoff.draftText, [
    '〔指哪改｜爆款文案 · 公众号｜真诚种草｜选段〕',
    '原文：只改这一句',
    '请只修改这里：',
  ].join('\n'))
  assert.deepEqual(handoff.items, [{ id: 'copy-output', text: '只改这一句' }])
  assert.deepEqual(handoff.selectedItemIds, ['copy-output'])
  assert.equal(handoff.targetItemId, 'copy-output')
  assert.deepEqual(f.calls.at(-1), [
    'notify',
    '已把文案修改位置带到原生对话，尚未发送；请补充要求后自行发送。',
    'success',
  ])
  assert.equal(f.calls.some(([kind]) => kind === 'unexpected-send'), false)
})

test('whole copy output is bounded in both draft and handoff item and falls back title', async () => {
  const long = `${'卖点'.repeat(250)}\n结尾`
  const f = fixture({ title: '  ', output: long })
  const outcome = await handoffCopyTarget(f.deps, '小红书', '犀利点评', long, 'whole')
  assert.equal(outcome.ok, true)
  const handoff = f.calls[0][1]
  assert.equal(handoff.title, '爆款文案草稿')
  assert.match(handoff.draftText, /^〔指哪改｜爆款文案 · 小红书｜犀利点评｜整版〕\n原文（节选）：卖点/)
  assert.ok(handoff.draftText.length < 420)
  assert.ok(handoff.draftText.endsWith('…\n请只修改这里：'))
  assert.ok(handoff.items[0].text.length <= 321)
  assert.equal(handoff.items[0].text.includes('结尾'), false)
})

test('running generation, no host and empty output refuse without calling handoff', async () => {
  const running = fixture({ running: true })
  assert.equal((await handoffCopyTarget(running.deps, '公众号', '真诚种草', '文案', 'whole')).ok, false)
  assert.match((await handoffCopyTarget(running.deps, '公众号', '真诚种草', '文案', 'whole')).message, /正在生成文案/)
  assert.equal(running.calls.length, 0)

  const missing = fixture({ noActions: true })
  assert.match((await handoffCopyTarget(missing.deps, '公众号', '真诚种草', '文案', 'whole')).message, /未提供原生对话入口/)
  assert.equal(missing.calls.length, 0)

  const blank = fixture()
  assert.match((await handoffCopyTarget(blank.deps, '公众号', '真诚种草', ' \n ', 'whole')).message, /没有可带入/)
  assert.equal(blank.calls.length, 0)
})

test('host rejection or thrown handoff reports failure without any send call', async () => {
  for (const options of [{ bringResult: false }, { throwBring: true }]) {
    const f = fixture(options)
    const outcome = await handoffCopyTarget(f.deps, '公众号', '真诚种草', '第二句', 'selection')
    assert.equal(outcome.ok, false)
    assert.match(outcome.message, /当前文案和历史保持不变/)
    assert.deepEqual(f.calls.at(-1), [
      'notify',
      '未能把文案修改说明带入原生对话，当前文案和历史保持不变。',
      'info',
    ])
    assert.equal(f.calls.some(([kind]) => kind === 'unexpected-send'), false)
  }
})

test('latest copy output determines membership and flattening while preserving safe paragraph breaks', async () => {
  const selected = fixture({ output: '新版开头。\n\n要改这句，保留。' })
  const selection = await handoffCopyTarget(
    selected.deps, '公众号', '真诚种草', '  要改这句  ', 'selection',
  )
  assert.equal(selection.ok, true)
  const handoff = selected.calls[0][1]
  assert.ok(handoff.draftText.startsWith('〔指哪改｜爆款文案 · 公众号｜真诚种草｜选段〕\n原文：要改这句\n'))
  assert.deepEqual(handoff.items, [{ id: 'copy-output', text: '要改这句' }])

  const paragraphs = fixture({ output: '第一段。\r\n\r\n\r\n第二段。   \r\n' })
  const whole = await handoffCopyTarget(
    paragraphs.deps, '小红书', '犀利点评', ' 第一段。\r\n\r\n\r\n第二段。 ', 'whole',
  )
  assert.equal(whole.ok, true)
  const wholeHandoff = paragraphs.calls[0][1]
  assert.equal(wholeHandoff.draftText, [
    '〔指哪改｜爆款文案 · 小红书｜犀利点评｜整版〕',
    '原文：第一段。\n\n第二段。',
    '请只修改这里：',
  ].join('\n'))
  assert.deepEqual(wholeHandoff.items, [{ id: 'copy-output', text: '第一段。\n\n第二段。' }])
})

test('stale, empty, unreadable or malformed copy targets fail before host calls and notifications', async () => {
  const cases = [
    {
      name: 'edited selection', target: '只改这一句', mode: 'selection',
      options: { output: '已经换成全新内容。' }, message: /已变化/,
    },
    {
      name: 'old whole output', target: '旧版全文。', mode: 'whole',
      options: { output: '新版全文。' }, message: /已变化/,
    },
    {
      name: 'state getter throws', target: '只改这一句', mode: 'selection',
      options: { throwGet: true }, message: /无法核对当前文案/,
    },
    {
      name: 'non-string output', target: '只改这一句', mode: 'selection',
      options: { output: 123 }, message: /无法核对当前文案/,
    },
    {
      name: 'invalid mode', target: '只改这一句', mode: 'range',
      options: {}, message: /未识别修改范围/,
    },
    {
      name: 'blank current output', target: '文案', mode: 'selection',
      options: { output: ' \n ' }, message: /没有可带入/,
    },
  ]
  for (const entry of cases) {
    const f = fixture(entry.options)
    const outcome = await handoffCopyTarget(f.deps, '公众号', '真诚种草', entry.target, entry.mode)
    assert.equal(outcome.ok, false, entry.name)
    assert.match(outcome.message, entry.message, entry.name)
    assert.equal(f.calls.length, 0, `${entry.name} must not call host or notify`)
  }
})

function renderPane(props = {}) {
  return renderToStaticMarkup(React.createElement(paneModule.CopyTargetOutputPane, {
    output: '第一句。第二句卖点。',
    running: false,
    runState: 'done',
    runMessage: '',
    platformLabel: '公众号',
    styleLabel: '真诚种草',
    onCopyNotice: () => {},
    ...props,
  }))
}

test('SSR: copy pane preserves output/copy and adds targeting only when host callback exists', () => {
  const plain = renderPane()
  assert.match(plain, /<pre[^>]*class="rv-outputPre"[^>]*>第一句。第二句卖点。<\/pre>/)
  assert.ok(plain.includes('data-copy-action="copy-output"'))
  assert.equal(plain.includes('data-copy-action="target-pick"'), false)
  assert.equal(plain.includes('data-copy-target-note'), false)

  const targetable = renderPane({ onTarget: async () => ({ ok: true, message: '已带到对话' }) })
  assert.match(targetable, /<button[^>]*data-copy-action="target-pick"[^>]*>/)
  assert.ok(targetable.includes('指哪改'))
  assert.ok(targetable.includes('data-copy-action="copy-output"'))
  assert.equal(targetable.includes('data-copy-target-note'), false, 'no note appears before a real result')
})

test('SSR: running or empty output hides targeting; pending state and pills remain honest', () => {
  const running = renderPane({ running: true, onTarget: async () => ({ ok: true, message: 'never' }) })
  assert.ok(running.includes('正在生成文案…'))
  const runningTarget = running.match(/<button[^>]*data-copy-action="target-pick"[^>]*>/)?.[0] ?? ''
  assert.ok(runningTarget.includes('disabled=""'))
  assert.ok(running.includes('data-copy-action="copy-output"'))
  assert.equal(running.includes('rv-outputPre'), false)

  const pending = renderPane({ output: '', runState: 'pending', runMessage: '等待官方回填', onTarget: async () => ({ ok: true, message: 'never' }) })
  assert.ok(pending.includes('等待官方回填'))
  assert.equal(pending.includes('data-copy-action="target-pick"'), false)
  assert.equal(pending.includes('rv-outputPre'), false)

  const idle = renderPane({ output: '', runState: 'idle', onTarget: async () => ({ ok: true, message: 'never' }) })
  assert.ok(idle.includes('准备就绪'))
  assert.ok(idle.includes('公众号'))
  assert.ok(idle.includes('真诚种草'))
  assert.equal(idle.includes('data-copy-action='), false)

  const escaped = renderPane({ output: '<script>alert(1)</script>', onTarget: async () => ({ ok: true, message: 'never' }) })
  assert.ok(escaped.includes('&lt;script&gt;alert(1)&lt;/script&gt;'))
  assert.equal(escaped.includes('<script>alert(1)</script>'), false)
})

test('SSR: copy pane disables targeting while another handoff is in flight and keeps output/copy', () => {
  const html = renderPane({
    targetDisabled: true,
    onTarget: async () => ({ ok: true, message: 'never before handoff completes' }),
  })
  const button = html.match(/<button\b[^>]*data-copy-action="target-pick"[^>]*>/)?.[0] ?? ''
  assert.ok(button.includes('disabled=""'))
  assert.match(html, /<pre[^>]*class="rv-outputPre"[^>]*>第一句。第二句卖点。<\/pre>/)
  assert.ok(html.includes('data-copy-action="copy-output"'))
  assert.equal(html.includes('data-copy-target-note'), false)
})

test('wiring: copy output prompts share one handoff lock, latest output read and disabled controls', () => {
  const entry = readSource('plugins/workbench-brand/src/client/studios/restored/copy-studio.tsx')
  for (const marker of [
    'const [targetHandoffBusy, setTargetHandoffBusy] = useState(false)',
    'const handoffBusyRef = useRef(false)',
    'const outputRef = useRef(output)',
    'outputRef.current = output',
    "const runningNow = runStateRef.current === 'running'",
    "if (handoffBusyRef.current || runningNow || handoffState === 'sending') {",
    'setTargetHandoffBusy(true)',
    'getOutput: () => outputRef.current',
    'if (mountedRef.current) setTargetHandoffBusy(false)',
    'disabled={!promptPreview.trim() || handoffState === \'sending\' || running || targetHandoffBusy}',
    'targetDisabled={targetHandoffBusy || handoffState === \'sending\'}',
  ]) {
    assert.ok(entry.includes(marker), marker)
  }
  assert.equal((entry.match(/handoffBusyRef\.current = true/g) ?? []).length, 2, 'whole-draft and located paths both acquire the lock')
  assert.equal((entry.match(/handoffBusyRef\.current = false/g) ?? []).length, 2, 'both paths release the lock in finally blocks')
  const pane = readSource('plugins/workbench-brand/src/client/studios/restored/copy/components/CopyTargetOutputPane.tsx')
  for (const marker of [
    'readonly targetDisabled?: boolean',
    'if (!onTarget || running || targetDisabled || targeting || !output.trim()) return',
    'disabled={running || Boolean(targetDisabled) || targeting || !output.trim()}',
  ]) {
    assert.ok(pane.includes(marker), marker)
  }
  const orchestration = readSource('plugins/workbench-brand/src/client/studios/restored/copy/target-handoff.ts')
  assert.equal(/\b(setState|setOutput|submitStudioAction|fetch|localStorage)\s*\(/.test(orchestration), false)
  assert.equal(/\bwindow\.|\bdocument\.|\bactions\?*\.send\s*\(/.test(orchestration), false)
  assert.ok(orchestration.includes('getOutput()'))
  assert.ok(orchestration.includes("methodId: 'copy-targeted-selection'"))
  assert.ok(orchestration.includes("mode: 'rewrite'"))
})
