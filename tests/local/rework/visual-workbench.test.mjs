/**
 * Pure Node coverage for the visual split: summary selectors are pure and the
 * extracted left-pane/topbar views stay controlled, SSR-renderable and honest.
 */
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { visualUiStub } from './visual-ui-stub.mjs'
import {
  createDefaultDetailState,
  createDefaultPosterRemakeState,
  createDefaultPostersState,
  createDefaultProductImagesState,
  visualOptionLabel,
  PRODUCT_IMAGE_RATIO_OPTIONS,
  POSTER_TEMPLATES,
  REMAKE_SCOPE_OPTIONS,
  DETAIL_STRUCTURES,
} from '../../../plugins/workbench-brand/src/client/studios/pages/visual-model.ts'
import {
  detailSummary,
  posterRemakeSummary,
  postersSummary,
  productImagesSummary,
} from '../../../plugins/workbench-brand/src/client/studios/restored/visual/summaries.ts'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const require = createRequire(resolve(repoRoot, 'package.json'))
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const RESTORED = 'plugins/workbench-brand/src/client/studios/restored'

async function load(relative) {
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

test('visual summaries derive purely from state and update with each page field', () => {
  const product = createDefaultProductImagesState()
  assert.deepEqual(productImagesSummary(product), [
    visualOptionLabel(PRODUCT_IMAGE_RATIO_OPTIONS, product.params.ratio),
    productImagesSummary(product)[1],
    productImagesSummary(product)[2],
  ])
  assert.equal(productImagesSummary({ ...product, keepFeatures: '不变' }).length, 3)

  const posters = createDefaultPostersState()
  assert.equal(postersSummary(posters)[0], visualOptionLabel(POSTER_TEMPLATES, posters.templateId))
  const remake = createDefaultPosterRemakeState()
  assert.equal(posterRemakeSummary(remake)[1], visualOptionLabel(REMAKE_SCOPE_OPTIONS, remake.params.scope))
  const detail = createDefaultDetailState()
  assert.equal(detailSummary(detail)[0], visualOptionLabel(DETAIL_STRUCTURES, detail.structureId))
  assert.match(detailSummary(detail)[2], /^\d+ 屏$/)
  assert.match(detailSummary({ ...detail, screens: [] })[2], /^0 屏$/)
})

test('VisualLeftPane renders controlled notices, running cancel and handoff states without state', async () => {
  const { VisualLeftPane } = await load(`${RESTORED}/visual/VisualLeftPane.tsx`)
  const base = {
    persistError: '草稿保存状态：示例冲突',
    notice: '已回填文字方案',
    handoffState: 'idle',
    running: false,
    studioReady: false,
    executionReason: '未配置模型',
    handoffAvailable: true,
    onGenerate: () => {}, onCancel: () => {}, onHandoff: () => {},
    children: React.createElement('p', { 'data-field': 'product' }, '字段内容'),
  }
  const idle = renderToStaticMarkup(React.createElement(VisualLeftPane, base))
  assert.ok(idle.includes('草稿保存状态：示例冲突'))
  assert.ok(idle.includes('已回填文字方案'))
  assert.ok(idle.includes('字段内容'))
  assert.ok(idle.includes('AI 执行未就绪'))
  assert.ok(idle.includes('未配置模型'))
  assert.ok(idle.includes('仅带到 AI 对话'))
  assert.equal(idle.includes('取消执行'), false)

  const running = renderToStaticMarkup(React.createElement(VisualLeftPane, {
    ...base, running: true, studioReady: true, handoffState: 'sending', handoffAvailable: true,
  }))
  assert.ok(running.includes('取消执行'))
  assert.ok(running.includes('执行中…'))
  assert.ok(running.includes('正在带入 AI 对话…'))
  assert.equal(running.includes('>仅带到 AI 对话<'), false)

  const failed = renderToStaticMarkup(React.createElement(VisualLeftPane, { ...base, handoffState: 'error' }))
  assert.ok(failed.includes('role="alert"'))
  assert.ok(failed.includes('未能带入 AI 对话'))
})

test('TopbarControls stays controlled and exposes each page dropdown labels', async () => {
  const topbar = await load(`${RESTORED}/visual/TopbarControls.tsx`)
  const noop = () => {}
  const common = { view: 'work', onViewChange: noop, historyCount: 2, update: noop }
  const product = createDefaultProductImagesState()
  const productHtml = renderToStaticMarkup(React.createElement(topbar.ProductImagesTopbar, { ...common, state: product }))
  assert.ok(productHtml.includes('图片比例'))
  assert.ok(productHtml.includes('画面风格'))

  const posters = createDefaultPostersState()
  const postersHtml = renderToStaticMarkup(React.createElement(topbar.PostersTopbar, { ...common, state: posters }))
  assert.ok(postersHtml.includes('海报模板'))
  assert.ok(postersHtml.includes('海报比例'))

  const remake = createDefaultPosterRemakeState()
  const remakeHtml = renderToStaticMarkup(React.createElement(topbar.PosterRemakeTopbar, { ...common, state: remake }))
  for (const label of ['替换范围', '比例', '色调']) assert.ok(remakeHtml.includes(label), label)

  const detail = createDefaultDetailState()
  const detailHtml = renderToStaticMarkup(React.createElement(topbar.DetailTopbar, {
    ...common, state: detail, onStructureChange: noop,
  }))
  assert.ok(detailHtml.includes('详情结构'))
  assert.ok(detailHtml.includes('语气风格'))
})
