import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { mkdir, open, rename, unlink } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { z } from 'zod'
import {
  PANEL_LIMITS,
  PANEL_STATE_VERSION,
  PanelActivitySchema,
  PanelSpecSchema,
  PanelWorkSchema,
} from '../../shared/panel-contract.ts'
import { PanelError } from './errors.ts'

export const PANEL_STATE_FORMAT = 1 as const

export const PanelRequestRecordSchema = z
  .object({
    requestId: z.string().min(1).max(160),
    action: z.string().min(1).max(80),
    fingerprint: z.string().regex(/^[a-f0-9]{64}$/),
    result: z.unknown(),
  })
  .strict()
export type PanelRequestRecord = z.infer<typeof PanelRequestRecordSchema>

export const PanelPersistedStateSchema = z
  .object({
    version: z.literal(PANEL_STATE_VERSION),
    panels: z.array(PanelSpecSchema).max(PANEL_LIMITS.maxPanels),
    panelHistory: z.record(z.string(), z.array(PanelSpecSchema).max(PANEL_LIMITS.maxPanelRevisions)),
    works: z.array(PanelWorkSchema).max(PANEL_LIMITS.maxWorks),
    activities: z.array(PanelActivitySchema).max(PANEL_LIMITS.maxActivities),
    requests: z.array(PanelRequestRecordSchema).max(PANEL_LIMITS.maxRequests),
    nextActivitySeq: z.number().int().nonnegative(),
  })
  .strict()
export type PanelPersistedState = z.infer<typeof PanelPersistedStateSchema>

const PanelStateEnvelopeSchema = z
  .object({
    format: z.literal(PANEL_STATE_FORMAT),
    checksum: z.string().regex(/^[a-f0-9]{64}$/),
    state: PanelPersistedStateSchema,
  })
  .strict()

export function emptyPanelState(): PanelPersistedState {
  return {
    version: PANEL_STATE_VERSION,
    panels: [],
    panelHistory: {},
    works: [],
    activities: [],
    requests: [],
    nextActivitySeq: 0,
  }
}

function sha256(text: string): string {
  return createHash('sha256').update(text, 'utf8').digest('hex')
}

/** Structural integrity checks beyond the per-object schemas. */
export function assertPanelStateIntegrity(state: PanelPersistedState): void {
  const panelIds = new Set<string>()
  for (const panel of state.panels) {
    if (panelIds.has(panel.id)) throw new Error('duplicate panel id')
    panelIds.add(panel.id)
  }
  for (const id of Object.keys(state.panelHistory)) {
    if (!panelIds.has(id)) throw new Error('panel history for unknown panel')
  }
  for (const panel of state.panels) {
    const history = state.panelHistory[panel.id]
    if (!history || history.length === 0) throw new Error('missing panel history')
    for (let index = 1; index < history.length; index += 1) {
      if (history[index]!.revision <= history[index - 1]!.revision) throw new Error('panel history is not ordered')
    }
    const last = history[history.length - 1]!
    if (last.revision !== panel.revision || !isDeepStrictEqual(last, panel)) {
      throw new Error('panel history does not match current panel revision')
    }
  }
  const workIds = new Set<string>()
  for (const work of state.works) {
    if (workIds.has(work.id)) throw new Error('duplicate work id')
    workIds.add(work.id)
    if (!panelIds.has(work.panelId)) throw new Error('work references unknown panel')
  }
  const requestIds = new Set<string>()
  for (const request of state.requests) {
    if (requestIds.has(request.requestId)) throw new Error('duplicate request id')
    requestIds.add(request.requestId)
  }
}

function decodeState(raw: string): PanelPersistedState | null {
  try {
    const parsed: unknown = JSON.parse(raw)
    const envelope = PanelStateEnvelopeSchema.safeParse(parsed)
    if (!envelope.success) return null
    const payload = JSON.stringify(envelope.data.state)
    if (sha256(payload) !== envelope.data.checksum) return null
    assertPanelStateIntegrity(envelope.data.state)
    return envelope.data.state
  } catch {
    return null
  }
}

type ReadOutcome = { status: 'ok'; state: PanelPersistedState } | { status: 'missing' } | { status: 'corrupt' }

function readStateFile(path: string): ReadOutcome {
  let raw: string
  try {
    raw = readFileSync(path, 'utf8')
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code
    if (code === 'ENOENT') return { status: 'missing' }
    return { status: 'corrupt' }
  }
  const state = decodeState(raw)
  return state ? { status: 'ok', state } : { status: 'corrupt' }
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
    // Directory fsync is not portable (notably Windows); the file itself is synced.
  }
}

/**
 * Single-writer atomic JSON store for personal panels, living under
 * `<rootDir>/workbench/panels/`.
 *
 * - Every save writes a temp file in the same directory, fsyncs it, rotates
 *   the previous valid document to `state.bak.json`, then renames the temp
 *   file over `state.json`.
 * - A checksum over the Zod-normalized state detects partial or tampered files.
 * - A corrupt document with no readable backup is reported as
 *   STORAGE_UNAVAILABLE and never overwritten or silently reset. If one
 *   document is corrupt but the other is readable, the readable one is used
 *   and the damaged file is kept aside as `state.damaged-*.json` on next save.
 */
export class PanelFileStore {
  readonly dir: string
  readonly statePath: string
  readonly backupPath: string
  private tempCounter = 0
  private mainValid = false
  private backupValid = false
  private mainDamaged = false

  constructor(rootDir: string) {
    this.dir = join(resolve(rootDir), 'workbench', 'panels')
    this.statePath = join(this.dir, 'state.json')
    this.backupPath = join(this.dir, 'state.bak.json')
  }

  load(): PanelPersistedState | null {
    const main = readStateFile(this.statePath)
    const backup = readStateFile(this.backupPath)
    this.mainValid = false
    this.backupValid = false
    this.mainDamaged = false

    if (main.status === 'ok') {
      this.mainValid = true
      this.backupValid = backup.status === 'ok'
      return main.state
    }
    if (main.status === 'missing') {
      if (backup.status === 'ok') {
        this.backupValid = true
        return backup.state
      }
      if (backup.status === 'missing') return null
      throw new PanelError('STORAGE_UNAVAILABLE', '面板数据的备份文件损坏或无法读取，已停止写入并保留原文件')
    }
    // Main exists but is damaged.
    if (backup.status === 'ok') {
      this.backupValid = true
      this.mainDamaged = true
      return backup.state
    }
    throw new PanelError('STORAGE_UNAVAILABLE', '面板数据文件损坏或无法读取，已停止写入并保留原文件')
  }

  async save(state: PanelPersistedState): Promise<void> {
    let envelope: string
    try {
      const normalized = PanelPersistedStateSchema.parse(state)
      assertPanelStateIntegrity(normalized)
      const payload = JSON.stringify(normalized)
      envelope = JSON.stringify({ format: PANEL_STATE_FORMAT, checksum: sha256(payload), state: normalized })
    } catch {
      throw new PanelError('STORAGE_UNAVAILABLE', '面板状态未通过校验，已停止写入')
    }
    try {
      await mkdir(this.dir, { recursive: true, mode: 0o700 })
    } catch {
      throw new PanelError('STORAGE_UNAVAILABLE', '无法创建面板数据目录，请检查本地磁盘权限')
    }
    const tempPath = join(this.dir, `.state-${process.pid}-${Date.now()}-${++this.tempCounter}.tmp`)
    let handle: Awaited<ReturnType<typeof open>> | null = null
    try {
      handle = await open(tempPath, 'wx', 0o600)
      await handle.writeFile(envelope, 'utf8')
      await handle.sync()
      await handle.close()
      handle = null
      if (this.mainValid && this.backupValid && existsSync(this.statePath)) {
        await rename(this.statePath, this.backupPath)
      } else if (this.mainDamaged && existsSync(this.statePath)) {
        try {
          await rename(this.statePath, join(this.dir, `state.damaged-${Date.now()}.json`))
        } catch {
          // Keep going: rename below replaces the damaged document atomically.
        }
      }
      await rename(tempPath, this.statePath)
      this.mainValid = true
      this.mainDamaged = false
      this.backupValid = true
      await syncDirectory(this.dir)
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
      if (error instanceof PanelError) throw error
      throw new PanelError('STORAGE_UNAVAILABLE', '面板数据写入失败，请检查本地磁盘权限与空间')
    }
  }
}

export function createPanelFileStore(rootDir: string): PanelFileStore {
  return new PanelFileStore(rootDir)
}
