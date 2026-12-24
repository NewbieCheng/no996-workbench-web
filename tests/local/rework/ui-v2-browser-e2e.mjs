/**
 * UI v2 real-browser E2E — knowledge Markdown reading, raw image rendering,
 * and DSH native right-sidebar split reading.
 *
 *   node_modules/node/bin/node.exe --experimental-strip-types tests/local/rework/ui-v2-browser-e2e.mjs
 *
 * Official DSH Web Host + bundle `no996-workbench-knowledge` only, one seeded
 * official session fixture, temp DSH_HOME / workspace / library, no model
 * call. Screenshots go to `.verify/ui-v2-browser/`.
 */
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { startOfficialHost } from '../../../server/native/index.ts'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '..', '..', '..')
const pluginKnowledge = join(repoRoot, 'plugins', 'workbench-knowledge')
const l0Overlay = join(repoRoot, 'tests', 'local', 'workbench-memory-native', 'ui-l0.patch.yml')
const evidenceDir = join(repoRoot, '.verify', 'ui-v2-browser')
const localNode = join(repoRoot, 'node_modules', 'node', 'bin', process.platform === 'win32' ? 'node.exe' : 'node')
const nodeExec = existsSync(localNode) ? localNode : process.execPath
const dshBin = join(repoRoot, 'node_modules', '@deepseek-ai', 'dsh', 'lib', 'bin.js')
const chromeExecutable = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const SESSION_ID = '7c9e1a10-2b3d-4e5f-8a9b-0c1d2e3f4a5b'
const DOC_A = '01-关于我/示例/含图阅读.md'
const DOC_B = '01-关于我/示例/第二篇.md'
const IMG_REL = '01-关于我/示例/assets/pixel.png'
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
)
const SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="360" height="120" viewBox="0 0 360 120"><rect width="360" height="120" rx="12" fill="#f1f3f6"/><rect x="16" y="16" width="72" height="88" rx="10" fill="#ff6400"/><text x="108" y="62" font-family="sans-serif" font-size="20" fill="#1f2329">图片渲染验证</text><text x="108" y="88" font-family="sans-serif" font-size="13" fill="#5c6470">相对路径 · 库内原图</text></svg>'

function redact(text) {
  return String(text ?? '')
    .replace(/(token=)[^&#\s"'<>]+/gi, '$1[REDACTED]')
    .replace(/https?:\/\/[^\s"'<>]+/g, (value) => {
      try { const url = new URL(value); return `${url.protocol}//${url.host}/[REDACTED]` } catch { return '[URL]' }
    })
}
function encodeSegment(raw) {
  let out = ''
  for (let i = 0; i < raw.length; i++) {
    const code = raw.charCodeAt(i); const ch = String.fromCharCode(code)
    if (ch !== '~' && /^[A-Za-z0-9._-]$/.test(ch)) out += ch
    else out += '~' + code.toString(16).toUpperCase().padStart(4, '0')
  }
  return out
}
function projectKey(cwd) {
  let readable = ''; let separatorRun = false
  for (let i = 0; i < cwd.length; i++) {
    const code = cwd.charCodeAt(i); const ch = String.fromCharCode(code)
    if (ch === '/' || ch === '\\' || ch === ':') { if (!separatorRun) readable += '-'; separatorRun = true }
    else if (ch !== '~' && /^[A-Za-z0-9._-]$/.test(ch)) { readable += ch; separatorRun = false }
    else { readable += '~' + code.toString(16).toUpperCase().padStart(4, '0'); separatorRun = false }
  }
  return `--${(readable.replace(/^-+/, '') || 'root').slice(0, 251)}--`
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function openTreeDir(page, rel) {
  const dir = page.locator(`[data-nkb-tree-dir="${rel}"]`)
  await dir.waitFor({ timeout: 10_000 })
  if ((await dir.getAttribute('aria-expanded')) === 'false') await dir.click()
  await page.waitForTimeout(200)
}

const runRoot = await mkdtemp(join(tmpdir(), 'no996-ui-v2-browser-'))
const dshHome = join(runRoot, 'dsh-home')
const workspaceDir = join(runRoot, 'workspace')
const knowledgeRoot = join(runRoot, 'data', '超级AI助理')
const sessionsRoot = join(dshHome, 'sessions')
const checks = []
const pageErrors = []
const consoleErrors = []
const rawResponses = []
let host
let browser
let failed = false

try {
  await mkdir(workspaceDir, { recursive: true })
  await mkdir(evidenceDir, { recursive: true })

  // ---- Seed one persisted official session fixture --------------------------
  const sessionDir = join(sessionsRoot, projectKey(workspaceDir), encodeSegment(SESSION_ID))
  await mkdir(sessionDir, { recursive: true })
  const t0 = Date.now()
  const header = { type: 'session', version: 4, id: SESSION_ID, createdAt: t0, cwd: workspaceDir, isSeeded: false, delegationDepth: 0 }
  const events = [
    { type: 'turn/start', seq: 0, time: t0, data: { turn: 1 } },
    { type: 'user/message', seq: 1, time: t0 + 1, surfaceOp: 'append', data: { id: 'msg_ui_v2_user_1', role: 'user', content: [{ type: 'text', text: '把含图阅读文档在右侧栏打开。' }], source: { kind: 'user' } } },
    { type: 'turn/end', seq: 2, time: t0 + 2, data: { turn: 1, reason: { kind: 'completed' } } },
  ]
  await writeFile(join(sessionDir, 'session.v4.jsonl'), `${[header, ...events].map((x) => JSON.stringify(x)).join('\n')}\n`, 'utf8')
  const sessionPatch = join(runRoot, 'sessions.patch.yml')
  await writeFile(sessionPatch, `- id: session-persistence-jsonl\n  config:\n    root: '${sessionsRoot.replace(/'/g, "''")}'\n    compression: none\n`, 'utf8')
  checks.push('seed-isolated-official-session-fixture')

  for (const key of ['WORKBENCH_KNOWLEDGE_DATA_ROOT', 'NO996_WORKBENCH_DATA_ROOT', 'WORKBENCH_DATA_ROOT', 'WORKBENCH_MEMORY_DATA_ROOT', 'NO996_KNOWLEDGE_SETTINGS_DIR', 'NO996_MEMORY_SETTINGS_DIR']) delete process.env[key]
  const hostEnv = {
    NO996_KNOWLEDGE_SETTINGS_DIR: join(runRoot, 'settings-kb'),
    NO996_KNOWLEDGE_POLL_MS: '300',
  }
  const start = () => startOfficialHost({ repoRoot, dshHome, workspaceDir, patches: [l0Overlay, sessionPatch], env: hostEnv, startupTimeoutMs: 90_000 })
  const warm = await start()
  await warm.stop()
  const cliEnv = { ...process.env, DSH_HOME: dshHome, NO_COLOR: '1' }
  for (const key of Object.keys(cliEnv)) {
    if ((key.startsWith('DSH_') && key !== 'DSH_HOME') || key.startsWith('WORKBENCH_') || key.startsWith('NO996_')) delete cliEnv[key]
  }
  const install = spawnSync(nodeExec, [dshBin, 'plugin', '--profile', 'web', 'add', pluginKnowledge], { cwd: workspaceDir, env: cliEnv, encoding: 'utf8', timeout: 180_000, windowsHide: true })
  assert.equal(install.status, 0, `knowledge bundle install failed: ${redact(install.stderr).slice(-400)}`)

  host = await start()
  assert.ok(existsSync(chromeExecutable), `Chrome executable not found: ${chromeExecutable}`)
  browser = await chromium.launch({ executablePath: chromeExecutable, headless: true, args: ['--no-sandbox'] })
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()
  page.on('pageerror', (error) => pageErrors.push(String(error).slice(0, 300)))
  page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text().slice(0, 300)) })
  page.on('dialog', (dialog) => { void dialog.accept().catch(() => {}) })
  page.on('response', (response) => {
    if (response.url().includes('/api/workbench-knowledge/raw')) {
      rawResponses.push({ status: response.status(), url: response.url() })
    }
  })

  await page.goto(host.loginUrl, { waitUntil: 'domcontentloaded', timeout: 60_000 })
  await page.waitForTimeout(7500)

  const api = async (prefix, path, body) => page.evaluate(async ({ prefix, path, body }) => {
    const res = await fetch(`/api/${prefix}${path}`, { method: body === undefined ? 'GET' : 'POST', credentials: 'same-origin', headers: body === undefined ? undefined : { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) })
    const text = await res.text()
    let json = null
    try { json = JSON.parse(text) } catch {}
    return { status: res.status, json, text }
  }, { prefix, path, body })

  // ---- Configure + initialize the library through the same authenticated API ----
  const configured = await api('workbench-knowledge', '/config', { dataRoot: knowledgeRoot })
  assert.equal(configured.status, 200, configured.text.slice(0, 200))
  const boot = await api('workbench-knowledge', '/bootstrap/confirm', {})
  assert.equal(boot.status, 200, boot.text.slice(0, 200))
  await mkdir(join(knowledgeRoot, '01-关于我', '示例', 'assets'), { recursive: true })
  await writeFile(join(knowledgeRoot, '01-关于我', '示例', 'assets', 'pixel.png'), PNG)
  await writeFile(join(knowledgeRoot, '01-关于我', '示例', 'assets', 'visual.svg'), SVG)
  await writeFile(join(knowledgeRoot, '01-关于我', '示例', 'README.md'), '# 说明\n')
  await writeFile(join(knowledgeRoot, ...DOC_A.split('/')), [
    '# 含图阅读验证',
    '',
    '这里是 **Markdown 阅读** 的正文，以及一张相对路径图片：',
    '',
    '![示例图片](./assets/pixel.png)',
    '',
    '![图片渲染验证](./assets/visual.svg)',
    '',
    '> 引用块用于确认阅读排版。',
    '',
  ].join('\n'))
  await writeFile(join(knowledgeRoot, ...DOC_B.split('/')), '# 第二篇\n\n分屏切换验证正文。\n')
  const synced = await api('workbench-knowledge', '/sync', {})
  assert.equal(synced.status, 200, synced.text.slice(0, 200))
  checks.push('temp-library-configured-with-markdown-and-image')

  // ---- Open the seeded conversation (needed for the native right sidebar) ----
  const row = page.locator(`[data-row-key*="${SESSION_ID}"]`).first()
  await row.waitFor({ timeout: 15_000 })
  await row.click()
  await page.waitForTimeout(1200)
  checks.push('seeded-conversation-opened')

  // ---- Open the knowledge panel: library -> document reader ------------------
  await page.getByRole('button', { name: '知识库', exact: true }).first().click()
  await page.locator('[data-workbench-knowledge-panel]').waitFor({ timeout: 15_000 })
  await page.locator('[data-nkb-tab="library"]').click()
  await page.locator('[data-nkb-tree]').waitFor({ timeout: 10_000 })
  await openTreeDir(page, '01-关于我')
  await openTreeDir(page, '01-关于我/示例')
  await page.locator(`[data-nkb-tree-file="${DOC_A}"]`).click()
  await page.locator(`[data-nkb-editor="${DOC_A}"]`).waitFor({ timeout: 15_000 })
  await page.locator(`[data-nkb-reader="${DOC_A}"]`).waitFor({ timeout: 10_000 })
  const readerText = await page.locator(`[data-nkb-reader="${DOC_A}"]`).innerText()
  assert.ok(readerText.includes('含图阅读验证'), 'rendered Markdown shows the heading')
  assert.ok(readerText.includes('Markdown 阅读'), 'rendered Markdown shows strong text content')
  assert.equal(readerText.includes('**Markdown 阅读**'), false, 'Markdown syntax is rendered, not shown raw')
  await page.waitForFunction((rel) => {
    const imgs = Array.from(document.querySelectorAll(`[data-nkb-reader="${rel}"] img`))
    return imgs.length === 2 && imgs.every((img) => img.complete && img.naturalWidth > 0 && img.getAttribute('src')?.includes('/api/workbench-knowledge/raw?rel='))
  }, DOC_A, { timeout: 10_000 })
  assert.ok(rawResponses.some((r) => r.status === 200 && decodeURIComponent(r.url).includes(IMG_REL)), 'raw image route returned 200 for the relative image')
  assert.ok(rawResponses.some((r) => r.status === 200 && decodeURIComponent(r.url).includes('01-关于我/示例/assets/visual.svg')), 'raw route serves the SVG image')
  await page.screenshot({ path: join(evidenceDir, '01-reader-with-image.png') })
  checks.push('reader-renders-markdown-and-relative-image')

  // ---- Reading is default; edit is an explicit toggle -----------------------
  assert.equal(await page.locator('[data-nkb-textarea]').count(), 0, 'reading view is default (no textarea until edit)')
  await page.locator('[data-nkb-edit-toggle="edit"]').click()
  await page.locator('[data-nkb-textarea]').waitFor({ timeout: 5000 })
  await page.locator('[data-nkb-edit-toggle="read"]').click()
  await page.locator(`[data-nkb-reader="${DOC_A}"]`).waitFor({ timeout: 5000 })
  checks.push('reader-defaults-to-read-and-toggles-edit')

  // ---- Split reading: native DSH right sidebar tab, same reader component -----
  await page.locator('[data-nkb-split]').click()
  const sideReader = page.locator(`[data-nkb-sidebar-reader="${DOC_A}"]`)
  await sideReader.waitFor({ timeout: 15_000 })
  await page.waitForFunction((rel) => {
    const imgs = Array.from(document.querySelectorAll(`[data-nkb-sidebar-reader="${rel}"] img`))
    return imgs.length === 2 && imgs.every((img) => img.complete && img.naturalWidth > 0)
  }, DOC_A, { timeout: 10_000 })
  assert.ok((await sideReader.innerText()).includes('含图阅读验证'), 'right-sidebar reader renders the document')
  assert.equal(await page.locator('[data-nkb-reader-title]').count(), 1, 'one native right-sidebar reader tab chip')
  assert.ok((await page.locator('[data-nkb-reader-title]').first().innerText()).includes('含图阅读'), 'tab title shows the document name')
  assert.equal(await page.locator('[data-nkb-sidebar-reader]').count(), 1, 'single reader tab opened')
  assert.equal(await page.locator('[data-nkb-split]').count(), 0, 'main knowledge panel is replaced by the conversation; no nested split button in the rightbar')
  await page.screenshot({ path: join(evidenceDir, '02-native-rightbar-reader.png') })
  checks.push('split-opens-native-rightbar-reader-with-image')

  // ---- Open another document -> the same right-sidebar tab is reused ---------
  await page.getByRole('button', { name: '知识库', exact: true }).first().click()
  await page.locator('[data-workbench-knowledge-panel]').waitFor({ timeout: 15_000 })
  await page.locator('[data-nkb-tab="library"]').click()
  await page.locator('[data-nkb-tree]').waitFor({ timeout: 10_000 })
  await openTreeDir(page, '01-关于我')
  await openTreeDir(page, '01-关于我/示例')
  await page.locator(`[data-nkb-tree-file="${DOC_B}"]`).click()
  await page.locator(`[data-nkb-reader="${DOC_B}"]`).waitFor({ timeout: 10_000 })
  await page.locator('[data-nkb-split]').click()
  const sideReaderB = page.locator(`[data-nkb-sidebar-reader="${DOC_B}"]`)
  await sideReaderB.waitFor({ timeout: 15_000 })
  await page.waitForFunction((rel) => (document.querySelector(`[data-nkb-sidebar-reader="${rel}"]`)?.textContent ?? '').includes('分屏切换验证正文'), DOC_B, { timeout: 10_000 })
  assert.equal(await page.locator('[data-nkb-sidebar-reader]').count(), 1, 'same tab updated instead of stacking tabs')
  assert.equal(await page.locator('[data-nkb-reader-title]').count(), 1, 'still one reader tab chip')
  await page.screenshot({ path: join(evidenceDir, '03-rightbar-tab-reused.png') })
  checks.push('split-reuses-same-rightbar-tab-for-next-document')

  assert.deepEqual(pageErrors, [], `page errors: ${redact(pageErrors.join(' | '))}`)
  assert.deepEqual(consoleErrors, [], `console errors: ${redact(consoleErrors.join(' | '))}`)
  checks.push('no-page-or-console-errors')

  console.log('UI_V2_BROWSER_E2E_OK', JSON.stringify({
    checks,
    screenshots: ['01-reader-with-image.png', '02-native-rightbar-reader.png', '03-rightbar-tab-reused.png'],
    rawResponses: rawResponses.length,
  }))
} catch (error) {
  failed = true
  console.error('UI_V2_BROWSER_E2E_FAILED', redact(error?.stack ?? error))
  console.error('UI_V2_PAGE_ERRORS', redact(pageErrors.join(' | ')))
  console.error('UI_V2_CONSOLE_ERRORS', redact(consoleErrors.join(' | ')))
  try {
    const pages = browser?.contexts()?.flatMap((ctx) => ctx.pages()) ?? []
    if (pages[0]) await pages[0].screenshot({ path: join(evidenceDir, 'failure.png') })
  } catch { /* best effort */ }
  process.exitCode = 1
} finally {
  if (browser) await browser.close().catch(() => {})
  if (host) await host.stop().catch(() => {})
  await rm(runRoot, { recursive: true, force: true, maxRetries: 8, retryDelay: 120 }).catch(() => {})
  console.log('UI_V2_BROWSER_E2E_DONE', JSON.stringify({ failed, checks }))
}
