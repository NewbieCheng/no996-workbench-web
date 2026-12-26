/**
 * Studio background -> Stage3Home dispatchContext regression evidence.
 *
 * Pure tests exercise the mapping helpers. The browser test bundles the real
 * client entry (`apply`), captures the real `main` slot registration, renders
 * the registered WorkbenchHome wrapper with synthetic RPC/panels, and proves
 * that panel navigation and board events only prefill background context:
 * nothing is sent until the user confirms in the dispatch dialog.
 */
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import test, { after, before } from 'node:test'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { buildStudioBatchTemplate } from '../../../shared/studio-batch-templates.ts'
import {
  EMPTY_STUDIO_DISPATCH_MEMORY,
  applyStudioPanelChange,
  parseBoardDispatchSource,
  rememberBoardDispatchSource,
  studioDispatchContextFromMemory,
  studioPageIdFromPanelId,
  studioPanelIdForPage,
} from '../../../plugins/workbench-brand/src/client/stage3/dispatchContext.ts'

const CHROME_PATH = 'C:/Program Files/Google/Chrome/Application/chrome.exe'

/* -------------------------------------------------------------------------- */
/* Pure mapping tests                                                          */
/* -------------------------------------------------------------------------- */

test('panel ids and board events map to canonical Studio page background only', () => {
  assert.equal(studioPageIdFromPanelId('no996.studio.titles'), 'titles')
  assert.equal(studioPageIdFromPanelId('no996.studio.product-position'), 'product-hub')
  assert.equal(studioPageIdFromPanelId('no996.studio.template-posters'), 'posters')
  assert.equal(studioPageIdFromPanelId('no996.workbench'), null)
  assert.equal(studioPageIdFromPanelId('no996.studio.unknown-page'), null)
  assert.equal(studioPageIdFromPanelId(null), null)
  assert.equal(studioPanelIdForPage('product-position'), 'no996.studio.product-hub')
  assert.equal(studioPanelIdForPage('template-posters'), 'no996.studio.posters')
  assert.equal(studioPanelIdForPage('unknown-page'), null)
  assert.equal(studioPanelIdForPage(null), null)

  // No Studio context -> null, never a fabricated page/project/role.
  assert.equal(studioDispatchContextFromMemory(EMPTY_STUDIO_DISPATCH_MEMORY), null)
  assert.equal(studioDispatchContextFromMemory(null), null)
  assert.equal(applyStudioPanelChange(EMPTY_STUDIO_DISPATCH_MEMORY, 'no996.workbench'), EMPTY_STUDIO_DISPATCH_MEMORY)
  assert.equal(applyStudioPanelChange(EMPTY_STUDIO_DISPATCH_MEMORY, null), EMPTY_STUDIO_DISPATCH_MEMORY)

  // Direct layout navigation to an active Studio panel remembers only that page.
  const titlesMemory = applyStudioPanelChange(EMPTY_STUDIO_DISPATCH_MEMORY, 'no996.studio.titles')
  assert.equal(titlesMemory.pageId, 'titles')
  const titlesContext = studioDispatchContextFromMemory(titlesMemory)
  assert.deepEqual(titlesContext, { pageId: 'titles', pageLabel: '爆款标题', references: [] })
  assert.ok(!('project' in titlesContext) && !('action' in titlesContext))
  assert.ok(!('roleId' in titlesContext) && !('templateId' in titlesContext))

  // Board event detail: legacy aliases normalize, blanks are ignored, unknown pages rejected.
  assert.deepEqual(
    parseBoardDispatchSource({ pageId: 'product-position', roleId: ' product-planning ', templateId: ' ecommerce-launch ', source: 'node', ignored: 'x' }),
    { pageId: 'product-hub', roleId: 'product-planning', templateId: 'ecommerce-launch', source: 'node' },
  )
  assert.equal(parseBoardDispatchSource({ pageId: 'template-posters' })?.pageId, 'posters')
  assert.equal(parseBoardDispatchSource({ pageId: 'nope' }), null)
  assert.equal(parseBoardDispatchSource(null), null)
  assert.deepEqual(
    parseBoardDispatchSource({ pageId: 'titles', roleId: '   ', templateId: 42, source: 'weird' }),
    { pageId: 'titles' },
  )

  // Event remembers source BEFORE openStudio selects the panel; same-page panel
  // change keeps those fields.
  let memory = rememberBoardDispatchSource(titlesMemory, {
    pageId: 'product-position', roleId: 'product-planning', templateId: 'ecommerce-launch', source: 'node',
  })
  assert.equal(memory.pageId, 'product-hub')
  memory = applyStudioPanelChange(memory, 'no996.studio.product-hub')
  assert.equal(memory.pageId, 'product-hub')
  assert.deepEqual(studioDispatchContextFromMemory(memory), {
    pageId: 'product-hub',
    pageLabel: '产品中心',
    templateId: 'ecommerce-launch',
    roleId: 'product-planning',
    references: [],
  })

  // Switching to a different Studio page clears stale role/template/source.
  const postersMemory = applyStudioPanelChange(memory, 'no996.studio.posters')
  assert.equal(postersMemory.pageId, 'posters')
  assert.equal(postersMemory.board, undefined)
  assert.deepEqual(studioDispatchContextFromMemory(postersMemory), {
    pageId: 'posters',
    pageLabel: '模板海报',
    references: [],
  })
  // Returning to the old page without a new board event must not revive its source.
  const backToPosition = applyStudioPanelChange(postersMemory, 'no996.studio.product-hub')
  assert.equal(backToPosition.pageId, 'product-hub')
  assert.equal(backToPosition.board, undefined)
  assert.deepEqual(studioDispatchContextFromMemory(backToPosition), {
    pageId: 'product-hub',
    pageLabel: '产品中心',
    references: [],
  })

  // Non-Studio panels retain the current/last Studio page (including its same-page source).
  assert.equal(applyStudioPanelChange(memory, 'no996.workbench'), memory)
  assert.equal(applyStudioPanelChange(memory, 'no996.agents'), memory)

  // A new board event for another page replaces page and source; nothing stale leaks.
  const otherEvent = rememberBoardDispatchSource(memory, {
    pageId: 'template-posters', roleId: 'poster-design', source: 'detail',
  })
  assert.equal(otherEvent.pageId, 'posters')
  assert.deepEqual(studioDispatchContextFromMemory(otherEvent), {
    pageId: 'posters',
    pageLabel: '模板海报',
    roleId: 'poster-design',
    references: [],
  })
  // Invalid events do not mutate remembered context.
  assert.equal(rememberBoardDispatchSource(memory, { pageId: 'missing-page', roleId: 'x' }), memory)
  assert.equal(rememberBoardDispatchSource(memory, null), memory)
})

/* -------------------------------------------------------------------------- */
/* Real client entry browser integration                                       */
/* -------------------------------------------------------------------------- */

let browser
let bundleCode
let setupError

const HARNESS_ENTRY = `
import * as React from 'react'
import { createRoot } from 'react-dom/client'
import { apply } from './plugins/workbench-brand/src/client/index.tsx'

window.__runBrandApply = () => {
  const registrations = []
  const disposers = []
  let activePanelId = 'no996.workbench'
  const panelListeners = new Set()
  const panelInfo = {
    getSnapshot: () => ({ activePanelId }),
    subscribe: (listener) => {
      panelListeners.add(listener)
      return () => { panelListeners.delete(listener) }
    },
  }
  const layout = {
    panelInfo,
    selectPanel: (id) => {
      activePanelId = id
      for (const listener of [...panelListeners]) listener()
    },
  }
  const slots = {
    inject: (name, callback) => {
      const value = callback()
      const list = []
      if (value && typeof value !== 'string' && typeof value[Symbol.iterator] === 'function') {
        for (const item of value) if (typeof item === 'function') list.push(item)
      } else if (typeof value === 'function') {
        list.push(value)
      }
      return () => { for (const dispose of list.reverse()) { try { dispose() } catch {} } }
    },
    register: (options, component) => {
      registrations.push({ options, component })
      return () => {}
    },
  }
  const services = {}
  const ctx = {
    effect: (fn) => {
      const dispose = fn()
      if (typeof dispose === 'function') disposers.push(dispose)
      return () => {}
    },
    get: (name) => services[name],
    theme: { overrideTokens: () => () => {} },
    layout,
    slots,
  }
  apply(ctx)
  window.__brandDispatchTest = {
    registrations,
    layout,
    panelInfo,
    getRegistration: (name, key) => registrations.find(item => item.options.name === name && (key === undefined || item.options.key === key)),
    unmount: () => {
      for (const dispose of disposers.reverse()) { try { dispose() } catch {} }
    },
  }
}

window.__mountRegisteredWorkbench = () => {
  const registration = window.__brandDispatchTest.getRegistration('main', 'no996.workbench')
  if (!registration) throw new Error('missing main workbench registration')
  const injected = registration.options.inject()
  window.__workbenchInjectProps = injected
  const root = createRoot(document.getElementById('home'))
  window.__workbenchRoot = root
  root.render(React.createElement(registration.component, injected))
}
`

before(async () => {
  try {
    if (!existsSync(CHROME_PATH)) {
      setupError = new Error('Chrome not found at ' + CHROME_PATH)
      return
    }
    const result = await build({
      stdin: { contents: HARNESS_ENTRY, resolveDir: process.cwd(), loader: 'tsx', sourcefile: 'studio-dispatch-context-harness.tsx' },
      bundle: true, write: false, format: 'iife', platform: 'browser', target: 'es2020', jsx: 'automatic',
      loader: { '.css': 'text', '.webp': 'dataurl', '.png': 'dataurl', '.svg': 'dataurl' },
      define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'silent',
      plugins: [{
        name: 'stub-dsh-dockkit',
        setup(build) {
          build.onResolve({ filter: /^@deepseek-ai\/dsh-client-ui-dockkit\/client$/ }, () => ({ path: 'dockkit', namespace: 'stub-dockkit' }))
          build.onLoad({ filter: /.*/, namespace: 'stub-dockkit' }, () => ({
            loader: 'js',
            contents: [
              'export const FLOAT_MIN_SIZE = { width: 220, height: 140 }',
              'export function resizedRect(rect, dx, dy, min) {',
              '  return { ...rect, width: Math.max(min.width, rect.width + dx), height: Math.max(min.height, rect.height + dy) }',
              '}',
            ].join('\n'),
          }))
        },
      }],
    })
    bundleCode = result.outputFiles[0].text
    browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true, args: ['--no-sandbox', '--enable-unsafe-swiftshader'] })
  } catch (error) {
    setupError = error
  }
})

after(async () => {
  await browser?.close()
})

async function openBrandPage(t) {
  if (setupError) {
    t.skip(`browser harness unavailable: ${setupError.message}`)
    return null
  }
  const context = await browser.newContext({ viewport: { width: 1360, height: 940 } })
  const page = await context.newPage()
  const state = {
    batchCalls: [],
    rpcCalls: [],
    errors: [],
    projection: { agentPreset: 'no996-team-lead', enabled: true, tasks: [], members: [] },
  }
  page.on('pageerror', error => state.errors.push(error?.stack || String(error)))
  await page.route('**/*', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    if (url.href === 'http://127.0.0.1/') {
      return route.fulfill({
        contentType: 'text/html; charset=utf-8',
        body: '<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0"><style></style><main id="home" style="height:100vh;container:no996-stage / inline-size"></main></body></html>',
      })
    }
    if (url.origin !== 'http://127.0.0.1') return route.abort()
    if (url.pathname === '/local/v1/space/context') {
      return route.fulfill({ json: { ok: true, spaceId: 'space-1', label: '测试空间', controlOrigin: 'http://127.0.0.1' } })
    }
    if (url.pathname === '/local/v1/stage3/batch/preview' || url.pathname === '/local/v1/stage3/batch/confirm') {
      const body = request.postDataJSON()
      state.batchCalls.push({ method: request.method(), path: url.pathname, body })
      const data = url.pathname.endsWith('/preview')
        ? { valid: true, planDigest: 'a'.repeat(64), issues: [] }
        : {
            status: 'accepted', rootSessionId: body.leadSessionId,
            planDigest: body.planDigest, clientMutationId: body.clientMutationId,
            rows: [{ rowId: 'creator', actionId: 'copy:generate', memberId: 'child-creator', taskId: 'task-1' }],
          }
      return route.fulfill({ json: { ok: true, data } })
    }
    if (url.pathname.startsWith('/api/')) {
      const { rpcId, method, payload } = request.postDataJSON()
      const args = payload?.args ?? {}
      state.rpcCalls.push({ method, args })
      let value = null
      if (method === 'session/projections') {
        value = {
          values: {
            agentPreset: state.projection.agentPreset,
            agentTeam: { enabled: state.projection.enabled, tasks: state.projection.tasks },
            subagentCatalog: state.projection.members,
          },
        }
      } else if (method === 'session/create') {
        value = { sessionId: 'lead-id', agentPreset: args.request?.agentPreset }
      } else if (method === 'agentTeams/setEnabled') {
        value = true
      }
      return route.fulfill({ json: { type: 'server-response', rpcId, result: { ok: true, value } } })
    }
    return route.abort()
  })
  await page.goto('http://127.0.0.1/')
  await page.evaluate(() => {
    localStorage.clear()
    for (const pin of ['no996:team:root:host', 'no996:team:root:space-1']) {
      localStorage.setItem(pin, 'lead-id')
      localStorage.setItem(pin + ':default', 'quick')
    }
  })
  await page.addScriptTag({ content: bundleCode })
  const bundleReady = await page.evaluate(() => typeof window.__runBrandApply)
  if (bundleReady !== 'function') throw new Error('brand bundle failed to load: ' + state.errors.join(' | '))
  await page.evaluate(() => {
    window.__runBrandApply()
    window.__mountRegisteredWorkbench()
  })
  await page.locator('[data-stage3-team-state="ready"]').waitFor()
  await page.locator('[data-stage3-more-trigger]').waitFor()
  return { context, page, state }
}

async function openDispatchDialog(page) {
  await page.locator('[data-stage3-more-trigger]').click()
  await page.locator('[data-stage3-dispatch-open="more"]').click()
  await page.locator('[data-stage3-dispatch-dialog]').waitFor()
}

async function closeDispatchDialog(page) {
  await page.getByRole('button', { name: '关闭派工确认' }).click()
  await page.locator('[data-stage3-dispatch-dialog]').waitFor({ state: 'detached' })
}

test('real client apply() feeds current/last Studio page and board source into Stage3Home dispatchContext', async (t) => {
  const session = await openBrandPage(t)
  if (!session) return
  const { context, page, state } = session
  try {
    // Real main slot registration uses our wrapper and exposes inject functions.
    const wiring = await page.evaluate(() => {
      const test = window.__brandDispatchTest
      const registration = test.getRegistration('main', 'no996.workbench')
      const injected = window.__workbenchInjectProps
      return {
        registered: Boolean(registration),
        componentName: registration?.component?.name ?? '',
        isDefaultWorkbench: registration?.component?.name === 'WorkbenchHome',
        hasGetter: typeof injected?.getStudioDispatchContext === 'function',
        hasSubscribe: typeof injected?.subscribeStudioDispatchContext === 'function',
        initialContext: typeof injected?.getStudioDispatchContext === 'function' ? injected.getStudioDispatchContext() : 'missing',
      }
    })
    assert.equal(wiring.registered, true)
    assert.equal(wiring.isDefaultWorkbench, false, 'main slot must use the dispatch-context wrapper')
    assert.equal(wiring.hasGetter, true)
    assert.equal(wiring.hasSubscribe, true)
    assert.equal(wiring.initialContext, null, 'no Studio context initially yields null')

    // 1. No Studio context: dialog opens with empty page/project and no fabricated role.
    await openDispatchDialog(page)
    assert.equal(state.batchCalls.length, 0)
    assert.equal(await page.locator('[data-stage3-dispatch-project]').inputValue(), '')
    assert.equal(await page.locator('[data-stage3-dispatch-page]').inputValue(), '')
    assert.equal(await page.locator('[data-stage3-dispatch-action]').inputValue(), '')
    const emptyPreview = await page.locator('[data-stage3-dispatch-preview]').innerText()
    assert.match(emptyPreview, /- 页面：未指定/)
    assert.match(emptyPreview, /- 项目：未指定/)
    assert.ok(!emptyPreview.includes('模板参考'))
    assert.ok(!emptyPreview.includes('岗位参考'))
    await closeDispatchDialog(page)

    // 2. Direct layout navigation to a Studio panel is captured by the subscription.
    await page.evaluate(() => { window.__brandDispatchTest.layout.selectPanel('no996.studio.titles') })
    await page.evaluate(() => { window.__brandDispatchTest.layout.selectPanel('no996.workbench') })
    await openDispatchDialog(page)
    assert.equal(await page.locator('[data-stage3-dispatch-page]').inputValue(), '爆款标题')
    const titlesPreview = await page.locator('[data-stage3-dispatch-preview]').innerText()
    assert.match(titlesPreview, /- 页面：爆款标题/)
    assert.match(titlesPreview, /- 页面标识：titles/)
    assert.ok(!titlesPreview.includes('模板参考'))
    assert.ok(!titlesPreview.includes('岗位参考'))
    assert.equal(state.batchCalls.length, 0)
    await closeDispatchDialog(page)

    // 3. Board event with old alias + role/template/source: canonicalized, remembered before
    //    openStudio selects the panel, and source survives returning to the workbench.
    const boardEvent = await page.evaluate(() => {
      const event = new CustomEvent('no996:open-business-page', {
        cancelable: true,
        detail: { pageId: 'product-position', roleId: 'product-planning', templateId: 'ecommerce-launch', source: 'node' },
      })
      const dispatchResult = window.dispatchEvent(event)
      return {
        dispatchResult,
        defaultPrevented: event.defaultPrevented,
        activePanelId: window.__brandDispatchTest.panelInfo.getSnapshot().activePanelId,
      }
    })
    assert.equal(boardEvent.activePanelId, 'no996.studio.product-hub')
    assert.equal(boardEvent.defaultPrevented, true, 'existing Studio navigation still prevents unhandled event default')
    await page.evaluate(() => { window.__brandDispatchTest.layout.selectPanel('no996.workbench') })
    await openDispatchDialog(page)
    assert.equal(await page.locator('[data-stage3-dispatch-page]').inputValue(), '产品中心')
    assert.equal(await page.locator('[data-stage3-dispatch-project]').inputValue(), '')
    assert.equal(await page.locator('[data-stage3-dispatch-action]').inputValue(), '')
    const positionPreview = await page.locator('[data-stage3-dispatch-preview]').innerText()
    assert.match(positionPreview, /- 页面：产品中心/)
    assert.match(positionPreview, /- 页面标识：product-hub/)
    assert.match(positionPreview, /- 模板参考：ecommerce-launch（仅作背景，不改变收件人）/)
    assert.match(positionPreview, /- 岗位参考：product-planning（仅作背景参考，不改变收件人；收件人始终是团队主管）/)
    assert.match(positionPreview, /将发给：团队主管|收件人：团队主管/)
    assert.equal(state.batchCalls.length, 0, 'background context alone never sends')

    // Only explicit confirmation sends the exact compiled background to the bound lead.
    await page.locator('[data-stage3-dispatch-instruction]').fill('为通勤杯写 3 条标题')
    const instruction = await page.locator('[data-stage3-dispatch-preview]').textContent()
    assert.match(instruction, /- 页面：产品中心/)
    assert.match(instruction, /- 模板参考：ecommerce-launch/)
    assert.match(instruction, /- 岗位参考：product-planning/)
    assert.match(instruction, /为通勤杯写 3 条标题/)
    assert.equal(state.batchCalls.length, 0)
    await page.locator('[data-stage3-dispatch-confirm]').click()
    await page.locator('[data-stage3-dispatch-dialog]').waitFor({ state: 'detached' })
    await page.locator('.no996-s3__toast').filter({ hasText: '已受理 1 项任务' }).waitFor()
    const rows = buildStudioBatchTemplate('quick', { topic: instruction, draftText: instruction })
    const clientMutationId = state.batchCalls[1]?.body.clientMutationId
    assert.match(clientMutationId, /\S/)
    assert.deepEqual(state.batchCalls, [
      { method: 'POST', path: '/local/v1/stage3/batch/preview', body: { rows, leadSessionId: 'lead-id' } },
      { method: 'POST', path: '/local/v1/stage3/batch/confirm', body: { rows, leadSessionId: 'lead-id', planDigest: 'a'.repeat(64), clientMutationId } },
    ])

    // 4. Direct navigation to another Studio page clears the old page's role/template.
    await page.evaluate(() => {
      window.__brandDispatchTest.layout.selectPanel('no996.studio.posters')
      window.__brandDispatchTest.layout.selectPanel('no996.workbench')
    })
    await openDispatchDialog(page)
    assert.equal(await page.locator('[data-stage3-dispatch-page]').inputValue(), '模板海报')
    const postersPreview = await page.locator('[data-stage3-dispatch-preview]').innerText()
    assert.match(postersPreview, /- 页面：模板海报/)
    assert.match(postersPreview, /- 页面标识：posters/)
    assert.ok(!postersPreview.includes('模板参考'), 'stale templateId from another page must not be carried')
    assert.ok(!postersPreview.includes('岗位参考'), 'stale roleId from another page must not be carried')
    assert.ok(!postersPreview.includes('ecommerce-launch'))
    assert.ok(!postersPreview.includes('product-planning'))
    await closeDispatchDialog(page)

    // 5. Old alias board event through the real listener maps canonical and updates role source.
    const aliasEvent = await page.evaluate(() => {
      const event = new CustomEvent('no996:open-business-page', {
        cancelable: true,
        detail: { pageId: 'template-posters', roleId: 'poster-design', source: 'detail' },
      })
      const dispatchResult = window.dispatchEvent(event)
      return {
        dispatchResult,
        defaultPrevented: event.defaultPrevented,
        activePanelId: window.__brandDispatchTest.panelInfo.getSnapshot().activePanelId,
      }
    })
    assert.equal(aliasEvent.activePanelId, 'no996.studio.posters')
    assert.equal(aliasEvent.defaultPrevented, true)
    await page.evaluate(() => { window.__brandDispatchTest.layout.selectPanel('no996.workbench') })
    await openDispatchDialog(page)
    assert.equal(await page.locator('[data-stage3-dispatch-page]').inputValue(), '模板海报')
    const aliasPreview = await page.locator('[data-stage3-dispatch-preview]').innerText()
    assert.match(aliasPreview, /- 岗位参考：poster-design/)
    assert.ok(!aliasPreview.includes('templateId') && !aliasPreview.includes('模板参考'))
    assert.equal(state.batchCalls.length, 2, 'navigation does not repeat the confirmed batch')
    assert.deepEqual(state.errors, [])
  } finally {
    await context.close()
  }
})
