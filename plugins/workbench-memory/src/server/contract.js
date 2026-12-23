/**
 * Pure memory Host contract: plugin identifiers, data-root resolution and
 * validation, and the `/meta` surface.
 *
 * Nothing here creates directories, writes files or imports the memory
 * services. Settings validation only reads an explicitly located file and an
 * optional `.no996/knowledge-state.json` marker so the Host can fail closed
 * before it ever opens MyBrain or the memory engine.
 */
import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, isAbsolute, join, parse as parsePath, resolve } from 'node:path'

export const PLUGIN_NAME = 'no996-workbench-memory'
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

const KNOWLEDGE_SEGMENT = '超级AI助理'

/** Human readable reasons keyed by the stable error codes returned in meta/errors. */
export const ROOT_ERROR_TEXT = {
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

/**
 * Resolve the full internal root state, including whether the root is pinned
 * by Host config or environment and why an unconfigured root failed.
 */
export function resolveRootState(config, env, platform, settingsLocation) {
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

/**
 * Build the `/meta` payload from the current runtime resolution, settings
 * store location and native-hook state. Pure: no filesystem or service access.
 */
export function buildMeta({ resolution, settingsLocation, readOnly = false, nativeHooksActive = false, hasAuto = false }) {
  const configured = Boolean(resolution.configured)
  const rootLocked = Boolean(resolution.pinned) || readOnly
  const storeReady = Boolean(settingsLocation?.dir) && !settingsLocation?.error
  return {
    plugin: { id: PLUGIN_ID, version: PLUGIN_VERSION, name: PLUGIN_NAME },
    configured,
    dataRoot: configured ? resolution.root : null,
    rootSource: resolution.source,
    rootError: resolution.code,
    principalId: configured ? PRINCIPAL_ID : null,
    rootPinned: Boolean(resolution.pinned),
    rootLocked,
    settingsEditable: !rootLocked && storeReady,
    settingsStoreAvailable: Boolean(settingsLocation?.dir),
    settingsStoreSource: settingsLocation?.source ?? null,
    settingsStoreError: settingsLocation?.error ?? null,
    nativeTurnInjection: nativeHooksActive && configured && Boolean(hasAuto),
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
