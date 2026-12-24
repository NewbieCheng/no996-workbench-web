/**
 * No996 Workbench Knowledge — data-root policy and safe relative paths.
 *
 * Root precedence: config.dataRoot > explicit WORKBENCH_KNOWLEDGE_DATA_ROOT >
 * persisted settings > NO996_WORKBENCH_DATA_ROOT suggestion. Root validation
 * refuses relative paths, drive roots, HOME/DSH_HOME, MyBrain/memory-engine
 * overlap, private `.no996` segments and symlinked parents.
 */
import { existsSync, realpathSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, isAbsolute, join, parse as parsePath, relative, resolve } from 'node:path'
import { DATA_ROOT_ENV, FALLBACK_WORKBENCH_DATA_ENV, LIBRARY_DIRNAME, META_DIR, SETTINGS_DIR_ENV, SKIP_DIRS_LOWER, TOP_DIRS, WORKBENCH_DATA_ENV } from './config.js'
import { KnowledgeError } from './errors.js'
import { envValue, samePath } from './util.js'

export function settingsDir(env = process.env) {
  const explicit = envValue(env, SETTINGS_DIR_ENV)
  if (explicit && isAbsolute(explicit)) return resolve(explicit)
  const dshHome = envValue(env, 'DSH_HOME')
  if (dshHome && isAbsolute(dshHome)) return join(resolve(dshHome), 'plugin-data')
  return join(homedir(), '.no996-workbench', 'plugin-data')
}

function pathSegments(value) {
  return String(value ?? '').split(/[\\/]+/).filter(Boolean)
}

function memorySegmentConflict(value) {
  const lower = pathSegments(value).map((part) => part.toLowerCase())
  if (lower.includes(META_DIR)) return true
  if (lower.includes('mybrain')) return true
  for (let i = 0; i < lower.length - 1; i += 1) {
    if (lower[i] === 'workbench' && lower[i + 1] === 'memory-engine') return true
  }
  return false
}

function containsMemoryStore(root) {
  try {
    if (existsSync(join(root, 'MyBrain'))) return true
    if (existsSync(join(root, 'workbench', 'memory-engine'))) return true
    if (existsSync(join(root, 'memory-engine'))) return true
  } catch {
    // best effort filesystem probe
  }
  return false
}

export function validateRoot(raw, env = process.env) {
  if (typeof raw !== 'string' || raw.trim().length === 0) return { ok: false, code: 'DATA_ROOT_REQUIRED' }
  if (raw.includes('\0')) return { ok: false, code: 'DATA_ROOT_UNSAFE' }
  const value = raw.trim().replace(/^"(.*)"$/, '$1').trim()
  if (!value) return { ok: false, code: 'DATA_ROOT_REQUIRED' }
  if (!isAbsolute(value)) return { ok: false, code: 'DATA_ROOT_NOT_ABSOLUTE' }
  let root
  try {
    root = resolve(value)
  } catch {
    return { ok: false, code: 'DATA_ROOT_NOT_ABSOLUTE' }
  }
  if (parsePath(root).root === root) return { ok: false, code: 'DATA_ROOT_UNSAFE' }
  const forbidden = []
  try {
    forbidden.push(homedir())
  } catch {
    // homedir is best-effort
  }
  const dshHome = envValue(env, 'DSH_HOME')
  if (dshHome && isAbsolute(dshHome)) forbidden.push(resolve(dshHome))
  for (const entry of forbidden) {
    if (samePath(root, entry)) return { ok: false, code: 'DATA_ROOT_UNSAFE' }
  }
  if (memorySegmentConflict(root)) return { ok: false, code: 'DATA_ROOT_CONFLICT_MEMORY' }
  let real = null
  try {
    if (existsSync(root)) real = realpathSync(root)
  } catch {
    real = null
  }
  if (real) {
    if (parsePath(real).root === real) return { ok: false, code: 'DATA_ROOT_UNSAFE' }
    for (const entry of forbidden) {
      if (samePath(real, entry)) return { ok: false, code: 'DATA_ROOT_UNSAFE' }
    }
    if (memorySegmentConflict(real)) return { ok: false, code: 'DATA_ROOT_CONFLICT_MEMORY' }
    if (containsMemoryStore(real)) return { ok: false, code: 'DATA_ROOT_CONFLICT_MEMORY' }
  } else {
    // Missing root: resolve its nearest existing ancestor so a parent symlink/junction
    // cannot smuggle a not-yet-created library into MyBrain or the memory engine.
    try {
      let ancestor = dirname(root)
      while (ancestor && !existsSync(ancestor)) {
        const parent = dirname(ancestor)
        if (parent === ancestor) break
        ancestor = parent
      }
      if (ancestor && existsSync(ancestor)) {
        const realAncestor = realpathSync(ancestor)
        const tail = relative(ancestor, root)
        const realCandidate = tail ? join(realAncestor, tail) : realAncestor
        if (parsePath(realCandidate).root === realCandidate) return { ok: false, code: 'DATA_ROOT_UNSAFE' }
        for (const entry of forbidden) {
          if (samePath(realCandidate, entry)) return { ok: false, code: 'DATA_ROOT_UNSAFE' }
        }
        if (memorySegmentConflict(realCandidate)) return { ok: false, code: 'DATA_ROOT_CONFLICT_MEMORY' }
      }
    } catch {
      // best effort ancestor probe
    }
  }
  if (containsMemoryStore(root)) return { ok: false, code: 'DATA_ROOT_CONFLICT_MEMORY' }
  return { ok: true, root }
}

export function resolveConfiguredRoot(config = {}, env = process.env, settings = {}) {
  const direct = typeof config?.dataRoot === 'string' && config.dataRoot.trim() ? config.dataRoot.trim() : null
  if (direct) return { ...validateRoot(direct, env), source: 'config' }
  const explicit = envValue(env, DATA_ROOT_ENV)
  if (explicit) return { ...validateRoot(explicit, env), source: `env:${DATA_ROOT_ENV}` }
  const persisted = typeof settings?.dataRoot === 'string' && settings.dataRoot.trim() ? settings.dataRoot.trim() : null
  if (persisted) return { ...validateRoot(persisted, env), source: 'settings' }
  const workbench = envValue(env, WORKBENCH_DATA_ENV) || envValue(env, FALLBACK_WORKBENCH_DATA_ENV)
  if (workbench && isAbsolute(workbench)) {
    const proposed = join(resolve(workbench), LIBRARY_DIRNAME)
    return { ...validateRoot(proposed, env), source: 'workbench' }
  }
  return { ok: false, code: 'DATA_ROOT_UNCONFIGURED', root: null, source: null }
}

export function safeRel(input) {
  if (typeof input !== 'string' || !input.trim()) return null
  const raw = input.trim().replace(/\\/g, '/')
  if (raw.includes('\0') || /[\x00-\x1f\x7f]/.test(raw)) return null
  if (raw.startsWith('/') || /^[A-Za-z]:/.test(raw)) return null
  if (/[<>:"|?*]/.test(raw)) return null
  const parts = raw.split('/').filter((p) => p !== '' && p !== '.')
  if (parts.length === 0) return null
  for (const part of parts) {
    if (part === '..') return null
    if (part.endsWith('.') || part.endsWith(' ')) return null
    const lower = part.toLowerCase()
    const stripped = lower.replace(/[. ]+$/g, '')
    if (SKIP_DIRS_LOWER.has(lower) || SKIP_DIRS_LOWER.has(stripped)) return null
  }
  return parts.join('/')
}

export function safeName(input) {
  if (typeof input !== 'string') return null
  const value = input.trim()
  if (!value || value.length > 120) return null
  if (/[<>:"/\\|?*\x00-\x1f\x7f]/.test(value)) return null
  if (value === '.' || value === '..' || value.endsWith('.') || value.endsWith(' ')) return null
  const base = value.split('.')[0].trim().toLowerCase()
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/.test(base)) return null
  return value
}

export function normalizeSubdirRequests(subdirs) {
  if (subdirs === undefined || subdirs === null) return []
  if (!Array.isArray(subdirs)) throw new KnowledgeError(400, 'INVALID_SUBDIRS', 'subdirs 必须是字符串数组')
  const out = []
  for (const item of subdirs) {
    if (typeof item !== 'string') throw new KnowledgeError(400, 'INVALID_SUBDIRS', 'subdirs 含有无效项')
    const raw = item.trim().replace(/\\/g, '/')
    if (!raw || raw.includes('\0') || raw.startsWith('/') || /^[A-Za-z]:/.test(raw)) {
      throw new KnowledgeError(400, 'INVALID_SUBDIRS', 'subdirs 含有非法路径')
    }
    const segs = raw.split('/').filter((part) => part !== '' && part !== '.')
    if (segs.length === 0 || segs.some((part) => part === '..')) throw new KnowledgeError(400, 'INVALID_SUBDIRS', 'subdirs 含有非法路径')
    if (segs.length === 1) {
      if (!TOP_DIRS.some((dir) => dir.name === segs[0])) throw new KnowledgeError(400, 'INVALID_SUBDIRS', 'subdirs 含有未定义的顶级目录')
      out.push(segs[0])
    } else if (segs.length === 2) {
      const top = TOP_DIRS.find((dir) => dir.name === segs[0])
      if (!top || !top.children.includes(segs[1])) throw new KnowledgeError(400, 'INVALID_SUBDIRS', 'subdirs 只能引用模板内的二级目录')
      out.push(`${segs[0]}/${segs[1]}`)
    } else {
      throw new KnowledgeError(400, 'INVALID_SUBDIRS', 'subdirs 只能引用模板内的目录')
    }
  }
  return [...new Set(out)]
}
