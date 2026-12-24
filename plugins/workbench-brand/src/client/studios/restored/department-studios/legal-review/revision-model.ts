import type { Issue } from './rules.ts'

export type Version = {
  text: string
  undo: string[]
  checked: boolean
  edits: Record<string, string>
}

export const REVISION_EMPTY_MESSAGE = '修订稿不能为空，请改写或补充内容。'
export const REVISION_LIMIT_MESSAGE = '请将稿件控制在 15,000 字以内。'

export function issueKey(issue: Issue): string {
  return `${issue.start}|${issue.sentence}`
}

export function replacementFor(issue: Issue, edits: Record<string, string>): string {
  return edits[issueKey(issue)] ?? issue.suggestion
}

export function applyIssueReplacement(text: string, issue: Issue, value: string): string {
  return text.slice(0, issue.start) + value + text.slice(issue.end)
}

export type BulkCandidate = { hit: Issue; replacement: string }
export type BulkReplacement = { start: number; end: number; sentence: string; value: string }

/** 与旧版一致：沿用当前维度过滤与未采纳改写输入，只选择非空且确有变化的已提供建议。 */
export function selectBulkCandidates(
  allHits: readonly Issue[],
  group: string,
  edits: Record<string, string>,
): BulkCandidate[] {
  const visible = allHits.filter((hit) => !group || hit.hits.some((rule) => rule.group === group))
  return visible
    .filter((hit) => {
      const value = replacementFor(hit, edits).trim()
      return Boolean(hit.suggestion) && Boolean(value) && value !== hit.sentence
    })
    .map((hit) => ({ hit, replacement: replacementFor(hit, edits).trim() }))
}

export function toBulkReplacements(candidates: readonly BulkCandidate[]): BulkReplacement[] {
  return candidates.map(({ hit, replacement }) => ({
    start: hit.start,
    end: hit.end,
    sentence: hit.sentence,
    value: replacement,
  }))
}

export function applyBulkReplacements(text: string, replacements: readonly BulkReplacement[]): string {
  let next = text
  for (const replacement of [...replacements].reverse()) {
    next = next.slice(0, replacement.start) + replacement.value + next.slice(replacement.end)
  }
  return next
}

/**
 * 旧版同句顺序映射：按相同句在 previous 中逐个消费。
 * 保留为手动全文改写与撤销（没有已知替换区间）的回退语义。
 */
export function remapEdits(
  previousHits: readonly Issue[],
  nextHits: readonly Issue[],
  edits: Record<string, string>,
): Record<string, string> {
  const pending: Record<string, string> = {}
  const previous = previousHits.slice()
  for (const hit of nextHits) {
    const index = previous.findIndex((old) => old.sentence === hit.sentence)
    if (index < 0) continue
    const [old] = previous.splice(index, 1)
    if (edits[issueKey(old)] !== undefined) pending[issueKey(hit)] = edits[issueKey(old)]
  }
  return pending
}

export type TextEditRange = { start: number; end: number; value: string }

/** 旧位置经过已知替换区间后的新位置；位于被替换区间内部时返回 null。 */
export function mapOffsetThroughRanges(offset: number, ranges: readonly TextEditRange[]): number | null {
  let delta = 0
  for (const range of [...ranges].sort((a, b) => a.start - b.start)) {
    if (offset < range.start) break
    if (offset >= range.end) {
      delta += range.value.length - (range.end - range.start)
      continue
    }
    return null
  }
  return offset + delta
}

/**
 * 已知替换区间的确定性映射：同句重复时按原位置/区间增量把编辑保留在真正未变的句子上，
 * 不会把第一句的编辑挪给剩下的第二句，也不会丢掉第二句的编辑。
 */
export function remapEditsByRanges(
  previousHits: readonly Issue[],
  nextHits: readonly Issue[],
  edits: Record<string, string>,
  ranges: readonly TextEditRange[],
): Record<string, string> {
  const nextByStart = new Map(nextHits.map((hit) => [hit.start, hit]))
  const pending: Record<string, string> = {}
  for (const old of previousHits) {
    const value = edits[issueKey(old)]
    if (value === undefined) continue
    const mapped = mapOffsetThroughRanges(old.start, ranges)
    if (mapped === null) continue
    const nextHit = nextByStart.get(mapped)
    if (nextHit && nextHit.sentence === old.sentence) pending[issueKey(nextHit)] = value
  }
  return pending
}

export type RevisionResult =
  | { ok: true; changed: boolean; patch?: Partial<Version> }
  | { ok: false; message: string | null }

export function validateRevisionText(nextText: string): string | null {
  if (!nextText.trim()) return REVISION_EMPTY_MESSAGE
  if (nextText.length > 15000) return REVISION_LIMIT_MESSAGE
  return null
}

export function reviseDraft(input: {
  version: Pick<Version, 'text' | 'undo' | 'edits'>
  nextText: string
  history?: string[]
  currentHits: readonly Issue[]
  scan: (text: string) => Issue[]
  ranges?: readonly TextEditRange[]
}): RevisionResult {
  const error = validateRevisionText(input.nextText)
  if (error) return { ok: false, message: error }
  if (input.nextText === input.version.text) return { ok: true, changed: false }
  const nextHits = input.scan(input.nextText)
  const pending = input.ranges
    ? remapEditsByRanges(input.currentHits, nextHits, input.version.edits, input.ranges)
    : remapEdits(input.currentHits, nextHits, input.version.edits)
  return {
    ok: true,
    changed: true,
    patch: {
      text: input.nextText,
      undo: input.history ?? [...input.version.undo, input.version.text],
      edits: pending,
      checked: false,
    },
  }
}

export function undoDraft(input: {
  version: Pick<Version, 'text' | 'undo' | 'edits'>
  currentHits: readonly Issue[]
  scan: (text: string) => Issue[]
}): RevisionResult {
  const last = input.version.undo[input.version.undo.length - 1]
  if (last === undefined) return { ok: false, message: null }
  return reviseDraft({
    version: input.version,
    nextText: last,
    history: input.version.undo.slice(0, -1),
    currentHits: input.currentHits,
    scan: input.scan,
  })
}
