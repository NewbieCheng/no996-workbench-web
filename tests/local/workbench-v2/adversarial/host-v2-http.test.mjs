import assert from 'node:assert/strict'
import { existsSync, realpathSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import test from 'node:test'
import { DATA_ROOT_ENV, install } from '../../../../plugins/workbench-business/index.js'
import { ErrorBodySchema } from '../../../../shared/workbench-contract.ts'

const API = '/local/v1/v2'
const STATUS = `${API}/catalog/status`
const PREVIEW = `${API}/projects/preview`
const CONFIRM = `${API}/projects/confirm`
const PROJECTS_LIST = `${API}/projects/list`
const PROJECTS_READ = `${API}/projects/read`
const GRANT_RESOLVE = `${API}/grants/resolve`
const GRANT_ADD = `${API}/grants/add`
const GRANT_FILES = `${API}/grants/files`
const GRANT_CONFIRM = `${API}/grants/confirm`
const GRANT_INDEX = `${API}/grants/index`
const ISOLATION = `${API}/grants/isolation`
const SESSION_REGISTER = `${API}/sessions/register`
const SESSION_RESOLVE = `${API}/sessions/resolve`
const SESSION_BIND = `${API}/sessions/bind`
const SESSION_LOCATION = `${API}/sessions/location`

// The bundled V2 handlers read these trusted-launcher flags from process.env
// directly. Pin them for the duration of a test and restore them afterwards.
const ISOLATED_ENV = {
  NO996_WORKBENCH_ISOLATION_VERIFIED: 'true',
  NO996_WORKBENCH_ELEVATED: undefined,
  NO996_DEFAULT_LOCATION_APPROVED: undefined,
  NO996_ACTIVITY_CONNECTED_SOURCES: undefined,
}

const BLOCKED_FETCH_PORTS = new Set([6000, 6566, 6665, 6666, 6667, 6668, 6669, 10080, 5060, 5061])
const postOn = (harness, path, body) => harness.request(path, { method: 'POST', body })

function safeRealpath(path) {
  try {
    return realpathSync.native(path)
  } catch {
    return null
  }
}

function pathSecrets(paths) {
  const secrets = []
  for (const path of [...paths, process.cwd()]) {
    if (typeof path !== 'string' || path.length === 0) continue
    secrets.push(path)
    const real = safeRealpath(path)
    if (real !== null) secrets.push(real)
  }
  return [...new Set(secrets)]
}

/** Assert that neither raw JSON text nor decoded values contain an absolute host path. */
function assertNoLeak(response, secrets, label) {
  const raw = response.text ?? ''
  assert.equal(/cwdReal/i.test(raw), false, `${label}: response must not mention cwdReal`)
  for (const secret of secrets) {
    for (const variant of [secret, secret.replaceAll('\\', '/')]) {
      const jsonEscaped = JSON.stringify(variant).slice(1, -1)
      assert.equal(raw.toLowerCase().includes(jsonEscaped.toLowerCase()), false, `${label}: raw HTTP body leaked an absolute host path`)
    }
  }
  const walk = (value, where) => {
    if (typeof value === 'string') {
      assert.equal(/cwdReal/i.test(value), false, `${label}: ${where} mentions cwdReal`)
      assert.equal(/^(?:[A-Za-z]:[\\/]|\\\\)/.test(value), false, `${label}: ${where} is an absolute Windows path`)
      for (const secret of secrets) {
        assert.equal(value.toLowerCase().includes(secret.toLowerCase()), false, `${label}: ${where} leaked an absolute host path`)
        assert.equal(value.toLowerCase().includes(secret.replaceAll('\\', '/').toLowerCase()), false, `${label}: ${where} leaked an absolute host path (slash form)`)
      }
    } else if (Array.isArray(value)) {
      value.forEach((item, index) => walk(item, `${where}[${index}]`))
    } else if (value !== null && typeof value === 'object') {
      for (const [key, item] of Object.entries(value)) {
        assert.equal(/cwdReal/i.test(key), false, `${label}: response has a cwdReal key at ${where}`)
        walk(item, `${where}.${key}`)
      }
    }
  }
  walk(response.body, '$')
}

function assertJsonError(response, expected) {
  assert.equal(response.status, expected.status, `expected HTTP ${expected.status}, got ${response.status}: ${response.text}`)
  assert.ok(response.body !== null && typeof response.body === 'object', `expected a JSON error body: ${response.text}`)
  const parsed = ErrorBodySchema.safeParse(response.body)
  assert.equal(parsed.success, true, `error body must match ErrorBodySchema: ${response.text}`)
  assert.equal(Object.keys(response.body).join(','), 'error', 'error body must have only the error member')
  assert.equal(response.body.error.code, expected.code, `expected code ${expected.code}: ${response.text}`)
  assert.equal(response.body.error.action, expected.action, `expected action ${expected.action}: ${response.text}`)
  assert.ok(response.body.error.message.length > 0 && response.body.error.message.length <= 500)
}

async function removeTree(root) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      await rm(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 })
      return
    } catch (error) {
      if (attempt === 4) throw error
      await new Promise((resolveDelay) => setTimeout(resolveDelay, 100))
    }
  }
}

function trackCleanup(t, root) {
  const running = new Set()
  t.after(async () => {
    for (const harness of running) await harness.stop()
    await removeTree(root)
  })
  return running
}

async function withProcessEnv(overrides, run) {
  const saved = new Map()
  for (const [key, value] of Object.entries(overrides)) {
    saved.set(key, process.env[key])
    if (value === undefined) delete process.env[key]
    else process.env[key] = value
  }
  try {
    return await run()
  } finally {
    for (const [key, value] of saved) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  }
}

async function setupTemp(spaceIds = ['space-a']) {
  const base = await mkdtemp(join(tmpdir(), 'no996-v2-http-'))
  const spaces = {}
  for (const spaceId of spaceIds) {
    const spaceDir = join(base, 'spaces', spaceId)
    const workbenchRoot = join(spaceDir, 'workbench')
    const workspaceRoot = join(spaceDir, 'workspace')
    await mkdir(workbenchRoot, { recursive: true })
    await mkdir(workspaceRoot, { recursive: true })
    spaces[spaceId] = { spaceId, spaceDir, workbenchRoot, workspaceRoot }
  }
  return { base, spaces }
}

/**
 * Production-wiring harness: `install` registers the authenticated route
 * prefixes (via createBusinessRuntime -> createBusinessRouteHandler), and a real
 * Node HTTP server serves the registered `/local/v1/v2` prefix. The official
 * Host's `connection.admit` contract is simulated at that one boundary:
 * same-origin + owner Peer -> admitted, guest -> rejected, missing auth -> 401.
 */
async function startHarness({ spaceId, workbenchRoot, baseDir, secretPaths = [], env: envOverrides = {}, config = {} }) {
  let origin = ''
  const routes = new Map()
  const disposers = []
  const connection = {
    admit(request) {
      const requestOrigin = request.headers.origin
      if (typeof requestOrigin === 'string' && requestOrigin !== origin) return { rejection: 403 }
      if (request.headers['x-test-auth'] === 'owner') {
        return { peer: { principal: { kind: 'owner' }, signal: new AbortController().signal } }
      }
      if (request.headers['x-test-auth'] === 'guest') {
        return { peer: { principal: { kind: 'guest' }, signal: new AbortController().signal } }
      }
      return { rejection: 401 }
    },
  }
  const ctx = {
    connection,
    webServer: {
      register(route) {
        const key = `${route.kind}:${route.path}`
        routes.set(key, route)
        return () => routes.delete(key)
      },
    },
    effect(fn) {
      disposers.push(fn())
    },
  }
  const env = {
    NO996_WORKBENCH_LAYOUT: 'v2',
    NO996_SPACE_ID: spaceId,
    ...(workbenchRoot !== undefined ? { [DATA_ROOT_ENV]: workbenchRoot } : {}),
    ...envOverrides,
  }
  const runtime = install(ctx, config, env, process.platform)
  const server = createServer((req, res) => {
    let pathname
    try {
      pathname = new URL(req.url, 'http://dsh.invalid').pathname
    } catch {
      res.writeHead(400, { 'content-type': 'application/json; charset=utf-8' })
      res.end('{"error":{"code":"INVALID_INPUT","message":"请求地址无效","action":"review"}}')
      return
    }
    for (const route of routes.values()) {
      if (route.kind === 'prefix' && (pathname === route.path || pathname.startsWith(`${route.path}/`))) {
        void route.handler(req, res)
        return
      }
    }
    res.writeHead(404, { 'content-type': 'application/json; charset=utf-8' })
    res.end(JSON.stringify({ error: { code: 'NOT_FOUND', message: '未匹配到已注册路由', action: 'none' } }))
  })
  let stopped = false
  async function stop() {
    if (stopped) return
    stopped = true
    if (server.listening) {
      await new Promise((resolveClose) => {
        server.close(() => resolveClose())
        server.closeAllConnections?.()
      })
    }
    for (const dispose of disposers.splice(0).reverse()) {
      try {
        if (typeof dispose === 'function') dispose()
      } catch {
        // cleanup must keep going
      }
    }
    try {
      runtime.close()
    } catch {
      // close is best-effort during teardown
    }
  }
  try {
    for (let attempt = 0; ; attempt += 1) {
      await new Promise((resolveListen, rejectListen) => {
        server.once('error', rejectListen)
        server.listen(0, '127.0.0.1', resolveListen)
      })
      const address = server.address()
      if (address !== null && typeof address === 'object' && !BLOCKED_FETCH_PORTS.has(address.port)) {
        origin = `http://127.0.0.1:${address.port}`
        break
      }
      await new Promise((resolveClose) => server.close(() => resolveClose()))
      if (attempt > 10) throw new Error('could not obtain a fetch-safe loopback port')
    }
  } catch (error) {
    await stop()
    throw error
  }
  const derivedSecrets = workbenchRoot === undefined ? [baseDir] : [baseDir, dirname(workbenchRoot), workbenchRoot]
  const secrets = pathSecrets([...secretPaths, ...derivedSecrets])

  async function request(path, options = {}) {
    const {
      method = 'GET',
      body,
      rawBody,
      streamBody,
      auth = 'owner',
      origin: requestOrigin = origin,
      headers: extraHeaders = {},
      contentType = 'application/json',
    } = options
    const headers = { ...extraHeaders }
    if (auth === 'owner') headers['x-test-auth'] = 'owner'
    else if (auth === 'guest') headers['x-test-auth'] = 'guest'
    if (requestOrigin !== undefined) headers.origin = requestOrigin
    const fetchOptions = { method, headers, redirect: 'manual' }
    if (streamBody !== undefined) {
      if (contentType !== null) headers['content-type'] = contentType
      fetchOptions.body = new ReadableStream({
        start(controller) {
          controller.enqueue(new TextEncoder().encode(streamBody))
          controller.close()
        },
      })
      fetchOptions.duplex = 'half'
    } else if (rawBody !== undefined) {
      if (contentType !== null) headers['content-type'] = contentType
      fetchOptions.body = rawBody
    } else if (body !== undefined) {
      if (contentType !== null) headers['content-type'] = contentType
      fetchOptions.body = JSON.stringify(body)
    }
    const response = await fetch(`${origin}${path}`, fetchOptions)
    const text = await response.text()
    let json = null
    try {
      json = JSON.parse(text)
    } catch {
      // Only transport-level assertions may accept a non-JSON response.
    }
    const result = { status: response.status, body: json, text, headers: response.headers }
    assertNoLeak(result, secrets, `${method} ${path}`)
    return result
  }

  return { origin, runtime, routes, request, stop, secrets }
}

function registrationContext() {
  const routes = new Map()
  const disposers = []
  return {
    routes,
    ctx: {
      connection: { admit: () => ({ rejection: 401 }) },
      webServer: {
        register(route) {
          const key = `${route.kind}:${route.path}`
          routes.set(key, route)
          return () => routes.delete(key)
        },
      },
      effect(fn) {
        disposers.push(fn())
      },
    },
    dispose() {
      for (const dispose of disposers.splice(0).reverse()) {
        try {
          if (typeof dispose === 'function') dispose()
        } catch {
          // best-effort teardown
        }
      }
    },
  }
}

function markSessionVerified(workbenchRoot, spaceId, sessionId) {
  // Test-only simulation of a previously completed official native verification:
  // the V2 HTTP route has no native verifier and must never upgrade this flag itself.
  const db = new DatabaseSync(join(workbenchRoot, 'projects', 'catalog.sqlite'))
  try {
    db.exec('PRAGMA busy_timeout = 5000')
    db.prepare("UPDATE sessions SET verification = 'verified' WHERE space_id = ? AND session_id = ?").run(spaceId, sessionId)
  } finally {
    db.close()
  }
}

test('real HTTP auth gate: no owner auth 401, guest and wrong Origin 403, owner 200', async (t) => {
  const temp = await setupTemp(['space-a'])
  const space = temp.spaces['space-a']
  const running = trackCleanup(t, temp.base)
  const harness = await startHarness({ spaceId: space.spaceId, workbenchRoot: space.workbenchRoot, baseDir: temp.base })
  running.add(harness)

  const route = harness.routes.get(`prefix:${API}`)
  assert.ok(route, 'install must register the /local/v1/v2 prefix route')
  assert.equal(route.kind, 'prefix')
  assert.equal(route.auth, 'required')

  const unauthenticated = await harness.request(STATUS, { auth: 'none' })
  assertJsonError(unauthenticated, { status: 401, code: 'LOCAL_AUTH_REQUIRED', action: 'reconnect' })

  const guest = await harness.request(STATUS, { auth: 'guest' })
  assertJsonError(guest, { status: 403, code: 'ORIGIN_DENIED', action: 'none' })

  const wrongOrigin = await harness.request(STATUS, { auth: 'owner', origin: 'http://127.0.0.1:9' })
  assertJsonError(wrongOrigin, { status: 403, code: 'ORIGIN_DENIED', action: 'none' })

  const owner = await harness.request(STATUS, { auth: 'owner' })
  assert.equal(owner.status, 200, owner.text)
  assert.equal(owner.body.ok, true)
  assert.equal(owner.body.layout, 'v2')
  assert.equal(owner.body.spaceId, 'space-a')
  assert.equal(owner.body.catalog.format, 'no996-workbench-catalog')
  assert.equal(owner.body.catalog.schemaVersion, 1)
  assert.match(owner.headers.get('content-type') ?? '', /^application\/json; charset=utf-8/)
  assert.equal(owner.headers.get('cache-control'), 'no-store')
  assert.equal(owner.headers.get('x-content-type-options'), 'nosniff')
})

test('POST parsing, 64K body boundary, query strings and unknown V2 paths over real HTTP', async (t) => {
  const temp = await setupTemp(['space-a'])
  const space = temp.spaces['space-a']
  const running = trackCleanup(t, temp.base)
  const harness = await startHarness({ spaceId: space.spaceId, workbenchRoot: space.workbenchRoot, baseDir: temp.base })
  running.add(harness)

  const invalidBodies = [
    ['malformed JSON', { method: 'POST', rawBody: '{"requestId":' }],
    ['JSON array', { method: 'POST', body: [1, 2, 3] }],
    ['JSON null', { method: 'POST', body: null }],
    ['JSON string', { method: 'POST', body: 'not-an-object' }],
    ['JSON number', { method: 'POST', body: 42 }],
    ['empty body', { method: 'POST', rawBody: '' }],
    ['non-JSON content type', { method: 'POST', rawBody: '{}', contentType: 'text/plain' }],
  ]
  for (const [label, options] of invalidBodies) {
    const response = await harness.request(PREVIEW, options)
    assertJsonError(response, { status: 400, code: 'INVALID_INPUT', action: 'review' })
    assert.equal(response.text.includes(temp.base), false, `${label}: error must not leak the temp root`)
  }

  const withCharset = await harness.request(PREVIEW, {
    method: 'POST',
    rawBody: '{}',
    contentType: 'application/json; charset=utf-8',
  })
  assertJsonError(withCharset, { status: 400, code: 'INVALID_INPUT', action: 'review' })

  const basePreview = {
    requestId: 'req-size-64k',
    kind: 'create-new',
    name: '64K Boundary',
    parentPath: space.workspaceRoot,
    inbox: false,
    padding: '',
  }
  const baseLength = Buffer.byteLength(JSON.stringify(basePreview))
  assert.ok(baseLength < 65536)
  const exact = JSON.stringify({ ...basePreview, padding: 'x'.repeat(65536 - baseLength) })
  assert.equal(Buffer.byteLength(exact), 65536)
  const atLimit = await harness.request(PREVIEW, { method: 'POST', rawBody: exact })
  assert.equal(atLimit.status, 200, `a 65536-byte JSON body must be accepted: ${atLimit.text}`)
  assert.equal(atLimit.body.ok, true)

  const over = JSON.stringify({ ...basePreview, padding: 'x'.repeat(65537 - baseLength) })
  assert.equal(Buffer.byteLength(over), 65537)
  const tooLarge = await harness.request(PREVIEW, { method: 'POST', rawBody: over })
  assertJsonError(tooLarge, { status: 413, code: 'INPUT_TOO_LARGE', action: 'review' })
  const streamedTooLarge = await harness.request(PREVIEW, { method: 'POST', streamBody: over })
  assertJsonError(streamedTooLarge, { status: 413, code: 'INPUT_TOO_LARGE', action: 'review' })

  const query = await harness.request(`${STATUS}?x=1`)
  assertJsonError(query, { status: 400, code: 'INVALID_INPUT', action: 'review' })
  assert.equal(query.body.error.message, '本地接口不接受查询参数')

  for (const unknown of [`${API}/unknown`, API, `${API}/`]) {
    const getResponse = await harness.request(unknown)
    assertJsonError(getResponse, { status: 404, code: 'NOT_FOUND', action: 'none' })
  }
  const unknownPost = await harness.request(`${API}/unknown`, { method: 'POST', body: {} })
  assertJsonError(unknownPost, { status: 404, code: 'NOT_FOUND', action: 'none' })
})

test('unconfigured data root fails closed over HTTP with 503 STORAGE_UNAVAILABLE', async (t) => {
  const base = await mkdtemp(join(tmpdir(), 'no996-v2-unconfigured-'))
  const running = trackCleanup(t, base)
  const harness = await startHarness({ spaceId: 'space-a', workbenchRoot: undefined, baseDir: base })
  running.add(harness)

  const response = await harness.request(STATUS)
  assertJsonError(response, { status: 503, code: 'STORAGE_UNAVAILABLE', action: 'setup' })
  assert.equal(response.body.error.message.includes(DATA_ROOT_ENV), true)

  const preview = await harness.request(PREVIEW, { method: 'POST', body: {} })
  assertJsonError(preview, { status: 503, code: 'STORAGE_UNAVAILABLE', action: 'setup' })
})

test('V2 uninitialized business root: Host starts and lazily creates the catalog, then serves 200', async (t) => {
  const base = await mkdtemp(join(tmpdir(), 'no996-v2-uninitialized-'))
  const running = trackCleanup(t, base)

  // Case 1: an existing but empty space/workbench directory (no V2 marker, no catalog).
  const spaceId = 'space-fresh'
  const workbenchRoot = join(base, 'spaces', spaceId, 'workbench')
  await mkdir(workbenchRoot, { recursive: true })
  await mkdir(join(base, 'spaces', spaceId, 'workspace'), { recursive: true })
  assert.equal(existsSync(join(workbenchRoot, 'projects', 'catalog.sqlite')), false)
  assert.equal(existsSync(join(workbenchRoot, '.workbench-v2-root.json')), false)

  const first = await startHarness({ spaceId, workbenchRoot, baseDir: base })
  running.add(first)
  const status = await first.request(STATUS)
  assert.equal(status.status, 200, status.text)
  assert.equal(status.body.ok, true)
  assert.equal(status.body.catalog.spaceId, spaceId)
  assert.equal(existsSync(join(workbenchRoot, 'projects', 'catalog.sqlite')), true)
  assert.equal(existsSync(join(workbenchRoot, '.workbench-v2-space.json')), true)
  // The per-space business root is not gated by the top-level V2 root marker;
  // server/workbench-app/index.ts only initializes the overall dataRoot marker.
  assert.equal(existsSync(join(workbenchRoot, '.workbench-v2-root.json')), false)

  // Case 2: the space/workbench directory does not exist yet; startup creates it recursively.
  const newSpaceId = 'space-new'
  const newWorkbenchRoot = join(base, 'spaces', newSpaceId, 'workbench')
  assert.equal(existsSync(newWorkbenchRoot), false)
  const second = await startHarness({ spaceId: newSpaceId, workbenchRoot: newWorkbenchRoot, baseDir: base })
  running.add(second)
  const statusNew = await second.request(STATUS)
  assert.equal(statusNew.status, 200, statusNew.text)
  assert.equal(statusNew.body.ok, true)
  assert.equal(statusNew.body.catalog.spaceId, newSpaceId)
  assert.equal(existsSync(join(newWorkbenchRoot, 'projects', 'catalog.sqlite')), true)
})

test('legacy non-empty business root: Host starts V2 beside legacy directories without deleting them', async (t) => {
  const base = await mkdtemp(join(tmpdir(), 'no996-v2-legacy-'))
  const spaceId = 'space-legacy'
  const workbenchRoot = join(base, 'spaces', spaceId, 'workbench')
  const workspaceRoot = join(base, 'spaces', spaceId, 'workspace')
  await mkdir(join(workbenchRoot, 'workbench', 'team'), { recursive: true })
  await mkdir(workspaceRoot, { recursive: true })
  const legacyTeam = '{"version":1,"messages":[],"legacyMarker":"KEEP_ME"}\n'
  await writeFile(join(workbenchRoot, 'workbench', 'team', 'state.json'), legacyTeam, 'utf8')
  await writeFile(join(workbenchRoot, 'legacy-note.txt'), 'keep-me', 'utf8')

  const running = trackCleanup(t, base)
  const harness = await startHarness({ spaceId, workbenchRoot, baseDir: base })
  running.add(harness)

  // Characterisation of the real Host behaviour: the per-space business root
  // has no legacy-root gate, so V2 starts (200) and adds projects/catalog.sqlite
  // and .workbench-v2-space.json alongside legacy files. Legacy files survive
  // byte-for-byte, but the old root itself is modified by those additions.
  const status = await harness.request(STATUS)
  assert.equal(status.status, 200, status.text)
  assert.equal(status.body.ok, true)
  assert.equal(status.body.catalog.spaceId, spaceId)
  assert.equal(existsSync(join(workbenchRoot, 'projects', 'catalog.sqlite')), true)
  assert.equal(existsSync(join(workbenchRoot, '.workbench-v2-space.json')), true)
  assert.equal(await readFile(join(workbenchRoot, 'workbench', 'team', 'state.json'), 'utf8'), legacyTeam)
  assert.equal(await readFile(join(workbenchRoot, 'legacy-note.txt'), 'utf8'), 'keep-me')
})

test('corrupt or foreign catalog: Host refuses startup and registers no V2 route', async (t) => {
  const base = await mkdtemp(join(tmpdir(), 'no996-v2-corrupt-'))
  const disposers = []
  t.after(async () => {
    for (const dispose of disposers.reverse()) dispose()
    await removeTree(base)
  })

  const corruptSpace = 'space-corrupt'
  const corruptRoot = join(base, 'spaces', corruptSpace, 'workbench')
  const corruptCatalog = join(corruptRoot, 'projects', 'catalog.sqlite')
  await mkdir(dirname(corruptCatalog), { recursive: true })
  await mkdir(join(base, 'spaces', corruptSpace, 'workspace'), { recursive: true })
  const corruptBytes = 'definitely not a sqlite database\n'
  await writeFile(corruptCatalog, corruptBytes, 'utf8')

  const corruptContext = registrationContext()
  disposers.push(corruptContext.dispose)
  assert.throws(
    () => install(
      corruptContext.ctx,
      {},
      { NO996_WORKBENCH_LAYOUT: 'v2', NO996_SPACE_ID: corruptSpace, [DATA_ROOT_ENV]: corruptRoot },
      process.platform,
    ),
    (error) => {
      assert.equal(error.code, 'CATALOG_UNAVAILABLE')
      assert.equal(error.status, 503)
      assert.equal(/[/\\]/.test(error.message), false, 'startup error must not embed a path')
      assert.equal(error.message.includes(base), false)
      return true
    },
  )
  assert.equal(corruptContext.routes.size, 0, 'no route may be registered when the V2 catalog cannot open')
  assert.equal(await readFile(corruptCatalog, 'utf8'), corruptBytes, 'corrupt catalog bytes must be preserved')

  // A valid SQLite file that lacks V2 meta at the V2 catalog path is also refused,
  // and its legacy rows are not rewritten.
  const foreignSpace = 'space-foreign'
  const foreignRoot = join(base, 'spaces', foreignSpace, 'workbench')
  const foreignCatalog = join(foreignRoot, 'projects', 'catalog.sqlite')
  await mkdir(dirname(foreignCatalog), { recursive: true })
  await mkdir(join(base, 'spaces', foreignSpace, 'workspace'), { recursive: true })
  const foreignDb = new DatabaseSync(foreignCatalog)
  try {
    foreignDb.exec("CREATE TABLE legacy_notes(id INTEGER PRIMARY KEY, body TEXT); INSERT INTO legacy_notes(body) VALUES ('keep-me'); PRAGMA journal_mode = DELETE;")
  } finally {
    foreignDb.close()
  }
  const foreignContext = registrationContext()
  disposers.push(foreignContext.dispose)
  assert.throws(
    () => install(
      foreignContext.ctx,
      {},
      { NO996_WORKBENCH_LAYOUT: 'v2', NO996_SPACE_ID: foreignSpace, [DATA_ROOT_ENV]: foreignRoot },
      process.platform,
    ),
    (error) => {
      assert.equal(error.code, 'CATALOG_VERSION_UNSUPPORTED')
      assert.equal(error.status, 503)
      return true
    },
  )
  assert.equal(foreignContext.routes.size, 0)
  const checkDb = new DatabaseSync(foreignCatalog, { readOnly: true })
  try {
    const row = checkDb.prepare('SELECT body FROM legacy_notes').get()
    assert.equal(row.body, 'keep-me')
  } finally {
    checkDb.close()
  }
})

test('owner full V2 chain over real HTTP: catalog, project, grants, index and async session location', async (t) => {
  const temp = await setupTemp(['space-a'])
  const space = temp.spaces['space-a']
  const materialDir = join(space.workspaceRoot, '资料')
  await mkdir(materialDir, { recursive: true })
  await writeFile(join(materialDir, '产品手册.md'), '青杯 500ml 产品手册。MIDDLE_SECRET_731 只在正文中段。杯盖可拆洗。\n', 'utf8')
  const running = trackCleanup(t, temp.base)

  await withProcessEnv(ISOLATED_ENV, async () => {
    const harness = await startHarness({ spaceId: space.spaceId, workbenchRoot: space.workbenchRoot, baseDir: temp.base })
    running.add(harness)
    const post = (path, body) => harness.request(path, { method: 'POST', body })

    const status = await harness.request(STATUS)
    assert.equal(status.status, 200, status.text)
    assert.equal(status.body.ok, true)
    assert.equal(status.body.spaceId, 'space-a')
    assert.equal(status.body.layout, 'v2')
    assert.equal(status.body.catalog.format, 'no996-workbench-catalog')
    assert.equal(status.body.catalog.schemaVersion, 1)
    assert.equal(status.headers.get('cache-control'), 'no-store')
    assert.equal(status.headers.get('x-content-type-options'), 'nosniff')

    const isolation = await harness.request(ISOLATION)
    assert.equal(isolation.status, 200, isolation.text)
    assert.equal(isolation.body.ok, true)
    assert.equal(isolation.body.isolation.isolated, true)
    assert.equal(isolation.body.isolation.marker, 'isolated')

    const preview = await post(PREVIEW, {
      kind: 'create-new', requestId: 'req-http-1', name: '春季新品发布', parentPath: space.workspaceRoot, inbox: true,
    })
    assert.equal(preview.status, 200, preview.text)
    assert.equal(preview.body.ok, true)
    assert.equal(preview.body.preview.directory.willCreate, true)
    const { previewId, previewVersion } = preview.body.preview
    assert.ok(previewId && previewVersion)

    const confirmed = await post(CONFIRM, { previewId, requestId: 'req-http-1', previewVersion })
    assert.equal(confirmed.status, 200, confirmed.text)
    assert.equal(confirmed.body.ok, true)
    assert.equal(confirmed.body.alreadyConfirmed, false)
    const project = confirmed.body.project
    const projectId = project.projectId
    assert.equal(project.displayName, '春季新品发布')
    assert.equal(existsSync(join(space.workspaceRoot, '春季新品发布')), true, 'confirm must create the project directory')

    const resolvedGrants = await post(GRANT_RESOLVE, { projectId })
    assert.equal(resolvedGrants.status, 200, resolvedGrants.text)
    assert.equal(resolvedGrants.body.ok, true)
    assert.equal(resolvedGrants.body.main.length, 1)
    assert.equal(resolvedGrants.body.main[0].kind, 'main')
    assert.equal(resolvedGrants.body.isolation.isolated, true)

    const added = await post(GRANT_ADD, { projectId, kind: 'additional', path: materialDir })
    assert.equal(added.status, 200, added.text)
    assert.equal(added.body.ok, true)
    assert.equal(added.body.additional.some((grant) => grant.kind === 'additional'), true)

    const listed = await post(GRANT_FILES, { projectId })
    assert.equal(listed.status, 200, listed.text)
    assert.equal(listed.body.ok, true)
    const manual = listed.body.files.find((file) => file.filename === '产品手册.md')
    assert.ok(manual, 'the granted manual must be listed')
    assert.equal(manual.status, 'pending')
    assert.equal(listed.text.includes('MIDDLE_SECRET_731'), false, 'classification exposes only bounded edges')
    assert.equal(manual.firstLine.includes('MIDDLE_SECRET_731'), false)
    assert.equal(manual.lastLine.includes('MIDDLE_SECRET_731'), false)

    const confirmedFiles = await post(GRANT_CONFIRM, {
      projectId, selections: [{ sourceId: manual.sourceId, category: 'product' }], confirmed: true,
    })
    assert.equal(confirmedFiles.status, 200, confirmedFiles.text)
    assert.equal(confirmedFiles.body.ok, true)
    assert.equal(confirmedFiles.body.indexed, 1)

    const index = await post(GRANT_INDEX, { projectId })
    assert.equal(index.status, 200, index.text)
    assert.equal(index.body.ok, true)
    assert.equal(index.body.items.length, 1)
    assert.equal(index.body.items[0].category, 'product')
    assert.equal(index.text.includes('MIDDLE_SECRET_731'), false)

    const sessionId = 'sess-http-1'
    const registered = await post(SESSION_REGISTER, { sessionId, use: 'project-lead', source: 'test', projectId })
    assert.equal(registered.status, 200, registered.text)
    assert.equal(registered.body.ok, true)
    assert.equal(registered.body.created, true)
    assert.equal(registered.body.session.use, 'project-lead')
    assert.equal(registered.body.session.verification, 'pending')

    const resolvePending = await post(SESSION_RESOLVE, { sessionId, expectedUse: 'project-lead' })
    assert.equal(resolvePending.status, 200, resolvePending.text)
    assert.equal(resolvePending.body.ok, false)
    assert.equal(resolvePending.body.allowed, false)
    assert.equal(resolvePending.body.session.sessionId, sessionId)
    assert.equal(resolvePending.body.verification, 'pending')
    assert.equal(resolvePending.body.verifiedNow, false)

    markSessionVerified(space.workbenchRoot, space.spaceId, sessionId)
    const resolveVerified = await post(SESSION_RESOLVE, { sessionId, expectedUse: 'project-lead' })
    assert.equal(resolveVerified.status, 200, resolveVerified.text)
    assert.equal(resolveVerified.body.allowed, true, resolveVerified.text)
    assert.equal(resolveVerified.body.code, 'SESSION_USABLE')
    assert.equal(resolveVerified.body.verification, 'verified')

    const bound = await post(SESSION_BIND, { sessionId, use: 'project-lead', projectId, bindingVersion: 0 })
    assert.equal(bound.status, 200, bound.text)
    assert.equal(bound.body.ok, true)
    assert.equal(bound.body.binding.sessionId, sessionId)
    assert.equal(bound.body.binding.bindingVersion, 1)

    const location = await post(SESSION_LOCATION, { use: 'project-lead', projectId })
    assert.equal(location.status, 200, location.text)
    assert.equal(location.body.ok, true)
    assert.equal(location.body.allowed, true)
    assert.equal(location.body.kind, 'cwd')
    assert.equal(typeof location.body.cwdRef, 'string')
    assert.equal(location.body.cwdRef, resolvedGrants.body.main[0].pathRef)
    assert.equal('cwdReal' in location.body, false, 'absolute execution path stays backend-only')

    const ordinary = await post(SESSION_LOCATION, { use: 'ordinary' })
    assert.equal(ordinary.status, 200, ordinary.text)
    assert.equal(ordinary.body.ok, false)
    assert.equal(ordinary.body.allowed, false)
    assert.equal(ordinary.body.code, 'DEFAULT_LOCATION_NOT_APPROVED')

    // Async resolve/location routes plus sync routes must complete independently
    // when several real HTTP requests are in flight together.
    const [statusAgain, list, resolveAgain, locationAgain] = await Promise.all([
      harness.request(STATUS),
      harness.request(PROJECTS_LIST),
      post(SESSION_RESOLVE, { sessionId, expectedUse: 'project-lead' }),
      post(SESSION_LOCATION, { use: 'project-lead', projectId }),
    ])
    assert.equal(statusAgain.body.ok, true)
    assert.equal(list.status, 200, list.text)
    assert.equal(list.body.projects.length, 1)
    assert.equal(list.body.projects[0].projectId, projectId)
    assert.equal(resolveAgain.body.allowed, true)
    assert.equal(locationAgain.body.kind, 'cwd')
  })
})

test('two spaces and roots stay isolated; same-space restart keeps catalog, grants and sessions', async (t) => {
  const temp = await setupTemp(['space-a', 'space-b'])
  const a = temp.spaces['space-a']
  const b = temp.spaces['space-b']
  const allRoots = [a.workbenchRoot, b.workbenchRoot, a.workspaceRoot, b.workspaceRoot]
  const materialDir = join(a.workspaceRoot, '隔离资料')
  await mkdir(materialDir, { recursive: true })
  await writeFile(join(materialDir, '隔离资料.md'), '隔离资料正文。\n', 'utf8')
  const running = trackCleanup(t, temp.base)

  await withProcessEnv(ISOLATED_ENV, async () => {
    const a1 = await startHarness({ spaceId: a.spaceId, workbenchRoot: a.workbenchRoot, baseDir: temp.base, secretPaths: allRoots })
    running.add(a1)
    const b1 = await startHarness({ spaceId: b.spaceId, workbenchRoot: b.workbenchRoot, baseDir: temp.base, secretPaths: allRoots })
    running.add(b1)

    const preview = await postOn(a1, PREVIEW, {
      kind: 'create-new', requestId: 'req-iso-a', name: '隔离验证项目', parentPath: a.workspaceRoot,
    })
    assert.equal(preview.status, 200, preview.text)
    const confirmed = await postOn(a1, CONFIRM, {
      previewId: preview.body.preview.previewId, requestId: 'req-iso-a', previewVersion: preview.body.preview.previewVersion,
    })
    assert.equal(confirmed.status, 200, confirmed.text)
    const projectId = confirmed.body.project.projectId

    const added = await postOn(a1, GRANT_ADD, { projectId, kind: 'additional', path: materialDir })
    assert.equal(added.status, 200, added.text)
    assert.equal(added.body.ok, true)
    const registered = await postOn(a1, SESSION_REGISTER, { sessionId: 'sess-a', use: 'project-lead', source: 'test', projectId })
    assert.equal(registered.status, 200, registered.text)
    assert.equal(registered.body.ok, true)

    const bStatus = await b1.request(STATUS)
    assert.equal(bStatus.status, 200, bStatus.text)
    assert.equal(bStatus.body.spaceId, 'space-b')
    assert.equal(bStatus.body.catalog.spaceId, 'space-b')

    const bList = await b1.request(PROJECTS_LIST)
    assert.equal(bList.status, 200, bList.text)
    assert.deepEqual(bList.body.projects, [])

    const bRead = await postOn(b1, PROJECTS_READ, { projectId })
    assert.equal(bRead.status, 404, bRead.text)
    assert.equal(bRead.body.error.code, 'PROJECT_NOT_FOUND')

    const bFiles = await postOn(b1, GRANT_FILES, { projectId })
    assert.equal(bFiles.status, 200, bFiles.text)
    assert.equal(bFiles.body.ok, false)
    assert.ok(['PROJECT_SPACE_MISMATCH', 'PROJECT_NOT_FOUND'].includes(bFiles.body.code), bFiles.text)
    assert.equal(bFiles.text.includes('隔离资料.md'), false)

    const bSession = await postOn(b1, SESSION_RESOLVE, { sessionId: 'sess-a' })
    assert.equal(bSession.status, 200, bSession.text)
    assert.equal(bSession.body.ok, false)
    assert.equal(bSession.body.allowed, false)
    assert.equal(bSession.body.code, 'SESSION_NOT_FOUND')

    const markerA = JSON.parse(await readFile(join(a.workbenchRoot, '.workbench-v2-space.json'), 'utf8'))
    const markerB = JSON.parse(await readFile(join(b.workbenchRoot, '.workbench-v2-space.json'), 'utf8'))
    assert.equal(markerA.spaceId, 'space-a')
    assert.equal(markerB.spaceId, 'space-b')

    // Stop A (HTTP server first, then runtime/SQLite handles), then reopen the same root.
    await a1.stop()
    running.delete(a1)
    const a2 = await startHarness({ spaceId: a.spaceId, workbenchRoot: a.workbenchRoot, baseDir: temp.base, secretPaths: allRoots })
    running.add(a2)

    const aList = await a2.request(PROJECTS_LIST)
    assert.equal(aList.status, 200, aList.text)
    assert.equal(aList.body.projects.length, 1)
    assert.equal(aList.body.projects[0].projectId, projectId)
    assert.equal(aList.body.projects[0].displayName, '隔离验证项目')

    const aFiles = await postOn(a2, GRANT_FILES, { projectId })
    assert.equal(aFiles.status, 200, aFiles.text)
    assert.equal(aFiles.body.ok, true)
    assert.equal(aFiles.body.files.some((file) => file.filename === '隔离资料.md' && file.status === 'pending'), true)

    const aSession = await postOn(a2, SESSION_RESOLVE, { sessionId: 'sess-a' })
    assert.equal(aSession.status, 200, aSession.text)
    assert.equal(aSession.body.session?.sessionId, 'sess-a')
    assert.equal(aSession.body.session?.use, 'project-lead')

    const bListAgain = await b1.request(PROJECTS_LIST)
    assert.equal(bListAgain.status, 200)
    assert.deepEqual(bListAgain.body.projects, [])

    // A second space id must not be able to open space-a's business root.
    const mismatch = registrationContext()
    try {
      assert.throws(
        () => install(
          mismatch.ctx,
          {},
          { NO996_WORKBENCH_LAYOUT: 'v2', NO996_SPACE_ID: 'space-b', [DATA_ROOT_ENV]: a.workbenchRoot },
          process.platform,
        ),
        (error) => {
          assert.equal(error.code, 'CATALOG_SPACE_MISMATCH')
          assert.equal(error.status, 503)
          assert.equal(error.message.includes(temp.base), false)
          return true
        },
      )
      assert.equal(mismatch.routes.size, 0)
    } finally {
      mismatch.dispose()
    }
  })
})

test('DEFECT: V2 method-not-allowed responses do not match the shared ErrorBodySchema', async (t) => {
  const temp = await setupTemp(['space-a'])
  const space = temp.spaces['space-a']
  const running = trackCleanup(t, temp.base)
  const harness = await startHarness({ spaceId: space.spaceId, workbenchRoot: space.workbenchRoot, baseDir: temp.base })
  running.add(harness)

  // Minimal reproductions: GET on a POST-only route hits requirePost(), while
  // POST on a GET-only route takes the direct 405 return in handleV2Route().
  const failures = []
  for (const [label, path, options] of [
    ['GET on POST-only preview', PREVIEW, { method: 'GET' }],
    ['POST on GET-only catalog/status', STATUS, { method: 'POST', body: {} }],
  ]) {
    const response = await harness.request(path, options)
    assert.equal(response.status, 405, `${label}: expected HTTP 405, got ${response.status}: ${response.text}`)
    const parsed = ErrorBodySchema.safeParse(response.body)
    if (!parsed.success) {
      failures.push(`${label}: ${response.text} -> ${parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ')}`)
    }
  }
  assert.deepEqual(failures, [], `V2 405 envelopes must conform to ErrorBodySchema:\n${failures.join('\n')}`)
})

test('DEFECT: V2 project-domain HTTP errors expose codes outside the shared ErrorBodySchema', async (t) => {
  const temp = await setupTemp(['space-a'])
  const space = temp.spaces['space-a']
  const running = trackCleanup(t, temp.base)
  const harness = await startHarness({ spaceId: space.spaceId, workbenchRoot: space.workbenchRoot, baseDir: temp.base })
  running.add(harness)

  // Minimal reproduction: read a project id that does not exist in this space.
  const response = await postOn(harness, PROJECTS_READ, { projectId: 'prj_missing' })
  assert.equal(response.status, 404, response.text)
  assert.equal(response.body.error.code, 'PROJECT_NOT_FOUND')
  assert.equal(response.body.error.message.includes(temp.base), false)
  const parsed = ErrorBodySchema.safeParse(response.body)
  assert.equal(parsed.success, true, `V2 domain error must conform to the shared ErrorBodySchema, got: ${response.text}`)
})
