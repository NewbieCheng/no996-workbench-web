/**
 * Knowledge project discovery + starter examples (source Host modules).
 *
 * Covers scan-time registration of standard project folders copied into a
 * library, qualification rules (trusted project_id, or title + 目标 + enough
 * template subdirs), read-only external-state discovery without touching the
 * source tree, same-id rename migration, rescan idempotency, extended
 * describeProject fields, skill display fields, seeded examples, and the
 * bootstrap `includeExamples` gate (fresh empty library only).
 *
 * Everything runs against `src/server/` + `src/host.js` in OS-temp dirs with
 * synthetic content. No built `lib/`, no real user library, no model.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import { existsSync } from 'node:fs'
import { cp, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import * as sourceHost from '../../../plugins/workbench-knowledge/src/host.js'
import { KnowledgeLibrary } from '../../../plugins/workbench-knowledge/src/server/library.js'
import { PROJECT_SUBDIRS, SKILLS_DIR } from '../../../plugins/workbench-knowledge/src/server/config.js'

const sha256 = (value) => createHash('sha256').update(value).digest('hex')
const ownerPeer = { principal: { kind: 'owner' }, signal: new AbortController().signal }

async function makeTemp(t, prefix = 'no996-kb-discovery-') {
  const dir = await mkdtemp(join(tmpdir(), prefix))
  t.after(() => rm(dir, { recursive: true, force: true, maxRetries: 8, retryDelay: 60 }))
  return dir
}

async function makeLib(t, temp, { readonly = false, name = 'library' } = {}) {
  const root = join(temp, name)
  const lib = new KnowledgeLibrary(root, {}, readonly
    ? { readonly: true, stateDir: join(temp, `${name}-external-state`) }
    : {})
  t.after(() => { try { lib.dispose() } catch { /* already disposed */ } })
  return { root, lib }
}

async function initStandard(lib, options = {}) {
  await lib.initLibrary(options)
  await lib.reconcile('test-init')
}

async function writeReadme(root, relDir, content) {
  const dir = join(root, relDir, '00-项目说明')
  await mkdir(dir, { recursive: true })
  await writeFile(join(dir, 'README.md'), content, 'utf8')
}

async function addSubdirs(root, relDir, subdirs = PROJECT_SUBDIRS) {
  for (const sub of subdirs) await mkdir(join(root, relDir, sub), { recursive: true })
}

const qualifiedReadme = (name, extra = '') => `---
title: ${name}
category: 内容
owner: 示例团队
status: ongoing
started_at: 2026-12-01
updated_at: 2026-12-20
---

# ${name}

## 目标

让用户更容易查看项目。

## 当前进展

正在整理第一批资料。

## 已完成

第一批资料已归档。

## 正在做

正在核对进展口径。

## 下一步

确认下周计划。

## 说明

这是发现测试用的说明。

## 项目历程

- 2026-12-20 | 补齐项目历程。
- 2026-12-01：建立项目。
${extra}
`

test('copied standard project is discovered and registered on rescan', async (t) => {
  const temp = await makeTemp(t)
  const a = await makeLib(t, temp, { name: 'a' })
  await initStandard(a.lib)
  const { project } = await a.lib.createProject({ name: '示例项目', category: '内容', goal: '目标甲', owner: '示例团队', next: '后续步骤' })
  a.lib.dispose()

  const b = await makeLib(t, temp, { name: 'b' })
  await initStandard(b.lib)
  assert.equal(b.lib.meta().projectsCount, 0)
  await cp(join(a.root, project.rel), join(b.root, project.rel), { recursive: true })
  await b.lib.reconcile('test-copy')

  const projects = await b.lib.listProjects()
  assert.equal(projects.length, 1)
  assert.equal(projects[0].name, '示例项目')
  assert.equal(projects[0].category, '内容')
  assert.equal(projects[0].goal, '目标甲')
  assert.equal(projects[0].next, '后续步骤')
  assert.equal(b.lib.meta().projectsCount, 1)
  assert.equal((await b.lib.getProject(project.id))?.name, '示例项目')
})

test('category template folders alone are not projects', async (t) => {
  const temp = await makeTemp(t)
  const { lib } = await makeLib(t, temp)
  await initStandard(lib, { includeTemplates: true })
  assert.equal((await lib.listProjects()).length, 0)
  assert.equal(lib.meta().projectsCount, 0)
})

test('folders without title/goal evidence (or too few template subdirs) are not discovered', async (t) => {
  const temp = await makeTemp(t)
  const { root, lib } = await makeLib(t, temp)
  await initStandard(lib, { includeTemplates: true })

  // README without title, without 目标 section, no template subdirs.
  await writeReadme(root, '04-业务项目/内容/无标题项目', '# 随手记\n\n只是一些笔记。\n')
  await addSubdirs(root, '04-业务项目/内容/无标题项目', ['00-项目说明', '01-目标与计划'])

  // Title + goal present, but fewer than 4 standard subdirectories.
  await writeReadme(root, '04-业务项目/内容/证据不足项目', qualifiedReadme('证据不足项目'))
  await addSubdirs(root, '04-业务项目/内容/证据不足项目', ['00-项目说明', '01-目标与计划', '02-项目资料'])

  await lib.reconcile('test-unqualified')
  assert.equal((await lib.listProjects()).length, 0)
  assert.equal(lib.meta().projectsCount, 0)
})

test('qualified legacy folder without分类层 or project_id gets the stable generated id', async (t) => {
  const temp = await makeTemp(t)
  const { root, lib } = await makeLib(t, temp)
  await initStandard(lib)

  const relNested = '04-业务项目/内容/手工项目'
  await writeReadme(root, relNested, qualifiedReadme('手工项目'))
  await addSubdirs(root, relNested)
  const relFlat = '04-业务项目/扁平项目'
  await writeReadme(root, relFlat, qualifiedReadme('扁平项目'))
  await addSubdirs(root, relFlat)

  await lib.reconcile('test-legacy')
  const projects = await lib.listProjects()
  assert.equal(projects.length, 2)
  const byRel = new Map(projects.map((p) => [p.rel, p]))
  assert.equal(byRel.get(relNested)?.id, `prj_${sha256(`${resolve(root)}:${relNested}`).slice(0, 12)}`)
  assert.equal(byRel.get(relFlat)?.id, `prj_${sha256(`${resolve(root)}:${relFlat}`).slice(0, 12)}`)
  assert.equal(byRel.get(relFlat)?.category, '内容', 'flat legacy project keeps its frontmatter category')
})

test('describeProject exposes extended README fields and history in both line formats', async (t) => {
  const temp = await makeTemp(t)
  const { root, lib } = await makeLib(t, temp)
  await initStandard(lib)
  const relDir = '04-业务项目/内容/字段项目'
  await writeReadme(root, relDir, qualifiedReadme('字段项目'))
  await addSubdirs(root, relDir)
  await lib.reconcile('test-fields')

  const [project] = await lib.listProjects()
  assert.equal(project.title, '字段项目')
  assert.equal(project.status, 'ongoing')
  assert.equal(project.startedAt, '2026-12-01')
  assert.equal(project.updatedAt, '2026-12-20')
  assert.equal(project.currentProgress, '正在整理第一批资料。')
  assert.equal(project.completed, '第一批资料已归档。')
  assert.equal(project.doing, '正在核对进展口径。')
  assert.equal(project.background, '这是发现测试用的说明。')
  assert.deepEqual(project.history, [
    { date: '2026-12-20', text: '补齐项目历程。' },
    { date: '2026-12-01', text: '建立项目。' },
  ])
})

test('read-only external-state library discovers projects without writing the source tree', async (t) => {
  const temp = await makeTemp(t)
  const a = await makeLib(t, temp)
  await initStandard(a.lib)
  await a.lib.createProject({ name: '只读项目', category: '内容', goal: '只读展示', owner: '示例团队', next: '下一步' })
  a.lib.dispose()

  const hashTree = async (dir, prefix = '') => {
    const result = {}
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      if (entry.name === '.no996') continue
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name
      if (entry.isDirectory()) Object.assign(result, await hashTree(join(dir, entry.name), rel))
      else if (entry.isFile()) result[rel] = sha256(await readFile(join(dir, entry.name)))
    }
    return result
  }
  const before = await hashTree(a.root)

  const ro = await makeLib(t, temp, { readonly: true })
  assert.equal(ro.root, a.root)
  await ro.lib.initIndexOnly()
  await ro.lib.reconcile('test-readonly')
  const projects = await ro.lib.listProjects()
  assert.equal(projects.length, 1)
  assert.equal(projects[0].name, '只读项目')
  assert.equal(ro.lib.meta().projectsCount, 1)
  assert.deepEqual(await hashTree(a.root), before, 'source tree untouched')
})

test('renaming a registered project folder migrates the registration to the new path', async (t) => {
  const temp = await makeTemp(t)
  const { root, lib } = await makeLib(t, temp)
  await initStandard(lib)
  const { project } = await lib.createProject({ name: '旧名字项目', category: '内容', goal: '目标', owner: '示例团队', next: '下一步' })
  const oldRel = project.rel
  const newRel = '04-业务项目/内容/新名字项目'
  await rename(join(root, oldRel), join(root, newRel))
  await lib.reconcile('test-rename')

  const projects = await lib.listProjects()
  assert.equal(projects.length, 1)
  assert.equal(projects[0].id, project.id)
  assert.equal(projects[0].rel, newRel)
  assert.equal(lib.meta().projectsCount, 1)
})

test('rescan is idempotent: no new revision, no duplicate registration', async (t) => {
  const temp = await makeTemp(t)
  const { root, lib } = await makeLib(t, temp)
  await initStandard(lib)
  const relDir = '04-业务项目/内容/幂等项目'
  await writeReadme(root, relDir, qualifiedReadme('幂等项目'))
  await addSubdirs(root, relDir)
  await lib.reconcile('test-idem-1')
  const afterFirst = { revision: lib.state.revision, count: lib.meta().projectsCount, projects: (await lib.listProjects()).length }
  assert.equal(afterFirst.projects, 1)

  await lib.reconcile('test-idem-2')
  await lib.reconcile('test-idem-3')
  assert.equal(lib.state.revision, afterFirst.revision)
  assert.equal(lib.meta().projectsCount, afterFirst.count)
  assert.equal((await lib.listProjects()).length, 1)
})

test('scanSkills publishes displayName/category/input/output/example without inventing missing ones', async (t) => {
  const temp = await makeTemp(t)
  const { root, lib } = await makeLib(t, temp)
  await initStandard(lib)
  const skillDir = join(root, SKILLS_DIR, '演示技能')
  await mkdir(skillDir, { recursive: true })
  await writeFile(join(skillDir, 'SKILL.md'), [
    '---',
    'name: demo-skill',
    'description: 演示用技能说明。',
    'display_name: 演示技能展示名',
    'category: 内容创作',
    'input: 一段示例输入',
    'output: 一段示例输出',
    'example: 请演示一次。',
    '---',
    '',
    '# 演示技能',
    '',
  ].join('\n'), 'utf8')
  const bareDir = join(root, SKILLS_DIR, '简易技能')
  await mkdir(bareDir, { recursive: true })
  await writeFile(join(bareDir, 'SKILL.md'), '---\nname: bare-skill\ndescription: 只有名称与描述。\n---\n\n# 简易技能\n', 'utf8')
  await lib.reconcile('test-skills')

  const skills = await lib.skills()
  const demo = skills.find((s) => s.name === 'demo-skill')
  assert.ok(demo)
  assert.equal(demo.displayName, '演示技能展示名')
  assert.equal(demo.category, '内容创作')
  assert.equal(demo.input, '一段示例输入')
  assert.equal(demo.output, '一段示例输出')
  assert.equal(demo.example, '请演示一次。')
  const bare = skills.find((s) => s.name === 'bare-skill')
  assert.ok(bare)
  assert.equal(bare.displayName, 'bare-skill')
  assert.equal(bare.category, null)
  assert.equal(bare.input, null)
  assert.equal(bare.output, null)
  assert.equal(bare.example, null)
})

test('seedStarterExamples builds 9 projects, deliveries, docs and 6 skills exactly once', async (t) => {
  const temp = await makeTemp(t)
  const { root, lib } = await makeLib(t, temp)
  await initStandard(lib)

  const first = await lib.seedStarterExamples()
  assert.equal(first.seeded, true)
  assert.deepEqual(first.warnings, [])
  assert.equal(first.created.length, 17)

  const projects = await lib.listProjects()
  assert.equal(projects.length, 9)
  assert.equal(lib.meta().projectsCount, 9)
  const firstname = projects.find((p) => p.name === '超级智能体平台')
  assert.ok(firstname)
  assert.equal(firstname.history.length, 4)
  assert.ok(firstname.completed.includes('记忆第二版'))
  assert.ok(firstname.delivery?.exists, 'first project delivery is set and readable')
  const sales = projects.find((p) => p.name === 'AI 销冠系统')
  assert.ok(sales)
  assert.equal(sales.delivery, null, 'sales project intentionally has no delivery')

  const skills = await lib.skills()
  assert.equal(skills.filter((s) => s.valid).length, 6)
  assert.ok(skills.every((s) => s.displayName && s.category && s.input && s.output && s.example))

  const state = JSON.parse(await readFile(join(root, '.no996', 'knowledge-state.json'), 'utf8'))
  assert.equal(state.starterExamples.version, 1)
  assert.equal(state.starterExamples.completed.length, 17)

  const second = await lib.seedStarterExamples()
  assert.equal(second.seeded, true)
  assert.deepEqual(second.created, [])
  assert.equal(second.skipped.length, 17)
  assert.equal((await lib.listProjects()).length, 9)
})

async function startSourceServer(t, { root } = {}) {
  const temp = await makeTemp(t, 'no996-kb-bootstrap-')
  const env = { NO996_KNOWLEDGE_SETTINGS_DIR: join(temp, 'settings'), NO996_KNOWLEDGE_POLL_MS: '60000' }
  const targetRoot = root || join(temp, 'library')
  const instance = sourceHost.createKnowledgeServer({ config: { dataRoot: targetRoot }, env, watch: false })
  t.after(() => instance.close())
  await instance.ready
  const server = createServer((req, res) => {
    Promise.resolve(instance.handler(req, res, ownerPeer)).catch(() => {
      if (!res.headersSent) { res.writeHead(500); res.end() }
    })
  })
  await new Promise((done) => server.listen(0, '127.0.0.1', done))
  t.after(async () => {
    server.closeAllConnections?.()
    await new Promise((done) => server.close(() => done()))
  })
  const origin = `http://127.0.0.1:${server.address().port}`
  const request = async (sub, { method = 'GET', body } = {}) => {
    const res = await fetch(`${origin}/api/workbench-knowledge${sub}`, {
      method,
      headers: { origin, 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    const text = await res.text()
    return { status: res.status, json: text ? JSON.parse(text) : null }
  }
  const runBootstrap = async (body) => {
    const started = await request('/bootstrap/run', { method: 'POST', body })
    assert.equal(started.status, 200, JSON.stringify(started.json))
    const jobId = started.json.jobId
    assert.ok(jobId)
    const deadline = Date.now() + 60000
    for (;;) {
      const job = await request(`/bootstrap/job?id=${encodeURIComponent(jobId)}`)
      assert.equal(job.status, 200)
      if (job.json.state === 'done') return job.json
      if (job.json.state === 'error') throw new Error(`bootstrap failed: ${JSON.stringify(job.json.error)}`)
      if (Date.now() > deadline) throw new Error(`bootstrap timed out: ${JSON.stringify(job.json.logs?.slice(-3))}`)
      await new Promise((done) => setTimeout(done, 100))
    }
  }
  return { temp, root: targetRoot, request, runBootstrap }
}

test('bootstrap/run with includeExamples seeds a fresh empty library', async (t) => {
  const { root, request, runBootstrap } = await startSourceServer(t)
  const job = await runBootstrap({ dataRoot: root, mode: 'standard', includeExamples: true })
  assert.equal(job.state, 'done')

  const meta = await request('/meta')
  assert.equal(meta.json.projectsCount, 9)
  const projects = await request('/projects')
  assert.equal(projects.json.projects.length, 9)
  const names = projects.json.projects.map((p) => p.name)
  for (const expected of ['超级智能体平台', '上海 AI 分享会', '公众号内容运营', 'AI 销冠系统', '直播运营', '小红书账号运营', '企业 AI 实战课', '客户案例库', '杭州线下沙龙']) {
    assert.ok(names.includes(expected), `missing ${expected}`)
  }
  const state = JSON.parse(await readFile(join(root, '.no996', 'knowledge-state.json'), 'utf8'))
  assert.equal(state.starterExamples.completed.length, 17)
})

test('bootstrap/run with includeExamples does not seed a non-empty existing folder', async (t) => {
  const temp = await makeTemp(t, 'no996-kb-bootstrap-nonempty-')
  const root = join(temp, 'library')
  await mkdir(root, { recursive: true })
  await writeFile(join(root, '已有笔记.md'), '# 已有笔记\n', 'utf8')

  const { request, runBootstrap } = await startSourceServer(t, { root })
  const job = await runBootstrap({ dataRoot: root, mode: 'standard', includeExamples: true })
  assert.equal(job.state, 'done')

  const meta = await request('/meta')
  assert.equal(meta.json.projectsCount, 0)
  assert.equal(existsSync(join(root, '04-业务项目', '工具与网站', '超级智能体平台')), false)
  const state = JSON.parse(await readFile(join(root, '.no996', 'knowledge-state.json'), 'utf8'))
  assert.ok(!state.starterExamples?.completed?.length, 'no starter items recorded')
})
