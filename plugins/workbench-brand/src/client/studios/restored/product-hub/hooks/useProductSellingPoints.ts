/**
 * 核心卖点阶段：官方会话提炼候选、候选编辑/勾选/放弃与显式采用。
 *
 * 候选只停留在本 Hook 的临时状态；只有用户点击「采用所选」才经 updateForm
 * 写入唯一草稿，并沿用原上限、依据校验、历史来源判断与保存顺序。
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { notify } from '../../shared/restored.tsx'
import { submitStudioAction } from '../../../studio-action.ts'
import type {
  StudioExecutionInput,
  StudioFormState,
  StudioPageProps,
  StudioReference,
} from '../../../types.ts'
import {
  MAX_SELLING_POINTS,
  PRODUCT_LIMITS,
  formatSellingPoints,
  nextFoundationId,
} from '../../../pages/foundation-model.ts'
import type { StudioHistoryEntry, StudioHistoryController } from '../../shared/history.tsx'
import {
  aiSourceOf,
  clearSellingPointsConfirmation,
  confirmedUpstreamText,
  historySummaryOf,
  historyTitleOf,
  normalizeAnalysisState,
  normalizeProductForm,
  parseSellingPointCandidates,
} from '../model.ts'
import type {
  AnalysisStep,
  ExtractState,
  ProductHubForm,
  SellingPointCandidate,
} from '../types.ts'
import type { RunPhase } from '../view-model.ts'

export function useProductSellingPoints(args: {
  readonly context: StudioPageProps['context']
  readonly actions: StudioPageProps['actions']
  readonly historyRef: { readonly current: Pick<StudioHistoryController<ProductHubForm>, 'saving' | 'conflict' | 'entries' | 'save'> }
  readonly form: ProductHubForm
  readonly snapshot: ProductHubForm
  readonly formRef: { current: ProductHubForm }
  readonly snapshotJson: string
  readonly selectedProductRef: StudioReference | null
  readonly stateSourceId: string
  readonly hostMaterials: readonly StudioReference[]
  readonly updateForm: (updater: (prev: ProductHubForm) => ProductHubForm) => void
  readonly persistSnapshot: (json: string, data: ProductHubForm, source?: StudioHistoryEntry<ProductHubForm>['source']) => Promise<boolean>
  readonly savePendingRef: { current: boolean }
  readonly runState: RunPhase
  readonly setRunState: (state: RunPhase) => void
  readonly setRunMessage: (message: string) => void
  readonly setRunStep: (step: AnalysisStep | null) => void
  readonly extractState: ExtractState
  readonly setNotice: (message: string) => void
  readonly currentKey: string
  readonly currentKeyRef: { current: string }
  readonly missingReferenceIds?: readonly string[]
}) {
  const {
    context, actions, historyRef, form, snapshot, formRef, snapshotJson, selectedProductRef,
    stateSourceId, hostMaterials, updateForm, persistSnapshot, savePendingRef, runState,
    setRunState, setRunMessage, setRunStep, extractState, setNotice, currentKey, currentKeyRef,
    missingReferenceIds,
  } = args
  const [candidates, setCandidates] = useState<SellingPointCandidate[]>([])
  const [pointsExpanded, setPointsExpanded] = useState(false)
  const [candidatesExpanded, setCandidatesExpanded] = useState(false)
  const abortRef = useRef<AbortController | null>(null)
  const adapterStatus = context?.execution?.status() ?? null
  const connected = adapterStatus?.state === 'ready'
  const aiReason = adapterStatus?.reason || '当前宿主未提供可用的 AI 执行入口；可先手写内容或仅带到 AI 对话。'

  useEffect(() => () => {
    abortRef.current?.abort()
  }, [])

  const handleExtract = useCallback(async (): Promise<void> => {
    if (runState === 'running' || extractState === 'running') return
    if (missingReferenceIds && missingReferenceIds.length > 0) {
      const message = `草稿引用了 ${missingReferenceIds.length} 项当前空间不可用的资料（${missingReferenceIds.join('、')}）；请先移除或重新选择后再提炼卖点，当前卖点与依据保持不变。`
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
    const analysisNow = normalizeAnalysisState(formRef.current.analysis)
    if (!analysisNow.knowledge?.confirmed || !analysisNow.insights?.confirmed) {
      const message = '请先依次确认阶段 1《产品知识母文档》与阶段 2《用户画像与消费场景》，再提炼核心卖点。'
      setNotice(message)
      notify(actions, message, 'warning')
      return
    }
    const hasMaterial = Boolean(
      form.name.trim()
      || form.specs.trim()
      || form.price.trim()
      || form.certificates.trim()
      || form.sellingPoints.some((point) => point.text.trim() || point.evidence.trim())
      || confirmedUpstreamText(analysisNow).trim(),
    )
    if (!hasMaterial) {
      const message = '请先填写产品名称或资料后再提炼卖点。'
      setNotice(message)
      notify(actions, message, 'warning')
      return
    }
    const controller = new AbortController()
    abortRef.current = controller
    setRunStep(2)
    setRunState('running')
    setRunMessage('正在创建官方会话并提炼核心卖点…')
    setNotice('')
    const productRef = selectedProductRef
    const selectedMaterials = form.materialRefIds
      .map((id) => hostMaterials.find((ref) => ref.id === id))
      .filter((ref): ref is StudioReference => Boolean(ref))
    const params: Record<string, string> = {
      ...(form.specs.trim() ? { specs: form.specs.trim() } : {}),
      ...(form.price.trim() ? { price: form.price.trim() } : {}),
      ...(form.certificates.trim() ? { certificates: form.certificates.trim() } : {}),
      ...(form.sellingPoints.length > 0 ? { sellingPoints: formatSellingPoints(form.sellingPoints) } : {}),
    }
    const goal = 'selling-points'
    const goalLabel = '提炼核心卖点与依据'
    const platform = context?.prefill?.platform ?? '通用'
    const upstreamDocs = confirmedUpstreamText(analysisNow, 20000)
    const executionForm: StudioFormState = {
      topic: form.name.trim() || '产品卖点提炼',
      productRefId: productRef?.id ?? stateSourceId ?? '',
      productText: [form.name, form.specs, form.price, form.certificates,
        ...form.sellingPoints.flatMap(point => [point.text, point.evidence]),
      ].map(text => text.trim()).filter(Boolean).join('\n'),
      personaRefId: '',
      personaText: '',
      goal: goalLabel,
      platform,
      params,
    }
    const input: StudioExecutionInput = {
      pageId: 'product-hub',
      actionId: 'product-hub:generate',
      methodId: 'product-hub',
      mode: 'generate',
      form: executionForm,
      product: productRef ?? null,
      persona: null,
      ...(selectedMaterials.length > 0 ? { materials: selectedMaterials } : {}),
      goal,
      goalLabel,
      platform,
      params,
      projectId: context?.projectId ?? null,
      spaceId: context?.spaceId ?? null,
      ...(upstreamDocs ? { targetText: upstreamDocs } : {}),
    }
    try {
      const outcome = await submitStudioAction(adapter, input, {
        signal: controller.signal,
        timeoutMs: context?.executionTimeoutMs ?? 120_000,
      })
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次提炼；表单与已有候选保持不变。')
        return
      }
      if (outcome.status === 'accepted' || outcome.status === 'processing') {
        const message = outcome.message || outcome.error || '官方会话仍在处理中，尚未回填结果；请查看右侧会话。'
        setRunState('pending')
        setRunMessage(message)
        notify(actions, '官方执行尚未完成回填，请查看右侧会话；当前表单未被修改。', 'info')
        return
      }
      if (outcome.status === 'cancelled') {
        setRunState('cancelled')
        setRunMessage(outcome.message || outcome.error || '本次执行已取消；表单未改变。')
        return
      }
      if (outcome.status !== 'completed') {
        const failed = outcome.status === 'failed' || outcome.status === 'rejected'
        const message = failed
          ? `执行失败：${outcome.error || outcome.message || '请查看右侧会话。'}`
          : (outcome.message || outcome.error || '官方执行尚未完成回填，请查看右侧会话。')
        setRunState('error')
        setRunMessage(message)
        notify(actions, message, failed ? 'error' : 'info')
        return
      }
      if (currentKeyRef.current !== currentKey || JSON.stringify(formRef.current) !== snapshotJson) {
        throw Error('提炼期间产品资料已变化，未替换候选')
      }
      const parsed = parseSellingPointCandidates(outcome.items)
      if (!parsed) {
        const message = '官方会话已完成，但卖点候选数量不在 3–8 条范围内或缺少依据；表单与已有候选未改变。'
        setRunState('error')
        setRunMessage(message)
        notify(actions, message, 'error')
        return
      }
      const stamp = Date.now()
      const nextCandidates: SellingPointCandidate[] = parsed.map((point, index) => ({
        id: `spcand-${stamp}-${index}`,
        text: point.text,
        evidence: point.evidence,
        selected: true,
      }))
      setCandidates(nextCandidates)
      setCandidatesExpanded(false)
      const baseMessage = `AI 已返回 ${nextCandidates.length} 条候选卖点（默认突出首选）；尚未写入表单，请核对并点击「采用所选」。`
      setRunState('completed')
      setRunMessage(baseMessage)
      const aiForm = normalizeProductForm({
        ...form,
        sellingPoints: nextCandidates.map((candidate) => ({
          id: candidate.id,
          text: candidate.text,
          evidence: candidate.evidence,
        })),
      })
      const source = aiSourceOf(outcome)
      const saved = await historyRef.current.save(
        `${form.name.trim() || '产品草稿'} · AI 卖点候选`,
        aiForm,
        `${nextCandidates.length} 条 AI 候选卖点（未合入表单）`,
        source,
      )
      const savedNote = saved
        ? (context?.studioStorage ? '候选版本已记入历史。' : '候选已暂记在当前页面历史（未连接业务存储）。')
        : '候选版本记入历史失败，当前候选仍保留在页面。'
      setRunMessage(`${baseMessage}${savedNote}`)
      notify(actions, `${baseMessage}${savedNote}`, saved ? 'ok' : 'error')
    } catch (error) {
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次提炼；表单与已有候选保持不变。')
      } else {
        const message = error instanceof Error ? error.message : '执行失败'
        setRunState('error')
        setRunMessage(`执行失败：${message}。表单未改变。`)
        notify(actions, `执行失败：${message}`, 'error')
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null
    }
  }, [
    actions, aiReason, context, currentKey, currentKeyRef, extractState, form, formRef,
    historyRef, hostMaterials, missingReferenceIds, runState, selectedProductRef, setNotice, setRunMessage,
    setRunState, setRunStep, snapshotJson, stateSourceId,
  ])

  const cancelSellingRun = useCallback((): void => {
    abortRef.current?.abort()
    setRunState('cancelled')
    setRunMessage('已取消本次执行；表单与已有内容保持不变。')
  }, [setRunMessage, setRunState])

  const toggleCandidate = (id: string): void => {
    setCandidates((prev) => prev.map((item) => (item.id === id ? { ...item, selected: !item.selected } : item)))
  }

  const updateCandidate = (id: string, patch: Partial<Pick<SellingPointCandidate, 'text' | 'evidence'>>): void => {
    setCandidates((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)))
  }

  const removeCandidate = (id: string): void => {
    setCandidates((prev) => prev.filter((item) => item.id !== id))
  }

  const dismissCandidates = (): void => {
    setCandidates([])
    setCandidatesExpanded(false)
    setRunMessage('已放弃本轮候选；表单未改变。')
    setRunState('idle')
  }

  const adoptCandidates = async (): Promise<void> => {
    if (historyRef.current.saving || savePendingRef.current || historyRef.current.conflict) {
      notify(actions, '请等待当前保存完成或解决草稿冲突后再采用。', 'warning')
      return
    }
    const selected = candidates.filter((candidate) => candidate.selected)
    if (selected.length === 0) {
      notify(actions, '请先勾选至少一条候选卖点。', 'warning')
      return
    }
    const picked = selected.filter((candidate) => candidate.text.trim() && candidate.evidence.trim())
    if (picked.length === 0) {
      notify(actions, '已选候选中缺少卖点描述或依据，请补全后再采用；只采用同时有描述与依据的卖点。', 'warning')
      return
    }
    const capacity = MAX_SELLING_POINTS - form.sellingPoints.length
    if (capacity <= 0) {
      notify(actions, `已达到 ${MAX_SELLING_POINTS} 条卖点上限，请先删除或合并现有卖点后再采用。`, 'warning')
      return
    }
    const accepted = picked.slice(0, capacity)
    const original = historyRef.current.entries.find(entry => entry.source?.kind === 'ai'
      && accepted.every(item => entry.data.sellingPoints?.some(point => point.id === item.id)))
    const edited = accepted.some(item => !original?.data.sellingPoints.some(point =>
      point.id === item.id && point.text === item.text && point.evidence === item.evidence))
    const source: StudioHistoryEntry<ProductHubForm>['source'] = { ...original?.source, kind: edited ? 'manual' : 'ai' }
    const nextBase = normalizeProductForm({
      ...snapshot,
      sellingPoints: [
        ...snapshot.sellingPoints,
        ...accepted.map((candidate) => ({
          id: nextFoundationId('sp'),
          text: candidate.text.trim().slice(0, PRODUCT_LIMITS.sellingPointText),
          evidence: candidate.evidence.trim().slice(0, PRODUCT_LIMITS.sellingPointEvidence),
        })),
      ],
    })
    const next = normalizeProductForm({
      ...nextBase,
      ...(nextBase.analysis
        ? { analysis: clearSellingPointsConfirmation(nextBase.analysis, false) }
        : {}),
    })
    updateForm(() => next)
    const acceptedIds = new Set(accepted.map((candidate) => candidate.id))
    setCandidates((prev) => prev.filter((candidate) => !acceptedIds.has(candidate.id)))
    if (candidates.length - accepted.length <= 0) setCandidatesExpanded(false)
    const skippedIncomplete = selected.length - picked.length
    const skipped = picked.length - accepted.length
    const message = skipped > 0
      ? `已采用 ${accepted.length} 条有依据的卖点到表单；受 ${MAX_SELLING_POINTS} 条上限限制，另有 ${skipped} 条未合入${skippedIncomplete > 0 ? `，${skippedIncomplete} 条因缺少描述或依据未采用` : ''}。`
      : `已采用 ${accepted.length} 条有依据的卖点到表单，可在「核心卖点与依据」继续编辑${skippedIncomplete > 0 ? `；${skippedIncomplete} 条因缺少描述或依据未采用` : ''}。`
    setNotice(message)
    notify(actions, message, 'ok')
    if (context?.studioStorage) {
      const ok = await persistSnapshot(JSON.stringify(next), next, source)
      const version = await historyRef.current.save(historyTitleOf(next), next, `采用 ${accepted.length} 条卖点`, source)
      if (!ok || !version) notify(actions, '卖点已回填，但草稿或版本未保存完整，请保留当前内容。', 'error')
    }
  }

  return {
    connected,
    aiReason,
    candidates,
    setCandidates,
    pointsExpanded,
    setPointsExpanded,
    candidatesExpanded,
    setCandidatesExpanded,
    handleExtract,
    cancelSellingRun,
    toggleCandidate,
    updateCandidate,
    removeCandidate,
    dismissCandidates,
    adoptCandidates,
  }
}
