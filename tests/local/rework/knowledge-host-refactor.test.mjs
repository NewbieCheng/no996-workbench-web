/**
 * F2 knowledge Host refactor contract (source-level).
 *
 * Covers the extracted pure modules under `plugins/workbench-knowledge/src/server/`
 * (config, error mapping, root/path policy, registry, route plumbing, bridge
 * validation) and exercises the refactored source entry `src/host.js` through
 * real loopback HTTP requests: official `apply` route registration + admission
 * gate, document CRUD/CAS/search/raw-image routes, error envelopes, registry
 * and session selection. No built `lib/host.js`, real Host, real user data or
 * model is involved; every test uses an OS-temp directory and synthetic files.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { Readable } from 'node:stream'
import { fileURLToPath } from 'node:url'
import * as sourceHost from '../../../plugins/workbench-knowledge/src/host.js'
import {
  API_PREFIX,
  BRIDGE_SERVICE,
  PROJECT_SUBDIRS,
  TOP_DIRS,
} from '../../../plugins/workbench-knowledge/src/server/config.js'
import * as configModule from '../../../plugins/workbench-knowledge/src/server/config.js'
import {
  KnowledgeError,
  rootMessage,
  sendJson,
  sendRouteError,
} from '../../../plugins/workbench-knowledge/src/server/errors.js'
import {
  authorizePeer,
  parseApiPath,
  parseChangesQuery,
  readJsonRequestBody,
  unconfiguredChanges,
  handleLibraryRoute,
} from '../../../plugins/workbench-knowledge/src/server/routes.js'
import {
  normalizeRegistry,
  ensureRecordForRoot,
  loadRegistryFile,
  makeRecordFor,
  persistRegistryFile,
} from '../../../plugins/workbench-knowledge/src/server/registry.js'
import {
  normalizeSubdirRequests,
  resolveConfiguredRoot,
  safeName,
  safeRel,
  settingsDir,
  validateRoot,
} from '../../../plugins/workbench-knowledge/src/server/root-policy.js'
import { libraryIdFor, parseFrontmatter } from '../../../plugins/workbench-knowledge/src/server/util.js'
import {
  parseBridgeScope,
  validateBridgeCollectionInput,
} from '../../../plugins/workbench-knowledge/src/server/bridge.js'
import { makeContext, disposeState, setEnv } from '../workbench-knowledge/helpers.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const readSource = (relative) => readFile(resolve(repoRoot, relative), 'utf8')

const SIGNAL = new AbortController().signal
const ownerPeer = { principal: { kind: 'owner' }, signal: SIGNAL }
const guestPeer = { principal: { kind: 'guest' }, signal: SIGNAL }
const abortedPeer = { principal: { kind: 'owner' }, signal: AbortSignal.abort() }

const KNOWLEDGE_ENV_OVERRIDES = {
  WORKBENCH_KNOWLEDGE_DATA_ROOT: null,
  NO996_WORKBENCH_DATA_ROOT: null,
  WORKBENCH_DATA_ROOT: null,
  DSH_HOME: null,
  NO996_KNOWLEDGE_POLL_MS: null,
}

async function makeTemp(t, prefix = 'no996-kb-refactor-') {
  const dir = await mkdtemp(join(tmpdir(), prefix))
  t.after(() => rm(dir, { recursive: true, force: true, maxRetries: 8, retryDelay: 60 }))
  return dir
}

function pickPeer(request) {
  const mode = request.headers['x-test-peer']
  if (mode === 'guest') return guestPeer
  if (mode === 'aborted') return abortedPeer
  if (mode === 'none') return undefined
  return ownerPeer
}

/** Minimal loopback harness around an arbitrary knowledge Host handler. */
async function startHttp(t, handler, { peer = pickPeer } = {}) {
  const server = createServer((req, res) => {
    Promise.resolve(handler(req, res, peer(req))).catch(() => {
      if (!res.headersSent) {
        res.writeHead(500, { 'content-type': 'application/json' })
        res.end('{"error":{"code":"HARNESS_HANDLER_THREW"}}')
      } else if (!res.writableEnded) res.end()
    })
  })
  await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen))
  const origin = `http://127.0.0.1:${server.address().port}`
  t.after(async () => {
    server.closeAllConnections?.()
    await new Promise((resolveClose) => server.close(() => resolveClose()))
  })
  const request = async (sub, { method = 'GET', body, rawBody, headers = {} } = {}) => {
    const url = sub.startsWith('/api/') ? origin + sub : origin + API_PREFIX + sub
    const finalHeaders = { origin, ...headers }
    let payload
    if (rawBody !== undefined) {
      payload = rawBody
      if (!finalHeaders['content-type']) finalHeaders['content-type'] = 'application/json'
    } else if (body !== undefined) {
      payload = JSON.stringify(body)
      finalHeaders['content-type'] = 'application/json'
    }
    const res = await fetch(url, { method, headers: finalHeaders, body: payload })
    const buf = Buffer.from(await res.arrayBuffer())
    const text = buf.toString('utf8')
    let json = null
    try { json = text ? JSON.parse(text) : null } catch { json = null }
    return { status: res.status, text, json, headers: res.headers }
  }
  return {
    origin,
    request,
    get: (sub, opts) => request(sub, opts),
    post: (sub, body, opts) => request(sub, { method: 'POST', body: body ?? {}, ...opts }),
  }
}

/** Mount the refactored source through `createKnowledgeServer({ watch: false })`. */
async function startSourceInstance(t) {
  const temp = await makeTemp(t)
  const root = join(temp, 'library')
  const env = { NO996_KNOWLEDGE_SETTINGS_DIR: join(temp, 'settings') }
  const instance = sourceHost.createKnowledgeServer({ config: { dataRoot: root }, env, watch: false })
  t.after(() => instance.close())
  await instance.ready
  const http = await startHttp(t, instance.handler, { peer: () => ownerPeer })
  return { temp, root, env, instance, ...http }
}

function jsonErrorKeys(response) {
  assert.deepEqual(Object.keys(response.json), ['error'])
  return Object.keys(response.json.error).sort()
}

/* ------------------------------ module boundaries ------------------------ */

test('host.js is a thin composition entry over src/server/ modules', async () => {
  const hostSource = await readSource('plugins/workbench-knowledge/src/host.js')
  assert.ok(hostSource.split('\n').length < 500, 'host entry stays small')
  assert.ok(!hostSource.includes('createServer('), 'host entry does not implement HTTP routing')
  assert.ok(hostSource.includes("from './server/controller.js'"))
  assert.ok(/export function apply\(/.test(hostSource))
  assert.ok(/export function createKnowledgeServer\(/.test(hostSource))
  // The guarded raw-image route stays beside the entry (existing source
  // contract); document CRUD routes live in server/routes.js instead.
  assert.ok(hostSource.includes("case 'GET raw'"), 'raw image guard dispatched from the entry')
  assert.ok(hostSource.includes('IMAGE_MIME') && hostSource.includes('looksLikeImage'), 'raw image mime + magic-byte guard in entry')
  assert.ok(hostSource.includes('MAX_IMAGE_BYTES'), 'raw image size cap in entry')
  assert.ok(hostSource.includes('x-content-type-options') && hostSource.includes("cache-control': 'private"), 'raw image safe headers in entry')
  assert.ok(!hostSource.includes("case 'POST document/save'"), 'document CRUD routes are not implemented in the entry')

  for (const name of ['config.js', 'errors.js', 'util.js', 'root-policy.js', 'library.js', 'bridge.js', 'inspect.js', 'registry.js', 'routes.js', 'controller.js']) {
    const source = await readSource(`plugins/workbench-knowledge/src/server/${name}`)
    assert.ok(source.trim().length > 0, `${name} exists and is non-empty`)
  }
  const configSource = await readSource('plugins/workbench-knowledge/src/server/config.js')
  assert.ok(!/^import\s/m.test(configSource), 'config.js is pure constants with no imports')
  const errorsSource = await readSource('plugins/workbench-knowledge/src/server/errors.js')
  assert.ok(/export function sendRouteError\(/.test(errorsSource))
  const routesSource = await readSource('plugins/workbench-knowledge/src/server/routes.js')
  assert.ok(/export async function handleLibraryRoute\(/.test(routesSource))
  assert.ok(routesSource.includes("case 'POST document/save'"), 'document save route lives in routes.js')
  assert.ok(routesSource.includes("case 'POST document/delete'"), 'document delete route lives in routes.js')
  const registrySource = await readSource('plugins/workbench-knowledge/src/server/registry.js')
  assert.ok(/export function normalizeRegistry\(/.test(registrySource))
  assert.ok(/export async function loadRegistryFile\(/.test(registrySource))
  assert.ok(/export async function persistRegistryFile\(/.test(registrySource))
  const rootPolicySource = await readSource('plugins/workbench-knowledge/src/server/root-policy.js')
  assert.ok(/export function validateRoot\(/.test(rootPolicySource))
  assert.ok(/export function safeRel\(/.test(rootPolicySource))

  // The legacy duplicate controller was dead code; only the v2 controller ships.
  const controllerSource = await readSource('plugins/workbench-knowledge/src/server/controller.js')
  assert.ok(!controllerSource.includes('createKnowledgeControllerLegacy'))
})

test('public host export surface keeps the official plugin contract', () => {
  assert.equal(sourceHost.name, 'no996-workbench-knowledge')
  assert.equal(sourceHost.PLUGIN_ID, 'no996-workbench-knowledge')
  assert.equal(sourceHost.PLUGIN_VERSION, '0.4.0')
  assert.deepEqual(sourceHost.inject, ['webServer', 'connection'])
  assert.equal(sourceHost.API_PREFIX, '/api/workbench-knowledge')
  assert.equal(sourceHost.SETTINGS_DIR_ENV, 'NO996_KNOWLEDGE_SETTINGS_DIR')
  assert.equal(sourceHost.BRIDGE_SERVICE, 'no996KnowledgeV1')
  assert.equal(sourceHost.KNOWLEDGE_BRIDGE_SERVICE, sourceHost.BRIDGE_SERVICE)
  assert.equal(sourceHost.BRIDGE_CONTRACT_VERSION, 1)
  assert.equal(sourceHost.DATA_ROOT_ENV, 'WORKBENCH_KNOWLEDGE_DATA_ROOT')
  assert.equal(typeof sourceHost.apply, 'function')
  assert.equal(typeof sourceHost.createKnowledgeServer, 'function')
  assert.equal(typeof sourceHost.createKnowledgeBridge, 'function')
  assert.equal(typeof sourceHost.KnowledgeLibrary, 'function')
  assert.equal(sourceHost.Library, sourceHost.KnowledgeLibrary)
  for (const helper of ['validateRoot', 'resolveConfiguredRoot', 'safeRel', 'safeName', 'settingsDir', 'isWithin', 'parseFrontmatter']) {
    assert.equal(typeof sourceHost[helper], 'function', `${helper} remains exported`)
  }
  for (const name of [
    'PLUGIN_ID', 'PLUGIN_VERSION', 'API_PREFIX', 'DATA_ROOT_ENV', 'WORKBENCH_DATA_ENV', 'FALLBACK_WORKBENCH_DATA_ENV',
    'SETTINGS_DIR_ENV', 'LIBRARY_DIRNAME', 'META_DIR', 'SKILLS_DIR', 'ARCHIVE_DIR', 'LOCK_FILE', 'STATE_FILE',
    'MAX_CHANGES', 'MAX_DRAFTS', 'BRIDGE_SERVICE', 'BRIDGE_CONTRACT_VERSION', 'KNOWLEDGE_BRIDGE_SERVICE',
    'KNOWLEDGE_BRIDGE_VERSION', 'KNOWLEDGE_DOC_ID_PREFIX', 'KNOWLEDGE_INBOX_PREFIX', 'KNOWLEDGE_COLLECTION_DIR',
    'KNOWLEDGE_COLLECTION_DEDUPE_PREFIX', 'BRIDGE_DEFAULT_LIMIT', 'BRIDGE_MAX_LIMIT', 'BRIDGE_MAX_QUERY_CHARS',
    'BRIDGE_MAX_TURN_KEY', 'BRIDGE_MAX_SESSION_ID', 'BRIDGE_MAX_COLLECTION_TITLE', 'BRIDGE_MAX_COLLECTION_CONTENT',
    'BRIDGE_MAX_COLLECTION_SOURCES', 'TOP_DIRS', 'PROJECT_SUBDIRS',
  ]) {
    assert.ok(name in sourceHost, `${name} remains exported`)
  }
  assert.equal(TOP_DIRS.length, 11)
  assert.deepEqual(TOP_DIRS.map((entry) => entry.name), [
    '00-总控台', '01-关于我', '02-用户与客户', '03-收集箱', '04-业务项目', '05-学习与情报',
    '06-知识与方法论', '07-内容资产', '08-AI工具与工作流', '09-复盘与成长', '10-历史归档',
  ])
  assert.deepEqual(PROJECT_SUBDIRS, ['00-项目说明', '01-目标与计划', '02-项目资料', '03-执行与进度', '04-会议与决策', '05-成果与交付', '06-数据与反馈', '07-项目复盘'])
})

/* ------------------------------ pure logic ------------------------------- */

test('root validation and safe relative paths keep their safety boundaries', async (t) => {
  const temp = await makeTemp(t)
  const env = { DSH_HOME: join(temp, 'dsh-home') }
  const safe = join(temp, '超级AI助理')
  assert.deepEqual(validateRoot(safe, env), { ok: true, root: resolve(safe) })
  assert.deepEqual(validateRoot(`"${safe}"`, env), { ok: true, root: resolve(safe) })
  const rejects = [
    [undefined, 'DATA_ROOT_REQUIRED'],
    ['   ', 'DATA_ROOT_REQUIRED'],
    ['relative/path', 'DATA_ROOT_NOT_ABSOLUTE'],
    [env.DSH_HOME, 'DATA_ROOT_UNSAFE'],
    [join(temp, 'MyBrain', 'memory'), 'DATA_ROOT_CONFLICT_MEMORY'],
    [join(temp, 'workbench', 'memory-engine'), 'DATA_ROOT_CONFLICT_MEMORY'],
    [join(temp, '.no996'), 'DATA_ROOT_CONFLICT_MEMORY'],
  ]
  for (const [raw, code] of rejects) {
    assert.equal(validateRoot(raw, env).code, code, `validateRoot(${JSON.stringify(raw)})`)
  }
  const nested = join(temp, 'data')
  await mkdir(join(nested, '超级AI助理', 'MyBrain'), { recursive: true })
  assert.equal(validateRoot(join(nested, '超级AI助理'), env).code, 'DATA_ROOT_CONFLICT_MEMORY')

  // Root precedence: config > explicit env > persisted settings > workbench suggestion.
  const cfg = join(temp, 'cfg')
  const envRoot = join(temp, 'env-root')
  const wbRoot = join(temp, 'wb-root')
  const settingsRoot = join(temp, 'settings-root')
  assert.equal(resolveConfiguredRoot({ dataRoot: cfg }, { ...env, WORKBENCH_KNOWLEDGE_DATA_ROOT: envRoot }, { dataRoot: settingsRoot }).source, 'config')
  assert.equal(resolveConfiguredRoot({}, { ...env, WORKBENCH_KNOWLEDGE_DATA_ROOT: envRoot, NO996_WORKBENCH_DATA_ROOT: wbRoot }, { dataRoot: settingsRoot }).source, `env:${sourceHost.DATA_ROOT_ENV}`)
  assert.equal(resolveConfiguredRoot({}, env, { dataRoot: settingsRoot }).source, 'settings')
  const suggested = resolveConfiguredRoot({}, { ...env, NO996_WORKBENCH_DATA_ROOT: wbRoot }, {})
  assert.equal(suggested.source, 'workbench')
  assert.equal(suggested.root, resolve(join(wbRoot, '超级AI助理')))
  assert.equal(sourceHost.resolveConfiguredRoot({}, env, {}).code, 'DATA_ROOT_UNCONFIGURED')

  assert.equal(settingsDir({ NO996_KNOWLEDGE_SETTINGS_DIR: join(temp, 'explicit'), DSH_HOME: env.DSH_HOME }), resolve(join(temp, 'explicit')))
  assert.equal(settingsDir({ NO996_KNOWLEDGE_SETTINGS_DIR: 'relative', DSH_HOME: env.DSH_HOME }), resolve(join(env.DSH_HOME, 'plugin-data')))

  assert.equal(safeRel('00-总控台\\05-项目管理\\项目索引.md'), '00-总控台/05-项目管理/项目索引.md')
  assert.equal(safeRel('./01-关于我/长期事实.md'), '01-关于我/长期事实.md')
  for (const bad of [undefined, '', '../outside.md', '/etc/passwd', 'C:/Windows/win.ini', '.no996/knowledge-state.json', '00-总控台/..', '00-总控台/file.md\u0000', '00-总控台/node_modules/x.js']) {
    assert.equal(safeRel(bad), null, `safeRel(${JSON.stringify(bad)}) must be null`)
  }
  assert.equal(safeName('项目 A'), '项目 A')
  for (const bad of ['CON', 'a/b', '..', 'trail.', 'x<y']) assert.equal(safeName(bad), null, `safeName(${JSON.stringify(bad)})`)
  assert.deepEqual(normalizeSubdirRequests(['00-总控台/05-项目管理', '00-总控台/05-项目管理', '01-关于我']), ['00-总控台/05-项目管理', '01-关于我'])
  assert.throws(() => normalizeSubdirRequests(['00-总控台/../../etc']), (error) => error instanceof KnowledgeError && error.status === 400 && error.code === 'INVALID_SUBDIRS')
  assert.throws(() => normalizeSubdirRequests('00-总控台'), (error) => error instanceof KnowledgeError && error.code === 'INVALID_SUBDIRS')

  const parsed = parseFrontmatter('---\nname: 测试技能\ndescription: 描述\n---\n# 标题\n正文')
  assert.equal(parsed.hasFrontmatter, true)
  assert.equal(parsed.data.name, '测试技能')
  assert.equal(parsed.body, '# 标题\n正文')
})

test('error envelopes and the single route error mapping stay safe and stable', () => {
  const fakeResponse = () => ({
    statusCode: 0,
    headers: {},
    body: '',
    headersSent: false,
    writableEnded: false,
    destroyed: false,
    writeHead(status, headers) { this.statusCode = status; this.headers = headers; this.headersSent = true },
    end(chunk) {
      if (chunk !== undefined) this.body += Buffer.isBuffer(chunk) ? chunk.toString('utf8') : String(chunk)
      this.writableEnded = true
    },
  })

  const ok = fakeResponse()
  sendJson(ok, 200, { hello: 'world' })
  assert.equal(ok.statusCode, 200)
  assert.equal(ok.headers['content-type'], 'application/json; charset=utf-8')
  assert.equal(ok.headers['cache-control'], 'no-store')
  assert.equal(ok.headers['x-content-type-options'], 'nosniff')
  assert.equal(ok.body, '{"hello":"world"}')

  const locked = fakeResponse()
  sendRouteError(locked, new KnowledgeError(423, 'LIBRARY_LOCKED', '知识库正被另一个实例写入'))
  assert.equal(locked.statusCode, 423)
  assert.deepEqual(JSON.parse(locked.body), { error: { code: 'LIBRARY_LOCKED', message: '知识库正被另一个实例写入', action: 'none' } })

  const target = fakeResponse()
  const conflict = new KnowledgeError(409, 'TARGET_EXISTS', '目标目录已存在')
  conflict.suggestedTarget = '/suggested/target'
  sendRouteError(target, conflict)
  assert.equal(target.statusCode, 409)
  assert.deepEqual(JSON.parse(target.body).error, { code: 'TARGET_EXISTS', message: '目标目录已存在', action: 'chooseTarget', suggestedTarget: '/suggested/target' })

  const fsCases = [
    [{ code: 'ENOENT' }, 404, 'NOT_FOUND', '目标不存在'],
    [{ code: 'EACCES' }, 403, 'ACCESS_DENIED', '没有访问该路径的权限'],
    [{ code: 'EPERM' }, 403, 'ACCESS_DENIED', '没有访问该路径的权限'],
    [{ code: 'ENOTDIR' }, 400, 'INVALID_PATH', '资源路径无效'],
    [{ code: 'EISDIR' }, 400, 'INVALID_PATH', '资源路径无效'],
    [{ code: 'EEXIST' }, 409, 'ALREADY_EXISTS', '目标已存在'],
  ]
  for (const [error, status, code, message] of fsCases) {
    const res = fakeResponse()
    sendRouteError(res, error)
    assert.equal(res.statusCode, status)
    assert.deepEqual(JSON.parse(res.body), { error: { code, message, action: 'none' } })
  }

  const internal = fakeResponse()
  const leaky = new Error('boom at C:\\private\\library\\secret.md')
  leaky.code = 'UNEXPECTED'
  sendRouteError(internal, leaky)
  assert.equal(internal.statusCode, 500)
  assert.deepEqual(JSON.parse(internal.body), { error: { code: 'INTERNAL_ERROR', message: '知识库处理请求失败，请稍后重试', action: 'none' } })
  assert.ok(!internal.body.includes('private') && !internal.body.includes('secret'))

  const late = fakeResponse()
  late.headersSent = true
  sendRouteError(late, new Error('late failure'))
  assert.equal(late.body, '')
  assert.equal(late.writableEnded, true)

  assert.equal(rootMessage('DATA_ROOT_UNSAFE'), '知识库目录不能是系统盘根、用户主目录或 Host 数据目录')
  assert.equal(rootMessage('UNKNOWN_CODE'), '知识库目录不可用')
})

test('route plumbing: admission gate, API path, changes query and JSON body limits', async () => {
  assert.equal(parseApiPath('/api/workbench-knowledge'), '')
  assert.equal(parseApiPath('/api/workbench-knowledge/'), '')
  assert.equal(parseApiPath('/api/workbench-knowledge/meta'), 'meta')
  assert.equal(parseApiPath('/api/workbench-knowledge/document/save'), 'document/save')
  assert.equal(parseApiPath('/api/workbench-knowledgeX/meta'), null)
  assert.equal(parseApiPath('/api/other'), null)

  assert.deepEqual(parseChangesQuery(new URLSearchParams('since=3&wait=999999&all=1')), { since: 3, wait: 25000, all: true })
  assert.deepEqual(parseChangesQuery(new URLSearchParams('history=1&wait=-5')), { since: 0, wait: 0, all: true })
  assert.deepEqual(parseChangesQuery(new URLSearchParams('wait=abc&since=abc')), { since: Number.NaN, wait: 0, all: false })
  assert.deepEqual(unconfiguredChanges(0, false), { revision: 0, libraryId: null, reset: false, changes: [], lastScanAt: null, initialized: false, missingRoot: false, watcher: 'off', lastChangeAt: null })
  assert.equal(unconfiguredChanges(2, false).reset, true)
  assert.equal(unconfiguredChanges(2, true).reset, false)

  // Anonymous / non-owner / aborted principals.
  assert.deepEqual(await authorizePeer({ admit: async () => ({ rejection: 401 }) }), { ok: false, status: 401, code: 'UNAUTHENTICATED', message: '未授权的请求' })
  assert.deepEqual(await authorizePeer({ admit: async () => ({ rejection: 403 }) }), { ok: false, status: 403, code: 'FORBIDDEN', message: '未授权的请求' })
  assert.deepEqual(await authorizePeer({ admit: async () => { throw new Error('admit down') } }), { ok: false, status: 401, code: 'UNAUTHENTICATED', message: '未授权的请求' })
  assert.equal((await authorizePeer({ peer: guestPeer })).status, 403)
  assert.equal((await authorizePeer({ peer: abortedPeer })).status, 403)
  assert.equal((await authorizePeer({ peer: { principal: { kind: 'owner' }, signal: SIGNAL } })).ok, true)

  // JSON body reader: empty object default, malformed, non-object, oversized.
  const bodyOf = async (chunks) => readJsonRequestBody(Readable.from(chunks))
  assert.deepEqual(await bodyOf([]), { ok: true, body: {} })
  assert.deepEqual(await bodyOf([Buffer.from('{"rel":"a.md"}')]), { ok: true, body: { rel: 'a.md' } })
  const malformed = await bodyOf([Buffer.from('{"rel":')])
  assert.deepEqual(malformed, { ok: false, status: 400, code: 'INVALID_INPUT', message: '请求体必须是合法 JSON 对象' })
  const nonObject = await bodyOf([Buffer.from('[1,2]')])
  assert.equal(nonObject.status, 400)
  assert.equal(nonObject.code, 'INVALID_INPUT')
  const oversized = await bodyOf([Buffer.alloc(2 * 1024 * 1024 + 1, 0x61)])
  assert.deepEqual(oversized, { ok: false, status: 413, code: 'BODY_TOO_LARGE', message: '请求体超过上限' })
  assert.equal(configModule.API_PREFIX, '/api/workbench-knowledge')
})

test('bridge pure validation keeps collection input and scope restrictions', () => {
  const archived = parseBridgeScope('10-历史归档/旧文档.md')
  assert.equal(archived.filtered, true)
  assert.deepEqual(archived.prefixes, [], 'archive prefixes never match')
  assert.equal(archived.invalid, false)
  const inbox = parseBridgeScope('03-收集箱')
  assert.equal(inbox.includeInbox, true)
  assert.deepEqual(inbox.prefixes, ['03-收集箱'])
  assert.equal(parseBridgeScope('../outside').invalid, true)
  assert.equal(parseBridgeScope({ relPrefixes: ['01-关于我', 42] }).invalid, true)
  assert.equal(parseBridgeScope({ includeInbox: 'yes' }).invalid, true)
  assert.equal(parseBridgeScope({ projectIds: 'not-array' }).invalid, true)
  const scoped = parseBridgeScope({ relPrefix: '01-关于我', projectIds: ['p1', 'p1'], libraryId: 'kb_1', sessionId: 's1', turn: 3 })
  assert.deepEqual(scoped.prefixes, ['01-关于我'])
  assert.deepEqual(scoped.projectIds, ['p1'])
  assert.equal(scoped.libraryId, 'kb_1')
  assert.equal(scoped.sessionId, 's1')
  assert.equal(scoped.turn, 3)
  assert.equal(scoped.invalid, false)

  assert.equal(validateBridgeCollectionInput(null).code, 'INVALID_INPUT')
  assert.equal(validateBridgeCollectionInput({ turnKey: '  ', sessionId: 's', content: 'x', sources: [] }).code, 'INVALID_TURN_KEY')
  assert.equal(validateBridgeCollectionInput({ turnKey: 't', sessionId: '', content: 'x', sources: [] }).code, 'INVALID_SESSION_ID')
  assert.equal(validateBridgeCollectionInput({ turnKey: 't', sessionId: 's', content: ' ', sources: [] }).code, 'INVALID_CONTENT')
  assert.equal(validateBridgeCollectionInput({ turnKey: 't', sessionId: 's', content: '字'.repeat(4001), sources: [] }).code, 'CONTENT_TOO_LONG')
  assert.equal(validateBridgeCollectionInput({ turnKey: 't', sessionId: 's', content: 'x', sources: Array.from({ length: 21 }, (_, index) => ({ id: `id-${index}` })) }).code, 'TOO_MANY_SOURCES')
  assert.equal(validateBridgeCollectionInput({ turnKey: 't', sessionId: 's', content: 'x', sources: [{}] }).code, 'INVALID_SOURCES')
  assert.equal(validateBridgeCollectionInput({ turnKey: 't', sessionId: 's', content: 'x', sources: [{ rel: '10-历史归档/a.md' }] }).code, 'INVALID_SOURCES')
  assert.equal(validateBridgeCollectionInput({ turnKey: 't', sessionId: 's', content: 'x', sources: [], reason: 42 }).code, 'INVALID_REASON')

  const good = validateBridgeCollectionInput({
    turnKey: ' turn-1 ',
    sessionId: ' session-1 ',
    title: ' 归集标题 ',
    content: ' 内容 ',
    sources: [{ id: 'kb:01-关于我/a.md', rel: '01-关于我/a.md', title: 'T', hash: 'abcd' }],
    reason: ' why ',
  })
  assert.equal(good.ok, true)
  assert.equal(good.value.turnKey, 'turn-1')
  assert.equal(good.value.sessionId, 'session-1')
  assert.equal(good.value.content, '内容')
  assert.equal(good.value.sources[0].rel, '01-关于我/a.md')
  assert.equal(good.value.sources[0].id, 'kb:01-关于我/a.md')
  assert.equal(good.value.reason, 'why')
})

test('library registry normalization and persistence drop unsafe or suggested records', async (t) => {
  const temp = await makeTemp(t)
  const rootA = join(temp, 'library-a')
  const rootB = join(temp, 'library-b')
  const idA = libraryIdFor(rootA)
  assert.equal(idA, `kb_${createHash('sha256').update(resolve(rootA)).digest('hex').slice(0, 16)}`)

  const raw = {
    activeId: idA,
    libraries: [
      { root: rootA, name: ' 库 A ', mode: 'readonly', structure: 'custom', createdAt: '2026-01-01T00:00:00.000Z' },
      { root: rootA, name: '重复项' },
      { root: 'relative/path', name: '非法' },
      { root: rootB, name: '' },
    ],
    sessions: {
      'session-1': { libraryId: ' kb_1 ', enabled: false },
      'session-bad': 'nope',
      'session-default': { enabled: true },
      'constructor': { libraryId: 'kb_2' },
    },
  }
  const normalized = normalizeRegistry(raw)
  assert.equal(normalized.libraries.length, 2)
  assert.equal(normalized.libraries[0].id, idA)
  assert.equal(normalized.libraries[0].name, '库 A')
  assert.equal(normalized.libraries[0].mode, 'readonly')
  assert.equal(normalized.libraries[0].structure, 'custom')
  assert.equal(normalized.activeId, idA)
  assert.deepEqual(normalized.sessions['session-1'], { libraryId: 'kb_1', enabled: false })
  assert.equal('session-bad' in normalized.sessions, false)
  assert.equal(Object.prototype.hasOwnProperty.call(normalized.sessions, 'constructor'), false)
  assert.deepEqual(normalized.sessions['session-default'], { libraryId: null, enabled: true })
  const parseProto = normalizeRegistry(JSON.parse('{"libraries":[],"sessions":{"__proto__":{"libraryId":"kb_x","enabled":true}}}'))
  assert.equal(Object.prototype.hasOwnProperty.call(parseProto.sessions, '__proto__'), false)
  assert.equal(normalizeRegistry({ activeId: 'missing', libraries: [{ root: rootA }] }).activeId, null)
  assert.deepEqual(normalizeRegistry(null), { version: 1, activeId: null, libraries: [], sessions: {} })

  const registry = { version: 1, activeId: null, libraries: [makeRecordFor(rootA, 'A')], sessions: {} }
  const ensured = ensureRecordForRoot(registry, rootB, { mode: 'readwrite', structure: 'custom' })
  assert.equal(ensured.id, libraryIdFor(rootB))
  assert.equal(ensured.structure, 'custom')
  assert.equal(ensureRecordForRoot(registry, rootB), ensured, 'existing record is reused')
  assert.equal(registry.libraries.length, 2)
  registry.libraries.push({ ...makeRecordFor(join(temp, 'suggested'), '建议库'), suggested: true })

  const file = join(temp, 'settings', 'libraries.json')
  assert.equal(await persistRegistryFile(registry, file), true)
  const onDisk = JSON.parse(await readFile(file, 'utf8'))
  assert.equal(onDisk.libraries.length, 2, 'suggested launcher record is not persisted')
  assert.ok(onDisk.libraries.every((entry) => !entry.suggested))
  const loaded = await loadRegistryFile(file)
  assert.equal(loaded.libraries.length, 2)
  assert.equal(loaded.libraries[0].id, idA)
  assert.equal((await loadRegistryFile(join(temp, 'missing.json'))).libraries.length, 0)
})

/* --------------------------- apply / auth contract ------------------------ */

test('source apply registers the official authenticated prefix route, provides the bridge and enforces owner admission', async (t) => {
  const temp = await makeTemp(t, 'no996-kb-apply-')
  setEnv(t, { ...KNOWLEDGE_ENV_OVERRIDES, NO996_KNOWLEDGE_SETTINGS_DIR: join(temp, 'settings') })
  const { ctx, state } = makeContext()
  const controller = sourceHost.apply(ctx, {})
  assert.equal(typeof controller.handler, 'function')

  assert.equal(state.registerCalls.length, 1)
  const route = state.registerCalls[0]
  assert.equal(route.kind, 'prefix')
  assert.equal(route.path, API_PREFIX)
  assert.equal(route.auth, 'required')
  assert.equal(typeof route.handler, 'function')
  assert.deepEqual(state.provideCalls, [BRIDGE_SERVICE])
  const service = state.services[BRIDGE_SERVICE]
  assert.equal(typeof service.searchAuthorized, 'function')
  assert.equal(typeof service.resolveAuthorized, 'function')
  assert.equal(typeof service.offerCollection, 'function')
  assert.equal(typeof service.onChange, 'function')
  assert.equal(state.effectCount, 2)

  const http = await startHttp(t, (req, res, peer) => state.route.handler(req, res, peer))
  const meta = await http.get('/meta')
  assert.equal(meta.status, 200)
  assert.equal(meta.json.configured, false)
  assert.equal(meta.json.rootError, 'DATA_ROOT_UNCONFIGURED')
  assert.equal(meta.json.settingsEditable, true)
  assert.equal(meta.json.template.length, 11)
  assert.equal(meta.headers.get('cache-control'), 'no-store')
  assert.equal(meta.headers.get('x-content-type-options'), 'nosniff')

  const anonymous = await http.request('/meta', { headers: { 'x-test-peer': 'none' } })
  assert.equal(anonymous.status, 401)
  assert.equal(anonymous.json.error.code, 'UNAUTHENTICATED')
  assert.deepEqual(jsonErrorKeys(anonymous), ['action', 'code', 'message'])

  const guest = await http.request('/meta', { headers: { 'x-test-peer': 'guest' } })
  assert.equal(guest.status, 403)
  assert.equal(guest.json.error.code, 'FORBIDDEN')
  const aborted = await http.request('/meta', { headers: { 'x-test-peer': 'aborted' } })
  assert.equal(aborted.status, 403)
  assert.equal(aborted.json.error.code, 'FORBIDDEN')

  const libraries = await http.get('/libraries')
  assert.equal(libraries.status, 200)
  assert.deepEqual(libraries.json, { activeId: null, libraries: [] })

  const outside = await http.get('/not-a-knowledge-route')
  assert.equal(outside.status, 503)
  assert.equal(outside.json.error.code, 'DATA_ROOT_UNCONFIGURED')

  // A throwing connection.admit degrades to 401, never 500/leak.
  const second = makeContext({ admit: () => { throw new Error('admit down') } })
  sourceHost.apply(second.ctx, {})
  const secondHttp = await startHttp(t, (req, res, peer) => second.state.route.handler(req, res, peer))
  const failedAdmit = await secondHttp.request('/meta', { headers: { 'x-test-peer': 'none' } })
  assert.equal(failedAdmit.status, 401)
  assert.equal(failedAdmit.json.error.code, 'UNAUTHENTICATED')
  disposeState(second.state)

  disposeState(state)
  assert.equal(state.route, null)
  assert.equal(state.services[BRIDGE_SERVICE], undefined)
})

/* ---------------------------- route-level CRUD --------------------------- */

test('refactored source routes preserve document CRUD, CAS, search, raw image, error envelopes and registry/session semantics', async (t) => {
  const host = await startSourceInstance(t)
  const { root, temp, instance } = host

  // Root is fixed by config: settings are not editable and POST /config is 403.
  const initialMeta = await host.get('/meta')
  assert.equal(initialMeta.status, 200)
  assert.equal(initialMeta.json.settingsEditable, false)
  assert.equal(initialMeta.json.rootError, null)

  const locked = await host.post('/config', { dataRoot: join(temp, 'other-root') })
  assert.equal(locked.status, 403)
  assert.equal(locked.json.error.code, 'ROOT_LOCKED')

  const boot = await host.post('/bootstrap/confirm', { dataRoot: root, fullSubdirs: false })
  assert.equal(boot.status, 200)
  assert.equal(boot.json.initialized, true)
  assert.equal(boot.json.configured, true)
  assert.equal(boot.json.rootSource, 'config')
  const meta = await host.get('/meta')
  assert.equal(meta.status, 200)
  assert.equal(meta.json.configured, true)
  assert.equal(meta.json.initialized, true)
  assert.equal(meta.json.settingsEditable, false)
  assert.equal(meta.json.readOnly, false)
  assert.equal(meta.headers.get('cache-control'), 'no-store')
  assert.equal(meta.headers.get('x-content-type-options'), 'nosniff')

  // document/create → read → CAS conflict → CAS save.
  const created = await host.post('/document/create', { dir: '01-关于我', name: 'refactor-note', content: 'first body' })
  assert.equal(created.status, 200)
  assert.equal(created.json.rel, '01-关于我/refactor-note.md')
  const read = await host.post('/document/read', { rel: created.json.rel })
  assert.equal(read.status, 200)
  assert.equal(read.json.content, 'first body')
  assert.match(read.json.hash, /^[a-f0-9]{64}$/)
  const stale = await host.post('/document/save', { rel: created.json.rel, content: 'second body', expectedHash: 'f'.repeat(64) })
  assert.equal(stale.status, 409)
  assert.equal(stale.json.error.code, 'HASH_CONFLICT')
  const saved = await host.post('/document/save', { rel: created.json.rel, content: 'second body', expectedHash: read.json.hash })
  assert.equal(saved.status, 200)
  assert.ok(saved.json.revision > read.json.revision)

  // Bridge service shares the same library instance.
  const found = await instance.service.searchAuthorized('second', { limit: 5 })
  assert.equal(found.available, true)
  assert.ok(found.items.some((item) => item.rel === created.json.rel))
  const resolved = await instance.service.resolveAuthorized(`kb:${created.json.rel}`)
  assert.equal(resolved.available, true)
  assert.equal(resolved.rel, created.json.rel)

  // search → move → delete requires explicit confirmation → soft delete.
  const searched = await host.post('/search', { query: 'second' })
  assert.equal(searched.status, 200)
  assert.equal(searched.json.results[0].rel, created.json.rel)
  const moved = await host.post('/document/move', { rel: created.json.rel, toDir: '03-收集箱', newName: 'moved-note.md' })
  assert.equal(moved.status, 200)
  assert.equal(moved.json.rel, '03-收集箱/moved-note.md')
  const unconfirmed = await host.post('/document/delete', { rel: moved.json.rel })
  assert.equal(unconfirmed.status, 400)
  assert.equal(unconfirmed.json.error.code, 'CONFIRM_REQUIRED')
  const deleted = await host.post('/document/delete', { rel: moved.json.rel, confirm: true })
  assert.equal(deleted.status, 200)
  assert.equal(deleted.json.trashed, true)

  // Traversal, missing documents, malformed JSON and unknown routes keep safe envelopes.
  const traversal = await host.post('/document/read', { rel: '../outside.txt' })
  assert.equal(traversal.status, 400)
  assert.equal(traversal.json.error.code, 'INVALID_PATH')
  assert.deepEqual(jsonErrorKeys(traversal), ['action', 'code', 'message'])
  assert.equal(traversal.text.includes(temp), false)
  assert.equal(traversal.text.includes(root), false)
  const missing = await host.post('/document/read', { rel: '01-关于我/nope.md' })
  assert.equal(missing.status, 404)
  assert.equal(missing.json.error.code, 'DOCUMENT_NOT_FOUND')
  const unknown = await host.get('/definitely-not-a-route')
  assert.equal(unknown.status, 404)
  assert.equal(unknown.json.error.code, 'NOT_FOUND')
  const wrongMethod = await host.get('/document/create')
  assert.equal(wrongMethod.status, 404)
  assert.equal(wrongMethod.json.error.code, 'NOT_FOUND')
  const malformed = await host.request('/search', { method: 'POST', rawBody: '{"query":' })
  assert.equal(malformed.status, 400)
  assert.equal(malformed.json.error.code, 'INVALID_INPUT')
  const arrayBody = await host.request('/search', { method: 'POST', rawBody: '[1,2]' })
  assert.equal(arrayBody.status, 400)
  assert.equal(arrayBody.json.error.code, 'INVALID_INPUT')
  const oversized = await host.request('/search', { method: 'POST', rawBody: JSON.stringify({ query: 'x', pad: 'a'.repeat(2 * 1024 * 1024) }) })
  assert.equal(oversized.status, 413)
  assert.equal(oversized.json.error.code, 'BODY_TOO_LARGE')

  // Raw image: real PNG bytes, ETag/304, content sniffing, extension allow-list.
  const pngBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x01])
  await writeFile(join(root, '07-内容资产', 'pixel.png'), pngBytes)
  const synced = await host.post('/sync', {})
  assert.equal(synced.status, 200)
  const rawPath = `/raw?rel=${encodeURIComponent('07-内容资产/pixel.png')}`
  const raw = await host.request(rawPath)
  assert.equal(raw.status, 200)
  assert.equal(raw.headers.get('content-type'), 'image/png')
  assert.equal(raw.headers.get('x-content-type-options'), 'nosniff')
  assert.equal(raw.headers.get('cache-control'), 'private, max-age=0, must-revalidate')
  const etag = raw.headers.get('etag')
  assert.match(etag, /^"[a-f0-9]{64}"$/)
  const notModified = await host.request(rawPath, { headers: { 'if-none-match': etag } })
  assert.equal(notModified.status, 304)
  await writeFile(join(root, '07-内容资产', 'fake.png'), 'not an image')
  await writeFile(join(root, '07-内容资产', 'note.txt'), 'plain text')
  await host.post('/sync', {})
  const spoofed = await host.request(`/raw?rel=${encodeURIComponent('07-内容资产/fake.png')}`)
  assert.equal(spoofed.status, 415)
  assert.equal(spoofed.json.error.code, 'UNSUPPORTED_MEDIA_TYPE')
  const nonImage = await host.request(`/raw?rel=${encodeURIComponent('07-内容资产/note.txt')}`)
  assert.equal(nonImage.status, 415)
  const privateRaw = await host.request(`/raw?rel=${encodeURIComponent('.no996/knowledge-state.json')}`)
  assert.equal(privateRaw.status, 400)
  assert.equal(privateRaw.json.error.code, 'INVALID_PATH')

  // Changes snapshot + library registry + session selection.
  const changes = await host.get('/changes?since=0&wait=0')
  assert.equal(changes.status, 200)
  assert.equal(changes.json.libraryId, instance.library.state.libraryId)
  assert.ok(Array.isArray(changes.json.changes))

  const libraries = await host.get('/libraries')
  assert.equal(libraries.status, 200)
  assert.equal(libraries.json.libraries.length, 1)
  assert.equal(libraries.json.libraries[0].active, true)
  assert.equal(libraries.json.activeId, libraries.json.libraries[0].id)
  const renamed = await host.post('/libraries/rename', { id: libraries.json.libraries[0].id, name: '研究资料库' })
  assert.equal(renamed.status, 200)
  assert.equal(renamed.json.ok, true)
  const invalidName = await host.post('/libraries/rename', { id: libraries.json.libraries[0].id, name: '' })
  assert.equal(invalidName.status, 400)
  assert.equal(invalidName.json.error.code, 'INVALID_NAME')

  const selection = await host.post('/session/selection/get', { sessionId: 'session-1' })
  assert.equal(selection.status, 200)
  assert.equal(selection.json.enabled, true)
  assert.equal(selection.json.libraryId, libraries.json.libraries[0].id)
  const disabled = await host.post('/session/selection/set', { sessionId: 'session-1', enabled: false })
  assert.equal(disabled.status, 200)
  assert.equal(disabled.json.enabled, false)
  const badSession = await host.post('/session/selection/get', { sessionId: '__proto__' })
  assert.equal(badSession.status, 400)
  assert.equal(badSession.json.error.code, 'INVALID_SESSION_ID')
  const badTurn = await host.post('/session/sources', { sessionId: 'session-1', turn: {} })
  assert.equal(badTurn.status, 400)
  assert.equal(badTurn.json.error.code, 'INVALID_TURN')

  const binding = await host.post('/session/binding/get', { sessionId: 'session-1' })
  assert.equal(binding.status, 200)
  assert.deepEqual(binding.json.binding.pinned, [])
  assert.equal(binding.json.libraryId, libraries.json.libraries[0].id)
})

test('raw image route rejects missing files through the same error mapping', async (t) => {
  const host = await startSourceInstance(t)
  const boot = await host.post('/bootstrap/confirm', { dataRoot: host.root })
  assert.equal(boot.status, 200)
  const missing = await host.request(`/raw?rel=${encodeURIComponent('07-内容资产/missing.png')}`)
  assert.equal(missing.status, 404)
  assert.equal(missing.json.error.code, 'ASSET_NOT_FOUND')
  assert.equal(typeof handleLibraryRoute, 'function')
})
