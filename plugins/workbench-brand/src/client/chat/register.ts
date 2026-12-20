/**
 * Plugin wiring for the workbench native AI chat container.
 *
 * Public integration surface for the shell/home owner:
 *   const chatDock = registerNativeChat(ctx)
 *   // hand `chatDock` to WorkbenchHome/Stage3Home props; buttons call
 *   // chatDock.toggle({ presentation: 'dock', opener: event.currentTarget })
 *
 * All official touchpoints are public contracts:
 * - `ctx.slots.inject('shell.overlay')` + `ctx.slots.register` for the
 *   root-scoped overlay and its owned session-scoped `no996.chat.host` child;
 * - `ctx.sessions.list` / `ctx.sessions.retain` / `ctx.sessions.subagentAddress`
 *   for the official Session identity and lifecycle;
 * - `ctx.layout.panelInfo` / `ctx.layout.selectPanel(null)` and
 *   `ctx.uiWorkspace.openSession` for navigation to the official main
 *   Conversation;
 * - the session host renders the official `conversation.content` Component
 *   Factory (`variant: 'embedded'`) with a `SessionProvider` binding.
 */
/// <reference path="./css.d.ts" />
import chatDockCss from './chat-dock.css'
import { ChatConversationHost } from './ConversationHost.tsx'
import { NativeChatDockController, readChatViewport } from './controller.ts'
import type { NativeChatDockHandle } from './controller.ts'
import { ChatDockOverlay } from './NativeChatDock.tsx'

export function registerNativeChat(ctx: any): NativeChatDockHandle {
  if (typeof ctx?.slots?.inject !== 'function' || typeof ctx?.slots?.register !== 'function') {
    throw new Error('no996-chat: slot service is required')
  }
  if (typeof ctx?.sessions?.retain !== 'function' || typeof ctx?.layout?.panelInfo?.getSnapshot !== 'function') {
    throw new Error('no996-chat: official sessions/layout services are required')
  }

  const controller = new NativeChatDockController({
    sessions: {
      list: ctx.sessions.list,
      retain: (target, options) => ctx.sessions.retain(target, options),
      ...(typeof ctx.sessions.subagentAddress === 'function'
        ? { subagentAddress: (id: string) => ctx.sessions.subagentAddress(id) }
        : {}),
    },
    layout: {
      panelInfo: ctx.layout.panelInfo,
      selectPanel: (panelId: string | null) => { ctx.layout.selectPanel(panelId) },
    },
    uiWorkspace: {
      openSession: (target: unknown) => { ctx.uiWorkspace.openSession(target) },
    },
    initialViewport: readChatViewport(),
    getActiveElement: () => (typeof document === 'undefined' ? null : document.activeElement),
  })

  // Plugin-owned outer stylesheet; removed when the plugin unloads.
  ctx.effect(() => {
    if (typeof document === 'undefined' || document.head === null) return () => {}
    const style = document.createElement('style')
    style.setAttribute('data-no996-chat-dock', '')
    style.textContent = chatDockCss
    document.head.appendChild(style)
    return () => { style.remove() }
  }, 'no996-workbench-brand: chat dock styles')

  // Stay in sync with the official right-sidebar/main-panel authority.
  ctx.effect(() => controller.attach(), 'no996-workbench-brand: chat dock layout sync')
  ctx.effect(() => () => controller.dispose(), 'no996-workbench-brand: chat dock lifetime')

  const overlayInjected = { controller }
  const hostInjected = {
    openWorkspace: (workspaceId: any, adopt: any) => ctx.uiWorkspace.openWorkspace(workspaceId, adopt),
  }

  ctx.effect(() => ctx.slots.inject('shell.overlay', () => ctx.slots.register({
    name: 'shell.overlay',
    id: 'no996.chat-dock',
    order: 900,
    children: {
      'no996.chat.host': {
        kind: 'single',
        scope: 'session',
        inject: hostInjected,
      },
    },
    inject: () => overlayInjected,
  }, ChatDockOverlay)), 'no996-workbench-brand: chat dock overlay')

  ctx.effect(() => ctx.slots.inject('no996.chat.host', () => ctx.slots.register({
    name: 'no996.chat.host',
  }, ChatConversationHost)), 'no996-workbench-brand: chat dock conversation host')

  return controller
}
