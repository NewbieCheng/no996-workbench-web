import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export function tempRoot(prefix = 'no996-team-'): string {
  return mkdtempSync(join(tmpdir(), prefix))
}

export function notification(method: string, params: Record<string, unknown> = {}) {
  return { method, params }
}

export function sessionEvent(sessionId: string, event: Record<string, unknown>) {
  return notification('session.event', { sessionId, event })
}

export function taskEvent(
  task: Record<string, unknown>,
  options: { version?: unknown; teamId?: string; time?: number } = {},
) {
  return {
    type: 'team/task',
    ...(options.time === undefined ? {} : { time: options.time }),
    data: {
      version: options.version === undefined ? 2 : options.version,
      teamId: options.teamId ?? 'root-team',
      task: {
        blockedBy: [],
        writeScopes: [],
        ...task,
      },
    },
  }
}

export function modeEvent(enabled: unknown, time?: number) {
  return {
    type: 'team/mode',
    ...(time === undefined ? {} : { time }),
    data: { enabled },
  }
}

export function minutes(n: number): number {
  return 1_700_000_000_000 + n * 60_000
}
