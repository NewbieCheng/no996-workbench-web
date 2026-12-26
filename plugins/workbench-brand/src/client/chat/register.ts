/**
 * Unified official DSH embedded chat & right-sidebar bridge.
 *
 * - On the main Conversation panel (`activePanelId === null`): delegates to
 *   official `ctx.sidebarRight`.
 * - On ANY business panel (`总控台`, all 17 studio pages, `记忆`, `知识库`,
 *   `自动化任务`): mounts the real official `conversation.content` Factory
 *   (`variant: 'embedded'`) strictly below the 38px global topbar, pushing
 *   the left business page narrower without overlapping it.
 * - Opening is ALWAYS synchronous: when no session exists yet, the right
 *   column opens immediately showing "正在准备官方会话…", then attaches the
 *   created session — or displays the real error with Retry if creation fails.
 */
import chatDockCss from './chat-dock.css'
import type { ChatDockPendingState } from './contract.ts'
import { ChatConversationHost } from './ConversationHost.tsx'
import { NativeChatDockController, type NativeChatDockHandle, type NativeChatOpenOptions } from './controller.ts'
import { ChatDockOverlay } from './NativeChatDock.tsx'
import type { ChatDockPresentation } from './state.ts'
import { PANEL_ID } from '../tokens.ts'
import { resolveTeamDockSession } from './teamDock.ts'

const CHAT_HOST_SLOT = 'no996.chat.host'
const OVERLAY_ID = 'no996-native-chat-dock'
const SUBAGENT_CHAT_PREFIX = 'dsh-resource://subagentchat/session/'
const SPLIT_CHAT_EVENT = 'no996:split-chat'

function resolveBestSessionId(ctx: any): string | undefined {
  const byId = ctx?.sessions?.list?.getSnapshot?.()?.byId ?? {}
  const entries = Object.values(byId) as Array<{ id?: string; retainedBy?: Record<string, number> }>
  // Ordinary UI only reuses the currently retained main-view session or a
  // current-space session. Studio runs are opened by their exact new sessionId
  // from the execution bridge, never guessed from this global fallback.
  const main = entries.find((e) => typeof e?.id === 'string' && e.id.length > 0 && (e.retainedBy?.mainView ?? 0) > 0)
  if (main?.id) return main.id
  return entries.find((e) => typeof e?.id === 'string' && e.id.length > 0)?.id
}

async function createOfficialSession(): Promise<{ sessionId?: string; error?: string }> {
  try {
    const rpcId = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `rpc-${Date.now()}-${Math.random().toString(16).slice(2)}`
    const res = await fetch('/api/session/create', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { accept: 'application/json', 'content-type': 'application/json' },
      body: JSON.stringify({
        type: 'client-request',
        rpcId,
        method: 'session/create',
        // Ordinary conversations use the official default preset.
        payload: { args: { request: {} } },
      }),
    })
    const body = await res.json().catch(() => null)
    if (!res.ok) {
      return { error: `创建会话失败（HTTP ${res.status}）` }
    }
    if (body?.result?.ok !== true) {
      const msg = body?.result?.error?.message
      return { error: typeof msg === 'string' && msg.trim() ? msg.trim() : '官方会话服务拒绝了创建请求' }
    }
    const sessionId = body?.result?.value?.sessionId
    if (typeof sessionId === 'string' && sessionId.length > 0) {
      return { sessionId }
    }
    return { error: '官方会话服务未返回有效的 sessionId' }
  } catch (error) {
    return { error: error instanceof Error ? error.message : '网络异常，未能创建会话' }
  }
}

export function registerNativeChat(ctx: any): NativeChatDockHandle {
  const controller = new NativeChatDockController({
    sessions: ctx.sessions,
    layout: ctx.layout,
    uiWorkspace: ctx.uiWorkspace,
    ...(typeof window === 'undefined' ? {} : {
      initialViewport: { width: window.innerWidth, height: window.innerHeight },
    }),
    ...(typeof document === 'undefined' ? {} : {
      getActiveElement: () => document.activeElement,
    }),
  })
  // Keep the controller's main-conversation ownership flag in sync with the
  // official layout before any studio page requests the left-dock slot.
  // `open()` also syncs it, but a page mount must not have its request
  // discarded because a stale `mainActive` flag was still set.
  controller.attach()

  const activePanel = () => ctx?.layout?.panelInfo?.getSnapshot?.()?.activePanelId ?? null
  const isMainActive = () => activePanel() === null
  let pending: ChatDockPendingState = { phase: 'idle', presentation: 'dock', message: '', team: activePanel() === PANEL_ID }
  const pendingListeners = new Set<() => void>()
  const setPending = (next: ChatDockPendingState) => {
    pending = next
    for (const listener of pendingListeners) {
      try { listener() } catch { /* ignore */ }
    }
  }
  const dismissPending = () => setPending({ phase: 'idle', presentation: pending.presentation, message: '', team: activePanel() === PANEL_ID })

  // Inject chat-dock styles cleanly while plugin is active.
  ctx.effect(() => {
    if (typeof document === 'undefined') return undefined
    const style = document.createElement('style')
    style.dataset.no996ChatDock = ''
    style.textContent = chatDockCss
    document.head.appendChild(style)
    return () => { style.remove() }
  }, 'no996-workbench-brand: chat dock styles')

  const getSidebarRight = () => (typeof ctx?.get === 'function' ? ctx.get('sidebarRight') : undefined) ?? ctx?.sidebarRight

  const createAndOpen = (presentation: ChatDockPresentation): void => {
    const team = activePanel() === PANEL_ID
    if (pending.phase === 'creating' && pending.team === team) return
    const request: ChatDockPendingState = {
      phase: 'creating', presentation, team,
      message: team ? '正在连接总控台团队…' : '正在准备官方对话会话…',
    }
    setPending(request)
    void (team ? resolveTeamDockSession() : createOfficialSession()).then(({ sessionId, error }) => {
      // Closing, changing panels or choosing a specific member supersedes this request.
      if (pending !== request) return
      if (sessionId) {
        dismissPending()
        controller.open({ target: sessionId, presentation })
        return
      }
      setPending({ ...request, phase: 'error', message: error ?? '未能创建官方会话' })
    })
  }

  const openViaBestHost = (options: NativeChatOpenOptions = {}): void => {
    const presentation: ChatDockPresentation = options.presentation === 'float' ? 'float' : 'dock'
    if (isMainActive() && typeof options.target === 'string') {
      const sr = getSidebarRight()
      if (typeof sr?.openResource === 'function' && sr.mounted?.getSnapshot?.() !== undefined) {
        sr.openResource(`${SUBAGENT_CHAT_PREFIX}${encodeURIComponent(options.target)}`, {
          kind: 'subagentchat',
          destination: presentation === 'float' ? 'float' : 'sidebar',
        })
        return
      }
    }
    if (options.target === undefined && activePanel() === PANEL_ID) {
      createAndOpen(presentation)
      return
    }
    const fallbackTarget = options.target ?? resolveBestSessionId(ctx)
    if (!fallbackTarget) {
      createAndOpen(presentation)
      return
    }
    setPending({ phase: 'idle', presentation, message: '', team: activePanel() === PANEL_ID })
    controller.open({
      target: fallbackTarget,
      presentation,
      ...(typeof options.label === 'string' && options.label.trim().length > 0
        ? { label: options.label.trim() }
        : {}),
    })
  }

  const toggleViaBestHost = (presentation: ChatDockPresentation = 'dock'): void => {
    if (isMainActive()) {
      const sr = getSidebarRight()
      if (sr && sr.mounted?.getSnapshot?.() !== undefined) {
        if (sr.isExpanded?.()) sr.toggleExpanded?.()
        else openViaBestHost({ presentation })
        return
      }
    }
    if (pending.phase !== 'idle') {
      dismissPending()
      return
    }
    if (controller.getSnapshot().mode !== 'closed') {
      controller.close()
      return
    }
    openViaBestHost({ presentation })
  }

  // Register official embedded Conversation overlay for all business panels.
  // Mirrors `@deepseek-ai/dsh-client-ui-subagent`'s `registerSidebarChat` EXACTLY:
  // declare the child slot with `children`, then register the occupant with `slots.register`
  // (NOT `registerFactory`, which leaves the slot empty and renders pure white!).
  ctx.effect(() => ctx.slots.inject('shell.overlay', function* () {
    yield ctx.slots.register({
      name: 'shell.overlay',
      id: OVERLAY_ID,
      order: 60,
      children: {
        [CHAT_HOST_SLOT]: {
          kind: 'single',
          scope: 'session',
          inject: {
            openWorkspace: (workspaceId: string) => ctx.uiWorkspace?.openWorkspace?.(workspaceId),
          },
        },
      },
      inject: () => ({
        controller,
        getPending: () => pending,
        subscribePending: (listener: () => void) => {
          pendingListeners.add(listener)
          return () => { pendingListeners.delete(listener) }
        },
        dismissPending,
        retryPending: () => {
          const mode = controller.getSnapshot().mode
          createAndOpen(pending.phase === 'idle' && mode !== 'closed' ? mode : pending.presentation)
        },
        openMainFallback: () => {
          dismissPending()
          ctx?.layout?.selectPanel?.(null)
        },
      }),
    }, ChatDockOverlay)

    yield ctx.slots.inject(CHAT_HOST_SLOT, () =>
      ctx.slots.register({
        name: CHAT_HOST_SLOT,
      }, ChatConversationHost))
  }), 'no996-workbench-brand: native chat dock overlay')

  // Listen to panel changes so NativeChatDock NEVER overlaps the official [data-rightbar-col] on 超级对话.
  ctx.effect(() => {
    let panel = activePanel()
    const sub = ctx?.layout?.panelInfo?.subscribe?.(() => {
      if (panel === activePanel()) return
      panel = activePanel()
      dismissPending()
      // A studio's previous dock must not replace the Team composer on entry.
      if ((isMainActive() || panel === PANEL_ID) && controller.getSnapshot().mode !== 'closed') controller.close()
    })
    return () => { if (typeof sub === 'function') sub() }
  }, 'no996-workbench-brand: collapse dock on main conversation')

  // Listen to global topbar button events from `@no996/workbench-sidebar`.
  ctx.effect(() => {
    if (typeof window === 'undefined') return undefined
    const onSplitChat = (event: Event) => {
      const detail = (event as CustomEvent<{ action?: 'toggle' | 'dock' | 'float' | 'new' }>).detail
      const action = detail?.action ?? 'toggle'
      if (action === 'toggle') {
        toggleViaBestHost('dock')
        return
      }
      if (action === 'new') {
        createAndOpen('dock')
        return
      }
      openViaBestHost({ presentation: action === 'float' ? 'float' : 'dock' })
    }
    window.addEventListener(SPLIT_CHAT_EVENT, onSplitChat)
    return () => { window.removeEventListener(SPLIT_CHAT_EVENT, onSplitChat) }
  }, 'no996-workbench-brand: global split chat listener')

  return {
    open: (options) => openViaBestHost(options),
    close: () => { dismissPending(); controller.close() },
    toggle: (options) => toggleViaBestHost(options?.presentation ?? 'dock'),
    setPresentation: (presentation) => controller.setPresentation(presentation),
    requestLeftDock: (options) => controller.requestLeftDock(options),
    releaseLeftDock: () => controller.releaseLeftDock(),
    restoreMain: () => { dismissPending(); controller.restoreMain() },
    getSnapshot: () => controller.getSnapshot(),
    subscribe: (listener) => controller.subscribe(listener),
    dispose: () => { dismissPending(); controller.dispose() },
  }
}
