import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'
import { GripVertical, RotateCcw, Trash2 } from 'lucide-react'
import { GlassPanel } from '../../../design-kit/index.ts'
import { PANO_WIDGET_META } from './catalog.ts'
import type { PanoWidgetId, PanoWidgetPref, ResizeAxis } from './model.ts'

export const WIDGET_LONG_PRESS_MS = 470
const LONG_PRESS_MOVE_TOLERANCE = 8
const CLICK_SUPPRESS_AFTER_LONG_PRESS_MS = 400

interface LongPressHandlers {
  readonly onPointerDown: (event: ReactPointerEvent<HTMLElement>) => void
  readonly onPointerMove: (event: ReactPointerEvent<HTMLElement>) => void
  readonly onPointerUp: (event: ReactPointerEvent<HTMLElement>) => void
  readonly onPointerCancel: (event: ReactPointerEvent<HTMLElement>) => void
  readonly onPointerLeave: (event: ReactPointerEvent<HTMLElement>) => void
  readonly onClickCapture: (event: ReactPointerEvent<HTMLElement>) => void
}

/**
 * Press-and-hold to enter edit mode. Moving more than 8px, releasing or
 * cancelling before the timer fires aborts the gesture; a click emitted by
 * the long press release is swallowed so review/task buttons don't fire.
 */
function useWidgetLongPress(enabled: boolean, onTrigger: () => void): LongPressHandlers {
  const timerRef = useRef<number | null>(null)
  const startRef = useRef<{ x: number; y: number } | null>(null)
  const firedRef = useRef(false)
  const suppressUntilRef = useRef(0)

  const clear = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
    startRef.current = null
  }, [])

  useEffect(() => clear, [clear])

  const onPointerDown = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    if (!enabled || event.button !== 0 || event.isPrimary === false) return
    clear()
    firedRef.current = false
    startRef.current = { x: event.clientX, y: event.clientY }
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null
      if (!startRef.current) return
      firedRef.current = true
      onTrigger()
    }, WIDGET_LONG_PRESS_MS)
  }, [clear, enabled, onTrigger])

  const onPointerMove = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    const start = startRef.current
    if (!start || timerRef.current === null) return
    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    if (Math.hypot(dx, dy) > LONG_PRESS_MOVE_TOLERANCE) clear()
  }, [clear])

  const endPress = useCallback((suppressClick: boolean) => {
    if (firedRef.current && suppressClick) {
      suppressUntilRef.current = Date.now() + CLICK_SUPPRESS_AFTER_LONG_PRESS_MS
    }
    firedRef.current = false
    clear()
  }, [clear])

  const onPointerUp = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    endPress(event.type === 'pointerup')
  }, [endPress])

  const onPointerCancel = useCallback(() => endPress(false), [endPress])
  const onPointerLeave = useCallback(() => {
    // A hold that already fired keeps editing; leaving only cancels pending timers.
    if (!firedRef.current) clear()
  }, [clear])

  const onClickCapture = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    if (Date.now() < suppressUntilRef.current) {
      suppressUntilRef.current = 0
      event.preventDefault()
      event.stopPropagation()
    }
  }, [])

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel,
    onPointerLeave,
    onClickCapture,
  }
}

export interface WidgetItemProps {
  readonly id: PanoWidgetId
  readonly pref: PanoWidgetPref
  readonly editing: boolean
  readonly dragging: boolean
  /** Live size override while a resize drag is in flight. */
  readonly preview?: { readonly width: number | null; readonly height: number | null } | null
  readonly legacyAttrs?: Record<string, string>
  readonly onEnterEdit: (id: PanoWidgetId) => void
  readonly onRemove: (id: PanoWidgetId) => void
  readonly onDragStart: (id: PanoWidgetId, event: ReactPointerEvent<HTMLButtonElement>) => void
  readonly onDragKeyDown: (id: PanoWidgetId, event: ReactKeyboardEvent<HTMLButtonElement>) => void
  readonly onResizeStart: (id: PanoWidgetId, axis: ResizeAxis, event: ReactPointerEvent<HTMLButtonElement>) => void
  readonly onResizeKeyDown: (id: PanoWidgetId, axis: ResizeAxis, event: ReactKeyboardEvent<HTMLButtonElement>) => void
  readonly onResetSize: (id: PanoWidgetId) => void
  readonly children: ReactNode
}

export function WidgetItem({
  id,
  pref,
  editing,
  dragging,
  preview = null,
  legacyAttrs,
  onEnterEdit,
  onRemove,
  onDragStart,
  onDragKeyDown,
  onResizeStart,
  onResizeKeyDown,
  onResetSize,
  children,
}: WidgetItemProps) {
  const meta = PANO_WIDGET_META[id]
  const longPress = useWidgetLongPress(!editing, () => onEnterEdit(id))
  const width = preview ? preview.width : pref.width
  const height = preview ? preview.height : pref.height
  const style: CSSProperties = {
    width: width == null ? '100%' : `${width}px`,
    maxWidth: '100%',
    ...(height == null ? {} : { height: `${height}px` }),
  }
  const isFixedHeight = height != null

  return (
    <GlassPanel
      className={`pano-widget pano-widget--${id}${editing ? ' is-editing' : ''}${dragging ? ' is-dragging' : ''}${isFixedHeight ? ' is-fixed-height' : ''}`}
      data-pano-widget={id}
      data-pano-widget-item={id}
      data-pano-widget-editing={editing ? '' : undefined}
      style={style}
      {...longPress}
    >
      <div className="no996-pano__railCard pano-widget__card" {...(legacyAttrs ?? {})}>
        {editing ? (
          <div className="pano-widget__editBar" data-pano-widget-editbar={id}>
            <button
              type="button"
              className="pano-widget__dragHandle"
              data-pano-widget-drag={id}
              aria-label={`拖动排序：${meta.title}。按 Alt 加上下方向键移动`}
              title="拖动排序（Alt+↑/↓ 键盘移动）"
              onPointerDown={(event) => {
                event.stopPropagation()
                onDragStart(id, event)
              }}
              onKeyDown={(event) => onDragKeyDown(id, event)}
            >
              <GripVertical size={14} aria-hidden="true" />
              <span>拖动排序</span>
            </button>
            <div className="pano-widget__editActions">
              {pref.width != null || pref.height != null ? (
                <button
                  type="button"
                  className="pano-widget__miniBtn"
                  data-pano-widget-reset-size={id}
                  title="恢复铺满宽度与自适应高度"
                  onClick={() => onResetSize(id)}
                >
                  <RotateCcw size={11} aria-hidden="true" />
                  自适应
                </button>
              ) : null}
              <button
                type="button"
                className="pano-widget__deleteBtn"
                data-pano-widget-remove={id}
                aria-label={`删除组件：${meta.title}`}
                onClick={() => onRemove(id)}
              >
                <Trash2 size={12} aria-hidden="true" />
                删除
              </button>
            </div>
          </div>
        ) : null}
        {children}
      </div>
      {editing ? (
        <>
          <button
            type="button"
            className="pano-widget__resize is-x"
            data-pano-resize="x"
            data-pano-widget-resize={`${id}:x`}
            aria-label={`调整「${meta.title}」宽度`}
            title="拖动调整宽度（方向键微调）"
            onPointerDown={(event) => {
              event.stopPropagation()
              onResizeStart(id, 'x', event)
            }}
            onKeyDown={(event) => onResizeKeyDown(id, 'x', event)}
          >
            <span aria-hidden="true">↔</span>
          </button>
          <button
            type="button"
            className="pano-widget__resize is-y"
            data-pano-resize="y"
            data-pano-widget-resize={`${id}:y`}
            aria-label={`调整「${meta.title}」高度`}
            title="拖动调整高度（方向键微调）"
            onPointerDown={(event) => {
              event.stopPropagation()
              onResizeStart(id, 'y', event)
            }}
            onKeyDown={(event) => onResizeKeyDown(id, 'y', event)}
          >
            <span aria-hidden="true">↕</span>
          </button>
          <button
            type="button"
            className="pano-widget__resize is-xy"
            data-pano-resize="xy"
            data-pano-widget-resize={`${id}:xy`}
            aria-label={`调整「${meta.title}」宽高`}
            title="拖动同时调整宽高（方向键微调）"
            onPointerDown={(event) => {
              event.stopPropagation()
              onResizeStart(id, 'xy', event)
            }}
            onKeyDown={(event) => onResizeKeyDown(id, 'xy', event)}
          >
            <span aria-hidden="true">⤡</span>
          </button>
        </>
      ) : null}
    </GlassPanel>
  )
}
