/**
 * Runtime actions for the title AI-candidate queue. Kept outside the page
 * component so the page entry stays under the architecture file-size gate.
 * Pure target rules remain in `candidate.ts`; this module only coordinates
 * refs, setters and user notifications.
 */
import { CANDIDATE_STATUS_LABELS, type CandidateStatus } from '../shared/candidate/model.ts'
import type { StudioCandidateReviewItem } from '../shared/candidate/review.tsx'
import {
  applyTitleCandidate,
  titleCandidateSource,
  titleCandidateStatus,
  titleCandidateTargetLabel,
  type TitleCandidate,
} from './candidate.ts'
import type { ManualTitleItem } from './options.ts'

type AppliedSource = ReturnType<typeof titleCandidateSource>
type HandoffState = 'idle' | 'sending' | 'done' | 'error'
type NoticeTone = 'info' | 'success' | 'warning' | 'error' | 'ok'

export interface TitleCandidateActionsDeps {
  readonly itemsRef: { readonly current: readonly ManualTitleItem[] }
  readonly selectedIdRef: { readonly current: string | null }
  readonly candidatesRef: { readonly current: readonly TitleCandidate[] }
  readonly itemRevisionsRef: { readonly current: Map<string, number> }
  readonly rememberBefore: (label: string) => void
  readonly recordAppliedSource: (source: AppliedSource) => void
  readonly setItemsNow: (items: readonly ManualTitleItem[]) => void
  readonly setSelectedNow: (id: string | null) => void
  readonly setCandidatesNow: (next: readonly TitleCandidate[]) => void
  readonly setEditingId: (value: string | null) => void
  readonly setEditingText: (value: string) => void
  readonly setHandoffState: (value: HandoffState) => void
  readonly notify: (message: string, tone?: NoticeTone) => void
  readonly maxLength: number
}

export interface TitleCandidateActions {
  readonly apply: (id: string) => void
  readonly applyAll: () => void
  readonly saveAsNew: (id: string) => void
  readonly discard: (id: string) => void
  readonly discardAll: () => void
}

export function buildTitleCandidateReviewItems(
  candidates: readonly TitleCandidate[],
  items: readonly ManualTitleItem[],
  revisions: ReadonlyMap<string, number>,
): StudioCandidateReviewItem[] {
  return candidates.map((candidate) => {
    const status = titleCandidateStatus(candidate, items, revisions)
    let note = ''
    if (status === 'conflict') note = '目标标题在执行期间被手改；不会直接覆盖，可另存为新条或放弃。'
    else if (status === 'stale') note = '原改写目标已被删除或不可用；可另存为新条，或放弃。'
    else if (status === 'duplicate') note = '当前草稿里已有相同标题，不重复添加。'
    else if (status === 'unchanged') note = '与当前目标内容一致，无需覆盖。'
    return {
      id: candidate.id,
      title: candidate.actionId === 'titles:rewrite' ? '改写候选' : '新增候选',
      targetLabel: titleCandidateTargetLabel(candidate, items),
      ...(candidate.targetId ? { beforeText: candidate.beforeText ?? '' } : {}),
      afterText: candidate.text,
      status,
      ...(note ? { note } : {}),
    }
  })
}

export function createTitleCandidateActions(deps: TitleCandidateActionsDeps): TitleCandidateActions {
  const {
    itemsRef, selectedIdRef, candidatesRef, itemRevisionsRef,
    rememberBefore, recordAppliedSource, setItemsNow, setSelectedNow, setCandidatesNow,
    setEditingId, setEditingText, setHandoffState, notify, maxLength,
  } = deps

  const applyInternal = (ids: readonly string[], asNew: boolean, label: string): number => {
    if (ids.length === 0) return 0
    const idSet = new Set(ids)
    let nextItems: readonly ManualTitleItem[] = itemsRef.current
    let nextSelected = selectedIdRef.current
    const nextRevisions = new Map(itemRevisionsRef.current)
    const applied: string[] = []
    let appliedSource: AppliedSource | undefined
    for (const candidate of candidatesRef.current) {
      if (!idSet.has(candidate.id)) continue
      const status: CandidateStatus = titleCandidateStatus(candidate, nextItems, nextRevisions)
      if (asNew ? (status !== 'conflict' && status !== 'stale') : status !== 'ready') continue
      const result = applyTitleCandidate(candidate, nextItems, maxLength, { asNew })
      if (!result.ok || !result.items) continue
      nextItems = result.items
      if (result.appliedId) {
        nextRevisions.set(result.appliedId, (nextRevisions.get(result.appliedId) ?? 0) + 1)
      }
      if (result.selectedId) nextSelected = result.selectedId
      applied.push(candidate.id)
      if (!appliedSource) appliedSource = titleCandidateSource(candidate)
    }
    if (applied.length === 0) return 0
    rememberBefore(label)
    if (appliedSource) recordAppliedSource(appliedSource)
    itemRevisionsRef.current.clear()
    for (const [id, revision] of nextRevisions) itemRevisionsRef.current.set(id, revision)
    setItemsNow(nextItems)
    setSelectedNow(nextSelected)
    const appliedSet = new Set(applied)
    setCandidatesNow(candidatesRef.current.filter((candidate) => !appliedSet.has(candidate.id)))
    setEditingId(null)
    setEditingText('')
    setHandoffState('idle')
    return applied.length
  }

  const apply = (id: string): void => {
    const candidate = candidatesRef.current.find((item) => item.id === id)
    if (!candidate) return
    const label = candidate.actionId === 'titles:rewrite' ? '采用 AI 改写候选' : '采用 AI 新增候选'
    const count = applyInternal([id], false, label)
    if (count > 0) {
      notify(candidate.actionId === 'titles:rewrite'
        ? '已采用改写：只替换所选标题，其他标题未动；可撤销。'
        : '已采用新增标题并追加到草稿；可撤销。', 'ok')
      return
    }
    const status = titleCandidateStatus(candidate, itemsRef.current, itemRevisionsRef.current)
    notify(`未采用：${CANDIDATE_STATUS_LABELS[status]}。当前草稿保持不变。`, 'warning')
  }

  const applyAll = (): void => {
    const readyIds = candidatesRef.current
      .filter((candidate) => titleCandidateStatus(candidate, itemsRef.current, itemRevisionsRef.current) === 'ready')
      .map((candidate) => candidate.id)
    const count = applyInternal(readyIds, false, '采用可应用 AI 候选')
    if (count > 0) {
      notify(`已采用 ${count} 条可应用候选；其余候选仍保留待核对，可撤销本次采用。`, 'ok')
    } else {
      notify('没有可直接采用的可应用候选；冲突候选可另存为新条或放弃。', 'warning')
    }
  }

  const saveAsNew = (id: string): void => {
    const candidate = candidatesRef.current.find((item) => item.id === id)
    if (!candidate) return
    const count = applyInternal([id], true, '另存 AI 候选为新条')
    if (count > 0) {
      notify('目标已变化：已把候选另存为新条，原目标未被覆盖；可撤销。', 'ok')
    } else {
      notify('未另存：候选为空或当前草稿已有相同标题。', 'warning')
    }
  }

  const discard = (id: string): void => {
    if (!candidatesRef.current.some((candidate) => candidate.id === id)) return
    setCandidatesNow(candidatesRef.current.filter((candidate) => candidate.id !== id))
    notify('已放弃该候选；当前草稿未改变。', 'info')
  }

  const discardAll = (): void => {
    if (candidatesRef.current.length === 0) return
    setCandidatesNow([])
    notify('已放弃全部 AI 候选；当前草稿未改变。', 'info')
  }

  return { apply, applyAll, saveAsNew, discard, discardAll }
}
