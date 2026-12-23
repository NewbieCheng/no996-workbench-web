/**
 * No996 Workbench Knowledge — HTTP route plumbing and document read/write routes.
 *
 * Every route sits behind the same admission gate as before: the official
 * `webServer` registration keeps `auth: 'required'` (Cookie/credential and
 * same-origin Host/Origin fence) and the plugin additionally requires an
 * authenticated, non-aborted `owner` peer. Path parsing, JSON body reading,
 * `/changes` query parsing and the active-library CRUD/search/project/inbox
 * switch live here so the controller only orchestrates state. The guarded
 * `GET raw` image route stays in `src/host.js` beside the plugin entry.
 */
import { API_PREFIX, MAX_WAIT_MS } from './config.js'
import { readBody, sendError, sendJson } from './errors.js'
import { isPlainObject } from './util.js'

/**
 * Admission gate shared by every `/api/workbench-knowledge` route.
 * `peer` is only supplied by in-process harnesses; real requests go through
 * `admit(request)` (the official `connection.admit`). A rejection number maps
 * to 401 UNAUTHENTICATED (default) or FORBIDDEN; an admitted but non-owner or
 * aborted principal is always 403 FORBIDDEN.
 */
export async function authorizePeer({ admit, peer, request }) {
  let admission
  if (peer) admission = { peer }
  else {
    try { admission = await admit(request) } catch { admission = { rejection: 401 } }
  }
  if (!admission || 'rejection' in admission) {
    const status = typeof admission?.rejection === 'number' ? admission.rejection : 401
    return {
      ok: false,
      status,
      code: status === 401 ? 'UNAUTHENTICATED' : 'FORBIDDEN',
      message: '未授权的请求',
    }
  }
  const admitted = admission.peer
  if (!admitted || admitted.principal?.kind !== 'owner' || admitted.signal?.aborted) {
    return { ok: false, status: 403, code: 'FORBIDDEN', message: '仅已认证的 owner 可以访问知识库' }
  }
  return { ok: true }
}

/** Map a request pathname to the API sub-path, or null when outside the prefix. */
export function parseApiPath(pathname) {
  if (pathname.startsWith(`${API_PREFIX}/`)) return pathname.slice(API_PREFIX.length + 1)
  if (pathname === API_PREFIX) return ''
  return null
}

/**
 * Read a JSON object body with the original envelope: empty body → `{}`,
 * oversized body → 413 BODY_TOO_LARGE, unreadable body → 400 INVALID_INPUT,
 * non-object/malformed JSON → 400 INVALID_INPUT.
 */
export async function readJsonRequestBody(request) {
  let raw
  try {
    raw = await readBody(request)
  } catch (error) {
    if (error?.code === 'BODY_TOO_LARGE') return { ok: false, status: 413, code: 'BODY_TOO_LARGE', message: '请求体超过上限' }
    return { ok: false, status: 400, code: 'INVALID_INPUT', message: '无法读取请求体' }
  }
  if (raw.length === 0) return { ok: true, body: {} }
  try {
    const parsed = JSON.parse(raw.toString('utf8'))
    if (!isPlainObject(parsed)) throw new Error('not object')
    return { ok: true, body: parsed }
  } catch {
    return { ok: false, status: 400, code: 'INVALID_INPUT', message: '请求体必须是合法 JSON 对象' }
  }
}

/** Parse `/changes?since=&wait=&all=|history=` with the documented 0–25000ms wait clamp. */
export function parseChangesQuery(searchParams) {
  const rawSince = searchParams.get('since')
  const since = rawSince === null || rawSince === '' ? 0 : Number(rawSince)
  const rawWait = Number(searchParams.get('wait') || 0)
  const wait = Number.isFinite(rawWait) ? Math.min(Math.max(Math.floor(rawWait), 0), MAX_WAIT_MS) : 0
  const all = searchParams.get('all') === '1' || searchParams.get('history') === '1'
  return { since, wait, all }
}

/** `/changes` snapshot when no library is bound (same shape the library would return). */
export function unconfiguredChanges(since, all) {
  const reset = all ? false : (typeof since !== 'number' || !Number.isFinite(since) || since < 0 || since > 0)
  return { revision: 0, libraryId: null, reset, changes: [], lastScanAt: null, initialized: false, missingRoot: false, watcher: 'off', lastChangeAt: null }
}

/**
 * Dispatch `GET/POST <method> <sub>` against the active library. Returns after
 * writing the response (including 404 for unknown routes/methods); any thrown
 * error is mapped by `sendRouteError` in the controller handler. The guarded
 * `GET raw` image route is dispatched by the plugin entry (`src/host.js`), which
 * owns that security-sensitive handler and delegates the remaining routes here.
 */
export async function handleLibraryRoute({ method, sub, body = {}, url, request, response, library }) {
  switch (`${method} ${sub}`) {
    case 'GET tree': sendJson(response, 200, await library.tree()); return
    case 'GET skills': sendJson(response, 200, { skills: await library.skills(), revision: library.state.revision, lastScanAt: library.lastScanAt }); return
    case 'GET projects': sendJson(response, 200, { projects: await library.listProjects(), revision: library.state.revision }); return
    case 'POST document/read': sendJson(response, 200, await library.readDocument(body.rel)); return
    case 'POST document/save': sendJson(response, 200, await library.saveDocument(body.rel, body.content, body.expectedHash)); return
    case 'POST document/create': sendJson(response, 200, await library.createDocument(body)); return
    case 'POST document/move': sendJson(response, 200, await library.moveDocument(body)); return
    case 'POST folder/create': sendJson(response, 200, await library.createFolder(body)); return
    case 'GET persona/catalog': sendJson(response, 200, await library.personaCatalog()); return
    case 'POST persona/templates/init': sendJson(response, 200, await library.ensurePersonaTemplates()); return
    case 'POST document/delete': {
      if (body.confirm !== true) { sendError(response, 400, 'CONFIRM_REQUIRED', '删除需要明确确认'); return }
      sendJson(response, 200, await library.deleteDocument(body)); return
    }
    case 'POST search': sendJson(response, 200, { results: await library.search(body) }); return
    case 'POST project/create': sendJson(response, 200, await library.createProject(body)); return
    case 'POST delivery/set': sendJson(response, 200, await library.setDelivery(body)); return
    case 'POST sync': await library.reconcile('manual'); sendJson(response, 200, { revision: library.state.revision, lastScanAt: library.lastScanAt }); return
    case 'POST inbox/offer': sendJson(response, 200, await library.offerInbox(body)); return
    default: sendError(response, 404, 'NOT_FOUND', '接口不存在或方法不受支持'); return
  }
}
