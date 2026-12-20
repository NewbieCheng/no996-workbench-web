/**
 * Process-start identity checks for lock owners.
 *
 * A bare PID is not an owner identity: after a crash the OS may reuse that PID
 * for an unrelated program (for example Chrome), which used to leave a stale
 * workbench lock looking permanently alive. Locks created by this build record
 * both the PID and the owner's process start timestamp. Existing locks without
 * a timestamp keep the conservative PID-only behaviour.
 */
import { execFile, execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

const START_TOLERANCE_MS = 5_000

/** Approximate epoch milliseconds when the current process started. */
export function currentProcessStartedAt(nowMs = Date.now()): number {
  return Math.round(nowMs - process.uptime() * 1000)
}

function windowsPowershell(): string | null {
  const root = process.env.SystemRoot || process.env.windir || 'C:\\Windows'
  const path = join(root, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')
  return existsSync(path) ? path : null
}

function powershellStartCommand(pid: number): string {
  // `pid` has already been validated as a positive safe integer.
  return `$p = Get-Process -Id ${pid} -ErrorAction SilentlyContinue; if ($p) { $p.StartTime.ToUniversalTime().ToString('o') }`
}

function parseTimeMs(raw: string): number | null {
  const text = raw.trim()
  if (text === '') return null
  const value = Date.parse(text)
  return Number.isFinite(value) ? value : null
}

function linuxStartMsSync(pid: number): number | null {
  try {
    const stat = readFileSync(`/proc/${pid}/stat`, 'utf8')
    const close = stat.lastIndexOf(')')
    if (close < 0) return null
    const fields = stat.slice(close + 2).trim().split(/\s+/)
    const ticks = Number(fields[19])
    if (!Number.isFinite(ticks) || ticks <= 0) return null
    const procStat = readFileSync('/proc/stat', 'utf8')
    const match = /^btime\s+(\d+)/m.exec(procStat)
    if (match === null) return null
    const bootMs = Number(match[1]) * 1000
    // Linux USER_HZ is 100 on all supported desktop/server configurations.
    return bootMs + (ticks / 100) * 1000
  } catch {
    return null
  }
}

async function linuxStartMs(pid: number): Promise<number | null> {
  try {
    const [stat, procStat] = await Promise.all([
      readFile(`/proc/${pid}/stat`, 'utf8'),
      readFile('/proc/stat', 'utf8'),
    ])
    const close = stat.lastIndexOf(')')
    if (close < 0) return null
    const fields = stat.slice(close + 2).trim().split(/\s+/)
    const ticks = Number(fields[19])
    if (!Number.isFinite(ticks) || ticks <= 0) return null
    const match = /^btime\s+(\d+)/m.exec(procStat)
    if (match === null) return null
    return Number(match[1]) * 1000 + (ticks / 100) * 1000
  } catch {
    return null
  }
}

/** Actual process start time in epoch ms, or null when it cannot be read. */
export async function readProcessStartMs(pid: number): Promise<number | null> {
  if (!Number.isSafeInteger(pid) || pid <= 0) return null
  try {
    if (process.platform === 'win32') {
      const powershell = windowsPowershell()
      if (powershell === null) return null
      const stdout = await new Promise<string>((resolve, reject) => {
        execFile(
          powershell,
          ['-NoProfile', '-NonInteractive', '-Command', powershellStartCommand(pid)],
          { encoding: 'utf8', timeout: 4_000, windowsHide: true, maxBuffer: 4_096 },
          (error, output) => (error ? reject(error) : resolve(output)),
        )
      })
      return parseTimeMs(stdout)
    }
    if (process.platform === 'linux') return await linuxStartMs(pid)
    return null
  } catch {
    return null
  }
}

export function readProcessStartMsSync(pid: number): number | null {
  if (!Number.isSafeInteger(pid) || pid <= 0) return null
  try {
    if (process.platform === 'win32') {
      const powershell = windowsPowershell()
      if (powershell === null) return null
      const stdout = execFileSync(
        powershell,
        ['-NoProfile', '-NonInteractive', '-Command', powershellStartCommand(pid)],
        { encoding: 'utf8', timeout: 4_000, windowsHide: true, maxBuffer: 4_096, stdio: ['ignore', 'pipe', 'ignore'] },
      )
      return parseTimeMs(String(stdout))
    }
    if (process.platform === 'linux') return linuxStartMsSync(pid)
    return null
  } catch {
    return null
  }
}

function sameStart(actual: number | null, expected: number): boolean {
  // When the OS lookup is unavailable, fail safe: the caller already verified
  // that the PID exists, so keep treating the lock as live rather than stealing it.
  if (actual === null) return true
  return Math.abs(actual - expected) <= START_TOLERANCE_MS
}

export function pidMatchesStartSync(pid: number, startedAt: number): boolean {
  if (!Number.isFinite(startedAt) || startedAt <= 0) return true
  return sameStart(readProcessStartMsSync(pid), startedAt)
}

export async function pidMatchesStart(pid: number, startedAt: number): Promise<boolean> {
  if (!Number.isFinite(startedAt) || startedAt <= 0) return true
  return sameStart(await readProcessStartMs(pid), startedAt)
}
