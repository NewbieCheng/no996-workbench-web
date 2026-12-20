/**
 * Phase-1 M1 dual-install real-browser E2E (official DSH Web Host + bundles
 * `no996-workbench-memory` AND `no996-workbench-knowledge`, no model call).
 *
 *   node_modules/node/bin/node.exe --experimental-strip-types tests/local/workbench-first-phase/browser-e2e.mjs
 *
 * Covers: both sidebar entries (each exactly one), both configured through
 * their own native setup UI, memory UI create/search + pending proposal count,
 * a seeded persisted official session opened from the sidebar, the REAL native
 * Session panel (conversation.chat.aside) rendering both plugin sections
 * (`no996.memory.summary` + `no996.knowledge.summary`) with real binding,
 * external 04 README edit auto-refreshing the knowledge right rail <=5s,
 * right-rail "打开知识库" intent selecting the main panel & focusing the bound
 * project, 820px narrow + prefers-color-scheme dark, zero page/console errors.
 *
 * All state is under a fresh OS temp directory (DSH_HOME, workspace, data root,
 * sessions fixture); screenshots go to `.verify/qa-phase1/first-phase-browser/`.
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
const pluginMemory = join(repoRoot, 'plugins', 'workbench-memory')
const pluginKnowledge = join(repoRoot, 'plugins', 'workbench-knowledge')
const l0Overlay = join(repoRoot, 'tests', 'local', 'workbench-memory-native', 'ui-l0.patch.yml')
const evidenceDir = join(repoRoot, '.verify', 'qa-phase1', 'first-phase-browser')
const localNode = join(repoRoot, 'node_modules', 'node', 'bin', process.platform === 'win32' ? 'node.exe' : 'node')
const nodeExec = existsSync(localNode) ? localNode : process.execPath
const dshBin = join(repoRoot, 'node_modules', '@deepseek-ai', 'dsh', 'lib', 'bin.js')
const chromeExecutable = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const SESSION_ID = '8d2c5f0e-3a4b-4c5d-8e9f-0a1b2c3d4e5f'
const SKILLS_DIR = '08-AI工具与工作流/01-Skills技能库'

function redact(text) {
  return String(text ?? '')
    .replace(/(token=)[^&#\s"'<>]+/gi, '$1[REDACTED]')
    .replace(/https?:\/\/[^\s"'<>]+/g, (value) => {
      try { const url = new URL(value); return `${url.protocol}//${url.host}/[REDACTED]` } catch { return '[URL]' }
    })
}
// Fixture path encoding copied from the lead's isolated session-persistence probe.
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

const runRoot = await mkdtemp(join(tmpdir(), 'no996-phase1-browser-'))
const dshHome = join(runRoot, 'dsh-home')
const workspaceDir = join(runRoot, 'workspace')
const spaceData = join(runRoot, 'data')
const knowledgeRoot = join(spaceData, '超级AI助理')
const sessionsRoot = join(dshHome, 'sessions')
const checks = []
const measurements = {}
const pageErrors = []
const consoleErrors = []
let host
let browser
let failed = false

async function exists(path) { try { await stat(path); return true } catch { return false } }

try {
  await mkdir(workspaceDir, { recursive: true })
  await mkdir(spaceData, { recursive: true })
  await mkdir(evidenceDir, { recursive: true })

  // ---- Seed an isolated persisted official session (header + one completed user turn, no model reply) ----
  const sessionDir = join(sessionsRoot, projectKey(workspaceDir), encodeSegment(SESSION_ID))
  await mkdir(sessionDir, { recursive: true })
  const t0 = Date.now()
  const header = { type: 'session', version: 4, id: SESSION_ID, createdAt: t0, cwd: workspaceDir, isSeeded: false, delegationDepth: 0 }
  const events = [
    { type: 'turn/start', seq: 0, time: t0, data: { turn: 1 } },
    { type: 'user/message', seq: 1, time: t0 + 1, surfaceOp: 'append', data: { id: 'msg_qa_dual_user_1', role: 'user', content: [{ type: 'text', text: '把官网改版的下一步同步到知识库。' }], source: { kind: 'user' } } },
    { type: 'turn/end', seq: 2, time: t0 + 2, data: { turn: 1, reason: { kind: 'completed' } } },
  ]
  await writeFile(join(sessionDir, 'session.v4.jsonl'), `${[header, ...events].map((x) => JSON.stringify(x)).join('\n')}\n`, 'utf8')
  const sessionPatch = join(runRoot, 'sessions.patch.yml')
  await writeFile(sessionPatch, `- id: session-persistence-jsonl\n  config:\n    root: '${sessionsRoot.replace(/'/g, "''")}'\n    compression: none\n`, 'utf8')
  checks.push('seed-isolated-official-session-fixture')

  // Both plugin roots are left unconfigured so each must be configured through its own native UI.
  for (const key of ['WORKBENCH_KNOWLEDGE_DATA_ROOT', 'NO996_WORKBENCH_DATA_ROOT', 'WORKBENCH_DATA_ROOT', 'WORKBENCH_MEMORY_DATA_ROOT', 'NO996_KNOWLEDGE_SETTINGS_DIR', 'NO996_MEMORY_SETTINGS_DIR']) delete process.env[key]
  const hostEnv = {
    NO996_MEMORY_SETTINGS_DIR: join(runRoot, 'settings-mem'),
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
  const install = spawnSync(nodeExec, [dshBin, 'plugin', '--profile', 'web', 'add', pluginMemory, pluginKnowledge], { cwd: workspaceDir, env: cliEnv, encoding: 'utf8', timeout: 180_000, windowsHide: true })
  assert.equal(install.status, 0, `dual bundle install failed: ${redact(install.stderr).slice(-400)}`)
  const profilePkg = JSON.parse(await readFile(join(dshHome, 'profiles', 'web', 'package.json'), 'utf8'))
  assert.ok(profilePkg.dsh.profile.bundles.includes('no996-workbench-memory') && profilePkg.dsh.profile.bundles.includes('no996-workbench-knowledge'), 'both bundles registered in the temp profile')
  checks.push('official-bundles-installed-both')

  host = await start()
  browser = await chromium.launch({ executablePath: chromeExecutable, headless: true, args: ['--no-sandbox'] })
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()
  page.on('pageerror', (error) => pageErrors.push(String(error).slice(0, 300)))
  page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text().slice(0, 300)) })
  page.on('dialog', (dialog) => { void dialog.accept().catch(() => {}) })

  await page.goto(host.loginUrl, { waitUntil: 'domcontentloaded', timeout: 60_000 })
  await page.waitForTimeout(7500)

  const api = async (prefix, path, body) => page.evaluate(async ({ prefix, path, body }) => {
    const res = await fetch(`/api/${prefix}${path}`, { method: body === undefined ? 'GET' : 'POST', credentials: 'same-origin', headers: body === undefined ? undefined : { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) })
    const text = await res.text()
    let json = null
    try { json = JSON.parse(text) } catch {}
    return { status: res.status, json, text }
  }, { prefix, path, body })

  // ---- 1. Exactly one sidebar entry each, no panel auto-selected -------------
  assert.equal(await page.locator('[data-workbench-memory-panel]').count(), 0, 'memory panel not auto-selected')
  assert.equal(await page.locator('[data-workbench-knowledge-panel]').count(), 0, 'knowledge panel not auto-selected')
  assert.equal(await page.getByRole('button', { name: '记忆', exact: true }).count(), 1, 'exactly one sidebar entry 记忆')
  assert.equal(await page.getByRole('button', { name: '知识库', exact: true }).count(), 1, 'exactly one sidebar entry 知识库')
  await page.screenshot({ path: join(evidenceDir, '01-dual-home.png') })
  checks.push('two-sidebar-entries-exactly-once-no-auto-select')

  // ---- 2. Memory UI: unconfigured -> setup via native panel -> create -> search ----
  await page.getByRole('button', { name: '记忆', exact: true }).first().click()
  await page.locator('[data-workbench-memory-panel]').waitFor({ timeout: 15_000 })
  const memPanel = page.locator('[data-workbench-memory-panel]')
  // Unconfigured landing: a quiet overview with one setup action opens the data-root form.
  const memSetupAction = page.locator('[data-nwm-action="setup-root"]')
  await memSetupAction.waitFor({ timeout: 10_000 })
  await memSetupAction.click()
  await page.locator('[data-nwm-field="data-root"]').waitFor({ timeout: 10_000 })
  await page.locator('[data-nwm-field="data-root"]').fill(spaceData)
  await page.locator('[data-nwm-action="save-config"]').click()
  await page.waitForFunction(() => document.querySelector('[data-workbench-memory-panel]')?.getAttribute('data-nwm-root-source') === 'settings', null, { timeout: 15_000 })
  await page.waitForTimeout(800)
  const memTitle = '双装测试记忆：朋友圈开头讲具体场景'
  await page.locator('[data-nwm-action="new-memory"]').click()
  await page.locator('[data-nwm-field="title"]').waitFor({ timeout: 5000 })
  await page.locator('[data-nwm-field="title"]').fill(memTitle)
  await page.locator('[data-nwm-field="body"]').fill('朋友圈开头直接写当天发生的具体场景，不用“家人们”开头。')
  await page.locator('.wb-sheet [data-nwm-field="scope"]').click()
  await page.locator('.wb-select__menu [data-wb-option="workspace"]').click()
  await page.locator('[data-nwm-action="save-document"]').click()
  await page.waitForFunction(() => (document.querySelector('[data-workbench-memory-panel]')?.textContent ?? '').includes('已新建记忆'), null, { timeout: 15_000 })
  await page.waitForTimeout(800)
  const memStatePath = join(spaceData, 'MyBrain', '.brain', 'state.json')
  const memState = JSON.parse(await readFile(memStatePath, 'utf8'))
  assert.ok(Object.values(memState.documents).some((d) => d.title === memTitle), 'memory created through the native panel persisted in MyBrain state.json')
  assert.ok((await memPanel.innerText()).includes(memTitle), 'created memory listed in the panel')
  await page.locator('[data-nwm-field="search"]').fill('家人们')
  await page.waitForTimeout(900)
  assert.ok((await page.locator('.nwm-row').first().innerText()).includes(memTitle), 'memory search finds the new item')
  await page.locator('[data-nwm-field="search"]').fill('')
  await page.waitForTimeout(500)
  const memSettingsFile = join(runRoot, 'settings-mem', 'no996-workbench-memory.json')
  assert.equal(resolve(JSON.parse(await readFile(memSettingsFile, 'utf8')).dataRoot), resolve(spaceData), 'memory data root persisted to its settings file')
  // One pending proposal so the right rail has a real pending count.
  const memProposal = await api('workbench-memory', '/brain/proposal/create', { title: '双装待审提案：活动文案不过度承诺', body: '活动文案不夸大效果。', scope: 'personal', privacy: 'internal', sourceKind: 'manual', sourceText: '活动文案别过度承诺。', rationale: 'dual e2e pending proposal' })
  assert.equal(memProposal.status, 200, JSON.stringify(memProposal.json).slice(0, 200))
  await page.screenshot({ path: join(evidenceDir, '02-memory-configured-created.png') })
  checks.push('memory-ui-setup-create-search-persisted')

  // ---- 3. Knowledge UI: setup via native panel -> confirm 11 dirs ----
  await page.getByRole('button', { name: '知识库', exact: true }).first().click()
  await page.locator('[data-workbench-knowledge-panel]').waitFor({ timeout: 15_000 })
  const kbSetupGuide = page.locator('[data-nkb-action="setup-root"]')
  await kbSetupGuide.waitFor({ timeout: 10_000 })
  await kbSetupGuide.click()
  await page.locator('[data-nkb-root-input]').fill(knowledgeRoot)
  await page.locator('[data-nkb-preview-btn]').click()
  await page.locator('[data-nkb-preview]').waitFor({ timeout: 10_000 })
  assert.equal(await page.locator('[data-nkb-dir]').count(), 11, 'knowledge setup previews 11 directories')
  await page.locator('[data-nkb-confirm-btn]').click()
  await page.locator('[data-nkb-tab="home"]').waitFor({ timeout: 20_000 })
  await page.waitForFunction(() => document.querySelector('[data-workbench-knowledge-panel]')?.getAttribute('data-nkb-state') === 'ready', null, { timeout: 15_000 })
  for (const name of ['00-总控台', '04-业务项目', '08-AI工具与工作流', '10-历史归档']) {
    assert.equal((await stat(join(knowledgeRoot, name))).isDirectory(), true, `${name} created through knowledge setup UI`)
  }
  const kbSettingsFile = join(runRoot, 'settings-kb', 'no996-workbench-knowledge.json')
  assert.equal(resolve(JSON.parse(await readFile(kbSettingsFile, 'utf8')).dataRoot), resolve(knowledgeRoot))
  const kbPanel = page.locator('[data-workbench-knowledge-panel]')

  // Real project + delivery + document + per-session binding (same-origin authenticated routes).
  const projRes = await api('workbench-knowledge', '/project/create', { name: '官网改版', category: '04-客户交付', goal: '本地优先，先完成官网改版', owner: '老板', next: '确认终稿并发布' })
  assert.equal(projRes.status, 200, projRes.text.slice(0, 300))
  const projectId = projRes.json.project.id
  const projectRel = projRes.json.project.rel
  const deliverableRel = `${projectRel}/05-成果与交付/官网改版方案.md`
  const createdDoc = await api('workbench-knowledge', '/document/create', { dir: `${projectRel}/05-成果与交付`, name: '官网改版方案.md', content: '# 官网改版方案\n\n交付正文：本地优先。\n' })
  assert.equal(createdDoc.status, 200, createdDoc.text.slice(0, 300))
  assert.equal((await api('workbench-knowledge', '/delivery/set', { projectId, rel: deliverableRel })).status, 200)
  const bindingRes = await api('workbench-knowledge', '/session/binding/set', { sessionId: SESSION_ID, projectId, pinned: [deliverableRel] })
  assert.equal(bindingRes.status, 200, bindingRes.text.slice(0, 300))
  // A skill so the right rail skills quick action / main skills list has real data.
  const skillDir = join(knowledgeRoot, ...SKILLS_DIR.split('/'), '会议纪要教练')
  await mkdir(skillDir, { recursive: true })
  await writeFile(join(skillDir, 'SKILL.md'), '---\nname: 会议纪要教练\ndescription: 把会议记录整理成决策、待办与负责人\nversion: 1.0.0\n---\n\n# 会议纪要教练\n\n只整理纪要，不执行任何脚本。\n')
  await api('workbench-knowledge', '/sync', {})
  await kbPanel.locator('[data-nkb-tab="projects"]').click()
  await kbPanel.locator(`[data-nkb-project-id="${projectId}"]`).waitFor({ timeout: 10_000 })
  await page.screenshot({ path: join(evidenceDir, '03-knowledge-configured-dual.png') })
  checks.push('knowledge-ui-setup-project-delivery-binding-skill')

  // ---- 4. Open the seeded persisted session -> REAL native Session panel with both sections ----
  // (the knowledge main panel unmounts while the Chat View is active, so record its revision first)
  const mainRevisionBeforeConversation = await kbPanel.getAttribute('data-nkb-revision')
  const row = page.locator(`[data-row-key*="${SESSION_ID}"]`).first()
  await row.waitFor({ timeout: 10_000 })
  await row.click()
  await sleep(2800)
  const toggle = page.locator('[data-session-panel-toggle]').first()
  await toggle.waitFor({ timeout: 10_000 })
  if ((await toggle.getAttribute('aria-expanded')) !== 'true') {
    await toggle.click()
    await sleep(1500)
  }
  await page.locator('[data-session-panel]').first().waitFor({ timeout: 8000 })
  const sections = await page.locator('[data-session-panel-section]').evaluateAll((els) => els.map((e) => e.getAttribute('data-session-panel-section')))
  assert.equal(sections.filter((id) => id === 'no996.memory.summary').length, 1, `exactly one memory section in Session panel (${JSON.stringify(sections)})`)
  assert.equal(sections.filter((id) => id === 'no996.knowledge.summary').length, 1, `exactly one knowledge section in Session panel (${JSON.stringify(sections)})`)
  assert.ok(sections.some((id) => String(id).includes('environment')), 'official environment section remains present')

  const memSummary = page.locator('[data-workbench-memory-summary]')
  const kbSummary = page.locator('[data-nkb-sidebar-summary]')
  await memSummary.waitFor({ timeout: 10_000 })
  await kbSummary.waitFor({ timeout: 10_000 })
  await page.waitForFunction(() => document.querySelector('[data-workbench-memory-summary]')?.getAttribute('data-nwm-side-state') === 'ready', null, { timeout: 10_000 })
  await page.waitForFunction(() => document.querySelector('[data-nkb-sidebar-summary]')?.getAttribute('data-nkb-side-state') === 'bound', null, { timeout: 10000 })
  const memSection = page.locator('[data-session-panel-section="no996.memory.summary"]').first()
  await memSection.waitFor({ timeout: 10_000 })
  const autoRow = memSection.locator('[data-activity-item="auto"]').first()
  if ((await autoRow.getAttribute('data-expanded')) !== 'true') {
    await autoRow.locator('button').first().click()
    await sleep(300)
  }
  const memSummaryText = await memSection.innerText()
  for (const expected of ['自动记忆', '原生每轮注入', '会话记忆作用域', '待审提案']) {
    assert.ok(memSummaryText.includes(expected), `memory right rail shows ${expected}: ${memSummaryText.replace(/\s+/g, ' ').slice(0, 320)}`)
  }
  const pendingRow = memSection.locator('[data-activity-item="pending"]').first()
  await pendingRow.waitFor({ timeout: 10_000 })
  await page.waitForFunction(
    () => document.querySelector('[data-session-panel-section="no996.memory.summary"] [data-activity-item="pending"]')?.textContent?.includes('1 条'),
    null,
    { timeout: 10_000 },
  )
  assert.ok((await pendingRow.innerText()).includes('1 条'), 'pending proposal count is the real pending count')
  await page.waitForFunction(() => document.querySelector('[data-nwm-side-action="pause"]')?.disabled === false, null, { timeout: 10_000 })
  assert.equal(await memSummary.locator('[data-nwm-side-action="pause"]').isDisabled(), false, '暂停本次 is wired to the native turn service')
  assert.ok(/暂停本次/.test((await memSummary.locator('[data-nwm-side-action="pause"]').getAttribute('aria-label')) || ''), 'pause control announces 暂停本次')
  const kbSummaryText = await kbSummary.innerText()
  assert.equal(await kbSummary.getAttribute('data-nkb-side-session'), SESSION_ID, 'knowledge summary receives the real sessionId')
  // The summary polls the Host independently and may already be ahead of the revision seen on the
  // main panel before leaving it; it must never be behind, and after re-opening both must agree.
  const rightRailRevisionAtOpen = Number(await kbSummary.getAttribute('data-nkb-side-revision'))
  assert.ok(rightRailRevisionAtOpen >= Number(mainRevisionBeforeConversation), `right rail revision ${rightRailRevisionAtOpen} >= main revision recorded before conversation ${mainRevisionBeforeConversation}`)
  measurements.rightRailRevisionAtOpen = rightRailRevisionAtOpen
  for (const expected of ['官网改版', '确认终稿并发布', '官网改版方案.md']) {
    assert.ok(kbSummaryText.includes(expected), `knowledge right rail shows real binding field ${expected}: ${kbSummaryText.replace(/\s+/g, ' ').slice(0, 300)}`)
  }
  assert.equal(await kbSummary.locator(`[data-nkb-side-open-delivery="${deliverableRel}"]`).count(), 1, 'right rail offers the designated latest delivery')
  assert.equal(await kbSummary.locator(`[data-nkb-side-pinned-item="${deliverableRel}"]`).count(), 1, 'right rail lists the pinned document')
  await page.screenshot({ path: join(evidenceDir, '04-native-session-panel-both-sections.png') })
  checks.push('native-session-panel-both-sections-real-binding')

  // ---- 5. External README edit -> knowledge right rail updates automatically <=5s (no manual refresh) ----
  const readmePath = join(knowledgeRoot, ...projectRel.split('/'), '00-项目说明', 'README.md')
  const readmeBefore = await readFile(readmePath, 'utf8')
  assert.ok(readmeBefore.includes('确认终稿并发布'))
  const newNext = '已由外部更新-下一步（右栏自动刷新）'
  const tEdit = Date.now()
  await writeFile(readmePath, readmeBefore.replace('确认终稿并发布', newNext), 'utf8')
  await page.waitForFunction((expected) => (document.querySelector('[data-nkb-sidebar-summary]')?.innerText ?? '').includes(expected), newNext, { timeout: 5000, polling: 100 })
  measurements.rightRailExternalRefreshMs = Date.now() - tEdit
  assert.ok(measurements.rightRailExternalRefreshMs <= 5000, `right rail refreshed in ${measurements.rightRailExternalRefreshMs}ms`)
  await page.waitForTimeout(500)
  assert.ok((await kbSummary.innerText()).includes(newNext), 'right-rail next step reflects the external edit')
  assert.ok((await kbSummary.innerText()).includes(deliverableRel.split('/').pop()), 'formal delivery unchanged by the external README edit')
  assert.ok((await memSection.innerText()).includes('原生每轮注入'), 'memory right rail stays rendered with native status after knowledge refresh')
  await page.screenshot({ path: join(evidenceDir, '05-right-rail-after-external-edit.png') })
  checks.push(`right-rail-auto-refresh-${measurements.rightRailExternalRefreshMs}ms`)

  // ---- 6. Right-rail intent "打开知识库": module-level intent -> main panel focused on the bound project ----
  const sideRevisionBeforeIntent = await kbSummary.getAttribute('data-nkb-side-revision')
  const openKb = kbSummary.locator('[data-nkb-side-open]')
  await openKb.click()
  await kbPanel.waitFor({ timeout: 10_000 })
  await page.waitForFunction(() => document.querySelector('[data-workbench-knowledge-panel]')?.getAttribute('data-nkb-state') === 'ready', null, { timeout: 10_000 })
  // Bound-project intent lands on the 项目 tab with the project card focused (data-nkb-target).
  const targetCard = kbPanel.locator(`[data-nkb-project-id="${projectId}"][data-nkb-target="true"]`)
  await targetCard.waitFor({ timeout: 10_000 })
  await page.waitForFunction((rev) => (document.querySelector('[data-workbench-knowledge-panel]')?.getAttribute('data-nkb-revision') ?? '') >= rev, sideRevisionBeforeIntent, { timeout: 8000 })
  const mainRevisionAfterIntent = await kbPanel.getAttribute('data-nkb-revision')
  assert.ok(Number(mainRevisionAfterIntent) >= Number(sideRevisionBeforeIntent), `main panel revision ${mainRevisionAfterIntent} not behind right-rail revision ${sideRevisionBeforeIntent}`)
  measurements.mainRevisionAfterIntent = mainRevisionAfterIntent
  measurements.rightRailRevisionBeforeIntent = sideRevisionBeforeIntent
  assert.equal(await kbPanel.locator('[data-nkb-tab="projects"]').getAttribute('aria-selected'), 'true', 'intent selected the 项目 tab')
  assert.ok((await targetCard.innerText()).includes(newNext), 'knowledge main panel shows the externally updated next step')
  assert.equal(await targetCard.locator(`[data-nkb-open-delivery="${deliverableRel}"]`).count(), 1, 'project card shows the designated delivery button')
  await page.screenshot({ path: join(evidenceDir, '06-right-rail-intent-opened-knowledge-project.png') })
  checks.push('right-rail-open-knowledge-intent-focuses-bound-project')

  // ---- 7. Memory main panel still works after opening knowledge (dual coexistence) ----
  await page.getByRole('button', { name: '记忆', exact: true }).first().click()
  await page.locator('[data-workbench-memory-panel]').waitFor({ timeout: 10_000 })
  await page.waitForTimeout(800)
  // The landing is an overview-first index; open the entries list to see the real memory again.
  await page.locator('[data-nwm-stat="entries"]').click()
  await page.waitForFunction((title) => (document.querySelector('[data-workbench-memory-panel]')?.textContent ?? '').includes(title), memTitle, { timeout: 10_000 })
  assert.ok((await memPanel.innerText()).includes(memTitle), 'memory panel still lists its memory after knowledge interaction')
  await page.screenshot({ path: join(evidenceDir, '07-memory-panel-after-dual.png') })
  checks.push('memory-panel-coexists-after-knowledge')

  // ---- 8. 820px narrow + dark color scheme: both native panels remain visible/usable ----
  await page.setViewportSize({ width: 820, height: 1000 })
  await page.waitForTimeout(900)
  assert.ok(await memPanel.isVisible(), 'memory panel visible at 820px')
  const memBox = await memPanel.boundingBox()
  assert.ok(memBox && memBox.width <= 820 && memBox.height > 200, `memory panel fits 820px viewport (${JSON.stringify(memBox)})`)
  await page.screenshot({ path: join(evidenceDir, '08-narrow-820-memory.png') })
  await page.getByRole('button', { name: '知识库', exact: true }).first().click()
  await page.locator('[data-workbench-knowledge-panel]').waitFor({ timeout: 10_000 })
  await page.waitForTimeout(900)
  assert.ok(await kbPanel.isVisible(), 'knowledge panel visible at 820px')
  const kbBox = await kbPanel.boundingBox()
  assert.ok(kbBox && kbBox.width <= 820 && kbBox.height > 200, `knowledge panel fits 820px viewport (${JSON.stringify(kbBox)})`)
  await page.screenshot({ path: join(evidenceDir, '09-narrow-820-knowledge.png') })

  await page.setViewportSize({ width: 1440, height: 900 })
  await page.waitForTimeout(600)
  const lum = (color) => { const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(color ?? ''); return m ? Number(m[1]) * 0.2126 + Number(m[2]) * 0.7152 + Number(m[3]) * 0.0722 : null }
  const surfaceBg = (sel) => page.evaluate((s) => { const root = document.querySelector(s); const el = root?.querySelector('.wb-page') ?? root; return el ? getComputedStyle(el).backgroundColor : null }, sel)
  const kbLight = await surfaceBg('[data-workbench-knowledge-panel]')
  await page.getByRole('button', { name: '记忆', exact: true }).first().click()
  await page.locator('[data-workbench-memory-panel]').waitFor({ timeout: 10_000 })
  await page.waitForTimeout(700)
  const memLight = await surfaceBg('[data-workbench-memory-panel]')
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.waitForTimeout(1000)
  const memDark = await surfaceBg('[data-workbench-memory-panel]')
  assert.ok(await memPanel.isVisible(), 'memory panel visible in dark')
  await page.screenshot({ path: join(evidenceDir, '10-dark-memory.png') })
  await page.getByRole('button', { name: '知识库', exact: true }).first().click()
  await page.locator('[data-workbench-knowledge-panel]').waitFor({ timeout: 10_000 })
  await page.waitForTimeout(900)
  const kbDark = await surfaceBg('[data-workbench-knowledge-panel]')
  assert.ok(await kbPanel.isVisible(), 'knowledge panel visible in dark')
  await page.screenshot({ path: join(evidenceDir, '11-dark-knowledge.png') })
  // The official theme flips prefers-color-scheme; plugin surfaces should darken with semantic tokens.
  if (lum(memLight) !== null && lum(memDark) !== null && memLight !== memDark) {
    assert.ok(lum(memDark) <= lum(memLight), `memory surface darkens (${memLight} -> ${memDark})`)
  }
  if (lum(kbLight) !== null && lum(kbDark) !== null && kbLight !== kbDark) {
    assert.ok(lum(kbDark) <= lum(kbLight), `knowledge surface darkens (${kbLight} -> ${kbDark})`)
  }
  measurements.darkSurfaces = { memLight, memDark, kbLight, kbDark }
  checks.push('narrow-820-both-panels-dark-both-panels')

  // ---- 9. Zero page / console errors ----
  assert.deepEqual(pageErrors, [], `page errors: ${redact(pageErrors.join(' | '))}`)
  assert.deepEqual(consoleErrors, [], `console errors: ${redact(consoleErrors.join(' | '))}`)
  checks.push('no-page-or-console-errors')

  console.log('FIRST_PHASE_DUAL_BROWSER_E2E_OK', JSON.stringify({
    checks,
    measurements,
    sections,
    screenshots: ['01-dual-home.png', '02-memory-configured-created.png', '03-knowledge-configured-dual.png', '04-native-session-panel-both-sections.png', '05-right-rail-after-external-edit.png', '06-right-rail-intent-opened-knowledge-project.png', '07-memory-panel-after-dual.png', '08-narrow-820-memory.png', '09-narrow-820-knowledge.png', '10-dark-memory.png', '11-dark-knowledge.png'],
    pageErrors: pageErrors.length,
    consoleErrors: consoleErrors.length,
  }))
} catch (error) {
  failed = true
  console.error('FIRST_PHASE_DUAL_BROWSER_E2E_FAILED', redact(error?.stack ?? error))
  console.error('FIRST_PHASE_DUAL_PAGE_ERRORS', redact(pageErrors.join(' | ')))
  console.error('FIRST_PHASE_DUAL_CONSOLE_ERRORS', redact(consoleErrors.join(' | ')))
  try {
    const pages = browser?.contexts()?.flatMap((ctx) => ctx.pages()) ?? []
    if (pages[0]) await pages[0].screenshot({ path: join(evidenceDir, 'failure.png') })
  } catch { /* best effort */ }
  process.exitCode = 1
} finally {
  if (browser) await browser.close().catch(() => {})
  if (host) await host.stop().catch(() => {})
  await rm(runRoot, { recursive: true, force: true, maxRetries: 8, retryDelay: 120 }).catch(() => {})
  console.log('FIRST_PHASE_DUAL_BROWSER_E2E_DONE', JSON.stringify({ failed, checks, measurements }))
}
