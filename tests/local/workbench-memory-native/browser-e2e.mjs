/**
 * Real-browser (Chrome headless via playwright-core) end-to-end evidence for
 * the official DSH Web Client + Host plugin `no996-workbench-memory`.
 *
 * Not auto-collected by `npm run test:local` (file name is not `*.test.mjs`);
 * run explicitly:
 *   node_modules/node/bin/node.exe --experimental-strip-types tests/local/workbench-memory-native/browser-e2e.mjs
 *
 * Uses only a temp DSH_HOME / workspace / data root under the OS temp dir.
 * The one-time login URL token stays in memory and is never printed or saved.
 * Screenshots are written to `.verify/p4-memory/` (git-ignored evidence).
 */
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { startOfficialHost } from '../../../server/native/index.ts'
import { createBrainService } from '../../../server/brain/index.ts'
import { createMemoryEngine } from '../../../server/memory-engine/index.ts'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '..', '..', '..')
const pluginDir = join(repoRoot, 'plugins', 'workbench-memory')
const l0Overlay = join(here, 'ui-l0.patch.yml')
const evidenceDir = join(repoRoot, '.verify', 'p4-memory')
const localNode = join(repoRoot, 'node_modules', 'node', 'bin', process.platform === 'win32' ? 'node.exe' : 'node')
const nodeExec = existsSync(localNode) ? localNode : process.execPath
const dshBin = join(repoRoot, 'node_modules', '@deepseek-ai', 'dsh', 'lib', 'bin.js')
const chromeExecutable =
  process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const conversationId = '8d2c5f0e-3a4b-4c5d-8e9f-0a1b2c3d4e5f'

function redact(text) {
  return String(text ?? '')
    .replace(/(token=)[^&#\s"'<>]+/gi, '$1[REDACTED]')
    .replace(/https?:\/\/[^\s"'<>]+/g, (value) => {
      try {
        const url = new URL(value)
        return `${url.protocol}//${url.host}/[REDACTED]`
      } catch {
        return '[URL]'
      }
    })
}

const runRoot = await mkdtemp(join(tmpdir(), 'no996-nwm-browser-'))
const dshHome = join(runRoot, 'dsh-home')
const workspaceDir = join(runRoot, 'workspace')
const dataRoot = join(runRoot, 'data')
const checks = []
let host
let browser
let failed = false

const check = (name) => {
  checks.push(name)
}

try {
  await mkdir(evidenceDir, { recursive: true })

  // ---- Seed real services (same BrainService / MemoryEngine) --------------
  const engineDir = join(dataRoot, 'workbench', 'memory-engine')
  await mkdir(engineDir, { recursive: true })
  const brain = createBrainService({ rootDir: dataRoot, principalId: 'local-owner' })
  const engine = createMemoryEngine({ rootDir: dataRoot, brain })
  const now = new Date().toISOString()
  await writeFile(
    join(engineDir, 'plugin-status.json'),
    JSON.stringify({
      id: 'no996-memory-engine',
    adapter: 'no996-workbench-memory',
      version: '0.1.0',
      pid: process.pid,
      loadedAt: now,
      heartbeatAt: now,
    }),
  )
  const seedSaved = await brain.saveDocument({
    type: 'preference',
    title: '种子记忆：朋友圈开头避免家人们',
    body: '写朋友圈开头时不要用“家人们”开头。',
    scope: 'workspace',
    privacy: 'internal',
    tags: ['seed', '写作偏好'],
    revisionNote: 'browser e2e seed',
  })
  const seedDoc = seedSaved.document
  await engine.saveSettings({ autoRecall: true, expectedRevision: 0 })
  const turn = await engine.prepareTurn({ conversationId, runId: 'run_browser_seed', text: '帮我写一条朋友圈开头' })
  assert.equal(turn.trace?.outcome, 'provided')
  await brain.proposalCreate({
    title: '待确认：公众号标题更克制',
    body: '公众号标题避免夸张感叹号，更克制。',
    scope: 'workspace',
    privacy: 'internal',
    sourceKind: 'manual',
    sourceText: '以后公众号标题克制一点，少用感叹号。',
    rationale: '浏览器端到端测试候选',
  })
  await brain.proposalCreate({
    title: '待拒绝：活动文案不要太夸张',
    body: '不应被接受的提案正文。',
    scope: 'personal',
    privacy: 'internal',
    sourceKind: 'manual',
    sourceText: '活动文案不要太夸张。',
    rationale: '浏览器端到端测试应被拒绝的候选',
  })
  engine.close()
  await rm(join(engineDir, 'plugin-status.json'), { force: true })
  check('seed-real-services')

  // ---- Official install into isolated Web profile -------------------------
  const start = () =>
    startOfficialHost({
      repoRoot,
      dshHome,
      workspaceDir,
      patches: [l0Overlay],
      env: { WORKBENCH_MEMORY_DATA_ROOT: dataRoot },
      startupTimeoutMs: 90_000,
    })
  const warm = await start()
  await warm.stop()
  const env = { ...process.env, DSH_HOME: dshHome, NO_COLOR: '1' }
  for (const key of Object.keys(env)) if (key.startsWith('DSH_') && key !== 'DSH_HOME') delete env[key]
  const install = spawnSync(nodeExec, [dshBin, 'plugin', '--profile', 'web', 'add', pluginDir], {
    cwd: workspaceDir,
    env,
    encoding: 'utf8',
    timeout: 180_000,
    windowsHide: true,
  })
  assert.equal(install.status, 0, `plugin install failed: ${redact(install.stderr).slice(-300)}`)
  check('official-bundle-install')

  host = await start()
  if (!existsSync(chromeExecutable)) throw new Error(`Chrome executable not found: ${chromeExecutable}`)
  browser = await chromium.launch({ executablePath: chromeExecutable, headless: true, args: ['--no-sandbox'] })
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()
  const pageErrors = []
  const consoleErrors = []
  page.on('pageerror', (error) => pageErrors.push(String(error).slice(0, 300)))
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text().slice(0, 300))
  })

  await page.goto(host.loginUrl, { waitUntil: 'domcontentloaded', timeout: 60_000 })
  await page.waitForTimeout(8000)

  // The plugin must NOT hijack the first screen / auto-select its panel.
  assert.equal(await page.locator('[data-workbench-memory-panel]').count(), 0, 'memory panel is not auto-selected')
  // Unified product name is 「记忆」 (no longer 「我的记忆」).
  const entry = page.getByRole('button', { name: '记忆', exact: true }).first()
  await entry.waitFor({ timeout: 20_000 })
  assert.equal(await page.getByRole('button', { name: '记忆', exact: true }).count(), 1, 'single sidebar entry')
  await entry.click()
  await page.locator('[data-workbench-memory-panel]').waitFor({ timeout: 20_000 })
  await page.waitForTimeout(1200)
  check('sidebar-entry-and-no-auto-select')

  const panel = page.locator('[data-workbench-memory-panel]')
  // v3: overview is the landing tab; settings is a PageHeader tab.
  await panel.locator('.wb-topbar').waitFor({ timeout: 10_000 })
  assert.equal(await panel.locator('[data-nwm-tab]').count(), 5, 'five top-level memory tabs in PageHeader')
  assert.equal(await panel.locator('select').count(), 0, 'no native select in memory panel')
  assert.equal(await panel.locator('.nwm-footer, .nwm-frame').count(), 0, 'no legacy footer or narrow frame')
  await page.locator('[data-nwm-overview]').waitFor({ timeout: 10_000 })
  await page.locator('[data-nwm-tab="settings"]').click()
  await page.waitForFunction(
    () => (document.querySelector('[data-workbench-memory-panel]')?.textContent ?? '').includes('原生每轮注入 · 在线'),
    null,
    { timeout: 10_000 },
  )
  const settingsText = await panel.innerText()
  assert.ok(settingsText.includes(dataRoot), 'settings displays injected data root')
  assert.ok(settingsText.includes('MyBrain 正式库'), 'settings shows MyBrain status')
  assert.ok(settingsText.includes('No996 Memory Engine'), 'settings shows Memory Engine status')
  assert.ok(settingsText.includes('原生每轮注入 · 在线'), 'native automation status replaces legacy heartbeat wording')
  assert.equal(settingsText.includes('自动召回未接入'), false, 'stale not-connected notice is removed')
  assert.equal(settingsText.includes('插件 no996-workbench-memory v'), false, 'legacy footer is removed')
  await page.locator('[data-nwm-tab="overview"]').click()
  await page.locator('[data-nwm-overview]').waitFor({ timeout: 10_000 })
  await page.locator('[data-nwm-stat="entries"]').click()
  await page.waitForTimeout(800)
  const text0 = await panel.innerText()
  assert.ok(text0.includes(seedDoc.title), 'panel lists seed memory')
  await page.screenshot({ path: join(evidenceDir, '01-memories.png') })
  check('real-status-and-list')

  // ---- Real search --------------------------------------------------------
  const search = page.locator('[data-nwm-field="search"]')
  await search.fill('家人们')
  await page.waitForTimeout(1000)
  const searchText = await panel.innerText()
  assert.ok(searchText.includes('搜索“家人们”'), 'search heading reflects query')
  assert.equal(await page.locator('.nwm-row').count(), 1, 'search returns only matching memory')
  assert.ok((await page.locator('.nwm-row').first().innerText()).includes(seedDoc.title))
  await page.screenshot({ path: join(evidenceDir, '02-search.png') })
  await search.fill('')
  await page.waitForTimeout(600)
  check('search')

  // ---- Version history ----------------------------------------------------
  await page.locator(`[data-doc-id="${seedDoc.id}"]`).click()
  await page.getByRole('button', { name: '版本历史' }).click()
  await page.waitForTimeout(800)
  const historyText = await panel.innerText()
  assert.ok(historyText.includes('版本历史'), 'history section appears')
  assert.ok(historyText.includes('共 1 个版本'), 'seed history has one revision')
  check('history-view')

  // ---- Create a new memory through the existing saveDocument route --------
  const newTitle = '浏览器新建：朋友圈开场更生活化'
  await page.getByRole('button', { name: '新建记忆', exact: true }).click()
  const sheet = page.locator('.wb-sheet[role="dialog"]')
  await sheet.waitFor({ timeout: 5000 })
  await page.locator('[data-nwm-field="title"]').fill(newTitle)
  await page.locator('[data-nwm-field="body"]').fill('朋友圈开头写具体生活场景，更口语化。')
  await sheet.locator('[data-nwm-field="scope"]').click()
  await page.locator('.wb-select__menu [data-wb-option="workspace"]').click()
  await page.locator('[data-nwm-field="tags"]').fill('浏览器测试, 写作偏好')
  await page.locator('[data-nwm-field="revisionNote"]').fill('通过官方面板新建')
  await page.locator('[data-nwm-action="save-document"]').click()
  await page.waitForFunction(
    () => (document.querySelector('[data-workbench-memory-panel]')?.textContent ?? '').includes('已新建记忆'),
    null,
    { timeout: 15_000 },
  )
  await page.waitForTimeout(900)
  const afterCreateText = await panel.innerText()
  assert.ok(afterCreateText.includes(newTitle), 'new memory shown after save')
  const statePath = join(dataRoot, 'MyBrain', '.brain', 'state.json')
  const state1 = JSON.parse(await readFile(statePath, 'utf8'))
  const createdDoc = Object.values(state1.documents).find((doc) => doc.title === newTitle)
  assert.ok(createdDoc, 'new memory persisted in MyBrain state.json via existing writer')
  assert.equal(createdDoc.scope, 'workspace')
  assert.equal(createdDoc.revision, 1)
  assert.ok(existsSync(join(dataRoot, 'MyBrain', 'memory', `${createdDoc.id}.md`)))
  await page.screenshot({ path: join(evidenceDir, '03-created.png') })
  check('create-via-existing-save')

  // ---- Edit scope personal/workspace -> project through CAS save ----------
  await page.getByRole('button', { name: '编辑 / 改范围' }).click()
  await sheet.waitFor({ timeout: 5000 })
  await sheet.locator('[data-nwm-field="scope"]').click()
  await page.locator('.wb-select__menu [data-wb-option="project"]').click()
  await page.locator('[data-nwm-field="projectId"]').fill('project_demo_ui')
  await page.locator('[data-nwm-field="revisionNote"]').fill('改为项目作用域')
  await page.locator('[data-nwm-action="save-document"]').click()
  await page.waitForFunction(
    () => (document.querySelector('[data-workbench-memory-panel]')?.textContent ?? '').includes('已保存'),
    null,
    { timeout: 15_000 },
  )
  await page.waitForTimeout(900)
  const afterEditText = await panel.innerText()
  assert.ok(afterEditText.includes('项目 · project_demo_ui'), 'detail shows updated project scope')
  assert.ok(afterEditText.includes('V2'), 'detail shows new revision')
  const state2 = JSON.parse(await readFile(statePath, 'utf8'))
  const editedDoc = state2.documents[createdDoc.id]
  assert.equal(editedDoc.scope, 'project')
  assert.equal(editedDoc.projectId, 'project_demo_ui')
  assert.equal(editedDoc.revision, 2)
  check('edit-scope-cas-save')

  // ---- Proposal accept / reject through existing proposalReview -----------
  await page.locator('[data-nwm-tab="proposals"]').click()
  await page.waitForTimeout(600)
  assert.equal(await page.locator('.nwm-proposal').count(), 2, 'two pending proposals listed')
  await page.screenshot({ path: join(evidenceDir, '04-proposals.png') })
  const acceptCard = page.locator('.nwm-proposal').filter({ hasText: '待确认：公众号标题更克制' })
  await acceptCard.locator('[data-nwm-action="accept"]').click()
  await page.waitForFunction(
    () => (document.querySelector('[data-workbench-memory-panel]')?.textContent ?? '').includes('已接受提案'),
    null,
    { timeout: 15_000 },
  )
  await page.waitForTimeout(900)
  const rejectCard = page.locator('.nwm-proposal').filter({ hasText: '待拒绝：活动文案不要太夸张' })
  await rejectCard.locator('[data-nwm-action="reject"]').click()
  await page.waitForFunction(
    () => (document.querySelector('[data-workbench-memory-panel]')?.textContent ?? '').includes('已拒绝该提案'),
    null,
    { timeout: 15_000 },
  )
  await page.waitForTimeout(1000)
  const afterProposalsText = await panel.innerText()
  assert.ok(afterProposalsText.includes('没有待确认的提案'), 'pending list empties after review')
  assert.ok(afterProposalsText.includes('已拒绝'), 'rejected receipt shown')
  const state3 = JSON.parse(await readFile(statePath, 'utf8'))
  assert.ok(Object.values(state3.documents).some((doc) => doc.title === '待确认：公众号标题更克制'), 'accepted proposal became a formal memory')
  assert.ok(!Object.values(state3.documents).some((doc) => doc.title === '待拒绝：活动文案不要太夸张'), 'rejected proposal did not become a memory')
  const docTitles = Object.values(state3.documents).map((doc) => doc.title)
  assert.ok(docTitles.includes('待确认提案：朋友圈少用形容词') === false, 'unrelated older data absent in fresh root')
  await page.screenshot({ path: join(evidenceDir, '05-proposals-reviewed.png') })
  check('proposal-accept-reject')

  // ---- Recall traces read-only + conversation binding lookup --------------
  await page.locator('[data-nwm-tab="traces"]').click()
  await page.waitForTimeout(1200)
  const tracesText = await page.locator('.nwm-traces').innerText()
  assert.ok(tracesText.includes('召回 traces · 只读审计'), 'traces panel heading')
  assert.ok(tracesText.includes(seedDoc.title), 'trace shows actually-provided seed memory')
  assert.ok(tracesText.includes('已提供'), 'trace outcome label')
  assert.ok(tracesText.includes(conversationId), 'trace shows conversation id')
  await page.screenshot({ path: join(evidenceDir, '06-traces.png') })
  await page.locator('.nwm-traces .wb-link.nwm-mono').first().click()
  await page.locator('[data-nwm-action="lookup-binding"]').click()
  await page.waitForTimeout(800)
  const bindingText = await page.locator('.nwm-traces').innerText()
  assert.ok(bindingText.includes('rev 0'), 'binding query shows revision')
  assert.ok(bindingText.includes('通用（未绑定任何范围）'), 'binding query shows empty scope')
  check('traces-and-binding-readonly')

  // ---- Auto-memory settings: official Switch rows + Input + save ----------
  const autoSettings = page.locator('[data-workbench-memory-auto-settings]').first()
  await page.waitForFunction(
    () => !document.querySelector('[data-workbench-memory-auto-settings] [data-nwm-auto-setting="retentionDays"]')?.disabled,
    null,
    { timeout: 10_000 },
  )
  const aggregateSwitch = autoSettings.locator('[data-nwm-auto-setting="autoAggregate"] [role="switch"]').first()
  assert.equal(await aggregateSwitch.getAttribute('aria-checked'), 'false', 'autoAggregate switch starts off')
  await aggregateSwitch.click()
  await autoSettings.locator('[data-nwm-auto-setting="retentionDays"]').fill('9')
  await autoSettings.locator('[data-nwm-action="save-auto-settings"]').click()
  await page.locator('[data-nwm-auto-settings-notice]').first().waitFor({ state: 'visible', timeout: 8000 })
  assert.ok((await page.locator('[data-nwm-auto-settings-notice]').first().innerText()).includes('自动记忆设置已保存'), 'auto settings save notice shown')
  const autoPersisted = await page.evaluate(async () => {
    const res = await fetch('/api/workbench-memory/auto/overview')
    return res.ok ? res.json() : null
  })
  assert.equal(autoPersisted?.settings?.autoAggregate, true, 'autoAggregate persisted via Host')
  assert.equal(autoPersisted?.settings?.retentionDays, 9, 'retentionDays persisted via Host')
  check('auto-memory-settings-v3-switch')

  // ---- Narrow viewport layout sanity (responsive, still usable) -----------
  await page.setViewportSize({ width: 820, height: 1000 })
  await page.locator('[data-nwm-tab="memories"]').click()
  await page.waitForTimeout(500)
  const narrowBack = page.locator('[data-nwm-secondary-back]')
  if (await narrowBack.count()) {
    await narrowBack.click()
    await page.locator('.nwm-row').first().waitFor({ timeout: 5000 })
  }
  await page.locator('.nwm-row').first().click()
  await page.locator('[data-nwm-secondary-back]').waitFor({ timeout: 5000 })
  await page.screenshot({ path: join(evidenceDir, '07-narrow.png') })
  check('narrow-viewport-render')

  // ---- No auto module/seed insertion: panel data matches injected root ----
  assert.deepEqual(pageErrors, [], `page errors: ${redact(pageErrors.join(' | '))}`)
  assert.deepEqual(consoleErrors, [], `console errors: ${redact(consoleErrors.join(' | '))}`)
  check('no-page-or-console-errors')

  console.log('BROWSER_E2E_OK', JSON.stringify({ checks, screenshots: ['01-memories.png', '02-search.png', '03-created.png', '04-proposals.png', '05-proposals-reviewed.png', '06-traces.png', '07-narrow.png'], pageErrors: pageErrors.length, consoleErrors: consoleErrors.length }))
} catch (error) {
  failed = true
  console.error('BROWSER_E2E_FAILED', redact(error?.stack ?? error))
  try {
    if (browser) {
      const pages = browser.contexts().flatMap((ctx) => ctx.pages())
      if (pages[0]) await pages[0].screenshot({ path: join(evidenceDir, 'browser-e2e-failure.png') })
    }
  } catch {
    // best effort evidence only
  }
  process.exitCode = 1
} finally {
  if (browser) await browser.close().catch(() => {})
  if (host) await host.stop().catch(() => {})
  await rm(runRoot, { recursive: true, force: true }).catch(() => {})
  console.log('BROWSER_E2E_DONE', JSON.stringify({ failed, checks }))
}
