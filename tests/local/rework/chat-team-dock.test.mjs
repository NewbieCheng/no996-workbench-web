import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { setImmediate as settle } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

// Exercise the real registration, event handler and controller without a DSH
// host. Only the two React slot occupants are stubbed out.
const result = await build({
  stdin: {
    contents: `export * from './register.ts'; export * from './teamDock.ts'`,
    resolveDir: fileURLToPath(new URL('../../../plugins/workbench-brand/src/client/chat/', import.meta.url)),
  },
  bundle: true, write: false, format: 'cjs', loader: { '.css': 'text' },
  external: ['./ConversationHost.tsx', './NativeChatDock.tsx'],
})

function setup(t) {
  const window = Object.assign(new EventTarget(), { innerWidth: 1400, innerHeight: 900 })
  const requests = []
  const fetch = async (url, options) => {
    requests.push([url, JSON.parse(options.body).payload.args.request])
    return { ok: true, json: async () => ({ result: { ok: true, value: { sessionId: 'ordinary' } } }) }
  }
  const module = { exports: {} }
  new Function('module', 'window', 'fetch', 'require', result.outputFiles[0].text)(module, window, fetch, () => ({}))
  let activePanelId = 'no996.workbench'
  let changed, overlay
  const disposers = []
  const chat = module.exports.registerNativeChat({
    sessions: { list: { getSnapshot: () => ({ byId: { recent: { id: 'recent', retainedBy: { mainView: 1 } } } }) } },
    layout: { panelInfo: {
      getSnapshot: () => ({ activePanelId }),
      subscribe: fn => { changed = fn },
    } },
    slots: {
      inject(name, fn) { if (name === 'shell.overlay') Array.from(fn()) },
      register(options) { if (options.name === 'shell.overlay') overlay = options.inject() },
    },
    effect(fn) { disposers.push(fn()) },
  })
  t.after(() => { chat.dispose(); for (const dispose of disposers) dispose?.() })
  return {
    chat, requests, overlay, register: module.exports.registerTeamDockResolver,
    select(panel) { activePanelId = panel; changed() },
    split(action) { window.dispatchEvent(Object.assign(new Event('no996:split-chat'), { detail: { action } })) },
  }
}

test('workbench split waits for verified lead, coalesces clicks and never guesses a recent session', async t => {
  const { chat, register, split, requests, overlay } = setup(t)
  let ready, calls = 0
  register(() => { calls++; return new Promise(resolve => { ready = resolve }) })
  split('new'); split('new')
  assert.equal(calls, 1)
  assert.equal(overlay.getPending().phase, 'creating')
  assert.equal(chat.getSnapshot().mode, 'closed')
  ready('lead'); await settle()
  assert.equal(chat.getSnapshot().target.sessionId, 'lead')
  register(async () => 'lead')
  for (const action of ['float', 'dock', 'toggle']) {
    chat.close(); split(action); await settle()
    assert.equal(chat.getSnapshot().target.sessionId, 'lead')
    assert.equal(chat.getSnapshot().mode, action === 'float' ? 'float' : 'dock')
  }
  assert.deepEqual(requests, [])
})

test('unavailable Team fails visibly; retry uses current registration, no ordinary fallback', async t => {
  const { chat, register, split, requests, overlay } = setup(t)
  split('new'); await settle()
  assert.equal(overlay.getPending().phase, 'error')
  const previous = register(async () => { throw Error('Team disabled') })
  overlay.retryPending(); await settle()
  assert.equal(overlay.getPending().message, 'Team disabled')
  register(async () => 'verified'); previous()
  overlay.retryPending(); await settle()
  assert.equal(chat.getSnapshot().target.sessionId, 'verified')
  assert.deepEqual(requests, [])
})

test('late team receipt cannot override explicit target, close or panel switch; studio remains ordinary', async t => {
  const { chat, register, split, requests, select } = setup(t)
  let ready
  register(() => new Promise(resolve => { ready = resolve }))
  split('new'); chat.open({ target: 'explicit' }); ready('stale'); await settle()
  assert.equal(chat.getSnapshot().target.sessionId, 'explicit')
  split('new'); chat.close(); ready('stale'); await settle()
  assert.equal(chat.getSnapshot().mode, 'closed')
  split('new'); select('studio'); ready('stale'); await settle()
  assert.equal(chat.getSnapshot().mode, 'closed')
  split('dock'); assert.equal(chat.getSnapshot().target.sessionId, 'recent')
  split('new'); await settle()
  assert.deepEqual(requests, [['/api/session/create', {}]])
  assert.equal(chat.getSnapshot().target.sessionId, 'ordinary')
  select('no996.workbench'); assert.equal(chat.getSnapshot().mode, 'closed')
})

test('sidebar leaves Team selection to the workbench, not the main conversation', () => {
  const sidebar = readFileSync(new URL('../../../plugins/workbench-sidebar/src/client/index.tsx', import.meta.url), 'utf8')
  assert.doesNotMatch(sidebar, /agentTeams\/setEnabled|no996-team-lead|no996:team:root:/)
  assert.match(sidebar, /new CustomEvent\('no996:split-chat', \{ detail: \{ action: 'new' \}/)
})
