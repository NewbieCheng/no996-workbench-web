/**
 * Browser proof for the default two-pane visual workbench's business wiring.
 *
 * Mounts the real `useVisualTwoPaneWorkbench` hook with a fake `studioStorage`
 * adapter and a synthetic verified image controller. It asserts that the
 * shared page draft is saved, a version is written with verified evidence and
 * source, and the history entry can be restored. No DSH Host, model, network,
 * credential or real user data is involved.
 */
import assert from 'node:assert/strict'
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
import { useVisualTwoPaneWorkbench } from './plugins/workbench-brand/src/client/studios/restored/visual-chat/use-visual-two-pane-workbench.ts'

let root = null
const calls = { draft: [], version: [] }
let revision = 0
let draftRecord = null
let history = []
window.__workbenchCalls = calls
window.__readHistory = () => history

function makeStorage() {
  const snapshot = (scope) => ({ scope, revision, draft: draftRecord, history, runs: [], available: true })
  return {
    id: 'fixture-storage',
    async snapshot(scope) { return snapshot(scope) },
    async saveDraft(input) {
      calls.draft.push(input)
      revision += 1
      draftRecord = {
        id: input.draftId, pageId: input.pageId, projectId: input.projectId,
        title: input.title, summary: input.summary, updatedAt: Date.now(), revision,
        data: input.data, ...(input.source ? { source: input.source } : {}),
      }
      return { ...snapshot(input), draft: draftRecord }
    },
    async saveVersion(input) {
      calls.version.push(input)
      revision += 1
      const entry = {
        id: 'fixture-history-' + revision, pageId: input.pageId, projectId: input.projectId,
        title: input.title, summary: input.summary, savedAt: Date.now(), updatedAt: Date.now(),
        revision, data: input.data, ...(input.source ? { source: input.source } : {}),
      }
      history = [entry, ...history]
      return { ...snapshot(input), history }
    },
    async deleteVersion(input) {
      history = history.filter((entry) => entry.id !== input.id)
      revision += 1
      return snapshot(input)
    },
    async clearHistory(input) {
      history = []
      revision += 1
      return snapshot(input)
    },
  }
}

const ATTACHMENT_ID = 'sha256:' + 'a'.repeat(64)
function makeSession() {
  const attachment = {
    attachmentId: ATTACHMENT_ID, mediaType: 'image/png', bytes: 1234,
    width: 1024, height: 1024, name: 'fixture.png',
  }
  const image = {
    id: ATTACHMENT_ID,
    attachment,
    receipt: {
      attachmentId: ATTACHMENT_ID, bytes: 1234, mediaType: 'image/png',
      size: '1024x1024', requestedModel: 'test-fixture',
    },
    toolCallId: 'call-fixture',
    turn: 2,
    seq: 21,
    objectUrl: 'blob:fixture',
  }
  return {
    entryAvailable: true,
    gateRequired: false,
    sessionId: 'session-verified',
    creating: false,
    restoring: false,
    running: false,
    images: [image],
    references: [],
    issue: null,
    runNote: null,
    notice: null,
    eventsError: null,
    truncated: false,
    confirmRights: false,
    gateMet: true,
    heldCount: 0,
    startOrOpen: () => {},
    openDock: () => true,
    refresh: () => {},
    cancelRun: () => {},
    setConfirmRights: () => {},
  }
}

function Probe({ pageId, title }) {
  const storageRef = React.useRef(null)
  if (!storageRef.current) storageRef.current = makeStorage()
  const sessionRef = React.useRef(null)
  if (!sessionRef.current) sessionRef.current = makeSession()
  const workbench = useVisualTwoPaneWorkbench({
    pageId,
    label: title,
    context: { spaceId: 'space-1', projectId: 'project-1', studioStorage: storageRef.current },
    actions: { notify: () => {} },
    session: sessionRef.current,
  })
  window.__workbench = workbench
  return React.createElement('div', {
    id: 'probe',
    'data-status': workbench.draft.history.status,
    'data-plan': workbench.plan,
    'data-results': workbench.draft.data.results ? workbench.draft.data.results.length : 0,
    'data-entries': workbench.draft.history.entries.length,
    'data-history-count': workbench.historyCount,
    'data-notice': workbench.notice,
    'data-save-fn': typeof workbench.onSaveVersion,
    'data-restore-fn': typeof workbench.historyActions.restoreEntry,
  }, 'probe')
}

window.__mountWorkbench = () => {
  if (root) { root.unmount(); root = null }
  root = createRoot(document.getElementById('root'))
  root.render(React.createElement(Probe, { pageId: 'product-images', title: '产品细节图' }))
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
        sourcefile: 'visual-two-pane-workbench-harness.tsx',
      },
      bundle: true,
      write: false,
      format: 'iife',
      platform: 'browser',
      target: 'es2020',
      jsx: 'automatic',
      loader: { '.css': 'text' },
      plugins: [visualUiStub()],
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

test('browser: default two-pane workbench saves the shared draft, verified history source and restores it', async (t) => {
  if (setupError) {
    t.skip(`browser setup unavailable: ${setupError.message}`)
    return
  }
  const context = await browser.newContext({ acceptDownloads: true })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(String(error)))
  page.on('dialog', (dialog) => { void dialog.accept() })
  try {
    await page.goto(baseUrl)
    await page.waitForFunction(() => typeof window.__mountWorkbench === 'function')
    await page.evaluate(() => window.__mountWorkbench())
    await page.waitForFunction(() => document.querySelector('#probe')?.getAttribute('data-status') === 'ready', null, { timeout: 5000 })
    await page.waitForFunction(() => document.querySelector('#probe')?.getAttribute('data-results') === '1', null, { timeout: 5000 })
    assert.equal(await page.locator('#probe').getAttribute('data-save-fn'), 'function')
    assert.equal(await page.locator('#probe').getAttribute('data-restore-fn'), 'function')

    // The verified official-session image is synced into the shared draft.
    const synced = await page.evaluate(() => {
      const data = window.__workbench.draft.data
      return {
        plan: data.aiPlan || '',
        results: data.results.length,
        kind: data.results[0].kind,
        sessionId: data.results[0].sessionId,
        turn: data.results[0].turn,
        seq: data.results[0].seq,
        quotes: data.quotes.length,
      }
    })
    assert.deepEqual(synced, {
      plan: '', results: 1, kind: 'output', sessionId: 'session-verified', turn: 2, seq: 21, quotes: 0,
    })

    const plan = '手动方案：保留杯身，只改光影'
    await page.evaluate((value) => window.__workbench.onPlanChange(value), plan)
    await page.waitForFunction((value) => document.querySelector('#probe')?.getAttribute('data-plan') === value, plan)

    // Manual draft save goes through studioStorage with the visual pageId and
    // the same draft slot as the legacy workbench.
    await page.evaluate(() => window.__workbench.onSaveDraft())
    await page.waitForFunction(() => window.__workbenchCalls.draft.length >= 1, null, { timeout: 5000 })
    const draftSave = await page.evaluate(() => {
      const call = window.__workbenchCalls.draft[window.__workbenchCalls.draft.length - 1]
      return {
        pageId: call.pageId,
        projectId: call.projectId,
        draftId: call.draftId,
        title: call.title,
        summary: call.summary,
        plan: call.data.aiPlan,
        results: call.data.results.length,
        resultSession: call.data.results[0].sessionId,
      }
    })
    assert.equal(draftSave.pageId, 'product-images')
    assert.equal(draftSave.projectId, 'project-1')
    assert.equal(draftSave.draftId, 'product-images:current')
    assert.equal(draftSave.plan, plan)
    assert.equal(draftSave.results, 1)
    assert.equal(draftSave.resultSession, 'session-verified')
    assert.ok(draftSave.title.includes('手动方案'))
    assert.ok(draftSave.summary.includes('已核验图片 1 张'))

    // Manual version save writes a history entry with verified outputs and
    // the real session/turn/seq provenance.
    await page.evaluate(() => window.__workbench.onSaveVersion())
    await page.waitForFunction(() => window.__workbenchCalls.version.length >= 1, null, { timeout: 5000 })
    await page.waitForFunction(() => window.__readHistory().length === 1, null, { timeout: 5000 })
    const entry = await page.evaluate(() => {
      const saved = window.__readHistory()[0]
      return {
        pageId: saved.pageId,
        title: saved.title,
        summary: saved.summary,
        plan: saved.data.aiPlan,
        results: saved.data.results.length,
        resultKind: saved.data.results[0].kind,
        resultSession: saved.data.results[0].sessionId,
        sourceKind: saved.source.kind,
        sourceSession: saved.source.sessionId,
        sourceTurn: saved.source.turn,
        sourceSeq: saved.source.seq,
        quotes: saved.data.quotes.length,
      }
    })
    assert.equal(entry.pageId, 'product-images')
    assert.ok(entry.title.includes('手动方案'))
    assert.ok(entry.summary.includes('已核验图片 1 张'))
    assert.equal(entry.plan, plan)
    assert.equal(entry.results, 1)
    assert.equal(entry.resultKind, 'output')
    assert.equal(entry.resultSession, 'session-verified')
    assert.equal(entry.sourceKind, 'manual')
    assert.equal(entry.sourceSession, 'session-verified')
    assert.equal(entry.sourceTurn, 2)
    assert.equal(entry.sourceSeq, 21)
    assert.equal(entry.quotes, 0)
    assert.equal(await page.locator('#probe').getAttribute('data-entries'), '1')
    assert.equal(await page.locator('#probe').getAttribute('data-history-count'), '1')

    // The history restore action brings the saved plan back into the draft.
    await page.evaluate(() => {
      const saved = window.__readHistory()[0]
      window.__workbench.onPlanChange('临时改动')
      window.__workbench.historyActions.restoreEntry(saved)
    })
    await page.waitForFunction((value) => document.querySelector('#probe')?.getAttribute('data-plan') === value, plan)

    // Export wiring is present and reports the text-only manifest download.
    await page.evaluate(() => window.__workbench.onExportDraft())
    await page.waitForFunction(() => (document.querySelector('#probe')?.getAttribute('data-notice') || '').includes('已开始下载当前稿'))
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})
