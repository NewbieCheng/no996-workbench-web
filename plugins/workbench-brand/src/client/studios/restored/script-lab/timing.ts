/**
 * Honest per-segment timing for video and live scripts.
 *
 * A user-entered duration in seconds always wins. Without it, non-empty
 * spoken copy is estimated from the same 25 字/6 秒 speaking-rate convention
 * the form already uses for target length, and the estimate is labelled.
 * Missing fields stay「待填写」and never count as zero or invented seconds.
 * No React, DOM or storage access.
 */
import type { RestoredLiveSegment, RestoredVideoSegment } from './types.ts'

export const SCRIPT_SPEECH_CHARS_PER_SECOND = 25 / 6
export const SCRIPT_SPEECH_RATE_LABEL = '25 字/6 秒'

export type SegmentTimingBasis = 'explicit' | 'estimated' | 'missing'

export interface SegmentTiming {
  readonly id: string
  readonly basis: SegmentTimingBasis
  readonly seconds: number | null
  readonly chars: number
  readonly label: string
  readonly estimated: boolean
}

export interface ScriptDurationSummary {
  readonly items: readonly SegmentTiming[]
  readonly knownSeconds: number
  readonly totalSeconds: number | null
  readonly explicitCount: number
  readonly estimatedCount: number
  readonly missingCount: number
  readonly totalLabel: string
  readonly basisNote: string
}

type DurationFields = { readonly id: string; readonly spoken: string; readonly durationSec?: number }
type ScriptSegment = RestoredVideoSegment | RestoredLiveSegment

export function spokenCharCount(text: string): number {
  return Array.from(text.replace(/\s+/g, '')).length
}

export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.round(seconds))
  if (total < 60) return `${total} 秒`
  const minutes = Math.floor(total / 60)
  const rest = total % 60
  return rest ? `${minutes} 分 ${rest} 秒` : `${minutes} 分钟`
}

export function segmentTiming(segment: DurationFields): SegmentTiming {
  const explicit = Number(segment.durationSec)
  if (Number.isFinite(explicit) && explicit > 0) {
    const seconds = Math.round(explicit)
    return {
      id: segment.id,
      basis: 'explicit',
      seconds,
      chars: spokenCharCount(segment.spoken),
      label: `填写时长 ${formatDuration(seconds)}`,
      estimated: false,
    }
  }
  const chars = spokenCharCount(segment.spoken)
  if (chars === 0) {
    return {
      id: segment.id,
      basis: 'missing',
      seconds: null,
      chars: 0,
      label: '待填写',
      estimated: false,
    }
  }
  const seconds = chars / SCRIPT_SPEECH_CHARS_PER_SECOND
  return {
    id: segment.id,
    basis: 'estimated',
    seconds,
    chars,
    label: `按 ${SCRIPT_SPEECH_RATE_LABEL}估算，约 ${formatDuration(seconds)}`,
    estimated: true,
  }
}

export function summarizeScriptDurations(segments: readonly ScriptSegment[]): ScriptDurationSummary {
  const items = segments.map(segmentTiming)
  const knownSeconds = items.reduce((sum, item) => sum + (item.seconds ?? 0), 0)
  const explicitCount = items.filter((item) => item.basis === 'explicit').length
  const estimatedCount = items.filter((item) => item.basis === 'estimated').length
  const missingCount = items.filter((item) => item.basis === 'missing').length
  const allMissing = items.length > 0 && missingCount === items.length
  const complete = items.length > 0 && missingCount === 0

  let totalLabel: string
  if (items.length === 0 || allMissing) {
    totalLabel = '待填写'
  } else {
    const head = complete
      ? `${estimatedCount > 0 ? '合计约' : '合计'} ${formatDuration(knownSeconds)}`
      : `已知${estimatedCount > 0 ? '约' : ''} ${formatDuration(knownSeconds)}`
    const parts = [head]
    if (estimatedCount > 0) parts.push(`（${estimatedCount} 段按 ${SCRIPT_SPEECH_RATE_LABEL}估算）`)
    if (missingCount > 0) parts.push(`，另有 ${missingCount} 段待填写`)
    totalLabel = parts.join('')
  }

  let basisNote: string
  if (items.length === 0) {
    basisNote = '尚未添加分段，无法计算时长'
  } else if (allMissing) {
    basisNote = '未填写分段时长，也没有可估算的口播正文'
  } else if (missingCount > 0) {
    basisNote = `缺失分段的时长不计入合计；已填时长按填写秒数计，已填口播按 ${SCRIPT_SPEECH_RATE_LABEL}估算`
  } else if (estimatedCount > 0) {
    basisNote = `含 ${estimatedCount} 段按 ${SCRIPT_SPEECH_RATE_LABEL}估算，其余按填写秒数计`
  } else {
    basisNote = '按每段填写的时长秒数合计'
  }

  return {
    items,
    knownSeconds,
    totalSeconds: complete ? knownSeconds : null,
    explicitCount,
    estimatedCount,
    missingCount,
    totalLabel,
    basisNote,
  }
}

export function segmentTimingOf(segment: ScriptSegment): SegmentTiming {
  return segmentTiming(segment)
}
