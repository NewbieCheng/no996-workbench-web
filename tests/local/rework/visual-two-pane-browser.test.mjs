/**
 * Browser integration proof for the default two-pane visual pages.
 *
 * Uses Chromium + a fake same-origin RPC behind the real
 * `createOfficialVisualImageChannel` and `useOfficialImageSession` code paths.
 * All receipts/bytes are synthetic test fixtures; no DSH Host, model, image
 * service, credential or real upload is involved.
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
import { visualUiStub } from './visual-ui-stub.mjs'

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
import { VisualTwoPane } from './plugins/workbench-brand/src/client/studios/restored/visual-chat/VisualTwoPane.tsx'
import { VISUAL_TWO_PANE_COPY } from './plugins/workbench-brand/src/client/studios/restored/visual-chat/config.ts'
import { useOfficialImageSession } from './plugins/workbench-brand/src/client/studios/restored/visual-chat/useOfficialImageSession.ts'
import { createOfficialVisualImageChannel } from './plugins/workbench-brand/src/client/studios/restored/visual-chat/official-channel.ts'
import restoredCss from './plugins/workbench-brand/src/client/studios/restored/shared/restored.css'
import visualChatCss from './plugins/workbench-brand/src/client/studios/restored/visual-chat/visual-chat.css'
import visualChatGalleryCss from './plugins/workbench-brand/src/client/studios/restored/visual-chat/visual-chat-gallery.css'
import { SHARED_CSS } from './shared/workbench-ui/client/ui.tsx'

let root = null
const fixture = {
  events: [],
  running: false,
  failCreate: false,
  attachmentFail: false,
  attachments: {},
  calls: [],
  openCalls: [],
  rpc: null,
}
window.__visualFixture = fixture
window.__setVisualFixture = (patch) => Object.assign(fixture, patch)

const rpc = async (method, args) => {
  fixture.calls.push([method, args])
  const request = (args && args.request) || {}
  if (method === 'session/create') {
    if (fixture.failCreate) throw new Error('官方会话服务拒绝了本次创建')
    return { sessionId: 'sess-fixture-1', agentPreset: 'no996-image' }
  }
  if (method === 'session/state') return { running: fixture.running, active: true, cursor: 99, pendingInput: [] }
  if (method === 'session/events') return { cursor: 99, hasMore: false, records: fixture.events }
  if (method === 'session/attachment') {
    const id = request.attachment && request.attachment.attachmentId
    if (fixture.attachmentFail) throw new Error('合成附件读取失败')
    const data = fixture.attachments[id]
    if (!data) throw new Error('fixture attachment missing')
    return { attachment: request.attachment, data }
  }
  if (method === 'session/cancel') return { accepted: true }
  throw new Error('unexpected fixture rpc ' + method)
}

function Host({ pageId, withEntry }) {
  const title = VISUAL_TWO_PANE_COPY[pageId].title
  React.useEffect(() => {
    const style = document.createElement('style')
      style.textContent = SHARED_CSS + '\\n' + restoredCss + '\\n' + visualChatCss + '\\n' + visualChatGalleryCss
    document.head.appendChild(style)
    return () => style.remove()
  }, [])
  const channelRef = React.useRef(null)
  if (!channelRef.current) channelRef.current = createOfficialVisualImageChannel(rpc)
  const actions = withEntry ? {
    openSession: (sessionId, label) => {
      fixture.openCalls.push([sessionId, label])
      return true
    },
    notify: () => {},
  } : undefined
  const session = useOfficialImageSession({ pageId, title, actions, channel: channelRef.current, pollMs: 40 })
  return React.createElement(VisualTwoPane, {
    pageId,
    title,
    actions,
    session,
    onOpenLegacy: () => {},
  })
}

window.__mountVisual = ({ pageId, withEntry = true }) => {
  if (root) {
    root.unmount()
    root = null
  }
  fixture.failCreate = false
  fixture.attachmentFail = false
  fixture.calls = []
  fixture.openCalls = []
  root = createRoot(document.getElementById('root'))
  root.render(React.createElement(Host, { pageId, withEntry }))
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
        sourcefile: 'visual-two-pane-harness.tsx',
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
  const bytes = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from(`test-fixture-${tag}`)])
  const digest = createHash('sha256').update(bytes).digest('hex')
  return {
    bytes,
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
const errorResult = (callId, text, seq) => ({
  type: 'event',
  event: { type: 'tool/result', seq, data: { turn: 2, step: 1, message: { toolCallId: callId, role: 'tool', isError: true, content: [{ type: 'text', text }] } } },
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
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(String(error)))
  await page.goto(baseUrl)
  await page.waitForFunction(() => typeof window.__mountVisual === 'function')
  return { context, page, errors }
}

test('browser: product-images tracks one official session, shows only verified versions, keeps old image on failure, switches versions and mobile panes', async (t) => {
  const session = await openHarness(t)
  if (!session) return
  const { context, page, errors } = session
  const imageA = pngFixture('A', 1024, 1024)
  const imageB = pngFixture('B', 1536, 1024)
  try {
    const eventsA = [callRecord('call-a', 10), imageResult('call-a', imageA.ref, 11)]
    await page.evaluate(({ attachments, events }) => {
      window.__setVisualFixture({ attachments, events })
      window.__mountVisual({ pageId: 'product-images' })
    }, { attachments: { [imageA.ref.attachmentId]: imageA.base64, [imageB.ref.attachmentId]: imageB.base64 }, events: eventsA })

    await page.waitForSelector('[data-vc-action="start"]')
    assert.equal((await page.locator('img').count()), 0, 'empty state has no image')
    assert.equal(await page.locator('[data-vc-action="start"]').isEnabled(), true)
    await page.locator('[data-vc-action="start"]').click()

    await page.waitForSelector(`[data-verified-image="${imageA.ref.attachmentId}"]`, { timeout: 5000 })
    const firstState = await page.evaluate(() => ({
      calls: window.__visualFixture.calls.map(([method, args]) => [method, args && args.request && args.request.agentPreset]),
      openCalls: window.__visualFixture.openCalls,
      src: document.querySelector('[data-verified-image]')?.getAttribute('src'),
      state: document.querySelector('[data-vc-session-state]')?.getAttribute('data-vc-session-state'),
      text: document.querySelector('[data-vc-pane="result"]')?.textContent,
    }))
    assert.deepEqual(firstState.calls.filter(([method]) => method === 'session/create'), [['session/create', 'no996-image']])
    assert.equal(firstState.calls.some(([method]) => method === 'session/prompt' || method === 'session/wait'), false, 'the page never sends prompts')
    assert.deepEqual(firstState.openCalls, [['sess-fixture-1', '产品细节图']])
    assert.match(firstState.src, /^blob:/)
    assert.equal(firstState.state, 'bound')
    assert.match(firstState.text, /第 1 版/)
    assert.match(firstState.text, /1024×1024/)
    assert.match(firstState.text, /回执附件 sha256:/)

    // Second verified return arrives while the official session is running.
    const eventsB = [
      ...eventsA,
      callRecord('call-b', 20),
      imageResult('call-b', imageB.ref, 21),
    ]
    await page.evaluate((events) => window.__setVisualFixture({ events, running: true }), eventsB)
    await page.locator('[data-vc-action="refresh"]').click()
    await page.waitForSelector(`[data-verified-image="${imageB.ref.attachmentId}"]`, { timeout: 5000 })
    assert.equal(await page.locator('[data-verified-thumb]').count(), 2)
    assert.match(await page.locator('[data-vc-pane="result"]').innerText(), /第 2 版/)
    assert.equal(await page.locator('[data-vc-running-note]').count(), 1)

    // Version switch keeps the user's choice and offers a way back to latest.
    await page.locator('[data-vc-version="1"]').click()
    await page.waitForSelector(`[data-verified-image="${imageA.ref.attachmentId}"]`)
    assert.equal(await page.locator('[data-verified-image]').getAttribute('src'), await page.locator('[data-verified-thumb]').first().locator('img').getAttribute('src'))
    await page.locator('[data-vc-action="latest"]').click()
    await page.waitForSelector(`[data-verified-image="${imageB.ref.attachmentId}"]`)

    // Narrow width: the result pane stays first and the official-chat entry
    // remains mounted; switching panes never drops the verified image state.
    await page.setViewportSize({ width: 760, height: 900 })
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.vc-mobileSwitch')).display !== 'none')
    assert.notEqual(await page.locator('[data-vc-pane="result"]').evaluate((node) => getComputedStyle(node).display), 'none')
    assert.equal(await page.locator('[data-vc-pane="chat"]').evaluate((node) => getComputedStyle(node).display), 'none')
    await page.locator('[data-vc-mobile-tab="chat"]').click()
    await page.waitForFunction(() => getComputedStyle(document.querySelector('[data-vc-pane="chat"]')).display !== 'none')
    assert.equal(await page.locator('[data-vc-pane="result"]').evaluate((node) => getComputedStyle(node).display), 'none')
    await page.locator('[data-vc-mobile-tab="result"]').click()
    await page.waitForFunction(() => getComputedStyle(document.querySelector('[data-vc-pane="result"]')).display !== 'none')
    assert.equal(await page.locator('[data-verified-image]').getAttribute('data-verified-image'), imageB.ref.attachmentId)
    assert.equal(await page.locator('[data-vc-version="1"]').count(), 1, 'hidden/visible switches keep both versions mounted')
    await page.setViewportSize({ width: 1280, height: 900 })

    // Newer failed round: honest classified alert, B stays the displayed result.
    const eventsError = [
      ...eventsB,
      callRecord('call-c', 30),
      errorResult('call-c', 'ChatGPT subscription is not signed in', 31),
    ]
    await page.evaluate((events) => window.__setVisualFixture({ events, running: false }), eventsError)
    await page.locator('[data-vc-action="refresh"]').click()
    await page.waitForSelector('[data-vc-issue="auth_required"]', { timeout: 5000 })
    assert.match(await page.locator('[data-vc-issue]').innerText(), /未登录或认证已失效/)
    assert.equal(await page.locator('[data-verified-image]').getAttribute('data-verified-image'), imageB.ref.attachmentId)
    assert.equal(await page.locator('[data-verified-thumb]').count(), 2)
    assert.equal(await page.locator('[data-vc-action="cancel"]').count(), 0)
    assert.deepEqual(errors, [])
    assert.equal(await page.evaluate(() => window.__visualFixture.calls.some(([method]) => method === 'session/prompt' || method === 'session/wait')), false)
    assert.equal(await page.evaluate(() => window.__visualFixture.openCalls.length), 1, 'no auto-reopen on refresh/polling')
  } finally {
    await context.close()
  }
})

test('browser: poster-remake requires the rights confirmation and a real uploaded reference before any result is shown', async (t) => {
  const session = await openHarness(t)
  if (!session) return
  const { context, page, errors } = session
  const result = pngFixture('R-result', 1024, 1024)
  const reference = pngFixture('R-reference', 800, 600)
  try {
    await page.evaluate(({ attachments, events }) => {
      window.__setVisualFixture({ attachments, events })
      window.__mountVisual({ pageId: 'poster-remake' })
      window.__setVisualFixture({ running: false })
    }, { attachments: { [result.ref.attachmentId]: result.base64, [reference.ref.attachmentId]: reference.base64 }, events: [] })
    await page.waitForSelector('[data-vc-action="start"]')
    assert.equal(await page.locator('[data-vc-action="start"]').isDisabled(), true, 'start is blocked before the authorization confirmation')
    await page.locator('[data-vc-action="confirm-rights"]').check()
    await page.waitForFunction(() => !document.querySelector('[data-vc-action="start"]').disabled)
    assert.equal(await page.evaluate(() => window.__visualFixture.calls.length), 0, 'no session is created before the explicit start click')

    await page.evaluate((events) => window.__setVisualFixture({ events }), [callRecord('call-r', 10), imageResult('call-r', result.ref, 11)])
    await page.locator('[data-vc-action="start"]').click()
    await page.waitForSelector('[data-vc-gate="reference"]', { timeout: 5000 })
    assert.equal(await page.locator('img').count(), 0, 'a returned image is withheld while no authorized reference was uploaded')
    assert.match(await page.locator('[data-vc-pane="result"]').innerText(), /已收到 1 张真实返回图片/)

    // A real user-message image attachment in this session unlocks comparison.
    await page.evaluate((events) => window.__setVisualFixture({ events }), [
      userImage(reference.ref, 9),
      callRecord('call-r', 10),
      imageResult('call-r', result.ref, 11),
    ])
    await page.locator('[data-vc-action="refresh"]').click()
    await page.waitForSelector(`[data-verified-image="${result.ref.attachmentId}"]`, { timeout: 5000 })
    assert.equal(await page.locator('[data-vc-references] [data-verified-thumb]').count(), 1)
    assert.equal(await page.locator('[data-vc-provenance]').getAttribute('data-vc-provenance'), 'result')

    await page.locator('[data-vc-reference="1"]').click()
    await page.waitForSelector(`[data-verified-image="${reference.ref.attachmentId}"]`)
    assert.equal(await page.locator('[data-vc-provenance]').getAttribute('data-vc-provenance'), 'reference')
    assert.match(await page.locator('[data-vc-provenance]').innerText(), /参考图 · 来自本会话官方附件/)
    await page.locator('[data-vc-action="back-to-result"]').click()
    await page.waitForSelector(`[data-verified-image="${result.ref.attachmentId}"]`)
    assert.deepEqual(errors, [])
    assert.equal(await page.evaluate(() => window.__visualFixture.calls.some(([method]) => method === 'session/prompt')), false)
  } finally {
    await context.close()
  }
})

test('browser: without an official chat entry the page does not create a session or fake a result', async (t) => {
  const session = await openHarness(t)
  if (!session) return
  const { context, page, errors } = session
  try {
    await page.evaluate(() => window.__mountVisual({ pageId: 'detail-page', withEntry: false }))
    await page.waitForSelector('[data-vc-entry-missing]')
    assert.equal(await page.locator('[data-vc-action="start"]').isDisabled(), true)
    assert.equal(await page.locator('img').count(), 0)
    assert.match(await page.locator('[data-vc-pane="result"]').innerText(), /当前无法接入官方生图/)
    assert.equal(await page.evaluate(() => window.__visualFixture.calls.length), 0)
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})
