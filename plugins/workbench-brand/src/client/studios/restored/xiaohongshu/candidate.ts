/**
 * Pure Xiaohongshu AI-candidate rules.
 *
 * Every AI completion is staged as a candidate first. Rewrite candidates bind
 * to the exact body baseline captured when the request was sent; generation
 * candidates bind to the title/body/summary/tags baseline; outline and angles
 * candidates bind to their baseline block/suggestion list + stable IDs. Edits
 * to other fields, pages or ordering do not invalidate a candidate; edits to
 * the bound target produce `conflict`, never a silent overwrite. Applying is
 * explicit; `saveAsNew` writes a separate version without touching the draft.
 */
import type { StudioContext, StudioExecutionOutcome } from '../../types.ts'
import {
  createCandidateMeta,
  studioWorkKey,
  studioWorkKeyString,
  type CandidateMeta,
  type CandidateStatus,
} from '../shared/candidate/model.ts'
import type { StudioCandidateReviewItem } from '../shared/candidate/review.tsx'
import { xhsAiSource } from './model.ts'
import { XHS_TAG_LENGTH_MAX, XHS_TAG_MAX, XHS_TITLE_MAX } from './options.ts'
import {
  buildXhsPages,
  freshXhsItemIds,
  XHS_BREAKDOWN_ID_PREFIX,
  XHS_SUGGESTION_ID_PREFIX,
  type XhsExtendedState,
} from './pages.ts'

export type XhsCandidateTask = 'generate' | 'rewrite' | 'outline' | 'angles'
export type XhsCandidateAction =
  | 'xiaohongshu:generate'
  | 'xiaohongshu:rewrite'
  | 'xiaohongshu:outline'
  | 'xiaohongshu:angles'

export interface XhsNoteFields {
  readonly title: string
  readonly content: string
  readonly summary: string
  readonly tags: readonly string[]
}

interface XhsCandidateBase {
  readonly id: string
  readonly meta: CandidateMeta
  readonly task: XhsCandidateTask
  readonly actionId: XhsCandidateAction
  readonly source: ReturnType<typeof xhsAiSource>
}

export interface XhsGenerateCandidate extends XhsCandidateBase {
  readonly task: 'generate'
  readonly actionId: 'xiaohongshu:generate'
  readonly note: XhsNoteFields
  readonly baseline: XhsNoteFields
}

export interface XhsRewriteCandidate extends XhsCandidateBase {
  readonly task: 'rewrite'
  readonly actionId: 'xiaohongshu:rewrite'
  /** Stable field target id (`field:content`). */
  readonly targetId: string
  readonly targetField: 'content'
  readonly text: string
  readonly baseText: string
}

export interface XhsOutlineCandidate extends XhsCandidateBase {
  readonly task: 'outline'
  readonly actionId: 'xiaohongshu:outline'
  readonly blocks: readonly string[]
  readonly baselineBlocks: readonly string[]
  readonly baselineBlockIds: readonly string[]
}

export interface XhsAnglesCandidate extends XhsCandidateBase {
  readonly task: 'angles'
  readonly actionId: 'xiaohongshu:angles'
  readonly suggestions: readonly string[]
  readonly baselineSuggestions: readonly string[]
  readonly baselineSuggestionIds: readonly string[]
}

export type XhsCandidate =
  | XhsGenerateCandidate
  | XhsRewriteCandidate
  | XhsOutlineCandidate
  | XhsAnglesCandidate

export interface CreateXhsCandidateInput {
  readonly workKey: string
  readonly task: XhsCandidateTask
  readonly outcome: StudioExecutionOutcome
  /** Friendly fallback token when the host returned no receipt/session fact. */
  readonly requestToken: string
  /** Draft snapshot captured when the request was sent (the target baseline). */
  readonly state: XhsExtendedState
  readonly rows: readonly string[]
  readonly createdAt?: number
}

/** Candidate work key: same page/draft scope as the Xiaohongshu draft. */
export function xhsCandidateWorkKey(context: StudioContext | undefined): string {
  return studioWorkKeyString(studioWorkKey(context, 'xiaohongshu', 'xiaohongshu:current'))
}

function candidateRunToken(
  outcome: Pick<StudioExecutionOutcome, 'receiptId' | 'sessionId' | 'turn' | 'seq'>,
  fallback: string,
): string {
  if (outcome.receiptId) return outcome.receiptId
  if (outcome.sessionId) return [outcome.sessionId, outcome.turn ?? '-', outcome.seq ?? '-'].join(':')
  return fallback
}

export function normalizeXhsCandidateTags(raw: readonly string[]): string[] {
  const tags: string[] = []
  for (const item of raw) {
    if (typeof item !== 'string') continue
    const tag = item.trim().replace(/^#+/, '').replace(/\s+/g, '').slice(0, XHS_TAG_LENGTH_MAX)
    if (tag && !tags.includes(tag) && tags.length < XHS_TAG_MAX) tags.push(tag)
  }
  return tags
}

export function pickXhsNoteFields(state: Pick<XhsExtendedState, 'title' | 'content' | 'summary' | 'tags'>): XhsNoteFields {
  return {
    title: state.title,
    content: state.content,
    summary: state.summary,
    tags: [...state.tags],
  }
}

function sameStrings(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((value, index) => value === b[index])
}

function sameNote(a: XhsNoteFields, b: XhsNoteFields): boolean {
  return a.title === b.title
    && a.content === b.content
    && a.summary === b.summary
    && sameStrings(a.tags, b.tags)
}

/** Build one traceable candidate; never mutates the draft or writes history. */
export function createXhsCandidate(input: CreateXhsCandidateInput): XhsCandidate | null {
  const task = input.task
  const actionId = `xiaohongshu:${task}` as XhsCandidateAction
  const rows = input.rows.map((row) => (typeof row === 'string' ? row.trim() : ''))
  if (rows.length === 0 || rows.some((row) => !row)) return null
  const runToken = candidateRunToken(input.outcome, input.requestToken)
  const metaBase = {
    workKey: input.workKey,
    actionId,
    runToken,
    index: 0,
    ...(input.outcome.receiptId ? { receiptId: input.outcome.receiptId } : {}),
    ...(input.outcome.sessionId ? { sessionId: input.outcome.sessionId } : {}),
    ...(input.outcome.turn !== undefined ? { turn: input.outcome.turn } : {}),
    ...(input.outcome.seq !== undefined ? { seq: input.outcome.seq } : {}),
    ...(input.createdAt !== undefined ? { createdAt: input.createdAt } : {}),
  }
  const source = xhsAiSource(input.outcome)
  if (task === 'generate') {
    if (rows.length < 3) return null
    const [rawTitle, rawContent, rawSummary, ...rawTags] = rows
    const title = (rawTitle ?? '').slice(0, XHS_TITLE_MAX)
    const content = (rawContent ?? '').slice(0, 50000)
    const summary = (rawSummary ?? '').slice(0, 400)
    if (!title || !content || !summary) return null
    const baseline = pickXhsNoteFields(input.state)
    const tags = input.state.autoTags ? normalizeXhsCandidateTags(rawTags) : [...input.state.tags]
    const note: XhsNoteFields = { title, content, summary, tags }
    const meta = createCandidateMeta({
      ...metaBase,
      targetId: 'note:title-content-summary-tags',
      baseText: JSON.stringify(baseline),
    })
    return {
      id: meta.id,
      meta,
      task: 'generate',
      actionId: 'xiaohongshu:generate',
      note,
      baseline,
      source,
    }
  }
  if (task === 'rewrite') {
    if (rows.length !== 1) return null
    const text = (rows[0] ?? '').slice(0, 50000)
    if (!text) return null
    const baseText = input.state.content
    const meta = createCandidateMeta({
      ...metaBase,
      targetId: 'field:content',
      baseText,
    })
    return {
      id: meta.id,
      meta,
      task: 'rewrite',
      actionId: 'xiaohongshu:rewrite',
      targetId: 'field:content',
      targetField: 'content',
      text,
      baseText,
      source,
    }
  }
  if (task === 'outline') {
    if (rows.length > 5) return null
    const blocks = rows.map((row) => row.slice(0, 1000))
    const baselineBlocks = [...input.state.breakdownBlocks]
    const baselineBlockIds = [...input.state.breakdownBlockIds]
    const meta = createCandidateMeta({
      ...metaBase,
      targetId: 'breakdown:list',
      baseText: baselineBlocks.join('\n'),
    })
    return {
      id: meta.id,
      meta,
      task: 'outline',
      actionId: 'xiaohongshu:outline',
      blocks,
      baselineBlocks,
      baselineBlockIds,
      source,
    }
  }
  if (rows.length > 3) return null
  const suggestions = rows.map((row) => row.slice(0, 800))
  const baselineSuggestions = [...input.state.suggestions]
  const baselineSuggestionIds = [...input.state.suggestionIds]
  const meta = createCandidateMeta({
    ...metaBase,
    targetId: 'suggestion:list',
    baseText: baselineSuggestions.join('\n'),
  })
  return {
    id: meta.id,
    meta,
    task: 'angles',
    actionId: 'xiaohongshu:angles',
    suggestions,
    baselineSuggestions,
    baselineSuggestionIds,
    source,
  }
}

/** Evaluate a candidate against the live draft with the shared status model. */
export function xhsCandidateStatus(candidate: XhsCandidate, state: XhsExtendedState): CandidateStatus {
  if (candidate.task === 'generate') {
    const current = pickXhsNoteFields(state)
    if (sameNote(current, candidate.note)) return 'unchanged'
    if (!sameNote(current, candidate.baseline)) return 'conflict'
    return 'ready'
  }
  if (candidate.task === 'rewrite') {
    if (state.content !== candidate.baseText) return 'conflict'
    if (state.content === candidate.text) return 'unchanged'
    return 'ready'
  }
  if (candidate.task === 'outline') {
    if (!sameStrings(state.breakdownBlocks, candidate.baselineBlocks)
      || !sameStrings(state.breakdownBlockIds, candidate.baselineBlockIds)) return 'conflict'
    return sameStrings(state.breakdownBlocks, candidate.blocks) ? 'unchanged' : 'ready'
  }
  if (!sameStrings(state.suggestions, candidate.baselineSuggestions)
    || !sameStrings(state.suggestionIds, candidate.baselineSuggestionIds)) return 'conflict'
  return sameStrings(state.suggestions, candidate.suggestions) ? 'unchanged' : 'ready'
}

function formatNote(note: XhsNoteFields): string {
  const parts: string[] = []
  if (note.title.trim()) parts.push(`标题：${note.title.trim()}`)
  if (note.summary.trim()) parts.push(`摘要：${note.summary.trim()}`)
  parts.push(`正文：\n${note.content.trim() || '（空）'}`)
  if (note.tags.length > 0) parts.push(`话题：${note.tags.map((tag) => `#${tag}`).join(' ')}`)
  return parts.join('\n')
}

function candidateTitle(candidate: XhsCandidate): string {
  if (candidate.task === 'generate') return '图文生成候选'
  if (candidate.task === 'rewrite') return '正文改写候选'
  if (candidate.task === 'outline') return '参考拆解候选'
  return 'AI 输入建议候选'
}

function candidateTargetLabel(candidate: XhsCandidate): string {
  if (candidate.task === 'generate') return '目标：标题、正文、摘要与话题（当前草稿）'
  if (candidate.task === 'rewrite') return '目标：正文（field:content）'
  if (candidate.task === 'outline') return '目标：参考拆解块'
  return '目标：AI 输入建议'
}

function candidateNote(candidate: XhsCandidate, status: CandidateStatus): string {
  if (status === 'conflict') {
    return '目标在执行期间被手改；不会直接覆盖当前草稿。可另存为新版本或放弃。'
  }
  if (status === 'stale') {
    return '原目标已不存在或不可用；不会覆盖当前草稿。可另存为新版本或放弃。'
  }
  if (status === 'unchanged') return '与当前草稿内容一致，无需重复采用。'
  if (status === 'duplicate') return '当前草稿已有相同内容。'
  if (candidate.task === 'generate') {
    return '采用后替换标题、正文、摘要与话题并重建逐页配图；采用前草稿不变，可撤销一步。'
  }
  if (candidate.task === 'rewrite') {
    return '只替换正文；标题、话题、逐页图片与其他字段保持原样。采用前草稿不变，可撤销一步。'
  }
  if (candidate.task === 'outline') {
    return '只替换参考拆解块；不改参考原文、主题或其他字段。采用前草稿不变，可撤销一步。'
  }
  return '只替换 AI 输入建议；不改想法框、正文或其他字段。采用前草稿不变，可撤销一步。'
}

/** Map one candidate to the shared StudioCandidateReview item shape. */
export function xhsCandidateReviewItem(
  candidate: XhsCandidate,
  state: XhsExtendedState,
): StudioCandidateReviewItem {
  const status = xhsCandidateStatus(candidate, state)
  let beforeText = ''
  let afterText = ''
  if (candidate.task === 'generate') {
    beforeText = formatNote(candidate.baseline)
    afterText = formatNote(candidate.note)
  } else if (candidate.task === 'rewrite') {
    beforeText = candidate.baseText || '（当前没有正文）'
    afterText = candidate.text || '（候选没有正文）'
  } else if (candidate.task === 'outline') {
    beforeText = candidate.baselineBlocks.join('\n') || '（当前没有拆解块）'
    afterText = candidate.blocks.join('\n') || '（候选没有拆解块）'
  } else {
    beforeText = candidate.baselineSuggestions.join('\n') || '（当前没有输入建议）'
    afterText = candidate.suggestions.join('\n') || '（候选没有输入建议）'
  }
  return {
    id: candidate.id,
    title: candidateTitle(candidate),
    targetLabel: candidateTargetLabel(candidate),
    beforeText,
    afterText,
    status,
    note: candidateNote(candidate, status),
  }
}

export function buildXhsCandidateReviewItems(
  candidates: readonly XhsCandidate[],
  state: XhsExtendedState,
): StudioCandidateReviewItem[] {
  return candidates.map((candidate) => xhsCandidateReviewItem(candidate, state))
}

export type XhsApplyCandidateFailure = 'not-ready' | 'unchanged' | 'duplicate' | 'empty' | 'missing-target'

export interface XhsApplyCandidateResult {
  readonly ok: boolean
  readonly reason?: XhsApplyCandidateFailure
  readonly state?: XhsExtendedState
  readonly status?: CandidateStatus
}

/**
 * Apply a candidate only when its bound target is still ready. `asNew` saves
 * a conflicted/stale candidate to a separate draft copy without touching the
 * current target text.
 */
export function applyXhsCandidate(
  candidate: XhsCandidate,
  state: XhsExtendedState,
  options: { readonly asNew?: boolean } = {},
): XhsApplyCandidateResult {
  const status = xhsCandidateStatus(candidate, state)
  if (options.asNew) {
    if (status !== 'conflict' && status !== 'stale') {
      return { ok: false, reason: status === 'unchanged' ? 'unchanged' : 'not-ready', status }
    }
  } else if (status !== 'ready') {
    return {
      ok: false,
      reason: status === 'unchanged'
        ? 'unchanged'
        : status === 'stale'
          ? 'missing-target'
          : 'not-ready',
      status,
    }
  }
  if (candidate.task === 'generate') {
    if (!candidate.note.title.trim() || !candidate.note.content.trim()) {
      return { ok: false, reason: 'empty', status }
    }
    const next: XhsExtendedState = {
      ...state,
      title: candidate.note.title,
      content: candidate.note.content,
      summary: candidate.note.summary,
      tags: [...candidate.note.tags],
      pages: buildXhsPages(candidate.note.title, candidate.note.content, state.imageCount, state.pages),
    }
    return { ok: true, state: next, status }
  }
  if (candidate.task === 'rewrite') {
    if (!candidate.text.trim()) return { ok: false, reason: 'empty', status }
    return { ok: true, state: { ...state, content: candidate.text }, status }
  }
  if (candidate.task === 'outline') {
    if (candidate.blocks.length === 0) return { ok: false, reason: 'empty', status }
    return {
      ok: true,
      status,
      state: {
        ...state,
        breakdownBlocks: [...candidate.blocks],
        breakdownBlockIds: freshXhsItemIds(
          XHS_BREAKDOWN_ID_PREFIX,
          candidate.blocks.length,
          state.breakdownBlockIds,
        ),
      },
    }
  }
  if (candidate.suggestions.length === 0) return { ok: false, reason: 'empty', status }
  return {
    ok: true,
    status,
    state: {
      ...state,
      suggestions: [...candidate.suggestions],
      suggestionIds: freshXhsItemIds(
        XHS_SUGGESTION_ID_PREFIX,
        candidate.suggestions.length,
        state.suggestionIds,
      ),
    },
  }
}
