/**
 * no996-workbench-memory Host — settings-panel data root (`POST /config`) and
 * persistence, fail-closed unconfigured state, root locking, unsafe/conflicting
 * root refusal. Real loopback HTTP over a fake ctx; only OS-temp directories.
 *
 * Run: node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-memory-native/host-config.test.mjs
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { createServer } from 'node:http'
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const hostModule = await import(new URL('../../../plugins/workbench-memory/lib/host.js', import.meta.url).href)
const OPEN_SIGNAL = new AbortController().signal
const ENV_KEYS = ['WORKBENCH_MEMORY_DATA_ROOT', 'WORKBENCH_DATA_ROOT', 'NO996_MEMORY_SETTINGS_DIR', 'DSH_HOME']

function setEnv(t, values) {
  const saved = {}
  for (const key of ENV_KEYS) {
    saved[key] = Object.prototype.hasOwnProperty.call(process.env, key) ? process.env[key] : undefined
    if (values[key] === undefined || values[key] === null) delete process.env[key]
    else process.env[key] = String(values[key])
  }
  t.after(() => {
    for (const key of ENV_KEYS) {
      if (saved[key] === undefined) delete process.env[key]
      else process.env[key] = saved[key]
    }
  })
}

async function exists(path) {
  try {
    await stat(path)
    return true
  } catch {
    return false
  }
}

function makeContext() {
  const state = { route: null, disposers: [], admit: null }
  const ctx = {
    webServer: {
      register(route) {
        assert.equal(state.route, null, 'route registered only once per instance')
        state.route = route
        return () => {
          state.route = null
        }
      },
    },
    effect(fn) {
      const disposer = fn()
      state.disposers.push(typeof disposer === 'function' ? disposer : () => {})
    },
    connection: {
      admit(request) {
        return state.admit ? state.admit(request) : { rejection: 401 }
      },
    },
  }
  return { ctx, state }
}

function dispose(state) {
  while (state.disposers.length > 0) {
    const disposer = state.disposers.pop()
    try {
      disposer()
    } catch {
      // unload must not throw
    }
  }
}

async function mountMemory(t, config, { apply = true } = {}) {
  const { ctx, state } = makeContext()
  const ownerPeer = { principal: { kind: 'owner' }, signal: OPEN_SIGNAL }
  const server = createServer((req, res) => {
    if (!state.route) {
      res.writeHead(404, { 'content-type': 'text/plain' })
      res.end('route not mounted')
      return
    }
    const mode = req.headers['x-test-peer']
    let peer
    if (mode === 'owner') peer = ownerPeer
    else if (mode === 'guest') peer = { principal: { kind: 'guest' }, signal: OPEN_SIGNAL }
    else if (mode === 'aborted') peer = { principal: { kind: 'owner' }, signal: AbortSignal.abort() }
    Promise.resolve(state.route.handler(req, res, peer)).catch(() => {
      if (!res.headersSent) res.writeHead(500, { 'content-type': 'application/json' })
      if (!res.writableEnded) res.end()
    })
  })
  await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen))
  const origin = `http://127.0.0.1:${server.address().port}`
  const request = async (path, { method = 'GET', body, headers = {}, peer = 'owner', rawBody, signal } = {}) => {
    const finalHeaders = { origin, ...headers }
    if (peer) finalHeaders['x-test-peer'] = peer
    let payload
    if (rawBody !== undefined) {
      payload = rawBody
      finalHeaders['content-type'] = finalHeaders['content-type'] ?? 'application/json'
    } else if (body !== undefined) {
      payload = JSON.stringify(body)
      finalHeaders['content-type'] = 'application/json'
    }
    const res = await fetch(origin + path, { method, headers: finalHeaders, body: payload, signal })
    const text = await res.text()
    let json = null
    try {
      json = text ? JSON.parse(text) : null
    } catch {
      json = null
    }
    return { status: res.status, text, json, headers: res.headers }
  }
  const api = (sub) => `/api/workbench-memory${sub}`
  const get = (sub, opts) => request(api(sub), { ...opts })
  const post = (sub, body, opts) => request(api(sub), { method: 'POST', body: body ?? {}, ...opts })
  let closed = false
  const close = async () => {
    if (closed) return
    closed = true
    dispose(state)
    server.closeAllConnections?.()
    await new Promise((resolveClose) => server.close(() => resolveClose()))
  }
  t.after(() => close())
  const handle = { server, state, request, api, get, post, close, ownerPeer, origin }
  if (apply) {
    hostModule.apply(ctx, config ?? {})
    assert.ok(state.route, 'apply registers the memory prefix route')
    handle.route = state.route
  }
  return handle
}

async function makeTemp(t, prefix) {
  const dir = await mkdtemp(join(tmpdir(), prefix))
  t.after(async () => {
    await rm(dir, { recursive: true, force: true, maxRetries: 8, retryDelay: 80 }).catch(() => {})
  })
  return dir
}

test('unconfigured: fails closed with 503, /meta honest, no filesystem writes; invalid /config roots refused without persisting', async (t) => {
  const temp = await makeTemp(t, 'no996-nwm-config-')
  const settingsDir = join(temp, 'settings')
  const dataHome = join(temp, 'data')
  const dshHome = join(temp, 'dsh-home')
  setEnv(t, { NO996_MEMORY_SETTINGS_DIR: settingsDir, DSH_HOME: dshHome })
  const settingsFile = join(settingsDir, 'no996-workbench-memory.json')
  const host = await mountMemory(t, {})

  assert.equal(host.state.route.kind, 'prefix')
  assert.equal(host.state.route.path, '/api/workbench-memory')
  assert.equal(host.state.route.auth, 'required')

  const meta = await host.get('/meta')
  assert.equal(meta.status, 200)
  assert.equal(meta.json.configured, false)
  assert.equal(meta.json.dataRoot, null)
  assert.equal(meta.json.rootSource, null)
  assert.equal(meta.json.rootError, 'DATA_ROOT_UNCONFIGURED')
  assert.equal(meta.json.rootLocked, false)
  assert.equal(meta.json.rootPinned, false)
  assert.equal(meta.json.settingsEditable, true)
  assert.equal(meta.json.settingsStoreSource, 'explicit')
  assert.equal(meta.json.nativeTurnInjection, false)
  assert.equal(meta.json.crossHomeSharing, false)
  assert.equal(meta.json.principalId, null)

  // Data routes fail closed with 503 (never guess a HOME/AppData directory or create MyBrain).
  for (const call of [
    () => host.get('/brain/status'),
    () => host.post('/brain/snapshot', {}),
    () => host.post('/brain/document/save', { type: 'blank', title: 'x', body: 'x' }),
    () => host.post('/brain/search', { query: 'x' }),
    () => host.get('/engine/overview'),
  ]) {
    const res = await call()
    assert.equal(res.status, 503, `unconfigured data route must be 503: ${res.text.slice(0, 160)}`)
    assert.equal(res.json.error.code, 'DATA_ROOT_UNCONFIGURED')
  }
  assert.equal(await exists(dataHome), false)
  assert.equal(await exists(join(temp, 'MyBrain')), false)

  // Admission before any configuration: anonymous 401, guest/aborted 403, admit fallback works.
  assert.equal((await host.post('/config', { dataRoot: join(temp, 'x') }, { peer: null })).status, 401)
  assert.equal((await host.post('/config', { dataRoot: join(temp, 'x') }, { peer: 'guest' })).status, 403)
  assert.equal((await host.post('/config', { dataRoot: join(temp, 'x') }, { peer: 'aborted' })).status, 403)
  host.state.admit = (req) => (req.headers['x-admit'] === 'owner' ? { peer: host.ownerPeer } : req.headers['x-admit'] === 'foreign' ? { rejection: 403 } : { rejection: 401 })
  assert.equal((await host.post('/config', { dataRoot: join(temp, 'x') }, { peer: null })).status, 401)
  assert.equal((await host.post('/config', { dataRoot: join(temp, 'x') }, { peer: null, headers: { 'x-admit': 'foreign' } })).status, 403)
  assert.equal((await host.get('/meta', { peer: null, headers: { 'x-admit': 'owner' } })).status, 200)
  host.state.admit = null
  assert.equal(await exists(join(temp, 'x')), false, 'rejected config attempts create nothing')
  assert.equal(await exists(settingsFile), false)

  // Marker directory that looks like an initialized knowledge library.
  const kbRoot = join(temp, '超级AI助理')
  await mkdir(join(kbRoot, '.no996'), { recursive: true })
  await writeFile(join(kbRoot, '.no996', 'knowledge-state.json'), '{"version":1}')
  const kbOther = join(temp, 'knowledge-with-marker')
  await mkdir(join(kbOther, '.no996'), { recursive: true })
  await writeFile(join(kbOther, '.no996', 'knowledge-state.json'), '{"version":1}')

  const invalid = [
    [undefined, 400, 'INVALID_INPUT'],
    ['', 400, 'INVALID_INPUT'],
    [123, 400, 'INVALID_INPUT'],
    ['relative/path', 400, 'DATA_ROOT_NOT_ABSOLUTE'],
    [homedir(), 400, 'DATA_ROOT_UNSAFE'],
    [dshHome, 400, 'DATA_ROOT_UNSAFE'],
    [join(dataHome, 'MyBrain'), 400, 'DATA_ROOT_INSIDE_MYBRAIN'],
    [join(dataHome, 'MyBrain', 'memory'), 400, 'DATA_ROOT_INSIDE_MYBRAIN'],
    [join(dataHome, 'workbench', 'memory-engine'), 400, 'DATA_ROOT_INSIDE_ENGINE'],
    [join(dataHome, 'workbench', 'memory-engine', 'state.json'), 400, 'DATA_ROOT_INSIDE_ENGINE'],
    [kbRoot, 400, 'DATA_ROOT_INSIDE_KNOWLEDGE'],
    [join(kbRoot, '01-关于我'), 400, 'DATA_ROOT_INSIDE_KNOWLEDGE'],
    [join(kbOther, 'nested', 'deeper'), 400, 'DATA_ROOT_INSIDE_KNOWLEDGE'],
  ]
  if (process.platform === 'win32') invalid.unshift(['C:\\', 400, 'DATA_ROOT_UNSAFE'], ['D:/', 400, 'DATA_ROOT_UNSAFE'])
  else invalid.unshift(['/', 400, 'DATA_ROOT_UNSAFE'])
  for (const [dataRoot, status, code] of invalid) {
    const res = await host.post('/config', { dataRoot })
    assert.equal(res.status, status, `POST /config ${JSON.stringify(dataRoot)} -> ${res.status} ${res.text.slice(0, 160)}`)
    assert.equal(res.json.error.code, code, `code for ${JSON.stringify(dataRoot)}`)
    assert.ok(!res.text.includes(temp), 'error never echoes the absolute temp path')
  }
  assert.equal(await exists(settingsFile), false, 'invalid roots never persist settings')
  assert.equal(await exists(join(kbRoot, '01-关于我')), false, 'config validation never creates directories')

  // Malformed bodies / wrong method / oversize.
  assert.equal((await host.post('/config', undefined, { rawBody: '{bad json' })).status, 400)
  assert.equal((await host.post('/config', undefined, { rawBody: '[]' })).status, 400)
  assert.equal((await host.post('/config', undefined, { rawBody: JSON.stringify({ dataRoot: join(temp, 'x'), pad: 'a'.repeat(70 * 1024) }) })).status, 413)
  assert.equal((await host.get('/config')).status, 405)
  assert.equal((await host.get('/unknown')).status, 404)
  assert.equal(await exists(settingsFile), false)
})

test('/config: configure data root from the panel -> create/edit/search/proposal accept+reject -> persists in settings file and survives restart; switching roots is live', async (t) => {
  const temp = await makeTemp(t, 'no996-nwm-config-ok-')
  const settingsDir = join(temp, 'settings')
  const dshHome = join(temp, 'dsh-home')
  const dataRoot = join(temp, 'space-data')
  setEnv(t, { NO996_MEMORY_SETTINGS_DIR: settingsDir, DSH_HOME: dshHome })
  const settingsFile = join(settingsDir, 'no996-workbench-memory.json')
  let host = await mountMemory(t, {})

  const configured = await host.post('/config', { dataRoot })
  assert.equal(configured.status, 200, configured.text.slice(0, 300))
  assert.equal(configured.json.ok, true)
  assert.equal(configured.json.configured, true)
  assert.equal(resolve(configured.json.dataRoot), resolve(dataRoot))
  assert.equal(configured.json.rootSource, 'settings')
  assert.equal(configured.json.rootLocked, false)
  assert.equal(configured.json.rootPinned, false)
  assert.equal(configured.json.settingsEditable, true)
  assert.ok(existsSync(settingsFile), 'settings file written')
  const settingsDisk = JSON.parse(await readFile(settingsFile, 'utf8'))
  assert.equal(resolve(settingsDisk.dataRoot), resolve(dataRoot))

  // Real MyBrain + engine writes through the freshly bound root.
  const status = await host.get('/brain/status')
  assert.equal(status.status, 200)
  const created = await host.post('/brain/document/save', {
    type: 'preference',
    title: '配置根测试：朋友圈开头不用家人们',
    body: '写朋友圈开头时不要用“家人们”开头，直接讲具体场景。',
    scope: 'personal',
    privacy: 'internal',
    tags: ['config-test'],
    revisionNote: 'seed after /config',
  })
  assert.equal(created.status, 200, created.text.slice(0, 300))
  assert.equal(created.json.created, true)
  const doc = created.json.document
  assert.match(doc.id, /^mem_/)
  assert.equal(doc.revision, 1)
  assert.ok(existsSync(join(dataRoot, 'MyBrain', '.brain', 'state.json')), 'MyBrain written under the panel-configured root')
  assert.ok(existsSync(join(dataRoot, 'MyBrain', 'memory', `${doc.id}.md`)))

  const snapshot = await host.post('/brain/snapshot', {})
  assert.equal(snapshot.status, 200)
  assert.ok(snapshot.json.documents.some((item) => item.id === doc.id))
  assert.ok(snapshot.json.templates.length > 0)

  const search = await host.post('/brain/search', { query: '家人们', mode: 'current', limit: 20 })
  assert.equal(search.status, 200)
  assert.ok(search.json.items.some((item) => item.document.id === doc.id))

  const updated = await host.post('/brain/document/save', {
    id: doc.id,
    expectedRevision: doc.revision,
    expectedHash: doc.hash,
    title: doc.title,
    scope: 'workspace',
    revisionNote: '编辑并扩大为工作区范围',
  })
  assert.equal(updated.status, 200)
  assert.equal(updated.json.document.revision, 2)
  assert.equal(updated.json.document.scope, 'workspace')
  const stale = await host.post('/brain/document/save', { id: doc.id, expectedRevision: 1, expectedHash: doc.hash, title: 'stale write' })
  assert.equal(stale.status, 409, 'CAS still refuses stale revision on a panel-configured root')

  const acceptedCandidate = await host.post('/brain/proposal/create', {
    title: '配置根提案：公众号标题更克制',
    body: '公众号标题避免夸张感叹号。',
    scope: 'workspace',
    privacy: 'internal',
    sourceKind: 'manual',
    sourceText: '以后公众号标题克制一点，少用感叹号。',
    rationale: 'host-config test candidate',
  })
  assert.equal(acceptedCandidate.status, 200)
  const acceptId = acceptedCandidate.json.proposal?.id ?? acceptedCandidate.json.proposalId
  const accepted = await host.post('/brain/proposal/review', { proposalId: acceptId, decision: 'accept' })
  assert.equal(accepted.status, 200)
  assert.equal(accepted.json.outcome, 'accepted')
  assert.equal(accepted.json.document.title, '配置根提案：公众号标题更克制')

  const rejectedCandidate = await host.post('/brain/proposal/create', {
    title: '配置根提案：应被拒绝',
    body: '不应进入正式库。',
    scope: 'personal',
    privacy: 'internal',
    sourceKind: 'manual',
    sourceText: '这条不应进入正式库。',
    rationale: 'host-config test reject',
  })
  const rejectId = rejectedCandidate.json.proposal?.id ?? rejectedCandidate.json.proposalId
  const rejected = await host.post('/brain/proposal/review', { proposalId: rejectId, decision: 'reject' })
  assert.equal(rejected.status, 200)
  assert.equal(rejected.json.outcome, 'rejected')
  const afterReject = await host.post('/brain/snapshot', {})
  assert.ok(!afterReject.json.documents.some((item) => item.title === '配置根提案：应被拒绝'))
  assert.equal(afterReject.json.proposals.find((item) => item.id === rejectId).status, 'rejected')

  // Engine state shares the same root and stays honest about recall.
  const savedSettings = await host.post('/engine/settings', { autoCapture: false, expectedRevision: 0 })
  assert.equal(savedSettings.status, 200, savedSettings.text.slice(0, 300))
  assert.equal(savedSettings.json.settings.revision, 1)
  const overview = await host.get('/engine/overview')
  assert.equal(overview.status, 200)
  assert.equal(overview.json.status.pluginConnected, false)
  assert.equal(overview.json.status.recallActive, false)
  assert.ok(existsSync(join(dataRoot, 'workbench', 'memory-engine', 'state.json')), 'engine state persisted under the same data root')

  // Restart: unload (releases engine timers) and mount a brand-new instance with no root env/config.
  const settingsBeforeRestart = await readFile(settingsFile, 'utf8')
  await host.close()
  host = await mountMemory(t, {})
  const meta2 = await host.get('/meta')
  assert.equal(meta2.status, 200)
  assert.equal(meta2.json.configured, true, 'persisted settings re-read on restart')
  assert.equal(resolve(meta2.json.dataRoot), resolve(dataRoot))
  assert.equal(meta2.json.rootSource, 'settings')
  assert.equal(meta2.json.rootLocked, false)
  assert.equal(meta2.json.settingsEditable, true)
  assert.equal(await readFile(settingsFile, 'utf8'), settingsBeforeRestart, 'restart does not rewrite settings')

  const snapshot2 = await host.post('/brain/snapshot', {})
  assert.equal(snapshot2.status, 200)
  assert.ok(snapshot2.json.documents.some((item) => item.id === doc.id && item.revision === 2 && item.scope === 'workspace'), 'edited memory survives restart')
  assert.ok(snapshot2.json.documents.some((item) => item.title === '配置根提案：公众号标题更克制'), 'accepted proposal memory survives restart')
  assert.ok(snapshot2.json.documents.every((item) => item.title !== '配置根提案：应被拒绝'), 'rejected proposal stays out of the formal library')
  const search2 = await host.post('/brain/search', { query: '具体场景', mode: 'current', limit: 10 })
  assert.ok(search2.json.items.some((item) => item.document.id === doc.id), 'search still finds the configured-root memory after restart')
  const engineAfterRestart = await host.get('/engine/overview')
  assert.equal(engineAfterRestart.status, 200)
  assert.equal(engineAfterRestart.json.status.id, 'no996-memory-engine')
  assert.equal(engineAfterRestart.json.status.pluginConnected, false, 'no SDK adapter heartbeat in this Host')
  assert.equal(engineAfterRestart.json.settings.revision, 1, 'engine settings written under the configured root survive restart')

  // Reconfigure to a second valid root through the UI API: live rebind, no deletion of the old root's data.
  const dataRoot2 = join(temp, 'space-data-2')
  const reconfigured = await host.post('/config', { dataRoot: dataRoot2 })
  assert.equal(reconfigured.status, 200, reconfigured.text.slice(0, 300))
  assert.equal(resolve(reconfigured.json.dataRoot), resolve(dataRoot2))
  assert.equal(resolve(JSON.parse(await readFile(settingsFile, 'utf8')).dataRoot), resolve(dataRoot2))
  const statusNew = await host.get('/brain/status')
  assert.equal(statusNew.status, 200)
  const snapshotNew = await host.post('/brain/snapshot', {})
  assert.equal(snapshotNew.json.documents.length, 16, 'new root starts with 16 editable starter memories')
  assert.ok(
    snapshotNew.json.documents.every((item) => item.status === 'active' && item.tags.includes('初始记忆')),
    'new root holds only default starter memories',
  )
  assert.equal(
    snapshotNew.json.documents.some((item) => item.id === doc.id),
    false,
    'old root user memory does not leak into the new root',
  )
  assert.equal(
    snapshotNew.json.documents.some((item) => item.title === '配置根提案：公众号标题更克制'),
    false,
    'old root proposal document does not leak into the new root',
  )
  assert.ok(existsSync(join(dataRoot, 'MyBrain', '.brain', 'state.json')), 'old root data left untouched after switching')
  const oldState = JSON.parse(await readFile(join(dataRoot, 'MyBrain', '.brain', 'state.json'), 'utf8'))
  assert.ok(oldState.documents[doc.id], 'old document still on disk after rebind')

  // Permanently deleting a starter memory in the new root must not re-seed it on reopen.
  const victim = snapshotNew.json.documents.find((item) => item.title === '回答先给结论，再展开说明')
  assert.ok(victim, 'the starter catalogue is present in the newly configured root')
  const preview = await host.post('/brain/delete-preview', {
    id: victim.id,
    expectedRevision: victim.revision,
    expectedHash: victim.hash,
  })
  assert.equal(preview.status, 200, preview.text.slice(0, 300))
  const confirmed = await host.post('/brain/delete-confirm', {
    id: victim.id,
    ticket: preview.json.ticket,
  })
  assert.equal(confirmed.status, 200, confirmed.text.slice(0, 300))
  assert.equal(confirmed.json.deleted, true)
  await host.close()
  host = await mountMemory(t, {})
  const snapshotReopened = await host.post('/brain/snapshot', {})
  assert.equal(snapshotReopened.status, 200)
  assert.equal(snapshotReopened.json.documents.length, 15, 'deleted starter memory stays deleted after reopen')
  assert.equal(snapshotReopened.json.documents.some((item) => item.id === victim.id), false)
  assert.equal(snapshotReopened.json.documents.some((item) => item.id === doc.id), false)
  assert.equal(
    snapshotReopened.json.activities.filter((item) => item.kind === 'document.created').length,
    16,
    'reopen never seeds another batch',
  )
  assert.equal(snapshotReopened.json.activities.filter((item) => item.kind === 'document.deleted').length, 1)
  assert.ok(existsSync(join(dataRoot2, 'MyBrain', 'memory', `${doc.id}.md`)) === false, 'old root user doc is not copied')
  assert.ok(existsSync(join(dataRoot, 'MyBrain', 'memory', `${doc.id}.md`)), 'old root user doc remains in the old root')
})

test('root locking: config.dataRoot, WORKBENCH_MEMORY_DATA_ROOT and WORKBENCH_DATA_ROOT pin the root -> /config 403 ROOT_LOCKED; no settings store -> 503', async (t) => {
  const temp = await makeTemp(t, 'no996-nwm-locked-')
  const settingsDir = join(temp, 'settings')
  const dshHome = join(temp, 'dsh-home')

  // (a) config.dataRoot
  setEnv(t, { NO996_MEMORY_SETTINGS_DIR: settingsDir, DSH_HOME: dshHome })
  const configRoot = join(temp, 'config-root')
  let host = await mountMemory(t, { dataRoot: configRoot })
  let meta = await host.get('/meta')
  assert.equal(meta.json.configured, true)
  assert.equal(meta.json.rootSource, 'config')
  assert.equal(meta.json.rootLocked, true)
  assert.equal(meta.json.rootPinned, true)
  assert.equal(meta.json.settingsEditable, false)
  assert.equal(resolve(meta.json.dataRoot), resolve(configRoot))
  let res = await host.post('/config', { dataRoot: join(temp, 'other-a') })
  assert.equal(res.status, 403)
  assert.equal(res.json.error.code, 'ROOT_LOCKED')
  assert.equal(await exists(join(settingsDir, 'no996-workbench-memory.json')), false, 'locked /config writes no settings')
  // Data routes still work on the locked root.
  res = await host.post('/brain/document/save', { type: 'preference', title: '配置锁定根可用', body: 'Host 指定的数据根仍可正常读写。', scope: 'personal', privacy: 'internal' })
  assert.equal(res.status, 200)
  const configLockedState = join(configRoot, 'MyBrain', '.brain', 'state.json')
  assert.ok(existsSync(configLockedState))
  await host.close()

  // (b) explicit WORKBENCH_MEMORY_DATA_ROOT
  setEnv(t, { NO996_MEMORY_SETTINGS_DIR: settingsDir, DSH_HOME: dshHome, WORKBENCH_MEMORY_DATA_ROOT: join(temp, 'env-root') })
  host = await mountMemory(t, {})
  meta = await host.get('/meta')
  assert.equal(meta.json.configured, true)
  assert.equal(meta.json.rootSource, 'env:WORKBENCH_MEMORY_DATA_ROOT')
  assert.equal(meta.json.rootLocked, true)
  assert.equal(meta.json.settingsEditable, false)
  res = await host.post('/config', { dataRoot: join(temp, 'other-b') })
  assert.equal(res.status, 403)
  assert.equal(res.json.error.code, 'ROOT_LOCKED')
  assert.equal(await exists(join(settingsDir, 'no996-workbench-memory.json')), false)
  await host.close()

  // (c) legacy WORKBENCH_DATA_ROOT also pins (no silent override by panel settings)
  setEnv(t, { NO996_MEMORY_SETTINGS_DIR: settingsDir, DSH_HOME: dshHome, WORKBENCH_DATA_ROOT: join(temp, 'legacy-root') })
  host = await mountMemory(t, {})
  meta = await host.get('/meta')
  assert.equal(meta.json.configured, true)
  assert.equal(meta.json.rootSource, 'env:WORKBENCH_DATA_ROOT')
  assert.equal(meta.json.rootLocked, true)
  res = await host.post('/config', { dataRoot: join(temp, 'other-c') })
  assert.equal(res.status, 403)
  assert.equal(res.json.error.code, 'ROOT_LOCKED')
  await host.close()

  // (d) No settings directory available: UI editing not offered and /config says 503 honestly.
  setEnv(t, { NO996_MEMORY_SETTINGS_DIR: null, DSH_HOME: null })
  host = await mountMemory(t, {})
  meta = await host.get('/meta')
  assert.equal(meta.json.configured, false)
  assert.equal(meta.json.rootError, 'DATA_ROOT_UNCONFIGURED')
  assert.equal(meta.json.settingsEditable, false)
  assert.equal(meta.json.settingsStoreAvailable, false)
  res = await host.post('/config', { dataRoot: join(temp, 'other-d') })
  assert.equal(res.status, 503)
  assert.equal(res.json.error.code, 'SETTINGS_STORE_UNAVAILABLE')
  assert.equal(await exists(join(temp, 'other-d')), false)
  await host.close()

  // (e) A normal space data root that contains MyBrain and sibling 超级AI助理 stays allowed (workbench layout).
  const space = join(temp, 'space')
  await mkdir(join(space, 'MyBrain'), { recursive: true })
  await mkdir(join(space, '超级AI助理'), { recursive: true })
  setEnv(t, { NO996_MEMORY_SETTINGS_DIR: join(temp, 'settings-e'), DSH_HOME: dshHome })
  host = await mountMemory(t, {})
  res = await host.post('/config', { dataRoot: space })
  assert.equal(res.status, 200, `normal dataRoot with sibling knowledge library must be allowed: ${res.text.slice(0, 200)}`)
  assert.equal(res.json.configured, true)
  assert.equal(resolve(res.json.dataRoot), resolve(space))
})

test('/config: malformed persisted settings fail closed with a clear error and can be repaired through /config', async (t) => {
  const temp = await makeTemp(t, 'no996-nwm-corrupt-')
  const settingsDir = join(temp, 'settings')
  await mkdir(settingsDir, { recursive: true })
  setEnv(t, { NO996_MEMORY_SETTINGS_DIR: settingsDir, DSH_HOME: join(temp, 'dsh-home') })
  const settingsFile = join(settingsDir, 'no996-workbench-memory.json')
  await writeFile(settingsFile, '{this is not json')
  const host = await mountMemory(t, {})
  let meta = await host.get('/meta')
  assert.equal(meta.json.configured, false)
  assert.equal(meta.json.dataRoot, null)
  assert.equal(meta.json.rootError, 'SETTINGS_INVALID')
  assert.equal(meta.json.settingsEditable, true)
  assert.equal((await host.get('/brain/status')).status, 503)

  // Repair by explicitly configuring a valid root.
  const dataRoot = join(temp, 'data')
  const repaired = await host.post('/config', { dataRoot })
  assert.equal(repaired.status, 200, repaired.text.slice(0, 400))
  assert.equal(repaired.json.configured, true)
  assert.equal(resolve(repaired.json.dataRoot), resolve(dataRoot))
  meta = await host.get('/meta')
  assert.equal(meta.json.configured, true)
  assert.equal(resolve(JSON.parse(await readFile(settingsFile, 'utf8')).dataRoot), resolve(dataRoot))
  assert.equal((await host.get('/brain/status')).status, 200)
})
