/**
 * Bounded `sidebarRight.mounted` confirmation extracted from the controller.
 *
 * `uiWorkspace.openSession()` is synchronous and returns void, so a navigation
 * intent owns one cancellable wait. Cancellation, expiry and a changed intent
 * all settle the same promise without touching the sidebar.
 */
import type { SidebarRightServiceLike } from './contract.ts'

export type MountRead =
  | { readonly ok: true; readonly sessionId: string | undefined }
  | { readonly ok: false }

export type MountWaitOutcome = 'mounted' | 'stale' | 'timeout' | 'error'

export interface WaitForMountedSessionOptions {
  readonly service: SidebarRightServiceLike | null
  readonly sessionId: string
  /** True while the caller's intent token is current and the controller is not disposed. */
  readonly isCurrent: () => boolean
  readonly registerCancel: (cancel: () => void) => void
  readonly unregisterCancel: (cancel: () => void) => void
  readonly readMounted: () => MountRead
  readonly timeoutMs: number
}

export function waitForMountedSession(options: WaitForMountedSessionOptions): Promise<MountWaitOutcome> {
  const { service, sessionId, isCurrent, registerCancel, unregisterCancel, readMounted, timeoutMs } = options
  return new Promise(resolve => {
    let done = false
    let timer: ReturnType<typeof setTimeout> | null = null
    let unsubscribe: (() => void) | void | undefined
    let finish: (outcome: MountWaitOutcome) => void = () => {}
    const cancel = (): void => { finish('stale') }
    finish = (outcome: MountWaitOutcome): void => {
      if (done) return
      done = true
      if (timer !== null) {
        clearTimeout(timer)
        timer = null
      }
      unregisterCancel(cancel)
      try { if (typeof unsubscribe === 'function') unsubscribe() } catch { /* ignore */ }
      resolve(outcome)
    }
    registerCancel(cancel)
    if (!isCurrent()) {
      finish('stale')
      return
    }
    const check = (): void => {
      if (done) return
      if (!isCurrent()) {
        finish('stale')
        return
      }
      const mount = readMounted()
      if (!mount.ok) {
        finish('error')
        return
      }
      if (mount.sessionId === sessionId) finish('mounted')
    }
    check()
    if (done) return
    try {
      const result = service?.mounted?.subscribe?.(check)
      if (typeof result === 'function') unsubscribe = result
    } catch {
      finish('error')
      return
    }
    if (done) return
    timer = setTimeout(() => {
      check()
      finish('timeout')
    }, timeoutMs)
    check()
  })
}
