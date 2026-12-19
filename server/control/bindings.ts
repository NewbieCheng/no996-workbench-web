/**
 * 纯窗口绑定表逻辑（不碰磁盘、不启动实例）。
 *
 * - 每个 window 独立维护 epoch / status / active / retained，不存在进程级“当前空间”；
 * - 旧 active 在切到新空间时移入 retained（保留绑定与租约，A→B→A 复用同一实例）；
 * - 切换失败时 active 置空、status=safe-selection、epoch 递增，旧 active 仍保留可显式重连；
 * - retained 重新激活时保留 workspaceRef/sessionId/boundAt 与租约，但获得新的 epoch，
 *   因此旧代次的迟到请求一定被拒绝。
 */
import type {
  SpaceErrorCode,
  SpaceFailure,
  SpaceId,
  SpaceWindowBinding,
  SpaceWindowView,
  WindowBindingStatus,
} from '../../shared/space-contract.ts'

export interface BoundLease<TLease> {
  readonly binding: SpaceWindowBinding
  readonly lease: TLease
}

export interface WindowRecord<TLease> {
  readonly windowId: string
  epoch: number
  status: WindowBindingStatus
  active: BoundLease<TLease> | null
  readonly retained: Map<SpaceId, BoundLease<TLease>>
  lastError: SpaceFailure | null
  updatedAtMs: number
}

export interface BindingRefs {
  readonly workspaceRef?: string | null
  readonly sessionId?: string | null
}

export function iso(ms: number): string {
  return new Date(ms).toISOString()
}

export function createWindowRecord<TLease>(windowId: string, nowMs: number): WindowRecord<TLease> {
  return {
    windowId,
    epoch: 0,
    status: 'selecting',
    active: null,
    retained: new Map(),
    lastError: null,
    updatedAtMs: nowMs,
  }
}

function cloneBinding(binding: SpaceWindowBinding): SpaceWindowBinding {
  return {
    windowId: binding.windowId,
    spaceId: binding.spaceId,
    epoch: binding.epoch,
    workspaceRef: binding.workspaceRef,
    sessionId: binding.sessionId,
    boundAt: binding.boundAt,
    updatedAt: binding.updatedAt,
  }
}

export function windowView<TLease>(record: WindowRecord<TLease>): SpaceWindowView {
  return {
    windowId: record.windowId,
    epoch: record.epoch,
    status: record.status,
    active: record.active === null ? null : cloneBinding(record.active.binding),
    retained: [...record.retained.values()]
      .map((entry) => cloneBinding(entry.binding))
      .sort((a, b) => a.spaceId.localeCompare(b.spaceId)),
    lastError: record.lastError === null ? null : { ...record.lastError },
    updatedAt: iso(record.updatedAtMs),
  }
}

/** 把当前 active 移入 retained；不释放租约（仍由该窗口保留用于回切）。 */
export function moveActiveToRetained<TLease>(record: WindowRecord<TLease>): void {
  if (record.active === null) return
  const current = record.active
  record.retained.set(current.binding.spaceId, current)
  record.active = null
}

/** 新目标激活成功：旧 active 移入 retained，新 binding 成为 active 并携带租约。 */
export function commitNewActivation<TLease>(
  record: WindowRecord<TLease>,
  input: { readonly binding: SpaceWindowBinding; readonly lease: TLease; readonly nowMs: number },
): void {
  if (record.active !== null && record.active.binding.spaceId !== input.binding.spaceId) {
    moveActiveToRetained(record)
  }
  // 同空间替换由调用方先释放旧 active 租约；这里不把同名空间重复放进 retained。
  record.active = { binding: cloneBinding(input.binding), lease: input.lease }
  record.epoch = input.binding.epoch
  record.status = 'bound'
  record.lastError = null
  record.updatedAtMs = input.nowMs
}

/** 激活/切换失败：旧 active 仍保留（可在原实例上显式重连），窗口进入安全选择页。 */
export function commitActivationFailure<TLease>(
  record: WindowRecord<TLease>,
  input: { readonly epoch: number; readonly error: SpaceFailure; readonly nowMs: number },
): void {
  if (record.active !== null) moveActiveToRetained(record)
  record.epoch = input.epoch
  record.status = 'safe-selection'
  record.active = null
  record.lastError = { code: input.error.code, message: input.error.message }
  record.updatedAtMs = input.nowMs
}

/** 回切 retained 绑定：同一实例/租约/引用保留，仅 epoch 与 updatedAt 刷新。 */
export function reactivateRetained<TLease>(
  record: WindowRecord<TLease>,
  input: {
    readonly spaceId: SpaceId
    readonly newEpoch: number
    readonly refs?: BindingRefs
    readonly nowMs: number
  },
): BoundLease<TLease> | null {
  const retained = record.retained.get(input.spaceId)
  if (retained === undefined) return null
  record.retained.delete(input.spaceId)
  if (record.active !== null) moveActiveToRetained(record)
  const previous = retained.binding
  const nowIso = iso(input.nowMs)
  const binding: SpaceWindowBinding = {
    windowId: record.windowId,
    spaceId: previous.spaceId,
    epoch: input.newEpoch,
    workspaceRef: input.refs?.workspaceRef !== undefined ? input.refs.workspaceRef : previous.workspaceRef,
    sessionId: input.refs?.sessionId !== undefined ? input.refs.sessionId : previous.sessionId,
    boundAt: previous.boundAt,
    updatedAt: nowIso,
  }
  record.active = { binding, lease: retained.lease }
  record.epoch = input.newEpoch
  record.status = 'bound'
  record.lastError = null
  record.updatedAtMs = input.nowMs
  return record.active
}

/** 同一 active 目标上的工作区/会话引用更新；epoch 不匹配或没有 active 时返回 null（拒绝迟到操作）。 */
export function updateActiveBindingRefs<TLease>(
  record: WindowRecord<TLease>,
  input: { readonly epoch: number; readonly refs: BindingRefs; readonly nowMs: number },
): SpaceWindowBinding | null {
  if (record.active === null) return null
  if (record.epoch !== input.epoch || record.active.binding.epoch !== input.epoch) return null
  const previous = record.active.binding
  const nowIso = iso(input.nowMs)
  const binding: SpaceWindowBinding = {
    ...previous,
    workspaceRef: input.refs.workspaceRef !== undefined ? input.refs.workspaceRef : previous.workspaceRef,
    sessionId: input.refs.sessionId !== undefined ? input.refs.sessionId : previous.sessionId,
    updatedAt: nowIso,
  }
  record.active = { binding, lease: record.active.lease }
  record.updatedAtMs = input.nowMs
  return record.active.binding
}

/**
 * 空间被显式停止/不可用时，解除所有窗口对它的 active/retained 引用，返回需释放的租约。
 * 失去 active 的窗口回到安全选择页并递增 epoch；其它空间的 active/retained 不受影响。
 */
export function detachSpace<TLease>(
  record: WindowRecord<TLease>,
  spaceId: SpaceId,
  error: SpaceFailure,
  nowMs: number,
): BoundLease<TLease>[] {
  const released: BoundLease<TLease>[] = []
  if (record.active !== null && record.active.binding.spaceId === spaceId) {
    released.push(record.active)
    record.active = null
    record.epoch += 1
    record.status = 'safe-selection'
    record.lastError = { code: error.code, message: error.message }
    record.updatedAtMs = nowMs
  }
  const retained = record.retained.get(spaceId)
  if (retained !== undefined) {
    record.retained.delete(spaceId)
    released.push(retained)
  }
  return released
}

export function spaceError(code: SpaceErrorCode, message: string): SpaceFailure {
  return { code, message }
}
