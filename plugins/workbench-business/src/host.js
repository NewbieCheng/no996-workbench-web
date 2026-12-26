/**
 * No996 Workbench Business — official DSH Web Host half.
 *
 * This is a transport adapter, not a second domain implementation:
 * - it constructs the SAME existing `server/team`, `server/panels` and
 *   `server/deliverables` services used by the local workbench, against an
 *   explicitly injected space data root (`NO996_WORKBENCH_DATA_ROOT` or row
 *   config `dataRoot`). It never guesses a real user data directory and never
 *   scans the desktop;
 * - `/local/v1/team/*`, `/local/v1/panels/*`, `/local/v1/deliverables/*`,
 *   `/local/v1/capabilities/*` and `/local/v1/system/*` go through the SAME
 *   `createDomainRouteHandler` + existing domain handlers, so schema
 *   validation, request-body 64 KiB limit, idempotency/CAS rules and error
 *   bodies stay on the shared contract;
 * - routes are registered on the official `webServer` with the default
 *   `required` auth policy and additionally check the admitted Peer is a live
 *   `owner`. Origin/Host fence and credential verification stay official;
 * - only routes that do not depend on the legacy WorkbenchPort/chat executor
 *   are mounted. `/local/v1/conversations*`, `/local/v1/models*`,
 *   `/local/v1/memory*` and `/local/v1/brain*` are not registered here.
 *   `team/send` and `team/plan/confirm` reach the real Team service without
 *   `submitTurn`, so they return the service's honest "not connected" 503 and
 *   never write a fake receipt.
 *
 * This file is bundled by `scripts/build.mjs` into `index.js`; the bundle
 * contains the compiled existing services and only Node built-ins stay
 * external. No runtime npm dependency is added.
 */
import { realpathSync, statSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, dirname, isAbsolute, parse as parsePath, resolve, sep } from 'node:path'
import { createTeamService, handleTeamRoute } from '../../../server/team/index.ts'
import { createPanelService, createStudioService, handlePanelRoute } from '../../../server/panels/index.ts'
import { createDeliverableService, handleDeliverableRoute } from '../../../server/deliverables/index.ts'
import { createBusinessRouteHandler } from '../../../server/business/routes.ts'
import { createStudioBatchHandler, STUDIO_BATCH_ROUTES } from './studio-batch.js'
import { createStudioDeliveryService } from './studio-delivery.js'
import { STUDIO_DELIVERY_API, STUDIO_DELIVERY_ACTIONS } from '../../../shared/studio-delivery.ts'
import { checkStudioSkill } from './studio-skills.js'
import { buildCapabilityCatalog } from '../../../server/business/capability-catalog.ts'
import { readSystemOverview } from '../../../server/business/system-overview.ts'
import { createStage3Service, handleStage3Route } from '../../../server/business/stage3.ts'
import {
  createCollaborationService,
  handleCollaborationRoute,
} from '../../../server/business/collaboration.ts'
import { createWorkbenchV2Service } from '../../../server/workbench-v2/service.ts'
import { handleV2Route } from '../../../server/workbench-v2/routes.ts'
import { businessPaths } from '../../../server/workbench-v2/paths.ts'
import { createHostActivityReporter } from './activity-reporter.js'

export const name = 'no996-workbench-business'
export const inject = ['webServer', 'connection']

export const PLUGIN_ID = name
export const PLUGIN_VERSION = '0.1.0'
export const API_PREFIX = '/local/v1'
/** Explicit dedicated workbench root injected by the space Host launcher. */
export const DATA_ROOT_ENV = 'NO996_WORKBENCH_DATA_ROOT'
/** Same identities the local workbench uses, so existing persisted data stays compatible. */
export const PRINCIPAL_ID = 'local-owner'
export const WORKSPACE_ID = 'local-workbench'

/**
 * Named routes owned by this plugin. Each entry is a prefix, so no broad
 * `/local/v1` catch-all shadows future workbench plugins (memory/brain).
 */
export const ROUTE_REGISTRATIONS = Object.freeze([
  Object.freeze({ kind: 'prefix', path: `${API_PREFIX}/team` }),
  Object.freeze({ kind: 'prefix', path: `${API_PREFIX}/panels` }),
  Object.freeze({ kind: 'prefix', path: `${API_PREFIX}/deliverables` }),
  Object.freeze({ kind: 'prefix', path: `${API_PREFIX}/capabilities` }),
  Object.freeze({ kind: 'prefix', path: `${API_PREFIX}/system` }),
  Object.freeze({ kind: 'prefix', path: `${API_PREFIX}/stage3` }),
  Object.freeze({ kind: 'prefix', path: `${API_PREFIX}/collaboration` }),
  Object.freeze({ kind: 'prefix', path: STUDIO_DELIVERY_API }),
  Object.freeze({ kind: 'prefix', path: `${API_PREFIX}/v2` }),
  Object.freeze({ kind: 'prefix', path: `${API_PREFIX}/demo-lingzhi` }),
])

const DEMO_ROUTE = `${API_PREFIX}/demo-lingzhi`

function safeHomedir() {
  try {
    return homedir()
  } catch {
    return null
  }
}

function comparePath(path, platform) {
  const resolved = resolve(path)
  return platform === 'win32' ? resolved.toLowerCase() : resolved
}

function samePath(a, b, platform) {
  return comparePath(a, platform) === comparePath(b, platform)
}

function isAncestorPath(ancestor, child, platform) {
  const a = comparePath(ancestor, platform)
  const c = comparePath(child, platform)
  if (a === c) return false
  const prefix = a.endsWith(sep) ? a : `${a}${sep}`
  return c.startsWith(prefix)
}

/**
 * Resolve an existing path or its nearest existing ancestor, so junctions and
 * symlinks cannot redirect an apparently dedicated root to HOME or a drive root.
 * Returns null when canonicalization cannot be proven.
 */
function canonicalPath(input) {
  let current = input
  const suffix = []
  for (let depth = 0; depth < 128; depth += 1) {
    try {
      const real = realpathSync.native(current)
      return suffix.length === 0 ? real : resolve(real, ...suffix.slice().reverse())
    } catch (error) {
      const code = error && typeof error === 'object' ? error.code : undefined
      if (code !== 'ENOENT' && code !== 'ENOTDIR') return null
      const parent = dirname(current)
      if (parent === current) return null
      suffix.push(basename(current))
      current = parent
    }
  }
  return null
}

function unsafeRoot(code = 'DATA_ROOT_UNSAFE') {
  return { configured: false, root: null, source: null, code }
}

/**
 * Resolve the current space business data root without ever guessing a user
 * data directory. Only an explicit row `config.dataRoot` or the dedicated
 * process env var `NO996_WORKBENCH_DATA_ROOT` is accepted. A missing, relative,
 * drive-root, HOME (or HOME ancestor), DSH_HOME, non-directory or unresolvable
 * path fails closed before any service touches the filesystem.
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
  } else {
    return { configured: false, root: null, source: null, code: 'DATA_ROOT_UNCONFIGURED' }
  }

  if (!isAbsolute(raw)) {
    return { configured: false, root: null, source, code: 'DATA_ROOT_NOT_ABSOLUTE' }
  }
  const lexicalRoot = resolve(raw)
  const parsed = parsePath(lexicalRoot)
  if (parsed.root === lexicalRoot) {
    return { configured: false, root: null, source, code: 'DATA_ROOT_UNSAFE' }
  }
  const canonicalRoot = canonicalPath(lexicalRoot)
  if (canonicalRoot === null) {
    return { configured: false, root: null, source, code: 'DATA_ROOT_UNSAFE' }
  }
  const canonicalParsed = parsePath(canonicalRoot)
  if (canonicalParsed.root === canonicalRoot) {
    return { configured: false, root: null, source, code: 'DATA_ROOT_UNSAFE' }
  }

  const home = safeHomedir()
  if (home !== null) {
    const canonicalHome = canonicalPath(resolve(home)) ?? resolve(home)
    for (const candidate of [lexicalRoot, canonicalRoot]) {
      if (samePath(candidate, home, platform) || samePath(candidate, canonicalHome, platform)) {
        return { configured: false, root: null, source, code: 'DATA_ROOT_UNSAFE' }
      }
      // Reject broad parents such as `C:\Users`, which would write next to user homes.
      if (isAncestorPath(candidate, canonicalHome, platform)) {
        return { configured: false, root: null, source, code: 'DATA_ROOT_UNSAFE' }
      }
    }
  }

  const dshHome = typeof env?.DSH_HOME === 'string' ? env.DSH_HOME.trim() : ''
  if (dshHome.length > 0 && isAbsolute(dshHome)) {
    const canonicalDshHome = canonicalPath(resolve(dshHome)) ?? resolve(dshHome)
    if (samePath(lexicalRoot, dshHome, platform) || samePath(canonicalRoot, canonicalDshHome, platform)) {
      return { configured: false, root: null, source, code: 'DATA_ROOT_UNSAFE' }
    }
  }

  try {
    const info = statSync(canonicalRoot)
    if (!info.isDirectory()) {
      return { configured: false, root: null, source, code: 'DATA_ROOT_UNSAFE' }
    }
  } catch (error) {
    if ((error && typeof error === 'object' ? error.code : undefined) !== 'ENOENT') {
      return { configured: false, root: null, source, code: 'DATA_ROOT_UNSAFE' }
    }
  }

  return { configured: true, root: canonicalRoot, source, code: null }
}

function failureBody(code, message, action = 'review') {
  return { error: { code, message, action } }
}

function sendJson(response, status, body, headers = {}) {
  if (response.writableEnded) return
  const raw = JSON.stringify(body)
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    'content-length': String(Buffer.byteLength(raw)),
    ...headers,
  })
  response.end(raw)
}

function sendFailure(response, status, code, message, action = 'review') {
  sendJson(response, status, failureBody(code, message, action))
}

function rootFailureMessage(code) {
  if (code === 'DATA_ROOT_UNCONFIGURED') {
    return `业务域数据根未连接：请由 Host 注入 ${DATA_ROOT_ENV} 或配置 dataRoot`
  }
  if (code === 'DATA_ROOT_NOT_ABSOLUTE') {
    return '业务域数据根无效：必须使用绝对路径'
  }
  return '业务域数据根无效：必须是显式专用目录，不能是盘根、用户主目录或 DSH_HOME'
}

/**
 * Construct the real domain services and the HTTP handler. Tests and the
 * official plugin `apply` share this factory; when the root is not configured
 * no service is constructed and no filesystem access happens.
 */
export function createBusinessRuntime(options = {}) {
  const env = options.env ?? process.env
  const platform = options.platform ?? process.platform
  const connection = options.connection ?? null
  const resolution = resolveDataRoot(options.config ?? {}, env, platform)
  const layout = env?.NO996_WORKBENCH_LAYOUT === 'v2' ? 'v2' : 'legacy'
  let studioBatch = null
  let studioDelivery = null
  let activityReporter = null
  const lifetime = new AbortController()
  const repoRoot = typeof env?.NO996_WORKBENCH_REPO_ROOT === 'string' && isAbsolute(env.NO996_WORKBENCH_REPO_ROOT)
    ? env.NO996_WORKBENCH_REPO_ROOT
    : null
  const demoAssetsRoot = repoRoot ? resolve(repoRoot, 'demo-data', 'lingzhi-peptide', 'assets') : null

  async function serveDemoAsset(request, response, url, method) {
    const prefix = `${DEMO_ROUTE}/assets/`
    if (!url.pathname.startsWith(prefix)) return false
    const fileName = url.pathname.slice(prefix.length)
    if (method !== 'GET' && method !== 'HEAD') {
      sendFailure(response, 405, 'METHOD_NOT_ALLOWED', '示例图片只支持读取', 'none')
      return true
    }
    if (!/^img-\d{3}\.jpg$/.test(fileName) || !demoAssetsRoot) {
      sendFailure(response, 404, 'NOT_FOUND', '未找到示例图片', 'none')
      return true
    }
    try {
      const bytes = await readFile(resolve(demoAssetsRoot, fileName))
      response.writeHead(200, {
        'content-type': 'image/jpeg',
        'content-length': String(bytes.length),
        'cache-control': 'private, max-age=3600',
        'x-content-type-options': 'nosniff',
        'content-security-policy': "default-src 'none'",
      })
      response.end(method === 'HEAD' ? undefined : bytes)
    } catch {
      sendFailure(response, 404, 'NOT_FOUND', '未找到示例图片', 'none')
    }
    return true
  }

  let closed = false
  let routeHandler = null
  let services = null

  if (resolution.configured) {
    const rootDir = resolution.root
    const v2Service = layout === 'v2'
      ? createWorkbenchV2Service({ businessRoot: rootDir, spaceId: env.NO996_SPACE_ID })
      : null
    if (options.ctx && typeof env?.NO996_SPACE_ID === 'string' && env.NO996_SPACE_ID.length > 0) {
      activityReporter = createHostActivityReporter({
        ctx: options.ctx,
        activityDir: businessPaths(rootDir).activity,
        spaceId: env.NO996_SPACE_ID,
      })
    }
    const teamService = createTeamService({
      rootDir,
      principalId: PRINCIPAL_ID,
      workspaceId: WORKSPACE_ID,
      // No getNativeSession / submitTurn / findConversationByNativeSession:
      // those belong to the legacy WorkbenchPort/runtime injection and are not
      // restored here. Snapshot reports native.observed=false and send/confirm
      // return the service's honest 503 without writing a receipt.
    })
    const panelService = createPanelService({ rootDir, principalId: PRINCIPAL_ID })
    const studioService = createStudioService({ rootDir, layout })
    studioBatch = createStudioBatchHandler(options.ctx, { rootDir, studioService })
    studioDelivery = createStudioDeliveryService({ rootDir, studioService, ctx: options.ctx ?? null })
    const deliverableService = createDeliverableService({ rootDir, principalId: PRINCIPAL_ID })
    const stage3Service = createStage3Service({ rootDir })
    const collaborationService = createCollaborationService({ rootDir })
    const systemOverview = () => readSystemOverview({ rootDir })
    routeHandler = createBusinessRouteHandler({
      backend: {
        systemOverview,
        capabilityCatalog: () => ({ status: 200, body: buildCapabilityCatalog(systemOverview()) }),
        panelRoute: (request) =>
          handlePanelRoute({
            method: request.method,
            path: request.path,
            body: request.body ?? {},
            service: panelService,
            studioService,
          }),
        teamRoute: (request) =>
          handleTeamRoute({
            method: request.method,
            path: request.path,
            body: request.body,
            service: teamService,
          }),
        deliverableRoute: (request) =>
          handleDeliverableRoute({
            method: request.method,
            path: request.path,
            body: request.body,
            service: deliverableService,
          }),
        stage3Route: (request) =>
          handleStage3Route({
            method: request.method,
            path: request.path,
            body: request.body,
            service: stage3Service,
          }),
        collaborationRoute: (request) =>
          handleCollaborationRoute({
            method: request.method,
            path: request.path,
            body: request.body,
            service: collaborationService,
          }),
        v2Route: (request) => v2Service
          ? handleV2Route({ ...request, service: v2Service })
          : null,
      },
    })
    services = { teamService, panelService, studioService, deliverableService, stage3Service, collaborationService, v2Service }
  }

  async function handler(request, response, peer) {
    try {
      // 1) Official admission. webserver already applied the Origin/Host fence
      //    and credential verification before passing `peer`; when a carrier
      //    supplies no Peer, ask `connection.admit` itself.
      let admission
      if (peer) {
        admission = { peer }
      } else if (connection && typeof connection.admit === 'function') {
        try {
          admission = connection.admit(request)
        } catch {
          admission = null
        }
      } else {
        admission = null
      }
      if (!admission || typeof admission !== 'object') {
        sendFailure(response, 503, 'STORAGE_UNAVAILABLE', '认证服务暂时不可用', 'reconnect')
        return
      }
      if ('rejection' in admission) {
        const rejected = admission.rejection
        if (rejected === 401) {
          sendFailure(response, 401, 'LOCAL_AUTH_REQUIRED', '缺少有效的本地授权', 'reconnect')
        } else if (rejected === 403) {
          sendFailure(response, 403, 'ORIGIN_DENIED', '请求来源或身份未被接受', 'none')
        } else {
          sendFailure(response, 503, 'STORAGE_UNAVAILABLE', '认证服务暂时不可用', 'reconnect')
        }
        return
      }
      const admittedPeer = admission.peer
      if (!admittedPeer || admittedPeer.principal?.kind !== 'owner' || admittedPeer.signal?.aborted) {
        sendFailure(response, 403, 'ORIGIN_DENIED', '仅已认证的 owner 可以访问业务域服务', 'none')
        return
      }
      if (closed) {
        sendFailure(response, 503, 'RUNTIME_FAILED', '业务域插件已停用', 'reconnect')
        return
      }

      // 2) Same no-query rule as the legacy local transport.
      const rawUrl = request.url
      if (typeof rawUrl !== 'string' || !rawUrl.startsWith('/')) {
        sendFailure(response, 400, 'INVALID_INPUT', '请求地址无效', 'review')
        return
      }
      let url
      try {
        url = new URL(rawUrl, 'http://dsh.invalid')
      } catch {
        sendFailure(response, 400, 'INVALID_INPUT', '请求地址无效', 'review')
        return
      }
      if (url.search !== '') {
        sendFailure(response, 400, 'INVALID_INPUT', '本地接口不接受查询参数', 'review')
        return
      }
      if (!resolution.configured || routeHandler === null) {
        sendFailure(
          response,
          503,
          'STORAGE_UNAVAILABLE',
          rootFailureMessage(resolution.code),
          'setup',
        )
        return
      }

      // 3) Reuse the existing domain router/handlers: bounded 64 KiB JSON,
      //    strict schema validation, CAS/idempotency and shared error bodies.
      const method = String(request.method ?? '').toUpperCase()
      if (await serveDemoAsset(request, response, url, method)) return
      const deliverySuffix = url.pathname.startsWith(`${STUDIO_DELIVERY_API}/`)
        ? url.pathname.slice(`${STUDIO_DELIVERY_API}/`.length)
        : null
      const isDeliveryRoute = deliverySuffix !== null &&
        Object.values(STUDIO_DELIVERY_ACTIONS).includes(deliverySuffix)
      const dispatch = isDeliveryRoute
        ? createBusinessRouteHandler({ backend: {
          deliveryRoute: action => studioDelivery.handle(
            action, AbortSignal.any([lifetime.signal, admittedPeer.signal]),
          ),
        } })
        : url.pathname === `${API_PREFIX}/panels/studio/skill`
        ? createBusinessRouteHandler({ backend: {
          panelRoute: action => checkStudioSkill(options.ctx, action, AbortSignal.any([lifetime.signal, admittedPeer.signal])),
        } }) : studioBatch && STUDIO_BATCH_ROUTES.includes(url.pathname)
        ? createBusinessRouteHandler({ backend: {
          stage3Route: action => studioBatch(action, AbortSignal.any([lifetime.signal, admittedPeer.signal])),
        } }) : routeHandler
      const handled = await dispatch({
        req: request,
        res: response,
        method,
        path: url.pathname,
        scope: { workspaceId: WORKSPACE_ID, principalId: PRINCIPAL_ID },
      })
      if (!handled && !response.writableEnded) {
        sendFailure(response, 404, 'NOT_FOUND', '未找到对应的业务域接口', 'none')
      }
    } catch {
      // Never echo request bodies, credentials, paths or stack traces.
      try {
        console.error('[workbench-business] request failure')
      } catch {
        // ignore logger failure
      }
      if (!response.headersSent && !response.writableEnded) {
        sendFailure(response, 500, 'INTERNAL_ERROR', '业务域服务处理请求失败，请稍后重试', 'review')
      } else if (!response.writableEnded) {
        response.end()
      }
    }
  }

  function close() {
    if (closed) return
    closed = true
    lifetime.abort()
    try { studioDelivery?.dispose() } catch { /* already closed */ }
    try { services?.v2Service?.close() } catch { /* already closed */ }
    try { activityReporter?.close() } catch { /* already closed */ }
    activityReporter = null
    studioDelivery = null
    routeHandler = null
    services = null
  }

  return {
    resolution: { ...resolution, layout },
    handler,
    close,
    watchDelivery: () => studioDelivery?.watch?.() ?? (() => {}),
    get closed() {
      return closed
    },
  }
}

/**
 * Register the plugin routes inside one managed effect so partial registration
 * failure or plugin unload removes every route and releases service references.
 */
export function install(ctx, config = {}, env = process.env, platform = process.platform) {
  const runtime = createBusinessRuntime({ config, env, platform, connection: ctx.connection, ctx })
  ctx.effect(() => {
    const disposers = []
    try {
      const skills = ctx.get?.('skills')
      if (skills && typeof __STUDIO_SKILL_ASSETS__ !== 'undefined') {
        for (const definition of __STUDIO_SKILL_ASSETS__) disposers.push(skills.register(definition))
      }
      disposers.push(runtime.watchDelivery())
      for (const registration of ROUTE_REGISTRATIONS) {
        const dispose = ctx.webServer.register({
          kind: registration.kind,
          path: registration.path,
          auth: 'required',
          handler: (request, response, peer) => runtime.handler(request, response, peer),
        })
        if (typeof dispose === 'function') disposers.push(dispose)
      }
    } catch (error) {
      for (const dispose of disposers.reverse()) {
        try {
          dispose()
        } catch {
          // best-effort rollback only
        }
      }
      runtime.close()
      throw error
    }
    return () => {
      for (const dispose of disposers.reverse()) {
        try {
          dispose()
        } catch {
          // best-effort route cleanup only
        }
      }
      runtime.close()
    }
  }, 'workbench-business: authenticated /local/v1 domain routes')
  return runtime
}

export function apply(ctx, config = {}) {
  install(ctx, config, process.env, process.platform)
}
