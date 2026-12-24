/**
 * 多空间控制面纯逻辑（不依赖 HTTP，不代理官方 Host 的任何请求）。
 *
 * 注入 SpaceManager（私有 HOME/目录/锁/租约/实例）与可选 SpaceEntryLauncher
 * （官方 Host 自己的认证入口签发；缺省时用运行实例的 issueEntry，再缺省报错）。
 * 本模块只维护：启动 pin、每窗口独立绑定表、epoch 校验、安全选择与脱敏空间视图。
 * 所有会改状态的操作串行执行，避免并发激活重复启动或 epoch 交错。
 */
import { randomUUID } from 'node:crypto'
import type {
  ControlActivateInput,
  ControlActivateValue,
  ControlBindingUpdateInput,
  ControlBindingValue,
  ControlEntryGrant,
  ControlErrorCode,
  ControlFailure,
  ControlResult,
  ControlSpaceListValue,
  ControlSpacePolicyValue,
  ControlSpaceValue,
  ControlWindowRegisterInput,
  ControlWindowValue,
  SpaceActivity,
  SpaceEndpoint,
  SpaceEntryLauncher,
  SpaceFailure,
  SpaceId,
  SpaceInstanceInfo,
  SpaceLease,
  SpaceManager,
  SpacePluginPolicyUpdateInput,
  SpaceSummary,
  SpaceView,
  SpaceWindowBinding,
  SpaceWindowView,
} from '../../shared/space-contract.ts'
import {
  commitActivationFailure,
  commitNewActivation,
  createWindowRecord,
  detachSpace,
  iso,
  reactivateRetained,
  updateActiveBindingRefs,
  windowView,
  type BindingRefs,
  type WindowRecord,
} from './bindings.ts'
import { isValidSpaceEndpoint, validateEntryGrant } from './entry.ts'

export interface SpaceControlPlaneOptions {
  readonly manager: SpaceManager
  /** 可注入的官方 Host 入口签发器；省略时使用 SpaceManager.issueEntry（运行实例自身）。 */
  readonly launcher?: SpaceEntryLauncher
  readonly now?: () => number
  readonly windowIdFactory?: () => string
}

export interface SpaceControlPlane {
  listSpaces(): Promise<ControlResult<ControlSpaceListValue>>
  createSpace(input: { readonly label: string; readonly id?: string }): Promise<ControlResult<ControlSpaceValue>>
  startSpace(spaceId: SpaceId): Promise<ControlResult<ControlSpaceValue>>
  stopSpace(spaceId: SpaceId): Promise<ControlResult<ControlSpaceValue>>
  unmountSpace(spaceId: SpaceId): Promise<ControlResult<ControlSpaceValue>>
  mountSpace(spaceId: SpaceId): Promise<ControlResult<ControlSpaceValue>>
  /**
   * 更新并持久化按空间插件策略；返回最新策略与空间视图。
   * 不热卸载、不自动重启；空间运行/启动中时 restartRequired=true（重启后生效）。
   */
  updatePluginPolicy(spaceId: SpaceId, input: SpacePluginPolicyUpdateInput): Promise<ControlResult<ControlSpacePolicyValue>>
  registerWindow(input?: ControlWindowRegisterInput): Promise<ControlResult<ControlWindowValue>>
  getWindow(windowId: string): Promise<ControlResult<ControlWindowValue>>
  activate(input: ControlActivateInput): Promise<ControlResult<ControlActivateValue>>
  updateBinding(windowId: string, input: ControlBindingUpdateInput): Promise<ControlResult<ControlBindingValue>>
  /** 释放控制面持有的全部租约/pin；不调用 manager.shutdown()（由上层决定）。 */
  dispose(): Promise<void>
}

const WINDOW_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{2,79}$/

function fail<T>(code: ControlErrorCode, message: string, window?: SpaceWindowView): ControlResult<T> {
  const error: ControlFailure = { code, message }
  return window === undefined ? { ok: false, error } : { ok: false, error, window }
}

function fromSpace<T>(error: SpaceFailure, window?: SpaceWindowView): ControlResult<T> {
  return fail<T>(error.code, error.message, window)
}

function sanitizeSummary(summary: SpaceSummary): SpaceSummary {
  return {
    id: summary.id,
    label: summary.label,
    state: summary.state,
    revision: summary.revision,
    createdAt: summary.createdAt,
    updatedAt: summary.updatedAt,
    lastError: summary.lastError === null ? null : { code: summary.lastError.code, message: summary.lastError.message },
    mounted: summary.mounted,
    loopbackHost: summary.loopbackHost,
    disabledPlugins: [...(summary.disabledPlugins ?? [])],
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/** undefined = 未提供（保留旧值/null）；null = 清空；字符串 = 新引用（空串视为 null）。 */
function normalizeRef(value: unknown, name: string):
  | { readonly ok: true; readonly value: string | null | undefined }
  | { readonly ok: false; readonly message: string } {
  if (value === undefined) return { ok: true, value: undefined }
  if (value === null) return { ok: true, value: null }
  if (typeof value !== 'string') return { ok: false, message: `${name} 必须为字符串或 null。` }
  const trimmed = value.trim()
  if (trimmed.length === 0) return { ok: true, value: null }
  if (trimmed.length > 200 || /[\u0000-\u001f\u007f]/.test(trimmed)) {
    return { ok: false, message: `${name} 超过长度限制或包含控制字符。` }
  }
  return { ok: true, value: trimmed }
}

interface RuntimeSnapshot {
  readonly endpoint: SpaceEndpoint
  readonly pid: number | null
}

export function createSpaceControlPlane(options: SpaceControlPlaneOptions): SpaceControlPlane {
  const manager = options.manager
  const launcher = options.launcher
  const now = options.now ?? Date.now
  const windowIdFactory = options.windowIdFactory ?? (() => `win-${randomUUID()}`)

  const windows = new Map<string, WindowRecord<SpaceLease>>()
  const pins = new Map<SpaceId, SpaceLease>()
  let tail: Promise<void> = Promise.resolve()

  function exclusive<T>(task: () => Promise<T>): Promise<T> {
    const run = tail.then(task, task)
    tail = run.then(() => undefined, () => undefined)
    return run
  }

  function collectSpaceWindows(spaceId: SpaceId): SpaceView['windows'] {
    const list: Array<SpaceView['windows'][number]> = []
    for (const record of windows.values()) {
      if (record.active !== null && record.active.binding.spaceId === spaceId) {
        const binding = record.active.binding
        list.push({
          windowId: record.windowId,
          epoch: binding.epoch,
          status: 'active',
          workspaceRef: binding.workspaceRef,
          sessionId: binding.sessionId,
        })
      }
      const retained = record.retained.get(spaceId)
      if (retained !== undefined) {
        const binding = retained.binding
        list.push({
          windowId: record.windowId,
          epoch: binding.epoch,
          status: 'retained',
          workspaceRef: binding.workspaceRef,
          sessionId: binding.sessionId,
        })
      }
    }
    return list.sort((a, b) => a.windowId.localeCompare(b.windowId) || a.status.localeCompare(b.status))
  }

  async function buildSpaceView(summary: SpaceSummary): Promise<ControlResult<SpaceView>> {
    const inspected = await manager.inspect(summary.id)
    if (!inspected.ok) return fromSpace(inspected.error)
    return {
      ok: true,
      value: {
        summary: sanitizeSummary(summary),
        instance: inspected.value,
        windows: collectSpaceWindows(summary.id),
      },
    }
  }

  async function getSpaceView(spaceId: SpaceId): Promise<ControlResult<SpaceView>> {
    const summary = await manager.get(spaceId)
    if (!summary.ok) return fromSpace(summary.error)
    return buildSpaceView(summary.value)
  }

  async function getSpaceValue(spaceId: SpaceId): Promise<ControlResult<ControlSpaceValue>> {
    const view = await getSpaceView(spaceId)
    if (!view.ok) return view
    return { ok: true, value: { space: view.value } }
  }

  async function runtimeSnapshot(spaceId: SpaceId): Promise<RuntimeSnapshot | null> {
    const inspected = await manager.inspect(spaceId)
    if (!inspected.ok || !inspected.value.running || inspected.value.endpoint === null) return null
    if (!isValidSpaceEndpoint(inspected.value.endpoint)) return null
    return { endpoint: inspected.value.endpoint, pid: inspected.value.pid }
  }

  async function issueGrant(
    spaceId: SpaceId,
    windowId: string,
    epoch: number,
    runtime: RuntimeSnapshot,
  ): Promise<{ readonly ok: true; readonly value: ControlEntryGrant } | { readonly ok: false; readonly message: string }> {
    let grant: unknown
    try {
      if (launcher !== undefined) {
        grant = await launcher.issueEntry({
          spaceId,
          windowId,
          epoch,
          endpoint: {
            host: runtime.endpoint.host,
            port: runtime.endpoint.port,
            origin: runtime.endpoint.origin,
          },
          pid: runtime.pid,
        })
      } else {
        const issued = await manager.issueEntry(spaceId, { windowId, epoch })
        if (!issued.ok) return { ok: false, message: issued.error.message }
        grant = issued.value
      }
    } catch {
      return { ok: false, message: '官方 Host 未能签发认证入口，未切换。' }
    }
    const validated = validateEntryGrant(grant, runtime.endpoint)
    if (!validated.ok) return { ok: false, message: validated.message }
    return { ok: true, value: validated.value }
  }

  async function releaseLeases(leases: readonly SpaceLease[]): Promise<void> {
    for (const lease of leases) await lease.release().catch(() => undefined)
  }

  const plane: SpaceControlPlane = {
    async listSpaces() {
      const refreshed = await manager.refresh()
      if (!refreshed.ok) return fromSpace(refreshed.error)
      const listed = await manager.list()
      if (!listed.ok) return fromSpace(listed.error)
      const spaces: SpaceView[] = []
      for (const summary of listed.value) {
        const view = await buildSpaceView(summary)
        if (!view.ok) return view
        spaces.push(view.value)
      }
      return { ok: true, value: { spaces } }
    },

    createSpace(input) {
      return exclusive(async () => {
        if (!isRecord(input) || typeof input.label !== 'string') {
          return fail('CONTROL_INVALID_INPUT', '创建空间需要 label。')
        }
        if (input.id !== undefined && typeof input.id !== 'string') {
          return fail('CONTROL_INVALID_INPUT', '空间标识必须为字符串。')
        }
        const created = await manager.create({
          label: input.label,
          ...(input.id === undefined ? {} : { id: input.id }),
        })
        if (!created.ok) return fromSpace(created.error)
        const view = await buildSpaceView(created.value)
        return view.ok ? { ok: true as const, value: { space: view.value } } : view
      })
    },

    startSpace(spaceId) {
      return exclusive(async () => {
        if (typeof spaceId !== 'string') return fail('CONTROL_INVALID_INPUT', '空间标识必须为字符串。')
        const existingPin = pins.get(spaceId)
        if (existingPin !== undefined) {
          const snapshot = await runtimeSnapshot(spaceId)
          if (snapshot !== null) return getSpaceValue(spaceId)
          pins.delete(spaceId)
          await existingPin.release().catch(() => undefined)
        }
        const lease = await manager.acquire(spaceId)
        if (!lease.ok) return fromSpace(lease.error)
        // 显式启动由控制面保留 pin 租约，直到 stop；不会因闲置 TTL 自动回收。
        pins.set(spaceId, lease.value)
        return getSpaceValue(spaceId)
      })
    },

    stopSpace(spaceId) {
      return exclusive(async () => {
        if (typeof spaceId !== 'string') return fail('CONTROL_INVALID_INPUT', '空间标识必须为字符串。')
        const stopped = await manager.stop(spaceId)
        if (!stopped.ok) return fromSpace(stopped.error)
        const error: SpaceFailure = { code: 'SPACE_STOPPED', message: '空间已停止，请重新选择或进入。' }
        const stamp = now()
        for (const record of windows.values()) {
          const released = detachSpace(record, spaceId, error, stamp)
          await releaseLeases(released.map((entry) => entry.lease))
        }
        const pin = pins.get(spaceId)
        if (pin !== undefined) {
          pins.delete(spaceId)
          await pin.release().catch(() => undefined)
        }
        return getSpaceValue(spaceId)
      })
    },

    unmountSpace(spaceId) {
      return exclusive(async () => {
        if (typeof spaceId !== 'string') return fail('CONTROL_INVALID_INPUT', '空间标识必须为字符串。')
        const unmounted = await manager.unmount(spaceId)
        if (!unmounted.ok) return fromSpace(unmounted.error)
        return getSpaceValue(spaceId)
      })
    },

    mountSpace(spaceId) {
      return exclusive(async () => {
        if (typeof spaceId !== 'string') return fail('CONTROL_INVALID_INPUT', '空间标识必须为字符串。')
        const mounted = await manager.mount(spaceId)
        if (!mounted.ok) return fromSpace(mounted.error)
        return getSpaceValue(spaceId)
      })
    },

    updatePluginPolicy(spaceId, input) {
      return exclusive(async () => {
        if (typeof spaceId !== 'string') return fail('CONTROL_INVALID_INPUT', '空间标识必须为字符串。')
        if (!isRecord(input)) return fail('CONTROL_INVALID_INPUT', '插件策略参数必须为对象。')
        const keys = Object.keys(input)
        if (keys.some((key) => key !== 'disabledPlugins') || !Array.isArray(input.disabledPlugins)) {
          return fail('CONTROL_INVALID_INPUT', '插件策略请求体只能包含 disabledPlugins 字符串数组。')
        }
        const updated = await manager.updatePluginPolicy(spaceId, { disabledPlugins: input.disabledPlugins })
        if (!updated.ok) return fromSpace(updated.error)
        const view = await getSpaceView(spaceId)
        if (!view.ok) return view
        return {
          ok: true,
          value: {
            space: view.value,
            disabledPlugins: [...updated.value.disabledPlugins],
            restartRequired: updated.value.restartRequired,
          },
        }
      })
    },

    registerWindow(input) {
      return exclusive(async () => {
        if (input !== undefined && !isRecord(input)) return fail('CONTROL_INVALID_INPUT', '窗口注册参数无效。')
        const requested = input?.windowId
        if (requested !== undefined && (typeof requested !== 'string' || !WINDOW_ID_PATTERN.test(requested))) {
          return fail('CONTROL_INVALID_INPUT', '窗口标识格式无效。')
        }
        let windowId = requested
        if (windowId === undefined) {
          let generated = ''
          for (let attempt = 0; attempt < 5; attempt += 1) {
            generated = windowIdFactory()
            if (typeof generated === 'string' && WINDOW_ID_PATTERN.test(generated) && !windows.has(generated)) break
            generated = ''
          }
          if (generated === '') return fail('CONTROL_INTERNAL', '无法生成窗口标识。')
          windowId = generated
        }
        const existing = windows.get(windowId)
        if (existing !== undefined) return { ok: true, value: { window: windowView(existing) } }
        const record = createWindowRecord<SpaceLease>(windowId, now())
        windows.set(windowId, record)
        return { ok: true, value: { window: windowView(record) } }
      })
    },

    async getWindow(windowId) {
      if (typeof windowId !== 'string') return fail('CONTROL_INVALID_INPUT', '窗口标识必须为字符串。')
      const record = windows.get(windowId)
      if (record === undefined) return fail('CONTROL_WINDOW_NOT_FOUND', '窗口尚未注册。')
      return { ok: true, value: { window: windowView(record) } }
    },

    activate(input) {
      return exclusive(async () => {
        if (!isRecord(input)) return fail('CONTROL_INVALID_INPUT', '激活参数无效。')
        const { windowId, spaceId, expectedEpoch } = input as Partial<ControlActivateInput> & Record<string, unknown>
        if (typeof windowId !== 'string') return fail('CONTROL_INVALID_INPUT', '缺少窗口标识。')
        const record = windows.get(windowId)
        if (record === undefined) return fail('CONTROL_WINDOW_NOT_FOUND', '窗口尚未注册。')
        if (typeof spaceId !== 'string') return fail('CONTROL_INVALID_INPUT', '缺少目标空间标识。')
        if (typeof expectedEpoch !== 'number' || !Number.isSafeInteger(expectedEpoch) || expectedEpoch < 0) {
          return fail('CONTROL_INVALID_INPUT', 'expectedEpoch 必须为非负整数。')
        }
        const workspaceRef = normalizeRef(input.workspaceRef, 'workspaceRef')
        if (!workspaceRef.ok) return fail('CONTROL_INVALID_INPUT', workspaceRef.message)
        const sessionId = normalizeRef(input.sessionId, 'sessionId')
        if (!sessionId.ok) return fail('CONTROL_INVALID_INPUT', sessionId.message)
        const refs: BindingRefs = {}
        if (workspaceRef.value !== undefined) (refs as { workspaceRef?: string | null }).workspaceRef = workspaceRef.value
        if (sessionId.value !== undefined) (refs as { sessionId?: string | null }).sessionId = sessionId.value

        if (record.epoch !== expectedEpoch) {
          return fail('CONTROL_STALE_EPOCH', '窗口代次已变化，本次激活被拒绝。', windowView(record))
        }

        const summaryResult = await manager.get(spaceId)
        if (!summaryResult.ok) return fromSpace(summaryResult.error, windowView(record))
        if (!summaryResult.value.mounted) {
          return fail('SPACE_NOT_MOUNTED', '空间已解除挂载，请先重新挂载。', windowView(record))
        }

        const nowMs = now()
        const nowIso = iso(nowMs)
        const nextEpoch = record.epoch + 1

        // 1) 已绑定同一目标：幂等，不重复启动、不递增 epoch，仅重签入口。
        if (record.status === 'bound' && record.active !== null && record.active.binding.spaceId === spaceId) {
          const snapshot = await runtimeSnapshot(spaceId)
          if (snapshot !== null) {
            const grant = await issueGrant(spaceId, windowId, record.active.binding.epoch, snapshot)
            if (!grant.ok) return fail('CONTROL_ENTRY_FAILED', grant.message, windowView(record))
            if (workspaceRef.value !== undefined || sessionId.value !== undefined) {
              updateActiveBindingRefs(record, { epoch: record.epoch, refs, nowMs })
            }
            return {
              ok: true,
              value: { window: windowView(record), binding: { ...record.active.binding }, entry: grant.value },
            }
          }
          // 实例意外消失：丢弃失效的 active 绑定并释放残留租约，再按新目标重新获取。
          const stale = record.active
          record.active = null
          await stale.lease.release().catch(() => undefined)
        }

        // 2) 回切 retained：复用同一实例/租约/引用，新 epoch 拒绝迟到回包。
        const retained = record.retained.get(spaceId)
        if (retained !== undefined) {
          const snapshot = await runtimeSnapshot(spaceId)
          if (snapshot !== null) {
            const grant = await issueGrant(spaceId, windowId, nextEpoch, snapshot)
            if (!grant.ok) return fail('CONTROL_ENTRY_FAILED', grant.message, windowView(record))
            const active = reactivateRetained(record, { spaceId, newEpoch: nextEpoch, refs, nowMs })
            if (active === null) return fail('CONTROL_INTERNAL', '保留绑定状态异常。', windowView(record))
            return {
              ok: true,
              value: { window: windowView(record), binding: { ...active.binding }, entry: grant.value },
            }
          }
          // 保留实例已不在运行：丢弃失效保留绑定与其租约，走全新启动路径。
          record.retained.delete(spaceId)
          await retained.lease.release().catch(() => undefined)
        }

        // 3) 全新目标（或重新启动失效目标）：获取租约（同空间并发自动合并启动）。
        const leaseResult = await manager.acquire(spaceId)
        if (!leaseResult.ok) {
          commitActivationFailure(record, {
            epoch: nextEpoch,
            error: { code: leaseResult.error.code, message: leaseResult.error.message },
            nowMs,
          })
          return fromSpace(leaseResult.error, windowView(record))
        }
        const lease = leaseResult.value
        const snapshot = await runtimeSnapshot(spaceId)
        if (snapshot === null) {
          await lease.release().catch(() => undefined)
          const message = '官方 Host 未报告可用的 loopback 端点，未切换。'
          commitActivationFailure(record, {
            epoch: nextEpoch,
            error: { code: 'SPACE_START_FAILED', message },
            nowMs,
          })
          return fail('CONTROL_ENTRY_FAILED', message, windowView(record))
        }
        const grant = await issueGrant(spaceId, windowId, nextEpoch, snapshot)
        if (!grant.ok) {
          await lease.release().catch(() => undefined)
          commitActivationFailure(record, {
            epoch: nextEpoch,
            error: { code: 'SPACE_START_FAILED', message: grant.message },
            nowMs,
          })
          return fail('CONTROL_ENTRY_FAILED', grant.message, windowView(record))
        }
        const binding: SpaceWindowBinding = {
          windowId,
          spaceId,
          epoch: nextEpoch,
          workspaceRef: workspaceRef.value ?? null,
          sessionId: sessionId.value ?? null,
          boundAt: nowIso,
          updatedAt: nowIso,
        }
        commitNewActivation(record, { binding, lease, nowMs })
        return {
          ok: true,
          value: { window: windowView(record), binding: { ...binding }, entry: grant.value },
        }
      })
    },

    updateBinding(windowId, input) {
      return exclusive(async () => {
        if (typeof windowId !== 'string') return fail('CONTROL_INVALID_INPUT', '窗口标识必须为字符串。')
        const record = windows.get(windowId)
        if (record === undefined) return fail('CONTROL_WINDOW_NOT_FOUND', '窗口尚未注册。')
        if (!isRecord(input)) return fail('CONTROL_INVALID_INPUT', '绑定更新参数无效。', windowView(record))
        const epoch = (input as Partial<ControlBindingUpdateInput>).epoch
        if (typeof epoch !== 'number' || !Number.isSafeInteger(epoch) || epoch < 0) {
          return fail('CONTROL_INVALID_INPUT', 'epoch 必须为非负整数。', windowView(record))
        }
        const workspaceRef = normalizeRef(input.workspaceRef, 'workspaceRef')
        if (!workspaceRef.ok) return fail('CONTROL_INVALID_INPUT', workspaceRef.message, windowView(record))
        const sessionId = normalizeRef(input.sessionId, 'sessionId')
        if (!sessionId.ok) return fail('CONTROL_INVALID_INPUT', sessionId.message, windowView(record))
        if (record.active === null || record.epoch !== epoch || record.active.binding.epoch !== epoch) {
          return fail('CONTROL_STALE_EPOCH', '窗口绑定代次已变化，旧操作被拒绝。', windowView(record))
        }
        const refs: BindingRefs = {}
        if (workspaceRef.value !== undefined) (refs as { workspaceRef?: string | null }).workspaceRef = workspaceRef.value
        if (sessionId.value !== undefined) (refs as { sessionId?: string | null }).sessionId = sessionId.value
        const binding = updateActiveBindingRefs(record, { epoch, refs, nowMs: now() })
        if (binding === null) return fail('CONTROL_STALE_EPOCH', '窗口绑定代次已变化，旧操作被拒绝。', windowView(record))
        return { ok: true, value: { window: windowView(record), binding: { ...binding } } }
      })
    },

    async dispose() {
      const leases: SpaceLease[] = []
      for (const record of windows.values()) {
        if (record.active !== null) leases.push(record.active.lease)
        for (const retained of record.retained.values()) leases.push(retained.lease)
      }
      for (const pin of pins.values()) leases.push(pin)
      pins.clear()
      windows.clear()
      await releaseLeases(leases)
    },
  }

  return plane
}

export type { SpaceActivity, SpaceInstanceInfo }
