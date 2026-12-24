/**
 * Chromium interaction proof for the Panorama right-rail widget panel.
 *
 * The real PanoramaActivityRail + panorama.css are bundled in memory with
 * esbuild and mounted inside a minimal .no996-pano layout. No DSH host, model
 * or external network is used. Covers long-press edit, pointer/keyboard move,
 * pointer/keyboard resize, delete + add back, scoped persistence, extra
 * real-data widgets (team overview / dev logs), rail width and 820px stacking.
 */
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const CHROME_PATH = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const SCOPE_A = 'space-a:root-1'
const KEY_A = `no996.pano.widgets.v1:${SCOPE_A}`

const HARNESS_ENTRY = `
import React from 'react'
import { createRoot } from 'react-dom/client'
import { acquireSharedStyle } from './shared/workbench-ui/client/ui.tsx'
import { PanoramaActivityRail } from './plugins/workbench-brand/src/client/stage3/panorama/PanoramaActivityRail.tsx'
import panoramaCss from './plugins/workbench-brand/src/client/stage3/panorama/panorama.css'

const style = document.createElement('style')
style.setAttribute('data-test-pano-css', '')
style.textContent = panoramaCss
document.head.appendChild(style)
acquireSharedStyle()

const calls = window.__calls = { decide: [], taskCenter: [], selectRole: [], panel: [], collapse: 0 }
const reviews = [{
  id: 'r1', taskId: 't1', departmentId: 'dept-content', departmentName: '内容部', roleId: 'role-copy',
  title: '春季上新标题终稿', subtitle: '待确认 3 条备选标题', status: 'pending', deliverableSummary: '3 条标题',
}]
const recentTasks = [
  { id: 't1', title: '写上新标题', status: 'in_progress', statusLabel: '执行中', ownerName: '文案专员', revision: 2 },
  { id: 't2', title: '审核发布物料', status: 'waiting', statusLabel: '等待中', ownerName: '审核员', blocked: true },
]
const logs = [
  { id: 'log-1', category: 'agent', title: '派发任务', summary: '派给内容部', actor: '调度员', status: 'ok', timestamp: '10:01' },
  { id: 'log-2', category: 'delivery', title: '交付成品', summary: '文案初稿已交付', detail: '含 3 条标题', actor: '文案专员', status: 'ok', timestamp: '10:05' },
]
const snapshot = {
  source: 'live', scenarioTitle: '真实快照', scenarioSubtitle: '', ownerTitle: '老板', ownerSubtitle: '',
  advisor: { name: '总参谋甲', statusText: '等待新指示', active: false },
  dispatcher: { name: '调度员乙', statusText: '队列为空', active: true },
  kpi: { departmentsCount: 6, rolesCount: 18, knowledgeAssets: 42, pendingReviews: 2, runningCount: 3, completedCount: 7, connectedSources: 1, totalSources: 2 },
  departments: [
    { id: 'dept-biz', name: '商务部', badgeChar: '', summary: '商务协作', accent: '#3366ff', memberRoleIds: [] },
    { id: 'dept-content', name: '内容部', badgeChar: '', summary: '内容创作', accent: '#22aa88', memberRoleIds: [] },
  ],
  agents: [], edges: [], reviews: [], events: [], groupMessages: [],
}

window.__mount = (opts = {}) => {
  if (window.__root) { window.__root.unmount(); window.__root = null }
  const props = {
    isDemo: opts.isDemo !== false,
    loading: !!opts.loading,
    reviews: opts.empty ? [] : reviews,
    pendingCount: opts.empty ? 0 : 1,
    recentTasks: opts.empty ? [] : recentTasks,
    logs: opts.logs ? logs : [],
    paused: false,
    showLogs: !!opts.showLogs,
    snapshot: opts.snapshot ? snapshot : undefined,
    storageKey: opts.storageKey,
    storageScope: opts.storageScope,
    onSelectRole: (id) => calls.selectRole.push(id),
    onOpenTaskCenter: (req) => calls.taskCenter.push(req ?? null),
    onOpenPanel: (id) => calls.panel.push(id),
    onDecideReview: (id, decision) => calls.decide.push([id, decision]),
    onCollapseRail: () => { calls.collapse += 1 },
  }
  window.__root = createRoot(document.getElementById('root'))
  window.__root.render(React.createElement('section', { className: 'no996-pano wb-ui', 'data-stage3-panorama': '' },
    React.createElement('div', { className: 'no996-pano__main' },
      React.createElement('div', { className: 'no996-pano__centerCol' },
        React.createElement('div', { className: 'no996-pano__board' }, React.createElement('div', { style: { height: 300 } }, '画布'))),
      React.createElement(PanoramaActivityRail, props))))
}
`

const PAGE_HTML = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>
:root { --s3-base:#f4f5f7; --s3-surface:#ffffff; --s3-surface-hi:#f7f8fa; --s3-ink:#111827; --s3-ink-2:#4b5563; --s3-ink-3:#9ca3af; --s3-border:#e5e7eb; --s3-accent:#2563eb; }
html, body, #root { height: 100%; margin: 0; }
body { font-family: system-ui, sans-serif; font-size: 13px; }
</style></head><body><div id="root"></div></body></html>`

test('browser: customizable panorama rail widgets', async (t) => {
  if (!existsSync(CHROME_PATH)) {
    t.skip(`Chrome not found at ${CHROME_PATH}`)
    return
  }
  const built = await build({
    stdin: {
      contents: HARNESS_ENTRY,
      resolveDir: repoRoot,
      loader: 'tsx',
      sourcefile: 'panorama-widgets-harness.tsx',
    },
    bundle: true,
    write: false,
    format: 'iife',
    platform: 'browser',
    target: 'es2020',
    jsx: 'automatic',
    loader: { '.css': 'text', '.webp': 'dataurl', '.png': 'dataurl', '.svg': 'text' },
    define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [{
      name: 'stub-primitives',
      setup(builder) {
        builder.onResolve({ filter: /^@deepseek-ai\/dsh-client-ui-primitives$/ }, () => ({ path: 'primitives', namespace: 'stub' }))
        builder.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({
          loader: 'js',
          contents: [
            'const Icon = () => null',
            'export const IconCheckOutlineRegular = Icon',
            'export const IconChevronDownOutlineRegular = Icon',
            'export const IconChevronLeftOutlineRegular = Icon',
            'export const IconChevronRightOutlineRegular = Icon',
            'export const IconCloseOutlineRegular = Icon',
            'export const IconInfoOutlineRegular = Icon',
            'export const IconSearchOutlineRegular = Icon',
            'export const IconWarningOutlineRegular = Icon',
            'export const Modal = ({ open, children }) => open ? children ?? null : null',
            'export const Tooltip = ({ children }) => children ?? null',
          ].join('\n'),
        }))
      },
    }],
    logLevel: 'silent',
  })
  const bundleCode = built.outputFiles[0].text
  const browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true, args: ['--no-sandbox'] })
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const pageErrors = []
  page.on('pageerror', (error) => pageErrors.push(error?.stack || String(error)))
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url())
    if (url.href === 'http://127.0.0.1/') {
      return route.fulfill({ contentType: 'text/html; charset=utf-8', body: PAGE_HTML })
    }
    return route.abort()
  })

  const mount = async (opts = {}) => {
    await page.evaluate((options) => window.__mount(options), opts)
    await page.waitForSelector('[data-pano-rail]')
    await page.waitForTimeout(90)
  }
  const reloadAndMount = async (opts = {}) => {
    await page.reload()
    await page.addScriptTag({ content: bundleCode })
    await mount(opts)
  }
  const order = () => page.$$eval('[data-pano-widget-item]', (els) => els.map((el) => el.getAttribute('data-pano-widget-item')))
  const widgetRect = (id) => page.$eval(`[data-pano-widget="${id}"]`, (el) => {
    const r = el.getBoundingClientRect()
    return { x: r.x, y: r.y, width: r.width, height: r.height, right: r.right, bottom: r.bottom }
  })
  const rectOf = (selector) => page.$eval(selector, (el) => {
    const r = el.getBoundingClientRect()
    return { x: r.x, y: r.y, width: r.width, height: r.height, left: r.left, top: r.top, right: r.right, bottom: r.bottom }
  })
  const center = async (selector) => {
    const r = await rectOf(selector)
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
  }
  const stored = (key = KEY_A) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), key)
  const calls = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__calls)))
  const drag = async (from, to, steps = 10) => {
    await page.mouse.move(from.x, from.y)
    await page.mouse.down()
    await page.mouse.move(to.x, to.y, { steps })
    await page.mouse.move(to.x, to.y)
    await page.mouse.up()
    await page.waitForTimeout(60)
  }
  const noHorizontalOverflow = async (viewportWidth) => {
    const sizes = await page.evaluate(() => ({
      doc: document.documentElement.scrollWidth,
      body: document.body.scrollWidth,
      inner: window.innerWidth,
    }))
    assert.ok(sizes.doc <= viewportWidth + 1, `document scrollWidth ${sizes.doc} exceeds ${viewportWidth}`)
    assert.ok(sizes.body <= viewportWidth + 1, `body scrollWidth ${sizes.body} exceeds ${viewportWidth}`)
    assert.equal(sizes.inner, viewportWidth)
  }
  const enterEdit = async () => {
    await page.click('[data-pano-widgets-edit-toggle]')
    await page.waitForSelector('[data-pano-widget-editbar]')
  }
  const exitEdit = async () => {
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => !document.querySelector('[data-pano-widget-editbar]'))
  }
  const closePicker = async () => {
    if (await page.locator('[data-pano-widgets-library]').count()) {
      await page.click('[data-pano-widgets-library] button:has-text("关闭")')
      await page.waitForFunction(() => !document.querySelector('[data-pano-widgets-library]'))
    }
  }
  const libraryIds = () => page.$$eval('[data-pano-widgets-library-item]', (els) => els.map((el) => el.getAttribute('data-pano-widgets-library-item')))

  try {
    await page.goto('http://127.0.0.1/')
    await page.addScriptTag({ content: bundleCode })
    await page.evaluate(() => localStorage.clear())

    /* ------------------------------ defaults ------------------------------ */
    await mount({ storageKey: SCOPE_A })
    assert.deepEqual(await order(), ['reviews', 'recentTasks'])
    const railText = await page.locator('[data-pano-rail]').innerText()
    for (const text of ['等你审阅', '春季上新标题终稿', '待确认 3 条备选标题', '最近任务', '写上新标题', '负责人：文案专员', '编辑组件', '添加组件', '长按任意组件进入编辑']) {
      assert.ok(railText.includes(text), `rail missing text: ${text}`)
    }
    assert.equal(await page.locator('[data-pano-widget="team"]').count(), 0)
    assert.equal(await page.locator('[data-pano-widget="logs"]').count(), 0)
    assert.equal(await page.locator('[data-pano-dev-logs]').count(), 0)
    assert.equal(await page.locator('[data-pano-reviews]').count(), 1)
    assert.equal(await page.locator('[data-pano-recent-tasks]').count(), 1)
    assert.equal(await stored(), null, 'defaults are not persisted until the user changes something')

    // Real review/recent callbacks without editing.
    await page.click('[data-pano-reviews] button:has-text("拍板通过")')
    await page.click('[data-pano-reviews] button:has-text("退回修改")')
    await page.click('[data-pano-recent-task="t1"]')
    await page.click('[data-pano-open-task-center]')
    let seen = await calls()
    assert.deepEqual(seen.decide, [['r1', 'approved'], ['r1', 'rejected']])
    assert.deepEqual(seen.taskCenter, [{ taskId: 't1' }, {}])
    await page.click('[aria-label="收起右侧栏"]')
    assert.equal((await calls()).collapse, 1)
    await noHorizontalOverflow(1440)
    const mainCols = await page.$eval('.no996-pano__main', (el) => getComputedStyle(el).gridTemplateColumns)
    assert.ok(mainCols.split(' ').length === 2, `main grid should have 2 columns: ${mainCols}`)

    /* ------------------------ long press / cancel ------------------------- */
    await page.click('[data-pano-widgets-edit-toggle]')
    await page.waitForSelector('[data-pano-widget-editbar]')
    await exitEdit()
    const headerCenter = await center('[data-pano-widget="recentTasks"] .no996-pano__railHead strong')
    await page.mouse.move(headerCenter.x, headerCenter.y)
    await page.mouse.down()
    await page.waitForTimeout(560)
    assert.equal(await page.locator('[data-pano-widget="recentTasks"][data-pano-widget-editing]').count(), 1, 'long press should enter edit mode')
    assert.equal(await page.locator('[data-pano-widget-editbar="recentTasks"]').count(), 1)
    await page.mouse.up()
    await page.waitForTimeout(80)
    await exitEdit()

    // Moving beyond the threshold cancels the pending long press.
    await page.mouse.move(headerCenter.x, headerCenter.y)
    await page.mouse.down()
    await page.mouse.move(headerCenter.x + 40, headerCenter.y + 4, { steps: 4 })
    await page.waitForTimeout(560)
    assert.equal(await page.locator('[data-pano-widget-editbar]').count(), 0, 'moving cancels long press')
    await page.mouse.up()
    await page.waitForTimeout(80)

    // Long-pressing an action button enters edit but must not fire the action.
    const taskButton = await center('[data-pano-recent-task="t1"]')
    const beforeTaskClicks = (await calls()).taskCenter.length
    await page.mouse.move(taskButton.x, taskButton.y)
    await page.mouse.down()
    await page.waitForTimeout(560)
    assert.equal(await page.locator('[data-pano-widget="recentTasks"][data-pano-widget-editing]').count(), 1)
    await page.mouse.up()
    await page.waitForTimeout(120)
    assert.equal((await calls()).taskCenter.length, beforeTaskClicks, 'long press release must not trigger the recent-task action')
    await exitEdit()

    /* ----------------------- delete / reload / add back ------------------- */
    await enterEdit()
    await page.click('[data-pano-widget-remove="recentTasks"]')
    await page.waitForFunction(() => document.querySelectorAll('[data-pano-widget-item]').length === 1)
    assert.deepEqual(await order(), ['reviews'])
    let cfg = await stored()
    assert.equal(cfg.version, 1)
    assert.equal(cfg.widgets.find((w) => w.id === 'recentTasks').visible, false)
    assert.equal(cfg.widgets.find((w) => w.id === 'reviews').visible, true)
    assert.ok(await page.locator('[data-pano-recent-tasks]').count() === 0)

    await reloadAndMount({ storageKey: SCOPE_A })
    assert.deepEqual(await order(), ['reviews'], 'removed widget stays hidden after refresh')
    assert.equal(await page.locator('[data-pano-recent-tasks]').count(), 0)
    await page.click('[data-pano-widgets-add]')
    await page.waitForSelector('[data-pano-widgets-library]')
    assert.equal(await page.locator('[data-pano-widgets-add-widget="reviews"]').isDisabled(), true)
    assert.equal(await page.locator('[data-pano-widgets-add-widget="reviews"]').innerText(), '已添加')
    assert.equal(await page.locator('[data-pano-widgets-add-widget="recentTasks"]').isDisabled(), false)
    await page.click('[data-pano-widgets-add-widget="recentTasks"]')
    await page.waitForSelector('[data-pano-widget="recentTasks"]')
    assert.deepEqual(await order(), ['reviews', 'recentTasks'])
    assert.equal(await page.locator('[data-pano-widget="recentTasks"]').count(), 1)
    assert.equal(await page.locator('[data-pano-widgets-library]').count(), 0)
    cfg = await stored()
    assert.equal(cfg.widgets.find((w) => w.id === 'recentTasks').visible, true)
    assert.equal(cfg.widgets.filter((w) => w.id === 'recentTasks').length, 1)

    await reloadAndMount({ storageKey: SCOPE_A })
    assert.deepEqual(await order(), ['reviews', 'recentTasks'])

    // Add-back click on an already-visible id is disabled and cannot duplicate.
    await page.click('[data-pano-widgets-add]')
    await page.waitForSelector('[data-pano-widgets-library]')
    assert.equal(await page.locator('[data-pano-widgets-add-widget="recentTasks"]').isDisabled(), true)
    await page.click('[data-pano-widgets-add]')

    // Another stable space/root scope starts from defaults.
    await mount({ storageKey: 'space-b:root-2' })
    assert.deepEqual(await order(), ['reviews', 'recentTasks'])
    await enterEdit()
    await page.click('[data-pano-widget-remove="reviews"]')
    await page.waitForFunction(() => document.querySelectorAll('[data-pano-widget-item]').length === 1)
    assert.deepEqual(await order(), ['recentTasks'])
    const cfgB = await stored('no996.pano.widgets.v1:space-b:root-2')
    assert.equal(cfgB.widgets.find((w) => w.id === 'reviews').visible, false)
    await mount({ storageKey: SCOPE_A })
    assert.deepEqual(await order(), ['reviews', 'recentTasks'], 'scope A is unaffected by scope B')

    /* ----------------------------- drag sort ------------------------------ */
    const beforeDragTaskClicks = (await calls()).taskCenter.length
    await enterEdit()
    const dragHandle = await center('[data-pano-widget-drag="recentTasks"]')
    const reviewsBox = await widgetRect('reviews')
    await page.mouse.move(dragHandle.x, dragHandle.y)
    await page.mouse.down()
    await page.mouse.move(dragHandle.x, reviewsBox.y + 10, { steps: 10 })
    assert.ok(await page.locator('.pano-widgets__dropLine').count() >= 1, 'drop indicator should show while dragging')
    await page.mouse.up()
    await page.waitForTimeout(120)
    assert.deepEqual(await order(), ['recentTasks', 'reviews'], 'dragged widget moved to the top')
    cfg = await stored()
    assert.deepEqual(cfg.widgets.slice(0, 2).map((w) => w.id), ['recentTasks', 'reviews'])
    const afterDragCalls = await calls()
    assert.equal(afterDragCalls.taskCenter.length, beforeDragTaskClicks, 'dragging must not trigger underlying buttons')
    await reloadAndMount({ storageKey: SCOPE_A })
    assert.deepEqual(await order(), ['recentTasks', 'reviews'], 'parsed order persisted')

    /* ------------------------- pointer resize ----------------------------- */
    await enterEdit()
    const beforeWidth = await widgetRect('reviews')
    const railListWidth = await page.$eval('[data-pano-widgets-list]', (el) => el.clientWidth)
    let hx = await center('[data-pano-widget-resize="reviews:x"]')
    await drag(hx, { x: hx.x - 70, y: hx.y })
    let afterWidth = await widgetRect('reviews')
    assert.ok(afterWidth.width < beforeWidth.width - 50, `width resize should shrink: ${beforeWidth.width} -> ${afterWidth.width}`)
    cfg = await stored()
    let reviewsPref = cfg.widgets.find((w) => w.id === 'reviews')
    assert.equal(typeof reviewsPref.width, 'number')
    assert.ok(Math.abs(afterWidth.width - reviewsPref.width) <= 1, 'rendered width should match stored px width')

    const beforeHeight = await widgetRect('reviews')
    let hy = await center('[data-pano-widget-resize="reviews:y"]')
    await drag(hy, { x: hy.x, y: hy.y + 85 })
    let afterHeight = await widgetRect('reviews')
    assert.ok(afterHeight.height > beforeHeight.height + 60, `height resize should grow: ${beforeHeight.height} -> ${afterHeight.height}`)
    cfg = await stored()
    reviewsPref = cfg.widgets.find((w) => w.id === 'reviews')
    assert.equal(typeof reviewsPref.height, 'number')
    const overflowY = await page.$eval('[data-pano-widget="reviews"] .pano-widget__body', (el) => getComputedStyle(el).overflowY)
    assert.ok(overflowY === 'auto' || overflowY === 'scroll', `fixed height body must scroll internally, got ${overflowY}`)
    await reloadAndMount({ storageKey: SCOPE_A })
    assert.deepEqual(await order(), ['recentTasks', 'reviews'])
    const persistedRect = await widgetRect('reviews')
    reviewsPref = (await stored()).widgets.find((w) => w.id === 'reviews')
    assert.ok(Math.abs(persistedRect.width - reviewsPref.width) <= 1, 'width persisted after reload')
    assert.ok(Math.abs(persistedRect.height - reviewsPref.height) <= 1, 'height persisted after reload')

    // Corner handle clamps to the rail width / max height and never overflows.
    await enterEdit()
    const corner = await center('[data-pano-widget-resize="reviews:xy"]')
    await drag(corner, { x: corner.x + 600, y: corner.y + 700 })
    const clampedRect = await widgetRect('reviews')
    const listRect = await rectOf('[data-pano-widgets-list]')
    reviewsPref = (await stored()).widgets.find((w) => w.id === 'reviews')
    assert.ok(clampedRect.width <= listRect.width + 1, `widget width ${clampedRect.width} overflows list ${listRect.width}`)
    assert.ok(clampedRect.right <= listRect.right + 1)
    assert.ok(reviewsPref.width <= Math.round(listRect.width))
    assert.equal(reviewsPref.height, 640)
    await noHorizontalOverflow(1440)

    // Keyboard resize on the width handle.
    await page.focus('[data-pano-widget-resize="reviews:x"]')
    const widthBeforeKey = (await stored()).widgets.find((w) => w.id === 'reviews').width
    await page.keyboard.press('ArrowLeft')
    await page.waitForFunction((previous) => {
      const cfg = JSON.parse(localStorage.getItem('no996.pano.widgets.v1:space-a:root-1') || 'null')
      return cfg && cfg.widgets.find((w) => w.id === 'reviews').width === previous - 16
    }, widthBeforeKey, { timeout: 3000 })
    await exitEdit()

    /* ------------------------- keyboard edit/move ------------------------- */
    await mount({ storageKey: 'space-key:root-9' })
    await page.focus('[data-pano-widgets-edit-toggle]')
    await page.keyboard.press('Enter')
    await page.waitForSelector('[data-pano-widget-editbar]')
    await page.focus('[data-pano-widget-drag="recentTasks"]')
    const dragLabel = await page.getAttribute('[data-pano-widget-drag="recentTasks"]', 'aria-label')
    assert.ok(dragLabel && dragLabel.includes('拖动排序') && dragLabel.includes('Alt'), 'drag handle needs an accessible label')
    await page.keyboard.press('Alt+ArrowUp')
    await page.waitForFunction(() => document.querySelector('[data-pano-widget-item]')?.getAttribute('data-pano-widget-item') === 'recentTasks')
    assert.deepEqual(await order(), ['recentTasks', 'reviews'], 'Alt+ArrowUp reorders with keyboard')
    const focusKept = await page.evaluate(() => document.activeElement?.getAttribute('data-pano-widget-drag') || '')
    assert.equal(focusKept, 'recentTasks', 'focus stays on the moved handle')
    const keyCfg = await stored('no996.pano.widgets.v1:space-key:root-9')
    assert.deepEqual(keyCfg.widgets.slice(0, 2).map((w) => w.id), ['recentTasks', 'reviews'])

    // Keyboard resize on a fresh auto-width widget: width starts at rail width.
    await page.focus('[data-pano-widget-resize="reviews:x"]')
    await page.keyboard.press('ArrowLeft')
    await page.waitForTimeout(80)
    const keyReviews = (await stored('no996.pano.widgets.v1:space-key:root-9')).widgets.find((w) => w.id === 'reviews')
    assert.equal(typeof keyReviews.width, 'number')
    assert.equal(keyReviews.width, railListWidth - 16, 'ArrowLeft shrinks an auto-width widget by 16px')
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => !document.querySelector('[data-pano-widget-editbar]'))
    await page.focus('[data-pano-widgets-edit-toggle]')
    await page.keyboard.press('Space')
    await page.waitForSelector('[data-pano-widget-editbar]')
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => !document.querySelector('[data-pano-widget-editbar]'))

    /* ------------------------- empty panel state -------------------------- */
    await mount({ storageKey: 'space-empty:root-1' })
    await enterEdit()
    await page.click('[data-pano-widget-remove="reviews"]')
    await page.waitForFunction(() => document.querySelectorAll('[data-pano-widget-item]').length === 1)
    await page.click('[data-pano-widget-remove="recentTasks"]')
    await page.waitForSelector('[data-pano-widgets-empty]')
    const emptyText = await page.locator('[data-pano-widgets-empty]').innerText()
    assert.ok(emptyText.includes('暂无组件') && emptyText.includes('审阅与任务数据仍然安全保留'))
    await page.click('[data-pano-widgets-empty-add]')
    await page.waitForSelector('[data-pano-widgets-library]')
    await page.click('[data-pano-widgets-add-widget="reviews"]')
    await page.waitForSelector('[data-pano-widget="reviews"]')
    assert.deepEqual(await order(), ['reviews'])
    await exitEdit()

    /* ------------------- extra real-data widgets: team -------------------- */
    await mount({ storageKey: 'space-extra:root-1', snapshot: true, showLogs: false, logs: true })
    assert.deepEqual(await order(), ['reviews', 'recentTasks'])
    await page.click('[data-pano-widgets-add]')
    await page.waitForSelector('[data-pano-widgets-library]')
    assert.deepEqual(await libraryIds(), ['reviews', 'recentTasks', 'team'], 'ordinary users never get logs in the library')
    await page.click('[data-pano-widgets-add-widget="team"]')
    await page.waitForSelector('[data-pano-widget="team"]')
    assert.deepEqual(await order(), ['reviews', 'recentTasks', 'team'])
    const teamText = await page.locator('[data-pano-widget="team"]').innerText()
    for (const text of ['团队概览', '协作部门', '6', '18', '42', '3', '总参谋甲', '等待新指示', '调度员乙', '队列为空', '商务部', '内容部']) {
      assert.ok(teamText.includes(text), `team widget missing real snapshot value: ${text}`)
    }
    assert.equal(await page.locator('[data-pano-team-kpi]').count(), 6)
    await page.click('[data-pano-team-node="advisor"]')
    assert.ok((await calls()).selectRole.includes('advisor'))

    // Snapshot disappears: team widget hides but the stored preference stays.
    await mount({ storageKey: 'space-extra:root-1', snapshot: false, showLogs: false })
    assert.deepEqual(await order(), ['reviews', 'recentTasks'])
    assert.equal(await page.locator('[data-pano-widget="team"]').count(), 0)
    assert.equal((await stored('no996.pano.widgets.v1:space-extra:root-1')).widgets.find((w) => w.id === 'team').visible, true)
    await page.click('[data-pano-widgets-add]')
    await page.waitForSelector('[data-pano-widgets-library]')
    assert.deepEqual(await libraryIds(), ['reviews', 'recentTasks'])
    await closePicker()

    // Snapshot + dev logs return: team reappears, logs become addable.
    await mount({ storageKey: 'space-extra:root-1', snapshot: true, showLogs: true, logs: true })
    await page.waitForSelector('[data-pano-widget="team"]')
    assert.deepEqual(await order(), ['reviews', 'recentTasks', 'team'])
    await page.click('[data-pano-widgets-add]')
    await page.waitForSelector('[data-pano-widgets-library]')
    assert.deepEqual(await libraryIds(), ['reviews', 'recentTasks', 'team', 'logs'])
    await page.click('[data-pano-widgets-add-widget="logs"]')
    await page.waitForSelector('[data-pano-widget="logs"]')
    assert.deepEqual(await order(), ['reviews', 'recentTasks', 'team', 'logs'])
    const logsText = await page.locator('[data-pano-widget="logs"]').innerText()
    assert.ok(logsText.includes('AI 运行日志与记录') && logsText.includes('派发任务') && logsText.includes('交付成品'))
    await page.click('[data-pano-widget="logs"] .no996-pano__logTrigger')
    await page.waitForSelector('[data-pano-widget="logs"] .no996-pano__logDetail')
    assert.ok((await page.locator('[data-pano-widget="logs"] .no996-pano__logDetail').innerText()).includes('来源：调度员'))
    await reloadAndMount({ storageKey: 'space-extra:root-1', snapshot: true, showLogs: true, logs: true })
    assert.deepEqual(await order(), ['reviews', 'recentTasks', 'team', 'logs'], 'team + logs persisted')

    // Dev flag off or logs empty: logs disappear, stored visibility remains.
    await mount({ storageKey: 'space-extra:root-1', snapshot: true, showLogs: false, logs: true })
    assert.deepEqual(await order(), ['reviews', 'recentTasks', 'team'])
    assert.equal(await page.locator('[data-pano-widget="logs"]').count(), 0)
    assert.equal((await stored('no996.pano.widgets.v1:space-extra:root-1')).widgets.find((w) => w.id === 'logs').visible, true)
    await mount({ storageKey: 'space-extra:root-1', snapshot: true, showLogs: true, logs: false })
    assert.equal(await page.locator('[data-pano-widget="logs"]').count(), 0)
    await page.click('[data-pano-widgets-add]')
    await page.waitForSelector('[data-pano-widgets-library]')
    assert.deepEqual(await libraryIds(), ['reviews', 'recentTasks', 'team'], 'logs need real records even in dev mode')
    await closePicker()

    /* ------------------- 820px stacking + no overflow -------------------- */
    await page.setViewportSize({ width: 1440, height: 900 })
    await mount({ storageKey: 'space-narrow:root-1', snapshot: true })
    await enterEdit()
    const narrowX = await center('[data-pano-widget-resize="reviews:x"]')
    await drag(narrowX, { x: narrowX.x - 80, y: narrowX.y })
    const narrowListWidth = await page.$eval('[data-pano-widgets-list]', (el) => el.clientWidth)
    let narrowCfg = await stored('no996.pano.widgets.v1:space-narrow:root-1')
    assert.ok(narrowCfg.widgets.find((w) => w.id === 'reviews').width < narrowListWidth - 40)
    await page.click('[data-pano-widgets-add]')
    await page.waitForSelector('[data-pano-widgets-library]')
    await page.click('[data-pano-widgets-add-widget="team"]')
    await page.waitForSelector('[data-pano-widget="team"]')

    await page.setViewportSize({ width: 820, height: 900 })
    await page.waitForTimeout(200)
    const boardNarrow = await rectOf('.no996-pano__board')
    const railNarrow = await rectOf('[data-pano-rail]')
    const widgetNarrow = await widgetRect('reviews')
    assert.ok(railNarrow.top >= boardNarrow.bottom - 2, `rail should stack below board: board.bottom=${boardNarrow.bottom}, rail.top=${railNarrow.top}`)
    assert.ok(railNarrow.width >= 760 && railNarrow.width <= 821, `rail should fill width at 820: ${railNarrow.width}`)
    assert.ok(widgetNarrow.width >= 740, `widget width should collapse to rail width at 820: ${widgetNarrow.width}`)
    assert.equal(await page.$eval('[data-pano-rail-resize]', (el) => getComputedStyle(el).display), 'none')
    await noHorizontalOverflow(820)

    await page.setViewportSize({ width: 1440, height: 900 })
    await page.waitForTimeout(200)
    const widgetWide = await widgetRect('reviews')
    narrowCfg = await stored('no996.pano.widgets.v1:space-narrow:root-1')
    assert.ok(Math.abs(widgetWide.width - narrowCfg.widgets.find((w) => w.id === 'reviews').width) <= 1, 'desktop px width restored after 820 clamp')
    await noHorizontalOverflow(1440)

    /* ------------------------- rail width resize -------------------------- */
    await mount({ storageKey: 'space-rail:root-1', snapshot: true })
    const railBefore = await rectOf('[data-pano-rail]')
    let railHandle = await center('[data-pano-rail-resize]')
    await drag(railHandle, { x: railHandle.x - 90, y: railHandle.y })
    const railAfter = await rectOf('[data-pano-rail]')
    assert.ok(railAfter.width > railBefore.width + 70, `rail should widen: ${railBefore.width} -> ${railAfter.width}`)
    const cols = await page.$eval('.no996-pano__main', (el) => getComputedStyle(el).gridTemplateColumns)
    assert.ok(Math.abs(Number.parseFloat(cols.split(' ').pop()) - railAfter.width) <= 1, `grid column follows rail width: ${cols}`)
    let railCfg = await stored('no996.pano.widgets.v1:space-rail:root-1')
    assert.ok(Math.abs(railCfg.railWidth - railAfter.width) <= 1)
    await reloadAndMount({ storageKey: 'space-rail:root-1', snapshot: true })
    const railReload = await rectOf('[data-pano-rail]')
    assert.ok(Math.abs(railReload.width - railAfter.width) <= 1, 'rail width persisted after reload')
    await page.focus('[data-pano-rail-resize]')
    await page.keyboard.press('ArrowLeft')
    await page.waitForTimeout(100)
    railCfg = await stored('no996.pano.widgets.v1:space-rail:root-1')
    assert.ok(Math.abs(railCfg.railWidth - (Math.round(railReload.width) + 16)) <= 1, `ArrowLeft widens by 16: ${railCfg.railWidth}`)
    railHandle = await center('[data-pano-rail-resize]')
    await drag(railHandle, { x: railHandle.x - 500, y: railHandle.y })
    const railMax = await rectOf('[data-pano-rail]')
    assert.ok(railMax.width <= 520.5 && railMax.width >= 519, `rail clamps at 520: ${railMax.width}`)
    const boardMax = await rectOf('.no996-pano__board')
    assert.ok(boardMax.width >= 560, `board keeps minimum width when rail is maxed: ${boardMax.width}`)
    await noHorizontalOverflow(1440)
    railHandle = await center('[data-pano-rail-resize]')
    await drag(railHandle, { x: railHandle.x + 600, y: railHandle.y })
    const railMin = await rectOf('[data-pano-rail]')
    assert.ok(railMin.width >= 239.5 && railMin.width <= 240.5, `rail clamps at 240: ${railMin.width}`)
    await noHorizontalOverflow(1440)
  } catch (error) {
    throw error
  } finally {
    await browser.close()
  }
  assert.deepEqual(pageErrors, [], `page errors: ${pageErrors.join('\n')}`)
})
