/**
 * Isolated tests for the native right-sidebar artwork tab adapter.
 *
 * All session ids, works, scenes and services here are synthetic in-memory
 * fixtures. No DSH runtime, model, network, storage, browser or desktop is used.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { createRequire } from 'node:module'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const require = createRequire(resolve(repoRoot, 'package.json'))
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')

// The host package root is an empty host entry; its React controls live under
// `/client`. Production bundles externalize it for the ModuleLoader. For this
// isolated Node SSR test we substitute the same tiny primitive stubs other
// workbench SSR tests use (icons, Tooltip, Modal) and bundle the shared UI.
const primitivesSource = [
  "import * as React from 'react'",
  'const h = React.createElement',
  "const icon = (name) => function Icon(props) { return h('span', { 'data-stub-icon': name, className: props && props.className, size: props && props.size, 'aria-hidden': 'true' }) }",
  ...[
    'IconCheckOutlineRegular', 'IconChevronDownOutlineRegular', 'IconChevronLeftOutlineRegular',
    'IconChevronRightOutlineRegular', 'IconCloseOutlineRegular', 'IconInfoOutlineRegular',
    'IconSearchOutlineRegular', 'IconWarningOutlineRegular',
  ].map((name) => `export const ${name} = icon(${JSON.stringify(name)})`),
  "export function Tooltip(props) { return h('span', { 'data-stub-tooltip': props.label }, props.children) }",
  "export function Modal(props) { return props.open ? h('div', null, props.children) : null }",
].join('\n')
const primitivesStub = {
  name: 'native-workspace-ssr-primitives',
  setup(buildApi) {
    buildApi.onResolve({ filter: /^@deepseek-ai\/dsh-client-ui-primitives$/ }, () => ({ path: 'primitives', namespace: 'nws-ssr' }))
    buildApi.onLoad({ filter: /.*/, namespace: 'nws-ssr' }, () => ({ contents: primitivesSource, loader: 'js', resolveDir: repoRoot }))
  },
}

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
    plugins: [primitivesStub],
    define: { 'process.env.NODE_ENV': '"production"' },
    logLevel: 'silent',
  })
  const module = { exports: {} }
  new Function('require', 'module', 'exports', result.outputFiles[0].text)(require, module, module.exports)
  return module.exports
}

const ws = await loadTs('plugins/workbench-brand/src/client/workspace/index.ts')
const { NATIVE_WORKSPACE_TAB_ID, NATIVE_WORKSPACE_TAB_KIND, NATIVE_WORKSPACE_PARAMS_SCHEMA } = ws

const workBinding = (patch = {}) => ({
  sessionId: 'session-work',
  workId: 'work-poster',
  bindingVersion: 2,
  revision: 4,
  scope: 'posters',
  ...patch,
})

function createFakeService(initial = {}) {
  let mounted = initial.mounted
  let expanded = initial.expanded ?? true
  let fullscreen = initial.fullscreen ?? false
  let tabs = initial.tabs ? [...initial.tabs] : []
  let tabSeq = 0
  const mountedListeners = new Set()
  const inventoryListeners = new Set()
  const calls = { openTab: [], focus: [], toggle: 0, enterFullscreen: 0, exitFullscreen: 0 }
  const notifyMounted = () => { for (const listener of [...mountedListeners]) listener() }
  const notifyInventory = () => { for (const listener of [...inventoryListeners]) listener() }

  const service = {
    mounted: {
      getSnapshot: () => mounted,
      subscribe: (listener) => {
        mountedListeners.add(listener)
        return () => mountedListeners.delete(listener)
      },
    },
    openTabs: {
      getSnapshot: () => tabs.slice(),
      subscribe: (listener) => {
        inventoryListeners.add(listener)
        return () => inventoryListeners.delete(listener)
      },
    },
    openTab(kind, options = {}) {
      calls.openTab.push({ kind, options })
      if (mounted === undefined) throw new Error('openTab requires a mounted session')
      if (initial.appendTabs === true) {
        tabs = tabs.concat({ sessionId: mounted, tabId: `tab-${++tabSeq}`, kind, contentId: `content:${kind}:${tabSeq}` })
      } else {
        const existing = tabs.find(tab => tab.kind === kind && tab.sessionId === mounted)
        if (!existing) {
          tabs = tabs.concat({ sessionId: mounted, tabId: `tab-${++tabSeq}`, kind, contentId: `page:${kind}` })
        }
      }
      if (initial.syncInventory !== false) notifyInventory()
    },
    focus(tabId) { calls.focus.push(tabId) },
    isExpanded: () => expanded,
    toggleExpanded() {
      calls.toggle += 1
      expanded = !expanded
    },
    isFullscreen: () => fullscreen,
    enterFullscreen() {
      calls.enterFullscreen += 1
      fullscreen = true
      expanded = true
    },
    exitFullscreen() {
      calls.exitFullscreen += 1
      fullscreen = false
    },
  }

  return {
    service,
    calls,
    setMounted(sessionId) {
      mounted = sessionId
      notifyMounted()
    },
    notifyInventory,
    setExpanded(value) { expanded = value },
    setFullscreen(value) { fullscreen = value },
    getExpanded: () => expanded,
    getFullscreen: () => fullscreen,
    getLastParams: () => calls.openTab.length > 0 ? calls.openTab[calls.openTab.length - 1].options.params : undefined,
    getTabs: () => tabs.slice(),
  }
}

function makeInfo(binding = workBinding(), patch = {}) {
  const params = ws.buildWorkTabParams(binding, patch.title)
  const tabId = patch.tabId ?? 'tab-1'
  const tabVisible = patch.visible ?? true
  const sidebarExpanded = patch.expanded ?? true
  const sidebarFullscreen = patch.fullscreen ?? false
  return {
    sidebar: { expanded: sidebarExpanded, fullscreen: sidebarFullscreen },
    panel: { id: patch.paneId ?? 'pane-1', isFloating: patch.isFloating ?? false },
    tab: {
      id: tabId,
      kind: patch.kind ?? NATIVE_WORKSPACE_TAB_KIND,
      contentId: patch.contentId ?? `page:${NATIVE_WORKSPACE_TAB_KIND}`,
      title: patch.title ?? '春茶海报',
      visible: tabVisible,
      navigation: {
        address: patch.address ?? 'dsh-page://no996.workspace.artifact',
        params: patch.params ?? params,
        revision: patch.navigationRevision ?? 1,
      },
      signal: patch.signal ?? { aborted: false },
    },
  }
}

function createHarness(options = {}) {
  const fake = createFakeService(options)
  const nav = {
    calls: [],
    available: options.navAvailable !== false,
    handler: options.navHandler ?? ((sessionId) => fake.setMounted(sessionId)),
    isAvailable() { return nav.available },
    openSession(sessionId) {
      nav.calls.push(sessionId)
      nav.handler(sessionId)
    },
  }
  let clock = 0
  const controller = new ws.NativeWorkTabController({
    service: fake.service,
    navigation: nav,
    now: () => ++clock,
    sessionConfirmationTimeoutMs: options.timeout ?? 25,
  })
  controller.setTabTypeRegistered(options.registerType ?? true)
  controller.setTabBodyRegistered(options.registerBody ?? true)
  return { fake, nav, controller }
}

async function openAndConfirm(harness, binding = workBinding(), patch = {}) {
  const opened = await harness.controller.openOrReuse(binding)
  assert.equal(opened.ok, true, opened.message)
  const info = makeInfo(binding, { tabId: opened.tabId ?? 'tab-1', ...patch })
  const observation = harness.controller.observeTabInfo(binding.sessionId, info)
  assert.ok(observation)
  return { opened, info, observation }
}

/* -------------------------------------------------------------------------- */
/* Pure contracts                                                             */
/* -------------------------------------------------------------------------- */

test('validates binding fields and round-trips controlled tab params', () => {
  const binding = workBinding()
  const valid = ws.validateWorkBinding(binding)
  assert.equal(valid.ok, true)
  assert.deepEqual(valid.value, binding)
  assert.equal(Object.isFrozen(valid.value), true)

  const invalidCases = [
    [{ ...binding, sessionId: '' }, 'invalid-session'],
    [{ ...binding, sessionId: ' session-work' }, 'invalid-session'],
    [{ ...binding, workId: '  ' }, 'invalid-work'],
    [{ ...binding, bindingVersion: 0 }, 'invalid-binding-version'],
    [{ ...binding, bindingVersion: 1.5 }, 'invalid-binding-version'],
    [{ ...binding, revision: -1 }, 'invalid-revision'],
    [{ ...binding, revision: Number.NaN }, 'invalid-revision'],
    [{ ...binding, scope: '' }, 'invalid-scope'],
  ]
  for (const [value, code] of invalidCases) {
    const result = ws.validateWorkBinding(value)
    assert.equal(result.ok, false)
    assert.equal(result.code, code)
  }

  const params = ws.buildWorkTabParams(valid.value, '  春茶上新  ')
  assert.equal(params.schema, NATIVE_WORKSPACE_PARAMS_SCHEMA)
  assert.equal(params.title, '春茶上新')
  assert.deepEqual(ws.readWorkTabParams(params), params)
  assert.equal(ws.readWorkTabParams({ ...params, schema: 'other' }), null)
  assert.equal(ws.readWorkTabParams({ ...params, bindingVersion: 0 }), null)
  assert.equal(ws.readWorkTabParams({ ...params, revision: -2 }), null)
  assert.equal(ws.readWorkTabParams({ ...params, scope: '' }), null)

  const nextRevision = ws.readWorkTabParams(ws.buildWorkTabParams({ ...binding, revision: 5 }))
  assert.equal(ws.paramsMismatchReason(valid.value, nextRevision), 'revision-mismatch')
  assert.equal(ws.paramsMismatchReason(valid.value, ws.readWorkTabParams(ws.buildWorkTabParams({ ...binding, bindingVersion: 3 }))), 'binding-version-mismatch')
  assert.equal(ws.paramsMismatchReason(valid.value, ws.readWorkTabParams(ws.buildWorkTabParams({ ...binding, scope: undefined }))), 'scope-mismatch')
  assert.equal(ws.paramsMismatchReason(valid.value, ws.readWorkTabParams(ws.buildWorkTabParams({ ...binding, workId: 'other' }))), 'work-mismatch')
  assert.equal(ws.paramsMismatchReason(valid.value, ws.readWorkTabParams(ws.buildWorkTabParams({ ...binding, sessionId: 'session-other' }))), 'session-mismatch')
})

test('validates control targets and scene captures without accepting DOM or binary payloads', () => {
  const control = ws.validateControlTarget({ sessionId: 'session-control', scope: 'team', bindingVersion: 4 })
  assert.equal(control.ok, true)
  assert.deepEqual(control.value, { sessionId: 'session-control', scope: 'team', bindingVersion: 4 })
  assert.equal(ws.validateControlTarget({ sessionId: '' }).code, 'invalid-control-session')
  assert.equal(ws.validateControlTarget({ sessionId: 'session-control', bindingVersion: 0 }).code, 'invalid-control-binding-version')
  assert.equal(ws.validateControlTarget({ sessionId: 'session-control', scope: 3 }).code, 'invalid-scope')

  const good = ws.normalizeSceneCapture({
    sourcePage: 'posters',
    selectionDraftKey: 'draft:posters:session-work',
    scroll: { x: 4, y: 120 },
    focus: 'heading-1',
    layout: { expanded: true, fullscreen: false, paneId: 'pane-1', tabId: 'tab-1' },
  })
  assert.equal(good.ok, true)
  assert.deepEqual(good.value.scroll, { x: 4, y: 120 })
  assert.equal(ws.normalizeSceneCapture({ scroll: { x: Number.NaN, y: 0 } }).code, 'invalid-scene')
  assert.equal(ws.normalizeSceneCapture({ layout: { expanded: 'yes' } }).code, 'invalid-scene')
  assert.equal(ws.normalizeSceneCapture({ focus: { selector: 'div' } }).code, 'invalid-scene')
  assert.equal(ws.normalizeSceneCapture([]).code, 'invalid-scene')
  assert.equal(ws.normalizeSceneCapture(null).ok, true)
})

test('capability probe reports every missing public surface explicitly', () => {
  const empty = ws.inspectNativeWorkspaceCapabilities({})
  assert.equal(empty.canOpen, false)
  assert.equal(empty.canExpand, false)
  for (const capability of ['sidebar-right', 'open-tab', 'mounted', 'tab-registration', 'expansion', 'fullscreen', 'session-navigation']) {
    assert.ok(empty.missing.includes(capability), `missing should include ${capability}`)
  }

  const fake = createFakeService({ mounted: 'session-work' })
  const partial = ws.inspectNativeWorkspaceCapabilities({
    service: { mounted: { getSnapshot: fake.service.mounted.getSnapshot } },
    navigation: { openSession() {} },
    tabTypeRegistered: true,
    tabBodyRegistered: true,
  })
  assert.ok(partial.missing.includes('open-tab'))
  assert.ok(partial.missing.includes('open-tabs-inventory'))
  assert.ok(partial.missing.includes('mounted-subscription'))
  assert.equal(partial.sessionNavigation, true)

  const full = ws.inspectNativeWorkspaceCapabilities({
    service: fake.service,
    navigation: { openSession() {} },
    tabTypeRegistered: true,
    tabBodyRegistered: true,
  })
  assert.equal(full.canOpen, true)
  assert.equal(full.canExpand, true)
  assert.equal(full.fullscreen, true)
  assert.deepEqual(full.missing, [])
  assert.ok(ws.NATIVE_WORKSPACE_API_GAPS.length >= 5)
})

test('readWorkTabView rejects unbound, wrong-kind and cross-session tab info', () => {
  const binding = workBinding()
  const info = makeInfo(binding)
  const view = ws.readWorkTabView('session-work', info, NATIVE_WORKSPACE_TAB_KIND)
  assert.equal(view.ok, true)
  assert.deepEqual(view.binding, binding)
  assert.equal(view.title, ws.NATIVE_WORKSPACE_DEFAULT_TITLE)

  const invalid = ws.readWorkTabView('session-work', makeInfo(binding, { params: { schema: 'evil' } }), NATIVE_WORKSPACE_TAB_KIND)
  assert.equal(invalid.ok, false)
  assert.equal(invalid.reason, 'invalid-binding')
  const wrongKind = ws.readWorkTabView('session-work', info, 'other.kind')
  assert.equal(wrongKind.ok, false)
  assert.equal(wrongKind.reason, 'wrong-kind')
  const wrongSession = ws.readWorkTabView('session-other', info, NATIVE_WORKSPACE_TAB_KIND)
  assert.equal(wrongSession.ok, false)
  assert.equal(wrongSession.reason, 'session-mismatch')
})

/* -------------------------------------------------------------------------- */
/* Open, reuse and verification                                               */
/* -------------------------------------------------------------------------- */

test('openOrReuse returns unsupported and keeps the current view when APIs or registration are missing', async () => {
  const binding = workBinding()
  const bare = new ws.NativeWorkTabController()
  const noSidebar = await bare.openOrReuse(binding)
  assert.equal(noSidebar.ok, false)
  assert.equal(noSidebar.status, 'unsupported')
  assert.equal(noSidebar.code, 'no-sidebar')
  assert.equal(noSidebar.capability, 'sidebar-right')
  assert.deepEqual(noSidebar.fallback.actions, ['keep-current-view', 'open-original-session'])

  const unregistered = createHarness({ registerType: false })
  const notRegistered = await unregistered.controller.openOrReuse(binding)
  assert.equal(notRegistered.ok, false)
  assert.equal(notRegistered.status, 'unsupported')
  assert.equal(notRegistered.code, 'tab-not-registered')
  assert.equal(notRegistered.capability, 'tab-registration')
  assert.equal(unregistered.fake.calls.openTab.length, 0)

  const noOpenTabService = {
    mounted: createFakeService({ mounted: 'session-work' }).service.mounted,
    isExpanded: () => true,
    toggleExpanded() {},
  }
  const cut = new ws.NativeWorkTabController({ service: noOpenTabService })
  cut.setTabTypeRegistered(true)
  cut.setTabBodyRegistered(true)
  const noOpenTab = await cut.openOrReuse(binding)
  assert.equal(noOpenTab.ok, false)
  assert.equal(noOpenTab.status, 'unsupported')
  assert.equal(noOpenTab.code, 'missing-open-tab')
  assert.equal(noOpenTab.capability, 'open-tab')

  const noMount = createHarness({ mounted: undefined, navAvailable: false })
  const noNavigation = await noMount.controller.openOrReuse(binding)
  assert.equal(noNavigation.ok, false)
  assert.equal(noNavigation.status, 'unsupported')
  assert.equal(noNavigation.code, 'missing-session-navigation')
  assert.equal(noNavigation.capability, 'session-navigation')
  assert.deepEqual(noNavigation.fallback.actions, ['keep-current-view'])
  assert.equal(noMount.fake.calls.openTab.length, 0)
  assert.equal(noMount.nav.calls.length, 0)
})

test('opens with controlled params, confirms via live tabInfo, then reuses by focus and expands', async () => {
  const binding = workBinding()
  const { fake, controller } = createHarness({ mounted: binding.sessionId })
  const opened = await controller.openOrReuse(binding)
  assert.equal(opened.ok, true)
  assert.equal(opened.status, 'opened')
  assert.equal(opened.verification, 'pending')
  assert.equal(opened.via, 'open-tab')
  assert.equal(opened.tabId, 'tab-1')
  assert.equal(fake.calls.openTab.length, 1)
  assert.equal(fake.calls.openTab[0].kind, NATIVE_WORKSPACE_TAB_KIND)
  assert.deepEqual(fake.getLastParams(), ws.buildWorkTabParams(binding))
  assert.equal(controller.getTabVerification(binding).status, 'pending')

  const info = makeInfo(binding, { tabId: 'tab-1', navigationRevision: 7 })
  controller.observeTabInfo(binding.sessionId, info)
  const confirmed = controller.getTabVerification(binding)
  assert.equal(confirmed.status, 'confirmed')
  assert.equal(confirmed.verified, true)
  assert.equal(confirmed.navigationRevision, 7)
  assert.equal(confirmed.visible, true)
  assert.equal(controller.getSnapshot().role, 'work')

  fake.setExpanded(false)
  const reused = await controller.openOrReuse(binding)
  assert.equal(reused.ok, true)
  assert.equal(reused.status, 'reused')
  assert.equal(reused.verification, 'confirmed')
  assert.equal(reused.via, 'focus')
  assert.equal(reused.tabId, 'tab-1')
  assert.equal(reused.navigationRevision, 7)
  assert.deepEqual(fake.calls.focus, ['tab-1'])
  assert.equal(fake.calls.toggle, 1)
  assert.equal(fake.getExpanded(), true)
  assert.equal(fake.calls.openTab.length, 1)

  const reusedAgain = await controller.openOrReuse(binding)
  assert.equal(reusedAgain.ok, true)
  assert.equal(reusedAgain.status, 'reused')
  assert.equal(fake.calls.toggle, 1)
})

test('a changed revision re-navigates through openTab and stale read-back is reported', async () => {
  const harness = createHarness({ mounted: 'session-work' })
  const first = workBinding({ revision: 4 })
  await openAndConfirm(harness, first, { navigationRevision: 2 })
  const second = workBinding({ revision: 5 })
  const renewed = await harness.controller.openOrReuse(second)
  assert.equal(renewed.ok, true)
  assert.equal(renewed.status, 'reused')
  assert.equal(renewed.verification, 'pending')
  assert.equal(renewed.via, 'open-tab')
  assert.equal(harness.fake.calls.openTab.length, 2)
  assert.equal(ws.readWorkTabParams(harness.fake.getLastParams()).revision, 5)
  assert.deepEqual(harness.fake.calls.focus, [])

  const info = makeInfo(second, { tabId: 'tab-1', navigationRevision: 3 })
  harness.controller.observeTabInfo(second.sessionId, info)
  assert.equal(harness.controller.getTabVerification(second).status, 'confirmed')
  const stale = harness.controller.getTabVerification(first)
  assert.equal(stale.status, 'stale')
  assert.equal(stale.reason, 'revision-mismatch')
})

test('session navigation waits for mounted confirmation, rejects timeouts, and supersedes stale intents', async () => {
  // A second intent cancels the first bounded wait before it can open a tab.
  const harness = createHarness({
    mounted: undefined,
    navHandler: (sessionId) => {
      if (sessionId === 'session-work-2') harness.fake.setMounted(sessionId)
    },
  })
  const firstBinding = workBinding({ sessionId: 'session-work-1' })
  const secondBinding = workBinding({ sessionId: 'session-work-2' })
  const firstPromise = harness.controller.openOrReuse(firstBinding)
  const secondPromise = harness.controller.openOrReuse(secondBinding)
  const [first, second] = await Promise.all([firstPromise, secondPromise])
  assert.equal(first.ok, false)
  assert.equal(first.status, 'stale')
  assert.equal(first.code, 'superseded')
  assert.equal(second.ok, true)
  assert.equal(second.sessionId, 'session-work-2')
  assert.deepEqual(harness.nav.calls, ['session-work-1', 'session-work-2'])
  assert.equal(harness.fake.calls.openTab.length, 1)
  assert.equal(harness.fake.getLastParams().sessionId, 'session-work-2')

  // A navigation that never mounts the target fails without touching openTab.
  const never = createHarness({ mounted: undefined, navHandler: () => {}, timeout: 15 })
  const timedOut = await never.controller.openOrReuse(workBinding())
  assert.equal(timedOut.ok, false)
  assert.equal(timedOut.status, 'failed')
  assert.equal(timedOut.code, 'session-not-confirmed')
  assert.equal(never.fake.calls.openTab.length, 0)
  assert.equal(never.fake.calls.focus.length, 0)
  assert.equal(never.controller.getSnapshot().role, 'unknown')

  // Navigating from a global business panel (mounted undefined) goes through the native session first.
  const synced = createHarness({ mounted: undefined })
  const syncedOpen = await synced.controller.openOrReuse(workBinding())
  assert.equal(syncedOpen.ok, true)
  assert.deepEqual(synced.nav.calls, ['session-work'])
  assert.equal(synced.fake.calls.openTab.length, 1)
})

/* -------------------------------------------------------------------------- */
/* Collapse / expand                                                          */
/* -------------------------------------------------------------------------- */

test('collapse and expand are idempotent, bounded, and honest about missing APIs', async () => {
  const harness = createHarness({ mounted: 'session-work', expanded: true })
  const collapsed = harness.controller.collapse()
  assert.equal(collapsed.ok, true)
  assert.equal(collapsed.status, 'collapsed')
  assert.equal(collapsed.changed, true)
  assert.equal(collapsed.expanded, false)
  assert.equal(harness.fake.calls.toggle, 1)

  const unchanged = harness.controller.collapse()
  assert.equal(unchanged.ok, true)
  assert.equal(unchanged.status, 'unchanged')
  assert.equal(unchanged.changed, false)
  assert.equal(harness.fake.calls.toggle, 1)

  const expanded = harness.controller.expand()
  assert.equal(expanded.ok, true)
  assert.equal(expanded.status, 'expanded')
  assert.equal(harness.fake.getExpanded(), true)
  assert.equal(harness.fake.calls.toggle, 2)

  const toggled = harness.controller.toggle()
  assert.equal(toggled.ok, true)
  assert.equal(toggled.status, 'collapsed')
  assert.equal(harness.fake.calls.toggle, 3)

  const binding = workBinding()
  await openAndConfirm(harness, binding)
  const withContext = harness.controller.expand({ binding, tabId: 'tab-1' })
  assert.equal(withContext.ok, true)
  assert.equal(withContext.matchedTabId, 'tab-1')

  const wrongSession = harness.controller.collapse({ sessionId: 'session-other' })
  assert.equal(wrongSession.ok, false)
  assert.equal(wrongSession.status, 'rejected')
  assert.equal(wrongSession.code, 'session-not-mounted')

  const wrongBindingSession = harness.controller.expand({ binding: workBinding({ sessionId: 'session-other' }) })
  assert.equal(wrongBindingSession.ok, false)
  assert.equal(wrongBindingSession.code, 'session-not-mounted')

  const staleInfo = makeInfo(workBinding({ revision: 5 }), { tabId: 'tab-1' })
  harness.controller.observeTabInfo(binding.sessionId, staleInfo)
  const stale = harness.controller.collapse({ binding })
  assert.equal(stale.ok, false)
  assert.equal(stale.status, 'stale')
  assert.equal(stale.code, 'binding-mismatch')
  const togglesBeforeClosed = harness.fake.calls.toggle
  const closedTab = harness.controller.collapse({ sessionId: 'session-work', tabId: 'missing-tab' })
  assert.equal(closedTab.ok, false)
  assert.equal(closedTab.status, 'stale')
  assert.equal(closedTab.code, 'tab-closed')
  assert.equal(harness.fake.calls.toggle, togglesBeforeClosed)

  const invalid = harness.controller.expand({ binding: { ...binding, revision: -1 } })
  assert.equal(invalid.ok, false)
  assert.equal(invalid.status, 'rejected')
  assert.equal(invalid.code, 'invalid-revision')

  const noMounted = createHarness({ mounted: undefined })
  const rejected = noMounted.controller.collapse()
  assert.equal(rejected.ok, false)
  assert.equal(rejected.status, 'rejected')
  assert.equal(rejected.code, 'no-mounted-session')

  const fake = createFakeService({ mounted: 'session-work' })
  const serviceWithoutExpansion = { ...fake.service, isExpanded: undefined, toggleExpanded: undefined }
  const degraded = new ws.NativeWorkTabController({ service: serviceWithoutExpansion })
  const unsupported = degraded.collapse()
  assert.equal(unsupported.ok, false)
  assert.equal(unsupported.status, 'unsupported')
  assert.equal(unsupported.code, 'missing-expansion')
  assert.equal(unsupported.capability, 'expansion')
  assert.ok(unsupported.fallback.actions.includes('use-native-sidebar-controls'))
  assert.equal(unsupported.fallback.actions.includes('open-original-session'), false)
})

/* -------------------------------------------------------------------------- */
/* Switch to control and return                                               */
/* -------------------------------------------------------------------------- */

test('switchToControl saves an immutable scene before switching and never touches the control conversation tabs', async () => {
  const binding = workBinding()
  const harness = createHarness({ mounted: binding.sessionId })
  await openAndConfirm(harness, binding, { paneId: 'pane-A', navigationRevision: 9 })
  const capture = {
    sourcePage: 'posters',
    selectionDraftKey: 'draft:posters:session-work',
    scroll: { x: 0, y: 120 },
    focus: 'heading-1',
    layout: { expanded: true, fullscreen: false },
  }
  const control = { sessionId: 'session-control', scope: 'team', bindingVersion: 4 }
  const switched = await harness.controller.switchToControl({ binding, control, scene: capture })
  assert.equal(switched.ok, true, switched.message)
  assert.equal(switched.status, 'switched')
  assert.equal(switched.fromSessionId, binding.sessionId)
  assert.equal(switched.controlSessionId, control.sessionId)
  assert.deepEqual(switched.control, control)
  assert.equal(switched.verification, 'confirmed')
  assert.equal(switched.returnDepth, 1)
  assert.deepEqual(switched.scene.binding, binding)
  assert.deepEqual(switched.scene.control, control)
  assert.equal(switched.scene.sourcePage, 'posters')
  assert.equal(switched.scene.selectionDraftKey, 'draft:posters:session-work')
  assert.deepEqual(switched.scene.scroll, { x: 0, y: 120 })
  assert.equal(switched.scene.focus, 'heading-1')
  assert.deepEqual(switched.scene.layout, { expanded: true, fullscreen: false, paneId: 'pane-A', tabId: 'tab-1' })
  assert.equal(Object.isFrozen(switched.scene), true)
  assert.equal(Object.isFrozen(switched.scene.scroll), true)

  capture.scroll.y = 999
  assert.equal(switched.scene.scroll.y, 120, 'scene must not alias the caller capture')
  assert.deepEqual(harness.nav.calls, ['session-control'])
  assert.equal(harness.fake.getLastParams().sessionId, binding.sessionId)
  assert.equal(harness.fake.calls.openTab.length, 1, 'the control conversation must not inherit or open the work tab')
  const snapshot = harness.controller.getSnapshot()
  assert.equal(snapshot.role, 'control')
  assert.equal(snapshot.controlSessionId, 'session-control')
  assert.equal(snapshot.returnDepth, 1)
  assert.deepEqual(harness.controller.getReturnStack(), [switched.scene])
})

test('switchToControl rejects invalid, stale, same-session and unverifiable targets without navigating or saving', async () => {
  const binding = workBinding()
  const control = { sessionId: 'session-control', scope: 'team', bindingVersion: 4 }
  const harness = createHarness({ mounted: binding.sessionId })
  await openAndConfirm(harness, binding)

  const same = await harness.controller.switchToControl({ binding, control: { sessionId: binding.sessionId } })
  assert.equal(same.ok, false)
  assert.equal(same.status, 'rejected')
  assert.equal(same.code, 'same-session')

  const invalidControl = await harness.controller.switchToControl({ binding, control: { sessionId: '' } })
  assert.equal(invalidControl.code, 'invalid-control-session')
  const invalidControlVersion = await harness.controller.switchToControl({ binding, control: { sessionId: 'session-control', bindingVersion: 0 } })
  assert.equal(invalidControlVersion.code, 'invalid-control-binding-version')
  const badBinding = await harness.controller.switchToControl({ binding: { ...binding, revision: -1 }, control })
  assert.equal(badBinding.code, 'invalid-revision')

  const badCapture = await harness.controller.switchToControl({ binding, control, scene: { scroll: { x: Number.NaN, y: 0 } } })
  assert.equal(badCapture.ok, false)
  assert.equal(badCapture.status, 'rejected')
  assert.equal(badCapture.code, 'invalid-scene')

  assert.equal(harness.nav.calls.length, 0)
  assert.equal(harness.controller.getSnapshot().returnDepth, 0)

  // A stale work revision is rejected against the latest live observation.
  await openAndConfirm(harness, workBinding({ revision: 5 }))
  const openTabCountBeforeStaleSwitch = harness.fake.calls.openTab.length
  const staleBinding = workBinding({ revision: 4 })
  const stale = await harness.controller.switchToControl({ binding: staleBinding, control })
  assert.equal(stale.ok, false)
  assert.equal(stale.status, 'stale')
  assert.equal(stale.code, 'binding-mismatch')
  assert.equal(harness.nav.calls.length, 0)
  assert.equal(harness.controller.getSnapshot().returnDepth, 0)

  // Without any observation, the pending tracked request for the same work is enough, but it is reported honestly.
  const pendingHarness = createHarness({ mounted: binding.sessionId })
  const opened = await pendingHarness.controller.openOrReuse(binding)
  assert.equal(opened.ok, true)
  const pendingSwitch = await pendingHarness.controller.switchToControl({ binding, control })
  assert.equal(pendingSwitch.ok, true)
  assert.equal(pendingSwitch.verification, 'unconfirmed')

  // Unmounted/global-panel and wrong-session states never guess a target.
  const unmounted = createHarness({ mounted: undefined })
  const noSession = await unmounted.controller.switchToControl({ binding, control })
  assert.equal(noSession.ok, false)
  assert.equal(noSession.status, 'rejected')
  assert.equal(noSession.code, 'no-mounted-session')
  assert.equal(unmounted.nav.calls.length, 0)

  const otherMounted = createHarness({ mounted: 'session-other', navHandler: () => {} })
  const wrongSession = await otherMounted.controller.switchToControl({ binding, control })
  assert.equal(wrongSession.ok, false)
  assert.equal(wrongSession.status, 'rejected')
  assert.equal(wrongSession.code, 'work-session-not-mounted')
  assert.equal(otherMounted.nav.calls.length, 0)

  assert.equal(harness.fake.calls.openTab.length, openTabCountBeforeStaleSwitch)
})

test('switchToControl degrades honestly when session navigation is missing or fails', async () => {
  const binding = workBinding()
  const control = { sessionId: 'session-control' }
  const noNav = createHarness({ mounted: binding.sessionId, navAvailable: false })
  await openAndConfirm(noNav, binding)
  const unsupported = await noNav.controller.switchToControl({ binding, control })
  assert.equal(unsupported.ok, false)
  assert.equal(unsupported.status, 'unsupported')
  assert.equal(unsupported.code, 'missing-session-navigation')
  assert.equal(unsupported.capability, 'session-navigation')
  assert.deepEqual(unsupported.fallback.actions, ['keep-current-view'])
  assert.equal(noNav.fake.getTabs().length > 0, true)
  assert.equal(noNav.controller.getSnapshot().role, 'work')
  assert.equal(noNav.controller.getSnapshot().returnDepth, 0)

  const throwing = createHarness({
    mounted: binding.sessionId,
    navHandler: () => { throw new Error('navigation rejected') },
  })
  await openAndConfirm(throwing, binding)
  const failed = await throwing.controller.switchToControl({ binding, control })
  assert.equal(failed.ok, false)
  assert.equal(failed.status, 'failed')
  assert.equal(failed.code, 'navigation-failed')
  assert.equal(throwing.controller.getSnapshot().returnDepth, 0)

  const timeoutHarness = createHarness({ mounted: binding.sessionId, timeout: 15, navHandler: () => {} })
  await openAndConfirm(timeoutHarness, binding)
  const timedOut = await timeoutHarness.controller.switchToControl({ binding, control })
  assert.equal(timedOut.ok, false)
  assert.equal(timedOut.status, 'failed')
  assert.equal(timedOut.code, 'session-not-confirmed')
  assert.equal(timeoutHarness.controller.getSnapshot().returnDepth, 0)
})

test('returnToWork pops the source stack in order, reopens with a fresher binding and restores the saved scene', async () => {
  const binding = workBinding()
  const control = { sessionId: 'session-control', scope: 'team', bindingVersion: 4 }
  const harness = createHarness({ mounted: binding.sessionId })
  await openAndConfirm(harness, binding)
  const capture = {
    sourcePage: 'posters',
    selectionDraftKey: 'draft:posters:session-work',
    scroll: { x: 10, y: 220 },
    focus: 'title-field',
    layout: { expanded: true, fullscreen: false },
  }
  const switched = await harness.controller.switchToControl({ binding, control, scene: capture })
  assert.equal(switched.ok, true)

  let restoredWith = null
  const newer = workBinding({ revision: 6, bindingVersion: 3 })
  const returned = await harness.controller.returnToWork({
    binding: newer,
    expectedControlSessionId: control.sessionId,
    restoreScene: (scene) => { restoredWith = scene },
  })
  assert.equal(returned.ok, true, returned.message)
  assert.equal(returned.status, 'returned')
  assert.equal(returned.sessionId, binding.sessionId)
  assert.deepEqual(returned.binding, newer)
  assert.equal(returned.open.ok, true)
  assert.equal(returned.open.verification, 'pending')
  assert.equal(returned.returnDepth, 0)
  assert.equal(returned.restoration.layout, 'restored')
  assert.equal(returned.restoration.caller, 'applied')
  assert.deepEqual(returned.restoration.missing, [])
  assert.equal(restoredWith, returned.scene)
  assert.equal(restoredWith.selectionDraftKey, 'draft:posters:session-work')
  assert.deepEqual(restoredWith.scroll, { x: 10, y: 220 })
  assert.deepEqual(restoredWith.scroll, returned.scene.scroll)
  assert.equal(restoredWith.focus, 'title-field')
  assert.deepEqual(harness.nav.calls, ['session-control', 'session-work'])
  assert.equal(harness.fake.getLastParams().revision, 6)
  assert.equal(harness.fake.getLastParams().bindingVersion, 3)
  assert.equal(harness.controller.getSnapshot().role, 'work')
  assert.equal(harness.controller.getSnapshot().returnDepth, 0)
  assert.equal(Object.isFrozen(returned.restoration), true)

  const noScene = await harness.controller.returnToWork()
  assert.equal(noScene.ok, false)
  assert.equal(noScene.status, 'rejected')
  assert.equal(noScene.code, 'no-return-scene')
  assert.deepEqual(noScene.fallback.actions, ['open-original-session', 'open-work-from-history'])
})

test('returnToWork preserves the scene on unsupported/failed returns and never pops early', async () => {
  const binding = workBinding()
  const control = { sessionId: 'session-control', scope: 'team' }
  const harness = createHarness({ mounted: binding.sessionId })
  await openAndConfirm(harness, binding)
  const switched = await harness.controller.switchToControl({
    binding,
    control,
    scene: { selectionDraftKey: 'draft:keep-me', layout: { expanded: false, fullscreen: false } },
  })
  assert.equal(switched.ok, true)

  // Validation failures keep depth = 1.
  const mismatched = await harness.controller.returnToWork({ binding: workBinding({ workId: 'other-work' }) })
  assert.equal(mismatched.ok, false)
  assert.equal(mismatched.status, 'rejected')
  assert.equal(mismatched.code, 'scene-mismatch')
  const wrongControl = await harness.controller.returnToWork({ expectedControlSessionId: 'session-other' })
  assert.equal(wrongControl.ok, false)
  assert.equal(wrongControl.status, 'stale')
  assert.equal(wrongControl.code, 'control-session-changed')
  assert.equal(harness.controller.getSnapshot().returnDepth, 1)

  // Missing navigation API: unsupported, scene retained, no tab opened.
  harness.nav.available = false
  const unsupported = await harness.controller.returnToWork()
  assert.equal(unsupported.ok, false)
  assert.equal(unsupported.status, 'unsupported')
  assert.equal(unsupported.code, 'missing-session-navigation')
  assert.equal(unsupported.capability, 'session-navigation')
  assert.equal(harness.controller.getSnapshot().returnDepth, 1)
  assert.equal(harness.fake.calls.openTab.length, 1)
  assert.deepEqual(harness.nav.calls, ['session-control'])
  harness.nav.available = true

  // Navigation never confirms the work session: failed, scene retained.
  const normalHandler = harness.nav.handler
  harness.nav.handler = () => {}
  const timedOut = await harness.controller.returnToWork()
  assert.equal(timedOut.ok, false)
  assert.equal(timedOut.status, 'failed')
  assert.equal(timedOut.code, 'session-not-confirmed')
  assert.equal(harness.controller.getSnapshot().returnDepth, 1)
  harness.nav.handler = normalHandler

  // Retry with the retained scene succeeds. Saved expanded=false is restored after reopening.
  assert.equal(harness.fake.getExpanded(), true)
  const returned = await harness.controller.returnToWork({ expectedControlSessionId: control.sessionId })
  assert.equal(returned.ok, true, returned.message)
  assert.equal(returned.returnDepth, 0)
  assert.equal(harness.fake.getExpanded(), false)
  assert.equal(returned.restoration.layout, 'restored')
  assert.equal(returned.restoration.caller, 'not-provided')
  assert.equal(returned.scene.selectionDraftKey, 'draft:keep-me')
})

test('returnToWork reports partial layout restoration when expansion APIs are absent', async () => {
  const binding = workBinding()
  const control = { sessionId: 'session-control' }
  const harness = createHarness({ mounted: binding.sessionId })
  await openAndConfirm(harness, binding)
  const switched = await harness.controller.switchToControl({ binding, control, scene: { layout: { expanded: false, fullscreen: false } } })
  assert.equal(switched.ok, true)
  delete harness.fake.service.isExpanded
  delete harness.fake.service.toggleExpanded
  const returned = await harness.controller.returnToWork()
  assert.equal(returned.ok, true, returned.message)
  assert.equal(returned.restoration.layout, 'partial')
  assert.deepEqual(returned.restoration.missing, ['expansion'])
  assert.equal(returned.returnDepth, 0)
})

test('returnToWork tolerates a throwing restoreScene callback and reports it', async () => {
  const binding = workBinding()
  const harness = createHarness({ mounted: binding.sessionId })
  await openAndConfirm(harness, binding)
  const switched = await harness.controller.switchToControl({ binding, control: { sessionId: 'session-control' } })
  assert.equal(switched.ok, true)
  const returned = await harness.controller.returnToWork({
    restoreScene: () => { throw new Error('renderer exploded') },
  })
  assert.equal(returned.ok, true)
  assert.equal(returned.restoration.caller, 'failed')
  assert.equal(returned.returnDepth, 0)
})

/* -------------------------------------------------------------------------- */
/* React registration helper                                                  */
/* -------------------------------------------------------------------------- */

function createFakeCtx() {
  const fake = createFakeService({ mounted: 'session-work' })
  const types = []
  const slotRegistrations = []
  const injections = []
  const components = new Map()
  const cleanupStack = []
  const navCalls = []
  const scope = {
    sidebarRight: fake.service,
    sidebarRightTabs: {
      register(definition) {
        types.push(definition)
        return () => { definition.__disposed = true }
      },
    },
    slots: {
      inject(name, callback) {
        const release = callback()
        return () => { if (typeof release === 'function') release() }
      },
      register(definition, component) {
        slotRegistrations.push({ ...definition, component })
        components.set(definition.name, component)
        return () => { components.delete(definition.name) }
      },
    },
    effect(effector, label) {
      const release = effector()
      if (typeof release === 'function') cleanupStack.push({ label, release })
    },
  }
  const ctx = {
    get(name) {
      if (name === 'sidebarRight') return fake.service
      if (name === 'uiWorkspace') {
        return { openSession(sessionId) { navCalls.push(sessionId); fake.setMounted(sessionId) } }
      }
      return undefined
    },
    inject(names, callback) {
      injections.push(names)
      callback(scope)
    },
  }
  return {
    ctx,
    fake,
    types,
    slotRegistrations,
    injections,
    components,
    navCalls,
    dispose() {
      for (const entry of cleanupStack.splice(0).reverse()) entry.release()
    },
  }
}

test('registerNativeWorkspace registers tab type, body and title slots, then renders custom and degraded views', async () => {
  const env = createFakeCtx()
  const errors = []
  let ready = null
  const BodyRenderer = (props) => React.createElement('div', {
    'data-test-body': props.binding.workId,
    'data-test-visible': String(props.visible),
    'data-test-controller': props.controller instanceof ws.NativeWorkTabController ? 'yes' : 'no',
  }, `${props.title} · V${props.binding.revision}`)
  const TitleRenderer = (props) => React.createElement('b', { 'data-test-title': props.binding.workId }, `标题:${props.title}`)

  const registration = ws.registerNativeWorkspace(env.ctx, {
    renderBody: BodyRenderer,
    renderTitle: TitleRenderer,
    onReady: (value) => { ready = value },
    onError: (error) => { errors.push(error) },
  })

  assert.deepEqual(errors, [])
  assert.equal(ready, registration)
  assert.deepEqual(env.injections, [['sidebarRight', 'sidebarRightTabs']])
  assert.equal(env.types.length, 1)
  assert.equal(env.types[0].id, NATIVE_WORKSPACE_TAB_ID)
  assert.equal(env.types[0].kind, NATIVE_WORKSPACE_TAB_KIND)
  assert.equal(env.types[0].keepMounted, true)
  assert.equal(env.types[0].title('dsh-page://no996.workspace.artifact'), '作品')
  assert.deepEqual(env.slotRegistrations.map(row => [row.name, row.key]), [
    ['sidebar.right.pane.tab', NATIVE_WORKSPACE_TAB_ID],
    ['sidebar.right.pane.tab.title', NATIVE_WORKSPACE_TAB_ID],
  ])
  assert.equal(ws.getNativeWorkspaceController(env.ctx), registration.controller)
  assert.equal(ws.getNativeWorkspaceRuntime().controller, registration.controller)
  assert.equal(registration.controller.getCapabilities().tabRegistration, true)

  const binding = workBinding()
  const opened = await registration.controller.openOrReuse(binding)
  assert.equal(opened.ok, true)
  assert.deepEqual(env.navCalls, [])
  const info = makeInfo(binding, { tabId: 'tab-1', title: '春茶上新' })
  const html = renderToStaticMarkup(React.createElement(registration.Body, {
    sessionId: binding.sessionId,
    useTabInfo: () => info,
  }))
  assert.match(html, /data-test-body="work-poster"/)
  assert.match(html, /data-test-visible="true"/)
  assert.match(html, /data-test-controller="yes"/)
  assert.match(html, /春茶上新 · V4/)

  const titleHtml = renderToStaticMarkup(React.createElement(registration.Title, {
    sessionId: binding.sessionId,
    useTabInfo: () => info,
  }))
  assert.match(titleHtml, /data-test-title="work-poster"/)
  assert.match(titleHtml, /标题:春茶上新/)

  // Missing official tabInfo / invalid params / wrong session all degrade to explicit, escaped empty states.
  const missingInfo = renderToStaticMarkup(React.createElement(registration.Body, { sessionId: binding.sessionId }))
  assert.match(missingInfo, /data-no996-workspace-degraded="missing-tab-info"/)

  const invalidInfo = makeInfo(binding, { tabId: 'tab-1', params: { schema: 'untrusted' } })
  const invalidHtml = renderToStaticMarkup(React.createElement(registration.Body, {
    sessionId: binding.sessionId,
    useTabInfo: () => invalidInfo,
  }))
  assert.match(invalidHtml, /data-no996-workspace-degraded="invalid-binding"/)
  assert.doesNotMatch(invalidHtml, /data-test-body/)

  const wrongSessionInfo = makeInfo(workBinding({ sessionId: 'session-other' }), { tabId: 'tab-1' })
  const wrongSessionHtml = renderToStaticMarkup(React.createElement(registration.Body, {
    sessionId: binding.sessionId,
    useTabInfo: () => wrongSessionInfo,
  }))
  assert.match(wrongSessionHtml, /data-no996-workspace-degraded="session-mismatch"/)
  assert.doesNotMatch(wrongSessionHtml, /data-test-body/)

  env.dispose()
  assert.equal(registration.controller.isDisposed(), true)
  assert.equal(ws.getNativeWorkspaceController(env.ctx), null)
  assert.equal(ws.getNativeWorkspaceRuntime(), null)
  assert.equal(env.components.size, 0)
  assert.equal(env.types[0].__disposed, true)
})

test('registerNativeWorkspace without ctx.inject reports a diagnosable error and remains safely unsupported', async () => {
  const errors = []
  const registration = ws.registerNativeWorkspace({}, { onError: (error) => { errors.push(error) } })
  assert.equal(errors.length, 1)
  assert.match(errors[0].message, /ctx\.inject/)
  assert.equal(registration.tabId, NATIVE_WORKSPACE_TAB_ID)
  const result = await registration.controller.openOrReuse(workBinding())
  assert.equal(result.ok, false)
  assert.equal(result.status, 'unsupported')
  assert.equal(result.code, 'no-sidebar')
  registration.dispose()
  assert.equal(ws.getNativeWorkspaceRuntime(), null)
})

/* -------------------------------------------------------------------------- */
/* Read-only content registry and the default artwork stage                   */
/* -------------------------------------------------------------------------- */

function snapshotFor(binding = workBinding(), patch = {}) {
  return {
    workId: binding.workId,
    revision: binding.revision,
    ...(binding.scope === undefined ? {} : { scope: binding.scope }),
    kindLabel: '公众号文章',
    summary: '来自已保存版本的内容摘要',
    sourceLabel: '原稿只读快照',
    blocks: [
      { type: 'heading', text: '春茶上新' },
      { type: 'paragraph', text: '这是业务注册的真实正文，不是模拟内容。' },
      { type: 'quote', text: '一段引用。' },
      { type: 'list', items: ['条目一', '条目二'] },
    ],
    ...patch,
  }
}

test('read-only content registry only returns snapshots matching work, revision and scope', () => {
  const binding = workBinding()
  const registry = ws.createNativeArtifactContentRegistry()
  assert.equal(registry.size, 0)
  assert.deepEqual(registry.resolve(binding), { status: 'empty', reason: 'no-provider' })

  const off = registry.register({ id: 'test.saved', label: '原稿快照', resolve: () => snapshotFor(binding) })
  assert.equal(registry.size, 1)
  const ready = registry.resolve(binding)
  assert.equal(ready.status, 'ready')
  assert.equal(ready.sourceId, 'test.saved')
  assert.equal(ready.sourceLabel, '原稿只读快照')
  assert.equal(ready.snapshot.blocks.length, 4)
  assert.equal(Object.isFrozen(ready.snapshot), true)
  assert.equal(Object.isFrozen(ready.snapshot.blocks), true)
  off()
  assert.equal(registry.size, 0)
  assert.equal(registry.resolve(binding).status, 'empty')

  // Any identity mismatch is stale and must never leak another version's body.
  for (const patch of [
    { revision: binding.revision + 1 },
    { scope: 'wechat-article' },
    { scope: undefined },
    { workId: 'work-other' },
  ]) {
    const mismatch = ws.createNativeArtifactContentRegistry()
    mismatch.register({ id: 'test.mismatch', resolve: () => snapshotFor(binding, patch) })
    const stale = mismatch.resolve(binding)
    assert.equal(stale.status, 'stale', JSON.stringify(patch))
    assert.equal('snapshot' in stale, false)
    assert.match(stale.message, /拒绝显示旧正文/)
  }

  // A provider returning null simply has nothing for this binding.
  const empty = ws.createNativeArtifactContentRegistry()
  empty.register({ id: 'test.empty', resolve: () => null })
  assert.deepEqual(empty.resolve(binding), { status: 'empty', reason: 'no-snapshot' })

  // Malformed blocks, thrown errors and invalid results become a generic error
  // without the raw exception text (which could contain a path or payload).
  const invalid = ws.createNativeArtifactContentRegistry()
  for (const bad of [
    snapshotFor(binding, { blocks: [] }),
    snapshotFor(binding, { blocks: [{ type: 'html', text: '<script>alert(1)</script>' }] }),
    snapshotFor(binding, { blocks: [{ type: 'paragraph', text: '   ' }] }),
    snapshotFor(binding, { blocks: [{ type: 'list', items: [] }] }),
  ]) {
    invalid.register({ id: 'test.invalid', resolve: () => bad })
    const result = invalid.resolve(binding)
    assert.equal(result.status, 'error')
    assert.equal('snapshot' in result, false)
  }
  const throwing = ws.createNativeArtifactContentRegistry()
  throwing.register({
    id: 'test.throwing',
    resolve: () => { throw new Error('C:/private/user/doc.txt') },
  })
  const thrown = throwing.resolve(binding)
  assert.equal(thrown.status, 'error')
  assert.doesNotMatch(thrown.message, /private|doc\.txt/)

  // Registration order defines precedence; a failing newer provider falls back
  // to an earlier valid one, while a newer valid snapshot wins.
  const layered = ws.createNativeArtifactContentRegistry()
  layered.register({ id: 'older', resolve: () => snapshotFor(binding, { summary: '旧来源' }) })
  layered.register({ id: 'broken', resolve: () => { throw new Error('broken provider') } })
  const fallback = layered.resolve(binding)
  assert.equal(fallback.status, 'ready')
  assert.equal(fallback.sourceId, 'older')
  layered.register({ id: 'newer', resolve: () => snapshotFor(binding, { summary: '新来源' }) })
  const preferred = layered.resolve(binding)
  assert.equal(preferred.status, 'ready')
  assert.equal(preferred.sourceId, 'newer')
  assert.equal(preferred.snapshot.summary, '新来源')

  assert.throws(() => registry.register({ id: '', resolve: () => null }), /非空 id/)
  assert.throws(() => registry.register({ id: 'x', resolve: null }), /resolve/)
})

test('registerNativeWorkspace default renderer is NativeArtifactStage with honest empty content and real identity', async () => {
  const env = createFakeCtx()
  const errors = []
  const registration = ws.registerNativeWorkspace(env.ctx, { onError: (error) => { errors.push(error) } })
  assert.deepEqual(errors, [])
  assert.equal(env.fake.calls.openTab.length, 0, 'registration must not open a tab while browsing')
  assert.equal(env.navCalls.length, 0, 'registration must not navigate or create a conversation')
  assert.equal(typeof registration.Body, 'function')
  assert.equal(typeof ws.NativeArtifactStage, 'function')

  const binding = workBinding()
  const opened = await registration.controller.openOrReuse(binding)
  assert.equal(opened.ok, true, opened.message)
  const info = makeInfo(binding, { tabId: 'tab-1', title: '春茶上新' })
  registration.controller.observeTabInfo(binding.sessionId, info)
  const html = renderToStaticMarkup(React.createElement(registration.Body, {
    sessionId: binding.sessionId,
    useTabInfo: () => info,
  }))

  assert.match(html, /data-no996-artifact-stage="ready"/)
  assert.match(html, /data-no996-artifact-work="work-poster"/)
  assert.match(html, /data-no996-artifact-revision="4"/)
  assert.match(html, /data-no996-artifact-scope="posters"/)
  assert.match(html, /data-no996-artifact-verified="true"/)
  assert.match(html, /data-no996-artifact-empty="true"/)
  assert.match(html, /当前页没有可读正文/)
  assert.match(html, /需从作品页保存后打开/)
  assert.match(html, /尚未注册只读内容来源/)
  assert.match(html, /春茶上新/)
  assert.match(html, /posters/)
  assert.match(html, /session-work/)
  assert.match(html, /tab-1/)
  assert.match(html, /修订 4/)
  assert.match(html, /绑定已核验/)
  assert.match(html, /无正文快照/)
  assert.match(html, /data-no996-artifact-action="continue"/)
  assert.match(html, /继续原对话/)
  assert.match(html, /仅切换与定位，不发送、不改稿/)
  assert.doesNotMatch(html, /尚未提供作品渲染器/)
  assert.doesNotMatch(html, /data-no996-artifact-content="ready"/)
  assert.doesNotMatch(html, /data-no996-artifact-action="return"/, 'no return action without a saved scene')

  // The visible degraded renderer used by the formal entry still exposes the
  // adapter's stable degraded hook and never shows any artwork identity.
  const degraded = renderToStaticMarkup(React.createElement(ws.NativeArtifactDegradedStage, {
    sessionId: binding.sessionId,
    reason: 'invalid-binding',
    message: '作品页签缺少有效的受控定位参数，已降级为空态。',
    controller: registration.controller,
  }))
  assert.match(degraded, /data-no996-workspace-degraded="invalid-binding"/)
  assert.match(degraded, /未显示任何作品数据/)
  assert.doesNotMatch(degraded, /work-poster/)

  env.dispose()
  assert.equal(ws.getNativeWorkspaceRuntime(), null)
})

test('NativeArtifactStage renders an injected read-only snapshot and rejects stale ones', async () => {
  const binding = workBinding()
  const registry = ws.createNativeArtifactContentRegistry()
  let revision = binding.revision
  registry.register({
    id: 'test.saved-article',
    label: '原稿只读快照',
    resolve: (candidate) => candidate.workId === binding.workId ? snapshotFor(binding, { revision }) : null,
  })
  const env = createFakeCtx()
  const errors = []
  const registration = ws.registerNativeWorkspace(env.ctx, {
    contentRegistry: registry,
    onError: (error) => { errors.push(error) },
  })
  assert.deepEqual(errors, [])
  const opened = await registration.controller.openOrReuse(binding)
  assert.equal(opened.ok, true)
  const info = makeInfo(binding, { tabId: 'tab-1', title: '春茶上新' })
  registration.controller.observeTabInfo(binding.sessionId, info)
  const render = () => renderToStaticMarkup(React.createElement(registration.Body, {
    sessionId: binding.sessionId,
    useTabInfo: () => info,
  }))

  const ready = render()
  assert.match(ready, /data-no996-artifact-content="ready"/)
  assert.match(ready, /data-no996-artifact-source="test.saved-article"/)
  assert.match(ready, /公众号文章/)
  assert.match(ready, /原稿只读快照/)
  assert.match(ready, /这是业务注册的真实正文，不是模拟内容。/)
  assert.match(ready, /<h2[^>]*>春茶上新<\/h2>/)
  assert.match(ready, /<blockquote[^>]*>一段引用。<\/blockquote>/)
  assert.match(ready, /<li>条目一<\/li><li>条目二<\/li>/)
  assert.doesNotMatch(ready, /data-no996-artifact-empty="true"/)

  // Once the business snapshot no longer matches the verified revision, the
  // old body disappears instead of being shown as if it were current.
  revision = binding.revision - 1
  const stale = render()
  assert.match(stale, /data-no996-artifact-stale="true"/)
  assert.match(stale, /拒绝显示旧正文/)
  assert.doesNotMatch(stale, /这是业务注册的真实正文/)
  assert.doesNotMatch(stale, /data-no996-artifact-content="ready"/)

  env.dispose()
})

test('registerNativeWorkspace stays inert and reports when sidebarRightTabs or slots are absent', async () => {
  for (const missing of ['sidebarRightTabs', 'slots']) {
    const env = createFakeCtx()
    const errors = []
    env.ctx.inject = (_names, callback) => {
      const scope = { sidebarRight: env.fake.service, effect: (effect) => effect() }
      if (missing !== 'sidebarRightTabs') scope.sidebarRightTabs = { register: () => () => {} }
      if (missing !== 'slots') scope.slots = { inject: (_name, register) => register(), register: () => () => {} }
      callback(scope)
    }
    const registration = ws.registerNativeWorkspace(env.ctx, { onError: (error) => { errors.push(error) } })
    assert.equal(errors.length, 1)
    assert.match(errors[0].message, missing === 'slots' ? /slots/ : /sidebarRightTabs\.register/)
    assert.equal(registration.controller.getCapabilities().tabRegistration, false)
    const opened = await registration.controller.openOrReuse(workBinding())
    assert.equal(opened.ok, false)
    assert.equal(opened.status, 'unsupported')
    assert.equal(opened.code, 'tab-not-registered')
    assert.equal(env.fake.calls.openTab.length, 0)
    assert.equal(env.navCalls.length, 0)
    registration.dispose()
    assert.equal(ws.getNativeWorkspaceRuntime(), null)
  }
})

test('formal brand entry imports, wires and disposes the native workspace adapter', () => {
  const entry = readFileSync(resolve(repoRoot, 'plugins/workbench-brand/src/client/index.tsx'), 'utf8')
  assert.match(entry, /from '\.\/workspace\/index\.ts'/)
  assert.match(entry, /registerNativeWorkspace\(ctx, \{/)
  assert.match(entry, /renderBody: NativeArtifactStage/)
  assert.match(entry, /renderFallback: NativeArtifactDegradedStage/)
  assert.match(entry, /nativeWorkspace\?\.dispose\(\)/)
  const start = entry.indexOf('let nativeWorkspace')
  const end = entry.indexOf('// 2b.', start)
  assert.ok(start > 0 && end > start, 'native workspace registration block should exist in apply()')
  const block = entry.slice(start, end)
  assert.doesNotMatch(block, /openOrReuse\(|openTab\(|openSession\(|selectPanel\(/)
})
