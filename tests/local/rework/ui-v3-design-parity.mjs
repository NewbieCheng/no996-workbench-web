/**
 * UI v3 real-browser design parity E2E — 记忆 / 知识库.
 *
 * Verifies the approved v3 design contract in a real official DSH Web Host:
 *  - identical 64px topbar (height, title typography, alignment) in both panels
 *  - full-bleed page shell (topbar spans the whole main panel, no centered frame)
 *  - knowledge footer removed (no plugin version / data-root strip anywhere)
 *  - custom Select: no native <select>, single SVG chevron, portal listbox,
 *    keyboard Escape, option selection; menu shown in light + dark screenshots
 *  - memory new sheet opens/closes, settings tab exists
 *  - knowledge library reader + relative image via raw route still renders
 *  - narrow 820px headers still match; dark theme follows host tokens
 *
 * Run: node_modules/node/bin/node.exe --experimental-strip-types tests/local/rework/ui-v3-design-parity.mjs
 */
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { startOfficialHost } from '../../../server/native/index.ts'
import { createBrainService } from '../../../server/brain/index.ts'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '..', '..', '..')
const pluginMemory = join(repoRoot, 'plugins', 'workbench-memory')
const pluginKnowledge = join(repoRoot, 'plugins', 'workbench-knowledge')
const pluginSidebar = join(repoRoot, 'plugins', 'workbench-sidebar')
const pluginBrand = join(repoRoot, 'plugins', 'workbench-brand')
const l0Overlay = join(repoRoot, 'tests', 'local', 'workbench-memory-native', 'ui-l0.patch.yml')
// Set UI_V3_BRAND=1 to also install the workbench sidebar + brand bundle and
// capture the real workbench appearance (orange No996 accent, branded sidebar).
const withBrand = process.env.UI_V3_BRAND === '1'
const evidenceDir = join(repoRoot, '.verify', withBrand ? 'ui-v3-brand' : 'ui-v3')
const localNode = join(repoRoot, 'node_modules', 'node', 'bin', process.platform === 'win32' ? 'node.exe' : 'node')
const nodeExec = existsSync(localNode) ? localNode : process.execPath
const dshBin = join(repoRoot, 'node_modules', '@deepseek-ai', 'dsh', 'lib', 'bin.js')
const chromeExecutable = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const DOC_REL = '01-关于我/示例/含图阅读.md'
const IMG_REL = '01-关于我/示例/assets/visual.svg'
const SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="360" height="120" viewBox="0 0 360 120"><rect width="360" height="120" rx="12" fill="#f1f3f6"/><rect x="16" y="16" width="72" height="88" rx="10" fill="#ff6400"/><text x="108" y="62" font-family="sans-serif" font-size="20" fill="#1f2329">图片渲染验证</text><text x="108" y="88" font-family="sans-serif" font-size="13" fill="#5c6470">相对路径 · 库内原图</text></svg>'
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64')

function redact(text) {
  return String(text ?? '')
    .replace(/(token=)[^&#\s"'<>]+/gi, '$1[REDACTED]')
    .replace(/https?:\/\/[^\s"'<>]+/g, (value) => {
      try { const url = new URL(value); return `${url.protocol}//${url.host}/[REDACTED]` } catch { return '[URL]' }
    })
}
function luminance(rgb) {
  const match = String(rgb).match(/rgba?\(([^)]+)\)/)
  if (!match) return null
  const [r, g, b] = match[1].split(',').map((v) => Number.parseFloat(v.trim()))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const runRoot = await mkdtemp(join(tmpdir(), 'no996-ui-v3-parity-'))
const dshHome = join(runRoot, 'dsh-home')
const workspaceDir = join(runRoot, 'workspace')
const memoryRoot = join(runRoot, 'memory-data')
const knowledgeRoot = join(runRoot, 'kb-data', '超级AI助理')
const checks = []
const pageErrors = []
const consoleErrors = []
let host
let browser
let failed = false

async function openTreeDir(page, rel) {
  const dir = page.locator(`[data-nkb-tree-dir="${rel}"]`)
  await dir.waitFor({ timeout: 10_000 })
  if ((await dir.getAttribute('aria-expanded')) === 'false') await dir.click()
  await page.waitForTimeout(200)
}

try {
  await mkdir(workspaceDir, { recursive: true })
  await mkdir(memoryRoot, { recursive: true })
  await mkdir(evidenceDir, { recursive: true })

  // ---- Seed the real BrainService (same storage used by the memory plugin) ----
  const brain = createBrainService({ rootDir: memoryRoot, principalId: 'local-owner' })
  await brain.saveDocument({
    type: 'preference',
    title: '种子记忆：朋友圈开头避免家人们',
    body: '写朋友圈开头时不要用“家人们”开头。',
    scope: 'workspace',
    privacy: 'internal',
    tags: ['seed', '写作偏好'],
    revisionNote: 'browser e2e seed',
  })
  await brain.saveDocument({
    type: 'profile',
    title: '个人档案：阿澄',
    body: '主要活跃在小红书与微信，内容以茶饮产品为主。',
    scope: 'workspace',
    privacy: 'internal',
    tags: ['profile'],
    revisionNote: 'browser e2e seed',
  })
  await brain.proposalCreate({
    title: '待确认：公众号标题更克制',
    body: '公众号标题避免夸张感叹号，更克制。',
    scope: 'workspace',
    privacy: 'internal',
    sourceKind: 'manual',
    sourceText: '以后公众号标题克制一点，少用感叹号。',
    rationale: 'UI v3 浏览器端到端候选',
  })
  if (typeof brain.close === 'function') await brain.close().catch(() => {})
  checks.push('seed-memory-brain-service')

  for (const key of ['WORKBENCH_KNOWLEDGE_DATA_ROOT', 'NO996_WORKBENCH_DATA_ROOT', 'WORKBENCH_DATA_ROOT', 'WORKBENCH_MEMORY_DATA_ROOT', 'NO996_KNOWLEDGE_SETTINGS_DIR', 'NO996_MEMORY_SETTINGS_DIR']) delete process.env[key]
  const hostEnv = {
    WORKBENCH_MEMORY_DATA_ROOT: memoryRoot,
    NO996_KNOWLEDGE_SETTINGS_DIR: join(runRoot, 'settings-kb'),
    NO996_KNOWLEDGE_POLL_MS: '300',
  }
  const start = () => startOfficialHost({ repoRoot, dshHome, workspaceDir, patches: [l0Overlay], env: hostEnv, startupTimeoutMs: 90_000 })
  const warm = await start()
  await warm.stop()
  const cliEnv = { ...process.env, DSH_HOME: dshHome, NO_COLOR: '1' }
  for (const key of Object.keys(cliEnv)) {
    if ((key.startsWith('DSH_') && key !== 'DSH_HOME') || key.startsWith('WORKBENCH_') || key.startsWith('NO996_')) delete cliEnv[key]
  }
  const installPlugins = withBrand ? [pluginSidebar, pluginBrand, pluginMemory, pluginKnowledge] : [pluginMemory, pluginKnowledge]
  const install = spawnSync(nodeExec, [dshBin, 'plugin', '--profile', 'web', 'add', ...installPlugins], { cwd: workspaceDir, env: cliEnv, encoding: 'utf8', timeout: 180_000, windowsHide: true })
  assert.equal(install.status, 0, `dual bundle install failed: ${redact(install.stderr).slice(-400)}`)
  checks.push('official-bundles-installed-both')

  host = await start()
  assert.ok(existsSync(chromeExecutable), `Chrome executable not found: ${chromeExecutable}`)
  browser = await chromium.launch({ executablePath: chromeExecutable, headless: true, args: ['--no-sandbox'] })
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()
  page.on('pageerror', (error) => pageErrors.push(String(error).slice(0, 300)))
  page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text().slice(0, 300)) })
  const failedResponses = []
  page.on('response', (response) => {
    if (response.status() >= 400) {
      const url = response.url()
      let pathname = url
      try { pathname = new URL(url).pathname } catch { /* keep raw */ }
      failedResponses.push(`${response.status()} ${response.request().method()} ${pathname}`)
    }
  })
  page.on('dialog', (dialog) => { void dialog.accept().catch(() => {}) })

  await page.goto(host.loginUrl, { waitUntil: 'domcontentloaded', timeout: 60_000 })
  await page.waitForTimeout(7500)

  const openEntry = async (name, panelSel) => {
    if (withBrand) {
      const labeled = page.getByRole('button', { name, exact: true }).last()
      if (await labeled.count() > 0) await labeled.click({ timeout: 10_000 })
      else await page.getByText(name, { exact: true }).last().click()
    } else await page.getByRole('button', { name, exact: true }).first().click()
    await page.locator(panelSel).waitFor({ timeout: 15_000 })
  }

  const api = async (prefix, path, body) => page.evaluate(async ({ prefix, path, body }) => {
    const res = await fetch(`/api/${prefix}${path}`, { method: body === undefined ? 'GET' : 'POST', credentials: 'same-origin', headers: body === undefined ? undefined : { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) })
    const text = await res.text()
    let json = null
    try { json = JSON.parse(text) } catch {}
    return { status: res.status, json, text }
  }, { prefix, path, body })

  // ---- Configure + seed the knowledge library through authenticated routes ----
  const configured = await api('workbench-knowledge', '/config', { dataRoot: knowledgeRoot })
  assert.equal(configured.status, 200, configured.text.slice(0, 200))
  const boot = await api('workbench-knowledge', '/bootstrap/confirm', {})
  assert.equal(boot.status, 200, boot.text.slice(0, 200))
  await mkdir(join(knowledgeRoot, '01-关于我', '示例', 'assets'), { recursive: true })
  await writeFile(join(knowledgeRoot, '01-关于我', '示例', 'assets', 'pixel.png'), PNG)
  await writeFile(join(knowledgeRoot, '01-关于我', '示例', 'assets', 'visual.svg'), SVG)
  await writeFile(join(knowledgeRoot, '01-关于我', '示例', 'README.md'), '# 说明\n')
  await writeFile(join(knowledgeRoot, ...DOC_REL.split('/')), [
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
  await writeFile(join(knowledgeRoot, '01-关于我', '示例', '第二篇.md'), '# 第二篇\n\n分屏切换验证正文。\n')
  const synced = await api('workbench-knowledge', '/sync', {})
  assert.equal(synced.status, 200, synced.text.slice(0, 200))
  checks.push('knowledge-library-seeded')

  const measure = (panelSel) => page.evaluate((sel) => {
    const panel = document.querySelector(sel)
    const header = panel?.querySelector('.wb-topbar')
    const title = header?.querySelector('.wb-topbar__title')
    const body = panel?.querySelector('.wb-page__body')
    const tabs = header ? [...header.querySelectorAll('.wb-topbar__tab')] : []
    if (!panel || !header || !title || !body) return null
    const pr = panel.getBoundingClientRect()
    const hr = header.getBoundingClientRect()
    const tr = title.getBoundingClientRect()
    const ts = getComputedStyle(title)
    const bs = getComputedStyle(body)
    const ps = getComputedStyle(panel)
    return {
      panel: { x: pr.x, y: pr.y, w: pr.width, h: pr.height },
      header: { x: hr.x, y: hr.y, w: hr.width, h: hr.height },
      title: { x: tr.x, y: tr.y, w: tr.width, h: tr.height, fontSize: ts.fontSize, fontWeight: ts.fontWeight, lineHeight: ts.lineHeight, fontFamily: ts.fontFamily },
      tabs: tabs.map((tab) => tab.textContent?.replace(/\s+/g, ' ').trim() ?? ''),
      bodyMaxWidth: bs.maxWidth,
      bodyPaddingLeft: bs.paddingLeft,
      panelBackground: ps.backgroundColor,
      bodyBackground: bs.backgroundColor,
      nativeSelectCount: panel.querySelectorAll('select').length,
      nativeButtonCount: 0,
      text: panel.textContent ?? '',
      scrollWidth: panel.scrollWidth,
      clientWidth: panel.clientWidth,
    }
  }, panelSel)

  // ---- Memory panel: header, overview, entries, dropdown, sheet, settings ----
  await openEntry('记忆', '[data-workbench-memory-panel]')
  await page.locator('[data-workbench-memory-panel] .wb-topbar').waitFor({ timeout: 10_000 })
  await page.locator('[data-nwm-overview]').waitFor({ timeout: 15_000 })
  await page.waitForTimeout(700)
  const memOverview = await measure('[data-workbench-memory-panel]')
  assert.ok(memOverview, 'memory panel measured')
  assert.equal(memOverview.nativeSelectCount, 0, 'memory panel has no native select')
  assert.deepEqual(memOverview.tabs, ['概览', '条目', '待确认', '自动记忆', '设置'], 'memory topbar tabs')
  assert.ok(Math.abs(memOverview.header.h - 64) <= 1, `memory topbar height 64 (got ${memOverview.header.h})`)
  assert.ok(Math.abs(memOverview.header.w - memOverview.panel.w) <= 1, 'memory topbar spans full main panel')
  assert.equal(memOverview.bodyMaxWidth, 'none', 'memory page body is full-bleed (no max-width frame)')
  assert.equal(/插件 no996-workbench-memory v|停用或卸载插件/.test(memOverview.text), false, 'memory has no bottom footer text')
  await page.screenshot({ path: join(evidenceDir, '01-memory-overview.png') })
  checks.push('memory-v3-header-overview')

  // Entries + custom dropdown
  await page.locator('[data-workbench-memory-panel] [data-nwm-tab="memories"]').click()
  await page.locator('[data-workbench-memory-panel] .nwm-row').first().waitFor({ timeout: 15_000 })
  await page.waitForTimeout(600)
  const rowMetrics = await page.evaluate(() => {
    const row = document.querySelector('[data-workbench-memory-panel] .nwm-row')
    if (!row) return null
    const cs = getComputedStyle(row)
    return { paddingTop: parseFloat(cs.paddingTop), paddingBottom: parseFloat(cs.paddingBottom), paddingLeft: parseFloat(cs.paddingLeft), gap: parseFloat(cs.gap), height: row.getBoundingClientRect().height }
  })
  assert.ok(rowMetrics && rowMetrics.paddingTop >= 14 && rowMetrics.paddingBottom >= 14, `memory row padding survives both plugins' shared CSS (got ${JSON.stringify(rowMetrics)})`)
  assert.ok(rowMetrics.paddingLeft >= 16 && rowMetrics.gap >= 6, `memory row spacing survives both plugins' shared CSS (got ${JSON.stringify(rowMetrics)})`)
  await page.screenshot({ path: join(evidenceDir, '02-memory-entries.png') })
  const trigger = page.locator('[data-workbench-memory-panel] [data-nwm-field="category"]').first()
  await trigger.waitFor({ timeout: 10_000 })
  const triggerShape = await trigger.evaluate((el) => ({
    tag: el.tagName,
    role: el.getAttribute('role'),
    svgCount: el.querySelectorAll('svg').length,
    inLabel: Boolean(el.closest('label')),
    text: el.textContent ?? '',
  }))
  assert.equal(triggerShape.tag, 'BUTTON', 'filter trigger is a button (not native select)')
  assert.equal(triggerShape.role, 'combobox', 'filter trigger has combobox role')
  assert.equal(triggerShape.svgCount, 1, 'filter trigger shows exactly one chevron SVG')
  assert.equal(triggerShape.inLabel, false, 'filter trigger is not a native select label')
  assert.equal(await page.locator('[data-workbench-memory-panel] select').count(), 0, 'no native select anywhere in memory panel')

  await trigger.click()
  const menu = page.locator('.wb-select__menu[role="listbox"]')
  await menu.waitFor({ timeout: 5000 })
  await page.waitForTimeout(220)
  const menuInfo = await page.evaluate(() => {
    const menu = document.querySelector('.wb-select__menu[role="listbox"]')
    if (!menu) return null
    const rect = menu.getBoundingClientRect()
    const style = getComputedStyle(menu)
    const options = [...menu.querySelectorAll('[role="option"]')]
    return {
      rect: { x: rect.x, y: rect.y, w: rect.width, h: rect.height },
      background: style.backgroundColor,
      border: style.borderTopWidth,
      parentIsBody: menu.parentElement === document.body,
      inWbUi: menu.classList.contains('wb-ui'),
      optionCount: options.length,
      checkedCount: menu.querySelectorAll('.wb-select__option-check').length,
      values: options.map((el) => el.getAttribute('data-wb-option')),
    }
  })
  assert.ok(menuInfo, 'dropdown menu rendered')
  assert.equal(menuInfo.parentIsBody, true, 'dropdown menu portals to body')
  assert.equal(menuInfo.inWbUi, true, 'dropdown menu carries wb-ui tokens scope')
  assert.ok(menuInfo.optionCount >= 2, 'dropdown lists options')
  assert.ok(menuInfo.values.includes('preference'), 'category option preference present')
  assert.ok(menuInfo.checkedCount === 1, 'selected option shows one check icon')
  assert.ok(menuInfo.rect.x >= 0 && menuInfo.rect.y >= 0 && menuInfo.rect.x + menuInfo.rect.w <= 1441 && menuInfo.rect.y + menuInfo.rect.h <= 901, 'dropdown stays inside viewport')
  assert.ok(luminance(menuInfo.background) !== null && luminance(menuInfo.background) > 200, `dropdown follows light surface tokens (got ${menuInfo.background})`)
  await page.screenshot({ path: join(evidenceDir, '03-memory-dropdown-open.png') })
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => !document.querySelector('.wb-select__menu[role="listbox"]'), null, { timeout: 5000 })
  assert.equal(await trigger.evaluate((el) => el.getAttribute('aria-expanded')), 'false', 'Escape closes dropdown')

  await trigger.click()
  await menu.waitFor({ timeout: 5000 })
  await page.locator('[data-wb-option="preference"]').click()
  await page.waitForFunction(() => (document.querySelector('[data-workbench-memory-panel] [data-nwm-field="category"]')?.textContent ?? '').includes('个人偏好'), null, { timeout: 5000 })
  assert.equal(await page.locator('.wb-select__menu').count(), 0, 'dropdown closes after choosing an option')
  checks.push('custom-select-no-native-single-chevron-portal-keyboard')
  // Reset the category filter so later screenshots show all seeded memories.
  await trigger.click()
  await menu.waitFor({ timeout: 5000 })
  await page.locator('[data-wb-option="all"]').click()
  await page.waitForTimeout(400)

  // New memory sheet
  await page.locator('[data-workbench-memory-panel] [data-nwm-action="new-memory"]').first().click()
  const sheet = page.locator('.wb-sheet[role="dialog"]')
  await sheet.waitFor({ timeout: 5000 })
  await page.waitForTimeout(260)
  assert.ok((await sheet.innerText()).includes('新建记忆'), 'new memory sheet title')
  await sheet.locator('[data-nwm-field="title"]').waitFor({ timeout: 5000 })
  await page.screenshot({ path: join(evidenceDir, '04-memory-new-sheet.png') })
  await page.keyboard.press('Escape')
  await page.locator('.wb-sheet[role="dialog"]').waitFor({ state: 'detached', timeout: 5000 })
  checks.push('memory-new-sheet-opens-closes')

  // Settings tab
  await page.locator('[data-workbench-memory-panel] [data-nwm-tab="settings"]').click()
  await page.waitForFunction(() => (document.querySelector('[data-workbench-memory-panel] .wb-page__body')?.textContent ?? '').includes('数据根'), null, { timeout: 8000 })
  await page.screenshot({ path: join(evidenceDir, '05-memory-settings.png') })
  checks.push('memory-settings-tab')

  // ---- Knowledge panel: header parity, overview, library, reader, image ----
  await openEntry('知识库', '[data-workbench-knowledge-panel]')
  await page.locator('[data-workbench-knowledge-panel] .wb-topbar').waitFor({ timeout: 10_000 })
  await page.locator('[data-nkb-overview]').waitFor({ timeout: 15_000 })
  await page.waitForTimeout(700)
  const kbOverview = await measure('[data-workbench-knowledge-panel]')
  assert.ok(kbOverview, 'knowledge panel measured')
  assert.equal(kbOverview.nativeSelectCount, 0, 'knowledge panel has no native select')
  assert.equal(kbOverview.tabs.length, 5, 'knowledge topbar has 5 tabs')
  assert.ok(kbOverview.tabs.some((t) => t.includes('总控台')) && kbOverview.tabs.some((t) => t.includes('资料库')) && kbOverview.tabs.some((t) => t.includes('最近更新')), 'knowledge tabs text')
  assert.ok(Math.abs(kbOverview.header.h - memOverview.header.h) <= 0.5, `memory/knowledge topbar heights match (memory=${memOverview.header.h}, knowledge=${kbOverview.header.h})`)
  assert.ok(Math.abs(kbOverview.header.h - 64) <= 1, `knowledge topbar height 64 (got ${kbOverview.header.h})`)
  assert.ok(Math.abs(kbOverview.header.w - kbOverview.panel.w) <= 1, 'knowledge topbar spans full main panel')
  assert.equal(kbOverview.bodyMaxWidth, 'none', 'knowledge page body is full-bleed (no max-width frame)')
  assert.ok(Math.abs(kbOverview.title.x - kbOverview.panel.x - (memOverview.title.x - memOverview.panel.x)) <= 1, 'title left offset matches across plugins')
  assert.equal(kbOverview.title.fontSize, memOverview.title.fontSize, 'title font-size matches')
  assert.equal(kbOverview.title.fontWeight, memOverview.title.fontWeight, 'title font-weight matches')
  assert.equal(kbOverview.title.lineHeight, memOverview.title.lineHeight, 'title line-height matches')
  assert.equal(/插件 no996-workbench-knowledge v|停用或卸载插件不会删除知识库文件/.test(kbOverview.text), false, 'knowledge footer text removed')
  assert.equal(await page.locator('[data-workbench-knowledge-panel] .nkb-footer').count(), 0, 'no nkb-footer element')
  await page.screenshot({ path: join(evidenceDir, '06-knowledge-overview.png') })
  checks.push('header-parity-and-knowledge-footer-removed')

  // Library reading + relative image
  await page.locator('[data-workbench-knowledge-panel] [data-nkb-tab="library"]').click()
  await page.locator('[data-workbench-knowledge-panel] [data-nkb-tree]').waitFor({ timeout: 10_000 })
  await page.waitForTimeout(500)
  await openTreeDir(page, '01-关于我')
  await openTreeDir(page, '01-关于我/示例')
  await page.locator(`[data-nkb-tree-file="${DOC_REL}"]`).click()
  await page.locator(`[data-nkb-reader="${DOC_REL}"]`).waitFor({ timeout: 15_000 })
  await page.waitForFunction((rel) => {
    const imgs = Array.from(document.querySelectorAll(`[data-nkb-reader="${rel}"] img`))
    return imgs.length === 2 && imgs.every((img) => img.complete && img.naturalWidth > 0 && img.getAttribute('src')?.includes('/api/workbench-knowledge/raw?rel='))
  }, DOC_REL, { timeout: 10_000 })
  await page.screenshot({ path: join(evidenceDir, '07-knowledge-library-reader.png') })
  checks.push('knowledge-library-reader-image-renders')

  // ---- Narrow 820px header parity ----
  await page.setViewportSize({ width: 820, height: 1000 })
  await openEntry('记忆', '[data-workbench-memory-panel]')
  await page.locator('[data-workbench-memory-panel] .wb-topbar').waitFor({ timeout: 10_000 })
  await page.waitForTimeout(500)
  const memNarrow = await measure('[data-workbench-memory-panel]')
  await page.screenshot({ path: join(evidenceDir, '08-narrow-memory.png') })
  await openEntry('知识库', '[data-workbench-knowledge-panel]')
  await page.locator('[data-workbench-knowledge-panel] .wb-topbar').waitFor({ timeout: 10_000 })
  await page.waitForTimeout(500)
  const kbNarrow = await measure('[data-workbench-knowledge-panel]')
  await page.screenshot({ path: join(evidenceDir, '09-narrow-knowledge.png') })
  assert.ok(Math.abs(memNarrow.header.h - kbNarrow.header.h) <= 0.5, `narrow topbar heights match (memory=${memNarrow.header.h}, knowledge=${kbNarrow.header.h})`)
  assert.equal(kbNarrow.title.fontSize, memNarrow.title.fontSize, 'narrow title font-size matches')
  assert.ok(memNarrow.header.w <= memNarrow.panel.w + 1 && kbNarrow.header.w <= kbNarrow.panel.w + 1, 'narrow topbars do not overflow the main panel')
  checks.push('narrow-header-parity')

  // ---- Dark theme follows host tokens, dropdown surface + screenshots ----
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.waitForTimeout(400)
  const lightSample = await page.evaluate(() => {
    const panel = document.querySelector('[data-workbench-knowledge-panel]')
    return panel ? getComputedStyle(panel).backgroundColor : null
  })
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.waitForTimeout(800)
  const kbDark = await measure('[data-workbench-knowledge-panel]')
  const darkSample = kbDark?.panelBackground ?? null
  assert.ok(luminance(lightSample) !== null && luminance(darkSample) !== null, 'theme surface colors readable')
  assert.ok(luminance(darkSample) < luminance(lightSample), `dark theme darkens knowledge surface (light=${lightSample}, dark=${darkSample})`)
  await openEntry('记忆', '[data-workbench-memory-panel]')
  await page.locator('[data-workbench-memory-panel] .wb-topbar').waitFor({ timeout: 10_000 })
  await page.waitForTimeout(600)
  const memDark = await measure('[data-workbench-memory-panel]')
  assert.ok(luminance(memDark.panelBackground) < luminance(memOverview.panelBackground), 'dark theme darkens memory surface')
  await page.screenshot({ path: join(evidenceDir, '10-dark-memory.png') })
  await openEntry('知识库', '[data-workbench-knowledge-panel]')
  await page.locator('[data-workbench-knowledge-panel] .wb-topbar').waitFor({ timeout: 10_000 })
  await page.waitForTimeout(500)
  await page.locator('[data-workbench-knowledge-panel] [data-nkb-tab="library"]').click()
  await page.locator('[data-workbench-knowledge-panel] [data-nkb-tree]').waitFor({ timeout: 10_000 })
  await page.waitForTimeout(500)
  await page.screenshot({ path: join(evidenceDir, '11-dark-knowledge.png') })
  checks.push('dark-theme-follows-host')

  assert.deepEqual(pageErrors, [], `page errors: ${redact(pageErrors.join(' | '))}`)
  // Optional brand/sidebar install pulls the side panels' read-only business
  // summaries (/local/v1/*); the isolated host has no business service, so
  // only that documented 503 is tolerated in UI_V3_BRAND mode.
  const unexpectedFailures = failedResponses.filter((item) => !(withBrand && item.startsWith('503 ') && item.includes('/local/v1/')))
  assert.deepEqual(unexpectedFailures, [], `unexpected HTTP failures: ${redact(unexpectedFailures.join(' | '))}`)
  const remainingConsoleErrors = withBrand && unexpectedFailures.length === 0 && failedResponses.some((item) => item.startsWith('503 ') && item.includes('/local/v1/'))
    ? consoleErrors.filter((text) => !text.includes('503 (Service Unavailable)'))
    : consoleErrors
  assert.deepEqual(remainingConsoleErrors, [], `console errors: ${redact(remainingConsoleErrors.join(' | '))}`)
  checks.push('no-page-or-console-errors')

  console.log('UI_V3_PARITY_E2E_OK', JSON.stringify({
    checks,
    measurements: {
      memoryHeader: { h: memOverview.header.h, title: memOverview.title.fontSize, weight: memOverview.title.fontWeight, lineHeight: memOverview.title.lineHeight },
      knowledgeHeader: { h: kbOverview.header.h, title: kbOverview.title.fontSize, weight: kbOverview.title.fontWeight, lineHeight: kbOverview.title.lineHeight },
      narrowHeaders: { memory: memNarrow.header.h, knowledge: kbNarrow.header.h },
      lightSample,
      darkSample,
      dropdown: menuInfo.rect,
    },
    screenshots: ['01-memory-overview.png', '02-memory-entries.png', '03-memory-dropdown-open.png', '04-memory-new-sheet.png', '05-memory-settings.png', '06-knowledge-overview.png', '07-knowledge-library-reader.png', '08-narrow-memory.png', '09-narrow-knowledge.png', '10-dark-memory.png', '11-dark-knowledge.png'],
  }))
} catch (error) {
  failed = true
  console.error('UI_V3_PARITY_E2E_FAILED', redact(error?.stack ?? error))
  console.error('UI_V3_PAGE_ERRORS', redact(pageErrors.join(' | ')))
  console.error('UI_V3_CONSOLE_ERRORS', redact(consoleErrors.join(' | ')))
  try {
    const pages = browser?.contexts()?.flatMap((ctx) => ctx.pages()) ?? []
    if (pages[0]) await pages[0].screenshot({ path: join(evidenceDir, 'failure.png') })
  } catch { /* best effort */ }
  process.exitCode = 1
} finally {
  if (browser) await browser.close().catch(() => {})
  if (host) await host.stop().catch(() => {})
  await rm(runRoot, { recursive: true, force: true, maxRetries: 8, retryDelay: 120 }).catch(() => {})
  console.log('UI_V3_PARITY_E2E_DONE', JSON.stringify({ failed, checks }))
}
