/**
 * Public entry for the workbench native AI chat container.
 *
 * Integration (shell/home owner):
 * 1. In the brand plugin `apply(ctx)` call `registerNativeChat(ctx)` once and
 *    pass the returned handle to the `main` panel injection / Stage3Home as
 *    `chatDock`.
 * 2. Home's visible "AI 对话" launcher calls
 *    `chatDock.toggle({ presentation: 'dock', opener: event.currentTarget })`
 *    (or `open`/`close`/`setPresentation`/`restoreMain`).
 * 3. The registered `shell.overlay` entry owns the outer drawer/floating
 *    container and renders the official `conversation.content` Component
 *    Factory; no shell/home code draws any chat UI.
 *
 * The returned object also implements `getSnapshot()`/`subscribe()` and pairs
 * with `useNativeChatDock(handle)` for React consumers.
 */
export {
  CHAT_DOCK_WIDTH_MAX, CHAT_DOCK_WIDTH_MIN, CHAT_DOCK_WIDTH_RATIO,
  CHAT_FLOAT_BOTTOM_RESERVE, CHAT_FLOAT_HEIGHT_MAX, CHAT_FLOAT_HEIGHT_MIN,
  CHAT_FLOAT_HEIGHT_RATIO, CHAT_FLOAT_WIDTH_MAX, CHAT_FLOAT_WIDTH_MIN,
  CHAT_FLOAT_WIDTH_RATIO, CHAT_NARROW_BREAKPOINT, CHAT_VIEWPORT_MARGIN,
  DEFAULT_CHAT_VIEWPORT,
  chatPanelGeometry, chatTargetKey, clampFloatRect, closeChatDock, createChatDockState,
  decideChatEscape, isChatNarrow, moveChatFloat, moveChatFloatBy, normalizeChatDockTarget,
  normalizeViewport, openChatDock, preferredDockWidth, preferredFloatRect,
  setChatDockPresentation, setChatDockViewport, settleChatDockForMain,
  type ChatDockMode, type ChatDockPresentation, type ChatDockState, type ChatDockSubagentMode,
  type ChatDockTarget, type ChatDockTargetInput, type ChatEscapeDecision, type ChatEscapeInput,
  type ChatFloatRect, type ChatPanelGeometry, type ChatViewport,
  type CreateChatDockStateOptions, type OpenChatDockOptions,
} from './state.ts'
export {
  NativeChatDockController, readChatViewport, toOfficialSessionTarget,
  type ChatDockControllerDeps, type ChatDockLayout, type ChatDockSessions,
  type ChatDockWorkspace, type NativeChatDockHandle, type NativeChatOpenOptions,
} from './controller.ts'
export { registerNativeChat } from './register.ts'
export { useNativeChatDock } from './useNativeChatDock.ts'
export { ChatConversationHost } from './ConversationHost.tsx'
export { ChatDockOverlay } from './NativeChatDock.tsx'
