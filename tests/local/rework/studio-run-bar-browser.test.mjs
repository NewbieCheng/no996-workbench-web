/**
 * Browser evidence for the R1 in-page run status bar.
 *
 * Mounts the real StudioRunStatusBar with a synthetic bridge snapshot; no DSH
 * host, model, network or storage is involved. Verifies the current step,
 * elapsed time, existing data hooks, and the expandable "过程" step list.
 */
import assert from 'node:assert/strict'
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

let server = null
let baseUrl = ''
let browser = null
let setupError = null

const HARNESS_ENTRY = `
import React from 'react'
import { createRoot } from 'react-dom/client'
import { StudioRunStatusBar } from './plugins/workbench-brand/src/client/studios/StudioRunStatusBar.tsx'
import studiosCss from './plugins/workbench-brand/src/client/studios/studios.css'

let root = null
const listeners = new Set()
const calls = { openProcess: [], openSession: [], cancelActive: 0 }
const base = Date.now()
let snapshot = {
  pageId: 'titles',
  phase: 'running',
  label: '爆款标题',
  presetLabel: '文本创作',
  estimatedRange: '约 10–60 秒',
  startedAt: base - 5300,
  finishedAt: null,
  sessionId: 'session-run-bar',
  runId: 'run-bar-1',
  requestId: 'run-bar-1',
  message: '官方仍在处理，继续等待回复…',
  steps: [
    { id: 'check-model', message: '正在检查当前空间的模型连接…', phase: 'running', at: base - 5300, source: 'bridge' },
    { id: 'submit-prompt', message: '正在提交「爆款标题」任务…', phase: 'running', at: base - 3000, source: 'bridge' },
    { id: 'event:seq:9', message: '正在调用工具：codex_image_generate', phase: 'running', at: base - 900, source: 'session/wait', seq: 9 },
  ],
  context: {
    schema: 'no996.studio.context.v1',
    workId: 'space-run-bar:unbound:titles:draft',
    action: { label: '生成标题' },
    execution: { skillName: 'no996-studio-viral-titles', skillVersion: '1.0.0' },
    summary: '人设：店长阿青 · 资料 1 份 · 记忆关 · 未绑定项目',
    rejected: [{ kind: 'product', id: 'old-product', label: '旧产品', reason: '此动作不使用该类上下文' }],
  },
}
const bridge = {
  adapter: { id: 'fake-run-bar', status: () => ({ state: 'ready' }), submit: async () => ({ status: 'failed' }) },
  getSnapshot: () => snapshot,
  subscribe: (listener) => { listeners.add(listener); return () => listeners.delete(listener) },
  openProcess: (presentation) => calls.openProcess.push(presentation),
  openSession: (sessionId, label) => { calls.openSession.push([sessionId, label]); return true },
  inspectSession: async () => ({ reachable: true, running: true, active: true, cursor: 1, waitingInput: false, message: '' }),
  cancelActive: () => { calls.cancelActive += 1 },
  resetSession: () => {},
}
window.__runBarCalls = calls
window.__mountRunBar = () => {
  const style = document.createElement('style')
  style.textContent = studiosCss
  document.head.appendChild(style)
  if (root) { root.unmount(); root = null }
  root = createRoot(document.getElementById('root'))
  root.render(React.createElement(StudioRunStatusBar, { bridge, pageId: 'titles' }))
}
window.__emitRun = (patch) => {
  snapshot = { ...snapshot, ...patch, steps: patch.steps ?? snapshot.steps }
  for (const listener of listeners) listener()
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
        sourcefile: 'studio-run-bar-harness.tsx',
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

test('browser: run bar shows current step, elapsed time and an expandable real step list', async (t) => {
  if (setupError) {
    t.skip(`browser setup unavailable: ${setupError.message}`)
    return
  }
  const context = await browser.newContext({ viewport: { width: 1200, height: 800 } })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(String(error)))
  try {
    await page.goto(baseUrl)
    await page.waitForFunction(() => typeof window.__mountRunBar === 'function')
    await page.evaluate(() => window.__mountRunBar())
    await page.waitForSelector('[data-no996-run-bar]')

    const bar = page.locator('[data-no996-run-bar]')
    assert.equal(await bar.getAttribute('data-run-phase'), 'running')
    assert.match(await page.locator('.no996-runBar__text').innerText(), /官方仍在处理，继续等待回复/)
    const meta = await page.locator('.no996-runBar__meta').innerText()
    assert.match(meta, /\d{2}:\d{2}/, 'elapsed time is displayed')
    assert.match(meta, /参考 约 10–60 秒/)
    const contextLine = page.locator('[data-no996-run-context]')
    assert.equal(await contextLine.getAttribute('data-run-work-id'), 'space-run-bar:unbound:titles:draft')
    assert.match(await contextLine.innerText(), /本次上下文：人设：店长阿青 · 资料 1 份 · 记忆关 · 未绑定项目/)
    assert.match(await contextLine.innerText(), /已排除 1 项/)

    const toggle = page.locator('[data-no996-run-steps-toggle]')
    assert.match(await toggle.innerText(), /过程 · 3/)
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false')
    assert.equal(await page.locator('[data-no996-run-steps]').count(), 0, 'step list starts collapsed')

    await toggle.click()
    await page.waitForSelector('[data-no996-run-steps]')
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true')
    const rows = page.locator('[data-run-step]')
    assert.equal(await rows.count(), 3)
    assert.deepEqual(await rows.evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-run-step-id'))), [
      'check-model', 'submit-prompt', 'event:seq:9',
    ])
    const third = rows.nth(2)
    assert.equal(await third.getAttribute('data-run-step-seq'), '9')
    assert.equal(await third.getAttribute('data-run-step-source'), 'session/wait')
    assert.match(await rows.nth(0).innerText(), /页面执行桥/)
    assert.match(await third.innerText(), /正在调用工具：codex_image_generate/)
    assert.match(await third.innerText(), /官方等待/)

    await toggle.click()
    await page.waitForFunction(() => !document.querySelector('[data-no996-run-steps]'))
    await toggle.click()
    await page.waitForSelector('[data-no996-run-steps]')

    await page.evaluate((base) => {
      window.__emitRun({
        message: '已收到结果，正在核对…',
        steps: [
          { id: 'check-model', message: '正在检查当前空间的模型连接…', phase: 'running', at: base - 5300, source: 'bridge' },
          { id: 'submit-prompt', message: '正在提交「爆款标题」任务…', phase: 'running', at: base - 3000, source: 'bridge' },
          { id: 'event:seq:9', message: '正在调用工具：codex_image_generate', phase: 'running', at: base - 900, source: 'session/wait', seq: 9 },
          { id: 'reading-events', message: '已收到结果，正在核对…', phase: 'running', at: base - 100, source: 'session/events' },
        ],
      })
    }, Date.now())
    await page.waitForFunction(() => document.querySelector('.no996-runBar__text')?.textContent?.includes('已收到结果，正在核对'))
    assert.equal(await rows.count(), 4, 'subscription updates an expanded step list')
    assert.match(await toggle.innerText(), /过程 · 4/)
    assert.equal(await page.locator('[data-no996-run-steps]').count(), 1, 'the list remains expanded after a snapshot update')

    await page.evaluate((base) => {
      window.__emitRun({
        phase: 'completed',
        finishedAt: base,
        message: '校验通过，结果已回填',
        steps: [
          { id: 'check-model', message: '正在检查当前空间的模型连接…', phase: 'running', at: base - 5300, source: 'bridge' },
          { id: 'submit-prompt', message: '正在提交「爆款标题」任务…', phase: 'running', at: base - 3000, source: 'bridge' },
          { id: 'event:seq:9', message: '正在调用工具：codex_image_generate', phase: 'running', at: base - 900, source: 'session/wait', seq: 9 },
          { id: 'reading-events', message: '已收到结果，正在核对…', phase: 'running', at: base - 100, source: 'session/events' },
          { id: 'verified', message: '校验通过，结果已回填', phase: 'completed', at: base, source: 'verify' },
        ],
      })
    }, Date.now())
    await page.waitForFunction(() => document.querySelector('[data-no996-run-bar]')?.getAttribute('data-run-phase') === 'completed')
    assert.match(await page.locator('.no996-runBar__text').innerText(), /校验通过，结果已回填/)
    assert.equal(await rows.count(), 5)
    assert.equal(await page.locator('[aria-label="取消执行"]').count(), 0, 'completed runs cannot be cancelled')
    assert.equal(await page.evaluate(() => window.__runBarCalls.openProcess.length), 0, 'a run never auto-opens the dock')
    await page.locator('.no996-runBar__btn', { hasText: 'AI 对话' }).click()
    assert.deepEqual(await page.evaluate(() => window.__runBarCalls.openProcess), ['dock'])
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})
