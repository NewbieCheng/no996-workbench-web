/**
 * Pure Node (SSR) coverage for the extracted extension views:
 * InstallPanel / CapturePanel / MaterialsPanel + MaterialDetailView / MaterialsPanel.
 * No browser, network, host storage or real model is involved.
 */
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const require = createRequire(resolve(repoRoot, 'package.json'))
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const RESTORED = 'plugins/workbench-brand/src/client/studios/restored'
const EXT = `${RESTORED}/extension`

const primitivesIconNames = [
  'IconCheckOutlineRegular',
  'IconChevronDownOutlineRegular',
  'IconChevronLeftOutlineRegular',
  'IconChevronRightOutlineRegular',
  'IconCloseOutlineRegular',
  'IconInfoOutlineRegular',
  'IconSearchOutlineRegular',
  'IconWarningOutlineRegular',
]
const primitivesSource = [
  "import * as React from 'react'",
  'const h = React.createElement',
  "const icon = (name) => function Icon(props) { return h('span', { 'data-stub-icon': name, className: props && props.className, 'aria-hidden': 'true' }) }",
  ...primitivesIconNames.map((name) => `export const ${name} = icon(${JSON.stringify(name)})`),
  "export function Tooltip(props) { return h('span', { 'data-stub-tooltip': props.label }, props.children) }",
  "export function Switch(props) { return h('button', { type: 'button', role: 'switch', 'aria-checked': props.checked, disabled: props.disabled, className: props.className, onClick: () => props.onChange && props.onChange(!props.checked) }, props.label || '') }",
  'export function Modal(props) {',
  "  if (!props.open) return null",
  "  return h('div', { 'data-stub-modal': 'open', 'data-modal-title': props.title, className: props.className }, h('h2', null, props.title), props.children, props.footer || null)",
  '}',
].join('\n')
const primitivesStub = {
  name: 'extension-views-primitives',
  setup(buildApi) {
    buildApi.onResolve({ filter: /^@deepseek-ai\/dsh-client-ui-primitives$/ }, () => ({
      path: 'primitives',
      namespace: 'extension-views-primitives',
    }))
    buildApi.onLoad({ filter: /.*/, namespace: 'extension-views-primitives' }, () => ({
      contents: primitivesSource,
      loader: 'js',
      resolveDir: repoRoot,
    }))
  },
}

async function load(relative) {
  const result = await build({
    entryPoints: [resolve(repoRoot, relative)],
    bundle: true, write: false, format: 'cjs', platform: 'node', target: 'node20',
    jsx: 'automatic', loader: { '.css': 'text' },
    external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/server'],
    plugins: [primitivesStub],
    define: { 'process.env.NODE_ENV': '"production"' },
    logLevel: 'silent',
  })
  const module = { exports: {} }
  new Function('require', 'module', 'exports', result.outputFiles[0].text)(require, module, module.exports)
  return module.exports
}

const options = await load(`${EXT}/options.ts`)
const materialsModel = await load(`${EXT}/materials.ts`)
const { InstallPanel } = await load(`${EXT}/views/InstallPanel.tsx`)
const { CapturePanel } = await load(`${EXT}/views/CapturePanel.tsx`)
const { MaterialsPanel } = await load(`${EXT}/views/MaterialsPanel.tsx`)

const noop = () => {}
const SAMPLE_MATERIALS = [
  { id: 'm1', label: '春茶产品资料', version: 'v3', hint: '清香型\n礼盒装' },
  { id: 'm1', label: '春茶产品资料', version: 'v3', hint: '重复条目' },
  { id: 'm2', label: '春季海报', version: '', hint: '' },
  { id: '', label: '无效条目', version: 'v1', hint: '' },
]
const normalized = materialsModel.normalizeMaterials(SAMPLE_MATERIALS)

function captureForm(overrides = {}) {
  const draft = options.normalizeExtensionDraft(null, new Set(['m1@v3', 'm2']))
  const { query, onlySelected, viewMode, selectedKeys, activeKey, organizedText, ...rest } = draft
  return { ...rest, settingsOpen: false, ...overrides }
}

test('InstallPanel SSR stays honest and tutorial-only without capture or material panels', () => {
  const html = renderToStaticMarkup(React.createElement(InstallPanel, {
    uid: 'u', entriesCount: 3, tutorialStep: 'open',
    onSelectTutorialStep: noop, onViewMaterials: noop,
  }))
  assert.ok(html.includes('data-rext-panel="install"'))
  assert.ok(html.includes('扩展连接'))
  assert.ok(html.includes('未检测插件状态'))
  assert.ok(html.includes('浏览器安装教程'))
  assert.ok(html.includes('管理扩展'))
  assert.ok(html.includes('3 条'))
  for (const step of options.TUTORIAL_STEPS) {
    assert.ok(html.includes(`data-rext-tutorial-step="${step.id}"`), `missing tutorial step ${step.id}`)
  }
  assert.equal(html.includes('data-rext-panel="capture"'), false)
  assert.equal(html.includes('data-rext-panel="materials"'), false)
  assert.equal(html.includes('data-rext-capture-result'), false)
  assert.equal(/(已生成|生成成功|发布成功|已发布|已排期)/.test(html), false)
  assert.equal(/<(img|video|audio)\b/i.test(html), false)
  assert.equal(/https?:\/\//.test(html.replaceAll('http://www.w3.org/2000/svg', '')), false)

  const sync = renderToStaticMarkup(React.createElement(InstallPanel, {
    uid: 'u', entriesCount: 0, tutorialStep: 'sync',
    onSelectTutorialStep: noop, onViewMaterials: noop,
  }))
  assert.ok(sync.includes('当前阶段说明'))
  assert.ok(sync.includes('不会发起任何通信'))
})

test('CapturePanel SSR keeps platform filters, local-only forms and the honest empty result', () => {
  const baseProps = {
    uid: 'u', captureDisabledId: 'u-capture', settingsBodyId: 'u-settings',
    capture: captureForm({ settingsOpen: true }), onPatch: noop, onSelectPlatform: noop,
    entriesCount: 3, onViewMaterials: noop,
  }
  const html = renderToStaticMarkup(React.createElement(CapturePanel, baseProps))
  assert.ok(html.includes('data-rext-panel="capture"'))
  assert.ok(html.includes('采集关键词'))
  assert.ok(html.includes('尚无采集结果'))
  assert.ok(html.includes('不会生成示例作品'))
  assert.ok(html.includes('查看素材库（3）'))
  assert.ok(html.includes('data-rext-capture-result="empty"'))
  for (const platform of options.PLATFORMS) {
    assert.ok(html.includes(`data-rext-platform="${platform.id}"`), `missing platform ${platform.id}`)
  }
  assert.ok(html.includes('登录态待接入'))
  // 小红书 is the default platform: only its two filter fields render.
  assert.ok(html.includes('>笔记</span>'))
  assert.ok(html.includes('>范围</span>'))
  assert.equal(html.includes('>内容形式</span>'), false)
  assert.equal(html.includes('>视频时长</span>'), false)
  assert.equal(html.includes('开始抓取（待接入）'), true)
  assert.equal(/(已生成|采集成功|抓取成功|发布成功)/.test(html), false)
  assert.equal(/<(img|video|audio)\b/i.test(html), false)

  const douyin = renderToStaticMarkup(React.createElement(CapturePanel, {
    ...baseProps, capture: captureForm({ platform: 'douyin', settingsOpen: true }),
  }))
  assert.ok(douyin.includes('>内容形式</span>'))
  assert.ok(douyin.includes('>视频时长</span>'))
  assert.equal(douyin.includes('>笔记</span>'), false)

  const links = renderToStaticMarkup(React.createElement(CapturePanel, {
    ...baseProps, capture: captureForm({ captureMode: 'links', urlInput: 'a\nb\n' }),
  }))
  assert.ok(links.includes('作品链接直接采集'))
  assert.ok(links.includes('已输入 2 条链接'))
  assert.equal(links.includes('采集关键词'), false)
  assert.equal(links.includes('开始采集（待接入）'), true)
  assert.equal(links.includes('data-rext-capture-result="empty"'), true)
  assert.equal(links.includes('不会产生采集任务'), true)
})

test('MaterialsPanel library SSR shows dedup note, controlled actions and empty states', () => {
  const common = {
    uid: 'u', materialsNoteId: 'u-materials-note', query: '', onlySelected: false,
    viewMode: 'grid', runState: 'idle', runMessage: '', handoffState: 'idle', handoffMessage: '',
    studioReady: false, executionReason: '未配置模型', onOrganizedTextChange: noop,
    onQueryChange: noop, onOnlySelectedChange: noop, onViewModeChange: noop,
    onToggleSelected: noop, onClearSelection: noop, onOpenDetail: noop, onCloseDetail: noop,
    onSwitchToCapture: noop, onOrganize: noop, onAbort: noop, onHandoff: noop,
  }
  const entries = normalized.entries
  const libraryHtml = renderToStaticMarkup(React.createElement(MaterialsPanel, {
    ...common, materials: normalized, entries, visibleEntries: entries,
    selectedKeys: new Set(['m1@v3']), selectedCount: 1, activeEntry: null,
    activeEntryIndex: -1, activeSelected: false, organizedText: '手写整理笔记',
  }))
  assert.ok(libraryHtml.includes('data-rext-panel="materials"'))
  assert.ok(libraryHtml.includes('手写整理笔记'))
  assert.ok(libraryHtml.includes('data-rext-organized-text'))
  assert.ok(libraryHtml.includes('data-rext-materials-list="grid"'))
  assert.ok(libraryHtml.includes('显示 2 / 2 条 · 已选 1 条'))
  assert.ok(libraryHtml.includes('已忽略 1 条无效引用、合并 1 条重复引用（同一 ID 与版本只显示一次）；未伪造缺失素材。'))
  assert.ok(libraryHtml.includes('data-rext-material-key="m1@v3"'))
  assert.equal(libraryHtml.includes('data-rext-material-key="m1@v3"') && (libraryHtml.match(/data-rext-material-key=/g) || []).length, 2)
  assert.ok(libraryHtml.includes('data-rext-handoff='))
  assert.ok(libraryHtml.includes('data-rext-primary='))
  assert.ok(libraryHtml.includes('AI 整理素材（仅文本）'))
  assert.ok(libraryHtml.includes('未配置模型'))
  assert.equal(libraryHtml.includes('浏览器安装教程'), false, 'tutorial must never leak into materials')
  assert.equal(libraryHtml.includes('data-rext-panel="install"'), false)
  assert.equal(/(已采集|采集成功|上传成功|发布成功)/.test(libraryHtml), false)

  const detailHtml = renderToStaticMarkup(React.createElement(MaterialsPanel, {
    ...common, materials: normalized, entries, visibleEntries: entries,
    selectedKeys: new Set(['m1@v3']), selectedCount: 1, activeEntry: entries[0],
    activeEntryIndex: 0, activeSelected: true, organizedText: '',
  }))
  assert.ok(detailHtml.includes('data-rext-material-detail="m1@v3"'))
  assert.ok(detailHtml.includes('返回素材库'))
  assert.ok(detailHtml.includes('素材预览 · 占位'))
  assert.ok(detailHtml.includes('未提供媒体附件（图片 / 视频预览待接入）'))
  assert.ok(detailHtml.includes('已勾选'))
  assert.ok(detailHtml.includes('仅带到 AI 对话（1）'))
  assert.equal(detailHtml.includes('data-rext-materials-list'), false)
  assert.equal(detailHtml.includes('浏览器安装教程'), false)
  assert.equal(/<(img|video|audio)\b/i.test(detailHtml), false)

  const emptyHtml = renderToStaticMarkup(React.createElement(MaterialsPanel, {
    ...common, materials: { entries: [], invalidCount: 0, duplicateCount: 0 },
    entries: [], visibleEntries: [], selectedKeys: new Set(), selectedCount: 0,
    activeEntry: null, activeEntryIndex: -1, activeSelected: false, organizedText: '',
  }))
  assert.ok(emptyHtml.includes('暂无可用素材引用'))
  assert.ok(emptyHtml.includes('不会伪造素材库或示例素材'))
  assert.ok(emptyHtml.includes('查看爆款采集（待接入）'))
})
