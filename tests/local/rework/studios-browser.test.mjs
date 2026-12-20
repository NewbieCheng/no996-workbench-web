/**
 * Real-browser interaction evidence for the studio module (task 08).
 *
 * Loads an in-memory esbuild bundle of `plugins/workbench-brand/src/client/studios`
 * into headless Chrome via a local loopback page. Uses only synthetic adapters,
 * synthetic drafts, no DSH host, no model calls, no network beyond 127.0.0.1.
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
const CHROME_PATH = 'C:/Program Files/Google/Chrome/Application/chrome.exe'

let server = null
let baseUrl = ''
let browser = null
let bundleCode = ''
let setupError = null

const HARNESS_ENTRY = `
import React from 'react'
import { createRoot } from 'react-dom/client'
import * as Studio from './plugins/workbench-brand/src/client/studios/index.ts'

let root = null

/**
 * The legacy editor remains exported for its draft/execution contracts.
 * StudioHost now serves the restored Phase-1 UI, so this browser suite mounts
 * the legacy working editor directly for the pages it exercises.
 */
function LegacyHost(props) {
  if (props.pageId === 'titles') return React.createElement(Studio.TitlesStudio, props)
  if (props.pageId === 'moments') return React.createElement(Studio.MomentsStudio, props)
  return React.createElement(Studio.StudioHost, props)
}

window.__render = (props) => {
  if (!root) root = createRoot(document.getElementById('root'))
  root.render(React.createElement(LegacyHost, props))
}

window.__unmount = () => {
  if (root) {
    root.unmount()
    root = null
  }
}

window.__configure = (opts) => {
  const calls = { handoff: [], notify: [], submits: [], aborted: 0 }
  window.__calls = calls
  let adapter = null
  if (opts.adapter === 'ready') {
    adapter = {
      id: 'browser-fake-adapter',
      status: () => ({ state: 'ready' }),
      submit: (input, options) => {
        calls.submits.push({
          pageId: input.pageId,
          presetId: input.presetId,
          methodId: input.methodId,
          mode: input.mode,
          topic: input.form.topic,
          targetItemId: input.targetItemId ?? null,
          targetText: input.targetText ?? null,
          platform: input.platform,
          params: input.params,
        })
        options.signal.addEventListener('abort', () => { calls.aborted += 1 })
        const behavior = opts.submitBehavior || 'pending'
        if (behavior === 'completed') {
          return new Promise((resolveSubmit) => {
            setTimeout(() => resolveSubmit({
              status: 'completed',
              receiptId: 'r-browser',
              items: [{ text: opts.resultText || '执行返回标题' }],
            }), opts.delayMs ?? 20)
          })
        }
        if (behavior === 'failed') return Promise.reject(new Error('browser failure'))
        if (behavior === 'accepted') return Promise.resolve({ status: 'accepted', receiptId: 'r-accepted' })
        if (behavior === 'manual') {
          return new Promise((resolveSubmit) => {
            calls.resolveSubmit = resolveSubmit
          })
        }
        return new Promise(() => {})
      },
    }
  }
  const bring = opts.handoff === 'missing'
    ? undefined
    : opts.handoff === 'reject'
      ? () => Promise.reject(new Error('host said no'))
      : (handoff) => { calls.handoff.push(handoff) }
  const context = { ...(opts.context || {}) }
  if (adapter) context.execution = adapter
  if (opts.timeoutMs) context.executionTimeoutMs = opts.timeoutMs
  window.__pageId = opts.pageId || 'titles'
  window.__context = context
  window.__contextPatch = null
  window.__actions = {
    bringToConversation: bring,
    notify: (message, tone) => calls.notify.push({ message, tone }),
    onBack: () => calls.notify.push({ message: 'back', tone: 'info' }),
  }
  window.__render({ pageId: window.__pageId, context, actions: window.__actions })
}

window.__setContext = (patch) => {
  window.__context = { ...window.__context, ...patch }
  window.__render({ pageId: window.__pageId, context: window.__context, actions: window.__actions })
}

window.__setPage = (pageId) => {
  window.__pageId = pageId
  window.__render({ pageId, context: window.__context, actions: window.__actions })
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
        sourcefile: 'studio-browser-harness.tsx',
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
    bundleCode = result.outputFiles[0].text
    server = createServer((request, response) => {
      if (request.url === '/bundle.js') {
        response.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8' })
        response.end(bundleCode)
        return
      }
      if (request.url === '/') {
        response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
        response.end('<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>studio test</title></head><body><div id="root"></div><script src="/bundle.js"></script></body></html>')
        return
      }
      response.writeHead(404)
      response.end('not found')
    })
    await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen))
    const address = server.address()
    baseUrl = `http://127.0.0.1:${address.port}`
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

async function openPage(t, viewport = { width: 1280, height: 900 }) {
  if (setupError) {
    t.skip(`browser setup unavailable: ${setupError.message}`)
    return null
  }
  const context = await browser.newContext({ viewport })
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: baseUrl })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(String(error)))
  await page.goto(baseUrl)
  await page.waitForFunction(() => typeof window.__configure === 'function')
  return { context, page, errors }
}

async function configure(page, options) {
  await page.evaluate((opts) => window.__configure(opts), options)
}

const titlesContext = (spaceId, projectId = 'proj-a') => ({
  spaceId,
  projectId,
  projectName: projectId === 'proj-a' ? '春茶上新' : '另一项目',
  products: [{ id: 'p1', label: '春茶礼盒', version: 'v1' }],
  personas: [{ id: 'a1', label: '茶店老板', version: 'v2' }],
})

async function addDraft(page, text) {
  await page.fill('[data-studio-add-input]', text)
  await page.click('[data-studio-add]')
  await page.waitForFunction(() => document.querySelectorAll('[data-studio-item]').length > 0)
}

async function clickAddDraft(page, text) {
  await page.fill('[data-studio-add-input]', text)
  await page.click('[data-studio-add]')
}

test('disconnected titles: validation, editable fields, copy, drafts/versions, handoff and memory-only return', async (t) => {
  const session = await openPage(t)
  if (!session) return
  const { context, page, errors } = session
  try {
    await configure(page, {
      pageId: 'titles',
      context: titlesContext('sp-browser-a'),
      handoff: 'resolve',
    })
    await page.waitForSelector('[data-studio-page="titles"]')
    assert.ok((await page.textContent('[data-studio-connection]')).includes('未连接 AI 执行'))
    assert.equal(await page.locator('[data-studio-action="generate"]').count(), 0)

    // Empty topic blocks the explicit handoff, shows an alert and focuses the topic field.
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-studio-form-error]')
    assert.match(await page.textContent('[data-studio-form-error]'), /请先填写「主题与背景」/)
    assert.equal(await page.evaluate(() => window.__calls.handoff.length), 0)
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-studio-field')), 'topic')

    // Core editable inputs: topic, product ref + text, persona ref + text, goal, platform.
    await page.fill('[data-studio-field="topic"]', '春季新茶上市')
    await page.selectOption('[data-studio-field="product-ref"]', 'p1')
    await page.waitForSelector('[data-studio-ref="product"]')
    assert.match(await page.textContent('[data-studio-ref="product"]'), /已引用：春茶礼盒（v1）/)
    await page.click('[data-studio-clear-ref="product"]')
    assert.equal(await page.locator('[data-studio-ref="product"]').count(), 0)
    assert.equal(await page.inputValue('[data-studio-field="product-ref"]'), '')
    await page.selectOption('[data-studio-field="product-ref"]', 'p1')
    await page.fill('[data-studio-field="product-text"]', '明前采摘')
    await page.selectOption('[data-studio-field="persona-ref"]', 'a1')
    await page.waitForSelector('[data-studio-ref="persona"]')
    await page.fill('[data-studio-field="persona-text"]', '口吻克制')
    await page.selectOption('[data-studio-field="goal"]', 'click')
    await page.selectOption('[data-studio-field="platform"]', 'xiaohongshu')

    // Secondary parameters are collapsed until the disclosure is toggled.
    assert.equal(await page.getAttribute('[data-studio-disclosure]', 'aria-expanded'), 'false')
    assert.equal(await page.locator('[data-studio-params]').isVisible(), false)
    await page.click('[data-studio-disclosure]')
    assert.equal(await page.getAttribute('[data-studio-disclosure]', 'aria-expanded'), 'true')
    assert.equal(await page.locator('[data-studio-params]').isVisible(), true)
    await page.selectOption('[data-studio-param="count"]', '8')
    await page.selectOption('[data-studio-param="tone"]', 'warm')
    await page.fill('[data-studio-param="constraints"]', '不超过 20 字')

    // Empty manual draft error, add, duplicate error, edit.
    await page.click('[data-studio-add]')
    await page.waitForSelector('[data-studio-add-error]')
    assert.match(await page.textContent('[data-studio-add-error]'), /先写一条草稿内容/)
    await clickAddDraft(page, '手写标题一')
    await page.waitForSelector('[data-studio-item]')
    assert.equal(await page.locator('[data-studio-item]').count(), 1)
    assert.equal(await page.inputValue('[data-studio-add-input]'), '')
    await clickAddDraft(page, '手写标题一')
    await page.waitForSelector('[data-studio-add-error]')
    assert.match(await page.textContent('[data-studio-add-error]'), /已存在/)
    assert.equal(await page.locator('[data-studio-item]').count(), 1)
    await clickAddDraft(page, '手写标题二')
    await page.waitForFunction(() => document.querySelectorAll('[data-studio-item]').length === 2)
    await page.locator('[data-studio-item-text]').nth(0).fill('手写标题一（改）')

    // Real clipboard copy.
    await page.locator('[data-studio-copy]').nth(0).click()
    await page.waitForSelector('[data-studio-copy-feedback="ok"]')
    assert.match(await page.textContent('[data-studio-copy-feedback]'), /已复制草稿 1/)
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), '手写标题一（改）')

    // Local versions with overwrite confirmation.
    await page.click('[data-studio-save-version]')
    await page.waitForSelector('[data-studio-version]')
    assert.match(await page.textContent('[data-studio-version]'), /版本 1/)
    await page.locator('[data-studio-item-text]').nth(0).fill('版本后修改')
    await page.locator('[data-studio-restore-version]').nth(0).click()
    await page.waitForSelector('[data-studio-restore-confirm]')
    assert.equal(await page.locator('[data-studio-item-text]').nth(0).inputValue(), '版本后修改')
    await page.click('[data-studio-restore-cancel]')
    assert.equal(await page.locator('[data-studio-restore-confirm]').count(), 0)
    assert.equal(await page.locator('[data-studio-item-text]').nth(0).inputValue(), '版本后修改')
    await page.locator('[data-studio-restore-version]').nth(0).click()
    await page.waitForSelector('[data-studio-restore-confirm]')
    await page.click('[data-studio-restore-accept]')
    await page.waitForFunction(() => document.querySelectorAll('[data-studio-item-text]')[0]?.value === '手写标题一（改）')
    assert.equal(await page.locator('[data-studio-restore-confirm]').count(), 0)

    // Explicit handoff: calls the host fallback once with the draft only; no fake AI content.
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-studio-handoff-state="done"]')
    const handoffResult = await page.evaluate(() => ({
      calls: window.__calls,
    }))
    assert.equal(handoffResult.calls.handoff.length, 1)
    const handoff = handoffResult.calls.handoff[0]
    assert.equal(handoff.kind, 'no996-studio-handoff')
    assert.equal(handoff.pageId, 'titles')
    assert.equal(handoff.presetId, 'content-creation')
    assert.equal(handoff.methodId, 'titles')
    assert.equal(handoff.mode, 'generate')
    assert.equal(handoff.projectId, 'proj-a')
    assert.equal(handoff.spaceId, 'sp-browser-a')
    assert.equal(handoff.version >= 1, true)
    assert.equal(handoff.items.length, 2)
    assert.deepEqual(handoff.items.map((item) => item.text), ['手写标题一（改）', '手写标题二'])
    assert.ok(handoff.draftText.includes('主题：春季新茶上市'))
    assert.ok(handoff.draftText.includes('产品：春茶礼盒（v1）（补充：明前采摘）'))
    assert.ok(handoff.draftText.includes('人设：茶店老板（v2）（补充：口吻克制）'))
    assert.ok(handoff.draftText.includes('目标：吸引点击'))
    assert.ok(handoff.draftText.includes('目标平台：小红书'))
    assert.ok(handoff.draftText.includes('候选数量：8 条'))
    assert.ok(handoff.draftText.includes('语气：亲切'))
    assert.ok(handoff.draftText.includes('额外限制：不超过 20 字'))
    assert.ok(handoff.draftText.includes('1. 手写标题一（改）'))
    assert.ok(handoff.draftText.includes('2. 手写标题二'))
    assert.match(await page.textContent('[data-studio-handoff-state="done"]'), /不会自动发送/)
    assert.equal(await page.locator('[data-studio-origin="execution"]').count(), 0, 'disconnected handoff must not fabricate results')
    assert.equal(handoffResult.calls.notify.length > 0, true)

    // Leaving (unmount) and re-entering the same scope restores inputs and drafts from memory.
    await page.evaluate(() => window.__unmount())
    await page.waitForFunction(() => !document.querySelector('[data-studio-page]'))
    await configure(page, { pageId: 'titles', context: titlesContext('sp-browser-a'), handoff: 'resolve' })
    await page.waitForSelector('[data-studio-page="titles"]')
    assert.equal(await page.inputValue('[data-studio-field="topic"]'), '春季新茶上市')
    assert.equal(await page.locator('[data-studio-item]').count(), 2)
    assert.equal(await page.locator('[data-studio-item-text]').nth(0).inputValue(), '手写标题一（改）')
    assert.equal(await page.locator('[data-studio-handoff-state="done"]').count(), 0)

    // A full refresh drops the in-memory draft (and shows the honest empty state again).
    await page.reload()
    await page.waitForFunction(() => typeof window.__configure === 'function')
    await configure(page, { pageId: 'titles', context: titlesContext('sp-browser-a'), handoff: 'resolve' })
    await page.waitForSelector('[data-studio-page="titles"]')
    assert.equal(await page.inputValue('[data-studio-field="topic"]'), '')
    assert.equal(await page.locator('[data-studio-item]').count(), 0)
    assert.equal(await page.locator('[data-studio-empty]').count(), 1)
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

test('connected titles: duplicate-submit guard, cancel/Esc, completed append, failure, accepted, timeout, handoff errors', async (t) => {
  const session = await openPage(t)
  if (!session) return
  const { context, page, errors } = session
  try {
    // 1. Duplicate click prevention + cancel button.
    await configure(page, {
      pageId: 'titles',
      context: { spaceId: 'sp-browser-b1', projectId: 'proj-b' },
      adapter: 'ready',
      submitBehavior: 'pending',
      timeoutMs: 5000,
    })
    await page.waitForSelector('[data-studio-action="generate"]')
    await page.fill('[data-studio-field="topic"]', '重复提交测试')
    await page.evaluate(() => {
      const button = document.querySelector('[data-studio-primary]')
      button.click()
      button.click()
      button.click()
    })
    await page.waitForSelector('[data-studio-exec-state="submitting"]')
    assert.equal(await page.evaluate(() => window.__calls.submits.length), 1, 'rapid clicks must submit once')
    assert.equal(await page.locator('[data-studio-primary]').isDisabled(), true)
    assert.match(await page.textContent('[data-studio-primary]'), /提交中/)
    assert.equal(await page.locator('[data-studio-cancel]').count(), 1)
    await page.click('[data-studio-cancel]')
    await page.waitForSelector('[data-studio-exec-state="cancelled"]')
    assert.match(await page.textContent('[data-studio-exec-state="cancelled"]'), /已取消本次提交/)
    assert.equal(await page.evaluate(() => window.__calls.aborted >= 1), true)
    assert.equal(await page.inputValue('[data-studio-field="topic"]'), '重复提交测试')
    assert.equal(await page.evaluate(() => document.activeElement?.hasAttribute('data-studio-primary')), true)

    // 2. Escape cancels an in-flight submission and keeps the input.
    await configure(page, {
      pageId: 'titles',
      context: { spaceId: 'sp-browser-b2', projectId: 'proj-b' },
      adapter: 'ready',
      submitBehavior: 'pending',
      timeoutMs: 5000,
    })
    await page.waitForSelector('[data-studio-action="generate"]')
    await page.fill('[data-studio-field="topic"]', 'Esc 取消测试')
    await page.focus('[data-studio-primary]')
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-studio-exec-state="submitting"]')
    await page.keyboard.press('Escape')
    await page.waitForSelector('[data-studio-exec-state="cancelled"]')
    assert.equal(await page.evaluate(() => window.__calls.submits.length), 1)
    assert.equal(await page.evaluate(() => window.__calls.aborted >= 1), true)
    assert.equal(await page.inputValue('[data-studio-field="topic"]'), 'Esc 取消测试')

    // 3. Completed result appends without overwriting a manual draft edited while waiting.
    await configure(page, {
      pageId: 'titles',
      context: { spaceId: 'sp-browser-b3', projectId: 'proj-b' },
      adapter: 'ready',
      submitBehavior: 'completed',
      delayMs: 80,
      resultText: '执行返回标题A',
    })
    await page.waitForSelector('[data-studio-action="generate"]')
    await page.fill('[data-studio-field="topic"]', '结果追加测试')
    await addDraft(page, '手写不被覆盖')
    await page.waitForFunction(() => document.querySelectorAll('[data-studio-item]').length === 1)
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-studio-exec-state="submitting"]')
    await page.locator('[data-studio-item-text]').nth(0).fill('手写编辑中')
    await page.waitForSelector('[data-studio-exec-state="completed"]')
    assert.match(await page.textContent('[data-studio-exec-state="completed"]'), /追加 1 条/)
    assert.equal(await page.locator('[data-studio-item]').count(), 2)
    assert.equal(await page.locator('[data-studio-item-text]').nth(0).inputValue(), '手写编辑中')
    assert.equal(await page.locator('[data-studio-item-text]').nth(1).inputValue(), '执行返回标题A')
    assert.equal(await page.locator('[data-studio-origin="manual"]').count(), 1)
    assert.equal(await page.locator('[data-studio-origin="execution"]').count(), 1)
    assert.equal(await page.evaluate(() => window.__calls.submits[0].methodId), 'titles')
    assert.equal(await page.evaluate(() => window.__calls.submits[0].presetId), 'content-creation')
    assert.equal(await page.evaluate(() => window.__calls.submits[0].mode), 'generate')

    // 4. Failure keeps input, shows honest error, fabricates nothing.
    await configure(page, {
      pageId: 'titles',
      context: { spaceId: 'sp-browser-b4', projectId: 'proj-b' },
      adapter: 'ready',
      submitBehavior: 'failed',
    })
    await page.waitForSelector('[data-studio-action="generate"]')
    await page.fill('[data-studio-field="topic"]', '失败保留输入')
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-studio-exec-state="failed"]')
    assert.match(await page.textContent('[data-studio-exec-state="failed"]'), /执行失败：browser failure/)
    assert.equal(await page.inputValue('[data-studio-field="topic"]'), '失败保留输入')
    assert.equal(await page.locator('[data-studio-item]').count(), 0)

    // 5. Accepted without content stays accepted, with no fake progress or items.
    await configure(page, {
      pageId: 'titles',
      context: { spaceId: 'sp-browser-b5', projectId: 'proj-b' },
      adapter: 'ready',
      submitBehavior: 'accepted',
    })
    await page.waitForSelector('[data-studio-action="generate"]')
    await page.fill('[data-studio-field="topic"]', '仅受理测试')
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-studio-exec-state="accepted"]')
    assert.match(await page.textContent('[data-studio-exec-state="accepted"]'), /不会显示虚构进度/)
    assert.equal(await page.locator('[data-studio-item]').count(), 0)

    // 6. Timeout aborts the adapter, keeps input and shows no content.
    await configure(page, {
      pageId: 'titles',
      context: { spaceId: 'sp-browser-b6', projectId: 'proj-b' },
      adapter: 'ready',
      submitBehavior: 'pending',
      timeoutMs: 80,
    })
    await page.waitForSelector('[data-studio-action="generate"]')
    await page.fill('[data-studio-field="topic"]', '超时测试')
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-studio-exec-state="timeout"]')
    assert.match(await page.textContent('[data-studio-exec-state="timeout"]'), /执行超时/)
    assert.equal(await page.evaluate(() => window.__calls.aborted >= 1), true)
    assert.equal(await page.inputValue('[data-studio-field="topic"]'), '超时测试')
    assert.equal(await page.locator('[data-studio-item]').count(), 0)

    // 7. Handoff rejection and missing callback are both reported honestly.
    await configure(page, {
      pageId: 'titles',
      context: { spaceId: 'sp-browser-b7', projectId: 'proj-b' },
      handoff: 'reject',
    })
    await page.waitForSelector('[data-studio-primary]')
    await page.fill('[data-studio-field="topic"]', '宿主拒绝测试')
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-studio-handoff-state="error"]')
    assert.match(await page.textContent('[data-studio-handoff-state="error"]'), /交给宿主失败：host said no/)
    assert.match(await page.textContent('[data-studio-handoff-state="error"]'), /草稿已保留/)
    assert.equal(await page.inputValue('[data-studio-field="topic"]'), '宿主拒绝测试')

    await configure(page, {
      pageId: 'titles',
      context: { spaceId: 'sp-browser-b8', projectId: 'proj-b' },
      handoff: 'missing',
    })
    await page.waitForSelector('[data-studio-primary]')
    await page.fill('[data-studio-field="topic"]', '缺少回调测试')
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-studio-handoff-state="error"]')
    assert.match(await page.textContent('[data-studio-handoff-state="error"]'), /宿主未提供「带到 AI 对话」入口/)
    assert.match(await page.textContent('[data-studio-handoff-state="error"]'), /草稿已保留/)

    // 8. Switching project cancels/ignores the old request; late results never leak.
    await configure(page, {
      pageId: 'titles',
      context: { spaceId: 'sp-browser-b9', projectId: 'proj-a', projectName: '春茶上新' },
      adapter: 'ready',
      submitBehavior: 'manual',
    })
    await page.waitForSelector('[data-studio-action="generate"]')
    await page.fill('[data-studio-field="topic"]', 'A 项目的主题')
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-studio-exec-state="submitting"]')
    const oldSubmits = await page.evaluate(() => window.__calls.submits.length)
    assert.equal(oldSubmits, 1)
    await page.evaluate(() => window.__setContext({ projectId: 'proj-b', projectName: '另一项目' }))
    await page.waitForFunction(() => document.querySelector('[data-studio-field="topic"]')?.value === '')
    assert.equal(await page.evaluate(() => window.__calls.aborted >= 1), true, 'leaving a project aborts its in-flight request')
    await page.evaluate(() => {
      window.__calls.resolveSubmit?.({ status: 'completed', items: [{ text: 'A 项目晚到结果' }] })
    })
    await page.waitForTimeout(120)
    assert.equal(await page.locator('[data-studio-item]').count(), 0, 'late result must not land in project B')
    assert.equal(await page.evaluate(() => document.body.innerText.includes('A 项目晚到结果')), false)
    // Returning to project A restores only its own input, with no carried pending state.
    await page.evaluate(() => window.__setContext({ projectId: 'proj-a', projectName: '春茶上新' }))
    await page.waitForFunction(() => document.querySelector('[data-studio-field="topic"]')?.value === 'A 项目的主题')
    assert.equal(await page.locator('[data-studio-item]').count(), 0)
    assert.equal(await page.locator('[data-studio-exec-state="submitting"]').count(), 0)
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

test('moments: rewrite selection only, comparison before replace, dismiss, stale late result and cancel', async (t) => {
  const session = await openPage(t)
  if (!session) return
  const { context, page, errors } = session
  try {
    // 1. Disconnected rewrite only prepares a handoff for the selected item.
    await configure(page, {
      pageId: 'moments',
      context: { spaceId: 'sp-browser-c1', projectId: 'proj-c' },
      handoff: 'resolve',
    })
    await page.waitForSelector('[data-studio-page="moments"]')
    assert.ok((await page.textContent('[data-studio-connection]')).includes('未连接 AI 执行'))
    await page.fill('[data-studio-field="topic"]', '今天想说什么主题')
    await addDraft(page, '第一条朋友圈原文')
    await page.waitForFunction(() => document.querySelectorAll('[data-studio-item]').length === 1)
    await clickAddDraft(page, '第二条草稿不应外传')
    await page.waitForFunction(() => document.querySelectorAll('[data-studio-item]').length === 2)
    await page.locator('[data-studio-rewrite-start]').nth(0).click()
    await page.waitForSelector('[data-studio-rewrite-handoff]')
    const handoffPanel = await page.textContent('[data-studio-rewrite-handoff]')
    assert.match(handoffPanel, /未连接 AI 执行/)
    assert.match(handoffPanel, /只/)
    assert.match(handoffPanel, /不包含其它草稿/)
    await page.click('[data-studio-rewrite-handoff-go]')
    await page.waitForSelector('[data-studio-workspace-handoff="done"]')
    const handoffCalls = await page.evaluate(() => window.__calls.handoff)
    assert.equal(handoffCalls.length, 1)
    assert.equal(handoffCalls[0].mode, 'rewrite')
    assert.equal(handoffCalls[0].pageId, 'moments')
    assert.equal(handoffCalls[0].presetId, 'content-creation')
    assert.equal(handoffCalls[0].methodId, 'moments')
    assert.equal(handoffCalls[0].items.length, 1)
    assert.equal(handoffCalls[0].items[0].text, '第一条朋友圈原文')
    assert.ok(handoffCalls[0].targetItemId)
    assert.equal(handoffCalls[0].draftText.includes('第一条朋友圈原文'), true)
    assert.equal(handoffCalls[0].draftText.includes('第二条草稿不应外传'), false)
    assert.equal(await page.locator('[data-studio-item-text]').nth(0).inputValue(), '第一条朋友圈原文')
    assert.equal(await page.locator('[data-studio-item-text]').nth(1).inputValue(), '第二条草稿不应外传')
    assert.equal(await page.locator('[data-studio-rewrite-handoff]').count(), 0)

    // 2. Connected rewrite shows a comparison; only explicit replace changes the selected item.
    await configure(page, {
      pageId: 'moments',
      context: { spaceId: 'sp-browser-c2', projectId: 'proj-c' },
      adapter: 'ready',
      submitBehavior: 'completed',
      delayMs: 30,
      resultText: '更自然的朋友圈版本',
    })
    await page.waitForSelector('[data-studio-page="moments"]')
    await page.fill('[data-studio-field="topic"]', '改写对照主题')
    await addDraft(page, '原始朋友圈A')
    await page.waitForFunction(() => document.querySelectorAll('[data-studio-item]').length === 1)
    await clickAddDraft(page, '原始朋友圈B')
    await page.waitForFunction(() => document.querySelectorAll('[data-studio-item]').length === 2)
    await page.locator('[data-studio-rewrite-start]').nth(1).click()
    await page.waitForSelector('[data-studio-rewrite-proposal]')
    const rewriteSubmit = await page.evaluate(() => window.__calls.submits[0])
    assert.equal(rewriteSubmit.mode, 'rewrite')
    assert.equal(rewriteSubmit.methodId, 'moments')
    assert.equal(rewriteSubmit.presetId, 'content-creation')
    assert.equal(rewriteSubmit.targetText, '原始朋友圈B')
    assert.ok(rewriteSubmit.targetItemId)
    // Proposal shows original vs suggestion without changing either draft yet.
    assert.match(await page.textContent('[data-studio-rewrite-original]'), /原始朋友圈B/)
    assert.match(await page.textContent('[data-studio-rewrite-suggestion]'), /更自然的朋友圈版本/)
    assert.equal(await page.locator('[data-studio-item-text]').nth(1).inputValue(), '原始朋友圈B')
    assert.equal(await page.locator('[data-studio-item-text]').nth(0).inputValue(), '原始朋友圈A')
    await page.click('[data-studio-rewrite-accept]')
    await page.waitForFunction(() => document.querySelectorAll('[data-studio-item-text]')[1]?.value === '更自然的朋友圈版本')
    assert.equal(await page.locator('[data-studio-rewrite-proposal]').count(), 0)
    assert.equal(await page.locator('[data-studio-item-text]').nth(0).inputValue(), '原始朋友圈A')
    assert.match(await page.textContent('[data-studio-notice]'), /已用建议替换这一条草稿/)

    // 3. Dismiss keeps the original text.
    await configure(page, {
      pageId: 'moments',
      context: { spaceId: 'sp-browser-c3', projectId: 'proj-c' },
      adapter: 'ready',
      submitBehavior: 'completed',
      delayMs: 20,
      resultText: '另一次建议',
    })
    await page.waitForSelector('[data-studio-page="moments"]')
    await page.fill('[data-studio-field="topic"]', '保留原稿主题')
    await addDraft(page, '保留原稿测试')
    await page.locator('[data-studio-rewrite-start]').nth(0).click()
    await page.waitForSelector('[data-studio-rewrite-proposal]')
    await page.click('[data-studio-rewrite-dismiss]')
    await page.waitForSelector('[data-studio-notice]')
    assert.match(await page.textContent('[data-studio-notice]'), /已保留原稿/)
    assert.equal(await page.locator('[data-studio-item-text]').nth(0).inputValue(), '保留原稿测试')
    assert.equal(await page.locator('[data-studio-rewrite-proposal]').count(), 0)

    // 4. Editing the selected draft while rewrite is pending discards the late suggestion.
    await configure(page, {
      pageId: 'moments',
      context: { spaceId: 'sp-browser-c4', projectId: 'proj-c' },
      adapter: 'ready',
      submitBehavior: 'completed',
      delayMs: 120,
      resultText: '晚到改写建议',
    })
    await page.waitForSelector('[data-studio-page="moments"]')
    await page.fill('[data-studio-field="topic"]', '晚到建议主题')
    await addDraft(page, '先写的内容')
    await page.locator('[data-studio-rewrite-start]').nth(0).click()
    await page.waitForSelector('[data-studio-rewrite-pending]')
    await page.locator('[data-studio-item-text]').nth(0).fill('用户中途改了内容')
    await page.waitForSelector('[data-studio-rewrite-state="stale"]')
    assert.match(await page.textContent('[data-studio-rewrite-state="stale"]'), /已被修改/)
    assert.equal(await page.locator('[data-studio-rewrite-proposal]').count(), 0)
    assert.equal(await page.locator('[data-studio-item-text]').nth(0).inputValue(), '用户中途改了内容')

    // 5. Cancel rewrite aborts the adapter and preserves the original.
    await configure(page, {
      pageId: 'moments',
      context: { spaceId: 'sp-browser-c5', projectId: 'proj-c' },
      adapter: 'ready',
      submitBehavior: 'pending',
    })
    await page.waitForSelector('[data-studio-page="moments"]')
    await page.fill('[data-studio-field="topic"]', '取消改写主题')
    await addDraft(page, '取消改写测试')
    await page.locator('[data-studio-rewrite-start]').nth(0).click()
    await page.waitForSelector('[data-studio-rewrite-pending]')
    await page.click('[data-studio-rewrite-cancel]')
    await page.waitForFunction(() => !document.querySelector('[data-studio-rewrite-pending]'))
    await page.waitForSelector('[data-studio-exec-state="cancelled"]')
    assert.equal(await page.evaluate(() => window.__calls.aborted >= 1), true)
    assert.equal(await page.locator('[data-studio-item-text]').nth(0).inputValue(), '取消改写测试')
    assert.equal(await page.locator('[data-studio-rewrite-proposal]').count(), 0)
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

test('narrow layout, theme contrast, reduced motion, style lifecycle and unmount cleanup', async (t) => {
  const session = await openPage(t, { width: 390, height: 844 })
  if (!session) return
  const { context, page, errors } = session
  try {
    await configure(page, {
      pageId: 'titles',
      context: titlesContext('sp-browser-d1'),
      handoff: 'resolve',
    })
    await page.waitForSelector('[data-studio-page="titles"]')
    await page.fill('[data-studio-field="topic"]', '一个很长很长的主题，用来验证窄屏下不会横向溢出，也不会挡住主操作按钮，长文本会自动换行而不是撑破布局。')

    // Exactly one plugin-owned stylesheet node.
    assert.equal(await page.locator('style[data-no996-studios]').count(), 1)

    // No horizontal overflow at 390px and the primary action stays inside the viewport.
    const narrowMetrics = await page.evaluate(() => {
      const root = document.documentElement
      const primary = document.querySelector('[data-studio-primary]').getBoundingClientRect()
      const boxes = Array.from(document.querySelectorAll('.no996-studio button, .no996-studio input, .no996-studio textarea, .no996-studio select'))
        .map((element) => element.getBoundingClientRect())
      return {
        scrollWidth: root.scrollWidth,
        clientWidth: root.clientWidth,
        innerWidth: window.innerWidth,
        primaryRight: primary.right,
        primaryLeft: primary.left,
        maxRight: Math.max(...boxes.map((box) => box.right)),
        visible: primary.width > 0 && primary.height >= 32,
      }
    })
    assert.ok(narrowMetrics.scrollWidth <= narrowMetrics.clientWidth + 1, `narrow overflow: ${JSON.stringify(narrowMetrics)}`)
    assert.ok(narrowMetrics.maxRight <= narrowMetrics.innerWidth + 1, `control overflows viewport: ${JSON.stringify(narrowMetrics)}`)
    assert.equal(narrowMetrics.primaryRight <= narrowMetrics.innerWidth + 1, true)
    assert.equal(narrowMetrics.primaryLeft >= 0, true)
    assert.equal(narrowMetrics.visible, true)

    // Light/dark contrast for card text >= 4.5:1 and the surface actually changes.
    const contrast = await page.evaluate(() => {
      const rgb = (value) => value.match(/[\d.]+/g).slice(0, 3).map(Number)
      const luminance = (value) => {
        const [r, g, b] = rgb(value).map((channel) => {
          const s = channel / 255
          return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
        })
        return 0.2126 * r + 0.7152 * g + 0.0722 * b
      }
      const ratio = (foreground, background) => {
        const a = luminance(foreground)
        const b = luminance(background)
        return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
      }
      const card = getComputedStyle(document.querySelector('.no996-studio__card'))
      const title = getComputedStyle(document.querySelector('.no996-studio__title'))
      const state = getComputedStyle(document.querySelector('[data-studio-exec-state]'))
      const read = () => ({
        cardBg: card.backgroundColor,
        cardText: card.color,
        titleColor: title.color,
        stateColor: state.color,
        stateBg: state.backgroundColor,
      })
      const light = read()
      document.body.setAttribute('data-ds-dark-theme', '')
      const dark = read()
      return {
        light,
        dark,
        lightCardContrast: ratio(light.cardText, light.cardBg),
        darkCardContrast: ratio(dark.cardText, dark.cardBg),
        lightStateContrast: ratio(light.stateColor, light.stateBg),
        darkStateContrast: ratio(dark.stateColor, dark.stateBg),
      }
    })
    assert.notEqual(contrast.light.cardBg, contrast.dark.cardBg)
    assert.ok(contrast.lightCardContrast >= 4.5, `light contrast ${contrast.lightCardContrast}`)
    assert.ok(contrast.darkCardContrast >= 4.5, `dark contrast ${contrast.darkCardContrast}`)
    assert.ok(contrast.lightStateContrast >= 4.5, `light state contrast ${contrast.lightStateContrast}`)
    assert.ok(contrast.darkStateContrast >= 4.5, `dark state contrast ${contrast.darkStateContrast}`)
    await page.evaluate(() => document.body.removeAttribute('data-ds-dark-theme'))

    // Reduced motion disables spinner animation/transition.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await configure(page, {
      pageId: 'titles',
      context: { spaceId: 'sp-browser-d2', projectId: 'proj-d' },
      adapter: 'ready',
      submitBehavior: 'pending',
      timeoutMs: 5000,
    })
    await page.waitForSelector('[data-studio-primary]')
    await page.fill('[data-studio-field="topic"]', '减少动效测试')
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-studio-exec-state="submitting"]')
    const motion = await page.evaluate(() => {
      const spinner = document.querySelector('.no996-studio__spinner')
      const button = document.querySelector('[data-studio-primary]')
      return {
        animationName: spinner ? getComputedStyle(spinner).animationName : 'none',
        spinnerDuration: spinner ? getComputedStyle(spinner).animationDuration : '0s',
        buttonTransition: getComputedStyle(button).transitionDuration,
      }
    })
    assert.equal(motion.animationName, 'none')
    assert.equal(parseFloat(motion.spinnerDuration) < 0.01, true, `spinner duration ${motion.spinnerDuration}`)
    assert.equal(parseFloat(motion.buttonTransition.split(',')[0]) < 0.01, true, `button transition ${motion.buttonTransition}`)

    // Unmount aborts the in-flight adapter call, removes the style node and keeps the draft in memory.
    const beforeUnmount = await page.evaluate(() => ({ aborted: window.__calls.aborted, submits: window.__calls.submits.length }))
    assert.equal(beforeUnmount.submits, 1)
    assert.equal(beforeUnmount.aborted, 0)
    await page.evaluate(() => window.__unmount())
    await page.waitForFunction(() => !document.querySelector('style[data-no996-studios]'))
    assert.equal(await page.locator('.no996-studio').count(), 0)
    assert.equal(await page.evaluate(() => window.__calls.aborted), 1)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await configure(page, {
      pageId: 'titles',
      context: { spaceId: 'sp-browser-d2', projectId: 'proj-d' },
      handoff: 'resolve',
    })
    await page.waitForSelector('[data-studio-page="titles"]')
    assert.equal(await page.inputValue('[data-studio-field="topic"]'), '减少动效测试')
    assert.equal(await page.locator('[data-studio-exec-state="submitting"]').count(), 0)
    assert.equal(await page.locator('[data-studio-exec-state="disconnected"]').count(), 1)
    assert.equal(await page.locator('style[data-no996-studios]').count(), 1)
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})
