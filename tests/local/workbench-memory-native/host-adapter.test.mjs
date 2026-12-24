/**
 * Fast unit-level checks for the built Host half of no996-workbench-memory.
 *
 * Loads the compiled `plugins/workbench-memory/lib/host.js` (the exact artifact
 * DSH loads) and drives its registered route through a real node:http server
 * with a minimal fake ctx/Peer. The full official DSH Web Host (real auth
 * cookie + Origin/Host fence) is covered separately by official-host.test.mjs.
 *
 * Temp data root only; never touches a real MyBrain or user HOME.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { join, parse as parsePath, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = fileURLToPath(new URL('.', import.meta.url))
const repoRoot = resolve(here, '..', '..', '..')
const hostModule = await import(new URL('../../../plugins/workbench-memory/lib/host.js', import.meta.url).href)

const OPEN_SIGNAL = new AbortController().signal

function makeContext({ admit } = {}) {
  const state = { route: null, disposers: [], effectCount: 0, admit }
  const ctx = {
    webServer: {
      register(route) {
        assert.equal(state.route, null, 'route registered only once')
        state.route = route
        return () => {
          state.route = null
        }
      },
    },
    effect(fn) {
      state.effectCount += 1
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
    disposer()
  }
}

test('resolveDataRoot: explicit config/env only, no guessed user data directory', () => {
  const { resolveDataRoot } = hostModule
  const temp = resolve('C:/temp/nwm-test-root')
  assert.deepEqual(resolveDataRoot({}, {}, 'win32'), {
    configured: false,
    root: null,
    source: null,
    code: 'DATA_ROOT_UNCONFIGURED',
  })
  assert.equal(resolveDataRoot({ dataRoot: 'relative/path' }, {}, 'win32').code, 'DATA_ROOT_NOT_ABSOLUTE')
  assert.equal(resolveDataRoot({ dataRoot: temp }, {}, 'win32').configured, true)
  assert.equal(resolveDataRoot({ dataRoot: temp }, {}, 'win32').source, 'config')

  const env = {
    WORKBENCH_MEMORY_DATA_ROOT: temp,
    WORKBENCH_DATA_ROOT: 'C:/other/fallback',
  }
  assert.equal(resolveDataRoot({}, env, 'win32').source, 'env:WORKBENCH_MEMORY_DATA_ROOT')
  assert.equal(resolveDataRoot({}, env, 'win32').root, temp)
  assert.equal(resolveDataRoot({}, { WORKBENCH_DATA_ROOT: temp }, 'win32').source, 'env:WORKBENCH_DATA_ROOT')
  // Precedence: config beats env.
  assert.equal(resolveDataRoot({ dataRoot: 'C:/config/root' }, env, 'win32').source, 'config')

  assert.equal(resolveDataRoot({ dataRoot: homedir() }, {}, process.platform).code, 'DATA_ROOT_UNSAFE')
  assert.equal(resolveDataRoot({}, { DSH_HOME: temp, WORKBENCH_MEMORY_DATA_ROOT: temp }, process.platform).code, 'DATA_ROOT_UNSAFE')
  if (process.platform === 'win32') {
    assert.equal(resolveDataRoot({ dataRoot: 'C:\\' }, {}, 'win32').code, 'DATA_ROOT_UNSAFE')
  } else {
    assert.equal(resolveDataRoot({ dataRoot: '/' }, {}, 'linux').code, 'DATA_ROOT_UNSAFE')
  }
  // The env fallback does not silently pick a real AppData/HOME root.
  assert.equal(resolveDataRoot({}, { USERPROFILE: homedir(), APPDATA: 'C:/fake' }, 'win32').configured, false)
})

test('Host route: official-style Peer admission, real CRUD, unload keeps data', async (t) => {
  const tempRoot = await mkdtemp(join(tmpdir(), 'no996-nwm-unit-'))
  const dataRoot = join(tempRoot, 'data')
  t.after(async () => {
    await rm(tempRoot, { recursive: true, force: true })
  })

  const ownerPeer = { principal: { kind: 'owner' }, signal: OPEN_SIGNAL }
  let current = makeContext()
  const server = createServer((req, res) => {
    const { state } = current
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
    void state.route.handler(req, res, peer)
  })
  await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen))
  t.after(() => new Promise((resolveClose) => server.close(resolveClose)))
  const { port } = server.address()
  const origin = `http://127.0.0.1:${port}`

  const request = async (path, { method = 'GET', body, headers = {}, peer = 'owner', rawBody } = {}) => {
    const finalHeaders = { origin, ...headers }
    if (peer) finalHeaders['x-test-peer'] = peer
    let payload
    if (rawBody !== undefined) {
      payload = rawBody
      finalHeaders['content-type'] = 'application/json'
    } else if (body !== undefined) {
      payload = JSON.stringify(body)
      finalHeaders['content-type'] = 'application/json'
    }
    const res = await fetch(origin + path, { method, headers: finalHeaders, body: payload })
    const text = await res.text()
    let json = null
    try {
      json = text ? JSON.parse(text) : null
    } catch {
      json = null
    }
    return { status: res.status, text, json, headers: res.headers }
  }

  void hostModule.apply(current.ctx, { dataRoot })
  assert.ok(current.state.route, 'apply registers the prefix route')
  assert.equal(current.state.route.kind, 'prefix')
  assert.equal(current.state.route.path, '/api/workbench-memory')
  assert.equal(current.state.route.auth, 'required')

  // 1. Admission: anonymous / foreign Peer / aborted Peer are rejected.
  assert.equal((await request('/api/workbench-memory/meta', { peer: null })).status, 401)
  assert.equal((await request('/api/workbench-memory/meta', { peer: 'guest' })).status, 403)
  assert.equal((await request('/api/workbench-memory/meta', { peer: 'aborted' })).status, 403)
  assert.equal((await request('/api/workbench-memory/meta')).status, 200)
  // No Peer passed by carrier: handler falls back to connection.admit().
  current.state.admit = (req) => (req.headers['x-admit'] === 'owner' ? { peer: ownerPeer } : { rejection: 401 })
  assert.equal((await request('/api/workbench-memory/meta', { peer: null })).status, 401)
  assert.equal((await request('/api/workbench-memory/meta', { peer: null, headers: { 'x-admit': 'owner' } })).status, 200)
  current.state.admit = undefined

  const meta = (await request('/api/workbench-memory/meta')).json
  assert.equal(meta.configured, true)
  assert.equal(meta.rootSource, 'config')
  assert.equal(resolve(meta.dataRoot), resolve(dataRoot))
  assert.equal(meta.nativeTurnInjection, false)
  assert.equal(meta.crossHomeSharing, false)
  assert.equal(meta.principalId, 'local-owner')

  // 2. Real MyBrain writes via the existing domain service/route.
  const created = await request('/api/workbench-memory/brain/document/save', {
    method: 'POST',
    body: {
      type: 'preference',
      title: '测试偏好：朋友圈开头不用家人们',
      body: '写朋友圈开头时不要用“家人们”开头。',
      scope: 'personal',
      privacy: 'internal',
      tags: ['unit-probe'],
      revisionNote: 'seed',
    },
  })
  assert.equal(created.status, 200)
  assert.equal(created.json.created, true)
  const doc = created.json.document
  assert.match(doc.id, /^mem_/)
  assert.equal(doc.revision, 1)
  assert.equal(doc.scope, 'personal')

  // Persisted in the existing single MyBrain files under the injected root.
  const statePath = join(dataRoot, 'MyBrain', '.brain', 'state.json')
  const disk = JSON.parse(await readFile(statePath, 'utf8'))
  assert.ok(disk.documents[doc.id], 'document persisted in MyBrain state.json')
  assert.equal(disk.ownerPrincipalId, 'local-owner')
  const markdownStat = await stat(join(dataRoot, 'MyBrain', 'memory', `${doc.id}.md`))
  assert.ok(markdownStat.size > 0, 'MyBrain markdown projection written')

  // List / search / history / scope update are the existing Brain contracts.
  const snapshot = await request('/api/workbench-memory/brain/snapshot', { method: 'POST', body: {} })
  assert.equal(snapshot.status, 200)
  assert.ok(snapshot.json.documents.some((item) => item.id === doc.id))
  assert.ok(snapshot.json.templates.length > 0)

  const search = await request('/api/workbench-memory/brain/search', {
    method: 'POST',
    body: { query: '家人们', mode: 'current', limit: 20 },
  })
  assert.equal(search.status, 200)
  assert.ok(search.json.items.some((item) => item.document.id === doc.id))

  const history = await request('/api/workbench-memory/brain/history', { method: 'POST', body: { id: doc.id } })
  assert.equal(history.status, 200)
  assert.equal(history.json.revisions.length, 1)

  const updated = await request('/api/workbench-memory/brain/document/save', {
    method: 'POST',
    body: {
      id: doc.id,
      expectedRevision: doc.revision,
      expectedHash: doc.hash,
      title: doc.title,
      scope: 'workspace',
      revisionNote: '扩大为工作区范围',
    },
  })
  assert.equal(updated.status, 200)
  assert.equal(updated.json.created, false)
  assert.equal(updated.json.document.revision, 2)
  assert.equal(updated.json.document.scope, 'workspace')

  // Stale revision must be refused by the existing CAS, not silently overwritten.
  const stale = await request('/api/workbench-memory/brain/document/save', {
    method: 'POST',
    body: { id: doc.id, expectedRevision: 1, expectedHash: doc.hash, title: 'stale write' },
  })
  assert.equal(stale.status, 409)

  // 3. Proposal accept / reject through existing proposalReview.
  const proposalA = await request('/api/workbench-memory/brain/proposal/create', {
    method: 'POST',
    body: {
      title: '待确认规则：公众号标题更克制',
      body: '公众号标题避免夸张感叹号。',
      scope: 'workspace',
      privacy: 'internal',
      sourceKind: 'manual',
      sourceText: '以后公众号标题克制一点，少用感叹号。',
      rationale: 'unit test candidate',
    },
  })
  assert.equal(proposalA.status, 200)
  const pendingId = proposalA.json.proposal?.id ?? proposalA.json.proposalId
  assert.ok(pendingId, 'proposal id returned')

  const accepted = await request('/api/workbench-memory/brain/proposal/review', {
    method: 'POST',
    body: { proposalId: pendingId, decision: 'accept' },
  })
  assert.equal(accepted.status, 200)
  assert.equal(accepted.json.outcome, 'accepted')
  assert.equal(accepted.json.document.title, '待确认规则：公众号标题更克制')
  assert.ok(accepted.json.document.revision >= 1)

  const proposalB = await request('/api/workbench-memory/brain/proposal/create', {
    method: 'POST',
    body: {
      title: '应被拒绝的提案',
      body: '不应进入正式库。',
      scope: 'personal',
      privacy: 'internal',
      sourceKind: 'manual',
      sourceText: '不应进入正式库。',
      rationale: 'unit test reject',
    },
  })
  const rejectId = proposalB.json.proposal?.id ?? proposalB.json.proposalId
  const rejected = await request('/api/workbench-memory/brain/proposal/review', {
    method: 'POST',
    body: { proposalId: rejectId, decision: 'reject' },
  })
  assert.equal(rejected.status, 200)
  assert.equal(rejected.json.outcome, 'rejected')
  const afterReject = await request('/api/workbench-memory/brain/snapshot', { method: 'POST', body: {} })
  assert.equal(afterReject.json.documents.some((item) => item.title === '应被拒绝的提案'), false)

  // 4. Existing Memory Engine routes share the same root and stay honest.
  const overview = await request('/api/workbench-memory/engine/overview')
  assert.equal(overview.status, 200)
  assert.equal(overview.json.status.id, 'no996-memory-engine')
  assert.equal(overview.json.status.pluginConnected, false, 'no SDK adapter heartbeat in this Host')
  assert.equal(overview.json.status.recallActive, false)
  const traces = await request('/api/workbench-memory/engine/traces', { method: 'POST', body: { limit: 10 } })
  assert.equal(traces.status, 200)
  assert.ok(Array.isArray(traces.json.traces))
  assert.equal(traces.json.total, 0)
  const binding = await request('/api/workbench-memory/engine/binding/get', {
    method: 'POST',
    body: { conversationId: '8d2c5f0e-3a4b-4c5d-8e9f-0a1b2c3d4e5f' },
  })
  assert.equal(binding.status, 200)
  assert.equal(binding.json.binding.revision, 0)

  // 5. Input guards: bad JSON, oversized body, unknown route/method.
  assert.equal((await request('/api/workbench-memory/brain/document/save', { method: 'POST', rawBody: '{bad json' })).status, 400)
  const huge = JSON.stringify({ type: 'blank', title: 'x', body: 'a'.repeat(70 * 1024) })
  assert.equal((await request('/api/workbench-memory/brain/document/save', { method: 'POST', rawBody: huge })).status, 413)
  assert.equal((await request('/api/workbench-memory/brain/does-not-exist', { method: 'POST', body: {} })).status, 404)
  assert.equal((await request('/api/workbench-memory/unknown')).status, 404)
  assert.equal((await request('/api/workbench-memory/meta', { method: 'POST', body: {} })).status, 405)
  // Invalid schema stays a 400 from the existing contract validation.
  assert.equal((await request('/api/workbench-memory/brain/document/save', { method: 'POST', body: { title: '' } })).status, 400)

  // 6. Unload releases route + timers but keeps the formal library untouched.
  const beforeUnload = JSON.parse(await readFile(statePath, 'utf8'))
  dispose(current.state)
  assert.equal(current.state.route, null)
  assert.equal((await request('/api/workbench-memory/meta')).status, 404)
  assert.deepEqual(JSON.parse(await readFile(statePath, 'utf8')), beforeUnload, 'unload does not modify MyBrain')
  assert.ok((await readFile(join(dataRoot, 'MyBrain', 'memory', `${doc.id}.md`), 'utf8')).length > 0)

  // 7. Remount (simulates restart) reads the same persisted data without copying.
  current = makeContext()
  void hostModule.apply(current.ctx, { dataRoot })
  const reopened = await request('/api/workbench-memory/brain/snapshot', { method: 'POST', body: {} })
  assert.equal(reopened.status, 200)
  assert.ok(reopened.json.documents.some((item) => item.id === doc.id && item.revision === 2 && item.scope === 'workspace'))
  assert.ok(reopened.json.documents.some((item) => item.title === '待确认规则：公众号标题更克制'))
  dispose(current.state)
})

test('Unconfigured root fails closed: meta reports it, data routes return 503 and no MyBrain is created', async (t) => {
  const tempRoot = await mkdtemp(join(tmpdir(), 'no996-nwm-unconfigured-'))
  t.after(async () => {
    await rm(tempRoot, { recursive: true, force: true })
  })
  const savedMemoryRoot = process.env.WORKBENCH_MEMORY_DATA_ROOT
  const savedDataRoot = process.env.WORKBENCH_DATA_ROOT
  delete process.env.WORKBENCH_MEMORY_DATA_ROOT
  delete process.env.WORKBENCH_DATA_ROOT
  t.after(() => {
    if (savedMemoryRoot === undefined) delete process.env.WORKBENCH_MEMORY_DATA_ROOT
    else process.env.WORKBENCH_MEMORY_DATA_ROOT = savedMemoryRoot
    if (savedDataRoot === undefined) delete process.env.WORKBENCH_DATA_ROOT
    else process.env.WORKBENCH_DATA_ROOT = savedDataRoot
  })

  const ownerPeer = { principal: { kind: 'owner' }, signal: OPEN_SIGNAL }
  const { ctx, state } = makeContext()
  // Explicit invalid-relative root to prove the fail-closed route without file access.
  void hostModule.apply(ctx, { dataRoot: 'relative/not-allowed' })
  const server = createServer((req, res) => {
    void state.route.handler(req, res, ownerPeer)
  })
  await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen))
  t.after(() => new Promise((resolveClose) => server.close(resolveClose)))
  const origin = `http://127.0.0.1:${server.address().port}`
  const metaRes = await fetch(`${origin}/api/workbench-memory/meta`)
  const meta = await metaRes.json()
  assert.equal(metaRes.status, 200)
  assert.equal(meta.configured, false)
  assert.equal(meta.dataRoot, null)
  assert.equal(meta.rootError, 'DATA_ROOT_NOT_ABSOLUTE')
  const statusRes = await fetch(`${origin}/api/workbench-memory/brain/status`)
  assert.equal(statusRes.status, 503)
  assert.equal((await statusRes.json()).error.code, 'DATA_ROOT_NOT_ABSOLUTE')
  dispose(state)
})
