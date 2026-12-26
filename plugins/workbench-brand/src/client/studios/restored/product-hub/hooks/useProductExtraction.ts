/**
 * 自由输入产品资料的字段识别：发起、取消、过期/切换竞态保护、候选编辑
 * 与用户显式确认后的草稿写入。识别返回只生成候选，不直接改草稿。
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { notify } from '../../shared/restored.tsx'
import { submitStudioAction } from '../../../studio-action.ts'
import type {
  StudioExecutionInput,
  StudioPageProps,
  StudioReference,
} from '../../../types.ts'
import { MAX_SELLING_POINTS } from '../../../pages/foundation-model.ts'
import type { StudioHistoryEntry } from '../../shared/history.tsx'
import type { StudioHistoryController } from '../../shared/history.tsx'
import {
  PRODUCT_INTAKE_LIMIT,
  historySummaryOf,
  historyTitleOf,
  normalizeProductForm,
  normalizeProductIntake,
  outcomeIssueOf,
} from '../model.ts'
import {
  applyExtractionSelection,
  EXTRACTION_FIELD_LABELS,
  EXTRACTION_VALUE_LIMITS,
  parseExtractionItems,
} from '../extraction.ts'
import type {
  ExtractionBatch,
  ExtractState,
  ProductHubForm,
} from '../types.ts'
import type { RunPhase } from '../view-model.ts'

export function useProductExtraction(args: {
  readonly context: StudioPageProps['context']
  readonly actions: StudioPageProps['actions']
  readonly runState: RunPhase
  readonly setRunState: (state: RunPhase) => void
  readonly formRef: { current: ProductHubForm }
  readonly updateForm: (updater: (prev: ProductHubForm) => ProductHubForm) => void
  readonly persistSnapshot: (json: string, data: ProductHubForm, source?: StudioHistoryEntry<ProductHubForm>['source']) => Promise<boolean>
  readonly historyRef: { readonly current: Pick<StudioHistoryController<ProductHubForm>, 'save'> }
  readonly currentKey: string
  readonly currentKeyRef: { current: string }
  readonly selectedProductRef: StudioReference | null
  readonly stateSourceId: string
  readonly missingReferenceIds?: readonly string[]
  readonly setNotice: (message: string) => void
}) {
  const {
    context, actions, runState, setRunState, formRef, updateForm, persistSnapshot, historyRef,
    currentKey, currentKeyRef, selectedProductRef, stateSourceId, missingReferenceIds, setNotice,
  } = args
  const [extractState, setExtractState] = useState<ExtractState>('idle')
  const [extractMessage, setExtractMessage] = useState('')
  const [extractBatch, setExtractBatch] = useState<ExtractionBatch | null>(null)
  const extractAbortRef = useRef<AbortController | null>(null)
  const extractSeqRef = useRef(0)
  const adapterStatus = context?.execution?.status() ?? null
  const aiReason = adapterStatus?.reason || '当前宿主未提供可用的 AI 执行入口；可先手写内容或仅带到 AI 对话。'

  useEffect(() => () => {
    extractAbortRef.current?.abort()
  }, [])

  const resetExtraction = useCallback(() => {
    extractSeqRef.current += 1
    if (extractAbortRef.current) {
      extractAbortRef.current.abort()
      extractAbortRef.current = null
    }
    setExtractBatch(null)
    setExtractState('idle')
    setExtractMessage('')
  }, [])

  const updateIntake = useCallback((text: string): void => {
    const nextText = text.slice(0, PRODUCT_INTAKE_LIMIT)
    if (extractAbortRef.current) {
      extractSeqRef.current += 1
      extractAbortRef.current.abort()
      extractAbortRef.current = null
      setExtractState('cancelled')
      setExtractMessage('原始资料已修改，本次识别已取消；候选已丢弃，草稿未改变。')
    } else if (extractBatch) {
      setExtractState('idle')
      setExtractMessage('原始资料已修改，旧候选已作废；请重新识别。')
    }
    setExtractBatch(null)
    updateForm((prev) => {
      const intake = normalizeProductIntake({
        text: nextText,
        updatedAt: Date.now(),
        ...(prev.intake?.lastAccepted ? { lastAccepted: prev.intake.lastAccepted } : {}),
      })
      if (intake) return { ...prev, intake }
      const { intake: _dropped, ...rest } = prev
      return rest
    })
  }, [updateForm, extractBatch])

  const runProductExtraction = async (): Promise<void> => {
    if (runState === 'running' || extractState === 'running') return
    if (missingReferenceIds && missingReferenceIds.length > 0) {
      const message = `草稿引用了 ${missingReferenceIds.length} 项当前空间不可用的资料（${missingReferenceIds.join('、')}）；请先移除或重新选择后再识别，原始输入与草稿保持不变。`
      setNotice(message)
      notify(actions, message, 'warning')
      return
    }
    const adapter = context?.execution
    if (!adapter || adapter.status().state !== 'ready') {
      const message = adapter?.status().reason || aiReason
      setNotice(message)
      notify(actions, message, 'warning')
      return
    }
    const baseForm = normalizeProductForm(formRef.current)
    const sourceText = (baseForm.intake?.text ?? '').trim()
    if (!sourceText) {
      const message = '请先在「自由输入产品资料」中粘贴或输入产品资料，再点识别。'
      setNotice(message)
      notify(actions, message, 'warning')
      return
    }
    const controller = new AbortController()
    extractAbortRef.current = controller
    extractSeqRef.current += 1
    const seq = extractSeqRef.current
    const requestId = `product-extract-${Date.now()}-${seq}`
    const keyAtStart = currentKey
    const platform = context?.prefill?.platform ?? '通用'
    const input: StudioExecutionInput = {
      pageId: 'product-hub',
      actionId: 'product-hub:extract',
      methodId: 'product-hub',
      mode: 'generate',
      form: {
        topic: baseForm.name.trim() || '产品资料识别',
        productRefId: selectedProductRef?.id ?? stateSourceId ?? '',
        productText: sourceText,
        personaRefId: '',
        personaText: '',
        goal: '识别产品信息',
        platform,
        params: {},
      },
      product: selectedProductRef ?? null,
      persona: null,
      goal: 'extract',
      goalLabel: '识别产品信息',
      platform,
      params: {},
      projectId: context?.projectId ?? null,
      spaceId: context?.spaceId ?? null,
    }
    setExtractBatch(null)
    setExtractState('running')
    setExtractMessage('正在通过当前空间官方会话识别产品字段（仅生成候选，不写入草稿）…')
    setNotice('')
    try {
      const outcome = await submitStudioAction(adapter, input, {
        signal: controller.signal,
        timeoutMs: context?.executionTimeoutMs ?? 120_000,
      })
      if (extractSeqRef.current !== seq) return
      if (controller.signal.aborted) {
        setExtractState('cancelled')
        setExtractMessage('已取消本次识别；原始输入与草稿未改变。')
        return
      }
      const issue = outcomeIssueOf(outcome, '产品信息识别')
      if (issue) {
        setExtractState(issue.state)
        setExtractMessage(issue.message)
        if (issue.tone === 'error') notify(actions, issue.message, 'error')
        return
      }
      if (
        currentKeyRef.current !== keyAtStart
        || normalizeProductForm(formRef.current).intake?.text.trim() !== sourceText
      ) {
        setExtractBatch(null)
        setExtractState('error')
        const message = '识别期间产品已切换或原始资料已修改，本次结果已丢弃，未写入草稿。'
        setExtractMessage(message)
        notify(actions, message, 'warning')
        return
      }
      const batch = parseExtractionItems(outcome.items, {
        requestId,
        productKey: keyAtStart,
        sourceText,
        now: Date.now(),
        ...(outcome.sessionId ? { sessionId: outcome.sessionId } : {}),
        ...(outcome.receiptId ? { receiptId: outcome.receiptId } : {}),
      })
      if (!batch) {
        const message = '官方会话已完成，但没有返回可校验的字段候选（需严格 JSON 且每条附原文依据）；草稿未改变。'
        setExtractState('error')
        setExtractMessage(message)
        notify(actions, message, 'error')
        return
      }
      if (batch.candidates.length === 0) {
        setExtractState('completed')
        setExtractMessage('本次未识别到可保存字段；草稿未改变，原始输入仍保留。')
        notify(actions, '本次未识别到可保存字段；草稿未改变。', 'info')
        return
      }
      setExtractBatch(batch)
      setExtractState('completed')
      const message = `官方会话已返回 ${batch.candidates.length} 个字段候选；尚未写入草稿，请逐项勾选并点击「确认写入所选」。`
      setExtractMessage(message)
      notify(actions, message, 'ok')
    } catch (error) {
      if (extractSeqRef.current !== seq) return
      if (controller.signal.aborted) {
        setExtractState('cancelled')
        setExtractMessage('已取消本次识别；原始输入与草稿未改变。')
      } else {
        const message = error instanceof Error ? error.message : '执行失败'
        setExtractState('error')
        setExtractMessage(`识别失败：${message}。原始输入与草稿未改变。`)
        notify(actions, `识别失败：${message}`, 'error')
      }
    } finally {
      if (extractAbortRef.current === controller) extractAbortRef.current = null
    }
  }

  const cancelExtraction = (): void => {
    if (extractState !== 'running') return
    extractSeqRef.current += 1
    extractAbortRef.current?.abort()
    extractAbortRef.current = null
    setExtractState('cancelled')
    setExtractMessage('已取消本次识别；原始输入与草稿未改变。')
  }

  const toggleExtractCandidate = (id: string): void => {
    setExtractBatch((prev) => prev
      ? { ...prev, candidates: prev.candidates.map((candidate) => (candidate.id === id ? { ...candidate, selected: !candidate.selected } : candidate)) }
      : prev)
  }

  const updateExtractCandidate = (id: string, patch: { readonly value?: string }): void => {
    setExtractBatch((prev) => prev
      ? {
          ...prev,
          candidates: prev.candidates.map((candidate) => (
            candidate.id === id
              ? { ...candidate, value: (patch.value ?? candidate.value).slice(0, EXTRACTION_VALUE_LIMITS[candidate.field]) }
              : candidate
          )),
        }
      : prev)
  }

  const selectAllExtractCandidates = (selected: boolean): void => {
    setExtractBatch((prev) => prev
      ? { ...prev, candidates: prev.candidates.map((candidate) => ({ ...candidate, selected })) }
      : prev)
  }

  const dismissExtraction = (): void => {
    setExtractBatch(null)
    setExtractState('idle')
    setExtractMessage('已放弃本轮识别候选；草稿未改变。')
  }

  const applyExtraction = async (): Promise<void> => {
    const batch = extractBatch
    if (!batch) return
    const pickedIds = batch.candidates
      .filter((candidate) => candidate.selected && candidate.value.trim())
      .map((candidate) => candidate.id)
    if (pickedIds.length === 0) {
      notify(actions, '请先勾选要写入的候选字段。', 'warning')
      return
    }
    const result = applyExtractionSelection(
      normalizeProductForm(formRef.current),
      batch,
      pickedIds,
      Date.now(),
      currentKey,
    )
    if (!result.ok) {
      if (result.reason === 'expired') {
        setExtractBatch(null)
        const message = '识别候选已过期（超过 30 分钟），未写入草稿；请重新识别。'
        setExtractState('error')
        setExtractMessage(message)
        notify(actions, message, 'warning')
      } else if (result.reason === 'switched' || result.reason === 'stale-source') {
        setExtractBatch(null)
        const message = '产品已切换或原始资料已修改，旧候选已作废，未写入草稿。'
        setExtractState('error')
        setExtractMessage(message)
        notify(actions, message, 'warning')
      } else if (result.skipped > 0) {
        notify(actions, `核心卖点已达 ${MAX_SELLING_POINTS} 条上限或与现有卖点重复，未写入；草稿未改变。`, 'warning')
      } else {
        notify(actions, '请先勾选有内容的候选字段。', 'warning')
      }
      return
    }
    const appliedIds = new Set(result.applied.map((candidate) => candidate.id))
    const remaining = batch.candidates
      .filter((candidate) => !appliedIds.has(candidate.id))
      .map((candidate) => ({ ...candidate, selected: false }))
    setExtractBatch(remaining.length > 0 ? { ...batch, candidates: remaining } : null)
    updateForm(() => result.form)
    const labels = Array.from(new Set(result.applied.map((candidate) => EXTRACTION_FIELD_LABELS[candidate.field]))).join('、')
    const skippedNote = result.skipped > 0 ? `；另有 ${result.skipped} 条核心卖点因数量上限或重复未写入` : ''
    const message = `已按你的勾选写入 ${result.applied.length} 个字段（${labels}）${skippedNote}；原始输入仍保留。`
    setExtractState('completed')
    setExtractMessage(message)
    setNotice(message)
    notify(actions, message, 'ok')
    const source: StudioHistoryEntry<ProductHubForm>['source'] = { kind: 'manual' }
    await persistSnapshot(JSON.stringify(result.form), result.form, source)
    if (context?.studioStorage) {
      const saved = await historyRef.current.save(
        historyTitleOf(result.form),
        result.form,
        `${historySummaryOf(result.form)} · 确认产品字段识别结果`,
        source,
      )
      if (!saved) notify(actions, '识别字段已写入草稿，但历史版本保存失败，请保留当前内容。', 'error')
    }
  }

  return {
    extractState,
    extractMessage,
    extractBatch,
    resetExtraction,
    updateIntake,
    runProductExtraction,
    cancelExtraction,
    applyExtraction,
    toggleExtractCandidate,
    updateExtractCandidate,
    selectAllExtractCandidates,
    dismissExtraction,
  }
}
