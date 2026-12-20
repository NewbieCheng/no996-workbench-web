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
import type { SessionReference } from '@deepseek-ai/dsh-api-session-controller/client'
import type { ChatDockOverlayProps } from './contract.ts'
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

export function ChatDockOverlay({ controller, SessionProvider, renderSlot }: ChatDockOverlayProps) {
  const state = useSyncExternalStore(controller.subscribe, controller.getSnapshot, controller.getSnapshot)
  const panelRef = useRef<HTMLElement | null>(null)
  const openerRef = useRef<HTMLElement | null>(null)
  const lastFocusedInsideRef = useRef<HTMLElement | null>(null)
  const focusKeyRef = useRef('')
  const draggedRef = useRef<DragSession | null>(null)
  const [dragging, setDragging] = useState(false)
  const [retained, setRetained] = useState<RetainedSession | null>(null)
  const [retainError, setRetainError] = useState<string | null>(null)

  const visibleTarget = state.mainActive ? undefined : state.target
  const targetKey = visibleTarget === undefined ? '' : chatTargetKey(visibleTarget)
  const targetRef = useRef<ChatDockTarget | undefined>(visibleTarget)
  targetRef.current = visibleTarget
  const open = state.mode !== 'closed' && targetKey !== ''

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

  if (visibleTarget === undefined || targetKey === '') return null

  const geometry = chatPanelGeometry(state)
  const fullscreen = geometry.fullscreen
  const panelStyle: CSSProperties | undefined = fullscreen
    ? undefined
    : geometry.presentation === 'dock'
      ? {
        position: 'fixed',
        top: 0,
        right: 0,
        bottom: 0,
        width: `${geometry.width}px`,
      }
      : {
        position: 'fixed',
        left: `${geometry.x}px`,
        top: `${geometry.y}px`,
        width: `${geometry.width}px`,
        height: `${geometry.height}px`,
      }
  const presentation = geometry.presentation
  const targetLabel = visibleTarget.label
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
      originX: state.float.x,
      originY: state.float.y,
    }
    setDragging(true)
  }

  const onDragPointerMove = (event: ReactPointerEvent<HTMLDivElement>): void => {
    const drag = draggedRef.current
    if (drag === null || drag.pointerId !== event.pointerId) return
    controller.moveFloatTo(
      drag.originX + (event.clientX - drag.startX),
      drag.originY + (event.clientY - drag.startY),
    )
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
        role="complementary"
        aria-label="AI 对话"
        tabIndex={-1}
        style={panelStyle}
        onKeyDown={onKeyDown}
        onFocusCapture={onFocusCapture}
        {...hiddenProps}
      >
        <header className="no996-chat-chrome" data-no996-chat-chrome="">
          {presentation === 'float' && !state.narrow ? (
            <div
              className="no996-chat-drag"
              data-no996-chat-drag=""
              role="button"
              tabIndex={0}
              aria-label="拖动 AI 对话浮窗（方向键移动，Shift 加速）"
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
          <div className="no996-chat-heading">
            <span className="no996-chat-title">AI 对话</span>
            {targetLabel !== undefined ? (
              <span className="no996-chat-target" data-no996-chat-target="" title={targetLabel}>
                {targetLabel}
              </span>
            ) : null}
          </div>
          <div className="no996-chat-actions">
            {!state.narrow ? (
              <button
                type="button"
                className="no996-chat-btn"
                data-no996-chat-action="toggle-presentation"
                aria-label={presentation === 'float' ? '贴回右栏' : '切换到浮窗'}
                title={presentation === 'float' ? '贴回右栏' : '切换到浮窗'}
                onClick={() => { controller.setPresentation(presentation === 'float' ? 'dock' : 'float') }}
              >
                {presentation === 'float' ? '贴回右栏' : '浮窗'}
              </button>
            ) : null}
            <button
              type="button"
              className="no996-chat-btn"
              data-no996-chat-action="restore-main"
              aria-label="转入官方完整主对话"
              title="转入官方完整主对话"
              onClick={() => { controller.restoreMain() }}
            >
              完整对话
            </button>
            <button
              type="button"
              className="no996-chat-btn no996-chat-btn--close"
              data-no996-chat-action="close"
              aria-label="收起 AI 对话"
              title="收起（不停止生成）"
              onClick={() => { controller.close() }}
            >
              收起
            </button>
          </div>
        </header>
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
          {retained !== null && retained.key === targetKey ? (
            <SessionProvider session={retained.reference}>
              {renderSlot('no996.chat.host', {})}
            </SessionProvider>
          ) : retainError === null ? (
            <div className="no996-chat-loading" role="status">正在连接官方会话…</div>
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
