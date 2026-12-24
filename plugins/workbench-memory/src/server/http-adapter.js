/**
 * HTTP adapter for `/api/workbench-memory`.
 *
 * Admission stays official: the web server applies the Cookie/credential and
 * Origin/Host fence first, and this handler additionally requires a live
 * `owner` Peer (falling back to `connection.admit` when the carrier provides
 * no Peer). Brain/engine routes are forwarded verbatim to the existing
 * `handleBrainRoute` / `handleMemoryRoute`; `/auto/*` goes through the
 * automation dispatcher. Every error is serialized without echoing request
 * bodies, credentials or stack traces.
 */
import { handleBrainRoute } from '../../../../server/brain/index.ts'
import { handleMemoryRoute } from '../../../../server/memory-engine/index.ts'
import { ROOT_ERROR_TEXT } from './contract.js'
import { parseJsonBody, routeOf, sendError, sendJson } from './http.js'

export function createMemoryHttpHandler({
  connection,
  readOnly = false,
  getMeta,
  handleConfig,
  beginRequest,
  handleAuto,
}) {
  return async function handler(request, response, peer) {
    try {
      // 1) Official admission: webserver already applied Origin/Host + cookie
      //    fence; when a carrier passes no Peer, ask `connection.admit` itself.
      const admission = peer ? { peer } : connection.admit(request)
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
      const route = routeOf(url.pathname)
      const method = String(request.method ?? 'GET').toUpperCase()

      if (route.kind === 'api-root') {
        if (method !== 'GET') {
          sendJson(response, 405, { error: { code: 'METHOD_NOT_ALLOWED', message: '请使用 GET /meta', action: 'none' } }, { allow: 'GET' })
          return
        }
        sendJson(response, 200, getMeta())
        return
      }
      if (route.kind === 'meta') {
        if (method !== 'GET') {
          sendJson(response, 405, { error: { code: 'METHOD_NOT_ALLOWED', message: '请使用 GET', action: 'none' } }, { allow: 'GET' })
          return
        }
        sendJson(response, 200, getMeta())
        return
      }
      if (route.kind === 'config' && method !== 'POST') {
        sendJson(response, 405, { error: { code: 'METHOD_NOT_ALLOWED', message: '请使用 POST /config', action: 'none' } }, { allow: 'POST' })
        return
      }
      if (route.kind === 'unknown') {
        sendError(response, 404, 'NOT_FOUND', '接口不存在')
        return
      }
      if (readOnly && method !== 'GET' && !(route.kind === 'engine' && route.sub === 'engine/traces')) {
        sendError(response, 403, 'READ_ONLY', '当前插件配置为只读模式')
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

      if (route.kind === 'config') {
        await handleConfig(request, response, body)
        return
      }

      const lease = await beginRequest()
      if (!lease) {
        sendError(response, 503, 'PLUGIN_DISPOSED', '记忆插件已停止。', 'none')
        return
      }
      try {
        const { runtime } = lease
        const { resolution, brain, engine, auto } = runtime
        if (!resolution.configured || !brain || !engine) {
          sendError(
            response,
            503,
            resolution.code ?? 'DATA_ROOT_UNCONFIGURED',
            ROOT_ERROR_TEXT[resolution.code] ?? '记忆数据根未连接：请配置数据根绝对路径或由 Host 注入环境变量。',
            'setup',
          )
          return
        }
        // Demo-example seeding (explicit env opt-in only) must complete before
        // the first snapshot/overview read; failures never block the panel.
        if (typeof runtime.ensureDemoProposals === 'function') {
          try {
            await runtime.ensureDemoProposals()
          } catch {
            // Demo seeding is best-effort display data, not a data gate.
          }
        }
        let result = null
        if (route.kind === 'auto') {
          if (!auto) {
            sendError(response, 503, 'AUTO_UNAVAILABLE', '自动记忆服务尚未就绪', 'retry')
            return
          }
          result = await handleAuto(method, route.rest, body, url, runtime)
        } else if (route.kind === 'brain') {
          result = await handleBrainRoute({ method, path: `/brain/${route.rest}`, body, service: brain })
        } else if (route.kind === 'engine') {
          result = await handleMemoryRoute({ method, path: `/memory/${route.rest}`, body, service: engine })
        }
        if (result === null) {
          sendError(response, 404, 'NOT_FOUND', '接口不存在或方法不受支持')
          return
        }
        sendJson(response, result.status, result.body)
      } finally {
        lease.end()
      }
    } catch (error) {
      // Never echo request bodies, credentials or stack traces to the client.
      if (!response.headersSent && !response.writableEnded) {
        sendError(response, 500, 'INTERNAL_ERROR', '记忆插件处理请求失败，请稍后重试', 'wait')
      } else if (!response.writableEnded) {
        response.end()
      }
    }
  }
}
