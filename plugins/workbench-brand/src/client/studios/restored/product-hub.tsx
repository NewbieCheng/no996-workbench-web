/**
 * Streamlined 产品中心 (product-hub) sharing RestoredHeader single-row topbar.
 *
 * 本页维护的是创作草稿：表单通过 StudioHistory 自动暂存到当前空间的业务存储，
 * 手动版本进入本页历史。知识库归档是独立、显式确认的动作，经当前空间的
 * Knowledge Host 写入并回读验证；未接入 MyBrain 写入。
 * 产品中心同时承载「三阶段产品分析」：产品知识母文档（product-hub:knowledge）
 * → 用户画像与消费场景（product-hub:insights）→ 核心卖点（product-hub:generate）
 * 与定位结论（position:generate / position:rewrite）。每一阶段只读取本轮
 * completed 结果，且必须由用户核对/编辑并确认后才能进入下一阶段；AI 结果
 * 先回填阶段卡片，用户确认前不会自动进入下一步。本页不伪造模型响应。
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react'
import {
  AlertTriangle,
  Check,
  FileText,
  Plus,
  RefreshCw,
  Sparkles,
  Target,
  Trash2,
  Users,
} from 'lucide-react'
import restoredCss from './shared/restored.css'
import visualCss from './visual-studios.css'
import positionCss from './position.css'
import {
  RestoredBody,
  RestoredHeader,
  RestoredRoot,
  RestoredTopbarButton,
  handoffDraft,
  notify,
  useRestoredStyle,
} from './shared/restored.tsx'
import {
  StudioHistoryView,
  StudioViewCompactSelect,
  StudioViewSwitch,
  useStudioHistory,
  useStudioDeliveryHistoryFocus,
  type StudioHistoryEntry,
  type StudioViewMode,
} from './shared/history.tsx'
import { StudioAssetMenu } from './shared/StudioAssetMenu.tsx'
import { StudioModalOverlay, StudioToastStack } from './shared/StudioToast.tsx'
import {
  StudioActionBar,
  StudioCloseButton,
  StudioDataTable,
  StudioFormField,
  StudioSection,
  StudioSteps,
} from './shared/studio-ui.tsx'
import {
  MAX_SELLING_POINTS,
  PRODUCT_LIMITS,
  cloneProductForm,
  createProductState,
  findReference,
  formatSellingPoints,
  nextFoundationId,
  productEntryKey,
  validateProduct,
  withProductSource,
  type ProductForm,
  type ProductLocalState,
} from '../pages/foundation-model.ts'
import {
  readFoundationDraft,
  rememberFoundationProductChoice,
  writeFoundationDraft,
} from '../pages/foundation-store.ts'
import { studioScopeKey } from '../draftStore.ts'
import { studioBinding, submitStudioAction } from '../studio-action.ts'
import { createStudioKnowledgeClient } from '../../studio-knowledge.ts'
import type {
  StudioExecutionInput,
  StudioFormState,
  StudioPageProps,
  StudioReference,
} from '../types.ts'
import {
  ANALYSIS_PROMPTS,
  ANALYSIS_STEP_LABELS,
  EMPTY_PRODUCT_FORM,
  POSITION_CHAPTERS,
  STAGE_DOC_LABELS,
} from './product-hub/options.ts'
import {
  aiSourceOf,
  analysisMetaOf,
  archiveDefaultBaseName,
  buildProductArchiveMarkdown,
  buildProductFactsText,
  buildProductRows,
  chapterIdOf,
  clampText,
  composePositionReportText,
  confirmedCountOf,
  confirmedUpstreamText,
  describeKnowledgeError,
  explicitMaterialIdsOf,
  extractVerifiedKnowledgeDoc,
  filledPointCount,
  formatAnalysisTime,
  historySummaryOf,
  historyTitleOf,
  knowledgeDocOf,
  manualStageSkeleton,
  normalizeAnalysisState,
  normalizeProductForm,
  outcomeIssueOf,
  positioningProductText,
  verifiedDocFromReceipt,
} from './product-hub/model.ts'
import {
  PRODUCT_TABLE_EMPTY_TEXT,
  buildProductColumns,
  productRowKey,
} from './product-hub/columns.tsx'
import type {
  AnalysisDoc,
  AnalysisStep,
  ExtractState,
  ProductAnalysisState,
  ProductHubForm,
  ProductListRow,
  SellingPointCandidate,
  VerifiedKnowledgeDoc,
} from './product-hub/types.ts'

function createInitialProductState(context: StudioPageProps['context'], scopeKey: string): ProductLocalState {
  const saved = readFoundationDraft<ProductLocalState>(scopeKey)
  if (saved && saved.drafts && typeof saved.drafts === 'object') return saved
  const base = createProductState(context)
  const key = productEntryKey(base.sourceId)
  const seed: ProductForm = {
    ...(base.drafts[key] ?? EMPTY_PRODUCT_FORM),
    materialRefIds: explicitMaterialIdsOf(context),
  }
  return {
    ...base,
    drafts: { ...base.drafts, [key]: seed },
    baselines: { ...base.baselines, [key]: cloneProductForm(seed) },
  }
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export function RestoredProductHubStudio({ context, actions, injectStyle = true }: StudioPageProps) {
  const titleId = useId()
  useRestoredStyle('product-hub', injectStyle === false ? '' : `${restoredCss}\n${visualCss}\n${positionCss}`)

  const scopeKey = useMemo(
    () => studioScopeKey('product-hub', { spaceId: context?.spaceId, projectId: context?.projectId }),
    [context?.spaceId, context?.projectId],
  )
  const [state, setState] = useState<ProductLocalState>(() => createInitialProductState(context, scopeKey))
  const [view, setView] = useState<StudioViewMode>('work')
  useStudioDeliveryHistoryFocus('product-hub', () => setView('history'))
  const [query, setQuery] = useState('')
  const [notice, setNotice] = useState('')
  const [runState, setRunState] = useState<ExtractState>('idle')
  const [runMessage, setRunMessage] = useState('')
  const [runStep, setRunStep] = useState<AnalysisStep | null>(null)
  const [reportTab, setReportTab] = useState<string>('chapter-1')
  const [candidates, setCandidates] = useState<SellingPointCandidate[]>([])
  const [composing, setComposing] = useState(false)
  const [archiveOpen, setArchiveOpen] = useState(false)
  const [archiveMode, setArchiveMode] = useState<'create' | 'update'>('create')
  const [archiveDir, setArchiveDir] = useState('02-项目资料')
  const [archiveName, setArchiveName] = useState('')
  const [archiveBusy, setArchiveBusy] = useState(false)
  const [knowledgeError, setKnowledgeError] = useState('')
  const [knowledgeMessage, setKnowledgeMessage] = useState('')
  const abortRef = useRef<AbortController | null>(null)
  const hydratedRef = useRef(false)
  const lastSavedJsonRef = useRef('')
  const savePendingRef = useRef(false)
  const queuedSnapshotRef = useRef<{ json: string; data: ProductHubForm; source?: StudioHistoryEntry<ProductHubForm>['source'] } | null>(null)

  const history = useStudioHistory<ProductHubForm>(context, 'product-hub')
  const historyRef = useRef(history)
  historyRef.current = history

  const adapterStatus = context?.execution?.status() ?? null
  const connected = adapterStatus?.state === 'ready'
  const aiReason = adapterStatus?.reason || '当前宿主未提供可用的 AI 执行入口；可先手写内容或仅带到 AI 对话。'
  const currentKey = productEntryKey(state.sourceId)
  const currentKeyRef = useRef(currentKey)
  currentKeyRef.current = currentKey
  const form = (state.drafts[currentKey] ?? EMPTY_PRODUCT_FORM) as ProductHubForm
  const hostProducts = context?.products ?? []
  const hostMaterials = context?.materials ?? []
  const selectedProductRef = state.sourceId ? findReference(context?.products, state.sourceId) : null
  const knowledgeDoc = knowledgeDocOf(form)
  const verifiedRel = knowledgeDoc?.rel ?? ''

  const updateForm = useCallback(
    (updater: (prev: ProductHubForm) => ProductHubForm) => {
      setState((prev) => {
        const key = productEntryKey(prev.sourceId)
        const base = (prev.drafts[key] ?? EMPTY_PRODUCT_FORM) as ProductHubForm
        const nextForm = updater(base)
        const next: ProductLocalState = {
          ...prev,
          drafts: { ...prev.drafts, [key]: nextForm },
        }
        writeFoundationDraft(scopeKey, next)
        return next
      })
    },
    [scopeKey],
  )

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return hostProducts
    return hostProducts.filter((product) => product.label.toLowerCase().includes(q) || product.id.toLowerCase().includes(q))
  }, [hostProducts, query])

  const validation = validateProduct(form)

  const snapshot = useMemo<ProductHubForm>(() => normalizeProductForm(form), [form])
  const snapshotJson = useMemo(() => JSON.stringify(snapshot), [snapshot])
  const initialSnapshotJsonRef = useRef(snapshotJson)
  const formRef = useRef<ProductHubForm>(snapshot)
  formRef.current = snapshot
  const analysis = useMemo(() => normalizeAnalysisState(snapshot.analysis), [snapshot])

  const draftSummary = useMemo(() => {
    const base = [
      `产品名称：${form.name || '（未填）'}`,
      `核心卖点：\n${formatSellingPoints(form.sellingPoints)}`,
      form.specs ? `规格：${form.specs}` : '',
      form.price ? `价格口径：${form.price}` : '',
      form.certificates ? `证书 / 资质：${form.certificates}` : '',
      verifiedRel ? `已验证知识库母文档：${verifiedRel}` : '',
      form.materialRefIds.length > 0 ? `草稿引用素材 ID：${form.materialRefIds.join('、')}` : '',
    ].filter(Boolean).join('\n')
    const stageDocs = [
      analysis.knowledge?.content.trim()
        ? `【产品知识母文档${analysis.knowledge.confirmed ? '（已确认）' : '（待确认）'}】\n${analysis.knowledge.content.trim()}`
        : '',
      analysis.insights?.content.trim()
        ? `【用户画像与消费场景${analysis.insights.confirmed ? '（已确认）' : '（待确认）'}】\n${analysis.insights.content.trim()}`
        : '',
      analysis.position
        ? `【定位结论${analysis.positionConfirmed ? '（已确认）' : '（待确认）'}】\n${analysis.position.rawText}`
        : '',
    ].filter(Boolean).join('\n\n')
    return clampText([base, stageDocs].filter(Boolean).join('\n\n'), 18000)
  }, [form, verifiedRel, analysis])

  const archiveContent = useMemo(
    () => buildProductArchiveMarkdown(snapshot, selectedProductRef),
    [snapshot, selectedProductRef],
  )

  const applyDraft = useCallback((raw: unknown): ProductHubForm => {
    setCandidates([])
    setReportTab('chapter-1')
    setRunStep(null)
    setRunState('idle')
    setRunMessage('')
    const next = normalizeProductForm(raw)
    setState((prev) => {
      const key = productEntryKey(prev.sourceId)
      const updated: ProductLocalState = {
        ...prev,
        drafts: { ...prev.drafts, [key]: cloneProductForm(next) },
        baselines: { ...prev.baselines, [key]: cloneProductForm(next) },
      }
      writeFoundationDraft(scopeKey, updated)
      return updated
    })
    lastSavedJsonRef.current = JSON.stringify(next)
    return next
  }, [scopeKey])

  // Hydrate once from the durable draft without clobbering edits made before load finished.
  useEffect(() => {
    if (hydratedRef.current || history.status !== 'ready') return
    const remote = history.draft?.data
    if (remote && snapshotJson === initialSnapshotJsonRef.current) {
      applyDraft(remote)
    } else if (remote) {
      lastSavedJsonRef.current = ''
    } else {
      lastSavedJsonRef.current = snapshotJson
    }
    hydratedRef.current = true
  }, [history.status, history.draft, snapshotJson, applyDraft])

  const persistSnapshot = useCallback(async (
    json: string,
    data: ProductHubForm,
    source?: StudioHistoryEntry<ProductHubForm>['source'],
  ): Promise<boolean> => {
    if (savePendingRef.current) {
      queuedSnapshotRef.current = { json, data, source }
      return false
    }
    savePendingRef.current = true
    try {
      let currentJson = json
      let currentData = data
      let currentSource = source
      let allOk = true
      for (;;) {
        const controller = historyRef.current
        if (controller.status !== 'ready' || controller.conflict) {
          allOk = false
          break
        }
        const ok = await controller.saveDraft(
          'product-hub:current',
          historyTitleOf(currentData),
          currentData,
          historySummaryOf(currentData),
          currentSource,
        )
        if (ok) lastSavedJsonRef.current = currentJson
        else allOk = false
        const queued = queuedSnapshotRef.current
        queuedSnapshotRef.current = null
        if (!ok || !queued || queued.json === lastSavedJsonRef.current) break
        currentJson = queued.json
        currentData = queued.data
        currentSource = queued.source
      }
      return allOk
    } finally {
      savePendingRef.current = false
    }
  }, [])

  useEffect(() => {
    if (!context?.studioStorage || history.status !== 'ready' || !hydratedRef.current) return undefined
    if (history.conflict || composing || snapshotJson === lastSavedJsonRef.current) return undefined
    const timer = setTimeout(() => {
      void persistSnapshot(snapshotJson, snapshot, { kind: 'manual' })
    }, 1000)
    return () => clearTimeout(timer)
  }, [snapshotJson, snapshot, history.status, history.conflict, composing, context?.studioStorage, persistSnapshot])

  const selectSource = useCallback((sourceId: string, ref: StudioReference | null) => {
    setCandidates([])
    setReportTab('chapter-1')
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
  }, [context, scopeKey])

  const toggleMaterial = (id: string): void => {
    updateForm((prev) => ({
      ...prev,
      materialRefIds: prev.materialRefIds.includes(id)
        ? prev.materialRefIds.filter((item) => item !== id)
        : [...prev.materialRefIds, id],
    }))
  }

  /* ---------------- persistence actions ---------------- */

  const saveCurrentVersion = async (): Promise<boolean> => {
    if (!validation.ok) {
      const message = validation.error || '请先填写产品名称。'
      setNotice(message)
      notify(actions, message, 'warning')
      return false
    }
    if (!context?.studioStorage) {
      const message = '当前未连接业务存储，未保存为历史版本；内容仍保留在页面。'
      setNotice(message)
      notify(actions, message, 'warning')
      return false
    }
    const controller = historyRef.current
    if (controller.status === 'loading') {
      const message = '正在读取当前空间的草稿与历史，请稍候再保存。'
      setNotice(message)
      return false
    }
    if (controller.status !== 'ready') {
      const message = '当前业务存储不可用，未保存为历史版本；内容仍保留在页面。'
      setNotice(message)
      notify(actions, message, 'error')
      return false
    }
    const data = normalizeProductForm(form)
    const saved = await controller.save(
      historyTitleOf(data),
      data,
      `${historySummaryOf(data)} · 手动保存`,
      { kind: 'manual' },
    )
    if (!saved) {
      const message = '保存失败，当前内容仍保留在页面，请稍后重试。'
      setNotice(message)
      notify(actions, message, 'error')
      return false
    }
    setState((prev) => {
      const key = productEntryKey(prev.sourceId)
      const next: ProductLocalState = {
        ...prev,
        baselines: { ...prev.baselines, [key]: cloneProductForm(data) },
        versions: { ...prev.versions, [key]: (prev.versions[key] ?? 0) + 1 },
      }
      writeFoundationDraft(scopeKey, next)
      return next
    })
    rememberFoundationProductChoice(scopeKey, state.sourceId)
    const message = '已保存到当前空间的创作历史（手动版本）；未写入知识库或 MyBrain。'
    setNotice(message)
    notify(actions, message, 'ok')
    return true
  }

  const restoreEntry = (entry: StudioHistoryEntry<ProductHubForm>): void => {
    if (
      typeof window !== 'undefined'
      && snapshotJson !== lastSavedJsonRef.current
      && !window.confirm('当前页面有未保存修改。恢复为创作副本会替换当前页面内容，原历史版本不会改变。继续吗？')
    ) {
      return
    }
    applyDraft(entry.data)
    setView('work')
    setNotice('已恢复为当前页面副本；原历史版本保持不变。')
    notify(actions, '已恢复为当前页面副本；原历史版本保持不变。', 'info')
  }

  const adoptEntry = async (entry: StudioHistoryEntry<ProductHubForm>): Promise<void> => {
    const adopted = normalizeProductForm(entry.data)
    applyDraft(adopted)
    const ok = await historyRef.current.save(
      `${adopted.name.trim() || '产品草稿'} · 采用版本`,
      adopted,
      `${historySummaryOf(adopted)} · 采用历史版本为新版`,
      { kind: 'restored', ...(entry.source?.sessionId ? { sessionId: entry.source.sessionId } : {}) },
    )
    setView('work')
    if (ok) {
      const message = '已采用为新的历史版本；旧版本仍保留。'
      setNotice(message)
      notify(actions, message, 'ok')
    } else {
      const message = '采用版本保存失败，当前页面仍保留恢复内容。'
      setNotice(message)
      notify(actions, message, 'error')
    }
  }

  const handleContinue = (entry: StudioHistoryEntry<ProductHubForm>): void => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.openSession) {
      notify(actions, '这条记录没有可打开的原会话；可恢复版本继续编辑。', 'warning')
      return
    }
    const opened = actions.openSession(sessionId, '产品中心 · 历史原会话')
    notify(actions, opened ? '已打开该版本的原会话，未新增消息。' : '未能打开原会话，请确认它仍可用。', opened ? 'info' : 'error')
  }

  const handleReference = async (entry: StudioHistoryEntry<ProductHubForm>): Promise<void> => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.referenceResult) {
      notify(actions, '这条记录没有可引用的原会话，无法自动引用。', 'warning')
      return
    }
    const old = normalizeProductForm(entry.data)
    const filled = old.sellingPoints.filter((point) => point.text.trim() || point.evidence.trim())
    const lines = [
      old.name.trim(),
      ...filled.map((point, index) => {
        const text = point.text.trim() || '（卖点内容空白）'
        const evidence = point.evidence.trim()
        return `${index + 1}. ${text}${evidence ? `（依据：${evidence}）` : ''}`
      }),
    ].filter(Boolean)
    const content = lines.join('\n').trim()
    if (!content) {
      notify(actions, '这条历史记录没有可引用的产品卖点内容。', 'warning')
      return
    }
    const result = await actions.referenceResult(sessionId, content)
    notify(
      actions,
      result === 'referenced'
        ? '已将产品卖点放入原会话的官方输入框，尚未发送。'
        : result === 'copied'
          ? '已打开原会话并复制产品卖点，请在官方输入框粘贴后由你发送。'
          : '未能引用产品卖点，可恢复版本后手动复制。',
      result === 'failed' ? 'error' : 'info',
    )
  }

  const handleDeleteEntry = async (id: string): Promise<void> => {
    const ok = await historyRef.current.remove(id)
    notify(actions, ok ? '已删除该历史版本；当前草稿和原会话不受影响。' : '删除失败，原记录仍保留。', ok ? 'info' : 'error')
  }

  const handleClearHistory = async (): Promise<void> => {
    if (typeof window !== 'undefined' && !window.confirm('清空本页的历史版本？当前草稿和原会话不会被删除。')) return
    const ok = await historyRef.current.clear()
    notify(actions, ok ? '已清空本页历史版本。' : '清空失败，原记录仍保留。', ok ? 'info' : 'error')
  }

  /* ---------------- three-stage product analysis ---------------- */

  const materialRefsFor = (base: ProductHubForm): StudioReference[] =>
    base.materialRefIds
      .map((id) => hostMaterials.find((ref) => ref.id === id))
      .filter((ref): ref is StudioReference => Boolean(ref))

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
      return {
        ...prev,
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
      return {
        ...prev,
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
    updateAnalysis((prev) => (
      step === 0
        ? {
            ...prev,
            knowledge: doc,
            insights: prev.insights ? { ...prev.insights, confirmed: false, stale: true } : null,
            positionConfirmed: false,
            ...(prev.position ? { positionStale: true } : {}),
            activeStep: 0,
          }
        : {
            ...prev,
            insights: doc,
            positionConfirmed: false,
            ...(prev.position ? { positionStale: true } : {}),
            activeStep: 1,
          }
    ))
  }

  const editPositionChapter = (chapterId: string, content: string): void => {
    updateAnalysis((prev) => {
      if (!prev.position) return prev
      const chapters = prev.position.chapters.map((chapter) => (
        chapter.id === chapterId ? { ...chapter, content: content.slice(0, 12000), origin: 'manual' as const } : chapter
      ))
      return {
        ...prev,
        position: { ...prev.position, chapters, rawText: composePositionReportText(chapters) },
        positionConfirmed: false,
        activeStep: 2,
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
      const message = '已确认阶段 2《用户画像与消费场景》，可以进入阶段 3 提炼核心卖点与定位结论。'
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
    if (!current.position || !current.position.chapters.some((chapter) => chapter.content.trim())) {
      notify(actions, '请先生成定位结论，再确认阶段 3。', 'warning')
      return
    }
    if (filledPointCount(formRef.current) === 0) {
      notify(actions, '请先填写或采用至少 1 条核心卖点，再确认阶段 3。', 'warning')
      return
    }
    if (current.positionStale) {
      notify(actions, '上游文档已更新，请重新生成定位结论后再确认阶段 3。', 'warning')
      return
    }
    const { positionStale: _currentStale, ...confirmable } = current
    updateForm((prev) => ({
      ...prev,
      analysis: {
        ...confirmable,
        positionConfirmed: true,
        positionConfirmedAt: now,
        activeStep: 2,
      },
    }))
    const message = '已确认阶段 3 核心卖点与定位结论；本产品的三步分析已完成。'
    setRunState('idle')
    setRunMessage('')
    setRunStep(null)
    setNotice(message)
    notify(actions, message, 'ok')
  }

  const runDocStage = async (step: 0 | 1): Promise<void> => {
    if (runState === 'running') return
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
      productRefId: selectedProductRef?.id ?? state.sourceId ?? '',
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
      const documents = (outcome.items ?? []).map((item) => (item.text ?? '').trim()).filter(Boolean)
      if (documents.length !== 1) {
        const message = `官方会话已完成，但没有返回可用的《${STAGE_DOC_LABELS[step]}》正文；现有内容未改变。`
        setRunState('error')
        setRunMessage(message)
        notify(actions, message, 'error')
        return
      }
      const latest = normalizeProductForm(formRef.current)
      const latestAnalysis = normalizeAnalysisState(latest.analysis)
      const nextDoc: AnalysisDoc = {
        content: documents[0]!.slice(0, 9000),
        origin: 'ai',
        meta: analysisMetaOf(outcome, step === 0 ? 'knowledge' : 'insights'),
        confirmed: false,
      }
      const nextAnalysis: ProductAnalysisState = step === 0
        ? {
            ...latestAnalysis,
            knowledge: nextDoc,
            insights: latestAnalysis.insights ? { ...latestAnalysis.insights, confirmed: false, stale: true } : null,
            positionConfirmed: false,
            ...(latestAnalysis.position ? { positionStale: true } : {}),
            activeStep: 0,
          }
        : {
            ...latestAnalysis,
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
  }

  const runPositioning = async (mode: 'generate' | 'rewrite', chapterId?: string): Promise<void> => {
    if (runState === 'running') return
    const adapter = context?.execution
    if (!adapter || adapter.status().state !== 'ready') {
      const message = adapter?.status().reason || aiReason
      setNotice(message)
      notify(actions, message, 'warning')
      return
    }
    const baseForm = normalizeProductForm(formRef.current)
    const baseAnalysis = normalizeAnalysisState(baseForm.analysis)
    if (!baseAnalysis.knowledge?.confirmed || !baseAnalysis.insights?.confirmed) {
      const message = '请先依次确认阶段 1《产品知识母文档》与阶段 2《用户画像与消费场景》，再生成定位结论。'
      setNotice(message)
      notify(actions, message, 'warning')
      return
    }
    if (!baseForm.name.trim()) {
      const message = '请先填写产品名称，再生成定位结论。'
      setNotice(message)
      notify(actions, message, 'warning')
      return
    }
    const targetChapter = mode === 'rewrite'
      ? baseAnalysis.position?.chapters.find((chapter) => chapter.id === chapterId) ?? null
      : null
    if (mode === 'rewrite' && (!targetChapter || !targetChapter.content.trim())) {
      const message = '这一章还没有可改写的定位内容。'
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
    const productName = baseForm.name.trim()
    const productType = '未单独分类（以产品中心草稿为准）'
    const specText = [
      baseForm.specs.trim(),
      baseForm.price.trim() ? `价格口径：${baseForm.price.trim()}` : '',
      baseForm.certificates.trim() ? `证书/资质：${baseForm.certificates.trim()}` : '',
    ].filter(Boolean).join('；')
    const specs = specText || '当前草稿未填写规格与价格'
    const productText = positioningProductText(baseForm, baseAnalysis)
    const params: Record<string, string> = { productName, productType, specs, answers: '' }
    const goal = 'analyze'
    const goalLabel = '定位与优势分析'
    const executionForm: StudioFormState = {
      topic: productName,
      productRefId: selectedProductRef?.id ?? state.sourceId ?? '',
      productText,
      personaRefId: '',
      personaText: '',
      goal,
      platform,
      params,
    }
    const input: StudioExecutionInput = {
      pageId: 'position',
      actionId: mode === 'rewrite' ? 'position:rewrite' : 'position:generate',
      methodId: 'product-positioning',
      mode,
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
      ...(mode === 'rewrite' && targetChapter
        ? { targetItemId: targetChapter.id, targetText: clampText(targetChapter.content, 20000) }
        : {}),
    }
    setRunStep(2)
    setRunState('running')
    setRunMessage(
      mode === 'rewrite'
        ? `正在局部改写「${targetChapter?.title ?? '本章'}」，其余章节保持不变…`
        : '正在通过当前空间官方会话生成定位结论（六章）…',
    )
    setNotice('')
    try {
      const outcome = await submitStudioAction(adapter, input, {
        signal: controller.signal,
        timeoutMs: context?.executionTimeoutMs ?? 120_000,
      })
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次定位执行；现有草稿与定位结论保持不变。')
        return
      }
      const issue = outcomeIssueOf(outcome, mode === 'rewrite' ? '定位章节改写' : '定位结论生成')
      if (issue) {
        setRunState(issue.state)
        setRunMessage(issue.message)
        notify(actions, issue.message, issue.tone)
        return
      }
      if (currentKeyRef.current !== keyAtStart || JSON.stringify(formRef.current) !== jsonAtStart) {
        throw Error('定位执行期间产品资料或分析内容已变化，未覆盖当前内容')
      }
      const sections = (outcome.items ?? []).map((item) => (item.text ?? '').trim())
      const expected = mode === 'rewrite' ? 1 : POSITION_CHAPTERS.length
      if (sections.length !== expected || sections.some((text) => !text)) {
        const message = '官方会话已完成，但没有可回填的有效定位内容；现有草稿与定位结论未改变。'
        setRunState('error')
        setRunMessage(message)
        notify(actions, message, 'error')
        return
      }
      const latest = normalizeProductForm(formRef.current)
      const latestAnalysis = normalizeAnalysisState(latest.analysis)
      const { positionStale: _stale, ...restAnalysis } = latestAnalysis
      let nextAnalysis: ProductAnalysisState
      if (mode === 'rewrite' && targetChapter) {
        const existing = latestAnalysis.position?.chapters ?? []
        if (existing.length === 0) {
          const message = '目标产品的定位结论已不存在，未能改写章节。'
          setRunState('error')
          setRunMessage(message)
          notify(actions, message, 'error')
          return
        }
        const replacement = sections[0]!
        const chapters = existing.map((chapter) => (
          chapter.id === targetChapter.id
            ? { ...chapter, content: replacement, origin: 'ai' as const }
            : chapter
        ))
        nextAnalysis = {
          ...restAnalysis,
          position: { chapters, rawText: composePositionReportText(chapters), meta: analysisMetaOf(outcome, 'rewrite') },
          positionConfirmed: false,
          activeStep: 2,
        }
      } else {
        const chapters = POSITION_CHAPTERS.map((spec, index) => ({
          id: chapterIdOf(spec.index),
          title: spec.title,
          content: sections[index]!,
          origin: 'ai' as const,
        }))
        nextAnalysis = {
          ...restAnalysis,
          position: { chapters, rawText: composePositionReportText(chapters), meta: analysisMetaOf(outcome, 'generate') },
          positionConfirmed: false,
          activeStep: 2,
        }
      }
      const next = normalizeProductForm({ ...latest, analysis: nextAnalysis })
      updateForm(() => next)
      const source = aiSourceOf(outcome)
      await persistSnapshot(JSON.stringify(next), next, source)
      const saved = await historyRef.current.save(
        `${historyTitleOf(next)} · 定位结论`,
        next,
        `${historySummaryOf(next)}${mode === 'rewrite' ? ` · 局部改写「${targetChapter?.title ?? ''}」` : ' · 官方 AI 定位结论'}`,
        source,
      )
      const actionNote = mode === 'rewrite'
        ? `已改写「${targetChapter?.title ?? '所选章节'}」，其余章节保持不变；请复核后确认阶段 3。`
        : '已生成六章定位结论并回填；请复核（可编辑/可逐章改写）后确认阶段 3。'
      const savedNote = saved ? '结果已记入业务历史。' : '结果已回填，但历史保存失败，请勿刷新并重试保存。'
      setRunState(saved ? 'completed' : 'error')
      setRunMessage(`${actionNote}${savedNote}`)
      setNotice(actionNote)
      notify(actions, `${actionNote}${savedNote}`, saved ? 'ok' : 'error')
    } catch (error) {
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次定位执行；现有草稿与定位结论保持不变。')
      } else {
        const message = error instanceof Error ? error.message : '执行失败'
        setRunState('error')
        setRunMessage(`执行失败：${message}。现有草稿与定位结论未改变。`)
        notify(actions, `执行失败：${message}`, 'error')
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null
    }
  }

  /* ---------------- AI selling points ---------------- */

  const handleExtract = async (): Promise<void> => {
    if (runState === 'running') return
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
      || form.sellingPoints.some((point) => point.text.trim() || point.evidence.trim()),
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
      productRefId: productRef?.id ?? state.sourceId ?? '',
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
      const parsed = (outcome.items ?? []).map(({text}) => {
        const [suggestion, evidence, extra] = (text ?? '').split('\n')
        if (!suggestion?.startsWith('建议：') || !evidence?.startsWith('原文：') || extra !== undefined) {
          throw Error('候选缺少建议或原文依据')
        }
        return { text: suggestion, evidence }
      })
      if (parsed.length < 3 || parsed.length > 5) {
        const message = '官方会话已完成，但没有可解析的有效卖点；表单与已有候选未改变。'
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
      const baseMessage = `AI 已返回 ${nextCandidates.length} 条候选卖点；尚未写入表单，请在下方逐项确认后点击「采用所选」。`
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
  }

  const cancelRun = (): void => {
    if (runState !== 'running') return
    abortRef.current?.abort()
    setRunState('cancelled')
    setRunMessage('已取消本次执行；表单与已有内容保持不变。')
  }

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
    setRunMessage('已放弃本轮候选；表单未改变。')
    setRunState('idle')
  }

  const adoptCandidates = async (): Promise<void> => {
    if (historyRef.current.saving || savePendingRef.current || historyRef.current.conflict) {
      notify(actions, '请等待当前保存完成或解决草稿冲突后再采用。', 'warning')
      return
    }
    const picked = candidates.filter((candidate) => candidate.selected && (candidate.text.trim() || candidate.evidence.trim()))
    if (picked.length === 0) {
      notify(actions, '请先勾选至少一条有内容的候选卖点。', 'warning')
      return
    }
    const capacity = MAX_SELLING_POINTS - form.sellingPoints.length
    if (capacity <= 0) {
      notify(actions, `已达到 ${MAX_SELLING_POINTS} 条卖点上限，请先删除或合并现有卖点后再采用。`, 'warning')
      return
    }
    const accepted = picked.slice(0, capacity)
    const original = historyRef.current.entries.find(entry=>entry.source?.kind==='ai' &&
      accepted.every(item=>entry.data.sellingPoints?.some(point=>point.id===item.id)))
    const edited = accepted.some(item=>!original?.data.sellingPoints.some(point=>
      point.id===item.id && point.text===item.text && point.evidence===item.evidence))
    const source: StudioHistoryEntry<ProductHubForm>['source'] = {...original?.source,kind:edited?'manual':'ai'}
    const next = normalizeProductForm({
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
    updateForm(prev=>({...prev,sellingPoints:next.sellingPoints}))
    const acceptedIds = new Set(accepted.map((candidate) => candidate.id))
    setCandidates((prev) => prev.filter((candidate) => !acceptedIds.has(candidate.id)))
    const skipped = picked.length - accepted.length
    const message = skipped > 0
      ? `已采用 ${accepted.length} 条卖点到表单；受 ${MAX_SELLING_POINTS} 条上限限制，另有 ${skipped} 条未合入。`
      : `已采用 ${accepted.length} 条卖点到表单，可在「核心卖点与依据」继续编辑。`
    setNotice(message)
    notify(actions, message, 'ok')
    if (context?.studioStorage) {
      const ok = await persistSnapshot(JSON.stringify(next), next, source)
      const version = await historyRef.current.save(historyTitleOf(next), next, `采用 ${accepted.length} 条卖点`, source)
      if (!ok || !version) notify(actions, '卖点已回填，但草稿或版本未保存完整，请保留当前内容。', 'error')
    }
  }

  const handleHandoff = async (): Promise<void> => {
    if (!actions?.bringToConversation) {
      const message = '当前宿主未接入「带到 AI 对话」。'
      notify(actions, message, 'warning')
      return
    }
    const ok = await handoffDraft(actions, {
      pageId: 'product-hub',
      methodId: 'product-hub',
      title: `产品中心 · ${form.name || '产品草稿'}`,
      draftText: draftSummary,
      context,
      selectedItemIds: form.materialRefIds,
      mode: 'generate',
    })
    const message = ok ? '已将产品草稿带到 AI 对话，请在官方会话中确认发送。' : '带入 AI 对话失败，当前草稿已保留。'
    setNotice(message)
    notify(actions, message, ok ? 'ok' : 'error')
  }

  const openArchiveDialog = (mode: 'create' | 'update'): void => {
    if (mode === 'update' && !knowledgeDoc) {
      setKnowledgeError('当前还没有已验证的知识库原件；请先保存到知识库。')
      return
    }
    setArchiveMode(mode)
    setArchiveDir('02-项目资料')
    setArchiveName(archiveDefaultBaseName(form.name, '产品资料'))
    setKnowledgeError('')
    setKnowledgeMessage('')
    setArchiveOpen(true)
  }

  const cancelArchiveDialog = (): void => {
    if (archiveBusy) return
    setArchiveOpen(false)
    setKnowledgeError('')
  }

  const confirmArchive = async (): Promise<void> => {
    if (archiveBusy) return
    const currentForm = formRef.current
    const currentDoc = extractVerifiedKnowledgeDoc(currentForm.knowledgeDoc)
    if (archiveMode === 'update' && !currentDoc) {
      setKnowledgeError('当前还没有已验证的知识库原件；请取消后重新点击「保存到知识库…」。')
      return
    }
    const mode: 'create' | 'update' = archiveMode === 'update' && currentDoc ? 'update' : 'create'
    const content = buildProductArchiveMarkdown(currentForm, selectedProductRef)
    if (!content.trim()) {
      setKnowledgeError('当前草稿为空，无法生成知识库文档。')
      return
    }
    let input
    if (mode === 'update') {
      input = {
        mode: 'update' as const,
        rel: currentDoc!.rel,
        expectedHash: currentDoc!.hash,
        content,
      }
    } else {
      if (!archiveName.trim()) {
        setKnowledgeError('请填写知识库文件名。')
        return
      }
      const dir = archiveDir.trim()
      input = {
        mode: 'create' as const,
        name: archiveName.trim(),
        ...(dir ? { dir } : {}),
        content,
      }
    }
    setArchiveBusy(true)
    setKnowledgeError('')
    try {
      const receipt = await createStudioKnowledgeClient().saveArchiveDocument(input)
      const verified = verifiedDocFromReceipt(receipt)
      const nextForm = normalizeProductForm({
        ...currentForm,
        knowledgeDoc: verified,
        masterDocRef: verified.rel,
      })
      updateForm(() => nextForm)
      setArchiveOpen(false)
      setArchiveBusy(false)
      const message = `已${mode === 'update' ? '更新' : '保存'}到知识库并回读验证：${verified.rel}（修订 ${verified.revision} · 知识库 ${verified.libraryId} · 哈希 ${verified.hash.slice(0, 12)}…）`
      setKnowledgeMessage(message)
      notify(actions, message, 'ok')
      void persistSnapshot(JSON.stringify(nextForm), nextForm, { kind: 'manual' })
    } catch (error) {
      const message = describeKnowledgeError(error, mode)
      setArchiveBusy(false)
      setKnowledgeError(message)
      notify(actions, message, 'error')
    }
  }

  const handleSaveClick = (event?: FormEvent): void => {
    event?.preventDefault()
    void saveCurrentVersion()
  }

  const selectedCandidateCount = candidates.filter((candidate) => candidate.selected).length
  const productRows: ProductListRow[] = buildProductRows({
    drafts: state.drafts,
    versions: state.versions,
    filteredProducts,
    hostProducts,
  })
  const stageThreeOpen = Boolean(analysis.knowledge?.confirmed && analysis.insights?.confirmed)
  const confirmedStages = confirmedCountOf(analysis)
  const runPrefix = runState === 'running'
    ? '正在执行：'
    : runState === 'pending'
      ? '处理中：'
      : runState === 'completed'
        ? '待确认：'
        : runState === 'cancelled'
          ? '已取消：'
          : runState === 'error'
            ? '未完成：'
            : ''

  const renderDocStage = (step: 0 | 1) => {
    const doc = step === 0 ? analysis.knowledge : analysis.insights
    const docLabel = STAGE_DOC_LABELS[step]
    const stageTitle = step === 0 ? '阶段 1 · 产品知识母文档' : '阶段 2 · 用户画像与消费场景'
    const description = step === 0
      ? '把当前产品草稿与引用资料整理为《产品知识母文档》：忠实原始资料，标注来源、缺口与冲突，本阶段不做营销风险删除。'
      : '基于已确认的母文档反推 3–5 类核心用户、6–8 个具体消费场景与 3 组优先组合，形成《产品用户洞察确认卡》。'
    const promptInfo = ANALYSIS_PROMPTS[step]!
    const gateOpen = step === 0 || Boolean(analysis.knowledge?.confirmed)
    const gateMessage = step === 1 ? '请先确认阶段 1《产品知识母文档》，才能生成并进入阶段 2。' : ''
    const busyHere = runState === 'running' && runStep === step
    const canRun = connected && runState !== 'running' && gateOpen
    const runTitle = !connected
      ? aiReason
      : !gateOpen
        ? gateMessage
        : busyHere
          ? '本阶段正在执行，请等待官方会话回填'
          : `由当前空间官方会话调用 Skill ${promptInfo.skill} 生成真实结果`
    const stateLabel = doc ? (doc.confirmed ? '已确认' : doc.stale ? '上游已更新' : '待确认') : '待生成'
    const stateClass = doc ? (doc.confirmed ? 'is-ok' : doc.stale ? 'is-warn' : 'is-draft') : 'is-empty'
    const docMeta = doc
      ? [
          doc.origin === 'manual' ? '本人编辑' : 'AI 生成',
          formatAnalysisTime(doc.meta.generatedAt),
          doc.meta.sessionId ? `官方会话 ${doc.meta.sessionId}` : '',
          doc.meta.receiptId ? `回执 ${doc.meta.receiptId}` : '',
        ].filter(Boolean).join(' · ')
      : ''
    const StageIcon = step === 0 ? FileText : Users
    return (
      <div
        className="ph-stage"
        key={`stage-${step}`}
        data-product-stage={step}
        data-product-stage-state={doc ? (doc.confirmed ? 'confirmed' : 'awaiting-confirm') : 'empty'}
        data-product-skill={studioBinding(step === 0 ? 'product-hub:knowledge' : 'product-hub:insights')}
      >
        <div className="ph-stageHead">
          <div className="ph-stageHeadMain">
            <span className="ph-stageIcon" aria-hidden="true"><StageIcon size={16} /></span>
            <div>
              <h3 className="ph-stageTitle">{stageTitle}</h3>
              <p className="ph-stageDesc">{description}</p>
            </div>
          </div>
          <span className={`ph-chip ${stateClass}`} data-product-stage-chip={step}>{stateLabel}</span>
        </div>
        <p className="ph-hint ph-promptLine">
          提示词来源：{promptInfo.source}（由运行时加载 Skill <code>{promptInfo.skill}</code> 原文，本页不内置或伪造模型输出）。
        </p>
        {!gateOpen ? (
          <p className="ph-gate" role="note" data-product-stage-gate={step}>
            <AlertTriangle size={13} aria-hidden="true" />
            <span>{gateMessage}</span>
          </p>
        ) : null}
        {doc?.stale ? (
          <p className="ph-gate ph-gate--warn" role="note">
            <AlertTriangle size={13} aria-hidden="true" />
            <span>上游资料已更新，这份结果基于旧版本生成，建议重新生成后再确认。</span>
          </p>
        ) : null}
        {doc ? (
          <>
            <StudioFormField
              label={`《${docLabel}》正文（可编辑，编辑后需重新确认）`}
              hint={docMeta}
            >
              <textarea
                className="rv-textarea ph-docInput"
                rows={15}
                value={doc.content}
                maxLength={9000}
                spellCheck={false}
                aria-label={`${docLabel}正文`}
                data-product-doc={step === 0 ? 'knowledge' : 'insights'}
                onChange={(event) => {
                  const value = event.currentTarget.value
                  if (step === 0) editKnowledge(value)
                  else editInsights(value)
                }}
              />
            </StudioFormField>
            {doc.confirmed ? (
              <p className="ph-confirmedLine" data-product-confirmed-at={step}>
                <Check size={13} aria-hidden="true" />
                <span>已由你确认{formatAnalysisTime(doc.confirmedAt) ? ` · ${formatAnalysisTime(doc.confirmedAt)}` : ''}；后续阶段以这份内容为准。</span>
              </p>
            ) : null}
          </>
        ) : (
          <div className="ph-emptyDoc">
            <p>
              {gateOpen
                ? `尚未生成《${docLabel}》。点击下方按钮，由当前空间的官方会话真实执行并把结果回填到这里；也可以直接在本阶段手写内容（会标注「本人编辑」）。`
                : `尚未生成《${docLabel}》。请先完成并确认阶段 ${step}，再回到本阶段生成。`}
            </p>
            {gateOpen ? (
              <button
                type="button"
                className="rv-btn rv-btn--sm"
                onClick={() => startManualDoc(step)}
              >
                直接手写本阶段
              </button>
            ) : null}
          </div>
        )}
        <div className="ph-stageActions">
          {doc ? (
            <button
              type="button"
              className="rv-btn"
              disabled={!canRun}
              title={runTitle}
              onClick={() => void runDocStage(step)}
              data-product-generate={step}
            >
              <RefreshCw size={13} aria-hidden="true" />
              <span>{busyHere ? '生成中…' : '重新生成'}</span>
            </button>
          ) : (
            <button
              type="button"
              className="rv-primaryBtn"
              disabled={!canRun}
              title={runTitle}
              onClick={() => void runDocStage(step)}
              data-product-generate={step}
            >
              <Sparkles size={13} aria-hidden="true" />
              <span>{busyHere ? '生成中…' : `生成《${docLabel}》`}</span>
            </button>
          )}
          {doc ? (
            <button
              type="button"
              className="rv-primaryBtn"
              disabled={doc.confirmed || !doc.content.trim() || runState === 'running' || Boolean(doc.stale)}
              title={
                doc.confirmed
                  ? '本阶段已确认'
                  : doc.stale
                    ? '上游已更新，请重新生成后再确认'
                    : '确认本阶段后才会进入下一阶段'
              }
              onClick={() => confirmStage(step)}
              data-product-confirm={step}
            >
              <Check size={13} aria-hidden="true" />
              <span>{doc.confirmed ? '本阶段已确认' : step === 0 ? '确认并进入阶段 2' : '确认并进入阶段 3'}</span>
            </button>
          ) : null}
          {doc?.confirmed ? (
            <button type="button" className="rv-btn" onClick={() => selectAnalysisStep(step + 1)}>
              <span>查看下一阶段 →</span>
            </button>
          ) : null}
          {busyHere ? (
            <button type="button" className="rv-btn" onClick={cancelRun}>取消执行</button>
          ) : null}
        </div>
      </div>
    )
  }

  const renderStageThree = () => {
    const position = analysis.position
    const positionChapters = position?.chapters ?? []
    const activeTab = positionChapters.some((chapter) => chapter.id === reportTab) ? reportTab : 'chapter-1'
    const activeChapter = positionChapters.find((chapter) => chapter.id === activeTab) ?? null
    const busyHere = runState === 'running' && runStep === 2
    const gateMessage = '请先依次确认阶段 1《产品知识母文档》与阶段 2《用户画像与消费场景》，才能开始阶段 3。'
    const canSell = connected && runState !== 'running' && stageThreeOpen
    const canPosition = connected && runState !== 'running' && stageThreeOpen
    const sellTitle = !connected
      ? aiReason
      : !stageThreeOpen
        ? gateMessage
        : runState === 'running'
          ? '当前有 AI 执行进行中，请等待完成或先取消'
          : '调用 Skill no996-studio-product-selling-points 提炼 3–5 条带原文依据的核心卖点候选'
    const positionTitle = !connected
      ? aiReason
      : !stageThreeOpen
        ? gateMessage
        : runState === 'running'
          ? '当前有 AI 执行进行中，请等待完成或先取消'
          : '调用 position:generate 生成六章定位结论；已有结论可逐章改写'
    const stageStateLabel = analysis.positionConfirmed
      ? '已确认'
      : position || filledPointCount(form) > 0
        ? '待确认'
        : '待生成'
    const stageStateClass = analysis.positionConfirmed ? 'is-ok' : position || filledPointCount(form) > 0 ? 'is-draft' : 'is-empty'
    const stageThreeHint = analysis.positionConfirmed
      ? `核心卖点与定位结论已由你确认${analysis.positionConfirmedAt ? ` · ${formatAnalysisTime(analysis.positionConfirmedAt)}` : ''}。`
      : analysis.positionStale
        ? '上游文档已更新，请重新生成定位结论后再确认阶段 3。'
        : filledPointCount(form) === 0
          ? '确认前请先填写或采用至少 1 条核心卖点。'
          : !position
            ? '确认前请先生成定位结论。'
            : '核对核心卖点与六章定位结论后，点击「确认核心卖点与定位结论」。'
    return (
      <div
        className="ph-stage"
        key="stage-2"
        data-product-stage={2}
        data-product-stage-state={analysis.positionConfirmed ? 'confirmed' : position || filledPointCount(form) > 0 ? 'awaiting-confirm' : 'empty'}
        data-product-skill={`${studioBinding('product-hub:generate')} / ${studioBinding('position:generate')}`}
      >
        <div className="ph-stageHead">
          <div className="ph-stageHeadMain">
            <span className="ph-stageIcon" aria-hidden="true"><Target size={16} /></span>
            <div>
              <h3 className="ph-stageTitle">阶段 3 · 核心卖点与定位结论</h3>
              <p className="ph-stageDesc">
                先基于已确认的母文档与洞察卡提炼核心卖点（采用后写入产品表单），再由官方会话生成六章定位结论；每一章可编辑、可局部改写。
              </p>
            </div>
          </div>
          <span className={`ph-chip ${stageStateClass}`} data-product-stage-chip={2}>{stageStateLabel}</span>
        </div>
        <p className="ph-hint ph-promptLine">
          提示词来源：{ANALYSIS_PROMPTS[2]!.source}（Skill <code>no996-studio-product-selling-points</code>），定位结论与局部改写由
          {' '}Skill <code>no996-studio-product-positioning</code> / <code>no996-studio-position-rewrite</code> 执行；本页不伪造模型输出。
        </p>
        {!stageThreeOpen ? (
          <p className="ph-gate" role="note" data-product-stage-gate={2}>
            <AlertTriangle size={13} aria-hidden="true" />
            <span>{gateMessage}</span>
          </p>
        ) : null}
        {analysis.positionStale ? (
          <p className="ph-gate ph-gate--warn" role="note">
            <AlertTriangle size={13} aria-hidden="true" />
            <span>上游文档已更新，现有定位结论基于旧版本，请重新生成后再确认。</span>
          </p>
        ) : null}

        <div className="ph-subBlock" data-product-sub="selling-points">
          <div className="ph-subHead">
            <h4 className="ph-subTitle">核心卖点与依据 ({form.sellingPoints.length}/{MAX_SELLING_POINTS})</h4>
            <button
              type="button"
              className="rv-btn rv-btn--sm"
              disabled={form.sellingPoints.length >= MAX_SELLING_POINTS}
              onClick={() =>
                updateForm((prev) => ({
                  ...prev,
                  sellingPoints: [...prev.sellingPoints, { id: nextFoundationId('sp'), text: '', evidence: '' }],
                }))
              }
            >
              <Plus size={12} aria-hidden="true" />
              <span>添加卖点</span>
            </button>
          </div>
          {form.sellingPoints.length > 0 ? (
            <div className="rv-screenList" data-product-selling-points={form.sellingPoints.length}>
              {form.sellingPoints.map((sp, idx) => (
                <StudioFormField key={sp.id} label={`核心卖点 ${idx + 1}`} className="ph-itemField">
                  <div className="rv-screenCard">
                    <div className="rv-screenHead">
                      <span className="rv-screenIndex">{idx + 1}</span>
                      <input
                        type="text"
                        className="rv-input"
                        value={sp.text}
                        maxLength={PRODUCT_LIMITS.sellingPointText}
                        placeholder="卖点描述（如：陶瓷内胆不串味）"
                        aria-label={`核心卖点 ${idx + 1} 描述`}
                        onChange={(event) => {
                          const value = event.currentTarget.value
                          updateForm((prev) => ({
                            ...prev,
                            sellingPoints: prev.sellingPoints.map((item) =>
                              item.id === sp.id ? { ...item, text: value } : item,
                            ),
                          }))
                        }}
                      />
                      <button
                        type="button"
                        className="rv-iconBtn"
                        aria-label={`删除核心卖点 ${idx + 1}`}
                        onClick={() =>
                          updateForm((prev) => ({
                            ...prev,
                            sellingPoints: prev.sellingPoints.filter((item) => item.id !== sp.id),
                          }))
                        }
                      >
                        <Trash2 size={13} aria-hidden="true" />
                      </button>
                    </div>
                    <input
                      type="text"
                      className="rv-input"
                      value={sp.evidence}
                      maxLength={PRODUCT_LIMITS.sellingPointEvidence}
                      placeholder="依据 / 实测来源（可选）"
                      aria-label={`核心卖点 ${idx + 1} 依据`}
                      onChange={(event) => {
                        const value = event.currentTarget.value
                        updateForm((prev) => ({
                          ...prev,
                          sellingPoints: prev.sellingPoints.map((item) =>
                            item.id === sp.id ? { ...item, evidence: value } : item,
                          ),
                        }))
                      }}
                    />
                  </div>
                </StudioFormField>
              ))}
            </div>
          ) : (
            <p className="ph-hint">尚无核心卖点：可直接「添加卖点」手写，或由官方会话提炼候选后逐项勾选采用。</p>
          )}
          <div className="ph-stageActions">
            <button
              type="button"
              className="rv-btn"
              disabled={!canSell}
              title={sellTitle}
              onClick={() => void handleExtract()}
              data-product-generate={2}
            >
              <Sparkles size={13} aria-hidden="true" />
              <span>{busyHere && runState === 'running' ? '执行中…' : 'AI 提炼核心卖点'}</span>
            </button>
            <span className="ph-hint">候选会先进入下方候选区，勾选并「采用所选」后才写入上面的核心卖点。</span>
          </div>
          {candidates.length > 0 ? (
            <section aria-label="AI 候选卖点" data-product-candidates={candidates.length} className="ph-candidates">
              <h4 className="ph-subTitle">AI 候选卖点（{candidates.length}）· 尚未合入表单</h4>
              <p className="ph-hint">
                候选内容可自由编辑；只有勾选并点击「采用所选」后才会写入上方「核心卖点与依据」。未勾选的候选不会改动表单。
              </p>
              <div className="rv-screenList">
                {candidates.map((candidate, idx) => (
                  <StudioFormField key={candidate.id} label={`AI 候选卖点 ${idx + 1}`} className="ph-itemField">
                    <div className="rv-screenCard" data-product-candidate={candidate.id}>
                      <div className="rv-screenHead">
                        <label className="rv-checkRow">
                          <input
                            type="checkbox"
                            checked={candidate.selected}
                            aria-label={`选择候选卖点 ${idx + 1}`}
                            onChange={() => toggleCandidate(candidate.id)}
                          />
                          <span className="rv-screenIndex">{idx + 1}</span>
                        </label>
                        <input
                          type="text"
                          className="rv-input"
                          value={candidate.text}
                          maxLength={PRODUCT_LIMITS.sellingPointText}
                          placeholder="候选卖点描述"
                          aria-label={`候选卖点 ${idx + 1} 描述`}
                          onChange={(event) => updateCandidate(candidate.id, { text: event.currentTarget.value })}
                        />
                        <button
                          type="button"
                          className="rv-iconBtn"
                          aria-label={`移除候选卖点 ${idx + 1}`}
                          onClick={() => removeCandidate(candidate.id)}
                        >
                          <Trash2 size={13} aria-hidden="true" />
                        </button>
                      </div>
                      <input
                        type="text"
                        className="rv-input"
                        value={candidate.evidence}
                        maxLength={PRODUCT_LIMITS.sellingPointEvidence}
                        placeholder="依据 / 建议说明（可选；请核对事实后再采用）"
                        aria-label={`候选卖点 ${idx + 1} 依据`}
                        onChange={(event) => updateCandidate(candidate.id, { evidence: event.currentTarget.value })}
                      />
                    </div>
                  </StudioFormField>
                ))}
              </div>
              <div className="ph-stageActions">
                <button
                  type="button"
                  className="rv-primaryBtn"
                  disabled={selectedCandidateCount === 0}
                  onClick={adoptCandidates}
                >
                  采用所选（{selectedCandidateCount}）
                </button>
                <button type="button" className="rv-btn" onClick={dismissCandidates}>放弃候选</button>
              </div>
            </section>
          ) : null}
        </div>

        <div className="ph-subBlock" data-product-sub="positioning">
          <div className="ph-subHead">
            <h4 className="ph-subTitle">定位结论（六章）</h4>
            <span className={`ph-chip ${position ? (analysis.positionConfirmed ? 'is-ok' : 'is-draft') : 'is-empty'}`}>
              {position ? (analysis.positionConfirmed ? '定位结论已确认' : '定位结论待确认') : '待生成'}
            </span>
          </div>
          {position ? (
            <>
              <div className="ph-tabs" role="tablist" aria-label="定位结论六章">
                {POSITION_CHAPTERS.map((spec) => {
                  const id = chapterIdOf(spec.index)
                  const chapter = position.chapters.find((item) => item.id === id)
                  const active = activeTab === id
                  return (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      id={`${titleId}-position-tab-${spec.index}`}
                      aria-selected={active}
                      aria-controls={`${titleId}-position-panel`}
                      tabIndex={active ? 0 : -1}
                      className={`pp-tab${active ? ' is-active' : ''}`}
                      onClick={() => setReportTab(id)}
                    >
                      <span className="pp-tab__num" aria-hidden="true">{String(spec.index).padStart(2, '0')}</span>
                      <span>{spec.title}</span>
                      {chapter?.origin === 'manual' ? <span className="pp-tab__dot" aria-hidden="true" /> : null}
                    </button>
                  )
                })}
              </div>
              <div id={`${titleId}-position-panel`} role="tabpanel" aria-labelledby={`${titleId}-position-tab-${POSITION_CHAPTERS.find((spec) => chapterIdOf(spec.index) === activeTab)?.index ?? 1}`}>
                {activeChapter ? (
                  <>
                    <StudioFormField
                      label={`第 ${POSITION_CHAPTERS.find((spec) => chapterIdOf(spec.index) === activeChapter.id)?.index ?? ''} 章 · ${activeChapter.title}（可编辑）`}
                      hint={`来源：${activeChapter.origin === 'manual' ? '本人编辑' : 'AI 生成'}；改写只替换本章，其余章节保持不变。`}
                    >
                      <textarea
                        className="rv-textarea ph-docInput"
                        rows={10}
                        value={activeChapter.content}
                        maxLength={12000}
                        placeholder="这一章尚未生成内容；可直接手写，或点击「改写本章」由 AI 补全。"
                        aria-label={`定位结论 ${activeChapter.title}`}
                        data-product-position-chapter={activeChapter.id}
                        onChange={(event) => editPositionChapter(activeChapter.id, event.currentTarget.value)}
                      />
                    </StudioFormField>
                    <div className="ph-stageActions">
                      <button
                        type="button"
                        className="rv-btn"
                        disabled={!canPosition || !activeChapter.content.trim() || busyHere}
                        title={positionTitle}
                        onClick={() => void runPositioning('rewrite', activeChapter.id)}
                        data-product-position-rewrite={activeChapter.id}
                      >
                        <Sparkles size={13} aria-hidden="true" />
                        <span>{busyHere && runState === 'running' ? '执行中…' : '改写本章'}</span>
                      </button>
                      <span className="ph-hint">局部改写只替换本章内容，不覆盖其他章节。</span>
                    </div>
                  </>
                ) : null}
              </div>
              <p className="ph-hint">
                定位结论来源：{position.meta.sessionId ? `官方会话 ${position.meta.sessionId}` : '官方会话（未提供会话号）'}
                {formatAnalysisTime(position.meta.generatedAt) ? ` · ${formatAnalysisTime(position.meta.generatedAt)}` : ''}
                {position.meta.receiptId ? ` · 回执 ${position.meta.receiptId}` : ''}
              </p>
            </>
          ) : (
            <div className="ph-emptyDoc">
              <p>尚未生成定位结论。点击「生成定位结论」，由当前空间官方会话回填六章结果；本页不伪造报告正文、事实或回执。</p>
              <ol className="ph-chapterOutline">
                {POSITION_CHAPTERS.map((spec) => (
                  <li key={spec.index}>
                    <span>{String(spec.index).padStart(2, '0')}</span>
                    {spec.title}
                  </li>
                ))}
              </ol>
            </div>
          )}
          <div className="ph-stageActions">
            <button
              type="button"
              className="rv-btn"
              disabled={!canPosition}
              title={positionTitle}
              onClick={() => void runPositioning('generate')}
              data-product-position-generate=""
            >
              {position ? <RefreshCw size={13} aria-hidden="true" /> : <Sparkles size={13} aria-hidden="true" />}
              <span>
                {busyHere && runState === 'running'
                  ? '执行中…'
                  : position
                    ? '重新生成定位结论'
                    : '生成定位结论'}
              </span>
            </button>
            {position ? (
              <button
                type="button"
                className="rv-primaryBtn"
                disabled={
                  analysis.positionConfirmed ||
                  filledPointCount(form) === 0 ||
                  runState === 'running' ||
                  Boolean(analysis.positionStale)
                }
                title={analysis.positionConfirmed ? '阶段 3 已确认' : '确认核心卖点与定位结论后，三步分析完成'}
                onClick={() => confirmStage(2)}
                data-product-confirm={2}
              >
                <Check size={13} aria-hidden="true" />
                <span>{analysis.positionConfirmed ? '本阶段已确认' : '确认核心卖点与定位结论'}</span>
              </button>
            ) : null}
            {busyHere ? (
              <button type="button" className="rv-btn" onClick={cancelRun}>取消执行</button>
            ) : null}
          </div>
          <p className="ph-hint" data-product-stage3-hint="">{stageThreeHint}</p>
        </div>
      </div>
    )
  }

  return (
    <RestoredRoot pageId="product-hub" labelledBy={titleId}>
      <RestoredHeader
        title="产品中心"
        titleId={titleId}
        aiStatus={connected ? 'ready' : 'unavailable'}
        aiStatusTitle={connected ? '已连接 AI 执行' : aiReason}
        leading={
          <StudioViewSwitch view={view} onChange={setView} historyCount={history.entries.length} ariaLabel="产品中心视图" />
        }
        compact={<StudioViewCompactSelect view={view} onChange={setView} historyCount={history.entries.length} ariaLabel="产品中心视图" />}
        actions={
          <>
            <StudioAssetMenu
              knowledgeDoc={knowledgeDoc}
              knowledgeMessage={knowledgeMessage}
              onArchiveCreate={() => openArchiveDialog('create')}
              onArchiveUpdate={knowledgeDoc ? () => openArchiveDialog('update') : undefined}
            />
            <RestoredTopbarButton onClick={() => selectSource('', null)}>
              + 新建产品
            </RestoredTopbarButton>
          </>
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
          className="rv-wrap ph-wrap"
          data-redesign-page="product-hub"
          onCompositionStart={() => setComposing(true)}
          onCompositionEnd={() => setComposing(false)}
        >
          {view === 'history' ? (
            <StudioHistoryView
              pageLabel="产品中心"
              entries={history.entries}
              status={history.status}
              error={history.error}
              saving={history.saving}
              conflict={history.conflict}
              onRetry={() => void history.reload()}
              onSaveCurrent={() => void saveCurrentVersion()}
              onRestore={restoreEntry}
              onAdopt={(entry) => void adoptEntry(entry)}
              onContinue={handleContinue}
              onReference={(entry) => void handleReference(entry)}
              onDelete={(id) => void handleDeleteEntry(id)}
              onClear={() => void handleClearHistory()}
            />
          ) : (
            <div className="ph-work">
              <StudioSection
                title="产品列表"
                subtitle="当前空间的产品档案与本地草稿；点击一行切换，右侧会载入对应的产品资料与三阶段分析。"
                badge={`${productRows.length} 项`}
                className="ph-list"
                actions={
                  <button type="button" className="rv-btn rv-btn--sm" onClick={() => selectSource('', null)}>
                    <Plus size={12} aria-hidden="true" />
                    <span>新建产品</span>
                  </button>
                }
              >
                <input
                  type="search"
                  className="rv-input ph-search"
                  value={query}
                  onChange={(event) => setQuery(event.currentTarget.value)}
                  placeholder="搜索产品或草稿…"
                  aria-label="搜索产品"
                />
                <StudioDataTable<ProductListRow>
                  columns={buildProductColumns({
                    hasDraft: (row) => Boolean(state.drafts[row.key]),
                  })}
                  rows={productRows}
                  rowKey={productRowKey}
                  selectedKey={currentKey}
                  onRowClick={(row) => {
                    if (row.sourceId !== state.sourceId) selectSource(row.sourceId, row.ref)
                  }}
                  emptyText={PRODUCT_TABLE_EMPTY_TEXT}
                  className="ph-table"
                />
                <p className="ph-hint">
                  仅保存到当前空间的创作草稿与历史，不写入知识库或 MyBrain。知识库归档通过顶栏的归档菜单显式确认后写入并回读验证。
                </p>
              </StudioSection>

              <div className="ph-layout">
                <div className="ph-side">
                  <StudioSection
                    title={state.sourceId ? '编辑产品草稿' : '新建产品草稿'}
                    badge={`版本 v${state.versions[currentKey] ?? 0}`}
                    subtitle="产品资料是三阶段分析的事实来源；未填写的字段保持空白，由 AI 如实标注「当前资料未提供」。"
                    className="ph-form"
                  >
                    <StudioFormField
                      label="产品名称"
                      required
                      hint={`必填 · ${form.name.length}/${PRODUCT_LIMITS.name}`}
                    >
                      <input
                        type="text"
                        className="rv-input"
                        value={form.name}
                        maxLength={PRODUCT_LIMITS.name}
                        placeholder="例如：轻量陶瓷保温杯 450ml"
                        onChange={(event) => {
                          const value = event.currentTarget.value
                          updateForm((prev) => ({ ...prev, name: value }))
                        }}
                      />
                    </StudioFormField>
                    <StudioFormField
                      label="价格口径"
                      hint={`${form.price.length}/${PRODUCT_LIMITS.price}`}
                    >
                      <input
                        type="text"
                        className="rv-input"
                        value={form.price}
                        maxLength={PRODUCT_LIMITS.price}
                        placeholder="例如：日常 129 元 / 活动 99 元"
                        onChange={(event) => {
                          const value = event.currentTarget.value
                          updateForm((prev) => ({ ...prev, price: value }))
                        }}
                      />
                    </StudioFormField>
                    <StudioFormField
                      label="知识库母文档引用（已验证）"
                      hint="仅显示保存并回读验证成功后的原路径；未保存到知识库时保持空白。"
                    >
                      <input
                        type="text"
                        className="rv-input"
                        value={verifiedRel}
                        readOnly
                        aria-readonly="true"
                        placeholder="尚未保存到知识库；保存成功后显示已验证引用路径"
                      />
                    </StudioFormField>
                    <StudioFormField
                      label="规格参数"
                      hint={`${form.specs.length}/${PRODUCT_LIMITS.specs} · 材质、容量、重量、颜色等客观事实`}
                    >
                      <textarea
                        className="rv-textarea"
                        value={form.specs}
                        maxLength={PRODUCT_LIMITS.specs}
                        placeholder="材质、容量、重量、颜色等客观事实"
                        onChange={(event) => {
                          const value = event.currentTarget.value
                          updateForm((prev) => ({ ...prev, specs: value }))
                        }}
                      />
                    </StudioFormField>
                    <StudioFormField
                      label="证书 / 资质"
                      hint={`可选 · ${form.certificates.length}/${PRODUCT_LIMITS.certificates}`}
                    >
                      <input
                        type="text"
                        className="rv-input"
                        value={form.certificates}
                        maxLength={PRODUCT_LIMITS.certificates}
                        placeholder="可选：食品接触检测报告、专利号等"
                        onChange={(event) => {
                          const value = event.currentTarget.value
                          updateForm((prev) => ({ ...prev, certificates: value }))
                        }}
                      />
                    </StudioFormField>
                    {hostMaterials.length > 0 ? (
                      <StudioFormField
                        label="引用素材（草稿引用）"
                        hint="只记录草稿引用 ID，不读取、不注入资料，也不写入知识库。"
                      >
                        <div className="rv-checkRow ph-materialRow" role="group" aria-label="引用素材（仅草稿引用）">
                          {hostMaterials.map((ref) => {
                            const checked = form.materialRefIds.includes(ref.id)
                            return (
                              <label key={ref.id} className="rv-checkRow">
                                <input type="checkbox" checked={checked} onChange={() => toggleMaterial(ref.id)} />
                                <span>{ref.label}{ref.version ? `（${ref.version}）` : ''}</span>
                              </label>
                            )
                          })}
                        </div>
                      </StudioFormField>
                    ) : null}
                  </StudioSection>
                </div>

                <div className="ph-main">
                  <StudioSection
                    title="三阶段产品分析"
                    subtitle="产品知识母文档 → 用户画像与消费场景 → 核心卖点/定位结论；每一阶段生成或编辑后都需由你确认，才能进入下一阶段。"
                    badge={<span data-product-analysis-progress="">{confirmedStages}/3 已确认</span>}
                    className="ph-analysis"
                  >
                    <StudioSteps
                      steps={ANALYSIS_STEP_LABELS}
                      active={analysis.activeStep}
                      onSelect={selectAnalysisStep}
                    />
                    {runState !== 'idle' || runMessage ? (
                      <p
                        className="rv-notice ph-run"
                        role={runState === 'error' ? 'alert' : 'status'}
                        aria-live="polite"
                        data-product-extract-state={runState}
                        data-product-run-step={runStep ?? ''}
                      >
                        {runPrefix}{runMessage}
                      </p>
                    ) : null}
                    {analysis.activeStep === 0 ? renderDocStage(0) : null}
                    {analysis.activeStep === 1 ? renderDocStage(1) : null}
                    {analysis.activeStep === 2 ? renderStageThree() : null}
                  </StudioSection>
                </div>
              </div>

              {notice ? <p className="rv-notice ph-notice" role="status" aria-live="polite">{notice}</p> : null}

              <StudioActionBar className="ph-actionBar">
                <span className="ph-hint ph-actionHint" data-product-ai-state={connected ? 'ready' : 'unavailable'}>
                  {connected
                    ? 'AI 执行已就绪：三阶段结果均由当前空间官方会话真实生成并回填，本页不伪造模型输出。'
                    : aiReason}
                </span>
                <button type="button" className="rv-primaryBtn" onClick={handleSaveClick}>
                  保存为历史版本
                </button>
                {actions?.bringToConversation ? (
                  <button
                    type="button"
                    className="rv-btn"
                    disabled={runState === 'running'}
                    onClick={() => void handleHandoff()}
                  >
                    仅带到 AI 对话
                  </button>
                ) : null}
                {runState === 'running' ? (
                  <button type="button" className="rv-btn" onClick={cancelRun}>
                    取消执行
                  </button>
                ) : null}
              </StudioActionBar>
            </div>
          )}

          {archiveOpen ? (
            <StudioModalOverlay
              label={archiveMode === 'update' ? '更新知识库原件确认' : '保存到知识库确认'}
              dataAttr={{ 'data-knowledge-dialog': archiveMode }}
              onClose={cancelArchiveDialog}
            >
              <div className="ph-dialogHead">
                <h3 className="ph-dialogTitle">
                  {archiveMode === 'update' ? '更新知识库原件' : '保存到知识库'}
                </h3>
                <StudioCloseButton onClick={cancelArchiveDialog} label="关闭知识库保存对话框" />
              </div>
              {archiveMode === 'update' && knowledgeDoc ? (
                <div className="ph-dialogText">
                  <p>将使用已保存的已验证回执更新同一原件，不会静默覆盖：</p>
                  <p>位置：<code>{knowledgeDoc.rel}</code></p>
                  <p>
                    expectedHash：<code title={knowledgeDoc.hash}>{knowledgeDoc.hash.slice(0, 16)}…</code>
                    {' '}· 修订 {knowledgeDoc.revision} · 知识库 {knowledgeDoc.libraryId}
                  </p>
                  <p>若原件已被外部修改，服务会返回 HASH_CONFLICT 并保留当前表单。</p>
                </div>
              ) : (
                <>
                  <StudioFormField
                    label="目标目录（相对当前空间知识库）"
                    hint="推荐：02-项目资料；可改成你确认的目标目录。"
                  >
                    <input
                      type="text"
                      className="rv-input"
                      data-knowledge-dir=""
                      aria-label="知识库目标目录"
                      value={archiveDir}
                      placeholder="02-项目资料"
                      onChange={(event) => setArchiveDir(event.currentTarget.value)}
                    />
                  </StudioFormField>
                  <StudioFormField label="文件名">
                    <input
                      type="text"
                      className="rv-input"
                      data-knowledge-name=""
                      aria-label="知识库文件名"
                      value={archiveName}
                      placeholder="产品资料.md"
                      onChange={(event) => setArchiveName(event.currentTarget.value)}
                    />
                  </StudioFormField>
                </>
              )}
              <div>
                <div className="ph-dialogLabel">内容预览</div>
                <pre
                  className="rv-outputPre"
                  data-knowledge-preview=""
                  style={{ maxHeight: 200, overflow: 'auto', margin: 0, whiteSpace: 'pre-wrap' }}
                >
                  {archiveContent}
                </pre>
              </div>
              <p className="ph-hint">
                确认后才会调用当前空间知识库写入并回读验证；不调用模型，不自动写入 MyBrain 或长期记忆。
              </p>
              {knowledgeError ? (
                <p role="alert" data-knowledge-error="" className="ph-dialogError">
                  {knowledgeError}
                </p>
              ) : null}
              <div className="ph-stageActions ph-dialogActions">
                <button
                  type="button"
                  className="rv-btn"
                  data-knowledge-cancel=""
                  disabled={archiveBusy}
                  onClick={cancelArchiveDialog}
                >
                  取消
                </button>
                <button
                  type="button"
                  className="rv-primaryBtn"
                  data-knowledge-confirm=""
                  disabled={archiveBusy}
                  onClick={() => void confirmArchive()}
                >
                  {archiveBusy
                    ? '正在保存到知识库…'
                    : archiveMode === 'update'
                      ? '确认更新知识库原件'
                      : '确认保存到知识库'}
                </button>
              </div>
            </StudioModalOverlay>
          ) : null}
        </div>
      </RestoredBody>
    </RestoredRoot>
  )
}

export default RestoredProductHubStudio
