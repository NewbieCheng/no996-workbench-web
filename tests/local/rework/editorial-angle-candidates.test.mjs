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
import { visualUiStub } from './visual-ui-stub.mjs'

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
    loader: { '.css': 'text' },
    external: ['react', 'react/jsx-runtime'],
    plugins: [visualUiStub()],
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
  // Xiaohongshu variant retired in the six-page rebuild: the page no longer
  // renders AngleCandidates (suggestions are filled into the topic box).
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

test('SSR hides 0 candidates, shows the 3-item cap, stale notice and the wechat page DOM classes and copy', () => {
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
    assert.ok(html.includes(spec.classes.button), `${spec.variant}: action button class`)
    assert.ok(html.includes(spec.classes.add), `${spec.variant}: add button class`)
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
    const blankAdoptTag = blank.match(/<button[^>]*data-studio-action="adopt-angle"[^>]*>/)?.[0] ?? ''
    assert.ok(blankAdoptTag.length > 0, 'blank candidate keeps its adopt button')
    assert.ok(blankAdoptTag.includes('disabled=""'), 'blank candidate adopt is disabled')
    const filled = renderPanel(spec.variant, { candidates: ['甲'], stale: false })
    const filledAdoptTag = filled.match(/<button[^>]*data-studio-action="adopt-angle"[^>]*>/)?.[0] ?? ''
    assert.ok(filledAdoptTag.length > 0, 'filled candidate keeps its adopt button')
    assert.equal(filledAdoptTag.includes('disabled=""'), false, 'filled candidate adopt is enabled')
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

test('shared controlled component forwards edit/add/remove/adopt callbacks for the wechat variant', () => {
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
    const textareas = nodes.filter((node) => typeof node.props?.onChange === 'function' && typeof node.props?.value === 'string')
    assert.equal(textareas.length, 2, `${spec.variant}: two controlled textareas`)
    assert.equal(textareas[0].props.value, '甲')
    assert.equal(textareas[1].props.value, '乙')
    assert.equal(textareas[0].props.maxLength, 800)
    assert.equal(textareas[0].props.textareaClassName, 'ssc-textarea')
    textareas[1].props.onChange({ target: { value: '编辑后的第二项' } })
    assert.deepEqual(calls.edits, [[1, '编辑后的第二项']])

    const addButtons = nodes.filter((node) => typeof node.props?.onClick === 'function' && node.props.children === '添加候选')
    assert.equal(addButtons.length, 1, `${spec.variant}: add button while below the limit`)
    addButtons[0].props.onClick()
    assert.equal(calls.adds, 1)

    const fullNodes = expand(sharedPanel.AngleCandidates(makeProps({ candidates: ['甲', '乙', '丙'] })))
    assert.equal(
      fullNodes.filter((node) => typeof node.props?.onClick === 'function' && node.props.children === '添加候选').length,
      0,
      `${spec.variant}: no add button at 3`,
    )

    const adoptButtons = nodes.filter((node) => typeof node.props?.onClick === 'function' && node.props['data-studio-action'] === 'adopt-angle')
    assert.equal(adoptButtons.length, 2)
    assert.equal(adoptButtons[0].props.children, spec.adoptLabel)
    assert.equal(adoptButtons[0].props.disabled, false)
    adoptButtons[0].props.onClick()
    adoptButtons[1].props.onClick()
    assert.deepEqual(calls.adopts, [0, 1])

    const blankNodes = expand(sharedPanel.AngleCandidates(makeProps({ candidates: ['   '] })))
    const blankAdopt = blankNodes.find((node) => typeof node.props?.onClick === 'function' && node.props['data-studio-action'] === 'adopt-angle')
    assert.equal(blankAdopt.props.disabled, true, `${spec.variant}: blank candidate cannot be adopted`)

    const deleteButton = nodes.find((node) => typeof node.props?.onClick === 'function' && node.props['aria-label'] === '删除切入点候选 2')
    assert.ok(deleteButton, `${spec.variant}: accessible delete button`)
    assert.equal(deleteButton.props.children, '删除')
    deleteButton.props.onClick()
    assert.deepEqual(calls.removes, [1])

    assert.equal(sharedPanel.AngleCandidates(makeProps({ candidates: [] })), null)
  }
})

/* ---------------------------- source wiring ----------------------------- */

test('both editorial pages retired the candidate panel in the six-page rebuild', () => {
  // P4 (wechat) and the xiaohongshu rebuild both dropped the shared
  // AngleCandidates panel from the page; the shared component itself stays
  // covered by the SSR/callback tests above via the wechat variant fixture.
  for (const file of ['wechat-article.tsx', 'xiaohongshu.tsx']) {
    const source = read(`${RESTORED_DIR}/${file}`)
    assert.equal(source.includes("from './shared/editorial/angle-candidates.tsx'"), false, `${file}: angle panel retired`)
    assert.equal(source.includes('<AngleCandidates'), false, `${file}: angle panel retired`)
    assert.equal(source.includes('data-studio-field="angleCandidates"'), false, `${file}: no angle panel markup`)
    assert.equal(source.includes('data-studio-action="adopt-angle"'), false, `${file}: no angle panel actions`)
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

test('browser: both pages render no angle panel even with seeded candidates', async (t) => {
  if (setupError) {
    t.skip(`browser setup unavailable: ${setupError.message}`)
    return
  }
  for (const pageId of ['wechat-article', 'xiaohongshu']) {
    const context = await browser.newContext({ viewport: { width: 1400, height: 1000 } })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', (error) => errors.push(String(error)))
    try {
      await page.goto(baseUrl)
      await page.waitForFunction(() => typeof window.__mountEditorial === 'function')
      await page.evaluate((id) => window.__mountEditorial({
        pageId: id,
        seedDraft: {
          topic: '原始主题',
          content: '原始正文',
          angleCandidates: ['候选甲', '候选乙'],
          angleFingerprint: '',
        },
      }), pageId)
      await page.waitForSelector(`[data-studio-page="${pageId}"]`)
      await page.waitForTimeout(150)
      assert.equal(await page.locator('[data-studio-field="angleCandidates"]').count(), 0, `${pageId}: retired angle panel is not rendered`)
      assert.equal(await page.locator('[data-studio-action="adopt-angle"]').count(), 0, `${pageId}: no angle adopt actions`)
      assert.deepEqual(errors, [], `${pageId}: no page errors`)
    } finally {
      await context.close()
    }
  }
})
