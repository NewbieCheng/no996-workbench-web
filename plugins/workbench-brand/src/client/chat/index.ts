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
 *    Studio pages that lay out the conversation on their left call
 *    `useNativeChatLeftDock(chatDock, enabled, { width })` while mounted; the
 *    hook requests/releases the page-scoped left-dock arrangement without
 *    opening, creating, or retargeting a Session.
 * 3. The official sidebarRight resource provider owns the conversation.
 *    Without a mounted sidebar, open the same target in uiWorkspace.
 *
 * The returned object also implements `getSnapshot()`/`subscribe()` and pairs
 * with `useNativeChatDock(handle)` for React consumers.
 */
export {
  CHAT_DOCK_RESIZE_LARGE_STEP, CHAT_DOCK_RESIZE_MAX_RATIO, CHAT_DOCK_RESIZE_MIN,
  CHAT_DOCK_RESIZE_STEP,
  CHAT_DOCK_WIDTH_MAX, CHAT_DOCK_WIDTH_MIN, CHAT_DOCK_WIDTH_RATIO,
  CHAT_FLOAT_BOTTOM_RESERVE, CHAT_FLOAT_HEIGHT_MAX, CHAT_FLOAT_HEIGHT_MIN,
  CHAT_FLOAT_HEIGHT_RATIO, CHAT_FLOAT_WIDTH_MAX, CHAT_FLOAT_WIDTH_MIN,
  CHAT_FLOAT_WIDTH_RATIO, CHAT_LEFT_DOCK_CONTENT_FLOOR, CHAT_LEFT_DOCK_CONTENT_MIN_WIDTH,
  CHAT_NARROW_BREAKPOINT, CHAT_VIEWPORT_MARGIN,
  DEFAULT_CHAT_VIEWPORT,
  chatDockReservation, chatPanelGeometry, chatTargetKey, clampFloatRect, clampRightDockWidth,
  closeChatDock, createChatDockState,
  decideChatEscape, isChatNarrow, moveChatFloat, moveChatFloatBy, normalizeChatDockTarget,
  normalizeChatLeftDockOptions,
  normalizeViewport, openChatDock, preferredDockWidth, preferredFloatRect,
  releaseChatLeftDock, requestChatLeftDock, resizeChatDock, resolveChatLeftDock,
  setChatDockPresentation, setChatDockViewport, setChatLeftDockMeasure, settleChatDockForMain,
  type ChatDockMode, type ChatDockPlacement, type ChatDockPresentation, type ChatDockReservation,
  type ChatDockSide, type ChatDockState, type ChatDockSubagentMode,
  type ChatDockTarget, type ChatDockTargetInput, type ChatEscapeDecision, type ChatEscapeInput,
  type ChatFloatRect, type ChatLeftDockArrangement, type ChatLeftDockMeasure,
  type ChatLeftDockOptions, type ChatLeftDockReason, type ChatLeftDockResolution,
  type ChatLeftDockRestore, type ChatLeftDockSettings, type ChatLeftDockSlot,
  type ChatPanelGeometry, type ChatViewport,
  type CreateChatDockStateOptions, type OpenChatDockOptions,
} from './state.ts'
export {
  NativeChatDockController, readChatViewport, toOfficialSessionTarget,
  type ChatDockControllerDeps, type ChatDockLayout, type ChatDockSessions,
  type ChatDockWorkspace, type NativeChatDockHandle, type NativeChatOpenOptions,
} from './controller.ts'
export { registerNativeChat } from './register.ts'
export {
  useNativeChatDock, useNativeChatLeftDock,
  type NativeChatLeftDockHandle,
} from './useNativeChatDock.ts'
export { ChatConversationHost } from './ConversationHost.tsx'
export { ChatDockOverlay } from './NativeChatDock.tsx'
