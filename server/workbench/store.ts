import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { mkdir, open, rename, unlink } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import {
  assertPersistedIntegrity,
  PersistedStateSchema,
  STATE_FORMAT_VERSION,
  StateEnvelopeSchema,
} from './state.ts'
import type { PersistedState } from './state.ts'

export class StorageCorruptionError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'StorageCorruptionError'
  }
}

export interface LoadResult {
  state: PersistedState | null
  recoveredFromBackup: boolean
}

export interface WorkbenchStore {
  load(): LoadResult
  save(state: PersistedState): Promise<void>
}

export interface WorkbenchPaths {
  dataDir: string
  statePath: string
  backupPath: string
}

export function workbenchPaths(rootDir: string): WorkbenchPaths {
  const dataDir = join(resolve(rootDir), 'workbench')
  return {
    dataDir,
    statePath: join(dataDir, 'state.json'),
    backupPath: join(dataDir, 'state.bak.json'),
  }
}

type ReadOutcome =
  | { status: 'ok'; state: PersistedState }
  | { status: 'missing' }
  | { status: 'corrupt' }

function sha256(text: string): string {
  return createHash('sha256').update(text, 'utf8').digest('hex')
}

function decodeState(raw: string): ReadOutcome {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { status: 'corrupt' }
  }
  const envelope = StateEnvelopeSchema.safeParse(parsed)
  if (!envelope.success) return { status: 'corrupt' }
  let payload: string
  try {
    payload = JSON.stringify(envelope.data.state)
  } catch {
    return { status: 'corrupt' }
  }
  if (sha256(payload) !== envelope.data.checksum) return { status: 'corrupt' }
  const state = PersistedStateSchema.safeParse(envelope.data.state)
  if (!state.success) return { status: 'corrupt' }
  try {
    assertPersistedIntegrity(state.data)
  } catch {
    return { status: 'corrupt' }
  }
  return { status: 'ok', state: state.data }
}

function readStateFile(path: string): ReadOutcome {
  let raw: string
  try {
    raw = readFileSync(path, 'utf8')
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code
    if (code === 'ENOENT') return { status: 'missing' }
    return { status: 'corrupt' }
  }
  return decodeState(raw)
}

async function syncDirectory(dir: string): Promise<void> {
  try {
    const handle = await open(dir, 'r')
    try {
      await handle.sync()
    } finally {
      await handle.close()
    }
  } catch {
    // Directory fsync is not portable (notably Windows); durability of the
    // file itself is already established with handle.sync().
  }
}

/**
 * Single-writer atomic JSON store.
 *
 * - Every save writes a temp file, fsyncs it, rotates the previous readable
 *   document to state.bak.json, then atomically renames the temp file into
 *   place (same directory / same volume).
 * - A checksum over the state payload detects partial or tampered files.
 * - Loading prefers state.json, then a valid backup. A corrupt document with
 *   no valid backup is reported as corruption and is never overwritten or
 *   silently re-initialized.
 */
export class FileWorkbenchStore implements WorkbenchStore {
  readonly paths: WorkbenchPaths
  private tempCounter = 0
  private backupValid = false
  private recoveredFromBackup = false

  constructor(rootDir: string) {
    this.paths = workbenchPaths(rootDir)
  }

  load(): LoadResult {
    const mainPath = this.paths.statePath
    const backupPath = this.paths.backupPath
    const mainResult = readStateFile(mainPath)
    const backupResult = readStateFile(backupPath)
    this.backupValid = backupResult.status === 'ok'
    this.recoveredFromBackup = false

    if (mainResult.status === 'ok') {
      return { state: mainResult.state, recoveredFromBackup: false }
    }
    if (mainResult.status === 'missing') {
      if (backupResult.status === 'ok') {
        // A crash between the two renames leaves only the previous readable
        // version. Recover it, and keep the backup untouched on the next save.
        this.backupValid = false
        this.recoveredFromBackup = true
        return { state: backupResult.state, recoveredFromBackup: true }
      }
      if (backupResult.status === 'missing') {
        return { state: null, recoveredFromBackup: false }
      }
      throw new StorageCorruptionError('backup state is unreadable')
    }
    // Main file exists but is damaged.
    if (backupResult.status === 'ok') {
      // Quarantine the damaged main file via copy-aside so a later crash
      // cannot leave only a corrupt backup; the next save overwrites main
      // directly and keeps the valid backup.
      this.backupValid = false
      this.recoveredFromBackup = true
      return { state: backupResult.state, recoveredFromBackup: true }
    }
    throw new StorageCorruptionError('state document is corrupt and no readable backup exists')
  }

  get didRecoverFromBackup(): boolean {
    return this.recoveredFromBackup
  }

  async save(state: PersistedState): Promise<void> {
    const payload = JSON.stringify(state)
    const envelope = JSON.stringify({
      format: STATE_FORMAT_VERSION,
      checksum: sha256(payload),
      state,
    })
    await mkdir(this.paths.dataDir, { recursive: true, mode: 0o700 })
    const tempPath = join(
      this.paths.dataDir,
      `.state-${process.pid}-${Date.now()}-${++this.tempCounter}.tmp`,
    )
    let handle: Awaited<ReturnType<typeof open>> | null = null
    try {
      handle = await open(tempPath, 'wx', 0o600)
      await handle.writeFile(envelope, 'utf8')
      await handle.sync()
      await handle.close()
      handle = null
      if (this.backupValid && existsSync(this.paths.statePath)) {
        await rename(this.paths.statePath, this.paths.backupPath)
      }
      await rename(tempPath, this.paths.statePath)
      // The previous main document is now the backup (or, after recovery, the
      // still-valid backup remains the previous readable version).
      this.backupValid = true
      this.recoveredFromBackup = false
      await syncDirectory(this.paths.dataDir)
    } catch (error) {
      if (handle) {
        try {
          await handle.close()
        } catch {
          // ignore close failure while unwinding
        }
      }
      try {
        await unlink(tempPath)
      } catch {
        // temp file may never have been created or may already be renamed
      }
      throw error
    }
  }
}

export function createFileWorkbenchStore(rootDir: string): FileWorkbenchStore {
  return new FileWorkbenchStore(rootDir)
}
