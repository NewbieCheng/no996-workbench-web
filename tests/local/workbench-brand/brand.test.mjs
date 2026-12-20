/**
 * Local contract tests for @no996/workbench-brand (no DSH launch, no network,
 * no model calls). They verify the package manifest, built ModuleLoader
 * artifact, slot registrations, theme layer, bounded first-run landing, and
 * full disposal using a small in-process fake of the public Client contracts.
 */
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const packageRoot = resolve(repoRoot, 'plugins/workbench-brand')
const requireFromRepo = createRequire(resolve(repoRoot, 'package.json'))
const read = (relativePath) => readFileSync(resolve(packageRoot, relativePath), 'utf8')
const manifest = JSON.parse(read('package.json'))

test('package manifest, bundle patch and Host half match DSH 0.3.0-rc.4', async () => {
  assert.equal(manifest.name, '@no996/workbench-brand')
  assert.equal(manifest.type, 'module')
  assert.equal(manifest.main, 'src/index.js')
  assert.equal(manifest.exports['.'], './src/index.js')
  assert.equal(manifest.exports['./client'], './lib/client.js')
  assert.equal(manifest.dsh.manifestVersion, 1)
  assert.equal(manifest.dsh.bundle.patch, './cordis.patch.yml')
  assert.equal(manifest.dsh.client.platform, 'web')
  assert.ok(Array.isArray(manifest.dsh.client.inject))
  assert.ok(manifest.dsh.client.inject.includes('@deepseek-ai/dsh-client-ui-sidebar'))
  assert.ok(manifest.dsh.client.inject.includes('@deepseek-ai/dsh-client-ui-layout'))
  assert.ok(manifest.dsh.client.inject.includes('@deepseek-ai/dsh-client-ui-conversation'))
  assert.equal(manifest.engines.dsh, '>=0.3.0-rc.4 <0.4.0-0')
  const patch = read('cordis.patch.yml')
  assert.match(patch, /^- insert:/m)
  assert.match(patch, /^ {4}- id: workbench-brand$/m)
  assert.match(patch, /^ {6}name: '@no996\/workbench-brand'$/m)

  const host = await import(new URL('../../../plugins/workbench-brand/src/index.js', import.meta.url))
  assert.equal(host.name, 'no996-workbench-brand')
  assert.equal(typeof host.apply, 'function')
  assert.deepEqual(host.inject, ['webServer', 'connection'])
  const hostRoutes = []
  let hostCleanup = null
  const hostResult = host.apply({
    webServer: { register(route) { hostRoutes.push(route); return () => { hostCleanup = route } } },
    connection: {},
    effect(fn) { return fn() },
  }, {}, { NO996_SPACE_ID: 'space-a', NO996_SPACE_LABEL: '空间A', NO996_CONTROL_ORIGIN: 'http://127.0.0.1:40986' })
  assert.equal(hostResult, undefined)
  assert.equal(hostRoutes.length, 1)
  assert.equal(hostRoutes[0].path, '/local/v1/space/context')
  assert.equal(hostRoutes[0].kind, 'exact')
  assert.equal(hostRoutes[0].auth, 'required')
  assert.equal(typeof hostRoutes[0].handler, 'function')
  const handler = host.createSpaceContextHandler({ env: { NO996_SPACE_ID: 'space-a', NO996_SPACE_LABEL: '空间A', NO996_CONTROL_ORIGIN: 'http://127.0.0.1:40986/' } })
  function invoke(request, peer) {
    let status = 0
    let body = ''
    const response = { writeHead(code) { status = code }, end(text) { body = text } }
    handler(request, response, peer)
    return { status, json: body ? JSON.parse(body) : null }
  }
  const owner = { principal: { kind: 'owner' }, signal: new AbortController().signal }
  const contextOk = invoke({ method: 'GET', url: '/local/v1/space/context' }, owner)
  assert.equal(contextOk.status, 200)
  assert.deepEqual(contextOk.json, { ok: true, spaceId: 'space-a', label: '空间A', controlOrigin: 'http://127.0.0.1:40986' })
  assert.equal(invoke({ method: 'POST', url: '/local/v1/space/context' }, owner).status, 405)
  assert.equal(invoke({ method: 'GET', url: '/local/v1/space/context?space=b' }, owner).status, 404)
  assert.equal(invoke({ method: 'GET', url: '/local/v1/space/context' }, { principal: { kind: 'guest' } }).status, 403)
  assert.equal(host.createSpaceContextHandler({ env: { NO996_SPACE_ID: 'space-a' } })({ method: 'GET', url: '/local/v1/space/context' }, { writeHead() {}, end() {} }, owner), undefined)
  hostCleanup?.()
})

test('built lib/client.js is a ModuleLoader-wrapped CJS client bundle', () => {
  assert.equal(existsSync(resolve(packageRoot, 'lib/client.js')), true, 'run npm run build first')
  const artifact = read('lib/client.js')
  assert.ok(artifact.startsWith('window.__ModuleLoader__.load({ id: "@no996/workbench-brand", factory: (require) => {'))
  assert.ok(artifact.includes('return module.exports; } });'))
  assert.ok(artifact.includes('require("react")'))
  assert.ok(artifact.includes('require("react/jsx-runtime")'))
  // Stage 3 native homepage calls only same-origin workbench/native routes.
  assert.ok(artifact.includes('/local/v1/stage3/'))
  assert.ok(artifact.includes('session/projections'))
  // Stage 06 additive sidebar overviews: same-origin read-only routes and markers.
  for (const needle of [
    'no996.agents', 'no996.tools', 'no996.projects',
    'data-no996-sidebar-panel', '.no996-side-page',
    '/local/v1/capabilities/catalog', '/local/v1/system/overview',
    '/api/workbench-knowledge/projects', 'no996.workbench-knowledge',
  ]) {
    assert.ok(artifact.includes(needle), `missing additive sidebar marker: ${needle}`)
  }
  // Three.js ships its own loaders; stage-3's own network calls go through same-origin fetch()
  // paths asserted above, and no XHR/WebSocket client is implemented by this brand plugin.
  assert.equal(/name:\s*[`"']root[`"']/.test(artifact), false, 'must not replace the root slot')
  assert.equal(/reload\s*\(/.test(artifact), false, 'must not reload the page')
})

function loadClientModule() {
  const artifact = read('lib/client.js')
  const registrations = []
  const previousWindow = globalThis.window
  globalThis.window = {
    __ModuleLoader__: {
      load(registration) { registrations.push(registration) },
    },
    addEventListener() {},
    removeEventListener() {},
  }
  try {
    vm.runInThisContext(artifact, { filename: 'plugins/workbench-brand/lib/client.js' })
  } finally {
    if (previousWindow === undefined) delete globalThis.window
    else globalThis.window = previousWindow
  }
  assert.equal(registrations.length, 1, 'bundle must register exactly one lazy factory')
  assert.equal(registrations[0].id, '@no996/workbench-brand')
  assert.equal(typeof registrations[0].factory, 'function')
  const exports = registrations[0].factory((name) => {
    if (name === 'react' || name === 'react/jsx-runtime') return requireFromRepo(name)
    // The shell ports its space-switch trigger into the native workspace
    // heading; the unit fixture has no DOM, so portal returns its children.
    if (name === 'react-dom') return { createPortal: (children) => children }
    throw new Error(`unexpected external request: ${name}`)
  })
  return exports
}

function installFakeDom() {
  const appended = []
  const removed = []
  const head = {
    children: appended,
    appendChild(node) { appended.push(node); node.parent = head; return node },
  }
  const document = {
    head,
    documentElement: head,
    title: '',
    addEventListener() {},
    removeEventListener() {},
    querySelector() { return null },
    querySelectorAll() { return [] },
    createElement(tag) {
      const attributes = new Map()
      const node = {
        tagName: tag.toUpperCase(),
        textContent: '',
        parent: null,
        setAttribute(name, value) { attributes.set(name, String(value)) },
        getAttribute(name) { return attributes.get(name) ?? null },
        remove() {
          removed.push(node)
          const index = appended.indexOf(node)
          if (index >= 0) appended.splice(index, 1)
        },
      }
      return node
    },
  }
  return { document, appended, removed }
}

function createFakeContext({ activePanelId = null, failSelectionTimes = 0 } = {}) {
  const state = { activePanelId, selected: [], registrations: [], styles: [], overrides: [], effects: [], listeners: new Map() }
  let mainRegistered = false
  const disposers = []

  const ctx = {
    effect(fn, label) {
      const dispose = fn()
      state.effects.push({ label, dispose })
      return dispose
    },
    theme: {
      overrideTokens(source, tokens) {
        const layer = { source, tokens }
        state.overrides.push(layer)
        return () => {
          layer.disposed = true
          state.overrides = state.overrides.filter((candidate) => candidate !== layer)
        }
      },
    },
    layout: {
      panelInfo: {
        getSnapshot: () => ({ activePanelId: state.activePanelId }),
      },
      selectPanel(id) {
        if (id === 'no996.workbench' && !mainRegistered) throw new Error('main panel not registered yet')
        if (id === 'no996.workbench' && failSelectionTimes > 0) {
          failSelectionTimes -= 1
          throw new Error('layout has not observed the panel yet')
        }
        // Mirror the real registry guard: only registered keys are accepted.
        if (id !== null && id !== 'plugins' && !state.registrations.some((entry) => entry.options.name === 'main' && entry.options.key === id)) {
          throw new Error(`unknown main panel ${id}`)
        }
        state.selected.push(id)
        state.activePanelId = id
      },
    },
    slots: {
      inject(name, callback) {
        const result = callback()
        const localDisposers = []
        if (result && typeof result !== 'function' && typeof result[Symbol.iterator] === 'function') {
          for (const candidate of result) if (typeof candidate === 'function') localDisposers.push(candidate)
        } else if (typeof result === 'function') {
          localDisposers.push(result)
        }
        const dispose = () => {
          for (const candidate of localDisposers.splice(0).reverse()) candidate()
        }
        disposers.push(dispose)
        return dispose
      },
      register(options, component) {
        const entry = { options, component, disposed: false }
        state.registrations.push(entry)
        if (options.name === 'main') mainRegistered = true
        const dispose = () => {
          if (entry.disposed) return
          entry.disposed = true
        }
        disposers.push(dispose)
        return dispose
      },
    },
  }
  return { ctx, state, disposers }
}

test('apply registers public slots, official theme layer, style and first-run landing', async () => {
  const exports = loadClientModule()
  assert.equal(exports.name, 'no996-workbench-brand-client')
  assert.deepEqual(exports.inject, ['slots', 'theme', 'layout', 'sessions', 'uiWorkspace'])
  assert.equal(typeof exports.apply, 'function')

  const previousDocument = globalThis.document
  const previousWindow = globalThis.window
  const fakeDom = installFakeDom()
  const listeners = new Map()
  globalThis.document = fakeDom.document
  globalThis.window = {
    addEventListener(type, fn) { listeners.set(type, fn) },
    removeEventListener(type, fn) { if (listeners.get(type) === fn) listeners.delete(type) },
  }
  try {
    const { ctx, state } = createFakeContext({ activePanelId: null })
    // The fake layout refuses the first two selections to exercise the bounded retry.
    let failures = 2
    const realSelect = ctx.layout.selectPanel
    ctx.layout.selectPanel = (id) => {
      if (id === 'no996.workbench' && failures > 0) {
        failures -= 1
        throw new Error('not visible to layout yet')
      }
      realSelect(id)
    }
    exports.apply(ctx)

    // Runtime style injection
    assert.equal(fakeDom.appended.length, 1)
    const style = fakeDom.appended[0]
    assert.equal(style.tagName, 'STYLE')
    assert.equal(style.getAttribute('data-no996-brand'), '')
    assert.ok(style.textContent.includes('.no996-wb'))
    assert.ok(style.textContent.includes('--dsw-radius-'))
    assert.ok(style.textContent.includes('data-ds-dark-theme'))
    assert.ok(style.textContent.includes('.no996-side-page'))
    assert.ok(style.textContent.includes('.no996-side-glyph'))
    assert.equal(style.textContent.includes(':root'), false, 'must not rewrite root theme variables')

    // Official theme override layer
    assert.equal(state.overrides.length, 1)
    assert.equal(state.overrides[0].source, 'no996-workbench-brand')
    assert.deepEqual(state.overrides[0].tokens, {
      '--dsw-alias-brand-primary': { light: '#C44812', dark: '#FF8A4C' },
      '--dsw-alias-button-primary-hover': { light: '#A63A0D', dark: '#FFA66E' },
    })

    // Public slot registrations
    const bySlot = (name) => state.registrations.filter((entry) => entry.options.name === name)
    assert.ok(state.registrations.length >= 16, 'official additive slots plus studio entries stay registered')
    // Only additive list/keyed slots plus the two intentionally shadowed brand singles.
    const allowedSlots = new Set([
      'sidebar.brand.mark', 'sidebar.brand.name', 'sidebar.panellist', 'sidebar.footer.action',
      'main', 'conversation.input.right', 'settings.section', 'settings.section.icon', 'shell.overlay',
    ])
    for (const entry of state.registrations) {
      assert.ok(allowedSlots.has(entry.options.name), `unexpected slot registration: ${entry.options.name}`)
    }
    for (const official of ['sidebar', 'root', 'sidebar.workspaces', 'sidebar.settings', 'sidebar.session.action', 'sidebar.toggle.badge']) {
      assert.equal(bySlot(official).length, 0, `must not shadow official ${official} slot`)
    }
    const brandMark = bySlot('sidebar.brand.mark')
    assert.equal(brandMark.length, 1)
    assert.equal(brandMark[0].options.priority, -10)
    assert.equal(brandMark[0].options.id, undefined)
    const brandName = bySlot('sidebar.brand.name')
    assert.equal(brandName.length, 1)
    assert.equal(brandName[0].options.priority, -10)
    const panellist = bySlot('sidebar.panellist')
    assert.ok(panellist.length >= 4, 'core rows and any visible studio rows are registered')
    const panelsById = new Map(panellist.map((entry) => [entry.options.id, entry]))
    const expectPanel = (id, label) => {
      const entry = panelsById.get(id)
      assert.ok(entry, `missing sidebar.panellist entry ${id}`)
      assert.equal(entry.options.label(), label)
      assert.equal(typeof entry.component, 'function')
      return entry
    }
    expectPanel('no996.workbench', '总控台')
    expectPanel('no996.agents', '我的团队')
    expectPanel('no996.tools', '我的面板')
    expectPanel('no996.projects', '我的项目')
    assert.equal(new Set(panellist.map((entry) => entry.options.id)).size, panellist.length, 'panel ids stay unique')
    const visibleOrder = [...panellist].sort((a, b) => a.options.order - b.options.order).map((entry) => entry.options.id)
    assert.equal(visibleOrder[0], 'no996.workbench', 'home stays first')
    assert.ok(visibleOrder.indexOf('no996.projects') < visibleOrder.indexOf('no996.studio.titles'), 'core entries precede studio entries')
    assert.equal(panellist.some((entry) => entry.options.id === 'no996.studio.titles'), true, 'content studio rows are registered from the shared catalog')
    const footerAction = bySlot('sidebar.footer.action')
    assert.equal(footerAction.length, 1)
    assert.equal(footerAction[0].options.id, 'no996-space-switch')
    assert.equal(footerAction[0].options.order, -50)
    assert.equal(typeof footerAction[0].component, 'function')
    const settingsSections = bySlot('settings.section')
    assert.equal(settingsSections.length, 2)
    const providersSection = settingsSections.find((entry) => entry.options.id === 'no996-providers')
    assert.ok(providersSection, 'read-only providers settings section is registered additively')
    assert.equal(providersSection.options.order, 11)
    assert.equal(providersSection.options.label(), '模型接入')
    assert.equal(typeof providersSection.component, 'function')
    const settingsIcons = bySlot('settings.section.icon')
    assert.ok(settingsIcons.some((entry) => entry.options.id === 'no996-providers'))
    assert.equal(state.registrations.some((entry) => entry.options.name === 'settings.launcher' || entry.options.name === 'settings.notice'), false, 'must not shadow official settings single slots')
    const main = bySlot('main')
    assert.ok(main.length >= 4, 'core and studio main keys are registered')
    const mainByKey = new Map(main.map((entry) => [entry.options.key, entry]))
    for (const entry of panellist) {
      assert.ok(mainByKey.has(entry.options.id), `every sidebar row has a same-key main panel: ${entry.options.id}`)
    }
    assert.equal(mainByKey.get('no996.workbench').options.key, panelsById.get('no996.workbench').options.id)
    assert.ok(mainByKey.has('no996.studio.titles'), 'titles studio has a main key')
    assert.ok(mainByKey.has('no996.studio.moments'), 'moments studio has a main key')
    const mainInjected = mainByKey.get('no996.workbench').options.inject()
    assert.equal(typeof mainInjected.openConversation, 'function')
    assert.equal(typeof mainInjected.openPlugins, 'function')
    const agentsInjected = mainByKey.get('no996.agents').options.inject()
    assert.equal(typeof mainByKey.get('no996.agents').component, 'function')
    assert.equal(typeof agentsInjected.openWorkbench, 'function')
    assert.equal(typeof agentsInjected.openConversation, 'function')
    assert.ok('sessions' in agentsInjected)
    assert.ok('uiWorkspace' in agentsInjected)
    const toolsInjected = mainByKey.get('no996.tools').options.inject()
    assert.equal(typeof mainByKey.get('no996.tools').component, 'function')
    assert.equal(typeof toolsInjected.openPlugins, 'function')
    assert.equal(typeof toolsInjected.openWorkbench, 'function')
    const projectsInjected = mainByKey.get('no996.projects').options.inject()
    assert.equal(typeof mainByKey.get('no996.projects').component, 'function')
    assert.equal(typeof projectsInjected.openKnowledge, 'function')
    assert.equal(typeof projectsInjected.openWorkbench, 'function')
    const composer = bySlot('conversation.input.right')
    assert.equal(composer.length, 1)
    assert.equal(composer[0].options.id, 'no996-workbench.open')
    assert.equal(typeof composer[0].options.inject().openWorkbench, 'function')
    const settings = bySlot('settings.section')
    assert.equal(settings.length, 2)
    const brandSettings = settings.find((entry) => entry.options.id === 'no996-brand')
    assert.ok(brandSettings)
    assert.equal(typeof brandSettings.options.inject().openWorkbench, 'function')
    const icon = bySlot('settings.section.icon')
    assert.equal(icon.length, 2)
    assert.ok(icon.some((entry) => entry.options.id === brandSettings.options.id))

    // First-run landing is retried, then stops after success.
    await new Promise((resolveWait) => setTimeout(resolveWait, 450))
    assert.equal(state.activePanelId, 'no996.workbench')
    assert.equal(state.selected.filter((id) => id === 'no996.workbench').length, 1)
    assert.equal(
      [...listeners.keys()].filter((type) => type !== 'no996:open-business-page').length,
      0,
      'landing removes its interaction listeners after success; only the plugin-owned studio event stays',
    )
    mainInjected.openConversation()
    assert.equal(state.activePanelId, null, 'conversation action selects the official null panel')
    mainInjected.openPlugins()
    assert.equal(state.selected.at(-1), 'plugins')
    assert.equal(mainInjected.openPlugins(), true)

    // Additive read-only overviews navigate only through the public layout service.
    agentsInjected.openWorkbench()
    assert.equal(state.activePanelId, 'no996.workbench')
    toolsInjected.openWorkbench()
    assert.equal(state.activePanelId, 'no996.workbench')
    projectsInjected.openWorkbench()
    assert.equal(state.activePanelId, 'no996.workbench')
    agentsInjected.openConversation()
    assert.equal(state.activePanelId, null, 'agents panel opens the official native conversation')

    // The knowledge panel key belongs to the sibling knowledge plugin: when that
    // plugin is disabled or unregistered, opening it fails closed without navigating.
    const selectedBeforeMissingKnowledge = state.selected.length
    const previousWarn = console.warn
    const warnings = []
    console.warn = (...args) => { warnings.push(args) }
    try {
      assert.equal(projectsInjected.openKnowledge(), false)
    } finally {
      console.warn = previousWarn
    }
    assert.equal(state.selected.length, selectedBeforeMissingKnowledge, 'missing knowledge panel does not navigate')
    assert.ok(warnings.length >= 1, 'missing knowledge panel is reported honestly')
    // Stand in for the registered sibling main key and verify the exact key is selected.
    const knowledgeStandIn = { options: { name: 'main', key: 'no996.workbench-knowledge' }, component: () => null, disposed: true }
    state.registrations.push(knowledgeStandIn)
    try {
      assert.equal(projectsInjected.openKnowledge(), true)
      assert.equal(state.activePanelId, 'no996.workbench-knowledge')
    } finally {
      state.registrations.splice(state.registrations.indexOf(knowledgeStandIn), 1)
    }

    // Disposal releases every contribution and the style node.
    for (const effect of state.effects) effect.dispose()
    assert.equal(state.overrides.length, 0)
    assert.equal(fakeDom.appended.length, 0)
    assert.equal(state.registrations.every((entry) => entry.disposed), true)
    const selectedAfterDisposal = state.selected.length
    await new Promise((resolveWait) => setTimeout(resolveWait, 200))
    assert.equal(state.selected.length, selectedAfterDisposal, 'no landing timer fires after disposal')
  } finally {
    if (previousDocument === undefined) delete globalThis.document
    else globalThis.document = previousDocument
    if (previousWindow === undefined) delete globalThis.window
    else globalThis.window = previousWindow
  }
})

test('cold-boot landing does not steal an already selected official panel', () => {
  const exports = loadClientModule()
  const previousDocument = globalThis.document
  const previousWindow = globalThis.window
  const fakeDom = installFakeDom()
  globalThis.document = fakeDom.document
  globalThis.window = { addEventListener() {}, removeEventListener() {} }
  try {
    const { ctx, state } = createFakeContext({ activePanelId: 'plugins' })
    exports.apply(ctx)
    assert.equal(state.activePanelId, 'plugins')
    assert.equal(state.selected.length, 0)
    for (const effect of state.effects) effect.dispose()
  } finally {
    if (previousDocument === undefined) delete globalThis.document
    else globalThis.document = previousDocument
    if (previousWindow === undefined) delete globalThis.window
    else globalThis.window = previousWindow
  }
})
