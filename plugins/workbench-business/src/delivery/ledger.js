/**
 * Space-local delivery ledger storage. Persistence is queued and atomic; a
 * damaged optional notification ledger is moved aside instead of being
 * overwritten with fabricated deliveries, while Studio history stays intact.
 */
import { randomUUID } from 'node:crypto'
import { mkdir, open, readFile, rename, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { unreadCountsByPage } from '../../../../shared/studio-delivery.ts'
import { MAX_DELIVERIES, MAX_PENDING, isRecord } from './contract.js'

export function emptyDeliveryState() {
  return { version: 1, revision: 0, deliveries: [], pending: [] }
}

export function parseDeliveryState(parsed) {
  if (!isRecord(parsed) || parsed.version !== 1 || !Array.isArray(parsed.deliveries)) throw Error('shape')
  return {
    version: 1,
    revision: Number.isSafeInteger(parsed.revision) && parsed.revision >= 0 ? parsed.revision : 0,
    deliveries: parsed.deliveries.filter((item) => isRecord(item) && typeof item.id === 'string').slice(0, MAX_DELIVERIES),
    pending: Array.isArray(parsed.pending) ? parsed.pending.filter(isRecord).slice(0, MAX_PENDING) : [],
  }
}

export class DeliveryLedger {
  constructor(rootDir) {
    this.rootDir = rootDir
    this.file = join(rootDir, 'studio-deliveries', 'state.json')
    this.state = emptyDeliveryState()
    this.loaded = false
    this.queue = Promise.resolve()
  }

  async load() {
    if (this.loaded) return this.state
    try {
      const raw = await readFile(this.file, 'utf8')
      this.state = parseDeliveryState(JSON.parse(raw))
    } catch (error) {
      if (error?.code !== 'ENOENT') {
        // Do not fail startup on a damaged optional notification ledger; keep
        // ledger absent rather than fabricate deliveries. History still owns results.
        try { await rename(this.file, `${this.file}.corrupt-${Date.now()}`) } catch { /* ignore */ }
      }
      this.state = emptyDeliveryState()
    }
    this.loaded = true
    return this.state
  }

  async persist() {
    const dir = join(this.rootDir, 'studio-deliveries')
    await mkdir(dir, { recursive: true })
    await this.queue
    this.queue = this.queue.then(async () => {
      const temp = join(dir, `.state-${process.pid}-${Date.now()}-${randomUUID().slice(0, 8)}.tmp`)
      const handle = await open(temp, 'w')
      try {
        await handle.writeFile(JSON.stringify(this.state), 'utf8')
        await handle.sync()
      } finally {
        await handle.close()
      }
      try {
        await rename(temp, this.file)
      } catch (error) {
        await rm(temp, { force: true }).catch(() => {})
        throw error
      }
    })
    return this.queue
  }

  publicState() {
    return {
      revision: this.state.revision,
      deliveries: structuredClone(this.state.deliveries),
      unreadByPage: unreadCountsByPage(this.state.deliveries),
      ...(this.state.pending.length ? { pending: structuredClone(this.state.pending) } : {}),
    }
  }
}
