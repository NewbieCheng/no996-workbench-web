/**
 * Small, transport-only HTTP helpers for the memory Host plugin: JSON response
 * framing, bounded request-body parsing and prefix route classification.
 *
 * Keeping these separate makes the 64 KiB limit, `no-store`/`nosniff` headers
 * and route matching directly testable without starting a Host.
 */
import { API_PREFIX } from './contract.js'

export const MAX_BODY_BYTES = 64 * 1024

export function jsonHeaders() {
  return {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  }
}

export function sendJson(response, status, body, extraHeaders) {
  if (response.writableEnded) return
  response.writeHead(status, { ...jsonHeaders(), ...(extraHeaders ?? {}) })
  response.end(JSON.stringify(body))
}

export function sendError(response, status, code, message, action = 'none') {
  sendJson(response, status, { error: { code, message, action } })
}

export function readBody(request) {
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

export async function parseJsonBody(request) {
  const raw = await readBody(request)
  if (raw.length === 0) return { ok: true, body: undefined }
  try {
    return { ok: true, body: JSON.parse(raw.toString('utf8')) }
  } catch {
    return { ok: false }
  }
}

/**
 * Classify a normalized request pathname under `/api/workbench-memory`.
 * `kind` is one of `api-root`, `meta`, `config`, `brain`, `engine`, `auto` or
 * `unknown`; `rest` is the segment after the namespace prefix. Pure.
 */
export function routeOf(pathname) {
  const path = typeof pathname === 'string' ? pathname : ''
  if (path === API_PREFIX || path === `${API_PREFIX}/`) return { kind: 'api-root', sub: '', rest: '' }
  if (path === `${API_PREFIX}/meta`) return { kind: 'meta', sub: 'meta', rest: '' }
  if (path === `${API_PREFIX}/config`) return { kind: 'config', sub: 'config', rest: '' }
  if (!path.startsWith(`${API_PREFIX}/`)) return { kind: 'unknown', sub: '', rest: '' }
  const sub = path.slice(API_PREFIX.length + 1)
  if (sub.startsWith('brain/')) return { kind: 'brain', sub, rest: sub.slice('brain/'.length) }
  if (sub.startsWith('engine/')) return { kind: 'engine', sub, rest: sub.slice('engine/'.length) }
  if (sub.startsWith('auto/')) return { kind: 'auto', sub, rest: sub.slice('auto/'.length) }
  return { kind: 'unknown', sub, rest: '' }
}
