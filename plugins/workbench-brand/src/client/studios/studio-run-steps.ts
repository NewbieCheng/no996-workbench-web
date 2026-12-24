/**
 * Pure, side-effect-free helpers for in-page run progress.
 *
 * Official DSH session events are summarized into short allow-listed steps for
 * `StudioRunStatusBar`. Only fixed summaries leave this module: user prompts,
 * Skill instructions, system prompts, tool arguments/results and raw assistant
 * text are never copied into a step message. The bridge deduplicates steps by
 * official event seq so repeated wait chunks cannot replay the same step.
 */
export type StudioEventStepSource = 'session/wait' | 'session/events'

export interface StudioEventStepSummary {
  readonly key: string
  readonly seq: number | null
  readonly type: 'tool/call' | 'tool/result' | 'assistant/message'
  readonly message: string
  readonly source: StudioEventStepSource
}

interface Candidate {
  readonly seq: number | null
  readonly order: number
  readonly key: string
  readonly type: StudioEventStepSummary['type']
  readonly message: string
}

const SAFE_TOOL_NAME = /^[A-Za-z0-9_.:-]{1,48}$/

function recordOf(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null
}

function eventOf(record: unknown): Record<string, unknown> | null {
  const wrapper = recordOf(record)
  if (!wrapper) return null
  const inner = recordOf(wrapper.event)
  return inner ?? wrapper
}

function nonEmptyString(value: unknown, maxLength: number): string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= maxLength
    ? value.trim()
    : ''
}

/**
 * Map official session event records to fixed progress summaries. Records may
 * be either `{ event: {...} }` wrappers or bare event objects. Unknown event
 * types (including user/message and skill instructions) produce no summary.
 */
export function summarizeStudioEventSteps(
  records: readonly unknown[],
  source: StudioEventStepSource = 'session/wait',
): StudioEventStepSummary[] {
  if (!Array.isArray(records)) return []
  const candidates: Candidate[] = []
  records.forEach((record, index) => {
    const event = eventOf(record)
    if (!event) return
    const type = event.type
    if (type !== 'tool/call' && type !== 'tool/result' && type !== 'assistant/message') return
    const rawSeq = event.seq
    const seq = typeof rawSeq === 'number' && Number.isFinite(rawSeq) ? rawSeq : null
    const data = recordOf(event.data) ?? {}
    const message = recordOf(data.message) ?? {}
    const callId = nonEmptyString(data.callId, 128) || nonEmptyString(message.toolCallId, 128)

    let summary: string
    if (type === 'tool/call') {
      const name = nonEmptyString(data.name, 64)
      summary = name && SAFE_TOOL_NAME.test(name) ? `正在调用工具：${name}` : '正在调用工具'
    } else if (type === 'tool/result') {
      const failed = data.isError === true || message.isError === true
      summary = failed ? '工具返回错误，正在核对' : '已收到工具结果'
    } else {
      summary = '已收到回复，正在核对'
    }

    const key = seq !== null
      ? `seq:${seq}`
      : callId
        ? `${type}:${callId}`
        : `${source}:${type}:${index}`
    candidates.push({ seq, order: index, key, type, message: summary })
  })

  candidates.sort((a, b) => {
    if (a.seq === null && b.seq === null) return a.order - b.order
    if (a.seq === null) return 1
    if (b.seq === null) return -1
    return a.seq - b.seq || a.order - b.order
  })

  return candidates.map((candidate) => ({
    key: candidate.key,
    seq: candidate.seq,
    type: candidate.type,
    message: candidate.message,
    source,
  }))
}

/** Collapse whitespace and bound a diagnostic message kept in a step. */
export function sanitizeStudioStepText(value: unknown, maxLength = 180): string {
  const raw = value instanceof Error
    ? value.message
    : typeof value === 'string'
      ? value
      : String(value ?? '')
  const singleLine = raw.replace(/\s+/g, ' ').trim()
  const limit = Number.isFinite(maxLength) && maxLength > 8 ? Math.floor(maxLength) : 180
  return singleLine.length > limit ? `${singleLine.slice(0, limit - 1)}…` : singleLine
}
