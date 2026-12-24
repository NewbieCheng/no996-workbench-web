/**
 * Panorama right-rail widget panel: pure layout model + SSR contracts.
 *
 * No browser, network or DSH process is used. The model is bundled with
 * esbuild and exercised with an in-memory storage double; SSR renders the real
 * PanoramaActivityRail with react-dom/server.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const require = createRequire(resolve(repoRoot, 'package.json'))
const read = (relative) => readFileSync(resolve(repoRoot, relative), 'utf8')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const STAGE3 = 'plugins/workbench-brand/src/client/stage3'

const primitivesStub = (() => {
  const Icon = (props) => React.createElement('svg', { 'aria-hidden': 'true', ...props })
  return {
    IconCheckOutlineRegular: Icon,
    IconChevronDownOutlineRegular: Icon,
    IconChevronLeftOutlineRegular: Icon,
    IconChevronRightOutlineRegular: Icon,
    IconCloseOutlineRegular: Icon,
    IconInfoOutlineRegular: Icon,
    IconSearchOutlineRegular: Icon,
    IconWarningOutlineRegular: Icon,
    Modal: ({ open, children }) => (open ? React.createElement('div', null, children) : null),
    Tooltip: ({ children }) => children ?? null,
  }
})()

async function loadModule(relative) {
  const result = await build({
    entryPoints: [resolve(repoRoot, relative)],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    target: 'node20',
    jsx: 'automatic',
    loader: { '.css': 'text', '.webp': 'dataurl', '.png': 'dataurl', '.svg': 'text' },
    external: [
      'react',
      'react/jsx-runtime',
      'react-dom',
      'react-dom/server',
      '@deepseek-ai/dsh-client-ui-primitives',
    ],
    logLevel: 'silent',
  })
  const module = { exports: {} }
  const customRequire = (id) => {
    if (id === '@deepseek-ai/dsh-client-ui-primitives') return primitivesStub
    return require(id)
  }
  new Function('require', 'module', 'exports', result.outputFiles[0].text)(customRequire, module, module.exports)
  return module.exports
}

const model = await loadModule(`${STAGE3}/panorama/widgets/model.ts`)
const rail = await loadModule(`${STAGE3}/panorama/PanoramaActivityRail.tsx`)
const html = (Component, props) => renderToStaticMarkup(React.createElement(Component, props))

function makeStorage(seed = {}) {
  const map = new Map(Object.entries(seed))
  return {
    map,
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => { map.set(key, String(value)) },
    removeItem: (key) => { map.delete(key) },
  }
}

const baseProps = {
  isDemo: true,
  reviews: [
    {
      id: 'r1',
      taskId: 't1',
      departmentId: 'dept-content',
      departmentName: '内容部',
      roleId: 'role-copy',
      title: '春季上新标题终稿',
      subtitle: '待确认 3 条备选标题',
      status: 'pending',
      deliverableSummary: '3 条标题',
    },
  ],
  pendingCount: 1,
  recentTasks: [
    { id: 't1', title: '写上新标题', status: 'in_progress', statusLabel: '执行中', ownerName: '文案专员', revision: 2 },
  ],
  logs: [],
  paused: false,
  onSelectRole: () => {},
  onOpenTaskCenter: () => {},
  onDecideReview: () => {},
  onCollapseRail: () => {},
}

function makeSnapshot(overrides = {}) {
  return {
    source: 'live',
    scenarioTitle: '真实快照',
    scenarioSubtitle: '',
    ownerTitle: '老板',
    ownerSubtitle: '',
    advisor: { name: '总参谋甲', statusText: '等待新指示', active: false },
    dispatcher: { name: '调度员乙', statusText: '队列为空', active: true },
    kpi: {
      departmentsCount: 6, rolesCount: 18, knowledgeAssets: 42, pendingReviews: 2,
      runningCount: 3, completedCount: 7, connectedSources: 1, totalSources: 2,
    },
    departments: [
      { id: 'dept-biz', name: '商务部', badgeChar: '', summary: '', accent: '#3366ff', memberRoleIds: [] },
      { id: 'dept-content', name: '内容部', badgeChar: '', summary: '', accent: '#22aa88', memberRoleIds: [] },
    ],
    agents: [],
    edges: [],
    reviews: [],
    events: [],
    groupMessages: [],
    ...overrides,
  }
}

const logEntry = {
  id: 'log-1', category: 'agent', title: '派发任务', summary: '派给内容部', actor: '调度员',
  status: 'ok', timestamp: '10:01',
}

/* -------------------------------------------------------------------------- */
/* Pure model                                                                  */
/* -------------------------------------------------------------------------- */

test('widget model defaults to reviews + recentTasks only', () => {
  const config = model.defaultWidgetsConfig()
  assert.equal(config.version, 1)
  assert.equal(config.railWidth, 292)
  assert.deepEqual(config.widgets.map((w) => w.id), ['reviews', 'recentTasks', 'team', 'logs'])
  assert.deepEqual(config.widgets.filter((w) => w.visible).map((w) => w.id), ['reviews', 'recentTasks'])
  assert.ok(config.widgets.every((w) => w.width === null && w.height === null))
  assert.deepEqual(model.PANO_WIDGET_TITLES, {
    reviews: '等你审阅', recentTasks: '最近任务', team: '团队概览', logs: '运行日志',
  })
  assert.deepEqual(model.availableWidgetIds({ hasSnapshot: false, showLogs: false, logCount: 0 }), ['reviews', 'recentTasks'])
  assert.deepEqual(model.availableWidgetIds({ hasSnapshot: true, showLogs: false, logCount: 5 }), ['reviews', 'recentTasks', 'team'])
  assert.deepEqual(model.availableWidgetIds({ hasSnapshot: false, showLogs: true, logCount: 0 }), ['reviews', 'recentTasks'])
  assert.deepEqual(model.availableWidgetIds({ hasSnapshot: true, showLogs: true, logCount: 2 }), ['reviews', 'recentTasks', 'team', 'logs'])
})

test('widget model removes and re-adds without duplicates or data loss', () => {
  let config = model.setWidgetSize(model.defaultWidgetsConfig(), 'recentTasks', { width: 260, height: 180 })
  config = model.removeWidget(config, 'recentTasks')
  const hidden = config.widgets.find((w) => w.id === 'recentTasks')
  assert.equal(hidden.visible, false)
  assert.equal(hidden.width, 260)
  assert.equal(hidden.height, 180)
  assert.deepEqual(model.widgetsInVisibleOrder(config, ['reviews', 'recentTasks', 'team', 'logs']), ['reviews'])

  config = model.addWidget(config, 'recentTasks')
  const restored = config.widgets.find((w) => w.id === 'recentTasks')
  assert.equal(restored.visible, true)
  assert.equal(restored.width, 260)
  assert.equal(restored.height, 180)
  assert.equal(config.widgets.filter((w) => w.id === 'recentTasks').length, 1)
  assert.deepEqual(model.widgetsInVisibleOrder(config, ['reviews', 'recentTasks', 'team', 'logs']), ['reviews', 'recentTasks'])

  const again = model.addWidget(config, 'recentTasks')
  assert.equal(again.widgets.filter((w) => w.id === 'recentTasks').length, 1)
  assert.deepEqual(again.widgets.map((w) => w.id), config.widgets.map((w) => w.id))
  assert.equal(model.removeWidget(config, 'unknown').widgets.length, config.widgets.length)
})

test('widget model keeps hidden config when availability drops and restores it', () => {
  let config = model.addWidget(model.defaultWidgetsConfig(), 'team')
  config = model.addWidget(config, 'logs')
  const all = ['reviews', 'recentTasks', 'team', 'logs']
  assert.deepEqual(model.widgetsInVisibleOrder(config, all), all)

  const availableNoSnapshot = model.availableWidgetIds({ hasSnapshot: false, showLogs: true, logCount: 3 })
  assert.deepEqual(model.widgetsInVisibleOrder(config, availableNoSnapshot), ['reviews', 'recentTasks', 'logs'])
  const libraryNoSnapshot = model.libraryWidgetIds(config, availableNoSnapshot)
  assert.deepEqual(libraryNoSnapshot, ['reviews', 'recentTasks', 'logs'])
  assert.equal(config.widgets.find((w) => w.id === 'team').visible, true, 'stored preference untouched')

  const availableNormal = model.availableWidgetIds({ hasSnapshot: true, showLogs: false, logCount: 0 })
  assert.deepEqual(model.widgetsInVisibleOrder(config, availableNormal), ['reviews', 'recentTasks', 'team'])
  assert.deepEqual(model.libraryWidgetIds(config, availableNormal), ['reviews', 'recentTasks', 'team'])
})

test('moveWidget / reorderVisibleWidgets handle ordering, clamping and hidden slots', () => {
  assert.deepEqual(model.moveWidget(['a', 'b', 'c', 'd'], 'd', 0), ['d', 'a', 'b', 'c'])
  assert.deepEqual(model.moveWidget(['a', 'b', 'c', 'd'], 'a', 99), ['b', 'c', 'd', 'a'])
  assert.deepEqual(model.moveWidget(['a', 'b', 'c', 'd'], 'b', -5), ['b', 'a', 'c', 'd'])
  assert.deepEqual(model.moveWidget(['a', 'b', 'c'], 'b', 1), ['a', 'b', 'c'])
  assert.deepEqual(model.moveWidget(['a', 'b'], 'missing', 0), ['a', 'b'])
  assert.deepEqual(model.moveWidget([], 'a', 0), [])

  let config = model.defaultWidgetsConfig()
  config = model.addWidget(config, 'logs') // order: reviews, recentTasks, team(hidden), logs(visible)
  const visible = ['reviews', 'recentTasks', 'logs']
  const moved = model.reorderVisibleWidgets(config, visible, model.moveWidget(visible, 'logs', 0))
  assert.deepEqual(moved.widgets.map((w) => w.id), ['logs', 'reviews', 'team', 'recentTasks'])
  assert.equal(moved.widgets.find((w) => w.id === 'team').visible, false)
  assert.deepEqual(model.widgetsInVisibleOrder(moved, ['reviews', 'recentTasks', 'team', 'logs']), ['logs', 'reviews', 'recentTasks'])
  assert.equal(model.reorderVisibleWidgets(config, visible, ['logs', 'logs', 'reviews']), config)
  assert.equal(model.reorderVisibleWidgets(config, visible, ['logs', 'reviews']), config)
})

test('normalizeWidgetsConfig recovers from corrupt JSON, unknown ids, duplicates and bad sizes', () => {
  const fallback = model.normalizeWidgetsConfig('{not json')
  assert.deepEqual(fallback, model.defaultWidgetsConfig())
  assert.deepEqual(model.normalizeWidgetsConfig(null), model.defaultWidgetsConfig())
  assert.deepEqual(model.normalizeWidgetsConfig({ version: 2, widgets: [] }), model.defaultWidgetsConfig())
  assert.deepEqual(model.normalizeWidgetsConfig({ version: 1, widgets: 'nope' }), model.defaultWidgetsConfig())
  assert.deepEqual(model.normalizeWidgetsConfig(42), model.defaultWidgetsConfig())

  const normalized = model.normalizeWidgetsConfig({
    version: 1,
    railWidth: 9999,
    widgets: [
      { id: 'logs', visible: true, width: 9999, height: -5 },
      { id: 'unknown', visible: true, width: 100, height: 100 },
      { id: 'logs', visible: false, width: 100, height: 100 },
      { id: 'reviews', visible: 'yes', width: 'wide', height: null },
      null,
      { id: 'recentTasks', visible: true, width: 120, height: 9999 },
    ],
  })
  assert.equal(normalized.railWidth, 520)
  assert.deepEqual(normalized.widgets.map((w) => w.id), ['logs', 'reviews', 'recentTasks', 'team'])
  assert.equal(normalized.widgets[0].width, 520)
  assert.equal(normalized.widgets[0].height, 96)
  assert.equal(normalized.widgets[1].visible, false, 'non-boolean visibility is not trusted')
  assert.equal(normalized.widgets[1].width, null)
  assert.equal(normalized.widgets[2].width, 180)
  assert.equal(normalized.widgets[2].height, 640)
  assert.equal(normalized.widgets[3].visible, false)

  const low = model.normalizeWidgetsConfig({ version: 1, railWidth: 10, widgets: [] })
  assert.equal(low.railWidth, 240)
  assert.ok(low.widgets.every((w) => w.visible === false))
})

test('rail/widget size clamps keep the board usable and sizes finite', () => {
  assert.equal(model.maxRailForContainer(1440), 520)
  assert.equal(model.maxRailForContainer(1024), 464)
  assert.equal(model.maxRailForContainer(900), 340)
  assert.equal(model.maxRailForContainer(820), 520, 'narrow layout stacks and ignores rail px width')
  assert.equal(model.maxRailForContainer(600), 520)
  assert.equal(model.maxRailForContainer(NaN), 520)

  assert.equal(model.clampRailWidth(0), 240)
  assert.equal(model.clampRailWidth(9999), 520)
  assert.equal(model.clampRailWidth(450, 340), 340)
  assert.equal(model.clampRailWidth(450, 100), 240)
  assert.equal(model.clampRailWidth(NaN), 292)
  assert.equal(model.clampWidgetWidth(-100), 180)
  assert.equal(model.clampWidgetWidth(9999), 520)
  assert.equal(model.clampWidgetWidth(NaN), 520)
  assert.equal(model.clampWidgetHeight(1), 96)
  assert.equal(model.clampWidgetHeight(9999), 640)
  assert.equal(model.nudgeRailWidth(280, 16, 520), 296)
  assert.equal(model.nudgeRailWidth(280, -1000, 520), 240)
  assert.equal(model.nudgeRailWidth(280, 500, 340), 340)

  let config = model.defaultWidgetsConfig()
  config = model.setRailWidth(config, 900, 460)
  assert.equal(config.railWidth, 460)
  config = model.setWidgetSize(config, 'reviews', { width: 20, height: 9999 })
  assert.equal(config.widgets[0].width, 180)
  assert.equal(config.widgets[0].height, 640)
  config = model.setWidgetSize(config, 'reviews', { width: null })
  assert.equal(config.widgets.find((w) => w.id === 'reviews').width, null)
  assert.equal(config.widgets.find((w) => w.id === 'reviews').height, 640)
})

test('resizeWidgetFromDrag and keyboard nudges clamp both axes', () => {
  const x = model.resizeWidgetFromDrag({ axis: 'x', startWidth: 280, startHeight: 150, dx: 80, dy: 300, maxWidth: 300 })
  assert.deepEqual(x, { width: 300, height: null })
  const y = model.resizeWidgetFromDrag({ axis: 'y', startWidth: 280, startHeight: 150, dx: 900, dy: -100 })
  assert.deepEqual(y, { width: null, height: 96 })
  const xy = model.resizeWidgetFromDrag({ axis: 'xy', startWidth: 260, startHeight: 150, dx: 400, dy: 600, maxWidth: 360 })
  assert.deepEqual(xy, { width: 360, height: 640 })
  const tiny = model.resizeWidgetFromDrag({ axis: 'xy', startWidth: 200, startHeight: 110, dx: -999, dy: -999 })
  assert.deepEqual(tiny, { width: 180, height: 96 })
  const nan = model.resizeWidgetFromDrag({ axis: 'x', startWidth: NaN, startHeight: NaN, dx: NaN, dy: NaN })
  assert.deepEqual(nan, { width: 180, height: null })

  assert.deepEqual(model.nudgeWidgetSize(280, 160, 'x', -16), { width: 264, height: null })
  assert.deepEqual(model.nudgeWidgetSize(280, 160, 'y', 16), { width: null, height: 176 })
  assert.deepEqual(model.nudgeWidgetSize(280, 620, 'xy', 32), { width: 312, height: 640 })
  assert.deepEqual(model.nudgeWidgetSize(180, 96, 'xy', -32), { width: 180, height: 96 })
})

test('dropIndexForRects uses vertical midpoints and skips the active card', () => {
  const rects = [
    { id: 'a', top: 0, bottom: 100 },
    { id: 'b', top: 108, bottom: 208 },
    { id: 'c', top: 216, bottom: 316 },
  ]
  assert.equal(model.dropIndexForRects(rects, -20, 'b'), 0)
  assert.equal(model.dropIndexForRects(rects, 49, 'b'), 0)
  assert.equal(model.dropIndexForRects(rects, 51, 'b'), 1)
  assert.equal(model.dropIndexForRects(rects, 266, 'b'), 1)
  assert.equal(model.dropIndexForRects(rects, 267, 'b'), 2)
  assert.equal(model.dropIndexForRects(rects, 999, 'b'), 2)
  assert.equal(model.dropIndexForRects([], 10, 'b'), 0)
})

test('widget preference storage is scoped, tolerant of corrupt/throwing storage', () => {
  const storage = makeStorage()
  assert.equal(model.widgetStorageKey('space-a:root-1'), 'no996.pano.widgets.v1:space-a:root-1')
  assert.equal(model.widgetStorageKey('  '), 'no996.pano.widgets.v1:page')
  assert.equal(model.widgetStorageKey(null), 'no996.pano.widgets.v1:page')
  assert.equal(model.resolveWidgetScope('explicit', 'key', 'dom'), 'explicit')
  assert.equal(model.resolveWidgetScope('', 'key', 'dom'), 'key')
  assert.equal(model.resolveWidgetScope(undefined, undefined, 'dom-scope'), 'dom-scope')
  assert.equal(model.resolveWidgetScope(' ', '', null), 'page')

  assert.deepEqual(model.readWidgetsConfig('space-a:root-1', storage), model.defaultWidgetsConfig())
  let config = model.setWidgetSize(model.addWidget(model.defaultWidgetsConfig(), 'team'), 'reviews', { width: 250, height: 200 })
  config = model.removeWidget(config, 'recentTasks')
  assert.equal(model.writeWidgetsConfig('space-a:root-1', config, storage), true)
  assert.deepEqual(model.readWidgetsConfig('space-a:root-1', storage), config)
  assert.deepEqual(model.readWidgetsConfig('space-b:root-2', storage), model.defaultWidgetsConfig())
  assert.equal(storage.map.size, 1)

  storage.setItem(model.widgetStorageKey('broken'), '{"version":1,"widgets":[')
  assert.deepEqual(model.readWidgetsConfig('broken', storage), model.defaultWidgetsConfig())

  const throwing = {
    getItem() { throw new Error('blocked') },
    setItem() { throw new Error('blocked') },
  }
  assert.deepEqual(model.readWidgetsConfig('any', throwing), model.defaultWidgetsConfig())
  assert.equal(model.writeWidgetsConfig('any', config, throwing), false)
  assert.equal(model.writeWidgetsConfig('any', config, null), false)
  assert.deepEqual(model.readWidgetsConfig('any', null), model.defaultWidgetsConfig())
})

/* -------------------------------------------------------------------------- */
/* SSR                                                                         */
/* -------------------------------------------------------------------------- */

test('SSR renders real default widgets, edit entry, long-press hint and accessible hooks', () => {
  const view = html(rail.PanoramaActivityRail, { ...baseProps })
  const railSource = read(`${STAGE3}/panorama/PanoramaActivityRail.tsx`)
  for (const marker of [
    'data-pano-rail=""',
    'data-pano-widgets-root=""',
    'data-pano-widget="reviews"',
    'data-pano-widget="recentTasks"',
    'data-pano-reviews=""',
    'data-pano-recent-tasks=""',
    'data-pano-review="r1"',
    'data-pano-recent-task="t1"',
    'class="no996-pano__railCard pano-widget__card"',
    'class="no996-pano__reviewList"',
    'data-pano-open-task-center=""',
    'data-pano-widgets-list=""',
    'data-pano-rail-resize=""',
    'aria-label="调整组件面板宽度"',
    'data-pano-widgets-status=""',
    'role="status"',
  ]) {
    assert.ok(view.includes(marker), `rail SSR missing ${marker}`)
  }
  // The edit/library menu is portaled on open; its interaction hooks stay in the rail source.
  for (const sourceMarker of [
    'data-pano-widgets-menu-trigger=""',
    'title="编辑组件：进入编辑、添加组件或收起右侧栏"',
    'data-pano-widgets-edit-toggle=""',
    'data-pano-widgets-add-widget={id}',
    'data-pano-widgets-menu-collapse=""',
    '长按卡片也可进入',
  ]) {
    assert.ok(railSource.includes(sourceMarker), `rail source missing ${sourceMarker}`)
  }
  assert.ok(view.includes('春季上新标题终稿'))
  assert.ok(view.includes('待确认 3 条备选标题'))
  assert.ok(view.includes('拍板通过'))
  assert.ok(view.includes('退回修改'))
  assert.ok(view.includes('写上新标题'))
  assert.ok(view.includes('负责人：文案专员'))
  assert.ok(view.includes('全部任务'))
  assert.ok(railSource.includes('编辑组件'))
  assert.ok(railSource.includes('添加组件'))
  assert.ok(railSource.includes('长按卡片也可进入'))
  assert.equal(view.includes('data-pano-dev-logs'), false, 'ordinary users never get the logs widget')
  assert.equal(view.includes('data-pano-widget="team"'), false, 'team widget needs a real snapshot')
  assert.equal(view.includes('data-pano-widget="logs"'), false)
  assert.equal((view.match(/data-pano-widget=/g) ?? []).length, 2)
  assert.equal(view.includes('data-pano-widgets-library'), false)
})

test('SSR keeps loading/empty/review contracts and hides logs for ordinary users', () => {
  const empty = html(rail.PanoramaActivityRail, {
    ...baseProps,
    isDemo: false,
    reviews: [],
    pendingCount: 0,
    recentTasks: [],
    logs: [{ ...logEntry }],
    showLogs: false,
    onOpenTaskCenter: () => {},
    onDecideReview: () => {},
    snapshot: makeSnapshot(),
  })
  assert.ok(empty.includes('当前无待审阅项'))
  assert.ok(empty.includes('暂无最近任务'))
  assert.equal(empty.includes('拍板通过'), false)
  assert.equal(empty.includes('全部任务'), true)
  assert.equal(empty.includes('data-pano-dev-logs'), false, 'showLogs=false never exposes logs')
  assert.equal(empty.includes('data-pano-widget="team"'), false, 'snapshot alone does not replace the default layout')
  assert.equal(empty.includes('data-pano-widget="logs"'), false)
  assert.equal((empty.match(/data-pano-widget=/g) ?? []).length, 2)

  const devNoLogs = html(rail.PanoramaActivityRail, {
    ...baseProps,
    showLogs: true,
    logs: [],
    snapshot: makeSnapshot(),
  })
  assert.ok(devNoLogs.includes('data-pano-dev-logs=""'), 'legacy dev hook stays when dev logs are enabled but empty')
  assert.equal(devNoLogs.includes('data-pano-widget="logs"'), false, 'logs widget is not registered without real logs')
  assert.equal(devNoLogs.includes('data-pano-widget="team"'), false)

  const livePending = html(rail.PanoramaActivityRail, {
    ...baseProps,
    isDemo: false,
    onOpenTaskCenter: () => {},
    onDecideReview: () => {},
  })
  assert.equal(livePending.includes('拍板通过'), false, 'demo-only decisions never show for live mode')
  assert.ok(livePending.includes('查看任务'))
})

test('widget CSS section is present without rewriting existing rail/board rules', () => {
  const css = read(`${STAGE3}/panorama/panorama.css`)
  for (const marker of [
    '.no996-pano.has-pano-widgets .no996-pano__main',
    '.no996-pano__rail.pano-widgets',
    '.pano-widgets__railResize',
    '.pano-widget__resize.is-x',
    '.pano-widget__resize.is-y',
    '.pano-widget__resize.is-xy',
    '.pano-widgets__dropLine',
    '.pano-widget__team',
    '@container pano-root (max-width: 820px)',
    'prefers-reduced-motion: reduce',
  ]) {
    assert.ok(css.includes(marker), `panorama.css missing ${marker}`)
  }
  // Existing board/rail rules remain intact above the appended section.
  assert.ok(css.includes('grid-template-columns: minmax(0, 1fr) 292px;'))
  assert.ok(css.includes('.no996-pano__reviewList'))
})
