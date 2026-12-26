/**
 * SSR contract for the titles workspace's real-state summary and result list.
 * No browser, clipboard, network, host execution or model calls.
 */
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { visualUiStub } from './visual-ui-stub.mjs'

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

const workspace = await loadTsx('plugins/workbench-brand/src/client/studios/restored/titles/components/TitlesWorkspace.tsx')
const resultPanel = await loadTsx('plugins/workbench-brand/src/client/studios/restored/titles/components/TitlesResultPanel.tsx')
const { TitlesMetrics, TitlesRelay } = workspace

const ITEMS = [
  { id: 'ai-1', text: '通勤杯不洒，早八更从容', origin: 'ai' },
  { id: 'manual-1', text: '手动写下的第二条标题', origin: 'manual' },
  { id: 'ai-2', text: 'AI 回填的第三条标题', origin: 'ai' },
  { id: 'plain-1', text: '没有来源字段的本地草稿' },
]

test('titles metrics stay hidden without real drafts and show only provable counts', () => {
  assert.equal(renderToStaticMarkup(React.createElement(TitlesMetrics, { items: [], selectedId: null })), '')

  const html = renderToStaticMarkup(React.createElement(TitlesMetrics, {
    items: ITEMS,
    selectedId: 'manual-1',
  }))
  assert.match(html, /data-tl-metric="total"[\s\S]*?<dd[^>]*>4 条<\/dd>/)
  assert.match(html, /data-tl-metric="ai"[\s\S]*?<dd[^>]*>2 条<\/dd>/)
  assert.match(html, /data-tl-metric="manual"[\s\S]*?<dd[^>]*>2 条<\/dd>/)
  assert.match(html, /data-tl-metric="target"[\s\S]*?<dd[^>]*>已选<\/dd>/)
  assert.ok(html.includes('第 2 条 · 手动草稿'))
  for (const fake of [
    '首选综合分', '预估点击率', '可信度', '最优曲线', '迭代轮次',
    '阈值 85', '上限 3 轮', '尚无结果', '尚无候选', '模型评审', '—',
  ]) {
    assert.equal(html.includes(fake), false, `metrics must not render fabricated placeholder ${fake}`)
  }

  const unselected = renderToStaticMarkup(React.createElement(TitlesMetrics, {
    items: ITEMS,
    selectedId: 'missing',
  }))
  assert.match(unselected, /data-tl-metric="target"[\s\S]*?<dd[^>]*>未选<\/dd>/)
  assert.ok(unselected.includes('在候选卡片中指定'))
})

test('titles status summary follows real run, handoff, selection and availability state', () => {
  const noop = () => {}
  const base = {
    items: [],
    selectedId: null,
    runState: 'idle',
    runMessage: '',
    handoffState: 'idle',
    handoffAvailable: true,
    studioReady: true,
    savingHistory: false,
    historyReady: true,
    onSaveVersion: noop,
    onOpenHistory: noop,
    onClearTarget: noop,
  }
  const idle = renderToStaticMarkup(React.createElement(TitlesRelay, base))
  for (const expected of [
    '创作状态', '尚未运行 AI', '0 条', '尚无标题草稿',
    '未选择', '尚未带入', '填写受众与主题后可生成新标题',
    '可将整份草稿或单条标题「带到 AI 对话」',
    '保存版本', '查看历史',
  ]) {
    assert.ok(idle.includes(expected), `idle summary missing ${expected}`)
  }
  assert.equal(idle.includes('取消改写目标'), false)
  for (const fake of [
    '接力过程', '第 0 轮', '待接入', '首选综合分', '预估点击率',
    '可信度', '最优曲线', '迭代轮次', '尚无生成结果', '—',
  ]) {
    assert.equal(idle.includes(fake), false, `summary must not render placeholder ${fake}`)
  }

  const running = renderToStaticMarkup(React.createElement(TitlesRelay, {
    ...base,
    items: ITEMS,
    selectedId: 'ai-1',
    runState: 'running',
    runMessage: '正在创建官方会话并生成标题…',
    handoffAvailable: false,
  }))
  assert.ok(running.includes('AI 运行中'))
  assert.ok(running.includes('正在创建官方会话并生成标题…'))
  assert.ok(running.includes('4 条'))
  assert.ok(running.includes('AI 回填 2 条 · 手动草稿 2 条'))
  assert.ok(running.includes('第 1 条'))
  assert.ok(running.includes(ITEMS[0].text))
  assert.ok(running.includes('取消改写目标'))
  assert.ok(running.includes('入口不可用'))
  assert.ok(running.includes('当前宿主未提供原生对话入口'))

  const saving = renderToStaticMarkup(React.createElement(TitlesRelay, {
    ...base,
    items: ITEMS.slice(0, 1),
    selectedId: 'ai-1',
    savingHistory: true,
    historyReady: true,
  }))
  assert.ok(saving.includes('正在保存…'))
  assert.ok(saving.includes('正在保存当前草稿为历史版本'))

  const unavailable = renderToStaticMarkup(React.createElement(TitlesRelay, {
    ...base,
    historyReady: false,
  }))
  assert.ok(unavailable.includes('保存版本'))
  assert.ok(unavailable.includes('业务存储尚未就绪，暂不能保存历史版本'))

  const failed = renderToStaticMarkup(React.createElement(TitlesRelay, {
    ...base,
    runState: 'error',
    runMessage: '执行失败：网络中断。现有草稿未改变。',
    handoffState: 'error',
    studioReady: false,
  }))
  assert.ok(failed.includes('执行未完成'))
  assert.ok(failed.includes('执行失败：网络中断。现有草稿未改变。'))
  assert.ok(failed.includes('带入未成功'))
  assert.ok(failed.includes('本地草稿已保留，可稍后重试。'))
  assert.ok(failed.includes('AI 生成当前未就绪，可先手写或编辑本地草稿。'))
})

function renderPanel(overrides = {}) {
  const noop = () => {}
  return renderToStaticMarkup(React.createElement(resultPanel.TitlesResultPanel, {
    uid: 'titles-ssr',
    method: { itemMaxLength: 40, itemPlaceholder: '写一条标题', addLabel: '添加草稿' },
    platform: '小红书',
    items: ITEMS.slice(0, 2),
    selectedId: 'manual-1',
    editingId: null,
    editingText: '',
    copiedId: null,
    newTitle: '',
    onCopyAll: noop,
    onResetAll: noop,
    onToggleSelect: noop,
    onStartEdit: noop,
    onEditingTextChange: noop,
    onCancelEdit: noop,
    onSaveEdit: noop,
    onRemoveItem: noop,
    onCopyItem: noop,
    onNewTitleChange: noop,
    onAddItem: noop,
    onTargetItem: async () => ({ ok: true, message: 'never' }),
    ...overrides,
  }))
}

test('titles result panel keeps real candidate actions and omits the unbacked chart view', () => {
  const html = renderPanel()
  for (const expected of [
    '标题候选', '2 条草稿', ITEMS[0].text, ITEMS[1].text,
    'AI 回填', '手动草稿', '已选为改写目标', '设为改写目标',
    '指哪改', '复制', '编辑', '删除', '复制全部', '重置全部',
    '写一条自己的标题草稿', '添加草稿',
  ]) {
    assert.ok(html.includes(expected), `result panel missing ${expected}`)
  }
  for (const removed of [
    '进化图', '尚无生成结果', '暂无可展示的标题评分', '候选列表',
    '标题结果视图', 'role="tablist"', '尚未生成', '—',
  ]) {
    assert.equal(html.includes(removed), false, `result panel must not render ${removed}`)
  }

  const empty = renderPanel({ items: [], selectedId: null })
  assert.ok(empty.includes('尚无草稿'))
  assert.ok(empty.includes('还没有标题草稿'))
  assert.equal(empty.includes('进化图'), false)
  assert.equal(empty.includes('尚无生成结果'), false)
})

test('titles wiring uses live state for the summary and keeps history and targeted handoff', () => {
  const source = readSource('plugins/workbench-brand/src/client/studios/restored/titles.tsx')
  for (const marker of [
    '<TitlesMetrics items={items} selectedId={selectedId} />',
    '<TitlesRelay',
    'items={items}',
    'selectedId={selectedId}',
    'runState={runState}',
    'runMessage={runMessage}',
    'handoffState={handoffState}',
    'handoffAvailable={handoffAvailable}',
    'studioReady={studioReady}',
    'savingHistory={history.saving}',
    "historyReady={history.status === 'ready'}",
    'onSaveVersion={() => void saveCurrentVersion()}',
    "onOpenHistory={() => setPageView('history')}",
    'onClearTarget={() => setSelectedNow(null)}',
    '<StudioHistoryView',
    'onTargetItem={typeof actions?.bringToConversation === \'function\' ? handleItemTarget : undefined}',
    'onCopyItem={(item) => void handleCopy(item)}',
    'onSaveEdit={(event, id) => saveEdit(event, id)}',
    'onRemoveItem={removeItem}',
  ]) {
    assert.ok(source.includes(marker), `titles wiring missing ${marker}`)
  }
  for (const removed of ['TitlesZoomDialog', 'TitlesChartSvg', 'resultView', 'resultTabs', '进化图', 'zoomed']) {
    assert.equal(source.includes(removed), false, `titles wiring still references ${removed}`)
  }
  assert.equal(existsSync(resolve(repoRoot, 'plugins/workbench-brand/src/client/studios/restored/titles/components/TitlesChartSvg.tsx')), false)
  assert.equal(existsSync(resolve(repoRoot, 'plugins/workbench-brand/src/client/studios/restored/titles/components/TitlesZoomDialog.tsx')), false)

  const workspaceSource = readSource('plugins/workbench-brand/src/client/studios/restored/titles/components/TitlesWorkspace.tsx')
  assert.ok(workspaceSource.includes('if (items.length === 0) return null'))
  assert.equal(workspaceSource.includes('RELAY_STAGES'), false)
  const css = readSource('plugins/workbench-brand/src/client/studios/restored/titles.css')
  for (const removed of ['tl-chart', 'tl-zoom', 'tl-stage', 'tl-tabs', 'tl-tab']) {
    assert.equal(css.includes(removed), false, `titles css still defines removed ${removed}`)
  }
})
