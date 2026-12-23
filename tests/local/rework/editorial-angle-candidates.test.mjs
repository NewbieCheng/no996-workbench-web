/**
 * Dedicated A3 contract for the shared editorial angle-candidate panel.
 *
 * Covers the shared pure rules, SSR markup for both page variants, callback
 * semantics, source wiring and a loopback browser pass over the two real
 * pages. No model, DSH process or external network is involved.
 */
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import test, { after, before } from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const require = createRequire(resolve(repoRoot, 'package.json'))
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const read = (relative) => readFileSync(resolve(repoRoot, relative), 'utf8')

const RESTORED_DIR = 'plugins/workbench-brand/src/client/studios/restored'
const SHARED_DIR = `${RESTORED_DIR}/shared/editorial`

async function loadSharedModule(entry) {
  const result = await build({
    entryPoints: [resolve(repoRoot, `${SHARED_DIR}/${entry}`)],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    target: 'node20',
    jsx: 'automatic',
    external: ['react', 'react/jsx-runtime'],
    logLevel: 'silent',
  })
  const module = { exports: {} }
  new Function('require', 'module', 'exports', result.outputFiles[0].text)(require, module, module.exports)
  return module.exports
}

const rules = await loadSharedModule('angle-candidates.ts')
const sharedPanel = await loadSharedModule('angle-candidates.tsx')

const VARIANTS = [
  {
    variant: 'wechat',
    pageId: 'wechat-article',
    file: 'wechat-article.tsx',
    classes: {
      panel: 'wx-subpanel',
      list: 'wx-candidateList',
      item: 'wx-candidate',
      textarea: 'ssc-textarea',
      actions: 'wx-candidateActions',
      button: 'ssc-btn ssc-btn--secondary ssc-btn--compact',
      add: 'ssc-text-btn',
      stale: 'ssc-action-hint',
      hint: 'ssc-hint',
    },
    adoptLabel: '采用为文章主题',
    hint: '采用只填入文章主题（标题为空时一并填入标题），不会清空或改写正文。',
    notice: '已把所选切入点填入文章主题；正文及其他已填内容保持原样。',
    counter: '2/3',
  },
  {
    variant: 'xiaohongshu',
    pageId: 'xiaohongshu',
    file: 'xiaohongshu.tsx',
    classes: {
      panel: 'xhs-subpanel',
      list: 'xhs-subpanel__list',
      item: 'xhs-subpanel__item',
      textarea: 'xhs-textarea',
      actions: 'xhs-subpanel__actions',
      button: 'xhs-btn xhs-btn--secondary xhs-btn--compact',
      add: 'xhs-text-btn',
      stale: 'xhs-hint xhs-hint--warn',
      hint: 'xhs-hint',
    },
    adoptLabel: '采用为笔记主题',
    hint: '采用只填入笔记主题（标题为空时一并填入标题），不会清空或改写正文。',
    notice: '已把所选切入点填入笔记主题；正文及其他已填内容保持原样。',
    counter: '切入点候选（2/3）',
  },
]

const noopHandlers = {
  onEdit: () => {},
  onAdd: () => {},
  onRemove: () => {},
  onAdopt: () => {},
}

function renderPanel(variant, overrides = {}) {
  return renderToStaticMarkup(
    React.createElement(sharedPanel.AngleCandidates, {
      variant,
      candidates: ['甲', '乙'],
      stale: false,
      ...noopHandlers,
      ...overrides,
    }),
  )
}

/* ------------------------------ pure rules ------------------------------ */

test('shared rules hide zero candidates, cap at 3, keep stale rules and preserve callback payloads', () => {
  assert.equal(rules.ANGLE_CANDIDATE_LIMIT, 3)
  assert.equal(rules.ANGLE_CANDIDATE_MAX_LENGTH, 800)
  assert.equal(rules.ANGLE_CANDIDATE_STALE_MESSAGE, '上游内容已变化，当前切入点候选可能已过期，可重新策划。')

  assert.equal(rules.hasAngleCandidates([]), false)
  assert.equal(rules.hasAngleCandidates(['甲']), true)

  assert.equal(rules.canAddAngleCandidate([]), true)
  assert.equal(rules.canAddAngleCandidate(['甲', '乙']), true)
  assert.equal(rules.canAddAngleCandidate(['甲', '乙', '丙']), false)
  assert.equal(rules.canAddAngleCandidate(['甲', '乙'], 2), false, 'optional limit is honored')
  assert.deepEqual(rules.appendAngleCandidate(['甲']), ['甲', ''])
  assert.equal(rules.appendAngleCandidate(['甲', '乙', '丙']), null, 'full list must skip the draft write')
  assert.equal(rules.appendAngleCandidate(['甲', '乙'], 2), null)

  const edited = rules.editAngleCandidateAt(['甲', '乙'], 1, ` ${'字'.repeat(805)}`)
  assert.equal(edited[0], '甲')
  assert.equal(edited[1].length, 800)
  assert.equal(edited[1], ` ${'字'.repeat(799)}`)
  assert.equal(rules.editAngleCandidateAt(['甲'], 5, 'x')[0], '甲')

  assert.deepEqual(rules.removeAngleCandidateAt(['甲', '乙', '丙'], 1), ['甲', '丙'])
  assert.deepEqual(rules.removeAngleCandidateAt(['甲'], 0), [])

  assert.equal(rules.adoptableAngleCandidate(['  ', '  新角度  '], 1), '新角度')
  assert.equal(rules.adoptableAngleCandidate(['  '], 0), null)
  assert.equal(rules.adoptableAngleCandidate([], 0), null)
  assert.equal(rules.angleCandidateTopic('字'.repeat(1005)).length, 1000)

  assert.equal(rules.isAngleCandidatesStale([], '旧指纹', '新指纹'), false, 'empty candidates never show stale')
  assert.equal(rules.isAngleCandidatesStale(['甲'], '同一指纹', '同一指纹'), false)
  assert.equal(rules.isAngleCandidatesStale(['甲'], '旧指纹', '新指纹'), true)
})

/* --------------------------------- SSR ---------------------------------- */

test('SSR hides 0 candidates, shows the 3-item cap, stale notice and each page own DOM classes and copy', () => {
  for (const spec of VARIANTS) {
    assert.equal(renderPanel(spec.variant, { candidates: [] }), '', `${spec.variant}: 0 candidates must render nothing`)
    assert.equal(
      renderPanel(spec.variant, { candidates: [], stale: true }),
      '',
      `${spec.variant}: stale flag alone must not reveal the empty panel`,
    )

    const html = renderPanel(spec.variant)
    assert.ok(html.includes(`class="${spec.classes.panel}"`), `${spec.variant}: panel class`)
    assert.ok(html.includes(`class="${spec.classes.list}"`), `${spec.variant}: list class`)
    assert.ok(html.includes(`class="${spec.classes.item}"`), `${spec.variant}: item class`)
    assert.ok(html.includes(`class="${spec.classes.textarea}"`), `${spec.variant}: plain textarea class`)
    assert.ok(html.includes(spec.classes.actions), `${spec.variant}: action row class`)
    assert.ok(html.includes(`class="${spec.classes.button}"`), `${spec.variant}: action button class`)
    assert.ok(html.includes(`class="${spec.classes.add}"`), `${spec.variant}: add button class`)
    assert.ok(html.includes(`class="${spec.classes.hint}"`), `${spec.variant}: hint class`)
    assert.ok(html.includes('data-studio-field="angleCandidates"'))
    assert.ok(html.includes('data-studio-count="angles"'))
    assert.equal(html.split('data-studio-count="angles">')[1]?.split('<')[0], spec.counter)
    assert.ok(html.includes(`${spec.adoptLabel}`), `${spec.variant}: adopt copy`)
    assert.ok(html.includes(spec.hint), `${spec.variant}: adoption hint`)
    assert.ok(html.includes('添加候选'))
    assert.equal((html.match(/<textarea/g) ?? []).length, 2)
    assert.ok(html.includes('data-studio-field="angle-candidate-1"'))
    assert.ok(html.includes('data-studio-field="angle-candidate-2"'))
    assert.ok(html.includes('maxLength="800"'))
    assert.ok(html.includes('rows="2"'))
    assert.ok(html.includes('aria-label="切入点候选 1"'))
    assert.ok(html.includes('placeholder="切入点候选 2"'))
    assert.ok(html.includes('>甲</textarea>'))
    assert.equal(html.includes('contenteditable'), false, 'candidates stay plain textareas')
    assert.equal(html.includes('data-stale="true"'), false, 'fresh candidates show no stale prompt')
    assert.equal(html.includes(rules.ANGLE_CANDIDATE_STALE_MESSAGE), false)
    assert.ok(html.includes('aria-label="删除切入点候选 2"'))
  }
})

test('SSR caps the add action at 3 and renders page-specific stale notices', () => {
  for (const spec of VARIANTS) {
    const full = renderPanel(spec.variant, { candidates: ['甲', '乙', '丙'], stale: true })
    assert.equal((full.match(/<textarea/g) ?? []).length, 3)
    assert.ok(full.includes('3/3'))
    assert.equal(full.includes('添加候选'), false, `${spec.variant}: 3 candidates hide the add action`)
    assert.ok(full.includes('role="status"'))
    assert.ok(full.includes('data-stale="true"'))
    assert.ok(full.includes(`class="${spec.classes.stale}"`), `${spec.variant}: stale prompt class`)
    assert.ok(full.includes(rules.ANGLE_CANDIDATE_STALE_MESSAGE))

    const customLimit = renderPanel(spec.variant, { candidates: ['甲', '乙'], limit: 2, stale: false })
    assert.ok(customLimit.includes('2/2'), `${spec.variant}: optional limit drives the counter`)
    assert.equal(customLimit.includes('添加候选'), false, `${spec.variant}: optional limit hides the add action`)

    const blank = renderPanel(spec.variant, { candidates: ['  '], stale: false })
    assert.match(blank, /<button[^>]*data-studio-action="adopt-angle"[^>]*disabled=""/)
    const filled = renderPanel(spec.variant, { candidates: ['甲'], stale: false })
    assert.doesNotMatch(filled, /<button[^>]*data-studio-action="adopt-angle"[^>]*disabled=""/)
  }
})

/* ------------------------- controlled callbacks ------------------------- */

const FRAGMENT = React.Fragment

function expand(node, out = []) {
  if (node === null || node === undefined || typeof node === 'boolean') return out
  if (Array.isArray(node)) {
    for (const child of node) expand(child, out)
    return out
  }
  if (typeof node !== 'object') return out
  if (node.type === FRAGMENT) {
    expand(node.props?.children, out)
    return out
  }
  if (typeof node.type === 'function') {
    expand(node.type(node.props), out)
    return out
  }
  out.push(node)
  expand(node.props?.children, out)
  return out
}

test('shared controlled component forwards edit/add/remove/adopt callbacks for both variants', () => {
  for (const spec of VARIANTS) {
    const calls = { edits: [], adds: 0, removes: [], adopts: [] }
    const makeProps = (overrides = {}) => ({
      variant: spec.variant,
      candidates: ['甲', '乙'],
      stale: false,
      onEdit: (index, value) => calls.edits.push([index, value]),
      onAdd: () => { calls.adds += 1 },
      onRemove: (index) => calls.removes.push(index),
      onAdopt: (index) => calls.adopts.push(index),
      ...overrides,
    })

    const nodes = expand(sharedPanel.AngleCandidates(makeProps()))
    const textareas = nodes.filter((node) => node.type === 'textarea')
    assert.equal(textareas.length, 2, `${spec.variant}: two controlled textareas`)
    assert.equal(textareas[0].props.value, '甲')
    assert.equal(textareas[1].props.value, '乙')
    assert.equal(textareas[0].props.maxLength, 800)
    textareas[1].props.onChange({ target: { value: '编辑后的第二项' } })
    assert.deepEqual(calls.edits, [[1, '编辑后的第二项']])

    const addButtons = nodes.filter((node) => node.type === 'button' && node.props.children === '添加候选')
    assert.equal(addButtons.length, 1, `${spec.variant}: add button while below the limit`)
    addButtons[0].props.onClick()
    assert.equal(calls.adds, 1)

    const fullNodes = expand(sharedPanel.AngleCandidates(makeProps({ candidates: ['甲', '乙', '丙'] })))
    assert.equal(
      fullNodes.filter((node) => node.type === 'button' && node.props.children === '添加候选').length,
      0,
      `${spec.variant}: no add button at 3`,
    )

    const adoptButtons = nodes.filter((node) => node.type === 'button' && node.props['data-studio-action'] === 'adopt-angle')
    assert.equal(adoptButtons.length, 2)
    assert.equal(adoptButtons[0].props.children, spec.adoptLabel)
    assert.equal(adoptButtons[0].props.disabled, false)
    adoptButtons[0].props.onClick()
    adoptButtons[1].props.onClick()
    assert.deepEqual(calls.adopts, [0, 1])

    const blankNodes = expand(sharedPanel.AngleCandidates(makeProps({ candidates: ['   '] })))
    const blankAdopt = blankNodes.find((node) => node.type === 'button' && node.props['data-studio-action'] === 'adopt-angle')
    assert.equal(blankAdopt.props.disabled, true, `${spec.variant}: blank candidate cannot be adopted`)

    const deleteButton = nodes.find((node) => node.type === 'button' && node.props['aria-label'] === '删除切入点候选 2')
    assert.ok(deleteButton, `${spec.variant}: accessible delete button`)
    assert.equal(deleteButton.props.children, '删除')
    deleteButton.props.onClick()
    assert.deepEqual(calls.removes, [1])

    assert.equal(sharedPanel.AngleCandidates(makeProps({ candidates: [] })), null)
  }
})

/* ---------------------------- source wiring ----------------------------- */

test('both editorial pages delegate the candidate panel and rules to shared/editorial', () => {
  for (const spec of VARIANTS) {
    const source = read(`${RESTORED_DIR}/${spec.file}`)
    assert.ok(source.includes("from './shared/editorial/angle-candidates.tsx'"), `${spec.file}: shared panel import`)
    assert.ok(source.includes("from './shared/editorial/angle-candidates.ts'"), `${spec.file}: shared rules import`)
    assert.match(source, new RegExp(`<AngleCandidates\\s+variant="${spec.variant}"`), `${spec.file}: shared panel usage`)
    for (const helper of [
      'ANGLE_CANDIDATE_LIMIT',
      'ANGLE_CANDIDATE_MAX_LENGTH',
      'adoptableAngleCandidate',
      'angleCandidateTopic',
      'appendAngleCandidate',
      'editAngleCandidateAt',
      'isAngleCandidatesStale',
      'removeAngleCandidateAt',
    ]) {
      assert.ok(source.includes(helper), `${spec.file}: should use shared helper ${helper}`)
    }
    assert.equal(source.includes('function WechatAnglePanel'), false, `${spec.file}: local wechat panel removed`)
    assert.equal(source.includes('function XhsAnglePanel'), false, `${spec.file}: local xhs panel removed`)
    assert.equal(source.includes('data-studio-field="angleCandidates"'), false, `${spec.file}: panel markup lives in shared component`)
    assert.equal(source.includes('上游内容已变化'), false, `${spec.file}: stale copy lives in shared component`)
    assert.equal(source.includes('data-studio-action="adopt-angle"'), false, `${spec.file}: candidate actions live in shared component`)
    assert.ok(source.includes(spec.notice), `${spec.file}: own adoption notice preserved`)
  }
})

/* --------------------------- browser wiring ----------------------------- */

const CHROME_PATH = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
let server
let baseUrl
let browser
let setupError

const HARNESS_ENTRY = `
import React from 'react'
import { createRoot } from 'react-dom/client'
import { StudioHost } from './plugins/workbench-brand/src/client/studios/index.ts'

let root = null
const clone = (value) => JSON.parse(JSON.stringify(value))

window.__mountEditorial = (options = {}) => {
  const pageId = options.pageId
  const calls = { notify: [] }
  const state = { revision: 1, draft: null, history: [], runs: [] }
  if (options.seedDraft) {
    state.draft = {
      id: pageId + ':current',
      pageId,
      projectId: null,
      title: 'editorial-seed',
      data: clone(options.seedDraft),
      revision: 1,
      updatedAt: Date.now(),
    }
  }
  const snapshot = () => ({
    scope: { pageId, projectId: null },
    revision: state.revision,
    draft: state.draft ? clone(state.draft) : null,
    history: [],
    runs: [],
    available: true,
  })
  const storage = {
    id: 'editorial-angle-test-storage',
    async snapshot() { return snapshot() },
    async saveDraft(input) {
      state.revision += 1
      state.draft = {
        id: input.draftId,
        pageId,
        projectId: null,
        title: input.title,
        ...(input.summary ? { summary: input.summary } : {}),
        updatedAt: Date.now(),
        revision: state.revision,
        data: clone(input.data),
        ...(input.source ? { source: clone(input.source) } : {}),
      }
      return snapshot()
    },
    async saveVersion() { return snapshot() },
    async deleteVersion() { return snapshot() },
    async clearHistory() { return snapshot() },
    async saveRun() { return snapshot() },
  }
  window.__editorialTest = { calls, state }
  if (!root) root = createRoot(document.getElementById('root'))
  root.render(React.createElement(StudioHost, {
    pageId,
    context: { spaceId: 'editorial-angle-space', studioStorage: storage },
    actions: { notify: (message, tone) => calls.notify.push({ message, tone }) },
  }))
}

window.__unmountEditorial = () => {
  if (root) {
    root.unmount()
    root = null
  }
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
        sourcefile: 'editorial-angle-candidates-harness.tsx',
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

test('browser: both pages hide 0 candidates and drive the shared panel through edit/add/remove/adopt', async (t) => {
  if (setupError) {
    t.skip(`browser setup unavailable: ${setupError.message}`)
    return
  }
  for (const spec of VARIANTS) {
    const context = await browser.newContext({ viewport: { width: 1400, height: 1000 } })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', (error) => errors.push(String(error)))
    try {
      await page.goto(baseUrl)
      await page.waitForFunction(() => typeof window.__mountEditorial === 'function')

      // 0 candidates: the panel is hidden on the real page.
      await page.evaluate((pageId) => window.__mountEditorial({ pageId }), spec.pageId)
      await page.waitForSelector(`[data-studio-page="${spec.pageId}"]`)
      await page.waitForTimeout(120)
      assert.equal(await page.locator('[data-studio-field="angleCandidates"]').count(), 0, `${spec.variant}: 0 candidates hidden`)

      // Hydrate two candidates with a mismatched fingerprint so stale is visible.
      await page.evaluate(({ pageId }) => {
        window.__unmountEditorial()
        window.__mountEditorial({
          pageId,
          seedDraft: {
            topic: '原始主题',
            content: '原始正文',
            angleCandidates: ['候选甲', '候选乙'],
            angleFingerprint: '',
          },
        })
      }, { pageId: spec.pageId })
      const panel = page.locator('[data-studio-field="angleCandidates"]')
      await panel.waitFor()
      assert.equal(
        await panel.evaluate((element, className) => element.classList.contains(className), spec.classes.panel),
        true,
        `${spec.variant}: own panel class`,
      )
      assert.equal(await panel.locator(`textarea.${spec.classes.textarea}`).count(), 2, `${spec.variant}: own plain textarea class`)
      assert.equal(await panel.locator(`.${spec.classes.list}`).count(), 1)
      assert.equal(await panel.locator(`.${spec.classes.item}`).count(), 2)
      assert.equal(await panel.locator(`.${spec.classes.actions}`).count(), 2)
      assert.equal(await panel.locator(`button.${spec.classes.button.replaceAll(' ', '.')}`).count(), 4)
      assert.deepEqual(
        await panel.locator('textarea').evaluateAll((elements) => elements.map((element) => element.value)),
        ['候选甲', '候选乙'],
      )
      assert.match(await page.locator('[data-studio-count="angles"]').innerText(), /2\/3/)
      if (spec.variant === 'xiaohongshu') {
        assert.equal(await page.locator('[data-studio-count="angles"]').innerText(), spec.counter)
      }
      const stale = panel.locator('[data-stale="true"]')
      assert.equal(await stale.count(), 1)
      assert.equal(await stale.innerText(), rules.ANGLE_CANDIDATE_STALE_MESSAGE)
      assert.equal(await stale.getAttribute('role'), 'status')
      assert.equal(await panel.locator(`.${spec.classes.stale.replaceAll(' ', '.')}`).count(), 1)
      assert.ok(await panel.textContent().then((text) => text.includes(spec.hint)))
      assert.equal(await page.locator('[data-studio-action="adopt-angle"]').first().innerText(), spec.adoptLabel)

      // Add up to the shared limit of 3; the add button disappears at the cap.
      await panel.getByRole('button', { name: '添加候选', exact: true }).click()
      await page.waitForFunction(
        (value) => document.querySelectorAll('[data-studio-field="angleCandidates"] textarea').length === value,
        3,
      )
      assert.equal(await panel.getByRole('button', { name: '添加候选', exact: true }).count(), 0, `${spec.variant}: capped at 3`)
      assert.equal(await panel.locator('textarea').nth(2).inputValue(), '')
      assert.equal(await panel.locator('[data-studio-action="adopt-angle"]').nth(2).isDisabled(), true)

      // Edit writes back through the page handler without touching the main draft fields.
      await panel.locator('[data-studio-field="angle-candidate-1"]').fill('改写后的切入角度')
      assert.equal(await page.inputValue('[data-studio-field="topic"]'), '原始主题')
      assert.equal(await page.inputValue('[data-studio-field="body"]'), '原始正文')
      await page.waitForFunction(
        () => window.__editorialTest.state.draft?.data?.angleCandidates?.[0] === '改写后的切入角度',
        null,
        { timeout: 4000 },
      )
      assert.equal((await page.evaluate(() => window.__editorialTest.state.draft.data.angleCandidates)).length, 3)

      // Remove the middle candidate; the add action comes back.
      await panel.locator('[aria-label="删除切入点候选 2"]').click()
      await page.waitForFunction(
        () => document.querySelectorAll('[data-studio-field="angleCandidates"] textarea').length === 2,
      )
      assert.deepEqual(await panel.locator('textarea').evaluateAll((elements) => elements.map((element) => element.value)), ['改写后的切入角度', ''])
      assert.equal(await panel.getByRole('button', { name: '添加候选', exact: true }).count(), 1)

      // Adopt fills topic/title only, leaves the body alone and keeps stale visible.
      await panel.locator('[data-studio-action="adopt-angle"]').first().click()
      assert.equal(await page.inputValue('[data-studio-field="topic"]'), '改写后的切入角度')
      assert.equal(await page.inputValue('[data-studio-field="title"]'), '改写后的切入角度')
      assert.equal(await page.inputValue('[data-studio-field="body"]'), '原始正文')
      assert.equal(await panel.locator('[data-stale="true"]').count(), 1, `${spec.variant}: adoption marks candidates stale`)
      await page.waitForFunction(
        () => window.__editorialTest.state.draft?.data?.topic === '改写后的切入角度',
        null,
        { timeout: 4000 },
      )
      const notices = await page.evaluate(() => window.__editorialTest.calls.notify.map((item) => item.message))
      assert.ok(notices.includes(spec.notice), `${spec.variant}: own adoption notice`)

      // Removing the last candidates hides the panel again.
      await panel.locator('[aria-label="删除切入点候选 2"]').click()
      await page.waitForFunction(
        () => document.querySelectorAll('[data-studio-field="angleCandidates"] textarea').length === 1,
      )
      await panel.locator('[aria-label="删除切入点候选 1"]').click()
      await page.waitForFunction(() => !document.querySelector('[data-studio-field="angleCandidates"]'))
      assert.equal(await page.locator('[data-studio-field="angleCandidates"]').count(), 0, `${spec.variant}: emptied panel hidden`)
      assert.deepEqual(errors, [], `${spec.variant}: no page errors`)
    } finally {
      await context.close()
    }
  }
})
