/**
 * Browser interaction proof for the restored titles page: real adapter submit,
 * editable backfill, rewrite target, memory storage autosave/history, and the
 * history continue/reference actions. No DSH process, model, or real network.
 */
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import { dirname, resolve } from 'node:path'
import test, { after, before } from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import {checkSession,titleEvents} from './studio-host/title-fixture.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const CHROME_PATH = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
let server
let baseUrl
let browser
let setupError
let recoveryPoll = { running: true, polls: 0 }

const HARNESS_ENTRY = `
import React from 'react'
import { createRoot } from 'react-dom/client'
import * as Studio from './plugins/workbench-brand/src/client/studios/index.ts'
import { StudioPanel } from './plugins/workbench-brand/src/client/studio-main.tsx'

let root = null
const clone = (value) => JSON.parse(JSON.stringify(value))

window.__configureRestored = (options = {}) => {
  const pageId = options.pageId || 'titles'
  const calls = { submits: [], handoff: [], open: [], reference: [], notify: [] }
  const state = { revision: 0, draft: null, history: [], runs: Array.isArray(options.runs) ? clone(options.runs) : [] }
  window.__studioTest = { calls, state, snapshots: 0 }
  const snapshot = () => ({
    scope: { pageId, projectId: options.projectId ?? null },
    revision: state.revision,
    draft: state.draft ? clone(state.draft) : null,
    history: clone(state.history),
    runs: clone(state.runs),
    available: true,
  })
  const storage = {
    id: 'browser-memory-studio-storage',
    async snapshot() {
      window.__studioTest.snapshots += 1
      return snapshot()
    },
    async saveDraft(input) {
      if (input.expectedRevision !== undefined && input.expectedRevision !== state.revision) {
        const error = new Error('草稿已更新'); error.code = 'REQUEST_CONFLICT'; throw error
      }
      state.revision += 1
      state.draft = {
        id: input.draftId, pageId, projectId: options.projectId ?? null, title: input.title,
        ...(input.summary ? { summary: input.summary } : {}), updatedAt: Date.now(),
        revision: state.revision, data: clone(input.data), ...(input.source ? { source: clone(input.source) } : {}),
      }
      return snapshot()
    },
    async saveVersion(input) {
      state.revision += 1
      state.history.unshift({
        id: 'version-' + state.revision, pageId, projectId: options.projectId ?? null,
        title: input.title, ...(input.summary ? { summary: input.summary } : {}),
        savedAt: Date.now(), updatedAt: Date.now(), revision: state.revision,
        data: clone(input.data), ...(input.source ? { source: clone(input.source) } : {}),
      })
      return snapshot()
    },
    async deleteVersion(input) {
      state.history = state.history.filter((item) => item.id !== input.id)
      state.revision += 1
      return snapshot()
    },
    async clearHistory() {
      state.history = []
      state.revision += 1
      return snapshot()
    },
    async saveRun(input) {
      const index = state.runs.findIndex((item) => item.runId === input.run.runId)
      if (index === -1) state.runs.unshift(clone(input.run))
      else state.runs[index] = { ...state.runs[index], ...clone(input.run) }
      return snapshot()
    },
  }
  const adapter = options.noAdapter ? null : {
    id: 'browser-official-adapter',
    status: () => ({ state: options.adapterState || 'ready' }),
    async submit(input, submitOptions) {
      calls.submits.push(clone(input))
      if (options.onSubmit) await options.onSubmit(input, submitOptions, calls)
      if (options.pending) return { status: 'processing', message: '等待确认' }
      if (input.mode==='rewrite') return {status:'completed',receiptId:'run-2',sessionId:'session-2',turn:1,seq:7,items:[{text:'通勤穿搭新思路'}]}
      return clone(options.result || {
        status: 'completed', receiptId: 'run-1', sessionId: 'session-1', turn: 1, seq: 7,
        text: '1. 通勤穿搭公式\\n2. 早八省时指南\\n3. 上班族体面出门',
        items: [
          { id: 'a', text: '通勤穿搭公式' },
          { id: 'b', text: '早八省时指南' },
          { id: 'c', text: '上班族体面出门' },
          { id: 'd', text: '搭配不用愁' },
          { id: 'e', text: '衣橱里的通勤灵感' },
        ],
      })
    },
  }
  const actions = {
    notify: (message, tone) => calls.notify.push({ message, tone }),
    bringToConversation: async (handoff) => { calls.handoff.push(clone(handoff)); return true },
    openSession: (sessionId) => { calls.open.push(sessionId); return true },
    referenceResult: async (sessionId, text) => { calls.reference.push({ sessionId, text }); return 'copied' },
  }
  const props = {
    pageId,
    context: { spaceId: 'browser-space', projectId: options.projectId ?? null, execution: adapter, studioStorage: options.noStorage ? null : storage },
    actions,
  }
  if (!root) root = createRoot(document.getElementById('root'))
  root.render(React.createElement(Studio.StudioHost, props))
}

window.__unmountRestored = () => { if (root) { root.unmount(); root = null } }

window.__configureRecovery = (options = {}) => {
  const spaceId = options.spaceId || 'browser-space'
  const state = {
    revision: 0, draft: null, history: [],
    runs: clone((options.runsBySpace && options.runsBySpace[spaceId]) || options.runs || []),
  }
  const initialDraft = options.draft ? clone(options.draft) : null
  const calls = { open: [] }
  let target = null
  const snapshot = () => ({
    scope: { pageId: 'titles', projectId: null }, revision: state.revision,
    draft: initialDraft ? clone(initialDraft) : null,
    history: [], runs: clone(state.runs), available: true,
  })
  const storage = {
    id: 'browser-recovery-storage',
    async snapshot() { return snapshot() },
    async saveDraft() { return snapshot() },
    async saveVersion() { return snapshot() },
    async deleteVersion() { return snapshot() },
    async clearHistory() { return snapshot() },
    async saveRun(input) {
      const index = state.runs.findIndex((item) => item.runId === input.run.runId)
      if (index === -1) state.runs.unshift(clone(input.run))
      else state.runs[index] = { ...state.runs[index], ...clone(input.run) }
      return snapshot()
    },
  }
  const chatDock = {
    open: (value) => {
      calls.open.push(clone(value))
      if (value && typeof value.target === 'string') target = { kind: 'session', sessionId: value.target }
      return true
    },
    getSnapshot: () => ({ target, mode: 'open' }),
  }
  window.__recoveryTest = { calls, state, spaceId }
  if (!root) root = createRoot(document.getElementById('root'))
  root.render(React.createElement(StudioPanel, {
    pageId: 'titles', openWorkbench: () => {}, openConversation: () => {}, openStudio: () => {},
    spaceId, studioStorage: storage, chatDock,
  }))
}

window.__renderKnowledgePanel = (options = {}) => {
  if (!window.__knowledgeClient) {
    const calls = []
    window.__knowledgeCalls = calls
    const docs = { [options.doc.rel]: options.doc }
    window.__knowledgeClient = {
      async meta() {
        calls.push(['meta'])
        return { configured: true, initialized: true, libraryId: 'lib-cross-page', revision: 1 }
      },
      async projects() { calls.push(['projects']); return { projects: [], revision: 1 } },
      async tree() {
        calls.push(['tree'])
        return {
          initialized: true,
          children: [{
            type: 'dir', rel: '04-业务项目/通勤杯', name: '通勤杯',
            children: [{ type: 'file', rel: options.doc.rel, name: options.doc.name, kind: 'document', editable: true }],
          }],
        }
      },
      async readDocument(rel) { calls.push(['readDocument', rel]); return docs[rel] },
      async createDocument() { throw new Error('not used in this test') },
      async updateDocument() { throw new Error('not used in this test') },
    }
    const storage = {
      id: 'browser-knowledge-storage',
      async snapshot() {
        return {
          scope: { pageId: options.pageId || 'titles', projectId: null }, revision: 1,
          draft: null, history: [], runs: [], available: true,
        }
      },
      async saveDraft() { return this.snapshot() },
      async saveVersion() { return this.snapshot() },
      async deleteVersion() { return this.snapshot() },
      async clearHistory() { return this.snapshot() },
      async saveRun() { return this.snapshot() },
    }
    window.__knowledgeStorage = storage
  }
  if (!root) root = createRoot(document.getElementById('root'))
  root.render(React.createElement(StudioPanel, {
    pageId: options.pageId || 'titles',
    spaceId: options.spaceId || 'space-a',
    studioStorage: window.__knowledgeStorage,
    knowledgeClient: window.__knowledgeClient,
    openWorkbench: () => {}, openConversation: () => {}, openStudio: () => {},
    chatDock: { open: () => true, getSnapshot: () => ({ target: null, mode: 'closed' }) },
  }))
}

window.__configureGuardedPanel = (options = {}) => {
  const calls = []
  const runs = []
  window.__guardCalls = calls
  window.__guardRuns = runs
  window.__guardDocState = { changed: false }
  const originalFetch = window.fetch.bind(window)
  window.fetch = async (url, init) => {
    if (url==='/local/v1/panels/studio/skill') return {ok:true,json:async()=>({ok:true,data:options.pin})}
    if (!String(url).startsWith('/api/')) return originalFetch(url, init)
    const body = JSON.parse(init?.body || '{}')
    const method = body.method
    calls.push(method)
    const request = body.payload?.args?.request || {}
    let value = {}
    if (method === 'llm/listProviders') value = [{ id: 'dsh-opencode-go', name: 'OpenCode' }]
    else if (method === 'llm/listConfigurableProviders') value = [{ provider: 'dsh-opencode-go', displayName: 'OpenCode' }]
    else if (method === 'models/catalog') {
      value = {
        default: { provider: 'dsh-opencode-go', model: 'test-model' },
        routableProviders: ['dsh-opencode-go'],
        groups: [{ id: 'dsh-opencode-go', name: 'OpenCode', models: [{ id: 'test-model', name: 'Test Model' }] }],
      }
    } else if (method === 'session/create') value = { sessionId: 'session-guard-1' }
    else if (method === 'session/state') value = { cursor: 0, active: true, running: false, pendingInput: [] }
    else if (method === 'session/prompt') {
      window.__guardPrompt=request.content[0].text
      options.events.records[1].event.data.content=request.content
      value = { accepted: true }
    }
    else if (method === 'session/events') value=options.events
    else if (method === 'session/wait') {
      value = {
        reason: 'idle', state: { cursor: 3 },
        output: {
          truncated: false,
          records: [{
            event: {
              seq: 3, type: 'assistant/message',
              data: { message: { role: 'assistant', content: [{ type: 'text', text: '1. 合成标题甲\\n2. 合成标题乙\\n3. 合成标题丙' }] } },
            },
          }],
        },
      }
    }
    return {
      ok: true, status: 200,
      text: async () => JSON.stringify({ type: 'server-response', rpcId: body.rpcId, result: { ok: true, value } }),
    }
  }
  const rel = options.rel
  const client = {
    async meta() { return { configured: true, initialized: true, libraryId: 'lib-guard', revision: 1 } },
    async projects() { return { projects: [], revision: 1 } },
    async tree() {
      return {
        initialized: true,
        children: [{ type: 'dir', rel: '04-业务项目/通勤杯', name: '通勤杯', children: [{ type: 'file', rel, name: options.name, kind: 'document', editable: true }] }],
      }
    },
    async readDocument(target) {
      if (target !== rel) throw new Error('unexpected document')
      const changed = window.__guardDocState.changed
      return {
        rel, name: options.name,
        content: changed ? options.newContent : options.oldContent,
        hash: changed ? options.newHash : options.oldHash,
        revision: changed ? 2 : 1, editable: true, kind: 'document', libraryId: 'lib-guard',
      }
    },
  }
  const storage = {
    id: 'browser-guard-storage',
    async snapshot() {
      return { scope: { pageId: 'titles', projectId: null }, revision: 1, draft: null, history: [], runs: [], available: true }
    },
    async saveDraft() { return this.snapshot() },
    async saveVersion() { return this.snapshot() },
    async deleteVersion() { return this.snapshot() },
    async clearHistory() { return this.snapshot() },
    async saveRun(input) { runs.push(JSON.parse(JSON.stringify(input.run))); return this.snapshot() },
  }
  if (!root) root = createRoot(document.getElementById('root'))
  root.render(React.createElement(StudioPanel, {
    pageId: 'titles', spaceId: 'space-guard',
    studioStorage: storage, knowledgeClient: client,
    openWorkbench: () => {}, openConversation: () => {}, openStudio: () => {},
    chatDock: { open: () => true, getSnapshot: () => ({ target: null, mode: 'closed' }) },
  }))
}
`

before(async () => {
  try {
    if (!existsSync(CHROME_PATH)) {
      setupError = new Error(`Chrome not found at ${CHROME_PATH}`)
      return
    }
    const result = await build({
      stdin: { contents: HARNESS_ENTRY, resolveDir: repoRoot, loader: 'tsx', sourcefile: 'studio-restored-harness.tsx' },
      bundle: true, write: false, format: 'iife', platform: 'browser', target: 'es2020', jsx: 'automatic',
      loader: { '.css': 'text' }, define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'silent',
    })
    const bundleCode = result.outputFiles[0].text
    server = createServer((request, response) => {
      if (request.method === 'POST' && request.url === '/api/session/state') {
        let raw = ''
        request.on('data', (chunk) => { raw += chunk })
        request.on('end', () => {
          let rpcId = ''
          try { rpcId = JSON.parse(raw).rpcId || '' } catch { /* invalid request */ }
          recoveryPoll.polls += 1
          const value = {
            active: true, running: recoveryPoll.running, cursor: 10 + recoveryPoll.polls,
            pendingInput: Array.isArray(recoveryPoll.pendingInput) ? recoveryPoll.pendingInput : [],
          }
          response.writeHead(200, { 'content-type': 'application/json; charset=utf-8' })
          response.end(JSON.stringify({ type: 'server-response', rpcId, result: { ok: true, value } }))
        })
        return
      }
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
  try { await browser?.close() } finally { if (server) await new Promise((resolveClose) => server.close(resolveClose)) }
})

async function openPage(t) {
  if (setupError) { t.skip(`browser setup unavailable: ${setupError.message}`); return null }
  const context = await browser.newContext({ viewport: { width: 1360, height: 960 } })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(String(error)))
  await page.goto(baseUrl)
  await page.waitForFunction(() => typeof window.__configureRestored === 'function')
  return { context, page, errors }
}

test('restored titles submits once, backfills editable cards, rewrites selected item and persists history', async (t) => {
  const session = await openPage(t)
  if (!session) return
  const { context, page, errors } = session
  try {
    await page.evaluate(() => window.__configureRestored({}))
    await page.waitForSelector('[data-titles-primary]')
    await page.waitForFunction(() => document.querySelector('[data-titles-primary]')?.textContent?.includes('生成爆款标题'))
    await page.fill('textarea[aria-label="目标受众"]', '上班族')
    await page.fill('textarea[aria-label="标题主题"]', '早八通勤穿搭')
    await page.click('[data-titles-primary]')
    await page.waitForFunction(() => document.querySelectorAll('.tl-card').length === 5)

    const first = await page.evaluate(() => {
      const test = window.__studioTest
      return { calls: test.calls, state: test.state }
    })
    assert.equal(first.calls.submits.length, 1)
    const input = first.calls.submits[0]
    assert.equal(input.pageId, 'titles')
    assert.equal(input.mode, 'generate')
    assert.equal(input.form.topic, '早八通勤穿搭')
    assert.equal(input.form.params.audience, '上班族')
    assert.equal(input.platform, '小红书')
    assert.equal(input.projectId, null)
    assert.equal(first.calls.handoff.length, 0, 'primary generation must not use handoff')
    assert.equal(first.state.history.length, 1)
    assert.equal(first.state.history[0].source.sessionId, 'session-1')
    assert.equal(first.state.history[0].source.runId, 'run-1')
    assert.equal(input.actionId,'titles:generate')
    assert.equal(first.state.history[0].data.items.length, 5)
    assert.equal(first.state.draft.data.items.length, 5)
    const titles=['通勤穿搭公式', '早八省时指南', '上班族体面出门','搭配不用愁','衣橱里的通勤灵感']
    assert.deepEqual(await page.locator('.tl-card__title').allTextContents(), titles)

    page.once('dialog',d=>d.accept())
    await page.getByRole('button', { name: '改写所选标题', exact: true }).click()
    await page.waitForFunction(() => window.__studioTest.calls.submits.length === 2)
    const rewrite = await page.evaluate(() => window.__studioTest.calls.submits[1])
    assert.equal(rewrite.mode, 'rewrite')
    assert.equal(rewrite.targetText, '通勤穿搭公式')
    assert.ok(typeof rewrite.targetItemId === 'string' && rewrite.targetItemId.length > 0)
    assert.equal(rewrite.actionId,'titles:rewrite')
    assert.deepEqual(await page.locator('.tl-card__title').allTextContents(), ['通勤穿搭新思路',...titles.slice(1)])

    await page.getByRole('tab', { name: '历史', exact: true }).click()
    await page.waitForSelector('.no996-studio-history')
    assert.match(await page.textContent('.no996-studio-history'), /已连接业务存储/)
    // The history rail lists both saved versions; the reader renders only the selected one.
    assert.equal(await page.locator('.no996-studio-history [data-studio-history-entry]').count(), 2)
    assert.equal(await page.locator('.no996-studio-history article.no996-history__reader').count(), 1)
    await page.locator('.no996-studio-history article').first().getByRole('button', { name: '继续对话' }).click()
    const opened = await page.evaluate(() => window.__studioTest.calls.open)
    assert.deepEqual(opened, ['session-2'])
    assert.equal(await page.evaluate(() => window.__studioTest.calls.submits.length), 2, 'continue must not send')

    await page.locator('.no996-studio-history article').first().getByRole('button', { name: '引用结果' }).click()
    await page.waitForFunction(() => window.__studioTest.calls.reference.length === 1)
    const reference = await page.evaluate(() => window.__studioTest.calls.reference[0])
    assert.equal(reference.sessionId, 'session-2')
    assert.ok(reference.text.length > 0)
    assert.equal(await page.evaluate(() => window.__studioTest.calls.submits.length), 2, 'reference must not send')
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

test('restored titles autosaves handwritten draft with debounce and keeps pending AI output out of history', async (t) => {
  const session = await openPage(t)
  if (!session) return
  const { context, page, errors } = session
  try {
    await page.evaluate(() => { window.__unmountRestored?.(); window.__configureRestored({ pending: true }) })
    await page.waitForSelector('[data-titles-primary]')
    await page.waitForFunction(() => document.querySelector('[data-titles-primary]')?.textContent?.includes('生成爆款标题'))
    await page.fill('textarea[aria-label="目标受众"]', '宝妈')
    await page.fill('textarea[aria-label="标题主题"]', '带娃出门清单')
    await page.waitForFunction(() => window.__studioTest.state.draft?.data?.topic === '带娃出门清单', null, { timeout: 4000 })
    const saved = await page.evaluate(() => window.__studioTest.state)
    assert.equal(saved.draft.data.audience, '宝妈')
    assert.equal(saved.draft.data.items.length, 0)
    assert.equal(saved.history.length, 0)

    await page.click('[data-titles-primary]')
    await page.waitForFunction(() => window.__studioTest.calls.submits.length === 1)
    await page.waitForFunction(() => document.body.textContent?.includes('等待确认'))
    const afterPending = await page.evaluate(() => window.__studioTest.state)
    assert.equal(afterPending.history.length, 0, 'pending AI result must not be stored as completed history')
    assert.equal(await page.locator('.tl-card').count(), 0)
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

test('refreshed studio shows persisted unfinished run as a recovery hint and opens its exact session without sending', async (t) => {
  const session = await openPage(t)
  if (!session) return
  const { context, page, errors } = session
  try {
    recoveryPoll = { running: true, polls: 0 }
    await page.evaluate(() => window.__configureRecovery({
      runs: [{ runId: 'run-recover-1', status: 'running', sessionId: 'session-recover-9', message: '仍在官方会话执行中' }],
    }))
    await page.waitForSelector('[data-run-recovery]')
    const text = await page.textContent('[data-run-recovery]')
    assert.match(text, /上次业务记录：运行中/)
    assert.match(text, /刷新不会重发任务/)
    assert.match(text, /仍在官方会话执行中/)
    await page.waitForFunction(() => document.querySelector('[data-run-recovery-inspection]')?.textContent?.includes('仍在运行'))
    const afterFirst = recoveryPoll.polls
    assert.ok(afterFirst >= 1, 'one passive session/state read happened')
    for (let i = 0; i < 30 && recoveryPoll.polls <= afterFirst; i += 1) await new Promise((resolve) => setTimeout(resolve, 150))
    assert.ok(recoveryPoll.polls > afterFirst, 'while official session reports running the banner polls read-only status')
    recoveryPoll.running = false
    await page.waitForFunction(() => document.querySelector('[data-run-recovery-inspection]')?.textContent?.includes('未在运行'), null, { timeout: 7000 })
    const afterStop = recoveryPoll.polls
    await new Promise((resolve) => setTimeout(resolve, 2300))
    assert.equal(recoveryPoll.polls, afterStop, 'polling stops once the official session is no longer running')
    await page.getByRole('button', { name: '查看上次会话', exact: true }).click()
    const calls = await page.evaluate(() => window.__recoveryTest.calls)
    assert.equal(calls.open.length, 1)
    assert.equal(calls.open[0].target, 'session-recover-9')
    assert.equal(calls.open[0].presentation, 'dock')
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

test('refreshed studio points to the original session for a finished run not preserved by its own draft/history source', async (t) => {
  const session = await openPage(t)
  if (!session) return
  const { context, page, errors } = session
  try {
    await page.evaluate(() => window.__configureRecovery({
      runs: [{ runId: 'run-done-1', status: 'completed', sessionId: 'session-done-7' }],
      draft: {
        id: 'titles:current', pageId: 'titles', projectId: null, title: '先前手写稿',
        updatedAt: 1, revision: 1, data: { topic: '先前手写稿' }, source: { kind: 'manual' },
      },
    }))
    await page.waitForSelector('[data-run-recovery]')
    const text = await page.textContent('[data-run-recovery]')
    assert.match(text, /上次运行记录：已完成/)
    assert.match(text, /这次结果尚未保存为业务草稿或历史版本/)
    await page.getByRole('button', { name: '查看上次会话', exact: true }).click()
    const calls = await page.evaluate(() => window.__recoveryTest.calls)
    assert.equal(calls.open.length, 1)
    assert.equal(calls.open[0].target, 'session-done-7')
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

test('refreshed studio reports an input-required official session honestly instead of completed', async (t) => {
  const session = await openPage(t)
  if (!session) return
  const { context, page, errors } = session
  try {
    recoveryPoll = { running: false, polls: 0, pendingInput: [{ type: 'approval' }] }
    await page.evaluate(() => window.__configureRecovery({
      runs: [{ runId: 'run-wait-1', status: 'running', sessionId: 'session-wait-9', message: '等待确认' }],
    }))
    await page.waitForSelector('[data-run-recovery]')
    await page.waitForFunction(() => document.querySelector('[data-run-recovery-inspection]')?.textContent?.includes('等待你确认或补充'))
    const text = await page.locator('[data-run-recovery-inspection]').innerText()
    assert.match(text, /等待你确认或补充/)
    assert.equal(text.includes('当前未在运行'), false, 'a pending-input session must not be described as simply finished')
    await page.getByRole('button', { name: '查看上次会话', exact: true }).click()
    const calls = await page.evaluate(() => window.__recoveryTest.calls)
    assert.equal(calls.open[0].target, 'session-wait-9')
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

test('dismissing the refreshed-run recovery banner stops passive official status polling', async (t) => {
  const session = await openPage(t)
  if (!session) return
  const { context, page, errors } = session
  try {
    recoveryPoll = { running: true, polls: 0 }
    await page.evaluate(() => window.__configureRecovery({
      runs: [{ runId: 'run-dismiss-1', status: 'running', sessionId: 'session-running-5' }],
    }))
    await page.waitForSelector('[data-run-recovery]')
    await page.waitForFunction(() => document.querySelector('[data-run-recovery-inspection]')?.textContent?.includes('仍在运行'))
    await page.getByRole('button', { name: '关闭恢复提示', exact: true }).click()
    await page.waitForFunction(() => !document.querySelector('[data-run-recovery]'))
    const stoppedAt = recoveryPoll.polls
    await new Promise((resolve) => setTimeout(resolve, 2400))
    assert.equal(recoveryPoll.polls, stoppedAt, 'a dismissed recovery banner must not keep polling the official session')
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

test('switching space inside the same StudioPanel instance drops the old recovery hint and its polling, and restores only that space own run', async (t) => {
  const session = await openPage(t)
  if (!session) return
  const { context, page, errors } = session
  try {
    recoveryPoll = { running: true, polls: 0 }
    const runA = { runId: 'run-space-a-1', status: 'running', sessionId: 'session-space-a-1' }
    await page.evaluate((runsBySpace) => window.__configureRecovery({ spaceId: 'space-a', runsBySpace }), { 'space-a': [runA] })
    await page.waitForSelector('[data-run-recovery]')
    await page.waitForFunction(() => document.querySelector('[data-run-recovery-inspection]')?.textContent?.includes('仍在运行'))
    const beforeSwitch = recoveryPoll.polls
    assert.ok(beforeSwitch >= 1)

    // No unmount: the same StudioPanel and StudioRunStatusBar component types are re-rendered with another space.
    await page.evaluate(() => window.__configureRecovery({ spaceId: 'space-b', runsBySpace: {} }))
    await page.waitForFunction(() => !document.querySelector('[data-run-recovery]'))
    const pollsAtSwitch = recoveryPoll.polls
    await new Promise((resolve) => setTimeout(resolve, 2300))
    assert.equal(recoveryPoll.polls, pollsAtSwitch, 'old space polling must stop when the status bar is remounted for a new space')

    await page.evaluate((runsBySpace) => window.__configureRecovery({ spaceId: 'space-a', runsBySpace }), { 'space-a': [runA] })
    await page.waitForSelector('[data-run-recovery]')
    await page.waitForFunction(() => document.querySelector('[data-run-recovery-inspection]')?.textContent?.includes('仍在运行'))
    await page.getByRole('button', { name: '查看上次会话', exact: true }).click()
    const calls = await page.evaluate(() => window.__recoveryTest.calls)
    assert.equal(calls.open.length, 1)
    assert.equal(calls.open[0].target, 'session-space-a-1')
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

test('knowledge selection loaded on one studio page survives remount on another page in the same space and stays isolated from another space', async (t) => {
  const session = await openPage(t)
  if (!session) return
  const { context, page, errors } = session
  try {
    const rel = '04-业务项目/通勤杯/产品事实.md'
    const content = '# 产品事实\n通勤杯容量 350ml，仅合成测试资料。'
    const hash = createHash('sha256').update(content, 'utf8').digest('hex')
    const doc = { rel, name: '产品事实.md', content, hash, revision: 3, editable: true, kind: 'document', libraryId: 'lib-cross-page' }
    await page.evaluate((value) => window.__renderKnowledgePanel({ spaceId: 'space-a', pageId: 'titles', doc: value }), doc)
    await page.waitForSelector('[data-studio-knowledge-trigger]')
    assert.deepEqual(await page.evaluate(() => window.__knowledgeCalls), [])
    await page.click('[data-studio-knowledge-trigger]')
    await page.waitForSelector(`[data-studio-knowledge-doc="${rel}"]`)
    await page.selectOption(`[data-studio-knowledge-category="${rel}"]`, 'material')
    await page.check(`[data-studio-knowledge-check="${rel}"]`)
    await page.click('[data-studio-knowledge-load]')
    await page.waitForSelector('[data-studio-knowledge-loaded-count="1"]')
    const loadedCalls = await page.evaluate(() => window.__knowledgeCalls.map((call) => call[0]))
    assert.deepEqual(loadedCalls.filter((name) => name === 'readDocument'), ['readDocument'])

    if (await page.locator('[data-studio-knowledge-panel]').count() === 0) await page.click('[data-studio-knowledge-trigger]')
    await page.waitForSelector('[data-studio-knowledge-panel]')
    await page.evaluate((value) => window.__renderKnowledgePanel({ spaceId: 'space-b', pageId: 'titles', doc: value }), doc)
    await page.waitForFunction(() => document.querySelector('[data-studio-current-page="titles"]') && !document.querySelector('[data-studio-knowledge-loaded-count]'))
    assert.equal(await page.locator('[data-studio-knowledge-panel]').count(), 0, 'switching space remounts the picker closed, dropping previous-space directory/receipt UI')
    assert.equal(await page.evaluate(() => window.__knowledgeCalls.length), loadedCalls.length, 'space switch itself does not re-read either library')
    await page.evaluate((value) => window.__renderKnowledgePanel({ spaceId: 'space-b', pageId: 'xiaohongshu', doc: value }), doc)
    await page.waitForSelector('[data-studio-current-page="xiaohongshu"]')
    assert.equal(await page.locator('[data-studio-knowledge-loaded-count]').count(), 0, 'another space starts with no selected references')
    const otherSpaceText = await page.textContent('[data-studio-current-page="xiaohongshu"]')
    assert.match(otherSpaceText, /参考素材0\/0/, 'the selected material never leaks into another space')
    await page.evaluate((value) => window.__renderKnowledgePanel({ spaceId: 'space-a', pageId: 'xiaohongshu', doc: value }), doc)
    await page.waitForFunction(() => document.querySelector('[data-studio-current-page="xiaohongshu"]') && document.querySelector('[data-studio-knowledge-loaded-count="1"]'))
    const xhsText = await page.textContent('[data-studio-current-page="xiaohongshu"]')
    assert.match(xhsText, /参考素材0\/1[\s\S]*?添加参考素材/, 'the remounted page receives one selectable material reference from this space')
    assert.equal(await page.evaluate(() => window.__knowledgeCalls.length), loadedCalls.length, 'returning to the first space restores its own selection without re-reading')
    await page.evaluate((value) => window.__renderKnowledgePanel({ spaceId: 'space-a', pageId: 'titles', doc: value }), doc)
    await page.waitForSelector('[data-studio-knowledge-loaded-count="1"]')
    assert.equal(await page.evaluate(() => window.__knowledgeCalls.length), loadedCalls.length, 'same-space page switch keeps the selection without re-reading')
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

test('StudioPanel blocks a stale selected knowledge reference before any official session RPC and only submits after reload', async (t) => {
  const session = await openPage(t)
  if (!session) return
  const { context, page, errors } = session
  try {
    const rel = '04-业务项目/通勤杯/产品事实.md'
    const oldContent = '# 产品事实\n通勤杯容量 350ml（旧版）。'
    const newContent = '# 产品事实\n通勤杯容量 500ml（新版）。'
    const options = {
      rel, name: '产品事实.md', oldContent, newContent,
      pin:{...await checkSession(),model:{provider:'dsh-opencode-go',model:'test-model'}},
      events:titleEvents({content:[]},5),
      oldHash: createHash('sha256').update(oldContent, 'utf8').digest('hex'),
      newHash: createHash('sha256').update(newContent, 'utf8').digest('hex'),
    }
    await page.evaluate((value) => window.__configureGuardedPanel(value), options)
    await page.waitForSelector('[data-titles-primary]')
    await page.waitForFunction(() => document.querySelector('[data-titles-primary]')?.textContent?.includes('生成爆款标题'))
    await page.click('[data-studio-knowledge-trigger]')
    await page.waitForSelector(`[data-studio-knowledge-doc="${rel}"]`)
    await page.selectOption(`[data-studio-knowledge-category="${rel}"]`, 'product')
    await page.check(`[data-studio-knowledge-check="${rel}"]`)
    await page.click('[data-studio-knowledge-load]')
    await page.waitForSelector('[data-studio-knowledge-loaded-count="1"]')
    await page.click('[data-studio-knowledge-close]')
    await page.fill('textarea[aria-label="目标受众"]', '上班族')
    await page.fill('textarea[aria-label="标题主题"]', '通勤杯')
    await page.getByRole('button', { name: '补充创作素材与约束要求' }).click()
    await page.getByRole('combobox', { name: '产品引用' }).click()
    await page.getByRole('option', { name: /产品事实\.md/ }).click()
    const callsBefore = await page.evaluate(() => window.__guardCalls.slice())
    assert.equal(callsBefore.includes('session/create'), false, 'loading and selecting refs creates no session')
    assert.equal(callsBefore.includes('session/prompt'), false)

    // The library document changes after the explicit load: the next click must fail before the bridge.
    await page.evaluate(() => { window.__guardDocState.changed = true })
    await page.click('[data-titles-primary]')
    await page.waitForFunction(() => document.body.textContent?.includes('已变更或不可读'))
    const blockedText = await page.textContent('[data-studio-current-page="titles"]')
    assert.match(blockedText, /本次未发送模型请求/)
    const callsAfterBlocked = await page.evaluate(() => window.__guardCalls.slice())
    assert.equal(callsAfterBlocked.filter((method) => method === 'session/create').length, 0, 'stale knowledge ref must not create an official session')
    assert.equal(callsAfterBlocked.filter((method) => method === 'session/prompt').length, 0, 'stale knowledge ref must not send a prompt')
    assert.equal(await page.locator('.tl-card').count(), 0, 'blocked run must not fill fake candidates')

    // User re-selects the current version, then a normal explicit click reaches the official bridge once.
    await page.click('[data-studio-knowledge-trigger]')
    await page.waitForSelector(`[data-studio-knowledge-doc="${rel}"]`)
    if (!(await page.isChecked(`[data-studio-knowledge-check="${rel}"]`))) await page.check(`[data-studio-knowledge-check="${rel}"]`)
    await page.click('[data-studio-knowledge-load]')
    await page.waitForFunction(() => document.querySelector('[data-studio-knowledge-receipt]')?.textContent?.includes('产品事实.md'))
    await page.click('[data-studio-knowledge-close]')
    await page.click('[data-titles-primary]')
    await page.waitForFunction(() => document.querySelectorAll('.tl-card').length === 5)
    const actual=await page.evaluate(()=>window.__guardPrompt)
    assert.equal(JSON.parse(actual.split('\n')[1]).references[0].content,newContent)
    assert.ok(!actual.includes('350ml'))
    const callsAfterFresh = await page.evaluate(() => window.__guardCalls.slice())
    assert.equal(callsAfterFresh.filter((method) => method === 'session/create').length, 1)
    assert.equal(callsAfterFresh.filter((method) => method === 'session/prompt').length, 1)
    const persistedRuns = await page.evaluate(() => window.__guardRuns)
    assert.ok(persistedRuns.some((run) => run.status === 'running' && run.sessionId === 'session-guard-1'))
    const lastRun = persistedRuns[persistedRuns.length - 1]
    assert.equal(lastRun.status, 'completed')
    assert.equal(lastRun.sessionId, 'session-guard-1')
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})
