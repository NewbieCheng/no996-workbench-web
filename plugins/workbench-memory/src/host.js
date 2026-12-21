/**
 * No996 Workbench Memory — official DSH Web Host half.
 *
 * This is a thin transport adapter, not a second memory service:
 * - it constructs the SAME `server/brain` (MyBrain single writer) and
 *   `server/memory-engine` (No996 Memory Engine) services used by the local
 *   workbench, against an explicitly configured space data root;
 * - the data root comes from `config.dataRoot` > `WORKBENCH_MEMORY_DATA_ROOT` >
 *   `WORKBENCH_DATA_ROOT` > the plugin's persisted settings file
 *   `no996-workbench-memory.json` (directory: `NO996_MEMORY_SETTINGS_DIR` or
 *   `<DSH_HOME>/plugin-data`; no guessed real user HOME is ever used);
 * - `POST /config` lets the owner persist a new data root and rebinds the
 *   services (old engine timers are closed, in-flight requests drain first);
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
import { existsSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { homedir } from 'node:os'
import { dirname, isAbsolute, join, parse as parsePath, resolve } from 'node:path'
import { createBrainService, handleBrainRoute } from '../../../server/brain/index.ts'
import { createMemoryEngine, handleMemoryRoute } from '../../../server/memory-engine/index.ts'
import { createMemoryAutomation } from '../../../server/memory-engine/auto.ts'
import {
  MEMORY_CONTEXT_NAME,
  MEMORY_CONTEXT_OPEN,
  attachmentRefs,
  isSubagentSession,
  runtimeContextSection,
  textOfMessage,
  toolResultProjection,
  turnEndKind,
} from './native.js'

export const name = 'no996-workbench-memory'
export const inject = ['webServer', 'connection']

export const PLUGIN_ID = 'no996-workbench-memory'
export const PLUGIN_VERSION = '0.2.0'
export const API_PREFIX = '/api/workbench-memory'
/** Preferred explicit root injected by the space Host launcher. */
export const DATA_ROOT_ENV = 'WORKBENCH_MEMORY_DATA_ROOT'
/** Existing workbench data-root variable; used only when the explicit one is absent. */
export const FALLBACK_DATA_ROOT_ENV = 'WORKBENCH_DATA_ROOT'
/** Directory holding plugin settings; overrides `<DSH_HOME>/plugin-data`. */
export const SETTINGS_DIR_ENV = 'NO996_MEMORY_SETTINGS_DIR'
/** Persisted plugin settings file (owner-configured data root only). */
export const SETTINGS_FILE_NAME = 'no996-workbench-memory.json'
/** Sub-directory under an explicitly provided DSH_HOME. */
export const SETTINGS_DSH_SUBDIR = 'plugin-data'
/**
 * MyBrain persists `ownerPrincipalId` in state.json; the local workbench writes
 * it as `local-owner`. Reusing that identity is required to open the SAME vault
 * (no second library, no copied data).
 */
export const PRINCIPAL_ID = 'local-owner'

const MAX_BODY_BYTES = 64 * 1024
const KNOWLEDGE_SEGMENT = '超级AI助理'

/** Human readable reasons keyed by the stable error codes returned in meta/errors. */
const ROOT_ERROR_TEXT = {
  DATA_ROOT_UNCONFIGURED: '当前 Host 尚未配置记忆数据根。',
  DATA_ROOT_NOT_ABSOLUTE: '数据根必须是绝对路径。',
  DATA_ROOT_UNSAFE: '数据根不能是盘符根、用户主目录或 DSH_HOME 本身。',
  DATA_ROOT_INSIDE_MYBRAIN: '数据根不能位于 MyBrain 投影目录内。',
  DATA_ROOT_INSIDE_ENGINE: '数据根不能位于 workbench/memory-engine 内。',
  DATA_ROOT_INSIDE_KNOWLEDGE: '数据根不能位于知识库根（超级AI助理 / .no996 状态）内。',
  SETTINGS_DIR_NOT_ABSOLUTE: '设置目录必须是绝对路径。',
  SETTINGS_DIR_UNSAFE: '设置目录不能是盘符根。',
  SETTINGS_READ_FAILED: '读取插件设置文件失败。',
  SETTINGS_INVALID: '插件设置文件内容不合法。',
}

function samePath(a, b) {
  const left = resolve(a)
  const right = resolve(b)
  return process.platform === 'win32' ? left.toLowerCase() === right.toLowerCase() : left === right
}

function normalizeSegment(segment, platform) {
  return platform === 'win32' ? segment.toLowerCase() : segment
}

function pathSegments(root, platform) {
  return resolve(root)
    .split(/[\\/]+/)
    .filter(Boolean)
    .map((segment) => normalizeSegment(segment, platform))
}

/**
 * Resolve where the plugin's own settings file lives. Nothing is created or
 * read unless the caller explicitly provided NO996_MEMORY_SETTINGS_DIR or an
 * absolute DSH_HOME; the real user HOME is never guessed.
 */
export function resolveSettingsLocation(env = process.env, platform = process.platform) { // eslint-disable-line no-unused-vars
  const explicit = typeof env?.[SETTINGS_DIR_ENV] === 'string' ? env[SETTINGS_DIR_ENV].trim() : ''
  if (explicit) {
    if (!isAbsolute(explicit)) {
      return { dir: null, file: null, source: 'explicit', error: 'SETTINGS_DIR_NOT_ABSOLUTE' }
    }
    const dir = resolve(explicit)
    if (parsePath(dir).root === dir) {
      return { dir: null, file: null, source: 'explicit', error: 'SETTINGS_DIR_UNSAFE' }
    }
    return { dir, file: join(dir, SETTINGS_FILE_NAME), source: 'explicit', error: null }
  }
  const dshHome = typeof env?.DSH_HOME === 'string' ? env.DSH_HOME.trim() : ''
  if (dshHome) {
    if (!isAbsolute(dshHome)) {
      return { dir: null, file: null, source: 'dsh-home', error: 'SETTINGS_DIR_NOT_ABSOLUTE' }
    }
    const home = resolve(dshHome)
    const dir = join(home, SETTINGS_DSH_SUBDIR)
    return { dir, file: join(dir, SETTINGS_FILE_NAME), source: 'dsh-home', error: null }
  }
  return { dir: null, file: null, source: null, error: null }
}

function readPersistedRoot(location) {
  if (!location?.file) return { dataRoot: null, code: location?.error ?? null }
  let raw
  try {
    raw = readFileSync(location.file, 'utf8')
  } catch (error) {
    if (error && error.code === 'ENOENT') return { dataRoot: null, code: null }
    return { dataRoot: null, code: 'SETTINGS_READ_FAILED' }
  }
  try {
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return { dataRoot: null, code: 'SETTINGS_INVALID' }
    if (typeof parsed.dataRoot !== 'string' || parsed.dataRoot.trim().length === 0) return { dataRoot: null, code: 'SETTINGS_INVALID' }
    return { dataRoot: parsed.dataRoot.trim(), code: null }
  } catch {
    return { dataRoot: null, code: 'SETTINGS_INVALID' }
  }
}

function knowledgeMarkerInAncestors(root) {
  let cursor = resolve(root)
  for (;;) {
    try {
      if (existsSync(join(cursor, '.no996', 'knowledge-state.json'))) return true
    } catch {
      // A path that cannot be inspected is not proof of a knowledge root.
    }
    const parent = dirname(cursor)
    if (parent === cursor) return false
    cursor = parent
  }
}

/**
 * Validate a candidate data root. Returns `{ ok: true, root }` or
 * `{ ok: false, code }`; never throws and never creates files.
 *
 * Rejected: relative paths, drive/filesystem roots, the real HOME itself,
 * DSH_HOME itself, anything inside a MyBrain projection, anything inside
 * `workbench/memory-engine`, and anything inside a knowledge-base root
 * (path segment 超级AI助理 or a `.no996/knowledge-state.json` marker in the
 * candidate or one of its ancestors). A normal space data root that CONTAINS
 * both `MyBrain/` and a sibling `超级AI助理/` is allowed.
 */
export function validateDataRoot(raw, env = process.env, platform = process.platform) {
  if (typeof raw !== 'string' || raw.trim().length === 0) {
    return { ok: false, code: 'DATA_ROOT_NOT_ABSOLUTE' }
  }
  const value = raw.trim()
  if (value.includes('\0')) {
    return { ok: false, code: 'DATA_ROOT_UNSAFE' }
  }
  if (!isAbsolute(value)) {
    return { ok: false, code: 'DATA_ROOT_NOT_ABSOLUTE' }
  }
  let root
  try {
    root = resolve(value)
  } catch {
    return { ok: false, code: 'DATA_ROOT_UNSAFE' }
  }
  const parsed = parsePath(root)
  if (parsed.root === root) {
    return { ok: false, code: 'DATA_ROOT_UNSAFE' }
  }
  try {
    if (samePath(root, homedir())) {
      return { ok: false, code: 'DATA_ROOT_UNSAFE' }
    }
  } catch {
    // homedir is best-effort; the explicit checks below still apply.
  }
  const dshHome = typeof env?.DSH_HOME === 'string' ? env.DSH_HOME.trim() : ''
  if (dshHome && isAbsolute(dshHome) && samePath(root, dshHome)) {
    return { ok: false, code: 'DATA_ROOT_UNSAFE' }
  }

  const segments = pathSegments(root, platform)
  if (segments.includes(normalizeSegment('MyBrain', platform))) {
    return { ok: false, code: 'DATA_ROOT_INSIDE_MYBRAIN' }
  }
  const workbench = normalizeSegment('workbench', platform)
  const memoryEngine = normalizeSegment('memory-engine', platform)
  for (let index = 0; index < segments.length - 1; index += 1) {
    if (segments[index] === workbench && segments[index + 1] === memoryEngine) {
      return { ok: false, code: 'DATA_ROOT_INSIDE_ENGINE' }
    }
  }
  if (segments.includes(normalizeSegment(KNOWLEDGE_SEGMENT, platform))) {
    return { ok: false, code: 'DATA_ROOT_INSIDE_KNOWLEDGE' }
  }
  if (knowledgeMarkerInAncestors(root)) {
    return { ok: false, code: 'DATA_ROOT_INSIDE_KNOWLEDGE' }
  }
  return { ok: true, root }
}

function resolveRootState(config, env, platform, settingsLocation) {
  let raw = ''
  let source = null
  let pinned = false
  if (typeof config?.dataRoot === 'string' && config.dataRoot.trim().length > 0) {
    raw = config.dataRoot.trim()
    source = 'config'
    pinned = true
  } else if (typeof env?.[DATA_ROOT_ENV] === 'string' && env[DATA_ROOT_ENV].trim().length > 0) {
    raw = env[DATA_ROOT_ENV].trim()
    source = `env:${DATA_ROOT_ENV}`
    pinned = true
  } else if (typeof env?.[FALLBACK_DATA_ROOT_ENV] === 'string' && env[FALLBACK_DATA_ROOT_ENV].trim().length > 0) {
    raw = env[FALLBACK_DATA_ROOT_ENV].trim()
    source = `env:${FALLBACK_DATA_ROOT_ENV}`
    pinned = true
  } else if (settingsLocation) {
    const persisted = readPersistedRoot(settingsLocation)
    if (persisted.dataRoot !== null) {
      raw = persisted.dataRoot
      source = 'settings'
      pinned = false
    } else if (persisted.code) {
      return { configured: false, root: null, source: null, code: persisted.code, pinned: false }
    } else {
      return {
        configured: false,
        root: null,
        source: null,
        code: settingsLocation.error ?? 'DATA_ROOT_UNCONFIGURED',
        pinned: false,
      }
    }
  } else {
    return { configured: false, root: null, source: null, code: 'DATA_ROOT_UNCONFIGURED', pinned: false }
  }

  const validated = validateDataRoot(raw, env, platform)
  if (!validated.ok) {
    return { configured: false, root: null, source, code: validated.code, pinned }
  }
  return { configured: true, root: validated.root, source, code: null, pinned }
}

/**
 * Resolve the current space data root without ever guessing a real user data
 * directory: only explicit Host injection (config.dataRoot), an explicit
 * process environment variable, or the plugin's own persisted settings file
 * (in an explicitly provided settings directory) is accepted. With none, the
 * plugin stays unconfigured and performs no filesystem access.
 *
 * Keeps the original `{ configured, root, source, code }` shape; `apply()` and
 * tests use the richer internal resolver for pinned/settings details.
 */
export function resolveDataRoot(config = {}, env = process.env, platform = process.platform) {
  const state = resolveRootState(config, env, platform, resolveSettingsLocation(env, platform))
  return { configured: state.configured, root: state.root, source: state.source, code: state.code }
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

function closeRuntime(runtime) {
  try {
    runtime?.auto?.close?.()
    runtime?.engine?.close()
  } catch {
    // Releasing timers must never throw during rebind or plugin unload.
  }
}

function writeSettings(file, dataRoot) {
  const dir = dirname(file)
  try {
    mkdirSync(dir, { recursive: true })
    const temp = `${file}.${process.pid}.${Date.now()}.tmp`
    try {
      writeFileSync(temp, `${JSON.stringify({ version: 1, dataRoot }, null, 2)}\n`, 'utf8')
      renameSync(temp, file)
    } catch (error) {
      try {
        unlinkSync(temp)
      } catch {
        // Temporary file may not exist.
      }
      throw error
    }
  } catch {
    throw Object.assign(new Error('无法保存插件设置文件'), { code: 'SETTINGS_WRITE_FAILED' })
  }
}

function snapshotSettingsFile(file) {
  try {
    return { exists: true, text: readFileSync(file, 'utf8') }
  } catch {
    return { exists: false, text: null }
  }
}

function restoreSettingsFile(file, previous) {
  try {
    if (previous.exists) writeFileSync(file, previous.text, 'utf8')
    else unlinkSync(file)
  } catch {
    // Best-effort rollback; the original error is reported to the caller.
  }
}

export function apply(ctx, config = {}) {
  const configSnapshot = config && typeof config === 'object' ? { ...config } : {}
  const env = process.env
  const platform = process.platform
  const settingsLocation = resolveSettingsLocation(env, platform)

  let nativeHooksActive = false
  function closeAuto(auto) {
    try {
      auto?.close?.()
    } catch {
      // Best-effort cleanup during rebind/dispose.
    }
  }
  let wrappedKnowledgeSource = null
  let wrappedKnowledge = null
  function searchTerms(query) {
    const text = String(query ?? '').slice(0, 2000)
    const words = new Set()
    const clauses = text.split(/[，。？！；：、\n\r,?!;:]+/)
    for (const clause of clauses) {
      if (words.size >= 24) break
      let latinAdded = 0
      for (const match of clause.matchAll(/[A-Za-z0-9][A-Za-z0-9._-]{1,30}/g)) {
        if (latinAdded >= 2) break
        const word = match[0].toLowerCase()
        if (words.has(word)) continue
        words.add(word)
        latinAdded += 1
      }
      let chineseAdded = 0
      for (const match of clause.matchAll(/[\u3400-\u9fff]{2,}/g)) {
        const run = match[0]
        for (let i = 0; i < run.length - 1 && chineseAdded < 3 && words.size < 24; i++) {
          const pair = run.slice(i, i + 2)
          if (words.has(pair)) continue
          if (/什么|怎么|如何|哪些|哪个|我们|你们|应该|可以|需要|一下|这个|那个|是否|能否|请问|使用|要求|说明|根据|知识库|有什么|规范吗|不要|猜测|编造/.test(pair)) continue
          words.add(pair)
          chineseAdded += 1
        }
      }
    }
    return [...words]
  }
  function knowledgeProvider() {
    try {
      const service = ctx.get('no996KnowledgeV1') ?? null
      if (!service) return null
      if (wrappedKnowledgeSource === service) return wrappedKnowledge
      wrappedKnowledgeSource = service
      wrappedKnowledge = {
        async search(query, options = {}) {
          const limit = Math.min(Math.max(Number(options?.limit) || 5, 1), 10)
          const rawScope = options?.scope
          const searchOptions = rawScope !== undefined ? { limit, scope: rawScope } : { limit }
          const ranked = new Map()
          let base = null
          let anyAvailable = false
          const run = typeof service.search === 'function' ? service.search.bind(service) : service.searchAuthorized.bind(service)
          const inputs = [String(query ?? '').slice(0, 200), ...searchTerms(query)]
          for (const term of inputs) {
            if (!term) continue
            let result = null
            try {
              result = await run(term, searchOptions)
            } catch {
              result = null
            }
            if (!result) continue
            base = base ?? result
            if (result.available) anyAvailable = true
            for (const item of result.items ?? []) {
              if (!item?.id) continue
              const key = item.rel || item.id
              const points = Number.isFinite(Number(item.score)) ? Number(item.score) : 1
              const previous = ranked.get(key)
              if (previous) {
                previous.points += points
                previous.hits += 1
              } else {
                ranked.set(key, { item, points, hits: 1 })
              }
            }
          }
          const items = [...ranked.values()]
            .sort((a, b) => b.hits - a.hits || b.points - a.points || String(a.item.rel ?? a.item.id).localeCompare(String(b.item.rel ?? b.item.id)))
            .slice(0, limit)
            .map((entry) => entry.item)
          return { ...(base ?? { items: [] }), available: anyAvailable || Boolean(base?.available), items }
        },
        resolve: (ref, options) => {
          const runResolve = typeof service.resolve === 'function' ? service.resolve.bind(service) : service.resolveAuthorized.bind(service)
          return options && typeof options === 'object' && options.scope !== undefined ? runResolve(ref, options) : runResolve(ref)
        },
        offerCollection: (input) => service.offerCollection(input),
        getSessionBinding: (sessionId) =>
          typeof service.getSessionBinding === 'function'
            ? service.getSessionBinding(sessionId)
            : { projectId: null, pinned: [] },
      }
      return wrappedKnowledge
    } catch {
      return null
    }
  }
  function createRuntime(resolution) {
    if (!resolution.configured) return { resolution, brain: null, engine: null, auto: null }
    try {
      const brain = createBrainService({
        rootDir: resolution.root,
        principalId: PRINCIPAL_ID,
        searchIndexPath: join(resolution.root, 'workbench', 'brain', 'search-index.sqlite'),
      })
      const engine = createMemoryEngine({ rootDir: resolution.root, brain })
      const auto =
        configSnapshot.allowWrites === false
          ? null
          : createMemoryAutomation({
              rootDir: resolution.root,
              brain,
              spaceId: env.NO996_SPACE_ID || 'default',
              workspaceDir: resolution.root,
              knowledge: knowledgeProvider,
              nativeDefaults: true,
            })
      return { resolution, brain, engine, auto }
    } catch {
      return {
        resolution: { ...resolution, configured: false, root: null, code: 'SERVICE_INIT_FAILED' },
        brain: null,
        engine: null,
        auto: null,
      }
    }
  }

  let current = createRuntime(resolveRootState(configSnapshot, env, platform, settingsLocation))
  let disposed = false
  let activeRequests = 0
  let rebinding = false
  const rebindWaiters = []
  const swapWaiters = []
  const configWaiters = []

  async function beginRequest() {
    while (rebinding && !disposed) {
      await new Promise((resolveWait) => rebindWaiters.push(resolveWait))
    }
    if (disposed) return null
    activeRequests += 1
    const runtime = current
    let ended = false
    return {
      runtime,
      end() {
        if (ended) return
        ended = true
        activeRequests -= 1
        if (activeRequests === 0) {
          for (const wake of swapWaiters.splice(0)) wake()
        }
      },
    }
  }

  async function beginRebind() {
    while (rebinding) {
      await new Promise((resolveWait) => configWaiters.push(resolveWait))
    }
    rebinding = true
    while (activeRequests > 0) {
      await new Promise((resolveWait) => swapWaiters.push(resolveWait))
    }
  }

  function endRebind() {
    rebinding = false
    for (const wake of rebindWaiters.splice(0)) wake()
    for (const wake of configWaiters.splice(0)) wake()
  }

  const meta = () => {
    const { resolution } = current
    const configured = Boolean(resolution.configured)
    const rootLocked = Boolean(resolution.pinned) || configSnapshot.allowWrites === false
    const storeReady = Boolean(settingsLocation.dir) && !settingsLocation.error
    return {
      plugin: { id: PLUGIN_ID, version: PLUGIN_VERSION, name },
      configured,
      dataRoot: configured ? resolution.root : null,
      rootSource: resolution.source,
      rootError: resolution.code,
      principalId: configured ? PRINCIPAL_ID : null,
      rootPinned: Boolean(resolution.pinned),
      rootLocked,
      settingsEditable: !rootLocked && storeReady,
      settingsStoreAvailable: Boolean(settingsLocation.dir),
      settingsStoreSource: settingsLocation.source,
      settingsStoreError: settingsLocation.error,
      nativeTurnInjection: nativeHooksActive && configured && Boolean(current.runtime?.auto ?? current.auto),
      crossHomeSharing: false,
      capabilities: {
        brainRoutes: configured,
        engineRoutes: configured,
        proposalReview: configured,
        documentSave: configured,
        traceRead: configured,
        nativeRecall: nativeHooksActive && configured,
        shortNotes: nativeHooksActive && configured,
        knowledgeLink: nativeHooksActive && configured,
      },
      paths: {
        myBrain: 'MyBrain/',
        engineState: 'workbench/memory-engine/state.json',
        searchIndex: 'workbench/brain/search-index.sqlite',
      },
    }
  }

  async function handleConfig(request, response, body) {
    if (configSnapshot.allowWrites === false) {
      sendError(response, 403, 'READ_ONLY', '当前插件配置为只读模式')
      return
    }
    if (current.resolution.pinned) {
      sendError(
        response,
        403,
        'ROOT_LOCKED',
        '当前数据根由 Host 配置行或环境变量指定，不能在插件设置中修改。',
        'use-config',
      )
      return
    }
    if (!settingsLocation.dir || !settingsLocation.file) {
      sendError(
        response,
        503,
        'SETTINGS_STORE_UNAVAILABLE',
        '当前 Host 未提供设置存储目录：需要显式 DSH_HOME（写入 plugin-data）或 NO996_MEMORY_SETTINGS_DIR。',
        'use-config',
      )
      return
    }
    if (settingsLocation.error) {
      sendError(response, 503, settingsLocation.error, ROOT_ERROR_TEXT[settingsLocation.error] ?? '设置目录不可用。', 'use-config')
      return
    }
    const payload = body && typeof body === 'object' && !Array.isArray(body) ? body : null
    if (!payload || typeof payload.dataRoot !== 'string' || payload.dataRoot.trim().length === 0) {
      sendError(response, 400, 'INVALID_INPUT', '请提供 { dataRoot }：数据根的绝对路径。', 'none')
      return
    }
    const validated = validateDataRoot(payload.dataRoot, env, platform)
    if (!validated.ok) {
      sendError(response, 400, validated.code, ROOT_ERROR_TEXT[validated.code] ?? '数据根不合法。', 'none')
      return
    }

    await beginRebind()
    try {
      if (disposed) {
        sendError(response, 503, 'PLUGIN_DISPOSED', '记忆插件已停止。', 'none')
        return
      }
      const file = settingsLocation.file
      const previous = snapshotSettingsFile(file)
      let saved = false
      try {
        writeSettings(file, validated.root)
        saved = true
        const next = createRuntime({ configured: true, root: validated.root, source: 'settings', code: null, pinned: false })
        if (!next.engine || next.resolution.code === 'SERVICE_INIT_FAILED') {
          throw Object.assign(new Error('记忆服务初始化失败'), { code: 'REBIND_FAILED' })
        }
        const old = current
        current = next
        claims.clear()
        calls.clear()
        assistantTexts.clear()
        toolResults.clear()
        carriedSeqs.clear()
        closeRuntime(old)
        sendJson(response, 200, { ok: true, ...meta() })
      } catch (error) {
        if (saved) restoreSettingsFile(file, previous)
        if (error && (error.code === 'SETTINGS_WRITE_FAILED' || error.code === 'REBIND_FAILED')) {
          sendError(response, 500, error.code, error.message ?? '数据根切换失败。', 'retry')
        } else {
          sendError(response, 500, 'CONFIG_FAILED', '数据根切换失败，已保留原有设置。', 'retry')
        }
      }
    } finally {
      endRebind()
    }
  }

  /* --------------------------- native turn bridge -------------------------- */
  const claims = new Map()
  const calls = new Map()
  const assistantTexts = new Map()
  const toolResults = new Map()
  const carriedSeqs = new Map()

  function fire(promise) {
    Promise.resolve(promise).catch(() => undefined)
  }

  function withRuntime(work) {
    return (async () => {
      const lease = await beginRequest()
      if (!lease) return null
      try {
        const { runtime } = lease
        if (!runtime.auto || !runtime.engine || !runtime.brain) return null
        return await work(runtime)
      } finally {
        lease.end()
      }
    })()
  }

  function prepareClaim(agent, message, turn) {
    const session = agent && agent.session
    if (!session || isSubagentSession(session) || !message || message.source?.kind !== 'user') return
    const sessionId = String(session.id)
    const userText = textOfMessage(message).slice(0, 8000)
    if (!userText.trim()) return
    const userMessageId = String(message.id ?? `${turn}:${message.seq ?? 'message'}`)
    const workspaceDir = String(session.header?.cwd ?? current.resolution.root ?? '.')
    const pending = withRuntime(async (runtime) => {
      let binding = null
      try {
        binding = await runtime.engine.getBinding(sessionId)
      } catch {
        binding = null
      }
      const scope = { ...(binding?.scope ?? {}) }
      let knowledgeScope = null
      let knowledgeSkipReason = null
      try {
        const kb = knowledgeProvider()
        if (kb) {
          let kbBinding = null
          try {
            kbBinding = await kb.getSessionBinding(sessionId)
          } catch {
            kbBinding = { projectId: null, pinned: [], available: false, reason: 'BINDING_UNAVAILABLE' }
          }
          if (!kbBinding || kbBinding.available === false) {
            knowledgeSkipReason =
              typeof kbBinding?.reason === 'string' && kbBinding.reason.trim()
                ? kbBinding.reason.trim().slice(0, 200)
                : 'BINDING_UNAVAILABLE'
          } else if (kbBinding.enabled === false) {
            knowledgeSkipReason =
              typeof kbBinding.reason === 'string' && kbBinding.reason.trim()
                ? kbBinding.reason.trim().slice(0, 200)
                : 'SESSION_DISABLED'
          } else {
            const kbProjectId =
              typeof kbBinding.projectId === 'string' && kbBinding.projectId.trim() ? kbBinding.projectId.trim() : null
            const pinned = Array.isArray(kbBinding.pinned)
              ? [...new Set(kbBinding.pinned.filter((rel) => typeof rel === 'string' && rel.trim()).map((rel) => rel.trim()))]
              : []
            const memoryProjectId =
              typeof scope.projectId === 'string' && scope.projectId.trim() ? scope.projectId.trim() : null
            if (memoryProjectId && kbProjectId && memoryProjectId !== kbProjectId) {
              knowledgeSkipReason = 'SCOPE_MISMATCH'
            } else {
              if (kbProjectId && !memoryProjectId) scope.projectId = kbProjectId
              const effectiveProjectId = memoryProjectId ?? kbProjectId
              const nextKnowledgeScope = {}
              if (effectiveProjectId) nextKnowledgeScope.projectId = effectiveProjectId
              if (pinned.length > 0) nextKnowledgeScope.rels = pinned
              const kbLibraryId =
                typeof kbBinding.libraryId === 'string' && kbBinding.libraryId.trim()
                  ? kbBinding.libraryId.trim()
                  : null
              if (kbLibraryId) {
                nextKnowledgeScope.libraryId = kbLibraryId
                nextKnowledgeScope.sessionId = sessionId
                const turnNumber = typeof turn === 'number' ? turn : turn?.turn
                if (typeof turnNumber === 'number') nextKnowledgeScope.turn = turnNumber
              }
              if (Object.keys(nextKnowledgeScope).length > 0) knowledgeScope = nextKnowledgeScope
            }
          }
        }
      } catch {
        knowledgeSkipReason = knowledgeSkipReason ?? 'BINDING_UNAVAILABLE'
      }
      const result = await runtime.auto.beginClaim({
        sessionId,
        turn,
        userMessageId,
        spaceId: env.NO996_SPACE_ID || 'default',
        workspaceDir,
        binding: scope,
        ...(knowledgeScope ? { knowledgeScope } : {}),
        ...(knowledgeSkipReason ? { knowledgeSkipReason } : {}),
        text: userText,
        isSubagent: false,
        isReplay: false,
      })
      return {
        ...result,
        binding: scope,
        ...(knowledgeScope ? { knowledgeScope } : {}),
        ...(knowledgeSkipReason ? { knowledgeSkipReason } : {}),
      }
    })
    const record = { sessionId, turn, userMessageId, userText, pending, admitted: false }
    claims.set(sessionId, record)
    calls.delete(sessionId)
    assistantTexts.delete(sessionId)
    toolResults.delete(sessionId)
    carriedSeqs.delete(sessionId)
    fire(
      pending.then((result) => {
        if (!result) return
        record.admitted = result.admitted !== false
        record.paused = Boolean(result.paused)
      }),
    )
  }

  function observeSessionEvent(session, event) {
    if (!session || !event || isSubagentSession(session)) return
    const sessionId = String(session.id)
    const type = event.type
    if (type === 'assistant/message') {
      const text = textOfMessage(event.data?.message)
      if (text) assistantTexts.set(sessionId, text)
      const blocks = event.data?.message?.content
      if (Array.isArray(blocks)) {
        let sessionCalls = calls.get(sessionId)
        if (!sessionCalls) {
          sessionCalls = new Map()
          calls.set(sessionId, sessionCalls)
        }
        for (const block of blocks) {
          if (block?.type === 'tool-call' && block.id) {
            sessionCalls.set(String(block.id), { name: String(block.name ?? 'unknown'), arguments: block.arguments })
          }
        }
      }
      return
    }
    if (type === 'tool/call') {
      let sessionCalls = calls.get(sessionId)
      if (!sessionCalls) {
        sessionCalls = new Map()
        calls.set(sessionId, sessionCalls)
      }
      if (event.data?.callId) {
        sessionCalls.set(String(event.data.callId), { name: String(event.data.name ?? 'unknown'), arguments: event.data.arguments })
      }
      return
    }
    if (type === 'tool/result') {
      const projection = toolResultProjection(event, calls.get(sessionId) ?? new Map())
      if (projection) {
        const list = toolResults.get(sessionId) ?? []
        list.push(projection)
        toolResults.set(sessionId, list)
      }
      return
    }
    if (type === 'user/message') {
      const section = runtimeContextSection(event.data, MEMORY_CONTEXT_NAME)
      if (!section) return
      const seq = String(event.seq ?? '')
      if (carriedSeqs.get(sessionId) === seq) return
      carriedSeqs.set(sessionId, seq)
      const claim = claims.get(sessionId)
      if (!claim) return
      claim.snapshotSeq = event.seq
      fire(
        claim.pending.then((result) => {
          if (!result?.turnKey) return
          return withRuntime((runtime) =>
            runtime.auto.markCarried({ turnKey: result.turnKey, sessionId, runtimeContextText: section }),
          )
        }),
      )
      return
    }
    if (type === 'turn/end') {
      const claim = claims.get(sessionId)
      if (!claim || claim.turn !== event.data?.turn) return
      claims.delete(sessionId)
      if (Number.isInteger(claim.snapshotSeq)) scheduleWithdrawSnapshot(session, claim.snapshotSeq)
      const reasonKind = turnEndKind(event.data?.reason)
      const assistantText = assistantTexts.get(sessionId) ?? ''
      const results = toolResults.get(sessionId) ?? []
      const sessionCalls = calls.get(sessionId) ?? new Map()
      fire(
        claim.pending.then((result) => {
          if (!result?.turnKey) return
          return withRuntime((runtime) =>
            runtime.auto.completeTurn({
              turnKey: result.turnKey,
              sessionId,
              turn: claim.turn,
              reasonKind,
              userText: claim.userText,
              assistantText,
              toolResults: results.map((row) => ({
                ...row,
                attachments: row.attachments ?? [],
              })),
            }),
          )
        }),
      )
    }
  }

  /**
   * Official Session surface replacement: remove only the runtime-context
   * snapshot that carried this plugin's memory block. The next assembly
   * rebuilds fresh built-in + memory contexts, so paused/disabled turns no
   * longer receive stale memory through the request history.
   */
  function scheduleWithdrawSnapshot(session, seq) {
    const timer = setTimeout(() => {
      try {
        const nodes = session?.surface?.nodes
        if (!Array.isArray(nodes) || !nodes.includes(seq)) return
        if (typeof session.append !== 'function') return
        session.append(
          'user/message',
          {
            id: randomUUID(),
            role: 'user',
            content: [{ type: 'text', text: '[工作台已撤回上轮的自动记忆上下文；仅以当前轮新快照为准。]' }],
            source: { kind: 'runtime-context', form: 'recall' },
          },
          { surfaceOp: { op: 'replace', startSeq: seq, endSeq: seq }, sourceEventSeqs: [seq] },
        )
      } catch {
        // Host versions without surface replacement keep fail-open behaviour;
        // the memory block is never injected again in paused/disabled turns.
      }
    }, 0)
    timer.unref?.()
  }

  function retireExistingMemorySnapshots(session) {
    try {
      const nodes = session?.surface?.nodes
      if (!Array.isArray(nodes) || typeof session.snapshotEvents !== 'function') return
      const events = session.snapshotEvents() ?? []
      for (const event of events) {
        if (event?.type !== 'user/message' || !nodes.includes(event.seq)) continue
        const section = runtimeContextSection(event.data, MEMORY_CONTEXT_NAME)
        if (section && section.includes(MEMORY_CONTEXT_OPEN)) scheduleWithdrawSnapshot(session, event.seq)
      }
    } catch {
      // Repair-on-resume is best-effort; fail open for unusual session stores.
    }
  }

  async function autoOverview(auto, sessionId, limit = 10) {
    const [status, settings, state] = await Promise.all([auto.status(), auto.getSettings(), auto.listState()])
    const sid = typeof sessionId === 'string' ? sessionId.trim() : ''
    const max = Math.min(Math.max(Number.isFinite(Number(limit)) ? Math.floor(Number(limit)) : 10, 1), 30)
    const turns = state.turns.filter((row) => !sid || row.sessionId === sid).slice(-max).reverse()
    const notes = state.notes.filter((row) => !sid || row.sessionId === sid).slice(-15).reverse()
    const receipts = state.receipts.filter((row) => !sid || row.sessionId === sid).slice(-15).reverse()
    const activeTurn = sid
      ? [...state.turns].reverse().find((row) => row.sessionId === sid && ['claimed', 'assembled', 'carried'].includes(row.status)) ?? null
      : null
    let knowledgeAvailable = false
    try {
      const provider = knowledgeProvider()
      knowledgeAvailable = Boolean(provider && typeof provider.search === 'function' && typeof provider.resolve === 'function')
    } catch {
      knowledgeAvailable = false
    }
    return {
      configured: true,
      native: true,
      nativeTurnInjection: Boolean(nativeHooksActive),
      settings,
      status,
      paused: Boolean(
        sid &&
          ((Array.isArray(state.pendingPauses) && state.pendingPauses.some((row) => row.sessionId === sid)) ||
            activeTurn?.paused),
      ),
      aggregateEnabled: Boolean(
        sid &&
          Array.isArray(state.sessions) &&
          state.sessions.some((row) => row.sessionId === sid && row.aggregate === true),
      ),
      knowledgeAvailable,
      activeTurn,
      turns,
      notes,
      receipts,
      sources: state.sources,
      degraded: Boolean(state.degraded),
      lastErrorCode: state.lastErrorCode ?? null,
      observedAt: new Date().toISOString(),
    }
  }

  async function handleAuto(method, rest, body, url, runtime) {
    const { auto } = runtime
    const bad = (message) => ({ status: 400, body: { error: { code: 'INVALID_INPUT', message, action: 'none' } } })
    if (rest === 'overview' && method === 'GET') {
      return {
        status: 200,
        body: await autoOverview(auto, url.searchParams.get('sessionId') ?? '', url.searchParams.get('limit') ?? 10),
      }
    }
    if (rest === 'status' && method === 'GET') {
      const result = await autoOverview(auto, url.searchParams.get('sessionId') ?? '', 1)
      return { status: 200, body: { ...result.status, configured: true, nativeTurnInjection: result.nativeTurnInjection, paused: result.paused, settings: result.settings, knowledgeAvailable: result.knowledgeAvailable } }
    }
    if (method !== 'POST') return null
    const payload = body && typeof body === 'object' && !Array.isArray(body) ? body : {}
    if (rest === 'settings') {
      const result = await auto.saveSettings(payload)
      return { status: 200, body: { ...result, settings: result.settings } }
    }
    if (rest === 'pause') {
      if (typeof payload.sessionId !== 'string' || !payload.sessionId.trim() || typeof payload.paused !== 'boolean') {
        return bad('请提供 { sessionId, paused }')
      }
      const sessionId = payload.sessionId.trim()
      if (payload.paused) await auto.pauseNext({ sessionId })
      else if (typeof auto.resumeNext === 'function') await auto.resumeNext(sessionId)
      else await auto.resumeNext?.({ sessionId })
      return { status: 200, body: { sessionId, paused: payload.paused } }
    }
    if (rest === 'aggregate') {
      if (typeof payload.sessionId !== 'string' || !payload.sessionId.trim() || typeof payload.enabled !== 'boolean') {
        return bad('请提供 { sessionId, enabled }')
      }
      const result = await auto.setSessionAggregate({ sessionId: payload.sessionId.trim(), enabled: payload.enabled })
      return { status: 200, body: { sessionId: result.sessionId, enabled: result.aggregate } }
    }
    if (rest === 'revalidate') {
      const result = await auto.revalidateSources()
      return { status: 200, body: { sources: result } }
    }
    if (rest === 'restore') {
      const ref = payload.ref ?? payload.sourceKey ?? payload.id ?? payload.rel
      if (typeof ref !== 'string' || !ref.trim()) return bad('请提供要重新确认的知识来源 ref')
      const result = await auto.restoreSource(ref.trim())
      return { status: result?.restored ? 200 : 409, body: result?.restored ? result : { ...result, error: { code: 'SOURCE_NOT_RESTORED', message: '来源仍不可用或版本尚未确认，暂停召回保持不变', action: 'none' } } }
    }
    return null
  }

  async function assembleNative(session, assembly) {
    const sessionId = String(session.id)
    const claim = claims.get(sessionId)
    if (!claim) return assembly
    const result = await claim.pending
    if (!result?.turnKey || result.paused || result.admitted === false) return assembly
    const recalled = await withRuntime((runtime) =>
      runtime.auto.assemble({
        turnKey: result.turnKey,
        sessionId,
        text: claim.userText,
        binding: result.binding ?? {},
      }),
    )
    if (!recalled || !recalled.block) return assembly
    const contexts = Array.isArray(assembly?.contexts) ? assembly.contexts : null
    if (!contexts) return assembly
    const existing = contexts.find((entry) => entry && entry.name === MEMORY_CONTEXT_NAME)
    if (existing) {
      existing.text = recalled.block
      existing.interpolate = false
    } else {
      contexts.push({ name: MEMORY_CONTEXT_NAME, text: recalled.block, interpolate: false })
    }
    return assembly
  }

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

      const isConfig = pathname === `${API_PREFIX}/config`
      if (isConfig && method !== 'POST') {
        sendJson(response, 405, { error: { code: 'METHOD_NOT_ALLOWED', message: '请使用 POST /config', action: 'none' } }, { allow: 'POST' })
        return
      }

      const sub = pathname.startsWith(`${API_PREFIX}/`) ? pathname.slice(API_PREFIX.length + 1) : ''
      const isBrain = sub.startsWith('brain/')
      const isEngine = sub.startsWith('engine/')
      const isAuto = sub.startsWith('auto/')
      if (!isConfig && !isBrain && !isEngine && !isAuto) {
        sendError(response, 404, 'NOT_FOUND', '接口不存在')
        return
      }
      if (configSnapshot.allowWrites === false && method !== 'GET' && !(isEngine && sub === 'engine/traces')) {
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

      if (isConfig) {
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
        let result = null
        if (isAuto) {
          if (!auto) {
            sendError(response, 503, 'AUTO_UNAVAILABLE', '自动记忆服务尚未就绪', 'retry')
            return
          }
          result = await handleAuto(method, sub.slice('auto/'.length), body, url, runtime)
        } else if (isBrain) {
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

  if (typeof ctx.on === 'function') {
    nativeHooksActive = true
    ctx.effect(
      () =>
        ctx.on('agent/inbox/claimed', ({ agent, message, turn } = {}) => {
          try {
            prepareClaim(agent, message, turn)
          } catch {
            // Memory preparation must never block the official turn.
          }
        }),
      'workbench-memory: claim native user turns',
    )
    ctx.effect(
      () =>
        ctx.on('system-prompt/assemble', async (_assembly, info, next) => {
          const assembly = await next()
          try {
            const agent = info?.agent
            const session = agent?.session ?? info?.session
            if (!session || isSubagentSession(session)) return assembly
            return await assembleNative(session, assembly)
          } catch {
            // Fail open: normal conversation must continue if recall degrades.
            return assembly
          }
        }),
      'workbench-memory: native recall context',
    )
    ctx.effect(
      () =>
        ctx.on('session/event', (session, event) => {
          try {
            observeSessionEvent(session, event)
          } catch {
            // Observability is best-effort; the official session commits first.
          }
        }),
      'workbench-memory: observe carried evidence and turn completion',
    )
    ctx.effect(
      () =>
        ctx.on('agent/created', ({ agent } = {}) => {
          const session = agent?.session
          if (!session || isSubagentSession(session)) return
          setTimeout(() => retireExistingMemorySnapshots(session), 0).unref?.()
        }),
      'workbench-memory: retire stale snapshots on session resume',
    )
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
    disposed = true
    nativeHooksActive = false
    claims.clear()
    calls.clear()
    assistantTexts.clear()
    toolResults.clear()
    carriedSeqs.clear()
    for (const wake of rebindWaiters.splice(0)) wake()
    for (const wake of configWaiters.splice(0)) wake()
    for (const wake of swapWaiters.splice(0)) wake()
    closeRuntime(current)
  }, 'workbench-memory: release memory engine timers')
}
