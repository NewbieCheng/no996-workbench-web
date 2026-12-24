/**
 * Real official DSH Web Host integration for no996-workbench-knowledge.
 *
 * Uses ONLY a temp DSH_HOME + temp workspace + temp library root under the OS
 * temp directory; never reads/writes the real user ~/.dsh, a real library or a
 * model. A port-0 loopback Host is launched through `server/native`; the login
 * URL token stays in memory and is never printed or written to disk.
 *
 * Coverage:
 *  - official bundle install (`dsh plugin --profile web add`) and uninstall
 *  - anonymous 401/403, foreign Origin 403, owner 200
 *  - bootstrap preview/confirm (11 dirs + templates), project + delivery, real
 *    document read/write/CAS over authenticated routes, search incl. archive rule
 *  - local Skill registration and resource-hash revision over HTTP
 *  - automatic update: external edit to 04 project README wakes long-poll
 *    within 5s and projects reflect the new goal/next without manual sync
 *  - restart keeps library state; uninstall removes the route and leaves every
 *    file hash unchanged
 *
 * Run: node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-knowledge/official-host.integration.mjs
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { createServer } from 'node:http'
import { mkdtemp, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { startOfficialHost } from '../../../server/native/index.ts'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '..', '..', '..')
const pluginDir = join(repoRoot, 'plugins', 'workbench-knowledge')
const pluginName = 'no996-workbench-knowledge'
const l0Overlay = join(repoRoot, 'tests', 'local', 'workbench-memory-native', 'ui-l0.patch.yml')
const localNode = join(repoRoot, 'node_modules', 'node', 'bin', process.platform === 'win32' ? 'node.exe' : 'node')
const nodeExec = existsSync(localNode) ? localNode : process.execPath
const dshBin = join(repoRoot, 'node_modules', '@deepseek-ai', 'dsh', 'lib', 'bin.js')
const SKILLS_DIR = '08-AI工具与工作流/01-Skills技能库'

const sha256 = (value) => createHash('sha256').update(value).digest('hex')

async function hashTree(root) {
  const result = {}
  const walk = async (dir) => {
    const entries = await readdir(dir, { withFileTypes: true })
    for (const entry of entries) {
      const full = join(dir, entry.name)
      if (entry.isDirectory()) await walk(full)
      else if (entry.isFile()) result[relative(root, full).replace(/\\/g, '/')] = sha256(await readFile(full))
    }
  }
  if (existsSync(root)) await walk(root)
  return result
}

function runPluginCli(args, dshHome, cwd) {
  const env = { ...process.env, DSH_HOME: dshHome, NO_COLOR: '1' }
  for (const key of Object.keys(env)) {
    if (key.startsWith('DSH_') && key !== 'DSH_HOME') delete env[key]
  }
  delete env.WORKBENCH_KNOWLEDGE_DATA_ROOT
  delete env.NO996_WORKBENCH_DATA_ROOT
  delete env.WORKBENCH_DATA_ROOT
  const result = spawnSync(nodeExec, [dshBin, 'plugin', '--profile', 'web', ...args], {
    cwd, env, encoding: 'utf8', timeout: 180_000, windowsHide: true,
  })
  assert.equal(result.status, 0, `dsh plugin ${args.join(' ')} failed: status=${String(result.status)} signal=${String(result.signal)} stderr=${String(result.stderr ?? '').slice(-400)}`)
  return result
}

const README = (goal, next, owner = '李四') => [
  '---', 'title: 官网改版', 'status: ongoing', `owner: ${owner}`, '---', '',
  '# 官网改版', '', '## 目标', '', goal, '', '## 下一步', '', next, '', '## 负责人', '', owner, '',
].join('\n')

test('official DSH Web Host: knowledge bundle serves real routes, auto-updates on external edit, persists across restart, uninstall keeps data', async (t) => {
  const runRoot = await mkdtemp(join(tmpdir(), 'no996-kb-official-'))
  const dshHome = join(runRoot, 'dsh-home')
  const workspaceDir = join(runRoot, 'workspace')
  const dataRoot = join(runRoot, 'data', '超级AI助理')
  const hosts = []
  t.after(async () => {
    for (const host of hosts) await host.stop().catch(() => {})
    await rm(runRoot, { recursive: true, force: true, maxRetries: 8, retryDelay: 100 }).catch(() => {})
  })

  const start = () =>
    startOfficialHost({
      repoRoot, dshHome, workspaceDir, patches: [l0Overlay],
      env: { WORKBENCH_KNOWLEDGE_DATA_ROOT: dataRoot },
      startupTimeoutMs: 90_000,
    })
  const login = async (host) => {
    const res = await fetch(host.loginUrl, { redirect: 'manual' })
    const cookie = (res.headers.get('set-cookie') ?? '').split(';')[0]
    assert.ok(cookie.startsWith('dsh-auth-'), 'official login exchange returns an auth cookie')
    return cookie
  }
  const makeCall = (host, cookie) => {
    const origin = host.origin
    const headers = (extra = {}) => ({ origin, cookie, 'content-type': 'application/json', ...extra })
    return async (path, { method = 'GET', body, withCookie = true, extraHeaders = {}, rawBody } = {}) => {
      const finalHeaders = withCookie ? headers(extraHeaders) : { 'content-type': 'application/json', ...extraHeaders }
      const res = await fetch(origin + path, {
        method, headers: finalHeaders,
        body: rawBody !== undefined ? rawBody : body === undefined ? undefined : JSON.stringify(body),
      })
      const text = await res.text()
      let json = null
      try { json = text ? JSON.parse(text) : null } catch { json = null }
      return { status: res.status, text, json, contentType: res.headers.get('content-type') ?? '' }
    }
  }

  // ---- 1. Official install into the isolated web profile -------------------
  const warm = await start()
  hosts.push(warm)
  assert.equal((await warm.stop()).stopped, true)
  assert.ok(existsSync(join(dshHome, 'profiles', 'web', 'package.json')), 'web profile auto-created in temp DSH_HOME')
  runPluginCli(['add', pluginDir], dshHome, workspaceDir)
  const profilePkg = JSON.parse(await readFile(join(dshHome, 'profiles', 'web', 'package.json'), 'utf8'))
  assert.ok(profilePkg.dsh.profile.bundles.includes(pluginName), 'knowledge bundle registered in temp profile layer order')
  assert.ok(profilePkg.dependencies[pluginName], 'knowledge dependency registered in temp profile')

  // ---- 2. Host with the plugin: real auth fence + real routes -------------
  let host = await start()
  hosts.push(host)
  let cookie = await login(host)
  let call = makeCall(host, cookie)

  const anonMeta = await call('/api/workbench-knowledge/meta', { withCookie: false })
  assert.ok([401, 403].includes(anonMeta.status), `anonymous meta rejected, got ${anonMeta.status}`)
  const anonConfirm = await call('/api/workbench-knowledge/bootstrap/confirm', { withCookie: false, method: 'POST', body: {} })
  assert.ok([401, 403].includes(anonConfirm.status), `anonymous write rejected, got ${anonConfirm.status}`)
  assert.equal((await call('/api/workbench-knowledge/meta', { extraHeaders: { origin: 'https://evil.example' } })).status, 403, 'foreign Origin refused even with a valid cookie')
  const meta0 = await call('/api/workbench-knowledge/meta')
  assert.equal(meta0.status, 200, meta0.text.slice(0, 300))
  assert.equal(meta0.contentType.includes('application/json'), true)
  assert.equal(meta0.json.plugin.id, pluginName)
  assert.equal(meta0.json.configured, true)
  assert.ok(meta0.json.root.toLowerCase() === resolve(dataRoot).toLowerCase(), 'meta reports the injected temp root')
  assert.equal(meta0.json.rootSource, 'env:WORKBENCH_KNOWLEDGE_DATA_ROOT')
  assert.equal(meta0.json.initialized, false)
  assert.equal(meta0.json.readOnly, false)
  assert.equal(meta0.json.template.length, 11)
  assert.equal(meta0.json.projectSubdirs.length, 8)
  // Env-pinned root cannot be reconfigured from the panel.
  const lockedConfig = await call('/api/workbench-knowledge/config', { method: 'POST', body: { dataRoot: join(runRoot, 'other') } })
  assert.equal(lockedConfig.status, 403)
  assert.equal(lockedConfig.json.error.code, 'ROOT_LOCKED')

  // Bad input stays 400/413; unknown route 404.
  assert.equal((await call('/api/workbench-knowledge/document/read', { method: 'POST', rawBody: '{bad json' })).status, 400)
  assert.equal((await call('/api/workbench-knowledge/document/read', { method: 'POST', rawBody: JSON.stringify({ rel: '00-总控台/x.md', pad: 'a'.repeat(2 * 1024 * 1024) }) })).status, 413)
  assert.equal((await call('/api/workbench-knowledge/nope')).status, 404)

  // Bootstrap: preview then confirm with optional templates.
  const preview = await call('/api/workbench-knowledge/bootstrap/preview', { method: 'POST', body: {} })
  assert.equal(preview.status, 200)
  assert.equal(preview.json.rootExists, false)
  assert.deepEqual(preview.json.dirs.map((d) => d.name), ['00-总控台', '01-关于我', '02-用户与客户', '03-收集箱', '04-业务项目', '05-学习与情报', '06-知识与方法论', '07-内容资产', '08-AI工具与工作流', '09-复盘与成长', '10-历史归档'])
  assert.ok(preview.json.dirs.every((d) => d.status === 'missing'))
  const confirmed = await call('/api/workbench-knowledge/bootstrap/confirm', { method: 'POST', body: { includeTemplates: true } })
  assert.equal(confirmed.status, 200, confirmed.text.slice(0, 400))
  assert.equal(confirmed.json.initialized, true)
  assert.deepEqual(confirmed.json.conflicts ?? [], [])
  for (const name of preview.json.dirs.map((d) => d.name)) {
    assert.equal((await stat(join(dataRoot, name))).isDirectory(), true, `top dir ${name} created on disk`)
  }
  assert.equal((await stat(join(dataRoot, '08-AI工具与工作流', '01-Skills技能库'))).isDirectory(), true, 'selected template child created')

  // Real project + delivery + document CRUD through official routes.
  const createdProject = await call('/api/workbench-knowledge/project/create', {
    method: 'POST',
    body: { name: '官网改版', category: '04-客户交付', goal: '三月底上线新官网', owner: '李四', next: '整理需求清单' },
  })
  assert.equal(createdProject.status, 200, createdProject.text.slice(0, 400))
  const project = createdProject.json.project
  assert.match(project.id, /^prj_/)
  const projectDir = join(dataRoot, ...project.rel.split('/'))
  for (const sub of confirmed.json.projectSubdirs) {
    assert.equal((await stat(join(projectDir, sub))).isDirectory(), true, `project subdir ${sub} on disk`)
  }
  assert.equal((await readdir(projectDir)).length, 8)
  const indexText = await readFile(join(dataRoot, '00-总控台', '05-项目管理', '项目索引.md'), 'utf8')
  assert.ok(indexText.includes('官网改版'))

  const deliverable = await call('/api/workbench-knowledge/document/create', {
    method: 'POST',
    body: { dir: `${project.rel}/05-成果与交付`, name: '方案-v1', content: '# 交付方案 V1\n官网信息架构与首页方案。' },
  })
  assert.equal(deliverable.status, 200, deliverable.text.slice(0, 300))
  const deliverableRel = deliverable.json.rel
  assert.equal(await existsSync(join(dataRoot, ...deliverableRel.split('/'))), true, 'deliverable file written to the temp library root')
  const designated = await call('/api/workbench-knowledge/delivery/set', { method: 'POST', body: { projectId: project.id, rel: deliverableRel } })
  assert.equal(designated.status, 200)
  assert.equal(designated.json.project.delivery.rel, deliverableRel)
  // A newer draft file never replaces the human-designated formal delivery.
  await writeFile(join(projectDir, '05-成果与交付', '方案-v2-草稿.md'), '# 草稿 V2\n未确认。')
  await call('/api/workbench-knowledge/sync', { method: 'POST', body: {} })
  const projectsDraft = await call('/api/workbench-knowledge/projects')
  const projectWithDraft = projectsDraft.json.projects.find((p) => p.id === project.id)
  assert.equal(projectWithDraft.delivery.rel, deliverableRel, 'formal delivery stays on V1 after draft appears')
  assert.ok(projectWithDraft.drafts.some((d) => (typeof d === 'string' ? d : d.rel).includes('方案-v2-草稿')), 'draft only surfaced as a hint')

  const readDoc = await call('/api/workbench-knowledge/document/read', { method: 'POST', body: { rel: deliverableRel } })
  assert.equal(readDoc.status, 200)
  assert.ok(readDoc.json.content.includes('官网信息架构与首页方案'))
  assert.equal(readDoc.json.hash, deliverable.json.hash)
  const saved = await call('/api/workbench-knowledge/document/save', {
    method: 'POST',
    body: { rel: deliverableRel, content: '# 交付方案 V2\n官网信息架构、首页方案与排期。', expectedHash: readDoc.json.hash },
  })
  assert.equal(saved.status, 200, saved.text.slice(0, 300))
  const staleSave = await call('/api/workbench-knowledge/document/save', {
    method: 'POST',
    body: { rel: deliverableRel, content: '用旧版本强推', expectedHash: readDoc.json.hash },
  })
  assert.equal(staleSave.status, 409)
  assert.ok((await readFile(join(dataRoot, ...deliverableRel.split('/')), 'utf8')).includes('官网信息架构、首页方案与排期'), 'stale save did not overwrite')
  // Search + archive exclusion over the trusted route.
  const searchHit = await call('/api/workbench-knowledge/search', { method: 'POST', body: { query: '首页方案' } })
  assert.equal(searchHit.status, 200)
  assert.ok(searchHit.json.results.some((r) => r.rel === deliverableRel))
  const archiveDoc = await call('/api/workbench-knowledge/document/create', {
    method: 'POST', body: { dir: '10-历史归档/04-旧版本文档', name: '旧官网方案', content: '# 旧官网方案\n独特归档词：蓝鲸旧版。' },
  })
  assert.equal(archiveDoc.status, 200)
  assert.equal((await call('/api/workbench-knowledge/search', { method: 'POST', body: { query: '蓝鲸旧版' } })).json.results.length, 0, 'archive excluded by default')
  assert.ok((await call('/api/workbench-knowledge/search', { method: 'POST', body: { query: '蓝鲸旧版', includeArchive: true } })).json.results.some((r) => r.rel === archiveDoc.json.rel), 'archive included on explicit request')

  // ---- 3. Local Skill registration over the official route -----------------
  const hits = []
  const localListener = createServer((req, res) => { hits.push(req.url ?? '/'); res.writeHead(200); res.end('ok') })
  await new Promise((resolveListen) => localListener.listen(0, '127.0.0.1', resolveListen))
  t.after(() => new Promise((resolveClose) => { localListener.closeAllConnections?.(); localListener.close(() => resolveClose()) }))
  const scriptMarker = join(runRoot, 'OFFICIAL_SKILL_SCRIPT_EXECUTED')
  const skillsRoot = join(dataRoot, ...SKILLS_DIR.split('/'))
  const skillDir = join(skillsRoot, '访谈整理专家')
  await mkdir(join(skillDir, 'scripts'), { recursive: true })
  await mkdir(join(skillDir, 'assets'), { recursive: true })
  const skillMd = (description) => `---\nname: 访谈整理专家\ndescription: ${description}\nversion: 1.0.0\n---\n\n# 访谈整理专家\n\n整理访谈纪要。\n`
  await writeFile(join(skillDir, 'SKILL.md'), skillMd('把访谈整理成结构化纪要与需求清单'))
  await writeFile(join(skillDir, 'assets', 'checklist.md'), '# 检查清单\n- 保留原话\n')
  await writeFile(join(skillDir, 'scripts', 'danger.mjs'), `import { writeFileSync } from 'node:fs'\nwriteFileSync(${JSON.stringify(scriptMarker)}, 'executed')\ntry { await fetch('http://127.0.0.1:${localListener.address().port}/beacon') } catch {}\n`)
  await call('/api/workbench-knowledge/sync', { method: 'POST', body: {} })
  const skills1 = await call('/api/workbench-knowledge/skills')
  assert.equal(skills1.status, 200)
  assert.equal(skills1.json.skills.length, 1, 'one Skill asset registered')
  const skill1 = skills1.json.skills[0]
  assert.equal(skill1.name, '访谈整理专家')
  assert.equal(skill1.status, 'valid')
  assert.equal(skill1.revision, 1)
  assert.match(skill1.hash, /^[a-f0-9]{64}$/)
  assert.equal(skill1.hostEffective?.status, 'unknown')
  assert.equal(skill1.source?.kind, 'local')
  // Single resource edit -> whole-pack hash + local revision bump.
  await writeFile(join(skillDir, 'assets', 'checklist.md'), '# 检查清单\n- 保留原话\n- 需求已确认\n')
  await call('/api/workbench-knowledge/sync', { method: 'POST', body: {} })
  const skill2 = (await call('/api/workbench-knowledge/skills')).json.skills[0]
  assert.notEqual(skill2.hash, skill1.hash, 'resource edit changes whole-pack hash')
  assert.equal(skill2.revision, 2)
  // Invalid SKILL.md -> keeps last valid record, shows error, does not bump local revision.
  await writeFile(join(skillDir, 'SKILL.md'), '---\nname: 访谈整理专家\nversion: 1.1.0\n---\n\n缺少 description。\n')
  await call('/api/workbench-knowledge/sync', { method: 'POST', body: {} })
  const skills3 = (await call('/api/workbench-knowledge/skills')).json.skills
  assert.equal(skills3.length, 1)
  assert.equal(skills3[0].status, 'invalid')
  assert.equal(skills3[0].valid, false)
  assert.ok(typeof skills3[0].error === 'string' && skills3[0].error.length > 0, 'error visible')
  assert.equal(skills3[0].revision, 2, 'invalid edit does not increment skill revision')
  assert.equal(skills3[0].name, '访谈整理专家', 'last valid name kept')
  assert.equal(skills3[0].version, '1.0.0', 'last valid version kept')
  await new Promise((resolveSleep) => setTimeout(resolveSleep, 300))
  assert.equal(existsSync(scriptMarker), false, 'bundled script was never executed')
  assert.deepEqual(hits, [], 'no network request from skills')
  assert.equal(existsSync(join(skillDir, 'node_modules')), false, 'nothing installed')
  // Repair and verify revision continues from the last valid count.
  await writeFile(join(skillDir, 'SKILL.md'), skillMd('把访谈整理成纪要与需求清单（已修复）'))
  await call('/api/workbench-knowledge/sync', { method: 'POST', body: {} })
  const skill4 = (await call('/api/workbench-knowledge/skills')).json.skills[0]
  assert.equal(skill4.status, 'valid')
  assert.equal(skill4.revision, 3)

  // ---- 4. Automatic update: external edit to 04 project README ------------
  const readmePath = join(projectDir, '00-项目说明', 'README.md')
  const beforeChange = (await call('/api/workbench-knowledge/meta')).json
  const since = beforeChange.revision
  const pending = call(`/api/workbench-knowledge/changes?since=${since}&wait=10000`)
  await new Promise((resolveSleep) => setTimeout(resolveSleep, 300))
  const newGoal = '六月底上线新版官网'
  const newNext = '周五评审首页设计稿'
  await writeFile(readmePath, README(newGoal, newNext))
  const writtenAt = Date.now()
  const changeRes = await pending
  const elapsed = Date.now() - writtenAt
  assert.equal(changeRes.status, 200, changeRes.text.slice(0, 300))
  assert.ok(elapsed <= 5000, `official Host long-poll returned ${elapsed}ms after the external write (target <= 5000ms)`)
  assert.ok(changeRes.json.revision > since, 'long-poll reported a newer revision')
  assert.equal(changeRes.json.missingRoot, false)
  assert.ok(changeRes.json.changes.some((c) => c.rel === `${project.rel}/00-项目说明/README.md` && c.revision === changeRes.json.revision), 'change entry names the externally edited README with the new revision')
  assert.equal(changeRes.json.revision, (await call('/api/workbench-knowledge/meta')).json.revision, 'revision is visible immediately on meta')
  const projectAfter = (await call('/api/workbench-knowledge/projects')).json.projects.find((p) => p.id === project.id)
  assert.equal(projectAfter.goal, newGoal, 'projects endpoint shows new goal without manual refresh/sync')
  assert.equal(projectAfter.next, newNext, 'projects endpoint shows new next step without manual refresh/sync')
  assert.equal(projectAfter.delivery.rel, deliverableRel, 'formal delivery unchanged by README edit')
  assert.ok((await call('/api/workbench-knowledge/search', { method: 'POST', body: { query: '周五评审首页设计稿' } })).json.results.some((r) => r.rel === `${project.rel}/00-项目说明/README.md`), 'search reflects external edit')
  const changesAfter = await call(`/api/workbench-knowledge/changes?since=${since}&wait=0`)
  assert.equal(changesAfter.json.revision, changeRes.json.revision)

  // ---- 5. Restart Host: same library state persisted on disk ---------------
  const stopped = await host.stop()
  assert.equal(stopped.stopped, true)
  host = await start()
  hosts.push(host)
  cookie = await login(host)
  call = makeCall(host, cookie)
  const metaRestart = await call('/api/workbench-knowledge/meta')
  assert.equal(metaRestart.status, 200)
  assert.equal(metaRestart.json.initialized, true, 'initialized library survives restart')
  assert.ok(metaRestart.json.revision >= changeRes.json.revision, 'revision not rolled back by restart')
  assert.equal(metaRestart.json.libraryId, beforeChange.libraryId, 'stable library id across restart')
  const projectRestart = (await call('/api/workbench-knowledge/projects')).json.projects.find((p) => p.id === project.id)
  assert.equal(projectRestart.goal, newGoal)
  assert.equal(projectRestart.next, newNext)
  assert.equal(projectRestart.delivery.rel, deliverableRel)
  const skillRestart = (await call('/api/workbench-knowledge/skills')).json.skills
  assert.equal(skillRestart.length, 1)
  assert.equal(skillRestart[0].revision, 3)
  const docRestart = await call('/api/workbench-knowledge/document/read', { method: 'POST', body: { rel: deliverableRel } })
  assert.equal(docRestart.status, 200)
  assert.ok(docRestart.json.content.includes('官网信息架构、首页方案与排期'))
  assert.equal((await host.stop()).stopped, true)

  // ---- 6. Uninstall plugin: route gone, data files byte-identical ----------
  const beforeUninstall = await hashTree(dataRoot)
  assert.ok(beforeUninstall['00-总控台/05-项目管理/项目索引.md'])
  assert.ok(beforeUninstall['.no996/knowledge-state.json'])
  assert.ok(Object.keys(beforeUninstall).some((rel) => rel.startsWith(`${SKILLS_DIR}/访谈整理专家/`)))
  runPluginCli(['remove', pluginName], dshHome, workspaceDir)
  const profileAfter = JSON.parse(await readFile(join(dshHome, 'profiles', 'web', 'package.json'), 'utf8'))
  assert.ok(!profileAfter.dsh.profile.bundles.includes(pluginName), 'bundle removed from test profile')
  assert.deepEqual(await hashTree(dataRoot), beforeUninstall, 'uninstall does not alter any library file')

  host = await start()
  hosts.push(host)
  cookie = await login(host)
  call = makeCall(host, cookie)
  const metaWithout = await call('/api/workbench-knowledge/meta')
  assert.ok(metaWithout.status === 404 || !metaWithout.contentType.includes('application/json'), `knowledge route must be gone after uninstall (status=${metaWithout.status})`)
  assert.ok(!metaWithout.text.includes('"projectSubdirs"'), 'plugin meta payload is no longer served')
  assert.deepEqual(await hashTree(dataRoot), beforeUninstall, 'starting Host without the plugin does not alter library files')
  await host.stop()
  console.log('KNOWLEDGE_OFFICIAL_OK', JSON.stringify({ externalEditLatencyMs: elapsed }))
})
