/**
 * Controlled per-segment duration input. Empty falls back to the labelled
 * word-count estimate; the computed timing label is shown beside the input.
 */
import { Input } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import { SCRIPT_SPEECH_RATE_LABEL, segmentTiming } from '../timing.ts'

export interface SegmentDurationFieldProps {
  readonly spoken: string
  readonly durationSec?: number
  readonly ariaLabel: string
  readonly onCommit: (durationSec: number | undefined) => void
}

export function SegmentDurationField({
  spoken,
  durationSec,
  ariaLabel,
  onCommit,
}: SegmentDurationFieldProps) {
  const timing = segmentTiming({ id: 'duration-field', spoken, durationSec })
  return (
    <span
      className="slr-story__tools"
      data-segment-timing={timing.basis}
      onClick={(event) => event.stopPropagation()}
    >
      <span className="slr-story__visualLabel">时长</span>
      <Input
        type="number"
        min={1}
        max={86400}
        step={1}
        inputMode="numeric"
        value={durationSec ?? ''}
        placeholder="秒（可空）"
        aria-label={ariaLabel}
        containerClassName="slr-control"
        inputClassName="slr-input"
        style={{ width: '4.5rem' }}
        title={`留空时按 ${SCRIPT_SPEECH_RATE_LABEL} 估算口播时长`}
        onChange={(event) => {
          const raw = event.target.value.trim()
          if (!raw) {
            onCommit(undefined)
            return
          }
          const parsed = Number(raw)
          if (Number.isFinite(parsed) && parsed > 0) {
            onCommit(Math.min(86400, Math.round(parsed)))
          }
        }}
      />
      <span
        className="slr-timechip"
        title={timing.basis === 'estimated' ? `按 ${SCRIPT_SPEECH_RATE_LABEL} 估算` : undefined}
      >
        {timing.label}
      </span>
    </span>
  )
}
