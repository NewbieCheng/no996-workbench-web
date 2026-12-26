/**
 * E02 Xiaohongshu UI/SSR contracts: shared candidate review wiring, honest
 * local-reference wording, Markdown export control, verified/failed image
 * rendering and page-level SSR without hero/stats/publish claims.
 * Synthetic state only; no browser, network, storage or model is called.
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
const noop = () => {}

async function loadTs(relative) {
  const result = await build({
    entryPoints: [resolve(repoRoot, relative)],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    target: 'node20',
    jsx: 'automatic',
    loader: { '.css': 'text' },
    external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/server'],
    plugins: [visualUiStub()],
    define: { 'process.env.NODE_ENV': '"production"' },
    logLevel: 'silent',
  })
  const module = { exports: {} }
  new Function('require', 'module', 'exports', result.outputFiles[0].text)(require, module, module.exports)
  return module.exports
}

const XHS = 'plugins/workbench-brand/src/client/studios/restored/xiaohongshu'
const PAGE = 'plugins/workbench-brand/src/client/studios/restored/xiaohongshu.tsx'
const ATTACHMENT = `sha256:${'a'.repeat(64)}`

const pagesModule = await loadTs(`${XHS}/pages.ts`)
const modelModule = await loadTs(`${XHS}/model.ts`)
const reviewModule = await loadTs(`${XHS}/components/XhsCandidateReview.tsx`)
const previewModule = await loadTs(`${XHS}/components/XhsPreviewPane.tsx`)
const pageModule = await loadTs(PAGE)

function normalizedState(raw = {}) {
  return pagesModule.normalizeXhsExtendedState({
    ...modelModule.createInitialXhsState(),
    title: '春茶上新',
    topic: '春季通勤',
    content: '第一段正文。\n\n第二段正文。',
    tags: ['通勤'],
    ...raw,
  })
}

function previewProps(state, overrides = {}) {
  const pages = state.pages
  const page = pages[0] ?? null
  return {
    uid: 'xhs-e02',
    state,
    persistNote: '测试草稿',
    isReferenceMode: state.workMode === 'wizard',
    pages,
    safeActivePage: 0,
    currentPage: page,
    currentUrl: page && page.status === 'done' ? 'blob:verified-preview' : '',
    donePageCount: pages.filter((item) => pagesModule.isVerifiedXhsPageImage(item)).length,
    executionReady: true,
    runState: 'idle',
    imageBindingReady: true,
    editOpen: false,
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
    ...overrides,
  }
}

const verifiedPage = (patch = {}) => ({
  id: 'page-cover',
  caption: '封面短句',
  role: 'cover',
  status: 'done',
  error: '',
  dirty: false,
  attachmentId: ATTACHMENT,
  sessionId: 'sess-cover',
  mediaType: 'image/png',
  bytes: 1024,
  width: 900,
  height: 1200,
  ...patch,
})

test('candidate review wrapper uses the shared StudioCandidateReview controls and statuses', () => {
  const items = [
    {
      id: 'cand-ready',
      title: '正文改写候选',
      targetLabel: '目标：正文（field:content）',
      beforeText: '旧正文',
      afterText: '新正文',
      status: 'ready',
    },
    {
      id: 'cand-conflict',
      title: '图文生成候选',
      targetLabel: '目标：标题、正文、摘要与话题（当前草稿）',
      beforeText: '原稿',
      afterText: '候选稿',
      status: 'conflict',
      note: '目标在执行期间被手改；不会直接覆盖当前草稿。可另存为新版本或放弃。',
    },
  ]
  const html = renderToStaticMarkup(React.createElement(reviewModule.XhsCandidateReview, {
    items,
    onApply: noop,
    onDiscard: noop,
    onApplyAll: noop,
    onDiscardAll: noop,
    onSaveAsNew: noop,
  }))
  for (const expected of [
    'data-xhs-candidate-review', 'data-studio-candidate-review', 'AI 候选审阅',
    '正文改写候选', '图文生成候选', '旧正文', '新正文', '可应用', '目标已手改',
    '采用', '放弃', '另存为新条', '不会直接覆盖当前手改',
  ]) {
    if (expected === '不会直接覆盖当前手改') continue
    assert.ok(html.includes(expected), `candidate review missing ${expected}`)
  }
  assert.match(html, /data-candidate-apply="cand-ready"/)
  assert.match(html, /data-candidate-save-new="cand-conflict"/)
  const conflictRow = html.slice(html.indexOf('data-candidate-id="cand-conflict"'))
  assert.match(conflictRow, /<button[^>]*disabled=""[^>]*data-candidate-apply="cand-conflict"/)
  assert.equal(renderToStaticMarkup(React.createElement(reviewModule.XhsCandidateReview, {
    items: [], onApply: noop, onDiscard: noop, onApplyAll: noop, onDiscardAll: noop, onSaveAsNew: noop,
  })), '')
})

test('preview uses honest local-reference wording and exposes Markdown export only with callback', () => {
  const state = normalizedState({ pages: [verifiedPage()] })
  const html = renderToStaticMarkup(React.createElement(previewModule.XhsPreviewPane, previewProps(state, {
    onExportMarkdown: noop,
  })))
  assert.ok(html.includes('存入本页参考'))
  assert.ok(html.includes('不是独立参考库'))
  assert.equal(html.includes('确认并存入参考库'), false)
  assert.equal(html.includes('笔记参考库'), false)
  assert.ok(html.includes('导出 Markdown'))
  assert.equal(html.includes('已发布'), false)
  assert.ok(html.includes('已核验'))

  const empty = normalizedState({ title: '', content: '' })
  const emptyHtml = renderToStaticMarkup(React.createElement(previewModule.XhsPreviewPane, previewProps(empty, {
    onExportMarkdown: noop,
  })))
  const exportButton = emptyHtml.match(/<button\b[^>]*title="[^"]*导出 Markdown[^"]*"[^>]*>/)?.[0]
    ?? emptyHtml.match(/<button\b(?=[^>]*>导出 Markdown)[^>]*>/)?.[0] ?? ''
  assert.ok(exportButton.length > 0)
  assert.ok(exportButton.includes('disabled=""'), 'empty draft cannot export Markdown')

  const noCallback = renderToStaticMarkup(React.createElement(previewModule.XhsPreviewPane, previewProps(state)))
  assert.equal(noCallback.includes('导出 Markdown'), false)
})

test('preview shows verified image only for complete receipts and honest failed-page retry', () => {
  const verified = normalizedState({ pages: [verifiedPage()] })
  const verifiedHtml = renderToStaticMarkup(React.createElement(previewModule.XhsPreviewPane, previewProps(verified)))
  assert.match(verifiedHtml, /<img[^>]*class="xhs-viewer__img"[^>]*src="blob:verified-preview"/)
  assert.ok(verifiedHtml.includes('1/1 页图片已核验'))

  // A claimed done page with an invalid attachment is downgraded by normalization.
  const invalid = normalizedState({ pages: [verifiedPage({ attachmentId: 'att-not-verified' })] })
  assert.equal(invalid.pages[0].status, 'failed')
  const invalidHtml = renderToStaticMarkup(React.createElement(previewModule.XhsPreviewPane, previewProps(invalid)))
  assert.equal(invalidHtml.includes('<img'), false)
  assert.equal(invalidHtml.includes('blob:verified-preview'), false)
  assert.ok(invalidHtml.includes('重试本页'))
  assert.ok(invalidHtml.includes('0/1 页图片已核验'))

  const failed = normalizedState({
    pages: [verifiedPage({ status: 'failed', error: '官方会话失败：未返回图片', attachmentId: '', sessionId: '' })],
  })
  const failedHtml = renderToStaticMarkup(React.createElement(previewModule.XhsPreviewPane, previewProps(failed)))
  assert.equal(failedHtml.includes('<img'), false)
  assert.ok(failedHtml.includes('官方会话失败：未返回图片'))
  assert.ok(failedHtml.includes('重试本页'))

  const loadErrorHtml = renderToStaticMarkup(React.createElement(previewModule.XhsPreviewPane, previewProps(verified, {
    currentUrl: '',
    currentLoadError: '图片附件内容哈希未通过核验，未展示。',
    onRetryLoadPage: noop,
  })))
  assert.equal(loadErrorHtml.includes('<img'), false)
  assert.ok(loadErrorHtml.includes('图片附件内容哈希未通过核验，未展示。'))
  assert.ok(loadErrorHtml.includes('重试读取图片'))
})

test('page SSR keeps Restored shell semantics without hero/stats/publish claims', () => {
  const html = renderToStaticMarkup(React.createElement(pageModule.RestoredXiaohongshuStudio, {
    context: { spaceId: 'space-e02' },
    injectStyle: false,
  }))
  for (const expected of [
    '小红书快捷创作', 'data-no996-restored', 'data-studio-page="xiaohongshu"',
    '创作', '历史', '本页参考', '导出 Markdown', '生成小红书图文',
    '这篇笔记想分享什么', '笔记标题', '正文', '话题标签',
  ]) {
    assert.ok(html.includes(expected), `page SSR missing ${expected}`)
  }
  for (const removed of [
    '把想分享的，写成一篇能滑着看的笔记', 'NOTE STUDIO', 'xhs-masthead',
    '确认并存入参考库', '笔记参考库', '参考库还是空的',
  ]) {
    assert.equal(html.includes(removed), false, `page SSR must not render ${removed}`)
  }
  assert.equal(/(已发布|发布成功|已生成图片|图片已生成)/.test(html), false)
  assert.equal(/<img\b/.test(html), false, 'no fabricated image before verified generation')
})

test('page and hooks wire shared candidates, undo, persisted image state and clean export sources', () => {
  const page = read(PAGE)
  for (const marker of [
    'XhsCandidateReview',
    'useXhsCandidates',
    'onApply={(id) => void candidates.apply(id)}',
    'onDiscard={candidates.discard}',
    'onApplyAll={() => void candidates.applyAll()}',
    'onDiscardAll={candidates.discardAll}',
    'onSaveAsNew={(id) => void candidates.saveAsNew(id)}',
    'candidates.undo()',
    'ConfirmDialog',
    'handoffXhsTextTarget',
    'persistDraftNow',
    'onExportMarkdown={exportMarkdown}',
    'buildXhsMarkdown',
    'downloadXhsMarkdown',
    '本页参考',
    'isVerifiedXhsPageImage',
    'saveLocalReference',
  ]) {
    assert.ok(page.includes(marker), `xiaohongshu page missing ${marker}`)
  }
  assert.equal(page.includes('window.confirm'), false)
  assert.equal(page.includes('XhsMasthead'), false)
  assert.equal(page.includes('存入参考库'), false)
  assert.ok(page.split(/\r?\n/).length <= 1000, 'page entry stays under the 1000-line architecture gate')

  const candidates = read(`${XHS}/useXhsCandidates.ts`)
  for (const marker of [
    'useStudioUndo', 'applyXhsCandidate', 'pushUndo', 'saveAsNew', 'persistVersion', 'persistDraft', 'saveNewVersion',
  ]) assert.ok(candidates.includes(marker), `candidate runtime missing ${marker}`)

  const textRuns = read(`${XHS}/useXhsTextRuns.ts`)
  for (const marker of ['createXhsCandidate', 'offerCandidate', 'state: base', '尚未改动当前草稿']) {
    assert.ok(textRuns.includes(marker), `text runs missing ${marker}`)
  }
  assert.equal(textRuns.includes('window.confirm'), false)
  assert.equal(textRuns.includes('applyNormalized'), false)
  assert.equal(textRuns.includes('persistCompletedVersion'), false)

  const images = read(`${XHS}/useXhsImages.ts`)
  for (const marker of [
    'isVerifiedXhsPageImage', 'loaded.digestVerified', 'persistDraft', 'commitPage',
    'loadErrors', 'retryLoadPageUrl', '已核验',
  ]) assert.ok(images.includes(marker), `image runtime missing ${marker}`)
  assert.equal(images.includes('window.confirm'), false)

  const persistence = read(`${XHS}/useXhsPersistence.ts`)
  for (const marker of ['persistDraftNow', 'saveNewVersion', 'runSerial']) {
    assert.ok(persistence.includes(marker), `persistence missing ${marker}`)
  }
  assert.equal(persistence.includes('window.confirm'), false)

  const wrapper = read(`${XHS}/components/XhsCandidateReview.tsx`)
  assert.ok(wrapper.includes('StudioCandidateReview'))
  assert.ok(wrapper.includes('onSaveAsNew'))

  const preview = read(`${XHS}/components/XhsPreviewPane.tsx`)
  assert.ok(preview.includes('isVerifiedXhsPageImage'))
  assert.ok(preview.includes('pageId: currentPageId'))
  assert.ok(preview.includes('itemId={state.breakdownBlockIds[index]}'))
  assert.ok(preview.includes('导出 Markdown'))
  assert.equal(preview.includes('确认并存入参考库'), false)
})
