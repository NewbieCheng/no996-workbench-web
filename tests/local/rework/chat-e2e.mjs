/**
 * Real-browser isolated probe for the workbench native AI chat container.
 *
 * Launches the real official DSH 0.3.0-rc.4 Web Host/Client through the
 * project's workbench service, with:
 * - a temp/evidence-area test-only client plugin that calls the production
 *   `registerNativeChat(ctx)` from `plugins/workbench-brand/src/client/chat`
 *   and adds one tiny non-conversation "home" panel + launcher buttons;
 * - a deterministic offline fake LlmAdapter loaded only through an extra
 *   patch; no real model, credential, network, or logged-in user is used.
 *
 * It verifies the official `conversation.content` Component Factory actually
 * renders inside the right rail/floating container for the same main Session,
 * draft/focus/presentation behavior, one model request for one user message,
 * closing during generation, navigation back to the official main
 * Conversation (single composer), draft isolation across sessions, drag bounds,
 * Escape behavior, narrow full-screen layout, and cleanup.
 *
 * Run: node_modules/node/bin/node.exe --experimental-strip-types tests/local/rework/chat-e2e.mjs
 */
import { randomBytes, randomUUID } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const stamp = new Date().toISOString().replace(/[:.]/g, '-')
const runDir = resolve(repoRoot, '.verify/rework/chat', `${stamp}-${randomBytes(3).toString('hex')}`)
const outDir = join(runDir, 'evidence')
mkdirSync(outDir, { recursive: true })
const dataRoot = mkdtempSync(join(tmpdir(), 'no996-chat-e2e-'))

const logs = []
const assertions = []
const screenshots = []
const evidence = {}

function log(...args) {
  const line = args.map((value) => (typeof value === 'string' ? value : JSON.stringify(value))).join(' ')
  logs.push(line)
  console.log(line)
}

function check(name, condition, detail = '') {
  const ok = Boolean(condition)
  const text = typeof detail === 'string' ? detail : JSON.stringify(detail)
  assertions.push({ name, ok, detail: text.slice(0, 3000) })
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : ` :: ${text.slice(0, 1200)}`}`)
  if (!ok) throw new Error(`CHECK FAILED: ${name}${detail === '' ? '' : ' :: ' + text.slice(0, 900)}`)
}

const CHAT_ENTRY = join(repoRoot, 'plugins/workbench-brand/src/client/chat/index.ts').replace(/\\/g, '/')
const PROBE_PACKAGE = {
  name: '@no996/chat-probe',
  version: '0.1.0',
  private: true,
  type: 'module',
  main: 'src/index.js',
  exports: {
    '.': './src/index.js',
    './client': './lib/client.js',
    './cordis.patch.yml': './cordis.patch.yml',
    './package.json': './package.json',
  },
  engines: { dsh: '>=0.3.0-rc.4 <0.4.0-0 || >=0.4.0-0 <0.5.0-0 || >=0.5.0-0 <0.6.0-0' },
  dsh: {
    manifestVersion: 1,
    client: {
      platform: 'web',
      inject: [
        '@deepseek-ai/dsh-client-ui-renderer',
        '@deepseek-ai/dsh-client-ui-theme',
        '@deepseek-ai/dsh-client-ui-layout',
        '@deepseek-ai/dsh-client-ui-sidebar',
        '@deepseek-ai/dsh-client-ui-conversation',
        '@deepseek-ai/dsh-client-ui-settings-general',
      ],
    },
  },
}

const PROBE_CLIENT_ENTRY = `
import * as React from 'react'
import { registerNativeChat } from ${JSON.stringify(CHAT_ENTRY)}

export const name = 'no996-chat-probe'
export const inject = ['slots', 'layout', 'sessions', 'uiWorkspace']

export function apply(ctx) {
  const chat = registerNativeChat(ctx)

  function ProbeHome() {
    return React.createElement('div', {
      'data-chat-probe-home': '',
      style: { padding: '24px', minHeight: '100vh', boxSizing: 'border-box', background: 'var(--dsw-alias-bg-base)', color: 'var(--dsw-alias-label-primary)' },
    }, [
      React.createElement('h1', { key: 'h', style: { margin: '0 0 16px', fontSize: '18px' } }, '对话容器测试页（隔离夹具）'),
      React.createElement('div', { key: 'actions', style: { display: 'flex', gap: '8px' } }, [
        React.createElement('button', {
          key: 'dock', type: 'button', 'data-chat-probe-open': 'dock',
          onClick: (event) => { chat.open({ presentation: 'dock', opener: event.currentTarget }) },
        }, '打开右栏对话'),
        React.createElement('button', {
          key: 'float', type: 'button', 'data-chat-probe-open': 'float',
          onClick: (event) => { chat.open({ presentation: 'float', opener: event.currentTarget }) },
        }, '打开浮窗对话'),
      ]),
    ])
  }

  ctx.effect(() => ctx.slots.inject('main', () => ctx.slots.register({
    name: 'main',
    key: 'no996.chat.probe',
    order: 500,
    label: () => '对话容器测试页',
    inject: () => ({}),
  }, ProbeHome)), 'no996-chat-probe: probe home')

  async function rpc(method, args) {
    const rpcId = crypto.randomUUID()
    const response = await fetch('/api/' + method, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ type: 'client-request', rpcId, method, payload: { args } }),
    })
    const text = await response.text()
    let body = null
    try { body = JSON.parse(text) } catch { body = text }
    return { status: response.status, body, result: body && typeof body === 'object' ? body.result : null }
  }

  window.__no996ChatProbe = {
    handle: chat,
    selectProbe: () => { ctx.layout.selectPanel('no996.chat.probe') },
    selectMain: () => { ctx.layout.selectPanel(null) },
    startSession: () => { ctx.uiWorkspace.startSession() },
    openSession: (sessionId) => { ctx.uiWorkspace.openSession(sessionId) },
    mainSession: () => {
      const byId = ctx.sessions.list.getSnapshot().byId
      const main = Object.values(byId).find((row) => (row.retainedBy && row.retainedBy.mainView ? row.retainedBy.mainView : 0) > 0)
      return main ? { id: main.id, cwd: main.cwd || null, displayTitle: main.displayTitle || '' } : null
    },
    rpc,
  }
}
`

const FAKE_MODEL_PLUGIN = `
import { appendFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { LlmAdapter } from '@deepseek-ai/dsh-llm'

export const name = 'no996-chat-probe-model'
export const inject = ['llm']

const PROVIDER = 'no996-chat-probe'
const MODEL = 'chat-probe-v1'
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function textOf(content) {
  if (typeof content === 'string') return content
  if (!Array.isArray(content)) return ''
  return content.filter((block) => block && block.type === 'text').map((block) => block.text).join('')
}

function incomingText(options) {
  const messages = Array.isArray(options.messages) ? options.messages : []
  const synthetic = new Set(['runtime-context', 'skill-catalog', 'time-context', 'agent-instructions'])
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const message = messages[i]
    if (!message || message.role !== 'user') continue
    if (synthetic.has(message.source && message.source.kind)) continue
    const text = textOf(message.content)
    if (text) return text
  }
  return ''
}

function record(outDir, entry) {
  try {
    mkdirSync(outDir, { recursive: true })
    appendFileSync(join(outDir, 'model-requests.jsonl'), JSON.stringify({ at: new Date().toISOString(), ...entry }) + '\\n')
  } catch (error) {
    console.error('chat-probe-model: record failed', error)
  }
}

class ChatProbeAdapter extends LlmAdapter {
  providerInfo(provider) {
    return { id: provider, name: 'No996 Chat Probe (offline fake)' }
  }
  listModels(provider) {
    return Promise.resolve([{ provider, id: MODEL, name: 'Chat Probe Deterministic', description: 'Offline fake model; never calls a network.' }])
  }
  resolveModel(provider, model) {
    return Promise.resolve({ provider, id: model, name: 'Chat Probe Deterministic', context: { contextWindow: 128000 } })
  }
  async *stream(options) {
    const outDir = process.env.NO996_CHAT_PROBE_OUT || ''
    const incoming = incomingText(options)
    if (outDir) {
      record(outDir, {
        provider: options.provider,
        model: options.model,
        sessionId: options.sessionId || null,
        purpose: options.purpose === undefined ? null : options.purpose,
        incoming: incoming.slice(0, 300),
      })
    }
    if (options.purpose !== undefined) {
      yield { type: 'block-start', index: 0, blockType: 'text' }
      yield { type: 'text-delta', index: 0, text: 'Chat Probe Title' }
      yield { type: 'block-end', index: 0, block: { type: 'text', text: 'Chat Probe Title' } }
      yield { type: 'usage', usage: { inputTokens: 16, outputTokens: 4 } }
      yield { type: 'finish', reason: { kind: 'stop' } }
      return
    }
    if (incoming.includes('CHAT_PROBE_SLOW')) {
      yield { type: 'block-start', index: 0, blockType: 'text' }
      yield { type: 'text-delta', index: 0, text: 'CHAT_PROBE_STREAMING' }
      await sleep(1500)
      yield { type: 'text-delta', index: 0, text: ' CHAT_PROBE_DONE: 慢速生成完成。' }
      yield { type: 'block-end', index: 0, block: { type: 'text', text: 'CHAT_PROBE_STREAMING CHAT_PROBE_DONE: 慢速生成完成。' } }
      yield { type: 'usage', usage: { inputTokens: 32, outputTokens: 12 } }
      yield { type: 'finish', reason: { kind: 'stop' } }
      return
    }
    yield { type: 'block-start', index: 0, blockType: 'text' }
    yield { type: 'text-delta', index: 0, text: 'CHAT_PROBE_DONE: 已生成。' }
    yield { type: 'block-end', index: 0, block: { type: 'text', text: 'CHAT_PROBE_DONE: 已生成。' } }
    yield { type: 'usage', usage: { inputTokens: 16, outputTokens: 8 } }
    yield { type: 'finish', reason: { kind: 'stop' } }
  }
}

export function apply(ctx) {
  ctx.llm.registerAdapter([PROVIDER], new ChatProbeAdapter())
}
`

async function prepareProbePlugin() {
  const pluginDir = join(runDir, 'probe-plugin')
  mkdirSync(join(pluginDir, 'src'), { recursive: true })
  mkdirSync(join(pluginDir, 'lib'), { recursive: true })
  writeFileSync(join(pluginDir, 'package.json'), JSON.stringify(PROBE_PACKAGE, null, 2) + '\n')
  writeFileSync(join(pluginDir, 'cordis.patch.yml'), '# probe plugin metadata; runtime overlay supplies the row\n- insert: []\n')
  writeFileSync(join(pluginDir, 'src/index.js'), `export const name = 'no996-chat-probe'\nexport const inject = []\nexport function apply() {}\n`)
  const entryPath = join(pluginDir, 'src/client-entry.tsx')
  writeFileSync(entryPath, PROBE_CLIENT_ENTRY)
  const bundled = await build({
    entryPoints: [entryPath],
    absWorkingDir: pluginDir,
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'browser',
    target: 'es2022',
    jsx: 'automatic',
    loader: { '.css': 'text' },
    external: [
      'react', 'react-dom', 'react/jsx-runtime', 'react-dom/client',
      '@deepseek-ai/cordis', '@deepseek-ai/dsh-client-store', '@deepseek-ai/dsh-client-ui-slots',
      '@deepseek-ai/dsh-client-ui-primitives', '@deepseek-ai/dsh-client-ui-dockkit',
    ],
    logLevel: 'silent',
  })
  const code = bundled.outputFiles[0].text
  const wrapped = [
    'window.__ModuleLoader__.load({ id: "@no996/chat-probe", factory: (require) => {',
    'var module = { exports: {} }; var exports = module.exports;',
    code,
    'return module.exports; } });',
    '',
  ].join('\n')
  writeFileSync(join(pluginDir, 'lib/client.js'), wrapped)

  const fakeModelFile = join(runDir, 'fake-model.mjs')
  writeFileSync(fakeModelFile, FAKE_MODEL_PLUGIN)
  const modelPatch = join(runDir, 'fake-model.patch.yml')
  writeFileSync(modelPatch, '- insert:\n    - id: no996-chat-probe-model\n      name: ./fake-model.mjs\n')
  return { pluginDir, modelPatch }
}

const { pluginDir, modelPatch } = await prepareProbePlugin()
log('PREPARED', { runDir: runDir.replace(/\\/g, '/'), pluginDir: pluginDir.replace(/\\/g, '/') })

const mod = await import(pathToFileURL(resolve(repoRoot, 'server/workbench-app/index.ts')).href)
const service = await mod.startWorkbenchService({
  repoRoot,
  dataRoot,
  port: 0,
  bootstrapCode: `chat-e2e-${randomBytes(12).toString('hex')}`,
  autoEnter: true,
  pluginSpecs: [{ id: 'no996-chat-probe', dir: pluginDir }],
  extraPatches: [modelPatch],
  envForSpace: () => ({ NO996_CHAT_PROBE_OUT: outDir }),
  onEvent: (event) => {
    if (event?.type === 'error' || event?.type === 'plugin-skipped' || event?.type === 'bundle-failed') log('SERVICE_EVENT', event)
  },
})
const controlOrigin = new URL(service.controlUrl).origin
log('STARTED', {
  defaultSpaceId: service.defaultSpaceId,
  plugins: service.pluginSummary.rows.map((row) => row.id),
  skipped: service.pluginSummary.skipped,
})

let browser = null
const summary = {
  ok: false,
  runDir: runDir.replace(/\\/g, '/'),
  assertions,
  screenshots,
  evidence,
  logs,
}

try {
  browser = await chromium.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
    args: ['--no-sandbox'],
  })
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' })
  const page = await context.newPage()
  const pageErrors = []
  const consoleErrors = []
  const badResponses = []
  page.on('pageerror', (error) => pageErrors.push(String(error).slice(0, 900)))
  page.on('console', (message) => {
    if (message.type() === 'error' && !/favicon\.ico/i.test(message.text())) {
      consoleErrors.push(message.text().slice(0, 700))
    }
  })
  page.on('response', (response) => {
    if (response.status() < 400) return
    const url = response.url().replace(/\?.*$/, '').replace(/http:\/\/127\.0\.0\.1:\d+/, 'http://127.0.0.1:<port>')
    if (!/favicon\.ico/.test(url)) badResponses.push({ url, status: response.status() })
  })

  const screenshot = async (name) => {
    await page.screenshot({ path: join(outDir, name) })
    screenshots.push(name)
  }

  await page.goto(service.bootstrapUrl, { waitUntil: 'domcontentloaded', timeout: 60000 })
  await page.waitForFunction((origin) => location.origin !== origin, controlOrigin, { timeout: 90000 })
  await page.waitForFunction(() => Boolean(window.__no996ChatProbe), null, { timeout: 45000 })
  await page.waitForFunction(() => Boolean(window.__no996ChatProbe.mainSession()), null, { timeout: 45000 })
  await page.waitForSelector('[data-conversation-content]', { timeout: 45000 })
  const initial = await page.evaluate(() => ({
    session: window.__no996ChatProbe.mainSession(),
    officialConversationCount: document.querySelectorAll('[data-conversation-content]').length,
    dockCount: document.querySelectorAll('[data-no996-chat-panel]').length,
  }))
  evidence.initial = initial
  check('initial official main conversation has a retained mainView Session', initial.session && initial.session.id, initial)
  check('dock is not mounted before opening', initial.dockCount === 0, initial)

  const sessionA = initial.session.id
  const modelSelect = await page.evaluate(async ({ sessionA }) => {
    return await window.__no996ChatProbe.rpc('session/selectModel', {
      request: { sessionId: sessionA, provider: 'no996-chat-probe', model: 'chat-probe-v1' },
    })
  }, { sessionA })
  evidence.modelSelect = modelSelect
  check('fake offline model route selected through official session/selectModel', modelSelect.result?.ok === true, modelSelect)

  // Switch to the probe home panel (a non-Conversation main panel) while the
  // official mainView Session remains retained, like returning to the workbench home.
  await page.evaluate(() => { window.__no996ChatProbe.selectProbe() })
  await page.waitForSelector('[data-chat-probe-home]', { timeout: 15000 })
  await page.waitForFunction(() => document.querySelectorAll('[data-conversation-content]').length === 0, null, { timeout: 10000 })
  evidence.onProbeHome = await page.evaluate(() => ({
    officialConversationCount: document.querySelectorAll('[data-conversation-content]').length,
    probeHome: Boolean(document.querySelector('[data-chat-probe-home]')),
  }))
  check('probe home panel is active and official main Conversation is unmounted', evidence.onProbeHome.probeHome && evidence.onProbeHome.officialConversationCount === 0, evidence.onProbeHome)

  // ---- Open right rail through the home-style launcher button ----
  await page.locator('[data-chat-probe-open="dock"]').click()
  await page.waitForSelector('[data-no996-chat-panel]:not([hidden])', { timeout: 10000 })
  await page.waitForFunction(() => {
    const panel = document.querySelector('[data-no996-chat-panel]')
    return Boolean(panel && panel.querySelector('[data-slot-factory="conversation.content"]') && panel.querySelector('[data-composer-card]'))
  }, null, { timeout: 20000 })
  await page.waitForTimeout(400)

  const dockOpen = await page.evaluate(() => {
    const panel = document.querySelector('[data-no996-chat-panel]')
    const rect = (el) => {
      const r = el.getBoundingClientRect()
      return { x: Math.round(r.x * 10) / 10, y: Math.round(r.y * 10) / 10, width: Math.round(r.width * 10) / 10, height: Math.round(r.height * 10) / 10, right: Math.round(r.right * 10) / 10, bottom: Math.round(r.bottom * 10) / 10 }
    }
    const official = panel?.querySelector('[data-conversation-content]')
    const factory = panel?.querySelector('[data-slot-factory="conversation.content"]')
    const composer = panel?.querySelector('[data-composer-card]')
    const input = panel?.querySelector('[data-composer-input]')
    const flow = panel?.querySelector('[data-chat-flow]')
    const closeBtn = panel?.querySelector('[data-no996-chat-action="close"]')
    const toggleBtn = panel?.querySelector('[data-no996-chat-action="toggle-presentation"]')
    const restoreBtn = panel?.querySelector('[data-no996-chat-action="restore-main"]')
    return {
      mode: window.__no996ChatProbe.handle.getSnapshot().mode,
      target: window.__no996ChatProbe.handle.getSnapshot().target,
      panelRect: rect(panel),
      panelAttrs: {
        presentation: panel?.getAttribute('data-presentation'),
        fullscreen: panel?.getAttribute('data-fullscreen'),
        mode: panel?.getAttribute('data-no996-chat-mode'),
      },
      officialConversationCount: document.querySelectorAll('[data-conversation-content]').length,
      insidePanelOfficial: Boolean(official),
      factoryCount: document.querySelectorAll('[data-slot-factory="conversation.content"]').length,
      composerCount: document.querySelectorAll('[data-composer-card]').length,
      insidePanelComposer: Boolean(composer),
      inputRect: input ? rect(input) : null,
      flowRect: flow ? rect(flow) : null,
      chromeRect: rect(panel?.querySelector('[data-no996-chat-chrome]')),
      closeRect: closeBtn ? rect(closeBtn) : null,
      hasToggle: Boolean(toggleBtn),
      toggleText: toggleBtn?.textContent ?? null,
      hasRestore: Boolean(restoreBtn),
      viewport: [innerWidth, innerHeight],
    }
  })
  evidence.dockOpen = dockOpen
  check('right rail opens with mode=dock targeted at the mainView Session', dockOpen.mode === 'dock' && dockOpen.target?.kind === 'session' && dockOpen.target?.sessionId === sessionA, dockOpen)
  check('official conversation.content Factory is actually rendered inside the dock', dockOpen.insidePanelOfficial && dockOpen.factoryCount === 1 && dockOpen.officialConversationCount === 1, dockOpen)
  check('official composer renders exactly once inside the dock', dockOpen.insidePanelComposer && dockOpen.composerCount === 1 && dockOpen.inputRect && dockOpen.inputRect.width > 100, dockOpen)
  check('dock geometry is anchored to the right viewport edge within 340-520px', dockOpen.panelAttrs.presentation === 'dock' && dockOpen.panelAttrs.fullscreen === 'false'
    && Math.abs(dockOpen.panelRect.right - 1440) <= 1 && Math.abs(dockOpen.panelRect.y) <= 1
    && Math.abs(dockOpen.panelRect.bottom - 900) <= 1
    && dockOpen.panelRect.width >= 340 && dockOpen.panelRect.width <= 520, dockOpen.panelRect)
  check('container chrome keeps close/restore/presentation actions inside the panel and visible', dockOpen.closeRect && dockOpen.closeRect.right <= 1440 && dockOpen.closeRect.x > 0
    && dockOpen.closeRect.y >= 0 && dockOpen.hasToggle && dockOpen.toggleText === '浮窗' && dockOpen.hasRestore, dockOpen)
  await screenshot('01-dock-1440x900.png')

  // Save DOM element identities to prove presentation switches keep the same
  // official Conversation subtree mounted (no remount, no DOM move).
  await page.evaluate(() => {
    window.__chatOccurrence = document.querySelector('[data-no996-chat-panel] [data-conversation-content]')
    window.__chatComposer = document.querySelector('[data-no996-chat-panel] [data-composer-input]')
    window.__chatFactory = document.querySelector('[data-no996-chat-panel] [data-slot-factory="conversation.content"]')
  })

  // ---- Type an unsent draft in the official composer ----
  const input = page.locator('[data-no996-chat-panel] [data-composer-input]')
  await input.click()
  await page.keyboard.type('CHAT_DRAFT_HALF_半句')
  await page.waitForFunction(() => document.querySelector('[data-no996-chat-panel] [data-composer-input]')?.textContent?.includes('CHAT_DRAFT_HALF_半句'), null, { timeout: 5000 })
  const draftBefore = await page.evaluate(() => document.querySelector('[data-no996-chat-panel] [data-composer-input]')?.textContent ?? '')
  evidence.draftBefore = draftBefore

  // ---- Float toggle keeps the same official occurrence and draft ----
  await page.locator('[data-no996-chat-action="toggle-presentation"]').click()
  await page.waitForFunction(() => document.querySelector('[data-no996-chat-panel]')?.getAttribute('data-presentation') === 'float', null, { timeout: 5000 })
  await page.waitForTimeout(250)
  const floatState = await page.evaluate(() => {
    const panel = document.querySelector('[data-no996-chat-panel]')
    const r = panel.getBoundingClientRect()
    return {
      mode: window.__no996ChatProbe.handle.getSnapshot().mode,
      sameOccurrence: window.__chatOccurrence === document.querySelector('[data-no996-chat-panel] [data-conversation-content]') && window.__chatOccurrence.isConnected,
      sameComposer: window.__chatComposer === document.querySelector('[data-no996-chat-panel] [data-composer-input]') && window.__chatComposer.isConnected,
      sameFactory: window.__chatFactory === document.querySelector('[data-no996-chat-panel] [data-slot-factory="conversation.content"]') && window.__chatFactory.isConnected,
      rect: { x: Math.round(r.x), y: Math.round(r.y), width: Math.round(r.width), height: Math.round(r.height), right: Math.round(r.right), bottom: Math.round(r.bottom) },
      drag: Boolean(panel.querySelector('[data-no996-chat-drag]')),
      toggleText: panel.querySelector('[data-no996-chat-action="toggle-presentation"]')?.textContent ?? null,
      closeRect: (() => { const b = panel.querySelector('[data-no996-chat-action="close"]'); const br = b.getBoundingClientRect(); return { x: Math.round(br.x), y: Math.round(br.y), right: Math.round(br.right), bottom: Math.round(br.bottom) } })(),
      draft: panel.querySelector('[data-composer-input]')?.textContent ?? '',
      composerCount: document.querySelectorAll('[data-composer-card]').length,
      officialCount: document.querySelectorAll('[data-conversation-content]').length,
    }
  })
  evidence.floatState = floatState
  check('dock->float keeps the same official Factory/Conversation/composer DOM mounted', floatState.mode === 'float' && floatState.sameOccurrence && floatState.sameComposer && floatState.sameFactory && floatState.composerCount === 1 && floatState.officialCount === 1, floatState)
  check('float window stays inside the viewport and keeps its close button reachable', floatState.rect.x >= 0 && floatState.rect.y >= 0 && floatState.rect.right <= 1440 && floatState.rect.bottom <= 900
    && floatState.closeRect.x >= 0 && floatState.closeRect.y >= 0 && floatState.closeRect.right <= 1440 && floatState.closeRect.bottom <= 900 && floatState.drag && floatState.toggleText === '贴回右栏', floatState)
  check('unsent draft survives dock->float without remount', floatState.draft.includes('CHAT_DRAFT_HALF_半句'), floatState.draft)
  await screenshot('02-float-1440x900.png')

  // ---- Drag by handle: moves, stays bounded, then extreme drag clamps ----
  const dragBox = await page.locator('[data-no996-chat-drag]').boundingBox()
  const beforeDrag = await page.evaluate(() => {
    const r = document.querySelector('[data-no996-chat-panel]').getBoundingClientRect()
    return { x: Math.round(r.x), y: Math.round(r.y) }
  })
  await page.mouse.move(dragBox.x + dragBox.width / 2, dragBox.y + dragBox.height / 2)
  await page.mouse.down()
  await page.mouse.move(dragBox.x + dragBox.width / 2 - 200, dragBox.y + dragBox.height / 2 - 120, { steps: 6 })
  await page.mouse.up()
  const afterDrag = await page.evaluate(() => {
    const panel = document.querySelector('[data-no996-chat-panel]')
    const r = panel.getBoundingClientRect()
    return { x: Math.round(r.x), y: Math.round(r.y), right: Math.round(r.right), bottom: Math.round(r.bottom), width: Math.round(r.width), height: Math.round(r.height), dragging: panel.getAttribute('data-dragging') }
  })
  evidence.drag = { beforeDrag, afterDrag }
  check('floating window drag moves it by the pointer delta and clears dragging state', Math.abs((afterDrag.x - beforeDrag.x) + 200) <= 3 && Math.abs((afterDrag.y - beforeDrag.y) + 120) <= 3 && afterDrag.dragging === null, evidence.drag)
  check('dragged float remains fully inside the viewport', afterDrag.x >= 0 && afterDrag.y >= 0 && afterDrag.right <= 1440 && afterDrag.bottom <= 900, afterDrag)

  const dragBox2 = await page.locator('[data-no996-chat-drag]').boundingBox()
  await page.mouse.move(dragBox2.x + dragBox2.width / 2, dragBox2.y + dragBox2.height / 2)
  await page.mouse.down()
  await page.mouse.move(dragBox2.x + dragBox2.width / 2 + 900, dragBox2.y + dragBox2.height / 2 + 700, { steps: 8 })
  await page.mouse.up()
  const clamped = await page.evaluate(() => {
    const panel = document.querySelector('[data-no996-chat-panel]')
    const r = panel.getBoundingClientRect()
    const close = panel.querySelector('[data-no996-chat-action="close"]').getBoundingClientRect()
    return {
      x: Math.round(r.x), y: Math.round(r.y), right: Math.round(r.right), bottom: Math.round(r.bottom), width: Math.round(r.width), height: Math.round(r.height),
      close: { x: Math.round(close.x), y: Math.round(close.y), right: Math.round(close.right), bottom: Math.round(close.bottom) },
    }
  })
  evidence.dragClamped = clamped
  check('floating window clamps at viewport edge with margin and keeps close button visible', clamped.x >= 0 && clamped.y >= 0 && clamped.right <= 1440 - 15 && clamped.bottom <= 900 - 15
    && clamped.close.right <= 1440 && clamped.close.bottom <= 900 && clamped.close.x >= 0 && clamped.close.y >= 0
    && Math.abs(clamped.right - (1440 - 16)) <= 2 && Math.abs(clamped.bottom - (900 - 16)) <= 2, clamped)

  // Draft and same official occurrence survive dragging.
  const afterDragState = await page.evaluate(() => ({
    sameOccurrence: window.__chatOccurrence === document.querySelector('[data-no996-chat-panel] [data-conversation-content]') && window.__chatOccurrence.isConnected,
    draft: document.querySelector('[data-no996-chat-panel] [data-composer-input]')?.textContent ?? '',
  }))
  check('official Conversation occurrence and draft survive drag', afterDragState.sameOccurrence && afterDragState.draft.includes('CHAT_DRAFT_HALF_半句'), afterDragState)

  // ---- Float -> dock (贴回右栏) keeps the same subtree and draft ----
  await page.locator('[data-no996-chat-action="toggle-presentation"]').click()
  await page.waitForFunction(() => document.querySelector('[data-no996-chat-panel]')?.getAttribute('data-presentation') === 'dock', null, { timeout: 5000 })
  await page.waitForTimeout(200)
  const backDock = await page.evaluate(() => {
    const panel = document.querySelector('[data-no996-chat-panel]')
    const r = panel.getBoundingClientRect()
    return {
      mode: window.__no996ChatProbe.handle.getSnapshot().mode,
      sameOccurrence: window.__chatOccurrence === panel.querySelector('[data-conversation-content]') && window.__chatOccurrence.isConnected,
      sameComposer: window.__chatComposer === panel.querySelector('[data-composer-input]') && window.__chatComposer.isConnected,
      right: Math.round(r.right), width: Math.round(r.width), draft: panel.querySelector('[data-composer-input]')?.textContent ?? '',
    }
  })
  evidence.backDock = backDock
  check('float->dock keeps the same official occurrence and unsent draft', backDock.mode === 'dock' && backDock.sameOccurrence && backDock.sameComposer && backDock.right === 1440 && backDock.width >= 340 && backDock.draft.includes('CHAT_DRAFT_HALF_半句'), backDock)

  // ---- Close (收起) hides without unmounting/stopping and restores focus ----
  await page.locator('[data-no996-chat-action="close"]').click()
  await page.waitForSelector('[data-no996-chat-panel][hidden]', { state: 'attached', timeout: 5000 })
  const closedState = await page.evaluate(() => {
    const panel = document.querySelector('[data-no996-chat-panel]')
    const mode = window.__no996ChatProbe.handle.getSnapshot().mode
    return {
      mode,
      hidden: panel.hasAttribute('hidden'),
      inert: panel.hasAttribute('inert'),
      ariaHidden: panel.getAttribute('aria-hidden'),
      display: getComputedStyle(panel).display,
      sameOccurrenceConnected: window.__chatOccurrence === panel.querySelector('[data-conversation-content]') && window.__chatOccurrence.isConnected,
      composerCount: document.querySelectorAll('[data-composer-card]').length,
      draft: panel.querySelector('[data-composer-input]')?.textContent ?? '',
      focusTag: document.activeElement?.tagName ?? null,
      focusProbeAttr: document.activeElement?.getAttribute?.('data-chat-probe-open') ?? null,
    }
  })
  evidence.closedState = closedState
  check('close collapses with hidden/inert while keeping the official occurrence, draft, and one composer mounted', closedState.mode === 'closed' && closedState.hidden && closedState.inert && closedState.ariaHidden === 'true'
    && closedState.display === 'none' && closedState.sameOccurrenceConnected && closedState.composerCount === 1 && closedState.draft.includes('CHAT_DRAFT_HALF_半句'), closedState)
  check('close returns focus to the launcher button', closedState.focusProbeAttr === 'dock', closedState)

  // Reopen via launcher: same occurrence, draft preserved.
  await page.locator('[data-chat-probe-open="dock"]').click()
  await page.waitForSelector('[data-no996-chat-panel]:not([hidden])', { timeout: 5000 })
  await page.waitForTimeout(200)
  const reopened = await page.evaluate(() => {
    const panel = document.querySelector('[data-no996-chat-panel]')
    return {
      sameOccurrence: window.__chatOccurrence === panel.querySelector('[data-conversation-content]') && window.__chatOccurrence.isConnected,
      draft: panel.querySelector('[data-composer-input]')?.textContent ?? '',
      mode: window.__no996ChatProbe.handle.getSnapshot().mode,
      activeInsidePanel: panel.contains(document.activeElement),
      activeInsideComposer: Boolean(document.activeElement?.closest?.('[data-composer-card]')),
    }
  })
  evidence.reopened = reopened
  check('reopen keeps the same official occurrence, unsent draft, and returns focus into the official composer', reopened.mode === 'dock' && reopened.sameOccurrence && reopened.draft.includes('CHAT_DRAFT_HALF_半句')
    && reopened.activeInsidePanel && reopened.activeInsideComposer, reopened)

  // ---- Escape behavior: inside composer leaves panel open; on chrome closes + focuses opener ----
  await page.locator('[data-no996-chat-panel] [data-composer-input]').click()
  await page.keyboard.press('Escape')
  await page.waitForTimeout(250)
  const escInside = await page.evaluate(() => ({
    hidden: document.querySelector('[data-no996-chat-panel]')?.hasAttribute('hidden'),
    mode: window.__no996ChatProbe.handle.getSnapshot().mode,
  }))
  evidence.escInside = escInside
  check('Escape inside the official composer does not collapse/stop the native Esc-Esc stop flow', escInside.hidden === false && escInside.mode !== 'closed', escInside)

  await page.locator('[data-no996-chat-action="close"]').focus()
  await page.keyboard.press('Escape')
  await page.waitForSelector('[data-no996-chat-panel][hidden]', { state: 'attached', timeout: 5000 })
  const escChrome = await page.evaluate(() => ({
    mode: window.__no996ChatProbe.handle.getSnapshot().mode,
    focusProbeAttr: document.activeElement?.getAttribute?.('data-chat-probe-open') ?? null,
    sameOccurrence: window.__chatOccurrence === document.querySelector('[data-no996-chat-panel] [data-conversation-content]') && window.__chatOccurrence.isConnected,
  }))
  evidence.escChrome = escChrome
  check('Escape from container chrome collapses the dock and restores focus to the launcher', escChrome.mode === 'closed' && escChrome.focusProbeAttr === 'dock' && escChrome.sameOccurrence, escChrome)

  await page.locator('[data-chat-probe-open="dock"]').click()
  await page.waitForSelector('[data-no996-chat-panel]:not([hidden])', { timeout: 5000 })

  // ---- Send one slow prompt; close during generation; reopen after completion ----
  const composer = page.locator('[data-no996-chat-panel] [data-composer-input]')
  await composer.click()
  await page.keyboard.press('Control+A')
  await page.keyboard.press('Backspace')
  await page.keyboard.type('CHAT_PROBE_SLOW：请稍候生成')
  await page.waitForFunction(() => document.querySelector('[data-no996-chat-panel] [data-composer-input]')?.textContent?.includes('CHAT_PROBE_SLOW'), null, { timeout: 5000 })
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => {
    const panel = document.querySelector('[data-no996-chat-panel]')
    return Boolean(panel && panel.textContent.includes('CHAT_PROBE_SLOW'))
  }, null, { timeout: 10000 })
  await page.waitForFunction(() => {
    const panel = document.querySelector('[data-no996-chat-panel]')
    return Boolean(panel && panel.textContent.includes('CHAT_PROBE_STREAMING'))
  }, null, { timeout: 10000 })
  const duringGen = await page.evaluate(() => {
    const panel = document.querySelector('[data-no996-chat-panel]')
    return {
      runningStopButtons: panel.querySelectorAll('button[aria-label="停止生成"], button[aria-label="Stop generating"]').length,
      panelText: panel.innerText.slice(-400),
    }
  })
  evidence.duringGen = duringGen
  check('official stop control is visible while streaming inside the dock', duringGen.runningStopButtons >= 1, duringGen)

  await page.locator('[data-no996-chat-action="close"]').click()
  await page.waitForSelector('[data-no996-chat-panel][hidden]', { state: 'attached', timeout: 5000 })
  await page.waitForFunction(() => {
    const panel = document.querySelector('[data-no996-chat-panel]')
    return Boolean(panel && panel.textContent.includes('CHAT_PROBE_DONE'))
  }, null, { timeout: 15000 })
  await page.waitForTimeout(300)
  const afterGenClosed = await page.evaluate(() => {
    const panel = document.querySelector('[data-no996-chat-panel]')
    const text = panel?.innerText ?? ''
    return {
      mode: window.__no996ChatProbe.handle.getSnapshot().mode,
      hidden: panel?.hasAttribute('hidden') ?? false,
      doneCount: (text.match(/CHAT_PROBE_DONE/g) ?? []).length,
      slowUserCount: (text.match(/CHAT_PROBE_SLOW/g) ?? []).length,
      streamingCount: (text.match(/CHAT_PROBE_STREAMING/g) ?? []).length,
      draftNow: panel?.querySelector('[data-composer-input]')?.textContent ?? '',
    }
  })
  evidence.afterGenClosed = afterGenClosed
  check('closing during generation does not stop it: official stream completes while collapsed', afterGenClosed.mode === 'closed' && afterGenClosed.hidden && afterGenClosed.doneCount === 1 && afterGenClosed.streamingCount === 1, afterGenClosed)
  check('the user prompt appears once and the composer draft clears after send', afterGenClosed.slowUserCount === 1 && afterGenClosed.draftNow === '', afterGenClosed)

  const modelLogPath = join(outDir, 'model-requests.jsonl')
  const modelLog = existsSync(modelLogPath)
    ? readFileSync(modelLogPath, 'utf8').trim().split('\n').filter(Boolean).map((line) => JSON.parse(line))
    : []
  evidence.modelRequests = modelLog.map(({ provider, model, sessionId, purpose, incoming }) => ({ provider, model, sessionId, purpose, incoming }))
  const slowRequests = modelLog.filter((row) => row.purpose === null && row.incoming.includes('CHAT_PROBE_SLOW'))
  check('one user message produced exactly one official model request on the fake route', slowRequests.length === 1 && slowRequests[0].provider === 'no996-chat-probe' && slowRequests[0].sessionId === sessionA, slowRequests)

  // Reopen after generation: completed official result is visible in the dock.
  await page.locator('[data-chat-probe-open="dock"]').click()
  await page.waitForSelector('[data-no996-chat-panel]:not([hidden])', { timeout: 5000 })
  const reopenedResult = await page.evaluate(() => {
    const panel = document.querySelector('[data-no996-chat-panel]')
    return {
      sameOccurrence: window.__chatOccurrence === panel.querySelector('[data-conversation-content]') && window.__chatOccurrence.isConnected,
      doneCount: ((panel.innerText.match(/CHAT_PROBE_DONE/g) ?? []).length),
      officialCount: document.querySelectorAll('[data-conversation-content]').length,
      composerCount: document.querySelectorAll('[data-composer-card]').length,
    }
  })
  evidence.reopenedResult = reopenedResult
  check('reopen after completion shows the same official result without duplicates', reopenedResult.sameOccurrence && reopenedResult.doneCount === 1 && reopenedResult.officialCount === 1 && reopenedResult.composerCount === 1, reopenedResult)
  await screenshot('03-dock-result-1440x900.png')

  // ---- Restore official main Conversation: no dual occurrence/composer ----
  await page.locator('[data-no996-chat-action="restore-main"]').click()
  await page.waitForFunction(() => {
    const panel = document.querySelector('[data-no996-chat-panel]')
    const probe = window.__no996ChatProbe.handle.getSnapshot().mode
    return probe === 'closed' && !panel && document.querySelectorAll('[data-conversation-content]').length === 1
  }, null, { timeout: 15000 })
  await page.waitForSelector('[data-conversation-content]', { timeout: 10000 })
  const restored = await page.evaluate(() => {
    const official = document.querySelector('[data-conversation-content]')
    const mode = window.__no996ChatProbe.handle.getSnapshot().mode
    return {
      mode,
      officialCount: document.querySelectorAll('[data-conversation-content]').length,
      composerCount: document.querySelectorAll('[data-composer-card]').length,
      dockPanelCount: document.querySelectorAll('[data-no996-chat-panel]').length,
      dockRootCount: document.querySelectorAll('[data-no996-chat-root]').length,
      restoredHasResult: Boolean(official && official.innerText.includes('CHAT_PROBE_DONE')),
      factoryCount: document.querySelectorAll('[data-slot-factory="conversation.content"]').length,
    }
  })
  evidence.restoredMain = restored
  check('restoreMain reveals the official main Conversation and unmounts the dock occurrence', restored.mode === 'closed' && restored.officialCount === 1 && restored.composerCount === 1 && restored.dockPanelCount === 0 && restored.dockRootCount === 0 && restored.factoryCount === 1, restored)
  check('official main Conversation shows the same completed result', restored.restoredHasResult, restored)
  await screenshot('04-restored-official-main-1440x900.png')

  // ---- Draft isolation across main Session switch ----
  await page.evaluate(() => { window.__no996ChatProbe.selectProbe() })
  await page.waitForSelector('[data-chat-probe-home]', { timeout: 10000 })
  await page.locator('[data-chat-probe-open="dock"]').click()
  await page.waitForSelector('[data-no996-chat-panel]:not([hidden])', { timeout: 8000 })
  await page.waitForFunction(() => Boolean(document.querySelector('[data-no996-chat-panel] [data-composer-input]')), null, { timeout: 10000 })
  const composerA = page.locator('[data-no996-chat-panel] [data-composer-input]')
  await composerA.click()
  await page.keyboard.press('Control+A')
  await page.keyboard.press('Backspace')
  await page.keyboard.type('CHAT_DRAFT_SESSION_A')
  await page.waitForTimeout(500)

  await page.evaluate(() => { window.__no996ChatProbe.startSession() })
  await page.waitForFunction((oldId) => {
    const main = window.__no996ChatProbe.mainSession()
    return Boolean(main && main.id && main.id !== oldId)
  }, sessionA, { timeout: 20000 })
  await page.waitForFunction(() => !document.querySelector('[data-no996-chat-panel]'), null, { timeout: 10000 })
  const sessionB = await page.evaluate(() => window.__no996ChatProbe.mainSession())
  evidence.sessionSwitch = { sessionA, sessionB, dockUnmounted: await page.evaluate(() => !document.querySelector('[data-no996-chat-panel]')) }
  check('opening another main Session closes/unmounts the dock occurrence (no dual composer)', sessionB.id && sessionB.id !== sessionA && evidence.sessionSwitch.dockUnmounted, evidence.sessionSwitch)

  await page.evaluate(() => { window.__no996ChatProbe.selectProbe() })
  await page.waitForSelector('[data-chat-probe-home]', { timeout: 10000 })
  await page.locator('[data-chat-probe-open="dock"]').click()
  await page.waitForSelector('[data-no996-chat-panel]:not([hidden])', { timeout: 8000 })
  await page.waitForFunction(() => Boolean(document.querySelector('[data-no996-chat-panel] [data-composer-input]')), null, { timeout: 10000 })
  const draftBInitial = await page.evaluate(() => document.querySelector('[data-no996-chat-panel] [data-composer-input]')?.textContent ?? '')
  await page.locator('[data-no996-chat-panel] [data-composer-input]').click()
  await page.keyboard.type('CHAT_DRAFT_SESSION_B')
  await page.waitForTimeout(500)
  const sessionBTarget = await page.evaluate(() => window.__no996ChatProbe.handle.getSnapshot().target)
  evidence.sessionBDraft = { draftBInitial, target: sessionBTarget }
  check('new main Session targets a different official Session binding without carrying previous draft', draftBInitial === '' && sessionBTarget?.sessionId === sessionB.id && sessionBTarget.sessionId !== sessionA, evidence.sessionBDraft)

  await page.evaluate((oldId) => { window.__no996ChatProbe.openSession(oldId) }, sessionA)
  await page.waitForFunction((oldId) => window.__no996ChatProbe.mainSession()?.id === oldId, sessionA, { timeout: 15000 })
  await page.waitForFunction(() => !document.querySelector('[data-no996-chat-panel]'), null, { timeout: 10000 })
  await page.evaluate(() => { window.__no996ChatProbe.selectProbe() })
  await page.waitForSelector('[data-chat-probe-home]', { timeout: 10000 })
  await page.locator('[data-chat-probe-open="dock"]').click()
  await page.waitForSelector('[data-no996-chat-panel]:not([hidden])', { timeout: 8000 })
  await page.waitForFunction(() => {
    const input = document.querySelector('[data-no996-chat-panel] [data-composer-input]')
    return Boolean(input && input.textContent && input.textContent.includes('CHAT_DRAFT_SESSION_A'))
  }, null, { timeout: 10000 })
  const restoredDraftA = await page.evaluate(() => ({
    draftA: document.querySelector('[data-no996-chat-panel] [data-composer-input]')?.textContent ?? '',
    target: window.__no996ChatProbe.handle.getSnapshot().target,
    officialCount: document.querySelectorAll('[data-conversation-content]').length,
  }))
  evidence.restoredDraftA = restoredDraftA
  check('returning to Session A restores only Session A draft (no cross-Session draft leak)', restoredDraftA.draftA.includes('CHAT_DRAFT_SESSION_A') && !restoredDraftA.draftA.includes('CHAT_DRAFT_SESSION_B') && restoredDraftA.target?.sessionId === sessionA && restoredDraftA.officialCount === 1, restoredDraftA)

  // ---- Narrow viewport: live full-screen layer, no drag/toggle, close works ----
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForFunction(() => {
    const panel = document.querySelector('[data-no996-chat-panel]')
    const r = panel?.getBoundingClientRect()
    return Boolean(panel && panel.getAttribute('data-fullscreen') === 'true' && r && Math.abs(r.width - 390) <= 1 && Math.abs(r.height - 844) <= 1)
  }, null, { timeout: 8000 })
  const narrow = await page.evaluate(() => {
    const panel = document.querySelector('[data-no996-chat-panel]')
    const r = panel.getBoundingClientRect()
    const close = panel.querySelector('[data-no996-chat-action="close"]').getBoundingClientRect()
    return {
      rect: { x: Math.round(r.x), y: Math.round(r.y), width: Math.round(r.width), height: Math.round(r.height), right: Math.round(r.right), bottom: Math.round(r.bottom) },
      fullscreen: panel.getAttribute('data-fullscreen'),
      dragPresent: Boolean(panel.querySelector('[data-no996-chat-drag]')),
      togglePresent: Boolean(panel.querySelector('[data-no996-chat-action="toggle-presentation"]')),
      close: { x: Math.round(close.x), y: Math.round(close.y), right: Math.round(close.right), bottom: Math.round(close.bottom) },
      officialVisible: Boolean(panel.querySelector('[data-conversation-content]')),
      composerCount: document.querySelectorAll('[data-composer-card]').length,
      topLeftInPanel: Boolean(document.elementFromPoint(100, 100)?.closest?.('[data-no996-chat-panel]')),
      parentIsBody: panel.closest('[data-no996-chat-root]')?.parentElement === document.body,
    }
  })
  evidence.narrow = narrow
  check('narrow viewport presents full-screen layer without drag/toggle and keeps close reachable', narrow.fullscreen === 'true' && narrow.rect.x === 0 && narrow.rect.y === 0 && narrow.rect.width === 390 && narrow.rect.height === 844
    && !narrow.dragPresent && !narrow.togglePresent && narrow.close.right <= 390 && narrow.close.y >= 0 && narrow.officialVisible && narrow.composerCount === 1
    && narrow.topLeftInPanel && narrow.parentIsBody, narrow)
  await screenshot('05-narrow-390x844.png')

  await page.locator('[data-no996-chat-action="close"]').click()
  await page.waitForSelector('[data-no996-chat-panel][hidden]', { state: 'attached', timeout: 5000 })

  // Widen while closed, then reopen and verify the rail adapts at 820px.
  await page.setViewportSize({ width: 820, height: 700 })
  await page.waitForTimeout(200)
  await page.locator('[data-chat-probe-open="dock"]').click()
  await page.waitForSelector('[data-no996-chat-panel]:not([hidden])', { timeout: 5000 })
  await page.waitForFunction(() => {
    const panel = document.querySelector('[data-no996-chat-panel]')
    const r = panel?.getBoundingClientRect()
    return Boolean(panel && panel.getAttribute('data-fullscreen') === 'false' && r && Math.abs(r.right - 820) <= 1 && Math.abs(r.width - 340) <= 1)
  }, null, { timeout: 8000 })
  const medium = await page.evaluate(() => {
    const panel = document.querySelector('[data-no996-chat-panel]')
    const r = panel.getBoundingClientRect()
    return { right: Math.round(r.right), width: Math.round(r.width), fullscreen: panel.getAttribute('data-fullscreen') }
  })
  evidence.medium = medium
  check('820px viewport uses bounded right rail (340px) and keeps the official composer', medium.fullscreen === 'false' && medium.right === 820 && medium.width === 340, medium)
  await page.locator('[data-no996-chat-action="close"]').click()
  await page.waitForSelector('[data-no996-chat-panel][hidden]', { state: 'attached', timeout: 5000 })

  // Back to 1440, no unexpected browser errors.
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.waitForTimeout(300)

  evidence.pageErrors = pageErrors
  evidence.consoleErrors = consoleErrors
  evidence.badResponses = badResponses
  check('no unexpected browser page errors', pageErrors.length === 0, pageErrors)
  check('no unexpected failed HTTP resources', badResponses.length === 0, badResponses)
  const nonResourceConsoleErrors = consoleErrors.filter((text) => !/Failed to load resource: the server responded with a status of 404/i.test(text))
  check('no unexpected console errors beyond favicon 404 noise', nonResourceConsoleErrors.length === 0, { consoleErrors, badResponses })

  summary.ok = true
  log('DONE', { assertions: assertions.length, passed: assertions.filter((item) => item.ok).length, screenshots })
} catch (error) {
  summary.ok = false
  summary.error = error instanceof Error ? error.stack ?? error.message : String(error)
  log('FAILED', summary.error)
  process.exitCode = 1
} finally {
  try {
    summary.assertions = assertions
    summary.logs = logs
    summary.screenshots = screenshots
    summary.evidence = evidence
    writeFileSync(join(outDir, 'summary.json'), JSON.stringify(summary, null, 2) + '\n')
    log('EVIDENCE', join(outDir, 'summary.json').replace(/\\/g, '/'))
  } catch (error) {
    console.error('write summary failed', error)
  }
  try { if (browser) await browser.close() } catch { /* ignore */ }
  try { await service.close() } catch (error) { console.error('service close failed', error) }
  try { rmSync(dataRoot, { recursive: true, force: true }) } catch { /* ignore */ }
}
