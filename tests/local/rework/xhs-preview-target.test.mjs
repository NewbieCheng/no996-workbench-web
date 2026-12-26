/**
 * SSR contract for Xiaohongshu per-page targeting controls.
 * No browser, storage, network, model or real image bytes are used.
 */
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { visualUiStub } from './visual-ui-stub.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const require = createRequire(resolve(repoRoot, 'package.json'))
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')

async function loadTs(relative) {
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

const paneModule = await loadTs('plugins/workbench-brand/src/client/studios/restored/xiaohongshu/components/XhsPreviewPane.tsx')
const pagesModule = await loadTs('plugins/workbench-brand/src/client/studios/restored/xiaohongshu/pages.ts')
const modelModule = await loadTs('plugins/workbench-brand/src/client/studios/restored/xiaohongshu/model.ts')
const ATTACHMENT_ID = `sha256:${'a'.repeat(64)}`

function fixturePage(patch = {}) {
  return {
    caption: '春茶封面短句',
    role: 'cover',
    status: 'done',
    error: '',
    dirty: false,
    attachmentId: ATTACHMENT_ID,
    sessionId: 'session-test-page-1',
    mediaType: 'image/png',
    bytes: 1024,
    width: 900,
    height: 1200,
    ...patch,
  }
}

function renderXhsPreview(options = {}) {
  const page = options.page ?? fixturePage()
  const raw = {
    ...modelModule.createInitialXhsState(),
    title: '春茶上新',
    topic: '春季通勤',
    content: '第一段正文\n\n第二段正文',
    pages: [page],
  }
  const state = pagesModule.normalizeXhsExtendedState(raw)
  const noop = () => {}
  return renderToStaticMarkup(React.createElement(paneModule.XhsPreviewPane, {
    uid: 'test-xhs',
    state,
    persistNote: '测试草稿',
    isReferenceMode: false,
    pages: state.pages,
    safeActivePage: 0,
    currentPage: page,
    currentUrl: options.currentUrl ?? 'blob:test-verified-page',
    donePageCount: page.status === 'done' ? 1 : 0,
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
    ...(options.onTargetRegion ? { onTargetRegion: noop } : {}),
    ...(options.onAttachCrop ? { onAttachCrop: noop } : {}),
  }))
}

test('SSR: default preview keeps its verified image markup and exposes no targeting controls without callbacks', () => {
  const html = renderXhsPreview()
  assert.match(html, /<img[^>]*class="xhs-viewer__img"[^>]*src="blob:test-verified-page"/)
  assert.ok(html.includes('春茶封面短句'))
  assert.equal(html.includes('data-xhs-target-frame'), false)
  assert.equal(html.includes('data-xhs-action="target-pick"'), false)
  assert.equal(html.includes('data-xhs-crop-preview'), false)
})

test('SSR: verified page exposes targeting action and exact-aspect image frame only with host callbacks', () => {
  const html = renderXhsPreview({ onTargetRegion: true, onAttachCrop: true })
  assert.ok(html.includes('data-xhs-action="target-pick"'))
  assert.match(html, /<button\b(?![^>]*disabled="")(?=[^>]*data-xhs-action="target-pick")[^>]*>/)
  assert.ok(html.includes(`data-xhs-target-frame="${ATTACHMENT_ID}"`))
  assert.match(html, /style="height:100%;aspect-ratio:900 \/ 1200"/)
  assert.ok(html.includes('src="blob:test-verified-page"'))
  assert.equal(html.includes('data-vc-region-picker'), false, 'picker only appears after explicit toggle')
  assert.equal(html.includes('data-xhs-crop-preview'), false, 'no crop preview is fabricated before a selection')
})

test('SSR: wide verified pages keep their real aspect and unfinished pages never expose targeting', () => {
  const wide = renderXhsPreview({
    onTargetRegion: true,
    page: fixturePage({ width: 1600, height: 900 }),
  })
  assert.ok(wide.includes(`data-xhs-target-frame="${ATTACHMENT_ID}"`))
  assert.match(wide, /style="width:100%;aspect-ratio:1600 \/ 900"/)

  const running = renderXhsPreview({
    onTargetRegion: true,
    onAttachCrop: true,
    currentUrl: '',
    page: fixturePage({ status: 'running', attachmentId: '', sessionId: '' }),
  })
  assert.equal(running.includes('data-xhs-target-frame'), false)
  assert.equal(running.includes('data-xhs-crop-preview'), false)
  assert.match(running, /<button\b(?=[^>]*disabled="")(?=[^>]*data-xhs-action="target-pick")[^>]*>/)
})
