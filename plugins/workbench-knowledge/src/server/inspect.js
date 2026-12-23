/**
 * No996 Workbench Knowledge — read-only directory inspection, write probing,
 * copy-import and suggested copy targets for the setup wizard.
 */
import { existsSync, statSync, unlinkSync, writeFileSync } from 'node:fs'
import { access, copyFile, lstat, mkdir, readFile, readdir, rm, stat } from 'node:fs/promises'
import { basename, dirname, isAbsolute, join, resolve } from 'node:path'
import { FALLBACK_WORKBENCH_DATA_ENV, IMAGE_MIME, LOCK_FILE, MARKDOWN_EXT, MAX_TEXT_BYTES, META_DIR, STATE_FILE, TEXT_EXT, TOP_DIRS, WORKBENCH_DATA_ENV } from './config.js'
import { KnowledgeError } from './errors.js'
import { settingsDir } from './root-policy.js'
import { envValue, isPlainObject, isProcessAlive, isWithin, pathExt, readLockFile, samePath } from './util.js'

function nearestExistingDirectory(target) {
  let current = resolve(target)
  for (let i = 0; i < 200; i += 1) {
    try {
      const info = statSync(current)
      return info.isDirectory() ? current : null
    } catch {
      // keep walking up
    }
    const parent = dirname(current)
    if (parent === current) return null
    current = parent
  }
  return null
}

/**
 * Real write probe: create + write + unlink a temp file in `target` (or its
 * nearest existing ancestor when `target` does not exist yet). Never creates
 * directories and always removes the probe file when possible.
 */
export function probeWritableDir(target) {
  try {
    const resolved = resolve(target)
    let dir = null
    if (existsSync(resolved)) {
      const info = statSync(resolved)
      if (!info.isDirectory()) return false
      dir = resolved
    } else {
      dir = nearestExistingDirectory(resolved)
    }
    if (!dir) return false
    const probe = join(dir, `.no996-write-probe-${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2)}.tmp`)
    try {
      writeFileSync(probe, 'probe', { encoding: 'utf8', flag: 'wx' })
    } catch {
      return false
    }
    try { unlinkSync(probe) } catch { /* best effort cleanup */ }
    return true
  } catch {
    return false
  }
}

async function countFilesRecursive(dir) {
  let count = 0
  let entries
  try { entries = await readdir(dir, { withFileTypes: true }) } catch { return 0 }
  for (const entry of entries) {
    if (entry.isSymbolicLink()) continue
    const abs = join(dir, entry.name)
    if (entry.isDirectory()) count += await countFilesRecursive(abs)
    else if (entry.isFile()) count += 1
  }
  return count
}

const KIND_LABELS = {
  'native-complete': '标准知识库',
  'native-partial': '部分初始化的知识库',
  markdown: '普通 Markdown 文件夹',
  mixed: '混合文档文件夹',
  'other-kb': '其他知识库文件夹',
  empty: '空文件夹',
  unsupported: '不支持的文件夹',
}

function suggestCopyTarget(root, env) {
  try {
    const workbench = envValue(env, WORKBENCH_DATA_ENV) || envValue(env, FALLBACK_WORKBENCH_DATA_ENV)
    const base = workbench && isAbsolute(workbench) ? resolve(workbench) : settingsDir(env)
    const kbDir = join(base, '知识库')
    const name = basename(root) || '知识库'
    const conflicts = (candidate) => existsSync(candidate) || samePath(candidate, root) || isWithin(root, candidate) || isWithin(candidate, root)
    let target = join(kbDir, name)
    let suffix = 0
    while (conflicts(target)) {
      suffix += 1
      target = join(kbDir, suffix === 1 ? `${name}-副本` : `${name}-副本${suffix}`)
      if (suffix > 999) return null
    }
    if (!probeWritableDir(kbDir)) return null
    return target
  } catch {
    return null
  }
}

export async function inspectDirectory(root, env = process.env, options = {}) {
  const knownLockIds = options.knownLockInstanceIds instanceof Set ? options.knownLockInstanceIds : new Set()
  const resolved = resolve(root)
  const exists = existsSync(resolved)
  let isDirectory = false
  let info = null
  if (exists) {
    try { info = statSync(resolved); isDirectory = info.isDirectory() } catch { isDirectory = false }
  }
  let readable = false
  if (exists) {
    if (isDirectory) {
      try { await readdir(resolved); readable = true } catch { readable = false }
    } else {
      readable = true
    }
  }
  const writable = isDirectory ? probeWritableDir(resolved) : (exists ? false : probeWritableDir(resolved))
  let stateWritable = false
  if (isDirectory) {
    const metaPath = join(resolved, META_DIR)
    if (existsSync(metaPath)) {
      try { stateWritable = statSync(metaPath).isDirectory() ? probeWritableDir(metaPath) : false } catch { stateWritable = false }
    } else {
      stateWritable = writable
    }
  } else if (!exists) {
    stateWritable = writable
  }
  let lockConflict = false
  let lockInfo = null
  if (isDirectory) {
    const lock = readLockFile(join(resolved, META_DIR, LOCK_FILE))
    if (lock && isProcessAlive(lock.pid)) {
      const ownInstance = typeof lock.instanceId === 'string' && knownLockIds.has(lock.instanceId)
      if (!ownInstance) {
        lockConflict = true
        lockInfo = lock
      }
    }
  }
  const stats = { totalFiles: 0, indexable: 0, markdown: 0, text: 0, otherText: 0, images: 0, binary: 0, excluded: 0, tooLarge: 0, unreadable: 0 }
  const extCounts = new Map()
  let excludedDirFiles = 0
  let tmpFiles = 0
  const presentDirs = []
  if (isDirectory) {
    for (const dir of TOP_DIRS) {
      try {
        const st = await lstat(join(resolved, dir.name))
        if (!st.isSymbolicLink() && st.isDirectory()) presentDirs.push(dir.name)
      } catch { /* missing */ }
    }
  }
  const walkInspect = async (absDir, relDir) => {
    let entries
    try {
      entries = await readdir(absDir, { withFileTypes: true })
    } catch {
      stats.unreadable += 1
      return
    }
    entries.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'))
    for (const entry of entries) {
      if (entry.isSymbolicLink()) continue
      const abs = join(absDir, entry.name)
      const rel = relDir ? `${relDir}/${entry.name}` : entry.name
      let st
      try { st = await lstat(abs) } catch { stats.unreadable += 1; continue }
      if (st.isSymbolicLink()) continue
      if (st.isDirectory()) {
        const lower = entry.name.toLowerCase()
        if (lower === '.git' || lower === 'node_modules' || lower === META_DIR) {
          const count = await countFilesRecursive(abs)
          excludedDirFiles += count
          stats.excluded += count
          stats.totalFiles += count
          continue
        }
        await walkInspect(abs, rel)
      } else if (st.isFile()) {
        stats.totalFiles += 1
        if (entry.name.endsWith('.tmp')) {
          tmpFiles += 1
          stats.excluded += 1
          continue
        }
        const ext = pathExt(entry.name)
        const typeKey = ext || '(none)'
        extCounts.set(typeKey, (extCounts.get(typeKey) || 0) + 1)
        if (IMAGE_MIME.has(ext)) { stats.images += 1; continue }
        if (!TEXT_EXT.has(ext)) { stats.binary += 1; continue }
        if (st.size > MAX_TEXT_BYTES) { stats.tooLarge += 1; continue }
        try {
          await access(abs)
        } catch {
          stats.unreadable += 1
          continue
        }
        stats.indexable += 1
        stats.text += 1
        if (MARKDOWN_EXT.has(ext)) stats.markdown += 1
        else stats.otherText += 1
      }
    }
  }
  if (isDirectory && readable) await walkInspect(resolved, '')
  let hasState = false
  let hasIndex = false
  if (isDirectory) {
    const statePath = join(resolved, META_DIR, STATE_FILE)
    if (existsSync(statePath)) {
      hasState = true
      try {
        const parsed = JSON.parse(await readFile(statePath, 'utf8'))
        hasIndex = Boolean(parsed && (parsed.initialized === true || (isPlainObject(parsed.docs) && Object.keys(parsed.docs).length > 0)))
      } catch {
        hasIndex = false
      }
    }
  }
  const otherKb = isDirectory && ['.obsidian', '.logseq', '.siyuan', '.roam'].some((name) => existsSync(join(resolved, name)))
  let kind
  if (!exists) kind = 'empty'
  else if (!isDirectory) kind = 'unsupported'
  else if (otherKb) kind = 'other-kb'
  else if (hasState && presentDirs.length >= TOP_DIRS.length) kind = 'native-complete'
  else if (hasState || presentDirs.length > 0) kind = 'native-partial'
  else if (stats.indexable > 0) {
    kind = stats.markdown > 0 && stats.otherText === 0 ? 'markdown' : 'mixed'
  } else if (stats.totalFiles === 0) kind = 'empty'
  else kind = 'unsupported'

  let permission
  if (!exists) permission = 'missing'
  else if (!readable) permission = 'denied'
  else if (lockConflict) permission = 'locked'
  else if (isDirectory && writable) permission = 'readwrite'
  else permission = 'readonly'
  const permissionSummaries = {
    missing: '目录不存在，可创建',
    denied: '无法读取该目录',
    locked: '可读取，但正被另一个实例使用',
    readwrite: '可读写',
    readonly: '可读取，暂时无法写入',
  }
  const permissions = {
    readable,
    writable,
    stateWritable,
    lockConflict,
    summary: permissionSummaries[permission] || '目录不可用',
  }

  let recommendedMode
  if (!exists) recommendedMode = 'standard'
  else if (!isDirectory) recommendedMode = 'choose'
  else if (lockConflict) recommendedMode = 'readonly'
  else if (kind === 'native-complete') recommendedMode = writable ? 'attach' : 'readonly'
  else if (kind === 'native-partial') recommendedMode = writable ? 'standard' : 'readonly'
  else if (kind === 'other-kb') recommendedMode = writable ? 'copy' : 'readonly'
  else if (kind === 'empty') recommendedMode = writable ? 'standard' : 'choose'
  else if (kind === 'markdown' || kind === 'mixed') recommendedMode = writable ? 'index' : 'readonly'
  else recommendedMode = 'choose'

  const planMode = recommendedMode === 'standard' || recommendedMode === 'attach' ? 'standard' : 'index'
  const createDirs = planMode === 'standard' && isDirectory || planMode === 'standard' && !exists
    ? TOP_DIRS.map((dir) => dir.name).filter((name) => !presentDirs.includes(name))
    : []
  const createConfig = hasState ? [] : ['.no996/knowledge-state.json']
  const plan = {
    mode: planMode,
    createDirs,
    createConfig,
    modifiesExisting: false,
    willIndex: stats.indexable,
  }
  const fileTypes = [...extCounts.entries()]
    .map(([ext, count]) => ({ ext, count, indexable: TEXT_EXT.has(ext) }))
    .sort((a, b) => b.count - a.count || a.ext.localeCompare(b.ext))
  const excludedRules = [
    { rule: 'node_modules、.git、.no996', count: excludedDirFiles, reason: '系统与依赖目录' },
  ]
  if (tmpFiles > 0) excludedRules.push({ rule: '*.tmp', count: tmpFiles, reason: '临时文件' })

  return {
    root: resolved,
    exists,
    isDirectory,
    permission,
    permissions,
    kind,
    kindLabel: KIND_LABELS[kind] || '文件夹',
    recommendedMode,
    stats,
    fileTypes,
    excludedRules,
    existing: { dirs: presentDirs, config: hasState, index: hasIndex },
    plan,
    copyTarget: suggestCopyTarget(resolved, env),
    lock: lockInfo ? { pid: lockInfo.pid ?? null, instanceId: lockInfo.instanceId ?? null, at: lockInfo.at ?? null } : null,
  }
}

export async function copyImportDirectory(sourceRaw, targetRaw) {
  if (typeof sourceRaw !== 'string' || !sourceRaw.trim() || typeof targetRaw !== 'string' || !targetRaw.trim()) {
    throw new KnowledgeError(400, 'INVALID_INPUT', '需要提供源目录与目标目录')
  }
  const source = resolve(sourceRaw.trim())
  const target = resolve(targetRaw.trim())
  if (samePath(source, target)) throw new KnowledgeError(400, 'TARGET_IS_SOURCE', '目标目录不能与源目录相同')
  if (isWithin(source, target) || isWithin(target, source)) {
    throw new KnowledgeError(400, 'TARGET_NESTED', '目标目录不能与源目录互相嵌套')
  }
  let srcInfo
  try {
    srcInfo = await stat(source)
  } catch {
    throw new KnowledgeError(404, 'SOURCE_MISSING', '源目录不存在')
  }
  if (!srcInfo.isDirectory()) throw new KnowledgeError(400, 'SOURCE_MISSING', '源路径不是文件夹')
  if (existsSync(target)) {
    const error = new KnowledgeError(409, 'TARGET_EXISTS', '目标目录已存在')
    error.suggestedTarget = suggestCopyTarget(source, process.env)
    throw error
  }
  let copiedFiles = 0
  let bytes = 0
  try {
    await mkdir(target, { recursive: true })
    const copyDir = async (srcDir, dstDir, relDir) => {
      const entries = await readdir(srcDir, { withFileTypes: true })
      for (const entry of entries) {
        const rel = relDir ? `${relDir}/${entry.name}` : entry.name
        const lower = entry.name.toLowerCase()
        if (lower === '.git' || lower === 'node_modules') continue
        if (rel === `${META_DIR}/${LOCK_FILE}` || rel === `${META_DIR}/trash` || rel.startsWith(`${META_DIR}/trash/`)) continue
        const src = join(srcDir, entry.name)
        const dst = join(dstDir, entry.name)
        let info
        try { info = await lstat(src) } catch { continue }
        if (info.isSymbolicLink()) continue
        if (info.isDirectory()) {
          await mkdir(dst, { recursive: true })
          await copyDir(src, dst, rel)
        } else if (info.isFile()) {
          await copyFile(src, dst)
          copiedFiles += 1
          bytes += info.size
        }
      }
    }
    await copyDir(source, target, '')
  } catch (error) {
    await rm(target, { recursive: true, force: true }).catch(() => {})
    if (error instanceof KnowledgeError) throw error
    if (error?.code === 'EEXIST') throw new KnowledgeError(409, 'TARGET_EXISTS', '目标目录已存在')
    throw new KnowledgeError(500, 'COPY_FAILED', '复制文件夹失败')
  }
  return { ok: true, target, copiedFiles, bytes }
}
