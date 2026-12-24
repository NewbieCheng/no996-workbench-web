/**
 * Persistence of the owner-configured data root (`no996-workbench-memory.json`).
 * Writes are atomic (temp file + rename); callers snapshot before a rebind and
 * restore on failure so a broken switch never reports success.
 */
import { mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

export function writeSettings(file, dataRoot) {
  const dir = dirname(file)
  try {
    mkdirSync(dir, { recursive: true })
    const temp = `${file}.${process.pid}.${Date.now()}.tmp`
    try {
      writeFileSync(temp, `${JSON.stringify({ version: 1, dataRoot }, null, 2)}\n`, 'utf8')
      renameSync(temp, file)
    } catch (error) {
      try {
        unlinkSync(temp)
      } catch {
        // Temporary file may not exist.
      }
      throw error
    }
  } catch {
    throw Object.assign(new Error('无法保存插件设置文件'), { code: 'SETTINGS_WRITE_FAILED' })
  }
}

export function snapshotSettingsFile(file) {
  try {
    return { exists: true, text: readFileSync(file, 'utf8') }
  } catch {
    return { exists: false, text: null }
  }
}

export function restoreSettingsFile(file, previous) {
  try {
    if (previous.exists) writeFileSync(file, previous.text, 'utf8')
    else unlinkSync(file)
  } catch {
    // Best-effort rollback; the original error is reported to the caller.
  }
}
