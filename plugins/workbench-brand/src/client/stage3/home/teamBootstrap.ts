import { TEAM_LEAD_PRESET } from '../../../../../../shared/team-presets.ts'
import { getTeamProjection, Stage3ApiError, startTeamRoot } from '../api.ts'

type Lead = Awaited<ReturnType<typeof startTeamRoot>>
const pending = new Map<string, Promise<Lead>>()
const queues = new Map<string, Promise<unknown>>()

/** Share the dispatch lock across tabs. The in-process queue also covers WebViews without Web Locks. */
export async function withTeamLock<T>(pin: string, run: () => Promise<T>): Promise<T> {
  if (globalThis.navigator?.locks) return await navigator.locks.request(pin, run)
  const result = (queues.get(pin) ?? Promise.resolve()).then(run, run)
  queues.set(pin, result)
  return result.finally(() => { if (queues.get(pin) === result) queues.delete(pin) })
}

export function markTeamEnabled(pin: string, id: string) {
  // A later disabled projection is a user's choice. Never enforce a preference on every refresh.
  localStorage.setItem(`${pin}:initialized:${id}`, '1')
}

/** Undefined restores this space's pointer; an explicit empty selection creates a new group. */
export function prepareTeamLead(pin: string, selection?: string): Promise<Lead> {
  const existing = pending.get(pin)
  if (selection === undefined && existing) return existing
  const result = withTeamLock(pin, async (): Promise<Lead> => {
    const pinned = localStorage.getItem(pin) || ''
    const candidate = selection ?? pinned
    const remember = (id: string) => {
      if ((localStorage.getItem(pin) || '') !== pinned) throw new Error('工作群已切换，请重新读取。')
      localStorage.setItem(pin, id)
    }
    let current: Lead['projection'] | undefined
    if (candidate) {
      try {
        current = await getTeamProjection(candidate)
      } catch (error) {
        // Never create a second root on transport, permission, or plugin errors.
        if (selection !== undefined || !(error instanceof Stage3ApiError)
          || !['NON_LEAD_SESSION', 'SESSION_NOT_FOUND'].includes(error.code)) throw error
      }
      if (current?.agentPreset !== TEAM_LEAD_PRESET) {
        if (selection !== undefined) throw new Stage3ApiError('普通对话在原会话中打开，不更换团队。', 'NON_LEAD_SESSION')
        current = undefined
      }
    }
    if (current) {
      remember(candidate)
      if (current.enabled || localStorage.getItem(`${pin}:initialized:${candidate}`)) {
        if (current.enabled) markTeamEnabled(pin, candidate)
        return { rootId: candidate, projection: current }
      }
    }
    const lead = await startTeamRoot(current ? candidate : '', remember, current)
    markTeamEnabled(pin, lead.rootId)
    return lead
  })
  pending.set(pin, result)
  return result.finally(() => { if (pending.get(pin) === result) pending.delete(pin) })
}
