import { closeSync, constants, fstatSync, lstatSync, openSync, readFileSync, readdirSync, realpathSync, statSync, type Dirent, type Stats } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, isAbsolute, join, parse as parsePath, relative, resolve } from 'node:path'
import type { WorkbenchCatalog } from './catalog.ts'
import { READABLE_EXTENSIONS, decodeAndExtract, errnoCode, extractEdges, fileRefFor, hasSensitiveSegment, isInside, isSensitiveName, normalizeRelative, overlaps, pathKey, safeFilename, samePath, sha256, sourceIdFor, suggestCategory, versionForHash, type DiscoveredFile, type Failure, type GrantRow, type ScanOutcome } from './grants-model.ts'


/** Canonicalize through the nearest existing ancestor, so junction/device aliases cannot hide a protected target. */
function canonicalBoundaryPath(path: string): string | null {
  let current = resolve(path)
  const tail: string[] = []
  while (true) {
    try {
      lstatSync(current)
      const real = realpathSync.native(current)
      return tail.length === 0 ? real : join(real, ...tail)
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

export function boundaryError(catalog: WorkbenchCatalog, path: string): string | null {
  const target = canonicalBoundaryPath(path)
  if (target === null) return 'GRANT_UNREADABLE'
  if (parsePath(target).root === target) return 'GRANT_UNSAFE_ROOT'
  let home: string | null = null
  try { home = canonicalBoundaryPath(homedir()) } catch { /* best effort */ }
  if (home !== null && isInside(target, home)) return 'GRANT_UNSAFE_ROOT'
  const dshHome = process.env.DSH_HOME
  const resolvedDshHome = typeof dshHome === 'string' && isAbsolute(dshHome) ? canonicalBoundaryPath(dshHome) : null
  if (resolvedDshHome !== null && overlaps(target, resolvedDshHome)) return 'GRANT_UNSAFE_ROOT'
  const business = canonicalBoundaryPath(catalog.paths.root) ?? resolve(catalog.paths.root)
  if (overlaps(target, business)) return 'GRANT_INSIDE_BUSINESS_DATA'
  const spaceRoot = dirname(business)
  const spacesRoot = dirname(spaceRoot)
  const workspaceRoot = canonicalBoundaryPath(join(spaceRoot, 'workspace')) ?? join(spaceRoot, 'workspace')
  if (basename(spacesRoot).toLowerCase() === 'spaces' && isInside(spacesRoot, target)) {
    const rel = relative(spacesRoot, target)
    const first = rel.split(/[\\/]+/).find(Boolean)
    if (first === undefined) return 'GRANT_INSIDE_BUSINESS_DATA'
    if (first !== catalog.spaceId) return 'GRANT_CROSS_SPACE'
    if (!isInside(workspaceRoot, target)) return 'GRANT_SENSITIVE_PATH'
  }
  const parts = target.split(/[\\/]+/)
  for (let i = 0; i + 2 < parts.length; i += 1) {
    if (parts[i].toLowerCase() === 'spaces' && parts[i + 2].toLowerCase() === 'workbench' && parts[i + 1] !== catalog.spaceId) {
      return 'GRANT_CROSS_SPACE'
    }
  }
  if (hasSensitiveSegment(target)) return 'GRANT_SENSITIVE_PATH'
  return null
}

export function validateDirectory(catalog: WorkbenchCatalog, rawPath: string): { ok: true; real: string } | Failure {
  if (typeof rawPath !== 'string' || !rawPath.trim() || rawPath.includes('\0') || !isAbsolute(rawPath)) {
    return { ok: false, code: 'GRANT_PATH_INVALID', message: '授权目录必须是显式绝对路径' }
  }
  const lexical = resolve(rawPath.trim())
  const boundary = boundaryError(catalog, lexical)
  if (boundary !== null) return { ok: false, code: boundary, message: '授权目录越界或位于受保护的敏感位置' }
  let info: Stats
  try { info = lstatSync(lexical) } catch (error) {
    return { ok: false, code: errnoCode(error) === 'ENOENT' ? 'GRANT_NOT_FOUND' : 'GRANT_UNREADABLE', message: '授权目录不存在或不可读' }
  }
  if (info.isSymbolicLink()) return { ok: false, code: 'GRANT_SYMLINK', message: '授权目录不能是符号链接或目录联接' }
  if (!info.isDirectory()) return { ok: false, code: 'GRANT_NOT_DIRECTORY', message: '授权路径不是文件夹' }
  let real: string
  try { real = realpathSync.native(lexical) } catch { return { ok: false, code: 'GRANT_UNREADABLE', message: '无法解析授权目录真实路径' } }
  if (!statSync(real).isDirectory()) return { ok: false, code: 'GRANT_NOT_DIRECTORY', message: '授权路径不是文件夹' }
  const realBoundary = boundaryError(catalog, real)
  if (realBoundary !== null) return { ok: false, code: realBoundary, message: '授权目录真实路径越界或位于受保护的敏感位置' }
  return { ok: true, real }
}

export function validateExistingGrant(catalog: WorkbenchCatalog, grant: GrantRow): { ok: true; real: string } | Failure {
  const boundary = boundaryError(catalog, grant.path_real)
  if (boundary !== null) return { ok: false, code: boundary, message: '授权目录真实路径越界或位于受保护的敏感位置' }
  let info: Stats
  try { info = lstatSync(grant.path_real) } catch (error) {
    return { ok: false, code: errnoCode(error) === 'ENOENT' ? 'GRANT_NOT_FOUND' : 'GRANT_UNREADABLE', message: '授权目录已失联或不可读' }
  }
  if (info.isSymbolicLink() || !info.isDirectory()) return { ok: false, code: 'GRANT_PATH_CHANGED', message: '授权目录已变为链接或非目录' }
  let real: string
  try { real = realpathSync.native(grant.path_real) } catch { return { ok: false, code: 'GRANT_UNREADABLE', message: '无法解析授权目录真实路径' } }
  if (!samePath(real, grant.path_real)) return { ok: false, code: 'GRANT_PATH_CHANGED', message: '授权目录真实路径已变化' }
  const realBoundary = boundaryError(catalog, real)
  if (realBoundary !== null) return { ok: false, code: realBoundary, message: '授权目录真实路径越界或位于受保护的敏感位置' }
  return { ok: true, real }
}


export function readContainedFile(rootReal: string, rel: string, maxBytes: number): { ok: true; data: Buffer } | { ok: false; code: string; reason: string } {
  const full = resolve(rootReal, ...rel.split('/'))
  if (!isInside(rootReal, full) || samePath(rootReal, full)) return { ok: false, code: 'FILE_ESCAPE', reason: 'path-outside-grant' }
  let info: Stats
  try { info = lstatSync(full) } catch (error) {
    return { ok: false, code: 'FILE_MISSING', reason: errnoCode(error) === 'ENOENT' ? 'file-missing' : 'file-unreadable' }
  }
  if (info.isSymbolicLink()) return { ok: false, code: 'FILE_SYMLINK', reason: 'symlink-not-followed' }
  if (!info.isFile()) return { ok: false, code: 'FILE_NOT_REGULAR', reason: 'not-a-regular-file' }
  if (info.size > maxBytes) return { ok: false, code: 'FILE_TOO_LARGE', reason: 'file-too-large' }
  let real: string
  try { real = realpathSync.native(full) } catch { return { ok: false, code: 'FILE_UNREADABLE', reason: 'file-unreadable' } }
  if (!isInside(rootReal, real)) return { ok: false, code: 'FILE_SYMLINK', reason: 'symlink-escape' }
  let fd: number | null = null
  try {
    fd = openSync(real, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0))
    const fstat = fstatSync(fd)
    if (!fstat.isFile()) return { ok: false, code: 'FILE_NOT_REGULAR', reason: 'not-a-regular-file' }
    if (fstat.size > maxBytes) return { ok: false, code: 'FILE_TOO_LARGE', reason: 'file-too-large' }
    return { ok: true, data: readFileSync(fd) }
  } catch (error) {
    return { ok: false, code: 'FILE_UNREADABLE', reason: errnoCode(error) === 'ENOENT' ? 'file-missing' : 'file-unreadable' }
  } finally {
    if (fd !== null) { try { closeSync(fd) } catch { /* already closed */ } }
  }
}


export function skippedOutcome(reason: string): ScanOutcome {
  return { kind: 'skipped', version: 'unavailable', contentHash: '', firstLine: '', lastLine: '', category: null, skipReason: reason }
}
export function skippedFile(grant: GrantRow, rel: string, name: string, reason: string): DiscoveredFile {
  return { grant, rel, sourceId: sourceIdFor(grant.grant_id, rel), fileRef: fileRefFor(grant.grant_id, rel), filename: safeFilename(name), fullPath: null, size: 0, skipReason: reason }
}
export function discoverGrantFiles(grant: GrantRow, rootReal: string, out: DiscoveredFile[], seen: Set<string>): void {
  const visit = (dir: string, prefix: string): void => {
    let entries: Dirent<string>[]
    try { entries = readdirSync(dir, { withFileTypes: true }) } catch {
      if (prefix) out.push(skippedFile(grant, prefix, basename(prefix), 'directory-unreadable'))
      return
    }
    entries.sort((a, b) => a.name.localeCompare(b.name))
    for (const entry of entries) {
      if (isSensitiveName(entry.name)) continue
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name
      if (normalizeRelative(rel) === null) { out.push(skippedFile(grant, rel, entry.name, 'unsafe-filename')); continue }
      const full = join(dir, entry.name)
      let info: Stats
      try { info = lstatSync(full) } catch { out.push(skippedFile(grant, rel, entry.name, 'file-unreadable')); continue }
      if (info.isSymbolicLink()) { out.push(skippedFile(grant, rel, entry.name, 'symlink-not-followed')); continue }
      if (info.isDirectory()) {
        let real: string
        try { real = realpathSync.native(full) } catch { out.push(skippedFile(grant, rel, entry.name, 'directory-unreadable')); continue }
        if (!isInside(rootReal, real)) { out.push(skippedFile(grant, rel, entry.name, 'junction-escape')); continue }
        visit(full, rel)
        continue
      }
      if (!info.isFile()) { out.push(skippedFile(grant, rel, entry.name, 'not-a-regular-file')); continue }
      let real: string
      try { real = realpathSync.native(full) } catch { out.push(skippedFile(grant, rel, entry.name, 'file-unreadable')); continue }
      if (!isInside(rootReal, real)) { out.push(skippedFile(grant, rel, entry.name, 'symlink-escape')); continue }
      if (seen.has(pathKey(real))) continue
      seen.add(pathKey(real))
      out.push({ grant, rel, sourceId: sourceIdFor(grant.grant_id, rel), fileRef: fileRefFor(grant.grant_id, rel), filename: safeFilename(entry.name), fullPath: full, size: info.size, skipReason: null })
    }
  }
  visit(rootReal, '')
}

export function scanDiscoveredFile(file: DiscoveredFile, maxBytes: number): ScanOutcome {
  if (file.skipReason !== null) return skippedOutcome(file.skipReason)
  const originalName = file.rel.slice(file.rel.lastIndexOf('/') + 1)
  const ext = originalName.slice(originalName.lastIndexOf('.')).toLowerCase()
  if (!READABLE_EXTENSIONS.has(ext)) return skippedOutcome('unsupported-type')
  if (file.size > maxBytes) return skippedOutcome('file-too-large')
  if (file.fullPath === null) return skippedOutcome('file-unreadable')
  const read = readContainedFile(file.grant.path_real, file.rel, maxBytes)
  if (!read.ok) return skippedOutcome(read.reason)
  const extracted = decodeAndExtract(read.data, file.filename)
  if (!extracted.ok) return skippedOutcome(extracted.reason)
  const hash = sha256(read.data)
  const edges = extractEdges({ filename: file.filename, firstLine: extracted.firstLine, lastLine: extracted.lastLine })
  if (!edges.ok) return skippedOutcome(edges.reason)
  const suggestion = suggestCategory(edges.edges)
  return { kind: 'pending', version: versionForHash(hash), contentHash: hash, firstLine: extracted.firstLine, lastLine: extracted.lastLine, category: suggestion.category, skipReason: null }
}
