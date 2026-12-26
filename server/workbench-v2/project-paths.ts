import { accessSync, constants, lstatSync, realpathSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, isAbsolute, join, parse as parsePath, relative, resolve, sep } from 'node:path'

/**
 * Backend-only path validation for project directories. The returned canonical
 * path is for the Host; browser-facing views must never include it.
 */

export type ProjectPathAccess = 'read' | 'write'
export type ProjectPathMode = 'existing' | 'create'

export type ProjectPathReasonCode =
  | 'PATH_INVALID'
  | 'PATH_NOT_ABSOLUTE'
  | 'PATH_TRAVERSAL'
  | 'PATH_UNSAFE'
  | 'PATH_ROOT_FORBIDDEN'
  | 'PATH_HOME_FORBIDDEN'
  | 'PATH_RESERVED'
  | 'PATH_UNRESOLVED'
  | 'PATH_BOUNDARY_INVALID'
  | 'PATH_OUTSIDE_SPACE'
  | 'PATH_CROSS_SPACE'
  | 'PATH_INTERNAL'
  | 'PATH_LINK'
  | 'PATH_NOT_FOUND'
  | 'PATH_NOT_DIRECTORY'
  | 'PATH_ALREADY_EXISTS'
  | 'PATH_PARENT_NOT_DIRECTORY'
  | 'PATH_NOT_READABLE'
  | 'PATH_NOT_WRITABLE'

export interface ProjectPathCheckOptions {
  /** Defaults to 'write'. */
  readonly access?: ProjectPathAccess
  /** 'existing' requires a directory; 'create' requires a not-yet-existing leaf. */
  readonly mode?: ProjectPathMode
  /**
   * B = S/workbench. Inside the data root only S/workspace (and its
   * descendants) is allowed; explicitly selected external ordinary
   * directories are also allowed after the same safety checks.
   */
  readonly businessRoot?: string
  /** Alternative to businessRoot: R together with spaceId. */
  readonly dataRoot?: string
  readonly spaceId?: string
}

export interface ProjectPathOk {
  readonly ok: true
  readonly access: ProjectPathAccess
  /** Canonical backend path (realpath of the nearest existing ancestor + tail). */
  readonly canonicalPath: string
  readonly displayName: string
  readonly exists: boolean
  readonly writable: boolean
}

export interface ProjectPathFailure {
  readonly ok: false
  readonly code: ProjectPathReasonCode
  readonly message: string
  readonly canonicalPath: null
}

export type ProjectPathResult = ProjectPathOk | ProjectPathFailure

const RESERVED_SEGMENTS = new Set([
  '.spaces-registry.json',
  '.spaces-registry.lock',
  '.runtime.lock',
  '.workbench-v2-root.json',
  '.workbench-v2-root.lock',
  '.workbench-v2-space.json',
  'dsh-home',
])

function fail(code: ProjectPathReasonCode, message: string): ProjectPathFailure {
  return { ok: false, code, message, canonicalPath: null }
}

function pathKey(value: string): string {
  return process.platform === 'win32' ? value.toLowerCase() : value
}

/** True only when child is a strict descendant of parent (case-aware on Windows). */
export function isStrictlyInside(parent: string, child: string): boolean {
  const rel = relative(parent, child)
  return rel !== '' && rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel)
}

function isInsideOrEqual(parent: string, child: string): boolean {
  return pathKey(parent) === pathKey(child) || isStrictlyInside(parent, child)
}

function hasReservedSegment(value: string): boolean {
  return value.split(/[\\/]+/).some((segment) => RESERVED_SEGMENTS.has(segment.toLowerCase()))
}

interface Boundaries {
  readonly spaceRoot: string
  readonly dataRoot: string
  readonly businessRoot: string
  readonly workspaceRoot: string
}

function resolveBoundaries(options: ProjectPathCheckOptions): Boundaries | null {
  let spaceRoot: string
  let dataRoot: string
  if (options.businessRoot !== undefined) {
    if (typeof options.businessRoot !== 'string' || !isAbsolute(options.businessRoot)) return null
    spaceRoot = dirname(resolve(options.businessRoot))
    if (options.dataRoot !== undefined && options.spaceId !== undefined) {
      if (typeof options.dataRoot !== 'string' || !isAbsolute(options.dataRoot) || typeof options.spaceId !== 'string') return null
      dataRoot = resolve(options.dataRoot)
      const expected = join(dataRoot, 'spaces', options.spaceId)
      if (pathKey(expected) !== pathKey(spaceRoot)) return null
    } else {
      dataRoot = basename(dirname(spaceRoot)) === 'spaces' ? dirname(dirname(spaceRoot)) : dirname(spaceRoot)
    }
  } else if (options.dataRoot !== undefined && options.spaceId !== undefined) {
    if (typeof options.dataRoot !== 'string' || !isAbsolute(options.dataRoot)
      || typeof options.spaceId !== 'string' || !/^[A-Za-z0-9._-]{1,160}$/.test(options.spaceId)) return null
    dataRoot = resolve(options.dataRoot)
    spaceRoot = join(dataRoot, 'spaces', options.spaceId)
  } else {
    return null
  }
  return {
    spaceRoot,
    dataRoot,
    businessRoot: join(spaceRoot, 'workbench'),
    workspaceRoot: join(spaceRoot, 'workspace'),
  }
}

interface Candidate {
  readonly canonicalPath: string
  readonly exists: boolean
  readonly nearest: string
  readonly nearestCanonical: string
}

/**
 * Resolve the real path of the nearest existing ancestor and append the
 * non-existing tail. This is what catches a junction in a parent even when the
 * leaf directory does not exist yet.
 */
function canonicalCandidate(input: string): Candidate | null {
  let current = input
  const tail: string[] = []
  while (true) {
    try {
      lstatSync(current)
      const real = realpathSync.native(current)
      return {
        canonicalPath: tail.length === 0 ? real : join(real, ...tail),
        exists: tail.length === 0,
        nearest: current,
        nearestCanonical: real,
      }
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code
      if (code !== 'ENOENT' && code !== 'ENOTDIR') return null
      const parent = dirname(current)
      if (parent === current) return null
      tail.unshift(basename(current))
      current = parent
    }
  }
}

function isLink(path: string): boolean {
  try { return lstatSync(path).isSymbolicLink() } catch { return false }
}

/** Any symlink/junction at or below workspaceRoot is refused, even if it points inside. */
function pathHasLink(workspaceRoot: string, resolvedPath: string): boolean {
  if (isLink(workspaceRoot)) return true
  const rel = relative(workspaceRoot, resolvedPath)
  if (rel === '' || rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel)) return false
  let cursor = workspaceRoot
  for (const part of rel.split(sep).filter(Boolean)) {
    cursor = join(cursor, part)
    if (isLink(cursor)) return true
  }
  return false
}

/** External paths are checked from the filesystem root so no ancestor alias is trusted. */
function pathHasLinkFromRoot(resolvedPath: string): boolean {
  const root = parsePath(resolvedPath).root
  if (isLink(root)) return true
  const rel = relative(root, resolvedPath)
  if (rel === '' || rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel)) return false
  let cursor = root
  for (const part of rel.split(sep).filter(Boolean)) {
    cursor = join(cursor, part)
    if (isLink(cursor)) return true
  }
  return false
}

interface CanonicalRoots {
  readonly workspace: string
  readonly space: string
  readonly data: string
}

type Location =
  | { readonly ok: true; readonly insideWorkspace: boolean }
  | { readonly ok: false; readonly code: ProjectPathReasonCode; readonly message: string }

/**
 * Authorized locations are S/workspace (including itself) and explicitly
 * selected external ordinary directories. Internal data-root locations, other
 * spaces, home, disk roots and ancestors containing home/dataRoot are refused.
 */
function classifyCanonical(canonical: string, roots: CanonicalRoots): Location {
  if (isInsideOrEqual(roots.data, canonical)) {
    if (hasReservedSegment(canonical)) return { ok: false, code: 'PATH_RESERVED', message: '目录指向工作台保留位置' }
    if (isInsideOrEqual(roots.workspace, canonical)) return { ok: true, insideWorkspace: true }
    if (isInsideOrEqual(roots.space, canonical)) return { ok: false, code: 'PATH_INTERNAL', message: '不能关联空间内部数据目录' }
    if (isStrictlyInside(join(roots.data, 'spaces'), canonical)) {
      return { ok: false, code: 'PATH_CROSS_SPACE', message: '不能关联另一个空间或其他空间的目录' }
    }
    return { ok: false, code: 'PATH_INTERNAL', message: '不能关联数据根内部目录' }
  }
  if (hasReservedSegment(canonical)) return { ok: false, code: 'PATH_RESERVED', message: '目录指向工作台保留位置' }
  if (pathKey(parsePath(canonical).root) === pathKey(canonical)) {
    return { ok: false, code: 'PATH_ROOT_FORBIDDEN', message: '不能关联磁盘根目录' }
  }
  let home: string | null = null
  try { home = realpathSync.native(resolve(homedir())) } catch { /* homedir is best effort */ }
  if (home !== null) {
    if (pathKey(home) === pathKey(canonical)) {
      return { ok: false, code: 'PATH_HOME_FORBIDDEN', message: '不能把用户主目录整体作为项目目录' }
    }
    if (isStrictlyInside(canonical, home)) {
      return { ok: false, code: 'PATH_UNSAFE', message: '不能关联包含用户主目录的上级目录' }
    }
  }
  if (isStrictlyInside(canonical, roots.data)) {
    return { ok: false, code: 'PATH_UNSAFE', message: '不能关联包含工作台数据根的上级目录' }
  }
  return { ok: true, insideWorkspace: false }
}

function canRead(path: string): boolean {
  try { accessSync(path, constants.R_OK); return true } catch { return false }
}

function canWrite(path: string): boolean {
  try {
    const info = statSync(path)
    if (!info.isDirectory()) return false
    // On Windows accessSync(W_OK) ignores directory ACLs and may accept a
    // read-only directory; the mode write bits are the portable signal we have.
    if ((info.mode & 0o222) === 0) return false
    accessSync(path, constants.W_OK)
    return true
  } catch {
    return false
  }
}

/**
 * Validate a user-selected project directory without creating or modifying
 * anything. All failures carry a stable, path-free reason code.
 */
export function checkProjectPath(rawPath: unknown, options: ProjectPathCheckOptions = {}): ProjectPathResult {
  const access = options.access ?? 'write'
  const mode = options.mode ?? 'existing'
  if (access !== 'read' && access !== 'write') return fail('PATH_INVALID', '目录访问方式无效')
  if (mode !== 'existing' && mode !== 'create') return fail('PATH_INVALID', '目录检查方式无效')
  if (typeof rawPath !== 'string') return fail('PATH_INVALID', '目录路径必须是文本')
  const raw = rawPath.trim()
  if (raw.length === 0 || raw.length > 4096 || /[\u0000-\u001f\u007f]/.test(raw)) {
    return fail('PATH_INVALID', '目录路径为空、过长或包含控制字符')
  }
  if (/^(\\\\|\/\/)/.test(raw)) return fail('PATH_UNSAFE', '不接受 UNC 或设备路径')
  if (raw.split(/[\\/]+/).some((segment) => segment === '..')) {
    return fail('PATH_TRAVERSAL', '目录路径不得包含向上穿越段')
  }
  if (!isAbsolute(raw)) return fail('PATH_NOT_ABSOLUTE', '目录路径必须是绝对路径')
  let resolved: string
  try { resolved = resolve(raw) } catch { return fail('PATH_INVALID', '目录路径无法解析') }
  if (parsePath(resolved).root === resolved) return fail('PATH_ROOT_FORBIDDEN', '不能关联磁盘根目录')
  try {
    if (pathKey(resolved) === pathKey(resolve(homedir()))) return fail('PATH_HOME_FORBIDDEN', '不能把用户主目录整体作为项目目录')
  } catch { /* homedir is best effort */ }

  const boundaries = resolveBoundaries(options)
  if (boundaries === null) return fail('PATH_BOUNDARY_INVALID', '缺少有效的空间边界，已拒绝目录校验')
  if (hasReservedSegment(resolved)) return fail('PATH_RESERVED', '目录指向工作台保留位置')

  const candidate = canonicalCandidate(resolved)
  if (candidate === null) return fail('PATH_UNRESOLVED', '无法解析所选目录的真实位置')
  const canonical = candidate.canonicalPath
  if (hasReservedSegment(canonical)) return fail('PATH_RESERVED', '目录指向工作台保留位置')

  const workspaceCanonical = canonicalCandidate(boundaries.workspaceRoot)?.canonicalPath
  const spaceCanonical = canonicalCandidate(boundaries.spaceRoot)?.canonicalPath
  const dataCanonical = canonicalCandidate(boundaries.dataRoot)?.canonicalPath
  if (workspaceCanonical === undefined || spaceCanonical === undefined || dataCanonical === undefined) {
    return fail('PATH_BOUNDARY_INVALID', '空间边界无法核验，已拒绝目录校验')
  }
  const roots: CanonicalRoots = { workspace: workspaceCanonical, space: spaceCanonical, data: dataCanonical }
  const location = classifyCanonical(canonical, roots)
  if (!location.ok) return fail(location.code, location.message)

  // Boundary check first (a link escaping the authorized area is reported as
  // such), then reject any remaining link so later checks never use an alias.
  if (location.insideWorkspace) {
    if (pathHasLink(boundaries.workspaceRoot, resolved)) return fail('PATH_LINK', '目录路径包含符号链接或目录联接')
  } else if (pathHasLinkFromRoot(resolved)) {
    return fail('PATH_LINK', '目录路径包含符号链接或目录联接')
  }

  if (mode === 'create') {
    if (candidate.exists) return fail('PATH_ALREADY_EXISTS', '目标目录已存在，不能覆盖或代管')
    const nearestLocation = classifyCanonical(candidate.nearestCanonical, roots)
    if (!nearestLocation.ok) return fail(nearestLocation.code, nearestLocation.message)
    if (location.insideWorkspace && !isInsideOrEqual(workspaceCanonical, candidate.nearestCanonical)) {
      return fail('PATH_INTERNAL', '目标目录的父级不在当前空间工作目录内')
    }
    if (!location.insideWorkspace && nearestLocation.insideWorkspace) {
      return fail('PATH_INTERNAL', '目标目录的父级不在允许的外部目录内')
    }
    let nearestInfo
    try { nearestInfo = statSync(candidate.nearest) } catch { return fail('PATH_UNRESOLVED', '无法读取目标目录的父级') }
    if (!nearestInfo.isDirectory()) return fail('PATH_PARENT_NOT_DIRECTORY', '目标目录的父级不是文件夹')
    if (!canRead(candidate.nearest)) return fail('PATH_NOT_READABLE', '无法读取目标目录的父级')
    const writable = canWrite(candidate.nearest)
    if (access === 'write' && !writable) return fail('PATH_NOT_WRITABLE', '目标目录的父级不可写')
    return { ok: true, access, canonicalPath: canonical, displayName: basename(canonical), exists: false, writable }
  }

  let info
  try { info = statSync(canonical) } catch (error) {
    const code = (error as NodeJS.ErrnoException).code
    if (code === 'ENOENT' || code === 'ENOTDIR') return fail('PATH_NOT_FOUND', '所选目录不存在或已失联')
    return fail('PATH_UNRESOLVED', '无法读取所选目录')
  }
  if (!info.isDirectory()) return fail('PATH_NOT_DIRECTORY', '所选路径不是文件夹')
  if (!canRead(canonical)) return fail('PATH_NOT_READABLE', '所选目录不可读')
  const writable = canWrite(canonical)
  if (access === 'write' && !writable) return fail('PATH_NOT_WRITABLE', '所选目录只读或当前身份不可写')
  return { ok: true, access, canonicalPath: canonical, displayName: basename(canonical), exists: true, writable }
}
