/**
 * Local contract + isolated render tests for the workbench native AI chat
 * container.
 *
 * No DSH host/model/network is launched here. The test:
 * - statically verifies the dock only owns outer container chrome/CSS and
 *   calls the official `conversation.content` Component Factory through the
 *   public slot runtime (no copied chat CSS/markup, no DOM moves, no second
 *   sender/transport, no duplicate composer);
 * - bundles `chat/index.ts` and proves the runtime imports only React (all
 *   official touchpoints are injected slot/context contracts);
 * - runs `registerNativeChat` against small in-process fakes of ctx.slots /
 *   ctx.sessions / ctx.layout / ctx.uiWorkspace to check registrations, style
 *   ownership/disposal, target retention calls, navigation, and cleanup;
 * - renders the outer overlay with react-dom/server and calls the
 *   session-scoped host to assert the official Factory inputs.
 */
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const chatDir = resolve(repoRoot, 'plugins/workbench-brand/src/client/chat')
const requireFromRepo = createRequire(resolve(repoRoot, 'package.json'))
const React = requireFromRepo('react')
const { renderToStaticMarkup } = requireFromRepo('react-dom/server')

const CHAT_SOURCE_FILES = [
  'state.ts', 'controller.ts', 'contract.ts', 'ConversationHost.tsx',
  'NativeChatDock.tsx', 'register.ts', 'useNativeChatDock.ts', 'index.ts',
]
const allFiles = readdirSync(chatDir).sort()
assert.deepEqual(
  allFiles.filter((name) => !name.endsWith('.css') && !name.endsWith('.d.ts')),
  CHAT_SOURCE_FILES.slice().sort(),
  'chat directory only contains the reviewed source modules',
)
const sourceOf = (name) => readFileSync(join(chatDir, name), 'utf8')
const cssSource = sourceOf('chat-dock.css')

async function bundleChat({ format }) {
  const result = await build({
    entryPoints: [join(chatDir, 'index.ts')],
    bundle: true,
    write: false,
    format,
    platform: 'browser',
    target: 'es2022',
    jsx: 'automatic',
    loader: { '.css': 'text' },
    external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/client'],
    metafile: true,
    logLevel: 'silent',
  })
  return { code: result.outputFiles[0].text, metafile: result.metafile }
}

const esmBundle = await bundleChat({ format: 'esm' })
const cjsBundle = await bundleChat({ format: 'cjs' })

function loadCjsBundle() {
  const module = { exports: {} }
  const req = (specifier) => requireFromRepo(specifier)
  new Function('require', 'module', 'exports', cjsBundle.code)(req, module, module.exports)
  return module.exports
}
const chatBundle = loadCjsBundle()

test('container sources never copy chat internals, move native DOM, or open another transport', () => {
  const tsSources = CHAT_SOURCE_FILES.map((name) => [name, sourceOf(name)])
  const joined = tsSources.map(([, source]) => source).join('\n')
  for (const forbidden of [
    'dangerouslySetInnerHTML', 'innerHTML', 'outerHTML', 'insertAdjacentHTML',
    'insertBefore', 'replaceChild', 'appendChild', 'prepend(',
    'fetch(', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'sendBeacon',
    'localStorage', 'sessionStorage', 'postMessage', 'indexedDB',
    'createRoot', 'hydrateRoot', 'ReactDOM',
    'data-composer', 'data-chat-flow', 'data-chat-node',
    'data-conversation-scroll', 'data-message',
  ]) {
    if (forbidden === 'appendChild') {
      const offenders = tsSources.filter(([, source]) => source.includes(forbidden))
      assert.deepEqual(offenders.map(([name]) => name), ['register.ts'],
        'only registerNativeChat appends its own <style> node')
    } else {
      assert.equal(joined.includes(forbidden), false, `chat container must not contain ${forbidden}`)
    }
  }
  assert.equal(/\bappendChild\s*\(/.test(sourceOf('register.ts')), true)
  assert.equal(sourceOf('register.ts').includes('style.setAttribute(\'data-no996-chat-dock\', \'\')'), true)
  assert.equal(sourceOf('register.ts').includes('style.remove()'), true)
  for (const name of CHAT_SOURCE_FILES.filter((file) => file !== 'NativeChatDock.tsx')) {
    assert.equal(sourceOf(name).includes('data-conversation-content'), false,
      `${name} must not target the official Conversation DOM except the documented Escape guard`)
  }
  assert.equal((sourceOf('NativeChatDock.tsx').match(/data-conversation-content/g) ?? []).length, 1)

  // The pure state module has no framework, DOM, or transport imports.
  const state = sourceOf('state.ts')
  assert.equal(/^import\s/m.test(state), false, 'state.ts is import-free')
  const stateCode = state
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '')
  for (const token of ['document', 'window', 'React', 'fetch', 'localStorage', 'setTimeout']) {
    assert.equal(new RegExp(`\\b${token}\\b`).test(stateCode), false, `state.ts code must not reference ${token}`)
  }

  // Only ConversationHost calls the official Factory; the outer overlay never
  // renders chat body/composer/approval markup.
  const stripComments = (text) => text
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '')
  assert.equal(sourceOf('ConversationHost.tsx').includes("renderFactorySlot('conversation.content'"), true)
  assert.equal(stripComments(sourceOf('NativeChatDock.tsx')).includes('conversation.content'), false)
  assert.equal(stripComments(sourceOf('NativeChatDock.tsx')).includes('renderFactorySlot'), false)
  assert.equal(sourceOf('NativeChatDock.tsx').includes('<textarea'), false)
  assert.equal(sourceOf('NativeChatDock.tsx').includes('contentEditable'), false)
  assert.equal(sourceOf('ConversationHost.tsx').includes('<textarea'), false)
  assert.equal(sourceOf('ConversationHost.tsx').includes('contentEditable'), false)
})

test('conversation host uses the documented official embedded Factory contract', () => {
  const host = sourceOf('ConversationHost.tsx')
  for (const needle of [
    "renderFactorySlot('conversation.content'",
    "variant: 'embedded'",
    'phase,',
    'hero,',
    'onWorkspaceSelected: openWorkspace',
    'slots: { views: FixedChatConversationView }',
    "props.renderSlot('conversation.session', { view: 'chat' })",
    'conversation.activeTargets.size',
    'session.awaitingFirstTurn',
    'session.promptAttempted',
    'session.openState',
    'summaryBlank !== true',
  ]) {
    assert.ok(host.includes(needle), `ConversationHost missing ${needle}`)
  }
  // No private import from the conversation package implementation: only types
  // and the injected renderFactorySlot/renderSlot capabilities are used.
  assert.equal(/from\s+['"]@deepseek-ai\/dsh-client-ui-conversation\/client['"]/.test(host), true)
  assert.equal(/\bimport\s+[^;]*from\s+['"]@deepseek-ai\/dsh-client-ui-conversation['"]/.test(host), false)

  const overlay = sourceOf('NativeChatDock.tsx')
  for (const needle of [
    '<SessionProvider session={retained.reference}>',
    "renderSlot('no996.chat.host', {})",
    'controller.retainTarget(',
    'reference.release()',
    'hidden: true',
    "inert: 'inert'",
    "'aria-hidden': 'true'",
    'decideChatEscape(',
    'insideOfficialConversation',
    'controller.getOpener()',
    'preventScroll: true',
    'createPortal(content, document.body)',
    'lastFocusedInsideRef',
    'data-fullscreen=',
    'data-presentation=',
    'data-no996-chat-drag=',
    'data-no996-chat-action="toggle-presentation"',
    'data-no996-chat-action="restore-main"',
    'data-no996-chat-action="close"',
    'controller.restoreMain()',
    'controller.setPresentation(',
    'controller.close()',
    'setPointerCapture',
    'releasePointerCapture',
    'moveFloatTo(',
    'moveFloatBy(',
  ]) {
    assert.ok(overlay.includes(needle), `NativeChatDock missing ${needle}`)
  }
  // The overlay never sets/clears official input state or sends.
  for (const forbidden of ['setDraft', 'submit()', 'cancel()', 'addAttachments', 'conversation.input', 'sessions.retain']) {
    assert.equal(overlay.includes(forbidden), false, `overlay must not call ${forbidden}`)
  }

  const register = sourceOf('register.ts')
  for (const needle of [
    "ctx.slots.inject('shell.overlay'",
    "name: 'shell.overlay'",
    "id: 'no996.chat-dock'",
    "'no996.chat.host': {",
    "kind: 'single'",
    "scope: 'session'",
    'inject: hostInjected',
    'openWorkspace:',
    'SessionProvider',
    "ctx.slots.inject('no996.chat.host'",
    'ctx.slots.register',
    'ctx.sessions.retain',
    'ctx.sessions.list',
    'ctx.layout.panelInfo',
    'ctx.layout.selectPanel',
    'ctx.uiWorkspace.openSession',
    "data-no996-chat-dock",
  ]) {
    assert.ok(register.includes(needle), `registerNativeChat missing ${needle}`)
  }
  assert.equal(register.includes("name: 'root'"), false, 'never shadows the official root frame')
})

test('outer CSS is scoped to container chrome only and keeps theme/accessibility guards', () => {
  const selectors = [...cssSource.matchAll(/^([^{}@\n][^{}]*?)\{/gm)].map((match) => match[1].trim())
  assert.ok(selectors.length > 10)
  for (const selector of selectors) {
    if (selector.startsWith('/*') || selector.startsWith('@')) continue
    if (selector === 'from' || selector === 'to') continue
    assert.ok(
      selector.startsWith('.no996-chat-') || /^:is\([^)]*\)\s+\.no996-chat-/.test(selector),
      `unscoped selector in chat-dock.css: ${selector}`,
    )
  }
  for (const forbidden of ['textarea', '[contenteditable', '[data-composer', '[data-chat', '--dsh-', '.dsh-', '@import', 'url(']) {
    assert.equal(cssSource.includes(forbidden), false, `chat CSS must not own ${forbidden}`)
  }
  for (const needle of [
    ':focus-visible', 'prefers-reduced-motion', 'html.dark', '@media (max-width: 767px)',
    'overflow-wrap: anywhere', 'min-width: 0', 'pointer-events: none', 'pointer-events: auto',
    'touch-action: none', '100dvh', 'var(--dsw-alias-bg-base', 'var(--dsw-alias-label-primary',
    'var(--dsw-focus-ring-color', '--dsw-radius', 'box-shadow',
  ]) {
    assert.ok(cssSource.includes(needle), `chat-dock.css missing ${needle}`)
  }
})

test('bundled client imports only React and contains the official Factory call sites', () => {
  const inputs = Object.keys(esmBundle.metafile.inputs)
  assert.ok(inputs.length > 0)
  for (const input of inputs) {
    assert.equal(input.includes('node_modules'), false, `bundle must not include official/private packages: ${input}`)
    assert.equal(input.includes('src/client/chat'), true, `unexpected bundle input ${input}`)
  }
  const imports = [...esmBundle.code.matchAll(/from\s+["']([^"']+)["']/g)].map((match) => match[1])
  assert.ok(imports.length > 0)
  assert.deepEqual([...new Set(imports)].sort(), ['react', 'react-dom', 'react/jsx-runtime'])
  assert.equal(/import\s*\(\s*["']/.test(esmBundle.code), false)
  assert.ok(esmBundle.code.includes('conversation.content'))
  assert.ok(esmBundle.code.includes('.no996-chat-panel'))
  assert.ok(esmBundle.code.includes('no996.chat.host'))
  assert.equal(esmBundle.code.includes('WebSocket'), false)
})

test('registerNativeChat wires public slots/services, injects owned CSS, and cleans up', async () => {
  const priorWindow = globalThis.window
  const priorDocument = globalThis.document
  const styleEvents = []
  const fakeStyle = {
    attrs: {},
    textContent: '',
    setAttribute(name, value) { this.attrs[name] = value },
    remove() { styleEvents.push('remove') },
  }
  const fakeHead = {
    children: [],
    appendChild(node) { this.children.push(node); styleEvents.push('append') },
  }
  const fakeDocument = {
    head: fakeHead,
    activeElement: null,
    createElement(tag) {
      assert.equal(tag, 'style')
      return fakeStyle
    },
  }
  const fakeWindow = { innerWidth: 1280, innerHeight: 800 }
  globalThis.window = fakeWindow
  globalThis.document = fakeDocument

  try {
    const registrations = []
    const effects = []
    let layoutSubscribes = 0
    let layoutUnsubscribes = 0
    let layoutListener = null
    let activePanelId = 'no996.workbench'
    const retainCalls = []
    const navigationCalls = { openSession: [], openWorkspace: [], selectPanel: [] }
    const ctx = {
      effect(fn, label) {
        const cleanup = fn()
        effects.push({ label, cleanup })
        return cleanup
      },
      slots: {
        inject(name, factory) {
          const dispose = factory()
          registrations.push({ kind: 'inject', name, dispose })
          return () => { dispose?.(); registrations.push({ kind: 'inject-dispose', name }) }
        },
        register(options, component) {
          assert.equal(typeof component, 'function')
          registrations.push({ kind: 'register', options, component })
          return () => { registrations.push({ kind: 'register-dispose', name: options.name }) }
        },
      },
      sessions: {
        list: {
          getSnapshot: () => ({
            byId: {
              's-recent': { id: 's-recent', retainedBy: { recentViews: 1 } },
              's-main': { id: 's-main', retainedBy: { mainView: 1 } },
            },
          }),
        },
        retain(target, options) {
          retainCalls.push({ target, options })
          return { sessionId: String(target), ready: Promise.resolve(), release() {} }
        },
        subagentAddress: () => undefined,
      },
      layout: {
        panelInfo: {
          getSnapshot: () => ({ activePanelId }),
          subscribe(listener) {
            layoutSubscribes += 1
            layoutListener = listener
            return () => { layoutUnsubscribes += 1; layoutListener = null }
          },
        },
        selectPanel(panelId) {
          navigationCalls.selectPanel.push(panelId)
          activePanelId = panelId
          layoutListener?.()
        },
      },
      uiWorkspace: {
        openSession(target) { navigationCalls.openSession.push(target); activePanelId = null; layoutListener?.() },
        openWorkspace(workspaceId, adopt) {
          navigationCalls.openWorkspace.push({ workspaceId, adopt })
          return Promise.resolve()
        },
      },
    }

    const handle = chatBundle.registerNativeChat(ctx)
    assert.equal(typeof handle.open, 'function')
    assert.equal(typeof handle.toggle, 'function')
    assert.equal(typeof handle.close, 'function')
    assert.equal(typeof handle.setPresentation, 'function')
    assert.equal(typeof handle.restoreMain, 'function')
    assert.equal(typeof handle.getSnapshot, 'function')
    assert.equal(typeof handle.subscribe, 'function')
    assert.equal(typeof handle.dispose, 'function')

    // Owned style inserted once with the CSS text; layout subscription attached.
    assert.equal(styleEvents.filter((event) => event === 'append').length, 1)
    assert.equal(fakeStyle.attrs['data-no996-chat-dock'], '')
    assert.ok(fakeStyle.textContent.includes('.no996-chat-panel'))
    assert.equal(layoutSubscribes, 1)

    // Overlay + owned session-scoped child slot registrations.
    const overlay = registrations.find((item) => item.kind === 'register' && item.options.name === 'shell.overlay')
    const host = registrations.find((item) => item.kind === 'register' && item.options.name === 'no996.chat.host')
    assert.ok(overlay, 'overlay registered into shell.overlay')
    assert.equal(overlay.options.id, 'no996.chat-dock')
    assert.deepEqual(Object.keys(overlay.options.children), ['no996.chat.host'])
    const child = overlay.options.children['no996.chat.host']
    assert.equal(child.kind, 'single')
    assert.equal(child.scope, 'session')
    assert.equal(typeof child.inject.openWorkspace, 'function')
    await child.inject.openWorkspace('w-1', () => {})
    assert.equal(navigationCalls.openWorkspace.length, 1)
    assert.equal(navigationCalls.openWorkspace[0].workspaceId, 'w-1')
    assert.equal(typeof navigationCalls.openWorkspace[0].adopt, 'function')
    assert.equal(overlay.options.inject().controller, handle, 'overlay receives the returned controller')
    assert.ok(host, 'session host registered for no996.chat.host')

    // Initial viewport comes from window; target comes from retainedBy.mainView.
    assert.equal(handle.getSnapshot().viewport.width, 1280)
    assert.equal(handle.getSnapshot().viewport.height, 800)
    handle.open({ presentation: 'dock' })
    assert.equal(handle.getSnapshot().mode, 'dock')
    assert.deepEqual(handle.getSnapshot().target, { kind: 'session', sessionId: 's-main' })
    assert.equal(retainCalls.length, 0, 'registering/open only lets the overlay retain when rendered')

    // restoreMain navigates through official workspace navigation.
    handle.restoreMain()
    const restored = navigationCalls.openSession.at(-1)
    assert.equal(restored, 's-main')
    assert.equal(handle.getSnapshot().mode, 'closed')
    assert.equal(handle.getSnapshot().target, undefined)

    // No mainView session -> official main's new-conversation entry (panel null).
    // Tear down all plugin effects.
    for (const effect of effects.slice().reverse()) {
      if (typeof effect.cleanup === 'function') effect.cleanup()
    }
    assert.equal(styleEvents.at(-1), 'remove')
    assert.equal(layoutUnsubscribes, 1)
    assert.ok(registrations.some((item) => item.kind === 'register-dispose' && item.name === 'shell.overlay'))
    assert.ok(registrations.some((item) => item.kind === 'register-dispose' && item.name === 'no996.chat.host'))
    handle.open({ presentation: 'float' })
    assert.equal(handle.getSnapshot().mode, 'closed', 'disposed handle rejects later mutations')
  } finally {
    if (priorWindow === undefined) delete globalThis.window
    else globalThis.window = priorWindow
    if (priorDocument === undefined) delete globalThis.document
    else globalThis.document = priorDocument
  }
})

test('ChatConversationHost passes the official embedded Factory inputs and fixed Chat view', () => {
  const factoryCalls = []
  let localView
  const baseProps = (session, conversation, summary) => ({
    sessionId: 's-1',
    useSession: (selector) => selector(session),
    useConversation: (selector) => selector(conversation),
    useSessions: (selector) => selector({ byId: { 's-1': summary } }),
    openWorkspace: () => Promise.resolve(),
    renderFactorySlot(name, props, options) {
      factoryCalls.push({ name, props, optionKeys: Object.keys(options?.slots ?? {}) })
      localView = options?.slots?.views
      return null
    },
  })

  chatBundle.ChatConversationHost(baseProps(
    { blank: false, awaitingFirstTurn: false, running: true, promptAttempted: true, openState: 'open' },
    { activeTargets: new Set(['chat']) },
    { blank: false },
  ))
  assert.deepEqual(factoryCalls[0].name, 'conversation.content')
  assert.equal(factoryCalls[0].props.variant, 'embedded')
  assert.equal(factoryCalls[0].props.phase, 'active')
  assert.equal(factoryCalls[0].props.hero, false)
  assert.equal(typeof factoryCalls[0].props.onWorkspaceSelected, 'function')
  assert.deepEqual(factoryCalls[0].optionKeys, ['views'])
  assert.equal(typeof localView, 'function')

  // Blank Session whose summary is already known blank: hero phase, not settling.
  chatBundle.ChatConversationHost(baseProps(
    { blank: true, awaitingFirstTurn: true, running: false, promptAttempted: false, openState: 'open' },
    { activeTargets: new Set() },
    { blank: true },
  ))
  assert.equal(factoryCalls[1].props.phase, 'hero')
  assert.equal(factoryCalls[1].props.hero, true)

  // Blank Session still loading without a summary-blank hint: settling.
  chatBundle.ChatConversationHost(baseProps(
    { blank: true, awaitingFirstTurn: true, running: false, promptAttempted: false, openState: 'loading' },
    { activeTargets: new Set() },
    {},
  ))
  assert.equal(factoryCalls[2].props.phase, 'settling')
  assert.equal(factoryCalls[2].props.hero, false)

  // Prompt attempted but idle is engaging -> active, matching the official host.
  chatBundle.ChatConversationHost(baseProps(
    { blank: false, awaitingFirstTurn: true, running: false, promptAttempted: true, openState: 'open' },
    { activeTargets: new Set() },
    { blank: false },
  ))
  assert.equal(factoryCalls[3].props.phase, 'active')

  // The local fixed view renders only the official conversation.session slot
  // fixed to the Chat view (no trajectory/tab chrome).
  const slotCalls = []
  const viewElement = localView({
    renderSlot(key, owner) {
      slotCalls.push({ key, owner })
      return React.createElement('div', { 'data-fixed-view': key })
    },
  })
  assert.deepEqual(slotCalls, [{ key: 'conversation.session', owner: { view: 'chat' } }])
  assert.ok(viewElement)
})

function makeOverlayDeps() {
  let activePanelId = 'no996.workbench'
  const layoutListeners = new Set()
  const calls = { selectPanel: [], openSession: [] }
  const layout = {
    panelInfo: {
      getSnapshot: () => ({ activePanelId }),
      subscribe(listener) {
        layoutListeners.add(listener)
        return () => layoutListeners.delete(listener)
      },
    },
    selectPanel(panelId) {
      calls.selectPanel.push(panelId)
      activePanelId = panelId
      for (const listener of [...layoutListeners]) listener()
    },
  }
  return {
    deps: {
      sessions: {
        list: { getSnapshot: () => ({ byId: { 's-main': { id: 's-main', retainedBy: { mainView: 1 } } } }) },
        retain() { return { ready: Promise.resolve(), release() {} } },
      },
      layout,
      uiWorkspace: {
        openSession(target) {
          calls.openSession.push(target)
          activePanelId = null
          for (const listener of [...layoutListeners]) listener()
        },
      },
      initialViewport: { width: 1440, height: 900 },
      getActiveElement: () => null,
    },
    calls,
  }
}

test('overlay SSR keeps one bounded outer container and honest action states', () => {
  const { deps } = makeOverlayDeps()
  const controller = new chatBundle.NativeChatDockController(deps)
  const slotCalls = []
  const FakeSessionProvider = ({ children }) => React.createElement('div', { 'data-fake-provider': '' }, children)
  const render = () => renderToStaticMarkup(React.createElement(chatBundle.ChatDockOverlay, {
    controller,
    SessionProvider: FakeSessionProvider,
    renderSlot: (key) => {
      slotCalls.push(key)
      return React.createElement('div', { 'data-fake-host': key })
    },
  }))

  // Closed and target-less: no panel overlay at all.
  assert.equal(render(), '')

  controller.open({ presentation: 'dock', target: 's-main', label: '<b>成员甲</b>' })
  const dockHtml = render()
  assert.ok(dockHtml.includes('data-no996-chat-root=""'))
  assert.ok(dockHtml.includes('data-no996-chat-panel=""'))
  assert.ok(dockHtml.includes('data-no996-chat-mode="dock"'))
  assert.ok(dockHtml.includes('data-presentation="dock"'))
  assert.ok(dockHtml.includes('data-fullscreen="false"'))
  assert.ok(dockHtml.includes('role="complementary"'))
  assert.ok(dockHtml.includes('aria-label="AI 对话"'))
  assert.ok(dockHtml.includes('&lt;b&gt;成员甲&lt;/b&gt;'), 'recipient label escaped')
  assert.equal(dockHtml.includes('<b>成员甲</b>'), false)
  assert.ok(dockHtml.includes('data-no996-chat-action="toggle-presentation"'))
  assert.ok(dockHtml.includes('data-no996-chat-action="restore-main"'))
  assert.ok(dockHtml.includes('data-no996-chat-action="close"'))
  assert.ok(dockHtml.includes('position:fixed'))
  assert.ok(dockHtml.includes('right:0'))
  assert.ok(dockHtml.includes('width:490px'))
  assert.equal(dockHtml.includes('data-no996-chat-drag'), false, 'drag handle only on floating window')
  assert.equal(dockHtml.includes('aria-hidden="true"'), false)
  assert.equal(slotCalls.length, 0, 'SSR does not run the retain effect; host mounts only after retention')
  assert.ok(dockHtml.includes('正在连接官方会话'))

  // Switch to floating: geometry moves instead of remounting/re-rendering chat.
  controller.setPresentation('float')
  const floatHtml = render()
  assert.ok(floatHtml.includes('data-presentation="float"'))
  assert.ok(floatHtml.includes('data-no996-chat-drag=""'))
  assert.ok(floatHtml.includes('left:992px'))
  assert.ok(floatHtml.includes('top:180px'))
  assert.ok(floatHtml.includes('width:432px'))
  assert.ok(floatHtml.includes('height:648px'))
  assert.ok(floatHtml.includes('贴回右栏'))
  assert.equal(floatHtml.includes('right:0') && floatHtml.includes('bottom:0'), false)

  // Collapse keeps the target/target subtree hidden + inert rather than dropping it.
  controller.close()
  const closedHtml = render()
  assert.ok(closedHtml.includes('data-no996-chat-mode="closed"'))
  assert.ok(closedHtml.includes('hidden=""') || /\bhidden\b/.test(closedHtml))
  assert.ok(closedHtml.includes('inert'))
  assert.ok(closedHtml.includes('aria-hidden="true"'))
  assert.ok(closedHtml.includes('data-no996-chat-action="close"'))

  // Narrow viewport uses the full-screen layer and hides drag/presentation toggle.
  controller.open({ presentation: 'float' })
  controller.syncViewport(390, 844)
  const narrowHtml = render()
  assert.ok(narrowHtml.includes('data-fullscreen="true"'))
  assert.equal(narrowHtml.includes('data-no996-chat-drag'), false)
  assert.equal(narrowHtml.includes('data-no996-chat-action="toggle-presentation"'), false)
  assert.ok(narrowHtml.includes('data-no996-chat-action="restore-main"'))
  assert.ok(narrowHtml.includes('data-no996-chat-action="close"'))

  // Entering the official main Conversation removes this overlay entirely (no
  // duplicate occurrence possible while the official main composer is active).
  controller.restoreMain()
  assert.equal(render(), '')
  controller.dispose()
})
