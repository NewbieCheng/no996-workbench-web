/**
 * Bounded mapping receipt storage for the Studio batch service. Writes are
 * atomic with one previous copy kept; a damaged ledger fails closed and is
 * never overwritten by a fresh empty receipt list.
 */
import { mkdir, open, readFile, rename, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { isRecord } from './contract.js'

export function createLedger(rootDir) {
  const dir = join(rootDir, 'studio-batch')
  const statePath = join(dir, 'receipts.json')
  const backupPath = join(dir, 'receipts.prev.json')
  let counter = 0
  async function load() {
    let raw
    try {
      raw = await readFile(statePath, 'utf8')
    } catch (error) {
      if (error?.code === 'ENOENT') return { version: 1, receipts: [] }
      throw Object.assign(new Error('批量映射回执暂时无法读取，请稍后重试。'), { code: 'STORAGE_UNAVAILABLE' })
    }
    try {
      const parsed = JSON.parse(raw)
      if (!isRecord(parsed) || parsed.version !== 1 || !Array.isArray(parsed.receipts)) throw Error()
      return { version: 1, receipts: parsed.receipts }
    } catch {
      throw Object.assign(new Error('批量映射回执文件损坏，未覆盖原文件。'), { code: 'STORAGE_UNAVAILABLE' })
    }
  }
  async function save(state) {
    await mkdir(dir, { recursive: true })
    const temp = join(dir, `.receipts-${process.pid}-${Date.now()}-${++counter}.tmp`)
    const handle = await open(temp, 'wx')
    try {
      await handle.writeFile(JSON.stringify(state), 'utf8')
      await handle.sync()
    } finally {
      await handle.close()
    }
    let backed = false
    try {
      await rename(statePath, backupPath)
      backed = true
    } catch (error) {
      if (error?.code !== 'ENOENT') {
        await rm(temp, { force: true }).catch(() => {})
        throw error
      }
    }
    try {
      await rename(temp, statePath)
    } catch (error) {
      if (backed) await rename(backupPath, statePath).catch(() => {})
      await rm(temp, { force: true }).catch(() => {})
      throw error
    }
  }
  return { load, save }
}
