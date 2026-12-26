/**
 * Page-local candidate runtime for the WeChat article studio.
 *
 * Candidates stay in memory until explicitly applied. Applying records one
 * undo snapshot and delegates persistence to the page; undoing restores that
 * complete pre-apply draft. Review rendering uses the shared candidate UI.
 */
import { useCallback, useMemo, useRef, useState } from 'react'
import type { CandidateStatus } from '../shared/candidate/model.ts'
import { useStudioUndo } from '../shared/candidate/use-undo.ts'
import type { StudioCandidateReviewItem } from '../shared/candidate/review.tsx'
import {
  applyWechatCandidate,
  wechatCandidateReviewItem,
  wechatCandidateStatus,
  type WechatCandidate,
} from './candidate.ts'
import type { WechatState } from './model.ts'

export type WechatCandidateRunOutcome = 'done' | 'error' | 'cancelled'

export interface WechatCandidateRuntimeOptions {
  /** Latest draft, used to evaluate the candidate status for the review item. */
  readonly state: WechatState
  /** Latest draft read synchronously when the user applies/undoes. */
  readonly getState: () => WechatState
  readonly applyState: (next: WechatState) => void
  readonly persist: (
    next: WechatState,
    source: WechatCandidate['source'],
    summarySuffix: string,
  ) => Promise<boolean>
  readonly isRunning: () => boolean
  readonly setRunOutcome: (status: WechatCandidateRunOutcome, message: string) => void
  readonly notify: (message: string, tone: 'ok' | 'error' | 'info' | 'warning') => void
}

export function useWechatCandidate(options: WechatCandidateRuntimeOptions) {
  const { state } = options
  const [candidate, setCandidate] = useState<WechatCandidate | null>(null)
  const candidateRef = useRef<WechatCandidate | null>(null)
  candidateRef.current = candidate
  const [applying, setApplying] = useState(false)
  const applyingRef = useRef(false)
  const optionRef = useRef(options)
  optionRef.current = options
  const {
    push: pushUndo,
    undo: undoLast,
    clear: clearUndo,
    canUndo,
    nextLabel,
  } = useStudioUndo<WechatState>()

  const offer = useCallback((next: WechatCandidate): void => {
    candidateRef.current = next
    setCandidate(next)
    const rewrite = next.task === 'rewrite'
    optionRef.current.setRunOutcome('done', rewrite
      ? '已返回正文改写候选，尚未应用；请在候选区核对后采用或放弃，原稿未被改写。'
      : '已返回文章候选，尚未写入当前稿；请在候选区核对后采用或放弃。')
    optionRef.current.notify(
      rewrite
        ? '已返回正文改写候选，尚未写入原稿；请核对后采用或放弃。'
        : '已返回文章候选，尚未写入当前稿；请核对后采用或放弃。',
      'info',
    )
  }, [])

  const apply = useCallback(async (id?: string): Promise<void> => {
    const pending = candidateRef.current
    if (!pending) return
    if (id && id !== pending.id) {
      optionRef.current.notify('这份候选已变化，请重新核对后再采用。', 'warning')
      return
    }
    if (applyingRef.current) return
    const latest = optionRef.current.getState()
    const status = wechatCandidateStatus(pending, latest)
    if (status !== 'ready') {
      optionRef.current.notify(
        status === 'unchanged'
          ? '当前稿已与候选一致，无需重复采用。'
          : '候选生成后原稿已修改；为避免覆盖手改，未采用这份候选，原稿保持不变。',
        'warning',
      )
      return
    }
    if (optionRef.current.isRunning()) {
      optionRef.current.notify('正在执行中，请等待本次执行结束后再采用候选。', 'warning')
      return
    }
    const next = applyWechatCandidate(pending, latest)
    if (!next) {
      optionRef.current.notify('候选内容无效，未采用；原稿保持不变。', 'warning')
      return
    }
    applyingRef.current = true
    setApplying(true)
    pushUndo('应用 AI 候选', latest)
    candidateRef.current = null
    setCandidate(null)
    optionRef.current.applyState(next)
    const rewrite = pending.task === 'rewrite'
    const note = rewrite
      ? '已采用正文改写候选；标题、主题与版式保持原样。'
      : '已采用文章候选；可继续编辑。'
    optionRef.current.setRunOutcome('done', note)
    try {
      const saved = await optionRef.current.persist(
        next,
        pending.source,
        rewrite ? 'AI 改写正文' : '官方 AI 生成',
      )
      const savedNote = saved
        ? '结果已保存到业务历史。'
        : '结果已应用到当前页，但历史保存失败；请先保留页面，稍后重试保存。'
      optionRef.current.setRunOutcome(saved ? 'done' : 'error', `${note}${savedNote}`)
      optionRef.current.notify(`${note}${savedNote}`, saved ? 'ok' : 'error')
    } catch {
      const message = `${note}结果已应用到当前页，但历史保存失败；请先保留页面，稍后重试保存。`
      optionRef.current.setRunOutcome('error', message)
      optionRef.current.notify(message, 'error')
    } finally {
      applyingRef.current = false
      setApplying(false)
    }
  }, [pushUndo])

  const discard = useCallback((id?: string): void => {
    const pending = candidateRef.current
    if (!pending) return
    if (id && id !== pending.id) return
    candidateRef.current = null
    setCandidate(null)
    optionRef.current.setRunOutcome('cancelled', '未采用本次候选，原稿已保留。')
    optionRef.current.notify('已放弃本次候选，原稿保持不变。', 'info')
  }, [])

  const undo = useCallback((): void => {
    if (applyingRef.current) return
    const label = undoLast((restored) => {
      optionRef.current.applyState(restored)
    })
    if (!label) {
      optionRef.current.notify('没有可撤销的操作。', 'info')
      return
    }
    const message = `已撤销：${label}；当前稿恢复为应用前的状态。`
    optionRef.current.setRunOutcome('done', message)
    optionRef.current.notify(message, 'ok')
  }, [undoLast])

  const reset = useCallback((): void => {
    candidateRef.current = null
    setCandidate(null)
    clearUndo()
  }, [clearUndo])

  const reviewItems = useMemo<readonly StudioCandidateReviewItem[]>(
    () => (candidate ? [wechatCandidateReviewItem(candidate, state)] : []),
    [candidate, state],
  )
  const status = useMemo<CandidateStatus | null>(
    () => (candidate ? wechatCandidateStatus(candidate, state) : null),
    [candidate, state],
  )

  return {
    candidate,
    pending: candidate !== null,
    reviewItems,
    status,
    applying,
    canUndo,
    undoLabel: nextLabel,
    offer,
    apply,
    discard,
    undo,
    reset,
  }
}
