/**
 * Small page actions that are not native-draft handoffs: draft field helpers,
 * selling-point row edits/reorder, artifact export, stage gate navigation,
 * manual save click and cancel. Handoff orchestration stays in the page entry
 * because its single-lock wiring is asserted there.
 */
import { nextFoundationId } from '../../../pages/foundation-model.ts'
import { notify } from '../../shared/restored.tsx'
import type { StudioPageProps } from '../../../types.ts'
import type { ProductArtifact } from '../artifacts.ts'
import { downloadMarkdownFile } from '../artifacts.ts'
import {
  PRODUCT_INTRO_LIMIT,
} from '../model.ts'
import type {
  AnalysisStep,
  ExtractState,
  ProductAnalysisState,
  ProductArtifactKey,
  ProductHubForm,
} from '../types.ts'

export function useProductHubActions(args: {
  readonly actions: StudioPageProps['actions']
  readonly artifacts: Record<ProductArtifactKey, ProductArtifact>
  readonly analysis: ProductAnalysisState
  readonly runState: ExtractState
  readonly updateForm: (updater: (prev: ProductHubForm) => ProductHubForm) => void
  readonly extraction: {
    readonly extractState: ExtractState
    readonly cancelExtraction: () => void
  }
  readonly selling: {
    readonly setPointsExpanded: (open: boolean) => void
    readonly cancelSellingRun: () => void
  }
  readonly docRun: { readonly cancelDocRun: () => void }
  readonly historyActions: { readonly saveCurrentVersion: () => Promise<boolean> }
  readonly selectAnalysisStep: (index: number) => void
  readonly setStageOpen: (open: boolean) => void
  readonly setNotice: (message: string) => void
}) {
  const {
    actions, artifacts, analysis, runState, updateForm, extraction, selling, docRun,
    historyActions, selectAnalysisStep, setStageOpen, setNotice,
  } = args

  const toggleMaterial = (id: string): void => {
    updateForm((prev) => ({
      ...prev,
      materialRefIds: prev.materialRefIds.includes(id)
        ? prev.materialRefIds.filter((item) => item !== id)
        : [...prev.materialRefIds, id],
    }))
  }

  const changeIntro = (value: string): void => {
    updateForm((prev) => ({ ...prev, intro: value.slice(0, PRODUCT_INTRO_LIMIT) }))
  }

  const moveSellingPoint = (id: string, direction: 'up' | 'down'): void => {
    updateForm((prev) => {
      const index = prev.sellingPoints.findIndex((point) => point.id === id)
      const target = direction === 'up' ? index - 1 : index + 1
      if (index < 0 || target < 0 || target >= prev.sellingPoints.length) return prev
      const nextPoints = [...prev.sellingPoints]
      const [moved] = nextPoints.splice(index, 1)
      if (moved) nextPoints.splice(target, 0, moved)
      return { ...prev, sellingPoints: nextPoints }
    })
  }

  const cancelRun = (): void => {
    if (runState === 'running') {
      docRun.cancelDocRun()
      selling.cancelSellingRun()
    }
    if (extraction.extractState === 'running') extraction.cancelExtraction()
  }

  const handleSaveClick = (event?: { preventDefault: () => void }): void => {
    event?.preventDefault()
    void historyActions.saveCurrentVersion()
  }

  const handleExportArtifact = (key: ProductArtifactKey): void => {
    const artifact = artifacts[key]
    if (!artifact.produced || !artifact.exportMarkdown.trim()) {
      notify(actions, `「${artifact.title}」尚未产出，暂不能导出。`, 'warning')
      return
    }
    const ok = downloadMarkdownFile(artifact.exportFileName, artifact.exportMarkdown)
    const stateLabel = artifact.confirmed ? '已确认' : '未确认草稿'
    const message = ok
      ? `已导出「${artifact.title}」${stateLabel}：${artifact.exportFileName}`
      : '当前环境无法直接下载 Markdown；请稍后重试或复制内容。'
    setNotice(message)
    notify(actions, message, ok ? 'ok' : 'error')
  }

  const handleOpenSummary = (step: AnalysisStep): void => {
    if (step >= 1 && !analysis.knowledge?.confirmed) {
      notify(actions, '请先确认阶段 1《产品知识母文档》，才能进入阶段 2。', 'warning')
      return
    }
    if (step >= 2 && !analysis.insights?.confirmed) {
      notify(actions, '请先确认阶段 2《用户画像与消费场景》，才能进入阶段 3。', 'warning')
      return
    }
    selectAnalysisStep(step)
    setStageOpen(true)
  }

  const addSellingPoint = (): void => {
    selling.setPointsExpanded(true)
    updateForm((prev) => ({
      ...prev,
      sellingPoints: [...prev.sellingPoints, { id: nextFoundationId('sp'), text: '', evidence: '' }],
    }))
  }

  const changeSellingPoint = (
    id: string,
    patch: { readonly text?: string; readonly evidence?: string },
  ): void => {
    updateForm((prev) => ({
      ...prev,
      sellingPoints: prev.sellingPoints.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }))
  }

  const removeSellingPoint = (id: string): void => {
    updateForm((prev) => ({
      ...prev,
      sellingPoints: prev.sellingPoints.filter((item) => item.id !== id),
    }))
  }

  return {
    toggleMaterial,
    changeIntro,
    moveSellingPoint,
    cancelRun,
    handleSaveClick,
    handleExportArtifact,
    handleOpenSummary,
    addSellingPoint,
    changeSellingPoint,
    removeSellingPoint,
  }
}
