/**
 * Xiaohongshu preview title/body/caption「指哪改」.
 *
 * Pure normalization, draft boundaries, handoff orchestration and SSR with
 * synthetic state/actions only. No browser, network, model, image action or
 * persistence is invoked.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { visualUiStub } from './visual-ui-stub.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const require = createRequire(resolve(repoRoot, 'package.json'))
const read = (relative) => readFileSync(resolve(repoRoot, relative), 'utf8')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const XHS = 'plugins/workbench-brand/src/client/studios/restored/xiaohongshu'

async function loadTs(relative) {
  const result = await build({
    entryPoints: [resolve(repoRoot, relative)],
    bundle: true, write: false, format: 'cjs', platform: 'node', target: 'node20',
    jsx: 'automatic', loader: { '.css': 'text' },
    external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/server'],
    plugins: [visualUiStub()],
    define: { 'process.env.NODE_ENV': '"production"' },
    logLevel: 'silent',
  })
  const module = { exports: {} }
  new Function('require', 'module', 'exports', result.outputFiles[0].text)(require, module, module.exports)
  return module.exports
}

const draft = await loadTs(`${XHS}/text-target-draft.ts`)
const handoff = await loadTs(`${XHS}/text-target-handoff.ts`)
const paneModule = await loadTs(`${XHS}/components/XhsPreviewPane.tsx`)
const suggestionsModule = await loadTs(`${XHS}/components/XhsSuggestions.tsx`)
const pagesModule = await loadTs(`${XHS}/pages.ts`)
const modelModule = await loadTs(`${XHS}/model.ts`)

const TITLE = '春茶上新'
const CONTENT = '第一段正文\n\n第二段正文'
const CAPTION = '春茶封面短句'
const VERIFIED_ATTACHMENT = `sha256:${'a'.repeat(64)}`

function stateOf(stateOverrides = {}, pageOverrides = {}) {
  const page = {
    caption: CAPTION, role: 'cover', status: 'done', error: '', dirty: false,
    attachmentId: VERIFIED_ATTACHMENT, sessionId: 'session-test-page-1', mediaType: 'image/png',
    bytes: 1024, width: 900, height: 1200, ...pageOverrides,
  }
  const raw = {
    ...modelModule.createInitialXhsState(),
    title: TITLE,
    topic: '春季通勤',
    content: CONTENT,
    pages: [page],
    ...stateOverrides,
  }
  return pagesModule.normalizeXhsExtendedState(raw)
}

function fixture(stateOverrides = {}, depOverrides = {}) {
  const calls = { handoffs: [], notifications: [] }
  let actions = {
    bringToConversation: async (payload) => { calls.handoffs.push(payload); return true },
    notify: (message, tone) => { calls.notifications.push([message, tone]) },
  }
  if ('actions' in depOverrides) {
    actions = depOverrides.actions
    delete depOverrides.actions
  }
  const state = stateOf(stateOverrides)
  return {
    calls,
    state,
    deps: {
      actions,
      context: { projectId: 'project-xhs', spaceId: 'space-xhs' },
      getState: () => state,
      running: false,
      ...depOverrides,
    },
  }
}

test('xiaohongshu text target normalization preserves paragraphs, strips NUL and rejects non-strings', () => {
  assert.equal(
    draft.normalizeXhsTextTargetValue('\u0000 第一段  \r\n\r\n\r\n第二段\t \r\n '),
    '第一段\n\n第二段',
  )
  assert.equal(draft.normalizeXhsTextTargetValue(null), '')
  assert.equal(draft.normalizeXhsTextTargetValue(7), '')
  assert.deepEqual(
    draft.normalizeXhsTextTargetExcerpt('第一段\n\n第二段'),
    { text: '第一段\n\n第二段', truncated: false },
  )
})

test('xiaohongshu text excerpt bounds by Unicode code point and marks truncation', () => {
  const prefix = '📝'.repeat(4)
  const raw = `${prefix}${'字'.repeat(draft.XHS_TEXT_TARGET_EXCERPT_MAX)}`
  const out = draft.normalizeXhsTextTargetExcerpt(raw)
  assert.equal(out.truncated, true)
  assert.equal([...out.text].length, draft.XHS_TEXT_TARGET_EXCERPT_MAX + 1)
  assert.ok(out.text.startsWith('📝'))
  assert.ok(out.text.includes('字'))
  assert.ok(out.text.endsWith('…'))
  assert.equal(out.text.includes('\uFFFD'), false)
})

test('xiaohongshu text selection reader accepts only valid forward offsets', () => {
  const readSel = draft.readXhsTextTargetSelection
  assert.equal(readSel('春茶上新', 0, 2), '春茶')
  assert.equal(readSel('  春茶  ', 0, 6), '春茶')
  assert.equal(readSel('春茶上新', 3, 1), '')
  assert.equal(readSel('春茶上新', -1, 2), '')
  assert.equal(readSel('春茶上新', 0, 9), '')
  assert.equal(readSel('春茶上新', 0, 0), '')
  assert.equal(readSel('春茶上新', 1.5, 3), '')
  assert.equal(readSel(null, 0, 1), '')
})

test('xiaohongshu text draft distinguishes fields, scopes, pagination and boundaries', () => {
  const title = draft.buildXhsTextTargetDraftText({
    field: 'title', excerpt: '春茶', mode: 'selection',
  })
  assert.ok(title.startsWith('〔指哪改｜小红书快捷创作 · 笔记预览｜笔记标题｜选段〕\n'))
  assert.ok(title.includes('不改其他字段、话题标签、逐页图片、引用或草稿保存状态与历史'))
  assert.ok(title.includes('不自动重新生成、重绘图片、保存、发布或发送'))
  assert.ok(title.includes('原文：春茶\n请只修改这里：'))
  const content = draft.buildXhsTextTargetDraftText({
    field: 'content', excerpt: CONTENT, mode: 'whole',
  })
  assert.ok(content.startsWith('〔指哪改｜小红书快捷创作 · 笔记预览｜正文｜整篇〕\n'))
  assert.ok(content.includes('原文：第一段正文\n\n第二段正文\n请只修改这里：'))
  const caption = draft.buildXhsTextTargetDraftText({
    field: 'caption', excerpt: CAPTION, mode: 'whole', pageIndex: 2,
  })
  assert.ok(caption.startsWith('〔指哪改｜小红书快捷创作 · 笔记预览｜图片副标题（第 3 页）｜整项〕\n'))
  assert.equal(draft.xhsTextTargetFieldLabel('title'), '笔记标题')
  assert.equal(draft.xhsTextTargetFieldLabel('content'), '正文')
  assert.equal(draft.xhsTextTargetFieldLabel('caption', 0), '图片副标题（第 1 页）')
  assert.equal(draft.xhsTextTargetFieldLabel('caption'), '图片副标题')
  assert.equal(draft.xhsTextTargetFieldLabel('suggestion', 1), 'AI 输入建议（第 2 条）')
  assert.equal(draft.xhsTextTargetFieldLabel('breakdown', 0), '参考拆解（第 1 块）')
})

test('xiaohongshu suggestion and breakdown drafts scope whole items and state their own boundaries', () => {
  const suggestion = draft.buildXhsTextTargetDraftText({
    field: 'suggestion', excerpt: '强调便携', mode: 'whole', itemIndex: 1,
  })
  assert.ok(suggestion.startsWith('〔指哪改｜小红书快捷创作 · 输入建议｜AI 输入建议（第 2 条）｜整条〕\n'))
  assert.ok(suggestion.includes('不改想法/主题输入、已生成建议、参考拆解、逐页图片或草稿'))
  assert.ok(suggestion.includes('不自动追加、重新生成、保存、发布或发送'))
  assert.ok(suggestion.includes('原文：强调便携\n请只修改这里：'))
  const breakdown = draft.buildXhsTextTargetDraftText({
    field: 'breakdown', excerpt: '给出方案', mode: 'selection', itemIndex: 0,
  })
  assert.ok(breakdown.startsWith('〔指哪改｜小红书快捷创作 · 参考拆解｜参考拆解（第 1 块）｜选段〕\n'))
  assert.ok(breakdown.includes('不改参考原文、想法/主题、已生成建议、逐页图片或草稿'))
  assert.ok(breakdown.includes('不自动重新拆解、生成、保存、发布或发送'))
  assert.ok(breakdown.includes('原文：给出方案\n请只修改这里：'))
  assert.ok(draft.buildXhsTextTargetDraftText({
    field: 'suggestion', excerpt: '  强调便携  ', mode: 'whole', itemIndex: 0,
  }).includes('原文：强调便携\n'))
})

test('selected title excerpt goes to native chat as rewrite without touching the note', async () => {
  const fixtureData = fixture()
  const before = JSON.stringify(fixtureData.state)
  const outcome = await handoff.handoffXhsTextTarget(fixtureData.deps, {
    field: 'title', excerpt: '春茶', mode: 'selection',
  })
  assert.equal(outcome.ok, true)
  assert.match(outcome.message, /尚未发送/)
  assert.equal(fixtureData.calls.handoffs.length, 1)
  const payload = fixtureData.calls.handoffs[0]
  assert.equal(payload.pageId, 'xiaohongshu')
  assert.equal(payload.methodId, 'xiaohongshu-text-target')
  assert.equal(payload.mode, 'rewrite')
  assert.equal(payload.title, '春茶上新 · 笔记标题')
  assert.equal(payload.projectId, 'project-xhs')
  assert.equal(payload.spaceId, 'space-xhs')
  assert.deepEqual(payload.selectedItemIds, ['xhs-text-title'])
  assert.equal(payload.targetItemId, 'xhs-text-title')
  assert.deepEqual(payload.items, [{ id: 'xhs-text-title', text: '笔记标题：春茶' }])
  assert.ok(payload.draftText.startsWith('〔指哪改｜小红书快捷创作 · 笔记预览｜笔记标题｜选段〕\n'))
  assert.ok(payload.draftText.includes('原文：春茶\n请只修改这里：'))
  assert.equal(payload.draftText.includes('上新'), false, 'only selected excerpt crosses over')
  assert.equal(fixtureData.calls.notifications.length, 1)
  assert.equal(fixtureData.calls.notifications[0][1], 'success')
  assert.equal(JSON.stringify(fixtureData.state), before, 'title, content, tags and pages unchanged')
})

test('whole body keeps its paragraphs and carries its complete text only as a hint', async () => {
  const fixtureData = fixture()
  const outcome = await handoff.handoffXhsTextTarget(fixtureData.deps, {
    field: 'content', excerpt: CONTENT, mode: 'whole',
  })
  assert.equal(outcome.ok, true)
  const payload = fixtureData.calls.handoffs[0]
  assert.equal(payload.title, '春茶上新 · 正文')
  assert.deepEqual(payload.selectedItemIds, ['xhs-text-content'])
  assert.deepEqual(payload.items, [{ id: 'xhs-text-content', text: `正文：${CONTENT}` }])
  assert.ok(payload.draftText.startsWith('〔指哪改｜小红书快捷创作 · 笔记预览｜正文｜整篇〕\n'))
  assert.ok(payload.draftText.includes(`原文：${CONTENT}\n请只修改这里：`))
  assert.equal(fixtureData.state.content, CONTENT)
  assert.equal(fixtureData.state.title, TITLE)
  assert.equal(fixtureData.state.pages[0].caption, CAPTION)
})

test('caption target binds its page index and sends only that page caption hint', async () => {
  const fixtureData = fixture()
  const outcome = await handoff.handoffXhsTextTarget(fixtureData.deps, {
    field: 'caption', excerpt: '春茶封面', mode: 'selection', pageIndex: 0,
  })
  assert.equal(outcome.ok, true)
  const payload = fixtureData.calls.handoffs[0]
  assert.equal(payload.title, '春茶上新 · 图片副标题（第 1 页）')
  assert.deepEqual(payload.selectedItemIds, ['xhs-text-caption-0'])
  assert.deepEqual(payload.items, [{ id: 'xhs-text-caption-0', text: '图片副标题（第 1 页）：春茶封面' }])
  assert.ok(payload.draftText.startsWith('〔指哪改｜小红书快捷创作 · 笔记预览｜图片副标题（第 1 页）｜选段〕\n'))
  assert.ok(payload.draftText.includes('原文：春茶封面\n请只修改这里：'))
  assert.equal(payload.draftText.includes('短句'), false)
  assert.equal(fixtureData.state.pages[0].caption, CAPTION)
})

test('AI suggestion selection/whole target keeps idea input and append behavior untouched', async () => {
  const fixtureData = fixture({ suggestions: ['从通勤场景切入', '强调便携'] })
  const before = JSON.stringify(fixtureData.state)
  const outcome = await handoff.handoffXhsTextTarget(fixtureData.deps, {
    field: 'suggestion', excerpt: '便携', mode: 'selection', itemIndex: 1,
  })
  assert.equal(outcome.ok, true)
  const payload = fixtureData.calls.handoffs[0]
  assert.equal(payload.methodId, 'xiaohongshu-text-target')
  assert.equal(payload.mode, 'rewrite')
  assert.equal(payload.title, '春茶上新 · AI 输入建议（第 2 条）')
  assert.deepEqual(payload.selectedItemIds, ['xhs-text-suggestion-1'])
  assert.equal(payload.targetItemId, 'xhs-text-suggestion-1')
  assert.deepEqual(payload.items, [{
    id: 'xhs-text-suggestion-1', text: 'AI 输入建议（第 2 条）：便携',
  }])
  assert.ok(payload.draftText.startsWith('〔指哪改｜小红书快捷创作 · 输入建议｜AI 输入建议（第 2 条）｜选段〕\n'))
  assert.ok(payload.draftText.includes('原文：便携\n请只修改这里：'))
  assert.equal(payload.draftText.includes('通勤'), false)
  assert.equal(JSON.stringify(fixtureData.state), before, 'suggestions and note draft stay unchanged')
  const whole = await handoff.handoffXhsTextTarget(fixtureData.deps, {
    field: 'suggestion', excerpt: '从通勤场景切入', mode: 'whole', itemIndex: 0,
  })
  assert.equal(whole.ok, true)
  assert.ok(fixtureData.calls.handoffs[1].draftText.startsWith(
    '〔指哪改｜小红书快捷创作 · 输入建议｜AI 输入建议（第 1 条）｜整条〕\n',
  ))
  assert.equal(fixtureData.state.topic, '春季通勤')
})

test('reference breakdown target binds the visible block and never re-runs or changes the reference', async () => {
  const blocks = ['开场痛点：春季通勤闷热', '给出方案：透气材质与收纳']
  const fixtureData = fixture({ workMode: 'wizard', breakdownBlocks: blocks })
  const before = JSON.stringify(fixtureData.state)
  const outcome = await handoff.handoffXhsTextTarget(fixtureData.deps, {
    field: 'breakdown', excerpt: '透气材质', mode: 'selection', itemIndex: 1,
  })
  assert.equal(outcome.ok, true)
  const payload = fixtureData.calls.handoffs[0]
  assert.equal(payload.title, '春茶上新 · 参考拆解（第 2 块）')
  assert.deepEqual(payload.selectedItemIds, ['xhs-text-breakdown-1'])
  assert.equal(payload.targetItemId, 'xhs-text-breakdown-1')
  assert.deepEqual(payload.items, [{
    id: 'xhs-text-breakdown-1', text: '参考拆解（第 2 块）：透气材质',
  }])
  assert.ok(payload.draftText.startsWith(
    '〔指哪改｜小红书快捷创作 · 参考拆解｜参考拆解（第 2 块）｜选段〕\n',
  ))
  assert.ok(payload.draftText.includes('原文：透气材质\n请只修改这里：'))
  assert.equal(payload.draftText.includes('开场痛点'), false)
  assert.equal(JSON.stringify(fixtureData.state), before, 'reference text, blocks and pages stay unchanged')
})

test('running, missing host and malformed text targets fail closed without notifying', async () => {
  const valid = { field: 'title', excerpt: '春茶', mode: 'selection' }
  const cases = [
    { deps: { running: true }, target: valid },
    { deps: { actions: {} }, target: valid },
    { deps: {}, target: null },
    { deps: {}, target: { field: 'tags', excerpt: '春茶', mode: 'selection' } },
    { deps: {}, target: { field: 'title', excerpt: '春茶', mode: 'other' } },
    { deps: {}, target: { field: 'title', excerpt: ' \n ', mode: 'selection' } },
    { deps: {}, target: { field: 'caption', excerpt: CAPTION, mode: 'whole' } },
    { deps: {}, target: { field: 'caption', excerpt: CAPTION, mode: 'whole', pageIndex: -1 } },
    { deps: {}, target: { field: 'caption', excerpt: CAPTION, mode: 'whole', pageIndex: 0.5 } },
  ]
  for (const item of cases) {
    const fixtureData = fixture({}, item.deps)
    const outcome = await handoff.handoffXhsTextTarget(fixtureData.deps, item.target)
    assert.equal(outcome.ok, false, JSON.stringify(item.target))
    assert.match(outcome.message, /保持不变/)
    assert.equal(fixtureData.calls.handoffs.length, 0)
    assert.equal(fixtureData.calls.notifications.length, 0)
  }
})

test('stale selections, wrong pages, empty fields or unavailable state never hand off', async () => {
  const cases = [
    { target: { field: 'title', excerpt: '旧标题', mode: 'selection' } },
    { target: { field: 'title', excerpt: '春茶', mode: 'whole' } },
    { target: { field: 'content', excerpt: '不存在的旧段落', mode: 'selection' } },
    { target: { field: 'caption', excerpt: CAPTION, mode: 'whole', pageIndex: 1 } },
    { target: { field: 'caption', excerpt: '旧副标题', mode: 'selection', pageIndex: 0 } },
  ]
  for (const item of cases) {
    const fixtureData = fixture({}, {})
    const outcome = await handoff.handoffXhsTextTarget(fixtureData.deps, item.target)
    assert.equal(outcome.ok, false)
    assert.match(outcome.message, /保持不变/)
    assert.equal(fixtureData.calls.handoffs.length, 0)
    assert.equal(fixtureData.calls.notifications.length, 0)
  }
  for (const item of [
    { state: { title: ' ', content: ' ' }, target: { field: 'title', excerpt: '春茶', mode: 'selection' } },
    { state: {}, target: { field: 'caption', excerpt: CAPTION, mode: 'whole', pageIndex: 0 }, throwState: true },
  ]) {
    const fixtureData = fixture(item.state, item.throwState ? { getState: () => { throw new Error('state unavailable') } } : {})
    const outcome = await handoff.handoffXhsTextTarget(fixtureData.deps, item.target)
    assert.equal(outcome.ok, false)
    assert.match(outcome.message, /保持不变/)
    assert.equal(fixtureData.calls.handoffs.length, 0)
  }
})

test('missing or stale suggestion/breakdown indexes, view mode or changed array items fail closed', async () => {
  const cases = [
    { state: { suggestions: ['从通勤场景切入'] }, target: { field: 'suggestion', excerpt: '通勤', mode: 'selection' } },
    { state: { suggestions: ['从通勤场景切入'] }, target: { field: 'suggestion', excerpt: '通勤', mode: 'selection', itemIndex: -1 } },
    { state: { suggestions: ['从通勤场景切入'] }, target: { field: 'suggestion', excerpt: '通勤', mode: 'selection', itemIndex: 0.5 } },
    { state: { suggestions: ['从通勤场景切入'] }, target: { field: 'suggestion', excerpt: '通勤', mode: 'selection', itemIndex: 2 } },
    { state: { suggestions: ['从通勤场景切入'] }, target: { field: 'suggestion', excerpt: '已删除旧建议', mode: 'selection', itemIndex: 0 } },
    { state: { suggestions: ['从通勤场景切入'] }, target: { field: 'suggestion', excerpt: '从通勤', mode: 'whole', itemIndex: 0 } },
    { state: { workMode: 'wizard', breakdownBlocks: ['第一块'] }, target: { field: 'breakdown', excerpt: '第一块', mode: 'whole' } },
    { state: { workMode: 'wizard', breakdownBlocks: ['第一块'] }, target: { field: 'breakdown', excerpt: '第一块', mode: 'whole', itemIndex: 1 } },
    { state: { workMode: 'advanced', breakdownBlocks: ['第一块'] }, target: { field: 'breakdown', excerpt: '第一块', mode: 'whole', itemIndex: 0 } },
    { state: { workMode: 'wizard', breakdownBlocks: ['第一块'] }, target: { field: 'breakdown', excerpt: '旧块', mode: 'selection', itemIndex: 0 } },
  ]
  for (const item of cases) {
    const fixtureData = fixture(item.state)
    const outcome = await handoff.handoffXhsTextTarget(fixtureData.deps, item.target)
    assert.equal(outcome.ok, false, JSON.stringify(item.target))
    assert.match(outcome.message, /保持不变/)
    assert.equal(fixtureData.calls.handoffs.length, 0)
    assert.equal(fixtureData.calls.notifications.length, 0)
  }
})

test('host rejection or throwing reports failure and never notifies success', async () => {
  const target = { field: 'content', excerpt: '第一段', mode: 'selection' }
  for (const bringToConversation of [
    async () => false,
    async () => { throw new Error('synthetic host failure') },
  ]) {
    const notifications = []
    const fixtureData = fixture({}, {
      actions: { bringToConversation, notify: (message, tone) => notifications.push([message, tone]) },
    })
    const outcome = await handoff.handoffXhsTextTarget(fixtureData.deps, target)
    assert.equal(outcome.ok, false)
    assert.match(outcome.message, /保持不变/)
    assert.equal(outcome.message.includes('synthetic'), false)
    assert.equal(notifications.length, 1)
    assert.equal(notifications[0][1], 'info')
  }
})

function renderPane(options = {}) {
  const state = stateOf(options.state ?? {}, options.page ?? {})
  const page = state.pages[0]
  const noop = () => {}
  const props = {
    uid: 'test-xhs',
    state,
    persistNote: '测试草稿',
    isReferenceMode: options.isReferenceMode ?? false,
    pages: state.pages,
    safeActivePage: 0,
    currentPage: page,
    currentUrl: 'blob:test-verified-page',
    donePageCount: page.status === 'done' ? 1 : 0,
    executionReady: true,
    runState: options.runState ?? 'idle',
    imageBindingReady: true,
    editOpen: options.editOpen ?? true,
    tagInput: '',
    tagError: null,
    onSaveReferenceToLibrary: noop,
    onRunPageImage: noop,
    onPrevPage: noop,
    onNextPage: noop,
    onSelectPage: noop,
    onToggleEditOpen: noop,
    onCloseEdit: noop,
    onCopyPageText: noop,
    onDownloadCurrentPage: noop,
    onCopyNoteText: noop,
    onUpdatePageCaption: noop,
    onBuildPagesFromCurrent: noop,
    onUpdate: noop,
    onTagInputChange: noop,
    onAddTag: noop,
    onRemoveTag: noop,
    ...(options.onTargetText ? { onTargetText: noop } : {}),
  }
  return renderToStaticMarkup(React.createElement(paneModule.XhsPreviewPane, props))
}

function targetButton(html, field) {
  return html.match(new RegExp(`<button\\b[^>]*data-xhs-text-target="${field}"[^>]*>`))?.[0] ?? ''
}

test('SSR: without text callback the preview keeps its original inputs and no targeting controls', () => {
  const html = renderPane()
  assert.ok(html.includes(`data-studio-field="title"`))
  assert.ok(html.includes(`data-studio-field="body"`))
  assert.ok(html.includes(`data-studio-field="pageCaption"`))
  assert.ok(html.includes(TITLE))
  assert.ok(html.includes(CONTENT))
  assert.ok(html.includes(CAPTION))
  assert.equal(html.includes('data-xhs-text-target='), false)
  assert.equal(html.includes('data-xhs-text-target-note='), false)
  assert.equal(html.includes('指哪改'), false)
})

test('SSR: text callback exposes title, body and page caption targeting without image callbacks', () => {
  const html = renderPane({ onTargetText: true })
  assert.ok(html.includes(`data-studio-field="title"`))
  assert.ok(html.includes(`data-studio-field="body"`))
  assert.ok(html.includes(`data-studio-field="pageCaption"`))
  assert.equal((html.match(/data-xhs-text-target="/g) ?? []).length, 3)
  for (const [field, label] of [
    ['title', '指哪改：笔记标题'],
    ['content', '指哪改：正文'],
    ['caption', '指哪改：图片副标题（第 1 页）'],
  ]) {
    const button = targetButton(html, field)
    assert.ok(button, field)
    assert.equal(button.includes('disabled=""'), false, field)
    assert.ok(button.includes(`aria-label="${label}"`), field)
  }
  assert.ok(html.includes('只写修改位置与节选，不修改草稿、不自动发送。'))
  assert.equal(html.includes('data-xhs-text-target-note='), false)
  assert.equal(html.includes('data-xhs-action="target-pick"'), false)
  assert.equal(html.includes('data-xhs-target-frame'), false)
})

test('SSR: text targeting disables while running or empty and hides caption without edit panel', () => {
  const running = renderPane({ onTargetText: true, runState: 'running' })
  for (const field of ['title', 'content', 'caption']) {
    assert.ok(targetButton(running, field).includes('disabled=""'), field)
  }
  const empty = renderPane({
    onTargetText: true,
    state: { title: ' ', content: '仍保留正文' },
    page: { caption: '  ' },
  })
  assert.ok(targetButton(empty, 'title').includes('disabled=""'))
  assert.equal(targetButton(empty, 'content').includes('disabled=""'), false)
  assert.ok(targetButton(empty, 'caption').includes('disabled=""'))
  const collapsed = renderPane({ onTargetText: true, editOpen: false })
  assert.equal(targetButton(collapsed, 'caption'), '')
  assert.equal((collapsed.match(/data-xhs-text-target="/g) ?? []).length, 2)
})

function renderSuggestions(options = {}) {
  const noop = () => {}
  return renderToStaticMarkup(React.createElement(suggestionsModule.XhsSuggestions, {
    suggestions: options.suggestions ?? ['从通勤场景切入', '强调便携'],
    disabled: options.disabled ?? false,
    onAppendTopic: noop,
    ...(options.onTarget ? { onTarget: noop } : {}),
  }))
}

test('SSR: suggestion chips keep original append-only markup without a host handler', () => {
  const html = renderSuggestions()
  assert.ok(html.includes('class="xhs-suggestList"'))
  assert.equal((html.match(/class="[^"]*\bxhs-suggestChip\b[^"]*"/g) ?? []).length, 2)
  assert.ok(html.includes('从通勤场景切入'))
  assert.ok(html.includes('强调便携'))
  assert.ok(html.includes('点选只填进上方想法框'))
  assert.equal(html.includes('data-xhs-suggestion-item='), false)
  assert.equal(html.includes('data-xhs-text-target='), false)
  assert.equal(html.includes('指哪改'), false)
})

test('SSR: suggestions expose per-item targeting, preserve chips and disable during a run', () => {
  const html = renderSuggestions({ onTarget: true })
  assert.equal((html.match(/data-xhs-suggestion-item="/g) ?? []).length, 2)
  assert.equal((html.match(/class="[^"]*\bxhs-suggestChip\b[^"]*"/g) ?? []).length, 2)
  assert.equal((html.match(/data-xhs-text-target="suggestion"/g) ?? []).length, 2)
  for (const [index, label] of [[0, 'AI 输入建议（第 1 条）'], [1, 'AI 输入建议（第 2 条）']]) {
    const button = html.match(new RegExp(
      `<button\\b[^>]*data-xhs-text-target="suggestion"[^>]*data-xhs-text-index="${index}"[^>]*>`,
    ))?.[0] ?? ''
    assert.ok(button, String(index))
    assert.equal(button.includes('disabled=""'), false)
    assert.ok(button.includes(`aria-label="指哪改：${label}"`), String(index))
  }
  const running = renderSuggestions({ onTarget: true, disabled: true })
  assert.equal((running.match(/<button\b[^>]*disabled=""[^>]*data-xhs-text-target="suggestion"/g) ?? []).length, 2)
})

test('SSR: reference breakdown blocks expose targeting only with a host handler and keep block text', () => {
  const blocks = ['开场痛点：春季通勤闷热', '给出方案：透气材质与收纳']
  const base = {
    isReferenceMode: true,
    state: { workMode: 'wizard', breakdownBlocks: blocks },
  }
  const without = renderPane(base)
  assert.ok(without.includes('开场痛点：春季通勤闷热'))
  assert.ok(without.includes('给出方案：透气材质与收纳'))
  assert.equal(without.includes('data-xhs-breakdown-item='), false)
  assert.equal((without.match(/data-xhs-text-target="/g) ?? []).length, 0)
  const html = renderPane({ ...base, onTargetText: true })
  assert.equal((html.match(/data-xhs-breakdown-item="/g) ?? []).length, 2)
  assert.equal((html.match(/data-xhs-text-target="breakdown"/g) ?? []).length, 2)
  for (const [index, label] of [[0, '参考拆解（第 1 块）'], [1, '参考拆解（第 2 块）']]) {
    const button = html.match(new RegExp(
      `<button\\b[^>]*data-xhs-text-target="breakdown"[^>]*data-xhs-text-index="${index}"[^>]*>`,
    ))?.[0] ?? ''
    assert.ok(button, String(index))
    assert.equal(button.includes('disabled=""'), false)
    assert.ok(button.includes(`aria-label="指哪改：${label}"`))
  }
  assert.equal((html.match(/data-xhs-text-target="/g) ?? []).length, 5)
  const running = renderPane({ ...base, onTargetText: true, runState: 'running' })
  assert.equal((running.match(/data-xhs-text-target="breakdown"/g) ?? []).length, 2)
  assert.equal((running.match(/<button\b[^>]*disabled=""[^>]*data-xhs-text-target="breakdown"/g) ?? []).length, 2)
})

test('wiring: xiaohongshu entry and preview connect text targeting only with native handoff', () => {
  const page = read('plugins/workbench-brand/src/client/studios/restored/xiaohongshu.tsx')
  assert.ok(page.includes('handoffXhsTextTarget'))
  assert.ok(page.includes("onTargetText={typeof actions?.bringToConversation === 'function' ? handleTextTarget : undefined}"))
  assert.ok(page.includes('getState: () => stateRef.current'))
  assert.ok(page.includes("running: runState === 'running'"))
  assert.equal((page.match(/onTargetText=\{typeof actions\?\.bringToConversation === 'function' \? handleTextTarget : undefined\}/g) ?? []).length, 2)
  const pane = read(`${XHS}/components/XhsPreviewPane.tsx`)
  for (const marker of ['useXhsTextTarget', 'XhsTextTargetAction', 'XhsBreakdownItem', 'onTargetText']) {
    assert.ok(pane.includes(marker), marker)
  }
  const form = read(`${XHS}/components/XhsFormPane.tsx`)
  for (const marker of ['XhsSuggestions', 'onTargetText', "runState === 'running'"]) {
    assert.ok(form.includes(marker), marker)
  }
  const action = read(`${XHS}/components/XhsTextTargetAction.tsx`)
  assert.ok(action.includes('data-xhs-text-target='))
  assert.ok(action.includes('onMouseDown={onMouseDown}'))
  assert.ok(action.includes('data-xhs-text-target-note='))
  const hook = read(`${XHS}/hooks/useXhsTextTarget.ts`)
  assert.ok(hook.includes('pendingSelectionRef.current = readSelection()'))
  assert.ok(hook.includes('inFlightRef.current'))
  assert.ok(hook.includes("field === 'caption' ? { pageIndex } : {}"))
  const domHook = read(`${XHS}/hooks/useXhsDomTextTarget.ts`)
  for (const marker of ['window.getSelection()', 'ownerDocument.createRange()', 'pendingSelectionRef.current', "itemIndex,"]) {
    assert.ok(domHook.includes(marker), marker)
  }
  const orchestration = read(`${XHS}/text-target-handoff.ts`)
  assert.equal(/\bsubmitStudioAction\b|\bnativeRpc\b|\.setState\b|\bpersistSnapshot\b|\bfetch\s*\(|\bwindow\.|\bdocument\./.test(orchestration), false)
  assert.ok(orchestration.includes("methodId: 'xiaohongshu-text-target'"))
  assert.ok(orchestration.includes("mode: 'rewrite'"))
  const pure = read(`${XHS}/text-target-draft.ts`)
  assert.doesNotMatch(pure, /from ['"]react|window\.|document\.|fetch\(/)
})
