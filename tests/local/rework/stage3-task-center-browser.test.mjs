/**
 * Isolated browser proof for the read-only Task Center page: real official
 * projection + delivery store + collaboration ledger are mocked at the same
 * origin, then search, detail, delivery open and advanced-dispatch hand-off are
 * exercised in Chromium. No build artifact or host data is touched.
 */
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import test from 'node:test'
import { chromium } from 'playwright-core'
import { build } from 'esbuild'

const root = resolve('.')
const outDir = resolve('.verify/rework/task-center-browser')
const CHROME_PATH = 'C:/Program Files/Google/Chrome/Application/chrome.exe'

test('browser: Task Center loads real projection/deliveries, filters, opens detail and only requests existing dispatch', async (t) => {
  if (!existsSync(CHROME_PATH)) {
    t.skip(`Chrome not found at ${CHROME_PATH}`)
    return
  }
  rmSync(outDir, { recursive: true, force: true })
  mkdirSync(outDir, { recursive: true })
  const entry = resolve(outDir, 'entry.tsx')
  const toImport = (relative) => resolve(root, relative).replace(/\\/g, '/')
  writeFileSync(entry, `
import * as React from 'react'
import { createRoot } from 'react-dom/client'
import { TaskCenterPage } from ${JSON.stringify(toImport('plugins/workbench-brand/src/client/stage3/taskCenter/TaskCenterPage.tsx'))}
const state = window.__tcstate = { openWorkbench: 0, openedSessions: [], openedDeliveries: [] }
window.addEventListener('no996:studio-delivery-open', (event) => { state.openedDeliveries.push(event.detail) })
window.__mount = () => {
  window.__root = createRoot(document.getElementById('root'))
  window.__root.render(React.createElement(TaskCenterPage, {
    spaceId: 'space-a',
    openWorkbench: () => { state.openWorkbench += 1 },
    openConversation: () => { state.openWorkbench += 1 },
    uiWorkspace: { openSession: (id) => { state.openedSessions.push(id) } },
  }))
}
window.__unmount = () => window.__root.unmount()
`)
  const built = await build({
    entryPoints: [entry],
    bundle: true,
    write: false,
    format: 'iife',
    platform: 'browser',
    target: 'es2020',
    jsx: 'automatic',
    loader: { '.css': 'text', '.webp': 'dataurl' },
    define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [{
      name: 'stub-primitives',
      setup(builder) {
        builder.onResolve({ filter: /^@deepseek-ai\/dsh-client-ui-primitives$/ }, () => ({ path: 'primitives', namespace: 'stub' }))
        builder.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({
          loader: 'js',
          contents: [
            'const Icon = () => null',
            'export const IconCheckOutlineRegular = Icon',
            'export const IconChevronDownOutlineRegular = Icon',
            'export const IconChevronLeftOutlineRegular = Icon',
            'export const IconChevronRightOutlineRegular = Icon',
            'export const IconCloseOutlineRegular = Icon',
            'export const IconInfoOutlineRegular = Icon',
            'export const IconSearchOutlineRegular = Icon',
            'export const IconWarningOutlineRegular = Icon',
            'export const Modal = ({ children }) => children ?? null',
            'export const Tooltip = ({ children }) => children ?? null',
          ].join('\n'),
        }))
      },
    }],
    logLevel: 'silent',
  })
  const browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true, args: ['--no-sandbox'] })
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
  const errors = []
  page.on('pageerror', (error) => errors.push(error?.stack || String(error)))
  try {
    await page.route('**/*', async (route) => {
      const request = route.request()
      const url = new URL(request.url())
      if (url.href === 'http://127.0.0.1/') {
        return route.fulfill({ contentType: 'text/html; charset=utf-8', body: '<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0"><div id="root" style="height:100vh"></div></body></html>' })
      }
      if (url.origin !== 'http://127.0.0.1') return route.abort()
      if (url.pathname.startsWith('/api/')) {
        const { rpcId, method, payload } = request.postDataJSON()
        let value = null
        if (method === 'session/projections') {
          assert.equal(payload?.args?.request?.sessionId, 'root-1')
          value = {
            values: {
              agentPreset: 'no996-team-lead',
              agentTeam: {
                enabled: true,
                tasks: [
                  { id: 't-run', subject: '上新文案', status: 'in_progress', ownerId: 'm-text', revision: 2 },
                  { id: 't-wait', subject: '发布前审核', status: 'waiting', ownerId: 'm-review' },
                ],
              },
              subagentCatalog: [
                { id: 'm-text', label: '文案专员', agentPreset: 'no996-text' },
                { id: 'm-review', label: '审核员', agentPreset: 'no996-review' },
              ],
            },
          }
        }
        return route.fulfill({ json: { type: 'server-response', rpcId, result: { ok: true, value } } })
      }
      if (url.pathname === '/local/v1/studio-deliveries/state') {
        return route.fulfill({ json: { ok: true, data: { revision: 2, deliveries: [{
          id: 'd1', pageId: 'posters', pageLabel: '模板海报', title: '春季海报成品', summary: '真实交付',
          createdAt: 1000, status: 'unread', rootSessionId: 'root-1', memberId: 'm-text', memberName: '文案专员',
          taskId: 't-run', taskRevision: 2, actionId: 'a1', skillName: 's', skillVersion: '1', contentHash: 'h', seq: 1, historyId: 'hist-1',
        }] } } })
      }
      if (url.pathname === '/local/v1/collaboration/state') {
        return route.fulfill({ json: { version: 1, deliveries: [], reviews: [], events: [], summary: { deliveryCount: 0, approvedCount: 0, returnedCount: 0, openReworkCount: 0 } } })
      }
      return route.fulfill({ status: 404, body: '' })
    })
    await page.goto('http://127.0.0.1/')
    await page.evaluate(() => {
      localStorage.clear()
      localStorage.setItem('no996:team:root:space-a', 'root-1')
    })
    await page.addScriptTag({ content: built.outputFiles[0].text })
    await page.evaluate(() => window.__mount())
    await page.locator('[data-no996-task-center][data-no996-task-state="ready"]').waitFor()
    await page.locator('[data-task-row]').first().waitFor()
    assert.equal(await page.locator('[data-task-row]').count(), 2)
    assert.match(await page.locator('[data-task-stat="total"]').innerText(), /^2\b/)

    // Search narrows real rows; clearing restores them.
    await page.locator('[data-task-search]').fill('发布前')
    await page.waitForFunction(() => document.querySelectorAll('[data-task-row]').length === 1)
    assert.ok((await page.locator('[data-task-row]').innerText()).includes('发布前审核'))
    await page.locator('[data-task-search]').fill('')
    await page.waitForFunction(() => document.querySelectorAll('[data-task-row]').length === 2)

    // Detail shows real owner, department, revision and deliverable.
    await page.locator('[data-task-row]').filter({ hasText: '上新文案' }).click()
    await page.locator('[data-task-detail="official:root-1:t-run"]').waitFor()
    assert.equal(await page.locator('[data-task-owner]').innerText(), '文案专员')
    assert.equal(await page.locator('[data-task-department]').innerText(), '内容部')
    await page.locator('[data-task-open-delivery="d1"]').waitFor()
    await page.locator('[data-task-open-delivery="d1"]').click()
    assert.equal((await page.evaluate(() => window.__tcstate.openedDeliveries))[0].historyId, 'hist-1')
    await page.locator('[data-task-open-session="root-1"]').click()
    assert.deepEqual(await page.evaluate(() => window.__tcstate.openedSessions), ['root-1'])

    // Status filter through the shared custom Select (no native select).
    await page.locator('[data-task-filter-status]').click()
    await page.getByRole('option', { name: '待审阅' }).click()
    await page.waitForFunction(() => document.querySelectorAll('[data-task-row]').length === 1)
    assert.ok((await page.locator('[data-task-row]').innerText()).includes('发布前审核'))
    await page.locator('[data-task-clear-filters]').first().click()
    await page.waitForFunction(() => document.querySelectorAll('[data-task-row]').length === 2)

    // Advanced dispatch only navigates home and leaves one in-memory request; no network send happens here.
    await page.locator('[data-task-advanced-dispatch]').click()
    assert.equal(await page.evaluate(() => window.__tcstate.openWorkbench), 1)
    await page.evaluate(() => window.__unmount())
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
})
