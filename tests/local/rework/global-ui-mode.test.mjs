/**
 * 全工作台统一显示模式（用户版 / 开发版）定向回归。
 *
 * Covers pure storage resolution/migration/fallback, cross-bundle and
 * cross-tab events, SSR markup/accessibility of the brand control, source
 * contracts, and a loopback Chromium pass for real localStorage persistence,
 * refresh, legacy migration, session fallback and untouched business keys.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const require = createRequire(resolve(repoRoot, 'package.json'))
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')

const read = (relative) => readFileSync(resolve(repoRoot, relative), 'utf8')
const UI_MODE_PATH = 'shared/workbench-ui/client/ui-mode.tsx'
const CONTROL_PATH = 'plugins/workbench-brand/src/client/shell/UiModeControl.tsx'
const CONTROL_CSS_PATH = 'plugins/workbench-brand/src/client/shell/ui-mode-control.css'
const GLOBAL_KEY = 'no996.workbench.ui-mode.global.v1'
const MEMORY_KEY = 'no996.workbench.ui-mode.memory.v1'
const KNOWLEDGE_KEY = 'no996.workbench.ui-mode.knowledge.v1'

const UI_STUB = [
  'export function Chip() { return null }',
  'export function Segmented() { return null }',
].join('\n')

const stubPlugin = {
  name: 'global-ui-mode-stubs',
  setup(buildApi) {
    buildApi.onResolve({ filter: /^\.\/ui(?:\.tsx)?$/ }, (args) => {
      const importer = String(args.importer).replace(/\\/g, '/')
      if (importer.endsWith('/shared/workbench-ui/client/ui-mode.tsx')) {
        return { path: 'stub-ui', namespace: 'global-ui-mode-stub' }
      }
      return undefined
    })
    buildApi.onLoad({ filter: /.*/, namespace: 'global-ui-mode-stub' }, () => ({
      contents: UI_STUB,
      loader: 'js',
    }))
  },
}

const primitivesStub = {
  name: 'global-ui-mode-primitives-stub',
  setup(buildApi) {
    buildApi.onResolve({ filter: /^@deepseek-ai\/dsh-client-ui-primitives$/ }, () => ({
      path: 'primitives',
      namespace: 'global-ui-mode-primitives',
    }))
    buildApi.onLoad({ filter: /.*/, namespace: 'global-ui-mode-primitives' }, () => ({
      contents: [
        'export const Tooltip = ({ children }) => children ?? null;',
        'export const Modal = () => null;',
        'export const Switch = () => null;',
        'export const IconCheckOutlineRegular = () => null;',
        'export const IconChevronDownOutlineRegular = () => null;',
        'export const IconChevronLeftOutlineRegular = () => null;',
        'export const IconChevronRightOutlineRegular = () => null;',
        'export const IconCloseOutlineRegular = () => null;',
        'export const IconInfoOutlineRegular = () => null;',
        'export const IconSearchOutlineRegular = () => null;',
        'export const IconWarningOutlineRegular = () => null;',
      ].join('\n'),
      loader: 'js',
    }))
  },
}

async function loadModule(relative) {
  const result = await build({
    entryPoints: [resolve(repoRoot, relative)],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    target: 'node20',
    jsx: 'automatic',
    loader: { '.css': 'text' },
    external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/server', 'lucide-react'],
    plugins: [stubPlugin, primitivesStub],
    logLevel: 'silent',
  })
  const module = { exports: {} }
  new Function('require', 'module', 'exports', result.outputFiles[0].text)(require, module, module.exports)
  return module.exports
}

function createFakeStorage(initial = {}) {
  const data = new Map(Object.entries(initial))
  return {
    getItem(key) {
      return data.has(key) ? data.get(key) : null
    },
    setItem(key, value) {
      data.set(key, String(value))
    },
    removeItem(key) {
      data.delete(key)
    },
    snapshot() {
      return Object.fromEntries(data)
    },
  }
}

function createFakeWindow(storage) {
  const listeners = new Map()
  class FakeCustomEvent {
    constructor(type, init = {}) {
      this.type = type
      this.detail = init.detail
    }
  }
  return {
    localStorage: storage,
    CustomEvent: FakeCustomEvent,
    addEventListener(type, listener) {
      let set = listeners.get(type)
      if (!set) {
        set = new Set()
        listeners.set(type, set)
      }
      set.add(listener)
    },
    removeEventListener(type, listener) {
      listeners.get(type)?.delete(listener)
    },
    dispatchEvent(event) {
      for (const listener of Array.from(listeners.get(event.type) ?? [])) listener(event)
      return true
    },
    listenerCount(type) {
      return listeners.get(type)?.size ?? 0
    },
  }
}

async function withWindow(win, fn) {
  const previous = globalThis.window
  globalThis.window = win
  try {
    return await fn()
  } finally {
    if (previous === undefined) delete globalThis.window
    else globalThis.window = previous
  }
}

/* ----------------------------- pure logic ------------------------------ */

test('defaults to user, normalizes invalid values and fails safe on storage errors', async () => {
  const uiMode = await loadModule(UI_MODE_PATH)
  assert.equal(uiMode.GLOBAL_UI_MODE_STORAGE_KEY, GLOBAL_KEY)
  assert.equal(uiMode.DEFAULT_UI_MODE, 'user')
  assert.equal(uiMode.GLOBAL_UI_MODE_EVENT, 'no996.workbench.ui-mode.change')
  assert.deepEqual([...uiMode.GLOBAL_UI_MODE_LEGACY_KEYS], [MEMORY_KEY, KNOWLEDGE_KEY])
  assert.deepEqual(uiMode.GLOBAL_UI_MODE_OPTIONS.map((option) => [option.value, option.label]), [
    ['user', '用户版'],
    ['developer', '开发版'],
  ])
  assert.equal(uiMode.uiModeStorageKey('memory'), MEMORY_KEY, 'legacy key helper stays stable')
  assert.equal(uiMode.parseUiMode(undefined), 'user')
  assert.equal(uiMode.parseUiMode(null), 'user')
  assert.equal(uiMode.parseUiMode(''), 'user')
  assert.equal(uiMode.parseUiMode('admin'), 'user')
  assert.equal(uiMode.parseUiMode('developer'), 'developer')

  assert.equal(uiMode.readGlobalUiMode(null), 'user')
  assert.equal(uiMode.readGlobalUiMode(createFakeStorage()), 'user')
  assert.equal(uiMode.readGlobalUiMode({ getItem: () => 'broken' }), 'user')
  assert.equal(uiMode.readGlobalUiMode({ getItem: () => { throw new Error('blocked') } }), 'user')
  assert.equal(uiMode.readGlobalUiMode(), 'user', 'no browser storage defaults to user')

  const written = []
  uiMode.writeGlobalUiMode('developer', { setItem: (key, value) => written.push([key, value]) })
  uiMode.writeGlobalUiMode('unexpected', { setItem: (key, value) => written.push([key, value]) })
  assert.deepEqual(written, [[GLOBAL_KEY, 'developer'], [GLOBAL_KEY, 'user']])
  assert.doesNotThrow(() => uiMode.writeGlobalUiMode('developer', {
    setItem: () => { throw new Error('quota') },
  }))
  assert.doesNotThrow(() => uiMode.writeGlobalUiMode('developer', null))

  const throwingWindow = {
    get localStorage() {
      throw new Error('denied')
    },
  }
  await withWindow(throwingWindow, () => {
    assert.equal(uiMode.readGlobalUiMode(), 'user')
    assert.doesNotThrow(() => uiMode.writeGlobalUiMode('developer'))
    assert.equal(uiMode.readGlobalUiMode(), 'developer', 'failed persistence keeps this session mode')
  })
})

test('legacy memory/knowledge keys migrate only when a valid global key is absent', async () => {
  const uiMode = await loadModule(UI_MODE_PATH)
  const resolveMode = (entries) => uiMode.readGlobalUiMode(createFakeStorage(entries))

  // Missing global: read-through migration from old per-plugin keys.
  assert.equal(resolveMode({ [MEMORY_KEY]: 'developer' }), 'developer')
  assert.equal(resolveMode({ [KNOWLEDGE_KEY]: 'developer' }), 'developer')
  assert.equal(resolveMode({ [MEMORY_KEY]: 'user', [KNOWLEDGE_KEY]: 'developer' }), 'developer')
  assert.equal(resolveMode({ [MEMORY_KEY]: 'developer', [KNOWLEDGE_KEY]: 'user' }), 'developer')
  assert.equal(resolveMode({ [MEMORY_KEY]: 'user' }), 'user')
  assert.equal(resolveMode({ [MEMORY_KEY]: 'broken', [KNOWLEDGE_KEY]: 'user' }), 'user')
  assert.equal(resolveMode({ [MEMORY_KEY]: 'broken', [KNOWLEDGE_KEY]: 'admin' }), 'user')

  // Valid global wins over either legacy key.
  assert.equal(resolveMode({ [GLOBAL_KEY]: 'user', [MEMORY_KEY]: 'developer' }), 'user')
  assert.equal(resolveMode({ [GLOBAL_KEY]: 'developer', [KNOWLEDGE_KEY]: 'user' }), 'developer')
  // Present-but-corrupt global falls back to user, not to legacy developer.
  assert.equal(resolveMode({ [GLOBAL_KEY]: 'admin', [MEMORY_KEY]: 'developer' }), 'user')
  assert.equal(resolveMode({ [GLOBAL_KEY]: '', [MEMORY_KEY]: 'developer' }), 'user')

  const storage = createFakeStorage({ [MEMORY_KEY]: 'developer', [KNOWLEDGE_KEY]: 'user' })
  assert.equal(uiMode.readGlobalUiMode(storage), 'developer')
  assert.deepEqual(storage.snapshot(), {
    [MEMORY_KEY]: 'developer',
    [KNOWLEDGE_KEY]: 'user',
  }, 'reading/migration never writes or deletes legacy keys')

  uiMode.writeGlobalUiMode('user', storage)
  assert.deepEqual(storage.snapshot(), {
    [MEMORY_KEY]: 'developer',
    [KNOWLEDGE_KEY]: 'user',
    [GLOBAL_KEY]: 'user',
  }, 'writing updates only the global key')
  storage.setItem(MEMORY_KEY, 'developer')
  storage.setItem(KNOWLEDGE_KEY, 'developer')
  assert.equal(uiMode.readGlobalUiMode(storage), 'user', 'legacy writes cannot override an existing global value')
})

test('cross-bundle custom events, storage events and cleanup keep every plugin in sync', async () => {
  const storage = createFakeStorage()
  const win = createFakeWindow(storage)
  await withWindow(win, async () => {
    const bundleA = await loadModule(UI_MODE_PATH)
    const bundleB = await loadModule(UI_MODE_PATH)
    let callsA = 0
    let callsB = 0
    const stopA = bundleA.subscribeGlobalUiMode(() => { callsA += 1 })
    const stopB = bundleB.subscribeGlobalUiMode(() => { callsB += 1 })
    assert.equal(win.listenerCount('no996.workbench.ui-mode.change'), 2)
    assert.equal(win.listenerCount('storage'), 2)

    bundleA.writeGlobalUiMode('developer')
    assert.equal(storage.getItem(GLOBAL_KEY), 'developer')
    assert.equal(callsA, 1)
    assert.equal(callsB, 1)
    assert.equal(bundleA.readGlobalUiMode(), 'developer')
    assert.equal(bundleB.readGlobalUiMode(), 'developer')

    bundleB.writeGlobalUiMode('user')
    assert.equal(storage.getItem(GLOBAL_KEY), 'user')
    assert.equal(callsA, 2)
    assert.equal(callsB, 2)
    assert.equal(bundleA.readGlobalUiMode(), 'user')
    assert.equal(bundleB.readGlobalUiMode(), 'user')

    // Another tab changes the shared preference: only a storage event reaches us.
    storage.setItem(GLOBAL_KEY, 'developer')
    win.dispatchEvent({ type: 'storage', key: GLOBAL_KEY, newValue: 'developer' })
    assert.equal(callsA, 3)
    assert.equal(callsB, 3)
    assert.equal(bundleA.readGlobalUiMode(), 'developer')
    assert.equal(bundleB.readGlobalUiMode(), 'developer')

    // Unrelated storage keys do not wake subscribers.
    win.dispatchEvent({ type: 'storage', key: 'no996.business.sentinel', newValue: 'x' })
    assert.equal(callsA, 3)
    assert.equal(callsB, 3)

    // Legacy key changes (when the global key is absent) wake subscribers.
    storage.removeItem(GLOBAL_KEY)
    storage.setItem(MEMORY_KEY, 'user')
    win.dispatchEvent({ type: 'storage', key: MEMORY_KEY, newValue: 'user' })
    assert.equal(callsA, 4)
    assert.equal(callsB, 4)
    assert.equal(bundleA.readGlobalUiMode(), 'user')

    // A corrupt global value heard through storage falls back to user.
    storage.setItem(GLOBAL_KEY, 'broken')
    win.dispatchEvent({ type: 'storage', key: GLOBAL_KEY, newValue: 'broken' })
    assert.equal(bundleA.readGlobalUiMode(), 'user')
    assert.equal(bundleB.readGlobalUiMode(), 'user')

    stopA()
    assert.equal(win.listenerCount('no996.workbench.ui-mode.change'), 1)
    stopB()
    assert.equal(win.listenerCount('no996.workbench.ui-mode.change'), 0)
    assert.equal(win.listenerCount('storage'), 0)
  })
})

test('storage-unavailable session fallback still syncs other same-page bundles', async () => {
  const storage = createFakeStorage()
  const win = createFakeWindow(storage)
  Object.defineProperty(win, 'localStorage', {
    get() {
      throw new Error('denied')
    },
  })
  await withWindow(win, async () => {
    const bundleA = await loadModule(UI_MODE_PATH)
    const bundleB = await loadModule(UI_MODE_PATH)
    const stopA = bundleA.subscribeGlobalUiMode(() => {})
    const stopB = bundleB.subscribeGlobalUiMode(() => {})
    assert.equal(bundleA.readGlobalUiMode(), 'user')
    bundleA.writeGlobalUiMode('developer')
    assert.equal(bundleA.readGlobalUiMode(), 'developer')
    assert.equal(bundleB.readGlobalUiMode(), 'developer')
    bundleB.writeGlobalUiMode('user')
    assert.equal(bundleA.readGlobalUiMode(), 'user')
    assert.equal(bundleB.readGlobalUiMode(), 'user')
    stopA()
    stopB()
  })
})

/* ------------------------- component / SSR markups ---------------------- */

test('UiModeControl SSR: default user, accessible pressed state, titles and compact mode', async () => {
  const { UiModeControl } = await loadModule(CONTROL_PATH)
  const html = renderToStaticMarkup(React.createElement(UiModeControl))
  assert.ok(html.includes('data-no996-ui-mode-control=""'))
  assert.ok(html.includes('data-no996-ui-mode="user"'))
  assert.ok(html.includes('role="group"'))
  assert.ok(html.includes('aria-label="界面显示模式"'))
  assert.ok(html.includes('用户版') && html.includes('开发版'))
  assert.ok(html.includes('data-no996-ui-mode-option="user"'))
  assert.ok(html.includes('data-no996-ui-mode-option="developer"'))
  assert.match(html, /data-no996-ui-mode-option="user"[^>]*aria-pressed="true"/)
  assert.match(html, /data-no996-ui-mode-option="developer"[^>]*aria-pressed="false"/)
  assert.ok(html.includes('wb-btn'), 'options reuse shared workbench-ui buttons')
  assert.equal(html.includes('data-no996-kit-button'), false, 'no design-kit wrapper remains')
  assert.ok(html.includes('title="界面显示：用户版只保留日常常用入口'))
  assert.ok(html.includes('只保存在本机浏览器，不改变权限或数据'))
  assert.ok(html.includes('aria-label="用户版：只显示日常常用入口"'))
  assert.ok(html.includes('aria-label="开发版：显示完整工具、高级设置与调试信息"'))
  assert.equal(/<select\b|<option\b|<input\b|<textarea\b/.test(html), false, 'no native form controls')

  const compact = renderToStaticMarkup(React.createElement(UiModeControl, { wide: false }))
  assert.ok(compact.includes('data-no996-ui-mode="user"'))
  assert.ok(compact.includes('data-no996-ui-mode-control=""'))
  assert.ok(compact.includes('aria-label="当前用户版，点击切换到开发版"'))
  assert.ok(compact.includes('title="界面显示：'))
  assert.equal(compact.includes('data-no996-ui-mode-option'), false)
})

test('source contracts: global API documented, memory follows it, control stays token/accessible', () => {
  const [uiModeSrc, controlSrc, controlCss, memorySrc, knowledgeSrc] = [
    read(UI_MODE_PATH),
    read(CONTROL_PATH),
    read(CONTROL_CSS_PATH),
    [
      read('plugins/workbench-memory/src/client/index.tsx'),
      read('plugins/workbench-memory/src/client/memory/settings-view.tsx'),
    ].join('\n'),
    read('plugins/workbench-knowledge/src/client/index.tsx'),
  ]
  for (const marker of [
    'GLOBAL_UI_MODE_STORAGE_KEY',
    'GLOBAL_UI_MODE_EVENT',
    'GLOBAL_UI_MODE_LEGACY_KEYS',
    'GLOBAL_UI_MODE_OPTIONS',
    'useGlobalUiMode',
    'readGlobalUiMode',
    'writeGlobalUiMode',
    'subscribeGlobalUiMode',
    'useSyncExternalStore',
    "window.addEventListener('storage'",
    'export function useUiMode(_key: string)',
  ]) {
    assert.ok(uiModeSrc.includes(marker), `shared ui-mode carries ${marker}`)
  }
  assert.equal(/fetch\(|XMLHttpRequest|sendBeacon/.test(uiModeSrc), false, 'mode preference never uploads')
  assert.ok(controlSrc.includes('useGlobalUiMode'))
  assert.ok(controlSrc.includes("role=\"group\""))
  assert.ok(controlSrc.includes('aria-label="界面显示模式"'))
  assert.ok(controlSrc.includes('aria-pressed={active}'))
  assert.ok(controlSrc.includes('title='))
  assert.equal(/<(select|option|input|textarea|button)\b/.test(controlSrc), false, 'control uses shared buttons, no native controls')
  assert.ok(controlSrc.includes('shared/workbench-ui/client/ui.tsx'), 'control imports the shared workbench UI layer')
  assert.equal(/design-kit\/(index|Button)/.test(controlSrc), false, 'control no longer imports design-kit wrappers')
  assert.equal(/#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/.test(controlCss), false, 'CSS uses semantic tokens only')
  assert.equal(/(^|\n)\s*:root\b|(^|\n)\s*body\b/.test(controlCss), false, 'CSS stays scoped')
  assert.ok(controlCss.includes('focus-visible') && controlCss.includes('prefers-reduced-motion'))
  assert.ok(memorySrc.includes('useGlobalUiMode()'))
  assert.ok(memorySrc.includes('全工作台共用这一显示偏好'))
  assert.equal(memorySrc.includes('useUiMode(uiModeStorageKey'), false)
  assert.ok(knowledgeSrc.includes("useUiMode(uiModeStorageKey('knowledge'))"), 'knowledge keeps its compatible hook call and follows global at runtime')
})

/* ---------------------------- real browser ------------------------------ */

test('browser: default user, refresh persistence, cross-tab sync, migration, corruption and storage failure', async (t) => {
  const chromePath = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
  if (!existsSync(chromePath)) {
    t.skip(`Chrome not found at ${chromePath}`)
    return
  }

  const entry = [
    "import React from 'react'",
    "import { createRoot } from 'react-dom/client'",
    "import { UiModeControl } from './plugins/workbench-brand/src/client/shell/UiModeControl.tsx'",
    "import { useGlobalUiMode } from './shared/workbench-ui/client/ui-mode.tsx'",
    'function Harness() {',
    '  const [mode] = useGlobalUiMode()',
    '  return (',
    '    <div className="no996-ls" data-test-shell="">',
    '      <span data-test-mode={mode}>{mode}</span>',
    '      <UiModeControl showLabel />',
    '      <UiModeControl wide={false} />',
    '    </div>',
    '  )',
    '}',
    "const container = document.getElementById('root')",
    'if (container) createRoot(container).render(<Harness />)',
  ].join('\n')

  const browserBundle = await build({
    stdin: { contents: entry, resolveDir: repoRoot, loader: 'tsx', sourcefile: 'global-ui-mode-browser-entry.tsx' },
    bundle: true,
    write: false,
    format: 'iife',
    platform: 'browser',
    target: 'chrome120',
    jsx: 'automatic',
    loader: { '.css': 'text' },
    define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [stubPlugin, primitivesStub],
    logLevel: 'silent',
  })
  const bundleJs = browserBundle.outputFiles[0].text

  const tokensCss = read('plugins/workbench-brand/src/client/design-kit/tokens.css')
  const sharedTokensCss = read('shared/workbench-ui/client/tokens.css')
  const controlCss = read(CONTROL_CSS_PATH)
  const html = [
    '<!doctype html><html><head><meta charset="utf-8">',
    `<style>${tokensCss}\n${sharedTokensCss}\n${controlCss}</style>`,
    '</head><body><div id="root"></div><script src="/app.js"></script></body></html>',
  ].join('')

  const server = createServer((req, res) => {
    const url = req.url ?? '/'
    if (url === '/app.js') {
      res.writeHead(200, { 'content-type': 'application/javascript; charset=utf-8' })
      res.end(bundleJs)
      return
    }
    if (url === '/blank') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
      res.end('<!doctype html><html><body>seed</body></html>')
      return
    }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
    res.end(html)
  })
  server.listen(0, '127.0.0.1')
  await new Promise((resolveReady) => server.once('listening', resolveReady))
  const origin = `http://127.0.0.1:${server.address().port}`
  let browser
  try {
    browser = await chromium.launch({ executablePath: chromePath, headless: true, args: ['--no-sandbox'] })
    const context = await browser.newContext()
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', (error) => errors.push(String(error)))

    // 1. Default user; clicking one option writes only the global preference.
    await page.goto(origin + '/')
    await page.waitForSelector('[data-test-mode="user"]')
    assert.equal(await page.locator('[data-no996-ui-mode="user"]').count(), 2, 'wide + compact controls reflect user')
    assert.ok(await page.getByRole('group', { name: '界面显示模式' }).isVisible())
    assert.equal(await page.locator('[data-no996-ui-mode-option="user"]').getAttribute('aria-pressed'), 'true')
    assert.equal(await page.locator('[data-no996-ui-mode-option="developer"]').getAttribute('aria-pressed'), 'false')
    await page.evaluate(() => localStorage.setItem('no996.business.sentinel', 'keep-me'))
    const keysBefore = await page.evaluate(() => Object.keys(localStorage).sort())
    await page.locator('[data-no996-ui-mode-option="developer"]').click()
    await page.waitForSelector('[data-test-mode="developer"]')
    assert.equal(await page.locator('[data-no996-ui-mode-option="developer"]').getAttribute('aria-pressed'), 'true')
    assert.equal(await page.locator('[data-no996-ui-mode-option="user"]').getAttribute('aria-pressed'), 'false')
    const afterClick = await page.evaluate(() => ({
      keys: Object.keys(localStorage).sort(),
      global: localStorage.getItem('no996.workbench.ui-mode.global.v1'),
      sentinel: localStorage.getItem('no996.business.sentinel'),
    }))
    assert.deepEqual(afterClick.keys, [...keysBefore, GLOBAL_KEY].sort(), 'only the global UI preference key is written')
    assert.equal(afterClick.global, 'developer')
    assert.equal(afterClick.sentinel, 'keep-me', 'business data is untouched')

    // 2. Refresh keeps the chosen mode.
    await page.reload()
    await page.waitForSelector('[data-test-mode="developer"]')
    assert.equal(await page.locator('[data-no996-ui-mode="developer"]').count(), 2)

    // 3. Cross-tab/storage-event sync.
    const pageB = await context.newPage()
    pageB.on('pageerror', (error) => errors.push(String(error)))
    await pageB.goto(origin + '/')
    await pageB.waitForSelector('[data-test-mode="developer"]')
    await page.locator('[data-no996-ui-mode-option="user"]').click()
    await page.waitForSelector('[data-test-mode="user"]')
    await pageB.waitForFunction(
      () => document.querySelector('[data-test-mode]')?.getAttribute('data-test-mode') === 'user',
      null,
      { timeout: 3000 },
    )
    assert.equal(await pageB.locator('[data-no996-ui-mode-option="user"]').getAttribute('aria-pressed'), 'true')

    // 4. Existing global value ignores legacy keys, including after refresh.
    await page.evaluate(() => {
      localStorage.setItem('no996.workbench.ui-mode.memory.v1', 'developer')
      localStorage.setItem('no996.workbench.ui-mode.knowledge.v1', 'developer')
    })
    await page.reload()
    await page.waitForSelector('[data-test-mode="user"]')
    assert.equal(await page.evaluate(() => localStorage.getItem('no996.workbench.ui-mode.global.v1')), 'user')

    // 5. Corrupt global falls back to user, never to a legacy developer value.
    await page.evaluate(() => localStorage.setItem('no996.workbench.ui-mode.global.v1', 'broken'))
    await page.reload()
    await page.waitForSelector('[data-test-mode="user"]')
    assert.equal(await page.locator('[data-no996-ui-mode-option="user"]').getAttribute('aria-pressed'), 'true')

    // 6. Missing global migrates legacy developer read-through without rewriting it.
    await page.evaluate(() => {
      localStorage.removeItem('no996.workbench.ui-mode.global.v1')
      localStorage.setItem('no996.workbench.ui-mode.memory.v1', 'developer')
      localStorage.setItem('no996.workbench.ui-mode.knowledge.v1', 'user')
    })
    await page.reload()
    await page.waitForSelector('[data-test-mode="developer"]')
    const migrated = await page.evaluate(() => ({
      global: localStorage.getItem('no996.workbench.ui-mode.global.v1'),
      memory: localStorage.getItem('no996.workbench.ui-mode.memory.v1'),
      knowledge: localStorage.getItem('no996.workbench.ui-mode.knowledge.v1'),
    }))
    assert.deepEqual(migrated, { global: null, memory: 'developer', knowledge: 'user' })
    await page.locator('[data-no996-ui-mode-option="user"]').click()
    await page.waitForSelector('[data-test-mode="user"]')
    await page.reload()
    await page.waitForSelector('[data-test-mode="user"]')
    assert.equal(await page.evaluate(() => localStorage.getItem('no996.workbench.ui-mode.memory.v1')), 'developer', 'legacy keys stay untouched')
    await context.close()

    // 7. Conflicting legacy keys: developer wins until the global value is written.
    const legacyContext = await browser.newContext()
    const seed = await legacyContext.newPage()
    await seed.goto(origin + '/blank')
    await seed.evaluate(() => {
      localStorage.setItem('no996.workbench.ui-mode.memory.v1', 'developer')
      localStorage.setItem('no996.workbench.ui-mode.knowledge.v1', 'user')
    })
    await seed.goto(origin + '/')
    await seed.waitForSelector('[data-test-mode="developer"]')
    assert.equal(await seed.evaluate(() => localStorage.getItem('no996.workbench.ui-mode.global.v1')), null)
    await legacyContext.close()

    // 8. Storage write failure: UI updates for this session, nothing persisted, no crash.
    const blockedContext = await browser.newContext()
    await blockedContext.addInitScript(() => {
      const original = Storage.prototype.setItem
      Storage.prototype.setItem = function setItem(key, value) {
        if (String(key).includes('ui-mode')) throw new DOMException('blocked', 'QuotaExceededError')
        return original.call(this, key, value)
      }
    })
    const blocked = await blockedContext.newPage()
    blocked.on('pageerror', (error) => errors.push(String(error)))
    await blocked.goto(origin + '/')
    await blocked.waitForSelector('[data-test-mode="user"]')
    await blocked.evaluate(() => localStorage.setItem('no996.business.sentinel', 'blocked-ok'))
    await blocked.locator('[data-no996-ui-mode-option="developer"]').click()
    await blocked.waitForSelector('[data-test-mode="developer"]')
    assert.equal(await blocked.locator('[data-no996-ui-mode="developer"]').count(), 2)
    assert.equal(await blocked.evaluate(() => localStorage.getItem('no996.workbench.ui-mode.global.v1')), null)
    assert.equal(await blocked.evaluate(() => localStorage.getItem('no996.business.sentinel')), 'blocked-ok')
    await blocked.reload()
    await blocked.waitForSelector('[data-test-mode="user"]')
    await blockedContext.close()

    assert.deepEqual(errors, [], 'no page errors from mode sync/rendering')
  } finally {
    if (browser) await browser.close()
    await new Promise((resolveClosed) => server.close(resolveClosed))
  }
})
