/**
 * Local「指哪改」rectangle on a verified visual result.
 *
 * It maps pointer coordinates through the shared pure geometry helper and
 * returns only a normalized location. No screenshot, upload, model call or
 * image modification happens here; reference images never become editable.
 */
import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { clientPointToNormalized, type StudioNormalizedRect } from '../../../../../../../shared/studio-selection.ts'
import { regionFromCorners, type NormalizedRegionRect } from './target-draft.ts'

export interface VisualRegionPickerProps {
  readonly width: number
  readonly height: number
  readonly disabled?: boolean
  readonly onConfirm: (region: NormalizedRegionRect) => void
  readonly onCancel?: () => void
}

interface DragState {
  readonly pointerId: number
  readonly startX: number
  readonly startY: number
}

export function VisualRegionPicker({ width, height, disabled = false, onConfirm, onCancel }: VisualRegionPickerProps) {
  const svgRef = useRef<SVGSVGElement | null>(null)
  const dragRef = useRef<DragState | null>(null)
  const [rect, setRect] = useState<StudioNormalizedRect | null>(null)

  const toNormalized = (clientX: number, clientY: number) => {
    const svg = svgRef.current
    if (!svg) return null
    const bounds = svg.getBoundingClientRect()
    if (bounds.width <= 0 || bounds.height <= 0) return null
    const point = clientPointToNormalized({
      workWidth: width,
      workHeight: height,
      viewport: { left: bounds.left, top: bounds.top, width: bounds.width, height: bounds.height },
      contentWidth: bounds.width,
      contentHeight: bounds.height,
      scale: bounds.width / width,
    }, { clientX, clientY })
    return point.ok ? { x: point.value[0], y: point.value[1] } : null
  }

  const onPointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (disabled || event.button !== 0 || dragRef.current) return
    const start = toNormalized(event.clientX, event.clientY)
    if (!start) return
    event.preventDefault()
    event.stopPropagation()
    dragRef.current = {
      pointerId: event.pointerId,
      startX: start.x,
      startY: start.y,
    }
    event.currentTarget.setPointerCapture?.(event.pointerId)
    setRect({ x: start.x, y: start.y, width: 0, height: 0 })
  }

  const onPointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    const end = toNormalized(event.clientX, event.clientY)
    if (!end) return
    const x = Math.min(drag.startX, end.x)
    const y = Math.min(drag.startY, end.y)
    setRect({ x, y, width: Math.abs(end.x - drag.startX), height: Math.abs(end.y - drag.startY) })
  }

  const finish = (event: ReactPointerEvent<SVGSVGElement>, cancelled: boolean) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    dragRef.current = null
    try { event.currentTarget.releasePointerCapture?.(event.pointerId) } catch { /* best effort */ }
    if (cancelled) {
      setRect(null)
      onCancel?.()
      return
    }
    const end = toNormalized(event.clientX, event.clientY)
    const region = end ? regionFromCorners({ x: drag.startX, y: drag.startY }, end) : null
    if (!region) {
      setRect(null)
      return
    }
    setRect(null)
    onConfirm(region)
  }

  return (
    <svg
      ref={svgRef}
      className="vc-regionPicker"
      viewBox="0 0 1000 1000"
      preserveAspectRatio="none"
      role="application"
      aria-label="在作品上拖出要修改的区域"
      data-vc-region-picker=""
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(event) => finish(event, false)}
      onPointerCancel={(event) => finish(event, true)}
    >
      <rect x="0" y="0" width="1000" height="1000" fill="transparent" />
      {rect ? (
        <rect
          x={rect.x * 1000}
          y={rect.y * 1000}
          width={rect.width * 1000}
          height={rect.height * 1000}
          fill="rgba(0, 126, 115, 0.12)"
          stroke="currentColor"
          strokeWidth="3"
          strokeDasharray="12 8"
          vectorEffect="non-scaling-stroke"
        />
      ) : null}
    </svg>
  )
}
