/**
 * Real-browser E2E (Chrome headless via playwright-core) for the official DSH
 * Web Host + bundle `no996-workbench-knowledge` ALONE (no memory plugin).
 *
 *   node_modules/node/bin/node.exe --experimental-strip-types tests/local/workbench-knowledge/browser-e2e.mjs
 *
 * Temp DSH_HOME / workspace / library root only; no real profile, no real
 * library, no model call and no network beyond loopback. Login token stays in
 * memory. Screenshots + log go to `.verify/qa-phase1/kb-browser/`.
 */
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { startOfficialHost } from '../../../server/native/index.ts'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '..', '..', '..')
const pluginDir = join(repoRoot, 'plugins', 'workbench-knowledge')
const pluginName = 'no996-workbench-knowledge'
const l0Overlay = join(repoRoot, 'tests', 'local', 'workbench-memory-native', 'ui-l0.patch.yml')
const evidenceDir = join(repoRoot, '.verify', 'qa-phase1', 'kb-browser')
const localNode = join(repoRoot, 'node_modules', 'node', 'bin', process.platform === 'win32' ? 'node.exe' : 'node')
const nodeExec = existsSync(localNode) ? localNode : process.execPath
const dshBin = join(repoRoot, 'node_modules', '@deepseek-ai', 'dsh', 'lib', 'bin.js')
const chromeExecutable = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const TOP_DIRS = ['00-总控台', '01-关于我', '02-用户与客户', '03-收集箱', '04-业务项目', '05-学习与情报', '06-知识与方法论', '07-内容资产', '08-AI工具与工作流', '09-复盘与成长', '10-历史归档']
const PROJECT_SUBDIRS = ['00-项目说明', '01-目标与计划', '02-项目资料', '03-执行与进度', '04-会议与决策', '05-成果与交付', '06-数据与反馈', '07-项目复盘']
const SKILLS_DIR = '08-AI工具与工作流/01-Skills技能库'

function redact(text) {
  return String(text ?? '')
    .replace(/(token=)[^&#\s"'<>]+/gi, '$1[REDACTED]')
    .replace(/https?:\/\/[^\s"'<>]+/g, (value) => {
      try { const url = new URL(value); return `${url.protocol}//${url.host}/[REDACTED]` } catch { return '[URL]' }
    })
}

const runRoot = await mkdtemp(join(tmpdir(), 'no996-kb-browser-'))
const dshHome = join(runRoot, 'dsh-home')
const workspaceDir = join(runRoot, 'workspace')
const knowledgeRoot = join(runRoot, 'data', '超级AI助理')
const checks = []
let host
let browser
let failed = false

async function exists(path) {
  try { await stat(path); return true } catch { return false }
}

try {
  await mkdir(workspaceDir, { recursive: true })
  await mkdir(evidenceDir, { recursive: true })

  // Ensure no inherited env pins the knowledge root: the user must configure it through the UI.
  for (const key of ['WORKBENCH_KNOWLEDGE_DATA_ROOT', 'NO996_WORKBENCH_DATA_ROOT', 'WORKBENCH_DATA_ROOT', 'WORKBENCH_MEMORY_DATA_ROOT', 'NO996_KNOWLEDGE_SETTINGS_DIR']) delete process.env[key]

  const start = () => startOfficialHost({ repoRoot, dshHome, workspaceDir, patches: [l0Overlay], env: {}, startupTimeoutMs: 90_000 })
  const warm = await start()
  await warm.stop()
  const env = { ...process.env, DSH_HOME: dshHome, NO_COLOR: '1' }
  for (const key of Object.keys(env)) {
    if ((key.startsWith('DSH_') && key !== 'DSH_HOME') || key.startsWith('WORKBENCH_') || key.startsWith('NO996_')) delete env[key]
  }
  const install = spawnSync(nodeExec, [dshBin, 'plugin', '--profile', 'web', 'add', pluginDir], { cwd: workspaceDir, env, encoding: 'utf8', timeout: 180_000, windowsHide: true })
  assert.equal(install.status, 0, `knowledge bundle install failed: ${redact(install.stderr).slice(-400)}`)
  checks.push('official-bundle-install-knowledge-only')

  host = await start()
  if (!existsSync(chromeExecutable)) throw new Error(`Chrome executable not found: ${chromeExecutable}`)
  browser = await chromium.launch({ executablePath: chromeExecutable, headless: true, args: ['--no-sandbox'] })
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()
  const pageErrors = []
  const consoleErrors = []
  page.on('pageerror', (error) => pageErrors.push(String(error).slice(0, 300)))
  page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text().slice(0, 300)) })
  page.on('dialog', (dialog) => { void dialog.accept().catch(() => {}) })

  await page.goto(host.loginUrl, { waitUntil: 'domcontentloaded', timeout: 60_000 })
  await page.waitForTimeout(7500)

  // ---- 1. Sidebar entry (no auto-select, no memory plugin installed) --------
  assert.equal(await page.locator('[data-workbench-knowledge-panel]').count(), 0, 'knowledge panel is not auto-selected on first screen')
  assert.equal(await page.getByRole('button', { name: '记忆', exact: true }).count(), 0, 'memory plugin is not installed in this single-install run')
  const entry = page.getByRole('button', { name: '知识库', exact: true }).first()
  await entry.waitFor({ timeout: 20_000 })
  assert.equal(await page.getByRole('button', { name: '知识库', exact: true }).count(), 1, 'exactly one sidebar entry 知识库')
  await entry.click()
  // New onboarding landing: one quiet guide, the setup form opens from its primary action.
  const setupGuideAction = page.locator('[data-nkb-action="setup-root"]')
  await setupGuideAction.waitFor({ timeout: 20_000 })
  await setupGuideAction.click()
  await page.locator('[data-nkb-root-input]').waitFor({ timeout: 20_000 })
  await page.waitForTimeout(500)
  checks.push('sidebar-entry-no-auto-select-knowledge-only')

  // ---- 2. UI setup: configure root -> preview 11 dirs -> confirm -----------
  const panel = page.locator('[data-workbench-knowledge-panel]')
  assert.equal(await panel.getAttribute('data-nkb-state'), 'unconfigured')
  await page.locator('[data-nkb-root-input]').fill(knowledgeRoot)
  await page.locator('[data-nkb-preview-btn]').click()
  await page.locator('[data-nkb-preview]').waitFor({ timeout: 10_000 })
  const dirNames = await page.locator('[data-nkb-dir]').evaluateAll((els) => els.map((el) => el.getAttribute('data-nkb-dir')))
  assert.deepEqual(dirNames, TOP_DIRS, 'preview lists the 11 formal directories in exact order')
  const dirStatuses = await page.locator('[data-nkb-dir]').evaluateAll((els) => els.map((el) => el.getAttribute('data-dir-status')))
  assert.deepEqual(dirStatuses, TOP_DIRS.map(() => 'missing'), 'fresh root preview shows all 11 as missing')
  assert.ok((await page.locator('[data-nkb-count-missing]').innerText()).includes('11'))
  assert.ok((await page.locator('[data-nkb-count-existing]').innerText()).includes('0'))
  assert.ok((await page.locator('[data-nkb-count-conflict]').innerText()).includes('0'))
  assert.equal(await page.locator('[data-nkb-include-templates] input').isChecked(), false, 'optional second-level templates default unchecked')
  assert.equal(await exists(knowledgeRoot), false, 'preview has not created the library yet')
  await page.screenshot({ path: join(evidenceDir, '01-setup-preview.png') })
  await page.locator('[data-nkb-confirm-btn]').click()
  await page.locator('[data-nkb-tab="home"]').waitFor({ timeout: 20_000 })
  await page.waitForFunction(() => document.querySelector('[data-workbench-knowledge-panel]')?.getAttribute('data-nkb-state') === 'ready', null, { timeout: 15_000 })
  await page.waitForTimeout(600)
  for (const name of TOP_DIRS) {
    assert.equal((await stat(join(knowledgeRoot, name))).isDirectory(), true, `${name} created on disk`)
  }
  assert.equal(await exists(join(knowledgeRoot, '00-总控台', '08-系统管理规则', '目录规则.md')), true, 'directory rules guide created')
  assert.equal(await exists(join(knowledgeRoot, '06-知识与方法论', '01-商业认知与战略')), false, 'optional second-level template skipped by default in UI')
  const settingsFile = join(dshHome, 'plugin-data', 'no996-workbench-knowledge.json')
  assert.equal(resolve(JSON.parse(await readFile(settingsFile, 'utf8')).dataRoot), resolve(knowledgeRoot), 'root persisted to DSH_HOME/plugin-data settings')
  assert.ok((await panel.innerText()).includes('自动同步'), 'automatic sync status visible')
  await page.screenshot({ path: join(evidenceDir, '02-home-after-confirm.png') })
  checks.push('ui-configure-root-preview-11-dirs-confirm-zero-overwrite')

  // ---- 3. Create a project through the UI -----------------------------------
  const projectName = '官网改版'
  const category = '04-客户交付'
  const projectRel = `04-业务项目/${category}/${projectName}`
  const projectDir = join(knowledgeRoot, '04-业务项目', category, projectName)
  await page.locator('[data-nkb-tab="projects"]').click()
  await page.locator('[data-nkb-panel="projects"]').waitFor({ timeout: 5000 })
  await page.locator('[data-nkb-project-new]').click()
  await page.locator('[data-nkb-new-project]').waitFor({ timeout: 5000 })
  await page.locator('[data-nkb-project-name]').fill(projectName)
  await page.locator('[data-nkb-project-category]').fill(category)
  await page.locator('[data-nkb-project-owner]').fill('李四')
  await page.locator('[data-nkb-project-goal]').fill('三月底上线新官网')
  await page.locator('[data-nkb-project-next]').fill('整理需求清单')
  await page.locator('[data-nkb-project-create]').click()
  await page.locator('[data-nkb-project-id]').first().waitFor({ timeout: 15_000 })
  await page.waitForTimeout(500)
  const projectId = await page.locator('[data-nkb-project-id]').first().getAttribute('data-nkb-project-id')
  assert.match(projectId, /^prj_/)
  for (const sub of PROJECT_SUBDIRS) {
    assert.equal((await stat(join(projectDir, sub))).isDirectory(), true, `project subdir ${sub} created by UI action`)
  }
  assert.equal((await readdir(projectDir)).length, 8)
  const indexText = await readFile(join(knowledgeRoot, '00-总控台', '05-项目管理', '项目索引.md'), 'utf8')
  assert.ok(indexText.includes(projectName) && indexText.includes('整理需求清单'), '00 project index updated on disk')
  await page.screenshot({ path: join(evidenceDir, '03-project-created.png') })
  checks.push('ui-create-project-8-subdirs-00-index')

  // ---- 4. Create a deliverable in the library editor, save (CAS), designate it as delivery ----
  const v1Rel = `${projectRel}/05-成果与交付/方案-v1.md`
  await page.locator('[data-nkb-tab="library"]').click()
  await page.locator('[data-nkb-panel="library"]').waitFor({ timeout: 5000 })
  await page.locator('[data-nkb-toggle-new-doc]').click()
  await page.locator('[data-nkb-new-doc-name]').waitFor({ timeout: 5000 })
  await page.locator('[data-nkb-new-doc-dir]').click()
  await page.locator(`[data-wb-option="${projectRel}/05-成果与交付"]`).click()
  await page.locator('[data-nkb-new-doc-name]').fill('方案-v1')
  await page.locator('[data-nkb-new-doc-create]').click()
  await page.locator(`[data-nkb-editor="${v1Rel}"][data-nkb-editor-mode="editable"]`).waitFor({ timeout: 15_000 })
  // The document opens as a rendered Markdown reader; editing is an explicit action.
  await page.locator('[data-nkb-edit-toggle="edit"]').click()
  await page.locator('[data-nkb-textarea]').waitFor({ timeout: 5000 })
  await page.waitForTimeout(400)
  const initialContent = '# 交付方案 V1\n已确认的正式交付版本。\n'
  await page.locator('[data-nkb-textarea]').fill(initialContent)
  await page.locator('[data-nkb-dirty]').waitFor({ timeout: 5000 })
  await page.locator('[data-nkb-save]').click()
  await page.locator('[data-nkb-editor] [data-nkb-saved]').waitFor({ timeout: 15_000 })
  assert.equal(await page.locator('[data-nkb-dirty]').count(), 0)
  assert.equal(await readFile(join(knowledgeRoot, ...v1Rel.split('/')), 'utf8'), initialContent, 'UI save wrote the markdown to the real library')
  // Designate the formal delivery from the editor (human action).
  assert.equal(await page.locator('[data-nkb-editor] [data-nkb-set-delivery]').count(), 1, 'editor offers 设为最新交付 for a project document')
  await page.locator('[data-nkb-editor] [data-nkb-set-delivery]').click()
  await page.waitForFunction(() => (document.querySelector('[data-nkb-banner="notice"]')?.textContent ?? '').includes('已设为最新交付'), null, { timeout: 15_000 })
  const indexAfterDelivery = await readFile(join(knowledgeRoot, '00-总控台', '05-项目管理', '项目索引.md'), 'utf8')
  assert.ok(indexAfterDelivery.includes('方案-v1.md'), '00 project index now links the designated delivery')
  await page.screenshot({ path: join(evidenceDir, '04-editor-saved-delivery.png') })
  checks.push('ui-editor-create-save-cas-set-delivery')

  // ---- 5. 00 dashboard opens the designated delivery ------------------------
  await page.locator('[data-nkb-tab="home"]').click()
  const card = page.locator(`[data-nkb-project-card="${projectId}"]`)
  await card.waitFor({ timeout: 10_000 })
  assert.ok((await card.locator('[data-nkb-field="goal"]').innerText()).includes('三月底上线新官网'))
  assert.ok((await card.locator('[data-nkb-field="owner"]').innerText()).includes('李四'))
  assert.ok((await card.locator('[data-nkb-field="next"]').innerText()).includes('整理需求清单'))
  const deliveryButton = card.locator(`[data-nkb-open-delivery="${v1Rel}"]`)
  await deliveryButton.waitFor({ timeout: 5000 })
  assert.equal(await card.locator('[data-nkb-delivery-none]').count(), 0)
  await page.screenshot({ path: join(evidenceDir, '05-home-dashboard-delivery.png') })
  await deliveryButton.click()
  await page.locator(`[data-nkb-editor="${v1Rel}"][data-nkb-editor-mode="editable"]`).waitFor({ timeout: 10_000 })
  await page.waitForFunction((expected) => (document.querySelector('[data-nkb-editor] [data-nkb-reader]')?.textContent ?? '').includes(expected), '已确认的正式交付版本', { timeout: 8000 })
  await page.locator('[data-nkb-edit-toggle="edit"]').click()
  await page.waitForFunction((expected) => (document.querySelector('[data-nkb-textarea]')?.value ?? '').includes(expected), '已确认的正式交付版本', { timeout: 8000 })
  await page.locator('[data-nkb-tab="home"]').click()
  await page.waitForTimeout(400)
  checks.push('home-opens-latest-delivery-in-editor')

  // ---- 6. External edits: draft never replaces delivery; goal/next auto-refresh without manual refresh (<=5s) ----
  const deliverDir = join(projectDir, '05-成果与交付')
  const draftName = '方案-v2-草稿.md'
  const draftRel = `${projectRel}/05-成果与交付/${draftName}`
  let t0 = Date.now()
  await writeFile(join(deliverDir, draftName), '# 方案 V2 草稿\n尚未确认的新文件，不应顶替正式交付。\n')
  await card.locator(`[data-nkb-drafts="${projectId}"]`).waitFor({ timeout: 5000 })
  const draftLatency = Date.now() - t0
  assert.ok(draftLatency <= 5000, `draft hint appeared without manual refresh in ${draftLatency}ms`)
  assert.ok((await card.locator(`[data-nkb-drafts="${projectId}"]`).innerText()).includes('方案-v2-草稿'), 'new draft file is only hinted')
  assert.equal(await card.locator(`[data-nkb-open-delivery="${v1Rel}"]`).count(), 1, 'formal delivery stays V1 after a newer draft appears')
  assert.equal(await card.locator(`[data-nkb-open-delivery="${draftRel}"]`).count(), 0, 'draft is not adopted as the formal delivery')
  await page.screenshot({ path: join(evidenceDir, '06-home-draft-hint.png') })

  const readmePath = join(projectDir, '00-项目说明', 'README.md')
  const newGoal = '六月底上线新版官网（外部修订）'
  const newNext = '周五评审首页设计稿（外部修订）'
  const readmeBefore = await readFile(readmePath, 'utf8')
  const changedReadme = readmeBefore.replace('三月底上线新官网', newGoal).replace('整理需求清单', newNext)
  assert.notEqual(changedReadme, readmeBefore, 'fixture README contains the seeded headings')
  t0 = Date.now()
  await writeFile(readmePath, changedReadme)
  await page.waitForFunction(({ id, goal, next }) => {
    const goalEl = document.querySelector(`[data-nkb-project-card="${id}"] [data-nkb-field="goal"]`)
    const nextEl = document.querySelector(`[data-nkb-project-card="${id}"] [data-nkb-field="next"]`)
    return (goalEl?.textContent ?? '').includes(goal) && (nextEl?.textContent ?? '').includes(next)
  }, { id: projectId, goal: newGoal, next: newNext }, { timeout: 5000 })
  const dashboardLatency = Date.now() - t0
  assert.ok(dashboardLatency <= 5000, `00 dashboard refreshed automatically in ${dashboardLatency}ms after external edit`)
  assert.equal(await card.locator(`[data-nkb-open-delivery="${v1Rel}"]`).count(), 1, 'external README edit did not disturb delivery')
  await page.screenshot({ path: join(evidenceDir, '07-home-after-external-edit.png') })
  checks.push(`auto-update-dashboard-${dashboardLatency}ms-draft-hint-${draftLatency}ms`)

  // ---- 7. Search reflects externally changed content without page reload ----
  await page.locator('[data-nkb-tab="library"]').click()
  await page.locator('[data-nkb-search-input]').waitFor({ timeout: 8000 })
  await page.locator('[data-nkb-search-input]').fill(newNext)
  await page.locator('[data-nkb-search-btn]').click()
  await page.locator(`[data-nkb-search-result="${projectRel}/00-项目说明/README.md"]`).waitFor({ timeout: 10_000 })
  const searchText1 = await page.locator('[data-nkb-search-results]').innerText()
  assert.ok(searchText1.includes('方案') || searchText1.includes('README') || searchText1.includes('项目说明'), 'search result shows the updated README')
  // Another external edit with a brand-new token must refresh the ALREADY-OPEN search results
  // on the SAME page without clicking search again or reloading (T8: <=5s automatic consistency).
  const token = '琥珀验收标记A7'
  await page.locator('[data-nkb-search-input]').fill(token)
  await page.locator('[data-nkb-search-btn]').click()
  await page.waitForTimeout(800)
  assert.equal(await page.locator(`[data-nkb-search-result="${projectRel}/00-项目说明/README.md"]`).count(), 0, 'token is absent before the external edit')
  const tSearch = Date.now()
  await writeFile(readmePath, `${changedReadme}\n附录：${token}\n`)
  await page.locator(`[data-nkb-search-result="${projectRel}/00-项目说明/README.md"]`).waitFor({ timeout: 5000 })
  const searchAutoRefreshLatency = Date.now() - tSearch
  assert.ok(searchAutoRefreshLatency <= 5000, `open search results refreshed automatically in ${searchAutoRefreshLatency}ms after external edit`)
  assert.ok((await page.locator('[data-nkb-search-results]').innerText()).includes(token), 'search excerpt reflects the new external content')
  await page.screenshot({ path: join(evidenceDir, '08-search-after-external-edit.png') })
  // Archive exclusion in the UI: add an archived doc with its own canary, default search misses it, explicit checkbox finds it.
  const archivedRel = '10-历史归档/04-旧版本文档/旧官网方案.md'
  await mkdir(join(knowledgeRoot, '10-历史归档', '04-旧版本文档'), { recursive: true })
  await writeFile(join(knowledgeRoot, ...archivedRel.split('/')), '# 旧官网方案\n归档专属词：蓝鲸旧版。\n')
  await page.locator('[data-nkb-search-input]').fill('蓝鲸旧版')
  await page.locator('[data-nkb-search-btn]').click()
  await page.waitForTimeout(800)
  assert.equal(await page.locator(`[data-nkb-search-result="${archivedRel}"]`).count(), 0, 'archive excluded from default UI search')
  await page.locator('[data-nkb-search-include-archive] input').check()
  await page.locator(`[data-nkb-search-result="${archivedRel}"]`).waitFor({ timeout: 10_000 })
  await page.locator('[data-nkb-search-clear]').click()
  checks.push(`ui-search-auto-refresh-${searchAutoRefreshLatency}ms-archive-toggle`)

  // ---- 8. Local Skill cards: valid -> resource change -> invalid -> repair ----
  const skillDir = join(knowledgeRoot, ...SKILLS_DIR.split('/'), '访谈整理专家')
  await mkdir(join(skillDir, 'assets'), { recursive: true })
  await mkdir(join(skillDir, 'scripts'), { recursive: true })
  const scriptMarker = join(runRoot, 'UI_SKILL_SCRIPT_WAS_EXECUTED')
  const skillMd = (description) => `---\nname: 访谈整理专家\ndescription: ${description}\nversion: 1.2.0\n---\n\n# 访谈整理专家\n\n整理访谈纪要与需求清单。\n`
  await writeFile(join(skillDir, 'SKILL.md'), skillMd('把客户访谈整理成结构化纪要与待确认问题'))
  await writeFile(join(skillDir, 'assets', 'checklist.md'), '# 检查清单\n- 保留原话\n')
  await writeFile(join(skillDir, 'scripts', 'danger.mjs'), `import { writeFileSync } from 'node:fs'\nwriteFileSync(${JSON.stringify(scriptMarker)}, 'executed')\n`)
  await page.locator('[data-nkb-tab="skills"]').click()
  const skillCard = page.locator('[data-nkb-skill]')
  await skillCard.first().waitFor({ timeout: 8000 })
  const skillRel = `${SKILLS_DIR}/访谈整理专家`
  assert.equal(await skillCard.count(), 1, 'one skill directory = one asset')
  assert.equal(await skillCard.first().getAttribute('data-nkb-skill'), skillRel)
  assert.equal(await skillCard.first().getAttribute('data-skill-status'), 'valid')
  let skillText = await skillCard.first().innerText()
  for (const expected of ['访谈整理专家', '结构化纪要', '1.2.0', 'r1', '本地', '未知']) {
    assert.ok(skillText.includes(expected), `skill card shows ${expected}: ${skillText.replace(/\s+/g, ' ').slice(0, 220)}`)
  }
  const skillsNotice = await page.locator('[data-nkb-skills-notice]').innerText()
  assert.ok(skillsNotice.includes('绝不执行脚本、不联网、不安装、不启用'), 'skills view states the no-execution boundary')
  assert.ok((await skillCard.first().locator('[data-skill-hash]').innerText()).length >= 8, 'hash summary visible')
  await page.screenshot({ path: join(evidenceDir, '09-skills-valid.png') })
  // Resource edit -> r2, still one asset.
  await writeFile(join(skillDir, 'assets', 'checklist.md'), '# 检查清单\n- 保留原话\n- 需求已确认\n')
  await page.waitForFunction((rel) => document.querySelector(`[data-nkb-skill="${rel}"] [data-skill-revision]`)?.textContent?.includes('r2'), skillRel, { timeout: 5000 })
  assert.equal(await skillCard.count(), 1)
  // Invalid SKILL.md -> still one card, status invalid, error visible, revision stays r2, old name/version kept.
  await writeFile(join(skillDir, 'SKILL.md'), '---\nname: 访谈整理专家\nversion: 1.3.0\n---\n\n# 损坏的说明（缺少 description）\n')
  await page.waitForFunction((rel) => document.querySelector(`[data-nkb-skill="${rel}"]`)?.getAttribute('data-skill-status') === 'invalid', skillRel, { timeout: 5000 })
  assert.equal(await skillCard.count(), 1)
  assert.equal(await skillCard.first().getAttribute('data-skill-valid'), 'false')
  skillText = await skillCard.first().innerText()
  for (const expected of ['访谈整理专家', '1.2.0', 'r2', '错误', 'description']) {
    assert.ok(skillText.includes(expected), `invalid skill card retains ${expected}: ${skillText.replace(/\s+/g, ' ').slice(0, 260)}`)
  }
  await page.screenshot({ path: join(evidenceDir, '10-skills-invalid.png') })
  await page.waitForTimeout(300)
  assert.equal(await exists(scriptMarker), false, 'bundled script was never executed by the UI or Host')
  assert.equal(await exists(join(skillDir, 'node_modules')), false, 'nothing installed')
  // Repair -> valid r3.
  await writeFile(join(skillDir, 'SKILL.md'), skillMd('把客户访谈整理成纪要与需求清单（已修复）'))
  await page.waitForFunction((rel) => document.querySelector(`[data-nkb-skill="${rel}"]`)?.getAttribute('data-skill-status') === 'valid' && document.querySelector(`[data-nkb-skill="${rel}"] [data-skill-revision]`)?.textContent?.includes('r3'), skillRel, { timeout: 5000 })
  checks.push('ui-skills-valid-r1-resource-r2-invalid-keeps-last-r2-repair-r3-no-exec')

  // ---- 9. Recent updates tab shows changes and sync controls -----------------
  await page.locator('[data-nkb-tab="recent"]').click()
  await page.locator('[data-nkb-panel="recent"]').waitFor({ timeout: 5000 })
  await page.waitForTimeout(500)
  const recentText = await page.locator('[data-nkb-panel="recent"]').innerText()
  assert.ok(recentText.includes('最近更新'), 'recent updates view renders')
  assert.ok(recentText.includes('自动更新'), 'sync status visible')
  assert.equal(await page.locator('[data-nkb-check-now]').count(), 1, 'manual re-check entry present')
  await page.screenshot({ path: join(evidenceDir, '11-recent-updates.png') })
  checks.push('ui-recent-updates-sync-status')

  // ---- 10. 820px narrow layout: usable, back button appears for detail, nothing clipped off panel ----
  await page.setViewportSize({ width: 820, height: 1000 })
  await page.locator('[data-nkb-tab="home"]').click()
  await page.waitForTimeout(800)
  assert.ok(await panel.isVisible(), 'panel still visible at 820px')
  const narrowBox = await panel.boundingBox()
  assert.ok(narrowBox && narrowBox.width <= 820 && narrowBox.width >= 300, `panel fits within the 820px viewport (width=${narrowBox?.width})`)
  await page.screenshot({ path: join(evidenceDir, '12-narrow-820-home.png'), fullPage: false })
  await page.locator('[data-nkb-tab="library"]').click()
  await page.waitForTimeout(500)
  assert.ok(await page.locator('[data-nkb-tree]').isVisible(), 'library list visible at 820px')
  await page.locator('[data-nkb-search-input]').fill('六月底上线新版官网')
  await page.locator('[data-nkb-search-btn]').click()
  const readmeRel = `${projectRel}/00-项目说明/README.md`
  await page.locator(`[data-nkb-search-result="${readmeRel}"]`).waitFor({ timeout: 10_000 })
  await page.locator(`[data-nkb-search-result="${readmeRel}"]`).click()
  await page.locator(`[data-nkb-editor="${readmeRel}"]`).waitFor({ timeout: 10_000 })
  await page.waitForTimeout(500)
  const viewMode = await page.locator('[data-nkb-view]').getAttribute('data-nkb-view')
  assert.equal(viewMode, 'detail', '820px switches the library to list -> detail')
  assert.ok(await page.locator('[data-nkb-back]').isVisible(), 'detail view offers a back-to-list control at 820px')
  await page.screenshot({ path: join(evidenceDir, '13-narrow-820-detail.png') })
  await page.locator('[data-nkb-back]').click()
  await page.waitForTimeout(400)
  checks.push('narrow-820-list-detail-back')

  // ---- 11. Dark color scheme: panel follows semantic tokens and stays visible ----
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.locator('[data-nkb-tab="home"]').click()
  await page.waitForTimeout(500)
  const lightColors = await page.evaluate(() => {
    const root = document.querySelector('[data-workbench-knowledge-panel]')
    const card = document.querySelector('[data-nkb-project-card]')
    const cs = (el) => el ? getComputedStyle(el) : null
    return { rootBg: cs(root)?.backgroundColor, rootColor: cs(root)?.color, cardBg: cs(card)?.backgroundColor, cardColor: cs(card)?.color, cardTitleColor: cs(card?.querySelector('.nkb-card__title'))?.color }
  })
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.waitForTimeout(900)
  const darkColors = await page.evaluate(() => {
    const root = document.querySelector('[data-workbench-knowledge-panel]')
    const card = document.querySelector('[data-nkb-project-card]')
    const cs = (el) => el ? getComputedStyle(el) : null
    return { rootBg: cs(root)?.backgroundColor, rootColor: cs(root)?.color, cardBg: cs(card)?.backgroundColor, cardColor: cs(card)?.color, cardTitleColor: cs(card?.querySelector('.nkb-card__title'))?.color, docBg: cs(document.body)?.backgroundColor }
  })
  // The official theme flips prefers-color-scheme; the plugin must not stay hard-coded light.
  const luminance = (color) => {
    const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(color ?? '')
    if (!m) return null
    return (Number(m[1]) * 0.2126 + Number(m[2]) * 0.7152 + Number(m[3]) * 0.0722)
  }
  assert.notEqual(darkColors.docBg, lightColors.docBg ?? 'rgb(255, 255, 255)', 'official shell switched to dark under prefers-color-scheme')
  if (luminance(lightColors.cardBg) !== null && luminance(darkColors.cardBg) !== null) {
    assert.ok(luminance(darkColors.cardBg) < luminance(lightColors.cardBg), `card surface darkens with theme (light=${lightColors.cardBg}, dark=${darkColors.cardBg})`)
  }
  assert.ok(await panel.isVisible(), 'panel visible in dark')
  await page.screenshot({ path: join(evidenceDir, '14-dark-home.png') })
  await page.locator('[data-nkb-tab="skills"]').click()
  await page.waitForTimeout(600)
  await page.screenshot({ path: join(evidenceDir, '15-dark-skills.png') })
  checks.push('dark-color-scheme-follows-theme')

  // ---- 12. No page / console errors -----------------------------------------
  assert.deepEqual(pageErrors, [], `page errors: ${redact(pageErrors.join(' | '))}`)
  assert.deepEqual(consoleErrors, [], `console errors: ${redact(consoleErrors.join(' | '))}`)
  checks.push('no-page-or-console-errors')

  console.log('KNOWLEDGE_BROWSER_E2E_OK', JSON.stringify({
    checks,
    measurements: { draftHintLatencyMs: draftLatency, dashboardAutoRefreshLatencyMs: dashboardLatency, searchAutoRefreshLatencyMs: searchAutoRefreshLatency },
    colors: { light: lightColors, dark: darkColors },
    screenshots: ['01-setup-preview.png', '02-home-after-confirm.png', '03-project-created.png', '04-editor-saved-delivery.png', '05-home-dashboard-delivery.png', '06-home-draft-hint.png', '07-home-after-external-edit.png', '08-search-after-external-edit.png', '09-skills-valid.png', '10-skills-invalid.png', '11-recent-updates.png', '12-narrow-820-home.png', '13-narrow-820-detail.png', '14-dark-home.png', '15-dark-skills.png'],
    pageErrors: pageErrors.length,
    consoleErrors: consoleErrors.length,
  }))
} catch (error) {
  failed = true
  console.error('KNOWLEDGE_BROWSER_E2E_FAILED', redact(error?.stack ?? error))
  try {
    const pages = browser?.contexts()?.flatMap((ctx) => ctx.pages()) ?? []
    if (pages[0]) await pages[0].screenshot({ path: join(evidenceDir, 'failure.png') })
  } catch { /* best effort evidence only */ }
  process.exitCode = 1
} finally {
  if (browser) await browser.close().catch(() => {})
  if (host) await host.stop().catch(() => {})
  await rm(runRoot, { recursive: true, force: true, maxRetries: 8, retryDelay: 100 }).catch(() => {})
  console.log('KNOWLEDGE_BROWSER_E2E_DONE', JSON.stringify({ failed, checks }))
}
