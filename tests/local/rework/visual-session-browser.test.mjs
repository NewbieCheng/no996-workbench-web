/**
 * Browser tests for official-image-session scope/session resets and the
 * stale-create guard. Only the hook/channel are bundled (no shared UI), so
 * this runs even when the UI primitive bundle is unavailable.
 * All sessions/receipts/bytes are synthetic test fixtures.
 */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { createServer } from 'node:http'
import { dirname, resolve } from 'node:path'
import test, { after, before } from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const CHROME_PATH = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
let server
let baseUrl
let browser
let setupError

const HARNESS_ENTRY = `
import React from 'react'
import { createRoot } from 'react-dom/client'
import { useOfficialImageSession } from './plugins/workbench-brand/src/client/studios/restored/visual-chat/useOfficialImageSession.ts'
import { createOfficialVisualImageChannel } from './plugins/workbench-brand/src/client/studios/restored/visual-chat/official-channel.ts'

let root = null
const fixture = {
  calls: [],
  events: [],
  running: false,
  attachments: {},
  missingSession: false,
  createCount: 0,
  createDeferred: null,
  lastDeferred: null,
  openOk: true,
  openCalls: [],
  revoked: [],
}
window.__fixture = fixture
window.__setVisualFixture = (patch) => Object.assign(fixture, patch)
fixture.revoked = []
const originalRevoke = URL.revokeObjectURL.bind(URL)
URL.revokeObjectURL = (url) => { fixture.revoked.push(String(url)); originalRevoke(url) }

const rpc = async (method, args) => {
  fixture.calls.push([method, args])
  if (method === 'session/create') {
    if (fixture.createDeferred) {
      const deferred = fixture.createDeferred
      fixture.createDeferred = null
      fixture.lastDeferred = deferred
      return await deferred.promise
    }
    fixture.createCount += 1
    return { sessionId: 'session-' + fixture.createCount, agentPreset: 'no996-image' }
  }
  if (method === 'session/state') {
    if (fixture.missingSession) throw new Error('session not found')
    return { running: fixture.running, active: true, cursor: 99, pendingInput: [] }
  }
  if (method === 'session/events') return { cursor: 99, hasMore: false, records: fixture.events }
  if (method === 'session/attachment') {
    const request = (args && args.request) || {}
    const id = request.attachment && request.attachment.attachmentId
    if (!fixture.attachments[id]) throw new Error('fixture attachment missing')
    return { attachment: request.attachment, data: fixture.attachments[id] }
  }
  if (method === 'session/cancel') return { accepted: true }
  throw new Error('unexpected fixture rpc ' + method)
}
const channel = createOfficialVisualImageChannel(rpc)

function Probe({ pageId, spaceId, projectId = 'project-1' }) {
  const session = useOfficialImageSession({
    pageId,
    title: '探测页',
    context: { spaceId, projectId },
    actions: {
      openSession: (sessionId, label) => {
        fixture.openCalls.push([sessionId, label])
        return fixture.openOk
      },
      notify: () => {},
    },
    channel,
    pollMs: 30,
  })
  window.__controller = session
  return React.createElement('div', {
    id: 'probe',
    'data-session': session.sessionId || '',
    'data-images': session.images.length,
    'data-references': session.references.length,
    'data-confirm': String(session.confirmRights),
    'data-gate-met': String(session.gateMet),
    'data-restoring': String(session.restoring),
    'data-notice': session.notice ? session.notice.message : '',
    'data-events-error': session.eventsError || '',
  }, 'probe')
}

window.__mountProbe = (props) => {
  if (root) { root.unmount(); root = null }
  root = createRoot(document.getElementById('root'))
  root.render(React.createElement(Probe, props))
}
window.__setScope = (props) => {
  root.render(React.createElement(Probe, props))
}
`

before(async () => {
  try {
    if (!existsSync(CHROME_PATH)) {
      setupError = new Error(`Chrome not found at ${CHROME_PATH}`)
      return
    }
    const result = await build({
      stdin: {
        contents: HARNESS_ENTRY,
        resolveDir: repoRoot,
        loader: 'tsx',
        sourcefile: 'visual-session-harness.tsx',
      },
      bundle: true,
      write: false,
      format: 'iife',
      platform: 'browser',
      target: 'es2020',
      jsx: 'automatic',
      loader: { '.css': 'text' },
      define: { 'process.env.NODE_ENV': '"production"' },
      logLevel: 'silent',
    })
    const bundleCode = result.outputFiles[0].text
    server = createServer((request, response) => {
      if (request.url === '/bundle.js') {
        response.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8' })
        response.end(bundleCode)
        return
      }
      response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
      response.end('<!doctype html><html lang="zh-CN"><body><div id="root"></div><script src="/bundle.js"></script></body></html>')
    })
    await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen))
    baseUrl = `http://127.0.0.1:${server.address().port}`
    browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true, args: ['--no-sandbox'] })
  } catch (error) {
    setupError = error
  }
})

after(async () => {
  try {
    await browser?.close()
  } finally {
    if (server) await new Promise((resolveClose) => server.close(resolveClose))
  }
})

function pngFixture(tag, width, height) {
  const bytes = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from(`visual-session-${tag}`)])
  const digest = createHash('sha256').update(bytes).digest('hex')
  return {
    base64: bytes.toString('base64'),
    ref: {
      attachmentId: `sha256:${digest}`,
      mediaType: 'image/png',
      bytes: bytes.byteLength,
      width,
      height,
      name: `fixture-${tag}.png`,
    },
  }
}

const callRecord = (callId, seq) => ({ type: 'event', event: { type: 'tool/call', seq, data: { callId, name: 'codex_image_generate', turn: 1, step: 1 } } })
const imageResult = (callId, ref, seq) => ({
  type: 'event',
  event: {
    type: 'tool/result', seq,
    data: { turn: 1, step: 1, message: { toolCallId: callId, role: 'tool', isError: false, content: [{ type: 'text', text: 'Generated image.' }, { type: 'image', attachment: ref }] } },
  },
})
const userImage = (ref, seq) => ({
  type: 'event',
  event: { type: 'user/message', seq, data: { role: 'user', content: [{ type: 'text', text: '参考图' }, { type: 'image', attachment: ref }] } },
})

async function openHarness(t) {
  if (setupError) {
    t.skip(`browser setup unavailable: ${setupError.message}`)
    return null
  }
  const context = await browser.newContext({ viewport: { width: 900, height: 600 } })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(String(error)))
  page.on('dialog', (dialog) => { void dialog.accept() })
  await page.goto(baseUrl)
  await page.waitForFunction(() => typeof window.__mountProbe === 'function')
  await page.evaluate(() => sessionStorage.clear())
  return { context, page, errors }
}

async function probeState(page) {
  return page.evaluate(() => {
    const node = document.querySelector('#probe')
    return {
      session: node.getAttribute('data-session'),
      images: Number(node.getAttribute('data-images')),
      references: Number(node.getAttribute('data-references')),
      confirm: node.getAttribute('data-confirm') === 'true',
      gateMet: node.getAttribute('data-gate-met') === 'true',
      restoring: node.getAttribute('data-restoring') === 'true',
      notice: node.getAttribute('data-notice'),
      eventsError: node.getAttribute('data-events-error'),
    }
  })
}

test('browser: a scope change clears images, references, notices and rights confirmation', async (t) => {
  const session = await openHarness(t)
  if (!session) return
  const { context, page, errors } = session
  const image = pngFixture('scope', 1024, 1024)
  try {
    await page.evaluate(({ attachments, events }) => {
      window.__setVisualFixture({ attachments, events, openOk: true })
      window.__mountProbe({ pageId: 'product-images', spaceId: 'space-1' })
    }, { attachments: { [image.ref.attachmentId]: image.base64 }, events: [callRecord('call-scope', 10), imageResult('call-scope', image.ref, 11)] })
    await page.waitForFunction(() => window.__controller && typeof window.__controller.startOrOpen === 'function')
    await page.evaluate(() => window.__controller.setConfirmRights(true))
    await page.evaluate(() => window.__controller.startOrOpen())
    await page.waitForFunction(() => document.querySelector('#probe').getAttribute('data-images') === '1', null, { timeout: 5000 })
    let state = await probeState(page)
    assert.equal(state.session, 'session-1')
    assert.equal(state.images, 1)
    assert.equal(state.confirm, false, 'binding a new session requires a fresh rights confirmation')
    await page.evaluate(() => window.__controller.setConfirmRights(true))
    await page.waitForFunction(() => document.querySelector('#probe').getAttribute('data-confirm') === 'true')

    // Trigger a notice, then switch to a different page scope.
    await page.evaluate(() => { window.__fixture.openOk = false; window.__controller.openDock() })
    await page.waitForFunction(() => document.querySelector('#probe').getAttribute('data-notice') !== '')
    const revokedBefore = await page.evaluate(() => window.__fixture.revoked.length)
    await page.evaluate(() => window.__setScope({ pageId: 'posters', spaceId: 'space-1' }))
    await page.waitForFunction(() => document.querySelector('#probe').getAttribute('data-session') === '')
    state = await probeState(page)
    assert.equal(state.session, '', 'old session must not leak into the new page scope')
    assert.equal(state.images, 0, 'old verified images must not leak into the new page scope')
    assert.equal(state.references, 0)
    assert.equal(state.confirm, false, 'rights confirmation must not leak into the new page scope')
    assert.equal(state.notice, '', 'old notice must not leak into the new page scope')
    assert.equal(state.restoring, false)
    const revokedAfter = await page.evaluate(() => window.__fixture.revoked.length)
    assert.ok(revokedAfter > revokedBefore, 'old object URLs must be revoked on scope change')
    assert.equal(await page.evaluate(() => sessionStorage.getItem('no996.visual.official-session.v1:space-1:project-1:posters')), null)
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

test('browser: starting a new session resets prior images/references and rights confirmation', async (t) => {
  const session = await openHarness(t)
  if (!session) return
  const { context, page, errors } = session
  const result = pngFixture('result', 1024, 1024)
  const reference = pngFixture('reference', 800, 600)
  try {
    await page.evaluate(({ attachments, events }) => {
      window.__setVisualFixture({ attachments, events, missingSession: false, createCount: 0 })
      window.__mountProbe({ pageId: 'poster-remake', spaceId: 'space-2' })
    }, {
      attachments: { [result.ref.attachmentId]: result.base64, [reference.ref.attachmentId]: reference.base64 },
      events: [userImage(reference.ref, 3), callRecord('call-new', 10), imageResult('call-new', result.ref, 11)],
    })
    await page.waitForFunction(() => window.__controller && typeof window.__controller.startOrOpen === 'function')
    assert.equal((await probeState(page)).confirm, false)
    await page.evaluate(() => window.__controller.setConfirmRights(true))
    await page.evaluate(() => window.__controller.startOrOpen())
    await page.waitForFunction(() => document.querySelector('#probe').getAttribute('data-session') === 'session-1', null, { timeout: 5000 })
    await page.waitForFunction(() => document.querySelector('#probe').getAttribute('data-images') === '1', null, { timeout: 5000 })
    await page.waitForFunction(() => document.querySelector('#probe').getAttribute('data-references') === '1', null, { timeout: 5000 })
    let state = await probeState(page)
    assert.equal(state.confirm, false, 'binding a new session must require re-confirming rights')
    assert.equal(state.gateMet, false)
    assert.equal(state.images, 1)
    assert.equal(state.references, 1)

    // Re-confirm, then simulate the tracked session disappearing.
    await page.evaluate(() => window.__controller.setConfirmRights(true))
    await page.evaluate(() => window.__setVisualFixture({ missingSession: true }))
    await page.waitForFunction(() => document.querySelector('#probe').getAttribute('data-session') === '', null, { timeout: 5000 })
    state = await probeState(page)
    assert.equal(state.confirm, true, 'lost session keeps the already-shown verified evidence downloadable')
    assert.equal(state.images, 1)
    assert.equal(state.references, 1)

    // Starting a fresh session must clear the previous evidence + confirmation.
    await page.evaluate(() => window.__setVisualFixture({ missingSession: false, events: [] }))
    await page.evaluate(() => window.__controller.startOrOpen())
    await page.waitForFunction(() => document.querySelector('#probe').getAttribute('data-session') === 'session-2', null, { timeout: 5000 })
    state = await probeState(page)
    assert.equal(state.session, 'session-2')
    assert.equal(state.images, 0, 'a new session must not inherit the old verified images')
    assert.equal(state.references, 0, 'a new session must not inherit the old references')
    assert.equal(state.confirm, false, 'a new session must require a fresh rights confirmation')
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

test('browser: a session creation that resolves after a scope switch is never bound to the new scope', async (t) => {
  const session = await openHarness(t)
  if (!session) return
  const { context, page, errors } = session
  try {
    await page.evaluate(() => {
      window.__setVisualFixture({ missingSession: false, createCount: 0 })
      window.__mountProbe({ pageId: 'product-images', spaceId: 'space-3' })
    })
    await page.waitForFunction(() => window.__controller && typeof window.__controller.startOrOpen === 'function')
    await page.evaluate(() => {
      window.__setVisualFixture({
        createDeferred: {
          promise: new Promise((resolve) => { window.__resolveCreate = resolve }),
          resolve: (value) => window.__resolveCreate(value),
        },
      })
      window.__controller.startOrOpen()
    })
    await page.waitForFunction(() => window.__fixture.lastDeferred !== null, null, { timeout: 5000 })
    // Switch scope while session/create is still pending.
    await page.evaluate(() => window.__setScope({ pageId: 'posters', spaceId: 'space-3' }))
    await page.evaluate(() => window.__fixture.lastDeferred.resolve({ sessionId: 'late-session', agentPreset: 'no996-image' }))
    await page.waitForTimeout(150)
    const state = await probeState(page)
    assert.equal(state.session, '', 'late create must not bind into the new scope')
    assert.equal(
      await page.evaluate(() => sessionStorage.getItem('no996.visual.official-session.v1:space-3:project-1:posters')),
      null,
    )
    assert.equal(
      await page.evaluate(() => window.__fixture.calls.some(([method]) => method === 'session/prompt' || method === 'session/wait')),
      false,
    )
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})
