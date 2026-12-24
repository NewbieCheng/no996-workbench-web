/**
 * 建立人设 studio page（六页重做）：左侧一句话自我介绍一次生成三组 12 项，
 * 右侧人设档案三组页签逐项编辑/确认。真实执行只走 `persona:intro`，
 * 草稿经 `useStudioHistory` 持久化，知识库归档与记忆提案仍为显式单独操作。
 *
 * 旧问卷（简易/高级）、五模块编辑、候选采用与 `persona:build`/`persona:profile`
 * 执行分支已删除；`mode`/`phase`/`modules` 等字段仅作旧草稿读取兼容保留在
 * 快照中（normalize/archive 仍可读），界面不再渲染或编辑它们。
 */
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  StudioHistoryView,
  useStudioHistory,
  useStudioDeliveryHistoryFocus,
  type StudioHistoryEntry,
} from './shared/history.tsx'
import { MoreHorizontal } from 'lucide-react'
import { StudioAssetMenu } from './shared/StudioAssetMenu.tsx'
import { useStudioTopbarExtras } from './shared/StudioTopbarExtras.tsx'
import {
  StudioActionBar,
} from './shared/studio-ui.tsx'
import { StudioModalOverlay, StudioToastStack } from './shared/StudioToast.tsx'
import { submitStudioAction } from '../studio-action.ts'
import {
  StudioMemoryError,
  StudioKnowledgeError,
  createStudioMemoryClient,
  createStudioKnowledgeClient,
  type StudioKnowledgePersonaCatalog,
  type StudioKnowledgePersonaItem,
  type StudioKnowledgeVerifiedDocument,
} from '../../studio-knowledge.ts'
import {
  browserPersonaStorage,
  clearPersonaPreference,
  loadWorkspacePersona,
  resolveCurrentPersona,
  withPersonaDocumentKind,
  writePersonaPreference,
  classifyPersonaKnowledgeDoc,
  PERSONA_LEGACY_ARCHIVE_KNOWLEDGE_DIR,
  type PersonaSelectionPreference,
} from '../../studio-knowledge/persona.ts'
import type {
  StudioExecutionInput,
  StudioExecutionOutcome,
  StudioFormState,
  StudioPageProps,
  StudioReference,
} from '../types.ts'
import restoredCss from './shared/restored.css'
import personaCss from './persona.css'
import {
  RestoredBody,
  RestoredHeader,
  RestoredRoot,
  RestoredTopbarButton,
  notify,
  useRestoredStyle,
} from './shared/restored.tsx'
import type {
  MemoryAttemptKeys,
  MemoryEntityCandidate,
  MemoryProposalSummary,
  ModuleValues,
  PackagingId,
  PersonaAiState,
  PersonaDocumentDraft,
  PersonaDraft,
  PersonaMemoryProposalReceipt,
  PersonaMode,
  PersonaPhase,
  PersonaProfile,
  PositioningId,
  VerifiedKnowledgeDoc,
} from './persona/types.ts'
import {
  INTRO_FIELD_LABELS,
  INTRO_GROUPS,
  INTRO_SOURCE_FROM_USER,
  INTRO_SOURCE_SUGGESTED,
  INTRO_TEXT_MAX,
  PERSONA_MEMORY_ENTITY_NAME_MAX,
  PERSONA_PROPOSAL_BODY_MAX,
  PERSONA_PROPOSAL_TITLE_MAX,
  PROFILE_TEXT_MAX,
} from './persona/options.ts'
import {
  emptyDraft,
  emptyModuleValues,
  extractVerifiedKnowledgeDoc,
  findRef,
  formatRef,
  initDraftFromContext,
  initMaterialIds,
  initPersonaRef,
  initProductRef,
  nextIntroGroup,
  normalizePersonaDraft,
  profilePairs,
} from './persona/draft.ts'
import {
  buildPersonaArchiveMarkdown,
  personaArchiveDefaultName,
  personaReferenceText,
  personaSummaryOf,
  personaTitleOf,
} from './persona/archive.ts'
import {
  buildPersonaMemoryEntityName,
  buildPersonaProposalBody,
  buildPersonaProposalSourceText,
  buildPersonaProposalTitle,
  describeMemoryError,
  extractCreatedPersonaEntity,
  parseMemorySnapshot,
  parseProposalCreateResult,
} from './persona/proposal.ts'
import {
  buildIntroEvidence,
  decodeIntroOutcome,
  introGroupConfirmError,
  introSourceFor,
  isIntroPending,
  resolveIntroSources,
} from './persona/intro.ts'
import { IconChevronDown, IconPlus, IconSparkles } from './persona/components/icons.tsx'
import { PersonaArchiveDialogContent } from './persona/components/PersonaArchiveDialogContent.tsx'
import { PersonaMemoryPanelContent } from './persona/components/PersonaMemoryPanelContent.tsx'
import { PersonaIntroFieldDialogContent } from './persona/components/PersonaIntroFieldDialogContent.tsx'

const PERSONA_PAGE_CSS = `${restoredCss}\n${personaCss}`

function describePersonaCatalogError(error: unknown): { message: string; unbound: boolean } {
  const record = error && typeof error === 'object' ? (error as { message?: unknown; status?: unknown; code?: unknown }) : {}
  const status = typeof record.status === 'number' ? record.status : 0
  const code = typeof record.code === 'string' ? record.code : ''
  const message = typeof record.message === 'string' && record.message.trim()
    ? record.message.trim()
    : '当前无法读取知识库人设与模板，请稍后重试。'
  return {
    message,
    unbound: status === 503 || code === 'DATA_ROOT_UNCONFIGURED' || code === 'LIBRARY_UNAVAILABLE',
  }
}

/* ------------------------------------------------------------------ */
/* Static main-branch structure (labels from account-card / zh locale) */
/* ------------------------------------------------------------------ */



/* ------------------------------------------------------------------ */
/* Durable draft snapshot / AI candidate helpers                       */
/* ------------------------------------------------------------------ */




function personaAiSourceOf(outcome: StudioExecutionOutcome): StudioHistoryEntry<PersonaDraft>['source'] {
  return {
    kind: 'ai',
    ...(outcome.receiptId ? { runId: outcome.receiptId } : {}),
    ...(outcome.sessionId ? { sessionId: outcome.sessionId } : {}),
    ...(outcome.turn !== undefined ? { turn: outcome.turn } : {}),
    ...(outcome.seq !== undefined ? { seq: outcome.seq } : {}),
  }
}


function verifiedPersonaDocFromReceipt(receipt: StudioKnowledgeVerifiedDocument): VerifiedKnowledgeDoc {
  const doc = extractVerifiedKnowledgeDoc(receipt)
  if (!doc) {
    throw new StudioKnowledgeError('保存回执缺少位置、哈希、修订或知识库标识，无法确认写入结果。', 502, 'VERIFY_FAILED', 'retry')
  }
  return doc
}

function describePersonaKnowledgeError(error: unknown, mode: 'create' | 'update'): string {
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


/* ------------------------------------------------------------------ */
/* MyBrain pending-proposal helpers                                    */
/* ------------------------------------------------------------------ */


function newMemoryRequestId(): string {
  const cryptoValue = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined
  if (cryptoValue && typeof cryptoValue.randomUUID === 'function') return cryptoValue.randomUUID()
  const template = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'
  return template.replace(/[xy]/g, (char) => {
    const value = Math.floor(Math.random() * 16)
    const digit = char === 'x' ? value : (value & 0x3) | 0x8
    return digit.toString(16)
  })
}

function newMemoryIdempotencyKey(): string {
  return `persona-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
}

/* ------------------------------------------------------------------ */
/* Main page                                                           */
/* ------------------------------------------------------------------ */

export function RestoredPersonaStudio(props: StudioPageProps & { aiAssistant?: ReactNode }) {
  const { context, actions, injectStyle = true, aiAssistant } = props
  useRestoredStyle('persona', injectStyle === false ? '' : PERSONA_PAGE_CSS)
  const uid = useId()
  const topbarExtras = useStudioTopbarExtras()

  const [historyDetailOpen, setHistoryDetailOpen] = useState(false)
  useStudioDeliveryHistoryFocus('persona', () => setHistoryDetailOpen(true))
  const [mode, setMode] = useState<PersonaMode>('simple')
  const [phase, setPhase] = useState<PersonaPhase>('questionnaire')
  const [injectOn, setInjectOn] = useState(false)
  const [moreMenuOpen, setMoreMenuOpen] = useState(false)
  const moreMenuRef = useRef<HTMLDivElement>(null)
  const [templatePickerOpen, setTemplatePickerOpen] = useState(false)
  const templateDrawerRef = useRef<HTMLDetailsElement>(null)

  useEffect(() => {
    if (!moreMenuOpen) return undefined
    const onDown = (event: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(event.target as Node)) {
        setMoreMenuOpen(false)
      }
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMoreMenuOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [moreMenuOpen])

  const [draft, setDraft] = useState<PersonaProfile>(() => initDraftFromContext(context))
  const [introText, setIntroText] = useState('')
  const [introTab, setIntroTab] = useState(0)
  const [introConfirmed, setIntroConfirmed] = useState<boolean[]>(() => Array(12).fill(false))
  const [introSource, setIntroSource] = useState<string[]>(() => Array(12).fill(''))
  const [introEditIndex, setIntroEditIndex] = useState<number | null>(null)
  const [introEditValue, setIntroEditValue] = useState('')
  const [personaRefId, setPersonaRefId] = useState<string>(() => initPersonaRef(context))
  const [productRefId, setProductRefId] = useState<string>(() => initProductRef(context))
  const [materialIds, setMaterialIds] = useState<string[]>(() => initMaterialIds(context))

  const [selectedPositioning, setSelectedPositioning] = useState<PositioningId | ''>('')
  const [selectedPackaging, setSelectedPackaging] = useState<PackagingId | ''>('')

  const [moduleValues, setModuleValues] = useState<ModuleValues>(() => emptyModuleValues())

  const [alert, setAlert] = useState('')
  const [aiState, setAiState] = useState<PersonaAiState>('idle')
  const [aiMessage, setAiMessage] = useState('')
  const [savingVersion, setSavingVersion] = useState(false)
  const [saveState, setSaveState] = useState<'idle' | 'saved' | 'error'>('idle')
  const [saveMessage, setSaveMessage] = useState('')
  const [knowledgeDoc, setKnowledgeDoc] = useState<VerifiedKnowledgeDoc | null>(null)
  const [archiveOpen, setArchiveOpen] = useState(false)
  const [archiveMode, setArchiveMode] = useState<'create' | 'update'>('create')
  const [archiveDir, setArchiveDir] = useState(PERSONA_LEGACY_ARCHIVE_KNOWLEDGE_DIR)
  const [archiveName, setArchiveName] = useState('')
  const [archiveBusy, setArchiveBusy] = useState(false)
  const [knowledgeError, setKnowledgeError] = useState('')
  const [knowledgeMessage, setKnowledgeMessage] = useState('')
  const [documentDraft, setDocumentDraft] = useState<PersonaDocumentDraft | null>(null)
  const [catalog, setCatalog] = useState<StudioKnowledgePersonaCatalog | null>(null)
  const [catalogState, setCatalogState] = useState<'idle' | 'loading' | 'ready' | 'error' | 'unbound'>('idle')
  const [catalogError, setCatalogError] = useState('')
  const [personaPreference, setPersonaPreference] = useState<PersonaSelectionPreference | null>(null)
  const [templateInitState, setTemplateInitState] = useState<'idle' | 'initializing' | 'done' | 'failed' | 'readonly' | 'uninitialized' | 'unavailable'>('idle')
  const [templateInitError, setTemplateInitError] = useState('')
  const [personaActionBusy, setPersonaActionBusy] = useState(false)
  const [memoryReceipt, setMemoryReceipt] = useState<PersonaMemoryProposalReceipt | null>(null)
  const [memoryMessage, setMemoryMessage] = useState('')
  const [memoryPanelOpen, setMemoryPanelOpen] = useState(false)
  const [memoryLoadState, setMemoryLoadState] = useState<'idle' | 'loading' | 'loaded' | 'error'>('idle')
  const [memoryEntities, setMemoryEntities] = useState<MemoryEntityCandidate[]>([])
  const [memoryProposals, setMemoryProposals] = useState<MemoryProposalSummary[]>([])
  const [memorySelectedEntityId, setMemorySelectedEntityId] = useState('')
  const [memoryNewEntityName, setMemoryNewEntityName] = useState('')
  const [memoryCreating, setMemoryCreating] = useState(false)
  const [memorySubmitting, setMemorySubmitting] = useState(false)
  const [memoryLoadError, setMemoryLoadError] = useState('')
  const [memoryCreateError, setMemoryCreateError] = useState('')
  const [memorySubmitError, setMemorySubmitError] = useState('')
  const [memoryProposalTitle, setMemoryProposalTitle] = useState('')
  const [memoryProposalBody, setMemoryProposalBody] = useState('')

  const history = useStudioHistory<PersonaDraft>(context, 'persona')
  const historyRef = useRef(history)
  historyRef.current = history
  const hydratedRef = useRef(false)
  const lastSavedJsonRef = useRef('')
  const savePendingRef = useRef(false)
  const queuedSnapshotRef = useRef<{ json: string; data: PersonaDraft; source?: StudioHistoryEntry<PersonaDraft>['source'] } | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const introRunRef = useRef(0)
  const memoryAttemptRef = useRef<MemoryAttemptKeys | null>(null)
  const mountedRef = useRef(true)
  const catalogRequestRef = useRef(0)
  const actionsRef = useRef(actions)
  actionsRef.current = actions

  /** 切换/新建/恢复人设时作废在途的 intro 生成：递增轮次并中止请求，迟到结果不得覆盖新人设。 */
  function invalidateIntroRun(): void {
    introRunRef.current += 1
    abortRef.current?.abort()
    abortRef.current = null
  }

  const rawSnapshot = useMemo<PersonaDraft>(() => ({
    profile: draft,
    modules: moduleValues,
    mode,
    phase,
    personaRefId,
    productRefId,
    materialIds,
    injectOn,
    selectedPositioning,
    selectedPackaging,
    candidates: [],
    ...(knowledgeDoc ? { knowledgeDoc } : {}),
    ...(documentDraft ? { documentDraft } : {}),
    ...(memoryReceipt ? { memoryProposal: memoryReceipt } : {}),
    ...(introText.trim() ? { intro: introText } : {}),
    introConfirmed,
    introSource,
  }), [
    draft,
    moduleValues,
    mode,
    phase,
    personaRefId,
    productRefId,
    materialIds,
    injectOn,
    selectedPositioning,
    selectedPackaging,
    knowledgeDoc,
    documentDraft,
    memoryReceipt,
    introText,
    introConfirmed,
    introSource,
  ])
  const snapshot = useMemo<PersonaDraft>(() => normalizePersonaDraft(rawSnapshot), [rawSnapshot])
  const snapshotJson = useMemo(() => JSON.stringify(snapshot), [snapshot])
  const initialSnapshotJsonRef = useRef(snapshotJson)
  const snapshotRef = useRef<PersonaDraft>(snapshot)
  snapshotRef.current = snapshot
  const archiveContent = useMemo(() => {
    if (documentDraft) {
      const fileTitle = archiveName.trim().replace(/\.(?:md|markdown)$/i, '')
      return withPersonaDocumentKind(documentDraft.content, 'persona', fileTitle || personaTitleOf(snapshot))
    }
    return buildPersonaArchiveMarkdown(snapshot)
  }, [archiveName, documentDraft, snapshot])

  const applyDraft = useCallback((raw: unknown): PersonaDraft => {
    // 恢复/采用历史版本即切换人设：在途 intro 结果必须作废，不能覆盖恢复后的草稿。
    invalidateIntroRun()
    const next = normalizePersonaDraft(raw, context)
    setDraft(next.profile)
    setModuleValues(next.modules)
    setMode(next.mode)
    setPhase(next.phase)
    setPersonaRefId(next.personaRefId)
    setProductRefId(next.productRefId)
    setMaterialIds(next.materialIds)
    setInjectOn(next.injectOn)
    setSelectedPositioning(next.selectedPositioning)
    setSelectedPackaging(next.selectedPackaging)
    setKnowledgeDoc(next.knowledgeDoc ?? null)
    setDocumentDraft(next.documentDraft ?? null)
    setMemoryReceipt(next.memoryProposal ?? null)
    setIntroText(next.intro ?? '')
    setIntroConfirmed(next.introConfirmed ? [...next.introConfirmed] : Array(12).fill(false))
    setIntroSource(next.introSource ? [...next.introSource] : Array(12).fill(''))
    setIntroTab(0)
    setIntroEditIndex(null)
    setAiState('idle')
    setAiMessage('')
    setSaveState('idle')
    setSaveMessage('')
    setArchiveOpen(false)
    setKnowledgeError('')
    setKnowledgeMessage('')
    setMemoryMessage('')
    setMemoryPanelOpen(false)
    setMemoryLoadState('idle')
    setMemoryEntities([])
    setMemoryProposals([])
    setMemorySelectedEntityId('')
    setMemoryNewEntityName('')
    setMemoryCreating(false)
    setMemorySubmitting(false)
    setMemoryLoadError('')
    setMemoryCreateError('')
    setMemorySubmitError('')
    setMemoryProposalTitle('')
    setMemoryProposalBody('')
    memoryAttemptRef.current = null
    lastSavedJsonRef.current = JSON.stringify(next)
    return next
  }, [context])

  // Hydrate once from durable storage; edits made while loading must stay visible.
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
    data: PersonaDraft,
    source?: StudioHistoryEntry<PersonaDraft>['source'],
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
          'persona:current',
          personaTitleOf(currentData),
          currentData,
          personaSummaryOf(currentData),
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
    if (history.conflict || snapshotJson === lastSavedJsonRef.current) return undefined
    const timer = setTimeout(() => {
      void persistSnapshot(snapshotJson, snapshot, { kind: 'manual' })
    }, 1000)
    return () => clearTimeout(timer)
  }, [snapshotJson, snapshot, history.status, history.conflict, context?.studioStorage, persistSnapshot])

  const personas = context?.personas ?? []
  const products = context?.products ?? []
  const materials = context?.materials ?? []
  const personaRef = findRef(personas, personaRefId)
  const productRef = findRef(products, productRefId)

  // A ref that disappears from the host context must not stay silently "selected".
  const missingRefId =
    (personaRefId && !personaRef ? `人设：${personaRefId}` : '') ||
    (productRefId && !productRef ? `产品：${productRefId}` : '')
  useEffect(() => {
    if (!missingRefId) return
    setAlert(`引用的${missingRefId} 在当前空间已不可用，已保留本地草稿内容。`)
  }, [missingRefId])

  /* ---------------------- live knowledge roles / templates ----------------- */

  const resolvedPersona = useMemo(
    () => resolveCurrentPersona({ preference: personaPreference, catalog }),
    [personaPreference, catalog],
  )

  /**
   * Read roles/templates from the currently bound knowledge library. When the
   * library is writable and its one-time marker is absent, seed the default
   * template folder once (Host-enforced, relative path, never overwrites).
   * Readonly/unbound libraries are never written and show honest states.
   */
  const refreshPersonaCatalog = useCallback(async (options: { autoInit?: boolean } = {}): Promise<StudioKnowledgePersonaCatalog | null> => {
    if (typeof window === 'undefined') return null
    const seq = ++catalogRequestRef.current
    setCatalogState('loading')
    setCatalogError('')
    const client = createStudioKnowledgeClient()
    try {
      const state = await loadWorkspacePersona(client, {
        spaceId: context?.spaceId ?? null,
        storage: browserPersonaStorage(),
      })
      if (!mountedRef.current || seq !== catalogRequestRef.current) return null
      let nextCatalog = state.catalog
      const nextPreference = state.preference
      if (options.autoInit !== false && nextCatalog.available && nextCatalog.initialized && !nextCatalog.templateInit.done) {
        if (nextCatalog.readOnly || nextCatalog.lockConflict) {
          setTemplateInitState(nextCatalog.readOnly ? 'readonly' : 'unavailable')
        } else {
          setTemplateInitState('initializing')
          setTemplateInitError('')
          try {
            const result = await client.initPersonaTemplates()
            if (!mountedRef.current || seq !== catalogRequestRef.current) return null
            nextCatalog = await client.personaCatalog()
            if (!mountedRef.current || seq !== catalogRequestRef.current) return null
            setTemplateInitState('done')
            notify(
              actionsRef.current,
              result.created.length > 0
                ? `已在当前知识库初始化默认人设模板（${result.created.length} 个）：${result.dir}。`
                : `人设模板已就绪：${result.dir}。`,
              'ok',
            )
          } catch (error) {
            if (!mountedRef.current || seq !== catalogRequestRef.current) return null
            setTemplateInitState('failed')
            setTemplateInitError(
              error instanceof Error && error.message ? error.message : '默认人设模板初始化失败，可稍后重试。',
            )
          }
        }
      } else if (nextCatalog.available) {
        if (nextCatalog.templateInit.done) setTemplateInitState('done')
        else if (nextCatalog.readOnly || nextCatalog.lockConflict) setTemplateInitState(nextCatalog.readOnly ? 'readonly' : 'unavailable')
        else setTemplateInitState('idle')
      } else {
        setTemplateInitState(nextCatalog.initialized ? 'unavailable' : 'uninitialized')
      }
      setCatalog(nextCatalog)
      setPersonaPreference(nextPreference)
      setCatalogState('ready')
      return nextCatalog
    } catch (error) {
      if (!mountedRef.current || seq !== catalogRequestRef.current) return null
      const described = describePersonaCatalogError(error)
      setCatalog(null)
      setPersonaPreference(null)
      setCatalogState(described.unbound ? 'unbound' : 'error')
      setCatalogError(described.message)
      setTemplateInitState('unavailable')
      return null
    }
  }, [context?.spaceId])

  useEffect(() => {
    mountedRef.current = true
    void refreshPersonaCatalog()
    const onFocus = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
      void refreshPersonaCatalog({ autoInit: false })
    }
    if (typeof window !== 'undefined') window.addEventListener('focus', onFocus)
    return () => {
      abortRef.current?.abort()
      mountedRef.current = false
      catalogRequestRef.current += 1
      if (typeof window !== 'undefined') window.removeEventListener('focus', onFocus)
    }
  }, [refreshPersonaCatalog])

  /** Persist only a workspace-local reference (rel/title/hash); never copies role content. */
  function saveCurrentPersona(role: Pick<StudioKnowledgePersonaItem, 'rel' | 'title' | 'hash'>, libraryId: string | null): PersonaSelectionPreference | null {
    if (!libraryId) {
      notify(actions, '当前没有已绑定且可读的知识库，无法保存当前人设选择。', 'warning')
      return null
    }
    const saved = writePersonaPreference(
      browserPersonaStorage(),
      { spaceId: context?.spaceId ?? null, libraryId },
      { rel: role.rel, title: role.title, hash: role.hash },
    )
    if (!saved) {
      notify(actions, '当前浏览器本地设置不可用，未能保存工作区人设选择；未修改任何角色文件。', 'error')
      return null
    }
    setPersonaPreference(saved)
    notify(actions, `已将「${role.title}」设为当前工作区人设（仅保存工作区偏好，不复制角色内容）；新任务会把它作为必需已验证引用。`, 'ok')
    return saved
  }

  function selectCurrentPersona(role: StudioKnowledgePersonaItem): void {
    // 切换当前人设即作废在途生成，避免旧请求结果落到新选择下。
    invalidateIntroRun()
    if (aiState === 'running') {
      setAiState('idle')
      setAiMessage('')
    }
    saveCurrentPersona(role, catalog?.libraryId ?? null)
  }

  function clearCurrentPersona(): void {
    const removed = clearPersonaPreference(browserPersonaStorage(), {
      spaceId: context?.spaceId ?? null,
      libraryId: catalog?.libraryId ?? null,
    })
    setPersonaPreference(null)
    notify(actions, removed ? '已取消当前工作区人设选择；新任务不会自动附带人设，角色文件未改变。' : '未找到可清除的人设偏好，角色文件未改变。', 'info')
  }

  /**
   * Copy a knowledge template into a NEW local Markdown draft. The template
   * document itself is never edited; only explicit archive + verified
   * read-back turns this draft into a formal `kind: persona` role.
   */
  async function useKnowledgeTemplate(template: StudioKnowledgePersonaItem): Promise<void> {
    if (personaActionBusy) return
    const libraryId = catalog?.libraryId ?? null
    if (!catalog?.available || !libraryId) {
      notify(actions, '当前没有可用的知识库，无法从模板新建角色草稿。', 'warning')
      return
    }
    setPersonaActionBusy(true)
    try {
      let content = typeof template.content === 'string' ? template.content : ''
      if (!content) {
        const read = await createStudioKnowledgeClient().readDocument(template.rel)
        if (read.rel !== template.rel || typeof read.content !== 'string' || read.hash !== template.hash) {
          throw new Error('模板内容读取校验失败（文档可能已被修改），请刷新后重试；未修改原模板。')
        }
        content = read.content
      }
      if (classifyPersonaKnowledgeDoc(template.rel, content) !== 'persona-template') {
        throw new Error('所选文档已不是角色模板，未复制内容。')
      }
      createNewDraft({ silent: true })
      setDocumentDraft({
        content,
        sourceRel: template.rel,
        sourceHash: template.hash,
        sourceLibraryId: libraryId,
        sourceTitle: template.title,
      })
      setTemplatePickerOpen(false)
      notify(actions, `已把模板「${template.title}」复制为新的本地角色草稿；知识库原模板未修改。编辑后请通过「更多」保存到知识库，归档回读成功后才成为正式角色。`, 'ok')
    } catch (error) {
      notify(actions, error instanceof Error && error.message ? error.message : '复制模板失败，请稍后重试。', 'error')
    } finally {
      if (mountedRef.current) setPersonaActionBusy(false)
    }
  }

  function hasDraftContent(): boolean {
    if (documentDraft?.content.trim()) return true
    if (introText.trim()) return true
    return Object.entries(draft).some(([key, value]) => {
      if (key === 'accountGoals') return Array.isArray(value) && value.length > 0
      if (typeof value === 'boolean') return value
      return typeof value === 'string' && value.trim().length > 0
    })
  }

  /** One-sentence -> 12-field persona card through the real `persona:intro` Skill. */
  async function runIntroSkill() {
    const intro = introText.trim()
    if (!intro) {
      setAiMessage('请先介绍自己。')
      return
    }
    if (aiState === 'running') return
    const adapter = context?.execution
    if (!adapter || adapter.status().state !== 'ready') {
      const message = adapter?.status().reason || '当前宿主未提供可用的 AI 执行入口；可手动填写右侧人设档案。'
      setAiMessage(message)
      notify(actions, message, 'warning')
      return
    }
    const platform = draft.platforms.trim() || context?.prefill?.platform || '通用'
    const filledProfile = Object.fromEntries(
      profilePairs(draft).filter(([, value]) => value.trim()).map(([label, value]) => [label, value.trim()]),
    )
    const params: Record<string, string> = {
      conversation: JSON.stringify([{ role: 'user', text: intro }]),
      profile: JSON.stringify(filledProfile),
      guidance: '根据用户的一句话自我介绍补全 12 项人设字段；未提及的字段明确写「待补充：还缺什么」，不要编造资历、案例、数字或客户评价。',
    }
    const executionForm: StudioFormState = {
      topic: intro.slice(0, 200),
      productRefId: productRef?.id ?? '',
      productText: productRef ? formatRef(productRef) : '',
      personaRefId: personaRef?.id ?? '',
      personaText: personaRef ? formatRef(personaRef) : '',
      goal: '一句话生成人设卡',
      platform,
      params,
    }
    const selectedMaterials = materials.filter((ref) => materialIds.includes(ref.id))
    const input: StudioExecutionInput = {
      pageId: 'persona',
      actionId: 'persona:intro',
      methodId: 'persona-intro',
      mode: 'generate',
      form: executionForm,
      product: productRef ?? null,
      persona: personaRef ?? null,
      ...(selectedMaterials.length > 0 ? { materials: selectedMaterials } : {}),
      goal: 'intro-persona',
      goalLabel: '一句话生成人设卡',
      platform,
      params,
      projectId: context?.projectId ?? null,
      spaceId: context?.spaceId ?? null,
    }
    const runId = ++introRunRef.current
    const controller = new AbortController()
    abortRef.current = controller
    // 发起时的已确认状态/来源与字段值：完成时据此保留手改与已确认内容。
    const startProfile = draft
    const startConfirmed = [...introConfirmed]
    const startSource = [...introSource]
    setAiState('running')
    setAiMessage('正在通过「persona:intro」根据你的一句话生成 12 项人设档案…')
    setAlert('')
    try {
      const outcome = await submitStudioAction(adapter, input, {
        signal: controller.signal,
        timeoutMs: context?.executionTimeoutMs ?? 120_000,
      })
      // 取消、卸载或被新一轮取代后，迟到的结果不得覆盖现有人设档案。
      if (runId !== introRunRef.current || !mountedRef.current) return
      if (controller.signal.aborted) {
        setAiState('cancelled')
        setAiMessage('已取消本次生成；现有人设档案保持不变。')
        return
      }
      if (outcome.status === 'cancelled') {
        setAiState('cancelled')
        setAiMessage(outcome.message || outcome.error || '已取消本次生成；现有人设档案保持不变。')
        return
      }
      if (outcome.status !== 'completed') {
        const failed = outcome.status === 'failed' || outcome.status === 'rejected'
        const message = failed
          ? `生成人设卡失败：${outcome.error || outcome.message || '请查看官方会话。'}`
          : (outcome.message || outcome.error || '官方会话仍在处理中；现有人设档案未被修改。')
        setAiState(failed ? 'error' : 'pending')
        setAiMessage(message)
        notify(actions, message, failed ? 'error' : 'info')
        return
      }
      // 领域校验后的 items 已是固定顺序的 12 条文本；仅 items 为空时回退旧版 JSON。
      const decoded = decodeIntroOutcome(outcome)
      if (!decoded.ok) {
        const message = decoded.error
        setAiState('error')
        setAiMessage(message)
        notify(actions, message, 'error')
        return
      }
      const introFields = INTRO_GROUPS.flatMap((group) => group.fields)
      const materialEvidence = selectedMaterials
        .map((ref) => (typeof ref.content === 'string' ? ref.content : ''))
        .filter((text) => text.trim().length > 0)
      const evidence = buildIntroEvidence(intro, draft, introConfirmed, materialEvidence)
      const sources = resolveIntroSources(decoded.values, evidence)
      // 合并规则（后续补充只改相关项、保留手改）：发起时已确认且非待补充的字段，
      // 以及生成期间被用户改过的字段，保留当前页面值，不被本次结果覆盖。
      const currentProfile = snapshotRef.current.profile
      const finalValues = decoded.values.map((decodedValue, index) => {
        const field = introFields[index]!
        const startValue = startProfile[field.key]
        const currentValue = typeof currentProfile[field.key] === 'string' ? (currentProfile[field.key] as string) : ''
        const wasConfirmed = startConfirmed[index] === true && !isIntroPending(startValue)
        const editedDuringRun = currentValue !== startValue
        if ((wasConfirmed || editedDuringRun) && !isIntroPending(currentValue)) return currentValue
        return decodedValue
      })
      const confirmed: boolean[] = introFields.map((field, index) => {
        const startValue = startProfile[field.key]
        const currentValue = typeof currentProfile[field.key] === 'string' ? (currentProfile[field.key] as string) : ''
        const wasConfirmed = startConfirmed[index] === true && !isIntroPending(startValue)
        const editedDuringRun = currentValue !== startValue
        if ((wasConfirmed || editedDuringRun) && !isIntroPending(currentValue)) return true
        return false
      })
      const finalSources = sources.map((source, index) => {
        if (!confirmed[index]) return isIntroPending(finalValues[index]) ? '' : source
        const field = introFields[index]!
        const currentValue = typeof currentProfile[field.key] === 'string' ? (currentProfile[field.key] as string) : ''
        const editedDuringRun = currentValue !== startProfile[field.key]
        return editedDuringRun ? INTRO_SOURCE_FROM_USER : (startSource[index] || source)
      })
      const patch: Partial<PersonaProfile> = {}
      introFields.forEach((field, index) => {
        (patch as Record<string, string>)[field.key] = (finalValues[index] ?? '').slice(0, PROFILE_TEXT_MAX)
      })
      setDraft((previous) => ({ ...previous, ...patch }))
      setIntroSource(finalSources)
      setIntroConfirmed(confirmed)
      setIntroTab(0)
      const pendingCount = finalValues.filter((value) => isIntroPending(value)).length
      const baseMessage = pendingCount > 0
        ? `已生成 12 项人设档案，其中 ${pendingCount} 项待补充；请逐项核对并确认，采用前不会写入知识库或正式资料。`
        : '已生成 12 项人设档案候选；请逐项核对并确认，采用前不会写入知识库或正式资料。'
      setAiState('completed')
      setAiMessage(baseMessage)
      const nextSnapshot = normalizePersonaDraft(
        {
          ...snapshotRef.current,
          profile: { ...snapshotRef.current.profile, ...patch },
          intro,
          introSource: finalSources,
          introConfirmed: confirmed,
        },
        context,
      )
      const saved = await historyRef.current.save(
        `${personaTitleOf(nextSnapshot)} · 一句话生成人设卡`,
        nextSnapshot,
        intro.slice(0, 160),
        personaAiSourceOf(outcome),
      )
      notify(actions, saved ? `${baseMessage}已记入历史。` : baseMessage, saved ? 'ok' : 'info')
    } catch (error) {
      if (runId !== introRunRef.current || !mountedRef.current) return
      if (controller.signal.aborted) {
        setAiState('cancelled')
        setAiMessage('已取消本次生成；现有人设档案保持不变。')
      } else {
        const message = error instanceof Error ? error.message : '执行失败'
        setAiState('error')
        setAiMessage(`生成失败：${message}。现有人设档案未改变。`)
        notify(actions, `生成失败：${message}`, 'error')
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null
    }
  }

  async function saveCurrentVersion(): Promise<boolean> {
    if (!context?.studioStorage) {
      const message = '当前未连接业务存储，未保存为创作草稿；内容仍保留在页面。'
      setSaveState('error')
      setSaveMessage(message)
      notify(actions, message, 'warning')
      return false
    }
    const controller = historyRef.current
    if (controller.status === 'loading') {
      setSaveState('error')
      setSaveMessage('正在读取当前空间的草稿与历史，请稍候再保存。')
      return false
    }
    if (controller.status !== 'ready') {
      const message = '当前业务存储不可用，未保存为创作草稿；内容仍保留在页面。'
      setSaveState('error')
      setSaveMessage(message)
      notify(actions, message, 'error')
      return false
    }
    setSavingVersion(true)
    setSaveState('idle')
    setSaveMessage('正在保存为创作草稿…')
    try {
      const data = normalizePersonaDraft(snapshot, context)
      const saved = await controller.save(
        personaTitleOf(data),
        data,
        `${personaSummaryOf(data)} · 手动保存`,
        { kind: 'manual' },
      )
      if (!saved) {
        const message = '保存失败，当前内容仍保留在页面，请稍后重试。'
        setSaveState('error')
        setSaveMessage(message)
        notify(actions, message, 'error')
        return false
      }
      const message = '已保存为创作草稿（Studio 草稿历史），可在「历史」中恢复；未写入知识库或正式档案。需要归档请单独使用「保存到知识库…」。'
      setSaveState('saved')
      setSaveMessage(message)
      notify(actions, message, 'ok')
      return true
    } finally {
      setSavingVersion(false)
    }
  }

  function restoreEntry(entry: StudioHistoryEntry<PersonaDraft>): void {
    if (
      typeof window !== 'undefined'
      && snapshotJson !== lastSavedJsonRef.current
      && !window.confirm('当前页面有未保存修改。恢复为创作副本会替换当前页面内容，原历史版本不会改变。继续吗？')
    ) {
      return
    }
    applyDraft(entry.data)
    setHistoryDetailOpen(false)
    notify(actions, '已恢复为当前页面副本；原历史版本保持不变。', 'info')
  }

  async function adoptEntry(entry: StudioHistoryEntry<PersonaDraft>): Promise<void> {
    const adopted = normalizePersonaDraft(entry.data, context)
    applyDraft(adopted)
    const ok = await historyRef.current.save(
      `${personaTitleOf(adopted)} · 采用版本`,
      adopted,
      `${personaSummaryOf(adopted)} · 采用历史版本为新版`,
      { kind: 'restored', ...(entry.source?.sessionId ? { sessionId: entry.source.sessionId } : {}) },
    )
    setHistoryDetailOpen(false)
    notify(
      actions,
      ok ? '已采用为新的历史版本；旧版本仍保留。' : '采用版本保存失败，当前页面仍保留恢复内容。',
      ok ? 'ok' : 'error',
    )
  }

  function handleContinue(entry: StudioHistoryEntry<PersonaDraft>): void {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.openSession) {
      notify(actions, '这条记录没有可打开的原会话；可恢复版本继续编辑。', 'warning')
      return
    }
    const opened = actions.openSession(sessionId, '人设账号卡 · 历史原会话')
    notify(actions, opened ? '已打开该版本的原会话，未新增消息。' : '未能打开原会话，请确认它仍可用。', opened ? 'info' : 'error')
  }

  async function handleReference(entry: StudioHistoryEntry<PersonaDraft>): Promise<void> {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.referenceResult) {
      notify(actions, '这条记录没有可引用的原会话，无法自动引用。', 'warning')
      return
    }
    const content = personaReferenceText(normalizePersonaDraft(entry.data, context))
    if (!content.trim()) {
      notify(actions, '这条历史记录没有可引用的内容。', 'warning')
      return
    }
    const result = await actions.referenceResult(sessionId, content)
    notify(
      actions,
      result === 'referenced'
        ? '已将所选人设内容放入原会话的官方输入框，尚未发送。'
        : result === 'copied'
          ? '已打开原会话并复制人设内容，请在官方输入框粘贴后由你发送。'
          : '未能引用人设内容，可恢复版本后手动复制。',
      result === 'failed' ? 'error' : 'info',
    )
  }

  async function handleDeleteEntry(id: string): Promise<void> {
    const ok = await historyRef.current.remove(id)
    notify(actions, ok ? '已删除该历史版本；当前草稿和原会话不受影响。' : '删除失败，原记录仍保留。', ok ? 'info' : 'error')
  }

  async function handleClearHistory(): Promise<void> {
    if (typeof window !== 'undefined' && !window.confirm('清空本页的历史版本？当前草稿和原会话不会被删除。')) return
    const ok = await historyRef.current.clear()
    notify(actions, ok ? '已清空本页历史版本。' : '清空失败，原记录仍保留。', ok ? 'info' : 'error')
  }

  function openArchiveDialog(mode: 'create' | 'update'): void {
    const doc = snapshotRef.current.knowledgeDoc ?? null
    if (mode === 'update' && !doc) {
      setKnowledgeError('当前还没有已验证的知识库原件；请先保存到知识库。')
      return
    }
    setArchiveMode(mode)
    setArchiveDir(PERSONA_LEGACY_ARCHIVE_KNOWLEDGE_DIR)
    const currentDraft = documentDraft
    setArchiveName(personaArchiveDefaultName(
      currentDraft ? `${currentDraft.sourceTitle || '新角色'}（新角色）` : personaTitleOf(snapshotRef.current),
      currentDraft ? '新角色草稿' : '人设账号卡草稿',
    ))
    setKnowledgeError('')
    setKnowledgeMessage('')
    setArchiveOpen(true)
  }

  function cancelArchiveDialog(): void {
    if (archiveBusy) return
    setArchiveOpen(false)
    setKnowledgeError('')
  }

  async function confirmPersonaArchive(): Promise<void> {
    if (archiveBusy) return
    const current = snapshotRef.current
    const currentDoc = current.knowledgeDoc ?? null
    if (archiveMode === 'update' && !currentDoc) {
      setKnowledgeError('当前还没有已验证的知识库原件；请取消后重新点击「保存到知识库…」。')
      return
    }
    const mode: 'create' | 'update' = archiveMode === 'update' && currentDoc ? 'update' : 'create'
    const content = documentDraft
      ? withPersonaDocumentKind(
          documentDraft.content,
          'persona',
          archiveName.trim().replace(/\.(?:md|markdown)$/i, '') || personaTitleOf(current) || '新角色',
        )
      : buildPersonaArchiveMarkdown(current)
    if (!content.trim()) {
      setKnowledgeError('当前人设草稿为空，无法生成知识库文档。')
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
      const verified = verifiedPersonaDocFromReceipt(receipt)
      const withoutDocumentDraft: Record<string, unknown> = { ...current }
      delete withoutDocumentDraft.documentDraft
      const nextSnapshot = normalizePersonaDraft({ ...withoutDocumentDraft, knowledgeDoc: verified }, context)
      setKnowledgeDoc(verified)
      setDocumentDraft(null)
      setArchiveOpen(false)
      setArchiveBusy(false)
      const message = `已${mode === 'update' ? '更新' : '保存'}到知识库并回读验证：${verified.rel}（修订 ${verified.revision} · 知识库 ${verified.libraryId} · 哈希 ${verified.hash.slice(0, 12)}…）。这是知识库归档，不会自动写入 MyBrain 或长期记忆。`
      setKnowledgeMessage(message)
      notify(actions, message, 'ok')
      void persistSnapshot(JSON.stringify(nextSnapshot), nextSnapshot, { kind: 'manual' })
      void (async () => {
        const refreshed = await refreshPersonaCatalog({ autoInit: false })
        const role = refreshed?.roles.find((item) => item.rel === verified.rel)
        if (role && refreshed?.libraryId) saveCurrentPersona(role, refreshed.libraryId)
      })()
    } catch (error) {
      const message = describePersonaKnowledgeError(error, mode)
      setArchiveBusy(false)
      setKnowledgeError(message)
      notify(actions, message, 'error')
    }
  }

  const memoryLoading = memoryLoadState === 'loading'
  const memoryBusy = memoryLoading || memoryCreating || memorySubmitting
  const selectedMemoryEntity = memoryEntities.find((item) => item.id === memorySelectedEntityId) ?? null

  function openMemoryPanel(): void {
    const current = snapshotRef.current
    setMemoryProposalTitle(buildPersonaProposalTitle(current))
    setMemoryProposalBody(buildPersonaProposalBody(current))
    setMemoryNewEntityName(buildPersonaMemoryEntityName(current))
    setMemoryLoadState('idle')
    setMemoryEntities([])
    setMemoryProposals([])
    setMemorySelectedEntityId('')
    setMemoryCreating(false)
    setMemorySubmitting(false)
    setMemoryLoadError('')
    setMemoryCreateError('')
    setMemorySubmitError('')
    setMemoryMessage('')
    memoryAttemptRef.current = null
    setMemoryPanelOpen(true)
  }

  function closeMemoryPanel(): void {
    if (memoryLoadState === 'loading' || memoryCreating || memorySubmitting) return
    setMemoryPanelOpen(false)
    setMemoryLoadError('')
    setMemoryCreateError('')
    setMemorySubmitError('')
  }

  async function loadMemorySnapshot(): Promise<void> {
    if (memoryBusy) return
    setMemoryLoadState('loading')
    setMemoryLoadError('')
    setMemoryCreateError('')
    setMemorySubmitError('')
    try {
      const snapshotRaw = await createStudioMemoryClient().brainSnapshot()
      const parsed = parseMemorySnapshot(snapshotRaw)
      if (!parsed) {
        setMemoryLoadState('error')
        setMemoryLoadError('读取到的记忆库快照格式异常（缺少可识别的快照对象）；未展示或选择任何人设实体，当前人设草稿已保留。')
        return
      }
      setMemoryEntities(parsed.entities)
      setMemoryProposals(parsed.proposals)
      setMemorySelectedEntityId((prev) => (parsed.entities.some((item) => item.id === prev) ? prev : ''))
      setMemoryLoadState('loaded')
    } catch (error) {
      setMemoryLoadState('error')
      setMemoryLoadError(describeMemoryError(error, '读取记忆库快照'))
    }
  }

  async function createMemoryEntity(): Promise<void> {
    if (memoryBusy) return
    const name = memoryNewEntityName.trim()
    if (!name) {
      setMemoryCreateError('请先填写要登记的人设实体名称；未调用创建。')
      return
    }
    if (name.length > PERSONA_MEMORY_ENTITY_NAME_MAX) {
      setMemoryCreateError(`人设实体名称不能超过 ${PERSONA_MEMORY_ENTITY_NAME_MAX} 个字符；未调用创建。`)
      return
    }
    if (/[\u0000-\u001f\u007f]/.test(name)) {
      setMemoryCreateError('人设实体名称不能包含控制字符；未调用创建。')
      return
    }
    setMemoryCreating(true)
    setMemoryCreateError('')
    try {
      const result = await createStudioMemoryClient().createEntity({ action: 'create', type: 'persona', name })
      const entity = extractCreatedPersonaEntity(result)
      if (!entity) {
        setMemoryCreateError('登记人设实体失败：服务响应缺少有效的人设实体 ID（应为 per_ 开头），未创建提案；当前人设草稿已保留。')
        return
      }
      setMemoryEntities((prev) => (
        prev.some((item) => item.id === entity.id)
          ? prev.map((item) => (item.id === entity.id ? entity : item))
          : [...prev, entity]
      ))
      setMemorySelectedEntityId(entity.id)
      setMemoryNewEntityName(entity.name)
      setMemoryMessage(`已登记人设实体「${entity.name}」（${entity.id}）；尚未提交任何提案。`)
    } catch (error) {
      setMemoryCreateError(describeMemoryError(error, '创建人设实体'))
    } finally {
      setMemoryCreating(false)
    }
  }

  async function submitMemoryProposal(): Promise<void> {
    if (memoryBusy) return
    const entity = memoryEntities.find((item) => item.id === memorySelectedEntityId)
    if (!entity) {
      setMemorySubmitError('请先读取记忆库并明确选择一个人设实体（或显式创建后再选择）；未选择前不会提交提案。')
      return
    }
    const title = memoryProposalTitle.replace(/\r\n/g, '\n').trim()
    const body = memoryProposalBody.trim()
    if (!title) {
      setMemorySubmitError('请填写提案标题；未提交任何内容。')
      return
    }
    if (title.length > PERSONA_PROPOSAL_TITLE_MAX) {
      setMemorySubmitError(`提案标题不能超过 ${PERSONA_PROPOSAL_TITLE_MAX} 个字符；未提交任何内容。`)
      return
    }
    if (!body) {
      setMemorySubmitError('请填写提案正文；未提交任何内容。')
      return
    }
    if (body.length > PERSONA_PROPOSAL_BODY_MAX) {
      setMemorySubmitError(`提案正文不能超过 ${PERSONA_PROPOSAL_BODY_MAX} 个字符；未提交任何内容。`)
      return
    }
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(entity.id)) {
      setMemorySubmitError('所选人设实体 ID 不符合记忆服务的安全标识格式；未提交提案。')
      return
    }
    const current = snapshotRef.current
    const sourceText = buildPersonaProposalSourceText(current)
    const signature = JSON.stringify({ entityId: entity.id, title, body, sourceText })
    let attempt = memoryAttemptRef.current
    if (!attempt || attempt.signature !== signature) {
      attempt = {
        signature,
        requestId: newMemoryRequestId(),
        idempotencyKey: newMemoryIdempotencyKey(),
      }
      memoryAttemptRef.current = attempt
    }
    setMemorySubmitting(true)
    setMemorySubmitError('')
    try {
      const client = createStudioMemoryClient()
      const input = client.buildPersonaProposalInput({
        title,
        body,
        bindings: { personaId: entity.id },
        sourceKind: 'manual',
        sourceText,
        requestId: attempt.requestId,
        idempotencyKey: attempt.idempotencyKey,
      })
      const result = await client.createProposal(input)
      const parsed = parseProposalCreateResult(result, title, entity)
      if (!parsed) {
        setMemorySubmitError('提交响应缺少有效的提案 ID 或状态，无法确认是否形成待确认提案；未记录成功回执，当前人设草稿已保留，请先到记忆页核对。')
        return
      }
      const receipt = parsed.receipt
      const message = receipt.status === 'pending'
        ? parsed.created
          ? `已提交为待确认提案：${receipt.proposalId}（待本人确认，尚未写入正式记忆；本页未调用审核，不会自动采用或注入）。`
          : `服务端识别到相同来源的待确认提案（未重复创建）：${receipt.proposalId}（待本人确认，尚未写入正式记忆）。`
        : `提案已记录：${receipt.proposalId}，服务端返回状态 ${receipt.status}；本页未调用审核，请到记忆页核对。`
      const nextSnapshot = normalizePersonaDraft({ ...current, memoryProposal: receipt }, context)
      setMemoryReceipt(receipt)
      memoryAttemptRef.current = null
      setMemoryPanelOpen(false)
      setMemoryLoadError('')
      setMemoryCreateError('')
      setMemorySubmitError('')
      setMemoryMessage(message)
      notify(actions, message, 'info')
      void persistSnapshot(JSON.stringify(nextSnapshot), nextSnapshot, { kind: 'manual' })
    } catch (error) {
      setMemorySubmitError(describeMemoryError(error, '提交待确认提案'))
    } finally {
      setMemorySubmitting(false)
    }
  }

  function createNewDraft(options: { readonly silent?: boolean } = {}) {
    if (
      options.silent !== true
      && typeof window !== 'undefined'
      && snapshotJson !== lastSavedJsonRef.current
      && hasDraftContent()
      && !window.confirm('当前草稿有未保存修改。新建空白草稿会替换页面上的内容（已保存的历史版本仍保留）。继续吗？')
    ) {
      return
    }
    // 新建即切换到空白人设：在途 intro 结果必须作废，不得落到新草稿上。
    invalidateIntroRun()
    setDraft(emptyDraft())
    setPersonaRefId('')
    setProductRefId('')
    setMaterialIds([])
    setInjectOn(false)
    setSelectedPositioning('')
    setSelectedPackaging('')
    setModuleValues(emptyModuleValues())
    setIntroText('')
    setIntroTab(0)
    setIntroConfirmed(Array(12).fill(false))
    setIntroSource(Array(12).fill(''))
    setIntroEditIndex(null)
    setIntroEditValue('')
    setPhase('questionnaire')
    setHistoryDetailOpen(false)
    setAlert('')
    setAiState('idle')
    setAiMessage('')
    setSaveState('idle')
    setSaveMessage('')
    setKnowledgeDoc(null)
    setDocumentDraft(null)
    setArchiveOpen(false)
    setArchiveBusy(false)
    setKnowledgeError('')
    setKnowledgeMessage('')
    setMemoryReceipt(null)
    setMemoryMessage('')
    setMemoryPanelOpen(false)
    setMemoryLoadState('idle')
    setMemoryEntities([])
    setMemoryProposals([])
    setMemorySelectedEntityId('')
    setMemoryNewEntityName('')
    setMemoryCreating(false)
    setMemorySubmitting(false)
    setMemoryLoadError('')
    setMemoryCreateError('')
    setMemorySubmitError('')
    setMemoryProposalTitle('')
    setMemoryProposalBody('')
    memoryAttemptRef.current = null
    if (options.silent !== true) notify(actions, '已新建空白人设草稿；不会写入知识库或正式档案。', 'info')
  }

  const saveIntroField = (): void => {
    if (introEditIndex === null) return
    const field = INTRO_GROUPS.flatMap((group) => group.fields)[introEditIndex]
    if (!field) return
    const value = introEditValue.trim().slice(0, PROFILE_TEXT_MAX)
    const pending = isIntroPending(value)
    setDraft((previous) => ({ ...previous, [field.key]: value }))
    setIntroConfirmed((previous) => previous.map((item, i) => i === introEditIndex ? !pending : item))
    setIntroSource((previous) => previous.map((item, i) => i === introEditIndex ? (pending ? '' : INTRO_SOURCE_FROM_USER) : item))
    setIntroEditIndex(null)
  }

  const introStringOf = (key: keyof PersonaProfile): string => {
    const value = draft[key]
    return typeof value === 'string' ? value : ''
  }

  const confirmIntroGroup = (groupIndex: number = introTab): void => {
    const start = groupIndex * 4
    const group = INTRO_GROUPS[groupIndex]
    if (!group) return
    const fields = group.fields.map((field) => introStringOf(field.key))
    setIntroTab(groupIndex)
    const confirmError = introGroupConfirmError(fields, group.fields.map((field) => field.label))
    if (confirmError) {
      notify(actions, confirmError, 'warning')
      return
    }
    // 确认时的来源兜底只按依据判定，绝不把无依据的值写成「来自你的描述」。
    const materialEvidence = materials
      .filter((ref) => materialIds.includes(ref.id))
      .map((ref) => (typeof ref.content === 'string' ? ref.content : ''))
      .filter((text) => text.trim().length > 0)
    const evidence = buildIntroEvidence(introText, draft, introConfirmed, materialEvidence)
    const nextConfirmed = introConfirmed.map((item, i) => i >= start && i < start + 4 ? true : item)
    setIntroConfirmed(nextConfirmed)
    setIntroSource((previous) => previous.map((item, i) =>
      i >= start && i < start + 4 && !item
        ? introSourceFor(introStringOf(group.fields[i - start].key), evidence)
        : item))
    const nextEffective = nextConfirmed.map((item, i) => (
      item && !isIntroPending(introStringOf(INTRO_GROUPS.flatMap((entry) => entry.fields)[i].key))
    ))
    if (nextEffective.every(Boolean)) {
      notify(actions, '12 项信息均已确认', 'ok')
      void saveCurrentVersion()
    } else {
      const next = nextIntroGroup(nextEffective, groupIndex)
      if (next >= 0) setIntroTab(next)
    }
  }

  const selectedRole = resolvedPersona.status === 'ok' ? resolvedPersona.persona : null
  const currentPersonaTitle = selectedRole?.title
    || (personaPreference ? `${personaPreference.title || personaPreference.rel}（已失效）` : '未选择')
  const introFields = INTRO_GROUPS.flatMap((group) => group.fields)
  const introFieldConfirmed = (index: number): boolean => (
    introConfirmed[index] === true && !isIntroPending(introStringOf(introFields[index].key))
  )
  const confirmedIntroCount = introFields.filter((_, index) => introFieldConfirmed(index)).length
  const filledIntroCount = introFields
    .filter((field) => !isIntroPending(introStringOf(field.key))).length
  const introGroupStats = (groupIndex: number): { confirmed: number; filled: number; total: number; allConfirmed: boolean } => {
    const group = INTRO_GROUPS[groupIndex]
    const start = groupIndex * 4
    const confirmed = group.fields.filter((_, offset) => introFieldConfirmed(start + offset)).length
    const filled = group.fields.filter((field) => !isIntroPending(introStringOf(field.key))).length
    return { confirmed, filled, total: group.fields.length, allConfirmed: confirmed === group.fields.length }
  }
  const activeIntroTab = introTab >= 0 && introTab < INTRO_GROUPS.length ? introTab : 0
  const roleList = catalog?.available ? catalog.roles : []
  const templateList = catalog?.available ? catalog.templates : []

  function renderKnowledgeCatalog() {
    if (catalogState === 'idle' || catalogState === 'loading') {
      return (
        <p className="persona-knowledge-status" data-persona-knowledge-status="loading" role="status">
          正在读取当前工作区知识库的角色与模板…
        </p>
      )
    }
    if (catalogState === 'unbound') {
      return (
        <div className="persona-knowledge-status" data-persona-knowledge-status="unbound" role="status">
          <p>当前工作区尚未绑定可用知识库，无法读取角色与模板：{catalogError || '请先在知识库面板连接并初始化知识库。'}。</p>
          <p>未写入任何默认模板，也没有内置示例卡片；仍可编辑空白草稿或已恢复的旧草稿。</p>
        </div>
      )
    }
    if (catalogState === 'error') {
      return (
        <div className="persona-knowledge-status" data-persona-knowledge-status="error" role="alert">
          <p>读取当前知识库的人设与模板失败：{catalogError}</p>
          <button type="button" className="persona-btn persona-btn--outline persona-btn--sm" onClick={() => void refreshPersonaCatalog()}>
            重试读取
          </button>
        </div>
      )
    }
    if (!catalog?.available) {
      return (
        <div className="persona-knowledge-status" data-persona-knowledge-status="unavailable" role="status">
          <p>
            {catalog?.reason === 'NOT_INITIALIZED'
              ? '当前知识库尚未初始化，暂时没有可读取的角色或模板；未写入任何默认模板。'
              : '当前知识库暂不可用（目录离线或已切换），没有可读取的角色或模板；未写入任何文件。'}
          </p>
          <button type="button" className="persona-btn persona-btn--outline persona-btn--sm" onClick={() => void refreshPersonaCatalog()}>
            重新读取知识库
          </button>
        </div>
      )
    }
    const locked = Boolean(catalog.readOnly || catalog.lockConflict)
    return (
      <>
        {templateInitState === 'initializing' ? (
          <p className="persona-knowledge-status" data-persona-knowledge-status="initializing" role="status">
            正在当前知识库内一次性初始化默认人设模板（仅默认文件夹，不覆盖已有文件）…
          </p>
        ) : null}
        {templateInitState === 'failed' ? (
          <div className="persona-knowledge-warning" data-persona-template-init-error="" role="alert">
            <p>默认模板初始化失败：{templateInitError} 未覆盖任何已有文件，也未创建内置卡片；可稍后重试。</p>
            <button type="button" className="persona-btn persona-btn--outline persona-btn--sm" onClick={() => void refreshPersonaCatalog()}>
              重试初始化模板
            </button>
          </div>
        ) : null}
        {locked ? (
          <p className="persona-knowledge-warning" data-persona-knowledge-readonly="" role="status">
            当前知识库为只读或被其它实例锁定，未写入默认模板；仍可查看已有角色与模板，草稿只保留在本地。
          </p>
        ) : null}
        {catalog.available && resolvedPersona.status !== 'ok' && resolvedPersona.status !== 'none' ? (
          <p className="persona-knowledge-warning" data-persona-knowledge-warning={resolvedPersona.status} role="alert">
            {resolvedPersona.message}
          </p>
        ) : null}
        <p className="persona-template-drawer__hint" data-persona-knowledge-source={catalog.libraryId ?? ''}>
          角色与模板全部实时读取自当前工作区绑定的知识库（{catalog.libraryId ?? '未识别 ID'}）；模板删除后不会复活，也没有内置兜底卡片。
          修改、移动或删除角色文档请在知识库面板完成；本页只读取并保存当前工作区选择。
        </p>
        <div className="persona-knowledge-head">
          <strong>正式角色</strong>
          <span>{roleList.length} 个</span>
          {personaPreference ? (
            <button type="button" className="persona-btn persona-btn--ghost persona-btn--sm" data-persona-clear-current="" onClick={clearCurrentPersona}>
              取消当前人设
            </button>
          ) : null}
        </div>
        {roleList.length === 0 ? (
          <p className="persona-knowledge-empty" data-persona-roles-empty="">
            当前知识库还没有正式角色（kind: persona）。可用下方模板新建角色草稿，或新建空白草稿；归档并回读成功后才出现在这里。
          </p>
        ) : (
          <div className="persona-card-grid" data-persona-roles="">
            {roleList.map((role, index) => {
              const active = personaPreference?.rel === role.rel
              const stale = active && resolvedPersona.status !== 'ok'
              return (
                <button
                  key={role.rel}
                  type="button"
                  className={`persona-card-tile persona-knowledge-card${active ? ' is-active' : ''}`}
                  data-persona-role={role.rel}
                  aria-pressed={active}
                  disabled={personaActionBusy}
                  title={`${role.rel} · 哈希 ${role.hash.slice(0, 12)}…`}
                  onClick={() => selectCurrentPersona(role)}
                >
                  <span className="persona-card-tile__top">
                    <span className="persona-card-tile__index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                    <span className="persona-card-tile__title">{role.title}</span>
                  </span>
                  <span className="persona-card-tile__tagline">{role.excerpt || '（暂无摘要）'}</span>
                  <span className="persona-card-tile__foot">
                    <span className="persona-knowledge-card__rel">{role.rel}</span>
                    {active ? <span className="persona-card-tile__active">{stale ? '当前（需重新选择）' : '当前人设'}</span> : null}
                  </span>
                </button>
              )
            })}
          </div>
        )}
        <div className="persona-knowledge-head">
          <strong>人设模板</strong>
          <span>{templateList.length} 个</span>
          <button type="button" className="persona-btn persona-btn--ghost persona-btn--sm" data-persona-knowledge-refresh="" onClick={() => void refreshPersonaCatalog({ autoInit: false })}>
            刷新列表
          </button>
        </div>
        {templateList.length === 0 ? (
          <p className="persona-knowledge-empty" data-persona-templates-empty="">
            当前没有模板文档（kind: persona-template）。可在知识库「{catalog.templateDir || '01-关于我/人设模板'}」文件夹添加或新建 Markdown 模板，或直接新建空白草稿。
          </p>
        ) : (
          <div className="persona-card-grid" data-persona-templates="">
            {templateList.map((template) => (
              <button
                key={template.rel}
                type="button"
                className="persona-card-tile persona-knowledge-card"
                data-persona-template={template.rel}
                disabled={personaActionBusy}
                title={`${template.rel} · 哈希 ${template.hash.slice(0, 12)}…`}
                onClick={() => void useKnowledgeTemplate(template)}
              >
                <span className="persona-card-tile__top">
                  <span className="persona-card-tile__index">模板</span>
                  <span className="persona-card-tile__title">{template.title}</span>
                </span>
                <span className="persona-card-tile__tagline">{template.excerpt || '（暂无摘要）'}</span>
                <span className="persona-card-tile__foot">
                  <span className="persona-knowledge-card__rel">{template.rel}</span>
                  <span className="persona-card-tile__active">复制为草稿</span>
                </span>
              </button>
            ))}
          </div>
        )}
      </>
    )
  }

  function renderDocumentDraftEditor() {
    if (!documentDraft) return null
    return (
      <section className="persona-document-draft" data-persona-document-draft="" data-persona-document-source={documentDraft.sourceRel}>
        <header className="persona-document-draft__head">
          <div>
            <h2>角色草稿（模板副本）</h2>
            <p>
              来源模板：{documentDraft.sourceTitle || documentDraft.sourceRel}（{documentDraft.sourceRel}）。
              这是独立的本地副本，修改不会改动知识库模板；归档并回读成功前不会成为正式角色。
            </p>
          </div>
          <div className="persona-document-draft__actions">
            <button type="button" className="persona-btn persona-btn--ghost persona-btn--sm" onClick={() => createNewDraft()}>
              新建空白草稿
            </button>
            <button
              type="button"
              className="persona-btn persona-btn--primary persona-btn--sm"
              data-persona-document-archive=""
              onClick={() => openArchiveDialog('create')}
              disabled={archiveBusy}
            >
              归档为正式角色…
            </button>
          </div>
        </header>
        <textarea
          className="persona-document-draft__input"
          aria-label="角色草稿 Markdown"
          data-persona-document-input=""
          value={documentDraft.content}
          spellCheck={false}
          onChange={(event) => {
            const content = event.target.value
            setDocumentDraft((previous) => (previous ? { ...previous, content } : previous))
          }}
        />
        <p className="persona-document-draft__hint">
          可直接编辑这份 Markdown 副本；归档时会在文件头写入 <code>kind: persona</code> 标记、保存到知识库并回读校验哈希与修订。
          原模板保持 <code>kind: persona-template</code> 不变。
        </p>
      </section>
    )
  }

  return (
    <RestoredRoot
      pageId="persona"
      className="persona-restored"
      labelledBy={`${uid}-title`}
    >
      <RestoredHeader
        title="建立人设"
        titleId={`${uid}-title`}
        hideTopbarExtras
        actions={
          <div className="persona-header-actions">
            <span
              className="persona-header-current"
              data-persona-current=""
              data-persona-current-status={resolvedPersona.status}
              title={`当前人设：${currentPersonaTitle}`}
            >
              <span className="persona-header-current__label">当前人设</span>
              <strong className="persona-header-current__name">{currentPersonaTitle}</strong>
            </span>
            <button
              type="button"
              className="persona-btn persona-btn--outline persona-btn--sm"
              data-persona-switch=""
              aria-expanded={templatePickerOpen}
              aria-controls={`${uid}-templates`}
              title="展开或收起人设模板与切换入口"
              onClick={() => {
                const next = !templatePickerOpen
                setTemplatePickerOpen(next)
                if (next) templateDrawerRef.current?.scrollIntoView({ block: 'nearest' })
              }}
            >
              <IconChevronDown size={14} />
              <span>切换人设</span>
            </button>
            {aiAssistant}
            <button
              type="button"
              className="persona-btn persona-btn--primary persona-btn--sm"
              data-persona-new=""
              onClick={() => createNewDraft()}
            >
              <IconPlus size={14} />
              <span>新建空白草稿</span>
            </button>
            <div ref={moreMenuRef} className="persona-more-wrap">
              <RestoredTopbarButton
                className="no996-restored__topbarBtn"
                aria-label="更多操作"
                aria-haspopup="menu"
                aria-expanded={moreMenuOpen}
                title="更多操作（知识库资料、归档与记忆、保存草稿、历史）"
                onClick={() => setMoreMenuOpen((v) => !v)}
              >
                <MoreHorizontal size={15} strokeWidth={1.9} aria-hidden="true" />
              </RestoredTopbarButton>
              {moreMenuOpen ? (
                <div
                  role="menu"
                  aria-label="人设账号卡更多操作"
                  className="persona-more-menu"
                >
                  <div className="persona-more-menu__label">知识库资料与归档</div>
                  {topbarExtras ? (
                    <div className="persona-more-menu__extras">{topbarExtras}</div>
                  ) : null}
                  <div className="persona-more-menu__asset">
                    <StudioAssetMenu
                      knowledgeDoc={knowledgeDoc}
                      knowledgeMessage={knowledgeMessage}
                      onArchiveCreate={() => openArchiveDialog('create')}
                      onArchiveUpdate={knowledgeDoc ? () => openArchiveDialog('update') : undefined}
                      memory={{
                        receipt: memoryReceipt ? { proposalId: memoryReceipt.proposalId, status: memoryReceipt.status } : null,
                        onOpen: openMemoryPanel,
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    className="persona-more-menu__item persona-btn persona-btn--ghost persona-btn--sm"
                    disabled={savingVersion || history.status !== 'ready'}
                    title={
                      history.status !== 'ready'
                        ? '当前未连接可用的业务存储，无法保存为历史版本'
                        : '保存为当前空间的创作草稿历史；不写入知识库或正式档案'
                    }
                    onClick={() => { setMoreMenuOpen(false); void saveCurrentVersion() }}
                  >
                    <span>{savingVersion ? '保存中…' : '保存草稿'}</span>
                  </button>
                  <div className="persona-more-menu__divider" />
                  <button
                    type="button"
                    role="menuitem"
                    className="persona-more-menu__item persona-btn persona-btn--ghost persona-btn--sm"
                    onClick={() => { setHistoryDetailOpen(true); setMoreMenuOpen(false) }}
                  >
                    <span>查看完整历史</span>
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        }
      />

      <RestoredBody defaultWidth={1040} minWidth={640}>
      <StudioToastStack
        items={[
          ...(alert ? [{
            id: 'persona-alert',
            tone: 'error' as const,
            text: alert,
            onClose: () => setAlert(''),
          }] : []),
          ...(saveMessage ? [{
            id: 'persona-save',
            tone: saveState === 'error' ? 'error' as const : 'info' as const,
            text: saveMessage,
            dataAttr: { 'data-persona-save-state': saveState === 'idle' ? 'saving' : saveState },
            onClose: () => {
              setSaveMessage('')
              setSaveState('idle')
            },
          }] : []),
          ...(memoryMessage ? [{
            id: 'persona-memory-msg',
            tone: 'info' as const,
            text: memoryMessage,
            dataAttr: { 'data-memory-message': '' },
          }] : []),
          ...(context?.studioStorage && (history.conflict || (history.error && history.status !== 'unavailable')) ? [{
            id: 'persona-persist-error',
            tone: 'error' as const,
            text: `草稿保存状态：${history.conflict
              ? '草稿已在其他窗口更新，当前页面修改未覆盖它；请把当前修改保存为历史版本或重试读取。'
              : history.error}`,
            dataAttr: { 'data-persona-persist-error': '' },
            ...(history.status === 'error' ? {
              actionLabel: '重试读取',
              onAction: () => void history.reload(),
            } : {}),
          }] : []),
        ]}
      />
      {archiveOpen ? (
        <StudioModalOverlay
          label={archiveMode === 'update' ? '更新知识库原件确认' : '保存到知识库确认'}
          dataAttr={{ 'data-knowledge-dialog': archiveMode }}
          onClose={cancelArchiveDialog}
        >
          <PersonaArchiveDialogContent
            uid={uid}
            archiveMode={archiveMode}
            knowledgeDoc={knowledgeDoc}
            archiveDir={archiveDir}
            archiveName={archiveName}
            archiveContent={archiveContent}
            knowledgeError={knowledgeError}
            archiveBusy={archiveBusy}
            onDirChange={setArchiveDir}
            onNameChange={setArchiveName}
            onCancel={cancelArchiveDialog}
            onConfirm={() => void confirmPersonaArchive()}
          />
        </StudioModalOverlay>
      ) : null}
      {memoryPanelOpen ? (
        <StudioModalOverlay
          label="生成记忆提案（待本人确认）"
          dataAttr={{ 'data-memory-panel': '' }}
          onClose={closeMemoryPanel}
        >
          <PersonaMemoryPanelContent
            uid={uid}
            loadState={memoryLoadState}
            busy={memoryBusy}
            entities={memoryEntities}
            proposals={memoryProposals}
            selectedEntityId={memorySelectedEntityId}
            newEntityName={memoryNewEntityName}
            creating={memoryCreating}
            submitting={memorySubmitting}
            loadError={memoryLoadError}
            createError={memoryCreateError}
            submitError={memorySubmitError}
            proposalTitle={memoryProposalTitle}
            proposalBody={memoryProposalBody}
            selectedEntity={selectedMemoryEntity}
            onLoad={() => void loadMemorySnapshot()}
            onSelectEntity={(id) => {
              setMemorySelectedEntityId(id)
              setMemoryCreateError('')
              setMemorySubmitError('')
            }}
            onNewEntityNameChange={setMemoryNewEntityName}
            onCreateEntity={() => void createMemoryEntity()}
            onProposalTitleChange={setMemoryProposalTitle}
            onProposalBodyChange={setMemoryProposalBody}
            onCancel={closeMemoryPanel}
            onSubmit={() => void submitMemoryProposal()}
          />
        </StudioModalOverlay>
      ) : null}

      <div className="persona-page" data-redesign-page="persona" data-persona-view="home">
        <details
          id={`${uid}-templates`}
          ref={templateDrawerRef}
          className="persona-template-drawer"
          data-persona-template-drawer=""
          open={templatePickerOpen}
          onToggle={(event) => setTemplatePickerOpen(event.currentTarget.open)}
        >
          <summary className="persona-template-drawer__summary">
            <span className="persona-template-drawer__title">人设角色与模板（来自当前知识库）</span>
            <span className="persona-template-drawer__meta">
              当前：{currentPersonaTitle}
            </span>
            <span className="persona-template-drawer__progress">
              档案已填写 {filledIntroCount}/12 项
            </span>
            <IconChevronDown size={16} className="persona-template-drawer__chevron" />
          </summary>
          <div className="persona-template-drawer__body">
            {renderKnowledgeCatalog()}
          </div>
        </details>

        {historyDetailOpen ? (
          <div className="persona-history-view" data-persona-history-view="">
            <div className="persona-history-view__head">
              <button
                type="button"
                className="persona-btn persona-btn--outline persona-btn--sm"
                onClick={() => setHistoryDetailOpen(false)}
              >
                ← 返回人设编辑
              </button>
              <span className="persona-history-view__title">历史版本</span>
            </div>
            <StudioHistoryView
              pageLabel="建立人设"
              entries={history.entries}
              status={history.status}
              error={history.error}
              saving={history.saving}
              conflict={history.conflict}
              onSaveCurrent={() => void saveCurrentVersion()}
              onRetry={() => void history.reload()}
              onRestore={restoreEntry}
              onAdopt={(entry) => void adoptEntry(entry)}
              onContinue={handleContinue}
              onReference={(entry) => void handleReference(entry)}
              onDelete={(id) => void handleDeleteEntry(id)}
              onClear={() => void handleClearHistory()}
            />
          </div>
        ) : (
          <div className="persona-editor persona-workspace" data-persona-workspace="">
            {documentDraft ? renderDocumentDraftEditor() : (
            <div className="persona-editor-grid">
              <div className="persona-left-col">
                <section className="persona-intro-card" aria-label="用几句话介绍自己">
                  <div className="persona-intro-card__cover">
                    <h2>用几句话介绍自己</h2>
                    <p>像平时聊天一样说就好，不用逐项填表。</p>
                  </div>
                  <div className="persona-intro-card__body">
                    <textarea
                      className="persona-intro-card__input"
                      aria-label="自我介绍"
                      data-persona-intro-input=""
                      value={introText}
                      maxLength={INTRO_TEXT_MAX}
                      placeholder="用几句话介绍自己或这个角色，可留空稍后再写。"
                      onChange={(event) => setIntroText(event.target.value)}
                    />
                    <div className="persona-intro-card__row">
                      <button
                        type="button"
                        className="persona-btn persona-btn--ghost persona-btn--sm persona-intro-card__clear"
                        onClick={() => setIntroText('')}
                      >
                        清空
                      </button>
                    </div>
                    <button
                      type="button"
                      className="persona-btn persona-btn--primary persona-intro-card__submit"
                      data-persona-generate=""
                      disabled={aiState === 'running'}
                      onClick={() => void runIntroSkill()}
                    >
                      <IconSparkles size={16} />
                      <span>{aiState === 'running' ? '正在补全…' : 'AI 补全人设'}</span>
                    </button>
                    <p className="persona-intro-card__status" role="status">{aiMessage}</p>
                  </div>
                </section>
                <details className="persona-home__guide" open>
                  <summary>哪些信息需要我确认？</summary>
                  <p>先看职业身份和服务范围，再核对客户画像，特别是年龄、地区和合作金额。</p>
                  <p>AI 根据你的一句话推测的内容需要本人核实；所有结果只进入本页草稿与历史，不写入知识库或正式档案。</p>
                </details>
              </div>

              <section className="persona-archive-card" aria-label="人设档案">
                <header className="persona-archive-card__head">
                  <div className="persona-archive-card__head-copy">
                    <h2>人设档案</h2>
                    <p className="persona-archive-card__lead">
                      三组共 12 项，直接核对；逐组确认只记录在本页草稿，不写入知识库或正式档案。
                    </p>
                  </div>
                  <div className="persona-archive-card__progress">
                    <span>已确认 <strong>{confirmedIntroCount}</strong> / 12</span>
                    <span>已填写 <strong>{filledIntroCount}</strong> / 12</span>
                    <div className="persona-progress" aria-hidden="true">
                      <i style={{ width: `${(confirmedIntroCount / 12) * 100}%` }} />
                    </div>
                  </div>
                </header>
                <div className="persona-intro-tabs" role="tablist" aria-label="人设档案分组" data-persona-intro-tabs="">
                  {INTRO_GROUPS.map((group, groupIndex) => {
                    const stats = introGroupStats(groupIndex)
                    const active = activeIntroTab === groupIndex
                    return (
                      <button
                        key={group.label}
                        type="button"
                        role="tab"
                        id={`${uid}-intro-tab-${groupIndex}`}
                        aria-selected={active}
                        aria-controls={`${uid}-intro-panel`}
                        tabIndex={active ? 0 : -1}
                        className={`persona-intro-tab${active ? ' is-active' : ''}`}
                        data-persona-intro-tab={groupIndex}
                        data-persona-intro-tab-active={active ? 'true' : undefined}
                        onClick={() => setIntroTab(groupIndex)}
                        onKeyDown={(event) => {
                          if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
                          event.preventDefault()
                          const next = event.key === 'Home' ? 0
                            : event.key === 'End' ? INTRO_GROUPS.length - 1
                              : (groupIndex + (event.key === 'ArrowRight' ? 1 : -1) + INTRO_GROUPS.length) % INTRO_GROUPS.length
                          setIntroTab(next)
                          if (typeof document !== 'undefined') {
                            document.getElementById(`${uid}-intro-tab-${next}`)?.focus()
                          }
                        }}
                      >
                        <span className="persona-intro-tab__label">{group.label}</span>
                        <span className="persona-intro-tab__meta">
                          <span data-persona-tab-confirmed={groupIndex}>已确认 {stats.confirmed}/{stats.total}</span>
                          <span data-persona-tab-filled={groupIndex}>已填写 {stats.filled}/{stats.total}</span>
                        </span>
                      </button>
                    )
                  })}
                </div>
                {(() => {
                  const groupIndex = activeIntroTab
                  const group = INTRO_GROUPS[groupIndex]
                  const start = groupIndex * 4
                  const stats = introGroupStats(groupIndex)
                  const allGroupConfirmed = stats.allConfirmed
                  return (
                    <div
                      className="persona-intro-groups"
                      data-persona-intro-fields=""
                      data-persona-active-group={groupIndex}
                      role="tabpanel"
                      id={`${uid}-intro-panel`}
                      aria-labelledby={`${uid}-intro-tab-${groupIndex}`}
                    >
                      <section
                        key={group.label}
                        className="persona-intro-group"
                        data-persona-intro-group={groupIndex}
                        aria-label={group.label}
                      >
                        <header className="persona-intro-group__head">
                          <div className="persona-intro-group__title">
                            <span className="persona-intro-group__num" aria-hidden="true">
                              {String(groupIndex + 1).padStart(2, '0')}
                            </span>
                            <h3>{group.label}</h3>
                          </div>
                          <div className="persona-intro-group__meta">
                            <span>已确认 {stats.confirmed}/4</span>
                            <span>已填写 {stats.filled}/4</span>
                            {allGroupConfirmed ? (
                              <span className="persona-badge persona-badge--draft" data-persona-group-confirmed="">
                                本组已确认
                              </span>
                            ) : null}
                          </div>
                        </header>
                        <div className="persona-intro-group__fields">
                          {group.fields.map((field, offset) => {
                            const index = start + offset
                            const value = introStringOf(field.key)
                            const pending = isIntroPending(value)
                            const confirmed = introFieldConfirmed(index)
                            const source = pending ? '' : (introSource[index] || '')
                            const sourceLabel = source || (!pending && !confirmed ? INTRO_SOURCE_SUGGESTED : '')
                            return (
                              <article className="persona-intro-field" key={field.key} data-persona-field={field.label}>
                                <div className="persona-intro-field__head">
                                  <strong>{field.label}</strong>
                                  <span className={`persona-field-tag${confirmed ? ' is-done' : pending ? ' is-empty' : value ? ' is-pending' : ' is-empty'}`}>
                                    {confirmed ? '已确认' : pending ? '待补充' : value ? '待确认' : '待填写'}
                                  </span>
                                  {!pending && value && sourceLabel ? (
                                    <span className={`persona-field-source${source === INTRO_SOURCE_FROM_USER ? ' is-user' : ''}`}>
                                      {sourceLabel}
                                    </span>
                                  ) : null}
                                  <button
                                    type="button"
                                    className="persona-intro-field__edit"
                                    aria-label={`编辑${field.label}`}
                                    onClick={() => { setIntroEditIndex(index); setIntroEditValue(value) }}
                                  >
                                    {value ? '编辑' : '填写'}
                                  </button>
                                </div>
                                <p className={`persona-intro-field__value${value && !pending ? '' : ' is-empty'}`}>
                                  {value || '尚未填写'}
                                </p>
                              </article>
                            )
                          })}
                        </div>
                        <div className="persona-intro-group__foot">
                          <p className="persona-intro-group__hint">
                            {allGroupConfirmed
                              ? '本组四项均已确认。'
                              : stats.filled < group.fields.length
                                ? `还差 ${group.fields.length - stats.filled} 项未填写或待补充；补齐真实信息后再确认本组。`
                                : `本组已填写 ${stats.filled}/4 项；确认后本组四项才标为已确认。`}
                          </p>
                          <button
                            type="button"
                            className={`persona-btn persona-btn--sm persona-intro-group__confirm${allGroupConfirmed ? ' persona-btn--outline' : ' persona-btn--primary'}`}
                            data-persona-confirm-group=""
                            data-persona-confirm-group-index={groupIndex}
                            disabled={allGroupConfirmed}
                            onClick={() => confirmIntroGroup(groupIndex)}
                          >
                            {allGroupConfirmed
                              ? '本组已确认'
                              : groupIndex === INTRO_GROUPS.length - 1 ? '确认本组' : '确认本组并继续'}
                          </button>
                        </div>
                      </section>
                    </div>
                  )
                })()}
                <StudioActionBar className="persona-archive-card__footer">
                  <p className="persona-archive-card__footnote">
                    确认只表示本页人设字段已核对，不代表写入知识库或 MyBrain 记忆；归档与记忆提案需在「更多」中单独操作。
                  </p>
                  {confirmedIntroCount === 12 ? (
                    <span className="persona-badge persona-badge--draft" data-persona-all-confirmed="">
                      已全部确认
                    </span>
                  ) : null}
                </StudioActionBar>
              </section>
            </div>
            )}
          </div>
        )}

        {introEditIndex !== null ? (
          <StudioModalOverlay
            label={INTRO_FIELD_LABELS[introEditIndex] ?? '编辑人设字段'}
            onClose={() => setIntroEditIndex(null)}
          >
            <PersonaIntroFieldDialogContent
              title={INTRO_FIELD_LABELS[introEditIndex]}
              value={introEditValue}
              onValueChange={setIntroEditValue}
              onCancel={() => setIntroEditIndex(null)}
              onConfirm={saveIntroField}
            />
          </StudioModalOverlay>
        ) : null}
      </div>

      </RestoredBody>
    </RestoredRoot>
  )
}

export default RestoredPersonaStudio
