/**
 * Knowledge Host HTTP — admission, root configuration, bootstrap preview /
 * confirm (zero overwrite, optional second-level templates), project creation,
 * manual delivery and drafts. Fake ctx on a real loopback HTTP server; no
 * official Host and no real user directory.
 *
 * Run: node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-knowledge/host-http-setup.test.mjs
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import {
  bootstrapLibrary, createLab, exists, hashFile, loadKnowledgeHost, readFile, readState,
  setEnv, waitFor, waitMeta, writeFile, mkdir, stat, readdir, rm,
} from './helpers.mjs'

const hostModule = await loadKnowledgeHost()
const EXPECTED_TOP = [
  '00-总控台', '01-关于我', '02-用户与客户', '03-收集箱', '04-业务项目', '05-学习与情报',
  '06-知识与方法论', '07-内容资产', '08-AI工具与工作流', '09-复盘与成长', '10-历史归档',
]

function baseEnv(temp, extra = {}) {
  return {
    NO996_KNOWLEDGE_SETTINGS_DIR: join(temp, 'settings'),
    DSH_HOME: join(temp, 'dsh-home'),
    ...extra,
  }
}

test('route registration + admission: anonymous 401, guest/aborted/foreign-origin 403, admit fallback, owner 200', async (t) => {
  const lab = await createLab(t)
  setEnv(t, baseEnv(lab.temp))
  const dataRoot = join(lab.temp, 'library')
  const host = await lab.mount(hostModule, { config: { dataRoot } })

  assert.equal(host.state.route.kind, 'prefix')
  assert.equal(host.state.route.path, '/api/workbench-knowledge')
  assert.equal(host.state.route.auth, 'required')
  assert.equal(host.state.route.handler && typeof host.state.route.handler, 'function')
  assert.ok(host.state.effectCount >= 1, 'lifecycle registered via ctx.effect')

  // No Peer from carrier -> handler asks ctx.connection.admit(): default rejects 401.
  assert.equal((await host.get('/meta', { peer: null })).status, 401)
  assert.equal((await host.get('/meta', { peer: null })).json.error.code, 'UNAUTHENTICATED')
  // Non-owner and aborted peers are refused, for reads and writes alike.
  assert.equal((await host.get('/meta', { peer: 'guest' })).status, 403)
  assert.equal((await host.get('/meta', { peer: 'aborted' })).status, 403)
  const guestWrite = await host.post('/config', { dataRoot }, { peer: 'guest' })
  assert.equal(guestWrite.status, 403)
  assert.ok(!guestWrite.text.includes('rootSource'), 'no meta payload leaks to a guest')
  assert.equal((await host.post('/config', { dataRoot }, { peer: null })).status, 401)

  // connection.admit verdicts are honoured: 401 anonymous, 403 cross-origin fence, owner admitted.
  host.state.admit = (req) => {
    const verdict = req.headers['x-admit']
    if (verdict === 'owner') return { peer: host.ownerPeer }
    if (verdict === 'cross-origin') return { rejection: 403 }
    return { rejection: 401 }
  }
  assert.equal((await host.get('/meta', { peer: null })).status, 401)
  assert.equal((await host.get('/meta', { peer: null, headers: { 'x-admit': 'cross-origin' } })).status, 403)
  const viaAdmit = await host.get('/meta', { peer: null, headers: { 'x-admit': 'owner' } })
  assert.equal(viaAdmit.status, 200)

  const meta = viaAdmit.json
  assert.equal(meta.plugin.id, 'no996-workbench-knowledge')
  assert.equal(meta.configured, true)
  assert.equal(resolve(meta.root), resolve(dataRoot))
  assert.equal(meta.rootSource, 'config')
  assert.equal(meta.initialized, false)
  assert.equal(meta.readOnly, false, 'first instance owns the library lock')
  assert.equal(meta.template.length, 11)
  assert.deepEqual(meta.template.map((d) => d.name), EXPECTED_TOP)
  assert.deepEqual(meta.projectSubdirs.length, 8)
  for (const key of ['revision', 'docsCount', 'skillsCount', 'missingRoot', 'watcher', 'libraryId']) {
    assert.ok(key in meta, `meta has ${key}`)
  }
  assert.equal((await host.get('/meta')).headers.get('cache-control'), 'no-store')

  // Before bootstrap: reads are honest and empty, writes that need a library are refused.
  const tree = await host.get('/tree')
  assert.equal(tree.status, 200)
  assert.deepEqual(tree.json.children, [])
  assert.equal(tree.json.initialized, false)
  const search = await host.post('/search', { query: '任何' })
  assert.equal(search.status, 200)
  assert.deepEqual(search.json.results, [])
  assert.equal((await host.post('/document/read', { rel: '00-总控台/x.md' })).status, 404)
  assert.equal(await exists(dataRoot), false, 'uninitialized suggested root is not created by reads')
})

test('/config: unconfigured fails closed; unsafe roots rejected without writing settings; valid root persists across restart', async (t) => {
  const lab = await createLab(t)
  const settingsDir = join(lab.temp, 'settings')
  setEnv(t, baseEnv(lab.temp))
  const settingsFile = join(settingsDir, 'no996-workbench-knowledge.json')
  const host = await lab.mount(hostModule, {})
  const meta0 = await waitMeta(host, (m) => m.configured === false)
  assert.equal(meta0.root, null)
  assert.equal(meta0.rootError, 'DATA_ROOT_UNCONFIGURED')
  assert.equal((await host.get('/tree')).status, 503)
  assert.equal((await host.post('/search', { query: 'x' })).status, 503)
  assert.equal((await host.post('/document/create', { dir: '00-总控台', name: 'x', content: 'x' })).status, 503)
  const confirmUnconfigured = await host.post('/bootstrap/confirm', {})
  assert.equal(confirmUnconfigured.status, 503)

  // Preview works with a candidate root without persisting anything.
  const preview = await host.post('/bootstrap/preview', { dataRoot: join(lab.temp, 'candidate') })
  assert.equal(preview.status, 200)
  assert.equal(preview.json.rootExists, false)
  assert.equal(preview.json.dirs.length, 11)
  assert.ok(preview.json.dirs.every((d) => d.status === 'missing' && d.name in Object.fromEntries(EXPECTED_TOP.map((n) => [n, 1]))))
  assert.equal(await exists(join(lab.temp, 'candidate')), false, 'preview never creates the root')
  assert.equal(await exists(settingsFile), false)

  // Invalid roots are rejected and never persisted.
  const crossing = join(lab.temp, 'crossing-root')
  await mkdir(join(crossing, 'MyBrain'), { recursive: true })
  const invalidRoots = [
    ['relative/not-allowed', 'DATA_ROOT_NOT_ABSOLUTE'],
    [homedir(), 'DATA_ROOT_UNSAFE'],
    [join(lab.temp, 'dsh-home'), 'DATA_ROOT_UNSAFE'],
    [join(lab.temp, 'x', 'MyBrain'), 'DATA_ROOT_CONFLICT_MEMORY'],
    [join(lab.temp, 'x', 'MyBrain', 'memory'), 'DATA_ROOT_CONFLICT_MEMORY'],
    [join(lab.temp, 'x', 'workbench', 'memory-engine'), 'DATA_ROOT_CONFLICT_MEMORY'],
    [join(lab.temp, 'x', '.no996'), 'DATA_ROOT_CONFLICT_MEMORY'],
    [crossing, 'DATA_ROOT_CONFLICT_MEMORY'],
  ]
  if (process.platform === 'win32') invalidRoots.unshift(['C:\\', 'DATA_ROOT_UNSAFE'], ['D:\\', 'DATA_ROOT_UNSAFE'])
  else invalidRoots.unshift(['/', 'DATA_ROOT_UNSAFE'])
  for (const [dataRoot, code] of invalidRoots) {
    const res = await host.post('/config', { dataRoot })
    assert.equal(res.status, 400, `POST /config ${JSON.stringify(dataRoot)} must be rejected: ${res.text.slice(0, 200)}`)
    assert.equal(res.json?.error?.code, code, `POST /config ${JSON.stringify(dataRoot)} error code`)
  }
  assert.equal((await host.post('/bootstrap/preview', { dataRoot: 'C:\\' })).status, 400, 'preview refuses unsafe root')
  assert.equal(await exists(settingsFile), false, 'rejected roots never write the settings file')
  assert.equal(await exists(join(lab.temp, 'x')), false)

  // Valid configuration: persists, rebinds, announces itself in meta.
  const dataRoot = join(lab.temp, 'data', '超级AI助理')
  const configured = await host.post('/config', { dataRoot })
  assert.equal(configured.status, 200, configured.text.slice(0, 300))
  assert.equal(configured.json.configured, true)
  assert.equal(resolve(configured.json.root), resolve(dataRoot))
  assert.equal(configured.json.rootSource, 'settings')
  const saved = JSON.parse(await readFile(settingsFile, 'utf8'))
  assert.equal(resolve(saved.dataRoot), resolve(dataRoot))
  assert.equal(await exists(dataRoot), false, 'configuring a root alone does not create the library')

  const boot = await bootstrapLibrary(host, {})
  assert.equal(boot.initialized, true)
  const created = await host.post('/document/create', { dir: '01-关于我', name: '长期事实', content: '# 长期事实\n偏好简洁直接的表达。' })
  assert.equal(created.status, 200, created.text.slice(0, 300))
  assert.equal(await exists(join(dataRoot, '01-关于我', '长期事实.md')), true)

  // Restart: a brand-new instance with no config and no root env reads the persisted setting.
  await host.close()
  const host2 = await lab.mount(hostModule, {})
  const meta2 = await waitMeta(host2, (m) => m.configured === true && m.initialized === true)
  assert.equal(resolve(meta2.root), resolve(dataRoot))
  assert.equal(meta2.rootSource, 'settings')
  const search2 = await host2.post('/search', { query: '简洁直接' })
  assert.equal(search2.status, 200)
  assert.ok(search2.json.results.some((r) => r.rel === '01-关于我/长期事实.md'))

  // Re-configuring to a different valid root is allowed when not locked; old library stays on disk.
  const dataRootB = join(lab.temp, 'data', '第二个库')
  const reconfigured = await host2.post('/config', { dataRoot: dataRootB })
  assert.equal(reconfigured.status, 200)
  assert.equal(resolve(reconfigured.json.root), resolve(dataRootB))
  assert.equal(reconfigured.json.initialized, false)
  assert.ok((await readdir(dataRoot)).length >= 11, 'old library files remain untouched after switching roots')
})

test('root locks: POST /config is 403 ROOT_LOCKED when config.dataRoot or explicit env fixes the root', async (t) => {
  const lab = await createLab(t)
  setEnv(t, baseEnv(lab.temp))
  const configRoot = join(lab.temp, 'config-root')
  const hostA = await lab.mount(hostModule, { config: { dataRoot: configRoot } })
  await waitMeta(hostA, (m) => m.configured === true)
  const resA = await hostA.post('/config', { dataRoot: join(lab.temp, 'other') })
  assert.equal(resA.status, 403)
  assert.equal(resA.json.error.code, 'ROOT_LOCKED')

  const envRoot = join(lab.temp, 'env-root')
  process.env.WORKBENCH_KNOWLEDGE_DATA_ROOT = envRoot
  const hostB = await lab.mount(hostModule, {})
  const metaB = await waitMeta(hostB, (m) => m.configured === true)
  assert.equal(metaB.rootSource, 'env:WORKBENCH_KNOWLEDGE_DATA_ROOT')
  assert.equal(resolve(metaB.root), resolve(envRoot))
  const resB = await hostB.post('/config', { dataRoot: join(lab.temp, 'other2') })
  assert.equal(resB.status, 403)
  assert.equal(resB.json.error.code, 'ROOT_LOCKED')
  // Env-locked host may still bootstrap the env-provided root without any body dataRoot.
  const bootB = await bootstrapLibrary(hostB, {})
  assert.equal(bootB.initialized, true)
  assert.equal(await exists(join(envRoot, '00-总控台')), true)
})

test('bootstrap preview/confirm: 11 exact dirs, conflict never overwritten, only missing dirs added, existing content preserved', async (t) => {
  const lab = await createLab(t)
  setEnv(t, baseEnv(lab.temp))
  const dataRoot = join(lab.temp, 'data', '超级AI助理')
  const host = await lab.mount(hostModule, { config: { dataRoot } })
  await waitMeta(host, (m) => m.configured === true)

  // Preview on a non-existent root.
  const preview0 = await host.post('/bootstrap/preview', {})
  assert.equal(preview0.status, 200)
  assert.equal(resolve(preview0.json.root), resolve(dataRoot))
  assert.equal(preview0.json.rootExists, false)
  assert.deepEqual(preview0.json.dirs.map((d) => d.name), EXPECTED_TOP)
  for (const dir of preview0.json.dirs) {
    assert.equal(dir.status, 'missing')
    const template = hostModule.TOP_DIRS.find((entry) => entry.name === dir.name)
    assert.deepEqual(dir.children, template.children, `preview exposes optional children template for ${dir.name}`)
  }

  // Existing real-world conflicts: a same-named FILE where a dir belongs, plus populated existing dirs.
  await mkdir(join(dataRoot, '01-关于我', '02-人生经历'), { recursive: true })
  await mkdir(join(dataRoot, '02-用户与客户'), { recursive: true })
  await writeFile(join(dataRoot, '00-总控台'), '占位文件不可覆盖')
  await writeFile(join(dataRoot, '01-关于我', 'keep.md'), '已有笔记不可覆盖')
  await writeFile(join(dataRoot, '01-关于我', '02-人生经历', '旧经历.md'), '旧经历原件')
  const conflictHashBefore = await hashFile(join(dataRoot, '00-总控台'))

  const preview1 = await host.post('/bootstrap/preview', {})
  assert.equal(preview1.status, 200)
  assert.equal(preview1.json.rootExists, true)
  const statusOf = Object.fromEntries(preview1.json.dirs.map((d) => [d.name, d.status]))
  assert.equal(preview1.json.dirs.length, 11)
  assert.equal(statusOf['00-总控台'], 'conflict')
  assert.equal(statusOf['01-关于我'], 'existing')
  assert.equal(statusOf['02-用户与客户'], 'existing')
  assert.equal(statusOf['03-收集箱'], 'missing')

  // Confirm with a conflict: returns 200, reports it in `conflicts`, fills only what it safely can and never overwrites the file.
  const conflictConfirm = await host.post('/bootstrap/confirm', { fullSubdirs: false })
  assert.equal(conflictConfirm.status, 200, conflictConfirm.text.slice(0, 400))
  assert.ok(Array.isArray(conflictConfirm.json.created), 'created is a string list')
  assert.ok(Array.isArray(conflictConfirm.json.existing), 'existing is a string list')
  assert.ok(Array.isArray(conflictConfirm.json.conflicts), 'conflicts is a string list')
  assert.ok(conflictConfirm.json.conflicts.some((n) => String(n).includes('00-总控台')), 'conflict on 00-总控台 is reported')
  assert.ok(!conflictConfirm.json.created.some((n) => String(n).includes('00-总控台')), 'conflicting path is not reported as created')
  assert.equal((await stat(join(dataRoot, '00-总控台'))).isFile(), true, 'conflicting file stays a file, not replaced by a directory')
  assert.equal(await hashFile(join(dataRoot, '00-总控台')), conflictHashBefore, 'conflicting file bytes unchanged')
  assert.equal(await readFile(join(dataRoot, '01-关于我', 'keep.md'), 'utf8'), '已有笔记不可覆盖')
  assert.equal(await readFile(join(dataRoot, '01-关于我', '02-人生经历', '旧经历.md'), 'utf8'), '旧经历原件')

  // Resolve the conflict by moving the stray file away, then confirm fills only what is missing.
  await rm(join(dataRoot, '00-总控台'))
  const confirm1 = await host.post('/bootstrap/confirm', { fullSubdirs: false })
  assert.equal(confirm1.status, 200, confirm1.text.slice(0, 400))
  assert.equal(confirm1.json.initialized, true)
  assert.ok((confirm1.json.created ?? []).some((n) => String(n).includes('00-总控台')), 'created lists newly created items')
  assert.ok((confirm1.json.existing ?? []).some((n) => String(n).includes('01-关于我')), 'existing lists already-present items')
  assert.ok(!JSON.stringify(confirm1.json.created ?? []).includes('01-关于我'), 'existing dir is not reported as newly created')

  for (const name of EXPECTED_TOP) {
    const s = await stat(join(dataRoot, name))
    assert.equal(s.isDirectory(), true, `${name} is a directory`)
  }
  // fullSubdirs=false must not pre-create the optional children templates wholesale.
  assert.equal(await exists(join(dataRoot, '06-知识与方法论', '01-商业认知与战略')), false, 'optional second-level template skipped')
  assert.equal(await exists(join(dataRoot, '01-关于我', '01-个人档案')), false, 'optional second-level template skipped for existing dir')
  // Existing content is preserved byte-for-byte.
  assert.equal(await readFile(join(dataRoot, '01-关于我', 'keep.md'), 'utf8'), '已有笔记不可覆盖')
  assert.equal(await readFile(join(dataRoot, '01-关于我', '02-人生经历', '旧经历.md'), 'utf8'), '旧经历原件')
  // Guide with the exact 11 dirs is generated once.
  const guidePath = join(dataRoot, '00-总控台', '08-系统管理规则', '目录规则.md')
  const guide0 = await readFile(guidePath, 'utf8')
  for (const name of EXPECTED_TOP) assert.ok(guide0.includes(name), `guide mentions ${name}`)

  // Second confirm is a no-op for content: user-edited guide and custom files stay as they are.
  const customGuide = '# 我的目录规则\n自定义内容不可覆盖\n'
  await writeFile(guidePath, customGuide)
  await writeFile(join(dataRoot, '01-关于我', 'README.md'), '# 关于我\n我自己的 README')
  const stateBefore = await readState(dataRoot)
  const confirm2 = await host.post('/bootstrap/confirm', { fullSubdirs: false })
  assert.equal(confirm2.status, 200)
  assert.deepEqual(confirm2.json.created ?? [], [], 'repeat confirm creates nothing')
  assert.equal(await readFile(guidePath, 'utf8'), customGuide, 'edited guide is never overwritten')
  assert.equal(await readFile(join(dataRoot, '01-关于我', 'README.md'), 'utf8'), '# 关于我\n我自己的 README')
  assert.equal(await readFile(join(dataRoot, '01-关于我', 'keep.md'), 'utf8'), '已有笔记不可覆盖')
  const stateAfter = await readState(dataRoot)
  assert.equal(stateAfter.libraryId, stateBefore.libraryId, 'repeat init keeps the same library id')
  assert.equal(stateAfter.createdAt, stateBefore.createdAt, 'repeat init keeps creation time')

  const preview2 = await host.post('/bootstrap/preview', {})
  assert.ok(preview2.json.dirs.every((d) => d.status === 'existing'), 'preview after confirm reports all 11 existing')
})

test('bootstrap optional templates: includeTemplates fills all children; explicit subdirs only selected; illegal paths refused', async (t) => {
  const lab = await createLab(t)
  setEnv(t, baseEnv(lab.temp))

  // (a) includeTemplates:true -> every top dir and every template child exists.
  const rootA = join(lab.temp, 'with-templates')
  const hostA = await lab.mount(hostModule, { config: { dataRoot: rootA } })
  await waitMeta(hostA, (m) => m.configured === true)
  const resA = await hostA.post('/bootstrap/confirm', { includeTemplates: true })
  assert.equal(resA.status, 200, resA.text.slice(0, 400))
  for (const dir of hostModule.TOP_DIRS) {
    assert.equal((await stat(join(rootA, dir.name))).isDirectory(), true)
    for (const child of dir.children) {
      const s = await stat(join(rootA, dir.name, child))
      assert.equal(s.isDirectory(), true, `includeTemplates creates ${dir.name}/${child}`)
    }
  }

  // (b) explicit subdirs: only those children (top-level names or relative paths) are created.
  const rootB = join(lab.temp, 'selected-templates')
  const hostB = await lab.mount(hostModule, { config: { dataRoot: rootB } })
  await waitMeta(hostB, (m) => m.configured === true)
  const selected = ['00-总控台/05-项目管理', '08-AI工具与工作流/01-Skills技能库', '06-知识与方法论/01-商业认知与战略', '03-收集箱']
  const resB = await hostB.post('/bootstrap/confirm', { subdirs: selected })
  assert.equal(resB.status, 200, resB.text.slice(0, 400))
  assert.equal((await stat(join(rootB, '00-总控台', '05-项目管理'))).isDirectory(), true)
  assert.equal((await stat(join(rootB, '08-AI工具与工作流', '01-Skills技能库'))).isDirectory(), true)
  assert.equal((await stat(join(rootB, '06-知识与方法论', '01-商业认知与战略'))).isDirectory(), true)
  for (const name of EXPECTED_TOP) assert.equal((await stat(join(rootB, name))).isDirectory(), true, `top dir ${name} exists`)
  assert.equal(await exists(join(rootB, '00-总控台', '01-战略与方向')), false, 'unselected sibling template not created')
  assert.equal(await exists(join(rootB, '08-AI工具与工作流', '02-提示词库')), false, 'unselected sibling template not created')
  assert.equal(await exists(join(rootB, '06-知识与方法论', '02-AI应用与落地')), false, 'unselected sibling template not created')
  assert.equal(await exists(join(rootB, '01-关于我', '01-个人档案')), false, 'unselected dir template not created')

  // (c) illegal subdirs are refused before anything is created; nothing escapes the library root.
  const rootC = join(lab.temp, 'illegal-templates')
  const hostC = await lab.mount(hostModule, { config: { dataRoot: rootC } })
  await waitMeta(hostC, (m) => m.configured === true)
  for (const subdirs of [
    ['../逃逸'],
    ['00-总控台/../../逃逸'],
    ['C:/Windows'],
    ['/etc'],
    ['00-总控台/不存在的二级目录'],
    ['不存在的顶级目录'],
    ['00-总控台/01-战略与方向/../../逃逸'],
  ]) {
    const res = await hostC.post('/bootstrap/confirm', { subdirs })
    assert.equal(res.status, 400, `illegal subdirs ${JSON.stringify(subdirs)} must be refused, got ${res.status} ${res.text.slice(0, 200)}`)
    assert.ok(res.json?.error?.code, 'refusal carries a structured error code')
  }
  assert.equal(await exists(rootC), false, 'refused bootstrap does not create the root at all')
  assert.equal(await exists(join(lab.temp, '逃逸')), false, 'no traversal directory created outside')
})

test('project creation: 8 subdirs, README fields, 00 index entry, listing; blank/free-text fields are not guessed', async (t) => {
  const lab = await createLab(t)
  setEnv(t, baseEnv(lab.temp))
  const dataRoot = join(lab.temp, 'library')
  const host = await lab.mount(hostModule, { config: { dataRoot } })
  await waitMeta(host, (m) => m.configured === true)
  await bootstrapLibrary(host, { includeTemplates: true })

  const empty = await host.get('/projects')
  assert.equal(empty.status, 200)
  assert.deepEqual(empty.json.projects, [])

  const created = await host.post('/project/create', {
    name: '官网改版', category: '04-客户交付', goal: '六月底上线新官网', owner: '张三', next: '完成首页设计稿', description: '合成测试项目，不涉及真实客户',
  })
  assert.equal(created.status, 200, created.text.slice(0, 400))
  const project = created.json.project
  assert.match(project.id, /^prj_/)
  assert.equal(project.name, '官网改版')
  assert.equal(project.category, '04-客户交付')
  assert.equal(project.rel, '04-业务项目/04-客户交付/官网改版')
  assert.equal(project.delivery, null)
  const projectDir = join(dataRoot, '04-业务项目', '04-客户交付', '官网改版')
  for (const sub of hostModule.PROJECT_SUBDIRS) {
    const s = await stat(join(projectDir, sub))
    assert.equal(s.isDirectory(), true, `project subdir ${sub} exists`)
  }
  assert.equal((await readdir(projectDir)).length, 8, 'exactly the 8 template subdirs at project top level')
  const readme = await readFile(join(projectDir, '00-项目说明', 'README.md'), 'utf8')
  assert.ok(readme.includes(project.id), 'README carries the stable project id')
  assert.ok(readme.includes('六月底上线新官网'))
  assert.ok(readme.includes('张三'))
  assert.ok(readme.includes('完成首页设计稿'))
  for (const sub of hostModule.PROJECT_SUBDIRS) assert.ok(readme.includes(sub), `README index lists ${sub}`)

  const index = await readFile(join(dataRoot, '00-总控台', '05-项目管理', '项目索引.md'), 'utf8')
  assert.ok(index.includes('官网改版'), 'index lists the new project')
  assert.ok(index.includes('04-业务项目/04-客户交付/官网改版/00-项目说明/README.md'), 'index links to the project description')
  assert.ok(index.includes('完成首页设计稿'), 'index carries the next step')
  assert.ok(index.includes('未指定'), 'no delivery yet is shown as unspecified')

  const listed = await host.get('/projects')
  assert.equal(listed.status, 200)
  assert.equal(listed.json.projects.length, 1)
  const p = listed.json.projects[0]
  assert.equal(p.id, project.id)
  assert.equal(p.goal, '六月底上线新官网')
  assert.equal(p.next, '完成首页设计稿')
  assert.equal(p.owner, '张三')
  assert.equal(p.delivery, null)
  assert.ok(Array.isArray(p.drafts), 'project exposes drafts/candidates for UI hints')

  // Duplicate project id/name is refused.
  const duplicate = await host.post('/project/create', { name: '官网改版', category: '04-客户交付' })
  assert.equal(duplicate.status, 409)
  assert.equal(duplicate.json.error.code, 'PROJECT_EXISTS')

  // Invalid names never escape the project area.
  for (const name of ['', '   ', '../逃逸', 'a/b', 'a\\b', 'CON?']) {
    const bad = await host.post('/project/create', { name })
    assert.equal(bad.status, 400, `project name ${JSON.stringify(name)} refused`)
  }
  assert.equal(await exists(join(lab.temp, '逃逸')), false)
  assert.equal(await exists(join(dataRoot, '04-业务项目', '逃逸')), false)

  // Project without category lands under 未分类; missing fields are empty (not fabricated).
  const blank = await host.post('/project/create', { name: '空白项目' })
  assert.equal(blank.status, 200, blank.text.slice(0, 300))
  assert.equal(blank.json.project.rel, '04-业务项目/未分类/空白项目')
  const listed2 = await host.get('/projects')
  const blankListed = listed2.json.projects.find((item) => item.id === blank.json.project.id)
  assert.ok(blankListed)
  assert.ok(['', '待补充', null].includes(blankListed.goal) || blankListed.goal === '待补充', 'goal not guessed')
  assert.ok(!String(blankListed.goal).includes('目标') || blankListed.goal === '待补充')
  assert.ok(['', '待补充', null].includes(blankListed.next))
  // Free text with no `## 目标` / `## 下一步` headings must never be mined for a promise.
  const blankDir = join(dataRoot, '04-业务项目', '未分类', '空白项目')
  await writeFile(join(blankDir, '00-项目说明', 'README.md'), '# 空白项目\n\n随便写点：老板说下周也许上线。\n负责人是隔壁老王。\n')
  await host.post('/sync')
  const listed3 = await host.get('/projects')
  const blank3 = listed3.json.projects.find((item) => item.id === blank.json.project.id)
  assert.ok(['', '待补充', null].includes(blank3.goal), `goal must stay blank/待补充, got ${JSON.stringify(blank3.goal)}`)
  assert.ok(['', '待补充', null].includes(blank3.next), `next must stay blank/待补充, got ${JSON.stringify(blank3.next)}`)
  assert.notEqual(blank3.goal, '老板说下周也许上线。')
  assert.equal(blank3.owner, '', 'owner not guessed from free text')
})

test('delivery is human-designated: draft never replaces formal delivery, outside-project files refused', async (t) => {
  const lab = await createLab(t)
  setEnv(t, baseEnv(lab.temp))
  const dataRoot = join(lab.temp, 'library')
  const host = await lab.mount(hostModule, { config: { dataRoot } })
  await waitMeta(host, (m) => m.configured === true)
  await bootstrapLibrary(host, { includeTemplates: true })

  const p1 = (await host.post('/project/create', { name: '官网改版', category: '04-客户交付', next: '定稿首页' })).json.project
  const p1Dir = join(dataRoot, p1.rel)
  const v1Rel = `${p1.rel}/05-成果与交付/方案-v1.md`
  const v2Rel = `${p1.rel}/05-成果与交付/方案-v2-草稿.md`
  const createV1 = await host.post('/document/create', { dir: `${p1.rel}/05-成果与交付`, name: '方案-v1', content: '# 方案 V1\n已确认的正式交付版本。' })
  assert.equal(createV1.status, 200)
  assert.equal(createV1.json.rel, v1Rel)

  // Setting delivery to a missing file fails.
  const missing = await host.post('/delivery/set', { projectId: p1.id, rel: `${p1.rel}/05-成果与交付/不存在.md` })
  assert.equal(missing.status, 404)
  assert.equal((await host.post('/delivery/set', { projectId: 'prj_unknown', rel: v1Rel })).status, 404)

  const set1 = await host.post('/delivery/set', { projectId: p1.id, rel: v1Rel })
  assert.equal(set1.status, 200, set1.text.slice(0, 300))
  assert.equal(set1.json.project.delivery.rel, v1Rel)
  assert.equal(set1.json.project.delivery.name, '方案-v1.md')
  assert.equal(set1.json.project.delivery.exists, true)

  // Adding a newer draft (external write) must only surface as a candidate hint.
  await writeFile(join(p1Dir, '05-成果与交付', '方案-v2-草稿.md'), '# 方案 V2 草稿\n尚未经过确认的新文件。')
  await host.post('/sync')
  const listed = await host.get('/projects')
  const project = listed.json.projects.find((item) => item.id === p1.id)
  assert.equal(project.delivery.rel, v1Rel, 'formal delivery unchanged by newer draft file')
  assert.notEqual(project.delivery.rel, v2Rel)
  assert.ok(Array.isArray(project.drafts), 'drafts array present')
  const draftRels = project.drafts.map((d) => (typeof d === 'string' ? d : d.rel))
  assert.ok(draftRels.includes(v2Rel), `drafts hint includes the newer draft, got ${JSON.stringify(draftRels)}`)
  assert.ok(!draftRels.includes(v1Rel), 'the formal delivery itself is not listed as a draft')
  // The 00 index keeps pointing at the formal version too.
  const index1 = await readFile(join(dataRoot, '00-总控台', '05-项目管理', '项目索引.md'), 'utf8')
  assert.ok(index1.replace(/%20/g, ' ').includes(v1Rel), 'index links the formal delivery')
  assert.ok(!index1.includes('方案-v2-草稿'), 'index does not adopt the draft')
  // Editing the draft further still never changes the designated delivery.
  await writeFile(join(p1Dir, '05-成果与交付', '方案-v2-草稿.md'), '# 方案 V2 草稿\n第二次修改。')
  await host.post('/sync')
  const listedAgain = await host.get('/projects')
  assert.equal(listedAgain.json.projects.find((item) => item.id === p1.id).delivery.rel, v1Rel)

  // Changing the designation is explicit and human driven.
  const set2 = await host.post('/delivery/set', { projectId: p1.id, rel: v2Rel })
  assert.equal(set2.status, 200)
  assert.equal(set2.json.project.delivery.rel, v2Rel)
  const index2 = await readFile(join(dataRoot, '00-总控台', '05-项目管理', '项目索引.md'), 'utf8')
  assert.ok(index2.includes('方案-v2-草稿.md'), 'index follows the explicit new designation')

  // Outside-project files are refused.
  const personal = await host.post('/document/create', { dir: '01-关于我', name: '个人安排', content: '# 个人安排\n与项目无关。' })
  assert.equal(personal.status, 200)
  const outside = await host.post('/delivery/set', { projectId: p1.id, rel: personal.json.rel })
  assert.equal(outside.status, 400)
  assert.equal(outside.json.error.code, 'OUTSIDE_PROJECT')
  const p2 = (await host.post('/project/create', { name: '内部提效', category: '06-技术与研发' })).json.project
  const otherFile = await host.post('/document/create', { dir: `${p2.rel}/05-成果与交付`, name: '提效方案', content: '# 另一个项目的交付' })
  assert.equal(otherFile.status, 200)
  const crossProject = await host.post('/delivery/set', { projectId: p1.id, rel: otherFile.json.rel })
  assert.equal(crossProject.status, 400)
  assert.equal(crossProject.json.error.code, 'OUTSIDE_PROJECT')
  const traversal = await host.post('/delivery/set', { projectId: p1.id, rel: `${p1.rel}/../../01-关于我/个人安排.md` })
  assert.equal(traversal.status, 400)
  const listedFinal = await host.get('/projects')
  assert.equal(listedFinal.json.projects.find((item) => item.id === p1.id).delivery.rel, v2Rel, 'refused requests left delivery untouched')
})

test('unknown routes/methods stay 404/405 and never write', async (t) => {
  const lab = await createLab(t)
  setEnv(t, baseEnv(lab.temp))
  const dataRoot = join(lab.temp, 'library')
  const host = await lab.mount(hostModule, { config: { dataRoot } })
  await waitMeta(host, (m) => m.configured === true)
  await bootstrapLibrary(host, {})
  assert.equal((await host.get('/does-not-exist')).status, 404)
  assert.equal((await host.post('/does-not-exist', { rel: '00-总控台/a.md' })).status, 404)
  const getRead = await host.get('/document/read')
  assert.ok([404, 405].includes(getRead.status))
  const postMeta = await host.post('/meta', {})
  assert.ok([404, 405].includes(postMeta.status))
  const postTree = await host.post('/tree', {})
  assert.ok([404, 405].includes(postTree.status))
})
