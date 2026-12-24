/**
 * Phase-1 M1 dual-install official Host matrix (no model call):
 *  - install order A: memory -> knowledge; order B: knowledge -> memory
 *  - both bundles serve their real authenticated routes at the same time
 *  - remove knowledge: memory keeps working, knowledge route gone, files unchanged
 *    then re-add knowledge: both work again with data intact (disable/enable via bundle removal)
 *  - remove memory: knowledge keeps working, memory route gone, user files unchanged
 *    then re-add memory: both work again
 *
 * Temp DSH_HOME / workspace / data root only. Run:
 *   node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-first-phase/official-host-dual.integration.mjs
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdtemp, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { startOfficialHost } from '../../../server/native/index.ts'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '..', '..', '..')
const memoryDir = join(repoRoot, 'plugins', 'workbench-memory')
const knowledgeDir = join(repoRoot, 'plugins', 'workbench-knowledge')
const memoryName = 'no996-workbench-memory'
const knowledgeName = 'no996-workbench-knowledge'
const l0Overlay = join(repoRoot, 'tests', 'local', 'workbench-memory-native', 'ui-l0.patch.yml')
const localNode = join(repoRoot, 'node_modules', 'node', 'bin', process.platform === 'win32' ? 'node.exe' : 'node')
const nodeExec = existsSync(localNode) ? localNode : process.execPath
const dshBin = join(repoRoot, 'node_modules', '@deepseek-ai', 'dsh', 'lib', 'bin.js')
const sha256 = (value) => createHash('sha256').update(value).digest('hex')

async function hashTree(root, { exclude = [] } = {}) {
  const result = {}
  const walk = async (dir) => {
    if (!existsSync(dir)) return
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name)
      const rel = relative(root, full).replace(/\\/g, '/')
      if (exclude.some((prefix) => rel === prefix || rel.startsWith(prefix.replace(/\/$/, '') + '/'))) continue
      if (entry.isDirectory()) await walk(full)
      else if (entry.isFile()) result[rel] = sha256(await readFile(full))
    }
  }
  await walk(root)
  return result
}

function runPluginCli(args, dshHome, cwd) {
  const env = { ...process.env, DSH_HOME: dshHome, NO_COLOR: '1' }
  for (const key of Object.keys(env)) {
    if ((key.startsWith('DSH_') && key !== 'DSH_HOME') || key.startsWith('WORKBENCH_') || key.startsWith('NO996_')) delete env[key]
  }
  const result = spawnSync(nodeExec, [dshBin, 'plugin', '--profile', 'web', ...args], { cwd, env, encoding: 'utf8', timeout: 180_000, windowsHide: true })
  assert.equal(result.status, 0, `dsh plugin ${args.join(' ')} failed: status=${result.status} stderr=${String(result.stderr ?? '').slice(-300)}`)
  return result
}

test('dual bundle matrix: both install orders, both work together, remove/re-add either keeps the other working and never deletes data', async (t) => {
  const runRoot = await mkdtemp(join(tmpdir(), 'no996-phase1-dual-int-'))
  const hosts = []
  t.after(async () => {
    for (const host of hosts) await host.stop().catch(() => {})
    await rm(runRoot, { recursive: true, force: true, maxRetries: 8, retryDelay: 120 }).catch(() => {})
  })
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

  async function environment(label, envData, kbRoot, spaceData, installOrder) {
    const dshHome = join(runRoot, `${label}-dsh-home`)
    const workspaceDir = join(runRoot, `${label}-workspace`)
    await mkdir(workspaceDir, { recursive: true })
    const start = () => startOfficialHost({ repoRoot, dshHome, workspaceDir, patches: [l0Overlay], env: envData, startupTimeoutMs: 90_000 })
    const warm = await start()
    await warm.stop()
    for (const bundle of installOrder) runPluginCli(['add', bundle === 'memory' ? memoryDir : knowledgeDir], dshHome, workspaceDir)
    const loginAndCall = async () => {
      const host = await start()
      hosts.push(host)
      const loginRes = await fetch(host.loginUrl, { redirect: 'manual' })
      const cookie = (loginRes.headers.get('set-cookie') ?? '').split(';')[0]
      assert.ok(cookie.startsWith('dsh-auth-'))
      const origin = host.origin
      const call = async (path, { method = 'GET', body } = {}) => {
        const res = await fetch(origin + path, { method, headers: { origin, cookie, 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) })
        const text = await res.text()
        let json = null
        try { json = text ? JSON.parse(text) : null } catch {}
        return { status: res.status, text, json, contentType: res.headers.get('content-type') ?? '' }
      }
      return { host, call }
    }
    return { dshHome, workspaceDir, kbRoot, spaceData, start, loginAndCall }
  }

  const pluginServed = (res) => res.status === 200 && res.json !== null && res.contentType.includes('application/json')

  // ======================= Order A: memory first, then knowledge =======================
  {
    const spaceData = join(runRoot, 'a-data')
    const kbRoot = join(spaceData, '超级AI助理')
    const envData = { WORKBENCH_MEMORY_DATA_ROOT: spaceData, WORKBENCH_KNOWLEDGE_DATA_ROOT: kbRoot, NO996_KNOWLEDGE_POLL_MS: '300' }
    const envA = await environment('a', envData, kbRoot, spaceData, ['memory', 'knowledge'])
    const profile = JSON.parse(await readFile(join(envA.dshHome, 'profiles', 'web', 'package.json'), 'utf8'))
    const bundles = profile.dsh.profile.bundles
    assert.ok(bundles.indexOf(memoryName) >= 0 && bundles.indexOf(memoryName) < bundles.indexOf(knowledgeName), `order A bundles: ${JSON.stringify(bundles)}`)

    let { host, call } = await envA.loginAndCall()
    // Both routes live & usable at the same time.
    let memMeta = await call('/api/workbench-memory/meta')
    let kbMeta = await call('/api/workbench-knowledge/meta')
    assert.equal(memMeta.status, 200, memMeta.text.slice(0, 200))
    assert.equal(memMeta.json.configured, true)
    assert.equal(kbMeta.status, 200, kbMeta.text.slice(0, 200))
    assert.equal(kbMeta.json.configured, true)
    assert.equal((await call('/api/workbench-knowledge/bootstrap/confirm', { method: 'POST', body: { includeTemplates: false } })).status, 200)
    const memDoc = await call('/api/workbench-memory/brain/document/save', { method: 'POST', body: { type: 'preference', title: '双装矩阵记忆：朋友圈开头不写家人们', body: '朋友圈开头直接写具体场景，不用家人们。', scope: 'workspace', privacy: 'internal', tags: ['dual-matrix'] } })
    assert.equal(memDoc.status, 200, memDoc.text.slice(0, 200))
    const project = await call('/api/workbench-knowledge/project/create', { method: 'POST', body: { name: '官网改版', category: '04-客户交付', goal: '上线新官网', owner: '李四', next: '评审终稿' } })
    assert.equal(project.status, 200, project.text.slice(0, 200))
    const projectRel = project.json.project.rel
    const kbDoc = await call('/api/workbench-knowledge/document/create', { method: 'POST', body: { dir: `${projectRel}/05-成果与交付`, name: '官网方案', content: '# 官网方案\n双装矩阵交付正文，独有词：青松交付。' } })
    assert.equal(kbDoc.status, 200, kbDoc.text.slice(0, 200))
    assert.equal((await call('/api/workbench-knowledge/delivery/set', { method: 'POST', body: { projectId: project.json.project.id, rel: kbDoc.json.rel } })).status, 200)
    // Both data stores live under the injected roots, not in a shared/real location.
    assert.ok(existsSync(join(spaceData, 'MyBrain', '.brain', 'state.json')))
    assert.ok(existsSync(join(kbRoot, ...kbDoc.json.rel.split('/'))))
    const userFilesBefore = await hashTree(spaceData, { exclude: ['.no996', 'workbench', 'MyBrain/.brain/search-index.sqlite', 'MyBrain/.brain/search-index.sqlite-wal', 'MyBrain/.brain/search-index.sqlite-shm'] })
    assert.ok(userFilesBefore[`超级AI助理/${projectRel}/00-项目说明/README.md`])
    await host.stop()

    // ---- Remove knowledge: memory keeps working; knowledge route gone; no file altered ----
    const beforeRemoveKnowledge = await hashTree(kbRoot, { exclude: ['.no996/host.lock', 'workbench'] })
    runPluginCli(['remove', knowledgeName], envA.dshHome, envA.workspaceDir)
    ;({ host, call } = await envA.loginAndCall())
    memMeta = await call('/api/workbench-memory/meta')
    assert.equal(pluginServed(memMeta), true, 'memory still served after removing knowledge')
    assert.equal(memMeta.json.configured, true)
    const memSearch1 = await call('/api/workbench-memory/brain/search', { method: 'POST', body: { query: '家人们', mode: 'current', limit: 10 } })
    assert.ok(memSearch1.json.items.some((item) => item.document.id === memDoc.json.document.id), 'memory search still works without knowledge')
    const kbGone = await call('/api/workbench-knowledge/meta')
    assert.equal(pluginServed(kbGone), false, `knowledge route gone after removal (status=${kbGone.status})`)
    assert.ok(!kbGone.text.includes('projectSubdirs'))
    const afterRemoveKnowledge = await hashTree(kbRoot, { exclude: ['.no996/host.lock', 'workbench'] })
    assert.deepEqual(afterRemoveKnowledge, beforeRemoveKnowledge, 'removing/starting without knowledge never alters library files')
    await host.stop()

    // ---- Re-add knowledge (enable again): both work, data intact ----
    runPluginCli(['add', knowledgeDir], envA.dshHome, envA.workspaceDir)
    ;({ host, call } = await envA.loginAndCall())
    assert.equal(pluginServed(await call('/api/workbench-memory/meta')), true)
    kbMeta = await call('/api/workbench-knowledge/meta')
    assert.equal(pluginServed(kbMeta), true, 'knowledge served again after re-add')
    assert.equal(kbMeta.json.initialized, true)
    const kbSearch1 = await call('/api/workbench-knowledge/search', { method: 'POST', body: { query: '青松交付' } })
    assert.ok(kbSearch1.json.results.some((r) => r.rel === kbDoc.json.rel), 'knowledge search still finds the deliverable after re-enable')
    const kbProjects1 = await call('/api/workbench-knowledge/projects')
    assert.equal(kbProjects1.json.projects[0].delivery.rel, kbDoc.json.rel, 'designated delivery survived disable/enable')
    const kbRead1 = await call('/api/workbench-knowledge/document/read', { method: 'POST', body: { rel: kbDoc.json.rel } })
    assert.ok(kbRead1.json.content.includes('青松交付'))
    await host.stop()

    // ---- Remove memory: knowledge keeps working; memory route gone; user files unchanged ----
    // Exclude plugin-private runtime metadata (the still-running knowledge Host renews its own host.lock).
    const userFilesBeforeRemoveMemory = await hashTree(spaceData, { exclude: ['.no996', 'workbench', '超级AI助理/.no996', 'MyBrain/.brain/search-index.sqlite', 'MyBrain/.brain/search-index.sqlite-wal', 'MyBrain/.brain/search-index.sqlite-shm'] })
    runPluginCli(['remove', memoryName], envA.dshHome, envA.workspaceDir)
    ;({ host, call } = await envA.loginAndCall())
    const kbAlive = await call('/api/workbench-knowledge/meta')
    assert.equal(pluginServed(kbAlive), true, 'knowledge still served after removing memory')
    const kbSearch2 = await call('/api/workbench-knowledge/search', { method: 'POST', body: { query: '青松交付' } })
    assert.ok(kbSearch2.json.results.some((r) => r.rel === kbDoc.json.rel), 'knowledge search still works without memory')
    const memGone = await call('/api/workbench-memory/meta')
    assert.equal(pluginServed(memGone), false, `memory route gone after removal (status=${memGone.status})`)
    assert.ok(!memGone.text.includes('nativeTurnInjection'))
    const userFilesAfterRemoveMemory = await hashTree(spaceData, { exclude: ['.no996', 'workbench', '超级AI助理/.no996', 'MyBrain/.brain/search-index.sqlite', 'MyBrain/.brain/search-index.sqlite-wal', 'MyBrain/.brain/search-index.sqlite-shm'] })
    assert.deepEqual(userFilesAfterRemoveMemory, userFilesBeforeRemoveMemory, 'removing memory + restarting does not alter or delete user files')
    assert.ok(existsSync(join(spaceData, 'MyBrain', '.brain', 'state.json')), 'MyBrain state file still on disk')
    // The excluded `.no996/host.lock` is live coordination metadata of the still-running knowledge Host, not user data.
    const lockFile = join(kbRoot, '.no996', 'host.lock')
    assert.ok(existsSync(lockFile), 'knowledge Host still holds its live lock while memory is removed')
    const liveLock = JSON.parse(await readFile(lockFile, 'utf8'))
    assert.ok(Number.isInteger(liveLock.pid) && liveLock.pid > 0 && liveLock.pid !== process.pid, 'lock belongs to the separate official Host child process')
    assert.doesNotThrow(() => process.kill(liveLock.pid, 0), 'lock pid is alive')
    assert.ok(typeof liveLock.instanceId === 'string' && liveLock.instanceId.length > 0)
    await host.stop()

    // ---- Re-add memory: both work again, original memory still searchable ----
    runPluginCli(['add', memoryDir], envA.dshHome, envA.workspaceDir)
    ;({ host, call } = await envA.loginAndCall())
    memMeta = await call('/api/workbench-memory/meta')
    assert.equal(pluginServed(memMeta), true, 'memory served again after re-add')
    const memSearch2 = await call('/api/workbench-memory/brain/search', { method: 'POST', body: { query: '家人们', mode: 'current', limit: 10 } })
    assert.ok(memSearch2.json.items.some((item) => item.document.id === memDoc.json.document.id), 'memory survives disable/enable')
    assert.equal(pluginServed(await call('/api/workbench-knowledge/meta')), true, 'both routes served after re-enabling memory')
    assert.ok((await call('/api/workbench-knowledge/search', { method: 'POST', body: { query: '青松交付' } })).json.results.some((r) => r.rel === kbDoc.json.rel))
    await host.stop()
  }

  // ======================= Order B: knowledge first, then memory =======================
  {
    const spaceData = join(runRoot, 'b-data')
    const kbRoot = join(spaceData, '超级AI助理')
    const envData = { WORKBENCH_MEMORY_DATA_ROOT: spaceData, WORKBENCH_KNOWLEDGE_DATA_ROOT: kbRoot, NO996_KNOWLEDGE_POLL_MS: '300' }
    const envB = await environment('b', envData, kbRoot, spaceData, ['knowledge', 'memory'])
    const profile = JSON.parse(await readFile(join(envB.dshHome, 'profiles', 'web', 'package.json'), 'utf8'))
    const bundles = profile.dsh.profile.bundles
    assert.ok(bundles.indexOf(knowledgeName) >= 0 && bundles.indexOf(knowledgeName) < bundles.indexOf(memoryName), `order B bundles: ${JSON.stringify(bundles)}`)

    const { host, call } = await envB.loginAndCall()
    const memMeta = await call('/api/workbench-memory/meta')
    const kbMeta = await call('/api/workbench-knowledge/meta')
    assert.equal(pluginServed(memMeta), true, 'order B: memory served')
    assert.equal(pluginServed(kbMeta), true, 'order B: knowledge served')
    assert.equal(memMeta.json.configured, true)
    assert.equal(kbMeta.json.configured, true)
    assert.equal((await call('/api/workbench-knowledge/bootstrap/confirm', { method: 'POST', body: { includeTemplates: false } })).status, 200)
    const memDoc = await call('/api/workbench-memory/brain/document/save', { method: 'POST', body: { type: 'preference', title: '反序合装记忆：先写结论', body: '工作汇报先给结论再给依据。', scope: 'personal', privacy: 'internal' } })
    assert.equal(memDoc.status, 200, memDoc.text.slice(0, 200))
    const kbProject = await call('/api/workbench-knowledge/project/create', { method: 'POST', body: { name: '反序项目', category: '06-技术与研发', goal: '验证反序合装', next: '验收通过' } })
    assert.equal(kbProject.status, 200, kbProject.text.slice(0, 200))
    const kbDoc = await call('/api/workbench-knowledge/document/create', { method: 'POST', body: { dir: `${kbProject.json.project.rel}/02-项目资料`, name: '反序说明', content: '# 反序说明\n反序安装后两包都工作，独有词：白鹭说明。' } })
    assert.equal(kbDoc.status, 200, kbDoc.text.slice(0, 200))
    assert.ok((await call('/api/workbench-memory/brain/search', { method: 'POST', body: { query: '先给结论', mode: 'current', limit: 10 } })).json.items.some((item) => item.document.id === memDoc.json.document.id))
    assert.ok((await call('/api/workbench-knowledge/search', { method: 'POST', body: { query: '白鹭说明' } })).json.results.some((r) => r.rel === kbDoc.json.rel))
    await host.stop()
    console.log('DUAL_OFFICIAL_MATRIX_OK', JSON.stringify({ orderA: 'memory->knowledge', orderB: 'knowledge->memory', removals: ['knowledge', 'memory'], readds: ['knowledge', 'memory'] }))
  }
})
