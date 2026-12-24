/**
 * 产品中心阶段 1/2 的官方会话执行（母文档、用户洞察）。
 *
 * 只读取本轮 completed 结果；取消、切换/修改竞态、回执来源与回填后保存
 * 语义与原页面一致。运行状态由页面持有，本 Hook 只发起动作。
 */
import { useCallback, useEffect, useRef } from 'react'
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
import type {
  AnalysisDoc,
  AnalysisStep,
  ExtractState,
  ProductAnalysisState,
  ProductHubForm,
} from '../types.ts'
import type { RunPhase } from '../view-model.ts'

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
  readonly runState: RunPhase
  readonly setRunState: (state: RunPhase) => void
  readonly setRunMessage: (message: string) => void
  readonly setRunStep: (step: AnalysisStep | null) => void
  readonly extractState: ExtractState
  readonly setNotice: (message: string) => void
}) {
  const {
    context, actions, historyRef, formRef, updateForm, persistSnapshot, currentKey, currentKeyRef,
    snapshotJson, selectedProductRef, stateSourceId, hostMaterials, runState, setRunState,
    setRunMessage, setRunStep, extractState, setNotice,
  } = args
  const abortRef = useRef<AbortController | null>(null)
  const adapterStatus = context?.execution?.status() ?? null
  const connected = adapterStatus?.state === 'ready'
  const aiReason = adapterStatus?.reason || '当前宿主未提供可用的 AI 执行入口；可先手写内容或仅带到 AI 对话。'

  useEffect(() => () => {
    abortRef.current?.abort()
  }, [])

  const materialRefsFor = (base: ProductHubForm): StudioReference[] =>
    base.materialRefIds
      .map((id) => hostMaterials.find((ref) => ref.id === id))
      .filter((ref): ref is StudioReference => Boolean(ref))

  const runDocStage = useCallback(async (step: 0 | 1): Promise<void> => {
    if (runState === 'running' || extractState === 'running') return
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
    const controller = new AbortController()
    abortRef.current = controller
    const keyAtStart = currentKey
    const jsonAtStart = snapshotJson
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
      if (currentKeyRef.current !== keyAtStart || JSON.stringify(formRef.current) !== jsonAtStart) {
        throw Error('生成期间产品资料或阶段内容已变化，未覆盖当前内容')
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
      const latest = normalizeProductForm(formRef.current)
      const latestAnalysis = normalizeAnalysisState(latest.analysis)
      const nextDoc: AnalysisDoc = {
        content: documents[0]!.slice(0, 9000),
        origin: 'ai',
        meta: analysisMetaOf(outcome, step === 0 ? 'knowledge' : 'insights'),
        confirmed: false,
        ...(insightReport ? { report: insightReport } : {}),
      }
      const clearedSelling = clearSellingPointsConfirmation(
        latestAnalysis,
        filledPointCount(latest) > 0,
      )
      const nextAnalysis: ProductAnalysisState = step === 0
        ? {
            ...clearedSelling,
            knowledge: nextDoc,
            insights: latestAnalysis.insights ? { ...latestAnalysis.insights, confirmed: false, stale: true } : null,
            positionConfirmed: false,
            ...(latestAnalysis.position ? { positionStale: true } : {}),
            activeStep: 0,
          }
        : {
            ...clearedSelling,
            insights: nextDoc,
            positionConfirmed: false,
            ...(latestAnalysis.position ? { positionStale: true } : {}),
            activeStep: 1,
          }
      const next = normalizeProductForm({ ...latest, analysis: nextAnalysis })
      updateForm(() => next)
      const source = aiSourceOf(outcome)
      const actionNote = `已生成《${STAGE_DOC_LABELS[step]}》并回填阶段 ${step + 1}；请核对（可编辑）后点击「确认本阶段」。`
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
    actions, aiReason, context, currentKey, currentKeyRef, extractState, formRef, historyRef,
    hostMaterials, persistSnapshot, runState, selectedProductRef, setNotice, setRunMessage,
    setRunState, setRunStep, snapshotJson, stateSourceId, updateForm,
  ])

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
  }
}
