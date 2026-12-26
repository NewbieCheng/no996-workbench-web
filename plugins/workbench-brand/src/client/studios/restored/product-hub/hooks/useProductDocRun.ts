/**
 * 产品中心阶段 1/2 的官方会话执行（母文档、用户洞察）。
 *
 * 结果绑定到发起时的目标文档与资料基线：目标段被手改时绝不覆盖，保留为
 * 冲突候选（可显式采用或保留手改）；仅资料变化时结果照常回填但标记
 * 「上游已更新 / 待复核」；切换产品后的旧回执不写当前产品，另存为历史候选。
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
  formatSellingPoints,
  type ProductForm,
} from '../../../pages/foundation-model.ts'
import type { StudioHistoryEntry } from '../../shared/history.tsx'
import type { StudioHistoryController } from '../../shared/history.tsx'
import { STAGE_DOC_LABELS } from '../options.ts'
import {
  aiSourceOf,
  analysisMetaOf,
  buildProductFactsText,
  clampText,
  clearSellingPointsConfirmation,
  filledPointCount,
  historySummaryOf,
  historyTitleOf,
  normalizeAnalysisState,
  normalizeProductForm,
  outcomeIssueOf,
  parseInsightReportItem,
} from '../model.ts'
import {
  classifyDocRunConflict,
  docRunSourceSignature,
  docRunTargetSignature,
} from '../doc-run.ts'
import type {
  AnalysisDoc,
  AnalysisMeta,
  AnalysisStep,
  ExtractState,
  InsightReport,
  ProductAnalysisState,
  ProductHubForm,
} from '../types.ts'
import type { RunPhase } from '../view-model.ts'

export interface DocRunConflict {
  readonly step: 0 | 1
  readonly productKey: string
  readonly content: string
  readonly report?: InsightReport
  readonly meta: AnalysisMeta
  readonly stale: boolean
  readonly baseSourceSignature: string
  readonly targetAtConflictJson: string
  readonly outcomeSource: StudioHistoryEntry<ProductHubForm>['source']
  readonly message: string
}

function analysisWithGeneratedDoc(
  latestForm: ProductHubForm,
  nextDoc: AnalysisDoc,
  step: 0 | 1,
): ProductAnalysisState {
  const latestAnalysis = normalizeAnalysisState(latestForm.analysis)
  const cleared = clearSellingPointsConfirmation(latestAnalysis, filledPointCount(latestForm) > 0)
  if (step === 0) {
    return {
      ...cleared,
      knowledge: nextDoc,
      insights: cleared.insights ? { ...cleared.insights, confirmed: false, stale: true } : null,
      positionConfirmed: false,
      ...(cleared.position ? { positionStale: true } : {}),
      activeStep: 0,
    }
  }
  return {
    ...cleared,
    insights: nextDoc,
    positionConfirmed: false,
    ...(cleared.position ? { positionStale: true } : {}),
    activeStep: 1,
  }
}

export function useProductDocRun(args: {
  readonly context: StudioPageProps['context']
  readonly actions: StudioPageProps['actions']
  readonly historyRef: { readonly current: Pick<StudioHistoryController<ProductHubForm>, 'save'> }
  readonly formRef: { current: ProductHubForm }
  readonly updateForm: (updater: (prev: ProductHubForm) => ProductHubForm) => void
  readonly persistSnapshot: (json: string, data: ProductHubForm, source?: StudioHistoryEntry<ProductHubForm>['source']) => Promise<boolean>
  readonly currentKey: string
  readonly currentKeyRef: { current: string }
  readonly snapshotJson: string
  readonly selectedProductRef: StudioReference | null
  readonly stateSourceId: string
  readonly hostMaterials: readonly StudioReference[]
  readonly missingReferenceIds?: readonly string[]
  readonly runState: RunPhase
  readonly setRunState: (state: RunPhase) => void
  readonly setRunMessage: (message: string) => void
  readonly setRunStep: (step: AnalysisStep | null) => void
  readonly extractState: ExtractState
  readonly setNotice: (message: string) => void
}) {
  const {
    context, actions, historyRef, formRef, updateForm, persistSnapshot, currentKey, currentKeyRef,
    snapshotJson, selectedProductRef, stateSourceId, hostMaterials, missingReferenceIds,
    runState, setRunState, setRunMessage, setRunStep, extractState, setNotice,
  } = args
  const abortRef = useRef<AbortController | null>(null)
  const [docConflict, setDocConflict] = useState<DocRunConflict | null>(null)
  const docConflictRef = useRef<DocRunConflict | null>(null)
  docConflictRef.current = docConflict
  const adapterStatus = context?.execution?.status() ?? null
  const connected = adapterStatus?.state === 'ready'
  const aiReason = adapterStatus?.reason || '当前宿主未提供可用的 AI 执行入口；可先手写内容或仅带到 AI 对话。'

  useEffect(() => () => {
    abortRef.current?.abort()
  }, [])

  // Switching product must never carry a conflict candidate onto another record.
  useEffect(() => {
    if (docConflict && docConflict.productKey !== currentKey) {
      setDocConflict(null)
      docConflictRef.current = null
    }
  }, [currentKey, docConflict])

  const clearDocConflict = useCallback((): void => {
    setDocConflict(null)
    docConflictRef.current = null
  }, [])

  const materialRefsFor = (base: ProductHubForm): StudioReference[] =>
    base.materialRefIds
      .map((id) => hostMaterials.find((ref) => ref.id === id))
      .filter((ref): ref is StudioReference => Boolean(ref))

  const saveCandidateVersion = useCallback(async (
    label: string,
    candidateForm: ProductHubForm,
    summary: string,
    source: StudioHistoryEntry<ProductHubForm>['source'],
  ): Promise<boolean> => {
    try {
      return Boolean(await historyRef.current.save(
        `${historyTitleOf(candidateForm)} · ${label}`,
        candidateForm,
        summary,
        source,
      ))
    } catch {
      return false
    }
  }, [historyRef])

  const runDocStage = useCallback(async (step: 0 | 1): Promise<void> => {
    if (runState === 'running' || extractState === 'running') return
    if (missingReferenceIds && missingReferenceIds.length > 0) {
      const message = `草稿引用了 ${missingReferenceIds.length} 项当前空间不可用的资料（${missingReferenceIds.join('、')}）；请先移除或重新选择后再生成，当前文档与确认状态保持不变。`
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
    const baseAnalysis = normalizeAnalysisState(baseForm.analysis)
    if (step === 0) {
      if (!buildProductFactsText(baseForm).trim()) {
        const message = '请先填写产品名称或资料，再生成《产品知识母文档》。'
        setNotice(message)
        notify(actions, message, 'warning')
        return
      }
    } else if (!baseAnalysis.knowledge?.confirmed || !baseAnalysis.knowledge.content.trim()) {
      const message = '请先确认阶段 1《产品知识母文档》，再生成用户画像与消费场景。'
      setNotice(message)
      notify(actions, message, 'warning')
      return
    }
    clearDocConflict()
    const controller = new AbortController()
    abortRef.current = controller
    const keyAtStart = currentKey
    const baseSourceSignature = docRunSourceSignature(baseForm, step)
    const platform = context?.prefill?.platform ?? '通用'
    const materials = materialRefsFor(baseForm)
    const productText = clampText(buildProductFactsText(baseForm), 6000)
    const params: Record<string, string> = {
      ...(baseForm.specs.trim() ? { specs: baseForm.specs.trim() } : {}),
      ...(baseForm.price.trim() ? { price: baseForm.price.trim() } : {}),
      ...(baseForm.certificates.trim() ? { certificates: baseForm.certificates.trim() } : {}),
      ...(baseForm.sellingPoints.length > 0 ? { sellingPoints: formatSellingPoints(baseForm.sellingPoints) } : {}),
    }
    const goal = step === 0 ? 'product-knowledge' : 'product-insights'
    const goalLabel = step === 0 ? '生成产品知识母文档' : '生成用户画像与消费场景'
    const executionForm: StudioFormState = {
      topic: baseForm.name.trim() || (step === 0 ? '产品知识母文档' : '用户画像与消费场景'),
      productRefId: selectedProductRef?.id ?? stateSourceId ?? '',
      productText,
      personaRefId: '',
      personaText: '',
      goal: goalLabel,
      platform,
      params,
    }
    const input: StudioExecutionInput = {
      pageId: 'product-hub',
      actionId: step === 0 ? 'product-hub:knowledge' : 'product-hub:insights',
      methodId: 'product-hub',
      mode: 'generate',
      form: executionForm,
      product: selectedProductRef ?? null,
      persona: null,
      ...(materials.length > 0 ? { materials } : {}),
      goal,
      goalLabel,
      platform,
      params,
      projectId: context?.projectId ?? null,
      spaceId: context?.spaceId ?? null,
      ...(step === 1 && baseAnalysis.knowledge
        ? { targetText: clampText(baseAnalysis.knowledge.content, 20000) }
        : {}),
    }
    setRunStep(step)
    setRunState('running')
    setRunMessage(
      step === 0
        ? '正在通过当前空间官方会话生成《产品知识母文档》…'
        : '正在基于已确认的产品知识母文档生成《产品用户洞察确认卡》…',
    )
    setNotice('')
    try {
      const outcome = await submitStudioAction(adapter, input, {
        signal: controller.signal,
        timeoutMs: context?.executionTimeoutMs ?? 120_000,
      })
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次生成；表单与已有阶段内容保持不变。')
        return
      }
      const issue = outcomeIssueOf(outcome, step === 0 ? '产品知识母文档生成' : '用户画像与消费场景生成')
      if (issue) {
        setRunState(issue.state)
        setRunMessage(issue.message)
        notify(actions, issue.message, issue.tone)
        return
      }
      const documents = (outcome.items ?? []).map((item) => (item.text ?? '').trim())
      if (
        documents.length < 1
        || documents.length > (step === 0 ? 1 : 2)
        || documents.some((text) => !text)
      ) {
        const message = `官方会话已完成，但没有返回可用的《${STAGE_DOC_LABELS[step]}》正文；现有内容未改变。`
        setRunState('error')
        setRunMessage(message)
        notify(actions, message, 'error')
        return
      }
      let insightReport: AnalysisDoc['report']
      if (step === 1 && documents.length === 2) {
        const parsedReport = parseInsightReportItem(documents[1]!)
        if (!parsedReport) {
          const message = '官方会话已完成，但结构化洞察字段未通过校验；现有内容未改变。'
          setRunState('error')
          setRunMessage(message)
          notify(actions, message, 'error')
          return
        }
        insightReport = parsedReport
      }
      const meta = analysisMetaOf(outcome, step === 0 ? 'knowledge' : 'insights')
      const source = aiSourceOf(outcome)
      const buildDoc = (stale: boolean): AnalysisDoc => ({
        content: (documents[0] ?? '').slice(0, 9000),
        origin: 'ai',
        meta,
        confirmed: false,
        ...(stale ? { stale: true } : {}),
        ...(insightReport ? { report: insightReport } : {}),
      })

      // Product switched mid-run: never write to the new product. Preserve the
      // late result as an explicit history candidate for the original draft.
      if (currentKeyRef.current !== keyAtStart) {
        const candidateForm = normalizeProductForm({
          ...baseForm,
          analysis: analysisWithGeneratedDoc(baseForm, buildDoc(true), step),
        })
        const saved = await saveCandidateVersion(
          `${STAGE_DOC_LABELS[step]}（旧产品回执，未合入）`,
          candidateForm,
          `${historySummaryOf(candidateForm)} · 切换产品后到达的 AI 结果，未写入当前产品`,
          source,
        )
        const message = `产品已切换，旧回执未写入当前产品；AI 结果${saved ? '已另存为历史候选（未合入）' : '未能记入历史，仍保留在会话回执中'}。`
        setNotice(message)
        notify(actions, message, 'info')
        return
      }

      const latest = normalizeProductForm(formRef.current)
      const conflictKind = classifyDocRunConflict(step, baseForm, latest)
      if (conflictKind === 'target-changed') {
        const targetAtConflictJson = docRunTargetSignature(latest, step)
        const stale = docRunSourceSignature(latest, step) !== baseSourceSignature
        const candidateForm = normalizeProductForm({
          ...latest,
          analysis: analysisWithGeneratedDoc(latest, buildDoc(stale), step),
        })
        const saved = await saveCandidateVersion(
          `${STAGE_DOC_LABELS[step]}（冲突候选，未合入）`,
          candidateForm,
          `${historySummaryOf(candidateForm)} · 生成期间本阶段内容或确认状态已变化，AI 结果未覆盖当前稿`,
          source,
        )
        const message = `AI 已返回《${STAGE_DOC_LABELS[step]}》，但生成期间本阶段内容或确认状态已变化，未覆盖当前内容；请选择「采用 AI 结果」或「保留当前内容」。${saved ? 'AI 结果已另存为未合入的历史候选。' : '历史候选保存失败，结果暂保留在本页冲突提示中。'}`
        setDocConflict({
          step,
          productKey: keyAtStart,
          content: (documents[0] ?? '').slice(0, 9000),
          ...(insightReport ? { report: insightReport } : {}),
          meta,
          stale,
          baseSourceSignature,
          targetAtConflictJson,
          outcomeSource: source,
          message,
        })
        setRunState('pending')
        setRunMessage(message)
        setNotice(message)
        notify(actions, message, 'warning')
        return
      }

      const stale = conflictKind === 'facts-changed'
      const nextDoc = buildDoc(stale)
      const next = normalizeProductForm({
        ...latest,
        analysis: analysisWithGeneratedDoc(latest, nextDoc, step),
      })
      updateForm(() => next)
      const actionNote = stale
        ? `已生成《${STAGE_DOC_LABELS[step]}》并回填，但生成期间产品资料或上游文档已变化，结果已标记「上游已更新 / 待复核」；请核对后重新生成或手改确认。`
        : `已生成《${STAGE_DOC_LABELS[step]}》并回填阶段 ${step + 1}；请核对（可编辑）后点击「确认本阶段」。`
      await persistSnapshot(JSON.stringify(next), next, source)
      const saved = await historyRef.current.save(
        `${historyTitleOf(next)} · ${STAGE_DOC_LABELS[step]}`,
        next,
        `${historySummaryOf(next)} · 官方 AI ${STAGE_DOC_LABELS[step]}`,
        source,
      )
      const savedNote = saved ? '结果已记入业务历史。' : '结果已回填，但历史保存失败，请勿刷新并重试保存。'
      setRunState(saved ? 'completed' : 'error')
      setRunMessage(`${actionNote}${savedNote}`)
      setNotice(actionNote)
      notify(actions, `${actionNote}${savedNote}`, saved ? 'ok' : 'error')
    } catch (error) {
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次生成；表单与已有阶段内容保持不变。')
      } else {
        const message = error instanceof Error ? error.message : '执行失败'
        setRunState('error')
        setRunMessage(`执行失败：${message}。表单与已有阶段内容未改变。`)
        notify(actions, `执行失败：${message}`, 'error')
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null
    }
  }, [
    actions, aiReason, clearDocConflict, context, currentKey, currentKeyRef, extractState, formRef,
    historyRef, hostMaterials, missingReferenceIds, persistSnapshot, runState, saveCandidateVersion,
    selectedProductRef, setNotice, setRunMessage, setRunState, setRunStep, stateSourceId, updateForm,
  ])

  const resolveDocConflict = useCallback(async (decision: 'apply' | 'keep'): Promise<void> => {
    const conflict = docConflictRef.current
    if (!conflict) return
    if (currentKeyRef.current !== conflict.productKey) {
      clearDocConflict()
      return
    }
    if (decision === 'keep') {
      clearDocConflict()
      setRunState('idle')
      const message = '已保留当前内容；AI 结果仅保留在未合入的历史候选中，未写入当前稿。'
      setRunMessage(message)
      setNotice(message)
      notify(actions, message, 'info')
      return
    }
    const latest = normalizeProductForm(formRef.current)
    if (docRunTargetSignature(latest, conflict.step) !== conflict.targetAtConflictJson) {
      const message = '冲突提示期间本阶段内容又有变化，仍未覆盖；请先保存手改或重新生成后再处理。'
      setRunMessage(message)
      setNotice(message)
      notify(actions, message, 'warning')
      return
    }
    const stale = conflict.stale
      || docRunSourceSignature(latest, conflict.step) !== conflict.baseSourceSignature
    const nextDoc: AnalysisDoc = {
      content: conflict.content,
      origin: 'ai',
      meta: conflict.meta,
      confirmed: false,
      ...(stale ? { stale: true } : {}),
      ...(conflict.report ? { report: conflict.report } : {}),
    }
    const next = normalizeProductForm({
      ...latest,
      analysis: analysisWithGeneratedDoc(latest, nextDoc, conflict.step),
    })
    clearDocConflict()
    updateForm(() => next)
    await persistSnapshot(JSON.stringify(next), next, conflict.outcomeSource)
    const saved = await historyRef.current.save(
      `${historyTitleOf(next)} · ${STAGE_DOC_LABELS[conflict.step]}`,
      next,
      `${historySummaryOf(next)} · 采用冲突候选（覆盖当前内容）`,
      conflict.outcomeSource,
    )
    const message = stale
      ? `已采用 AI 结果覆盖本阶段当前内容，并标记「上游已更新 / 待复核」；${saved ? '已记入历史。' : '历史保存失败，请保留当前页面并重试保存。'}`
      : `已采用 AI 结果覆盖本阶段当前内容；${saved ? '已记入历史。' : '历史保存失败，请保留当前页面并重试保存。'}`
    setRunState(saved ? 'completed' : 'error')
    setRunMessage(message)
    setNotice(message)
    notify(actions, message, saved ? 'ok' : 'error')
  }, [actions, clearDocConflict, currentKeyRef, formRef, historyRef, persistSnapshot, setNotice, setRunMessage, setRunState, updateForm])

  const cancelDocRun = useCallback((): void => {
    abortRef.current?.abort()
    setRunState('cancelled')
    setRunMessage('已取消本次执行；表单与已有内容保持不变。')
  }, [setRunMessage, setRunState])

  return {
    connected,
    aiReason,
    runDocStage,
    cancelDocRun,
    docConflict,
    clearDocConflict,
    resolveDocConflict,
  }
}
