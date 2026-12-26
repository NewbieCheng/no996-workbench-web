/**
 * Runtime actions for the persona AI field-candidate queue. Pure target rules
 * live in `../candidate.ts`; this hook only coordinates refs, setters, undo
 * snapshots and user notifications. Applying changes the local draft only.
 */
import { useCallback, useMemo, useRef, useState } from 'react'
import { CANDIDATE_STATUS_LABELS } from '../../shared/candidate/model.ts'
import type { StudioCandidateReviewItem } from '../../shared/candidate/review.tsx'
import {
  applyPersonaFieldCandidate,
  personaCandidateNote,
  personaCandidateSource,
  personaFieldCandidateStatus,
  type PersonaFieldCandidate,
} from '../candidate.ts'
import { INTRO_GROUPS } from '../options.ts'
import type { PersonaProfile } from '../types.ts'

type AppliedSource = ReturnType<typeof personaCandidateSource>
type NoticeTone = 'info' | 'success' | 'warning' | 'error' | 'ok'

export interface PersonaCandidateQueueDeps {
  /** Current profile state; a dependency for re-evaluating review statuses. */
  readonly profile: PersonaProfile
  readonly profileRef: { readonly current: PersonaProfile }
  readonly confirmedRef: { readonly current: readonly boolean[] }
  readonly sourceRef: { readonly current: readonly string[] }
  readonly revisionsRef: { current: Map<string, number> }
  readonly rememberBefore: (label: string) => void
  readonly recordAppliedSource: (source: AppliedSource) => void
  readonly setProfile: (next: PersonaProfile) => void
  readonly setConfirmed: (next: readonly boolean[]) => void
  readonly setSource: (next: readonly string[]) => void
  readonly setTab: (next: number) => void
  readonly notify: (message: string, tone?: NoticeTone) => void
}

export function usePersonaCandidateQueue(deps: PersonaCandidateQueueDeps) {
  const {
    profile, profileRef, confirmedRef, sourceRef, revisionsRef,
    rememberBefore, recordAppliedSource, setProfile, setConfirmed, setSource, setTab, notify,
  } = deps
  const [candidates, setCandidates] = useState<readonly PersonaFieldCandidate[]>([])
  const candidatesRef = useRef<readonly PersonaFieldCandidate[]>(candidates)
  candidatesRef.current = candidates
  const seenRef = useRef<Set<string>>(new Set())

  const setCandidatesNow = useCallback((next: readonly PersonaFieldCandidate[]): void => {
    candidatesRef.current = next
    setCandidates(next)
  }, [])

  /** Add unseen receipt candidates; duplicate receipts never enqueue twice. */
  const enqueue = useCallback((fresh: readonly PersonaFieldCandidate[]): number => {
    const unseen = fresh.filter((candidate) => !seenRef.current.has(candidate.id))
    for (const candidate of unseen) seenRef.current.add(candidate.id)
    if (unseen.length > 0) setCandidatesNow([...candidatesRef.current, ...unseen])
    return unseen.length
  }, [setCandidatesNow])

  /** Clear pending candidates when switching drafts; do not touch the draft. */
  const clear = useCallback((): void => {
    seenRef.current.clear()
    setCandidatesNow([])
  }, [setCandidatesNow])

  const applyInternal = useCallback((ids: readonly string[], label: string): number => {
    if (ids.length === 0) return 0
    const wanted = new Set(ids)
    let nextProfile = profileRef.current
    let nextConfirmed = [...confirmedRef.current]
    let nextSource = [...sourceRef.current]
    const nextRevisions = new Map(revisionsRef.current)
    const applied: string[] = []
    let appliedSource: AppliedSource | undefined
    let appliedTab = -1
    for (const candidate of candidatesRef.current) {
      if (!wanted.has(candidate.id)) continue
      const status = personaFieldCandidateStatus(candidate, nextProfile, nextRevisions)
      if (status !== 'ready') continue
      const result = applyPersonaFieldCandidate(candidate, nextProfile)
      if (!result.ok || !result.profile) continue
      nextProfile = result.profile
      if (candidate.index >= 0 && candidate.index < nextConfirmed.length) {
        // Applying an AI value is never a confirmation; the user confirms later.
        nextConfirmed[candidate.index] = false
        nextSource[candidate.index] = candidate.source
      }
      nextRevisions.set(candidate.fieldKey, (nextRevisions.get(candidate.fieldKey) ?? 0) + 1)
      applied.push(candidate.id)
      if (!appliedSource) {
        appliedSource = personaCandidateSource(candidate)
        appliedTab = Math.floor(candidate.index / 4)
      }
    }
    if (applied.length === 0) return 0
    rememberBefore(label)
    if (appliedSource) recordAppliedSource(appliedSource)
    revisionsRef.current = nextRevisions
    setProfile(nextProfile)
    setConfirmed(nextConfirmed)
    setSource(nextSource)
    if (appliedTab >= 0) setTab(Math.min(Math.max(appliedTab, 0), INTRO_GROUPS.length - 1))
    const appliedSet = new Set(applied)
    setCandidatesNow(candidatesRef.current.filter((candidate) => !appliedSet.has(candidate.id)))
    return applied.length
  }, [
    confirmedRef, profileRef, recordAppliedSource, rememberBefore, revisionsRef,
    setCandidatesNow, setConfirmed, setProfile, setSource, setTab, sourceRef,
  ])

  const apply = useCallback((id: string): void => {
    const candidate = candidatesRef.current.find((item) => item.id === id)
    if (!candidate) return
    const count = applyInternal([id], `采用 AI 候选：${candidate.fieldLabel}`)
    if (count > 0) {
      notify(`已采用 AI 候选：只替换「${candidate.fieldLabel}」字段，其他字段未动；可撤销。`, 'ok')
      return
    }
    const status = personaFieldCandidateStatus(candidate, profileRef.current, revisionsRef.current)
    notify(`未采用：${CANDIDATE_STATUS_LABELS[status]}。当前草稿保持不变。`, 'warning')
  }, [applyInternal, notify, profileRef, revisionsRef])

  const applyAll = useCallback((): void => {
    const readyIds = candidatesRef.current
      .filter((candidate) => (
        personaFieldCandidateStatus(candidate, profileRef.current, revisionsRef.current) === 'ready'
      ))
      .map((candidate) => candidate.id)
    const count = applyInternal(readyIds, '采用可应用的 AI 字段候选')
    if (count > 0) {
      notify(`已采用 ${count} 个可应用字段候选；其他候选仍保留待核对，可撤销本次采用。`, 'ok')
    } else {
      notify('没有可直接采用的可应用字段候选；冲突候选可放弃后按当前值继续编辑。', 'warning')
    }
  }, [applyInternal, notify, profileRef, revisionsRef])

  const discard = useCallback((id: string): void => {
    if (!candidatesRef.current.some((candidate) => candidate.id === id)) return
    setCandidatesNow(candidatesRef.current.filter((candidate) => candidate.id !== id))
    notify('已放弃该候选；当前草稿未改变。', 'info')
  }, [notify, setCandidatesNow])

  const discardAll = useCallback((): void => {
    if (candidatesRef.current.length === 0) return
    setCandidatesNow([])
    notify('已放弃全部 AI 候选；当前草稿未改变。', 'info')
  }, [notify, setCandidatesNow])

  const reviewItems = useMemo<StudioCandidateReviewItem[]>(() => (
    candidates.map((candidate) => {
      const status = personaFieldCandidateStatus(candidate, profileRef.current, revisionsRef.current)
      const note = personaCandidateNote(status)
      return {
        id: candidate.id,
        title: '字段补全候选',
        targetLabel: `人设档案 · ${candidate.fieldLabel}`,
        beforeText: candidate.beforeText,
        afterText: candidate.text,
        status,
        ...(note ? { note } : {}),
      }
    })
  ), [candidates, profile, profileRef, revisionsRef])

  return {
    reviewItems,
    enqueue,
    clear,
    apply,
    applyAll,
    discard,
    discardAll,
  }
}
