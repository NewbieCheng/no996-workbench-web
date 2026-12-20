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
import { TEAM_LEAD_PRESET } from '../../../../../shared/team-presets.ts'
import type { ChatDockPendingState } from './contract.ts'
import { ChatConversationHost } from './ConversationHost.tsx'
import { NativeChatDockController, type NativeChatDockHandle, type NativeChatOpenOptions } from './controller.ts'
import { ChatDockOverlay } from './NativeChatDock.tsx'
import type { ChatDockPresentation } from './state.ts'

const CHAT_HOST_SLOT = 'no996.chat.host'
const OVERLAY_ID = 'no996-native-chat-dock'
const SUBAGENT_CHAT_PREFIX = 'dsh-resource://subagentchat/session/'
const SPLIT_CHAT_EVENT = 'no996:split-chat'

function resolveBestSessionId(ctx: any): string | undefined {
  const activePanelId = ctx?.layout?.panelInfo?.getSnapshot?.()?.activePanelId ?? null
  const byId = ctx?.sessions?.list?.getSnapshot?.()?.byId ?? {}
  const entries = Object.values(byId) as Array<{ id?: string; retainedBy?: Record<string, number> }>
  const exists = (id: string | null | undefined): string | undefined =>
    typeof id === 'string' && id.length > 0 && id in byId ? id : undefined

  // 1. Studio page-bound session
  if (typeof activePanelId === 'string' && activePanelId.length > 0) {
    try {
      const direct = exists(localStorage.getItem(`no996:studio:session:${activePanelId}`))
      if (direct) return direct
      for (let i = 0; i < localStorage.length; i += 1) {
        const key = localStorage.key(i)
        if (key && key.startsWith('no996:studio:session:') && key.endsWith(`:${activePanelId}`)) {
          const found = exists(localStorage.getItem(key))
          if (found) return found
        }
      }
    } catch { /* ignore */ }
  }

  // 2. Currently retained main view session
  const main = entries.find((e) => typeof e?.id === 'string' && e.id.length > 0 && (e.retainedBy?.mainView ?? 0) > 0)
  if (main?.id) return main.id

  // 3. Pinned Stage3 team root session
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i)
      if (key && key.startsWith('no996:team:root:')) {
        const found = exists(localStorage.getItem(key))
        if (found) return found
      }
    }
  } catch { /* ignore */ }

  // 4. First available session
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
        payload: { args: { request: { agentPreset: TEAM_LEAD_PRESET } } },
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
      // Force-enable native Team Mode on every newly created session (best effort).
      const enableRpcId = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `rpc-${Date.now()}-${Math.random().toString(16).slice(2)}`
      fetch('/api/agentTeams/setEnabled', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { accept: 'application/json', 'content-type': 'application/json' },
        body: JSON.stringify({
          type: 'client-request',
          rpcId: enableRpcId,
          method: 'agentTeams/setEnabled',
          payload: { args: { agentId: sessionId, enabled: true } },
        }),
      }).catch(() => {})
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

  let pending: ChatDockPendingState = { phase: 'idle', presentation: 'dock', message: '' }
  const pendingListeners = new Set<() => void>()
  const setPending = (next: ChatDockPendingState) => {
    pending = next
    for (const listener of pendingListeners) {
      try { listener() } catch { /* ignore */ }
    }
  }
  const dismissPending = () => setPending({ phase: 'idle', presentation: pending.presentation, message: '' })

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
  const isMainActive = () => (ctx?.layout?.panelInfo?.getSnapshot?.()?.activePanelId ?? null) === null

  const createAndOpen = (presentation: ChatDockPresentation): void => {
    setPending({ phase: 'creating', presentation, message: '正在准备官方对话会话…' })
    void createOfficialSession().then(({ sessionId, error }) => {
      if (sessionId) {
        setPending({ phase: 'idle', presentation, message: '' })
        controller.open({ target: sessionId, presentation })
        return
      }
      setPending({ phase: 'error', presentation, message: error ?? '未能创建官方会话' })
    })
  }

  const openViaBestHost = (options: NativeChatOpenOptions = {}): void => {
    const presentation: ChatDockPresentation = options.presentation === 'float' ? 'float' : 'dock'
    if (isMainActive()) {
      const sr = getSidebarRight()
      const targetId = typeof options.target === 'string'
        ? options.target
        : (options.target && typeof options.target === 'object' && 'sessionId' in options.target
          ? String((options.target as { sessionId: string }).sessionId)
          : resolveBestSessionId(ctx))
      if (targetId && typeof sr?.openResource === 'function' && sr.mounted?.getSnapshot?.() !== undefined) {
        sr.openResource(`${SUBAGENT_CHAT_PREFIX}${encodeURIComponent(targetId)}`, {
          kind: 'subagentchat',
          destination: presentation === 'float' ? 'float' : 'sidebar',
        })
        return
      }
    }
    const fallbackTarget = options.target ?? resolveBestSessionId(ctx)
    if (!fallbackTarget) {
      createAndOpen(presentation)
      return
    }
    setPending({ phase: 'idle', presentation, message: '' })
    controller.open({ target: fallbackTarget, presentation })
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
        retryPending: () => createAndOpen(pending.presentation),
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
    const sub = ctx?.layout?.panelInfo?.subscribe?.(() => {
      if (isMainActive()) {
        dismissPending()
        if (controller.getSnapshot().mode !== 'closed') controller.close()
      }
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
    restoreMain: () => { dismissPending(); controller.restoreMain() },
    getSnapshot: () => controller.getSnapshot(),
    subscribe: (listener) => controller.subscribe(listener),
    dispose: () => { dismissPending(); controller.dispose() },
  }
}
