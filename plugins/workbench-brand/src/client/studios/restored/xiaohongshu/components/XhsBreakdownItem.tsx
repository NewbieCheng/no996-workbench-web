/**
 * One read-only reference breakdown block with optional local「指哪改」.
 * Keeps the exact caption paragraph markup when no host handler is present.
 */
import { useRef } from 'react'
import { useXhsDomTextTarget } from '../hooks/useXhsDomTextTarget.ts'
import { xhsTextTargetFieldLabel, type XhsTextTargetHandler } from '../text-target-draft.ts'
import { XhsTextTargetAction } from './XhsTextTargetAction.tsx'

export function XhsBreakdownItem({
  block,
  index,
  itemId,
  disabled,
  onTarget,
}: {
  readonly block: string
  readonly index: number
  readonly itemId?: string
  readonly disabled: boolean
  readonly onTarget?: XhsTextTargetHandler
}) {
  const textRef = useRef<HTMLParagraphElement | null>(null)
  const target = useXhsDomTextTarget({
    field: 'breakdown',
    value: block,
    itemId,
    itemIndex: index,
    rootRef: textRef,
    disabled,
    onTarget,
  })
  if (!onTarget) return <p>{block}</p>
  return (
    <div className="xhs-breakdownTargetItem" data-xhs-breakdown-item={index}>
      <p ref={textRef}>{block}</p>
      <XhsTextTargetAction
        compact
        field="breakdown"
        index={index}
        label={xhsTextTargetFieldLabel('breakdown', index)}
        disabled={disabled || !block.trim()}
        targeting={target.targeting}
        note={target.note}
        onMouseDown={target.rememberSelection}
        onClick={() => void target.handleTarget()}
      />
    </div>
  )
}
