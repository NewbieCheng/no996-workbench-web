/**
 * Outer container for the single official AI Conversation occurrence.
 *
 * The dock owns only geometry, chrome, focus return, and presentation state:
 * - one React `conversation.content` Factory occurrence is mounted inside the
 *   session-scoped `no996.chat.host` slot through the framework `SessionProvider`;
 * - dock <-> float changes CSS geometry on the same wrapper, so the official
 *   subtree, its composer editor, draft, and focus stay mounted (no DOM move,
 *   no second composer, no second sender);
 * - close normally collapses with `hidden` + `inert`; on the workbench it
 *   releases the occurrence back to the floating composer. Escape from our
 *   chrome restores focus to the opener, while Escape inside official content
 *   is left to the official Esc-Esc stop / menu behavior;
 * - entering the official main Conversation (mainActive) unmounts this
 *   occurrence and releases the reference so two editable roots never coexist;
 * - unmount releases the retained Session reference and all listeners.
 */
import {
  useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore,
  type CSSProperties, type FocusEvent as ReactFocusEvent,
  type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent,
} from 'react'
import { createPortal } from 'react-dom'
import { Columns2, Compass, LayoutGrid, Maximize2, MessageSquare, PanelRightClose, Plus } from 'lucide-react'
import { FLOAT_MIN_SIZE, resizedRect } from '@deepseek-ai/dsh-client-ui-dockkit/client'
import type { SessionReference } from '@deepseek-ai/dsh-api-session-controller/client'
import { Pressable } from '../../../../../shared/workbench-ui/client/ui.tsx'
import type { ChatDockOverlayProps } from './contract.ts'
import { SessionMetaBar, type EmbeddedConversationView } from './SessionMetaBar.tsx'
import {
  CHAT_DOCK_RESIZE_LARGE_STEP, CHAT_DOCK_RESIZE_MAX_RATIO, CHAT_DOCK_RESIZE_MIN,
  CHAT_DOCK_RESIZE_STEP, CHAT_DOCK_WIDTH_MIN,
  chatDockReservation, chatPanelGeometry, chatTargetKey, clampRightDockWidth,
  decideChatEscape, resolveChatLeftDock,
  type ChatDockTarget, type ChatLeftDockMeasure,
} from './state.ts'

const useClientLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

interface RetainedSession {
  readonly key: string
  readonly reference: SessionReference
}

interface DragSession {
  readonly pointerId: number
  readonly startX: number
  readonly startY: number
  readonly originX: number
  readonly originY: number
}

function errorText(error: unknown): string {
  if (error instanceof Error) return error.message
  return String(error ?? '未知错误')
}

function isFocusableElement(value: unknown): value is HTMLElement {
  return value !== null
    && typeof value === 'object'
    && typeof (value as { focus?: unknown }).focus === 'function'
    && typeof (value as { isConnected?: unknown }).isConnected === 'boolean'
}

function insideOfficialConversation(target: EventTarget | null): boolean {
  if (target === null || typeof target !== 'object') return false
  const candidate = target as { closest?: unknown }
  if (typeof candidate.closest !== 'function') return false
  try {
    return (candidate.closest as (selector: string) => unknown)('[data-conversation-content]') !== null
  } catch {
    return false
  }
}

/**
 * Locate the official three-column AppFrame row hosting the workbench:
 * navigation column, workbench content column, and the rightbar column.
 * The content column is exactly the element the existing right-rail reserve
 * styles; keeping the lookup shared avoids a second layout model.
 */
function workbenchFrameParts(): {
  frame: Element
  sidebar: Element
  content: Element
  rightbar: Element
} | null {
  if (typeof document === 'undefined') return null
  const rightbar = document.querySelector('[data-rightbar-col]')
  if (rightbar === null) return null
  const content = rightbar.previousElementSibling
  const sidebar = content === null ? null : content.previousElementSibling
  const frame = rightbar.parentElement
  if (content === null || sidebar === null || frame === null) return null
  if (content.parentElement !== frame) return null
  return { frame, sidebar, content, rightbar }
}

function workbenchContentColumn(): HTMLElement | null {
  const content = workbenchFrameParts()?.content
  if (content === undefined) return null
  const column = content as HTMLElement
  return column.style !== undefined && column.style !== null ? column : null
}

/**
 * Measure the real left workspace slot: the navigation column's right edge and
 * the workbench content track's right edge. A drawer sidebar or any foreign
 * layout reports `unsupported` so the dock keeps the usable right rail and
 * never covers the navigation.
 */
function measureLeftDockSlot(): ChatLeftDockMeasure {
  const parts = workbenchFrameParts()
  if (parts === null) return { phase: 'unsupported' }
  try {
    if (parts.frame.hasAttribute('data-sidebar-drawer')) return { phase: 'unsupported' }
    const frameRect = parts.frame.getBoundingClientRect()
    const sidebarRect = parts.sidebar.getBoundingClientRect()
    const rightbarRect = parts.rightbar.getBoundingClientRect()
    if (!(frameRect.width > 0) || !(frameRect.height > 0)) return { phase: 'unsupported' }
    const left = Math.round(sidebarRect.right)
    const right = Math.round(rightbarRect.left)
    if (!Number.isFinite(left) || !Number.isFinite(right) || left < 0 || right <= left) {
      return { phase: 'unsupported' }
    }
    return { phase: 'ready', left, right }
  } catch {
    return { phase: 'unsupported' }
  }
}

const FLOAT_RECT_STORAGE_KEY = 'no996.chat.floatRect.v1'
const FLOAT_COMFORT_MIN = {
  width: Math.max(380, FLOAT_MIN_SIZE.width),
  height: Math.max(420, FLOAT_MIN_SIZE.height),
} as const
const FLOAT_RESIZE_HANDLES = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'] as const
type FloatResizeEdge = typeof FLOAT_RESIZE_HANDLES[number]
interface SavedFloatRect { x: number; y: number; width: number; height: number }

function readSavedFloatRect(): SavedFloatRect | null {
  try {
    const raw = localStorage.getItem(FLOAT_RECT_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<SavedFloatRect>
    if (
      typeof parsed.x === 'number' && Number.isFinite(parsed.x)
      && typeof parsed.y === 'number' && Number.isFinite(parsed.y)
      && typeof parsed.width === 'number' && Number.isFinite(parsed.width)
      && typeof parsed.height === 'number' && Number.isFinite(parsed.height)
      && parsed.width >= FLOAT_COMFORT_MIN.width && parsed.height >= FLOAT_COMFORT_MIN.height
    ) {
      return { x: parsed.x, y: parsed.y, width: parsed.width, height: parsed.height }
    }
    localStorage.removeItem(FLOAT_RECT_STORAGE_KEY)
  } catch { /* ignore storage errors */ }
  return null
}

function computeResizedEdgeRect(
  origin: SavedFloatRect,
  edge: FloatResizeEdge,
  dx: number,
  dy: number,
  vw: number,
  vh: number,
): SavedFloatRect {
  let { x, y, width, height } = origin
  const minW = FLOAT_COMFORT_MIN.width
  const minH = FLOAT_COMFORT_MIN.height

  if (edge.includes('e')) {
    width = resizedRect(origin, dx, 0, FLOAT_COMFORT_MIN).width
  }
  if (edge.includes('s')) {
    height = resizedRect(origin, 0, dy, FLOAT_COMFORT_MIN).height
  }
  if (edge.includes('w')) {
    const nextW = Math.max(minW, origin.width - dx)
    x = origin.x + (origin.width - nextW)
    width = nextW
  }
  if (edge.includes('n')) {
    const nextH = Math.max(minH, origin.height - dy)
    y = origin.y + (origin.height - nextH)
    height = nextH
  }

  // Clamp cleanly to viewport bounds below the 38px global topbar.
  x = Math.max(8, Math.min(x, Math.max(8, vw - minW - 8)))
  y = Math.max(42, Math.min(y, Math.max(42, vh - minH - 8)))
  width = Math.max(minW, Math.min(width, vw - x - 8))
  height = Math.max(minH, Math.min(height, vh - y - 8))
  return { x, y, width, height }
}

function saveFloatRect(rect: SavedFloatRect): void {
  try { localStorage.setItem(FLOAT_RECT_STORAGE_KEY, JSON.stringify(rect)) } catch { /* ignore */ }
}

const IDLE_PENDING = { phase: 'idle', presentation: 'dock', message: '', team: false } as const

export function ChatDockOverlay({
  controller,
  SessionProvider,
  renderSlot,
  getPending,
  subscribePending,
  dismissPending,
  retryPending,
  openMainFallback,
}: ChatDockOverlayProps) {
  const state = useSyncExternalStore(controller.subscribe, controller.getSnapshot, controller.getSnapshot)
  const pending = useSyncExternalStore(
    subscribePending ?? (() => () => {}),
    getPending ?? (() => IDLE_PENDING),
    getPending ?? (() => IDLE_PENDING),
  )
  const panelRef = useRef<HTMLElement | null>(null)
  const openerRef = useRef<HTMLElement | null>(null)
  const lastFocusedInsideRef = useRef<HTMLElement | null>(null)
  const focusKeyRef = useRef('')
  const draggedRef = useRef<DragSession | null>(null)
  const [dragging, setDragging] = useState(false)
  const [resizing, setResizing] = useState(false)
  const [activeTab, setActiveTab] = useState<'chat' | 'guide'>('chat')
  const [convView, setConvView] = useState<EmbeddedConversationView>('chat')
  const [customDockWidth, setCustomDockWidth] = useState<number | null>(null)
  const [savedFloat, setSavedFloat] = useState<SavedFloatRect | null>(() => readSavedFloatRect())
  const floatResizeRef = useRef<{ pointerId: number; edge: FloatResizeEdge; startX: number; startY: number; origin: SavedFloatRect } | null>(null)
  const resizeStartRef = useRef<{ pointerId: number; startX: number; startWidth: number } | null>(null)
  const [retained, setRetained] = useState<RetainedSession | null>(null)
  const [retainError, setRetainError] = useState<string | null>(null)

  const visibleTarget = state.mainActive || (pending.team && state.mode === 'closed') ? undefined : state.target
  const targetKey = visibleTarget === undefined ? '' : chatTargetKey(visibleTarget)
  const activeSessionId = visibleTarget === undefined
    ? undefined
    : visibleTarget.kind === 'subagent'
      ? visibleTarget.childSessionId
      : visibleTarget.sessionId
  const targetRef = useRef<ChatDockTarget | undefined>(visibleTarget)
  targetRef.current = visibleTarget
  const pendingOpen = !state.mainActive && pending.phase !== 'idle'
  const open = (state.mode !== 'closed' && targetKey !== '') || pendingOpen
  const leftDockRequested = state.leftDock !== undefined

  // Reset to Chat view when opening a different session.
  useEffect(() => {
    setConvView('chat')
  }, [targetKey])

  // Keep bounded geometry current with the browser viewport.
  useClientLayoutEffect(() => {
    const sync = (): void => {
      controller.syncViewport(window.innerWidth, window.innerHeight)
    }
    sync()
    window.addEventListener('resize', sync)
    return () => { window.removeEventListener('resize', sync) }
  }, [controller])

  // Retain exactly one official Session generation for the current target.
  useClientLayoutEffect(() => {
    if (targetKey === '') {
      setRetained(current => current === null ? current : null)
      setRetainError(current => current === null ? current : null)
      draggedRef.current = null
      if (dragging) setDragging(false)
      return undefined
    }
    const target = targetRef.current
    if (target === undefined) return undefined
    let reference: SessionReference
    try {
      reference = controller.retainTarget(target)
    } catch (error) {
      setRetained(current => current === null ? current : null)
      setRetainError(current => current === errorText(error) ? current : errorText(error))
      return undefined
    }
    let cancelled = false
    setRetainError(current => current === null ? current : null)
    setRetained(current => current?.key === targetKey && current.reference === reference
      ? current
      : { key: targetKey, reference })
    Promise.resolve(reference.ready).catch((error: unknown) => {
      if (cancelled) return
      setRetainError(errorText(error))
    })
    return () => {
      cancelled = true
      setRetained(current => current?.reference === reference ? null : current)
      try {
        reference.release()
      } catch (error) {
        console.error('[no996-chat] release Session reference failed:', errorText(error))
      }
    }
  }, [controller, targetKey])

  // Focus enters the container (or its remembered official editor) on open and
  // returns to the opening element on explicit collapse. Suspend due to the
  // official main Conversation never steals focus from the main composer.
  useClientLayoutEffect(() => {
    const currentKey = open ? targetKey : ''
    if (currentKey !== '' && focusKeyRef.current !== currentKey) {
      focusKeyRef.current = currentKey
      const panel = panelRef.current
      if (panel !== null) {
        const stored = controller.getOpener()
        if (isFocusableElement(stored) && !panel.contains(stored)) openerRef.current = stored
        else if (typeof document !== 'undefined') {
          const active = document.activeElement
          if (isFocusableElement(active) && !panel.contains(active)) openerRef.current = active
        }
        const previous = lastFocusedInsideRef.current
        if (isFocusableElement(previous) && previous.isConnected && panel.contains(previous)) {
          previous.focus({ preventScroll: true })
        } else {
          panel.focus({ preventScroll: true })
        }
      }
    } else if (currentKey === '') {
      const wasFocused = focusKeyRef.current !== ''
      focusKeyRef.current = ''
      if (!wasFocused) return
      if (state.mainActive || state.target === undefined) return
      const panel = panelRef.current
      const active = typeof document === 'undefined' ? null : document.activeElement
      const focusLeft = active === null || active === document.body
        || (panel !== null && panel.contains(active))
      if (!focusLeft) return
      const opener = openerRef.current
      if (isFocusableElement(opener) && opener.isConnected) {
        opener.focus({ preventScroll: true })
      }
    }
  }, [controller, open, state.mainActive, state.target, targetKey])

  // Stop tracking a drag if its presentation disappears while pointers are down.
  useEffect(() => {
    if (state.mode !== 'float' || state.narrow) {
      draggedRef.current = null
      if (dragging) setDragging(false)
    }
  }, [state.mode, state.narrow, dragging])

  useEffect(() => () => {
    draggedRef.current = null
  }, [])

  const effectivePresentation = pendingOpen ? pending.presentation : state.mode === 'float' ? 'float' : 'dock'
  const geometryState = {
    ...state,
    mode: effectivePresentation,
    lastPresentation: effectivePresentation,
  }
  const geometry = chatPanelGeometry(geometryState)
  const leftPlacement = resolveChatLeftDock(geometryState)
  const reservation = chatDockReservation(open ? geometryState : { ...geometryState, mode: 'closed' as const })
  const fullscreen = geometry.fullscreen
  const leftActive = reservation.side === 'left'
  const effectiveDockWidth = geometry.placement === 'left' ? geometry.width : customDockWidth ?? geometry.width
  const dockActive = reservation.side !== 'none'

  // Keep the left-dock slot in sync with the real AppFrame grid while a page
  // lends it. The measurement itself reads navigation/content/rightbar column
  // geometry, so it is unaffected by the inline content reserve applied below.
  useClientLayoutEffect(() => {
    if (typeof document === 'undefined' || !leftDockRequested) return undefined
    const publish = (): void => {
      controller.setLeftDockMeasure(measureLeftDockSlot())
    }
    publish()
    if (typeof window === 'undefined') return undefined
    let rafId = 0
    const schedule = (): void => {
      if (rafId !== 0) return
      if (typeof requestAnimationFrame !== 'function') {
        publish()
        return
      }
      rafId = requestAnimationFrame(() => {
        rafId = 0
        publish()
      })
    }
    window.addEventListener('resize', publish)
    const parts = workbenchFrameParts()
    let observer: ResizeObserver | undefined
    let mutations: MutationObserver | undefined
    if (typeof ResizeObserver === 'function' && parts !== null) {
      observer = new ResizeObserver(schedule)
      observer.observe(parts.frame)
      observer.observe(parts.sidebar)
      observer.observe(parts.rightbar)
    }
    if (typeof MutationObserver === 'function' && parts !== null) {
      mutations = new MutationObserver(schedule)
      mutations.observe(parts.frame, {
        attributes: true,
        attributeFilter: [
          'data-sidebar-drawer', 'data-sidebar-collapsed',
          'data-rightbar-collapsed', 'data-rightbar-fullscreen',
        ],
      })
    }
    return () => {
      window.removeEventListener('resize', publish)
      if (rafId !== 0 && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafId)
      observer?.disconnect()
      mutations?.disconnect()
    }
  }, [controller, leftDockRequested])

  // Reserve the workbench content for whichever side actually holds the dock.
  // Right uses the existing global split contract consumed by sidebar CSS; left
  // clears that right reservation and reserves width on the content column's
  // left instead, so the two sides can never reserve at once. Must stay BEFORE
  // any early return to satisfy React's Rules of Hooks.
  useClientLayoutEffect(() => {
    if (typeof document === 'undefined') return undefined
    const root = document.documentElement
    const rightWidth = reservation.side === 'right' ? effectiveDockWidth : 0
    root.style.setProperty('--no996-split-width', `${rightWidth}px`)
    if (reservation.side === 'right') root.dataset.no996SplitOpen = 'true'
    else delete root.dataset.no996SplitOpen
    const leftWidth = reservation.side === 'left' ? effectiveDockWidth : 0
    root.style.setProperty('--no996-split-left-width', `${leftWidth}px`)
    if (reservation.side === 'left') root.dataset.no996SplitSide = 'left'
    else delete root.dataset.no996SplitSide
    const content = reservation.side === 'left' ? workbenchContentColumn() : null
    const previousMarginLeft = content === null ? null : content.style.marginLeft
    if (content !== null) {
      content.style.marginLeft = `${leftWidth}px`
      content.dataset.no996LeftDock = 'true'
    }
    return () => {
      root.style.setProperty('--no996-split-width', '0px')
      root.style.setProperty('--no996-split-left-width', '0px')
      delete root.dataset.no996SplitOpen
      delete root.dataset.no996SplitSide
      if (content !== null) {
        content.style.marginLeft = previousMarginLeft ?? ''
        delete content.dataset.no996LeftDock
      }
    }
  }, [reservation.side, effectiveDockWidth])

  if (visibleTarget === undefined && !pendingOpen) return null

  const vw = typeof window === 'undefined' ? 1280 : window.innerWidth
  const vh = typeof window === 'undefined' ? 800 : window.innerHeight
  const floatRect: SavedFloatRect = savedFloat
    ? {
      width: Math.min(Math.max(FLOAT_COMFORT_MIN.width, savedFloat.width), Math.max(FLOAT_COMFORT_MIN.width, vw - 24)),
      height: Math.min(Math.max(FLOAT_COMFORT_MIN.height, savedFloat.height), Math.max(FLOAT_COMFORT_MIN.height, vh - 56)),
      x: Math.max(8, Math.min(savedFloat.x, Math.max(8, vw - Math.min(savedFloat.width, vw - 24) - 8))),
      y: Math.max(42, Math.min(savedFloat.y, Math.max(42, vh - Math.min(savedFloat.height, vh - 56) - 8))),
    }
    : {
      width: Math.min(Math.max(460, geometry.width), Math.max(FLOAT_COMFORT_MIN.width, vw - 48)),
      height: Math.min(Math.max(580, geometry.height), Math.max(FLOAT_COMFORT_MIN.height, vh - 96)),
      x: Math.max(12, Math.min(geometry.x, Math.max(12, vw - Math.max(460, geometry.width) - 16))),
      y: Math.max(48, Math.min(geometry.y, Math.max(48, vh - Math.max(580, geometry.height) - 16))),
    }

  const panelStyle: CSSProperties | undefined = fullscreen
    ? undefined
    : geometry.presentation === 'dock'
      ? {
        position: 'fixed',
        top: 38,
        bottom: 0,
        ...(geometry.placement === 'left'
          ? { left: `${geometry.x}px` }
          : { right: 0 }),
        width: `${effectiveDockWidth}px`,
      }
      : {
        position: 'fixed',
        left: `${floatRect.x}px`,
        top: `${floatRect.y}px`,
        width: `${floatRect.width}px`,
        height: `${floatRect.height}px`,
      }
  const presentation = geometry.presentation
  const targetLabel = visibleTarget?.label
  const hiddenProps: Record<string, unknown> = open
    ? {}
    : { hidden: true, inert: 'inert', 'aria-hidden': 'true' }
  const placementNotice = (() => {
    if (!open || state.mainActive || state.leftDock === undefined) return null
    if (geometry.presentation !== 'dock' || geometry.placement === 'left') return null
    if (fullscreen || leftPlacement.reason === 'narrow') {
      return {
        code: 'narrow',
        text: '窗口较窄，左栏停靠暂不可用，对话先以全屏显示；窗口放宽后会自动回到左栏。',
      } as const
    }
    if (leftPlacement.reason === 'host-layout' || leftPlacement.reason === 'invalid-bounds') {
      return {
        code: 'host-layout',
        text: '当前宿主布局无法提供左栏位置，已保留可用的右栏对话。',
      } as const
    }
    if (leftPlacement.reason === 'insufficient-space') {
      return {
        code: 'insufficient-space',
        text: '当前剩余空间不足，对话先停在右栏；收起或调整侧栏、放宽窗口后可回到左栏。',
      } as const
    }
    return null
  })()

  const onKeyDown = (event: ReactKeyboardEvent<HTMLElement>): void => {
    const decision = decideChatEscape({
      key: event.key,
      defaultPrevented: event.defaultPrevented,
      isComposing: (event.nativeEvent as unknown as { isComposing?: boolean }).isComposing === true,
      insideOfficialConversation: insideOfficialConversation(event.target),
    })
    if (decision !== 'close') return
    event.preventDefault()
    event.stopPropagation()
    if (pendingOpen) dismissPending?.()
    controller.close()
  }

  const onFocusCapture = (event: ReactFocusEvent<HTMLElement>): void => {
    const target = event.target
    if (!insideOfficialConversation(target)) return
    if (isFocusableElement(target)) lastFocusedInsideRef.current = target
  }

  const endDrag = (event?: ReactPointerEvent<HTMLElement>): void => {
    const drag = draggedRef.current
    if (drag === null) return
    if (event !== undefined && event.pointerId !== drag.pointerId) return
    draggedRef.current = null
    setDragging(false)
    const current = event?.currentTarget
    if (current !== undefined && typeof current.hasPointerCapture === 'function') {
      try {
        if (current.hasPointerCapture(drag.pointerId)) current.releasePointerCapture(drag.pointerId)
      } catch {
        // Pointer capture is already gone when the element detached.
      }
    }
  }

  const onDragPointerDown = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (state.mode !== 'float' || state.narrow || event.button !== 0) return
    event.preventDefault()
    const current = event.currentTarget
    try {
      current.setPointerCapture(event.pointerId)
    } catch {
      // Keyboard fallback still moves the window with arrow keys.
    }
    draggedRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: floatRect.x,
      originY: floatRect.y,
    }
    setDragging(true)
  }

  const onDragPointerMove = (event: ReactPointerEvent<HTMLDivElement>): void => {
    const drag = draggedRef.current
    if (drag === null || drag.pointerId !== event.pointerId) return
    const nextX = Math.max(8, Math.min(drag.originX + (event.clientX - drag.startX), Math.max(8, window.innerWidth - floatRect.width - 8)))
    const nextY = Math.max(42, Math.min(drag.originY + (event.clientY - drag.startY), Math.max(42, window.innerHeight - floatRect.height - 8)))
    const next: SavedFloatRect = { ...floatRect, x: nextX, y: nextY }
    setSavedFloat(next)
    saveFloatRect(next)
    controller.moveFloatTo(nextX, nextY)
  }

  const onDragKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>): void => {
    if (state.mode !== 'float' || state.narrow) return
    const step = event.shiftKey ? 48 : 16
    let dx = 0
    let dy = 0
    if (event.key === 'ArrowLeft') dx = -step
    else if (event.key === 'ArrowRight') dx = step
    else if (event.key === 'ArrowUp') dy = -step
    else if (event.key === 'ArrowDown') dy = step
    else return
    event.preventDefault()
    event.stopPropagation()
    controller.moveFloatBy(dx, dy)
  }

  const content = (
    <div
      className="no996-chat-layer"
      data-no996-chat-root=""
      data-no996-chat-mode={state.mode}
    >
      <section
        ref={panelRef}
        className="no996-chat-panel"
        data-no996-chat-panel=""
        data-no996-chat-mode={state.mode}
        data-presentation={presentation}
        data-placement={geometry.placement}
        data-fullscreen={fullscreen ? 'true' : 'false'}
        data-dragging={dragging ? 'true' : undefined}
        data-resizing={resizing ? 'true' : undefined}
        role="complementary"
        aria-label="AI 对话"
        tabIndex={-1}
        style={panelStyle}
        onKeyDown={onKeyDown}
        onFocusCapture={onFocusCapture}
        {...hiddenProps}
      >
        {presentation === 'float' && !fullscreen ? FLOAT_RESIZE_HANDLES.map((edge) => (
          <div
            key={edge}
            className={`no996-chat-floatEdge no996-chat-floatEdge--${edge}`}
            aria-hidden="true"
            onPointerDown={(event) => {
              if (event.button !== 0) return
              event.preventDefault()
              event.stopPropagation()
              event.currentTarget.setPointerCapture(event.pointerId)
              floatResizeRef.current = {
                pointerId: event.pointerId,
                edge,
                startX: event.clientX,
                startY: event.clientY,
                origin: { ...floatRect },
              }
              setResizing(true)
            }}
            onPointerMove={(event) => {
              const start = floatResizeRef.current
              if (!start || start.pointerId !== event.pointerId) return
              const clamped = computeResizedEdgeRect(
                start.origin,
                start.edge,
                event.clientX - start.startX,
                event.clientY - start.startY,
                window.innerWidth,
                window.innerHeight,
              )
              setSavedFloat(clamped)
              saveFloatRect(clamped)
            }}
            onPointerUp={(event) => {
              const start = floatResizeRef.current
              if (!start || start.pointerId !== event.pointerId) return
              floatResizeRef.current = null
              setResizing(false)
              try { if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId) } catch { /* ignore */ }
            }}
            onPointerCancel={() => {
              floatResizeRef.current = null
              setResizing(false)
            }}
          />
        )) : null}
        {presentation === 'dock' && !fullscreen ? (
          <div
            className="no996-chat-resize"
            role="separator"
            aria-orientation="vertical"
            aria-label={leftActive ? '调整左侧对话宽度' : '调整右侧对话宽度'}
            aria-valuemin={CHAT_DOCK_WIDTH_MIN}
            aria-valuemax={leftActive
              ? leftPlacement.maxWidth
              : Math.max(CHAT_DOCK_RESIZE_MIN, Math.round(vw * CHAT_DOCK_RESIZE_MAX_RATIO))}
            aria-valuenow={Math.round(effectiveDockWidth)}
            tabIndex={0}
            onKeyDown={(event) => {
              const direction = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
              if (direction === 0) return
              event.preventDefault()
              event.stopPropagation()
              const step = event.shiftKey ? CHAT_DOCK_RESIZE_LARGE_STEP : CHAT_DOCK_RESIZE_STEP
              if (leftActive) {
                controller.resizeDock(effectiveDockWidth + direction * step)
                return
              }
              setCustomDockWidth(clampRightDockWidth(effectiveDockWidth - direction * step, window.innerWidth))
            }}
            onPointerDown={(event) => {
              if (event.button !== 0) return
              event.preventDefault()
              event.currentTarget.setPointerCapture(event.pointerId)
              resizeStartRef.current = { pointerId: event.pointerId, startX: event.clientX, startWidth: effectiveDockWidth }
              setResizing(true)
            }}
            onPointerMove={(event) => {
              const start = resizeStartRef.current
              if (!start || start.pointerId !== event.pointerId) return
              const delta = event.clientX - start.startX
              if (leftActive) {
                controller.resizeDock(start.startWidth + delta)
              } else {
                setCustomDockWidth(clampRightDockWidth(start.startWidth - delta, window.innerWidth))
              }
            }}
            onPointerUp={(event) => {
              const start = resizeStartRef.current
              if (!start || start.pointerId !== event.pointerId) return
              resizeStartRef.current = null
              setResizing(false)
              try { if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId) } catch { /* ignore */ }
            }}
            onPointerCancel={() => {
              resizeStartRef.current = null
              setResizing(false)
            }}
          />
        ) : null}
        <header
          className="no996-chat-chrome"
          data-no996-chat-chrome=""
          style={presentation === 'float' && !state.narrow ? { cursor: dragging ? 'grabbing' : 'grab' } : undefined}
          onPointerDown={(event) => {
            if (presentation !== 'float' || state.narrow || event.button !== 0) return
            const target = event.target as HTMLElement | null
            if (target?.closest('button, a, input, select, textarea, [data-no996-chat-drag]')) return
            onDragPointerDown(event as unknown as ReactPointerEvent<HTMLDivElement>)
          }}
          onPointerMove={(event) => onDragPointerMove(event as unknown as ReactPointerEvent<HTMLDivElement>)}
          onPointerUp={(event) => endDrag(event as unknown as ReactPointerEvent<HTMLDivElement>)}
          onPointerCancel={(event) => endDrag(event as unknown as ReactPointerEvent<HTMLDivElement>)}
          onLostPointerCapture={(event) => endDrag(event as unknown as ReactPointerEvent<HTMLDivElement>)}
        >
          <div
            className="no996-chat-tablist"
            role="tablist"
            aria-label={leftActive ? '左侧面板页签' : '右侧面板页签'}
          >
            {presentation === 'float' && !state.narrow ? (
              <div
                className="no996-chat-drag"
                data-no996-chat-drag=""
                role="button"
                tabIndex={0}
                aria-label="拖动浮窗（方向键移动，Shift 加速）"
                title="拖动浮窗"
                onPointerDown={onDragPointerDown}
                onPointerMove={onDragPointerMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                onLostPointerCapture={(event) => { endDrag(event) }}
                onKeyDown={onDragKeyDown}
              >
                <span aria-hidden="true">⠿</span>
              </div>
            ) : null}
            <Pressable
              role="tab"
              aria-selected={activeTab === 'guide'}
              className={`no996-chat-tab${activeTab === 'guide' ? ' is-active' : ''}`}
              onClick={() => setActiveTab('guide')}
            >
              <Compass size={13} strokeWidth={1.8} aria-hidden="true" />
              <span>开始</span>
            </Pressable>
            <Pressable
              role="tab"
              aria-selected={activeTab === 'chat'}
              className={`no996-chat-tab${activeTab === 'chat' ? ' is-active' : ''}`}
              onClick={() => setActiveTab('chat')}
            >
              <MessageSquare size={13} strokeWidth={1.8} aria-hidden="true" />
              <span>{targetLabel ?? 'AI 对话'}</span>
            </Pressable>
            <Pressable
              className="no996-chat-iconBtn"
              aria-label={pending.team ? '打开团队主管对话' : '新建独立对话'}
              title={pending.team ? '打开总控台绑定的团队主管对话' : '新建独立对话（不影响当前会话与后台任务）'}
              onClick={() => { setActiveTab('chat'); setConvView('chat'); retryPending?.() }}
            >
              <Plus size={14} strokeWidth={1.8} aria-hidden="true" />
            </Pressable>
          </div>
          <div className="no996-chat-actions">
            {!state.narrow ? (
              <Pressable
                className="no996-chat-iconBtn"
                data-no996-chat-action="toggle-presentation"
                aria-label={presentation === 'float'
                  ? (leftPlacement.available ? '贴回左栏' : '贴回右栏')
                  : '切换为悬浮窗'}
                title={presentation === 'float'
                  ? (leftPlacement.available ? '贴回左栏' : '贴回右栏')
                  : '切换为悬浮窗'}
                onClick={() => { controller.setPresentation(presentation === 'float' ? 'dock' : 'float') }}
              >
                <Columns2 size={14} strokeWidth={1.75} aria-hidden="true" />
              </Pressable>
            ) : null}
            <Pressable
              className="no996-chat-iconBtn"
              data-no996-chat-action="restore-main"
              aria-label="在主对话中打开"
              title="在主对话中打开"
              onClick={() => { controller.restoreMain() }}
            >
              <Maximize2 size={13} strokeWidth={1.75} aria-hidden="true" />
            </Pressable>
            <Pressable
              className="no996-chat-iconBtn"
              data-no996-chat-action="close"
              aria-label={leftActive ? '收起左栏' : '收起右栏'}
              title={leftActive ? '收起左栏' : '收起右栏'}
              onClick={() => {
                if (pendingOpen) dismissPending?.()
                else controller.close()
              }}
            >
              <PanelRightClose size={14} strokeWidth={1.75} aria-hidden="true" />
            </Pressable>
          </div>
        </header>
        {activeTab === 'chat' && !pendingOpen && activeSessionId ? (
          <SessionMetaBar
            sessionId={activeSessionId}
            view={convView}
            onViewChange={setConvView}
            onOpenFullConversation={() => controller.restoreMain()}
            compact
          />
        ) : null}
        {placementNotice !== null ? (
          <div
            className="no996-chat-placementNote"
            role="status"
            data-no996-chat-placement-note={placementNotice.code}
          >
            {placementNotice.text}
          </div>
        ) : null}
        {retainError !== null ? (
          <div className="no996-chat-error" role="alert" data-no996-chat-error="">
            <span className="no996-chat-error__text">会话暂时无法打开：{retainError}</span>
            <Pressable
              className="no996-chat-btn"
              onClick={() => { controller.restoreMain() }}
            >
              打开官方主对话
            </Pressable>
          </div>
        ) : null}
        <div className="no996-chat-body" data-no996-chat-body="">
          {activeTab === 'guide' ? (
            <div className="no996-chat-guide">
              <div className="no996-chat-guideHero" aria-hidden="true">
                <Compass size={52} strokeWidth={1.35} />
              </div>
              <Pressable
                className="no996-chat-guideEntry"
                onClick={() => { setActiveTab('chat'); retryPending?.() }}
              >
                <span className="no996-chat-guideIcon" style={{ color: 'var(--dsw-alias-brand-primary, #ff6400)' }}>
                  <MessageSquare size={22} strokeWidth={1.7} aria-hidden="true" />
                </span>
                <span className="no996-chat-guideText">
                  <span className="no996-chat-guideTitle">{pending.team ? '打开团队主管对话' : '新建对话'}</span>
                  <span className="no996-chat-guideDesc">{pending.team ? '继续使用总控台绑定的团队与任务板' : leftActive ? '在当前左栏开启新的官方 AI 会话' : '在当前右栏开启新的官方 AI 会话'}</span>
                </span>
              </Pressable>
              <Pressable
                className="no996-chat-guideEntry"
                onClick={() => setActiveTab('chat')}
              >
                <span className="no996-chat-guideIcon">
                  <LayoutGrid size={20} strokeWidth={1.7} aria-hidden="true" />
                </span>
                <span className="no996-chat-guideText">
                  <span className="no996-chat-guideTitle">回到当前对话</span>
                  <span className="no996-chat-guideDesc">继续使用本栏已挂载的官方对话</span>
                </span>
              </Pressable>
            </div>
          ) : pendingOpen ? (
            pending.phase === 'error' ? (
              <div className="no996-chat-error" role="alert" data-no996-chat-error="">
                <span className="no996-chat-error__text">{pending.message || '未能创建官方会话'}</span>
                <div className="no996-chat-error__actions">
                  <Pressable className="no996-chat-btn" onClick={() => retryPending?.()}>重试</Pressable>
                  <Pressable className="no996-chat-btn" onClick={() => openMainFallback?.()}>前往主对话</Pressable>
                </div>
              </div>
            ) : (
              <div className="no996-chat-loading" role="status">
                <span className="no996-chat-loading__dot" aria-hidden="true" />
                <span>{pending.message || '正在准备官方对话会话…'}</span>
              </div>
            )
          ) : retained !== null && retained.key === targetKey ? (
            <SessionProvider key={targetKey} session={retained.reference}>
              {renderSlot('no996.chat.host', { view: convView })}
            </SessionProvider>
          ) : retainError === null ? (
            <div className="no996-chat-loading" role="status">
              <span className="no996-chat-loading__dot" aria-hidden="true" />
              <span>正在连接官方会话…</span>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  )
  // Render into the document overlay root so the frame's own stacking context
  // (sidebar drawer at z=71, overlayLayer at z=20) cannot cover the narrow
  // full-screen sheet. The element identity stays fixed across dock/float/
  // hidden states; the official Conversation subtree is never moved by hand.
  if (typeof document === 'undefined' || document.body === null) return content
  return createPortal(content, document.body)
}
