/**
 * Official DSH Right-Sidebar & Floating Window chat integration.
 *
 * Replaces the custom `shell.overlay` (`ChatDockOverlay`) completely with the
 * official `@deepseek-ai/dsh-client-ui-sidebar-right` + `dsh-client-ui-dockkit`
 * service registered by `@deepseek-ai/dsh-client-ui-subagent`:
 *
 * - `dsh-resource://subagentchat/session/<id>` (root session)
 * - `dsh-resource://subagentchat/session/<child>?parent=<parent>&mode=<mode>` (member/subagent)
 * - `destination: 'sidebar'` -> docked right-hand session tab (native tab bar, split, resize)
 * - `destination: 'float'`   -> native floating chat window (drag, resize, dock-back, close)
 *
 * Zero custom chat overlay, zero custom floating chrome, zero second composer.
 */
import type { NativeChatDockHandle, NativeChatOpenOptions } from './controller.ts'
import {
  createChatDockState,
  normalizeChatDockTarget,
  type ChatDockPresentation,
  type ChatDockState,
  type ChatDockTarget,
} from './state.ts'

const SUBAGENT_CHAT_PREFIX = 'dsh-resource://subagentchat/session/'

function subagentAddressOf(value: unknown): {
  readonly parentSessionId: string
  readonly childSessionId: string
  readonly mode: string
} | undefined {
  if (typeof value !== 'object' || value === null) return undefined
  const record = value as Record<string, unknown>
  if (
    typeof record.parentSessionId !== 'string' || record.parentSessionId.length === 0
    || typeof record.childSessionId !== 'string' || record.childSessionId.length === 0
    || typeof record.mode !== 'string' || record.mode.length === 0
  ) {
    return undefined
  }
  return {
    parentSessionId: record.parentSessionId,
    childSessionId: record.childSessionId,
    mode: record.mode,
  }
}

function officialTarget(target: ChatDockTarget, lookup?: (id: string) => unknown) {
  if (target.kind === 'subagent') return {
    parentSessionId: target.parentSessionId, childSessionId: target.childSessionId, mode: target.subagentMode,
  }
  return subagentAddressOf(lookup?.(target.sessionId)) ?? target.sessionId
}

export function buildSidebarChatAddress(
  target: ChatDockTarget,
  subagentAddress?: (id: string) => unknown,
): string {
  const addressed = officialTarget(target, subagentAddress)
  if (typeof addressed !== 'string') {
    const query = new URLSearchParams({
      parent: addressed.parentSessionId,
      mode: addressed.mode,
    })
    return `${SUBAGENT_CHAT_PREFIX}${encodeURIComponent(addressed.childSessionId)}?${query}`
  }
  return `${SUBAGENT_CHAT_PREFIX}${encodeURIComponent(addressed)}`
}

function resolveCurrentMainTarget(sessions: any): ChatDockTarget | undefined {
  try {
    const byId = sessions?.list?.getSnapshot?.()?.byId ?? {}
    for (const entry of Object.values(byId) as Array<{ id?: string; retainedBy?: Record<string, number> }>) {
      if (typeof entry?.id === 'string' && entry.id.length > 0 && (entry.retainedBy?.mainView ?? 0) > 0) {
        return { kind: 'session', sessionId: entry.id }
      }
    }
  } catch {
    // Ignore snapshot errors.
  }
  return undefined
}

export function registerNativeChat(ctx: any): NativeChatDockHandle {
  const listeners = new Set<() => void>()
  let lastTarget: ChatDockTarget | undefined
  let lastPresentation: ChatDockPresentation = 'float'
  let disposed = false

  const emit = () => {
    for (const listener of listeners) {
      try { listener() } catch { /* ignore */ }
    }
  }

  const getSidebarRight = () => (typeof ctx?.get === 'function' ? ctx.get('sidebarRight') : undefined) ?? ctx?.sidebarRight

  const getSnapshot = (): ChatDockState => {
    const sr = getSidebarRight()
    let expanded = false
    try {
      expanded = Boolean(sr?.isExpanded?.())
    } catch {
      expanded = false
    }
    const activePanelId = ctx?.layout?.panelInfo?.getSnapshot?.()?.activePanelId ?? null
    const base = createChatDockState({
      mainActive: activePanelId === null,
    })
    return {
      ...base,
      mode: expanded ? lastPresentation : 'closed',
      lastPresentation,
      ...(lastTarget ? { target: lastTarget } : {}),
    }
  }

  const openTarget = (options: NativeChatOpenOptions = {}): void => {
    if (disposed) return
    const explicit = options.target === undefined ? undefined : normalizeChatDockTarget(options.target)
    if (options.target !== undefined && explicit === undefined) return
    const target = explicit ?? resolveCurrentMainTarget(ctx?.sessions)
    if (!target) {
      // Never force-navigate away from 总控台 when no session exists yet.
      lastTarget = undefined
      emit()
      return
    }
    lastTarget = target
    const presentation: ChatDockPresentation = options.presentation === 'dock' ? 'dock' : 'float'
    lastPresentation = presentation

    const sr = getSidebarRight()
    if (typeof sr?.openResource === 'function' && (!sr.mounted || sr.mounted.getSnapshot() !== undefined)) {
      const address = buildSidebarChatAddress(target, id => ctx.sessions?.subagentAddress?.(id))
      sr.openResource(address, {
        kind: 'subagentchat',
        destination: presentation === 'float' ? 'float' : 'sidebar',
      })
      emit()
      return
    }

    // Fallback when sidebarRight service is absent: open official main session.
    if (typeof ctx?.uiWorkspace?.openSession === 'function') {
      ctx.uiWorkspace.openSession(officialTarget(target, id => ctx.sessions?.subagentAddress?.(id)))
      emit()
      return
    }
    ctx?.layout?.selectPanel?.(null)
    emit()
  }

  const close = (): void => {
    if (disposed) return
    const sr = getSidebarRight()
    try {
      if (sr?.isExpanded?.()) sr.toggleExpanded?.()
    } catch {
      // Ignore.
    }
    emit()
  }

  const toggle = (options: NativeChatOpenOptions = {}): void => {
    if (disposed) return
    const sr = getSidebarRight()
    const presentation = options.presentation === 'float' ? 'float' : 'dock'
    if (presentation === 'dock' && !options.target && sr?.isExpanded?.()) {
      close()
      return
    }
    openTarget(options)
  }

  const setPresentation = (presentation: ChatDockPresentation): void => {
    if (disposed) return
    if (presentation !== 'dock' && presentation !== 'float') return
    lastPresentation = presentation
    if (lastTarget) openTarget({ target: lastTarget, presentation })
    else emit()
  }

  const restoreMain = (): void => {
    if (disposed) return
    const target = lastTarget ?? resolveCurrentMainTarget(ctx?.sessions)
    if (target && typeof ctx?.uiWorkspace?.openSession === 'function') {
      ctx.uiWorkspace.openSession(officialTarget(target, id => ctx.sessions?.subagentAddress?.(id)))
    } else {
      ctx?.layout?.selectPanel?.(null)
    }
    emit()
  }

  const handle: NativeChatDockHandle = {
    open: openTarget,
    close,
    toggle,
    setPresentation,
    restoreMain,
    getSnapshot,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    dispose() {
      disposed = true
      listeners.clear()
    },
  }

  ctx.effect(() => () => handle.dispose(), 'no996-workbench-brand: official sidebarRight chat handle')

  return handle
}
