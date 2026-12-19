/**
 * No996 Workbench Memory — official DSH Web Host half.
 *
 * This is a thin transport adapter, not a second memory service:
 * - it constructs the SAME `server/brain` (MyBrain single writer) and
 *   `server/memory-engine` (No996 Memory Engine) services used by the local
 *   workbench, against an explicitly injected space data root;
 * - it forwards `/api/workbench-memory/brain/*` to the existing
 *   `handleBrainRoute` and `/api/workbench-memory/engine/*` to the existing
 *   `handleMemoryRoute`, so every read/write keeps the original domain
 *   validation, CAS, idempotency, single-writer and tombstone behaviour;
 * - the route is registered on the official `webServer` with the default
 *   `required` auth policy and additionally checks the admitted Peer is a live
 *   `owner` (Origin/Host fence and credential verification stay official).
 *
 * This file is bundled by `scripts/build.mjs` into `lib/host.js`; the bundle
 * contains the compiled existing services and only Node built-ins stay external.
 */
import { homedir } from 'node:os'
import { isAbsolute, join, parse as parsePath, resolve } from 'node:path'
import { createBrainService, handleBrainRoute } from '../../../server/brain/index.ts'
import { createMemoryEngine, handleMemoryRoute } from '../../../server/memory-engine/index.ts'

export const name = 'no996-workbench-memory'
export const inject = ['webServer', 'connection']

export const PLUGIN_ID = 'no996-workbench-memory'
export const PLUGIN_VERSION = '0.1.0'
export const API_PREFIX = '/api/workbench-memory'
/** Preferred explicit root injected by the space Host launcher. */
export const DATA_ROOT_ENV = 'WORKBENCH_MEMORY_DATA_ROOT'
/** Existing workbench data-root variable; used only when the explicit one is absent. */
export const FALLBACK_DATA_ROOT_ENV = 'WORKBENCH_DATA_ROOT'
/**
 * MyBrain persists `ownerPrincipalId` in state.json; the local workbench writes
 * it as `local-owner`. Reusing that identity is required to open the SAME vault
 * (no second library, no copied data).
 */
export const PRINCIPAL_ID = 'local-owner'

const MAX_BODY_BYTES = 64 * 1024

function samePath(a, b) {
  const left = resolve(a)
  const right = resolve(b)
  return process.platform === 'win32' ? left.toLowerCase() === right.toLowerCase() : left === right
}

/**
 * Resolve the current space data root without ever guessing a real user data
 * directory: only explicit Host injection (config.dataRoot) or an explicit
 * process environment variable is accepted. With none, the plugin stays
 * unconfigured and performs no filesystem access.
 */
export function resolveDataRoot(config = {}, env = process.env, platform = process.platform) {
  let raw = ''
  let source = null
  if (typeof config?.dataRoot === 'string' && config.dataRoot.trim().length > 0) {
    raw = config.dataRoot.trim()
    source = 'config'
  } else if (typeof env?.[DATA_ROOT_ENV] === 'string' && env[DATA_ROOT_ENV].trim().length > 0) {
    raw = env[DATA_ROOT_ENV].trim()
    source = `env:${DATA_ROOT_ENV}`
  } else if (typeof env?.[FALLBACK_DATA_ROOT_ENV] === 'string' && env[FALLBACK_DATA_ROOT_ENV].trim().length > 0) {
    raw = env[FALLBACK_DATA_ROOT_ENV].trim()
    source = `env:${FALLBACK_DATA_ROOT_ENV}`
  } else {
    return { configured: false, root: null, source: null, code: 'DATA_ROOT_UNCONFIGURED' }
  }

  if (!isAbsolute(raw)) {
    return { configured: false, root: null, source, code: 'DATA_ROOT_NOT_ABSOLUTE' }
  }
  const root = resolve(raw)
  const parsed = parsePath(root)
  if (parsed.root === root) {
    return { configured: false, root: null, source, code: 'DATA_ROOT_UNSAFE' }
  }
  try {
    if (samePath(root, homedir())) {
      return { configured: false, root: null, source, code: 'DATA_ROOT_UNSAFE' }
    }
  } catch {
    // homedir is best-effort; the explicit checks below still apply.
  }
  const dshHome = typeof env?.DSH_HOME === 'string' ? env.DSH_HOME.trim() : ''
  if (dshHome && isAbsolute(dshHome) && samePath(root, dshHome)) {
    return { configured: false, root: null, source, code: 'DATA_ROOT_UNSAFE' }
  }
  return { configured: true, root, source, code: null }
}

function jsonHeaders() {
  return {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  }
}

function sendJson(response, status, body, extraHeaders) {
  if (response.writableEnded) return
  response.writeHead(status, { ...jsonHeaders(), ...(extraHeaders ?? {}) })
  response.end(JSON.stringify(body))
}

function sendError(response, status, code, message, action = 'none') {
  sendJson(response, status, { error: { code, message, action } })
}

function readBody(request) {
  return new Promise((resolveBody, rejectBody) => {
    const chunks = []
    let size = 0
    let settled = false
    request.on('data', (chunk) => {
      if (settled) return
      size += chunk.length
      if (size > MAX_BODY_BYTES) {
        settled = true
        rejectBody(Object.assign(new Error('request body too large'), { code: 'BODY_TOO_LARGE' }))
        request.resume()
        return
      }
      chunks.push(chunk)
    })
    request.on('end', () => {
      if (settled) return
      settled = true
      resolveBody(Buffer.concat(chunks))
    })
    request.on('error', (error) => {
      if (settled) return
      settled = true
      rejectBody(error)
    })
  })
}

async function parseJsonBody(request) {
  const raw = await readBody(request)
  if (raw.length === 0) return { ok: true, body: undefined }
  try {
    return { ok: true, body: JSON.parse(raw.toString('utf8')) }
  } catch {
    return { ok: false }
  }
}

export function apply(ctx, config = {}) {
  const resolution = resolveDataRoot(config, process.env, process.platform)
  const brain = resolution.configured
    ? createBrainService({
        rootDir: resolution.root,
        principalId: PRINCIPAL_ID,
        searchIndexPath: join(resolution.root, 'workbench', 'brain', 'search-index.sqlite'),
      })
    : null
  const engine = resolution.configured
    ? createMemoryEngine({ rootDir: resolution.root, brain })
    : null

  const meta = () => ({
    plugin: { id: PLUGIN_ID, version: PLUGIN_VERSION, name },
    configured: resolution.configured,
    dataRoot: resolution.configured ? resolution.root : null,
    rootSource: resolution.source,
    rootError: resolution.code,
    principalId: resolution.configured ? PRINCIPAL_ID : null,
    nativeTurnInjection: false,
    crossHomeSharing: false,
    capabilities: {
      brainRoutes: resolution.configured,
      engineRoutes: resolution.configured,
      proposalReview: resolution.configured,
      documentSave: resolution.configured,
      traceRead: resolution.configured,
    },
    paths: {
      myBrain: 'MyBrain/',
      engineState: 'workbench/memory-engine/state.json',
      searchIndex: 'workbench/brain/search-index.sqlite',
    },
  })

  async function handler(request, response, peer) {
    try {
      // 1) Official admission: webserver already applied Origin/Host + cookie
      //    fence; when a carrier passes no Peer, ask `connection.admit` itself.
      const admission = peer ? { peer } : ctx.connection.admit(request)
      if ('rejection' in admission) {
        const status = admission.rejection
        sendError(response, status, status === 401 ? 'UNAUTHENTICATED' : 'FORBIDDEN', '未授权的请求', status === 401 ? 'reconnect' : 'none')
        return
      }
      const admittedPeer = admission.peer
      if (!admittedPeer || admittedPeer.principal?.kind !== 'owner' || admittedPeer.signal?.aborted) {
        sendError(response, 403, 'FORBIDDEN', '仅已认证的 owner 可以访问记忆库')
        return
      }

      const url = new URL(request.url ?? '/', 'http://dsh.invalid')
      const pathname = url.pathname
      const method = String(request.method ?? 'GET').toUpperCase()

      if (pathname === API_PREFIX || pathname === `${API_PREFIX}/`) {
        if (method !== 'GET') {
          sendJson(response, 405, { error: { code: 'METHOD_NOT_ALLOWED', message: '请使用 GET /meta', action: 'none' } }, { allow: 'GET' })
          return
        }
        sendJson(response, 200, meta())
        return
      }
      if (pathname === `${API_PREFIX}/meta`) {
        if (method !== 'GET') {
          sendJson(response, 405, { error: { code: 'METHOD_NOT_ALLOWED', message: '请使用 GET', action: 'none' } }, { allow: 'GET' })
          return
        }
        sendJson(response, 200, meta())
        return
      }

      const sub = pathname.startsWith(`${API_PREFIX}/`) ? pathname.slice(API_PREFIX.length + 1) : ''
      const isBrain = sub.startsWith('brain/')
      const isEngine = sub.startsWith('engine/')
      if (!isBrain && !isEngine) {
        sendError(response, 404, 'NOT_FOUND', '接口不存在')
        return
      }
      if (config?.allowWrites === false && method !== 'GET' && !(isEngine && sub === 'engine/traces')) {
        sendError(response, 403, 'READ_ONLY', '当前插件配置为只读模式')
        return
      }
      if (!resolution.configured || !brain || !engine) {
        sendError(
          response,
          503,
          resolution.code ?? 'DATA_ROOT_UNCONFIGURED',
          '记忆数据根未连接：请由 Host 注入 WORKBENCH_MEMORY_DATA_ROOT 或配置 dataRoot',
          'setup',
        )
        return
      }

      let body
      if (method !== 'GET' && method !== 'HEAD') {
        // GET routes carry no body; everything else is capped at 64 KiB JSON.
        try {
          const parsed = await parseJsonBody(request)
          if (!parsed.ok) {
            sendError(response, 400, 'INVALID_INPUT', '请求体必须是合法 JSON')
            return
          }
          body = parsed.body
        } catch (error) {
          if (error && error.code === 'BODY_TOO_LARGE') {
            sendError(response, 413, 'BODY_TOO_LARGE', '请求体超过 64 KiB 上限')
            return
          }
          sendError(response, 400, 'INVALID_INPUT', '无法读取请求体')
          return
        }
      }

      let result = null
      if (isBrain) {
        const rest = sub.slice('brain/'.length)
        result = await handleBrainRoute({ method, path: `/brain/${rest}`, body, service: brain })
      } else {
        const rest = sub.slice('engine/'.length)
        result = await handleMemoryRoute({ method, path: `/memory/${rest}`, body, service: engine })
      }
      if (result === null) {
        sendError(response, 404, 'NOT_FOUND', '接口不存在或方法不受支持')
        return
      }
      sendJson(response, result.status, result.body)
    } catch (error) {
      // Never echo request bodies, credentials or stack traces to the client.
      if (!response.headersSent && !response.writableEnded) {
        sendError(response, 500, 'INTERNAL_ERROR', '记忆插件处理请求失败，请稍后重试', 'wait')
      } else if (!response.writableEnded) {
        response.end()
      }
    }
  }

  ctx.effect(
    () =>
      ctx.webServer.register({
        kind: 'prefix',
        path: API_PREFIX,
        // Default auth policy is `required`; the official connection service
        // verifies the credential and enforces the same-origin Host/Origin fence.
        auth: 'required',
        handler,
      }),
    'workbench-memory: authenticated API routes',
  )
  ctx.effect(() => () => {
    try {
      engine?.close()
    } catch {
      // Releasing timers must never throw during plugin unload.
    }
  }, 'workbench-memory: release memory engine timers')
}
