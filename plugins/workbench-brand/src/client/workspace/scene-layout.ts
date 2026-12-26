/**
 * Native sidebar layout capture/restoration helpers extracted from the
 * controller. Pure with respect to workbench state: they only read or drive
 * the public sidebarRight expansion/fullscreen controls and return measured
 * restoration results.
 */
import type {
  ReturnToWorkRestoration,
  SidebarRightServiceLike,
  WorkSceneLayout,
  WorkTabBinding,
  WorkTabObservation,
} from './contract.ts'

/** Structural shape of one pending `openTab` request tracked by the controller. */
export interface TrackedSceneRequestLike {
  readonly sessionId: string
  readonly tabId: string
  readonly expectedBinding: WorkTabBinding
  readonly requestedAt: number
}

/**
 * Defaults come from live tab info when available, otherwise from native
 * sidebar state and the most recent tracked tab request for the same work.
 */
export function resolveDefaultSceneLayout(
  service: SidebarRightServiceLike | null,
  binding: WorkTabBinding,
  observation: WorkTabObservation | null,
  requests: Iterable<TrackedSceneRequestLike>,
): WorkSceneLayout {
  let expanded = observation ? observation.expanded : true
  let fullscreen = observation ? observation.fullscreen : false
  if (!observation) {
    try {
      const value = service?.isExpanded?.()
      if (typeof value === 'boolean') expanded = value
    } catch { /* keep default */ }
    try {
      const value = service?.isFullscreen?.()
      if (typeof value === 'boolean') fullscreen = value
    } catch { /* keep default */ }
  }
  let tabId = observation?.tabId ?? null
  if (!tabId) {
    let latest: TrackedSceneRequestLike | null = null
    for (const request of requests) {
      if (request.sessionId !== binding.sessionId || request.expectedBinding.workId !== binding.workId) continue
      if (!latest || request.requestedAt > latest.requestedAt) latest = request
    }
    tabId = latest?.tabId ?? null
  }
  return {
    expanded,
    fullscreen,
    paneId: observation?.paneId ?? null,
    tabId,
  }
}

export interface SceneLayoutRestorationResult {
  readonly layout: ReturnToWorkRestoration['layout']
  readonly missing: readonly ('expansion' | 'fullscreen')[]
}

/**
 * Applies expanded/fullscreen after a work tab was reopened. Missing or
 * unconfirmed APIs are reported per capability instead of assumed restored.
 */
export function restoreSceneLayout(
  service: SidebarRightServiceLike | null,
  layout: WorkSceneLayout,
): SceneLayoutRestorationResult {
  const missing: ('expansion' | 'fullscreen')[] = []
  let hadExpansionApi = false
  let hadFullscreenApi = false
  if (service && typeof service.isExpanded === 'function' && typeof service.toggleExpanded === 'function') {
    hadExpansionApi = true
    try {
      if (service.isExpanded() !== layout.expanded) service.toggleExpanded()
      const after = service.isExpanded()
      if (after !== layout.expanded) missing.push('expansion')
    } catch {
      missing.push('expansion')
    }
  } else {
    missing.push('expansion')
  }
  if (service && typeof service.isFullscreen === 'function'
    && typeof service.enterFullscreen === 'function' && typeof service.exitFullscreen === 'function') {
    hadFullscreenApi = true
    try {
      if (service.isFullscreen() !== layout.fullscreen) {
        if (layout.fullscreen) service.enterFullscreen()
        else service.exitFullscreen()
      }
      const after = service.isFullscreen()
      if (after !== layout.fullscreen) missing.push('fullscreen')
    } catch {
      missing.push('fullscreen')
    }
  } else {
    missing.push('fullscreen')
  }
  const status: ReturnToWorkRestoration['layout'] = missing.length === 0
    ? 'restored'
    : !hadExpansionApi && !hadFullscreenApi ? 'unsupported' : 'partial'
  return { layout: status, missing: Object.freeze(missing) }
}
