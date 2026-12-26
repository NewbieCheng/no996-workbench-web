/**
 * Pure WeChat article candidate rules.
 *
 * A generation candidate proposes a title and body; a rewrite candidate is
 * bound to the whole body captured when the request was sent. Edits to fields
 * the candidate does not replace (theme, template, refs, and the title for a
 * rewrite) never invalidate it; edits to its target fields make it a conflict.
 */
import type { StudioContext, StudioExecutionOutcome } from '../../types.ts'
import {
  createCandidateMeta,
  evaluateTargetCandidate,
  studioWorkKey,
  studioWorkKeyString,
  type CandidateMeta,
  type CandidateStatus,
} from '../shared/candidate/model.ts'
import type { StudioCandidateReviewItem } from '../shared/candidate/review.tsx'
import {
  wechatAiSource,
  withWechatContent,
  withWechatTitle,
  type WechatState,
} from './model.ts'

export type WechatCandidateTask = 'generate' | 'rewrite'
export type WechatCandidateAction = 'wechat-article:generate' | 'wechat-article:rewrite'

export interface WechatCandidate {
  readonly id: string
  readonly meta: CandidateMeta
  readonly task: WechatCandidateTask
  readonly actionId: WechatCandidateAction
  /** Proposed title; `rewrite` ignores it and only replaces the body. */
  readonly title: string
  readonly content: string
  /** Target fields captured when the candidate arrived. */
  readonly baseTitle: string
  readonly baseContent: string
  readonly source: ReturnType<typeof wechatAiSource>
}

export interface WechatCandidateRows {
  readonly title: string
  readonly content: string
}

export interface CreateWechatCandidateInput {
  readonly workKey: string
  readonly task: WechatCandidateTask
  readonly outcome: StudioExecutionOutcome
  /** Friendly fallback token when the host returned no receipt/session fact. */
  readonly requestToken: string
  readonly title: string
  readonly content: string
  readonly baseTitle: string
  readonly baseContent: string
  readonly createdAt?: number
}

/** Candidate work key: same page/draft scope as the WeChat draft. */
export function wechatCandidateWorkKey(context: StudioContext | undefined): string {
  return studioWorkKeyString(studioWorkKey(context, 'wechat-article', 'wechat-article:current'))
}

function wechatCandidateRunToken(
  outcome: Pick<StudioExecutionOutcome, 'receiptId' | 'sessionId' | 'turn' | 'seq'>,
  fallback: string,
): string {
  if (outcome.receiptId) return outcome.receiptId
  if (outcome.sessionId) return [outcome.sessionId, outcome.turn ?? '-', outcome.seq ?? '-'].join(':')
  return fallback
}

/**
 * Validate the validated item rows returned for each task. `generate`
 * requires exactly title+body; `rewrite` requires exactly one body.
 */
export function parseWechatCandidateRows(
  task: WechatCandidateTask,
  rows: readonly string[],
): WechatCandidateRows | null {
  if (task === 'rewrite') {
    const content = rows.length === 1 ? (rows[0] ?? '').trim() : ''
    return content ? { title: '', content } : null
  }
  if (rows.length !== 2) return null
  const title = (rows[0] ?? '').trim()
  const content = (rows[1] ?? '').trim()
  return title && content ? { title, content } : null
}

/** Build one traceable candidate; never mutates the draft or writes history. */
export function createWechatCandidate(input: CreateWechatCandidateInput): WechatCandidate {
  const actionId = `wechat-article:${input.task}` as WechatCandidateAction
  const runToken = wechatCandidateRunToken(input.outcome, input.requestToken)
  const rewrite = input.task === 'rewrite'
  const meta = createCandidateMeta({
    workKey: input.workKey,
    actionId,
    runToken,
    index: 0,
    ...(input.outcome.receiptId ? { receiptId: input.outcome.receiptId } : {}),
    ...(input.outcome.sessionId ? { sessionId: input.outcome.sessionId } : {}),
    ...(input.outcome.turn !== undefined ? { turn: input.outcome.turn } : {}),
    ...(input.outcome.seq !== undefined ? { seq: input.outcome.seq } : {}),
    targetId: rewrite ? 'content' : 'article',
    baseText: rewrite ? input.baseContent : `${input.baseTitle}\n\n${input.baseContent}`,
    ...(input.createdAt !== undefined ? { createdAt: input.createdAt } : {}),
  })
  return {
    id: meta.id,
    meta,
    task: input.task,
    actionId,
    title: input.title,
    content: input.content,
    baseTitle: input.baseTitle,
    baseContent: input.baseContent,
    source: wechatAiSource(input.outcome),
  }
}

/** Fields an AI candidate may replace; theme/template/refs are excluded. */
export function wechatDocumentSnapshot(state: WechatState): string {
  return JSON.stringify({ title: state.title, content: state.content, blockIds: state.blockIds })
}

function targetText(candidate: WechatCandidate, state: Pick<WechatState, 'title' | 'content'>): string {
  return candidate.task === 'rewrite'
    ? state.content
    : `${state.title}\n\n${state.content}`
}

function proposedText(candidate: WechatCandidate): string {
  return candidate.task === 'rewrite'
    ? candidate.content
    : `${candidate.title}\n\n${candidate.content}`
}

function baseTargetText(candidate: WechatCandidate): string {
  return candidate.task === 'rewrite'
    ? candidate.baseContent
    : `${candidate.baseTitle}\n\n${candidate.baseContent}`
}

/**
 * Evaluate a candidate against the live draft with the shared status model.
 * A rewrite only watches the body; a generation watches title and body.
 */
export function wechatCandidateStatus(candidate: WechatCandidate, state: WechatState): CandidateStatus {
  const current = targetText(candidate, state)
  if (current === proposedText(candidate)) return 'unchanged'
  return evaluateTargetCandidate({
    exists: true,
    baseText: baseTargetText(candidate),
    currentText: current,
    baseRevision: undefined,
    currentRevision: undefined,
  })
}

/**
 * Apply a candidate only when its current status is ready. Returns the next
 * draft state (never mutates the input) or null when it must not be applied.
 */
export function applyWechatCandidate(candidate: WechatCandidate, state: WechatState): WechatState | null {
  if (!candidate.content.trim()) return null
  if (candidate.task === 'generate' && !candidate.title.trim()) return null
  if (wechatCandidateStatus(candidate, state) !== 'ready') return null
  if (candidate.task === 'rewrite') return withWechatContent(state, candidate.content)
  return withWechatContent(withWechatTitle(state, candidate.title), candidate.content)
}

/** Map a candidate to the shared review item shown by StudioCandidateReview. */
export function wechatCandidateReviewItem(
  candidate: WechatCandidate,
  state: WechatState,
): StudioCandidateReviewItem {
  const rewrite = candidate.task === 'rewrite'
  return {
    id: candidate.id,
    title: rewrite ? '正文改写候选' : '文章生成候选',
    targetLabel: rewrite
      ? '改写整篇正文 · wechat-article:rewrite'
      : '替换标题与正文 · wechat-article:generate',
    beforeText: rewrite
      ? (candidate.baseContent || '（当前没有正文）')
      : `标题：${candidate.baseTitle || '（空）'}\n\n${candidate.baseContent || '（当前没有正文）'}`,
    afterText: rewrite
      ? (candidate.content || '（候选没有正文）')
      : `标题：${candidate.title || '（空）'}\n\n${candidate.content || '（候选没有正文）'}`,
    status: wechatCandidateStatus(candidate, state),
    note: rewrite
      ? '只替换正文内容；标题、主题、版式与其他字段保持原样。应用前原稿不会改变，应用后可撤销一步。'
      : '将替换标题与正文；主题、版式与其他字段保持原样。应用前原稿不会改变，应用后可撤销一步。',
  }
}
