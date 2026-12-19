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
  assert.equal(host.apply(), undefined)
})

test('built lib/client.js is a ModuleLoader-wrapped CJS client bundle', () => {
  assert.equal(existsSync(resolve(packageRoot, 'lib/client.js')), true, 'run npm run build first')
  const artifact = read('lib/client.js')
  assert.ok(artifact.startsWith('window.__ModuleLoader__.load({ id: "@no996/workbench-brand", factory: (require) => {'))
  assert.ok(artifact.includes('return module.exports; } });'))
  assert.ok(artifact.includes('require("react")'))
  assert.ok(artifact.includes('require("react/jsx-runtime")'))
  assert.equal(artifact.includes('fetch('), false)
  assert.equal(artifact.includes('XMLHttpRequest'), false)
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
  assert.deepEqual(exports.inject, ['slots', 'theme', 'layout'])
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
    assert.equal(state.registrations.length, 7)
    const brandMark = bySlot('sidebar.brand.mark')
    assert.equal(brandMark.length, 1)
    assert.equal(brandMark[0].options.priority, -10)
    assert.equal(brandMark[0].options.id, undefined)
    const brandName = bySlot('sidebar.brand.name')
    assert.equal(brandName.length, 1)
    assert.equal(brandName[0].options.priority, -10)
    const panellist = bySlot('sidebar.panellist')
    assert.equal(panellist.length, 1)
    assert.equal(panellist[0].options.id, 'no996.workbench')
    assert.equal(panellist[0].options.order, -10)
    assert.equal(panellist[0].options.label(), '不加班 · 平面指挥')
    const main = bySlot('main')
    assert.equal(main.length, 1)
    assert.equal(main[0].options.key, panellist[0].options.id)
    const mainInjected = main[0].options.inject()
    assert.equal(typeof mainInjected.openConversation, 'function')
    assert.equal(typeof mainInjected.openPlugins, 'function')
    const composer = bySlot('conversation.input.right')
    assert.equal(composer.length, 1)
    assert.equal(composer[0].options.id, 'no996-workbench.open')
    assert.equal(typeof composer[0].options.inject().openWorkbench, 'function')
    const settings = bySlot('settings.section')
    assert.equal(settings.length, 1)
    assert.equal(settings[0].options.id, 'no996-brand')
    assert.equal(typeof settings[0].options.inject().openWorkbench, 'function')
    const icon = bySlot('settings.section.icon')
    assert.equal(icon.length, 1)
    assert.equal(icon[0].options.id, settings[0].options.id)

    // First-run landing is retried, then stops after success.
    await new Promise((resolveWait) => setTimeout(resolveWait, 450))
    assert.equal(state.activePanelId, 'no996.workbench')
    assert.equal(state.selected.filter((id) => id === 'no996.workbench').length, 1)
    assert.equal(listeners.size, 0, 'landing removes its interaction listeners after success')
    mainInjected.openConversation()
    assert.equal(state.activePanelId, null, 'conversation action selects the official null panel')
    mainInjected.openPlugins()
    assert.equal(state.selected.at(-1), 'plugins')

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
