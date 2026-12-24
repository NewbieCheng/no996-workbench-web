/**
 * Streamlined 产品中心 (product-hub) sharing RestoredHeader single-row topbar.
 *
 * 本页维护的是创作草稿：表单通过 StudioHistory 自动暂存到当前空间的业务存储，
 * 手动版本进入本页历史。知识库归档是独立、显式确认的动作，经当前空间的
 * Knowledge Host 写入并回读验证；未接入 MyBrain 写入。
 * 产品中心同时承载「三阶段产品分析」：产品知识母文档（product-hub:knowledge）
 * → 用户画像与消费场景（product-hub:insights）→ 核心卖点（product-hub:generate）
 * 第三阶段以独立确认的核心卖点为准。每一阶段只读取本轮
 * completed 结果，且必须由用户核对/编辑并确认后才能进入下一阶段；AI 结果
 * 先回填阶段卡片，用户确认前不会自动进入下一步。本页不伪造模型响应。
 *
 * 页面布局对齐六页原型：上方产品表（图、名称副标题、类别、规格、档案状态、操作），
 * 下方选中产品档案、资料来源与补充资料入口、三张成果卡（展示序：母文档 / 核心卖点 /
 * 用户洞察）；点卡在弹窗中编辑、生成、确认。新建只粘贴产品介绍或添加资料。
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react'
import {
  AlertTriangle,
  Check,
  FileText,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Target,
  Trash2,
  Users,
} from 'lucide-react'
import restoredCss from './shared/restored.css'
import visualCss from './visual-studios.css'
// position.css 同时承载产品中心 .ph-* 布局样式，保留引入；深入定位六章 UI 已删除。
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
  ANALYSIS_STEP_LABELS,
  ARTIFACT_TITLES,
  EMPTY_PRODUCT_FORM,
  STAGE_DOC_LABELS,
} from './product-hub/options.ts'
import {
  aiSourceOf,
  analysisMetaOf,
  archiveDefaultBaseName,
  buildSellingPointsConfirmation,
  buildProductArchiveMarkdown,
  buildProductFactsText,
  buildProductRows,
  clampText,
  clearSellingPointsConfirmation,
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
  normalizeArtifactDocs,
  normalizeProductIntake,
  normalizeProductForm,
  outcomeIssueOf,
  parseSellingPointCandidates,
  parseInsightReportItem,
  PRODUCT_INTAKE_LIMIT,
  sellingPointsStatusOf,
  verifiedDocFromReceipt,
} from './product-hub/model.ts'
import {
  PRODUCT_TABLE_EMPTY_TEXT,
  buildProductColumns,
  productRowKey,
} from './product-hub/columns.tsx'
import {
  ProductStageSummaries,
  type ProductStageSummary,
} from './product-hub/summary-cards.tsx'
import {
  buildProductArtifacts,
  downloadMarkdownFile,
} from './product-hub/artifacts.ts'
import {
  applyExtractionSelection,
  EXTRACTION_FIELD_LABELS,
  EXTRACTION_VALUE_LIMITS,
  extractionCurrentValue,
  parseExtractionItems,
} from './product-hub/extraction.ts'
import { ProductIntakePanel } from './product-hub/extraction-panel.tsx'
import { InsightReportView } from './product-hub/insight-report.tsx'
import { MarkdownSectionView } from './product-hub/markdown-sections.tsx'
import {
  buildSeedProductForm,
  emptySeedLedger,
  isBlankProductDraft,
  planSeedImport,
  readSeedLedger,
  seedImageForId,
  writeSeedLedger,
  type ProductSeedLedger,
} from './product-hub/seed-import.ts'
import type {
  AnalysisDoc,
  AnalysisStep,
  ExtractionBatch,
  ExtractionFieldKey,
  ExtractState,
  ProductAnalysisState,
  ProductArtifactKey,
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

function excerptOf(raw: string, fallback: string): string {
  const line = raw
    .split(/\r?\n/)
    .map((item) => item.replace(/^[\s#>*_`~-]+/, '').trim())
    .find(Boolean)
  if (!line) return fallback
  return line.length > 92 ? `${line.slice(0, 92)}…` : line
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
  const [candidates, setCandidates] = useState<SellingPointCandidate[]>([])
  const [pointsExpanded, setPointsExpanded] = useState(false)
  const [candidatesExpanded, setCandidatesExpanded] = useState(false)
  const [composing, setComposing] = useState(false)
  const [archiveOpen, setArchiveOpen] = useState(false)
  const [archiveTarget, setArchiveTarget] = useState<'legacy' | ProductArtifactKey>('legacy')
  const [archiveMode, setArchiveMode] = useState<'create' | 'update'>('create')
  const [archiveDir, setArchiveDir] = useState('02-项目资料')
  const [archiveName, setArchiveName] = useState('')
  const [archiveBusy, setArchiveBusy] = useState(false)
  const [knowledgeError, setKnowledgeError] = useState('')
  const [knowledgeMessage, setKnowledgeMessage] = useState('')
  const [extractState, setExtractState] = useState<ExtractState>('idle')
  const [extractMessage, setExtractMessage] = useState('')
  const [extractBatch, setExtractBatch] = useState<ExtractionBatch | null>(null)
  const [stageOpen, setStageOpen] = useState(false)
  const [supplementOpen, setSupplementOpen] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [sourceOpen, setSourceOpen] = useState(false)
  const [createText, setCreateText] = useState('')
  const [createAttachments, setCreateAttachments] = useState<string[]>([])
  const [seedLedger, setSeedLedger] = useState<ProductSeedLedger | null>(() => readSeedLedger(scopeKey))
  const [seedImporting, setSeedImporting] = useState(false)
  const abortRef = useRef<AbortController | null>(null)
  const extractAbortRef = useRef<AbortController | null>(null)
  const extractSeqRef = useRef(0)
  const nameInputRef = useRef<HTMLInputElement | null>(null)
  const createFileRef = useRef<HTMLInputElement | null>(null)
  const stateRef = useRef(state)
  stateRef.current = state
  const actionsRef = useRef(actions)
  actionsRef.current = actions
  const hostRef = useRef(context?.products ?? [])
  hostRef.current = context?.products ?? []
  const seedLedgerRef = useRef(seedLedger)
  seedLedgerRef.current = seedLedger
  const seedImportInFlightRef = useRef(false)
  const autoSeedCheckedRef = useRef(false)
  const hydratedRef = useRef(false)
  const lastSavedJsonRef = useRef('')
  const savePendingRef = useRef(false)
  const queuedSnapshotRef = useRef<{ json: string; data: ProductHubForm; source?: StudioHistoryEntry<ProductHubForm>['source'] } | null>(null)

  const history = useStudioHistory<ProductHubForm>(context, 'product-hub')
  const historyRef = useRef(history)
  historyRef.current = history

  useEffect(() => () => {
    abortRef.current?.abort()
    extractAbortRef.current?.abort()
  }, [])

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
        // 任何卖点增删改都使既有卖点确认失效；保留最近记录，页面据此显示“待复核”。
        const finalForm = nextForm.analysis
          && JSON.stringify(base.sellingPoints) !== JSON.stringify(nextForm.sellingPoints)
          ? { ...nextForm, analysis: clearSellingPointsConfirmation(nextForm.analysis, false) }
          : nextForm
        const next: ProductLocalState = {
          ...prev,
          drafts: { ...prev.drafts, [key]: finalForm },
        }
        writeFoundationDraft(scopeKey, next)
        return next
      })
    },
    [scopeKey],
  )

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

  const updateIntake = (text: string): void => {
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
  }

  /** 本地种子草稿合成的列表引用（宿主尚未回流时也要能在表内被选中/搜索）。 */
  const seedDraftRefs = useMemo<StudioReference[]>(() => {
    const hostIds = new Set(hostProducts.map((product) => product.id))
    const refs: StudioReference[] = []
    for (const [key, draft] of Object.entries(state.drafts)) {
      const seed = (draft as ProductHubForm).seed
      if (!seed || key !== seed.seedId || hostIds.has(seed.seedId)) continue
      refs.push({ id: seed.seedId, label: draft.name.trim() || seed.seedId, hint: seed.subtitle })
    }
    return refs
  }, [hostProducts, state.drafts])
  const searchableProducts = useMemo(
    () => [...hostProducts, ...seedDraftRefs],
    [hostProducts, seedDraftRefs],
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

  const validation = validateProduct(form)

  const snapshot = useMemo<ProductHubForm>(() => normalizeProductForm(form), [form])
  const snapshotJson = useMemo(() => JSON.stringify(snapshot), [snapshot])
  const initialSnapshotJsonRef = useRef(snapshotJson)
  const formRef = useRef<ProductHubForm>(snapshot)
  formRef.current = snapshot
  const analysis = useMemo(() => normalizeAnalysisState(snapshot.analysis), [snapshot])
  const pointsStatus = useMemo(() => sellingPointsStatusOf(snapshot, analysis), [snapshot, analysis])
  const artifacts = useMemo(
    () => buildProductArtifacts(snapshot, selectedProductRef),
    [snapshot, selectedProductRef],
  )
  const draftSummary = useMemo(() => {
    const base = [
      `产品名称：${form.name || '（未填）'}`,
      `核心卖点（${pointsStatus.label}）：\n${formatSellingPoints(form.sellingPoints)}`,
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
    ].filter(Boolean).join('\n\n')
    return clampText([base, stageDocs].filter(Boolean).join('\n\n'), 18000)
  }, [form, verifiedRel, analysis, pointsStatus])

  const archiveContent = useMemo(
    () => buildProductArchiveMarkdown(snapshot, selectedProductRef),
    [snapshot, selectedProductRef],
  )

  const applyDraft = useCallback((raw: unknown): ProductHubForm => {
    resetExtraction()
    setCandidates([])
    setPointsExpanded(false)
    setCandidatesExpanded(false)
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
  }, [scopeKey, resetExtraction])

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

  /**
   * 导入预置示例产品：先建本地版本（版本号 + saveVersion），再尽力写入知识库；
   * 知识库失败不回滚本地版本，只在消息里提示稍后在卡片上归档。账本防重复导入。
   */
  const runSeedImport = useCallback(async (reason: 'auto' | 'manual'): Promise<void> => {
    if (seedImportInFlightRef.current) return
    seedImportInFlightRef.current = true
    setSeedImporting(true)
    try {
      const now = Date.now()
      const ledgerNow = readSeedLedger(scopeKey) ?? seedLedgerRef.current
      const draftsNow = stateRef.current.drafts as Record<string, ProductHubForm>
      const hostNames = (hostRef.current ?? []).map((product) => product.label)
      const plan = planSeedImport({ ledger: ledgerNow, drafts: draftsNow, hostNames })
      const entries = [...plan.create, ...plan.retryKnowledge]
      if (entries.length === 0) {
        if (reason === 'manual') {
          const message = '示例产品已在账本中导入，或已有同名产品，暂无需要导入的示例。'
          setNotice(message)
          notify(actionsRef.current, message, 'info')
        }
        return
      }
      const currentBlank = Object.values(draftsNow).every((draft) => isBlankProductDraft(draft))
      const createdForms = new Map<string, ProductHubForm>()
      for (const entry of plan.create) createdForms.set(entry.seed.id, buildSeedProductForm(entry.seed, now))
      if (createdForms.size > 0) {
        const firstId = plan.create[0]!.seed.id
        setState((prev) => {
          const drafts = { ...prev.drafts }
          const baselines = { ...prev.baselines }
          const versions = { ...prev.versions }
          for (const [id, form] of createdForms) {
            drafts[id] = cloneProductForm(form)
            baselines[id] = cloneProductForm(form)
            versions[id] = (prev.versions[id] ?? 0) + 1
          }
          const next: ProductLocalState = {
            ...prev,
            drafts,
            baselines,
            versions,
            ...(currentBlank ? { sourceId: firstId } : {}),
          }
          writeFoundationDraft(scopeKey, next)
          return next
        })
      }
      const ledger: ProductSeedLedger = {
        ...(ledgerNow ?? emptySeedLedger(now)),
        importedAt: ledgerNow?.importedAt || now,
        seedIds: [...new Set([...(ledgerNow?.seedIds ?? []), ...entries.map((entry) => entry.seed.id)])],
        tombstones: ledgerNow?.tombstones ?? [],
      }
      writeSeedLedger(scopeKey, ledger)
      seedLedgerRef.current = ledger
      setSeedLedger(ledger)
      for (const form of createdForms.values()) {
        try {
          await historyRef.current.save(
            historyTitleOf(form),
            form,
            `${historySummaryOf(form)} · 预置示例导入（示例 · 待确认）`,
            { kind: 'manual' },
          )
        } catch {
          // 本地草稿已落盘（writeFoundationDraft）；版本保存失败不阻断导入，消息中如实提示。
        }
      }
      const kbFailed: string[] = []
      for (const entry of entries) {
        const baseForm = createdForms.get(entry.seed.id)
          ?? normalizeProductForm(draftsNow[entry.seed.id] ?? EMPTY_PRODUCT_FORM)
        if (baseForm.knowledgeDoc) continue
        try {
          const receipt = await createStudioKnowledgeClient().saveArchiveDocument({
            mode: 'create',
            dir: '02-项目资料',
            name: `${entry.seed.name} 产品资料`,
            content: buildProductArchiveMarkdown(baseForm, null),
          })
          const verified = verifiedDocFromReceipt(receipt)
          setState((prev) => {
            const current = normalizeProductForm(prev.drafts[entry.seed.id] ?? baseForm)
            if (current.knowledgeDoc) return prev
            const nextForm = normalizeProductForm({ ...current, knowledgeDoc: verified, masterDocRef: verified.rel })
            const next: ProductLocalState = {
              ...prev,
              drafts: { ...prev.drafts, [entry.seed.id]: nextForm },
            }
            writeFoundationDraft(scopeKey, next)
            return next
          })
        } catch {
          kbFailed.push(entry.seed.name)
        }
      }
      const parts: string[] = []
      if (createdForms.size > 0) parts.push(`已导入 ${createdForms.size} 款示例产品（示例 · 待确认）。`)
      if (plan.retryKnowledge.length > 0 && createdForms.size === 0) parts.push('示例产品已在本地草稿中。')
      if (kbFailed.length > 0) {
        parts.push(`「${kbFailed.join('、')}」知识库写入未完成，已保留本地版本，可稍后在卡片上归档。`)
      }
      const message = parts.join('')
      if (message) {
        setNotice(message)
        notify(actionsRef.current, message, kbFailed.length > 0 ? 'warning' : 'ok')
      }
    } catch {
      const message = reason === 'manual'
        ? '导入示例产品失败，本地草稿未受影响，可稍后重试。'
        : '示例产品自动导入失败，可在空列表点「导入示例产品」重试。'
      setNotice(message)
      notify(actionsRef.current, message, 'warning')
    } finally {
      seedImportInFlightRef.current = false
      setSeedImporting(false)
    }
  }, [scopeKey])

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

  // 首次打开自动导入：宿主与本地均无产品、账本不存在时才触发（只检查一次）。
  useEffect(() => {
    if (autoSeedCheckedRef.current) return
    if (history.status !== 'ready' || !hydratedRef.current) return
    autoSeedCheckedRef.current = true
    if ((hostRef.current ?? []).length > 0) return
    if ((readSeedLedger(scopeKey) ?? seedLedgerRef.current)) return
    const meaningful = Object.values(stateRef.current.drafts)
      .some((draft) => !isBlankProductDraft(draft as ProductHubForm))
    if (meaningful) return
    void runSeedImport('auto')
  }, [history.status, scopeKey, runSeedImport, snapshotJson])

  const selectSource = useCallback((sourceId: string, ref: StudioReference | null) => {
    resetExtraction()
    setCandidates([])
    setPointsExpanded(false)
    setCandidatesExpanded(false)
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
  }, [context, scopeKey, resetExtraction])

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
    if (text) updateIntake(createText)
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

  const runDocStage = async (step: 0 | 1): Promise<void> => {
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
  }

  /* ---------------- AI selling points ---------------- */

  const handleExtract = async (): Promise<void> => {
    if (runState === 'running' || extractState === 'running') return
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
  }

  /* ---------------- free-input structured extraction ---------------- */

  const runProductExtraction = async (): Promise<void> => {
    if (runState === 'running' || extractState === 'running') return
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
        productRefId: selectedProductRef?.id ?? state.sourceId ?? '',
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

  const cancelRun = (): void => {
    if (runState === 'running') {
      abortRef.current?.abort()
      setRunState('cancelled')
      setRunMessage('已取消本次执行；表单与已有内容保持不变。')
    }
    if (extractState === 'running') cancelExtraction()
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
    const original = historyRef.current.entries.find(entry=>entry.source?.kind==='ai' &&
      accepted.every(item=>entry.data.sellingPoints?.some(point=>point.id===item.id)))
    const edited = accepted.some(item=>!original?.data.sellingPoints.some(point=>
      point.id===item.id && point.text===item.text && point.evidence===item.evidence))
    const source: StudioHistoryEntry<ProductHubForm>['source'] = {...original?.source,kind:edited?'manual':'ai'}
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

  const openArchiveDialog = (mode: 'create' | 'update', target: 'legacy' | ProductArtifactKey = 'legacy'): void => {
    if (target === 'legacy') {
      if (mode === 'update' && !knowledgeDoc) {
        setKnowledgeError('当前还没有已验证的知识库原件；请先保存到知识库。')
        return
      }
      setArchiveTarget('legacy')
      setArchiveName(archiveDefaultBaseName(form.name, '产品资料'))
    } else {
      const artifact = artifacts[target]
      if (!artifact.produced) {
        notify(actions, `「${artifact.title}」尚未产出，暂不能归档。`, 'warning')
        return
      }
      if (mode === 'update' && !artifact.archiveDoc) {
        notify(actions, `「${artifact.title}」尚未归档入库；请先归档创建。`, 'warning')
        return
      }
      setArchiveTarget(target)
      setArchiveName(artifact.archiveBaseName)
    }
    setArchiveMode(mode)
    setArchiveDir('02-项目资料')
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
    const target = archiveTarget
    const currentDoc = target === 'legacy'
      ? extractVerifiedKnowledgeDoc(currentForm.knowledgeDoc)
      : (normalizeArtifactDocs(currentForm.artifactDocs)?.[target] ?? null)
    if (archiveMode === 'update' && !currentDoc) {
      setKnowledgeError(target === 'legacy'
        ? '当前还没有已验证的知识库原件；请取消后重新点击「保存到知识库…」。'
        : '该档案还没有已验证的归档回执；请取消后重新点击「归档入库…」。')
      return
    }
    const mode: 'create' | 'update' = archiveMode === 'update' && currentDoc ? 'update' : 'create'
    const currentArtifact = target === 'legacy' ? null : buildProductArtifacts(currentForm, selectedProductRef)[target]
    const content = target === 'legacy'
      ? buildProductArchiveMarkdown(currentForm, selectedProductRef)
      : (currentArtifact?.markdown ?? '')
    if (!content.trim()) {
      setKnowledgeError(target === 'legacy' ? '当前草稿为空，无法生成知识库文档。' : '该档案尚未产出正文，无法归档。')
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
      const nextForm = target === 'legacy'
        ? normalizeProductForm({
            ...currentForm,
            knowledgeDoc: verified,
            masterDocRef: verified.rel,
          })
        : normalizeProductForm({
            ...currentForm,
            artifactDocs: {
              ...(normalizeArtifactDocs(currentForm.artifactDocs) ?? {}),
              [target]: verified,
            },
          })
      updateForm(() => nextForm)
      setArchiveOpen(false)
      setArchiveBusy(false)
      const artifactLabel = currentArtifact ? `「${currentArtifact.title}」` : ''
      const message = `已${mode === 'update' ? '更新入库' : '归档入库'}并回读验证${artifactLabel}：${verified.rel}（修订 ${verified.revision} · 知识库 ${verified.libraryId} · 哈希 ${verified.hash.slice(0, 12)}…）`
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

  const selectedCandidateCount = candidates.filter((candidate) => candidate.selected).length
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
  const seedPlan = useMemo(
    () => planSeedImport({
      ledger: seedLedger,
      drafts: state.drafts as Record<string, ProductHubForm>,
      hostNames: hostProducts.map((product) => product.label),
    }),
    [seedLedger, state.drafts, hostProducts],
  )
  const pendingSeedCount = seedPlan.create.length + seedPlan.retryKnowledge.length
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
    const stageTitle = `阶段 ${step + 1} · ${ARTIFACT_TITLES[step]}`
    const artifactKey: ProductArtifactKey = step === 0 ? 'knowledge' : 'insights'
    const archivedDoc = form.artifactDocs?.[artifactKey] ?? null
    const description = step === 0
      ? '把当前产品草稿与引用资料整理为《产品知识母文档》：忠实原始资料，标注来源、缺口与冲突，本阶段不做营销风险删除。'
      : '基于已确认的母文档反推 3–5 类核心用户、6–8 个具体消费场景与 3 组优先组合，形成《产品用户洞察确认卡》。结构化洞察报告只展示官方会话返回并经校验的字段。'
    const gateOpen = step === 0 || Boolean(analysis.knowledge?.confirmed)
    const gateMessage = step === 1 ? '请先确认阶段 1《产品知识母文档》，才能生成并进入阶段 2。' : ''
    const busyHere = runState === 'running' && runStep === step
    const canRun = connected && runState !== 'running' && extractState !== 'running' && gateOpen
    const runTitle = !connected
      ? aiReason
      : !gateOpen
        ? gateMessage
        : busyHere
          ? '本阶段正在执行，请等待官方会话回填'
          : '由当前空间官方会话生成真实结果'
    const stateLabel = doc ? (doc.confirmed ? '已确认' : doc.stale ? '上游已更新' : '待确认') : '待生成'
    const stateClass = doc ? (doc.confirmed ? 'is-ok' : doc.stale ? 'is-warn' : 'is-draft') : 'is-empty'
    const docMeta = doc
      ? [
          doc.origin === 'manual' ? '本人编辑' : 'AI 生成',
          formatAnalysisTime(doc.meta.generatedAt),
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
        {step === 1 && doc ? <InsightReportView report={doc.report} /> : null}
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
            <MarkdownSectionView
              content={doc.content}
              title={step === 0 ? '母文档章节视图' : '洞察卡原文章节视图'}
              dataKind={artifactKey}
            />
            {doc.confirmed ? (
              <p className="ph-confirmedLine" data-product-confirmed-at={step}>
                <Check size={13} aria-hidden="true" />
                <span>已由你确认{formatAnalysisTime(doc.confirmedAt) ? ` · ${formatAnalysisTime(doc.confirmedAt)}` : ''}；后续阶段以这份内容为准。</span>
              </p>
            ) : null}
            {archivedDoc ? (
              <p className="ph-artifactLine" data-product-artifact-archive-info={artifactKey}>
                <Check size={13} aria-hidden="true" />
                <span>
                  已归档入库 · 修订 {archivedDoc.revision}
                </span>
              </p>
            ) : (
              <p className="ph-hint" data-product-artifact-archive-info={artifactKey}>
                尚未归档入库；可在下方成果卡中导出或归档。
              </p>
            )}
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
              <span>{doc.confirmed ? '本阶段已确认' : '确认本阶段'}</span>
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
          {doc && !doc.confirmed ? (
            <span className="ph-hint">确认本阶段只进入下一步；归档入库需在顶栏归档菜单单独确认。</span>
          ) : null}
        </div>
      </div>
    )
  }

  const renderStageThree = () => {
    const pointsArtifact = artifacts.points
    const busyHere = runState === 'running' && runStep === 2
    const gateMessage = '请先依次确认阶段 1《产品知识母文档》与阶段 2《用户画像与消费场景》，才能开始阶段 3。'
    const canSell = connected && runState !== 'running' && extractState !== 'running' && stageThreeOpen
    const sellTitle = !connected
      ? aiReason
      : !stageThreeOpen
        ? gateMessage
        : runState === 'running'
          ? '当前有 AI 执行进行中，请等待完成或先取消'
          : '调用 Skill no996-studio-product-selling-points 提炼 5–8 条带原文依据的核心卖点候选（旧版 3–5 条结果仍可读）'
    const sellingStatus = pointsStatus
    const stageStateLabel = sellingStatus.label
    const stageStateClass = sellingStatus.state === 'confirmed'
      ? 'is-ok'
      : sellingStatus.state === 'stale' || sellingStatus.state === 'review'
        ? 'is-warn'
        : sellingStatus.state === 'empty'
          ? 'is-empty'
          : 'is-draft'
    const stageDataState = sellingStatus.state === 'confirmed'
      ? 'confirmed'
      : sellingStatus.state === 'empty'
        ? 'empty'
        : 'awaiting-confirm'
    const stageThreeHint = !stageThreeOpen
      ? '请先依次确认阶段 1、2，再提炼并确认有依据的核心卖点。'
      : sellingStatus.state === 'confirmed' && sellingStatus.confirmedAt
        ? `核心卖点已由你确认 · ${formatAnalysisTime(sellingStatus.confirmedAt)}。`
        : sellingStatus.reason
    const canConfirmStage = stageThreeOpen
      && sellingStatus.canConfirm
      && runState !== 'running'
      && extractState !== 'running'
    const confirmTitle = sellingStatus.state === 'confirmed'
      ? '阶段 3 已确认'
      : !stageThreeOpen
        ? gateMessage
        : sellingStatus.substantiveCount === 0
          ? '至少需要 1 条同时填写了卖点描述与依据的核心卖点'
          : '确认后完成三步分析；不代表归档入库'
    const primaryPointIndex = Math.max(
      0,
      form.sellingPoints.findIndex((point) => point.text.trim() || point.evidence.trim()),
    )
    const otherPointEntries = form.sellingPoints
      .map((point, index) => ({ point, index }))
      .filter(({ index }) => index !== primaryPointIndex)
    const renderPointRow = (
      sp: (typeof form.sellingPoints)[number],
      idx: number,
    ) => (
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
            placeholder="依据 / 实测来源（确认阶段 3 前必填）"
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
    )
    const renderCandidateRow = (candidate: (typeof candidates)[number], idx: number) => (
      <StudioFormField
        key={candidate.id}
        label={`AI 候选卖点 ${idx + 1}${idx === 0 ? '（首选）' : ''}`}
        className="ph-itemField"
      >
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
            placeholder="依据 / 原文说明（确认阶段 3 前必须填写；请核对事实后再采用）"
            aria-label={`候选卖点 ${idx + 1} 依据`}
            onChange={(event) => updateCandidate(candidate.id, { evidence: event.currentTarget.value })}
          />
        </div>
      </StudioFormField>
    )
    return (
      <div
        className="ph-stage"
        key="stage-2"
        data-product-stage={2}
        data-product-stage-state={stageDataState}
        data-product-skill={studioBinding('product-hub:generate')}
      >
        <div className="ph-stageHead">
          <div className="ph-stageHeadMain">
            <span className="ph-stageIcon" aria-hidden="true"><Target size={16} /></span>
            <div>
              <h3 className="ph-stageTitle">阶段 3 · {ARTIFACT_TITLES[2]}</h3>
              <p className="ph-stageDesc">
                基于已确认的母文档与洞察卡提炼核心卖点候选（默认突出首选，其余可展开）。至少核对并确认 1 条同时带卖点描述与依据的核心卖点，即可完成三步分析。
              </p>
            </div>
          </div>
          <span className={`ph-chip ${stageStateClass}`} data-product-stage-chip={2}>{stageStateLabel}</span>
        </div>
        {!stageThreeOpen ? (
          <p className="ph-gate" role="note" data-product-stage-gate={2}>
            <AlertTriangle size={13} aria-hidden="true" />
            <span>{gateMessage}</span>
          </p>
        ) : null}
        {sellingStatus.state === 'stale' ? (
          <p className="ph-gate ph-gate--warn" role="note" data-product-selling-points-stale="">
            <AlertTriangle size={13} aria-hidden="true" />
            <span>上游文档已更新，现有核心卖点基于旧版本，请重新核对并确认阶段 3。</span>
          </p>
        ) : null}
        {sellingStatus.state === 'review' ? (
          <p className="ph-gate ph-gate--warn" role="note" data-product-selling-points-review="">
            <AlertTriangle size={13} aria-hidden="true" />
            <span>核心卖点或确认记录已变化，上次确认已失效；请复核后重新确认阶段 3。</span>
          </p>
        ) : null}
        {pointsArtifact.archived ? (
          <p className="ph-artifactLine" data-product-artifact-archive-info="points">
            <Check size={13} aria-hidden="true" />
            <span>
              已归档入库 · 修订 {pointsArtifact.archiveDoc!.revision}
            </span>
          </p>
        ) : (
          <p className="ph-hint" data-product-artifact-archive-info="points">
            尚未归档入库；可在下方成果卡中导出或归档。
          </p>
        )}

        <div className="ph-subBlock" data-product-sub="selling-points">
          <div className="ph-subHead">
            <h4 className="ph-subTitle">
              核心卖点与依据 ({form.sellingPoints.length}/{MAX_SELLING_POINTS})
            </h4>
            <span className={`ph-chip ${stageStateClass}`} data-product-selling-points-chip="">
              {sellingStatus.label}
              {sellingStatus.substantiveCount > 0 ? ` · ${sellingStatus.substantiveCount} 条有依据` : ''}
            </span>
            <button
              type="button"
              className="rv-btn rv-btn--sm"
              disabled={form.sellingPoints.length >= MAX_SELLING_POINTS}
              onClick={() => {
                setPointsExpanded(true)
                updateForm((prev) => ({
                  ...prev,
                  sellingPoints: [...prev.sellingPoints, { id: nextFoundationId('sp'), text: '', evidence: '' }],
                }))
              }}
            >
              <Plus size={12} aria-hidden="true" />
              <span>添加卖点</span>
            </button>
          </div>
          {form.sellingPoints.length > 0 ? (
            <div className="rv-screenList" data-product-selling-points={form.sellingPoints.length}>
              {form.sellingPoints[primaryPointIndex]
                ? renderPointRow(form.sellingPoints[primaryPointIndex]!, primaryPointIndex)
                : null}
              {otherPointEntries.length > 0 ? (
                <details
                  className="ph-more"
                  data-product-more-points=""
                  open={pointsExpanded}
                  onToggle={(event) => setPointsExpanded(event.currentTarget.open)}
                >
                  <summary className="ph-moreSummary">
                    查看其余 {otherPointEntries.length} 条卖点
                    <span className="ph-moreHint">默认先看首选卖点与依据</span>
                  </summary>
                  <div className="rv-screenList">
                    {otherPointEntries.map(({ point, index }) => renderPointRow(point, index))}
                  </div>
                </details>
              ) : null}
            </div>
          ) : (
            <p className="ph-hint">尚无核心卖点：可直接「添加卖点」手写，或由官方会话提炼候选后逐项勾选采用。</p>
          )}
          <div className="ph-stageActions">
            <button
              type="button"
              className="rv-primaryBtn"
              disabled={!canConfirmStage}
              title={confirmTitle}
              onClick={() => confirmStage(2)}
              data-product-confirm={2}
            >
              <Check size={13} aria-hidden="true" />
              <span>{sellingStatus.state === 'confirmed' ? '本阶段已确认' : '确认本阶段'}</span>
            </button>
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
            <span className="ph-hint">
              AI 返回 5–8 条有据候选（旧版 3–5 条仍可读）；默认突出首选候选，其余可展开查看。候选需勾选并「采用所选」后才写入核心卖点。
            </span>
          </div>
          <p className="ph-hint" data-product-stage3-hint="">{stageThreeHint}</p>
          {form.sellingPoints.length > 0 && sellingStatus.state !== 'confirmed' ? (
            <p className="ph-hint">至少 1 条卖点同时填写描述与依据后才能确认；确认只完成三步分析，归档入库需在顶栏归档菜单单独确认。</p>
          ) : null}
          {candidates.length > 0 ? (
            <section aria-label="AI 候选卖点" data-product-candidates={candidates.length} className="ph-candidates">
              <h4 className="ph-subTitle">
                AI 候选卖点（{candidates.length}）· 尚未合入表单 · 已选 {selectedCandidateCount}
              </h4>
              <p className="ph-hint">
                默认突出第一候选（首选卖点）；其余候选可展开核对/编辑。候选内容可自由编辑；只有勾选并点击「采用所选」后才会写入上方「核心卖点与依据」。未勾选的候选不会改动表单；缺少描述或依据的候选不会被采用。
              </p>
              <div className="rv-screenList">
                {candidates[0] ? renderCandidateRow(candidates[0], 0) : null}
                {candidates.length > 1 ? (
                  <details
                    className="ph-more"
                    data-product-more-candidates=""
                    open={candidatesExpanded}
                    onToggle={(event) => setCandidatesExpanded(event.currentTarget.open)}
                  >
                    <summary className="ph-moreSummary">
                      展开其余 {candidates.length - 1} 条候选
                      <span className="ph-moreHint">默认先看首选候选</span>
                    </summary>
                    <div className="rv-screenList">
                      {candidates.slice(1).map((candidate, offset) => renderCandidateRow(candidate, offset + 1))}
                    </div>
                  </details>
                ) : null}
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
                <span className="ph-hint">只采用同时填写了卖点描述与依据的候选。</span>
              </div>
            </section>
          ) : null}
        </div>

      </div>
    )
  }

  const materialRefList = materialRefsFor(form)
  const materialSourceText = materialRefList.length > 0
    ? materialRefList.map((ref) => `${ref.label}${ref.version ? `（${ref.version}）` : ''}`).join('、')
    : form.materialRefIds.length > 0
      ? `草稿记录 ${form.materialRefIds.length} 项素材 ID；当前空间未提供对应档案`
      : '未引用素材'
  const supplementFilled = [form.price.trim(), form.specs.trim(), form.certificates.trim(), verifiedRel]
    .filter(Boolean).length
  const supplementSummary = supplementFilled > 0 ? `已填 ${supplementFilled} 项 · 展开编辑` : '未填写（可选）'
  const pointsFilled = filledPointCount(form)
  const profileNeedsReview = Boolean(
    analysis.knowledge?.stale
    || analysis.insights?.stale
    || pointsStatus.state === 'stale'
    || pointsStatus.state === 'review',
  )
  const profileStateTone: 'ok' | 'draft' | 'warn' | 'empty' = pointsStatus.state === 'confirmed'
    ? 'ok'
    : profileNeedsReview
      ? 'warn'
      : (analysis.knowledge || analysis.insights || confirmedStages > 0 || pointsFilled > 0)
        ? 'draft'
        : 'empty'
  const profileStateLabel = pointsStatus.state === 'confirmed'
    ? '三步分析已确认'
    : profileNeedsReview
      ? (pointsStatus.state === 'stale' || analysis.knowledge?.stale || analysis.insights?.stale
          ? '上游已更新 · 待复核'
          : '卖点待复核')
      : confirmedStages > 0
        ? `已确认 ${confirmedStages}/3 阶段`
        : (analysis.knowledge || analysis.insights || pointsFilled > 0)
          ? '分析待确认'
          : '草稿待填写'
  const knowledgeExcerpt = analysis.knowledge
    ? excerptOf(analysis.knowledge.content, '母文档正文待核对')
    : '把当前产品草稿与引用资料整理为产品知识母文档。'
  const insightsExcerpt = analysis.insights
    ? excerptOf(analysis.insights.content, '用户洞察正文待核对')
    : '基于已确认的母文档，梳理 3–5 类核心用户与 6–8 个消费场景。'
  const primaryPoint = form.sellingPoints.find((point) => point.text.trim() && point.evidence.trim())
    ?? form.sellingPoints.find((point) => point.text.trim() || point.evidence.trim())
  const truncateSnippet = (raw: string, limit: number): string =>
    raw.length > limit ? `${raw.slice(0, limit)}…` : raw
  const stage3Parts: string[] = []
  if (pointsStatus.state === 'stale') stage3Parts.push('上游已更新')
  if (pointsStatus.state === 'review') stage3Parts.push('卖点已变更 · 待复核')
  if (pointsFilled > 0) {
    const pointText = primaryPoint?.text.trim() ?? ''
    const pointEvidence = primaryPoint?.evidence.trim() ?? ''
    if (pointText && pointEvidence) {
      stage3Parts.push(
        `首选卖点：${truncateSnippet(pointText, 36)}（依据：${truncateSnippet(pointEvidence, 22)}）${pointsStatus.substantiveCount > 1 ? ` 等 ${pointsStatus.substantiveCount} 条有依据` : ''}`,
      )
    } else {
      stage3Parts.push(`已填写 ${pointsFilled} 条卖点，还缺同时有描述与依据的完整卖点`)
    }
  }
  const stage3Excerpt = stage3Parts.length > 0
    ? stage3Parts.join(' · ')
    : '先确认阶段 1、2，再提炼并确认有依据的核心卖点。'
  const stageSummaries: ProductStageSummary[] = [
    {
      step: 0,
      title: ARTIFACT_TITLES[0],
      stateLabel: analysis.knowledge
        ? (analysis.knowledge.confirmed ? '已确认' : analysis.knowledge.stale ? '上游已更新' : '待确认')
        : '待生成',
      stateTone: analysis.knowledge
        ? (analysis.knowledge.confirmed ? 'ok' : analysis.knowledge.stale ? 'warn' : 'draft')
        : 'empty',
      excerpt: knowledgeExcerpt,
      active: analysis.activeStep === 0,
      locked: false,
      produced: artifacts.knowledge.produced,
      archived: artifacts.knowledge.archived,
      archiveLabel: artifacts.knowledge.archiveLabel,
      ...(artifacts.knowledge.produced
        ? {
            onExport: () => handleExportArtifact('knowledge'),
            onArchive: () => openArchiveDialog(artifacts.knowledge.archived ? 'update' : 'create', 'knowledge'),
          }
        : {}),
    },
    {
      step: 1,
      title: ARTIFACT_TITLES[1],
      stateLabel: analysis.insights
        ? (analysis.insights.confirmed ? '已确认' : analysis.insights.stale ? '上游已更新' : '待确认')
        : '待生成',
      stateTone: analysis.insights
        ? (analysis.insights.confirmed ? 'ok' : analysis.insights.stale ? 'warn' : 'draft')
        : 'empty',
      excerpt: insightsExcerpt,
      active: analysis.activeStep === 1,
      locked: !analysis.knowledge?.confirmed,
      gateMessage: '请先确认阶段 1《产品知识母文档》，才能进入阶段 2。',
      prevStep: 0,
      prevLabel: '先确认阶段 1',
      produced: artifacts.insights.produced,
      archived: artifacts.insights.archived,
      archiveLabel: artifacts.insights.archiveLabel,
      ...(artifacts.insights.produced
        ? {
            onExport: () => handleExportArtifact('insights'),
            onArchive: () => openArchiveDialog(artifacts.insights.archived ? 'update' : 'create', 'insights'),
          }
        : {}),
    },
    {
      step: 2,
      title: ARTIFACT_TITLES[2],
      stateLabel: pointsStatus.label,
      stateTone: pointsStatus.tone,
      excerpt: stage3Excerpt,
      active: analysis.activeStep === 2,
      locked: !stageThreeOpen,
      gateMessage: '请先依次确认阶段 1《产品知识母文档》与阶段 2《用户画像与消费场景》，才能开始阶段 3。',
      prevStep: !analysis.knowledge?.confirmed ? 0 : 1,
      prevLabel: !analysis.knowledge?.confirmed ? '先确认阶段 1' : '先确认阶段 2',
      produced: artifacts.points.produced,
      archived: artifacts.points.archived,
      archiveLabel: artifacts.points.archiveLabel,
      ...(artifacts.points.produced
        ? {
            onExport: () => handleExportArtifact('points'),
            onArchive: () => openArchiveDialog(artifacts.points.archived ? 'update' : 'create', 'points'),
          }
        : {}),
    },
  ]
  /** 卡片展示序服从原型：母文档、核心卖点卡、用户洞察卡；生成门禁仍按课程序（母文档→洞察→卖点）。 */
  const stageSummariesDisplay: ProductStageSummary[] = [
    stageSummaries[0]!,
    stageSummaries[2]!,
    stageSummaries[1]!,
  ]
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
  const activeArchiveDoc = archiveTarget === 'legacy'
    ? knowledgeDoc
    : (form.artifactDocs?.[archiveTarget] ?? null)
  const activeArchiveContent = archiveTarget === 'legacy'
    ? archiveContent
    : artifacts[archiveTarget].markdown
  const activeArtifactTitle = archiveTarget === 'legacy' ? '' : artifacts[archiveTarget].title
  const currentRow = productRows.find((row) => row.key === currentKey) ?? null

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
          <RestoredTopbarButton onClick={startNewProduct}>
            + 新建产品
          </RestoredTopbarButton>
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
                subtitle="当前空间的产品档案与本地草稿；点击一行切换，下方会载入对应的产品档案与三阶段分析。"
                badge={`${filteredProducts.length} 款`}
                className="ph-list"
                actions={
                  <>
                    {pendingSeedCount > 0 ? (
                      <button
                        type="button"
                        className="rv-btn rv-btn--sm"
                        disabled={seedImporting}
                        onClick={() => void runSeedImport('manual')}
                        data-product-import-seeds=""
                      >
                        <Plus size={12} aria-hidden="true" />
                        <span>{seedImporting ? '导入中…' : `导入示例产品（${pendingSeedCount}）`}</span>
                      </button>
                    ) : null}
                    <button type="button" className="rv-btn rv-btn--sm" onClick={startNewProduct}>
                      <Plus size={12} aria-hidden="true" />
                      <span>新建产品</span>
                    </button>
                  </>
                }
              >
                <div className="ph-listToolbar">
                  <div className="ph-searchWrap">
                    <Search size={14} aria-hidden="true" />
                    <input
                      type="search"
                      className="rv-input ph-search"
                      value={query}
                      onChange={(event) => setQuery(event.currentTarget.value)}
                      placeholder="搜索产品名称、编号或草稿名…"
                      aria-label="搜索产品"
                    />
                  </div>
                  <span className="ph-listCount" data-product-list-count="">
                    {query.trim()
                      ? `匹配 ${filteredProducts.length} / ${hostProducts.length} 款产品`
                      : `共 ${filteredProducts.length} 款产品 · 含新建草稿`}
                  </span>
                  {query.trim() ? (
                    <button
                      type="button"
                      className="rv-btn rv-btn--sm"
                      onClick={() => setQuery('')}
                      data-product-search-clear=""
                    >
                      清除搜索
                    </button>
                  ) : null}
                </div>
                {hostProducts.length === 0 && seedDraftRefs.length === 0 ? (
                  <div className="ph-emptyBox" role="status" data-product-empty="library">
                    <FileText size={18} aria-hidden="true" />
                    <div className="ph-emptyBoxText">
                      <strong>还没有产品档案</strong>
                      <p>{PRODUCT_TABLE_EMPTY_TEXT}</p>
                    </div>
                    {pendingSeedCount > 0 ? (
                      <button
                        type="button"
                        className="rv-btn"
                        disabled={seedImporting}
                        onClick={() => void runSeedImport('manual')}
                        data-product-import-seeds-empty=""
                      >
                        <Plus size={13} aria-hidden="true" />
                        <span>{seedImporting ? '导入中…' : '导入示例产品'}</span>
                      </button>
                    ) : null}
                    <button type="button" className="rv-primaryBtn" onClick={startNewProduct}>
                      <Plus size={13} aria-hidden="true" />
                      <span>新建产品</span>
                    </button>
                  </div>
                ) : query.trim() && filteredProducts.length === 0 ? (
                  <div className="ph-emptyBox" role="status" data-product-empty="search">
                    <Search size={18} aria-hidden="true" />
                    <div className="ph-emptyBoxText">
                      <strong>没有匹配的产品</strong>
                      <p>未找到与「{query.trim()}」匹配的产品；可清除搜索查看全部。</p>
                    </div>
                    <button type="button" className="rv-btn" onClick={() => setQuery('')}>
                      清除搜索
                    </button>
                  </div>
                ) : null}
                <StudioDataTable<ProductListRow>
                  columns={buildProductColumns({
                    hasDraft: (row) => Boolean(state.drafts[row.key]),
                    isSelected: (row) => row.key === currentKey,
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
                  草稿自动保存在当前空间；点成果卡查看、编辑和确认，归档入库在成果卡中显式操作。
                </p>
              </StudioSection>

              <StudioSection
                title="产品档案"
                subtitle="母文档 → 用户画像与消费场景 → 核心卖点；每一步确认后才能进入下一步。点成果卡在弹窗中查看、编辑和确认。"
                badge={<span data-product-analysis-progress="">{confirmedStages}/3 已确认</span>}
                className="ph-archive"
              >
                <div className="ph-profile" data-product-profile="">
                  <div className="ph-profileHead">
                    <div className="ph-profileHeading">
                      <h3 className="ph-profileName">{form.name.trim() || selectedProductRef?.label || '未命名产品'}</h3>
                      <p className="ph-eyebrow">{currentRow?.subtitle || (selectedProductRef ? '当前空间产品档案' : '本地新建草稿')} ／ 产品档案</p>
                    </div>
                    <span className={`ph-state is-${profileStateTone}`} data-product-profile-state="">
                      {profileStateLabel}
                    </span>
                  </div>
                  <dl className="ph-profileMeta">
                    <div>
                      <dt>类别</dt>
                      <dd>{currentRow?.category ?? '未分类'}</dd>
                    </div>
                    <div>
                      <dt>规格</dt>
                      <dd title={form.specs.trim() || undefined}>{form.specs.trim() || currentRow?.spec || '未填写'}</dd>
                    </div>
                    <div>
                      <dt>档案状态</dt>
                      <dd>{confirmedStages}/3 阶段已确认</dd>
                    </div>
                    <div>
                      <dt>补充资料</dt>
                      <dd>{supplementSummary}</dd>
                    </div>
                  </dl>
                  <div className="ph-profileActions">
                    <button
                      type="button"
                      className="rv-btn rv-btn--sm"
                      onClick={openSupplement}
                      data-product-open-supplement=""
                    >
                      补充资料
                    </button>
                    <button
                      type="button"
                      className="rv-btn rv-btn--sm"
                      onClick={() => setSourceOpen(true)}
                      data-product-open-source=""
                    >
                      查看资料摘录
                    </button>
                  </div>
                </div>
                <ProductStageSummaries
                  items={stageSummariesDisplay}
                  onOpen={handleOpenSummary}
                  onOpenPrev={(step) => selectAnalysisStep(step)}
                />
                <p className="ph-hint" data-product-source-line="">
                  资料来源：{form.seed
                    ? `${form.seed.sourceLabel || '预置示例'}（示例 · 待确认）`
                    : selectedProductRef
                      ? `${selectedProductRef.label}${selectedProductRef.version ? `（${selectedProductRef.version}）` : ''}`
                      : '本地新建草稿（粘贴介绍或补充资料）'}
                  {form.materialRefIds.length > 0 ? ` · 引用素材 ${form.materialRefIds.length} 项` : ''}
                </p>
              </StudioSection>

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

          {supplementOpen ? (
            <StudioModalOverlay
              label={`补充资料：${form.name.trim() || '产品'}`}
              dataAttr={{ 'data-product-supplement-dialog': '' }}
              onClose={() => setSupplementOpen(false)}
            >
              <div className="ph-dialogHead">
                <h3 className="ph-dialogTitle">补充资料</h3>
                <StudioCloseButton onClick={() => setSupplementOpen(false)} label="关闭补充资料" />
              </div>
              <p className="ph-hint">
                产品资料是三阶段分析的事实来源；未填写的字段保持空白，由 AI 如实标注「当前资料未提供」。保存后回到成果卡继续三步分析。
              </p>
              <StudioFormField
                label="产品名称"
                required
                hint={`必填 · ${form.name.length}/${PRODUCT_LIMITS.name}`}
              >
                <input
                  ref={nameInputRef}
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
              <ProductIntakePanel
                text={form.intake?.text ?? ''}
                maxLength={PRODUCT_INTAKE_LIMIT}
                connected={connected}
                unavailableReason={aiReason}
                blockedReason={runState === 'running' ? '当前有 AI 生成进行中，请等待完成或先取消' : undefined}
                runState={extractState}
                runMessage={extractMessage}
                batch={extractBatch}
                existingValueOf={(field: ExtractionFieldKey) => extractionCurrentValue(form, field)}
                onTextChange={updateIntake}
                onExtract={() => void runProductExtraction()}
                onCancel={cancelExtraction}
                onToggle={toggleExtractCandidate}
                onUpdate={updateExtractCandidate}
                onSelectAll={selectAllExtractCandidates}
                onApply={() => void applyExtraction()}
                onDismiss={dismissExtraction}
              />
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
                label="规格参数"
                hint={`${form.specs.length}/${PRODUCT_LIMITS.specs} · 材质、容量、重量、颜色等客观事实`}
              >
                <textarea
                  className="rv-textarea"
                  rows={3}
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
              <div className="ph-stageActions ph-dialogActions">
                <button
                  type="button"
                  className="rv-primaryBtn"
                  onClick={() => setSupplementOpen(false)}
                  data-product-supplement-done=""
                >
                  完成
                </button>
              </div>
            </StudioModalOverlay>
          ) : null}

          {createOpen ? (
            <StudioModalOverlay
              label="新建产品"
              dataAttr={{ 'data-product-create-dialog': '' }}
              onClose={() => setCreateOpen(false)}
            >
              <div className="ph-dialogHead">
                <h3 className="ph-dialogTitle">新建产品</h3>
                <StudioCloseButton onClick={() => setCreateOpen(false)} label="关闭新建产品" />
              </div>
              <p className="ph-hint">
                像给新同事介绍产品一样，说说产品名称、给谁用、有什么特点。也可以直接粘贴产品介绍。
              </p>
              <textarea
                id="product-create-text"
                className="rv-textarea"
                rows={7}
                value={createText}
                maxLength={PRODUCT_INTAKE_LIMIT}
                aria-label="产品介绍"
                placeholder="例如，我们有一款叫梦芝享的灵芝酪蛋白肽发酵饮，每瓶 25 毫升，一盒 10 瓶，摇匀后开瓶即饮。"
                onChange={(event) => setCreateText(event.currentTarget.value.slice(0, PRODUCT_INTAKE_LIMIT))}
              />
              <div className="ph-stageActions">
                <button
                  type="button"
                  className="rv-btn"
                  onClick={() => createFileRef.current?.click()}
                  data-product-create-upload=""
                >
                  添加资料
                </button>
                <input
                  ref={createFileRef}
                  type="file"
                  hidden
                  multiple
                  accept=".md,.txt,.pdf,.docx,.pptx,.xlsx,image/*"
                  aria-label="添加资料文件"
                  onChange={(event) => {
                    void handleCreateFiles(event.currentTarget.files)
                    event.currentTarget.value = ''
                  }}
                />
              </div>
              {createAttachments.length > 0 ? (
                <p className="ph-hint">
                  以下附件将随分析任务另附，尚未读取正文：{createAttachments.join('、')}
                </p>
              ) : null}
              <p className="ph-hint">
                已内置三步课程提示词。TXT、MD 读取正文，其他附件需随任务另附。资料仅保存在当前空间草稿，不会自动上传。
              </p>
              <div className="ph-stageActions ph-dialogActions">
                <button
                  type="button"
                  className="rv-btn"
                  onClick={() => submitCreate(false)}
                  data-product-create-draft=""
                >
                  暂存草稿
                </button>
                <button
                  type="button"
                  className="rv-primaryBtn"
                  onClick={() => submitCreate(true)}
                  data-product-create-analyze=""
                >
                  开始三步分析
                </button>
              </div>
            </StudioModalOverlay>
          ) : null}

          {sourceOpen ? (
            <StudioModalOverlay
              label="产品资料摘录"
              dataAttr={{ 'data-product-source-dialog': '' }}
              onClose={() => setSourceOpen(false)}
            >
              <div className="ph-dialogHead">
                <h3 className="ph-dialogTitle">产品资料</h3>
                <StudioCloseButton onClick={() => setSourceOpen(false)} label="关闭资料摘录" />
              </div>
              <div className="ph-sourceBody">
                <p>
                  <span className="ph-sourceKey">产品档案</span>
                  {selectedProductRef
                    ? `${selectedProductRef.label} · ID ${selectedProductRef.id}${selectedProductRef.version ? ` · 版本 ${selectedProductRef.version}` : ''}`
                    : '尚未引用当前空间产品档案（本地新建草稿）'}
                </p>
                {selectedProductRef?.hint ? (
                  <p><span className="ph-sourceKey">档案说明</span>{selectedProductRef.hint}</p>
                ) : null}
                <p><span className="ph-sourceKey">引用素材</span>{materialSourceText}</p>
                <p>
                  <span className="ph-sourceKey">知识库原件</span>
                  {knowledgeDoc
                    ? `已入库：${knowledgeDoc.rel}（修订 ${knowledgeDoc.revision}）`
                    : '尚未归档入库'}
                </p>
                <p><span className="ph-sourceKey">原始资料</span>{form.intake?.text.trim() || buildProductFactsText(form) || '当前资料未提供'}</p>
              </div>
              {knowledgeMessage ? <p className="ph-hint">{knowledgeMessage}</p> : null}
              <div className="ph-stageActions ph-dialogActions">
                <button
                  type="button"
                  className="rv-btn"
                  onClick={() => { setSourceOpen(false); openArchiveDialog('create') }}
                  data-product-archive-open=""
                >
                  归档到知识库…
                </button>
                <button
                  type="button"
                  className="rv-primaryBtn"
                  onClick={() => setSourceOpen(false)}
                >
                  关闭
                </button>
              </div>
            </StudioModalOverlay>
          ) : null}

          {stageOpen ? (
            <StudioModalOverlay
              label={`${form.name.trim() || '产品'} · ${ARTIFACT_TITLES[analysis.activeStep]}`}
              dataAttr={{ 'data-product-stage-dialog': String(analysis.activeStep) }}
              onClose={() => setStageOpen(false)}
            >
              <div className="ph-dialogHead">
                <h3 className="ph-dialogTitle">
                  {form.name.trim() || '产品'} / {ANALYSIS_STEP_LABELS[analysis.activeStep]}
                </h3>
                <StudioCloseButton onClick={() => setStageOpen(false)} label="关闭阶段详情" />
              </div>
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
            </StudioModalOverlay>
          ) : null}

          {archiveOpen ? (
            <StudioModalOverlay
              label={archiveTarget === 'legacy'
                ? (archiveMode === 'update' ? '更新知识库原件确认' : '归档入库确认')
                : `独立档案归档确认：${activeArtifactTitle}`}
              dataAttr={{ 'data-knowledge-dialog': archiveMode, 'data-artifact-target': archiveTarget }}
              onClose={cancelArchiveDialog}
            >
              <div className="ph-dialogHead">
                <h3 className="ph-dialogTitle">
                  {archiveTarget === 'legacy'
                    ? (archiveMode === 'update' ? '更新知识库原件（归档更新）' : '保存到知识库（归档入库）')
                    : `${archiveMode === 'update' ? '更新归档' : '归档入库'}：${activeArtifactTitle}`}
                </h3>
                <StudioCloseButton onClick={cancelArchiveDialog} label="关闭知识库保存对话框" />
              </div>
              {archiveMode === 'update' && activeArchiveDoc ? (
                <div className="ph-dialogText">
                  <p>将使用已保存的已验证回执更新同一原件，不会静默覆盖：</p>
                  <p>位置：<code>{activeArchiveDoc.rel}</code></p>
                  <p>
                    expectedHash：<code title={activeArchiveDoc.hash}>{activeArchiveDoc.hash.slice(0, 16)}…</code>
                    {' '}· 修订 {activeArchiveDoc.revision} · 知识库 {activeArchiveDoc.libraryId}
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
                  {activeArchiveContent}
                </pre>
              </div>
              <p className="ph-hint">
                {archiveTarget === 'legacy'
                  ? '确认后才会调用当前空间知识库写入并回读验证；不调用模型，不自动写入 MyBrain 或长期记忆。'
                  : '这是本产品三份独立档案中的一份；确认后只写入/回读验证该档案自己的文件，不合并其他两份，不调用模型。'}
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
                    ? '正在归档写入…'
                    : archiveMode === 'update'
                      ? '确认更新入库'
                      : '确认归档入库'}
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
