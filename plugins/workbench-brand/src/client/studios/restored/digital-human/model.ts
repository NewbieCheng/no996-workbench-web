/**
 * 数字人台词的配置、归一化与分段纯逻辑。
 *
 * 不依赖 React、DOM 或宿主，页面只负责编辑与持久化交互。
 */
export const SCRIPT_MAX = 350
export const RAIL_PREVIEW_CHARS = 32
export const SEGMENT_MAX_COUNT = 100

export type DubSourceMode = 'ai' | 'import'

export interface SegmentDraft {
  readonly id: string
  readonly text: string
}

export interface DigitalHumanDraft {
  readonly segments: readonly SegmentDraft[]
  readonly activeSegmentId: string
  readonly dubMode: DubSourceMode
  readonly portraitAuthorized: boolean
}

export function previewSegmentText(text: string, maxChars = RAIL_PREVIEW_CHARS): string {
  const flat = text.trim().replace(/\s+/g, ' ')
  if (!flat) return ''
  const chars = Array.from(flat)
  if (chars.length <= maxChars) return flat
  return `${chars.slice(0, maxChars).join('')}…`
}

export function normalizeDigitalHumanDraft(raw: unknown): DigitalHumanDraft {
  const value = raw && typeof raw === 'object' ? (raw as Partial<DigitalHumanDraft>) : {}
  const rawSegments = Array.isArray(value.segments) ? value.segments : []
  const seen = new Set<string>()
  const segments: SegmentDraft[] = []
  for (const item of rawSegments.slice(0, SEGMENT_MAX_COUNT)) {
    if (!item || typeof item !== 'object') continue
    const record = item as Partial<SegmentDraft>
    const id = typeof record.id === 'string' && record.id.trim() ? record.id.trim().slice(0, 120) : ''
    if (!id || seen.has(id)) continue
    seen.add(id)
    segments.push({ id, text: typeof record.text === 'string' ? record.text.slice(0, SCRIPT_MAX) : '' })
  }
  if (segments.length === 0) segments.push({ id: 'seg-1', text: '' })
  const activeSegmentId =
    typeof value.activeSegmentId === 'string' && segments.some((segment) => segment.id === value.activeSegmentId)
      ? value.activeSegmentId
      : segments[0]!.id
  return {
    segments,
    activeSegmentId,
    dubMode: value.dubMode === 'import' ? 'import' : 'ai',
    portraitAuthorized: Boolean(value.portraitAuthorized),
  }
}

export function digitalHumanTitleOf(data: DigitalHumanDraft): string {
  const first = data.segments
    .map((segment) => segment.text.trim().replace(/\s+/g, ' '))
    .find(Boolean)
  return first ? first.slice(0, 30) : '数字人台词草稿'
}

export function digitalHumanSummaryOf(data: DigitalHumanDraft): string {
  return `${data.segments.length} 段台词 · ${data.dubMode === 'ai' ? '自己配音' : '导入配音'}`
}

export function splitScriptIntoSegments(text: string): string[] {
  const cleaned = text.replace(/\r\n/g, '\n').trim()
  if (!cleaned) return []
  const blocks = cleaned
    .split(/\n\s*\n+/)
    .map((block) => block.trim())
    .filter(Boolean)
  const result: string[] = []
  for (const block of blocks) {
    if (block.length <= SCRIPT_MAX) {
      result.push(block)
      continue
    }
    const pieces = block
      .split(/(?<=[。！？!?；;])|\n+/)
      .map((piece) => piece.trim())
      .filter(Boolean)
    let buffer = ''
    for (const piece of pieces) {
      if (piece.length > SCRIPT_MAX) {
        if (buffer) {
          result.push(buffer)
          buffer = ''
        }
        for (let index = 0; index < piece.length; index += SCRIPT_MAX) {
          result.push(piece.slice(index, index + SCRIPT_MAX))
        }
        continue
      }
      if (buffer && buffer.length + piece.length > SCRIPT_MAX) {
        result.push(buffer)
        buffer = piece
      } else {
        buffer = buffer ? `${buffer}${piece}` : piece
      }
    }
    if (buffer) result.push(buffer)
  }
  return result.filter(Boolean).slice(0, SEGMENT_MAX_COUNT)
}
