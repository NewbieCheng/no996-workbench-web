/**
 * Runtime actions for the Moments AI-candidate queue. Kept outside the page
 * component so the page entry stays under the architecture file-size gate.
 * Pure target rules remain in `candidate.ts`; this module only coordinates
 * refs, setters and user notifications.
 */
import { CANDIDATE_STATUS_LABELS, type CandidateStatus } from '../shared/candidate/model.ts'
import type { StudioCandidateReviewItem } from '../shared/candidate/review.tsx'
import {
  applyMomentCandidate,
  momentCandidateSource,
  momentCandidateStatus,
  momentCandidateTargetLabel,
  type MomentAiCandidate,
} from './candidate.ts'
import type { MomentCandidate } from './options.ts'

type AppliedSource = ReturnType<typeof momentCandidateSource>
type NoticeTone = 'info' | 'success' | 'warning' | 'error' | 'ok'

export interface MomentCandidateActionsDeps {
  readonly candidatesRef: { readonly current: readonly MomentCandidate[] }
  readonly pendingRef: { readonly current: readonly MomentAiCandidate[] }
  readonly revisionsRef: { readonly current: Map<string, number> }
  readonly rememberBefore: (label: string) => void
  readonly recordAppliedSource: (source: AppliedSource) => void
  readonly setCandidatesNow: (items: readonly MomentCandidate[]) => void
  readonly setPendingNow: (items: readonly MomentAiCandidate[]) => void
  /** Called after the undo snapshot is recorded, before the state setters. */
  readonly onApplied?: (
    candidate: MomentAiCandidate,
    result: { readonly appliedId: string; readonly previousBody?: string; readonly asNew: boolean },
  ) => void
  readonly notify: (message: string, tone?: NoticeTone) => void
}

export interface MomentCandidateActions {
  readonly apply: (id: string) => void
  readonly applyAll: () => void
  readonly saveAsNew: (id: string) => void
  readonly discard: (id: string) => void
  readonly discardAll: () => void
}

export function buildMomentCandidateReviewItems(
  pending: readonly MomentAiCandidate[],
  candidates: readonly MomentCandidate[],
  revisions: ReadonlyMap<string, number>,
): StudioCandidateReviewItem[] {
  return pending.map((candidate) => {
    const status = momentCandidateStatus(candidate, candidates, revisions)
    let note = ''
    if (status === 'conflict') note = '目标候选在执行期间被手改；不会直接覆盖，可另存为新条或放弃。'
    else if (status === 'stale') note = '原改写目标已被删除或不可用；可另存为新条，或放弃。'
    else if (status === 'duplicate') note = '当前草稿里已有相同文案，不重复添加。'
    else if (status === 'unchanged') note = '与当前目标内容一致，无需覆盖。'
    return {
      id: candidate.id,
      title: candidate.targetId ? '改写候选' : '新增候选',
      targetLabel: momentCandidateTargetLabel(candidate, candidates),
      ...(candidate.targetId ? { beforeText: candidate.beforeText ?? '' } : {}),
      afterText: candidate.text,
      status,
      ...(note ? { note } : {}),
    }
  })
}

export function createMomentCandidateActions(deps: MomentCandidateActionsDeps): MomentCandidateActions {
  const {
    candidatesRef, pendingRef, revisionsRef,
    rememberBefore, recordAppliedSource, setCandidatesNow, setPendingNow, onApplied, notify,
  } = deps

  const applyInternal = (ids: readonly string[], asNew: boolean, label: string): number => {
    if (ids.length === 0) return 0
    const idSet = new Set(ids)
    let nextCandidates: readonly MomentCandidate[] = candidatesRef.current
    const nextRevisions = new Map(revisionsRef.current)
    const applied: { candidate: MomentAiCandidate; appliedId: string; previousBody?: string }[] = []
    let appliedSource: AppliedSource | undefined
    for (const candidate of pendingRef.current) {
      if (!idSet.has(candidate.id)) continue
      const status: CandidateStatus = momentCandidateStatus(candidate, nextCandidates, nextRevisions)
      if (asNew ? (status !== 'conflict' && status !== 'stale') : status !== 'ready') continue
      const result = applyMomentCandidate(candidate, nextCandidates, { asNew })
      if (!result.ok || !result.candidates) continue
      nextCandidates = result.candidates
      if (result.appliedId) {
        nextRevisions.set(result.appliedId, (nextRevisions.get(result.appliedId) ?? 0) + 1)
      }
      applied.push({
        candidate,
        appliedId: result.appliedId ?? '',
        ...(result.previousBody !== undefined ? { previousBody: result.previousBody } : {}),
      })
      if (!appliedSource) appliedSource = momentCandidateSource(candidate)
    }
    if (applied.length === 0) return 0
    rememberBefore(label)
    if (appliedSource) recordAppliedSource(appliedSource)
    for (const entry of applied) {
      onApplied?.(entry.candidate, {
        appliedId: entry.appliedId,
        ...(entry.previousBody !== undefined ? { previousBody: entry.previousBody } : {}),
        asNew,
      })
    }
    revisionsRef.current.clear()
    for (const [id, revision] of nextRevisions) revisionsRef.current.set(id, revision)
    setCandidatesNow(nextCandidates)
    const appliedSet = new Set(applied.map((entry) => entry.candidate.id))
    setPendingNow(pendingRef.current.filter((candidate) => !appliedSet.has(candidate.id)))
    return applied.length
  }

  const apply = (id: string): void => {
    const candidate = pendingRef.current.find((item) => item.id === id)
    if (!candidate) return
    const label = candidate.targetId ? '采用 AI 改写候选' : '采用 AI 新增候选'
    const count = applyInternal([id], false, label)
    if (count > 0) {
      notify(candidate.targetId
        ? '已采用改写：只替换所选候选，其他候选未动；可撤销。'
        : '已采用新增候选并追加到草稿；可撤销。', 'ok')
      return
    }
    const status = momentCandidateStatus(candidate, candidatesRef.current, revisionsRef.current)
    notify(`未采用：${CANDIDATE_STATUS_LABELS[status]}。当前草稿保持不变。`, 'warning')
  }

  const applyAll = (): void => {
    const readyIds = pendingRef.current
      .filter((candidate) => momentCandidateStatus(candidate, candidatesRef.current, revisionsRef.current) === 'ready')
      .map((candidate) => candidate.id)
    const count = applyInternal(readyIds, false, '采用可应用 AI 候选')
    if (count > 0) {
      notify(`已采用 ${count} 条可应用候选；其余候选仍保留待核对，可撤销本次采用。`, 'ok')
    } else {
      notify('没有可直接采用的可应用候选；冲突候选可另存为新条或放弃。', 'warning')
    }
  }

  const saveAsNew = (id: string): void => {
    const candidate = pendingRef.current.find((item) => item.id === id)
    if (!candidate) return
    const count = applyInternal([id], true, '另存 AI 候选为新条')
    if (count > 0) {
      notify('目标已变化：已把候选另存为新条，原目标未被覆盖；可撤销。', 'ok')
    } else {
      notify('未另存：候选为空或当前草稿已有相同文案。', 'warning')
    }
  }

  const discard = (id: string): void => {
    if (!pendingRef.current.some((candidate) => candidate.id === id)) return
    setPendingNow(pendingRef.current.filter((candidate) => candidate.id !== id))
    notify('已放弃该候选；当前草稿未改变。', 'info')
  }

  const discardAll = (): void => {
    if (pendingRef.current.length === 0) return
    setPendingNow([])
    notify('已放弃全部 AI 候选；当前草稿未改变。', 'info')
  }

  return { apply, applyAll, saveAsNew, discard, discardAll }
}
