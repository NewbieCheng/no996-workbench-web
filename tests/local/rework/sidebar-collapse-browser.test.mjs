/**
 * Isolated browser proof for sidebar collapse persistence and main-panel
 * reflow. Mounts the real SidebarRoot source in a faithful official-like grid
 * (hydrated 0 -> 280 like dsh-client-ui-layout, writes 0/280 to the real
 * `dsh.layout.widths` key), then checks reload restore, expand persistence,
 * container-query recomputation, labels and 820px no-overflow behavior.
 */
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import test from 'node:test'
import { chromium } from 'playwright-core'
import { build } from 'esbuild'

const root = resolve('.')
const outDir = resolve('.verify/rework/sidebar-collapse-browser')
const CHROME_PATH = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const toImport = (relative) => resolve(root, relative).replace(/\\/g, '/')

async function buildHarness() {
  mkdirSync(outDir, { recursive: true })
  const entry = resolve(outDir, 'entry.tsx')
  const harnessCss = `
  html, body, #root { margin: 0; width: 100%; height: 100%; overflow: hidden; }
  #frame { display: grid; width: 100vw; height: 100vh; overflow: hidden; }
  #sidebarCol { min-width: 0; height: 100%; overflow: hidden; }
  #mainPanel { min-width: 0; min-height: 0; height: 100%; overflow: hidden; container: no996-stage / inline-size; }
  #panel { width: 100%; height: 100%; }
  #probe { width: 100%; height: 100%; }
  @container no996-stage (min-width: 1200px) { #probe { --stage-bucket: wide; } }
  @container no996-stage (max-width: 1199px) { #probe { --stage-bucket: narrow; } }
`
  writeFileSync(entry, `
import * as React from 'react'
import { createRoot } from 'react-dom/client'
import { SidebarRoot } from ${JSON.stringify(toImport('plugins/workbench-sidebar/src/client/SidebarRoot.tsx'))}
import sidebarCss from ${JSON.stringify(toImport('plugins/workbench-sidebar/src/client/sidebar.css'))}

const style = document.createElement('style')
style.setAttribute('data-harness-style', '')
style.textContent = sidebarCss + ${JSON.stringify(harnessCss)}
document.head.appendChild(style)

const EMPTY = Object.freeze([])
const PANEL_INFO = Object.freeze({ activePanelId: null })
window.__state = { toggleCalls: 0 }

function App() {
  const narrow = window.innerWidth < 1024
  const [width, setWidth] = React.useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('dsh.layout.widths') || 'null')
      // Mirror official restoreWidths: 0/absent hydrates back to 280.
      return saved && typeof saved.sidebar === 'number' && saved.sidebar > 0 ? saved.sidebar : 280
    } catch { return 280 }
  })
  const [narrowExpanded, setNarrowExpanded] = React.useState(false)
  const collapsed = narrow ? !narrowExpanded : width === 0
  const col = collapsed ? 56 : width
  const toggleSidebar = React.useCallback(() => {
    window.__state.toggleCalls += 1
    if (window.innerWidth < 1024) {
      setNarrowExpanded((prev) => !prev)
      return
    }
    setWidth((prev) => {
      const next = prev === 0 ? 280 : 0
      try { localStorage.setItem('dsh.layout.widths', JSON.stringify({ sidebar: next, rightbar: null })) } catch {}
      return next
    })
  }, [])
  const usePanels = React.useCallback((selector) => selector(EMPTY), [])
  const useBundles = React.useCallback((selector) => selector(EMPTY), [])
  const usePanelInfo = React.useCallback((selector) => selector(PANEL_INFO), [])
  const useColorScheme = React.useCallback((selector) => selector('light'), [])
  return React.createElement('div', {
    id: 'frame',
    'data-sidebar-collapsed': collapsed ? '' : undefined,
    style: { gridTemplateColumns: col + 'px minmax(0px, 1fr) minmax(0px, 0px)' },
  },
    React.createElement('div', { id: 'sidebarCol' },
      React.createElement(SidebarRoot, {
        collapsed,
        width: col,
        toggleSidebar,
        usePanels,
        useInstalledBundles: useBundles,
        usePanelInfo,
        useColorScheme,
        renderSlot: () => null,
        renderFactorySlot: () => null,
        sectionHookContext: {},
      }),
    ),
    React.createElement('div', { id: 'mainPanel' },
      React.createElement('div', { id: 'panel' },
        React.createElement('div', { id: 'probe' }),
      ),
    ),
  )
}

window.__mount = () => {
  if (!window.__root) window.__root = createRoot(document.getElementById('root'))
  window.__root.render(React.createElement(App))
}
window.__unmount = () => {
  window.__root?.unmount()
  window.__root = null
}
`)
  const built = await build({
    entryPoints: [entry],
    bundle: true,
    write: false,
    format: 'iife',
    platform: 'browser',
    target: 'es2020',
    jsx: 'automatic',
    loader: { '.css': 'text', '.webp': 'dataurl' },
    define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [{
      name: 'stub-primitives',
      setup(builder) {
        builder.onResolve({ filter: /^@deepseek-ai\/dsh-client-ui-primitives$/ }, () => ({ path: 'primitives', namespace: 'stub' }))
        builder.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({
          loader: 'js',
          contents: [
            'const Icon = () => null',
            'const Tooltip = ({ children }) => children ?? null',
            'const Modal = ({ children }) => children ?? null',
            'export { Icon, Modal, Tooltip as default, Tooltip }',
            'export const IconCheckOutlineRegular = Icon',
            'export const IconChevronDownOutlineRegular = Icon',
            'export const IconChevronLeftOutlineRegular = Icon',
            'export const IconChevronRightOutlineRegular = Icon',
            'export const IconCloseOutlineRegular = Icon',
            'export const IconInfoOutlineRegular = Icon',
            'export const IconSearchOutlineRegular = Icon',
            'export const IconWarningOutlineRegular = Icon',
          ].join('\n'),
        }))
      },
    }],
    logLevel: 'silent',
  })
  return built.outputFiles[0].text
}

const readMetrics = (page) => page.evaluate(() => {
  const frame = document.getElementById('frame')
  const sidebar = document.querySelector('.no996-l4-sidebar')
  const main = document.getElementById('mainPanel').getBoundingClientRect()
  const side = sidebar.getBoundingClientRect()
  const de = document.documentElement
  const button = (selector) => {
    const el = document.querySelector(selector)
    return el ? {
      label: el.getAttribute('aria-label'),
      title: el.getAttribute('title'),
      expanded: el.getAttribute('aria-expanded'),
      controls: el.getAttribute('aria-controls'),
    } : null
  }
  return {
    collapsed: frame.hasAttribute('data-sidebar-collapsed'),
    grid: frame.style.gridTemplateColumns,
    sidebarX: Math.round(side.x),
    sidebarW: Math.round(side.width),
    mainX: Math.round(main.x),
    mainW: Math.round(main.width),
    probe: getComputedStyle(document.getElementById('probe')).getPropertyValue('--stage-bucket').trim(),
    storage: localStorage.getItem('dsh.layout.widths'),
    toggleCalls: window.__state.toggleCalls,
    topbarToggle: button('.no996-l4-topbar__iconBtn[aria-controls="no996-l4-sidebar"]'),
    railToggle: button('.no996-l4-sidebar__toggle'),
    asideId: sidebar.id,
    overflowX: de.scrollWidth > de.clientWidth || document.body.scrollWidth > window.innerWidth,
    scrollW: Math.max(de.scrollWidth, document.body.scrollWidth),
    innerW: window.innerWidth,
  }
})

const waitSidebarWidth = (page, width) => page.waitForFunction(
  (expected) => Math.round(document.querySelector('.no996-l4-sidebar')?.getBoundingClientRect().width ?? 0) === expected,
  width,
)

async function setupPage(browser, script, viewport, seed) {
  const page = await browser.newPage({ viewport })
  const errors = []
  page.on('pageerror', (error) => errors.push(error?.stack || String(error)))
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url())
    if (url.href === 'http://127.0.0.1/') {
      return route.fulfill({
        contentType: 'text/html; charset=utf-8',
        body: '<!doctype html><html><head><meta charset="utf-8"></head><body><div id="root"></div></body></html>',
      })
    }
    if (url.origin === 'http://127.0.0.1' && (url.pathname.startsWith('/local/') || url.pathname.startsWith('/api/'))) {
      return route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, data: { revision: 0, deliveries: [] }, type: 'server-response', result: { ok: true, value: {} } }),
      })
    }
    return route.abort()
  })
  await page.goto('http://127.0.0.1/')
  await page.evaluate((value) => {
    localStorage.clear()
    if (value !== null) localStorage.setItem('dsh.layout.widths', value)
  }, seed)
  await page.addScriptTag({ content: script })
  return { page, errors }
}

test('browser: desktop collapse moves/expands Stage3 container, persists across reload and restores expand', async (t) => {
  if (!existsSync(CHROME_PATH)) {
    t.skip(`Chrome not found at ${CHROME_PATH}`)
    return
  }
  rmSync(outDir, { recursive: true, force: true })
  const script = await buildHarness()
  const browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true, args: ['--no-sandbox'] })
  try {
    const { page, errors } = await setupPage(browser, script, { width: 1440, height: 900 }, null)

    // Fresh mount: expanded 280px, main panel starts at x=280 and width 1160.
    await page.evaluate(() => window.__mount())
    await page.locator('.no996-l4-sidebar.is-wide').waitFor()
    let m = await readMetrics(page)
    assert.equal(m.collapsed, false)
    assert.equal(m.mainX, 280)
    assert.equal(m.mainW, 1160)
    assert.equal(m.sidebarW, 280)
    assert.equal(m.probe, 'narrow')
    assert.equal(m.toggleCalls, 0)
    assert.equal(m.storage, null)
    assert.equal(m.asideId, 'no996-l4-sidebar')
    assert.deepEqual(m.topbarToggle, { label: '收起侧边栏', title: '收起侧边栏', expanded: 'true', controls: 'no996-l4-sidebar' })
    assert.equal(await page.locator('.no996-l4-topbar__iconBtn[aria-label="收起侧边栏"]').count(), 1)

    // Collapse: rail 56px, main panel shifts 224px left / grows 224px, container query recomputes.
    await page.locator('.no996-l4-topbar__iconBtn[aria-label="收起侧边栏"]').click()
    await page.waitForFunction(() => document.getElementById('frame')?.hasAttribute('data-sidebar-collapsed'))
    await waitSidebarWidth(page, 56)
    m = await readMetrics(page)
    assert.equal(m.collapsed, true)
    assert.equal(m.sidebarW, 56)
    assert.equal(m.mainX, 56)
    assert.equal(m.mainW, 1384)
    assert.equal(m.mainX, m.sidebarX + m.sidebarW)
    assert.equal(m.probe, 'wide')
    assert.deepEqual(JSON.parse(m.storage), { sidebar: 0, rightbar: null })
    assert.equal(m.toggleCalls, 1)
    assert.deepEqual(m.topbarToggle, { label: '展开侧边栏', title: '展开侧边栏', expanded: 'false', controls: 'no996-l4-sidebar' })
    assert.deepEqual(m.railToggle, { label: '展开侧边栏', title: '展开侧边栏', expanded: 'false', controls: 'no996-l4-sidebar' })
    assert.equal(m.overflowX, false)
    assert.equal(m.scrollW, 1440)

    // Reload with persisted width 0 (official hydration restores 280 expanded):
    // SidebarRoot must replay one official toggle and land collapsed before paint.
    await page.evaluate(() => window.__unmount())
    await page.evaluate(() => window.__mount())
    await page.waitForFunction(() => document.getElementById('frame')?.hasAttribute('data-sidebar-collapsed'))
    await waitSidebarWidth(page, 56)
    m = await readMetrics(page)
    assert.equal(m.collapsed, true)
    assert.equal(m.sidebarW, 56)
    assert.equal(m.mainX, 56)
    assert.equal(m.mainW, 1384)
    assert.equal(m.probe, 'wide')
    assert.deepEqual(JSON.parse(m.storage), { sidebar: 0, rightbar: null })
    assert.equal(m.toggleCalls, 2)

    // Expand: main panel returns right/shrinks, official key records 280.
    await page.locator('.no996-l4-topbar__iconBtn[aria-label="展开侧边栏"]').click()
    await page.waitForFunction(() => !document.getElementById('frame')?.hasAttribute('data-sidebar-collapsed'))
    await waitSidebarWidth(page, 280)
    m = await readMetrics(page)
    assert.equal(m.collapsed, false)
    assert.equal(m.sidebarW, 280)
    assert.equal(m.mainX, 280)
    assert.equal(m.mainW, 1160)
    assert.equal(m.probe, 'narrow')
    assert.deepEqual(JSON.parse(m.storage), { sidebar: 280, rightbar: null })
    assert.equal(m.toggleCalls, 3)

    // Reload after expanding: no replay, stays expanded with the same key.
    await page.evaluate(() => window.__unmount())
    await page.evaluate(() => window.__mount())
    await page.locator('.no996-l4-sidebar.is-wide').waitFor()
    m = await readMetrics(page)
    assert.equal(m.collapsed, false)
    assert.equal(m.mainX, 280)
    assert.equal(m.mainW, 1160)
    assert.deepEqual(JSON.parse(m.storage), { sidebar: 280, rightbar: null })
    assert.equal(m.toggleCalls, 3)

    // Rail expand button is also a stable keyboard-accessible entry.
    await page.locator('.no996-l4-topbar__iconBtn[aria-label="收起侧边栏"]').click()
    await page.waitForFunction(() => document.getElementById('frame')?.hasAttribute('data-sidebar-collapsed'))
    await waitSidebarWidth(page, 56)
    await page.locator('.no996-l4-sidebar__toggle').focus()
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), '展开侧边栏')
    await page.keyboard.press('Enter')
    await page.waitForFunction(() => !document.getElementById('frame')?.hasAttribute('data-sidebar-collapsed'))
    await waitSidebarWidth(page, 280)
    m = await readMetrics(page)
    assert.equal(m.mainX, 280)
    assert.equal(m.mainW, 1160)

    assert.deepEqual(errors, [])
    await page.close()
  } finally {
    await browser.close()
  }
})

test('browser: 820px narrow layout skips persisted restore, keeps rail default and never overflows', async (t) => {
  if (!existsSync(CHROME_PATH)) {
    t.skip(`Chrome not found at ${CHROME_PATH}`)
    return
  }
  const script = await buildHarness()
  const browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true, args: ['--no-sandbox'] })
  try {
    // Seed collapsed 0: narrow layout starts collapsed via narrowExpanded=false,
    // and restore must not toggle it into an expanded 280px sidebar.
    const { page, errors } = await setupPage(browser, script, { width: 820, height: 900 }, '{"sidebar":0,"rightbar":null}')
    await page.evaluate(() => window.__mount())
    await page.locator('.no996-l4-sidebar.is-rail').waitFor()
    let m = await readMetrics(page)
    assert.equal(m.collapsed, true)
    assert.equal(m.sidebarW, 56)
    assert.equal(m.mainX, 56)
    assert.equal(m.mainW, 764)
    assert.equal(m.toggleCalls, 0)
    assert.deepEqual(JSON.parse(m.storage), { sidebar: 0, rightbar: null })
    assert.equal(m.overflowX, false)
    assert.equal(m.scrollW, 820)
    assert.equal(m.railToggle.label, '展开侧边栏')

    // Narrow expand collapses to side-by-side 280 + 540 at 820 without overflow.
    await page.locator('.no996-l4-topbar__iconBtn[aria-label="展开侧边栏"]').click()
    await page.waitForFunction(() => !document.getElementById('frame')?.hasAttribute('data-sidebar-collapsed'))
    await waitSidebarWidth(page, 280)
    m = await readMetrics(page)
    assert.equal(m.collapsed, false)
    assert.equal(m.sidebarW, 280)
    assert.equal(m.mainX, 280)
    assert.equal(m.mainW, 540)
    assert.equal(m.toggleCalls, 1)
    assert.equal(m.overflowX, false)
    assert.equal(m.scrollW, 820)

    await page.locator('.no996-l4-topbar__iconBtn[aria-label="收起侧边栏"]').click()
    await page.waitForFunction(() => document.getElementById('frame')?.hasAttribute('data-sidebar-collapsed'))
    await waitSidebarWidth(page, 56)
    m = await readMetrics(page)
    assert.equal(m.mainX, 56)
    assert.equal(m.mainW, 764)
    assert.equal(m.overflowX, false)
    assert.deepEqual(errors, [])
    await page.close()
  } finally {
    await browser.close()
  }
})
