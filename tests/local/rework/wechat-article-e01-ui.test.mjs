/**
 * E01 WeChat article page-local UI contracts (SSR + source wiring, no browser).
 *
 * Verifies honest rewrite labels, the standalone HTML download control, the
 * shared-UI clear dialog, candidate review controls and stable-ID targets.
 * It does not claim any real host/model behavior.
 */
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { visualUiStub } from './visual-ui-stub.mjs'
import {
  applyWechatCandidate,
  createWechatCandidate,
  parseWechatCandidateRows,
  wechatCandidateReviewItem,
  wechatCandidateStatus,
} from '../../../plugins/workbench-brand/src/client/studios/restored/wechat/candidate.ts'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const require = createRequire(resolve(repoRoot, 'package.json'))
const read = (relative) => readFileSync(resolve(repoRoot, relative), 'utf8')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const noop = () => {}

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

const PAGE = 'plugins/workbench-brand/src/client/studios/restored/wechat-article.tsx'
const PREVIEW = 'plugins/workbench-brand/src/client/studios/restored/wechat/components/WechatPreviewPanel.tsx'
const BODY = 'plugins/workbench-brand/src/client/studios/restored/wechat/components/WechatBodyCompose.tsx'
const SHARED_CANDIDATE_REVIEW = 'plugins/workbench-brand/src/client/studios/restored/shared/candidate/review.tsx'
const CANDIDATE_HOOK = 'plugins/workbench-brand/src/client/studios/restored/wechat/useWechatCandidate.ts'

const bodyModule = await loadTsx(BODY)
const previewModule = await loadTsx(PREVIEW)
const sharedCandidateModule = await loadTsx(SHARED_CANDIDATE_REVIEW)

function bodyProps(overrides = {}) {
  return {
    uid: 'wx-e01',
    title: '文章标题',
    content: '## 小节\n\n正文',
    rewriteDisabled: false,
    executionReady: true,
    activeTask: null,
    runState: 'idle',
    actionHint: '',
    actionIsError: false,
    onTitleChange: noop,
    onContentChange: noop,
    onLayout: noop,
    onRewrite: noop,
    onCancelRun: noop,
    ...overrides,
  }
}

function previewProps(overrides = {}) {
  return {
    uid: 'wx-e01',
    title: '第一杯春茶',
    content: '第一段正文。',
    blockIds: ['b-test-0'],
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
  }
}

function draftState(overrides = {}) {
  return { title: '旧标题', content: '旧正文', blockIds: ['b-test-0'], ...overrides }
}

function makeCandidate(task, overrides = {}) {
  const parsed = parseWechatCandidateRows(task, task === 'rewrite' ? ['新正文'] : ['新标题', '新正文'])
  assert.ok(parsed, 'valid rows produce a candidate')
  return createWechatCandidate({
    workKey: 'space::project::wechat-article::doc::wechat-article:current',
    task,
    outcome: { status: 'completed', receiptId: 'receipt-1', sessionId: 'session-1', turn: 2, seq: 4 },
    requestToken: 'fallback',
    title: parsed.title,
    content: parsed.content,
    baseTitle: '旧标题',
    baseContent: '旧正文',
    createdAt: 123,
    ...overrides,
  })
}

test('body compose labels rewrite as body-content rewriting, never as layout formatting', () => {
  const idle = renderToStaticMarkup(React.createElement(bodyModule.WechatBodyCompose, bodyProps()))
  assert.ok(idle.includes('AI 改写正文（可选）'))
  assert.ok(idle.includes('一键排版'))
  assert.ok(idle.includes('wechat-article:rewrite'))
  assert.ok(idle.includes('改写整篇正文内容（不是排版/样式调整）'))
  assert.ok(idle.includes('结果先进入候选对照'))
  assert.ok(idle.includes('title="按当前主题与版式刷新右侧本地预览；不改正文，也不调用 AI"'))
  assert.equal(idle.includes('整理排版'), false)
  assert.equal(idle.includes('保留原话'), false)
  assert.equal(idle.includes('AI 整理'), false)

  const running = renderToStaticMarkup(React.createElement(bodyModule.WechatBodyCompose, bodyProps({
    activeTask: 'rewrite',
    runState: 'running',
  })))
  assert.ok(running.includes('正在改写正文…'))
  assert.ok(running.includes('取消执行'))
  assert.equal(running.includes('正在整理'), false)

  // The body composer still offers local title/body editing without AI.
  assert.ok(idle.includes('data-studio-field="title"'))
  assert.ok(idle.includes('data-studio-field="body"'))
})

test('preview SSR exposes the HTML download and in-place title/body/image editing controls', () => {
  const html = renderToStaticMarkup(React.createElement(previewModule.WechatPreviewPanel, previewProps()))
  assert.ok(html.includes('下载 HTML'))
  assert.ok(html.includes('data-studio-action="download-html"'))
  assert.ok(html.includes('导出只含当前标题与正文'))
  const downloadTag = html.match(/<button\b[^>]*data-studio-action="download-html"[^>]*>/)?.[0] ?? ''
  assert.ok(downloadTag.length > 0)
  assert.equal(downloadTag.includes('disabled=""'), false)
  assert.ok(html.includes('复制到公众号'))
  assert.ok(html.includes('复制纯文本'))
  assert.ok(html.includes('复制 Markdown'))

  const editing = renderToStaticMarkup(React.createElement(previewModule.WechatPreviewPanel, previewProps({
    previewEditing: true,
  })))
  assert.ok(editing.includes('编辑原稿'))
  assert.ok(editing.includes('data-studio-field="title"'))
  assert.ok(editing.includes('data-studio-field="body"'))

  const image = '第一段\n\n![配图](data:image/png;base64,AAA)\n\n尾段'
  const withImage = renderToStaticMarkup(React.createElement(previewModule.WechatPreviewPanel, previewProps({
    content: image,
    blockIds: ['b-p-0', 'b-img-0', 'b-p-1'],
    images: [{ blockIndex: 1, alt: '配图', url: 'data:image/png;base64,AAA', id: 'b-img-0' }],
    selectedImage: 0,
  })))
  assert.ok(withImage.includes('更换图片'))
  assert.ok(withImage.includes('删除图片'))
  assert.ok(withImage.includes('前移'))
  assert.ok(withImage.includes('后移'))
})

test('empty preview and export states are honest about having nothing to download', () => {
  const empty = renderToStaticMarkup(React.createElement(previewModule.WechatPreviewPanel, previewProps({
    content: '',
    blockIds: [],
    displayTitle: '只有标题',
  })))
  assert.ok(empty.includes('还没有正文：复制与下载不会生成空文件。'))
  const downloadTag = empty.match(/<button\b[^>]*data-studio-action="download-html"[^>]*>/)?.[0] ?? ''
  assert.ok(downloadTag.includes('disabled=""'))
  assert.ok(empty.includes('还没有可导出的正文') || empty.includes('还没有正文'))
})

test('WeChat candidates use the shared review UI with old/new comparison and guarded apply', () => {
  const rewrite = makeCandidate('rewrite')
  assert.equal(rewrite.actionId, 'wechat-article:rewrite')
  assert.equal(rewrite.meta.targetId, 'content')
  assert.equal(rewrite.meta.receiptId, 'receipt-1')
  assert.equal(rewrite.source.runId, 'receipt-1')

  const ready = wechatCandidateReviewItem(rewrite, draftState())
  assert.equal(ready.status, 'ready')
  assert.equal(ready.beforeText, '旧正文')
  assert.equal(ready.afterText, '新正文')
  assert.ok(ready.targetLabel.includes('wechat-article:rewrite'))
  const review = renderToStaticMarkup(React.createElement(sharedCandidateModule.StudioCandidateReview, {
    heading: 'AI 改写正文候选',
    description: 'AI 返回只进入候选区；采用后才改稿，可撤销一步。',
    items: [ready],
    onApply: noop,
    onDiscard: noop,
  }))
  assert.ok(review.includes('data-studio-candidate-review'))
  assert.ok(review.includes('旧正文'))
  assert.ok(review.includes('新正文'))
  assert.ok(review.includes('可应用'))
  assert.ok(review.includes('采用'))
  assert.ok(review.includes('放弃'))
  assert.ok(review.includes('data-candidate-apply='))
  assert.ok(review.includes('data-candidate-discard='))
  const applyTag = review.match(/<button\b[^>]*data-candidate-apply="[^"]*"[^>]*>/)?.[0] ?? ''
  assert.ok(applyTag.length > 0)
  assert.equal(applyTag.includes('disabled=""'), false)

  // A rewrite only watches the body: changing the title/theme leaves it ready.
  const titleChanged = draftState({ title: '另一个标题' })
  assert.equal(wechatCandidateStatus(rewrite, titleChanged), 'ready')
  // Editing the body is a conflict and cannot be applied over the manual edit.
  const edited = draftState({ content: '手改正文' })
  assert.equal(wechatCandidateStatus(rewrite, edited), 'conflict')
  assert.equal(applyWechatCandidate(rewrite, edited), null)
  const conflict = renderToStaticMarkup(React.createElement(sharedCandidateModule.StudioCandidateReview, {
    heading: 'AI 改写正文候选',
    items: [wechatCandidateReviewItem(rewrite, edited)],
    onApply: noop,
    onDiscard: noop,
  }))
  assert.ok(conflict.includes('目标已手改'))
  assert.ok(conflict.includes('data-candidate-status="conflict"'))
  const conflictApplyTag = conflict.match(/<button\b[^>]*data-candidate-apply="[^"]*"[^>]*>/)?.[0] ?? ''
  assert.ok(conflictApplyTag.includes('disabled=""'))

  // Applying returns the next draft without mutating the input; the proposed
  // body/title are used and the pre-apply draft stays available for undo.
  const base = draftState()
  const before = JSON.stringify(base)
  const appliedRewrite = applyWechatCandidate(rewrite, base)
  assert.equal(appliedRewrite.title, '旧标题')
  assert.equal(appliedRewrite.content, '新正文')
  assert.equal(JSON.stringify(base), before)

  const generate = makeCandidate('generate')
  const generateItem = wechatCandidateReviewItem(generate, draftState())
  assert.equal(generateItem.status, 'ready')
  assert.ok(generateItem.afterText.includes('标题：新标题'))
  assert.ok(generateItem.afterText.includes('新正文'))
  assert.equal(wechatCandidateStatus(generate, draftState({ title: '另一个标题' })), 'conflict')
  const appliedGenerate = applyWechatCandidate(generate, draftState())
  assert.equal(appliedGenerate.title, '新标题')
  assert.equal(appliedGenerate.content, '新正文')
  assert.deepEqual(appliedGenerate.blockIds, ['b-test-0'], 'the unchanged body keeps its block ID')

  // Invalid item rows never become candidates.
  assert.equal(parseWechatCandidateRows('generate', ['只有标题']), null)
  assert.equal(parseWechatCandidateRows('rewrite', ['一', '二']), null)
})

test('page wiring: block-ID targets, clear dialog, rewrite review, HTML download and no window.confirm', () => {
  const page = read(PAGE)
  for (const marker of [
    'ConfirmDialog',
    '<ConfirmDialog',
    'open={clearConfirmOpen}',
    'onConfirm={resetDraft}',
    'title="清空当前文章草稿？"',
    'cancelLabel="保留内容"',
    'onClick={requestResetDraft}',
    'createClearedWechatState(context)',
    'StudioCandidateReview',
    'useWechatCandidate',
    'createWechatCandidate({',
    'parseWechatCandidateRows',
    'wechatCandidateWorkKey',
    'wechatDocumentSnapshot',
    'candidateRuntime.offer',
    'candidateRuntime.pending',
    'candidateRuntime.reviewItems',
    'candidateRuntime.apply(id)',
    'candidateRuntime.discard',
    'candidateRuntime.undo',
    'candidateRuntime.canUndo',
    'candidateRuntime.reset()',
    'data-studio-action="undo"',
    'withWechatContent',
    'withWechatTitle',
    '候选已应用，历史保存失败',
    'blockIds={state.blockIds}',
    'onDownloadHtml={downloadHtml}',
    'buildWechatStandaloneHtml',
    'downloadWechatHtml',
    'const setContentValue',
    'withWechatContent(previous, content)',
    'onContentChange={setContentValue}',
    'onTitleChange={setTitleValue}',
    "onSelectTheme={(key) => update({ themeKey: key })}",
    "onSelectTemplate={(template) => update({ articleTemplate: template })}",
    'targetItemId: \'content\'',
  ]) {
    assert.ok(page.includes(marker), marker)
  }
  assert.equal(page.includes('window.confirm'), false, 'no browser confirm dialogs in the page')
  assert.equal(page.includes('整理排版'), false, 'no layout claim attached to rewrite')
  assert.equal(page.includes('onClick={resetDraft}'), false, 'clearing only happens after the shared dialog confirms')
  assert.equal(page.includes('WechatCandidateReview'), false, 'page-local review duplication removed')
  assert.equal(page.includes('setCandidate('), false, 'candidate state lives in the page-local runtime hook')
  assert.equal(/onTitleChange=\{\(value\) => update\(\{ title: value \}\)\}/.test(page), false)
  assert.equal(/onContentChange=\{\(value\) => \{[\s\S]*?update\(\{ content: value \}\)/.test(page), false)
  // Rewrite input keeps the shared action contract (whole content target).
  assert.ok(page.includes("return { ...base, targetItemId: 'content', targetText: state.content.trim() }"))

  const preview = read(PREVIEW)
  assert.ok(preview.includes('normalizeWechatBlockIds(props.blockIds, blocks)'))
  assert.ok(preview.includes('targetProps(`content:${blockId}`'))
  assert.ok(preview.includes('targetProps(`image:${blockId}`'))
  assert.equal(preview.includes('targetProps(`content:${blockIndex}`'), false)
  assert.equal(preview.includes('targetProps(`image:${blockIndex}`'), false)
  assert.ok(preview.includes('key={`${uid}-block-${blockId}`}'))

  const body = read(BODY)
  assert.ok(body.includes('AI 改写正文（可选）'))
  assert.equal(body.includes('整理排版'), false)
  assert.equal(body.includes('保留原话'), false)

  // The page-local candidate runtime delegates rendering to the shared review
  // and keeps a one-step undo snapshot taken before each apply.
  const hook = read(CANDIDATE_HOOK)
  for (const marker of [
    "import { useStudioUndo } from '../shared/candidate/use-undo.ts'",
    'useStudioUndo<WechatState>()',
    "pushUndo('应用 AI 候选', latest)",
    'undoLast((restored) => {',
    'applyWechatCandidate(pending, latest)',
    'wechatCandidateStatus(pending, latest)',
    'clearUndo()',
    'canUndo,',
    'undoLabel: nextLabel,',
  ]) {
    assert.ok(hook.includes(marker), marker)
  }
  const duplicate = 'plugins/workbench-brand/src/client/studios/restored/wechat/components/WechatCandidateReview.tsx'
  assert.equal(existsSync(resolve(repoRoot, duplicate)), false, 'local WechatCandidateReview duplication removed')
})

test('history confirmations use the shared dialog and no window.confirm remains in WeChat modules', () => {
  const page = read(PAGE)
  for (const marker of [
    "import { useWechatConfirm } from './wechat/confirm.ts'",
    'const confirmRuntime = useWechatConfirm()',
    'confirm: confirmRuntime.ask',
    '<ConfirmDialog {...confirmRuntime.dialogProps} />',
  ]) {
    assert.ok(page.includes(marker), marker)
  }

  const persistence = read('plugins/workbench-brand/src/client/studios/restored/wechat/useWechatPersistence.ts')
  for (const marker of [
    "import type { WechatConfirmHandler } from './confirm.ts'",
    'readonly confirm: WechatConfirmHandler',
    "title: '恢复为当前页面副本？'",
    "confirmLabel: '恢复副本'",
    "cancelLabel: '保留当前'",
    'const ok = await confirm({',
    'if (!ok) return',
    "title: '清空本页的历史版本？'",
    "confirmLabel: '清空历史版本'",
    "cancelLabel: '保留历史'",
    "tone: 'danger'",
    'const approved = await confirm({',
    'if (!approved) return',
  ]) {
    assert.ok(persistence.includes(marker), marker)
  }

  const confirmHook = read('plugins/workbench-brand/src/client/studios/restored/wechat/confirm.ts')
  for (const marker of [
    'pendingRef.current?.resolve(false)',
    'const current = pendingRef.current',
    'current?.resolve(ok)',
    'const onClose = useCallback((): void => settle(false), [settle])',
    'const onConfirm = useCallback((): void => settle(true), [settle])',
  ]) {
    assert.ok(confirmHook.includes(marker), marker)
  }

  const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    return entry.isDirectory() ? walk(path) : [path]
  })
  const wechatDir = resolve(repoRoot, 'plugins/workbench-brand/src/client/studios/restored/wechat')
  const covered = [
    resolve(repoRoot, PAGE),
    ...walk(wechatDir),
  ].filter((file) => /\.(?:ts|tsx|css)$/.test(file))
  assert.ok(covered.length > 10, 'WeChat page/module scan is non-empty')
  for (const file of covered) {
    assert.equal(
      readFileSync(file, 'utf8').includes('window.confirm'),
      false,
      `${file} must use the shared dialog instead of window.confirm`,
    )
  }
})
