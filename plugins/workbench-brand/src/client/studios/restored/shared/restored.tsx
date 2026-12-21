/**
 * Shared plumbing for the restored main-branch style studio pages.
 *
 * Phase 1 is deliberately local-only: no network, model, background-task or
 * persistence API. Pages own their local UI state and may hand a draft to the
 * current host through `actions.bringToConversation`; nothing is auto-sent.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'
import type { StudioActions, StudioHandoff, StudioPageId, StudioPageProps } from '../../types.ts'
import { RestoredTopbarButton } from './controls.tsx'
import { useStudioTopbarExtras } from './StudioTopbarExtras.tsx'

export {
  RestoredSelect,
  RestoredTopbarBind,
  RestoredTopbarButton,
  RestoredTopbarStatus,
  type RestoredSelectOption,
} from './controls.tsx'

let uidCounter = 0

/**
 * Lets a full-width work surface (the history reader) fit the available page
 * width while mounted. The existing side handles can still take over and drag
 * the column inward; leaving history restores its normal width behaviour.
 */
const RestoredBodyFitContext = createContext<(active: boolean) => void>(() => {})

export function useRestoredBodyFit(active = true): void {
  const setFitted = useContext(RestoredBodyFitContext)
  useEffect(() => {
    setFitted(active)
    return () => setFitted(false)
  }, [active, setFitted])
}

function nextStyleId(pageId: string): string {
  uidCounter += 1
  return `no996-restored-${pageId}-${uidCounter}`
}

/** Mount one page-owned stylesheet while the page is mounted. */
export function useRestoredStyle(pageId: string, css: string): void {
  useEffect(() => {
    if (typeof document === 'undefined' || !document.head || !css) return undefined
    const node = document.createElement('style')
    node.setAttribute('data-no996-restored', nextStyleId(pageId))
    node.textContent = css
    document.head.appendChild(node)
    return () => {
      node.remove()
    }
  }, [css, pageId])
}

export interface RestoredRootProps {
  readonly pageId: StudioPageId
  readonly className?: string
  readonly labelledBy?: string
  readonly children: ReactNode
}

/** Root marker shared with StudioHost; carries no legacy visual shell. */
export function RestoredRoot({ pageId, className = '', labelledBy, children }: RestoredRootProps) {
  return (
    <section
      className={`no996-restored ${className}`.trim()}
      data-no996-studio-root=""
      data-no996-restored=""
      data-studio-page={pageId}
      aria-labelledby={labelledBy}
    >
      {children}
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Page body + main-branch style content-width drag handles            */
/* ------------------------------------------------------------------ */

const RESTORED_GUTTER_VAR = '--restored-gutter'

function readGutter(el: HTMLElement): number {
  if (typeof window === 'undefined') return 36
  const raw = window.getComputedStyle(el).getPropertyValue(RESTORED_GUTTER_VAR)
  const parsed = Number.parseFloat(raw)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 36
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
        let next: number | null = null
        if (event.key === 'ArrowLeft') next = value + (side === 'right' ? -16 : 16)
        if (event.key === 'ArrowRight') next = value + (side === 'right' ? 16 : -16)
        if (event.key === 'Home') next = min
        if (event.key === 'End') next = max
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
      const next = Math.max(0, body.clientWidth - readGutter(body) * 2)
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
    (requested: number) => {
      const upper = Math.max(minWidth, metricsRef.current.available)
      return Math.round(Math.min(Math.max(requested, minWidth), upper))
    },
    [minWidth],
  )
  const resolved = fillMode ? Math.max(minWidth, available) : clamp(pref)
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

const DIVIDER_TRACK_PX = 12

function computePreviewMax(parentWidth: number, minMainWidth: number, maxPreviewWidth?: number, maxPreviewRatio?: number): number {
  const available = parentWidth - DIVIDER_TRACK_PX
  let max = Math.max(0, available - minMainWidth)
  if (maxPreviewWidth != null && maxPreviewWidth > 0) max = Math.min(max, maxPreviewWidth)
  if (maxPreviewRatio != null && maxPreviewRatio > 0 && maxPreviewRatio < 1) {
    max = Math.min(max, Math.floor(available * maxPreviewRatio))
  }
  return max
}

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
    (parentWidth: number) => {
      if (defaultRatio != null && defaultRatio > 0 && defaultRatio < 1) {
        return Math.round((parentWidth - DIVIDER_TRACK_PX) * defaultRatio)
      }
      return defaultWidth
    },
    [defaultRatio, defaultWidth],
  )

  const clampWidth = useCallback(
    (requested: number, parentWidth: number) => {
      const max = computePreviewMax(parentWidth, minMainWidth, maxWidth, maxPreviewRatio)
      const effectiveMax = Math.max(0, max)
      const effectiveMin = effectiveMax >= minWidth ? minWidth : 0
      return Math.round(Math.min(effectiveMax, Math.max(effectiveMin, requested)))
    },
    [maxPreviewRatio, maxWidth, minMainWidth, minWidth],
  )

  const measure = useCallback(() => {
    const parent = parentOf()
    if (!parent) return
    const parentWidth = parent.clientWidth
    const fallback = resolveDefault(parentWidth)
    const max = computePreviewMax(parentWidth, minMainWidth, maxWidth, maxPreviewRatio)
    const currentRaw = previewOf()?.offsetWidth || Number.parseFloat(parent.style.getPropertyValue(widthVariable)) || fallback
    const current = clampWidth(currentRaw, parentWidth)
    parent.style.setProperty(widthVariable, `${current}px`)
    boundsRef.current = { min: max >= minWidth ? minWidth : 0, max: Math.max(0, max) }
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
        let delta = 0
        if (event.key === 'ArrowLeft') delta = invert ? step : -step
        if (event.key === 'ArrowRight') delta = invert ? -step : step
        if (event.key === 'Home') {
          event.preventDefault()
          resize(boundsRef.current.min)
          return
        }
        if (event.key === 'End') {
          event.preventDefault()
          resize(boundsRef.current.max)
          return
        }
        if (!delta) return
        event.preventDefault()
        resize(width + delta)
      }}
    />
  )
}

export interface RestoredHandoffInput {
  readonly pageId: StudioPageId
  readonly methodId: string
  readonly title: string
  readonly draftText: string
  readonly context?: StudioPageProps['context']
  readonly items?: readonly { readonly id: string; readonly text: string }[]
  readonly selectedItemIds?: readonly string[]
  readonly targetItemId?: string | null
  readonly mode?: StudioHandoff['mode']
}

/** Build the existing host handoff payload without inventing execution data. */
export function buildRestoredHandoff(input: RestoredHandoffInput): StudioHandoff {
  const draftText = input.draftText.trim()
  return {
    kind: 'no996-studio-handoff',
    pageId: input.pageId,
    presetId: 'content-creation',
    methodId: input.methodId,
    mode: input.mode ?? 'generate',
    title: input.title,
    draftId: `restored-${input.pageId}`,
    version: 1,
    projectId: input.context?.projectId ?? null,
    spaceId: input.context?.spaceId ?? null,
    selectedItemIds: input.selectedItemIds ?? [],
    targetItemId: input.targetItemId ?? null,
    form: {
      topic: draftText,
      productRefId: '',
      productText: '',
      personaRefId: '',
      personaText: '',
      goal: '',
      platform: '',
      params: {},
    },
    items: input.items ?? [],
    draftText,
  }
}

export async function handoffDraft(
  actions: StudioActions | undefined,
  input: RestoredHandoffInput,
): Promise<boolean> {
  if (!actions?.bringToConversation) return false
  try {
    const result = await actions.bringToConversation(buildRestoredHandoff(input))
    return result !== false
  } catch {
    return false
  }
}

export function notify(
  actions: StudioActions | undefined,
  message: string,
  tone: 'info' | 'success' | 'warning' | 'error' | 'ok' = 'info',
): void {
  const hostTone: 'info' | 'success' | 'error' =
    tone === 'ok' ? 'success' : tone === 'warning' ? 'info' : tone
  try {
    actions?.notify?.(message, hostTone)
  } catch {
    // The host notification surface is optional.
  }
}

export interface RestoredHeaderProps {
  /** Main-branch style page title. */
  readonly title: string
  /** Kept for API compatibility; the restored topbar intentionally shows no icon. */
  readonly icon?: ReactNode
  /** Compact AI execution availability dot shown directly before the page title. */
  readonly aiStatus?: 'ready' | 'unavailable'
  /** Tooltip / accessible label describing the AI execution status dot. */
  readonly aiStatusTitle?: string
  /** Controls placed inline immediately after the page title (tabs / mode). */
  readonly leading?: ReactNode
  /** Compact fallback controls (e.g. selects) for narrow topbars. */
  readonly compact?: ReactNode
  readonly actions?: ReactNode
  /** The page back action from StudioHost actions. */
  readonly onBack?: () => void
  /** Optional id for the page h1 so the root can reference it with aria-labelledby. */
  readonly titleId?: string
}

/**
 * Compact main-branch style header: title on the left (with optional green/red
 * AI execution dot), concise controls on the right. The real DSH panel chrome
 * stays untouched.
 */
export function RestoredHeader({
  title,
  aiStatus,
  aiStatusTitle,
  leading,
  compact,
  actions,
  titleId,
}: RestoredHeaderProps) {
  const topbarExtras = useStudioTopbarExtras()
  const dotLabel = aiStatusTitle
    || (aiStatus === 'ready' ? '已连接 AI 执行' : '未连接 AI 执行')
  return (
    <header className="no996-restored__pageHead">
      <div className="no996-restored__pageHeadRow">
        <div className="no996-restored__titleGroup">
          {aiStatus ? (
            <button
              type="button"
              className={`no996-restored__aiDot is-${aiStatus}`}
              data-studio-ai-status={aiStatus}
              title={dotLabel}
              aria-label={dotLabel}
            />
          ) : null}
          <h1 className="no996-restored__pageTitle" id={titleId}>
            {title}
          </h1>
        </div>
        {leading ? <div className="no996-restored__topbarLead">{leading}</div> : null}
        {compact ? <div className="no996-restored__topbarCompact">{compact}</div> : null}
        {actions || topbarExtras ? (
          <div className="no996-restored__topbarSide">
            <div className="no996-restored__topbarActions">
              {topbarExtras}
              {actions}
            </div>
          </div>
        ) : null}
      </div>
    </header>
  )
}
