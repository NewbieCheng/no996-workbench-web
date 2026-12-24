/**
 * 产品三阶段分析的确认门控与阶段内编辑动作。
 *
 * 所有写入都经页面传入的 updateForm 落到唯一草稿；阶段顺序、上游变更失效
 * 语义、手写骨架与第三阶段卖点独立确认保持原实现。
 */
import { useCallback } from 'react'
import { notify } from '../../shared/restored.tsx'
import type { StudioPageProps } from '../../../types.ts'
import { normalizeAnalysisState } from '../model.ts'
import {
  buildSellingPointsConfirmation,
  clearSellingPointsConfirmation,
  filledPointCount,
  manualStageSkeleton,
  sellingPointsStatusOf,
} from '../model.ts'
import type {
  AnalysisDoc,
  AnalysisStep,
  ExtractState,
  ProductAnalysisState,
  ProductHubForm,
} from '../types.ts'

export function useProductStageActions(args: {
  readonly actions: StudioPageProps['actions']
  readonly updateForm: (updater: (prev: ProductHubForm) => ProductHubForm) => void
  readonly formRef: { current: ProductHubForm }
  readonly analysis: ProductAnalysisState
  readonly setRunState: (state: ExtractState) => void
  readonly setRunMessage: (message: string) => void
  readonly setRunStep: (step: AnalysisStep | null) => void
  readonly setNotice: (message: string) => void
}) {
  const { actions, updateForm, formRef, analysis, setRunState, setRunMessage, setRunStep, setNotice } = args

  const updateAnalysis = useCallback(
    (updater: (prev: ProductAnalysisState) => ProductAnalysisState) => {
      updateForm((prev) => ({ ...prev, analysis: updater(normalizeAnalysisState(prev.analysis)) }))
    },
    [updateForm],
  )

  const selectAnalysisStep = (index: number): void => {
    if (index === analysis.activeStep) return
    if (index >= 1 && !analysis.knowledge?.confirmed) {
      const message = '请先确认阶段 1《产品知识母文档》，才能进入阶段 2。'
      notify(actions, message, 'warning')
      return
    }
    if (index >= 2 && !analysis.insights?.confirmed) {
      const message = '请先确认阶段 2《用户画像与消费场景》，才能进入阶段 3。'
      notify(actions, message, 'warning')
      return
    }
    updateAnalysis((prev) => ({
      ...prev,
      activeStep: (index <= 0 ? 0 : index === 1 ? 1 : 2) as AnalysisStep,
    }))
  }

  const editKnowledge = (content: string): void => {
    updateAnalysis((prev) => {
      if (!prev.knowledge) return prev
      const cleared = clearSellingPointsConfirmation(prev, filledPointCount(formRef.current) > 0)
      return {
        ...cleared,
        knowledge: { content: content.slice(0, 9000), origin: 'manual', meta: prev.knowledge.meta, confirmed: false },
        insights: prev.insights ? { ...prev.insights, confirmed: false, stale: true } : null,
        positionConfirmed: false,
        ...(prev.position ? { positionStale: true } : {}),
        activeStep: 0,
      }
    })
  }

  const editInsights = (content: string): void => {
    updateAnalysis((prev) => {
      if (!prev.insights) return prev
      const cleared = clearSellingPointsConfirmation(prev, filledPointCount(formRef.current) > 0)
      return {
        ...cleared,
        insights: { content: content.slice(0, 9000), origin: 'manual', meta: prev.insights.meta, confirmed: false },
        positionConfirmed: false,
        ...(prev.position ? { positionStale: true } : {}),
        activeStep: 1,
      }
    })
  }

  const startManualDoc = (step: 0 | 1): void => {
    const current = normalizeAnalysisState(formRef.current.analysis)
    if (step === 1 && !current.knowledge?.confirmed) {
      notify(actions, '请先确认阶段 1《产品知识母文档》，再手写阶段 2。', 'warning')
      return
    }
    const skeleton = manualStageSkeleton(step, formRef.current)
    const now = Date.now()
    const doc: AnalysisDoc = {
      content: skeleton,
      origin: 'manual',
      meta: { generatedAt: now, mode: step === 0 ? 'knowledge' : 'insights' },
      confirmed: false,
    }
    updateAnalysis((prev) => {
      const cleared = clearSellingPointsConfirmation(prev, filledPointCount(formRef.current) > 0)
      return step === 0
        ? {
            ...cleared,
            knowledge: doc,
            insights: prev.insights ? { ...prev.insights, confirmed: false, stale: true } : null,
            positionConfirmed: false,
            ...(prev.position ? { positionStale: true } : {}),
            activeStep: 0,
          }
        : {
            ...cleared,
            insights: doc,
            positionConfirmed: false,
            ...(prev.position ? { positionStale: true } : {}),
            activeStep: 1,
          }
    })
  }

  const confirmStage = (step: AnalysisStep): void => {
    const current = normalizeAnalysisState(formRef.current.analysis)
    const now = Date.now()
    if (step === 0) {
      if (!current.knowledge?.content.trim()) {
        notify(actions, '请先生成或填写《产品知识母文档》，再确认阶段 1。', 'warning')
        return
      }
      const knowledge = current.knowledge
      updateForm((prev) => ({
        ...prev,
        analysis: {
          ...current,
          knowledge: { ...knowledge, confirmed: true, confirmedAt: now },
          activeStep: 1,
        },
      }))
      const message = '已确认阶段 1《产品知识母文档》，可以进入阶段 2 生成用户画像与消费场景。'
      setRunState('idle')
      setRunMessage('')
      setRunStep(null)
      setNotice(message)
      notify(actions, message, 'ok')
      return
    }
    if (step === 1) {
      if (!current.knowledge?.confirmed) {
        notify(actions, '请先确认阶段 1《产品知识母文档》，再确认阶段 2。', 'warning')
        return
      }
      if (!current.insights?.content.trim()) {
        notify(actions, '请先生成或填写《产品用户洞察确认卡》，再确认阶段 2。', 'warning')
        return
      }
      if (current.insights.stale) {
        notify(actions, '上游母文档已更新，请重新生成用户画像与消费场景后再确认阶段 2。', 'warning')
        return
      }
      const insights = current.insights
      updateForm((prev) => ({
        ...prev,
        analysis: {
          ...current,
          insights: { ...insights, confirmed: true, confirmedAt: now },
          activeStep: 2,
        },
      }))
      const message = '已确认阶段 2《用户画像与消费场景》，可以进入阶段 3 提炼并确认核心卖点。'
      setRunState('idle')
      setRunMessage('')
      setRunStep(null)
      setNotice(message)
      notify(actions, message, 'ok')
      return
    }
    if (!current.knowledge?.confirmed || !current.insights?.confirmed) {
      notify(actions, '请先依次确认阶段 1《产品知识母文档》与阶段 2《用户画像与消费场景》，再确认阶段 3。', 'warning')
      return
    }
    const status = sellingPointsStatusOf(formRef.current, current)
    if (status.substantiveCount === 0) {
      notify(
        actions,
        status.filledCount > 0
          ? '请先补全至少 1 条核心卖点的卖点描述与依据，再确认阶段 3。'
          : '请先填写或采用至少 1 条同时包含卖点描述与依据的核心卖点，再确认阶段 3。',
        'warning',
      )
      return
    }
    const confirmation = buildSellingPointsConfirmation(formRef.current, current, now)
    if (!confirmation) {
      notify(actions, '上游文档尚未确认或已变化，请先核对阶段 2 后再确认阶段 3。', 'warning')
      return
    }
    const {
      sellingPointsConfirmedAt: _previousConfirmedAt,
      sellingPointsStale: _sellingPointsStale,
      sellingPointsNeedsReview: _sellingPointsNeedsReview,
      ...confirmable
    } = current
    updateForm((prev) => ({
      ...prev,
      analysis: {
        ...confirmable,
        sellingPointsConfirmed: true,
        sellingPointsConfirmedAt: now,
        sellingPointsConfirmation: confirmation,
        activeStep: 2,
      },
    }))
    const message = '已确认阶段 3 核心卖点；本产品的三步分析已完成。'
    setRunState('idle')
    setRunMessage('')
    setRunStep(null)
    setNotice(message)
    notify(actions, message, 'ok')
  }

  return {
    selectAnalysisStep,
    editKnowledge,
    editInsights,
    startManualDoc,
    confirmStage,
  }
}
