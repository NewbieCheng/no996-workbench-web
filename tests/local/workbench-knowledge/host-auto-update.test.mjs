/**
 * Knowledge Host — automatic updates, revision/changes long-poll, offline root
 * handling, recovery, and single-writer library locking.
 *
 * Run: node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-knowledge/host-auto-update.test.mjs
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import {
  bootstrapLibrary, createLab, exists, hashFile, loadKnowledgeHost, readFile, readState, rename,
  setEnv, sleep, waitFor, waitMeta, writeFile, mkdir, rm,
} from './helpers.mjs'

const hostModule = await loadKnowledgeHost()

async function setup(t, prefix = 'no996-kb-update-') {
  const lab = await createLab(t, prefix)
  const dataRoot = join(lab.temp, 'library')
  setEnv(t, {
    NO996_KNOWLEDGE_SETTINGS_DIR: join(lab.temp, 'settings'),
    DSH_HOME: join(lab.temp, 'dsh-home'),
  })
  const host = await lab.mount(hostModule, { config: { dataRoot } })
  await waitMeta(host, (m) => m.configured === true)
  await bootstrapLibrary(host, { includeTemplates: true })
  return { lab, host, dataRoot }
}

const README = (goal, next, owner = '张三') => [
  '---', 'title: 官网改版', 'status: ongoing', `owner: ${owner}`, '---', '',
  '# 官网改版', '', '## 目标', '', goal, '', '## 下一步', '', next, '', '## 负责人', '', owner, '',
].join('\n')

test('changes long-poll: external edit to 04 project README wakes GET /changes within 5s with new revision, projects update', async (t) => {
  const { host, dataRoot } = await setup(t)
  const projectRes = await host.post('/project/create', { name: '官网改版', category: '04-客户交付', goal: '旧目标：三月底上线', owner: '张三', next: '旧下一步：整理需求' })
  assert.equal(projectRes.status, 200, projectRes.text.slice(0, 300))
  const project = projectRes.json.project
  const readmePath = join(dataRoot, ...project.rel.split('/'), '00-项目说明', 'README.md')

  const meta0 = (await host.get('/meta')).json
  const since = meta0.revision
  assert.ok(since >= 1, 'bootstrap/project produced revisions')

  // Baseline: nothing new since -> immediate response with empty changes for that revision.
  const baseline = await host.get(`/changes?since=${since}`)
  assert.equal(baseline.status, 200)
  for (const key of ['revision', 'libraryId', 'reset', 'changes', 'lastScanAt', 'initialized', 'missingRoot', 'watcher']) {
    assert.ok(key in baseline.json, `changes response includes ${key}`)
  }
  assert.equal(baseline.json.libraryId, meta0.libraryId)
  assert.equal(baseline.json.revision, since)
  assert.equal(baseline.json.reset, false)
  assert.deepEqual(baseline.json.changes, [])
  assert.equal(baseline.json.initialized, true)
  assert.equal(baseline.json.missingRoot, false)

  // Long-poll while a user edits ONLY the original file in an external editor.
  const pending = host.get(`/changes?since=${since}&wait=10000`)
  await sleep(300)
  const newGoal = '新目标：六月底上线新官网'
  const newNext = '新下一步：周五评审首页设计稿'
  await writeFile(readmePath, README(newGoal, newNext))
  const writtenAt = Date.now()
  const response = await pending
  const elapsed = Date.now() - writtenAt
  assert.equal(response.status, 200, response.text.slice(0, 300))
  assert.ok(response.json.revision > since, `long-poll returns a new revision (${since} -> ${response.json.revision})`)
  assert.ok(elapsed <= 5000, `external edit observed within 5s of the stable write (took ${elapsed}ms)`)
  assert.equal(response.json.reset, false)
  assert.equal(response.json.missingRoot, false)
  const freshChanges = response.json.changes.filter((c) => c.revision > since)
  assert.ok(freshChanges.length >= 1, 'new change entries are returned')
  const readmeChange = freshChanges.find((c) => c.rel === `${project.rel}/00-项目说明/README.md`)
  assert.ok(readmeChange, `change entry names the edited README, got ${JSON.stringify(freshChanges)}`)
  assert.equal(readmeChange.type, 'updated')
  assert.equal(readmeChange.revision, response.json.revision, 'batch shares the new revision')
  assert.equal(typeof readmeChange.at, 'string')
  assert.ok(Date.parse(readmeChange.at) > 0, 'change timestamp is an ISO instant')
  assert.equal(new Set(freshChanges.map((c) => c.revision)).size, 1, 'one batch = one revision')
  assert.equal(response.json.revision, (await host.get('/meta')).json.revision, 'meta revision agrees')

  // GET /projects reflects the edit with no manual refresh/sync.
  const projects = await waitFor(async () => {
    const res = await host.get('/projects')
    const item = res.json?.projects?.find((p) => p.id === project.id)
    return item && item.goal === newGoal && item.next === newNext ? item : null
  }, { timeout: 5000, label: 'projects reflect external edit' })
  assert.equal(projects.goal, newGoal)
  assert.equal(projects.next, newNext)
  assert.equal(projects.owner, '张三')

  // Search also reflects the new content on the same revision.
  const search = await host.post('/search', { query: '周五评审首页设计稿' })
  assert.ok(search.json.results.some((r) => r.rel === `${project.rel}/00-项目说明/README.md`), 'search sees the externally edited content')

  // Long-poll timeout: no change -> resolves after the bounded wait with the same revision.
  const newRevision = response.json.revision
  const started = Date.now()
  const timeout = await host.get(`/changes?since=${newRevision}&wait=300`)
  const waited = Date.now() - started
  assert.equal(timeout.status, 200)
  assert.equal(timeout.json.revision, newRevision)
  assert.deepEqual(timeout.json.changes.filter((c) => c.revision > newRevision), [])
  assert.ok(waited >= 200 && waited < 3000, `bounded wait honoured (${waited}ms)`)

  // A second external edit produces a brand new revision again, with no duplicate/gap.
  const pending2 = host.get(`/changes?since=${newRevision}&wait=8000`)
  await sleep(250)
  await writeFile(readmePath, README('目标三：交付验收', '下一步三：准备验收材料'))
  const response2 = await pending2
  assert.ok(response2.json.revision > newRevision)
  assert.ok(response2.json.changes.some((c) => c.rel === `${project.rel}/00-项目说明/README.md` && c.revision === response2.json.revision))

  // Reset rule: since older than the earliest retained change while revision > since.
  const state = await readState(dataRoot)
  const earliest = Math.min(...state.changes.map((c) => c.revision))
  const resetRes = await host.get('/changes?since=0')
  assert.equal(resetRes.status, 200)
  if (state.revision > 0 && earliest > 0) {
    assert.equal(resetRes.json.reset, true, 'stale since older than retained changes asks client for a full snapshot')
    assert.deepEqual(resetRes.json.changes, [])
  }
  // A future `since` (client ahead of this host: stale/foreign reply) never returns
  // delta entries; this Host conservatively flags reset so the client reloads the snapshot.
  const future = await host.get(`/changes?since=${response2.json.revision + 500}`)
  assert.equal(future.status, 200)
  assert.ok(future.json.reset === true || future.json.changes.length === 0)
  assert.deepEqual(future.json.changes, [])
  assert.equal(typeof future.json.revision, 'number')
  // Read-only history mode returns retained changes without reset semantics.
  const history = await host.get('/changes?all=1')
  assert.equal(history.status, 200)
  assert.equal(history.json.reset, false)
  assert.ok(history.json.changes.length >= 1)
  assert.ok(history.json.changes.every((c) => typeof c.revision === 'number' && typeof c.rel === 'string' && typeof c.type === 'string' && typeof c.at === 'string'))
  // Missing since defaults to 0 -> reset when revision exists; never crashes.
  assert.equal((await host.get('/changes')).status, 200)
})

test('repeated scanning and self-writes never inflate revision; same-content touch is not a change', async (t) => {
  const { host, dataRoot } = await setup(t)
  const created = await host.post('/document/create', { dir: '06-知识与方法论', name: '原则', content: '# 原则\n一份原件只维护一个正式位置。' })
  assert.equal(created.status, 200)
  const rel = created.json.rel
  const filePath = join(dataRoot, ...rel.split('/'))
  const revision = (await host.get('/meta')).json.revision
  assert.ok(revision >= created.json.revision)

  for (let i = 0; i < 3; i += 1) {
    const sync = await host.post('/sync')
    assert.equal(sync.status, 200)
    assert.equal(sync.json.revision, revision, 'manual scan with no real change keeps revision')
  }
  // Give watcher debounce + at least one poll interval; no self-write loop may bump revision.
  await sleep(3200)
  assert.equal((await host.get('/meta')).json.revision, revision, 'idle library (watcher/poll ticks) keeps revision stable')
  const changes = await host.get(`/changes?since=${revision}&wait=0`)
  assert.equal(changes.json.revision, revision)
  assert.deepEqual(changes.json.changes.filter((c) => c.revision > revision), [])

  // Rewriting the exact same bytes (new mtime) is not a content change.
  await sleep(30)
  await writeFile(filePath, '# 原则\n一份原件只维护一个正式位置。')
  const syncSame = await host.post('/sync')
  assert.equal(syncSame.json.revision, revision, 'same content hash at a new mtime adds no revision')

  // A real content change bumps exactly one revision and records one batch entry for the file.
  await writeFile(filePath, '# 原则\n一份原件只维护一个正式位置（修订）。')
  const changed = await waitFor(async () => {
    const res = await host.get('/changes?since=' + revision)
    return res.json && res.json.revision > revision ? res.json : null
  }, { timeout: 5000, label: 'real external change' })
  assert.equal(changed.revision, revision + 1, 'one content change = one revision bump')
  const entries = changed.changes.filter((c) => c.rel === rel && c.revision === changed.revision)
  assert.equal(entries.length, 1, 'the changed file appears once in the batch')
  assert.equal(entries[0].type, 'updated')
  for (const c of changed.changes.filter((item) => item.revision > revision)) {
    assert.equal(typeof c.revision, 'number')
    assert.equal(typeof c.type, 'string')
    assert.equal(typeof c.rel, 'string')
    assert.equal(typeof c.at, 'string')
  }
  // Another scan after the change is stable again.
  assert.equal((await host.post('/sync')).json.revision, changed.revision)
  assert.equal((await host.post('/sync')).json.revision, changed.revision)
})

test('missing root is offline, never deletes docs/skills; recovery restores automatically without recreating deleted originals', async (t) => {
  const { host, dataRoot, lab } = await setup(t, 'no996-kb-offline-')
  const project = (await host.post('/project/create', { name: '官网改版', category: '04-客户交付', goal: '旧目标', next: '旧下一步' })).json.project
  const created = await host.post('/document/create', { dir: `${project.rel}/02-项目资料`, name: '需求清单', content: '# 需求清单\n离线期间不应丢失。' })
  assert.equal(created.status, 200)
  const meta0 = (await host.get('/meta')).json
  assert.ok(meta0.docsCount >= 2)
  assert.equal(meta0.projectsCount, 1)
  assert.equal(meta0.missingRoot, false)

  // Simulate the library drive / folder going offline by renaming the root away.
  const offlinePath = join(lab.temp, 'library-offline')
  await rename(dataRoot, offlinePath)

  // The Host notices on its own (watcher error or low-frequency poll).
  const offlineMeta = await waitFor(async () => {
    const res = await host.get('/meta')
    return res.json && res.json.missingRoot === true ? res.json : null
  }, { timeout: 7000, label: 'missingRoot detected automatically' })
  assert.equal(offlineMeta.docsCount, meta0.docsCount, 'offline does not drop indexed docs')
  assert.equal(offlineMeta.projectsCount, meta0.projectsCount, 'offline does not drop projects')
  assert.equal(offlineMeta.skillsCount, meta0.skillsCount)
  assert.equal(offlineMeta.libraryId, meta0.libraryId, 'library identity survives offline')

  // Persisted state on the offline volume still has the docs; nothing was deleted.
  const stateOffline = await readState(offlinePath)
  assert.ok(stateOffline.docs[created.json.rel], 'indexed document record still present in state')
  assert.ok(stateOffline.projects[project.id], 'project record still present in state')
  assert.equal(await exists(join(offlinePath, ...created.json.rel.split('/'))), true, 'original file untouched on the offline volume')

  // While offline: reads degrade honestly (empty views, no fabricated data, no 500 storm).
  const tree = await host.get('/tree')
  assert.equal(tree.status, 200)
  assert.deepEqual(tree.json.children ?? [], [])
  const search = await host.post('/search', { query: '离线期间' })
  assert.equal(search.status, 200)
  assert.deepEqual(search.json.results, [])
  assert.equal((await host.get('/projects')).status, 200)
  assert.deepEqual((await host.get('/projects')).json.projects, [])
  const changes = await host.get(`/changes?since=${offlineMeta.revision}&wait=0`)
  assert.equal(changes.status, 200)
  assert.equal(changes.json.missingRoot, true)
  assert.equal(changes.json.revision, meta0.revision, 'offline creates no fake revisions')
  const readOffline = await host.post('/document/read', { rel: created.json.rel })
  assert.notEqual(readOffline.status, 200, 'offline read is not served from stale memory')
  assert.equal(await exists(join(lab.temp, 'library')), false, 'host does not recreate an empty root while offline')

  // Recovery: put the root back; the Host re-reconciles automatically and serves the data again.
  await rename(offlinePath, dataRoot)
  const recovered = await waitFor(async () => {
    const res = await host.get('/meta')
    return res.json && res.json.missingRoot === false && res.json.docsCount === meta0.docsCount ? res.json : null
  }, { timeout: 8000, label: 'automatic recovery' })
  assert.equal(recovered.projectsCount, 1)
  const searchBack = await host.post('/search', { query: '离线期间' })
  assert.ok(searchBack.json.results.some((r) => r.rel === created.json.rel), 'search works again after recovery')
  const projectsBack = await host.get('/projects')
  assert.equal(projectsBack.json.projects.length, 1)
  const treeBack = await host.get('/tree')
  assert.equal(treeBack.json.children.length, 11)
  const readBack = await host.post('/document/read', { rel: created.json.rel })
  assert.equal(readBack.status, 200)
  assert.equal(readBack.json.content, '# 需求清单\n离线期间不应丢失。')
})

test('single-writer lock: second live instance is read-only (writes 423), reads work, state untouched; release lets it write; stale dead-pid lock is taken over', async (t) => {
  const { host: hostA, dataRoot, lab } = await setup(t, 'no996-kb-lock-')
  const project = (await hostA.post('/project/create', { name: '官网改版', category: '04-客户交付', goal: '旧目标', next: '旧下一步' })).json.project
  const existing = await hostA.post('/document/create', { dir: `${project.rel}/05-成果与交付`, name: '方案-v1', content: '# 正式方案 V1\n不可被第二实例覆盖。' })
  assert.equal(existing.status, 200)
  const deliverableRel = existing.json.rel
  const lockPath = join(dataRoot, '.no996', 'host.lock')
  assert.equal(await exists(lockPath), true, 'writer holds .no996/host.lock')
  const lockA = JSON.parse(await readFile(lockPath, 'utf8'))
  assert.equal(lockA.pid, process.pid, 'lock records the owning pid')
  assert.ok(lockA.instanceId, 'lock records a unique instance id')

  const statePath = join(dataRoot, '.no996', 'knowledge-state.json')
  const stateHashBefore = await hashFile(statePath)
  const indexHashBefore = await hashFile(join(dataRoot, '00-总控台', '05-项目管理', '项目索引.md'))

  // A second live instance on the same canonical root (even in the same process) becomes read-only.
  const hostB = await lab.mount(hostModule, { config: { dataRoot } })
  const metaB = await waitMeta(hostB, (m) => m.configured === true && m.readOnly === true, { timeout: 5000 })
  assert.ok(metaB.lockConflict, 'read-only meta exposes the lock conflict')
  const lockTextDuringConflict = await readFile(lockPath, 'utf8')
  assert.ok(JSON.parse(lockTextDuringConflict).instanceId === lockA.instanceId, 'contender never overwrites the holder lock')

  // Reads keep working on the read-only instance.
  for (const sub of ['/meta', '/tree', '/projects', '/skills', `/changes?since=${metaB.revision}&wait=0`]) {
    const res = await hostB.get(sub)
    assert.equal(res.status, 200, `read ${sub} allowed in read-only mode, got ${res.status}`)
  }
  const readB = await hostB.post('/document/read', { rel: deliverableRel })
  assert.equal(readB.status, 200)
  assert.equal(readB.json.content, '# 正式方案 V1\n不可被第二实例覆盖。')
  assert.equal((await hostB.post('/search', { query: '正式方案' })).status, 200)
  const syncB = await hostB.post('/sync')
  assert.equal(syncB.status, 200, 'sync stays a readable reconciliation action, not a 423 write')

  // Every write action of the read-only instance is refused with 423 LIBRARY_LOCKED.
  const writes = [
    ['document/save', { rel: deliverableRel, content: '# 第二实例越权覆盖', expectedHash: readB.json.hash }],
    ['document/save', { rel: '01-关于我/新建-通过save.md', content: '# 不应创建', expectedHash: 'NEW' }],
    ['document/create', { dir: '01-关于我', name: '新建-通过create', content: '# 不应创建' }],
    ['document/move', { rel: deliverableRel, toDir: '03-收集箱', newName: '被移动.md' }],
    ['document/delete', { rel: deliverableRel, confirm: true }],
    ['project/create', { name: '第二实例项目', category: '06-技术与研发' }],
    ['delivery/set', { projectId: project.id, rel: deliverableRel }],
    ['inbox/offer', { dedupeKey: 'lock-test-turn', title: '不应写入', content: '第二实例不应写入收集箱', source: { kind: 'test' } }],
    ['session/binding/set', { sessionId: 'session-lock-test', projectId: project.id, pinned: [deliverableRel] }],
  ]
  for (const [sub, body] of writes) {
    const res = await hostB.post('/' + sub, body)
    assert.equal(res.status, 423, `${sub} must return 423 in read-only mode, got ${res.status} ${res.text.slice(0, 200)}`)
    assert.equal(res.json?.error?.code, 'LIBRARY_LOCKED', `${sub} error code`)
  }
  // Nothing changed on disk: no overwrite, no new files, holder state byte-identical.
  assert.equal(await readFile(join(dataRoot, ...deliverableRel.split('/')), 'utf8'), '# 正式方案 V1\n不可被第二实例覆盖。')
  assert.equal(await exists(join(dataRoot, '01-关于我', '新建-通过save.md')), false)
  assert.equal(await exists(join(dataRoot, '01-关于我', '新建-通过create.md')), false)
  assert.equal(await exists(join(dataRoot, '04-业务项目', '06-技术与研发', '第二实例项目')), false)
  assert.equal(await hashFile(statePath), stateHashBefore, 'contender writes never touch the holder state file')
  assert.equal(await hashFile(join(dataRoot, '00-总控台', '05-项目管理', '项目索引.md')), indexHashBefore)
  assert.ok((await exists(join(dataRoot, '.no996', 'trash'))) === false, 'no soft delete happened')

  // Holder keeps working normally while the contender exists.
  const holderSave = await hostA.post('/document/save', { rel: deliverableRel, content: '# 正式方案 V2 由持有者写入', expectedHash: readB.json.hash })
  assert.equal(holderSave.status, 200, holderSave.text.slice(0, 300))
  assert.equal(JSON.parse(await readFile(lockPath, 'utf8')).instanceId, lockA.instanceId)

  // Release: the holder unloads (dispose releases its lock/watchers). The contender can take over and write.
  hostA.dispose()
  await sleep(150)
  let becameWritable = null
  try {
    becameWritable = await waitFor(async () => {
      const res = await hostB.post('/document/create', { dir: '01-关于我', name: '接管后新建', content: '# 接管\n第二实例接管后可写。' })
      if (res.status === 423) return null
      assert.equal(res.status, 200, `takeover write failed: ${res.status} ${res.text.slice(0, 200)}`)
      return res
    }, { timeout: 5000, interval: 200, label: 'contender acquires released lock' })
  } catch (error) {
    const metaAfterRelease = await hostB.get('/meta')
    assert.fail(`second instance did not become writable within 5s after the holder released the lock: meta=${metaAfterRelease.text.slice(0, 400)}`)
  }
  assert.equal(becameWritable.status, 200)
  assert.equal(await exists(join(dataRoot, '01-关于我', '接管后新建.md')), true)
  const metaBWrite = (await hostB.get('/meta')).json
  assert.equal(metaBWrite.readOnly, false, 'new holder reports read-only false')
  assert.ok(!metaBWrite.lockConflict, 'new holder reports no lock conflict')
  const lockB = JSON.parse(await readFile(lockPath, 'utf8'))
  assert.equal(lockB.pid, process.pid)
  assert.notEqual(lockB.instanceId, lockA.instanceId, 'lock now owned by a new instance id')

  // A third instance sees the new holder and stays read-only.
  const hostC = await lab.mount(hostModule, { config: { dataRoot } })
  const metaC = await waitMeta(hostC, (m) => m.configured === true && m.readOnly === true, { timeout: 5000 })
  assert.ok(metaC.lockConflict)
  assert.equal((await hostC.post('/document/create', { dir: '01-关于我', name: '第三实例越权', content: 'x' })).status, 423)

  // Stale lock from a dead process is taken over by a fresh instance.
  const dead = spawnSync(process.execPath, ['-e', ''])
  const deadPid = dead.pid
  assert.ok(Number.isInteger(deadPid) && deadPid > 0)
  await hostB.close() // removes its lock (also unmounts its route)
  const staleLock = { ...lockB, pid: deadPid, instanceId: 'stale-instance-from-dead-process' }
  // Keep timestamp fields fresh: staleness must be decided by liveness, not age.
  for (const key of Object.keys(staleLock)) {
    if (/at$|time|heartbeat/i.test(key) && typeof staleLock[key] === 'string') staleLock[key] = new Date().toISOString()
  }
  await writeFile(lockPath, JSON.stringify(staleLock, null, 2))
  const hostD = await lab.mount(hostModule, { config: { dataRoot } })
  const metaD = await waitMeta(hostD, (m) => m.configured === true && m.readOnly === false, { timeout: 5000 })
  assert.ok(!metaD.lockConflict, 'dead-pid lock was recognized as stale and taken over')
  assert.equal((await hostD.post('/document/create', { dir: '01-关于我', name: '陈旧锁接管后新建', content: '# 恢复写入' })).status, 200)
  const lockD = JSON.parse(await readFile(lockPath, 'utf8'))
  assert.equal(lockD.pid, process.pid)
  assert.notEqual(lockD.instanceId, 'stale-instance-from-dead-process')
  const metaDAfter = (await hostD.get('/meta')).json
  assert.equal(metaDAfter.readOnly, false)
  assert.ok(!metaDAfter.lockConflict)
  assert.ok(metaDAfter.revision >= metaD.revision, 'state stays readable and consistent after takeover')
  assert.ok(metaDAfter.docsCount >= 2, 'documents created before and after takeover are indexed')
})
