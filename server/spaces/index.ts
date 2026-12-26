/**
 * SPACE-S1 · 独立空间管理内核（未接入 HTTP/local 服务）。
 *
 * 只管理显式数据根目录下的逻辑空间和注入的运行实例；不发现个人目录、
 * 不启动真实 DSH、不迁移数据。持久化只含脱敏元数据，磁盘路径留在后端内存。
 */
import { randomBytes, randomUUID } from 'node:crypto'
import { homedir } from 'node:os'
import { chmod, lstat, mkdir, open, readFile, realpath, rename, rmdir, stat, unlink } from 'node:fs/promises'
import { dirname, isAbsolute, join, parse, relative, resolve, sep } from 'node:path'
import {
  WORKBENCH_PLUGIN_POLICY_IDS,
  normalizeDisabledPlugins,
  readSpaceStartFailure,
} from '../../shared/space-contract.ts'
import type {
  SpaceEndpoint,
  SpaceFailure,
  SpaceId,
  SpaceInstanceInfo,
  SpaceInstance,
  SpaceLease,
  SpaceManager,
  SpaceManagerOptions,
  SpacePluginPolicyUpdateInput,
  SpacePluginPolicyValue,
  SpaceResult,
  SpaceRuntimePaths,
  SpaceState,
  SpaceSummary,
  WorkbenchPluginPolicyId,
} from '../../shared/space-contract.ts'
import { CONTROL_LOOPBACK_HOST, isValidSpaceLoopbackHost, nextLoopbackHost } from './loopback.ts'
import { currentProcessStartedAt, pidMatchesStart } from '../process-identity.ts'
import { createSpaceActivityReader } from './activity.ts'

interface StoredSpace {
  id: SpaceId
  label: string
  state: SpaceState
  revision: number
  createdAt: string
  updatedAt: string
  lastError: SpaceFailure | null
  mounted: boolean
  loopbackHost: string | null
  disabledPlugins?: string[]
}

interface StoredRegistry {
  version: 1
  spaces: StoredSpace[]
}

interface LockInfo {
  pid: number
  nonce: string
  at: number
  startedAt?: number
}

interface RuntimeSlot {
  leaseCount: number
  runtime: SpaceInstance | null
  endpoint: SpaceEndpoint | null
  pid: number | null
  startedAt: string | null
  lockPath: string | null
  lockNonce: string | null
  startPromise: Promise<SpaceResult<SpaceSummary>> | null
  closing: Promise<void> | null
  idleTimer: ReturnType<typeof setTimeout> | null
  abort: AbortController | null
}

const ID_PATTERN = /^[a-z][a-z0-9-]{2,47}$/
const REGISTRY_NAME = '.spaces-registry.json'
const REGISTRY_LOCK = '.spaces-registry.lock'
const RUNTIME_LOCK = '.runtime.lock'
const REGISTRY_VERSION = 1

function failure(code: SpaceFailure['code'], message: string): SpaceFailure {
  return { code, message }
}

function failed<T>(error: SpaceFailure): SpaceResult<T> {
  return { ok: false, error }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function validSummary(value: unknown): value is StoredSpace {
  if (!isRecord(value)) return false
  const state: readonly string[] = ['stopped', 'starting', 'ready', 'draining', 'error']
  const pluginIds: readonly string[] = WORKBENCH_PLUGIN_POLICY_IDS
  return typeof value.id === 'string' && ID_PATTERN.test(value.id)
    && typeof value.label === 'string' && value.label.length > 0 && value.label.length <= 60
    && typeof value.state === 'string' && state.includes(value.state)
    && typeof value.revision === 'number' && Number.isSafeInteger(value.revision) && value.revision > 0
    && typeof value.createdAt === 'string' && typeof value.updatedAt === 'string'
    && (value.lastError === null
      || (isRecord(value.lastError) && typeof value.lastError.code === 'string' && typeof value.lastError.message === 'string'))
    && (value.mounted === undefined || typeof value.mounted === 'boolean')
    && (value.loopbackHost === undefined || value.loopbackHost === null
      || (typeof value.loopbackHost === 'string' && isValidSpaceLoopbackHost(value.loopbackHost)))
    && (value.disabledPlugins === undefined
      || (Array.isArray(value.disabledPlugins)
        && value.disabledPlugins.length <= pluginIds.length
        && value.disabledPlugins.every((id) => typeof id === 'string' && pluginIds.includes(id))
        && new Set(value.disabledPlugins).size === value.disabledPlugins.length))
}

function validRegistry(value: unknown): value is StoredRegistry {
  return isRecord(value) && value.version === REGISTRY_VERSION && Array.isArray(value.spaces)
    && value.spaces.every(validSummary)
    && new Set(value.spaces.map((item) => (item as StoredSpace).id)).size === value.spaces.length
}

/** 旧版注册表（version 1，无 mounted/loopbackHost）按默认挂载读入，地址在 initialize 中补分配。 */
function normalizeStored(record: StoredSpace): StoredSpace {
  return {
    id: record.id,
    label: record.label,
    state: record.state,
    revision: record.revision,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    lastError: record.lastError === null ? null : { code: record.lastError.code, message: record.lastError.message },
    mounted: record.mounted !== false,
    loopbackHost: typeof record.loopbackHost === 'string' && isValidSpaceLoopbackHost(record.loopbackHost)
      ? record.loopbackHost
      : null,
    disabledPlugins: record.disabledPlugins === undefined ? [] : [...record.disabledPlugins],
  }
}

function project(record: StoredSpace): SpaceSummary {
  return {
    id: record.id,
    label: record.label,
    state: record.state,
    revision: record.revision,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    lastError: record.lastError === null ? null : { code: record.lastError.code, message: record.lastError.message },
    mounted: record.mounted,
    loopbackHost: record.loopbackHost ?? '',
    disabledPlugins: [...((record.disabledPlugins ?? []) as WorkbenchPluginPolicyId[])],
  }
}

function errorCode(error: unknown): string | undefined {
  return isRecord(error) && typeof error.code === 'string' ? error.code : undefined
}

function delay(ms: number): Promise<void> {
  return new Promise((resolveDelay) => setTimeout(resolveDelay, ms))
}

export function spaceIdIsValid(id: string): id is SpaceId {
  return ID_PATTERN.test(id)
}

export function spacePathsFor(rootDir: string, id: SpaceId): SpaceRuntimePaths {
  if (!isAbsolute(rootDir) || !spaceIdIsValid(id)) throw new Error('INVALID_SPACE_PATH')
  const spacesRoot = resolve(rootDir, 'spaces')
  const spaceDir = resolve(spacesRoot, id)
  if (relative(spacesRoot, spaceDir) !== id || spaceDir.includes(sep + '..' + sep)) throw new Error('INVALID_SPACE_PATH')
  return {
    spaceDir,
    dshHome: join(spaceDir, 'dsh-home'),
    workspace: join(spaceDir, 'workspace'),
    workbench: join(spaceDir, 'workbench'),
    state: join(spaceDir, 'state'),
  }
}

export function createSpaceManager(options: SpaceManagerOptions): SpaceManager {
  if (!isAbsolute(options.rootDir) || options.rootDir.trim().length === 0) {
    throw new Error('SpaceManager requires an explicit absolute rootDir')
  }
  const rootDir = resolve(options.rootDir)
  if (rootDir === parse(rootDir).root || rootDir === resolve(homedir())) {
    throw new Error('SpaceManager requires a dedicated data root, not a home or filesystem root')
  }
  const spacesRoot = resolve(rootDir, 'spaces')
  const registryPath = resolve(rootDir, REGISTRY_NAME)
  const registryLockPath = resolve(rootDir, REGISTRY_LOCK)
  const now = options.now ?? (() => new Date())
  const nextId = options.idFactory ?? (() => `space-${randomUUID()}`)
  const idleTtlMs = Math.max(0, Math.floor(options.idleTtlMs ?? 30_000))
  const maxActive = options.maxActive === undefined ? Number.POSITIVE_INFINITY : Math.max(1, Math.floor(options.maxActive))
  const lockTimeoutMs = Math.max(20, Math.floor(options.lockTimeoutMs ?? 1_500))
  const loopbackHostMode = options.loopbackHostMode ?? 'same-host'
  if (loopbackHostMode !== 'same-host' && loopbackHostMode !== 'per-space-ip') {
    throw new TypeError('loopbackHostMode must be same-host or per-space-ip')
  }
  const pidIsAlive = options.pidIsAlive ?? ((pid: number) => {
    try {
      process.kill(pid, 0)
      return true
    } catch (error) {
      return errorCode(error) === 'EPERM'
    }
  })
  const slots = new Map<SpaceId, RuntimeSlot>()
  const { readActivity, isBusy } = createSpaceActivityReader({ probe: options.activityProbe, timeoutMs: options.activityProbeTimeoutMs })
  let records: StoredSpace[] = []
  let readyPromise: Promise<void> | null = null
  let registryTail: Promise<void> = Promise.resolve()
  let shuttingDown = false
  let shutdownPromise: Promise<void> | null = null

  async function removeFile(path: string): Promise<void> {
    try {
      await unlink(path)
    } catch (error) {
      if (errorCode(error) !== 'ENOENT') throw error
    }
  }

  async function readLock(lockPath: string): Promise<{ info: LockInfo | null; exists: boolean; at?: number }> {
    try {
      const [text, info] = await Promise.all([readFile(lockPath, 'utf8'), stat(lockPath)])
      try {
        const parsed: unknown = JSON.parse(text)
        if (isRecord(parsed) && typeof parsed.pid === 'number' && Number.isSafeInteger(parsed.pid) && parsed.pid > 0
          && typeof parsed.nonce === 'string' && parsed.nonce.length >= 8 && typeof parsed.at === 'number'
          && (parsed.startedAt === undefined || (typeof parsed.startedAt === 'number' && Number.isFinite(parsed.startedAt) && parsed.startedAt > 0))) {
          return { info: parsed as unknown as LockInfo, exists: true, at: info.mtimeMs }
        }
      } catch {
        // 可能是另一个进程刚以 wx 创建、尚未写完。下面用文件年龄判断是否真正陈旧。
      }
      return { info: null, exists: true, at: info.mtimeMs }
    } catch (error) {
      if (errorCode(error) === 'ENOENT') return { info: null, exists: false }
      throw error
    }
  }

  async function lockIsLive(lock: { info: LockInfo | null; exists: boolean; at?: number }, nowMs: number): Promise<boolean> {
    if (!lock.exists) return false
    if (lock.info === null) return lock.at !== undefined && nowMs - lock.at < 10_000
    if (!pidIsAlive(lock.info.pid)) return false
    // A reused PID belonging to an unrelated process is not a live lock owner.
    // Legacy records without startedAt remain conservative PID-alive.
    if (lock.info.startedAt !== undefined) {
      return await pidMatchesStart(lock.info.pid, lock.info.startedAt)
    }
    return true
  }

  /** 仅移除已证明所有者死亡且内容未变化的陈旧锁。新锁竞争由短暂重试处理。 */
  async function reclaimStaleLock(lockPath: string): Promise<boolean> {
    const first = await readLock(lockPath)
    if (!first.exists || await lockIsLive(first, Date.now())) return false
    const again = await readLock(lockPath)
    if (!again.exists || await lockIsLive(again, Date.now())) return false
    if (first.info?.nonce !== again.info?.nonce && (first.info !== null || again.info !== null)) return false
    if (first.info === null && again.at !== first.at) return false
    try {
      await unlink(lockPath)
      return true
    } catch (error) {
      if (errorCode(error) === 'ENOENT') return true
      return false
    }
  }

  async function createLock(lockPath: string, timeoutMs: number): Promise<string | null> {
    const nonce = randomBytes(16).toString('hex')
    const deadline = Date.now() + timeoutMs
    await mkdir(dirname(lockPath), { recursive: true, mode: 0o700 })
    while (true) {
      try {
        const handle = await open(lockPath, 'wx', 0o600)
        try {
          await handle.writeFile(JSON.stringify({ pid: process.pid, nonce, at: Date.now(), startedAt: currentProcessStartedAt() } satisfies LockInfo), 'utf8')
        } finally {
          await handle.close()
        }
        return nonce
      } catch (error) {
        if (errorCode(error) !== 'EEXIST') return null
        if (await reclaimStaleLock(lockPath)) continue
        if (Date.now() >= deadline) return null
        await delay(15)
      }
    }
  }

  async function releaseLock(lockPath: string, nonce: string): Promise<void> {
    const current = await readLock(lockPath)
    if (current.exists && current.info?.nonce === nonce) await removeFile(lockPath)
  }

  async function withRegistryLock<T>(task: () => Promise<T>): Promise<T> {
    await mkdir(rootDir, { recursive: true })
    const nonce = await createLock(registryLockPath, lockTimeoutMs)
    if (nonce === null) {
      throw Object.assign(new Error('registry lock busy'), { code: 'SPACE_LOCKED' })
    }
    try {
      return await task()
    } finally {
      await releaseLock(registryLockPath, nonce)
    }
  }

  async function writeRegistry(next: readonly StoredSpace[]): Promise<void> {
    await mkdir(rootDir, { recursive: true })
    const temp = resolve(rootDir, `.spaces-registry.${process.pid}.${randomBytes(6).toString('hex')}.tmp`)
    const data = `${JSON.stringify({ version: REGISTRY_VERSION, spaces: [...next] } satisfies StoredRegistry, null, 2)}\n`
    const handle = await open(temp, 'w', 0o600)
    try {
      await handle.writeFile(data, 'utf8')
      await handle.sync()
    } finally {
      await handle.close()
    }
    try {
      await rename(temp, registryPath)
    } catch (error) {
      await removeFile(temp).catch(() => undefined)
      throw error
    }
  }

  async function loadDisk(): Promise<StoredSpace[]> {
    try {
      const raw = await readFile(registryPath, 'utf8')
      const parsed: unknown = JSON.parse(raw)
      if (!validRegistry(parsed)) throw new Error('invalid registry')
      return parsed.spaces.map(normalizeStored)
    } catch (error) {
      if (errorCode(error) === 'ENOENT') return []
      throw error
    }
  }

  async function initialize(): Promise<void> {
    await mkdir(spacesRoot, { recursive: true, mode: 0o700 })
    try {
      await withRegistryLock(async () => {
        const loaded = await loadDisk()
        let changed = false
        const reconciled: StoredSpace[] = []
        for (const record of loaded) {
          const lockPath = resolve(spacesRoot, record.id, RUNTIME_LOCK)
          const lock = await readLock(lockPath).catch(() => ({ info: null, exists: false }))
          if (['starting', 'ready', 'draining'].includes(record.state) && !(await lockIsLive(lock, Date.now()))) {
            if (lock.exists) await removeFile(lockPath).catch(() => undefined)
            changed = true
            reconciled.push({
              ...record,
              state: 'stopped',
              revision: record.revision + 1,
              updatedAt: now().toISOString(),
              lastError: null,
            })
          } else {
            reconciled.push(record)
          }
        }
        if (loopbackHostMode === 'same-host') {
          // 默认：所有空间统一 127.0.0.1，仅端口不同（authority/origin 不同）。
          // 旧实验版注册表里的 127.0.0.2… 迁移到 127.0.0.1，避免控制面→另一 loopback IP 被拒。
          for (const record of reconciled) {
            if (record.loopbackHost !== CONTROL_LOOPBACK_HOST) {
              record.loopbackHost = CONTROL_LOOPBACK_HOST
              changed = true
            }
          }
        } else {
          // per-space-ip 实验模式：按登记顺序补分配并持久化；解除挂载的空间仍保留地址。
          const usedHosts = new Set(reconciled
            .map((item) => item.loopbackHost)
            .filter((host): host is string => typeof host === 'string'
              && host !== CONTROL_LOOPBACK_HOST && isValidSpaceLoopbackHost(host)))
          for (const record of reconciled) {
            if (record.loopbackHost === null || record.loopbackHost === CONTROL_LOOPBACK_HOST) {
              record.loopbackHost = nextLoopbackHost(usedHosts)
              usedHosts.add(record.loopbackHost)
              changed = true
            }
          }
        }
        if (changed || (await lstat(registryPath).catch(() => null)) === null) await writeRegistry(reconciled)
        records = reconciled
      })
    } catch {
      throw Object.assign(new Error('registry unavailable'), { code: 'SPACE_REGISTRY_FAILED' })
    }
  }

  function ensureReady(): Promise<void> {
    if (readyPromise === null) {
      readyPromise = initialize().catch((error: unknown) => {
        readyPromise = null
        throw error
      })
    }
    return readyPromise
  }

  function findRecord(id: string): StoredSpace | undefined {
    return records.find((item) => item.id === id)
  }

  /** 串行修改注册表；任务抛错时返回指定的安全错误。 */
  async function mutate<T>(task: () => Promise<T>): Promise<T> {
    let release!: () => void
    const turn = new Promise<void>((resolveTurn) => { release = resolveTurn })
    const previous = registryTail
    registryTail = previous.then(() => turn, () => turn)
    await previous
    try {
      return await withRegistryLock(async () => {
        const disk = await loadDisk()
        records = disk
        return task()
      })
    } finally {
      release()
    }
  }

  async function updateRecord(
    id: SpaceId,
    patch: { state?: SpaceState; lastError?: SpaceFailure | null; label?: string },
  ): Promise<SpaceSummary | null> {
    try {
      return await mutate(async () => {
        const record = findRecord(id)
        if (record === undefined) return null
        if (patch.state !== undefined) record.state = patch.state
        if (patch.lastError !== undefined) record.lastError = patch.lastError
        if (patch.label !== undefined) record.label = patch.label
        record.revision += 1
        record.updatedAt = now().toISOString()
        await writeRegistry(records)
        return project(record)
      })
    } catch {
      return null
    }
  }

  function slotFor(id: SpaceId): RuntimeSlot {
    let slot = slots.get(id)
    if (slot === undefined) {
      slot = {
        leaseCount: 0,
        runtime: null,
        endpoint: null,
        pid: null,
        startedAt: null,
        lockPath: null,
        lockNonce: null,
        startPromise: null,
        closing: null,
        idleTimer: null,
        abort: null,
      }
      slots.set(id, slot)
    }
    return slot
  }

  function cancelIdle(slot: RuntimeSlot): void {
    if (slot.idleTimer !== null) clearTimeout(slot.idleTimer)
    slot.idleTimer = null
  }

  /** 关闭一个已启动的实例并更新注册表；不检查租约/活动，调用方负责前置判断。 */
  async function closeSlot(id: SpaceId, slot: RuntimeSlot): Promise<void> {
    if (slot.closing !== null) return slot.closing
    cancelIdle(slot)
    const runtime = slot.runtime
    if (runtime === null) {
      if (slot.lockPath !== null && slot.lockNonce !== null) {
        await releaseLock(slot.lockPath, slot.lockNonce).catch(() => undefined)
      }
      slot.lockPath = null
      slot.lockNonce = null
      slot.abort = null
      if (slots.get(id) === slot && slot.leaseCount === 0 && slot.startPromise === null) slots.delete(id)
      return
    }
    slot.runtime = null
    const closing = (async () => {
      // 自动回收路径在 release 时已写入 draining；避免关闭前重复一次磁盘/注册表写入，
      // 否则 Windows 并发测试下会拉长 draining → stopped/error 的可见窗口。
      if (findRecord(id)?.state !== 'draining') {
        await updateRecord(id, { state: 'draining', lastError: null })
      }
      let failedToClose = false
      try {
        await runtime.close()
      } catch {
        failedToClose = true
      }
      const release = (async () => {
        try {
          if (slot.lockPath !== null && slot.lockNonce !== null) await releaseLock(slot.lockPath, slot.lockNonce)
        } catch {
          // 锁不是业务数据；释放错误不抛出给轮询者，状态仍保持可重试的 error。
          failedToClose = true
        }
      })()
      slot.lockPath = null
      slot.lockNonce = null
      slot.abort = null
      slot.endpoint = null
      slot.pid = null
      slot.startedAt = null
      await release
      await updateRecord(id, failedToClose
        ? { state: 'error', lastError: failure('SPACE_STOP_FAILED', '空间实例未能干净关闭，可在下次进入时重试。') }
        : { state: 'stopped', lastError: null })
    })()
    slot.closing = closing
    try {
      await closing
    } finally {
      if (slot.closing === closing) slot.closing = null
      if (slots.get(id) === slot && slot.leaseCount === 0 && slot.runtime === null && slot.startPromise === null) {
        slots.delete(id)
      }
    }
  }

  async function retire(id: SpaceId, slot: RuntimeSlot): Promise<void> {
    if (slot.leaseCount > 0 || slot.startPromise !== null) return
    if (slot.closing !== null) return slot.closing
    const busy = slot.runtime !== null ? await isBusy(id) : false
    // A probe can take time. Re-acquire/re-entry during that wait wins over the
    // earlier idle decision; never close a Host that is now leased or starting.
    if (slot.leaseCount > 0 || slot.startPromise !== null) {
      cancelIdle(slot)
      if (findRecord(id)?.state === 'draining') await updateRecord(id, { state: 'ready', lastError: null })
      return
    }
    if (slot.runtime !== null && busy) {
      // 释放租约后活动状态变忙：撤销待回收，保留实例与 ready 状态。
      cancelIdle(slot)
      if (findRecord(id)?.state === 'draining') await updateRecord(id, { state: 'ready', lastError: null })
      return
    }
    await closeSlot(id, slot)
  }

  function scheduleRetire(id: SpaceId, slot: RuntimeSlot): void {
    cancelIdle(slot)
    if (slot.leaseCount !== 0) return
    slot.idleTimer = setTimeout(() => {
      slot.idleTimer = null
      void retire(id, slot).catch(() => undefined)
    }, idleTtlMs)
  }

  async function ensureStarted(id: SpaceId, slot: RuntimeSlot): Promise<SpaceResult<SpaceSummary>> {
    if (slot.closing !== null) await slot.closing.catch(() => undefined)
    if (slot.runtime !== null) {
      const current = findRecord(id)
      if (current !== undefined) return { ok: true, value: project(current) }
    }
    if (slot.startPromise !== null) return slot.startPromise
    if (shuttingDown) return failed(failure('SPACE_START_FAILED', '空间管理器已关闭，无法启动实例。'))
    const activeCount = [...slots.values()].filter((item) => item.runtime !== null || item.startPromise !== null).length
    if (activeCount >= maxActive) return failed(failure('SPACE_LIMIT_REACHED', '同时运行的空间实例已达上限，请先关闭其他空间。'))
    const record = findRecord(id)
    if (record === undefined) return failed(failure('SPACE_NOT_FOUND', '空间不存在。'))
    const paths = spacePathsFor(rootDir, id)
    const started = (async (): Promise<SpaceResult<SpaceSummary>> => {
      const lockPath = join(paths.spaceDir, RUNTIME_LOCK)
      // 同一 manager 的 slot 不可能已有存活锁；不同 manager/进程通过磁盘锁互斥。
      if (slot.lockNonce !== null) {
        await releaseLock(lockPath, slot.lockNonce).catch(() => undefined)
        slot.lockNonce = null
        slot.lockPath = null
      }
      const lockNonce = await createLock(lockPath, 0)
      if (lockNonce === null) return failed(failure('SPACE_LOCKED', '该空间正在由另一个运行实例使用。'))
      slot.lockPath = lockPath
      slot.lockNonce = lockNonce
      const abort = new AbortController()
      slot.abort = abort
      try {
        for (const directory of [paths.dshHome, paths.workspace, paths.workbench, paths.state]) {
          await mkdir(directory, { recursive: true, mode: 0o700 })
          await chmod(directory, 0o700).catch(() => undefined)
        }
        await updateRecord(id, { state: 'starting', lastError: null })
        const currentRecord = findRecord(id)
        const runtime = await options.runtimeFactory.start({
          spaceId: id,
          label: currentRecord?.label ?? id,
          disabledPlugins: [...(currentRecord?.disabledPlugins ?? [])],
          ...paths,
          signal: abort.signal,
          loopbackHost: currentRecord?.loopbackHost ?? undefined,
        })
        if (shuttingDown || abort.signal.aborted) {
          await runtime.close().catch(() => undefined)
          await releaseLock(lockPath, lockNonce).catch(() => undefined)
          slot.lockNonce = null
          slot.lockPath = null
          slot.abort = null
          slot.endpoint = null
          slot.pid = null
          slot.startedAt = null
          await updateRecord(id, { state: 'stopped', lastError: null })
          return failed(failure('SPACE_START_FAILED', '实例启动期间管理器已关闭，启动已取消。'))
        }
        slot.runtime = runtime
        slot.endpoint = runtime.endpoint ?? null
        slot.pid = runtime.pid ?? null
        slot.startedAt = runtime.startedAt ?? now().toISOString()
        const summary = await updateRecord(id, { state: 'ready', lastError: null })
        if (summary === null) {
          await runtime.close().catch(() => undefined)
          slot.runtime = null
          slot.endpoint = null
          slot.pid = null
          slot.startedAt = null
          await releaseLock(lockPath, lockNonce).catch(() => undefined)
          slot.lockNonce = null
          slot.lockPath = null
          return failed(failure('SPACE_REGISTRY_FAILED', '无法保存空间状态，未保留运行实例。'))
        }
        return { ok: true, value: summary }
      } catch (error) {
        slot.runtime = null
        slot.endpoint = null
        slot.pid = null
        slot.startedAt = null
        slot.abort = null
        await releaseLock(lockPath, lockNonce).catch(() => undefined)
        slot.lockNonce = null
        slot.lockPath = null
        const publicFailure = readSpaceStartFailure(error)
          ?? failure('SPACE_START_FAILED', '空间实例启动失败，可稍后重试。')
        await updateRecord(id, { state: 'error', lastError: publicFailure })
        return failed(publicFailure)
      }
    })()
    slot.startPromise = started
    try {
      return await started
    } finally {
      if (slot.startPromise === started) slot.startPromise = null
      if (slot.leaseCount === 0 && slot.runtime === null && slot.closing === null) {
        if (slots.get(id) === slot) slots.delete(id)
      }
    }
  }

  const manager: SpaceManager = {
    async create(input) {
      const label = typeof input.label === 'string' ? input.label.trim() : ''
      if (label.length === 0 || label.length > 60 || label.includes('\u0000')) {
        return failed(failure('SPACE_INVALID_ID', '空间名称需为 1–60 个可见字符。'))
      }
      const id = input.id ?? nextId()
      if (!spaceIdIsValid(id)) return failed(failure('SPACE_INVALID_ID', '空间标识必须是 3–48 位小写字母、数字或连字符，且以字母开头。'))
      try {
        await ensureReady()
        return await mutate(async () => {
          if (findRecord(id) !== undefined) return failed(failure('SPACE_ALREADY_EXISTS', '相同标识的空间已经存在。'))
          const paths = spacePathsFor(rootDir, id)
          if (await lstat(paths.spaceDir).catch(() => null) !== null) {
            return failed(failure('SPACE_ALREADY_EXISTS', '目标空间目录已经存在但未登记，未覆盖。'))
          }
          await mkdir(spacesRoot, { recursive: true, mode: 0o700 })
          await mkdir(paths.spaceDir, { mode: 0o700 })
          try {
            for (const directory of [paths.dshHome, paths.workspace, paths.workbench, paths.state]) {
              await mkdir(directory, { mode: 0o700 })
              await chmod(directory, 0o700).catch(() => undefined)
            }
            await chmod(paths.spaceDir, 0o700).catch(() => undefined)
            const timestamp = now().toISOString()
            const usedHosts = new Set(records
              .map((item) => item.loopbackHost)
              .filter((host): host is string => typeof host === 'string'
                && host !== CONTROL_LOOPBACK_HOST && isValidSpaceLoopbackHost(host)))
            const record: StoredSpace = {
              id,
              label,
              state: 'stopped',
              revision: 1,
              createdAt: timestamp,
              updatedAt: timestamp,
              lastError: null,
              mounted: true,
              loopbackHost: loopbackHostMode === 'same-host' ? CONTROL_LOOPBACK_HOST : nextLoopbackHost(usedHosts),
              disabledPlugins: [],
            }
            const next = [...records, record]
            await writeRegistry(next)
            records = next
            return { ok: true, value: project(record) }
          } catch {
            for (const directory of [paths.state, paths.workbench, paths.workspace, paths.dshHome, paths.spaceDir]) {
              await rmdir(directory).catch(() => undefined)
            }
            return failed(failure('SPACE_REGISTRY_FAILED', '无法初始化空间目录或注册表。'))
          }
        })
      } catch (error) {
        if (errorCode(error) === 'SPACE_LOCKED') return failed(failure('SPACE_LOCKED', '空间注册表正在被其他进程更新，请重试。'))
        return failed(failure('SPACE_REGISTRY_FAILED', '空间注册表不可用，未创建空间。'))
      }
    },

    async list() {
      try {
        await ensureReady()
        return { ok: true, value: records.map(project) }
      } catch {
        return failed(failure('SPACE_REGISTRY_FAILED', '空间注册表不可用。'))
      }
    },

    async get(spaceId) {
      try {
        await ensureReady()
        const record = findRecord(spaceId)
        return record === undefined
          ? failed(failure('SPACE_NOT_FOUND', '空间不存在。'))
          : { ok: true, value: project(record) }
      } catch {
        return failed(failure('SPACE_REGISTRY_FAILED', '空间注册表不可用。'))
      }
    },

    async acquire(spaceId) {
      if (!spaceIdIsValid(spaceId)) return failed(failure('SPACE_INVALID_ID', '空间标识不合法。'))
      if (shuttingDown) return failed(failure('SPACE_START_FAILED', '空间管理器已关闭。'))
      try {
        await ensureReady()
        const record = findRecord(spaceId)
        if (record === undefined) return failed(failure('SPACE_NOT_FOUND', '空间不存在。'))
        if (record.mounted === false) return failed(failure('SPACE_NOT_MOUNTED', '空间已解除挂载，请先重新挂载再启动。'))
      } catch {
        return failed(failure('SPACE_REGISTRY_FAILED', '空间注册表不可用。'))
      }
      const slot = slotFor(spaceId)
      if (slot.leaseCount === 0 && slot.runtime === null && slot.startPromise === null && slot.closing === null) {
        const activeCount = [...slots.values()].filter((item) => item !== slot
          && (item.runtime !== null || item.startPromise !== null)).length
        if (activeCount >= maxActive) {
          if (slotFor(spaceId) === slot) slots.delete(spaceId)
          return failed(failure('SPACE_LIMIT_REACHED', '同时运行的空间实例已达上限，请先关闭其他空间。'))
        }
      }
      slot.leaseCount += 1
      cancelIdle(slot)
      // 进入运行中再次取得租约时，取消待回收状态并恢复 ready。
      if (slot.runtime !== null && findRecord(spaceId)?.state === 'draining') {
        await updateRecord(spaceId, { state: 'ready', lastError: null })
      }
      const result = await ensureStarted(spaceId, slot)
      if (!result.ok) {
        slot.leaseCount = Math.max(0, slot.leaseCount - 1)
        if (slot.leaseCount === 0) {
          cancelIdle(slot)
          if (slot.runtime === null && slot.startPromise === null && slot.closing === null && slots.get(spaceId) === slot) {
            slots.delete(spaceId)
          } else if (slot.runtime !== null) {
            scheduleRetire(spaceId, slot)
          }
        }
        return result
      }
      let released = false
      const lease: SpaceLease = {
        space: result.value,
        release: async () => {
          if (released) return
          released = true
          slot.leaseCount = Math.max(0, slot.leaseCount - 1)
          if (slot.leaseCount === 0) {
            if (slot.runtime !== null || slot.startPromise !== null) {
              const busy = await isBusy(spaceId)
              // A new lease may arrive while the probe is in flight. Re-entry
              // cancels draining instead of leaving a leased Host marked for close.
              if (!shuttingDown && !busy && slot.leaseCount === 0) {
                await updateRecord(spaceId, { state: 'draining', lastError: null })
                if (!shuttingDown && slot.leaseCount === 0) scheduleRetire(spaceId, slot)
              }
            }
          }
        },
      }
      return { ok: true, value: lease }
    },

    async inspect(spaceId) {
      if (!spaceIdIsValid(spaceId)) return failed(failure('SPACE_INVALID_ID', '空间标识不合法。'))
      try {
        await ensureReady()
      } catch {
        return failed(failure('SPACE_REGISTRY_FAILED', '空间注册表不可用。'))
      }
      const record = findRecord(spaceId)
      if (record === undefined) return failed(failure('SPACE_NOT_FOUND', '空间不存在。'))
      const slot = slots.get(spaceId)
      const activity = await readActivity(spaceId)
      const running = slot !== undefined && slot.runtime !== null
      const starting = slot !== undefined && slot.startPromise !== null
      const retainReasons: string[] = []
      if (slot !== undefined && slot.leaseCount > 0) retainReasons.push('lease')
      if (starting) retainReasons.push('starting')
      if (slot !== undefined && slot.closing !== null) retainReasons.push('closing')
      if (activity.activeTasks > 0) retainReasons.push('active-tasks')
      if (activity.pendingApprovals > 0) retainReasons.push('pending-approvals')
      if ((activity.pluginTasks ?? 0) > 0) retainReasons.push('plugin-tasks')
      if (activity.status === 'unknown') retainReasons.push('activity-unknown')
      const info: SpaceInstanceInfo = {
        spaceId,
        state: record.state,
        mounted: record.mounted,
        loopbackHost: record.loopbackHost ?? '',
        running,
        starting,
        endpoint: running && slot !== undefined ? slot.endpoint : null,
        pid: running && slot !== undefined ? slot.pid : null,
        startedAt: running && slot !== undefined ? slot.startedAt : null,
        leaseCount: slot?.leaseCount ?? 0,
        activity,
        retainReasons,
      }
      return { ok: true, value: info }
    },

    async updatePluginPolicy(spaceId, input: SpacePluginPolicyUpdateInput): Promise<SpaceResult<SpacePluginPolicyValue>> {
      if (!spaceIdIsValid(spaceId)) return failed(failure('SPACE_INVALID_ID', '空间标识不合法。'))
      if (!isRecord(input) || !('disabledPlugins' in input)) {
        return failed(failure('SPACE_INVALID_PLUGIN_POLICY', '插件策略必须为 { disabledPlugins: string[] }。'))
      }
      const normalized = normalizeDisabledPlugins(input.disabledPlugins)
      if (!normalized.ok) return failed(failure('SPACE_INVALID_PLUGIN_POLICY', normalized.message))
      try {
        await ensureReady()
      } catch {
        return failed(failure('SPACE_REGISTRY_FAILED', '空间注册表不可用。'))
      }
      try {
        return await mutate(async () => {
          const record = findRecord(spaceId)
          if (record === undefined) return failed(failure('SPACE_NOT_FOUND', '空间不存在。'))
          const current = (record.disabledPlugins ?? []) as readonly WorkbenchPluginPolicyId[]
          const changed = normalized.value.length !== current.length
            || normalized.value.some((id, index) => id !== current[index])
          let restartRequired = false
          if (changed) {
            record.disabledPlugins = [...normalized.value]
            record.revision += 1
            record.updatedAt = now().toISOString()
            try {
              await writeRegistry(records)
            } catch {
              // 写盘失败时回滚内存记录，下一次 mutate 也会从磁盘重读。
              record.disabledPlugins = [...current]
              record.revision -= 1
              return failed(failure('SPACE_REGISTRY_FAILED', '无法保存空间插件策略。'))
            }
            const slot = slots.get(spaceId)
            restartRequired = slot !== undefined && (slot.runtime !== null || slot.startPromise !== null)
          }
          return {
            ok: true as const,
            value: {
              space: project(record),
              disabledPlugins: [...normalized.value],
              restartRequired,
            },
          }
        })
      } catch {
        return failed(failure('SPACE_REGISTRY_FAILED', '无法保存空间插件策略。'))
      }
    },

    async refresh(spaceId) {
      try {
        await ensureReady()
      } catch {
        return failed(failure('SPACE_REGISTRY_FAILED', '空间注册表不可用。'))
      }
      if (spaceId !== undefined) {
        if (!spaceIdIsValid(spaceId)) return failed(failure('SPACE_INVALID_ID', '空间标识不合法。'))
        if (findRecord(spaceId) === undefined) return failed(failure('SPACE_NOT_FOUND', '空间不存在。'))
      }
      const targets: Array<[SpaceId, RuntimeSlot]> = spaceId === undefined
        ? [...slots.entries()]
        : (() => {
            const slot = slots.get(spaceId)
            return slot === undefined ? [] : [[spaceId, slot] as [SpaceId, RuntimeSlot]]
          })()
      for (const [id, slot] of targets) {
        if (slot.runtime === null || slot.leaseCount > 0 || slot.startPromise !== null || slot.closing !== null) continue
        if (await isBusy(id)) {
          cancelIdle(slot)
          if (findRecord(id)?.state === 'draining') await updateRecord(id, { state: 'ready', lastError: null })
          continue
        }
        if (slot.idleTimer === null) {
          if (findRecord(id)?.state !== 'draining') await updateRecord(id, { state: 'draining', lastError: null })
          scheduleRetire(id, slot)
        }
      }
      const current = findRecord(spaceId ?? '')
      if (spaceId !== undefined && current === undefined) return failed(failure('SPACE_NOT_FOUND', '空间不存在。'))
      return { ok: true, value: records.map(project) }
    },

    async stop(spaceId) {
      if (!spaceIdIsValid(spaceId)) return failed(failure('SPACE_INVALID_ID', '空间标识不合法。'))
      if (shuttingDown) return failed(failure('SPACE_STOP_FAILED', '空间管理器已关闭。'))
      try {
        await ensureReady()
      } catch {
        return failed(failure('SPACE_REGISTRY_FAILED', '空间注册表不可用。'))
      }
      const record = findRecord(spaceId)
      if (record === undefined) return failed(failure('SPACE_NOT_FOUND', '空间不存在。'))
      if (await isBusy(spaceId)) {
        return failed(failure('SPACE_BUSY', '空间仍有活跃任务或待审批操作，暂不能停止。'))
      }
      const slot = slots.get(spaceId)
      if (slot === undefined) {
        if (record.state !== 'stopped') {
          const updated = await updateRecord(spaceId, { state: 'stopped', lastError: null })
          if (updated === null) return failed(failure('SPACE_REGISTRY_FAILED', '无法保存空间状态。'))
          return { ok: true, value: updated }
        }
        return { ok: true, value: project(record) }
      }
      cancelIdle(slot)
      // 显式停止由用户发起：使控制面已持有的租约失效，避免旧 lease 阻止关闭。
      slot.leaseCount = 0
      if (slot.startPromise !== null) {
        slot.abort?.abort()
        await slot.startPromise.catch(() => undefined)
      }
      if (slot.closing !== null) await slot.closing.catch(() => undefined)
      if (slot.runtime !== null) await closeSlot(spaceId, slot)
      else if (slot.lockPath !== null && slot.lockNonce !== null) {
        await releaseLock(slot.lockPath, slot.lockNonce).catch(() => undefined)
        slot.lockPath = null
        slot.lockNonce = null
        slot.abort = null
      }
      if (slots.get(spaceId) === slot && slot.leaseCount === 0 && slot.runtime === null && slot.startPromise === null && slot.closing === null) {
        slots.delete(spaceId)
      }
      const current = findRecord(spaceId)
      if (current === undefined) return failed(failure('SPACE_REGISTRY_FAILED', '无法读取空间状态。'))
      if (current.state !== 'stopped') {
        const updated = await updateRecord(spaceId, { state: 'stopped', lastError: null })
        if (updated === null) return failed(failure('SPACE_REGISTRY_FAILED', '无法保存空间状态。'))
        return { ok: true, value: updated }
      }
      return { ok: true, value: project(current) }
    },

    async unmount(spaceId) {
      if (!spaceIdIsValid(spaceId)) return failed(failure('SPACE_INVALID_ID', '空间标识不合法。'))
      try {
        await ensureReady()
      } catch {
        return failed(failure('SPACE_REGISTRY_FAILED', '空间注册表不可用。'))
      }
      const pre = findRecord(spaceId)
      if (pre === undefined) return failed(failure('SPACE_NOT_FOUND', '空间不存在。'))
      if (!pre.mounted) return failed(failure('SPACE_NOT_MOUNTED', '空间当前未挂载。'))
      if (await isBusy(spaceId)) {
        return failed(failure('SPACE_BUSY', '空间仍有活跃任务或待审批操作，暂不能解除挂载。'))
      }
      let slot = slots.get(spaceId)
      // 刚完成自动回收时 slot.closing 可能还在收尾；等待它结束再判断，避免把已停止实例误报为占用。
      if (slot !== undefined && slot.closing !== null && slot.runtime === null
        && slot.startPromise === null && slot.leaseCount === 0) {
        await slot.closing.catch(() => undefined)
        slot = slots.get(spaceId)
      }
      if (slot !== undefined && (slot.runtime !== null || slot.startPromise !== null
        || slot.closing !== null || slot.leaseCount > 0)) {
        return failed(failure('SPACE_IN_USE', '空间实例仍在运行或持有租约，请先停止后再解除挂载。'))
      }
      try {
        return await mutate(async () => {
          const current = findRecord(spaceId)
          if (current === undefined) return failed(failure('SPACE_NOT_FOUND', '空间不存在。'))
          if (!current.mounted) return failed(failure('SPACE_NOT_MOUNTED', '空间当前未挂载。'))
          if (records.filter((item) => item.mounted).length <= 1) {
            return failed(failure('SPACE_LAST_MOUNT', '至少保留一个已挂载空间，不能解除挂载最后一个。'))
          }
          current.mounted = false
          current.state = 'stopped'
          current.lastError = null
          current.revision += 1
          current.updatedAt = now().toISOString()
          await writeRegistry(records)
          if (slot !== undefined && slot.leaseCount === 0 && slot.runtime === null
            && slot.startPromise === null && slot.closing === null && slots.get(spaceId) === slot) {
            slots.delete(spaceId)
          }
          return { ok: true, value: project(current) }
        })
      } catch {
        return failed(failure('SPACE_REGISTRY_FAILED', '无法保存空间状态，未解除挂载。'))
      }
    },

    async mount(spaceId) {
      if (!spaceIdIsValid(spaceId)) return failed(failure('SPACE_INVALID_ID', '空间标识不合法。'))
      try {
        await ensureReady()
      } catch {
        return failed(failure('SPACE_REGISTRY_FAILED', '空间注册表不可用。'))
      }
      const pre = findRecord(spaceId)
      if (pre === undefined) return failed(failure('SPACE_NOT_FOUND', '空间不存在。'))
      if (pre.mounted) return { ok: true, value: project(pre) }
      const paths = spacePathsFor(rootDir, spaceId)
      try {
        const realSpace = await realpath(paths.spaceDir).catch(() => null)
        const realRoot = await realpath(rootDir).catch(() => null)
        // 不能只比较拼接路径：Windows 临时目录/目录联接的 realpath 可能展开 8.3 短名或联接目标。
        // 以数据根的真实路径为基准，确保空间目录确实位于 <root>/spaces/<id>。
        const expected = realRoot === null ? null : resolve(realRoot, 'spaces', spaceId)
        const samePath = realSpace !== null && (process.platform === 'win32'
          ? expected !== null && resolve(realSpace).toLowerCase() === expected.toLowerCase()
          : expected !== null && resolve(realSpace) === expected)
        if (!samePath) return failed(failure('SPACE_DIRECTORY_INVALID', '空间目录不存在或不是本应用登记的目录，无法重新挂载。'))
        for (const directory of [paths.spaceDir, paths.dshHome, paths.workspace, paths.workbench, paths.state]) {
          const info = await lstat(directory).catch(() => null)
          if (info === null || !info.isDirectory() || info.isSymbolicLink()) {
            return failed(failure('SPACE_DIRECTORY_INVALID', '空间目录结构不完整或被链接替换，无法重新挂载。'))
          }
        }
      } catch {
        return failed(failure('SPACE_DIRECTORY_INVALID', '空间目录不可读，无法重新挂载。'))
      }
      const runtimeLock = await readLock(resolve(paths.spaceDir, RUNTIME_LOCK)).catch(() => ({ info: null, exists: false }))
      if (await lockIsLive(runtimeLock, Date.now())) {
        return failed(failure('SPACE_LOCKED', '该空间正在被另一个运行实例使用，暂时无法重新挂载。'))
      }
      try {
        return await mutate(async () => {
          const current = findRecord(spaceId)
          if (current === undefined) return failed(failure('SPACE_NOT_FOUND', '空间不存在。'))
          if (current.mounted) return { ok: true, value: project(current) }
          current.mounted = true
          current.state = 'stopped'
          current.lastError = null
          current.revision += 1
          current.updatedAt = now().toISOString()
          await writeRegistry(records)
          return { ok: true, value: project(current) }
        })
      } catch {
        return failed(failure('SPACE_REGISTRY_FAILED', '无法保存空间状态，未重新挂载。'))
      }
    },

    async issueEntry(spaceId, context) {
      if (!spaceIdIsValid(spaceId)) return failed(failure('SPACE_INVALID_ID', '空间标识不合法。'))
      try {
        await ensureReady()
      } catch {
        return failed(failure('SPACE_REGISTRY_FAILED', '空间注册表不可用。'))
      }
      const record = findRecord(spaceId)
      if (record === undefined) return failed(failure('SPACE_NOT_FOUND', '空间不存在。'))
      if (!record.mounted) return failed(failure('SPACE_NOT_MOUNTED', '空间已解除挂载。'))
      const slot = slots.get(spaceId)
      if (slot === undefined || slot.runtime === null) {
        return failed(failure('SPACE_START_FAILED', '空间实例未运行，无法签发官方 Host 入口。'))
      }
      const runtime = slot.runtime
      if (typeof runtime.issueEntry !== 'function') {
        return failed(failure('SPACE_START_FAILED', '官方 Host 实例未提供认证入口签发接口。'))
      }
      try {
        const grant = await runtime.issueEntry({ windowId: context.windowId, epoch: context.epoch })
        if (grant === null || typeof grant !== 'object' || typeof grant.url !== 'string' || grant.url.length === 0) {
          return failed(failure('SPACE_START_FAILED', '官方 Host 返回的认证入口无效。'))
        }
        return {
          ok: true,
          value: {
            url: grant.url,
            expiresAt: typeof grant.expiresAt === 'string' ? grant.expiresAt : null,
          },
        }
      } catch {
        return failed(failure('SPACE_START_FAILED', '官方 Host 未能签发认证入口。'))
      }
    },

    async shutdown() {
      if (shutdownPromise !== null) return shutdownPromise
      shuttingDown = true
      shutdownPromise = (async () => {
        await readyPromise?.catch(() => undefined)
        for (const slot of slots.values()) cancelIdle(slot)
        for (const [id, slot] of [...slots.entries()]) {
          slot.leaseCount = 0
          if (slot.abort !== null) slot.abort.abort()
          await slot.startPromise?.catch(() => undefined)
          await slot.closing?.catch(() => undefined)
          if (slot.runtime !== null) await closeSlot(id, slot).catch(() => undefined)
        }
        // 即使某实例关闭失败，也不把本实例的锁留给下一个进程误判为活跃。
        for (const [id, slot] of [...slots.entries()]) {
          if (!slots.has(id)) continue
          if (slot.lockPath !== null && slot.lockNonce !== null) {
            await releaseLock(slot.lockPath, slot.lockNonce).catch(() => undefined)
          }
          slot.lockPath = null
          slot.lockNonce = null
          slots.delete(id)
        }
      })()
      return shutdownPromise
    },
  }
  return manager
}

export type {
  ControlEntryGrant,
  SpaceActivity,
  SpaceActivityProbe,
  SpaceEndpoint,
  SpaceFailure,
  SpaceId,
  SpaceInstanceInfo,
  SpaceInstance,
  SpaceLease,
  SpaceManager,
  SpaceManagerOptions,
  SpaceResult,
  SpaceRuntimePaths,
  SpaceState,
  SpaceSummary,
} from '../../shared/space-contract.ts'

export {
  CONTROL_LOOPBACK_HOST,
  isValidSpaceLoopbackHost,
  loopbackOrigin,
  nextLoopbackHost,
  spaceLoopbackCandidates,
} from './loopback.ts'
