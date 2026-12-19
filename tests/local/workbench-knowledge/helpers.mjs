/**
 * Shared harness for the isolated no996-workbench-knowledge Host checks.
 *
 * Loads the exact artifact DSH loads (`plugins/workbench-knowledge/lib/host.js`)
 * and serves its registered prefix route through a real loopback `node:http`
 * server behind a minimal fake ctx (`webServer.register`, `effect`,
 * `connection.admit`). No official Host, no real user profile, no real data
 * root: every test creates its own OS-temp directory and removes it afterwards.
 */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { createServer } from 'node:http'
import { mkdir, mkdtemp, readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const here = dirname(fileURLToPath(import.meta.url))
export const repoRoot = resolve(here, '..', '..', '..')
export const localNode = join(repoRoot, 'node_modules', 'node', 'bin', process.platform === 'win32' ? 'node.exe' : 'node')
export const OPEN_SIGNAL = new AbortController().signal

export const KNOWLEDGE_ENV_KEYS = [
  'WORKBENCH_KNOWLEDGE_DATA_ROOT',
  'NO996_WORKBENCH_DATA_ROOT',
  'WORKBENCH_DATA_ROOT',
  'NO996_KNOWLEDGE_SETTINGS_DIR',
  'NO996_KNOWLEDGE_POLL_MS',
  'WORKBENCH_MEMORY_DATA_ROOT',
  'DSH_HOME',
]

export async function loadKnowledgeHost() {
  return import(new URL('../../../plugins/workbench-knowledge/lib/host.js', import.meta.url).href)
}

/** Replace the listed process env keys for the duration of a test, then restore. */
export function setEnv(t, values, keys = KNOWLEDGE_ENV_KEYS) {
  const saved = {}
  for (const key of keys) {
    saved[key] = Object.prototype.hasOwnProperty.call(process.env, key) ? process.env[key] : undefined
    if (values[key] === undefined || values[key] === null) delete process.env[key]
    else process.env[key] = String(values[key])
  }
  t.after(() => {
    for (const key of keys) {
      if (saved[key] === undefined) delete process.env[key]
      else process.env[key] = saved[key]
    }
  })
}

export function makeContext({ admit } = {}) {
  const state = { route: null, disposers: [], effectCount: 0, admit, registerCalls: [], services: {}, provideCalls: [] }
  const ctx = {
    webServer: {
      register(route) {
        state.registerCalls.push(route)
        state.route = route
        return () => {
          if (state.route === route) state.route = null
        }
      },
    },
    effect(fn) {
      state.effectCount += 1
      const disposer = fn()
      state.disposers.push(typeof disposer === 'function' ? disposer : () => {})
      return () => {}
    },
    connection: {
      admit(request) {
        return state.admit ? state.admit(request) : { rejection: 401 }
      },
    },
    /** Minimal Cordis `ctx.provide()` stand-in: register, track and release on dispose. */
    provide(name, value) {
      if (Object.prototype.hasOwnProperty.call(state.services, name)) {
        throw new Error(`service "${name}" is already provided in this scope`)
      }
      state.services[name] = value
      state.provideCalls.push(name)
      let active = true
      const release = () => {
        if (!active) return
        active = false
        if (state.services[name] === value) delete state.services[name]
      }
      state.disposers.push(release)
      return release
    },
  }
  return { ctx, state }
}

export function disposeState(state) {
  while (state.disposers.length > 0) {
    const disposer = state.disposers.pop()
    try {
      disposer()
    } catch {
      // dispose must never throw in tests
    }
  }
}

/**
 * Mount a fresh Host instance behind a loopback HTTP server on an ephemeral
 * port. `apply` is invoked synchronously (env must already be prepared) unless
 * `apply:false` is passed for manual control.
 */
export async function mountHost(hostModule, { config, apply = true } = {}) {
  const { ctx, state } = makeContext()
  const ownerPeer = { principal: { kind: 'owner' }, signal: OPEN_SIGNAL }
  const server = createServer((req, res) => {
    if (!state.route) {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' })
      res.end('route not mounted')
      return
    }
    const mode = req.headers['x-test-peer']
    let peer
    if (mode === 'owner') peer = ownerPeer
    else if (mode === 'guest') peer = { principal: { kind: 'guest' }, signal: OPEN_SIGNAL }
    else if (mode === 'aborted') peer = { principal: { kind: 'owner' }, signal: AbortSignal.abort() }
    Promise.resolve(state.route.handler(req, res, peer)).catch(() => {
      if (!res.headersSent) {
        res.writeHead(500, { 'content-type': 'application/json' })
        res.end('{"error":{"code":"HARNESS_HANDLER_THREW"}}')
      } else if (!res.writableEnded) res.end()
    })
  })
  await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen))
  const { port } = server.address()
  const origin = `http://127.0.0.1:${port}`

  const request = async (path, { method = 'GET', body, headers = {}, peer = 'owner', rawBody, signal } = {}) => {
    const finalHeaders = { origin, ...headers }
    if (peer) finalHeaders['x-test-peer'] = peer
    let payload
    if (rawBody !== undefined) {
      payload = rawBody
      if (!finalHeaders['content-type']) finalHeaders['content-type'] = 'application/json'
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

  const api = (sub) => `/api/workbench-knowledge${sub}`
  const get = (sub, opts) => request(api(sub), { ...opts })
  const post = (sub, body, opts) => request(api(sub), { method: 'POST', body: body ?? {}, ...opts })

  let disposed = false
  const dispose = () => {
    if (disposed) return
    disposed = true
    disposeState(state)
  }
  const close = async () => {
    dispose()
    server.closeAllConnections?.()
    await new Promise((resolveClose) => server.close(() => resolveClose()))
  }

  if (apply) {
    hostModule.apply(ctx, config ?? {})
    assert.ok(state.route, 'apply registers the knowledge prefix route')
  }

  return { state, ctx, origin, request, api, get, post, dispose, close, ownerPeer }
}

export async function waitFor(predicate, { timeout = 8000, interval = 50, label = 'condition' } = {}) {
  const started = Date.now()
  let lastError
  for (;;) {
    try {
      const value = await predicate()
      if (value) return value
      lastError = undefined
    } catch (error) {
      lastError = error
    }
    if (Date.now() - started > timeout) {
      throw new Error(`waitFor(${label}) timed out after ${Date.now() - started}ms${lastError ? `: ${lastError.message}` : ''}`)
    }
    await sleep(interval)
  }
}

export function sleep(ms) {
  return new Promise((resolveSleep) => setTimeout(resolveSleep, ms))
}

/** Poll GET /meta until `predicate(meta)` holds, then return the meta JSON. */
export async function waitMeta(host, predicate = (meta) => meta.configured === true && typeof meta.revision === 'number', opts = {}) {
  return waitFor(async () => {
    const res = await host.get('/meta')
    return res.status === 200 && res.json && predicate(res.json) ? res.json : null
  }, { label: 'meta', timeout: 8000, ...opts })
}

/**
 * One isolated temp directory plus every Host mounted in it. Teardown runs in
 * reverse order as a single hook: close servers/watchers first, then delete.
 */
export async function createLab(t, prefix = 'no996-kb-http-') {
  const temp = await mkdtemp(join(tmpdir(), prefix))
  const hosts = []
  t.after(async () => {
    for (const host of hosts.slice().reverse()) await host.close().catch(() => {})
    await rm(temp, { recursive: true, force: true, maxRetries: 8, retryDelay: 80 }).catch(() => {})
  })
  const mount = async (hostModule, opts) => {
    const host = await mountHost(hostModule, opts)
    hosts.push(host)
    return host
  }
  return { temp, hosts, mount }
}

export async function makeTempRoot(t, prefix = 'no996-kb-test-') {
  const dir = await mkdtemp(join(tmpdir(), prefix))
  t.after(async () => {
    await rm(dir, { recursive: true, force: true })
  })
  return dir
}

export async function hashFile(path) {
  return createHash('sha256').update(await readFile(path)).digest('hex')
}

export async function hashTree(root) {
  const result = {}
  const walk = async (dir) => {
    if (!existsSync(dir)) return
    const entries = await readdir(dir, { withFileTypes: true })
    for (const entry of entries) {
      const full = join(dir, entry.name)
      if (entry.isDirectory()) await walk(full)
      else if (entry.isFile()) result[relative(root, full).replace(/\\/g, '/')] = await hashFile(full)
    }
  }
  await walk(root)
  return result
}

export async function exists(path) {
  try {
    await stat(path)
    return true
  } catch {
    return false
  }
}

/** Initialize a fresh library under `root` through the public HTTP API. */
export async function bootstrapLibrary(host, { dataRoot, fullSubdirs = false, includeTemplates } = {}) {
  const body = { fullSubdirs: fullSubdirs === true }
  if (dataRoot !== undefined) body.dataRoot = dataRoot
  if (includeTemplates !== undefined) body.includeTemplates = includeTemplates
  const res = await host.post('/bootstrap/confirm', body)
  assert.equal(res.status, 200, `bootstrap/confirm failed: ${res.status} ${res.text.slice(0, 300)}`)
  return res.json
}

/** Read a JSON file written inside the library metadata directory. */
export async function readState(root) {
  return JSON.parse(await readFile(join(root, '.no996', 'knowledge-state.json'), 'utf8'))
}

export { mkdir, mkdtemp, readFile, readdir, rename, rm, stat, writeFile }
