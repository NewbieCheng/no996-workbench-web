import { readFile } from 'node:fs/promises'
import { isAbsolute, join, relative, resolve } from 'node:path'
import {
  assessSpaceActivity,
  unknownSpaceActivity,
  type SpaceActivityAssessment,
} from '../../shared/space-activity.ts'
import type { SpaceActivity, SpaceActivityProbe } from '../../shared/space-contract.ts'

const SPACE_ID = /^[A-Za-z0-9._-]{1,160}$/

export function spaceActivityFilePath(dataRoot: string, spaceId: string): string | null {
  if (!isAbsolute(dataRoot) || !SPACE_ID.test(spaceId)) return null
  const spaces = resolve(dataRoot, 'spaces')
  const file = resolve(spaces, spaceId, 'workbench', 'activity', 'space-activity.json')
  const rel = relative(spaces, file)
  if (rel === '' || rel.startsWith('..') || rel.includes('..' + '/') || rel.includes('..\\')) return null
  return file
}

export interface ProbeSpaceActivityOptions {
  readonly dataRoot: string
  readonly spaceId: string
  readonly now?: () => Date
  readonly maxAgeMs?: number
  readonly timeoutMs?: number
  /** Test seam; production reads the Host-written file from the isolated root. */
  readonly readText?: (path: string) => Promise<string>
}

/**
 * File-backed probe used by the control plane. Missing, malformed, late or
 * stale Host snapshots become an explicit unknown assessment, never zero.
 */
export async function probeSpaceActivity(options: ProbeSpaceActivityOptions): Promise<SpaceActivityAssessment> {
  const file = spaceActivityFilePath(options.dataRoot, options.spaceId)
  if (file === null) return unknownSpaceActivity('activity-path-invalid')
  const timeoutMs = Math.max(1, Math.floor(options.timeoutMs ?? 1_000))
  let timer: ReturnType<typeof setTimeout> | null = null
  const timeout = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(new Error('ACTIVITY_PROBE_TIMEOUT')), timeoutMs)
  })
  try {
    const text = await Promise.race([
      (options.readText ?? ((path: string) => readFile(path, 'utf8')))(file),
      timeout,
    ])
    let snapshot: unknown
    try { snapshot = JSON.parse(text) } catch { snapshot = null }
    return assessSpaceActivity({
      snapshot,
      expectedSpaceId: options.spaceId,
      nowMs: (options.now ?? (() => new Date()))().getTime(),
      maxAgeMs: options.maxAgeMs,
    })
  } catch (error) {
    if (error instanceof Error && error.message === 'ACTIVITY_PROBE_TIMEOUT') {
      return unknownSpaceActivity('activity-probe-timeout')
    }
    const code = (error as NodeJS.ErrnoException | null)?.code
    return unknownSpaceActivity(code === 'ENOENT' ? 'activity-snapshot-missing' : 'activity-snapshot-unreadable')
  } finally {
    if (timer !== null) clearTimeout(timer)
  }
}

export function createFileSpaceActivityProbe(options: {
  readonly dataRoot: string
  readonly now?: () => Date
  readonly maxAgeMs?: number
  readonly timeoutMs?: number
}): SpaceActivityProbe {
  return async (spaceId) => {
    const assessed = await probeSpaceActivity({ ...options, spaceId })
    return assessed as unknown as SpaceActivity
  }
}
