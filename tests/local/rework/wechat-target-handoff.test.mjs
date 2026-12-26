/**
 * WeChat located「指哪改」integration checks.
 *
 * Synthetic article state/actions only: no browser, DOM selection events,
 * network, model, storage or actual native-chat delivery is exercised.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { visualUiStub } from './visual-ui-stub.mjs'
import { handoffWechatTarget } from '../../../plugins/workbench-brand/src/client/studios/restored/wechat/target-handoff.ts'
import { splitBlocks } from '../../../plugins/workbench-brand/src/client/studios/restored/wechat/article.ts'
import {
  normalizeWechatBlockIds,
  withWechatContent,
} from '../../../plugins/workbench-brand/src/client/studios/restored/wechat/model.ts'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const require = createRequire(resolve(repoRoot, 'package.json'))
const read = (relative) => readFileSync(resolve(repoRoot, relative), 'utf8')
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

const CONTENT = [
  '# 一级标题',
  '第一段 **加粗重点** 与普通文字。',
  '- 列表一\n- 列表二',
  '> 引用一句话',
  '![茶具图](data:image/png;base64,AAAA)',
].join('\n\n')

function articleState(overrides = {}) {
  const content = overrides.content ?? CONTENT
  return {
    title: '第一杯春茶',
    topic: '春日好茶',
    content,
    blockIds: normalizeWechatBlockIds([], splitBlocks(content)),
    ...overrides,
  }
}

function fixture(options = {}) {
  const calls = []
  const state = options.state ?? articleState()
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
  const deps = {
    actions,
    context: { spaceId: 'space-test' },
    running: options.running ?? false,
    busy: options.busy ?? false,
    getState: options.throwGet ? () => { throw new Error('unavailable') } : () => state,
  }
  return { calls, state, deps }
}

test('selected title excerpt hands off rewrite intent with canonical label and no article mutation', async () => {
  const f = fixture()
  const before = JSON.stringify(f.state)
  const outcome = await handoffWechatTarget(f.deps, {
    id: 'title', label: '伪造的位置标签', text: '  春茶  ',
  })
  assert.equal(outcome.ok, true)
  assert.equal(f.calls[0][0], 'bring')
  const handoff = f.calls[0][1]
  assert.equal(handoff.kind, 'no996-studio-handoff')
  assert.equal(handoff.pageId, 'wechat-article')
  assert.equal(handoff.methodId, 'targeted-selection')
  assert.equal(handoff.mode, 'rewrite')
  assert.equal(handoff.title, '第一杯春茶')
  assert.equal(handoff.spaceId, 'space-test')
  assert.equal(handoff.draftText, '〔指哪改｜公众号 · 第一杯春茶｜标题〕\n位置内容：春茶\n请只修改这里：')
  assert.deepEqual(handoff.items, [{ id: 'title', text: '春茶' }])
  assert.deepEqual(handoff.selectedItemIds, ['title'])
  assert.equal(handoff.targetItemId, 'title')
  assert.deepEqual(f.calls.at(-1), [
    'notify',
    '已带到原生对话（放入输入框或复制到剪贴板），尚未发送；请核对并补一句修改要求后由你发送。',
    'success',
  ])
  assert.equal(JSON.stringify(f.state), before)
  assert.equal(f.calls.some(([kind]) => kind === 'unexpected-send'), false)
})

test('rich, list and quote selections validate against visible text while labels come from current blocks', async () => {
  for (const [target, blockIndex, expectedLabel, expectedExcerpt] of [
    [{ id: 'content:1', label: '假标签', text: '加粗重点 与普通文字' }, 1, '正文第 2 段', '加粗重点 与普通文字'],
    [{ id: 'content:2', label: '', text: '列表一 列表二' }, 2, '正文第 3 段', '列表一 列表二'],
    [{ id: 'content:3', label: '伪造', text: '引用一句话' }, 3, '正文第 4 段', '引用一句话'],
  ]) {
    const f = fixture()
    const outcome = await handoffWechatTarget(f.deps, target)
    assert.equal(outcome.ok, true, target.id)
    const handoff = f.calls[0][1]
    // Legacy numeric targets still resolve by index, but the handoff carries
    // the stable block ID so later reordering cannot retarget it.
    const expectedId = `content:${f.state.blockIds[blockIndex]}`
    assert.equal(handoff.targetItemId, expectedId)
    assert.ok(handoff.draftText.startsWith(`〔指哪改｜公众号 · 第一杯春茶｜${expectedLabel}〕\n位置内容：${expectedExcerpt}\n`))
    assert.deepEqual(handoff.items, [{ id: expectedId, text: expectedExcerpt }])
  }
})

test('whole raw markdown clicks remain valid and long picks are bounded in draft and item', async () => {
  const raw = '第一段 **加粗重点** 与普通文字。'
  const whole = fixture()
  const wholeOutcome = await handoffWechatTarget(whole.deps, { id: 'content:1', label: '正文第 2 段', text: raw })
  assert.equal(wholeOutcome.ok, true)
  assert.equal(whole.calls[0][1].draftText, [
    '〔指哪改｜公众号 · 第一杯春茶｜正文第 2 段〕',
    `位置内容：${raw}`,
    '请只修改这里：',
  ].join('\n'))

  const longText = `${'甲'.repeat(180)}结尾`
  const long = fixture({ state: articleState({ content: `标题\n\n${longText}` }) })
  const longOutcome = await handoffWechatTarget(long.deps, { id: 'content:1', label: '正文第 2 段', text: longText })
  assert.equal(longOutcome.ok, true)
  const handoff = long.calls[0][1]
  assert.equal([...handoff.items[0].text].length, 120)
  assert.equal(handoff.items[0].text.includes('结尾'), false)
  assert.equal(handoff.draftText.includes('结尾'), false)
  assert.equal(handoff.draftText.length < 300, true)
})

test('image targets derive readable labels and excerpts from current alt text, including empty alt', async () => {
  const first = fixture()
  const firstOutcome = await handoffWechatTarget(first.deps, { id: 'image:4', label: '假标签', text: '茶具图' })
  assert.equal(firstOutcome.ok, true)
  const firstHandoff = first.calls[0][1]
  const firstId = `image:${first.state.blockIds[4]}`
  assert.equal(firstHandoff.targetItemId, firstId)
  assert.deepEqual(firstHandoff.items, [{ id: firstId, text: '茶具图' }])
  assert.equal(firstHandoff.draftText, '〔指哪改｜公众号 · 第一杯春茶｜配图 1「茶具图」〕\n位置内容：茶具图\n请只修改这里：')

  const state = articleState({
    title: '', topic: '',
    content: '开头段落\n\n![](data:image/png;base64,AAAA)\n\n![第二张](data:image/png;base64,BBBB)',
  })
  const emptyAlt = fixture({ state })
  const emptyOutcome = await handoffWechatTarget(emptyAlt.deps, { id: 'image:1', label: '随便', text: '  ' })
  assert.equal(emptyOutcome.ok, true)
  const emptyHandoff = emptyAlt.calls[0][1]
  assert.equal(emptyHandoff.title, '公众号快捷创作草稿')
  assert.equal(emptyHandoff.draftText, '〔指哪改｜公众号 · 未命名作品｜配图 1〕\n请只修改这里：')
  assert.deepEqual(emptyHandoff.items, [{ id: `image:${emptyAlt.state.blockIds[1]}`, text: '配图 1' }])

  const second = fixture({ state })
  const secondOutcome = await handoffWechatTarget(second.deps, { id: 'image:2', label: '', text: '第二张' })
  assert.equal(secondOutcome.ok, true)
  assert.ok(second.calls[0][1].draftText.startsWith('〔指哪改｜公众号 · 未命名作品｜配图 2「第二张」〕\n'))
})

test('stable block IDs follow reordered blocks and block stale identities safely', async () => {
  const state = articleState({ content: ['甲段', '乙段', '丙段'].join('\n\n') })
  const [idA, idB, idC] = state.blockIds

  // Reordering keeps each ID attached to its text, so the handoff lands on the
  // moved block and never on whichever block now occupies the old index.
  const reordered = withWechatContent(state, ['丙段', '乙段', '甲段'].join('\n\n'))
  assert.deepEqual(reordered.blockIds, [idC, idB, idA])
  const moved = fixture({ state: reordered })
  const movedOutcome = await handoffWechatTarget(moved.deps, {
    id: `content:${idB}`, label: '旧标签', text: '乙段',
  })
  assert.equal(movedOutcome.ok, true)
  const movedHandoff = moved.calls[0][1]
  assert.equal(movedHandoff.targetItemId, `content:${idB}`)
  assert.match(movedHandoff.draftText, /正文第 2 段/)
  assert.ok(movedHandoff.draftText.includes('位置内容：乙段'))

  // Editing in place keeps the block ID, but an excerpt that no longer exists
  // still refuses the stale handoff; the fresh text at the same ID succeeds.
  const edited = withWechatContent(state, ['甲段', '第二段已重写', '丙段'].join('\n\n'))
  assert.deepEqual(edited.blockIds, [idA, idB, idC])
  const stale = fixture({ state: edited })
  const staleOutcome = await handoffWechatTarget(stale.deps, {
    id: `content:${idB}`, label: '正文第 2 段', text: '乙段',
  })
  assert.equal(staleOutcome.ok, false)
  const fresh = fixture({ state: edited })
  const freshOutcome = await handoffWechatTarget(fresh.deps, {
    id: `content:${idB}`, label: '', text: '第二段已重写',
  })
  assert.equal(freshOutcome.ok, true)

  // Deleting the block kills its ID; a newly inserted first block gets a new
  // ID while the surviving blocks keep theirs.
  const removed = withWechatContent(state, ['甲段', '丙段'].join('\n\n'))
  assert.deepEqual(removed.blockIds, [idA, idC])
  const gone = fixture({ state: removed })
  const goneOutcome = await handoffWechatTarget(gone.deps, {
    id: `content:${idB}`, label: '正文第 2 段', text: '乙段',
  })
  assert.equal(goneOutcome.ok, false)
  const inserted = withWechatContent(state, ['新段', '甲段', '乙段', '丙段'].join('\n\n'))
  assert.notEqual(inserted.blockIds[0], idA)
  assert.deepEqual(inserted.blockIds.slice(1), [idA, idB, idC])
})

test('stale, malformed and mismatched targets fail before handoff with one warning', async () => {
  const cases = [
    ['old title', { id: 'title', label: '标题', text: '第一杯春茶' }, { state: articleState({ title: '完全不同的标题' }) }],
    ['changed paragraph', { id: 'content:1', label: '正文第 2 段', text: '加粗重点' }, { state: articleState({ content: '# 标题\n\n内容已经重写。' }) }],
    ['missing block', { id: 'content:99', label: 'x', text: '文字' }, {}],
    ['negative index', { id: 'content:-1', label: 'x', text: '文字' }, {}],
    ['non numeric index', { id: 'content:x', label: 'x', text: '文字' }, {}],
    ['unknown id', { id: 'draft:1', label: 'x', text: '文字' }, {}],
    ['image block used as text', { id: 'content:4', label: 'x', text: '茶具图' }, {}],
    ['paragraph used as image', { id: 'image:1', label: 'x', text: '加粗重点' }, {}],
    ['changed image alt', { id: 'image:4', label: '配图 1', text: '别的图' }, {}],
    ['blank title pick', { id: 'title', label: '标题', text: ' \n ' }, {}],
    ['blank block pick', { id: 'content:1', label: 'x', text: '\t' }, {}],
    ['decorative rule has no selectable text', { id: 'content:1', label: 'x', text: '---' }, { state: articleState({ content: '正文\n\n---' }) }],
  ]
  for (const [name, target, options] of cases) {
    const f = fixture(options)
    const outcome = await handoffWechatTarget(f.deps, target)
    assert.equal(outcome.ok, false, name)
    assert.equal(f.calls.some(([kind]) => kind === 'bring'), false, name)
    assert.equal(f.calls.some(([kind]) => kind === 'unexpected-send'), false, name)
    const notes = f.calls.filter(([kind]) => kind === 'notify')
    assert.equal(notes.length, 1, `${name} should report one honest warning`)
    assert.equal(notes[0][2], 'info', `${name}: warning is normalized for the host notification`)
    assert.match(notes[0][1], /原稿保持不变/, name)
  }
})

test('running, busy, unavailable host/state and host failure refuse without sending or clearing draft', async () => {
  for (const [name, options, expectedNotes] of [
    ['running', { running: true }, 1],
    ['busy', { busy: true }, 0],
    ['missing host', { noActions: true }, 0],
    ['unreadable state', { throwGet: true }, 1],
    ['host refusal', { bringResult: false }, 1],
    ['host throws', { throwBring: true }, 1],
  ]) {
    const f = fixture(options)
    const before = JSON.stringify(f.state)
    const outcome = await handoffWechatTarget(f.deps, { id: 'content:1', label: '正文第 2 段', text: '加粗重点' })
    assert.equal(outcome.ok, false, name)
    assert.equal(JSON.stringify(f.state), before, name)
    assert.equal(f.calls.some(([kind]) => kind === 'unexpected-send'), false, name)
    const notes = f.calls.filter(([kind]) => kind === 'notify')
    assert.equal(notes.length, expectedNotes, name)
    if (expectedNotes > 0) assert.equal(notes.at(-1)[2], 'info', name)
    if (options.bringResult === false || options.throwBring) {
      assert.equal(f.calls.some(([kind]) => kind === 'bring'), true, name)
      assert.match(notes.at(-1)[1], /未能把选区带到原生对话，原稿保持不变/)
    } else {
      assert.equal(f.calls.some(([kind]) => kind === 'bring'), false, name)
    }
  }
})

const previewModule = await loadTsx('plugins/workbench-brand/src/client/studios/restored/wechat/components/WechatPreviewPanel.tsx')

function renderPreview(overrides = {}) {
  const noop = () => {}
  return renderToStaticMarkup(React.createElement(previewModule.WechatPreviewPanel, {
    uid: 'wx-test',
    title: '第一杯春茶',
    content: '第一段正文。',
    articleTemplate: 'clean',
    themeKey: 'green',
    displayTitle: '第一杯春茶',
    previewEditing: false,
    selectedImage: null,
    persistNote: '',
    images: [],
    previewRef: { current: null },
    onToggleEditing: noop,
    onTitleChange: noop,
    onContentChange: noop,
    onInsertHeading: noop,
    onSelectTheme: noop,
    onSelectImage: noop,
    onImageFiles: noop,
    onMoveSelectedImage: noop,
    onRemoveSelectedImage: noop,
    onCopyMarkdown: noop,
    onCopyPlain: noop,
    onCopyWechat: noop,
    ...overrides,
  }))
}

test('SSR: preview keeps original controls and disables targeting while running or handing off', () => {
  const plain = renderPreview()
  assert.ok(plain.includes('第一杯春茶'))
  assert.ok(plain.includes('第一段正文。'))
  assert.ok(plain.includes('复制 Markdown'))
  assert.equal(plain.includes('data-studio-action="target-pick"'), false)

  const onTargetPick = () => {}
  const enabled = renderPreview({ onTargetPick })
  const enabledButton = enabled.match(/<button\b[^>]*data-studio-action="target-pick"[^>]*>/)?.[0] ?? ''
  assert.ok(enabledButton.length > 0)
  assert.equal(enabledButton.includes('disabled=""'), false)
  assert.equal(enabled.includes('data-studio-target="title"'), false, 'targets only appear after entering targeting mode')

  for (const overrides of [
    { targetDisabled: true },
    { previewEditing: true },
    { previewEditing: true, targetDisabled: true },
  ]) {
    const html = renderPreview({ onTargetPick, ...overrides })
    const button = html.match(/<button\b[^>]*data-studio-action="target-pick"[^>]*>/)?.[0] ?? ''
    assert.ok(button.includes('disabled=""'), JSON.stringify(overrides))
    assert.ok(html.includes('复制 Markdown'))
  }
})

test('wiring: main entry guards re-entry and routes usable targets through verified rewrite handoff', () => {
  const entry = read('plugins/workbench-brand/src/client/studios/restored/wechat-article.tsx')
  for (const marker of [
    "import { handoffWechatTarget } from './wechat/target-handoff.ts'",
    'const handoffBusyRef = useRef(false)',
    "const running = runStateRef.current === 'running'",
    "const sharedSending = handoffState === 'sending'",
    'if (handoffBusyRef.current || running || sharedSending) return',
    '|| handoffBusyRef.current',
    'const outcome = await handoffWechatTarget({',
    'busy: sharedSending',
    'getState: () => stateRef.current',
    "setHandoffState(outcome.ok ? 'done' : 'error')",
    'if (!aliveRef.current) return',
    'handoffBusyRef.current = true',
    'handoffBusyRef.current = false',
    "targetDisabled={runState === 'running' || handoffState === 'sending'}",
  ]) {
    assert.ok(entry.includes(marker), marker)
  }
  const preview = read('plugins/workbench-brand/src/client/studios/restored/wechat/components/WechatPreviewPanel.tsx')
  for (const marker of [
    'readonly targetDisabled?: boolean',
    'if (!targeting || !props.onTargetPick || targetUnavailable) return {}',
    'disabled={targetUnavailable ? !targeting : previewEditing && !targeting}',
  ]) {
    assert.ok(preview.includes(marker), marker)
  }
  const orchestration = read('plugins/workbench-brand/src/client/studios/restored/wechat/target-handoff.ts')
  assert.equal(/\b(setState|setHandoffState|submitStudioAction|fetch|localStorage)\s*\(/.test(orchestration), false)
  assert.equal(/\bwindow\.|\bdocument\.|\bactions\?*\.send\s*\(/.test(orchestration), false)
  assert.ok(orchestration.includes("methodId: 'targeted-selection'"))
  assert.ok(orchestration.includes("mode: 'rewrite'"))
})
