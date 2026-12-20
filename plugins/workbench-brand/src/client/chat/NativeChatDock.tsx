/**
 * Outer container for the single official AI Conversation occurrence.
 *
 * The dock owns only geometry, chrome, focus return, and presentation state:
 * - one React `conversation.content` Factory occurrence is mounted inside the
 *   session-scoped `no996.chat.host` slot through the framework `SessionProvider`;
 * - dock <-> float changes CSS geometry on the same wrapper, so the official
 *   subtree, its composer editor, draft, and focus stay mounted (no DOM move,
 *   no second composer, no second sender);
 * - close collapses with `hidden` + `inert` while retaining the occurrence,
 *   the Session reference, draft, and in-flight generation; Escape from our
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
import type { ChatDockOverlayProps } from './contract.ts'
import { getStage3Team, subscribeStage3Team } from '../stage3/teamBridge.ts'
import {
  chatPanelGeometry, chatTargetKey, decideChatEscape,
  type ChatDockTarget,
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

const IDLE_PENDING = { phase: 'idle', presentation: 'dock', message: '' } as const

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
  const team = useSyncExternalStore(subscribeStage3Team, getStage3Team, getStage3Team)
  const panelRef = useRef<HTMLElement | null>(null)
  const openerRef = useRef<HTMLElement | null>(null)
  const lastFocusedInsideRef = useRef<HTMLElement | null>(null)
  const focusKeyRef = useRef('')
  const draggedRef = useRef<DragSession | null>(null)
  const [dragging, setDragging] = useState(false)
  const [resizing, setResizing] = useState(false)
  const [activeTab, setActiveTab] = useState<'chat' | 'guide'>('chat')
  const [customDockWidth, setCustomDockWidth] = useState<number | null>(null)
  const [savedFloat, setSavedFloat] = useState<SavedFloatRect | null>(() => readSavedFloatRect())
  const floatResizeRef = useRef<{ pointerId: number; edge: FloatResizeEdge; startX: number; startY: number; origin: SavedFloatRect } | null>(null)
  const resizeStartRef = useRef<{ pointerId: number; startX: number; startWidth: number } | null>(null)
  const [retained, setRetained] = useState<RetainedSession | null>(null)
  const [retainError, setRetainError] = useState<string | null>(null)

  const visibleTarget = state.mainActive ? undefined : state.target
  const targetKey = visibleTarget === undefined ? '' : chatTargetKey(visibleTarget)
  const targetRef = useRef<ChatDockTarget | undefined>(visibleTarget)
  targetRef.current = visibleTarget
  const pendingOpen = !state.mainActive && pending.phase !== 'idle'
  const open = (state.mode !== 'closed' && targetKey !== '') || pendingOpen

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
  const geometry = chatPanelGeometry({
    ...state,
    mode: effectivePresentation,
    lastPresentation: effectivePresentation,
  })
  const fullscreen = geometry.fullscreen
  const effectiveDockWidth = customDockWidth ?? geometry.width
  const dockActive = open && !fullscreen && !state.mainActive && geometry.presentation === 'dock'

  // Push the main business column left below the 38px global topbar instead of overlapping it.
  // Must stay BEFORE any early return to satisfy React's Rules of Hooks!
  useClientLayoutEffect(() => {
    if (typeof document === 'undefined') return undefined
    const root = document.documentElement
    root.style.setProperty('--no996-split-width', dockActive ? `${effectiveDockWidth}px` : '0px')
    if (dockActive) root.dataset.no996SplitOpen = 'true'
    else delete root.dataset.no996SplitOpen
    return () => {
      root.style.setProperty('--no996-split-width', '0px')
      delete root.dataset.no996SplitOpen
    }
  }, [dockActive, effectiveDockWidth])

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
        right: 0,
        bottom: 0,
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
            aria-label="调整右侧对话宽度"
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
              const next = Math.max(300, Math.min(Math.round(window.innerWidth * 0.65), start.startWidth + (start.startX - event.clientX)))
              setCustomDockWidth(next)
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
          <div className="no996-chat-tablist" role="tablist" aria-label="右侧面板页签">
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
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'guide'}
              className={`no996-chat-tab${activeTab === 'guide' ? ' is-active' : ''}`}
              onClick={() => setActiveTab('guide')}
            >
              <Compass size={13} strokeWidth={1.8} aria-hidden="true" />
              <span>开始</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'chat'}
              className={`no996-chat-tab${activeTab === 'chat' ? ' is-active' : ''}`}
              onClick={() => setActiveTab('chat')}
            >
              <MessageSquare size={13} strokeWidth={1.8} aria-hidden="true" />
              <span>{targetLabel ?? 'AI 对话'}</span>
            </button>
            <button
              type="button"
              className="no996-chat-iconBtn"
              aria-label="新建对话页签"
              title="新建对话"
              onClick={() => { setActiveTab('chat'); retryPending?.() }}
            >
              <Plus size={14} strokeWidth={1.8} aria-hidden="true" />
            </button>
          </div>
          <div className="no996-chat-actions">
            {!state.narrow ? (
              <button
                type="button"
                className="no996-chat-iconBtn"
                data-no996-chat-action="toggle-presentation"
                aria-label={presentation === 'float' ? '贴回右栏' : '切换为悬浮窗'}
                title={presentation === 'float' ? '贴回右栏' : '切换为悬浮窗'}
                onClick={() => { controller.setPresentation(presentation === 'float' ? 'dock' : 'float') }}
              >
                <Columns2 size={14} strokeWidth={1.75} aria-hidden="true" />
              </button>
            ) : null}
            <button
              type="button"
              className="no996-chat-iconBtn"
              data-no996-chat-action="restore-main"
              aria-label="在主对话中打开"
              title="在主对话中打开"
              onClick={() => { controller.restoreMain() }}
            >
              <Maximize2 size={13} strokeWidth={1.75} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="no996-chat-iconBtn"
              data-no996-chat-action="close"
              aria-label="收起右栏"
              title="收起右栏"
              onClick={() => {
                if (pendingOpen) dismissPending?.()
                else controller.close()
              }}
            >
              <PanelRightClose size={14} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        </header>
        {activeTab === 'chat' && team.items.length > 0 ? (
          <div className="no996-chat-agents" role="group" aria-label="切换协作智能体">
            {team.items.map((item) => {
              const currentTargetId = state.target?.kind === 'subagent'
                ? state.target.childSessionId
                : state.target?.sessionId
              const isActive = currentTargetId === item.agentId
              return (
                <button
                  key={item.agentId}
                  type="button"
                  className={`no996-chat-agentChip${isActive ? ' is-active' : ''}`}
                  aria-pressed={isActive}
                  onClick={() => controller.open({ target: item.sessionTarget, label: item.label })}
                >
                  {item.running ? <span className="no996-chat-agentDot" aria-hidden="true" /> : null}
                  <span>{item.label}</span>
                </button>
              )
            })}
          </div>
        ) : null}
        {retainError !== null ? (
          <div className="no996-chat-error" role="alert" data-no996-chat-error="">
            <span className="no996-chat-error__text">会话暂时无法打开：{retainError}</span>
            <button
              type="button"
              className="no996-chat-btn"
              onClick={() => { controller.restoreMain() }}
            >
              打开官方主对话
            </button>
          </div>
        ) : null}
        <div className="no996-chat-body" data-no996-chat-body="">
          {activeTab === 'guide' ? (
            <div className="no996-chat-guide">
              <div className="no996-chat-guideHero" aria-hidden="true">
                <Compass size={52} strokeWidth={1.35} />
              </div>
              <button
                type="button"
                className="no996-chat-guideEntry"
                onClick={() => { setActiveTab('chat'); retryPending?.() }}
              >
                <span className="no996-chat-guideIcon" style={{ color: 'var(--dsw-alias-brand-primary, #ff6400)' }}>
                  <MessageSquare size={22} strokeWidth={1.7} aria-hidden="true" />
                </span>
                <span className="no996-chat-guideText">
                  <span className="no996-chat-guideTitle">新建对话</span>
                  <span className="no996-chat-guideDesc">在当前右栏开启新的官方 AI 会话</span>
                </span>
              </button>
              <button
                type="button"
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
              </button>
            </div>
          ) : pendingOpen ? (
            pending.phase === 'error' ? (
              <div className="no996-chat-error" role="alert" data-no996-chat-error="">
                <span className="no996-chat-error__text">{pending.message || '未能创建官方会话'}</span>
                <div className="no996-chat-error__actions">
                  <button type="button" className="no996-chat-btn" onClick={() => retryPending?.()}>重试</button>
                  <button type="button" className="no996-chat-btn" onClick={() => openMainFallback?.()}>前往主对话</button>
                </div>
              </div>
            ) : (
              <div className="no996-chat-loading" role="status">
                <span className="no996-chat-loading__dot" aria-hidden="true" />
                <span>{pending.message || '正在准备官方对话会话…'}</span>
              </div>
            )
          ) : retained !== null && retained.key === targetKey ? (
            <SessionProvider session={retained.reference}>
              {renderSlot('no996.chat.host', {})}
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
