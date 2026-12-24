/**
 * Offline backup / preview / restore / move helper for MyBrain + No996 Memory
 * Engine runtime state (M08). Run only while the workbench is stopped: the
 * files are the source of truth and a running service may still hold state in
 * memory. Backups never include DSH profiles, credentials or search caches.
 */
import { createHash, randomUUID } from 'node:crypto'
import { copyFile, mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { atomicWriteFile } from '../brain/fs.ts'

export const MEMORY_BACKUP_SCHEMA = 'no996-memory-backup/v1'

export interface BackupFileRecord {
  path: string
  size: number
  sha256: string
}

export interface BackupSummary {
  library: { revision: number; documents: number; activeDocuments: number; pendingProposals: number }
  engine: { present: boolean; settingsRevision: number; bindings: number; traces: number; candidates: number }
}

export interface MemoryBackupManifest {
  schema: typeof MEMORY_BACKUP_SCHEMA
  createdAt: string
  files: BackupFileRecord[]
  summary: BackupSummary
}

export interface BackupVerification {
  ok: boolean
  manifest: MemoryBackupManifest | null
  errors: string[]
}

export interface RestorePreview {
  ok: boolean
  errors: string[]
  conflicts: string[]
  canRestore: boolean
  manifest: MemoryBackupManifest | null
  backup: BackupSummary | null
  current: BackupSummary | null
}

export interface RestoreResult {
  ok: true
  restoredFiles: number
  safetyBackupDir: string | null
  summary: BackupSummary
}

const ENGINE_STATE_REL = join('workbench', 'memory-engine', 'state.json')

async function sha256(filePath: string): Promise<string> {
  return createHash('sha256').update(await readFile(filePath)).digest('hex')
}

async function collectFiles(dir: string, base: string, out: string[] = []): Promise<string[]> {
  let entries
  try {
    entries = await readdir(dir, { withFileTypes: true })
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return out
    throw error
  }
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    const abs = join(dir, entry.name)
    if (entry.isDirectory()) await collectFiles(abs, base, out)
    else if (entry.isFile() && !entry.name.endsWith('.tmp')) out.push(relative(base, abs))
  }
  return out
}

async function readJson(filePath: string): Promise<Record<string, unknown> | null> {
  try {
    const parsed: unknown = JSON.parse(await readFile(filePath, 'utf8'))
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null
  } catch {
    return null
  }
}

async function summarizeRoot(rootDir: string): Promise<BackupSummary> {
  const root = resolve(rootDir)
  const brain = await readJson(join(root, 'MyBrain', '.brain', 'state.json'))
  const docs = brain && brain.documents && typeof brain.documents === 'object' ? Object.values(brain.documents as Record<string, { status?: string }>) : []
  const proposals = brain && brain.proposals && typeof brain.proposals === 'object' ? Object.values(brain.proposals as Record<string, { status?: string }>) : []
  const engine = await readJson(join(root, ENGINE_STATE_REL))
  const settings = engine && engine.settings && typeof engine.settings === 'object' ? (engine.settings as { revision?: number }) : null
  return {
    library: {
      revision: brain && typeof brain.snapshotRevision === 'number' ? brain.snapshotRevision : 0,
      documents: docs.length,
      activeDocuments: docs.filter((d) => d?.status === 'active').length,
      pendingProposals: proposals.filter((p) => p?.status === 'pending').length,
    },
    engine: {
      present: engine !== null,
      settingsRevision: settings && typeof settings.revision === 'number' ? settings.revision : 0,
      bindings: engine?.bindings && typeof engine.bindings === 'object' ? Object.keys(engine.bindings).length : 0,
      traces: Array.isArray(engine?.traces) ? engine.traces.length : 0,
      candidates: Array.isArray(engine?.candidates) ? engine.candidates.length : 0,
    },
  }
}

function safeRelative(rel: string): string | null {
  if (typeof rel !== 'string' || rel.length === 0 || isAbsolute(rel)) return null
  const normalized = rel.split(/[\\/]+/).join(sep)
  const resolved = resolve('/', normalized)
  if (resolved.includes('..')) return null
  // Only the two documented backup scopes may be restored.
  const posix = normalized.split(sep).join('/')
  if (!posix.startsWith('MyBrain/') && posix !== 'workbench/memory-engine/state.json') return null
  return normalized
}

/** Create a self-contained directory backup of the library and engine state. */
export async function createBackup(rootDir: string, targetDir: string): Promise<MemoryBackupManifest> {
  const root = resolve(rootDir)
  const target = resolve(targetDir)
  const myBrainDir = join(root, 'MyBrain')
  if (target === root || target === myBrainDir || target.startsWith(`${myBrainDir}${sep}`) || target === join(root, ENGINE_STATE_REL)) {
    // A backup inside the library or on top of the engine state could be moved/overwritten by a restore.
    throw new Error('BACKUP_TARGET_INSIDE_ROOT')
  }
  if (existsSync(target)) throw new Error('BACKUP_TARGET_EXISTS')
  await mkdir(dirname(target), { recursive: true })
  const staging = `${target}.tmp-${randomUUID().slice(0, 8)}`
  await mkdir(staging, { recursive: true })
  try {
    const rels: string[] = []
    await collectFiles(join(root, 'MyBrain'), root, rels)
    for (const rel of rels) {
      const abs = join(root, rel)
      const dest = join(staging, rel)
      await mkdir(dirname(dest), { recursive: true })
      await copyFile(abs, dest)
    }
    const engineAbs = join(root, ENGINE_STATE_REL)
    if (existsSync(engineAbs)) {
      const dest = join(staging, ENGINE_STATE_REL)
      await mkdir(dirname(dest), { recursive: true })
      await copyFile(engineAbs, dest)
      rels.push(ENGINE_STATE_REL)
    }
    const files: BackupFileRecord[] = []
    for (const rel of rels.sort()) {
      const abs = join(staging, rel)
      files.push({ path: rel.split(sep).join('/'), size: (await stat(abs)).size, sha256: await sha256(abs) })
    }
    const manifest: MemoryBackupManifest = {
      schema: MEMORY_BACKUP_SCHEMA,
      createdAt: new Date().toISOString(),
      files,
      summary: await summarizeRoot(root),
    }
    await writeFile(join(staging, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8')
    await rename(staging, target)
    return manifest
  } catch (error) {
    await rm(staging, { recursive: true, force: true }).catch(() => undefined)
    throw error
  }
}

export async function verifyBackup(backupDir: string): Promise<BackupVerification> {
  const dir = resolve(backupDir)
  const errors: string[] = []
  const manifest = (await readJson(join(dir, 'manifest.json'))) as unknown as MemoryBackupManifest | null
  if (!manifest || manifest.schema !== MEMORY_BACKUP_SCHEMA || !Array.isArray(manifest.files) || !manifest.summary) {
    return { ok: false, manifest: null, errors: ['MANIFEST_INVALID'] }
  }
  const seen = new Set<string>()
  for (const record of manifest.files) {
    const rel = safeRelative(record.path)
    if (!rel) {
      errors.push(`PATH_INVALID:${record.path}`)
      continue
    }
    const key = rel.split(sep).join('/')
    if (seen.has(key)) {
      errors.push(`PATH_DUPLICATE:${key}`)
      continue
    }
    seen.add(key)
    const abs = join(dir, rel)
    try {
      const info = await stat(abs)
      if (info.size !== record.size) errors.push(`SIZE_MISMATCH:${key}`)
      else if ((await sha256(abs)) !== record.sha256) errors.push(`HASH_MISMATCH:${key}`)
    } catch {
      errors.push(`FILE_MISSING:${key}`)
    }
  }
  // Parse the essential JSON files so a checksum-valid but unusable bundle is rejected.
  const brainRel = 'MyBrain/.brain/state.json'
  if (seen.has(brainRel) && !(await readJson(join(dir, brainRel)))) errors.push('BRAIN_STATE_INVALID')
  if (seen.has('workbench/memory-engine/state.json') && !(await readJson(join(dir, 'workbench/memory-engine/state.json')))) {
    errors.push('ENGINE_STATE_INVALID')
  }
  return { ok: errors.length === 0, manifest, errors }
}

export async function previewRestore(
  backupDir: string,
  targetRootDir: string,
  options: { force?: boolean } = {},
): Promise<RestorePreview> {
  const verification = await verifyBackup(backupDir)
  if (!verification.ok || !verification.manifest) {
    return { ok: false, errors: verification.errors, conflicts: [], canRestore: false, manifest: null, backup: null, current: null }
  }
  const current = await summarizeRoot(targetRootDir)
  const backup = verification.manifest.summary
  const conflicts: string[] = []
  if (current.library.revision > backup.library.revision) conflicts.push('TARGET_LIBRARY_NEWER')
  if (current.library.documents > 0 && backup.library.documents === 0) conflicts.push('TARGET_HAS_DATA_BACKUP_EMPTY')
  return {
    ok: true,
    errors: [],
    conflicts,
    canRestore: conflicts.length === 0 || options.force === true,
    manifest: verification.manifest,
    backup,
    current,
  }
}

async function copyManifestFiles(backupDir: string, manifest: MemoryBackupManifest, targetRoot: string): Promise<number> {
  const staging = join(targetRoot, `.memory-restore-${randomUUID().slice(0, 8)}`)
  let count = 0
  try {
    for (const record of manifest.files) {
      const rel = safeRelative(record.path)
      if (!rel) throw new Error('BACKUP_PATH_INVALID')
      const dest = join(staging, rel)
      await mkdir(dirname(dest), { recursive: true })
      await copyFile(join(backupDir, rel), dest)
      count += 1
    }
    // Swap the library directory and engine state into place.
    const targetBrain = join(targetRoot, 'MyBrain')
    const targetEngine = join(targetRoot, ENGINE_STATE_REL)
    const stagedBrain = join(staging, 'MyBrain')
    const stagedEngine = join(staging, ENGINE_STATE_REL)
    const hasBrain = manifest.files.some((f) => f.path.startsWith('MyBrain/'))
    const hasEngine = manifest.files.some((f) => f.path === 'workbench/memory-engine/state.json')
    const oldBrain = join(staging, '__old_MyBrain')
    if (existsSync(targetBrain)) await rename(targetBrain, oldBrain)
    try {
      if (hasBrain) await rename(stagedBrain, targetBrain)
      if (hasEngine) {
        await mkdir(dirname(targetEngine), { recursive: true })
        await atomicWriteFile(targetEngine, await readFile(stagedEngine, 'utf8'))
      } else if (existsSync(targetEngine)) {
        await rm(targetEngine, { force: true })
      }
    } catch (error) {
      // Best effort rollback of the directory swap.
      if (hasBrain && existsSync(targetBrain)) await rm(targetBrain, { recursive: true, force: true }).catch(() => undefined)
      if (existsSync(oldBrain)) await rename(oldBrain, targetBrain).catch(() => undefined)
      throw error
    }
    return count
  } finally {
    await rm(staging, { recursive: true, force: true }).catch(() => undefined)
  }
}

/** Restore into an existing or a brand-new data root. Must only run while the workbench is stopped. */
export async function restoreBackup(
  backupDir: string,
  targetRootDir: string,
  options: { confirm: boolean; force?: boolean },
): Promise<RestoreResult> {
  if (options.confirm !== true) throw new Error('RESTORE_CONFIRMATION_REQUIRED')
  const backupResolved = resolve(backupDir)
  const targetRoot = resolve(targetRootDir)
  const preview = await previewRestore(backupResolved, targetRoot, { force: options.force })
  if (!preview.ok || !preview.manifest || !preview.canRestore) {
    throw new Error(`RESTORE_PREVIEW_FAILED:${[...preview.errors, ...preview.conflicts].join(',') || 'UNKNOWN'}`)
  }
  const current = preview.current
  const hasCurrentData =
    current !== null && (current.library.documents > 0 || current.library.revision > 0 || current.engine.present)
  let safetyBackupDir: string | null = null
  if (hasCurrentData) {
    safetyBackupDir = join(targetRoot, 'workbench', 'memory-engine', 'backups', `pre-restore-${new Date().toISOString().replace(/[:.]/g, '-')}`)
    try {
      await createBackup(targetRoot, safetyBackupDir)
    } catch (error) {
      if (String((error as Error).message) === 'BACKUP_TARGET_EXISTS') {
        safetyBackupDir = `${safetyBackupDir}-${randomUUID().slice(0, 6)}`
        await createBackup(targetRoot, safetyBackupDir)
      } else throw error
    }
  }
  const restoredFiles = await copyManifestFiles(backupResolved, preview.manifest, targetRoot)
  return { ok: true, restoredFiles, safetyBackupDir, summary: preview.backup! }
}
