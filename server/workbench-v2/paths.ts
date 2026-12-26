import { closeSync, existsSync, fsyncSync, mkdirSync, openSync, readFileSync, readdirSync, realpathSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { isAbsolute, join, parse as parsePath, resolve } from 'node:path'
import { randomUUID } from 'node:crypto'

export const V2_ROOT_FORMAT = 'no996-workbench-v2' as const
export const V2_ROOT_VERSION = 2 as const
export const V2_ROOT_MARKER = '.workbench-v2-root.json'
export const V2_ROOT_INIT_LOCK = '.workbench-v2-root.lock'

export interface V2RootMarker {
  readonly format: typeof V2_ROOT_FORMAT
  readonly version: typeof V2_ROOT_VERSION
  readonly rootId: string
  readonly createdAt: string
}

export type V2RootInspection =
  | { readonly ok: true; readonly state: 'empty' | 'v2'; readonly marker: V2RootMarker | null }
  | {
      readonly ok: false
      readonly code: 'ROOT_INVALID' | 'ROOT_NOT_EMPTY' | 'ROOT_MARKER_INVALID' | 'ROOT_BUSY'
      readonly message: string
    }

export type V2RootInitialization =
  | { readonly ok: true; readonly state: 'initialized' | 'existing'; readonly marker: V2RootMarker }
  | { readonly ok: false; readonly code: Extract<V2RootInspection, { ok: false }>['code']; readonly message: string }

function readMarker(path: string): V2RootMarker | null {
  try {
    const raw = JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>
    if (raw?.format !== V2_ROOT_FORMAT || raw?.version !== V2_ROOT_VERSION
      || typeof raw.rootId !== 'string' || !/^[A-Za-z0-9_-]{8,80}$/.test(raw.rootId)
      || typeof raw.createdAt !== 'string' || Number.isNaN(Date.parse(raw.createdAt))) return null
    return raw as unknown as V2RootMarker
  } catch {
    return null
  }
}

/**
 * Inspect a user-selected product data root without writing anything. Only an
 * empty directory (or one that does not exist yet) or a valid V2 marker is
 * accepted. Legacy and unknown non-empty roots stay untouched and are refused.
 */
export function inspectV2Root(dataRoot: string): V2RootInspection {
  if (typeof dataRoot !== 'string' || !isAbsolute(dataRoot)) {
    return { ok: false, code: 'ROOT_INVALID', message: '数据根必须是显式绝对路径' }
  }
  const root = resolve(dataRoot)
  if (root === parsePath(root).root || root === resolve(homedir())) {
    return { ok: false, code: 'ROOT_INVALID', message: '不能把磁盘根或用户主目录作为工作台数据根' }
  }
  let entries: string[]
  try {
    const info = statSync(root)
    if (!info.isDirectory()) return { ok: false, code: 'ROOT_INVALID', message: '所选数据根不是文件夹' }
    entries = readdirSync(root).filter((name) => name !== V2_ROOT_INIT_LOCK)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return { ok: true, state: 'empty', marker: null }
    }
    return { ok: false, code: 'ROOT_INVALID', message: '无法读取所选数据根' }
  }
  const markerPath = join(root, V2_ROOT_MARKER)
  if (entries.includes(V2_ROOT_MARKER)) {
    const marker = readMarker(markerPath)
    if (marker === null) {
      return { ok: false, code: 'ROOT_MARKER_INVALID', message: 'V2 根标记损坏或版本不受支持，请另选空目录，原目录不会被修改' }
    }
    return { ok: true, state: 'v2', marker }
  }
  if (entries.length > 0) {
    return { ok: false, code: 'ROOT_NOT_EMPTY', message: '所选目录不是空目录，也没有有效的 V2 标记；旧根不会被迁移、覆盖或自动清理' }
  }
  return { ok: true, state: 'empty', marker: null }
}

function syncDirectory(path: string): void {
  try {
    const fd = openSync(path, 'r')
    try { fsyncSync(fd) } finally { closeSync(fd) }
  } catch {
    // Directory fsync is not supported on every platform; the file is synced.
  }
}

function writeMarker(root: string, marker: V2RootMarker): void {
  const temp = join(root, `.${V2_ROOT_MARKER}.${process.pid}.${randomUUID().slice(0, 8)}.tmp`)
  const fd = openSync(temp, 'wx', 0o600)
  try {
    writeFileSync(fd, `${JSON.stringify(marker, null, 2)}\n`, 'utf8')
    fsyncSync(fd)
  } finally {
    closeSync(fd)
  }
  renameSync(temp, join(root, V2_ROOT_MARKER))
  syncDirectory(root)
}

/**
 * One-time, mutually exclusive V2 root initialization. The marker is only
 * published after a complete write; failed attempts leave an empty root or the
 * pre-existing valid V2 root, never a half-initialized legacy directory.
 */
export function initializeV2Root(dataRoot: string, now: () => Date = () => new Date()): V2RootInitialization {
  if (typeof dataRoot === 'string' && isAbsolute(dataRoot) && existsSync(join(resolve(dataRoot), V2_ROOT_INIT_LOCK))) {
    return { ok: false, code: 'ROOT_BUSY', message: '另一个工作台实例正在初始化该数据根，请稍后重试' }
  }
  const first = inspectV2Root(dataRoot)
  if (!first.ok) return first
  if (first.state === 'v2' && first.marker !== null) {
    return { ok: true, state: 'existing', marker: first.marker }
  }
  const root = resolve(dataRoot)
  mkdirSync(root, { recursive: true, mode: 0o700 })
  let lockFd: number
  try {
    lockFd = openSync(join(root, V2_ROOT_INIT_LOCK), 'wx', 0o600)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') {
      return { ok: false, code: 'ROOT_BUSY', message: '另一个工作台实例正在初始化该数据根，请稍后重试' }
    }
    return { ok: false, code: 'ROOT_INVALID', message: '无法取得数据根初始化锁' }
  }
  const lockPath = join(root, V2_ROOT_INIT_LOCK)
  try {
    const second = inspectV2Root(root)
    if (!second.ok) return second
    if (second.state === 'v2' && second.marker !== null) {
      return { ok: true, state: 'existing', marker: second.marker }
    }
    const marker: V2RootMarker = {
      format: V2_ROOT_FORMAT,
      version: V2_ROOT_VERSION,
      rootId: `root-${randomUUID()}`,
      createdAt: now().toISOString(),
    }
    writeMarker(root, marker)
    return { ok: true, state: 'initialized', marker }
  } finally {
    try { closeSync(lockFd) } catch { /* already closed */ }
    try { unlinkSync(lockPath) } catch { /* already removed */ }
  }
}

export interface BusinessPaths {
  /** B = S/workbench. Every category hangs directly below B; never B/workbench/... */
  readonly root: string
  readonly projects: string
  readonly catalogFile: string
  readonly spaceMarkerFile: string
  readonly studio: string
  readonly team: string
  readonly tasks: string
  readonly deliveries: string
  readonly activity: string
  readonly myBrain: string
  readonly memoryEngine: string
  readonly knowledge: string
  readonly plugins: string
}

export function businessPaths(businessRoot: string): BusinessPaths {
  if (typeof businessRoot !== 'string' || !isAbsolute(businessRoot)) {
    throw new Error('INVALID_BUSINESS_ROOT')
  }
  const root = resolve(businessRoot)
  if (root === parsePath(root).root) throw new Error('INVALID_BUSINESS_ROOT')
  return {
    root,
    projects: join(root, 'projects'),
    catalogFile: join(root, 'projects', 'catalog.sqlite'),
    spaceMarkerFile: join(root, '.workbench-v2-space.json'),
    studio: join(root, 'studio'),
    team: join(root, 'team'),
    tasks: join(root, 'tasks'),
    deliveries: join(root, 'deliveries'),
    activity: join(root, 'activity'),
    myBrain: join(root, 'MyBrain'),
    memoryEngine: join(root, 'memory-engine'),
    knowledge: join(root, 'knowledge'),
    plugins: join(root, 'plugins'),
  }
}

export interface OriginalOwnerEntry {
  readonly category: string
  /** Path relative to B; external objects are references, never copied here. */
  readonly relativePath: string
  readonly maintainer: string
  readonly role: 'original' | 'rebuildable-index' | 'reference-only'
  readonly v2Migration: 'done' | 'pending' | 'by-reference'
}

/**
 * Inventory used by diagnostics and later backup work. It records which
 * service owns each original and deliberately contains no user data.
 */
export const ORIGINAL_OWNERS: readonly OriginalOwnerEntry[] = Object.freeze([
  { category: 'projects', relativePath: 'projects/catalog.sqlite', maintainer: 'workbench-v2-catalog', role: 'original', v2Migration: 'done' },
  { category: 'studio', relativePath: 'studio/', maintainer: 'server/panels/studio', role: 'original', v2Migration: 'done' },
  { category: 'team', relativePath: 'team/', maintainer: 'server/team', role: 'original', v2Migration: 'pending' },
  { category: 'tasks', relativePath: 'tasks/', maintainer: 'workbench-business/batch', role: 'original', v2Migration: 'pending' },
  { category: 'deliveries', relativePath: 'deliveries/', maintainer: 'workbench-business/delivery', role: 'original', v2Migration: 'pending' },
  { category: 'activity', relativePath: 'activity/', maintainer: 'workbench-v2-catalog', role: 'original', v2Migration: 'pending' },
  { category: 'memory', relativePath: 'MyBrain/', maintainer: 'server/brain (MyBrain single writer)', role: 'original', v2Migration: 'by-reference' },
  { category: 'memory-engine', relativePath: 'memory-engine/', maintainer: 'server/memory-engine', role: 'rebuildable-index', v2Migration: 'pending' },
  { category: 'knowledge', relativePath: 'knowledge/', maintainer: 'workbench-knowledge', role: 'original', v2Migration: 'by-reference' },
  { category: 'external-projects', relativePath: '', maintainer: 'professional plugins / user folders', role: 'reference-only', v2Migration: 'by-reference' },
])

export function canonicalBusinessRoot(businessRoot: string): string | null {
  try { return realpathSync.native(resolve(businessRoot)) } catch { return null }
}
