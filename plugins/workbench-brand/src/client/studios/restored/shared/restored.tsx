/**
 * Shared plumbing for the restored main-branch style studio pages.
 *
 * Phase 1 is deliberately local-only: no network, model, background-task or
 * persistence API. Pages own their local UI state and may hand a draft to the
 * current host through `actions.bringToConversation`; nothing is auto-sent.
 *
 * This entry keeps the stable exports; chrome-agnostic shell pieces live in
 * `./shell/` and the resizable body/column primitives stay here.
 */
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'
import { RestoredBodyFitContext } from './shell/surface.tsx'
import {
  availableRestoredBodyWidth,
  clampDividerWidth,
  clampRestoredBodyWidth,
  computeDividerBounds,
  dividerKeyTarget,
  parseRestoredGutter,
  resolveDividerDefaultWidth,
  restoredBodyWidth,
  widthHandleKeyTarget,
} from './shell/geometry.ts'

export {
  RestoredSelect,
  RestoredTopbarBind,
  RestoredTopbarButton,
  RestoredTopbarStatus,
  type RestoredSelectOption,
} from './controls.tsx'
export {
  RestoredRoot,
  useRestoredBodyFit,
  useRestoredStyle,
  type RestoredRootProps,
} from './shell/surface.tsx'
export { RestoredHeader, type RestoredHeaderProps } from './shell/header.tsx'
export {
  buildRestoredHandoff,
  handoffDraft,
  notify,
  type RestoredHandoffInput,
} from './shell/handoff.ts'

/* ------------------------------------------------------------------ */
/* Page body + main-branch style content-width drag handles            */
/* ------------------------------------------------------------------ */

function readGutter(el: HTMLElement): number {
  if (typeof window === 'undefined') return parseRestoredGutter('')
  const raw = window.getComputedStyle(el).getPropertyValue('--restored-gutter')
  return parseRestoredGutter(raw)
}

interface WidthHandleProps {
  readonly side: 'left' | 'right'
  readonly value: number
  readonly min: number
  readonly max: number
  readonly onRequest: (requested: number) => number
  readonly onReset: () => void
}

function RestoredWidthHandle({ side, value, min, max, onRequest, onReset }: WidthHandleProps) {
  const drag = useRef<{ origin: number; base: number; scale: number } | null>(null)
  const [dragging, setDragging] = useState(false)

  const setPointerY = (event: ReactPointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const scaleY = rect.height > 0 ? event.currentTarget.offsetHeight / rect.height : 1
    event.currentTarget.style.setProperty(
      '--restored-handle-pointer-y',
      `${Math.max(0, (event.clientY - rect.top) * scaleY)}px`,
    )
  }

  const finish = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    drag.current = null
    setDragging(false)
  }

  return (
    <div
      className={`no996-restored__widthHandle${dragging ? ' is-dragging' : ''}`}
      role="separator"
      aria-orientation="vertical"
      aria-label={side === 'left' ? '左侧内容宽度拖拽栏' : '右侧内容宽度拖拽栏'}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={Math.round(value)}
      tabIndex={0}
      data-side={side}
      data-no996-width-handle={side}
      data-dragging={dragging ? '' : undefined}
      onPointerDown={(event) => {
        if (event.button !== 0) return
        event.preventDefault()
        const parent = event.currentTarget.parentElement
        const visualWidth = parent?.getBoundingClientRect().width ?? 0
        const scale = parent && visualWidth > 0 ? parent.offsetWidth / visualWidth : 1
        event.currentTarget.setPointerCapture(event.pointerId)
        drag.current = { origin: event.clientX, base: value, scale }
        setDragging(true)
      }}
      onPointerMove={(event) => {
        setPointerY(event)
        const active = drag.current
        if (!active || !event.currentTarget.hasPointerCapture(event.pointerId)) return
        const dx = (event.clientX - active.origin) * active.scale
        const outward = side === 'right' ? dx : -dx
        const requested = active.base + outward * 2
        const resolved = onRequest(requested)
        if (Math.round(resolved) !== Math.round(requested)) {
          active.base = resolved
          active.origin = event.clientX
        }
      }}
      onPointerUp={finish}
      onPointerCancel={finish}
      onLostPointerCapture={finish}
      onDoubleClick={onReset}
      onKeyDown={(event) => {
        const next = widthHandleKeyTarget(event.key, side, value, min, max)
        if (next === null) return
        event.preventDefault()
        onRequest(next)
      }}
    />
  )
}

export interface RestoredBodyProps {
  readonly className?: string
  readonly innerClassName?: string
  /** Default content column width from the main-branch page. */
  readonly defaultWidth?: number
  readonly minWidth?: number
  readonly children: ReactNode
}

/**
 * Full-width page body that centers the main-branch content column and adds
 * the two side handles for resizing that column (local state only, no
 * storage). At narrow widths the handles disappear and the column shrinks to
 * the available width.
 */
export function RestoredBody({
  className = '',
  innerClassName = '',
  defaultWidth = 1120,
  minWidth = 640,
  children,
}: RestoredBodyProps) {
  const bodyRef = useRef<HTMLDivElement>(null)
  const metricsRef = useRef({ available: defaultWidth })
  const [pref, setPref] = useState(defaultWidth)
  const [available, setAvailable] = useState(defaultWidth)
  const [fillMode, setFillMode] = useState(false)

  useEffect(() => {
    const body = bodyRef.current
    if (!body || typeof window === 'undefined') return undefined
    const measure = () => {
      const next = availableRestoredBodyWidth(body.clientWidth, readGutter(body))
      metricsRef.current.available = next
      setAvailable(next)
    }
    // Child effects run before the page's style tag is appended; measure
    // after layout has seen the shared CSS (and keep observing/via resize).
    const firstFrame = typeof requestAnimationFrame === 'function'
      ? requestAnimationFrame(measure)
      : null
    const timer = firstFrame === null ? setTimeout(measure, 0) : null
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null
    observer?.observe(body)
    window.addEventListener('resize', measure)
    return () => {
      if (firstFrame !== null && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(firstFrame)
      if (timer !== null) clearTimeout(timer)
      observer?.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [])

  const clamp = useCallback(
    (requested: number) => clampRestoredBodyWidth(requested, minWidth, metricsRef.current.available),
    [minWidth],
  )
  const resolved = restoredBodyWidth(fillMode, pref, available, minWidth)
  const request = useCallback(
    (requested: number) => {
      const next = clamp(requested)
      setFillMode(false)
      setPref(next)
      return next
    },
    [clamp],
  )
  const reset = useCallback(() => {
    setFillMode(false)
    setPref(clamp(defaultWidth))
  }, [clamp, defaultWidth])

  const style = { '--restored-content-width': `${resolved}px` } as CSSProperties

  return (
    <RestoredBodyFitContext.Provider value={setFillMode}>
      <div ref={bodyRef} className={`no996-restored__body ${className}`.trim()} style={style}>
        <div className={`no996-restored__bodyInner ${innerClassName}`.trim()}>
          {children}
          <RestoredWidthHandle
            side="left"
            value={resolved}
            min={minWidth}
            max={Math.max(minWidth, available)}
            onRequest={request}
            onReset={reset}
          />
          <RestoredWidthHandle
            side="right"
            value={resolved}
            min={minWidth}
            max={Math.max(minWidth, available)}
            onRequest={request}
            onReset={reset}
          />
        </div>
      </div>
    </RestoredBodyFitContext.Provider>
  )
}

/* ------------------------------------------------------------------ */
/* Resizable column divider (port of main-branch ColumnDivider, local) */
/* ------------------------------------------------------------------ */

export interface RestoredColumnDividerProps {
  readonly label: string
  /** Selector for the resizable column inside the parent element. */
  readonly previewSelector: string
  /** CSS custom property set on the parent element, e.g. `--persona-preview-width`. */
  readonly widthVariable: `--${string}`
  readonly className?: string
  readonly defaultWidth?: number
  readonly defaultRatio?: number
  readonly minWidth?: number
  readonly maxWidth?: number
  readonly minMainWidth?: number
  readonly maxPreviewRatio?: number
  /** When the resized column is on the right, dragging right shrinks it. */
  readonly invert?: boolean
  readonly step?: number
  readonly onWidthChange?: (width: number) => void
}

/**
 * Vertical drag divider between a resizable column and the main column.
 * Mirrors the main-branch ColumnDivider behavior: pointer drag, arrow keys,
 * double-click reset, 12px track and an accent center line. Width lives in
 * parent CSS custom property only; no storage or network.
 */
export function RestoredColumnDivider({
  label,
  previewSelector,
  widthVariable,
  className = '',
  defaultWidth = 320,
  defaultRatio,
  minWidth = 220,
  maxWidth,
  minMainWidth = 320,
  maxPreviewRatio,
  invert = false,
  step = 16,
  onWidthChange,
}: RestoredColumnDividerProps) {
  const handleRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(defaultWidth)
  const [bounds, setBounds] = useState({ min: minWidth, max: defaultWidth })
  const [dragging, setDragging] = useState(false)
  const drag = useRef<{ origin: number; base: number; scale: number } | null>(null)
  const boundsRef = useRef({ min: minWidth, max: defaultWidth })

  const parentOf = () => handleRef.current?.parentElement ?? null
  const previewOf = () => parentOf()?.querySelector<HTMLElement>(previewSelector) ?? null

  const resolveDefault = useCallback(
    (parentWidth: number) => resolveDividerDefaultWidth(parentWidth, defaultWidth, defaultRatio),
    [defaultRatio, defaultWidth],
  )

  const clampWidth = useCallback(
    (requested: number, parentWidth: number) =>
      clampDividerWidth(requested, parentWidth, minWidth, minMainWidth, maxWidth, maxPreviewRatio),
    [maxPreviewRatio, maxWidth, minMainWidth, minWidth],
  )

  const measure = useCallback(() => {
    const parent = parentOf()
    if (!parent) return
    const parentWidth = parent.clientWidth
    const fallback = resolveDefault(parentWidth)
    const currentRaw = previewOf()?.offsetWidth || Number.parseFloat(parent.style.getPropertyValue(widthVariable)) || fallback
    const current = clampWidth(currentRaw, parentWidth)
    parent.style.setProperty(widthVariable, `${current}px`)
    const nextBounds = computeDividerBounds(parentWidth, minWidth, minMainWidth, maxWidth, maxPreviewRatio)
    boundsRef.current = nextBounds
    setBounds({ min: boundsRef.current.min, max: boundsRef.current.max })
    setWidth(current)
    onWidthChange?.(current)
  }, [clampWidth, maxPreviewRatio, maxWidth, minMainWidth, minWidth, onWidthChange, previewSelector, resolveDefault, widthVariable])

  useEffect(() => {
    const parent = parentOf()
    if (!parent || typeof window === 'undefined') return undefined
    if (!parent.style.getPropertyValue(widthVariable)) {
      parent.style.setProperty(widthVariable, `${resolveDefault(parent.clientWidth)}px`)
    }
    // Page CSS is injected by the parent's effect just after this child
    // effect; re-measure once the stylesheet and page layout are in place.
    const firstFrame = typeof requestAnimationFrame === 'function'
      ? requestAnimationFrame(measure)
      : null
    const timer = firstFrame === null ? setTimeout(measure, 0) : null
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null
    observer?.observe(parent)
    const preview = previewOf()
    if (preview) observer?.observe(preview)
    return () => {
      if (firstFrame !== null && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(firstFrame)
      if (timer !== null) clearTimeout(timer)
      observer?.disconnect()
    }
  }, [measure, resolveDefault, widthVariable])

  const resize = useCallback(
    (requested: number) => {
      const parent = parentOf()
      if (!parent) return
      const next = clampWidth(requested, parent.clientWidth)
      parent.style.setProperty(widthVariable, `${next}px`)
      setWidth(next)
      onWidthChange?.(next)
    },
    [clampWidth, onWidthChange, widthVariable],
  )

  const finish = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    drag.current = null
    setDragging(false)
    event.currentTarget.parentElement?.removeAttribute('data-restoring-resize')
  }

  return (
    <div
      ref={handleRef}
      className={`no996-restored__colDivider${dragging ? ' is-dragging' : ''}${className ? ` ${className}` : ''}`}
      role="separator"
      aria-label={label}
      aria-orientation="vertical"
      aria-valuemin={bounds.min}
      aria-valuemax={bounds.max}
      aria-valuenow={width}
      tabIndex={0}
      data-no996-col-divider=""
      data-dragging={dragging ? '' : undefined}
      onPointerDown={(event) => {
        if (event.button !== 0) return
        event.preventDefault()
        const parent = parentOf()
        const visualWidth = parent?.getBoundingClientRect().width ?? 0
        const scale = parent && visualWidth > 0 ? parent.offsetWidth / visualWidth : 1
        event.currentTarget.setPointerCapture(event.pointerId)
        drag.current = { origin: event.clientX, base: width, scale }
        event.currentTarget.parentElement?.setAttribute('data-restoring-resize', '')
        setDragging(true)
      }}
      onPointerMove={(event) => {
        const active = drag.current
        if (!active || !event.currentTarget.hasPointerCapture(event.pointerId)) return
        const dx = (event.clientX - active.origin) * active.scale
        const requested = active.base + (invert ? -dx : dx)
        const parent = parentOf()
        if (!parent) return
        const next = clampWidth(requested, parent.clientWidth)
        resize(next)
        if (Math.round(next) !== Math.round(requested)) {
          drag.current = { ...active, origin: event.clientX, base: next }
        }
      }}
      onPointerUp={finish}
      onPointerCancel={finish}
      onLostPointerCapture={finish}
      onDoubleClick={() => {
        const parent = parentOf()
        if (parent) resize(resolveDefault(parent.clientWidth))
      }}
      onKeyDown={(event) => {
        const target = dividerKeyTarget(event.key, width, boundsRef.current.min, boundsRef.current.max, invert, step)
        if (target === null) return
        event.preventDefault()
        resize(target)
      }}
    />
  )
}
