/**
 * Page-local Xiaohongshu candidate runtime.
 *
 * AI results stay in memory as candidates until explicitly applied or
 * discarded. Applying records one shared-undo snapshot, applies the pure
 * candidate rule to the live draft, removes the candidate and persists the
 * version; undoing restores the complete pre-apply draft. Conflicted/stale
 * candidates can be saved as a new version without overwriting the draft.
 */
import { useCallback, useMemo, useRef, useState } from 'react'
import { useStudioUndo } from '../shared/candidate/use-undo.ts'
import type { StudioCandidateReviewItem } from '../shared/candidate/review.tsx'
import {
  applyXhsCandidate,
  buildXhsCandidateReviewItems,
  xhsCandidateStatus,
  type XhsCandidate,
} from './candidate.ts'
import type { XhsExtendedState } from './pages.ts'

export interface UseXhsCandidatesOptions {
  readonly state: XhsExtendedState
  readonly getState: () => XhsExtendedState
  readonly applyState: (next: XhsExtendedState) => void
  readonly persistVersion: (
    next: XhsExtendedState,
    source: XhsCandidate['source'],
    summarySuffix: string,
  ) => Promise<boolean>
  readonly persistDraft: (next: XhsExtendedState) => Promise<boolean>
  readonly saveNewVersion: (
    next: XhsExtendedState,
    source: XhsCandidate['source'],
    summarySuffix: string,
  ) => Promise<boolean>
  readonly isRunning: () => boolean
  readonly setRunOutcome: (status: 'done' | 'error' | 'cancelled', message: string) => void
  readonly notify: (message: string, tone: 'ok' | 'error' | 'info' | 'warning') => void
  readonly onApplied?: (candidate: XhsCandidate, next: XhsExtendedState) => Promise<void> | void
}

function applyMessage(candidate: XhsCandidate): string {
  if (candidate.task === 'generate') return '已采用图文候选：标题、正文、摘要与话题已更新，正在按当前文案重建逐页配图。'
  if (candidate.task === 'rewrite') return '已采用正文改写候选；标题、话题与已有图片保持原样。'
  if (candidate.task === 'outline') return '已采用参考拆解候选；仅参考拆解块更新。'
  return '已采用 AI 输入建议候选；仅输入建议列表更新。'
}

function applyLabel(candidate: XhsCandidate): string {
  if (candidate.task === 'generate') return '采用 AI 图文候选'
  if (candidate.task === 'rewrite') return '采用 AI 正文改写候选'
  if (candidate.task === 'outline') return '采用 AI 参考拆解候选'
  return '采用 AI 输入建议候选'
}

function applySummarySuffix(candidate: XhsCandidate): string {
  if (candidate.task === 'generate') return '官方 AI 生成图文'
  if (candidate.task === 'rewrite') return '智能改写正文'
  if (candidate.task === 'outline') return '参考笔记拆解'
  return 'AI 输入建议'
}

export function useXhsCandidates(options: UseXhsCandidatesOptions) {
  const { state } = options
  const optionRef = useRef(options)
  optionRef.current = options
  const [candidates, setCandidates] = useState<readonly XhsCandidate[]>([])
  const candidatesRef = useRef<readonly XhsCandidate[]>([])
  candidatesRef.current = candidates
  const seenRef = useRef<Set<string>>(new Set())
  const applyingRef = useRef(false)
  const {
    push: pushUndo,
    undo: undoLast,
    clear: clearUndo,
    canUndo,
    nextLabel: undoLabel,
  } = useStudioUndo<XhsExtendedState>()

  const removeCandidates = useCallback((ids: ReadonlySet<string>): void => {
    const next = candidatesRef.current.filter((candidate) => !ids.has(candidate.id))
    candidatesRef.current = next
    setCandidates(next)
  }, [])

  const offer = useCallback((candidate: XhsCandidate): boolean => {
    if (seenRef.current.has(candidate.id)) return false
    seenRef.current.add(candidate.id)
    const next = [...candidatesRef.current, candidate]
    candidatesRef.current = next
    setCandidates(next)
    return true
  }, [])

  const apply = useCallback(async (id?: string): Promise<void> => {
    const pending = id
      ? candidatesRef.current.find((candidate) => candidate.id === id)
      : candidatesRef.current[0]
    if (!pending) return
    if (applyingRef.current) return
    const latest = optionRef.current.getState()
    const status = xhsCandidateStatus(pending, latest)
    if (status !== 'ready') {
      optionRef.current.notify(
        status === 'unchanged'
          ? '当前草稿已与候选一致，无需重复采用。'
          : '候选生成后目标内容已修改；为避免覆盖手改，未采用这份候选，原稿保持不变。',
        'warning',
      )
      return
    }
    if (optionRef.current.isRunning()) {
      optionRef.current.notify('正在执行中，请等待本次执行结束后再采用候选。', 'warning')
      return
    }
    const result = applyXhsCandidate(pending, latest)
    if (!result.ok || !result.state) {
      optionRef.current.notify('候选内容无效，未采用；原稿保持不变。', 'warning')
      return
    }
    applyingRef.current = true
    const next = result.state
    pushUndo(applyLabel(pending), latest)
    removeCandidates(new Set([pending.id]))
    optionRef.current.applyState(next)
    const note = applyMessage(pending)
    try {
      const shouldSaveVersion = pending.task !== 'angles'
      const saved = shouldSaveVersion
        ? await optionRef.current.persistVersion(next, pending.source, applySummarySuffix(pending))
        : await optionRef.current.persistDraft(next)
      const savedNote = shouldSaveVersion
        ? saved
          ? '结果已保存到业务历史。'
          : '结果已应用到当前页，但历史保存失败；请勿刷新，稍后重试保存。'
        : saved
          ? '草稿已保存。'
          : '结果已应用到当前页，但草稿暂存失败；请稍后重试保存。'
      optionRef.current.setRunOutcome(saved ? 'done' : 'error', `${note}${savedNote}`)
      optionRef.current.notify(`${note}${savedNote}`, saved ? 'ok' : 'error')
    } catch {
      const message = `${note}结果已应用到当前页，但保存失败；请勿刷新，稍后重试保存。`
      optionRef.current.setRunOutcome('error', message)
      optionRef.current.notify(message, 'error')
    }
    applyingRef.current = false
    if (pending.task === 'generate') {
      void Promise.resolve(optionRef.current.onApplied?.(pending, next)).catch(() => {
        optionRef.current.notify('图文候选已采用，但逐页配图未能开始；可在预览区按当前文案重试生成。', 'warning')
      })
    }
  }, [pushUndo, removeCandidates])

  const applyAll = useCallback(async (): Promise<void> => {
    if (applyingRef.current) return
    const latest = optionRef.current.getState()
    if (optionRef.current.isRunning()) {
      optionRef.current.notify('正在执行中，请等待本次执行结束后再采用候选。', 'warning')
      return
    }
    const ready = candidatesRef.current.filter((candidate) => xhsCandidateStatus(candidate, latest) === 'ready')
    if (ready.length === 0) {
      optionRef.current.notify('没有可直接采用的可应用候选；冲突候选可另存为新版本或放弃。', 'warning')
      return
    }
    let next = latest
    const applied: XhsCandidate[] = []
    for (const candidate of ready) {
      const result = applyXhsCandidate(candidate, next)
      if (result.ok && result.state) {
        applied.push(candidate)
        next = result.state
      }
    }
    if (applied.length === 0) return
    applyingRef.current = true
    pushUndo(`采用 ${applied.length} 条可应用 AI 候选`, latest)
    removeCandidates(new Set(applied.map((candidate) => candidate.id)))
    optionRef.current.applyState(next)
    const last = applied[applied.length - 1]!
    const shouldSaveVersion = applied.some((candidate) => candidate.task !== 'angles')
    try {
      const saved = shouldSaveVersion
        ? await optionRef.current.persistVersion(next, last.source, '采用可应用 AI 候选')
        : await optionRef.current.persistDraft(next)
      const message = `已采用 ${applied.length} 条可应用 AI 候选；其余候选仍保留待核对，可撤销本次采用。${saved ? '' : '保存失败，请稍后重试保存。'}`
      optionRef.current.setRunOutcome(saved ? 'done' : 'error', message)
      optionRef.current.notify(message, saved ? 'ok' : 'error')
    } catch {
      optionRef.current.setRunOutcome('error', '候选已采用，但保存失败；请勿刷新，稍后重试保存。')
      optionRef.current.notify('候选已采用，但保存失败；请勿刷新，稍后重试保存。', 'error')
    }
    const generated = applied.find((candidate) => candidate.task === 'generate')
    applyingRef.current = false
    if (generated) {
      void Promise.resolve(optionRef.current.onApplied?.(generated, next)).catch(() => {
        optionRef.current.notify('图文候选已采用，但逐页配图未能开始；可在预览区按当前文案重试生成。', 'warning')
      })
    }
  }, [pushUndo, removeCandidates])

  const saveAsNew = useCallback(async (id: string): Promise<void> => {
    const pending = candidatesRef.current.find((candidate) => candidate.id === id)
    if (!pending || applyingRef.current) return
    if (optionRef.current.isRunning()) {
      optionRef.current.notify('正在执行中，请等待本次执行结束后再另存候选。', 'warning')
      return
    }
    const latest = optionRef.current.getState()
    const status = xhsCandidateStatus(pending, latest)
    if (status !== 'conflict' && status !== 'stale') {
      optionRef.current.notify('仅冲突或已失效的候选需要另存为新版本；可直接采用或放弃。', 'warning')
      return
    }
    const result = applyXhsCandidate(pending, latest, { asNew: true })
    if (!result.ok || !result.state) {
      optionRef.current.notify('候选内容无效，未另存；当前草稿保持不变。', 'warning')
      return
    }
    applyingRef.current = true
    try {
      const saved = await optionRef.current.saveNewVersion(result.state, pending.source, '另存 AI 候选为新版本')
      if (!saved) {
        optionRef.current.setRunOutcome('error', '另存 AI 候选失败，当前草稿与候选均保留。')
        optionRef.current.notify('另存 AI 候选失败，当前草稿与候选均保留。', 'error')
        return
      }
      removeCandidates(new Set([pending.id]))
      const message = '已把候选另存为新的历史版本，当前草稿未被覆盖；可在历史中查看或恢复。'
      optionRef.current.setRunOutcome('done', message)
      optionRef.current.notify(message, 'ok')
    } catch {
      optionRef.current.setRunOutcome('error', '另存 AI 候选失败，当前草稿与候选均保留。')
      optionRef.current.notify('另存 AI 候选失败，当前草稿与候选均保留。', 'error')
    } finally {
      applyingRef.current = false
    }
  }, [removeCandidates])

  const discard = useCallback((id: string): void => {
    if (!candidatesRef.current.some((candidate) => candidate.id === id)) return
    removeCandidates(new Set([id]))
    optionRef.current.notify('已放弃该候选，当前草稿保持不变。', 'info')
  }, [removeCandidates])

  const discardAll = useCallback((): void => {
    if (candidatesRef.current.length === 0) return
    candidatesRef.current = []
    setCandidates([])
    optionRef.current.notify('已放弃全部 AI 候选，当前草稿保持不变。', 'info')
  }, [])

  const undo = useCallback((): void => {
    if (applyingRef.current) return
    const label = undoLast((restored) => {
      optionRef.current.applyState(restored)
      void optionRef.current.persistDraft(restored).catch(() => {})
    })
    if (!label) {
      optionRef.current.notify('没有可撤销的操作。', 'info')
      return
    }
    const message = `已撤销：${label}；当前草稿已恢复到操作前状态。`
    optionRef.current.setRunOutcome('done', message)
    optionRef.current.notify(message, 'ok')
  }, [undoLast])

  const reset = useCallback((): void => {
    candidatesRef.current = []
    setCandidates([])
    seenRef.current.clear()
    clearUndo()
  }, [clearUndo])

  const reviewItems = useMemo<readonly StudioCandidateReviewItem[]>(
    () => buildXhsCandidateReviewItems(candidates, state),
    [candidates, state],
  )

  return {
    candidates,
    pending: candidates.length > 0,
    reviewItems,
    offer,
    apply,
    applyAll,
    saveAsNew,
    discard,
    discardAll,
    undo,
    canUndo,
    undoLabel,
    reset,
  }
}
