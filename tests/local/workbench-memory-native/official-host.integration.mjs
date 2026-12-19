/**
 * Real official DSH Web Host integration test for no996-workbench-memory.
 *
 * Uses ONLY a temp DSH_HOME + temp workspace + temp data root under the OS
 * temp directory; never reads/writes the real user ~/.dsh, real MyBrain or a
 * model. A port-0 loopback Host is launched through `server/native`; the login
 * token URL stays in memory and is never printed or written to disk.
 *
 * Coverage:
 *  - official bundle install (`dsh plugin --profile web add`) and uninstall
 *  - anonymous rejection (401), cross-origin rejection (403), owner 200
 *  - real MyBrain save/search/history/scope-edit + proposal accept/reject via
 *    `/api/workbench-memory/brain/*`, persisted under `<root>/MyBrain`
 *  - shared No996 Memory Engine state + historical recall trace read-only
 *  - Host restart keeps documents/proposals/traces
 *  - uninstall removes the plugin without deleting or altering data files
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { startOfficialHost } from '../../../server/native/index.ts'
import { createBrainService } from '../../../server/brain/index.ts'
import { createMemoryEngine } from '../../../server/memory-engine/index.ts'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '..', '..', '..')
const pluginDir = join(repoRoot, 'plugins', 'workbench-memory')
const pluginName = 'no996-workbench-memory'
const l0Overlay = join(here, 'ui-l0.patch.yml')
const localNode = join(repoRoot, 'node_modules', 'node', 'bin', process.platform === 'win32' ? 'node.exe' : 'node')
const nodeExec = existsSync(localNode) ? localNode : process.execPath
const dshBin = join(repoRoot, 'node_modules', '@deepseek-ai', 'dsh', 'lib', 'bin.js')

function sha256(text) {
  return createHash('sha256').update(text).digest('hex')
}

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

function samePath(a, b) {
  const left = resolve(a)
  const right = resolve(b)
  return process.platform === 'win32' ? left.toLowerCase() === right.toLowerCase() : left === right
}

function runPluginCli(args, dshHome, cwd) {
  const env = { ...process.env, DSH_HOME: dshHome, NO_COLOR: '1' }
  for (const key of Object.keys(env)) {
    if (key.startsWith('DSH_') && key !== 'DSH_HOME') delete env[key]
  }
  const result = spawnSync(nodeExec, [dshBin, 'plugin', '--profile', 'web', ...args], {
    cwd,
    env,
    encoding: 'utf8',
    timeout: 180_000,
    windowsHide: true,
  })
  assert.equal(result.status, 0, `dsh plugin ${args.join(' ')} failed: status=${String(result.status)} signal=${String(result.signal)} stderr=${String(result.stderr ?? '').slice(-300)}`)
  return result
}

async function seedExistingServices(dataRoot, conversationId) {
  const engineDir = join(dataRoot, 'workbench', 'memory-engine')
  await mkdir(engineDir, { recursive: true })
  const brain = createBrainService({ rootDir: dataRoot, principalId: 'local-owner' })
  const engine = createMemoryEngine({ rootDir: dataRoot, brain })
  try {
    const now = new Date().toISOString()
    // Simulate a past round that really injected one memory (as the existing
    // workbench would) so the read-only trace view has truthful history.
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
    const saved = await brain.saveDocument({
      type: 'preference',
      title: '种子记忆：朋友圈开头避免家人们',
      body: '写朋友圈开头时不要用“家人们”开头。',
      scope: 'workspace',
      privacy: 'internal',
      tags: ['seed', '写作偏好'],
      revisionNote: 'integration seed',
    })
    const settings = await engine.saveSettings({ autoRecall: true, expectedRevision: 0 })
    assert.equal(settings.settings.autoRecall, true)
    const turn = await engine.prepareTurn({
      conversationId,
      runId: 'run_seed_trace',
      text: '帮我写一条朋友圈开头',
    })
    assert.equal(turn.trace?.outcome, 'provided', 'seed trace should record a provided memory')
    assert.ok(turn.trace?.items?.some((item) => item.id === saved.document.id))
    return { seedDoc: saved.document, trace: turn.trace }
  } finally {
    engine.close()
    // Host must honestly see the legacy SDK adapter as offline (no heartbeat).
    await rm(join(engineDir, 'plugin-status.json'), { force: true })
  }
}

test('official DSH Web Host: installed plugin uses real routes, persists across restart, uninstall keeps data', async (t) => {
  const runRoot = await mkdtemp(join(tmpdir(), 'no996-nwm-official-'))
  const dshHome = join(runRoot, 'dsh-home')
  const workspaceDir = join(runRoot, 'workspace')
  const dataRoot = join(runRoot, 'data')
  const conversationId = randomUUID()
  const hosts = []
  t.after(async () => {
    for (const host of hosts) await host.stop().catch(() => {})
    await rm(runRoot, { recursive: true, force: true })
  })

  const seed = await seedExistingServices(dataRoot, conversationId)

  const start = () =>
    startOfficialHost({
      repoRoot,
      dshHome,
      workspaceDir,
      patches: [l0Overlay],
      env: { WORKBENCH_MEMORY_DATA_ROOT: dataRoot },
      startupTimeoutMs: 90_000,
    })
  const login = async (host) => {
    const res = await fetch(host.loginUrl, { redirect: 'manual' })
    const setCookie = res.headers.get('set-cookie') ?? ''
    const cookie = setCookie.split(';')[0]
    assert.ok(cookie.startsWith('dsh-auth-'), 'official login exchange returns an auth cookie')
    return cookie
  }

  // ---- 1. Official install into the isolated web profile -------------------
  const warm = await start()
  hosts.push(warm)
  const warmStop = await warm.stop()
  assert.equal(warmStop.stopped, true)
  assert.ok(existsSync(join(dshHome, 'profiles', 'web', 'package.json')), 'web profile auto-created in temp DSH_HOME')
  runPluginCli(['add', pluginDir], dshHome, workspaceDir)
  const profilePkg = JSON.parse(await readFile(join(dshHome, 'profiles', 'web', 'package.json'), 'utf8'))
  assert.ok(profilePkg.dsh.profile.bundles.includes(pluginName), 'plugin bundle is in profile layer order')
  assert.ok(profilePkg.dependencies[pluginName], 'plugin dependency registered in temp profile')

  // ---- 2. Host with plugin: real auth fence + real read/write -------------
  let host = await start()
  hosts.push(host)
  const origin = host.origin
  const cookie = await login(host)
  const headers = (extra = {}) => ({ origin, cookie, 'content-type': 'application/json', ...extra })
  const call = async (path, { method = 'GET', body, withCookie = true, extraHeaders = {} } = {}) => {
    const finalHeaders = withCookie ? headers(extraHeaders) : { 'content-type': 'application/json', ...extraHeaders }
    const res = await fetch(origin + path, {
      method,
      headers: finalHeaders,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    const text = await res.text()
    let json = null
    try {
      json = text ? JSON.parse(text) : null
    } catch {
      json = null
    }
    return { status: res.status, text, json, contentType: res.headers.get('content-type') ?? '' }
  }

  // Anonymous rejections (GET and write POST) — nothing gets created.
  const anonMeta = await call('/api/workbench-memory/meta', { withCookie: false })
  assert.ok([401, 403].includes(anonMeta.status), `anonymous meta must be rejected, got ${anonMeta.status}`)
  const anonWrite = await call('/api/workbench-memory/brain/document/save', {
    withCookie: false,
    method: 'POST',
    body: { type: 'blank', title: '匿名不应写入', body: 'x' },
  })
  assert.ok([401, 403].includes(anonWrite.status), `anonymous write must be rejected, got ${anonWrite.status}`)
  // Same-origin fence: a valid cookie with a foreign Origin is still refused.
  const crossOrigin = await call('/api/workbench-memory/meta', { extraHeaders: { origin: 'https://evil.example' } })
  assert.equal(crossOrigin.status, 403)

  // Authorized owner reads the injected root (never a guessed HOME path).
  const meta = await call('/api/workbench-memory/meta')
  assert.equal(meta.status, 200)
  assert.equal(meta.json.configured, true)
  assert.ok(samePath(meta.json.dataRoot, dataRoot), 'meta reports the injected temp root')
  assert.equal(meta.json.rootSource, 'env:WORKBENCH_MEMORY_DATA_ROOT')
  // M2: the official Host registers native turn hooks (claimed → assemble → session events).
  assert.equal(meta.json.nativeTurnInjection, true)
  assert.equal(meta.json.crossHomeSharing, false)
  assert.equal(meta.json.principalId, 'local-owner')

  const status0 = await call('/api/workbench-memory/brain/status')
  assert.equal(status0.status, 200)
  assert.equal(status0.json.state, 'ready')
  assert.equal(status0.json.counts.activeDocuments, 1, 'seed document from existing BrainService is visible')

  const snapshot0 = await call('/api/workbench-memory/brain/snapshot', { method: 'POST', body: {} })
  assert.equal(snapshot0.status, 200)
  assert.ok(snapshot0.json.documents.some((doc) => doc.id === seed.seedDoc.id && doc.revision === 1))
  assert.ok(snapshot0.json.templates.length > 0)

  // Real search through the existing BrainService FTS/scan path.
  const search = await call('/api/workbench-memory/brain/search', {
    method: 'POST',
    body: { query: '家人们', mode: 'current', limit: 20 },
  })
  assert.equal(search.status, 200)
  assert.ok(search.json.items.some((item) => item.document.id === seed.seedDoc.id))

  // Real write: create via existing saveDocument, then widen scope with CAS.
  const created = await call('/api/workbench-memory/brain/document/save', {
    method: 'POST',
    body: {
      type: 'preference',
      title: '官方 Host 测试：标题更克制',
      body: '公众号标题少用感叹号。',
      scope: 'personal',
      privacy: 'internal',
      tags: ['official-host-test'],
      revisionNote: 'created through official authenticated route',
    },
  })
  assert.equal(created.status, 200)
  assert.equal(created.json.created, true)
  const doc = created.json.document
  assert.match(doc.id, /^mem_/)
  const statePath = join(dataRoot, 'MyBrain', '.brain', 'state.json')
  const diskState = JSON.parse(await readFile(statePath, 'utf8'))
  assert.ok(diskState.documents[doc.id], 'new document written into the single MyBrain state.json')
  assert.ok(existsSync(join(dataRoot, 'MyBrain', 'memory', `${doc.id}.md`)), 'MyBrain markdown projection exists')

  const updated = await call('/api/workbench-memory/brain/document/save', {
    method: 'POST',
    body: {
      id: doc.id,
      expectedRevision: doc.revision,
      expectedHash: doc.hash,
      title: doc.title,
      scope: 'workspace',
      revisionNote: '改为工作区作用域',
    },
  })
  assert.equal(updated.status, 200)
  assert.equal(updated.json.document.revision, 2)
  assert.equal(updated.json.document.scope, 'workspace')

  const history = await call('/api/workbench-memory/brain/history', { method: 'POST', body: { id: doc.id } })
  assert.equal(history.status, 200)
  assert.equal(history.json.revisions.length, 2)

  // Proposal confirmation through existing proposalCreate/proposalReview.
  const pending = await call('/api/workbench-memory/brain/proposal/create', {
    method: 'POST',
    body: {
      title: '待确认提案：朋友圈少用形容词',
      body: '写朋友圈时减少堆叠形容词。',
      scope: 'workspace',
      privacy: 'internal',
      sourceKind: 'manual',
      sourceText: '以后朋友圈少用形容词，更口语化。',
      rationale: 'official host integration test',
    },
  })
  assert.equal(pending.status, 200)
  const pendingId = pending.json.proposal?.id ?? pending.json.proposalId
  assert.ok(pendingId)
  const accepted = await call('/api/workbench-memory/brain/proposal/review', {
    method: 'POST',
    body: { proposalId: pendingId, decision: 'accept' },
  })
  assert.equal(accepted.status, 200)
  assert.equal(accepted.json.outcome, 'accepted')
  assert.equal(accepted.json.document.title, '待确认提案：朋友圈少用形容词')
  assert.ok(accepted.json.document.revision >= 1)

  const rejectCandidate = await call('/api/workbench-memory/brain/proposal/create', {
    method: 'POST',
    body: {
      title: '待拒绝提案：不应进入正式库',
      body: '拒绝后不能成为正式记忆。',
      scope: 'personal',
      privacy: 'internal',
      sourceKind: 'manual',
      sourceText: '这条提案应被拒绝。',
      rationale: 'official host integration test',
    },
  })
  const rejectId = rejectCandidate.json.proposal?.id ?? rejectCandidate.json.proposalId
  const rejected = await call('/api/workbench-memory/brain/proposal/review', {
    method: 'POST',
    body: { proposalId: rejectId, decision: 'reject' },
  })
  assert.equal(rejected.status, 200)
  assert.equal(rejected.json.outcome, 'rejected')
  const snapshotAfterReject = await call('/api/workbench-memory/brain/snapshot', { method: 'POST', body: {} })
  assert.equal(snapshotAfterReject.json.documents.some((item) => item.title === '待拒绝提案：不应进入正式库'), false)
  assert.equal(snapshotAfterReject.json.proposals.find((item) => item.id === rejectId).status, 'rejected')

  // Shared No996 Memory Engine state: historical trace + honest offline status.
  const overview = await call('/api/workbench-memory/engine/overview')
  assert.equal(overview.status, 200)
  assert.equal(overview.json.status.id, 'no996-memory-engine')
  assert.equal(overview.json.status.state, 'degraded')
  assert.equal(overview.json.status.pluginConnected, false)
  assert.equal(overview.json.status.recallActive, false)
  assert.equal(overview.json.settings.autoRecall, true, 'legacy setting persisted, but not active in official Host')

  const traces = await call('/api/workbench-memory/engine/traces', { method: 'POST', body: { limit: 10 } })
  assert.equal(traces.status, 200)
  assert.ok(traces.json.total >= 1)
  const trace = traces.json.traces.find((item) => item.traceId === seed.trace.traceId)
  assert.ok(trace, 'seeded historical trace is visible read-only')
  assert.equal(trace.outcome, 'provided')
  assert.ok(trace.items.some((item) => item.id === seed.seedDoc.id))

  const binding = await call('/api/workbench-memory/engine/binding/get', { method: 'POST', body: { conversationId } })
  assert.equal(binding.status, 200)
  assert.equal(binding.json.binding.revision, 0)

  // Bad input stays with the existing contract errors.
  assert.equal((await call('/api/workbench-memory/brain/unknown', { method: 'POST', body: {} })).status, 404)
  const badJson = await fetch(origin + '/api/workbench-memory/brain/document/save', {
    method: 'POST',
    headers: headers(),
    body: '{bad json',
  })
  assert.equal(badJson.status, 400)

  // ---- 3. Restart Host: data persists without copying ---------------------
  const stopped = await host.stop()
  assert.equal(stopped.stopped, true)
  host = await start()
  hosts.push(host)
  const cookie2 = await login(host)
  const origin2 = host.origin
  const call2 = async (path, body) => {
    const res = await fetch(origin2 + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { origin: origin2, cookie: cookie2, 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    const text = await res.text()
    return { status: res.status, json: text ? JSON.parse(text) : null }
  }
  const statusAfterRestart = await call2('/api/workbench-memory/brain/status')
  assert.equal(statusAfterRestart.status, 200)
  assert.equal(statusAfterRestart.json.counts.activeDocuments, status0.json.counts.activeDocuments + 2, 'seed + created + accepted proposal')
  const snapshot2 = await call2('/api/workbench-memory/brain/snapshot', {})
  assert.ok(snapshot2.json.documents.some((item) => item.id === doc.id && item.revision === 2 && item.scope === 'workspace'))
  assert.ok(snapshot2.json.documents.some((item) => item.title === '待确认提案：朋友圈少用形容词'))
  assert.ok(snapshot2.json.documents.every((item) => item.title !== '待拒绝提案：不应进入正式库'))
  const traces2 = await call2('/api/workbench-memory/engine/traces', { limit: 10 })
  assert.ok(traces2.json.traces.some((item) => item.traceId === seed.trace.traceId))
  const search2 = await call2('/api/workbench-memory/brain/search', { query: '克制', mode: 'current', limit: 10 })
  assert.ok(search2.json.items.some((item) => item.document.id === doc.id))
  const stopped2 = await host.stop()
  assert.equal(stopped2.stopped, true)

  // ---- 4. Uninstall plugin: data files stay byte-identical -----------------
  const beforeUninstall = await hashTree(dataRoot)
  assert.ok(beforeUninstall['MyBrain/.brain/state.json'])
  assert.ok(beforeUninstall['MyBrain/memory/' + doc.id + '.md'])
  assert.ok(beforeUninstall['workbench/memory-engine/state.json'])
  runPluginCli(['remove', pluginName], dshHome, workspaceDir)
  const profilePkgAfter = JSON.parse(await readFile(join(dshHome, 'profiles', 'web', 'package.json'), 'utf8'))
  assert.ok(!profilePkgAfter.dsh.profile.bundles.includes(pluginName), 'plugin bundle removed from test profile')
  assert.deepEqual(await hashTree(dataRoot), beforeUninstall, 'uninstall does not alter MyBrain or engine state')

  host = await start()
  hosts.push(host)
  const cookie3 = await login(host)
  const origin3 = host.origin
  const metaWithoutPlugin = await fetch(origin3 + '/api/workbench-memory/meta', {
    headers: { origin: origin3, cookie: cookie3 },
  })
  const withoutText = await metaWithoutPlugin.text()
  assert.ok(
    metaWithoutPlugin.status === 404 || !(metaWithoutPlugin.headers.get('content-type') ?? '').includes('application/json'),
    `plugin route must be gone after uninstall (status=${metaWithoutPlugin.status})`,
  )
  assert.ok(!withoutText.includes('"nativeTurnInjection"'), 'plugin meta payload is no longer served')
  assert.deepEqual(await hashTree(dataRoot), beforeUninstall, 'starting Host without plugin does not alter data')
  await host.stop()

  // All temporary state is removed by t.after; no tokens were printed or saved.
})
