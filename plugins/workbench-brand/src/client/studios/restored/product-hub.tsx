/**
 * Streamlined 产品中心 (product-hub) sharing RestoredHeader single-row topbar.
 *
 * 本页维护的是创作草稿：表单通过 StudioHistory 自动暂存到当前空间的业务存储，
 * 手动版本进入本页历史。知识库归档是独立、显式确认的动作，经当前空间的
 * Knowledge Host 写入并回读验证；未接入 MyBrain 写入。
 * AI 提炼只读取本轮 completed 结果，先放入候选区，用户逐项勾选并采用后才写回表单。
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react'
import { Plus, Sparkles, Trash2 } from 'lucide-react'
import restoredCss from './shared/restored.css'
import visualCss from './visual-studios.css'
import {
  RestoredBody,
  RestoredColumnDivider,
  RestoredHeader,
  RestoredRoot,
  RestoredTopbarButton,
  RestoredTopbarStatus,
  handoffDraft,
  notify,
  useRestoredStyle,
} from './shared/restored.tsx'
import {
  StudioHistoryView,
  StudioViewCompactSelect,
  StudioViewSwitch,
  useStudioHistory,
  type StudioHistoryEntry,
  type StudioViewMode,
} from './shared/history.tsx'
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
  type SellingPoint,
} from '../pages/foundation-model.ts'
import {
  readFoundationDraft,
  rememberFoundationProductChoice,
  writeFoundationDraft,
} from '../pages/foundation-store.ts'
import { studioScopeKey } from '../draftStore.ts'
import { studioBinding, submitStudioAction } from '../studio-action.ts'
import {
  StudioKnowledgeError,
  createStudioKnowledgeClient,
  type StudioKnowledgeVerifiedDocument,
} from '../../studio-knowledge.ts'
import type {
  StudioExecutionInput,
  StudioExecutionOutcome,
  StudioFormState,
  StudioPageProps,
  StudioReference,
} from '../types.ts'

const EMPTY_PRODUCT_FORM: ProductForm = {
  name: '',
  sellingPoints: [],
  specs: '',
  price: '',
  certificates: '',
  masterDocRef: '',
  materialRefIds: [],
}

interface SellingPointCandidate {
  readonly id: string
  readonly text: string
  readonly evidence: string
  readonly selected: boolean
}

type ExtractState = 'idle' | 'running' | 'pending' | 'completed' | 'cancelled' | 'error'

interface VerifiedKnowledgeDoc {
  readonly rel: string
  readonly hash: string
  readonly revision: number
  readonly libraryId: string
}

interface ProductHubForm extends ProductForm {
  readonly knowledgeDoc?: VerifiedKnowledgeDoc
}

function textOf(value: unknown, maxLength: number): string {
  return typeof value === 'string' ? value.slice(0, maxLength) : ''
}

function extractVerifiedKnowledgeDoc(raw: unknown): VerifiedKnowledgeDoc | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const record = raw as Record<string, unknown>
  const rel = typeof record.rel === 'string' ? record.rel.trim().slice(0, 1024) : ''
  const hash = typeof record.hash === 'string' ? record.hash.trim().slice(0, 512) : ''
  const libraryId = typeof record.libraryId === 'string' ? record.libraryId.trim().slice(0, 256) : ''
  const revision = typeof record.revision === 'number' && Number.isFinite(record.revision) && record.revision >= 0
    ? record.revision
    : NaN
  if (!rel || !hash || !libraryId || !Number.isFinite(revision)) return null
  return { rel, hash, revision, libraryId }
}

function knowledgeDocOf(form: ProductForm): VerifiedKnowledgeDoc | null {
  return extractVerifiedKnowledgeDoc((form as ProductHubForm).knowledgeDoc)
}

/** Normalize any persisted/history snapshot into a bounded ProductForm draft. */
function normalizeProductForm(raw: unknown): ProductHubForm {
  const value = raw && typeof raw === 'object' ? (raw as Partial<ProductHubForm>) : {}
  const rawPoints = Array.isArray(value.sellingPoints) ? value.sellingPoints : []
  const seen = new Set<string>()
  const sellingPoints: SellingPoint[] = []
  for (let index = 0; index < Math.min(rawPoints.length, MAX_SELLING_POINTS); index += 1) {
    const item = rawPoints[index]
    if (!item || typeof item !== 'object') continue
    const record = item as { id?: unknown; text?: unknown; evidence?: unknown }
    let id = typeof record.id === 'string' && record.id.trim()
      ? record.id.trim().slice(0, 160)
      : `sp-restored-${index + 1}`
    while (seen.has(id)) id = `${id}-${index + 1}`
    seen.add(id)
    sellingPoints.push({
      id,
      text: textOf(record.text, PRODUCT_LIMITS.sellingPointText),
      evidence: textOf(record.evidence, PRODUCT_LIMITS.sellingPointEvidence),
    })
  }
  const rawMaterials = Array.isArray(value.materialRefIds) ? value.materialRefIds : []
  const materialRefIds: string[] = []
  for (const rawId of rawMaterials) {
    if (typeof rawId !== 'string') continue
    const id = rawId.trim().slice(0, 160)
    if (!id || materialRefIds.includes(id)) continue
    materialRefIds.push(id)
    if (materialRefIds.length >= 100) break
  }
  const knowledgeDoc = extractVerifiedKnowledgeDoc(value.knowledgeDoc)
  return {
    name: textOf(value.name, PRODUCT_LIMITS.name),
    sellingPoints,
    specs: textOf(value.specs, PRODUCT_LIMITS.specs),
    price: textOf(value.price, PRODUCT_LIMITS.price),
    certificates: textOf(value.certificates, PRODUCT_LIMITS.certificates),
    // 只有已保存并回读验证的知识库回执才能作为母文档引用；旧的自由文本不作数。
    masterDocRef: knowledgeDoc ? knowledgeDoc.rel : '',
    materialRefIds,
    ...(knowledgeDoc ? { knowledgeDoc } : {}),
  }
}

/** Only an explicit prefill may select materials; otherwise start with none. */
function explicitMaterialIdsOf(context: StudioPageProps['context']): string[] {
  const raw = context?.prefill?.params?.materialIds ?? context?.prefill?.params?.materialRefIds ?? ''
  if (typeof raw !== 'string' || !raw.trim()) return []
  const tokens = raw.split(/[,\s，]+/).map((item) => item.trim()).filter(Boolean)
  const available = new Set((context?.materials ?? []).map((ref) => ref.id))
  const filtered = Array.isArray(context?.materials) ? tokens.filter((id) => available.has(id)) : tokens
  return Array.from(new Set(filtered))
}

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

function filledPointCount(form: ProductForm): number {
  return form.sellingPoints.filter((point) => point.text.trim() || point.evidence.trim()).length
}

function historyTitleOf(form: ProductHubForm): string {
  return form.name.trim() || '产品草稿'
}

function historySummaryOf(form: ProductHubForm): string {
  const parts = [`${filledPointCount(form)} 条卖点`]
  if (form.specs.trim()) parts.push('含规格')
  if (form.price.trim()) parts.push('含价格口径')
  if (form.materialRefIds.length > 0) parts.push(`引用 ${form.materialRefIds.length} 项素材`)
  if (form.knowledgeDoc) parts.push('含已验证知识库原件')
  return parts.join(' · ')
}

function aiSourceOf(outcome: StudioExecutionOutcome): StudioHistoryEntry<ProductHubForm>['source'] {
  return {
    kind: 'ai',
    ...(outcome.receiptId ? { runId: outcome.receiptId } : {}),
    ...(outcome.sessionId ? { sessionId: outcome.sessionId } : {}),
    ...(outcome.turn !== undefined ? { turn: outcome.turn } : {}),
    ...(outcome.seq !== undefined ? { seq: outcome.seq } : {}),
  }
}

function archiveDefaultBaseName(rawName: string, fallback: string): string {
  const base = (rawName.trim() || fallback)
    .replace(/[\\/:*?"<>|\r\n]+/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
  return base || fallback
}

function verifiedDocFromReceipt(receipt: StudioKnowledgeVerifiedDocument): VerifiedKnowledgeDoc {
  const doc = extractVerifiedKnowledgeDoc(receipt)
  if (!doc) {
    throw new StudioKnowledgeError('保存回执缺少位置、哈希、修订或知识库标识，无法确认写入结果。', 502, 'VERIFY_FAILED', 'retry')
  }
  return doc
}

function describeKnowledgeError(error: unknown, mode: 'create' | 'update'): string {
  const code = error && typeof error === 'object' && typeof (error as { code?: unknown }).code === 'string'
    ? (error as { code: string }).code
    : ''
  const status = error && typeof error === 'object' && typeof (error as { status?: unknown }).status === 'number'
    ? (error as { status: number }).status
    : null
  const action = mode === 'update' ? '更新知识库原件' : '保存到知识库'
  switch (code) {
    case 'HASH_CONFLICT':
      return '知识库原件已被外部修改（HASH_CONFLICT），未覆盖原件；当前表单已保留，请先核对知识库原件再决定是否另存或更新。'
    case 'LIBRARY_CHANGED':
      return '保存期间知识库已切换（LIBRARY_CHANGED），未确认写入；当前表单已保留，请重新读取知识库后再保存。'
    case 'VERIFY_FAILED':
      return '保存后回读校验失败（VERIFY_FAILED），无法确认原件内容、哈希或修订一致；当前表单已保留，请核对知识库原件。'
    case 'ALREADY_EXISTS':
      return '目标目录下已存在同名知识库文档（ALREADY_EXISTS）；请修改目录或文件名，或打开原件后使用更新。当前表单已保留。'
    case 'DOCUMENT_MISSING':
    case 'DOCUMENT_NOT_FOUND':
      return '知识库原件已不存在或当前知识库已变化，未更新；当前表单已保留。可另存为新的知识库文档。'
    case 'NETWORK_ERROR':
    case 'TIMEOUT':
      return '连接不到当前空间的知识库服务（离线或服务不可用），未保存；当前表单已保留，请稍后重试。'
    case 'ABORTED':
      return '知识库请求已取消，未确认写入；当前表单已保留。'
    default: {
      const detail = error instanceof Error && error.message.trim()
        ? error.message.trim()
        : (status === 0 ? '连接不到当前空间的知识库服务（离线或服务不可用）' : '请稍后重试')
      return `${action}失败${code ? `（${code}）` : ''}：${detail}；当前表单已保留。`
    }
  }
}

/** Deterministic Markdown archive built only from the current form facts. */
function buildProductArchiveMarkdown(form: ProductHubForm, productRef: StudioReference | null): string {
  const name = form.name.trim() || '未命名产品'
  const points = form.sellingPoints.filter((point) => point.text.trim() || point.evidence.trim())
  const lines: string[] = [
    `# ${name}`,
    '',
    '> 由产品中心草稿显式保存到当前空间知识库；未填写的字段保留为“待补充”，不自动推断或编造。',
    '',
    '## 基本信息',
    `- 产品名称：${form.name.trim() || '（待补充）'}`,
    '- 分类：（待补充；产品中心草稿没有独立分类字段，未作推断）',
    `- 规格参数：${form.specs.trim() || '（待补充）'}`,
    `- 价格口径：${form.price.trim() || '（待补充）'}`,
    `- 证书 / 资质：${form.certificates.trim() || '（待补充）'}`,
  ]
  if (productRef) {
    lines.push(
      `- 来源产品引用：${productRef.label}（ID ${productRef.id}${productRef.version ? ` · 版本 ${productRef.version}` : ''}）`,
    )
  }
  if (form.materialRefIds.length > 0) {
    lines.push(`- 草稿引用素材 ID：${form.materialRefIds.join('、')}`)
  }
  if (form.knowledgeDoc) {
    lines.push(`- 已验证知识库原件（更新前）：${form.knowledgeDoc.rel}`)
  }
  lines.push('', '## 核心卖点与依据')
  if (points.length === 0) {
    lines.push('- （待补充）')
  } else {
    points.forEach((point, index) => {
      lines.push(`### ${index + 1}. ${point.text.trim() || '（卖点描述待补充）'}`)
      lines.push(`- 依据：${point.evidence.trim() || '（待补充）'}`)
    })
  }
  return `${lines.join('\n').trimEnd()}\n`
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export function RestoredProductHubStudio({ context, actions }: StudioPageProps) {
  const titleId = useId()
  useRestoredStyle('product-hub', `${restoredCss}\n${visualCss}`)

  const scopeKey = useMemo(
    () => studioScopeKey('product-hub', { spaceId: context?.spaceId, projectId: context?.projectId }),
    [context?.spaceId, context?.projectId],
  )
  const [state, setState] = useState<ProductLocalState>(() => createInitialProductState(context, scopeKey))
  const [view, setView] = useState<StudioViewMode>('work')
  const [query, setQuery] = useState('')
  const [notice, setNotice] = useState('')
  const [runState, setRunState] = useState<ExtractState>('idle')
  const [runMessage, setRunMessage] = useState('')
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

  const connected = context?.execution?.status().state === 'ready'
  const currentKey = productEntryKey(state.sourceId)
  const currentKeyRef = useRef(currentKey)
  currentKeyRef.current = currentKey
  const form = state.drafts[currentKey] ?? EMPTY_PRODUCT_FORM
  const hostProducts = context?.products ?? []
  const hostMaterials = context?.materials ?? []
  const selectedProductRef = state.sourceId ? findReference(context?.products, state.sourceId) : null
  const knowledgeDoc = knowledgeDocOf(form)
  const verifiedRel = knowledgeDoc?.rel ?? ''

  const updateForm = useCallback(
    (updater: (prev: ProductForm) => ProductForm) => {
      setState((prev) => {
        const key = productEntryKey(prev.sourceId)
        const base = prev.drafts[key] ?? EMPTY_PRODUCT_FORM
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

  const draftSummary = useMemo(() => {
    return [
      `产品名称：${form.name || '（未填）'}`,
      `核心卖点：\n${formatSellingPoints(form.sellingPoints)}`,
      form.specs ? `规格：${form.specs}` : '',
      form.price ? `价格口径：${form.price}` : '',
      form.certificates ? `证书 / 资质：${form.certificates}` : '',
      verifiedRel ? `已验证知识库母文档：${verifiedRel}` : '',
      form.materialRefIds.length > 0 ? `草稿引用素材 ID：${form.materialRefIds.join('、')}` : '',
    ].filter(Boolean).join('\n')
  }, [form, verifiedRel])

  const archiveContent = useMemo(
    () => buildProductArchiveMarkdown(snapshot, selectedProductRef),
    [snapshot, selectedProductRef],
  )

  const applyDraft = useCallback((raw: unknown): ProductHubForm => {
    setCandidates([])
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

  /* ---------------- AI selling points ---------------- */

  const handleExtract = async (): Promise<void> => {
    if (runState === 'running') return
    const adapter = context?.execution
    if (!adapter || adapter.status().state !== 'ready') {
      const message = adapter?.status().reason || '当前宿主未提供可用的 AI 执行入口；可先手写卖点或仅带到 AI 对话。'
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

  const cancelExtract = (): void => {
    if (runState !== 'running') return
    abortRef.current?.abort()
    setRunState('cancelled')
    setRunMessage('已取消本次提炼；表单与已有候选保持不变。')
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

  return (
    <RestoredRoot pageId="product-hub" labelledBy={titleId}>
      <RestoredHeader
        title="产品中心"
        titleId={titleId}
        leading={
          <>
            <StudioViewSwitch view={view} onChange={setView} historyCount={history.entries.length} ariaLabel="产品中心视图" />
            <input
              type="search"
              className="rv-input"
              style={{ width: 200, height: 32, borderRadius: 999 }}
              value={query}
              onChange={(e) => setQuery(e.currentTarget.value)}
              placeholder="搜索产品或草稿…"
              aria-label="搜索产品"
            />
          </>
        }
        compact={<StudioViewCompactSelect view={view} onChange={setView} historyCount={history.entries.length} ariaLabel="产品中心视图" />}
        actions={
          <>
            <RestoredTopbarStatus title={connected ? '已连接官方 AI 执行' : '未连接 AI 执行'}>
              <span className={`rv-statusDot ${connected ? 'is-live' : 'is-idle'}`} aria-hidden="true" />
              <span>{connected ? '已连接 AI 执行' : '未连接'}</span>
            </RestoredTopbarStatus>
            <RestoredTopbarButton onClick={() => selectSource('', null)}>
              + 新建产品
            </RestoredTopbarButton>
          </>
        }
        onBack={actions?.onBack}
      />
      <RestoredBody>
        <div
          className="rv-wrap"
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
            <div className="rv-split">
              <div className="rv-pane rv-pane--left" style={{ flexBasis: 'var(--rv-ph-width, 270px)' }}>
                <div className="rv-card">
                  <div className="rv-cardHead">
                    <h2 className="rv-cardTitle">产品草稿</h2>
                    <span className="rv-cardMeta">{filteredProducts.length + 1} 项</span>
                  </div>
                  <button
                    type="button"
                    className={`rv-listItem${state.sourceId === '' ? ' is-active' : ''}`}
                    onClick={() => selectSource('', null)}
                  >
                    <strong>{state.drafts.__new__?.name || '新建产品草稿'}</strong>
                    <span>草稿 · 版本 v{state.versions.__new__ ?? 0}</span>
                  </button>
                  {filteredProducts.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`rv-listItem${state.sourceId === item.id ? ' is-active' : ''}`}
                      onClick={() => selectSource(item.id, findReference(hostProducts, item.id))}
                    >
                      <strong>{item.label}</strong>
                      <span>{item.version || item.id}</span>
                    </button>
                  ))}
                  <p style={{ margin: '8px 10px 0', fontSize: 12, lineHeight: 1.5, color: 'var(--dsw-alias-label-tertiary, #81858c)' }}>
                    仅保存到当前空间的创作草稿与历史，不写入知识库或 MyBrain。
                  </p>
                </div>
              </div>
              <RestoredColumnDivider
                label="拖动调整产品列表宽度"
                previewSelector=".rv-pane--left"
                widthVariable="--rv-ph-width"
                defaultWidth={270}
                minWidth={210}
                minMainWidth={360}
              />
              <div className="rv-pane rv-pane--right">
                <div className="rv-card">
                  <div className="rv-cardHead">
                    <h2 className="rv-cardTitle">{state.sourceId ? '编辑产品草稿' : '新建产品草稿'}</h2>
                    <span className="rv-cardMeta">版本 v{state.versions[currentKey] ?? 0}</span>
                  </div>

                  {context?.studioStorage && (history.conflict || (history.error && history.status !== 'unavailable')) ? (
                    <p className="rv-notice" role="alert">
                      草稿保存状态：{history.conflict
                        ? '草稿已在其他窗口更新，当前页面修改未覆盖它；请先把修改保存为历史版本或重试读取。'
                        : history.error}
                    </p>
                  ) : null}

                  <div className="rv-field">
                    <div className="rv-label">
                      <span>产品名称<span className="rv-labelReq">*</span></span>
                      <span className="rv-count">{form.name.length}/{PRODUCT_LIMITS.name}</span>
                    </div>
                    <input
                      type="text"
                      className="rv-input"
                      value={form.name}
                      maxLength={PRODUCT_LIMITS.name}
                      placeholder="例如：轻量陶瓷保温杯 450ml"
                      onChange={(e) => {
                        const value = e.currentTarget.value
                        updateForm((p) => ({ ...p, name: value }))
                      }}
                    />
                  </div>

                  <div className="rv-fieldRow">
                    <div className="rv-field">
                      <div className="rv-label"><span>价格口径</span></div>
                      <input
                        type="text"
                        className="rv-input"
                        value={form.price}
                        maxLength={PRODUCT_LIMITS.price}
                        placeholder="例如：日常 129 元 / 活动 99 元"
                        onChange={(e) => {
                          const value = e.currentTarget.value
                          updateForm((p) => ({ ...p, price: value }))
                        }}
                      />
                    </div>
                    <div className="rv-field">
                      <div className="rv-label"><span>知识库母文档引用（已验证）</span></div>
                      <input
                        type="text"
                        className="rv-input"
                        value={verifiedRel}
                        maxLength={PRODUCT_LIMITS.masterDocRef}
                        readOnly
                        aria-readonly="true"
                        placeholder="尚未保存到知识库；保存成功后显示已验证引用路径"
                      />
                    </div>
                  </div>

                  <div className="rv-field">
                    <div className="rv-label"><span>规格参数</span></div>
                    <textarea
                      className="rv-textarea"
                      value={form.specs}
                      maxLength={PRODUCT_LIMITS.specs}
                      placeholder="材质、容量、重量、颜色等客观事实"
                      onChange={(e) => {
                        const value = e.currentTarget.value
                        updateForm((p) => ({ ...p, specs: value }))
                      }}
                    />
                  </div>

                  <div className="rv-field">
                    <div className="rv-label"><span>证书 / 资质</span></div>
                    <input
                      type="text"
                      className="rv-input"
                      value={form.certificates}
                      maxLength={PRODUCT_LIMITS.certificates}
                      placeholder="可选：食品接触检测报告、专利号等"
                      onChange={(e) => {
                        const value = e.currentTarget.value
                        updateForm((p) => ({ ...p, certificates: value }))
                      }}
                    />
                  </div>

                  {hostMaterials.length > 0 ? (
                    <div className="rv-field">
                      <div className="rv-label"><span>引用素材（草稿引用）</span></div>
                      <div className="rv-checkRow" role="group" aria-label="引用素材（仅草稿引用）">
                        {hostMaterials.map((ref) => {
                          const checked = form.materialRefIds.includes(ref.id)
                          return (
                            <label key={ref.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5 }}>
                              <input type="checkbox" checked={checked} onChange={() => toggleMaterial(ref.id)} />
                              <span>{ref.label}{ref.version ? `（${ref.version}）` : ''}</span>
                            </label>
                          )
                        })}
                      </div>
                      <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--dsw-alias-label-tertiary, #81858c)' }}>
                        只记录草稿引用 ID，不读取、不注入资料，也不写入知识库。
                      </p>
                    </div>
                  ) : null}

                  <div className="rv-cardHead">
                    <h3 className="rv-cardTitle">核心卖点与依据 ({form.sellingPoints.length}/{MAX_SELLING_POINTS})</h3>
                    <button
                      type="button"
                      className="rv-btn rv-btn--sm"
                      disabled={form.sellingPoints.length >= MAX_SELLING_POINTS}
                      onClick={() =>
                        updateForm((p) => ({
                          ...p,
                          sellingPoints: [...p.sellingPoints, { id: nextFoundationId('sp'), text: '', evidence: '' }],
                        }))
                      }
                    >
                      <Plus size={12} aria-hidden="true" />
                      <span>添加卖点</span>
                    </button>
                  </div>

                  {form.sellingPoints.length > 0 ? (
                    <div className="rv-screenList">
                      {form.sellingPoints.map((sp, idx) => (
                        <div key={sp.id} className="rv-screenCard">
                          <div className="rv-screenHead">
                            <span className="rv-screenIndex">{idx + 1}</span>
                            <input
                              type="text"
                              className="rv-input"
                              value={sp.text}
                              maxLength={PRODUCT_LIMITS.sellingPointText}
                              placeholder="卖点描述（如：陶瓷内胆不串味）"
                              onChange={(e) => {
                                const value = e.currentTarget.value
                                updateForm((p) => ({
                                  ...p,
                                  sellingPoints: p.sellingPoints.map((item) =>
                                    item.id === sp.id ? { ...item, text: value } : item,
                                  ),
                                }))
                              }}
                            />
                            <button
                              type="button"
                              className="rv-iconBtn"
                              aria-label="删除卖点"
                              onClick={() =>
                                updateForm((p) => ({
                                  ...p,
                                  sellingPoints: p.sellingPoints.filter((item) => item.id !== sp.id),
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
                            onChange={(e) => {
                              const value = e.currentTarget.value
                              updateForm((p) => ({
                                ...p,
                                sellingPoints: p.sellingPoints.map((item) =>
                                  item.id === sp.id ? { ...item, evidence: value } : item,
                                ),
                              }))
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  ) : null}

                  {candidates.length > 0 ? (
                    <section aria-label="AI 候选卖点" data-product-candidates={candidates.length}>
                      <div className="rv-cardHead">
                        <h3 className="rv-cardTitle">AI 候选卖点（{candidates.length}）· 尚未合入表单</h3>
                      </div>
                      <p style={{ margin: '0 0 8px', fontSize: 12, lineHeight: 1.5, color: 'var(--dsw-alias-label-secondary, #52525b)' }}>
                        候选内容可自由编辑；只有勾选并点击「采用所选」后才会写入上方「核心卖点与依据」。未勾选的候选不会改动表单。
                      </p>
                      <div className="rv-screenList">
                        {candidates.map((candidate, idx) => (
                          <div key={candidate.id} className="rv-screenCard" data-product-candidate={candidate.id}>
                            <div className="rv-screenHead">
                              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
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
                                onChange={(e) => updateCandidate(candidate.id, { text: e.currentTarget.value })}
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
                              onChange={(e) => updateCandidate(candidate.id, { evidence: e.currentTarget.value })}
                            />
                          </div>
                        ))}
                      </div>
                      <div className="rv-actions" style={{ marginTop: 10 }}>
                        <button type="button" className="rv-primaryBtn" disabled={selectedCandidateCount === 0} onClick={adoptCandidates}>
                          采用所选（{selectedCandidateCount}）
                        </button>
                        <button type="button" className="rv-btn" onClick={dismissCandidates}>
                          放弃候选
                        </button>
                      </div>
                    </section>
                  ) : null}

                  <small data-studio-binding="product-hub">提炼卖点：{studioBinding('product-hub:generate')}</small>
                  {runState !== 'idle' || runMessage ? (
                    <p
                      className="rv-notice"
                      role={runState === 'error' ? 'alert' : 'status'}
                      aria-live="polite"
                      data-product-extract-state={runState}
                    >
                      {runState === 'running'
                        ? '正在执行：'
                        : runState === 'pending'
                          ? '处理中：'
                          : runState === 'completed'
                            ? '待采用：'
                            : runState === 'cancelled'
                              ? '已取消：'
                              : runState === 'error'
                                ? '未完成：'
                                : ''}
                      {runMessage}
                    </p>
                  ) : null}
                  {notice ? <p className="rv-notice" role="status" aria-live="polite">{notice}</p> : null}

                  <div className="rv-actions">
                    <button type="button" className="rv-primaryBtn" onClick={handleSaveClick}>
                      保存为历史版本
                    </button>
                    <button
                      type="button"
                      className="rv-btn"
                      disabled={!connected || runState === 'running'}
                      title={connected ? '通过当前空间的官方会话提炼卖点；结果先进入候选区' : '当前宿主未提供可用的 AI 执行入口'}
                      onClick={() => void handleExtract()}
                    >
                      <Sparkles size={14} aria-hidden="true" />
                      <span>{runState === 'running' ? '提炼中…' : 'AI 提炼卖点'}</span>
                    </button>
                    {runState === 'running' ? (
                      <button type="button" className="rv-btn" onClick={cancelExtract}>
                        取消执行
                      </button>
                    ) : null}
                    {actions?.bringToConversation ? (
                      <button type="button" className="rv-btn" onClick={() => void handleHandoff()}>
                        仅带到 AI 对话
                      </button>
                    ) : null}
                  </div>
                  <section
                    aria-label="知识库归档"
                    data-knowledge-actions
                    style={{
                      marginTop: 12,
                      paddingTop: 12,
                      borderTop: '1px solid var(--dsw-alias-border-l1, rgba(15, 23, 42, 0.08))',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 10,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: 13 }}>知识库归档</strong>
                      {knowledgeDoc ? (
                        <>
                          <button
                            type="button"
                            className="rv-primaryBtn"
                            data-knowledge-action="update"
                            onClick={() => openArchiveDialog('update')}
                          >
                            更新知识库原件
                          </button>
                          <button
                            type="button"
                            className="rv-btn"
                            data-knowledge-action="create-new"
                            onClick={() => openArchiveDialog('create')}
                          >
                            另存为新的知识库文档…
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className="rv-btn"
                          data-knowledge-action="create"
                          onClick={() => openArchiveDialog('create')}
                        >
                          保存到知识库…
                        </button>
                      )}
                      <span style={{ fontSize: 12, color: 'var(--dsw-alias-label-tertiary, #81858c)' }}>
                        仅在你确认后写入当前空间知识库；不调用模型。
                      </span>
                    </div>
                    {knowledgeDoc ? (
                      <section
                        aria-label="知识库回执"
                        data-knowledge-receipt="verified"
                        style={{
                          padding: '8px 10px',
                          borderRadius: 10,
                          border: '1px solid var(--dsw-alias-border-l1, rgba(15, 23, 42, 0.08))',
                          fontSize: 12,
                          lineHeight: 1.6,
                        }}
                      >
                        <strong>已验证知识库原件</strong>
                        <dl style={{ margin: '4px 0 0', display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '2px 10px' }}>
                          <dt>位置</dt>
                          <dd style={{ margin: 0 }} data-knowledge-rel>{knowledgeDoc.rel}</dd>
                          <dt>哈希</dt>
                          <dd style={{ margin: 0 }} data-knowledge-hash title={knowledgeDoc.hash}>{knowledgeDoc.hash.slice(0, 12)}…</dd>
                          <dt>修订</dt>
                          <dd style={{ margin: 0 }} data-knowledge-revision>修订 {knowledgeDoc.revision}</dd>
                          <dt>知识库</dt>
                          <dd style={{ margin: 0 }} data-knowledge-library>{knowledgeDoc.libraryId}</dd>
                        </dl>
                      </section>
                    ) : (
                      <p style={{ margin: 0, fontSize: 12, lineHeight: 1.5, color: 'var(--dsw-alias-label-tertiary, #81858c)' }}>
                        尚未保存到知识库；当前只在本页创作草稿与历史中。知识库归档不会自动发生，也不会写入 MyBrain 或长期记忆。
                      </p>
                    )}
                    {knowledgeMessage ? (
                      <p role="status" aria-live="polite" data-knowledge-message="ok" style={{ margin: 0, fontSize: 12.5, lineHeight: 1.6, color: 'var(--dsw-alias-label-secondary, #52525b)' }}>
                        {knowledgeMessage}
                      </p>
                    ) : null}
                    {archiveOpen ? (
                      <section
                        role="dialog"
                        aria-label={archiveMode === 'update' ? '更新知识库原件确认' : '保存到知识库确认'}
                        data-knowledge-dialog={archiveMode}
                        style={{
                          padding: '12px',
                          borderRadius: 12,
                          border: '1px solid var(--dsw-alias-border-l1, rgba(15, 23, 42, 0.12))',
                          background: 'var(--dsw-alias-bg-layer-2, rgba(248, 250, 252, 0.6))',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 10,
                        }}
                      >
                        <h3 style={{ margin: 0, fontSize: 14 }}>
                          {archiveMode === 'update' ? '更新知识库原件' : '保存到知识库'}
                        </h3>
                        {archiveMode === 'update' && knowledgeDoc ? (
                          <div style={{ fontSize: 12.5, lineHeight: 1.6 }}>
                            <p style={{ margin: 0 }}>将使用已保存的已验证回执更新同一原件，不会静默覆盖：</p>
                            <p style={{ margin: '4px 0 0' }}>位置：<code>{knowledgeDoc.rel}</code></p>
                            <p style={{ margin: '2px 0 0' }}>
                              expectedHash：<code title={knowledgeDoc.hash}>{knowledgeDoc.hash.slice(0, 16)}…</code>
                              {' '}· 修订 {knowledgeDoc.revision} · 知识库 {knowledgeDoc.libraryId}
                            </p>
                            <p style={{ margin: '4px 0 0' }}>
                              若原件已被外部修改，服务会返回 HASH_CONFLICT 并保留当前表单。
                            </p>
                          </div>
                        ) : (
                          <>
                            <div className="rv-field">
                              <div className="rv-label"><span>目标目录（相对当前空间知识库）</span></div>
                              <input
                                type="text"
                                className="rv-input"
                                data-knowledge-dir
                                aria-label="知识库目标目录"
                                value={archiveDir}
                                placeholder="02-项目资料"
                                onChange={(e) => setArchiveDir(e.currentTarget.value)}
                              />
                              <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--dsw-alias-label-tertiary, #81858c)' }}>
                                推荐：02-项目资料；可改成你确认的目标目录。
                              </p>
                            </div>
                            <div className="rv-field">
                              <div className="rv-label"><span>文件名</span></div>
                              <input
                                type="text"
                                className="rv-input"
                                data-knowledge-name
                                aria-label="知识库文件名"
                                value={archiveName}
                                placeholder="产品资料.md"
                                onChange={(e) => setArchiveName(e.currentTarget.value)}
                              />
                            </div>
                          </>
                        )}
                        <div>
                          <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 4 }}>内容预览</div>
                          <pre
                            className="rv-outputPre"
                            data-knowledge-preview
                            style={{ maxHeight: 180, overflow: 'auto', margin: 0, whiteSpace: 'pre-wrap' }}
                          >
                            {archiveContent}
                          </pre>
                        </div>
                        <p style={{ margin: 0, fontSize: 12, lineHeight: 1.5, color: 'var(--dsw-alias-label-tertiary, #81858c)' }}>
                          确认后才会调用当前空间知识库写入并回读验证；不调用模型，不自动写入 MyBrain 或长期记忆。
                        </p>
                        {knowledgeError ? (
                          <p role="alert" data-knowledge-error style={{ margin: 0, fontSize: 12.5, lineHeight: 1.5, color: '#b42318' }}>
                            {knowledgeError}
                          </p>
                        ) : null}
                        <div className="rv-actions" style={{ marginTop: 0 }}>
                          <button
                            type="button"
                            className="rv-btn"
                            data-knowledge-cancel
                            disabled={archiveBusy}
                            onClick={cancelArchiveDialog}
                          >
                            取消
                          </button>
                          <button
                            type="button"
                            className="rv-primaryBtn"
                            data-knowledge-confirm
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
                      </section>
                    ) : null}
                  </section>
                  <p style={{ margin: '8px 0 0', fontSize: 12, lineHeight: 1.5, color: 'var(--dsw-alias-label-tertiary, #81858c)' }}>
                    「保存为历史版本」只写入当前空间的创作草稿与历史；知识库归档需单独点击「保存到知识库…」并确认。不会写入 MyBrain；AI 结果需手动采用后才写入表单。
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </RestoredBody>
    </RestoredRoot>
  )
}
