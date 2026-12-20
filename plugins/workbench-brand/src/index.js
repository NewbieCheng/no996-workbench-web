/**
 * Host half of @no996/workbench-brand.
 *
 * Owns one read-only, owner-authenticated route that tells the in-space Web
 * client where the loopback control page lives. It exposes no token, reads no
 * files, accepts no query and is removed together with the plugin effect.
 */

/** Stable Host plugin name. */
export const name = 'no996-workbench-brand'

export const inject = ['webServer', 'connection']

export const SPACE_CONTEXT_PATH = '/local/v1/space/context'

function json(response, status, body) {
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  })
  response.end(JSON.stringify(body))
}

function failure(response, status, code, message) {
  json(response, status, { ok: false, error: { code, message } })
}

function controlOriginFromEnv(env) {
  const raw = env.NO996_CONTROL_ORIGIN
  if (typeof raw !== 'string' || raw.length === 0 || raw.length > 200) return null
  try {
    const parsed = new URL(raw)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null
    if (parsed.username !== '' || parsed.password !== '' || parsed.search !== '' || parsed.hash !== '') return null
    if (parsed.pathname !== '/') return null
    return parsed.origin
  } catch {
    return null
  }
}

/** Build the host route handler; exported for isolated tests. */
export function createSpaceContextHandler(options = {}) {
  const env = options.env ?? process.env
  const connection = options.connection ?? null
  return function spaceContextHandler(request, response, peer) {
    try {
      let admission
      if (peer) admission = { peer }
      else if (connection && typeof connection.admit === 'function') {
        try { admission = connection.admit(request) } catch { admission = null }
      } else admission = null
      if (!admission || typeof admission !== 'object') {
        failure(response, 503, 'AUTH_UNAVAILABLE', '认证服务暂时不可用')
        return
      }
      if ('rejection' in admission) {
        failure(response, admission.rejection === 401 ? 401 : admission.rejection === 403 ? 403 : 503, 'ACCESS_DENIED', '仅已认证的当前空间所有者可读取空间上下文')
        return
      }
      const admittedPeer = admission.peer
      if (!admittedPeer || admittedPeer.principal?.kind !== 'owner' || admittedPeer.signal?.aborted) {
        failure(response, 403, 'ORIGIN_DENIED', '仅已认证的当前空间所有者可读取空间上下文')
        return
      }
      const method = String(request.method ?? '').toUpperCase()
      if (method !== 'GET') {
        failure(response, 405, 'METHOD_NOT_ALLOWED', '空间上下文仅支持 GET')
        return
      }
      const rawUrl = request.url
      if (typeof rawUrl !== 'string' || !rawUrl.startsWith('/')) {
        failure(response, 400, 'INVALID_INPUT', '请求地址无效')
        return
      }
      let url
      try { url = new URL(rawUrl, 'http://dsh.invalid') } catch {
        failure(response, 400, 'INVALID_INPUT', '请求地址无效')
        return
      }
      if (url.search !== '' || url.pathname !== SPACE_CONTEXT_PATH) {
        failure(response, 404, 'NOT_FOUND', '未找到空间上下文')
        return
      }
      const controlOrigin = controlOriginFromEnv(env)
      const spaceId = typeof env.NO996_SPACE_ID === 'string' && env.NO996_SPACE_ID.length > 0 ? env.NO996_SPACE_ID : null
      if (!controlOrigin || !spaceId) {
        failure(response, 503, 'SPACE_CONTEXT_UNAVAILABLE', '当前空间尚未接入控制面，可回到控制页手动切换')
        return
      }
      const rawLabel = typeof env.NO996_SPACE_LABEL === 'string' ? env.NO996_SPACE_LABEL.trim() : ''
      json(response, 200, {
        ok: true,
        spaceId,
        label: rawLabel.length > 0 ? rawLabel.slice(0, 60) : spaceId,
        controlOrigin,
      })
    } catch {
      failure(response, 500, 'INTERNAL_ERROR', '读取空间上下文失败')
    }
  }
}

/** Register the route inside one managed effect so plugin unload removes it. */
export function apply(ctx, config = {}, env = process.env) {
  const handler = createSpaceContextHandler({ env, connection: ctx.connection })
  ctx.effect(() => {
    const dispose = ctx.webServer.register({
      kind: 'exact',
      path: SPACE_CONTEXT_PATH,
      auth: 'required',
      handler: (request, response, peer) => handler(request, response, peer),
    })
    return () => { if (typeof dispose === 'function') dispose() }
  })
}
