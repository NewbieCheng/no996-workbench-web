import { unknownSpaceActivity } from '../../shared/space-activity.ts'
import type { SpaceActivity, SpaceActivityProbe, SpaceId } from '../../shared/space-contract.ts'

export function createSpaceActivityReader(options: {
  readonly probe?: SpaceActivityProbe
  readonly timeoutMs?: number
}): {
  readonly readActivity: (id: SpaceId) => Promise<SpaceActivity>
  readonly isBusy: (id: SpaceId) => Promise<boolean>
} {
  async function readActivity(id: SpaceId): Promise<SpaceActivity> {
    if (typeof options.probe !== 'function') return { activeTasks: 0, pendingApprovals: 0 }
    const timeoutMs = Math.max(1, Math.floor(options.timeoutMs ?? 1_500))
    let timer: ReturnType<typeof setTimeout> | null = null
    const timeout = new Promise<never>((_resolve, reject) => {
      timer = setTimeout(() => reject(new Error('ACTIVITY_PROBE_TIMEOUT')), timeoutMs)
    })
    try {
      const raw = await Promise.race([Promise.resolve().then(() => options.probe!(id)), timeout])
      if (raw === undefined || raw === null) return unknownSpaceActivity('activity-probe-empty') as unknown as SpaceActivity
      if (raw.status === 'unknown') {
        const unknown = unknownSpaceActivity(raw.reasons?.[0] ?? 'activity-unknown')
        return {
          ...unknown,
          sampledAt: typeof raw.sampledAt === 'string' ? raw.sampledAt : null,
          ...(raw.sources ? { sources: raw.sources } : {}),
          ...(raw.reasons ? { reasons: raw.reasons } : {}),
        } as SpaceActivity
      }
      const count = (value: unknown): number | null => (
        typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : null
      )
      const activeTasks = count(raw.activeTasks)
      const pendingApprovals = count(raw.pendingApprovals)
      const pluginTasks = raw.pluginTasks === undefined ? undefined : count(raw.pluginTasks)
      if (activeTasks === null || pendingApprovals === null || pluginTasks === null) {
        return unknownSpaceActivity('activity-malformed') as unknown as SpaceActivity
      }
      // Legacy two-field probes keep their exact shape for older callers.
      if (raw.status === undefined && raw.pluginTasks === undefined && raw.sampledAt === undefined) {
        return { activeTasks, pendingApprovals }
      }
      return {
        activeTasks,
        pendingApprovals,
        ...(raw.status ? { status: raw.status } : {}),
        ...(pluginTasks !== undefined ? { pluginTasks } : {}),
        ...(raw.sampledAt !== undefined ? { sampledAt: raw.sampledAt } : {}),
        ...(raw.sources ? { sources: raw.sources } : {}),
        ...(raw.reasons ? { reasons: raw.reasons } : {}),
      }
    } catch (error) {
      const reason = error instanceof Error && error.message === 'ACTIVITY_PROBE_TIMEOUT'
        ? 'activity-probe-timeout'
        : 'activity-probe-failed'
      // 活动状态不可判定时按“未知/忙”处理（fail-closed），绝不因探测失败误杀实例。
      return unknownSpaceActivity(reason) as unknown as SpaceActivity
    } finally {
      if (timer !== null) clearTimeout(timer)
    }
  }
  async function isBusy(id: SpaceId): Promise<boolean> {
    const activity = await readActivity(id)
    return activity.status === 'unknown'
      || activity.activeTasks > 0
      || activity.pendingApprovals > 0
      || (activity.pluginTasks ?? 0) > 0
  }
  return { readActivity, isBusy }
}
