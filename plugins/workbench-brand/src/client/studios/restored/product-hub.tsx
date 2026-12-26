/**
 * 产品中心入口：只做组合与必要接线。唯一草稿/保存队列、示例导入、阶段执行、
 * 字段识别、归档与历史动作见 product-hub/hooks/，受控面板见 product-hub/views/。
 * 三阶段顺序与确认门禁、草稿/历史/知识库语义保持不变。
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react'
import restoredCss from './shared/restored.css'
// position.css 同时承载产品中心 .ph-* 布局样式，保留引入；深入定位六章 UI 已删除。
import positionCss from './position.css'
import productHubCss from './shared/shared-controls.css'
import productStudioCss from './product-hub/product-hub.css'
import productStudioRedesignCss from './product-hub/product-hub-redesign.css'
import { Button, Dialog, acquireSharedStyle } from '../../../../../../shared/workbench-ui/client/ui.tsx'
import {
  RestoredBody,
  RestoredHeader,
  RestoredRoot,
  handoffDraft,
  notify,
  useRestoredStyle,
} from './shared/restored.tsx'
import {
  StudioHistoryView,
  StudioViewCompactSelect,
  StudioViewSwitch,
  useStudioDeliveryHistoryFocus,
  type StudioHistoryEntry,
  type StudioViewMode,
} from './shared/history.tsx'
import { StudioToastStack } from './shared/StudioToast.tsx'
import {
  StudioActionBar,
  StudioSteps,
} from './shared/studio-ui.tsx'
import {
  cloneProductForm,
  findReference,
  nextFoundationId,
  productEntryKey,
  validateProduct,
  withProductSource,
  type ProductForm,
} from '../pages/foundation-model.ts'
import { writeFoundationDraft } from '../pages/foundation-store.ts'
import { studioScopeKey } from '../draftStore.ts'
import type { StudioPageProps, StudioReference } from '../types.ts'
import {
  ANALYSIS_STEP_LABELS,
  ARTIFACT_TITLES,
} from './product-hub/options.ts'
import {
  buildProductArchiveMarkdown,
  buildProductRows,
  confirmedCountOf,
  filledPointCount,
  knowledgeDocOf,
  normalizeAnalysisState,
  normalizeProductForm,
  PRODUCT_INTAKE_LIMIT,
  sellingPointsStatusOf,
} from './product-hub/model.ts'
import {
  buildProductArtifacts,
  downloadMarkdownFile,
} from './product-hub/artifacts.ts'
import { handoffProductDocTarget } from './product-hub/target-handoff.ts'
import type { ProductDocTargetKey } from './product-hub/target-draft.ts'
import { handoffProductSellingPointTarget } from './product-hub/selling-point-target-handoff.ts'
import type { ProductSellingPointTarget } from './product-hub/selling-point-target-draft.ts'
import { handoffProductExtractionTarget } from './product-hub/extraction-target-handoff.ts'
import type { ProductExtractionTarget } from './product-hub/extraction-target-draft.ts'
import { extractionCurrentValue } from './product-hub/extraction.ts'
import { seedImageForId } from './product-hub/seed-import.ts'
import type {
  AnalysisStep,
  ExtractState,
  ProductArtifactKey,
  ProductHubForm,
  ProductListRow,
  SellingPointCandidate,
} from './product-hub/types.ts'
import {
  buildDraftSummaryText,
  buildStageSummaries,
  findCurrentRow,
  materialSourceTextOf,
  profileStateOf,
  runPrefixOf,
  supplementSummaryOf,
} from './product-hub/view-model.ts'
import { useProductDraft } from './product-hub/hooks/useProductDraft.ts'
import { useProductSeedImport } from './product-hub/hooks/useProductSeedImport.ts'
import { useProductDocRun } from './product-hub/hooks/useProductDocRun.ts'
import { useProductSellingPoints } from './product-hub/hooks/useProductSellingPoints.ts'
import { useProductExtraction } from './product-hub/hooks/useProductExtraction.ts'
import { useProductArchive } from './product-hub/hooks/useProductArchive.ts'
import { useProductHistoryActions } from './product-hub/hooks/useProductHistoryActions.ts'
import { useProductStageActions } from './product-hub/hooks/useProductStageActions.ts'
import { ProductListPanel } from './product-hub/views/ProductListPanel.tsx'
import { ProductProfilePanel } from './product-hub/views/ProductProfilePanel.tsx'
import { ProductDocStage } from './product-hub/views/ProductDocStage.tsx'
import { ProductSellingPointsStage } from './product-hub/views/ProductSellingPointsStage.tsx'
import { ProductSupplementDialog } from './product-hub/views/ProductSupplementDialog.tsx'
import { CreateProductDialog } from './product-hub/views/CreateProductDialog.tsx'
import { ProductSourceDialog } from './product-hub/views/ProductSourceDialog.tsx'
import { ProductArchiveDialog } from './product-hub/views/ProductArchiveDialog.tsx'
import { ProductStudioHero } from './product-hub/views/ProductStudioHero.tsx'
import { ProductStartPanel } from './product-hub/views/ProductStartPanel.tsx'

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export function RestoredProductHubStudio({ context, actions, injectStyle = true }: StudioPageProps) {
  const titleId = useId()
  useEffect(() => acquireSharedStyle(), [])
  useRestoredStyle(
    'product-hub',
    injectStyle === false ? '' : `${restoredCss}\n${positionCss}\n${productHubCss}\n${productStudioCss}\n${productStudioRedesignCss}`,
  )

  const scopeKey = useMemo(
    () => studioScopeKey('product-hub', { spaceId: context?.spaceId, projectId: context?.projectId }),
    [context?.spaceId, context?.projectId],
  )
  const [view, setView] = useState<StudioViewMode>('work')
  useStudioDeliveryHistoryFocus('product-hub', () => setView('history'))
  const [query, setQuery] = useState('')
  const [notice, setNotice] = useState('')
  const [runState, setRunState] = useState<ExtractState>('idle')
  const [targetHandoffBusy, setTargetHandoffBusy] = useState(false)
  const [runMessage, setRunMessage] = useState('')
  const [runStep, setRunStep] = useState<AnalysisStep | null>(null)
  const [composing, setComposing] = useState(false)
  const [stageOpen, setStageOpen] = useState(false)
  const [supplementOpen, setSupplementOpen] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [sourceOpen, setSourceOpen] = useState(false)
  const [createText, setCreateText] = useState('')
  const [createAttachments, setCreateAttachments] = useState<string[]>([])
  const nameInputRef = useRef<HTMLInputElement | null>(null)
  const createFileRef = useRef<HTMLInputElement | null>(null)
  /** One native-draft handoff at a time for whole-draft and stage-document paths. */
  const handoffBusyRef = useRef(false)
  const runStateRef = useRef(runState)
  runStateRef.current = runState
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  const draft = useProductDraft(context, scopeKey)
  const {
    state, setState, stateRef, history, historyRef, hydratedRef, lastSavedJsonRef, savePendingRef,
    currentKey, currentKeyRef, form, updateForm, snapshot, snapshotJson, formRef, applyDraftState,
    persistSnapshot,
  } = draft
  const hostProducts = context?.products ?? []
  const hostMaterials = context?.materials ?? []
  const selectedProductRef = state.sourceId ? findReference(context?.products, state.sourceId) : null
  const knowledgeDoc = knowledgeDocOf(form)
  const verifiedRel = knowledgeDoc?.rel ?? ''
  const validation = validateProduct(form)
  const analysis = useMemo(() => normalizeAnalysisState(snapshot.analysis), [snapshot])
  const pointsStatus = useMemo(() => sellingPointsStatusOf(snapshot, analysis), [snapshot, analysis])
  const artifacts = useMemo(
    () => buildProductArtifacts(snapshot, selectedProductRef),
    [snapshot, selectedProductRef],
  )
  const draftSummary = useMemo(
    () => buildDraftSummaryText(form, analysis, pointsStatus, verifiedRel),
    [form, verifiedRel, analysis, pointsStatus],
  )
  const archiveContent = useMemo(
    () => buildProductArchiveMarkdown(snapshot, selectedProductRef),
    [snapshot, selectedProductRef],
  )

  const extraction = useProductExtraction({
    context,
    actions,
    runState,
    setRunState,
    formRef,
    updateForm,
    persistSnapshot,
    historyRef,
    currentKey,
    currentKeyRef,
    selectedProductRef,
    stateSourceId: state.sourceId,
    setNotice,
  })
  const extractionStateRef = useRef(extraction.extractState)
  extractionStateRef.current = extraction.extractState
  const docRun = useProductDocRun({
    context,
    actions,
    historyRef,
    formRef,
    updateForm,
    persistSnapshot,
    currentKey,
    currentKeyRef,
    snapshotJson,
    selectedProductRef,
    stateSourceId: state.sourceId,
    hostMaterials,
    runState,
    setRunState,
    setRunMessage,
    setRunStep,
    extractState: extraction.extractState,
    setNotice,
  })
  const selling = useProductSellingPoints({
    context,
    actions,
    historyRef,
    form,
    snapshot,
    formRef,
    snapshotJson,
    selectedProductRef,
    stateSourceId: state.sourceId,
    hostMaterials,
    updateForm,
    persistSnapshot,
    savePendingRef,
    runState,
    setRunState,
    setRunMessage,
    setRunStep,
    extractState: extraction.extractState,
    setNotice,
    currentKey,
    currentKeyRef,
  })

  const applyDraft = useCallback((raw: unknown): ProductHubForm => {
    extraction.resetExtraction()
    selling.setCandidates([])
    selling.setPointsExpanded(false)
    selling.setCandidatesExpanded(false)
    setRunStep(null)
    setRunState('idle')
    setRunMessage('')
    return applyDraftState(raw)
  }, [applyDraftState, extraction.resetExtraction, selling.setCandidates])

  const historyActions = useProductHistoryActions({
    context,
    actions,
    historyRef,
    validation,
    form,
    snapshotJson,
    lastSavedJsonRef,
    applyDraft,
    setState,
    scopeKey,
    stateSourceId: state.sourceId,
    setView,
    setNotice,
  })
  const seedImport = useProductSeedImport({
    context,
    actions,
    scopeKey,
    state,
    stateRef,
    setState,
    history,
    historyRef,
    hydratedRef,
    snapshotJson,
    setNotice,
  })
  const archive = useProductArchive({
    actions,
    form,
    formRef,
    knowledgeDoc,
    artifacts,
    selectedProductRef,
    updateForm,
    persistSnapshot,
  })
  const stageActions = useProductStageActions({
    actions,
    updateForm,
    formRef,
    analysis,
    setRunState,
    setRunMessage,
    setRunStep,
    setNotice,
  })
  const { selectAnalysisStep, editKnowledge, editInsights, startManualDoc, confirmStage } = stageActions

  const searchableProducts = useMemo(
    () => [...hostProducts, ...seedImport.seedDraftRefs],
    [hostProducts, seedImport.seedDraftRefs],
  )
  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return searchableProducts
    return searchableProducts.filter((product) => {
      const draftName = (state.drafts[product.id]?.name ?? '').toLowerCase()
      const hint = (product as { hint?: string }).hint?.toLowerCase() ?? ''
      return (
        product.label.toLowerCase().includes(q)
        || product.id.toLowerCase().includes(q)
        || draftName.includes(q)
        || hint.includes(q)
      )
    })
  }, [searchableProducts, query, state.drafts])

  const selectSource = useCallback((sourceId: string, ref: StudioReference | null) => {
    extraction.resetExtraction()
    selling.setCandidates([])
    selling.setPointsExpanded(false)
    selling.setCandidatesExpanded(false)
    setState((prev) => {
      const key = productEntryKey(sourceId)
      const existed = Boolean(prev.drafts[key])
      let next = withProductSource(prev, sourceId, ref, context)
      if (!existed) {
        const created = next.drafts[key]
        if (created) {
          const fixed: ProductForm = { ...created, materialRefIds: [] }
          next = {
            ...next,
            drafts: { ...next.drafts, [key]: fixed },
            baselines: { ...next.baselines, [key]: cloneProductForm(fixed) },
          }
        }
      }
      writeFoundationDraft(scopeKey, next)
      return next
    })
  }, [context, scopeKey, extraction.resetExtraction, selling.setCandidates, setState])

  /** 新建产品：只打开录入弹窗（粘贴介绍或添加资料），不在列表下展开大表单。 */
  const startNewProduct = useCallback(() => {
    setCreateText('')
    setCreateAttachments([])
    setCreateOpen(true)
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => {
        const el = document.getElementById('product-create-text')
        el?.focus()
      })
    }
  }, [])

  const openSupplement = useCallback(() => {
    setSupplementOpen(true)
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => nameInputRef.current?.focus())
    }
  }, [])

  /** TXT/MD 读取正文并填入录入框；其他附件只记录文件名，提示随任务另附（原型同款边界）。 */
  const handleCreateFiles = async (files: FileList | null): Promise<void> => {
    if (!files || files.length === 0) return
    const texts: string[] = []
    const others: string[] = []
    for (const file of Array.from(files)) {
      const readable = /\.(txt|md)$/i.test(file.name) || file.type.startsWith('text/')
      if (readable) {
        try { texts.push(await file.text()) } catch { others.push(file.name) }
      } else {
        others.push(file.name)
      }
    }
    if (texts.length > 0) {
      const joined = texts.join('\n\n')
      setCreateText((prev) => `${prev ? `${prev.trimEnd()}\n\n` : ''}${joined}`.slice(0, PRODUCT_INTAKE_LIMIT))
    }
    if (others.length > 0) setCreateAttachments((prev) => [...prev, ...others])
  }

  const submitCreate = (openStage: boolean): void => {
    const text = createText.trim()
    selectSource('', null)
    if (text) extraction.updateIntake(createText)
    setCreateOpen(false)
    setCreateText('')
    setCreateAttachments([])
    if (openStage) {
      selectAnalysisStep(0)
      setStageOpen(true)
    }
  }

  const toggleMaterial = (id: string): void => {
    updateForm((prev) => ({
      ...prev,
      materialRefIds: prev.materialRefIds.includes(id)
        ? prev.materialRefIds.filter((item) => item !== id)
        : [...prev.materialRefIds, id],
    }))
  }

  /* ---------------- three-stage product analysis ---------------- */

  const cancelRun = (): void => {
    if (runState === 'running') {
      docRun.cancelDocRun()
      selling.cancelSellingRun()
    }
    if (extraction.extractState === 'running') extraction.cancelExtraction()
  }

  const handleHandoff = async (): Promise<void> => {
    if (!actions?.bringToConversation) {
      const message = '当前宿主未接入「带到 AI 对话」。'
      notify(actions, message, 'warning')
      return
    }
    if (
      handoffBusyRef.current
      || runStateRef.current === 'running'
      || extractionStateRef.current === 'running'
    ) return
    handoffBusyRef.current = true
    setTargetHandoffBusy(true)
    try {
      const ok = await handoffDraft(actions, {
        pageId: 'product-hub',
        methodId: 'product-hub',
        title: `产品中心 · ${form.name || '产品草稿'}`,
        draftText: draftSummary,
        context,
        selectedItemIds: form.materialRefIds,
        mode: 'generate',
      })
      if (!mountedRef.current) return
      const message = ok ? '已将产品草稿带到 AI 对话，请在官方会话中确认发送。' : '带入 AI 对话失败，当前草稿已保留。'
      setNotice(message)
      notify(actions, message, ok ? 'ok' : 'error')
    } catch {
      if (!mountedRef.current) return
      const message = '带入 AI 对话失败，当前草稿已保留。'
      setNotice(message)
      notify(actions, message, 'error')
    } finally {
      handoffBusyRef.current = false
      if (mountedRef.current) setTargetHandoffBusy(false)
    }
  }

  const handleDocTarget = async (
    artifactKey: ProductDocTargetKey,
    excerpt: string,
    mode: 'selection' | 'whole',
  ): Promise<{ readonly ok: boolean; readonly message: string }> => {
    const busy = handoffBusyRef.current
      || runStateRef.current === 'running'
      || extractionStateRef.current === 'running'
    if (busy) {
      return { ok: false, message: '正在执行或已有一份产品草稿带入进行中，请稍候再试；当前文档与确认状态保持不变。' }
    }
    handoffBusyRef.current = true
    setTargetHandoffBusy(true)
    try {
      return await handoffProductDocTarget(
        {
          actions,
          context,
          productName: formRef.current.name,
          running: false,
          getDoc: (key) => {
            const latest = normalizeAnalysisState(formRef.current.analysis)
            return key === 'knowledge' ? latest.knowledge : latest.insights
          },
        },
        artifactKey,
        excerpt,
        mode,
      )
    } catch {
      return { ok: false, message: '未能把这份阶段文档带到原生对话；当前文档与确认状态保持不变。' }
    } finally {
      handoffBusyRef.current = false
      if (mountedRef.current) setTargetHandoffBusy(false)
    }
  }

  const handleSellingPointTarget = async (
    target: ProductSellingPointTarget,
  ): Promise<{ readonly ok: boolean; readonly message: string }> => {
    if (
      handoffBusyRef.current
      || runStateRef.current === 'running'
      || extractionStateRef.current === 'running'
    ) {
      return { ok: false, message: '正在执行或已有一份产品草稿带入进行中，请稍候再试；当前卖点、依据与候选保持不变。' }
    }
    handoffBusyRef.current = true
    setTargetHandoffBusy(true)
    try {
      return await handoffProductSellingPointTarget(
        {
          actions,
          context,
          productName: formRef.current.name,
          running: false,
        },
        target,
      )
    } catch {
      return { ok: false, message: '未能把这条卖点的修改位置带到原生对话；当前卖点、依据与候选保持不变。' }
    } finally {
      handoffBusyRef.current = false
      if (mountedRef.current) setTargetHandoffBusy(false)
    }
  }

  const handleExtractionTarget = async (
    target: ProductExtractionTarget,
  ): Promise<{ readonly ok: boolean; readonly message: string }> => {
    if (
      handoffBusyRef.current
      || runStateRef.current === 'running'
      || extractionStateRef.current === 'running'
    ) {
      return { ok: false, message: '正在执行或已有一份产品草稿带入进行中，请稍候再试；候选、勾选与草稿保持不变。' }
    }
    handoffBusyRef.current = true
    setTargetHandoffBusy(true)
    try {
      return await handoffProductExtractionTarget(
        {
          actions,
          context,
          productName: formRef.current.name,
          currentKey,
          sourceText: formRef.current.intake?.text ?? '',
          batch: extraction.extractBatch,
          running: false,
        },
        target,
      )
    } catch {
      return { ok: false, message: '未能把这条识别候选的修改位置带到原生对话；候选、勾选与草稿保持不变。' }
    } finally {
      handoffBusyRef.current = false
      if (mountedRef.current) setTargetHandoffBusy(false)
    }
  }

  const handleSaveClick = (event?: FormEvent): void => {
    event?.preventDefault()
    void historyActions.saveCurrentVersion()
  }

  const handleExportArtifact = (key: ProductArtifactKey): void => {
    const artifact = artifacts[key]
    if (!artifact.produced || !artifact.markdown.trim()) {
      notify(actions, `「${artifact.title}」尚未产出，暂不能导出。`, 'warning')
      return
    }
    const ok = downloadMarkdownFile(artifact.fileName, artifact.markdown)
    const message = ok
      ? `已导出「${artifact.title}」Markdown：${artifact.fileName}`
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

  const changeSellingPoint = (id: string, patch: { readonly text?: string; readonly evidence?: string }): void => {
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

  const productRows: ProductListRow[] = buildProductRows({
    drafts: state.drafts,
    versions: state.versions,
    filteredProducts,
    hostProducts,
  }).map((row) => {
    // 图片仅展示层：按 seedId 匹配种子图，host 已带图优先，不写入草稿 JSON。
    if (row.image) return row
    const seedImage = seedImageForId(row.key) ?? seedImageForId(row.sourceId)
    return seedImage ? { ...row, image: seedImage } : row
  })

  const materialRefList = form.materialRefIds
    .map((id) => hostMaterials.find((ref) => ref.id === id))
    .filter((ref): ref is StudioReference => Boolean(ref))
  const materialSourceText = materialSourceTextOf(materialRefList, form.materialRefIds)
  const supplementSummary = supplementSummaryOf(form, verifiedRel)
  const profileState = profileStateOf(analysis, pointsStatus, confirmedCountOf(analysis), filledPointCount(form))
  const stageSummaries = buildStageSummaries({
    form,
    analysis,
    pointsStatus,
    artifacts,
    handlers: {
      onExport: handleExportArtifact,
      onArchive: (mode, target) => archive.openArchiveDialog(mode, target),
    },
  })
  const activeArchiveDoc = archive.archiveTarget === 'legacy'
    ? knowledgeDoc
    : (form.artifactDocs?.[archive.archiveTarget] ?? null)
  const activeArchiveContent = archive.archiveTarget === 'legacy'
    ? archiveContent
    : artifacts[archive.archiveTarget].markdown
  const activeArtifactTitle = archive.archiveTarget === 'legacy' ? '' : artifacts[archive.archiveTarget].title
  const currentRow = findCurrentRow(productRows, currentKey)
  const runPrefix = runPrefixOf(runState)
  const libraryEmpty = searchableProducts.length === 0
  const currentProductName = form.name.trim() || selectedProductRef?.label || currentRow?.label || '未命名产品'

  return (
    <RestoredRoot pageId="product-hub" className="wb-ui ph-studio" labelledBy={titleId}>
      <RestoredHeader
        title="产品中心"
        titleId={titleId}
        aiStatus={docRun.connected ? 'ready' : 'unavailable'}
        aiStatusTitle={docRun.connected ? '已连接 AI 执行' : docRun.aiReason}
        leading={
          <StudioViewSwitch view={view} onChange={setView} historyCount={history.entries.length} ariaLabel="产品中心视图" />
        }
        compact={<StudioViewCompactSelect view={view} onChange={setView} historyCount={history.entries.length} ariaLabel="产品中心视图" />}
        actions={
          view === 'history' ? (
            <Button variant="secondary" size="sm" onClick={startNewProduct}>
              + 新建产品
            </Button>
          ) : undefined
        }
        onBack={actions?.onBack}
      />
      <RestoredBody>
        <StudioToastStack
          items={context?.studioStorage && (history.conflict || (history.error && history.status !== 'unavailable')) ? [{
            id: 'product-hub-persist-error',
            tone: 'error',
            text: `草稿保存状态：${history.conflict
              ? '草稿已在其他窗口更新，当前页面修改未覆盖它；请先把修改保存为历史版本或重试读取。'
              : history.error}`,
            ...(history.status === 'error' ? {
              actionLabel: '重试读取',
              onAction: () => void history.reload(),
            } : {}),
          }] : []}
        />
        <div
          className="ph-wrap"
          data-redesign-page="product-hub"
          onCompositionStart={() => setComposing(true)}
          onCompositionEnd={() => setComposing(false)}
        >
          {view === 'history' ? (
            <StudioHistoryView
              pageId="product-hub"
              pageLabel="产品中心"
              entries={history.entries}
              status={history.status}
              error={history.error}
              saving={history.saving}
              conflict={history.conflict}
              onRetry={() => void history.reload()}
              onSaveCurrent={() => void historyActions.saveCurrentVersion()}
              onRestore={historyActions.restoreEntry}
              onAdopt={(entry) => void historyActions.adoptEntry(entry)}
              onContinue={historyActions.handleContinue}
              onReference={(entry) => void historyActions.handleReference(entry)}
              onDelete={(id) => void historyActions.handleDeleteEntry(id)}
              onClear={() => void historyActions.handleClearHistory()}
            />
          ) : (
            <div className="ph-work">
              <ProductStudioHero
                libraryEmpty={libraryEmpty}
                productCount={searchableProducts.length}
                currentName={currentProductName}
                profileLabel={profileState.label}
                profileTone={profileState.tone}
                confirmedStages={profileState.confirmedStages}
                supplementSummary={supplementSummary}
                connected={docRun.connected}
                aiReason={docRun.aiReason}
                onNewProduct={startNewProduct}
              />
              {libraryEmpty ? (
                <ProductStartPanel
                  pendingSeedCount={seedImport.pendingSeedCount}
                  seedImporting={seedImport.seedImporting}
                  onNewProduct={startNewProduct}
                  onImportSeeds={() => void seedImport.runSeedImport('manual')}
                />
              ) : null}
              <ProductListPanel
                hostCount={hostProducts.length}
                searchableCount={searchableProducts.length}
                filteredCount={filteredProducts.length}
                query={query}
                onQueryChange={setQuery}
                pendingSeedCount={seedImport.pendingSeedCount}
                seedImporting={seedImport.seedImporting}
                onImportSeeds={() => void seedImport.runSeedImport('manual')}
                onNewProduct={startNewProduct}
                rows={productRows}
                currentKey={currentKey}
                hasDraft={(row) => Boolean(state.drafts[row.key])}
                onRowClick={(row) => {
                  if (row.sourceId !== state.sourceId) selectSource(row.sourceId, row.ref)
                }}
              />
              <ProductProfilePanel
                form={form}
                selectedProductRef={selectedProductRef}
                currentRow={currentRow}
                profileState={profileState}
                supplementSummary={supplementSummary}
                stageSummaries={stageSummaries}
                onOpenSummary={handleOpenSummary}
                onOpenPrev={(step) => selectAnalysisStep(step)}
                onOpenSupplement={openSupplement}
                onOpenSource={() => setSourceOpen(true)}
              />
              {notice ? <p className="ph-notice" role="status" aria-live="polite">{notice}</p> : null}
              <StudioActionBar className="ph-actionBar">
                <span className="ph-hint ph-actionHint" data-product-ai-state={docRun.connected ? 'ready' : 'unavailable'}>
                  {docRun.connected
                    ? 'AI 执行已就绪：三阶段结果均由当前空间官方会话真实生成并回填，本页不伪造模型输出。'
                    : docRun.aiReason}
                </span>
                <Button variant="primary" onClick={() => handleSaveClick()}>
                  保存为历史版本
                </Button>
                {actions?.bringToConversation ? (
                  <Button
                    variant="secondary"
                    disabled={runState === 'running' || targetHandoffBusy}
                    onClick={() => void handleHandoff()}
                  >
                    {targetHandoffBusy ? '正在带入…' : '仅带到 AI 对话'}
                  </Button>
                ) : null}
                {runState === 'running' ? (
                  <Button variant="secondary" onClick={cancelRun}>
                    取消执行
                  </Button>
                ) : null}
              </StudioActionBar>
            </div>
          )}

          {supplementOpen ? (
            <ProductSupplementDialog
              form={form}
              verifiedRel={verifiedRel}
              hostMaterials={hostMaterials}
              nameInputRef={nameInputRef}
              intake={{
                text: form.intake?.text ?? '',
                maxLength: PRODUCT_INTAKE_LIMIT,
                connected: docRun.connected,
                unavailableReason: docRun.aiReason,
                blockedReason: runState === 'running' ? '当前有 AI 生成进行中，请等待完成或先取消' : undefined,
                runState: extraction.extractState,
                runMessage: extraction.extractMessage,
                batch: extraction.extractBatch,
                existingValueOf: (field) => extractionCurrentValue(form, field),
                onTextChange: extraction.updateIntake,
                onExtract: () => void extraction.runProductExtraction(),
                onCancel: extraction.cancelExtraction,
                onToggle: extraction.toggleExtractCandidate,
                onUpdate: extraction.updateExtractCandidate,
                onSelectAll: extraction.selectAllExtractCandidates,
                onApply: () => void extraction.applyExtraction(),
                onDismiss: extraction.dismissExtraction,
                targetBusy: targetHandoffBusy,
                onTarget: typeof actions?.bringToConversation === 'function' ? handleExtractionTarget : undefined,
              }}
              onFieldChange={(field, value) => updateForm((prev) => ({ ...prev, [field]: value }))}
              onToggleMaterial={toggleMaterial}
              onClose={() => setSupplementOpen(false)}
            />
          ) : null}

          {createOpen ? (
            <CreateProductDialog
              createText={createText}
              createAttachments={createAttachments}
              maxLength={PRODUCT_INTAKE_LIMIT}
              createFileRef={createFileRef}
              onTextChange={setCreateText}
              onFilesSelected={(files) => void handleCreateFiles(files)}
              onCreateDraft={() => submitCreate(false)}
              onStartAnalysis={() => submitCreate(true)}
              onClose={() => setCreateOpen(false)}
            />
          ) : null}

          {sourceOpen ? (
            <ProductSourceDialog
              selectedProductRef={selectedProductRef}
              materialSourceText={materialSourceText}
              knowledgeDoc={knowledgeDoc}
              knowledgeMessage={archive.knowledgeMessage}
              form={form}
              onClose={() => setSourceOpen(false)}
              onArchiveCreate={() => {
                setSourceOpen(false)
                archive.openArchiveDialog('create')
              }}
            />
          ) : null}

          {stageOpen ? (
            <Dialog
              open={true}
              title={`${form.name.trim() || '产品'} · ${ARTIFACT_TITLES[analysis.activeStep]}`}
              onClose={() => setStageOpen(false)}
              closeLabel="关闭阶段详情"
            >
              <StudioSteps
                steps={ANALYSIS_STEP_LABELS}
                active={analysis.activeStep}
                onSelect={selectAnalysisStep}
              />
              {runState !== 'idle' || runMessage ? (
                <p
                  className="ph-run"
                  role={runState === 'error' ? 'alert' : 'status'}
                  aria-live="polite"
                  data-product-extract-state={runState}
                  data-product-run-step={runStep ?? ''}
                >
                  {runPrefix}{runMessage}
                </p>
              ) : null}
              {analysis.activeStep === 0 ? (
                <ProductDocStage
                  step={0}
                  doc={analysis.knowledge}
                  knowledgeConfirmed={Boolean(analysis.knowledge?.confirmed)}
                  archivedDoc={form.artifactDocs?.knowledge ?? null}
                  connected={docRun.connected}
                  aiReason={docRun.aiReason}
                  runState={runState}
                  runStep={runStep}
                  extractState={extraction.extractState}
                  targetBusy={targetHandoffBusy}
                  onEdit={editKnowledge}
                  onStartManual={() => startManualDoc(0)}
                  onGenerate={() => void docRun.runDocStage(0)}
                  onConfirm={() => confirmStage(0)}
                  onNext={() => selectAnalysisStep(1)}
                  onCancel={cancelRun}
                  onTargetDoc={typeof actions?.bringToConversation === 'function' ? handleDocTarget : undefined}
                />
              ) : null}
              {analysis.activeStep === 1 ? (
                <ProductDocStage
                  step={1}
                  doc={analysis.insights}
                  knowledgeConfirmed={Boolean(analysis.knowledge?.confirmed)}
                  archivedDoc={form.artifactDocs?.insights ?? null}
                  connected={docRun.connected}
                  aiReason={docRun.aiReason}
                  runState={runState}
                  runStep={runStep}
                  extractState={extraction.extractState}
                  targetBusy={targetHandoffBusy}
                  onEdit={editInsights}
                  onStartManual={() => startManualDoc(1)}
                  onGenerate={() => void docRun.runDocStage(1)}
                  onConfirm={() => confirmStage(1)}
                  onNext={() => selectAnalysisStep(2)}
                  onCancel={cancelRun}
                  onTargetDoc={typeof actions?.bringToConversation === 'function' ? handleDocTarget : undefined}
                />
              ) : null}
              {analysis.activeStep === 2 ? (
                <ProductSellingPointsStage
                  form={form}
                  analysis={analysis}
                  pointsStatus={pointsStatus}
                  pointsArtifact={artifacts.points}
                  connected={docRun.connected}
                  aiReason={docRun.aiReason}
                  runState={runState}
                  runStep={runStep}
                  extractState={extraction.extractState}
                  targetBusy={targetHandoffBusy}
                  candidates={selling.candidates}
                  pointsExpanded={selling.pointsExpanded}
                  candidatesExpanded={selling.candidatesExpanded}
                  onPointsExpandedChange={selling.setPointsExpanded}
                  onCandidatesExpandedChange={selling.setCandidatesExpanded}
                  onAddPoint={addSellingPoint}
                  onChangePoint={changeSellingPoint}
                  onRemovePoint={removeSellingPoint}
                  onConfirm={() => confirmStage(2)}
                  onExtract={() => void selling.handleExtract()}
                  onCancel={cancelRun}
                  onToggleCandidate={selling.toggleCandidate}
                  onUpdateCandidate={selling.updateCandidate}
                  onRemoveCandidate={selling.removeCandidate}
                  onAdopt={() => void selling.adoptCandidates()}
                  onDismissCandidates={selling.dismissCandidates}
                  onTargetSellingPoint={typeof actions?.bringToConversation === 'function' ? handleSellingPointTarget : undefined}
                />
              ) : null}
            </Dialog>
          ) : null}

          {archive.archiveOpen ? (
            <ProductArchiveDialog
              archiveTarget={archive.archiveTarget}
              archiveMode={archive.archiveMode}
              activeArchiveDoc={activeArchiveDoc}
              activeArchiveContent={activeArchiveContent}
              activeArtifactTitle={activeArtifactTitle}
              archiveDir={archive.archiveDir}
              archiveName={archive.archiveName}
              knowledgeError={archive.knowledgeError}
              archiveBusy={archive.archiveBusy}
              onDirChange={archive.setArchiveDir}
              onNameChange={archive.setArchiveName}
              onCancel={archive.cancelArchiveDialog}
              onConfirm={() => void archive.confirmArchive()}
            />
          ) : null}
        </div>
      </RestoredBody>
    </RestoredRoot>
  )
}

export default RestoredProductHubStudio
